"use client";

import { useState } from "react";
import { IconCheck, IconClock } from "@/components/icons";

type Status = "idle" | "loading" | "done" | "cooldown" | "error";

function Notice({
  tone,
  icon,
  title,
  body,
}: {
  tone: "jade" | "saffron";
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  const cls = tone === "jade" ? "bg-jade-soft text-jade-deep" : "bg-saffron-soft text-saffron";
  return (
    <div role="status" className={`flex gap-3 rounded-2xl px-5 py-4 ${cls}`}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-sm opacity-90">{body}</p>
      </div>
    </div>
  );
}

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
      if (res.ok) setStatus("done");
      else if (res.status === 429) setStatus("cooldown");
      else setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <Notice
        tone="jade"
        icon={<IconCheck width={20} height={20} />}
        title="Laporan terkirim"
        body="Marbot sudah diberi tahu. Terima kasih sudah ikut menjaga kebersihan masjid."
      />
    );
  }

  if (status === "cooldown") {
    return (
      <Notice
        tone="saffron"
        icon={<IconClock width={20} height={20} />}
        title="Sudah dilaporkan"
        body="Toilet ini baru saja dilaporkan dan marbot sudah diberi tahu. Tidak perlu melapor lagi."
      />
    );
  }

  if (!canReport) {
    return (
      <p className="text-base text-muted">
        Marbot sudah menangani toilet ini, jadi laporan baru belum diperlukan.
      </p>
    );
  }

  return (
    <div>
      <p className="text-base">Menemukan toilet kotor, bau, atau air tidak mengalir?</p>
      <button
        onClick={handleReport}
        disabled={status === "loading"}
        className="mt-4 w-full rounded-2xl bg-clay px-6 py-4 text-lg font-bold text-white transition-colors hover:bg-clay/90 disabled:opacity-60"
      >
        {status === "loading" ? "Mengirim laporan…" : "Laporkan toilet kotor"}
      </button>
      {status === "error" ? (
        <p role="alert" className="mt-3 text-sm text-clay">
          Laporan belum terkirim. Periksa koneksi internet lalu tekan tombol sekali lagi.
        </p>
      ) : (
        <p className="mt-3 text-sm text-muted">Tanpa nama, tanpa login. Marbot menerima pesan Telegram.</p>
      )}
    </div>
  );
}
