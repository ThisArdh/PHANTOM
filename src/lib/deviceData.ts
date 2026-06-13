import type { SupabaseClient } from "@supabase/supabase-js";
import type { DeviceRow, IncidentRow } from "@/types/db";

export interface DeviceView {
  id: string;
  name: string;
  kind: DeviceRow["kind"];
  online: boolean;
  batteryPct: number | null;
  lastSeenAt: string | null;
  openIncidents: Pick<IncidentRow, "type" | "detail" | "opened_at">[];
}

export async function fetchDeviceData(supabase: SupabaseClient): Promise<DeviceView[]> {
  const [devicesRes, incidentsRes] = await Promise.all([
    supabase.from("devices").select("*").eq("active", true).order("name"),
    supabase
      .from("incidents")
      .select("device_id, type, detail, opened_at")
      .is("resolved_at", null),
  ]);

  const devices = (devicesRes.data ?? []) as DeviceRow[];
  const incidents = (incidentsRes.data ?? []) as (Pick<IncidentRow, "type" | "detail" | "opened_at"> & {
    device_id: string | null;
  })[];

  const incidentsByDevice = new Map<string, Pick<IncidentRow, "type" | "detail" | "opened_at">[]>();
  for (const inc of incidents) {
    if (!inc.device_id) continue;
    const list = incidentsByDevice.get(inc.device_id) ?? [];
    list.push({ type: inc.type, detail: inc.detail, opened_at: inc.opened_at });
    incidentsByDevice.set(inc.device_id, list);
  }

  const OFFLINE_MINUTES = 15;
  const now = Date.now();

  return devices.map((d) => {
    const lastMs = d.last_seen_at ? new Date(d.last_seen_at).getTime() : null;
    const online = lastMs !== null && (now - lastMs) / 60_000 <= OFFLINE_MINUTES;
    return {
      id: d.id,
      name: d.name,
      kind: d.kind,
      online,
      batteryPct: d.battery_pct,
      lastSeenAt: d.last_seen_at,
      openIncidents: incidentsByDevice.get(d.id) ?? [],
    };
  });
}
