"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RoomDetailData, Range } from "@/lib/roomDetailData";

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
}: {
  data: RoomDetailData["chartPoints"];
  dataKey: string;
  label: string;
  color: string;
  range: Range;
  unit?: string;
}) {
  const points = data.map(p => ({
    ...p,
    label: formatLabel(p.ts, range),
  }));
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <p className="mb-3 text-sm font-medium text-slate-600">{label}</p>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={points} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
          <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 10 }} unit={unit} width={40} />
          <Tooltip
            labelStyle={{ fontSize: 11 }}
            contentStyle={{ fontSize: 11 }}
            formatter={(v) => [`${v}${unit}`, label]}
          />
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

export default function RoomDetail({ data }: { data: RoomDetailData }) {
  const router = useRouter();
  const { room, chartPoints, cleanings, openIncidents, range } = data;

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
        <div className="grid gap-4">
          <SimpleChart data={chartPoints} dataKey="voc" label="Indeks Bau (VOC)" color="#ef4444" range={range} />
          <SimpleChart data={chartPoints} dataKey="usage" label="Total Pemakaian Kumulatif" color="#3b82f6" range={range} unit=" kali" />
          {chartPoints.some(p => p.tank !== null) && (
            <SimpleChart data={chartPoints} dataKey="tank" label="Level Air Tandon" color="#10b981" range={range} unit="%" />
          )}
        </div>
      )}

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
