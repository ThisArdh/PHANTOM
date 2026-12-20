"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { IconArrowRight, IconClock } from "@/components/icons";

type Status = "idle" | "loading" | "done" | "cooldown" | "error";

/** Centang yang "digambar" saat laporan terkirim. */
function DrawnCheck() {
  return (
    <svg viewBox="0 0 52 52" className="h-14 w-14" aria-hidden="true">
      <motion.circle
        cx="26"
        cy="26"
        r="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
      />
      <motion.path
        d="M15 27l7 7 15-16"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.4, ease: "easeOut", delay: 0.45 }}
      />
    </svg>
  );
}

const swap = {
  initial: { opacity: 0, y: 16, scale: 0.96 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -12, scale: 0.96 },
  transition: { type: "spring", stiffness: 260, damping: 24 },
} as const;

export default function ReportButton({ roomId, canReport }: { roomId: string; canReport: boolean }) {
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

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status === "done" ? (
        <motion.div key="done" {...swap} role="status" className="card flex flex-col items-center px-6 py-7 text-center text-jade">
          <DrawnCheck />
          <p className="mt-3 text-lg font-extrabold text-ink">Laporan terkirim</p>
          <p className="mt-1 text-sm text-muted">
            Marbot sudah diberi tahu. Terima kasih sudah ikut menjaga kebersihan masjid.
          </p>
        </motion.div>
      ) : status === "cooldown" ? (
        <motion.div key="cool" {...swap} role="status" className="card flex items-start gap-3 px-5 py-5">
          <span className="icon-tile bg-saffron-soft text-saffron">
            <IconClock width={20} height={20} />
          </span>
          <div>
            <p className="font-bold">Sudah dilaporkan</p>
            <p className="mt-0.5 text-sm text-muted">
              Toilet ini baru saja dilaporkan dan marbot sudah diberi tahu. Tidak perlu melapor lagi.
            </p>
          </div>
        </motion.div>
      ) : !canReport ? (
        <motion.p key="no" {...swap} className="text-center text-sm text-muted">
          Marbot sudah menangani toilet ini, jadi laporan baru belum diperlukan.
        </motion.p>
      ) : (
        <motion.div key="form" {...swap}>
          <p className="text-center text-sm text-muted">Menemukan toilet kotor, bau, atau air tidak mengalir?</p>
          <motion.button
            onClick={handleReport}
            disabled={status === "loading"}
            whileTap={{ scale: 0.97 }}
            className="btn-dark mt-3 w-full rounded-2xl py-4 text-base"
          >
            {status === "loading" ? (
              <>
                <motion.span
                  className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                />
                Mengirim laporan…
              </>
            ) : (
              <>
                Laporkan toilet kotor <IconArrowRight />
              </>
            )}
          </motion.button>
          <AnimatePresence mode="wait" initial={false}>
            {status === "error" ? (
              <motion.p key="err" {...swap} role="alert" className="mt-3 text-center text-sm text-clay">
                Laporan belum terkirim. Periksa koneksi internet lalu tekan sekali lagi.
              </motion.p>
            ) : (
              <motion.p key="hint" {...swap} className="mt-3 text-center text-xs text-faint">
                Tanpa nama, tanpa login. Marbot menerima pesan Telegram.
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
