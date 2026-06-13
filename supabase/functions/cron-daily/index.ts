// Edge Function: cron-daily — dijalankan sekali sehari.
// Tugas: (1) cache jadwal sholat, (2) isi agregat harian, (3) hapus data mentah > 90 hari.

import { createClient } from "npm:@supabase/supabase-js@2";

// ── _shared/aggregateLogic ────────────────────────────────────────────────────
interface DayStats {
  avgVoc: number | null; maxVoc: number | null;
  totalUsage: number; cleaningCount: number; avgResponseMinutes: number | null;
}

function computeDayStats(params: {
  vocReadings: (number | null)[]; totalUsage: number;
  cleaningCount: number; responseTimes: number[];
}): DayStats {
  const { vocReadings, totalUsage, cleaningCount, responseTimes } = params;
  const valid = vocReadings.filter((v): v is number => v !== null);
  const avgVoc = valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
  const maxVoc = valid.length > 0 ? Math.max(...valid) : null;
  const avgResponseMinutes = responseTimes.length > 0
    ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length : null;
  return { avgVoc, maxVoc, totalUsage, cleaningCount, avgResponseMinutes };
}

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
  const todayStr = new Date().toISOString().slice(0, 10);

  const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=${method}`;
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
  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const dateStr = yesterday.toISOString().slice(0, 10);
  const fromIso = `${dateStr}T00:00:00Z`;
  const toIso   = `${dateStr}T23:59:59Z`;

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
      .select("id, voc_index")
      .eq("device_id", device.id)
      .gte("sampled_at", fromIso)
      .lte("sampled_at", toIso);

    vocReadings = (readings ?? []).map((r) => r.voc_index as number | null);

    // Total pemakaian = jumlah max cumulative_count per bilik di hari ini
    const readingIds = (readings ?? []).map((r) => r.id as number);
    if (readingIds.length > 0) {
      const { data: stallCounts } = await admin
        .from("stall_counts")
        .select("stall_id, cumulative_count")
        .in("reading_id", readingIds);

      // Max per stall (angka kumulatif — nilai tertinggi di hari itu)
      const maxPerStall = new Map<string, number>();
      for (const sc of stallCounts ?? []) {
        const cur = maxPerStall.get(sc.stall_id) ?? 0;
        if (sc.cumulative_count > cur) maxPerStall.set(sc.stall_id, sc.cumulative_count);
      }
      totalUsage = Array.from(maxPerStall.values()).reduce((a, b) => a + b, 0);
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
