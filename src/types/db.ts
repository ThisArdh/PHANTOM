// Tipe baris tabel Postgres (lihat supabase/migrations/001_init.sql)

export type RoomState =
  | "BERSIH"
  | "PERLU_DIBERSIHKAN"
  | "MENUNGGU_KONFIRMASI"
  | "VERIFIKASI";

export interface RoomRow {
  id: string;
  mosque_id: string | null;
  name: string;
  slug: string;
  state: RoomState;
  state_changed_at: string;
  calibration_until: string | null;
  usage_baseline?: number;
}

export interface StallRow {
  id: string;
  room_id: string;
  label: string;
}

export interface DeviceRow {
  id: string;
  room_id: string | null;
  kind: "room_node" | "tank_node";
  name: string;
  last_seen_at: string | null;
  battery_pct: number | null;
  active: boolean;
}

export interface ReadingRow {
  id: number;
  device_id: string;
  seq: number;
  sampled_at: string;
  voc_index: number | null;
  temp_c: number | null;
  rh_pct: number | null;
  battery_pct: number | null;
  flood: boolean | null;
  tank_level_pct: number | null;
  pir_count: number | null;
}

export interface CleaningRow {
  id: string;
  room_id: string;
  triggered_at: string;
  reason: string | null;
  notified_at: string | null;
  reminded_at: string | null;
  confirmed_at: string | null;
  confirmed_by_chat_id: number | null;
  checklist: string[];
  verify_due_at: string | null;
  verify_result: "ok" | "fail" | null;
}

export interface IncidentRow {
  id: string;
  device_id: string | null;
  room_id: string | null;
  type: "water_low" | "flood" | "battery_low" | "offline" | "jamaah_report";
  detail: string | null;
  opened_at: string;
  resolved_at: string | null;
  notified_at: string | null;
}

export interface StallCountDbRow {
  id: number;
  reading_id: number;
  stall_id: string;
  seq: number;
  cumulative_count: number;
}
