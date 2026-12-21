"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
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
import { INCIDENT_LABEL, STATE_HINT, STATE_LABEL, STATE_TONE, URGENT_INCIDENTS } from "@/lib/roomLabels";
import { LinkPendingSwap, Spinner } from "./Loading";
import { Bar, CountUp, Item, PressCard, Ring, Stagger, spring, useSpringHeight } from "./motion";
import {
  IconAlert,
  IconBattery,
  IconBroom,
  IconCheck,
  IconChevron,
  IconDroplet,
  IconMoon,
  IconSparkle,
  IconThermo,
} from "./icons";

// ─── Teks ─────────────────────────────────────────────────────────────────────

function greeting(utcOffset: number): string {
  const h = new Date(Date.now() + utcOffset * 3_600_000).getUTCHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

function headline(rooms: RoomView[]): string {
  if (rooms.length === 0) return "Belum ada ruangan terdaftar.";
  const dirty = rooms.filter((r) => r.state === "PERLU_DIBERSIHKAN" || r.state === "MENUNGGU_KONFIRMASI");
  if (dirty.length === 0) {
    if (rooms.some((r) => r.state === "VERIFIKASI")) return "Baru dibersihkan, sensor sedang memastikan.";
    return "Semua toilet bersih. Kerja bagus!";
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
): { name: string; time: string; rel: string } | null {
  if (times.length === 0) return null;
  const local = new Date(nowMs + utcOffset * 3_600_000);
  const nowMin = local.getUTCHours() * 60 + local.getUTCMinutes();
  for (const t of times) {
    const [h, m] = t.time.split(":").map(Number);
    const diff = h * 60 + m - nowMin;
    if (diff >= 0) {
      const rel = diff < 60 ? `${diff} menit lagi` : `${Math.floor(diff / 60)} j ${diff % 60} m lagi`;
      return { name: t.name, time: t.time.replace(":", "."), rel };
    }
  }
  return { name: "Subuh", time: times[0].time.replace(":", "."), rel: "besok" };
}

// ─── Kartu ringkasan ──────────────────────────────────────────────────────────

function SummaryCard({ data }: { data: DashboardData }) {
  const total = data.rooms.length;
  const clean = data.rooms.filter((r) => r.state === "BERSIH" || r.state === "VERIFIKASI").length;
  const ratio = total === 0 ? 0 : clean / total;
  const text = headline(data.rooms);
  return (
    <Item className="card relative h-full overflow-hidden p-6">
      <div className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-iris/12 blur-2xl" aria-hidden="true" />
      <div className="relative flex items-center justify-between">
        <h2 className="font-bold">Kebersihan saat ini</h2>
        <span className="chip bg-white text-iris ring-1 ring-iris/20">{total} ruangan</span>
      </div>
      <div className="relative mt-5 flex items-center gap-6">
        <Ring value={ratio} size={116} stroke={12}>
          <span className="text-2xl font-extrabold">
            <CountUp value={Math.round(ratio * 100)} suffix="%" />
          </span>
        </Ring>
        <div className="min-w-0">
          <p className="text-sm text-muted">
            {clean} dari {total} toilet bersih
          </p>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={text}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mt-1 text-xl font-extrabold leading-snug tracking-tight"
            >
              {text}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </Item>
  );
}

function StatTile({
  label,
  value,
  suffix,
  icon,
  tone,
}: {
  label: string;
  value: number;
  suffix?: string;
  icon: React.ReactNode;
  tone: string;
}) {
  return (
    <PressCard className="card flex items-center gap-3 p-4">
      <span className={`icon-tile ${tone}`}>{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium leading-tight text-muted">{label}</p>
        <p className="text-xl font-extrabold">
          <CountUp value={value} suffix={suffix} />
        </p>
      </div>
    </PressCard>
  );
}

// ─── Kartu ruangan ────────────────────────────────────────────────────────────

const STATE_ICON = {
  BERSIH: IconCheck,
  PERLU_DIBERSIHKAN: IconBroom,
  MENUNGGU_KONFIRMASI: IconBroom,
  VERIFIKASI: IconSparkle,
} as const;

function Mini({
  icon,
  label,
  warn,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  warn?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`rounded-2xl px-3 py-2 ${warn ? "bg-clay-soft text-clay-deep" : "bg-tile"}`}>
      <p className={`flex items-center gap-1 text-[11px] font-medium ${warn ? "" : "text-muted"}`}>
        {icon} {label}
      </p>
      <p className="text-sm font-bold">{children}</p>
    </div>
  );
}

function RoomCard({ room, t, now }: { room: RoomView; t: Thresholds; now: number }) {
  const tone = STATE_TONE[room.state];
  const Icon = STATE_ICON[room.state];
  const calibrating = room.calibrationUntil && new Date(room.calibrationUntil).getTime() > now;
  const stale = !room.lastSeenAt || now - new Date(room.lastSeenAt).getTime() > t.offlineMinutes * 60_000;
  const lowBattery = room.batteryPct !== null && room.batteryPct <= t.batteryLow;
  const vocOver = room.vocIndex !== null && room.vocIndex >= t.voc;
  const useOver = room.usageSinceClean >= t.usage;

  return (
    <PressCard className="card h-full">
      <Link href={`/dashboard/rooms/${room.id}`} className="block h-full rounded-card p-5">
        <div className="flex items-start gap-3">
          <span className={`icon-tile h-12 w-12 rounded-2xl transition-colors duration-500 ${tone.soft} ${tone.text}`}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={room.state}
                initial={{ opacity: 0, rotate: -40, scale: 0.6 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 40, scale: 0.6 }}
              >
                <Icon width={22} height={22} />
              </motion.span>
            </AnimatePresence>
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-bold">{room.name}</h3>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={room.state}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className={`chip mt-1 ${tone.soft} ${tone.text}`}
              >
                {STATE_LABEL[room.state]}
              </motion.span>
            </AnimatePresence>
          </div>
          <span className="mt-1 text-faint">
            <LinkPendingSwap>
              <IconChevron />
            </LinkPendingSwap>
          </span>
        </div>

        <p className="mt-3 text-sm text-muted">{STATE_HINT[room.state]}</p>

        {(calibrating || room.heldSince) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {calibrating && (
              <span className="chip bg-iris-soft text-iris">
                Kalibrasi s.d.{" "}
                {new Date(room.calibrationUntil!).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
              </span>
            )}
            {room.heldSince && <span className="chip bg-tile text-muted">Ditahan: sedang ramai</span>}
          </div>
        )}

        <div className="mt-5 space-y-4">
          <div>
            <div className="mb-1.5 flex items-baseline justify-between text-sm">
              <span className="font-medium text-muted">Bau</span>
              <span className={`font-bold ${vocOver ? "text-saffron-deep" : ""}`}>
                {room.vocIndex === null ? "—" : Math.round(room.vocIndex)}
                <span className="font-medium text-faint"> / {t.voc}</span>
              </span>
            </div>
            <Bar
              label="Indeks bau terhadap ambang"
              value={(room.vocIndex ?? 0) / (t.voc * 1.5)}
              marker={1 / 1.5}
              color={vocOver ? "var(--color-saffron)" : "var(--color-iris)"}
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-baseline justify-between text-sm">
              <span className="font-medium text-muted">Dipakai sejak dibersihkan</span>
              <span className={`font-bold ${useOver ? "text-saffron-deep" : ""}`}>
                {room.usageSinceClean}
                <span className="font-medium text-faint"> / {t.usage} kali</span>
              </span>
            </div>
            <Bar
              label="Pemakaian terhadap ambang"
              value={room.usageSinceClean / (t.usage * 1.5)}
              marker={1 / 1.5}
              color={useOver ? "var(--color-saffron)" : "var(--color-jade)"}
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          <Mini icon={<IconThermo width={14} height={14} />} label="Suhu">
            {room.tempC !== null ? `${room.tempC.toFixed(1)}°` : "—"}
          </Mini>
          <Mini icon={<IconDroplet width={14} height={14} />} label="Lembap">
            {room.rhPct !== null ? `${Math.round(room.rhPct)}%` : "—"}
          </Mini>
          <Mini icon={<IconBattery width={14} height={14} />} label="Baterai" warn={lowBattery}>
            {room.batteryPct !== null ? `${room.batteryPct}%` : "—"}
          </Mini>
        </div>

        <p className="mt-4 text-xs text-faint">
          {room.lastCleaning?.confirmed_at
            ? `Dibersihkan ${dayHhmm(room.lastCleaning.confirmed_at)}${
                room.lastCleaning.verify_result === "fail" ? " (bau masih terdeteksi)" : ""
              }. `
            : "Belum ada catatan pembersihan. "}
          <span className={stale ? "font-semibold text-clay" : ""}>Data {ago(room.lastSeenAt, now)}.</span>
        </p>
      </Link>
    </PressCard>
  );
}

// ─── Tandon ───────────────────────────────────────────────────────────────────

function Waves({ className }: { className: string }) {
  // Dua lapis ombak yang bergeser terus. Lebar 200% agar perulangannya mulus.
  return (
    <>
      <svg
        viewBox="0 0 200 12"
        preserveAspectRatio="none"
        className={`absolute -top-[10px] left-0 h-3 w-[200%] animate-wave-slow opacity-40 ${className}`}
        aria-hidden="true"
      >
        <path d="M0 6c12.5-6 37.5 6 50 0s37.5 6 50 0 37.5 6 50 0 37.5 6 50 0v6H0z" />
      </svg>
      <svg
        viewBox="0 0 200 12"
        preserveAspectRatio="none"
        className={`absolute -top-[9px] left-0 h-3 w-[200%] animate-wave ${className}`}
        aria-hidden="true"
      >
        <path d="M0 6c12.5 6 37.5-6 50 0s37.5-6 50 0 37.5-6 50 0 37.5-6 50 0v6H0z" />
      </svg>
    </>
  );
}

function TankCard({ tank, t, now }: { tank: TankView; t: Thresholds; now: number }) {
  const level = tank.levelPct ?? 0;
  const low = tank.levelPct !== null && tank.levelPct <= t.tankLow;
  const height = useSpringHeight(level);
  const stale = !tank.lastSeenAt || now - new Date(tank.lastSeenAt).getTime() > t.offlineMinutes * 60_000;

  return (
    <PressCard className="card flex h-full gap-5 p-5">
      <div
        className="relative w-24 shrink-0 overflow-hidden rounded-[1.4rem] bg-water-soft/60 ring-1 ring-water/15"
        style={{ minHeight: 200 }}
        role="meter"
        aria-label="Level air tandon"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={level}
      >
        <motion.div
          className={`absolute inset-x-0 bottom-0 ${low ? "bg-clay" : "bg-gradient-to-b from-[#60a5fa] to-water"}`}
          style={{ height }}
        >
          <Waves className={low ? "fill-clay" : "fill-[#60a5fa]"} />
        </motion.div>
        <div
          className="absolute inset-x-2 border-t-2 border-dashed border-ink/25"
          style={{ bottom: `${t.tankLow}%` }}
          title={`Batas air rendah ${t.tankLow}%`}
        />
      </div>

      <div className="flex min-w-0 flex-col">
        <span className={`icon-tile ${low ? "bg-clay-soft text-clay" : "bg-water-soft text-water"}`}>
          <IconDroplet width={20} height={20} />
        </span>
        <h3 className="mt-3 font-bold">{tank.name}</h3>
        <p className={`text-4xl font-extrabold tracking-tight ${low ? "text-clay" : "text-water-deep"}`}>
          {tank.levelPct === null ? "—" : <CountUp value={Math.round(level)} suffix="%" />}
        </p>
        <p className="mt-1 text-sm text-muted">
          {tank.levelPct === null
            ? "Belum ada pembacaan."
            : low
              ? "Air hampir habis. Nyalakan pompa."
              : `Aman, di atas ${t.tankLow}%.`}
        </p>
        <p className="mt-auto pt-3 text-xs text-faint">
          Baterai {tank.batteryPct ?? "—"}%.{" "}
          <span className={stale ? "font-semibold text-clay" : ""}>Data {ago(tank.lastSeenAt, now)}.</span>
        </p>
      </div>
    </PressCard>
  );
}

// ─── Halaman ──────────────────────────────────────────────────────────────────

export default function RoomGrid({ initial, userName }: { initial: DashboardData; userName: string }) {
  const [data, setData] = useState<DashboardData>(initial);
  const [live, setLive] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const refetch = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      setRefreshing(true);
      debounceRef.current = setTimeout(async () => {
        try {
          setData(await fetchDashboardData(supabase));
          setNow(Date.now());
        } finally {
          setRefreshing(false);
        }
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
  const dirty = data.rooms.filter((r) => r.state === "PERLU_DIBERSIHKAN" || r.state === "MENUNGGU_KONFIRMASI").length;
  const clean = data.rooms.length - dirty;

  return (
    <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 md:px-8 md:pt-8">
      <Stagger className="space-y-5">
        {/* Sapaan */}
        <Item className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted" suppressHydrationWarning>
              {greeting(data.utcOffset)},
            </p>
            <h1 className="text-3xl font-extrabold tracking-tight">{userName}</h1>
            <p className="mt-1 flex items-center gap-2 text-sm text-muted">
              <span className="relative flex h-2 w-2">
                {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-jade opacity-60" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${live ? "bg-jade" : "bg-faint"}`} />
              </span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={refreshing ? "r" : live ? "l" : "c"}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="inline-flex items-center gap-1.5"
                >
                  {refreshing ? (
                    <>
                      <Spinner className="h-3.5 w-3.5" light={false} /> Memperbarui data…
                    </>
                  ) : live ? (
                    "Kondisi toilet masjid, diperbarui langsung"
                  ) : (
                    "Menghubungkan…"
                  )}
                </motion.span>
              </AnimatePresence>
            </p>
          </div>
          {prayer && (
            <div className="card flex items-center gap-3 py-2.5 pl-2.5 pr-4">
              <span className="icon-tile bg-iris-soft text-iris">
                <IconMoon width={18} height={18} />
              </span>
              <div>
                <p className="text-xs text-muted">Sholat berikutnya</p>
                <p className="text-sm font-bold">
                  {prayer.name} {prayer.time} <span className="font-medium text-muted">({prayer.rel})</span>
                </p>
              </div>
            </div>
          )}
        </Item>

        {/* Ringkasan + statistik */}
        <div className="grid gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <SummaryCard data={data} />
          </div>
          <Stagger className="grid grid-cols-2 gap-3 lg:col-span-2">
            <StatTile label="Bersih" value={clean} icon={<IconCheck width={20} height={20} />} tone="bg-jade-soft text-jade" />
            <StatTile
              label="Perlu dibersihkan"
              value={dirty}
              icon={<IconBroom width={20} height={20} />}
              tone="bg-saffron-soft text-saffron"
            />
            <StatTile
              label="Masalah perangkat"
              value={data.incidents.length}
              icon={<IconAlert width={20} height={20} />}
              tone="bg-clay-soft text-clay"
            />
            <StatTile
              label="Air tandon"
              value={Math.round(data.tank?.levelPct ?? 0)}
              suffix="%"
              icon={<IconDroplet width={20} height={20} />}
              tone="bg-water-soft text-water"
            />
          </Stagger>
        </div>

        {/* Perlu perhatian */}
        {data.incidents.length > 0 && (
          <Item className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Perlu perhatian</h2>
              <Link href="/dashboard/devices" className="text-sm font-semibold text-iris hover:text-iris-deep">
                Lihat perangkat
              </Link>
            </div>
            <ul className="mt-2">
              <AnimatePresence initial={false}>
                {data.incidents.map((inc) => {
                  const urgent = URGENT_INCIDENTS.has(inc.type);
                  return (
                    <motion.li
                      layout
                      key={`${inc.type}-${inc.deviceName}`}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 12 }}
                      transition={spring}
                      className="flex items-center gap-3 py-2"
                    >
                      <span className={`icon-tile h-9 w-9 ${urgent ? "bg-clay-soft text-clay" : "bg-saffron-soft text-saffron"}`}>
                        <IconAlert width={17} height={17} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {inc.deviceName}: {INCIDENT_LABEL[inc.type] ?? inc.type}
                        </p>
                        <p className="text-xs text-faint">sejak {dayHhmm(inc.openedAt)}</p>
                      </div>
                      <span className={`chip ${urgent ? "bg-clay-soft text-clay-deep" : "bg-saffron-soft text-saffron-deep"}`}>
                        {urgent ? "Segera" : "Cek"}
                      </span>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </Item>
        )}

        {/* Ruangan */}
        <Item>
          <h2 className="px-1 pt-1 text-lg font-bold">Ruangan</h2>
        </Item>
        <Stagger className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.rooms.map((room) => (
            <RoomCard key={room.id} room={room} t={data.thresholds} now={now} />
          ))}
          {data.tank && <TankCard tank={data.tank} t={data.thresholds} now={now} />}
        </Stagger>

        {data.rooms.length === 0 && (
          <Item className="card p-6 text-sm text-muted">
            Tambahkan ruangan dengan menjalankan migrasi di <code>supabase/migrations/</code>, lalu
            hubungkan node sensor. Ruangan akan muncul di sini begitu terdaftar.
          </Item>
        )}
      </Stagger>
    </main>
  );
}
