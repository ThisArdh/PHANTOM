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
import type { PrayerTimeEntry, RoomDetailData, Range, CalibrationSuggestion } from "@/lib/roomDetailData";

const RANGE_OPTIONS: { label: string; value: Range }[] = [
  { label: "24 Jam", value: "24h" },
  { label: "7 Hari",  value: "7d" },
  { label: "30 Hari", value: "30d" },
];

const INCIDENT_ICON: Record<string, string> = {
  flood: "🚨",
  water_low: "🪣",
  battery_low: "🔋",
  offline: "📡",
};

function formatLabel(ts: string, range: Range): string {
  const d = new Date(ts);
  if (range === "24h") return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit" }) +
    " " + d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function formatTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

function SimpleChart({
  data,
  dataKey,
  label,
  color,
  range,
  unit = "",
  prayerTimes = [],
}: {
  data: RoomDetailData["chartPoints"];
  dataKey: string;
  label: string;
  color: string;
  range: Range;
  unit?: string;
  prayerTimes?: PrayerTimeEntry[];
}) {
  // For 24h range: insert phantom points at prayer times so ReferenceLine can anchor to them
  const prayerLabels = range === "24h"
    ? prayerTimes.map(pt => ({ label: pt.time, prayerName: pt.name }))
    : [];

  const basePoints = data.map(p => ({
    ...p,
    label: formatLabel(p.ts, range),
    prayerName: undefined as string | undefined,
  }));

  // Merge phantom prayer-time points (null metric values, won't draw a gap with connectNulls)
  const phantomPoints = prayerLabels.map(pl => ({
    ts: "",
    [dataKey]: null,
    label: pl.label,
    prayerName: pl.prayerName,
  }));

  const allPoints = [...basePoints, ...phantomPoints].sort((a, b) =>
    a.label.localeCompare(b.label),
  );

  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <p className="mb-3 text-sm font-medium text-slate-600">{label}</p>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={allPoints} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 10 }} unit={unit} width={40} />
          <Tooltip
            labelStyle={{ fontSize: 11 }}
            contentStyle={{ fontSize: 11 }}
            formatter={(v) => v !== null ? [`${v}${unit}`, label] : ["-", label]}
          />
          {prayerLabels.map(pl => (
            <ReferenceLine
              key={pl.prayerName}
              x={pl.label}
              stroke="#94a3b8"
              strokeDasharray="4 2"
              label={{ value: pl.prayerName, position: "top", fontSize: 9, fill: "#64748b" }}
            />
          ))}
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            dot={false}
            strokeWidth={1.5}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function CalibrationPanel({ roomId, calibrationUntil, suggestion }: {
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

  async function handleStart() {
    setBusy(true); setError(null);
    const res = await fetch(`/api/rooms/${roomId}/calibration`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ days }),
    });
    setBusy(false);
    if (!res.ok) { setError("Gagal memulai kalibrasi."); return; }
    router.refresh();
  }

  async function handleStop() {
    if (!confirm("Akhiri kalibrasi sekarang?")) return;
    setBusy(true); setError(null);
    const res = await fetch(`/api/rooms/${roomId}/calibration`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) { setError("Gagal mengakhiri kalibrasi."); return; }
    router.refresh();
  }

  async function handleApply() {
    if (!suggestion) return;
    setBusy(true); setError(null);
    const res = await fetch(`/api/rooms/${roomId}/apply-thresholds`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        vocThreshold: suggestion.suggestedVocThreshold,
        usageThreshold: suggestion.suggestedUsageThreshold,
      }),
    });
    setBusy(false);
    if (!res.ok) { setError("Gagal menerapkan ambang."); return; }
    setApplied(true);
  }

  return (
    <section className="mt-6 rounded-xl border border-violet-200 bg-violet-50 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-violet-800">Mode Kalibrasi</h2>
        {isActive && (
          <span className="rounded-full bg-violet-200 px-2 py-0.5 text-[10px] font-medium text-violet-700">
            Aktif s.d. {new Date(calibrationUntil!).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}
          </span>
        )}
      </div>

      {isActive ? (
        <div className="space-y-2">
          <p className="text-xs text-violet-700">
            Notifikasi kotor dinonaktifkan. Data VOC dan pemakaian terus dikumpulkan untuk analisis.
          </p>
          <button
            onClick={handleStop}
            disabled={busy}
            className="rounded-lg bg-violet-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-800 disabled:opacity-50"
          >
            Akhiri Kalibrasi
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-violet-700">
            {calibrationUntil
              ? `Kalibrasi terakhir selesai ${new Date(calibrationUntil).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}. Mulai lagi bila pola pemakaian berubah.`
              : "Aktifkan mode kalibrasi untuk mengumpulkan data dasar tanpa notifikasi kotor."}
          </p>
          <div className="flex items-center gap-2">
            <label className="text-xs text-violet-700">Durasi:</label>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="rounded border border-violet-300 bg-white px-2 py-1 text-xs"
            >
              {[7, 14, 21, 30].map(d => <option key={d} value={d}>{d} hari</option>)}
            </select>
            <button
              onClick={handleStart}
              disabled={busy}
              className="rounded-lg bg-violet-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-violet-800 disabled:opacity-50"
            >
              Mulai Kalibrasi
            </button>
          </div>
        </div>
      )}

      {suggestion && (
        <div className="mt-3 border-t border-violet-200 pt-3">
          <p className="mb-2 text-xs font-medium text-violet-800">
            Usulan Ambang ({suggestion.sampleDays} hari data)
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-white p-2">
              <div className="text-[10px] text-slate-400 uppercase">VOC Kotor (P90)</div>
              <div className="font-semibold text-slate-700">{suggestion.suggestedVocThreshold}</div>
            </div>
            <div className="rounded-lg bg-white p-2">
              <div className="text-[10px] text-slate-400 uppercase">Pemakaian (P75)</div>
              <div className="font-semibold text-slate-700">{suggestion.suggestedUsageThreshold} kali</div>
            </div>
          </div>
          {applied ? (
            <p className="mt-2 text-xs text-emerald-600">Ambang berhasil diterapkan ke settings.</p>
          ) : (
            <button
              onClick={handleApply}
              disabled={busy}
              className="mt-2 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Terapkan ke Settings
            </button>
          )}
        </div>
      )}

      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </section>
  );
}

export default function RoomDetail({ data }: { data: RoomDetailData }) {
  const router = useRouter();
  const { room, chartPoints, cleanings, openIncidents, range, prayerTimes, calibrationSuggestion } = data;

  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-6">
      <header className="mb-6 flex items-start justify-between gap-2">
        <div>
          <Link href="/dashboard" className="text-xs text-slate-400 hover:text-slate-600">
            ← Dashboard
          </Link>
          <h1 className="mt-1 text-2xl font-bold">{room.name}</h1>
        </div>
        <div className="flex flex-wrap gap-1">
          <Link
            href={`/dashboard/rooms/${room.id}/qr`}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            QR Code
          </Link>
          {RANGE_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => router.push(`/dashboard/rooms/${room.id}?range=${opt.value}`)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                range === opt.value
                  ? "bg-slate-800 text-white"
                  : "border border-slate-300 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      {openIncidents.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {openIncidents.map(inc => (
            <div key={inc.type} className="flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs text-red-700">
              <span>{INCIDENT_ICON[inc.type] ?? "⚠️"}</span>
              <span>{inc.detail ?? inc.type}</span>
            </div>
          ))}
        </div>
      )}

      {chartPoints.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-400">
          Belum ada data dalam rentang {range}.
        </p>
      ) : (
        <>
          <div className="grid gap-4">
            <SimpleChart data={chartPoints} dataKey="voc" label="Indeks Bau (VOC)" color="#ef4444" range={range} prayerTimes={prayerTimes} />
            <SimpleChart data={chartPoints} dataKey="usage" label="Total Pemakaian Kumulatif" color="#3b82f6" range={range} unit=" kali" prayerTimes={prayerTimes} />
            {chartPoints.some(p => p.tank !== null) && (
              <SimpleChart data={chartPoints} dataKey="tank" label="Level Air Tandon" color="#10b981" range={range} unit="%" prayerTimes={prayerTimes} />
            )}
          </div>

          {prayerTimes.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {prayerTimes.map(pt => (
                <div key={pt.name} className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-500">
                  <span className="font-medium">{pt.name}</span>
                  <span>{pt.time}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <CalibrationPanel
        roomId={room.id}
        calibrationUntil={room.calibration_until}
        suggestion={calibrationSuggestion}
      />

      <section className="mt-6">
        <h2 className="mb-3 text-base font-semibold">Riwayat Pembersihan</h2>
        {cleanings.length === 0 ? (
          <p className="text-sm text-slate-400">Belum ada pembersihan dalam rentang ini.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="border-b border-slate-100">
                <tr className="text-left text-xs text-slate-400">
                  <th className="px-4 py-3">Terdeteksi</th>
                  <th className="px-4 py-3">Alasan</th>
                  <th className="px-4 py-3">Dikonfirmasi</th>
                  <th className="px-4 py-3">Verifikasi</th>
                </tr>
              </thead>
              <tbody>
                {cleanings.map(c => (
                  <tr key={c.id} className="border-b border-slate-50 last:border-0">
                    <td className="px-4 py-2 text-xs text-slate-500">{formatTime(c.triggered_at)}</td>
                    <td className="px-4 py-2 text-xs">{c.reason ?? "—"}</td>
                    <td className="px-4 py-2 text-xs text-slate-500">{formatTime(c.confirmed_at)}</td>
                    <td className="px-4 py-2 text-xs">
                      {c.verify_result === "ok" && <span className="text-emerald-600">✓ Lolos</span>}
                      {c.verify_result === "fail" && <span className="text-amber-600">⚠ Gagal</span>}
                      {!c.verify_result && <span className="text-slate-300">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
