"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  fetchDashboardData,
  type DashboardData,
  type RoomView,
  type TankView,
  type Thresholds,
} from "@/lib/dashboardData";
import { createClient } from "@/lib/supabase/client";
import { ago, dayHhmm } from "@/lib/format";
import {
  INCIDENT_LABEL,
  STATE_HINT,
  STATE_LABEL,
  STATE_TONE,
  URGENT_INCIDENTS,
} from "@/lib/roomLabels";
import { IconAlert, IconChevron } from "./icons";

// ─── Kalimat utama ────────────────────────────────────────────────────────────

function headline(rooms: RoomView[]): string {
  if (rooms.length === 0) return "Belum ada ruangan terdaftar.";
  const dirty = rooms.filter((r) => r.state === "PERLU_DIBERSIHKAN" || r.state === "MENUNGGU_KONFIRMASI");
  if (dirty.length === 0) {
    const verifying = rooms.filter((r) => r.state === "VERIFIKASI");
    if (verifying.length > 0) return `${joinNames(verifying)} baru dibersihkan, sedang dicek ulang.`;
    return rooms.length === 1 ? `${rooms[0].name} bersih.` : "Semua toilet bersih.";
  }
  return `${joinNames(dirty)} perlu dibersihkan.`;
}

function joinNames(rooms: RoomView[]): string {
  const names = rooms.map((r) => r.name);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} dan ${names[names.length - 1]}`;
}

function nextPrayer(
  times: { name: string; time: string }[],
  utcOffset: number,
  nowMs: number,
): string | null {
  if (times.length === 0) return null;
  const local = new Date(nowMs + utcOffset * 3_600_000);
  const nowMin = local.getUTCHours() * 60 + local.getUTCMinutes();
  for (const t of times) {
    const [h, m] = t.time.split(":").map(Number);
    const diff = h * 60 + m - nowMin;
    if (diff >= 0) {
      const rel =
        diff < 60
          ? `${diff} menit lagi`
          : `${Math.floor(diff / 60)} jam ${diff % 60 > 0 ? `${diff % 60} menit ` : ""}lagi`;
      return `${t.name} pukul ${t.time.replace(":", ".")}, ${rel}`;
    }
  }
  return `Isya sudah lewat. Subuh besok pukul ${times[0].time.replace(":", ".")}`;
}

// ─── Meter ────────────────────────────────────────────────────────────────────

/**
 * Batang horizontal dengan garis ambang. Skala = 1,5× ambang supaya nilai di atas
 * ambang tetap terlihat "melewati garis", bukan sekadar penuh.
 */
function Meter({
  label,
  value,
  threshold,
  unit,
}: {
  label: string;
  value: number | null;
  threshold: number;
  unit?: string;
}) {
  const max = threshold * 1.5;
  const pct = value === null ? 0 : Math.min(100, (value / max) * 100);
  const mark = (threshold / max) * 100;
  const over = value !== null && value >= threshold;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm text-muted">{label}</span>
        <span className={`text-sm font-semibold ${over ? "text-saffron" : "text-ink"}`}>
          {value === null ? "—" : Math.round(value)}
          <span className="font-normal text-faint">
            {" "}/ {threshold}
            {unit ? ` ${unit}` : ""}
          </span>
        </span>
      </div>
      <div
        className="relative mt-1.5 h-2 rounded-full bg-tile"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value ?? 0}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${over ? "bg-saffron" : "bg-jade"}`}
          style={{ width: `${pct}%` }}
        />
        <div
          className="absolute -top-1 h-4 w-0.5 rounded bg-ink/50"
          style={{ left: `${mark}%` }}
          title={`Ambang ${threshold}`}
        />
      </div>
    </div>
  );
}

// ─── Panel ruangan ────────────────────────────────────────────────────────────

function RoomPanel({ room, t, now }: { room: RoomView; t: Thresholds; now: number }) {
  const tone = STATE_TONE[room.state];
  const calibrating = room.calibrationUntil && new Date(room.calibrationUntil).getTime() > now;
  const stale =
    !room.lastSeenAt || now - new Date(room.lastSeenAt).getTime() > t.offlineMinutes * 60_000;
  const lowBattery = room.batteryPct !== null && room.batteryPct <= t.batteryLow;

  return (
    <article className="panel relative overflow-hidden">
      <div className={`absolute inset-y-0 left-0 w-1.5 ${tone.rail}`} aria-hidden="true" />
      <Link
        href={`/dashboard/rooms/${room.id}`}
        className="group block p-5 pl-6 hover:bg-paper/60"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-muted">{room.name}</h2>
            <p className={`mt-0.5 text-2xl font-extrabold tracking-tight ${tone.text}`}>
              {STATE_LABEL[room.state]}
            </p>
            <p className="mt-1 text-sm text-muted">{STATE_HINT[room.state]}</p>
          </div>
          <IconChevron className="mt-1 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" />
        </div>

        {(calibrating || room.heldSince) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {calibrating && (
              <span className="rounded-md bg-water-soft px-2 py-0.5 text-xs font-medium text-water">
                Kalibrasi sampai{" "}
                {new Date(room.calibrationUntil!).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                })}
                , notifikasi dijeda
              </span>
            )}
            {room.heldSince && (
              <span className="rounded-md bg-tile px-2 py-0.5 text-xs font-medium text-muted">
                Notifikasi ditahan sejak {dayHhmm(room.heldSince)}: toilet sedang ramai
              </span>
            )}
          </div>
        )}

        <div className="mt-5 space-y-4">
          <Meter label="Bau (indeks VOC)" value={room.vocIndex} threshold={t.voc} />
          <Meter
            label="Dipakai sejak dibersihkan"
            value={room.usageSinceClean}
            threshold={t.usage}
            unit="kali"
          />
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4 text-sm">
          <div>
            <dt className="text-faint">Suhu</dt>
            <dd className="font-medium">{room.tempC !== null ? `${room.tempC.toFixed(1)}°C` : "—"}</dd>
          </div>
          <div>
            <dt className="text-faint">Lembap</dt>
            <dd className="font-medium">{room.rhPct !== null ? `${Math.round(room.rhPct)}%` : "—"}</dd>
          </div>
          <div>
            <dt className="text-faint">Baterai</dt>
            <dd className={`font-medium ${lowBattery ? "text-clay" : ""}`}>
              {room.batteryPct !== null ? `${room.batteryPct}%` : "—"}
            </dd>
          </div>
        </dl>

        <p className="mt-3 text-xs text-faint">
          {room.lastCleaning?.confirmed_at ? (
            <>
              Dibersihkan {dayHhmm(room.lastCleaning.confirmed_at)}
              {room.lastCleaning.verify_result === "fail" && (
                <span className="text-saffron"> (bau masih terdeteksi)</span>
              )}
              .{" "}
            </>
          ) : (
            "Belum ada catatan pembersihan. "
          )}
          <span className={stale ? "font-medium text-clay" : ""}>
            Data sensor {ago(room.lastSeenAt, now)}.
          </span>
        </p>
      </Link>
    </article>
  );
}

// ─── Tandon ───────────────────────────────────────────────────────────────────

function TankPanel({ tank, t, now }: { tank: TankView; t: Thresholds; now: number }) {
  const level = tank.levelPct;
  const low = level !== null && level <= t.tankLow;
  const stale =
    !tank.lastSeenAt || now - new Date(tank.lastSeenAt).getTime() > t.offlineMinutes * 60_000;

  return (
    <article className="panel flex gap-5 self-start p-5">
      {/* Tabung tandon: tinggi air = persentase, garis putus-putus = ambang "air rendah". */}
      <div
        className="relative h-44 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-water/40 bg-water-soft/40"
        role="meter"
        aria-label="Level air tandon"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={level ?? 0}
      >
        <div
          className={`absolute inset-x-0 bottom-0 transition-[height] duration-700 ${low ? "bg-clay/80" : "bg-water"}`}
          style={{ height: `${level ?? 0}%` }}
        >
          <svg viewBox="0 0 80 8" preserveAspectRatio="none" className="absolute -top-[7px] h-2 w-full" aria-hidden="true">
            <path d="M0 8V4c10-4 20 4 40 0s30 4 40 0v4z" className={low ? "fill-clay/80" : "fill-water"} />
          </svg>
        </div>
        <div
          className="absolute inset-x-0 border-t-2 border-dashed border-ink/40"
          style={{ bottom: `${t.tankLow}%` }}
          title={`Ambang air rendah ${t.tankLow}%`}
        />
      </div>

      <div className="flex min-w-0 flex-col">
        <h2 className="text-base font-semibold text-muted">{tank.name}</h2>
        <p className={`mt-0.5 text-4xl font-extrabold tracking-tight ${low ? "text-clay" : "text-water"}`}>
          {level !== null ? `${Math.round(level)}%` : "—"}
        </p>
        <p className="mt-1 text-sm text-muted">
          {level === null
            ? "Belum ada pembacaan level air."
            : low
              ? "Air hampir habis. Nyalakan pompa."
              : `Aman, di atas batas ${t.tankLow}%.`}
        </p>
        <p className="mt-auto pt-3 text-xs text-faint">
          Baterai {tank.batteryPct !== null ? `${tank.batteryPct}%` : "—"}.{" "}
          <span className={stale ? "font-medium text-clay" : ""}>Data {ago(tank.lastSeenAt, now)}.</span>
        </p>
      </div>
    </article>
  );
}

// ─── Halaman ──────────────────────────────────────────────────────────────────

export default function RoomGrid({ initial }: { initial: DashboardData }) {
  const [data, setData] = useState<DashboardData>(initial);
  const [live, setLive] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Jam untuk teks relatif ("5 menit lalu") — cukup per menit.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const supabase = createClient();

    const refetch = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        const fresh = await fetchDashboardData(supabase);
        setData(fresh);
        setNow(Date.now());
      }, 400);
    };

    const channel = supabase.channel("dashboard-live");
    for (const table of ["readings", "stall_counts", "devices", "rooms", "cleanings", "incidents"]) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, refetch);
    }
    channel.subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      void supabase.removeChannel(channel);
    };
  }, []);

  const prayer = nextPrayer(data.prayerTimes, data.utcOffset, now);

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6">
      <section aria-live="polite">
        <h1 className="max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
          {headline(data.rooms)}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted">
          <span className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              {live && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-jade opacity-60" />
              )}
              <span className={`relative inline-flex h-2 w-2 rounded-full ${live ? "bg-jade" : "bg-faint"}`} />
            </span>
            {live ? "Diperbarui otomatis" : "Menghubungkan…"}
          </span>
          {prayer && <span>{prayer}</span>}
        </div>
      </section>

      {data.incidents.length > 0 && (
        <ul className="mt-6 space-y-2">
          {data.incidents.map((inc, i) => {
            const urgent = URGENT_INCIDENTS.has(inc.type);
            return (
              <li
                key={`${inc.type}-${inc.deviceName}-${i}`}
                className={`flex items-start gap-2.5 rounded-xl px-4 py-2.5 text-sm ${
                  urgent ? "bg-clay-soft text-clay" : "bg-saffron-soft text-saffron"
                }`}
              >
                <IconAlert className="mt-0.5 shrink-0" />
                <span>
                  <span className="font-semibold">{inc.deviceName}</span>{" "}
                  {INCIDENT_LABEL[inc.type] ?? inc.type}
                  <span className="opacity-75">, sejak {dayHhmm(inc.openedAt)}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.rooms.map((room) => (
          <RoomPanel key={room.id} room={room} t={data.thresholds} now={now} />
        ))}
        {data.tank && <TankPanel tank={data.tank} t={data.thresholds} now={now} />}
      </div>

      {data.rooms.length === 0 && (
        <p className="mt-6 max-w-prose text-sm text-muted">
          Tambahkan ruangan dengan menjalankan migrasi di <code>supabase/migrations/</code>, lalu
          hubungkan node sensor. Ruangan akan muncul di sini begitu terdaftar.
        </p>
      )}
    </main>
  );
}
