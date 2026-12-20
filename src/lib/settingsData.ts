import type { SupabaseClient } from "@supabase/supabase-js";

export type SettingGroup = "kotor" | "notif" | "sholat" | "perangkat";

export interface SettingDef {
  key: string;
  label: string;
  hint: string;
  unit: string;
  min: number;
  step: number;
  group: SettingGroup;
}

export const SETTING_GROUPS: { id: SettingGroup; title: string; intro: string }[] = [
  {
    id: "kotor",
    title: "Kapan toilet dianggap kotor",
    intro: "Toilet ditandai perlu dibersihkan begitu salah satu batas ini terlampaui.",
  },
  {
    id: "notif",
    title: "Notifikasi ke marbot",
    intro: "Mengatur kapan pesan Telegram dikirim, ditahan, dan diulang.",
  },
  {
    id: "sholat",
    title: "Waktu sholat",
    intro: "Notifikasi ditahan di sekitar waktu sholat supaya marbot tidak terganggu saat jamaah ramai.",
  },
  {
    id: "perangkat",
    title: "Peringatan perangkat",
    intro: "Kapan pengurus diberi tahu soal air, baterai, dan sensor yang tidak mengirim data.",
  },
];

export const SETTING_DEFS: SettingDef[] = [
  { key: "voc_dirty_threshold",            group: "kotor",     label: "Batas bau",                      hint: "Indeks VOC dari sensor bau. Udara normal sekitar 100.",            unit: "indeks", min: 50,  step: 10 },
  { key: "usage_dirty_threshold",          group: "kotor",     label: "Batas pemakaian",                hint: "Jumlah pemakaian bilik sejak terakhir dibersihkan.",               unit: "kali",   min: 1,   step: 1 },
  { key: "time_dirty_hours",               group: "kotor",     label: "Batas waktu",                    hint: "Lama sejak terakhir dibersihkan, walau sepi.",                     unit: "jam",    min: 1,   step: 0.5 },
  { key: "pir_busy_threshold",             group: "notif",     label: "Tahan bila ramai",               hint: "Notifikasi ditahan selama gerakan terdeteksi melebihi angka ini.", unit: "gerakan", min: 0, step: 1 },
  { key: "max_hold_minutes",               group: "notif",     label: "Tahan paling lama",              hint: "Setelah ini notifikasi tetap dikirim meski masih ramai.",          unit: "menit",  min: 10,  step: 5 },
  { key: "reminder_minutes",               group: "notif",     label: "Ingatkan lagi setelah",          hint: "Bila marbot belum menekan tombol konfirmasi.",                     unit: "menit",  min: 5,   step: 5 },
  { key: "verify_minutes",                 group: "notif",     label: "Cek ulang bau setelah",          hint: "Jeda setelah konfirmasi sebelum sensor memastikan bau hilang.",    unit: "menit",  min: 5,   step: 5 },
  { key: "prayer_window_before_minutes",   group: "sholat",    label: "Tahan sebelum sholat",           hint: "Menit sebelum adzan.",                                             unit: "menit",  min: 0,   step: 5 },
  { key: "prayer_window_after_minutes",    group: "sholat",    label: "Tahan setelah sholat",           hint: "Menit setelah adzan.",                                             unit: "menit",  min: 0,   step: 5 },
  { key: "prayer_friday_reminder_minutes", group: "sholat",    label: "Pengingat Jumat",                hint: "Marbot diingatkan memeriksa toilet sebelum Dzuhur hari Jumat.",    unit: "menit",  min: 15,  step: 5 },
  { key: "prayer_utc_offset",              group: "sholat",    label: "Zona waktu",                     hint: "Selisih dari UTC. WIB 7, WITA 8, WIT 9.",                           unit: "jam",    min: -12, step: 1 },
  { key: "tank_low_pct",                   group: "perangkat", label: "Air tandon rendah",              hint: "Peringatan bila level air di bawah angka ini.",                    unit: "%",      min: 5,   step: 5 },
  { key: "battery_low_pct",                group: "perangkat", label: "Baterai lemah",                  hint: "Peringatan bila baterai node di bawah angka ini.",                 unit: "%",      min: 5,   step: 5 },
  { key: "offline_minutes",                group: "perangkat", label: "Dianggap offline setelah",       hint: "Lama sensor tidak mengirim data.",                                 unit: "menit",  min: 5,   step: 5 },
];

export interface RecipientRow {
  id: string;
  chat_id: string;
  name: string;
  role: "marbot" | "pengurus";
  active: boolean;
}

export interface SettingsPageData {
  values: Record<string, string>;
  recipients: RecipientRow[];
  roomCount: number;
  deviceCount: number;
}

export async function fetchSettingsData(supabase: SupabaseClient): Promise<SettingsPageData> {
  const [settingsRes, recipientsRes, roomsRes, devicesRes] = await Promise.all([
    supabase.from("settings").select("key, value"),
    supabase.from("recipients").select("id, chat_id, name, role, active").order("name"),
    supabase.from("rooms").select("id"),
    supabase.from("devices").select("id").eq("active", true),
  ]);
  const values: Record<string, string> = {};
  for (const row of settingsRes.data ?? []) values[row.key] = row.value;
  return {
    values,
    recipients: (recipientsRes.data ?? []) as RecipientRow[],
    roomCount: (roomsRes.data ?? []).length,
    deviceCount: (devicesRes.data ?? []).length,
  };
}
