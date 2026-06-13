import type { SupabaseClient } from "@supabase/supabase-js";
import type { CleaningRow, DeviceRow, IncidentRow, RoomRow } from "@/types/db";

export type Range = "24h" | "7d" | "30d";

export interface ChartPoint {
  ts: string;
  voc: number | null;
  usage: number;
  tank: number | null;
}

export interface PrayerTimeEntry {
  name: string;
  time: string; // "HH:MM" waktu lokal
}

export interface RoomDetailData {
  room: RoomRow;
  device: DeviceRow | null;
  chartPoints: ChartPoint[];
  cleanings: Pick<CleaningRow, "id" | "triggered_at" | "reason" | "confirmed_at" | "verify_result" | "checklist">[];
  openIncidents: Pick<IncidentRow, "type" | "detail" | "opened_at">[];
  range: Range;
  prayerTimes: PrayerTimeEntry[];
}

function rangeStart(range: Range): string {
  const d = new Date();
  if (range === "24h") d.setHours(d.getHours() - 24);
  else if (range === "7d") d.setDate(d.getDate() - 7);
  else d.setDate(d.getDate() - 30);
  return d.toISOString();
}

function thin<T>(arr: T[], target: number): T[] {
  if (arr.length <= target) return arr;
  const step = Math.ceil(arr.length / target);
  return arr.filter((_, i) => i % step === 0);
}

export async function fetchRoomDetail(
  supabase: SupabaseClient,
  roomId: string,
  range: Range,
): Promise<RoomDetailData | null> {
  const from = rangeStart(range);

  const [roomRes, deviceRes] = await Promise.all([
    supabase.from("rooms").select("*").eq("id", roomId).maybeSingle(),
    supabase.from("devices").select("*").eq("room_id", roomId).eq("kind", "room_node").maybeSingle(),
  ]);
  const room = roomRes.data as RoomRow | null;
  if (!room) return null;
  const device = deviceRes.data as DeviceRow | null;

  const todayStr = new Date().toISOString().slice(0, 10);
  const [readingsRes, stallsRes, cleaningsRes, incidentsRes, prayerRes] = await Promise.all([
    device
      ? supabase
          .from("readings")
          .select("id, sampled_at, voc_index, tank_level_pct")
          .eq("device_id", device.id)
          .gte("sampled_at", from)
          .order("sampled_at", { ascending: true })
          .limit(2000)
      : Promise.resolve({ data: [] }),
    supabase.from("stalls").select("id").eq("room_id", roomId),
    supabase
      .from("cleanings")
      .select("id, triggered_at, reason, confirmed_at, verify_result, checklist")
      .eq("room_id", roomId)
      .gte("triggered_at", from)
      .order("triggered_at", { ascending: false })
      .limit(50),
    device
      ? supabase
          .from("incidents")
          .select("type, detail, opened_at")
          .eq("device_id", device.id)
          .is("resolved_at", null)
      : Promise.resolve({ data: [] }),
    supabase
      .from("prayer_times")
      .select("fajr, dhuhr, asr, maghrib, isha")
      .eq("date", todayStr)
      .maybeSingle(),
  ]);

  const allReadings = (readingsRes.data ?? []) as {
    id: number; sampled_at: string; voc_index: number | null; tank_level_pct: number | null;
  }[];
  const stallIds = ((stallsRes.data ?? []) as { id: string }[]).map(s => s.id);

  // Thin readings to ≤300 before fetching stall_counts (bounds the join size)
  const thinReadings = thin(allReadings, 300);
  const thinIds = thinReadings.map(r => r.id);

  const usageMap = new Map<number, number>();
  if (thinIds.length > 0 && stallIds.length > 0) {
    const { data: counts } = await supabase
      .from("stall_counts")
      .select("reading_id, cumulative_count")
      .in("reading_id", thinIds)
      .in("stall_id", stallIds);
    for (const c of counts ?? []) {
      usageMap.set(c.reading_id, (usageMap.get(c.reading_id) ?? 0) + c.cumulative_count);
    }
  }

  const chartPoints: ChartPoint[] = thinReadings.map(r => ({
    ts: r.sampled_at,
    voc: r.voc_index,
    usage: usageMap.get(r.id) ?? 0,
    tank: r.tank_level_pct,
  }));

  const pt = prayerRes.data as { fajr: string; dhuhr: string; asr: string; maghrib: string; isha: string } | null;
  const prayerTimes: PrayerTimeEntry[] = pt
    ? [
        { name: "Fajr", time: pt.fajr },
        { name: "Dzuhur", time: pt.dhuhr },
        { name: "Asar", time: pt.asr },
        { name: "Maghrib", time: pt.maghrib },
        { name: "Isya", time: pt.isha },
      ]
    : [];

  return {
    room,
    device,
    chartPoints,
    cleanings: (cleaningsRes.data ?? []) as CleaningRow[],
    openIncidents: (incidentsRes.data ?? []) as Pick<IncidentRow, "type" | "detail" | "opened_at">[],
    range,
    prayerTimes,
  };
}
