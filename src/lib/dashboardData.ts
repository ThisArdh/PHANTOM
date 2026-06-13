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

export interface DashboardData {
  rooms: RoomView[];
  tank: TankView | null;
}

export async function fetchDashboardData(
  supabase: SupabaseClient,
): Promise<DashboardData> {
  const [roomsRes, stallsRes, devicesRes, readingsRes, countsRes, cleaningsRes, heldRes] =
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
    ]);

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
    return {
      id: room.id,
      name: room.name,
      slug: room.slug,
      state: room.state,
      calibrationUntil: room.calibration_until,
      vocIndex: latest?.voc_index ?? null,
      tempC: latest?.temp_c ?? null,
      rhPct: latest?.rh_pct ?? null,
      usageTotal: usageTotalFromCumulative(roomCounts),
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

  return { rooms: roomViews, tank };
}
