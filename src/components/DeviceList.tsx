"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fetchDeviceData, type DeviceView } from "@/lib/deviceData";
import { ago, dayHhmm } from "@/lib/format";
import { INCIDENT_LABEL, URGENT_INCIDENTS } from "@/lib/roomLabels";

function BatteryBar({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-faint">—</span>;
  const low = pct <= 20;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="relative h-2.5 w-8 rounded-sm border border-ink/30 p-px" aria-hidden="true">
        <span
          className={`block h-full rounded-[1px] ${low ? "bg-clay" : "bg-jade"}`}
          style={{ width: `${Math.max(4, pct)}%` }}
        />
      </span>
      <span className={`font-medium ${low ? "text-clay" : ""}`}>{pct}%</span>
    </span>
  );
}

function DeviceRowItem({ device }: { device: DeviceView }) {
  const kindLabel = device.kind === "room_node" ? "Sensor ruangan" : "Sensor tandon";
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-4 sm:grid-cols-[minmax(0,1.6fr)_7rem_6rem_minmax(0,1fr)]">
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-semibold">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${device.online ? "bg-jade" : "bg-clay"}`}
            aria-hidden="true"
          />
          <span className="truncate">{device.name}</span>
        </p>
        <p className="pl-4 text-sm text-muted">{kindLabel}</p>
      </div>

      <p className={`text-sm ${device.online ? "text-muted" : "font-medium text-clay"}`}>
        <span className="sr-only">{device.online ? "Online" : "Offline"}, </span>
        {device.online ? "Online" : "Offline"}
        <span className="block text-xs font-normal text-faint" title={dayHhmm(device.lastSeenAt)}>
          {ago(device.lastSeenAt)}
        </span>
      </p>

      <div className="text-sm">
        <BatteryBar pct={device.batteryPct} />
      </div>

      <div className="col-span-2 flex flex-wrap gap-1.5 sm:col-span-1 sm:justify-end">
        {device.openIncidents.map((inc) => (
          <span
            key={inc.type}
            className={`rounded-md px-2 py-0.5 text-xs font-medium ${
              URGENT_INCIDENTS.has(inc.type) ? "bg-clay-soft text-clay" : "bg-saffron-soft text-saffron"
            }`}
            title={inc.detail ?? undefined}
          >
            {(INCIDENT_LABEL[inc.type] ?? inc.type).replace(/^./, (c) => c.toUpperCase())}
          </span>
        ))}
      </div>
    </li>
  );
}

export default function DeviceList({ initial }: { initial: DeviceView[] }) {
  const [devices, setDevices] = useState<DeviceView[]>(initial);
  const [live, setLive] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const refetch = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        setDevices(await fetchDeviceData(supabase));
      }, 400);
    };

    const channel = supabase
      .channel("devices-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "devices" }, refetch)
      .on("postgres_changes", { event: "*", schema: "public", table: "incidents" }, refetch)
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      void supabase.removeChannel(channel);
    };
  }, []);

  const offline = devices.filter((d) => !d.online).length;
  const withIssue = devices.filter((d) => d.openIncidents.length > 0).length;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Perangkat</h1>
      <p className="mt-2 text-sm text-muted">
        {devices.length === 0
          ? "Belum ada node sensor aktif."
          : offline === 0 && withIssue === 0
            ? `${devices.length} node sensor, semua mengirim data dengan normal.`
            : `${devices.length} node sensor: ${offline} tidak mengirim data, ${withIssue} butuh perhatian.`}
        <span className="ml-2 text-faint">{live ? "Diperbarui otomatis." : "Menghubungkan…"}</span>
      </p>

      {devices.length > 0 && (
        <div className="panel mt-6">
          <div
            className="hidden grid-cols-[minmax(0,1.6fr)_7rem_6rem_minmax(0,1fr)] gap-x-4 border-b border-line px-5 py-2.5 text-xs text-faint sm:grid"
            aria-hidden="true"
          >
            <span>Nama</span>
            <span>Koneksi</span>
            <span>Baterai</span>
            <span className="text-right">Masalah</span>
          </div>
          <ul className="divide-y divide-line">
            {devices.map((d) => (
              <DeviceRowItem key={d.id} device={d} />
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
