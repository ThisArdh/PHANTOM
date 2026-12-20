// Pengambilan + agregasi data dashboard. Dipakai dari Server Component (load awal)
// dan dari browser (refetch saat event Realtime) — keduanya lewat klien Supabase
// dengan API query yang sama.

import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CleaningRow,
  DeviceRow,
  ReadingRow,
  RoomRow,
  StallRow,
} from "@/types/db";
import { latestBySeq, usageTotalFromCumulative } from "./roomStatus";

export interface RoomView {
  id: string;
  name: string;
  slug: string;
  state: RoomRow["state"];
  calibrationUntil: string | null;
  vocIndex: number | null;
  tempC: number | null;
  rhPct: number | null;
  usageTotal: number;
  /** Pemakaian sejak terakhir dibersihkan (total kumulatif − baseline). */
  usageSinceClean: number;
  stateChangedAt: string | null;
  batteryPct: number | null;
  lastSeenAt: string | null;
  lastCleaning: Pick<CleaningRow, "confirmed_at" | "checklist" | "verify_result"> | null;
  heldSince: string | null;
}

export interface TankView {
  name: string;
  levelPct: number | null;
  batteryPct: number | null;
  lastSeenAt: string | null;
}

export interface Thresholds {
  voc: number;
  usage: number;
  tankLow: number;
  batteryLow: number;
  offlineMinutes: number;
}

export interface OpenIncident {
  type: string;
  deviceName: string;
  openedAt: string;
}

export interface DashboardData {
  rooms: RoomView[];
  tank: TankView | null;
  thresholds: Thresholds;
  incidents: OpenIncident[];
  /** Jadwal sholat hari ini (HH:MM waktu lokal masjid), urut. */
  prayerTimes: { name: string; time: string }[];
  utcOffset: number;
}

export async function fetchDashboardData(
  supabase: SupabaseClient,
): Promise<DashboardData> {
  const [roomsRes, stallsRes, devicesRes, readingsRes, countsRes, cleaningsRes, heldRes, settingsRes, incidentsRes] =
    await Promise.all([
      supabase.from("rooms").select("*").order("name"),
      supabase.from("stalls").select("id, room_id, label"),
      supabase.from("devices").select("*"),
      supabase
        .from("readings")
        .select("*")
        .order("id", { ascending: false })
        .limit(100),
      supabase
        .from("stall_counts")
        .select("stall_id, seq, cumulative_count")
        .order("id", { ascending: false })
        .limit(300),
      supabase
        .from("cleanings")
        .select("room_id, confirmed_at, checklist, verify_result, held_since")
        .not("confirmed_at", "is", null)
        .order("confirmed_at", { ascending: false })
        .limit(20),
      supabase
        .from("cleanings")
        .select("room_id, held_since")
        .is("notified_at", null)
        .not("held_since", "is", null)
        .is("confirmed_at", null),
      supabase.from("settings").select("key, value"),
      supabase
        .from("incidents")
        .select("type, opened_at, device_id, room_id")
        .is("resolved_at", null)
        .order("opened_at", { ascending: false })
        .limit(20),
    ]);

  const settings: Record<string, string> = {};
  for (const row of (settingsRes.data ?? []) as { key: string; value: string }[]) {
    settings[row.key] = row.value;
  }
  const num = (key: string, fallback: number) => {
    const n = Number(settings[key]);
    return Number.isFinite(n) && settings[key] !== undefined ? n : fallback;
  };
  const thresholds: Thresholds = {
    voc: num("voc_dirty_threshold", 150),
    usage: num("usage_dirty_threshold", 15),
    tankLow: num("tank_low_pct", 20),
    batteryLow: num("battery_low_pct", 20),
    offlineMinutes: num("offline_minutes", 15),
  };
  const utcOffset = num("prayer_utc_offset", 7);
  const todayLocal = new Date(Date.now() + utcOffset * 3_600_000).toISOString().slice(0, 10);
  const { data: pt } = await supabase
    .from("prayer_times")
    .select("fajr, dhuhr, asr, maghrib, isha")
    .eq("date", todayLocal)
    .maybeSingle();
  const prayerTimes = pt
    ? [
        { name: "Subuh", time: pt.fajr as string },
        { name: "Dzuhur", time: pt.dhuhr as string },
        { name: "Asar", time: pt.asr as string },
        { name: "Maghrib", time: pt.maghrib as string },
        { name: "Isya", time: pt.isha as string },
      ]
    : [];

  const rooms = (roomsRes.data ?? []) as RoomRow[];
  const stalls = (stallsRes.data ?? []) as StallRow[];
  const devices = (devicesRes.data ?? []) as DeviceRow[];
  const readings = (readingsRes.data ?? []) as ReadingRow[];
  const counts = (countsRes.data ?? []) as {
    stall_id: string;
    seq: number;
    cumulative_count: number;
  }[];
  const cleanings = (cleaningsRes.data ?? []) as Pick<
    CleaningRow,
    "room_id" | "confirmed_at" | "checklist" | "verify_result"
  >[];
  // Ambil cleaning terakhir per room (sudah diurutkan desc, jadi ambil first match).
  const lastCleaningByRoom = new Map(
    cleanings.map((c) => [c.room_id, c] as const).reverse(),
  );
  const heldByRoom = new Map(
    ((heldRes.data ?? []) as { room_id: string; held_since: string }[])
      .map((c) => [c.room_id, c.held_since] as const),
  );

  const roomViews: RoomView[] = rooms.map((room) => {
    const device = devices.find(
      (d) => d.room_id === room.id && d.kind === "room_node",
    );
    const deviceReadings = device
      ? readings.filter((r) => r.device_id === device.id)
      : [];
    const latest = latestBySeq(deviceReadings);

    const stallIds = new Set(
      stalls.filter((s) => s.room_id === room.id).map((s) => s.id),
    );
    const roomCounts = counts.filter((c) => stallIds.has(c.stall_id));

    const lc = lastCleaningByRoom.get(room.id) ?? null;
    const usageTotal = usageTotalFromCumulative(roomCounts);
    return {
      id: room.id,
      name: room.name,
      slug: room.slug,
      state: room.state,
      calibrationUntil: room.calibration_until,
      vocIndex: latest?.voc_index ?? null,
      tempC: latest?.temp_c ?? null,
      rhPct: latest?.rh_pct ?? null,
      usageTotal,
      usageSinceClean: Math.max(0, usageTotal - (room.usage_baseline ?? 0)),
      stateChangedAt: room.state_changed_at ?? null,
      batteryPct: device?.battery_pct ?? null,
      lastSeenAt: device?.last_seen_at ?? null,
      lastCleaning: lc
        ? { confirmed_at: lc.confirmed_at, checklist: lc.checklist, verify_result: lc.verify_result }
        : null,
      heldSince: heldByRoom.get(room.id) ?? null,
    };
  });

  const tankDevice = devices.find((d) => d.kind === "tank_node");
  let tank: TankView | null = null;
  if (tankDevice) {
    const latest = latestBySeq(
      readings.filter((r) => r.device_id === tankDevice.id),
    );
    tank = {
      name: tankDevice.name,
      levelPct: latest?.tank_level_pct ?? null,
      batteryPct: tankDevice.battery_pct ?? null,
      lastSeenAt: tankDevice.last_seen_at ?? null,
    };
  }

  const incidents: OpenIncident[] = (
    (incidentsRes.data ?? []) as {
      type: string;
      opened_at: string;
      device_id: string | null;
      room_id: string | null;
    }[]
  ).map((i) => ({
    type: i.type,
    openedAt: i.opened_at,
    deviceName:
      devices.find((d) => d.id === i.device_id)?.name ??
      rooms.find((r) => r.id === i.room_id)?.name ??
      "Perangkat",
  }));

  return { rooms: roomViews, tank, thresholds, incidents, prayerTimes, utcOffset };
}
