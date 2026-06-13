// Edge Function: cron-weekly — dijalankan tiap Minggu malam UTC (= Senin pagi WIB).
// Tugas: kirim laporan mingguan Telegram ke pengurus.

import { createClient } from "npm:@supabase/supabase-js@2";
import { formatWeeklyReport } from "../_shared/aggregateLogic.ts";
import { escMd, sendTelegramMessage } from "../_shared/telegram.ts";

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

  try {
    await runWeeklyReport();
    return json({ ok: true });
  } catch (err) {
    console.error("cron-weekly error:", err);
    return json({ ok: false, error: (err as Error).message }, 500);
  }
});

async function getSettings(): Promise<Record<string, string>> {
  const { data } = await admin.from("settings").select("key, value");
  const s: Record<string, string> = {};
  for (const row of data ?? []) s[row.key] = row.value;
  return s;
}

async function runWeeklyReport() {
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  if (!token) { console.log("TELEGRAM_BOT_TOKEN tidak diset, skip laporan."); return; }

  // Rentang: weekStart (Senin) … weekEnd (Minggu) = hari ini saat cron berjalan Minggu malam UTC
  const now = new Date();
  const weekEndStr = now.toISOString().slice(0, 10);
  const weekStartDate = new Date(`${weekEndStr}T00:00:00Z`);
  weekStartDate.setUTCDate(weekStartDate.getUTCDate() - 6);
  const weekStartStr = weekStartDate.toISOString().slice(0, 10);

  const fromIso = `${weekStartStr}T00:00:00Z`;
  const toIso   = `${weekEndStr}T23:59:59Z`;

  // ── Data per ruangan ──────────────────────────────────────────────────────
  const { data: rooms } = await admin.from("rooms").select("id, name");

  const roomStats: {
    name: string; totalUsage: number; avgVoc: number | null; maxVoc: number | null;
    cleaningCount: number; avgResponseMinutes: number | null; jamaahReportCount: number;
  }[] = [];

  for (const room of rooms ?? []) {
    // Agregat harian untuk ruangan ini (7 hari)
    const { data: aggRows } = await admin
      .from("daily_aggregates")
      .select("total_usage, avg_voc, max_voc, cleaning_count, avg_response_minutes")
      .eq("room_id", room.id)
      .gte("date", weekStartStr)
      .lte("date", weekEndStr);

    const rows = aggRows ?? [];
    const totalUsage = rows.reduce((s, r) => s + (r.total_usage ?? 0), 0);
    const cleaningCount = rows.reduce((s, r) => s + (r.cleaning_count ?? 0), 0);

    // avg_voc → rata-rata dari semua hari yang punya data
    const vocValues = rows.map((r) => r.avg_voc as number | null).filter((v): v is number => v !== null);
    const avgVoc = vocValues.length > 0 ? vocValues.reduce((a, b) => a + b, 0) / vocValues.length : null;

    const maxVocValues = rows.map((r) => r.max_voc as number | null).filter((v): v is number => v !== null);
    const maxVoc = maxVocValues.length > 0 ? Math.max(...maxVocValues) : null;

    // avg_response_minutes → rata-rata tertimbang berdasarkan cleaning_count
    const validResp = rows.filter((r) => r.avg_response_minutes !== null && r.cleaning_count > 0);
    let avgResponseMinutes: number | null = null;
    if (validResp.length > 0) {
      const totalMinutes = validResp.reduce((s, r) => s + r.avg_response_minutes! * r.cleaning_count, 0);
      const totalClean = validResp.reduce((s, r) => s + r.cleaning_count, 0);
      avgResponseMinutes = totalClean > 0 ? totalMinutes / totalClean : null;
    }

    // Laporan jamaah untuk ruangan ini
    const { count: jamaahCount } = await admin
      .from("jamaah_reports")
      .select("id", { count: "exact", head: true })
      .eq("room_id", room.id)
      .gte("reported_at", fromIso)
      .lte("reported_at", toIso);

    roomStats.push({
      name: room.name,
      totalUsage,
      avgVoc,
      maxVoc,
      cleaningCount,
      avgResponseMinutes,
      jamaahReportCount: jamaahCount ?? 0,
    });
  }

  // ── Insiden minggu ini ────────────────────────────────────────────────────
  const { data: incidents } = await admin
    .from("incidents")
    .select("type")
    .gte("opened_at", fromIso)
    .lte("opened_at", toIso);

  const incidentCounts = { water_low: 0, flood: 0, offline: 0 };
  for (const inc of incidents ?? []) {
    if (inc.type in incidentCounts) {
      incidentCounts[inc.type as keyof typeof incidentCounts]++;
    }
  }

  // ── Total laporan jamaah ──────────────────────────────────────────────────
  const { count: totalJamaahReports } = await admin
    .from("jamaah_reports")
    .select("id", { count: "exact", head: true })
    .gte("reported_at", fromIso)
    .lte("reported_at", toIso);

  // ── Format & kirim ────────────────────────────────────────────────────────
  const message = formatWeeklyReport({
    weekStart: weekStartStr,
    weekEnd: weekEndStr,
    rooms: roomStats,
    incidentCounts,
    totalJamaahReports: totalJamaahReports ?? 0,
  });

  const { data: recipients } = await admin
    .from("recipients")
    .select("chat_id")
    .eq("active", true)
    .eq("role", "pengurus");

  for (const r of recipients ?? []) {
    try {
      await sendTelegramMessage(token, r.chat_id, message, undefined);
    } catch (err) {
      console.error(`Gagal kirim ke ${r.chat_id}:`, err);
    }
  }

  console.log(`Laporan mingguan ${weekStartStr}–${weekEndStr} terkirim ke ${recipients?.length ?? 0} pengurus.`);
}
