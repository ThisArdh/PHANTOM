"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useState } from "react";
import type { CalibrationSuggestion, Range, RoomDetailData } from "@/lib/roomDetailData";
import { INCIDENT_LABEL, STATE_HINT, STATE_LABEL, STATE_TONE, URGENT_INCIDENTS } from "@/lib/roomLabels";
import { dayHhmm, hhmm } from "@/lib/format";
import { LinkPendingDot, Spinner } from "./Loading";
import { CountUp, Item, PressCard, Ring, Stagger } from "./motion";
import { IconAlert, IconArrowLeft, IconBroom, IconCheck, IconQr, IconSparkle, IconWind } from "./icons";

const RANGE_OPTIONS: { label: string; value: Range }[] = [
  { label: "24 jam", value: "24h" },
  { label: "7 hari", value: "7d" },
  { label: "30 hari", value: "30d" },
];

const RANGE_TEXT: Record<Range, string> = {
  "24h": "24 jam terakhir",
  "7d": "7 hari terakhir",
  "30d": "30 hari terakhir",
};

// Warna grafik = token tema (globals.css).
const C = {
  muted: "#6b6f8e",
  faint: "#a3a7c2",
  line: "#e6e8f3",
  iris: "#5b5bf6",
  jade: "#16a34a",
  saffron: "#ea8a0c",
  water: "#3b82f6",
};

function tickLabel(ms: number, range: Range): string {
  const d = new Date(ms);
  if (range === "24h") return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

function tooltipLabel(ms: number): string {
  return new Date(ms).toLocaleString("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "HH:MM" lokal masjid pada tanggal lokal tertentu → epoch ms. */
function localToMs(date: string, hm: string, utcOffset: number): number {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = hm.split(":").map(Number);
  return Date.UTC(y, mo - 1, d, h, mi) - utcOffset * 3_600_000;
}

type Point = { t: number; voc: number | null; usage: number; tank: number | null };

function ChartCard({
  data,
  dataKey,
  title,
  note,
  color,
  range,
  unit = "",
  threshold,
  prayers = [],
}: {
  data: Point[];
  dataKey: "voc" | "usage" | "tank";
  title: string;
  note?: string;
  color: string;
  range: Range;
  unit?: string;
  threshold?: number;
  prayers?: { name: string; t: number }[];
}) {
  const gid = `grad-${dataKey}`;
  return (
    <PressCard className="card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-bold">{title}</h2>
        {note && <p className="text-xs text-faint">{note}</p>}
      </div>
      <div className="mt-4 h-52">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 480, height: 208 }}>
          <AreaChart data={data} margin={{ top: 16, right: 6, bottom: 0, left: -14 }}>
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.32} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={C.line} strokeDasharray="3 5" vertical={false} />
            <XAxis
              dataKey="t"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              tickFormatter={(v: number) => tickLabel(v, range)}
              tick={{ fontSize: 11, fill: C.faint }}
              tickLine={false}
              axisLine={false}
              minTickGap={36}
            />
            <YAxis
              tick={{ fontSize: 11, fill: C.faint }}
              tickLine={false}
              axisLine={false}
              width={44}
              allowDecimals={false}
              domain={threshold ? [0, (max: number) => Math.max(max, threshold * 1.15)] : undefined}
            />
            <Tooltip
              cursor={{ stroke: color, strokeOpacity: 0.3, strokeWidth: 2 }}
              labelFormatter={(v) => tooltipLabel(Number(v))}
              formatter={(v) => [v === null || v === undefined ? "—" : `${v}${unit}`, title]}
              contentStyle={{
                fontSize: 12,
                borderRadius: 14,
                border: "none",
                boxShadow: "0 12px 30px -12px rgb(67 66 217 / 0.35)",
              }}
              labelStyle={{ color: C.muted }}
            />
            {prayers.map((p) => (
              <ReferenceLine
                key={p.name}
                x={p.t}
                stroke={C.faint}
                strokeDasharray="3 4"
                label={{ value: p.name, position: "top", fontSize: 10, fill: C.muted }}
              />
            ))}
            {threshold !== undefined && (
              <ReferenceLine
                y={threshold}
                stroke={C.saffron}
                strokeDasharray="6 4"
                label={{ value: `ambang ${threshold}`, position: "insideTopLeft", fontSize: 10, fill: C.saffron }}
              />
            )}
            <Area
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              strokeWidth={2.5}
              fill={`url(#${gid})`}
              connectNulls
              dot={false}
              activeDot={{ r: 5, strokeWidth: 3, stroke: "#fff", fill: color }}
              animationDuration={1100}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </PressCard>
  );
}

function RangeTabs({ roomId, range }: { roomId: string; range: Range }) {
  return (
    <div role="group" aria-label="Rentang waktu" className="inline-flex rounded-2xl bg-white p-1 shadow-card">
      {RANGE_OPTIONS.map((opt) => {
        const active = range === opt.value;
        return (
          <Link
            key={opt.value}
            href={`/dashboard/rooms/${roomId}?range=${opt.value}`}
            scroll={false}
            aria-current={active ? "true" : undefined}
            className={`relative rounded-xl px-4 py-1.5 text-sm font-semibold transition-colors ${
              active ? "text-white" : "text-muted hover:text-ink"
            }`}
          >
            {active && (
              <motion.span
                layoutId="range-pill"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-xl bg-iris"
              />
            )}
            <span className="relative inline-flex items-center gap-1.5">
              {opt.label}
              <LinkPendingDot />
            </span>
          </Link>
        );
      })}
    </div>
  );
}

function CalibrationCard({
  roomId,
  calibrationUntil,
  suggestion,
}: {
  roomId: string;
  calibrationUntil: string | null;
  suggestion: CalibrationSuggestion | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState(14);
  const [applied, setApplied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isActive = calibrationUntil ? new Date(calibrationUntil) > new Date() : false;
  const untilText = calibrationUntil
    ? new Date(calibrationUntil).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
    : null;

  async function call(fn: () => Promise<Response>, fail: string, after: () => void) {
    setBusy(true);
    setError(null);
    const res = await fn().catch(() => null);
    setBusy(false);
    if (!res || !res.ok) {
      setError(fail);
      return;
    }
    after();
  }

  return (
    <PressCard className="card p-6">
      <div className="flex items-start gap-3">
        <span className="icon-tile bg-iris-soft text-iris">
          <IconSparkle width={20} height={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">Kalibrasi sensor</h2>
            {isActive && <span className="chip bg-iris-soft text-iris">Berjalan s.d. {untilText}</span>}
          </div>
          <p className="mt-1 max-w-prose text-sm text-muted">
            {isActive
              ? "Notifikasi kotor untuk ruangan ini dijeda. Sensor tetap merekam bau dan pemakaian untuk menghitung ambang yang cocok."
              : untilText
                ? `Kalibrasi terakhir selesai ${untilText}. Ulangi bila pola pemakaian berubah, misalnya saat Ramadhan.`
                : "Rekam pola normal ruangan ini beberapa hari tanpa notifikasi kotor, lalu dapatkan usulan ambang."}
          </p>

          {isActive ? (
            <button
              disabled={busy}
              className="btn-quiet mt-4"
              onClick={() => {
                if (!confirm("Akhiri kalibrasi sekarang? Notifikasi kotor akan aktif kembali.")) return;
                void call(
                  () => fetch(`/api/rooms/${roomId}/calibration`, { method: "DELETE" }),
                  "Kalibrasi tidak bisa diakhiri. Muat ulang halaman lalu coba lagi.",
                  () => router.refresh(),
                );
              }}
            >
              {busy && <Spinner light={false} />} Akhiri kalibrasi
            </button>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-2xl bg-tile p-1" role="group" aria-label="Lama kalibrasi">
                {[7, 14, 21, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDays(d)}
                    aria-pressed={days === d}
                    className={`relative rounded-xl px-3 py-1.5 text-sm font-semibold ${
                      days === d ? "text-ink" : "text-muted"
                    }`}
                  >
                    {days === d && (
                      <motion.span layoutId="calib-days" className="absolute inset-0 rounded-xl bg-white shadow-card" />
                    )}
                    <span className="relative">{d} hari</span>
                  </button>
                ))}
              </div>
              <button
                disabled={busy}
                className="btn-primary"
                onClick={() =>
                  void call(
                    () =>
                      fetch(`/api/rooms/${roomId}/calibration`, {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ days }),
                      }),
                    "Kalibrasi tidak bisa dimulai. Muat ulang halaman lalu coba lagi.",
                    () => router.refresh(),
                  )
                }
              >
                {busy && <Spinner />} {busy ? "Memulai…" : "Mulai kalibrasi"}
              </button>
            </div>
          )}

          {suggestion && (
            <div className="mt-5 rounded-2xl bg-tile p-4">
              <p className="text-sm text-muted">Usulan dari {suggestion.sampleDays} hari data</p>
              <div className="mt-2 flex flex-wrap gap-6">
                <div>
                  <p className="text-xs text-muted">Ambang bau</p>
                  <p className="text-2xl font-extrabold">
                    <CountUp value={suggestion.suggestedVocThreshold} />
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">Ambang pemakaian</p>
                  <p className="text-2xl font-extrabold">
                    <CountUp value={suggestion.suggestedUsageThreshold} suffix=" kali" />
                  </p>
                </div>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                {applied ? (
                  <motion.p
                    key="ok"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-jade"
                  >
                    <IconCheck /> Ambang baru sudah diterapkan.
                  </motion.p>
                ) : (
                  <motion.button
                    key="btn"
                    exit={{ opacity: 0, y: -6 }}
                    disabled={busy}
                    className="btn-primary mt-3"
                    onClick={() =>
                      void call(
                        () =>
                          fetch(`/api/rooms/${roomId}/apply-thresholds`, {
                            method: "POST",
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify({
                              vocThreshold: suggestion.suggestedVocThreshold,
                              usageThreshold: suggestion.suggestedUsageThreshold,
                            }),
                          }),
                        "Ambang tidak tersimpan. Coba lagi.",
                        () => setApplied(true),
                      )
                    }
                  >
                    {busy && <Spinner />} {busy ? "Menerapkan…" : "Terapkan ambang ini"}
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-3 text-sm text-clay">
              {error}
            </p>
          )}
        </div>
      </div>
    </PressCard>
  );
}

export default function RoomDetail({ data }: { data: RoomDetailData }) {
  const {
    room,
    chartPoints,
    cleanings,
    openIncidents,
    range,
    prayerTimes,
    calibrationSuggestion,
    localDate,
    utcOffset,
    vocThreshold,
  } = data;
  const tone = STATE_TONE[room.state];

  const points: Point[] = chartPoints.map((p) => ({
    t: new Date(p.ts).getTime(),
    voc: p.voc,
    usage: p.usage,
    tank: p.tank,
  }));
  const first = points[0]?.t ?? 0;
  const last = points[points.length - 1]?.t ?? 0;
  const prayers =
    range === "24h"
      ? prayerTimes
          .map((p) => ({ name: p.name, t: localToMs(localDate, p.time, utcOffset) }))
          .filter((p) => p.t >= first && p.t <= last)
      : [];

  const vocs = points.map((p) => p.voc).filter((v): v is number => v !== null);
  const vocNow = vocs.length > 0 ? vocs[vocs.length - 1] : null;
  const vocAvg = vocs.length > 0 ? vocs.reduce((a, b) => a + b, 0) / vocs.length : null;
  const vocOver = vocNow !== null && vocNow >= vocThreshold;
  const confirmed = cleanings.filter((c) => c.confirmed_at).length;
  const verified = cleanings.filter((c) => c.verify_result !== null);
  const passRate = verified.length > 0 ? verified.filter((c) => c.verify_result === "ok").length / verified.length : null;

  return (
    <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 md:px-8 md:pt-8">
      <Stagger className="space-y-5">
        <Item className="flex flex-wrap items-center gap-4">
          <Link
            href="/dashboard"
            aria-label="Kembali ke beranda"
            className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-card transition-transform hover:-translate-x-0.5 active:scale-95"
          >
            <IconArrowLeft width={18} height={18} />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl font-extrabold tracking-tight sm:text-3xl">{room.name}</h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm">
              <span className={`chip ${tone.soft} ${tone.text}`}>{STATE_LABEL[room.state]}</span>
              <span className="text-muted">{STATE_HINT[room.state]}</span>
            </p>
          </div>
          <Link href={`/dashboard/rooms/${room.id}/qr`} className="btn-quiet">
            <IconQr /> QR jamaah
          </Link>
        </Item>

        {openIncidents.length > 0 && (
          <Item className="space-y-2">
            {openIncidents.map((inc) => (
              <div
                key={inc.type}
                className={`flex items-start gap-3 rounded-2xl px-4 py-3 text-sm ${
                  URGENT_INCIDENTS.has(inc.type) ? "bg-clay-soft text-clay-deep" : "bg-saffron-soft text-saffron-deep"
                }`}
              >
                <IconAlert className="mt-0.5 shrink-0" />
                <span>
                  <span className="font-semibold">
                    {(INCIDENT_LABEL[inc.type] ?? inc.type).replace(/^./, (c) => c.toUpperCase())}
                  </span>
                  {inc.detail && <span>: {inc.detail}</span>}
                  <span className="opacity-75">, sejak {dayHhmm(inc.opened_at)}</span>
                </span>
              </div>
            ))}
          </Item>
        )}

        {/* Ringkasan */}
        <div className="grid gap-4 md:grid-cols-3">
          <PressCard className="card flex items-center gap-5 p-5 md:col-span-1">
            <Ring
              value={vocNow === null ? 0 : vocNow / (vocThreshold * 1.5)}
              size={96}
              stroke={10}
              color={vocOver ? "var(--color-saffron)" : "var(--color-iris)"}
              track={vocOver ? "var(--color-saffron-soft)" : "var(--color-iris-soft)"}
            >
              <span className="text-xl font-extrabold">{vocNow === null ? "—" : <CountUp value={Math.round(vocNow)} />}</span>
            </Ring>
            <div>
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <IconWind width={16} height={16} className="text-muted" /> Bau sekarang
              </p>
              <p className={`mt-1 text-sm font-semibold ${vocOver ? "text-saffron-deep" : "text-jade"}`}>
                {vocNow === null ? "Belum ada data" : vocOver ? "Di atas ambang" : "Di bawah ambang"}
              </p>
              <p className="text-xs text-muted">ambang {vocThreshold}</p>
            </div>
          </PressCard>
          <PressCard className="card p-5">
            <span className="icon-tile bg-water-soft text-water">
              <IconWind width={20} height={20} />
            </span>
            <p className="mt-3 text-sm text-muted">Rata-rata bau, {RANGE_TEXT[range]}</p>
            <p className="text-2xl font-extrabold">{vocAvg === null ? "—" : <CountUp value={Math.round(vocAvg)} />}</p>
          </PressCard>
          <PressCard className="card p-5">
            <span className="icon-tile bg-jade-soft text-jade">
              <IconBroom width={20} height={20} />
            </span>
            <p className="mt-3 text-sm text-muted">Dibersihkan, {RANGE_TEXT[range]}</p>
            <p className="text-2xl font-extrabold">
              <CountUp value={confirmed} suffix=" kali" />
              {passRate !== null && (
                <span className="ml-2 text-sm font-semibold text-muted">
                  {Math.round(passRate * 100)}% bau hilang
                </span>
              )}
            </p>
          </PressCard>
        </div>

        <Item className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <h2 className="px-1 text-lg font-bold">Riwayat sensor</h2>
          <RangeTabs roomId={room.id} range={range} />
        </Item>

        {points.length === 0 ? (
          <Item className="card px-5 py-12 text-center text-sm text-muted">
            Belum ada data sensor dalam {RANGE_TEXT[range]}. Pastikan node ruangan menyala dan terhubung ke WiFi.
          </Item>
        ) : (
          <Stagger key={range} className="grid gap-4 lg:grid-cols-2">
            <ChartCard
              data={points}
              dataKey="voc"
              title="Bau (indeks VOC)"
              note={prayers.length > 0 ? "Garis abu-abu: waktu sholat" : undefined}
              color={C.iris}
              range={range}
              threshold={vocThreshold}
              prayers={prayers}
            />
            <ChartCard
              data={points}
              dataKey="usage"
              title="Pemakaian (kumulatif)"
              note="Bertambah tiap pintu bilik dibuka-tutup"
              color={C.jade}
              range={range}
              unit=" kali"
              prayers={prayers}
            />
            {points.some((p) => p.tank !== null) && (
              <ChartCard data={points} dataKey="tank" title="Air tandon" color={C.water} range={range} unit="%" prayers={prayers} />
            )}
          </Stagger>
        )}

        {/* Timeline pembersihan */}
        <Item className="pt-2">
          <h2 className="px-1 text-lg font-bold">Riwayat pembersihan</h2>
        </Item>
        {cleanings.length === 0 ? (
          <Item className="card px-5 py-10 text-center text-sm text-muted">
            Tidak ada permintaan pembersihan dalam {RANGE_TEXT[range]}.
          </Item>
        ) : (
          <Stagger className="card space-y-3 p-5">
            {cleanings.map((c) => {
              const accent = !c.confirmed_at
                ? { bar: "bg-saffron", bg: "bg-saffron-soft/50" }
                : c.verify_result === "fail"
                  ? { bar: "bg-clay", bg: "bg-clay-soft/50" }
                  : { bar: "bg-jade", bg: "bg-jade-soft/50" };
              return (
                <Item key={c.id} className="grid grid-cols-[4.5rem_1fr] gap-3">
                  <div className="pt-3 text-right">
                    <p className="text-sm font-bold">{hhmm(c.triggered_at)}</p>
                    <p className="text-[11px] text-faint">
                      {new Date(c.triggered_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
                    </p>
                  </div>
                  <div className={`relative overflow-hidden rounded-2xl ${accent.bg} py-3 pl-5 pr-4`}>
                    <span className={`absolute inset-y-0 left-0 w-1.5 ${accent.bar}`} aria-hidden="true" />
                    <p className="text-sm font-semibold">{c.reason ?? "Permintaan pembersihan"}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {c.confirmed_at
                        ? `Dikonfirmasi ${dayHhmm(c.confirmed_at)}${c.checklist.length ? `: ${c.checklist.join(", ")}` : ""}`
                        : "Belum dikonfirmasi marbot"}
                    </p>
                    {c.verify_result && (
                      <span
                        className={`chip mt-2 ${
                          c.verify_result === "ok" ? "bg-jade-soft text-jade-deep" : "bg-clay-soft text-clay-deep"
                        }`}
                      >
                        {c.verify_result === "ok" ? "Bau hilang" : "Bau masih ada"}
                      </span>
                    )}
                  </div>
                </Item>
              );
            })}
          </Stagger>
        )}

        <div className="pt-2">
          <CalibrationCard roomId={room.id} calibrationUntil={room.calibration_until} suggestion={calibrationSuggestion} />
        </div>
      </Stagger>
    </main>
  );
}
