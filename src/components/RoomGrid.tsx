"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  fetchDashboardData,
  type DashboardData,
  type RoomView,
} from "@/lib/dashboardData";
import { createClient } from "@/lib/supabase/client";
import type { RoomState } from "@/types/db";
import PushSubscribeButton from "./PushSubscribeButton";

const STATE_LABEL: Record<RoomState, string> = {
  BERSIH: "Bersih",
  PERLU_DIBERSIHKAN: "Perlu Dibersihkan",
  MENUNGGU_KONFIRMASI: "Menunggu Konfirmasi",
  VERIFIKASI: "Verifikasi",
};

const STATE_STYLE: Record<RoomState, string> = {
  BERSIH: "bg-emerald-100 text-emerald-700",
  PERLU_DIBERSIHKAN: "bg-red-100 text-red-700",
  MENUNGGU_KONFIRMASI: "bg-amber-100 text-amber-700",
  VERIFIKASI: "bg-sky-100 text-sky-700",
};

function formatTime(iso: string | null): string {
  if (!iso) return "belum ada data";
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-2">
      <div className="text-[11px] uppercase tracking-wide text-slate-400">
        {label}
      </div>
      <div className="text-sm font-semibold">{value}</div>
    </div>
  );
}

function RoomCard({ room }: { room: RoomView }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/dashboard/rooms/${room.id}`} className="hover:underline">
          <h2 className="text-lg font-bold">{room.name}</h2>
        </Link>
        <div className="flex flex-col items-end gap-1">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${STATE_STYLE[room.state]}`}
          >
            {STATE_LABEL[room.state]}
          </span>
          {room.calibrationUntil && new Date(room.calibrationUntil) > new Date() && (
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-medium text-violet-700">
              Kalibrasi · s.d. {new Date(room.calibrationUntil).toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit" })}
            </span>
          )}
          {room.heldSince && (
            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-medium text-orange-600">
              Ditahan · ramai
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Metric
          label="Indeks Bau (VOC)"
          value={room.vocIndex !== null ? String(Math.round(room.vocIndex)) : "—"}
        />
        <Metric label="Total Pemakaian" value={String(room.usageTotal)} />
        <Metric
          label="Suhu / Lembap"
          value={
            room.tempC !== null && room.rhPct !== null
              ? `${room.tempC}°C / ${room.rhPct}%`
              : "—"
          }
        />
        <Metric
          label="Baterai Node"
          value={room.batteryPct !== null ? `${room.batteryPct}%` : "—"}
        />
      </div>

      {room.lastCleaning?.confirmed_at && (
        <div className="mt-3 border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-400">
            Terakhir bersih: {formatTime(room.lastCleaning.confirmed_at)}
            {room.lastCleaning.verify_result === "fail" && (
              <span className="ml-1 text-amber-500">⚠ bau terdeteksi</span>
            )}
          </p>
          {room.lastCleaning.checklist.length > 0 && (
            <p className="mt-1 text-xs text-slate-500">
              Dicek: {room.lastCleaning.checklist.join(", ")}
            </p>
          )}
        </div>
      )}

      <p className="mt-2 text-xs text-slate-400">
        Data terakhir: {formatTime(room.lastSeenAt)}
      </p>
    </div>
  );
}

export default function RoomGrid({ initial }: { initial: DashboardData }) {
  const router = useRouter();
  const [data, setData] = useState<DashboardData>(initial);
  const [live, setLive] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const supabase = createClient();

    const refetch = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        const fresh = await fetchDashboardData(supabase);
        setData(fresh);
      }, 400);
    };

    const channel = supabase
      .channel("dashboard-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "readings" },
        refetch,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "stall_counts" },
        refetch,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "devices" },
        refetch,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rooms" },
        refetch,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cleanings" },
        refetch,
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      void supabase.removeChannel(channel);
    };
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Pantau Toilet Masjid</h1>
          <p className="text-sm text-slate-500">
            Status kebersihan ruangan secara real-time
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5 text-xs text-slate-500">
            <span
              className={`h-2 w-2 rounded-full ${live ? "bg-emerald-500" : "bg-slate-300"}`}
            />
            {live ? "Live" : "Menghubungkan…"}
          </span>
          <PushSubscribeButton />
          <Link
            href="/dashboard/devices"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Perangkat
          </Link>
          <Link
            href="/dashboard/settings"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Pengaturan
          </Link>
          <button
            onClick={handleLogout}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Keluar
          </button>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {data.rooms.map((room) => (
          <RoomCard key={room.id} room={room} />
        ))}
      </div>

      {data.tank && (
        <div className="mt-4 rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">{data.tank.name}</h2>
            <span className="text-xs text-slate-400">
              Data terakhir: {formatTime(data.tank.lastSeenAt)}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Metric
              label="Level Air"
              value={
                data.tank.levelPct !== null ? `${data.tank.levelPct}%` : "—"
              }
            />
            <Metric
              label="Baterai Node"
              value={
                data.tank.batteryPct !== null ? `${data.tank.batteryPct}%` : "—"
              }
            />
          </div>
        </div>
      )}

      {data.rooms.length === 0 && (
        <p className="mt-8 text-center text-sm text-slate-500">
          Belum ada ruangan. Jalankan migrasi `supabase/migrations/001_init.sql`
          terlebih dahulu.
        </p>
      )}
    </main>
  );
}
