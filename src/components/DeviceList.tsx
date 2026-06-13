"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fetchDeviceData, type DeviceView } from "@/lib/deviceData";

const INCIDENT_LABEL: Record<string, string> = {
  flood: "Banjir",
  water_low: "Air Rendah",
  battery_low: "Baterai Lemah",
  offline: "Tidak Melapor",
};

const INCIDENT_STYLE: Record<string, string> = {
  flood: "bg-red-100 text-red-700",
  water_low: "bg-blue-100 text-blue-700",
  battery_low: "bg-amber-100 text-amber-700",
  offline: "bg-slate-100 text-slate-600",
};

function formatTime(iso: string | null): string {
  if (!iso) return "belum pernah";
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function DeviceCard({ device }: { device: DeviceView }) {
  const kindLabel = device.kind === "room_node" ? "Node Ruangan" : "Node Tandon";
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold">{device.name}</h2>
          <p className="text-xs text-slate-400">{kindLabel}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            device.online
              ? "bg-emerald-100 text-emerald-700"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {device.online ? "Online" : "Offline"}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div>
          <span className="text-xs text-slate-400">Baterai</span>
          <p className="font-medium">
            {device.batteryPct !== null ? `${device.batteryPct}%` : "—"}
          </p>
        </div>
        <div>
          <span className="text-xs text-slate-400">Terakhir Lapor</span>
          <p className="font-medium">{formatTime(device.lastSeenAt)}</p>
        </div>
      </div>

      {device.openIncidents.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {device.openIncidents.map((inc) => (
            <span
              key={inc.type}
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${INCIDENT_STYLE[inc.type] ?? "bg-slate-100 text-slate-600"}`}
              title={inc.detail ?? undefined}
            >
              {INCIDENT_LABEL[inc.type] ?? inc.type}
            </span>
          ))}
        </div>
      )}
    </div>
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

  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Perangkat</h1>
          <p className="text-sm text-slate-500">Status semua node IoT</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <span
              className={`h-2 w-2 rounded-full ${live ? "bg-emerald-500" : "bg-slate-300"}`}
            />
            {live ? "Live" : "Menghubungkan…"}
          </span>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            ← Dashboard
          </Link>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {devices.map((d) => (
          <DeviceCard key={d.id} device={d} />
        ))}
      </div>

      {devices.length === 0 && (
        <p className="mt-8 text-center text-sm text-slate-500">
          Belum ada perangkat aktif.
        </p>
      )}
    </main>
  );
}
