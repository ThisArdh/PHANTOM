"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { fetchDeviceData, type DeviceView } from "@/lib/deviceData";
import { ago, dayHhmm } from "@/lib/format";
import { INCIDENT_LABEL, URGENT_INCIDENTS } from "@/lib/roomLabels";
import { CountUp, Item, Stagger, spring } from "./motion";
import { IconChip, IconDroplet } from "./icons";

type Filter = "semua" | "online" | "offline" | "masalah";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "online", label: "Online" },
  { id: "offline", label: "Offline" },
  { id: "masalah", label: "Masalah" },
];

function matches(d: DeviceView, f: Filter) {
  if (f === "online") return d.online;
  if (f === "offline") return !d.online;
  if (f === "masalah") return d.openIncidents.length > 0;
  return true;
}

function Battery({ pct }: { pct: number | null }) {
  if (pct === null) return <span className="text-sm text-faint">—</span>;
  const low = pct <= 20;
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold">
      <span className="relative h-3 w-7 rounded-[5px] border-2 border-ink/20 p-[1px]" aria-hidden="true">
        <motion.span
          className={`block h-full rounded-[2px] ${low ? "bg-clay" : "bg-jade"}`}
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(6, pct)}%` }}
          transition={{ type: "spring", stiffness: 60, damping: 16, delay: 0.2 }}
        />
      </span>
      <span className={low ? "text-clay" : ""}>{pct}%</span>
    </span>
  );
}

function DeviceCard({ device }: { device: DeviceView }) {
  const Icon = device.kind === "room_node" ? IconChip : IconDroplet;
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      transition={spring}
      whileHover={{ y: -2 }}
      className="card flex flex-wrap items-center gap-x-4 gap-y-3 p-4"
    >
      <span className="relative">
        <span
          className={`icon-tile h-12 w-12 rounded-2xl ${
            device.kind === "room_node" ? "bg-iris-soft text-iris" : "bg-water-soft text-water"
          }`}
        >
          <Icon width={22} height={22} />
        </span>
        <span
          className={`absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
            device.online ? "bg-jade" : "bg-clay"
          }`}
          aria-hidden="true"
        />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{device.name}</p>
        <p className="text-sm text-muted" title={dayHhmm(device.lastSeenAt)}>
          <span className={device.online ? "text-jade-deep" : "font-semibold text-clay"}>
            {device.online ? "Online" : "Offline"}
          </span>
          , data {ago(device.lastSeenAt)}
        </p>
      </div>

      <Battery pct={device.batteryPct} />

      {device.openIncidents.length > 0 && (
        <div className="flex w-full flex-wrap gap-1.5 sm:w-auto">
          {device.openIncidents.map((inc) => (
            <span
              key={inc.type}
              className={`chip ${URGENT_INCIDENTS.has(inc.type) ? "bg-clay-soft text-clay-deep" : "bg-saffron-soft text-saffron-deep"}`}
              title={inc.detail ?? undefined}
            >
              {(INCIDENT_LABEL[inc.type] ?? inc.type).replace(/^./, (c) => c.toUpperCase())}
            </span>
          ))}
        </div>
      )}
    </motion.li>
  );
}

export default function DeviceList({ initial }: { initial: DeviceView[] }) {
  const [devices, setDevices] = useState<DeviceView[]>(initial);
  const [live, setLive] = useState(false);
  const [filter, setFilter] = useState<Filter>("semua");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const refetch = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => setDevices(await fetchDeviceData(supabase)), 400);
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

  const online = devices.filter((d) => d.online).length;
  const shown = devices.filter((d) => matches(d, filter));

  return (
    <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 md:px-8 md:pt-8">
      <Stagger className="space-y-5">
        <Item>
          <h1 className="text-3xl font-extrabold tracking-tight">Perangkat</h1>
          <p className="mt-1 text-sm text-muted">
            <CountUp value={online} /> dari {devices.length} node sensor online.{" "}
            <span className="text-faint">{live ? "Diperbarui langsung." : "Menghubungkan…"}</span>
          </p>
        </Item>

        <Item>
          <div role="tablist" aria-label="Saring perangkat" className="grid w-full grid-cols-4 gap-1 rounded-2xl bg-white p-1 shadow-card sm:inline-flex sm:w-auto">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              const count = devices.filter((d) => matches(d, f.id)).length;
              return (
                <button
                  key={f.id}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f.id)}
                  className={`relative flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 py-2 sm:px-3.5 text-sm font-semibold transition-colors ${
                    active ? "text-white" : "text-muted hover:text-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="device-filter"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-iris"
                    />
                  )}
                  <span className="relative">{f.label}</span>
                  <span
                    className={`relative hidden rounded-full px-1.5 text-[11px] min-[400px]:inline ${active ? "bg-white/25" : "bg-tile"}`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </Item>

        <motion.ul layout className="grid gap-3 lg:grid-cols-2">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((d) => (
              <DeviceCard key={d.id} device={d} />
            ))}
          </AnimatePresence>
        </motion.ul>

        <AnimatePresence>
          {shown.length === 0 && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="card px-5 py-10 text-center text-sm text-muted"
            >
              {devices.length === 0
                ? "Belum ada node sensor aktif. Nyalakan node dan pastikan terhubung ke WiFi."
                : "Tidak ada perangkat di kategori ini."}
            </motion.p>
          )}
        </AnimatePresence>
      </Stagger>
    </main>
  );
}
