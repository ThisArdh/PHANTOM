// Edge Function: cron-daily — dijalankan sekali sehari.
// Tugas: (1) cache jadwal sholat, (2) isi agregat harian, (3) hapus data mentah > 90 hari.

import { createClient } from "npm:@supabase/supabase-js@2";
import { computeDayStats, usageFromCumulative } from "../_shared/aggregateLogic.ts";
import { localDateStr } from "../_shared/prayerLogic.ts";

// ── Main ──────────────────────────────────────────────────────────────────────
const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status, headers: { "content-type": "application/json" },
  });
}

Deno.serve(async (req) => {
  const cronSecret = Deno.env.get("CRON_SECRET");
  if (cronSecret) {
    const auth = req.headers.get("authorization") ?? "";
    if (auth !== `Bearer ${cronSecret}`) return json({ error: "unauthorized" }, 401);
  }

  const results = await Promise.allSettled([
    cachePrayerTimes(),
    computeYesterdayAggregates(),
    purgeOldReadings(),
  ]);

  const errors = results
    .filter((r) => r.status === "rejected")
    .map((r) => (r as PromiseRejectedResult).reason?.message ?? "unknown");

  return json({ ok: errors.length === 0, errors });
});

async function getSettings(): Promise<Record<string, string>> {
  const { data } = await admin.from("settings").select("key, value");
  const s: Record<string, string> = {};
  for (const row of data ?? []) s[row.key] = row.value;
  return s;
}

// ── Cache jadwal sholat ───────────────────────────────────────────────────────

async function cachePrayerTimes() {
  const s = await getSettings();
  const city    = s.prayer_city    ?? "Jakarta";
  const country = s.prayer_country ?? "Indonesia";
  const method  = s.prayer_method  ?? "11";
  // Minta jadwal untuk tanggal LOKAL secara eksplisit dan simpan di bawah tanggal itu —
  // tanpa tanggal, Aladhan memakai "hari ini" zona kota yang bisa berbeda dari tanggal UTC.
  const offset = Number(s.prayer_utc_offset ?? 7);
  const todayStr = localDateStr(Date.now(), offset);
  const [y, m, d] = todayStr.split("-");

  const url = `https://api.aladhan.com/v1/timingsByCity/${d}-${m}-${y}?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=${method}`;
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`Aladhan gagal: ${res.status} ${await res.text()}`);

  const body = await res.json() as { code: number; data: { timings: Record<string, string> } };
  if (body.code !== 200) throw new Error(`Aladhan error code: ${body.code}`);

  const t = body.data.timings;
  const clean = (raw: string) => (raw ?? "").replace(/\s*\(.*?\)/, "").trim().slice(0, 5);

  await admin.from("prayer_times").upsert({
    date: todayStr,
    fajr: clean(t.Fajr), sunrise: clean(t.Sunrise), dhuhr: clean(t.Dhuhr),
    asr: clean(t.Asr), maghrib: clean(t.Maghrib), isha: clean(t.Isha),
    cached_at: new Date().toISOString(),
  }, { onConflict: "date" });

  console.log(`Prayer times cached ${todayStr}`);
}

// ── Agregat harian (kemarin) ──────────────────────────────────────────────────

async function computeYesterdayAggregates() {
  // "Kemarin" menurut hari lokal masjid (00:00–23:59 WIB), bukan hari UTC.
  const s = await getSettings();
  const offset = Number(s.prayer_utc_offset ?? 7);
  const dateStr = localDateStr(Date.now() - 86_400_000, offset);
  const localMidnightMs = Date.parse(`${dateStr}T00:00:00Z`) - offset * 3_600_000;
  const fromIso = new Date(localMidnightMs).toISOString();
  const toIso   = new Date(localMidnightMs + 86_400_000 - 1).toISOString();

  const { data: rooms } = await admin.from("rooms").select("id, name");

  for (const room of rooms ?? []) {
    await computeRoomAggregate(room.id, dateStr, fromIso, toIso);
  }

  console.log(`Daily aggregates computed for ${dateStr}`);
}

async function computeRoomAggregate(
  roomId: string, dateStr: string, fromIso: string, toIso: string,
) {
  // Perangkat ruangan
  const { data: device } = await admin
    .from("devices").select("id").eq("room_id", roomId).eq("kind", "room_node").maybeSingle();

  let vocReadings: (number | null)[] = [];
  let totalUsage = 0;

  if (device) {
    const { data: readings } = await admin
      .from("readings")
      .select("id, seq, voc_index")
      .eq("device_id", device.id)
      .gte("sampled_at", fromIso)
      .lte("sampled_at", toIso);

    vocReadings = (readings ?? []).map((r) => r.voc_index as number | null);

    // Total pemakaian = jumlah kenaikan counter kumulatif per bilik sepanjang hari.
    // Sertakan sampel terakhir SEBELUM hari ini sebagai titik awal agar pemakaian
    // antara upload terakhir kemarin dan upload pertama hari ini ikut terhitung.
    const dayReadings = (readings ?? []) as { id: number; seq: number }[];
    if (dayReadings.length > 0) {
      const minSeq = Math.min(...dayReadings.map((r) => r.seq));
      const { data: prev } = await admin
        .from("readings")
        .select("id")
        .eq("device_id", device.id)
        .lt("seq", minSeq)
        .order("seq", { ascending: false })
        .limit(1)
        .maybeSingle();

      const readingIds = dayReadings.map((r) => r.id);
      if (prev) readingIds.push(prev.id as number);

      const { data: stallCounts } = await admin
        .from("stall_counts")
        .select("stall_id, seq, cumulative_count")
        .in("reading_id", readingIds);

      totalUsage = usageFromCumulative(stallCounts ?? []);
    }
  }

  // Pembersihan dikonfirmasi hari ini
  const { data: cleanings } = await admin
    .from("cleanings")
    .select("notified_at, confirmed_at")
    .eq("room_id", roomId)
    .gte("confirmed_at", fromIso)
    .lte("confirmed_at", toIso)
    .not("confirmed_at", "is", null);

  const cleaningCount = (cleanings ?? []).length;
  const responseTimes = (cleanings ?? [])
    .filter((c) => c.notified_at && c.confirmed_at)
    .map((c) => (new Date(c.confirmed_at!).getTime() - new Date(c.notified_at!).getTime()) / 60_000);

  const stats = computeDayStats({ vocReadings, totalUsage, cleaningCount, responseTimes });

  await admin.from("daily_aggregates").upsert({
    room_id: roomId,
    date: dateStr,
    avg_voc: stats.avgVoc,
    max_voc: stats.maxVoc,
    total_usage: stats.totalUsage,
    cleaning_count: stats.cleaningCount,
    avg_response_minutes: stats.avgResponseMinutes,
  }, { onConflict: "room_id,date" });
}

// ── Hapus data mentah lama ────────────────────────────────────────────────────

async function purgeOldReadings() {
  const s = await getSettings();
  const retentionDays = Number(s.retention_days ?? 90);
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - retentionDays);
  const cutoffIso = cutoff.toISOString();

  const { error } = await admin
    .from("readings")
    .delete()
    .lt("sampled_at", cutoffIso);

  if (error) throw new Error(`Purge gagal: ${error.message}`);
  console.log(`Readings sebelum ${cutoffIso} dihapus`);
}
