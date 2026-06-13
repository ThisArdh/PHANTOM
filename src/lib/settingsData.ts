import type { SupabaseClient } from "@supabase/supabase-js";

export interface SettingDef {
  key: string;
  label: string;
  unit: string;
  min: number;
  step: number;
}

export const SETTING_DEFS: SettingDef[] = [
  { key: "voc_dirty_threshold",              label: "VOC Kotor",                    unit: "indeks", min: 50,  step: 10 },
  { key: "usage_dirty_threshold",            label: "Pemakaian Kotor",              unit: "kali",   min: 1,   step: 1  },
  { key: "time_dirty_hours",                 label: "Batas Waktu Bersih",           unit: "jam",    min: 1,   step: 0.5 },
  { key: "pir_busy_threshold",               label: "Ambang Ramai (PIR)",           unit: "count",  min: 0,   step: 1  },
  { key: "max_hold_minutes",                 label: "Maks. Tahan Notif",            unit: "menit",  min: 10,  step: 5  },
  { key: "reminder_minutes",                 label: "Pengingat",                    unit: "menit",  min: 5,   step: 5  },
  { key: "verify_minutes",                   label: "Verifikasi Pasca-bersih",      unit: "menit",  min: 5,   step: 5  },
  { key: "tank_low_pct",                     label: "Air Rendah",                   unit: "%",      min: 5,   step: 5  },
  { key: "battery_low_pct",                  label: "Baterai Lemah",                unit: "%",      min: 5,   step: 5  },
  { key: "offline_minutes",                  label: "Offline",                      unit: "menit",  min: 5,   step: 5  },
  { key: "prayer_window_before_minutes",     label: "Tahan Notif Sebelum Sholat",   unit: "menit",  min: 0,   step: 5  },
  { key: "prayer_window_after_minutes",      label: "Tahan Notif Setelah Sholat",   unit: "menit",  min: 0,   step: 5  },
  { key: "prayer_friday_reminder_minutes",   label: "Pengingat Jumat Sebelum Dzuhur", unit: "menit", min: 15, step: 5  },
  { key: "prayer_utc_offset",                label: "Zona Waktu (UTC+)",            unit: "jam",    min: -12, step: 1  },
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
}

export async function fetchSettingsData(supabase: SupabaseClient): Promise<SettingsPageData> {
  const [settingsRes, recipientsRes] = await Promise.all([
    supabase.from("settings").select("key, value"),
    supabase.from("recipients").select("id, chat_id, name, role, active").order("name"),
  ]);
  const values: Record<string, string> = {};
  for (const row of settingsRes.data ?? []) values[row.key] = row.value;
  return {
    values,
    recipients: (recipientsRes.data ?? []) as RecipientRow[],
  };
}
