"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useState } from "react";
import type { CalibrationSuggestion, Range, RoomDetailData } from "@/lib/roomDetailData";
import { INCIDENT_LABEL, STATE_HINT, STATE_LABEL, STATE_TONE, URGENT_INCIDENTS } from "@/lib/roomLabels";
import { dayHhmm } from "@/lib/format";
import { IconAlert, IconArrowLeft, IconQr } from "./icons";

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

// Warna grafik diambil dari token tema (lihat globals.css).
const C = {
  muted: "#5e716b",
  faint: "#8a9a94",
  line: "#d6ded9",
  jade: "#18735c",
  saffron: "#b45309",
  water: "#23629b",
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

/** Ubah "HH:MM" lokal masjid pada tanggal lokal tertentu ke epoch ms. */
function localToMs(date: string, hhmm: string, utcOffset: number): number {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = hhmm.split(":").map(Number);
  return Date.UTC(y, mo - 1, d, h, mi) - utcOffset * 3_600_000;
}

function Chart({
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
  data: { t: number; voc: number | null; usage: number; tank: number | null }[];
  dataKey: "voc" | "usage" | "tank";
  title: string;
  note?: string;
  color: string;
  range: Range;
  unit?: string;
  threshold?: { value: number; label: string };
  prayers?: { name: string; t: number }[];
}) {
  return (
    <section className="panel p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-base font-semibold">{title}</h2>
        {note && <p className="text-xs text-faint">{note}</p>}
      </div>
      <div className="mt-4 h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 14, right: 8, bottom: 0, left: -12 }}>
            <CartesianGrid stroke={C.line} strokeDasharray="2 4" vertical={false} />
            <XAxis
              dataKey="t"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              tickFormatter={(v: number) => tickLabel(v, range)}
              tick={{ fontSize: 11, fill: C.faint }}
              tickLine={false}
              axisLine={{ stroke: C.line }}
              minTickGap={40}
            />
            <YAxis
              tick={{ fontSize: 11, fill: C.faint }}
              tickLine={false}
              axisLine={false}
              width={44}
              allowDecimals={false}
              domain={threshold ? [0, (max: number) => Math.max(max, threshold.value * 1.15)] : undefined}
            />
            <Tooltip
              labelFormatter={(v) => tooltipLabel(Number(v))}
              formatter={(v) => [v === null || v === undefined ? "—" : `${v}${unit}`, title]}
              contentStyle={{
                fontSize: 12,
                borderRadius: 10,
                border: `1px solid ${C.line}`,
                boxShadow: "none",
              }}
              labelStyle={{ color: C.muted }}
            />
            {prayers.map((p) => (
              <ReferenceLine
                key={p.name}
                x={p.t}
                stroke={C.faint}
                strokeDasharray="3 3"
                label={{ value: p.name, position: "top", fontSize: 10, fill: C.muted }}
              />
            ))}
            {threshold && (
              <ReferenceLine
                y={threshold.value}
                stroke={C.saffron}
                strokeDasharray="5 3"
                label={{
                  value: threshold.label,
                  position: "insideTopLeft",
                  fontSize: 10,
                  fill: C.saffron,
                }}
              />
            )}
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              dot={false}
              strokeWidth={2}
              connectNulls
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function CalibrationPanel({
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
    ? new Date(calibrationUntil).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  async function handleStart() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/rooms/${roomId}/calibration`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ days }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Kalibrasi tidak bisa dimulai. Muat ulang halaman lalu coba lagi.");
      return;
    }
    router.refresh();
  }

  async function handleStop() {
    if (!confirm("Akhiri kalibrasi sekarang? Notifikasi kotor akan aktif kembali.")) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/rooms/${roomId}/calibration`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) {
      setError("Kalibrasi tidak bisa diakhiri. Muat ulang halaman lalu coba lagi.");
      return;
    }
    router.refresh();
  }

  async function handleApply() {
    if (!suggestion) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/rooms/${roomId}/apply-thresholds`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        vocThreshold: suggestion.suggestedVocThreshold,
        usageThreshold: suggestion.suggestedUsageThreshold,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      setError("Ambang tidak tersimpan. Coba lagi.");
      return;
    }
    setApplied(true);
  }

  return (
    <section className="panel p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">Kalibrasi sensor</h2>
        {isActive && (
          <span className="rounded-md bg-water-soft px-2 py-0.5 text-xs font-medium text-water">
            Berjalan sampai {untilText}
          </span>
        )}
      </div>

      {isActive ? (
        <>
          <p className="mt-1 max-w-prose text-sm text-muted">
            Notifikasi kotor untuk ruangan ini dijeda. Sensor tetap merekam bau dan pemakaian
            untuk menghitung ambang yang cocok.
          </p>
          <button onClick={handleStop} disabled={busy} className="btn-quiet mt-4">
            Akhiri kalibrasi
          </button>
        </>
      ) : (
        <>
          <p className="mt-1 max-w-prose text-sm text-muted">
            {untilText
              ? `Kalibrasi terakhir selesai ${untilText}. Ulangi bila pola pemakaian berubah, misalnya saat Ramadhan.`
              : "Rekam pola normal ruangan ini selama beberapa hari tanpa notifikasi kotor, lalu dapatkan usulan ambang."}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <label htmlFor="calib-days" className="text-sm text-muted">
              Lama
            </label>
            <select
              id="calib-days"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="field w-auto py-1.5"
            >
              {[7, 14, 21, 30].map((d) => (
                <option key={d} value={d}>
                  {d} hari
                </option>
              ))}
            </select>
            <button onClick={handleStart} disabled={busy} className="btn-primary">
              Mulai kalibrasi
            </button>
          </div>
        </>
      )}

      {suggestion && (
        <div className="mt-5 border-t border-line pt-4">
          <p className="text-sm text-muted">Usulan dari {suggestion.sampleDays} hari data:</p>
          <dl className="mt-2 grid max-w-sm grid-cols-2 gap-3">
            <div className="rounded-lg bg-tile px-3 py-2">
              <dt className="text-xs text-muted">Ambang bau</dt>
              <dd className="text-lg font-bold">{suggestion.suggestedVocThreshold}</dd>
            </div>
            <div className="rounded-lg bg-tile px-3 py-2">
              <dt className="text-xs text-muted">Ambang pemakaian</dt>
              <dd className="text-lg font-bold">{suggestion.suggestedUsageThreshold} kali</dd>
            </div>
          </dl>
          {applied ? (
            <p className="mt-3 text-sm font-medium text-jade">Ambang baru sudah diterapkan.</p>
          ) : (
            <button onClick={handleApply} disabled={busy} className="btn-primary mt-3">
              Terapkan ambang ini
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-clay">
          {error}
        </p>
      )}
    </section>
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

  const points = chartPoints.map((p) => ({
    t: new Date(p.ts).getTime(),
    voc: p.voc,
    usage: p.usage,
    tank: p.tank,
  }));
  const first = points[0]?.t ?? 0;
  const last = points[points.length - 1]?.t ?? 0;
  // Garis waktu sholat hanya untuk rentang 24 jam (pada 7/30 hari terlalu rapat).
  const prayers =
    range === "24h"
      ? prayerTimes
          .map((p) => ({ name: p.name, t: localToMs(localDate, p.time, utcOffset) }))
          .filter((p) => p.t >= first && p.t <= last)
      : [];

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <IconArrowLeft /> Semua ruangan
      </Link>

      <header className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{room.name}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
            <span className={`h-2 w-2 rounded-full ${tone.dot}`} aria-hidden="true" />
            <span className={`font-semibold ${tone.text}`}>{STATE_LABEL[room.state]}</span>
            <span className="text-muted">{STATE_HINT[room.state]}</span>
          </p>
        </div>
        <Link href={`/dashboard/rooms/${room.id}/qr`} className="btn-quiet">
          <IconQr /> Cetak QR untuk jamaah
        </Link>
      </header>

      {openIncidents.length > 0 && (
        <ul className="mt-5 space-y-2">
          {openIncidents.map((inc) => (
            <li
              key={inc.type}
              className={`flex items-start gap-2.5 rounded-xl px-4 py-2.5 text-sm ${
                URGENT_INCIDENTS.has(inc.type) ? "bg-clay-soft text-clay" : "bg-saffron-soft text-saffron"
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
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Riwayat sensor</h2>
        <div role="group" aria-label="Rentang waktu" className="inline-flex rounded-lg border border-line bg-white p-0.5">
          {RANGE_OPTIONS.map((opt) => (
            <Link
              key={opt.value}
              href={`/dashboard/rooms/${room.id}?range=${opt.value}`}
              aria-current={range === opt.value ? "true" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                range === opt.value ? "bg-ink text-white" : "text-muted hover:text-ink"
              }`}
            >
              {opt.label}
            </Link>
          ))}
        </div>
      </div>

      {points.length === 0 ? (
        <p className="panel mt-4 px-5 py-10 text-center text-sm text-muted">
          Belum ada data sensor dalam {RANGE_TEXT[range]}. Pastikan node ruangan menyala dan
          terhubung ke WiFi.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Chart
            data={points}
            dataKey="voc"
            title="Bau (indeks VOC)"
            note={prayers.length > 0 ? "Garis abu-abu: waktu sholat" : undefined}
            color={C.saffron}
            range={range}
            threshold={{ value: vocThreshold, label: `ambang ${vocThreshold}` }}
            prayers={prayers}
          />
          <Chart
            data={points}
            dataKey="usage"
            title="Pemakaian (hitungan kumulatif)"
            note="Bertambah tiap pintu bilik dibuka-tutup"
            color={C.jade}
            range={range}
            unit=" kali"
            prayers={prayers}
          />
          {points.some((p) => p.tank !== null) && (
            <Chart data={points} dataKey="tank" title="Air tandon" color={C.water} range={range} unit="%" prayers={prayers} />
          )}
        </div>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-bold">Riwayat pembersihan</h2>
        <p className="mt-1 text-sm text-muted">{RANGE_TEXT[range]}</p>
        {cleanings.length === 0 ? (
          <p className="panel mt-4 px-5 py-8 text-center text-sm text-muted">
            Tidak ada permintaan pembersihan dalam {RANGE_TEXT[range]}.
          </p>
        ) : (
          <ol className="panel mt-4 divide-y divide-line">
            {cleanings.map((c) => (
              <li key={c.id} className="grid gap-x-6 gap-y-1 px-5 py-3.5 text-sm sm:grid-cols-[9rem_1fr_auto]">
                <span className="text-muted">{dayHhmm(c.triggered_at)}</span>
                <span>
                  {c.reason ?? "Permintaan pembersihan"}
                  {c.confirmed_at ? (
                    <span className="block text-xs text-faint">
                      Dikonfirmasi {dayHhmm(c.confirmed_at)}
                      {c.checklist.length > 0 && `: ${c.checklist.join(", ")}`}
                    </span>
                  ) : (
                    <span className="block text-xs text-saffron">Belum dikonfirmasi marbot</span>
                  )}
                </span>
                <span className="sm:text-right">
                  {c.verify_result === "ok" && (
                    <span className="rounded-md bg-jade-soft px-2 py-0.5 text-xs font-medium text-jade-deep">
                      Bau hilang
                    </span>
                  )}
                  {c.verify_result === "fail" && (
                    <span className="rounded-md bg-saffron-soft px-2 py-0.5 text-xs font-medium text-saffron">
                      Bau masih ada
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="mt-10">
        <CalibrationPanel
          roomId={room.id}
          calibrationUntil={room.calibration_until}
          suggestion={calibrationSuggestion}
        />
      </div>
    </main>
  );
}
