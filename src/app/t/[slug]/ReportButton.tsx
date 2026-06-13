"use client";

import { useState } from "react";

type Status = "idle" | "loading" | "done" | "cooldown" | "error";

export default function ReportButton({
  roomId,
  canReport,
}: {
  roomId: string;
  canReport: boolean;
}) {
  const [status, setStatus] = useState<Status>("idle");

  async function handleReport() {
    setStatus("loading");
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ roomId }),
      });
      if (res.ok) {
        setStatus("done");
      } else if (res.status === 429) {
        setStatus("cooldown");
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="rounded-xl bg-emerald-50 px-4 py-5 text-center">
        <p className="text-2xl">✅</p>
        <p className="mt-2 font-semibold text-emerald-700">Laporan diterima</p>
        <p className="mt-1 text-sm text-emerald-600">
          Marbot sudah diinformasikan. Terima kasih.
        </p>
      </div>
    );
  }

  if (status === "cooldown") {
    return (
      <div className="rounded-xl bg-amber-50 px-4 py-5 text-center">
        <p className="text-2xl">⏳</p>
        <p className="mt-2 font-semibold text-amber-700">Laporan sudah diterima</p>
        <p className="mt-1 text-sm text-amber-600">
          Marbot sudah diberi tahu sebelumnya. Silakan tunggu.
        </p>
      </div>
    );
  }

  if (!canReport) {
    return (
      <div className="rounded-xl bg-slate-50 px-4 py-5 text-center">
        <p className="text-sm text-slate-400">Toilet sedang dalam proses pembersihan.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {status === "error" && (
        <p className="text-center text-xs text-red-500">Gagal mengirim laporan. Coba lagi.</p>
      )}
      <button
        onClick={handleReport}
        disabled={status === "loading"}
        className="w-full rounded-xl bg-red-500 py-3 text-base font-semibold text-white shadow-sm transition-opacity hover:bg-red-600 disabled:opacity-50"
      >
        {status === "loading" ? "Mengirim…" : "Laporkan Kotor"}
      </button>
    </div>
  );
}
