"use client";

import { motion } from "motion/react";
import Mark from "@/components/Mark";
import { Item, Stagger } from "@/components/motion";
import { IconBroom, IconCheck, IconSettings, IconSparkle } from "@/components/icons";
import ReportButton from "./ReportButton";

// Teks untuk jamaah, dari sudut pandang orang yang berdiri di depan pintu toilet.
const VIEW: Record<
  string,
  { title: string; body: string; color: string; soft: string; icon: React.ReactNode; canReport: boolean }
> = {
  BERSIH: {
    title: "Toilet bersih",
    body: "Silakan digunakan. Bila menemukan yang kotor, laporkan di bawah.",
    color: "text-jade",
    soft: "bg-jade-soft",
    icon: <IconCheck width={44} height={44} strokeWidth={2.2} />,
    canReport: true,
  },
  PERLU_DIBERSIHKAN: {
    title: "Perlu dibersihkan",
    body: "Sensor mendeteksi toilet ini perlu dibersihkan. Marbot akan segera diberi tahu.",
    color: "text-saffron",
    soft: "bg-saffron-soft",
    icon: <IconBroom width={44} height={44} strokeWidth={2} />,
    canReport: true,
  },
  MENUNGGU_KONFIRMASI: {
    title: "Sedang dibersihkan",
    body: "Marbot sudah diberi tahu dan sedang menanganinya. Terima kasih atas kesabarannya.",
    color: "text-saffron",
    soft: "bg-saffron-soft",
    icon: <IconBroom width={44} height={44} strokeWidth={2} />,
    canReport: false,
  },
  VERIFIKASI: {
    title: "Baru dibersihkan",
    body: "Toilet baru saja dibersihkan. Sensor sedang memastikan udaranya sudah segar.",
    color: "text-iris",
    soft: "bg-iris-soft",
    icon: <IconSparkle width={44} height={44} strokeWidth={2} />,
    canReport: false,
  },
  PEMELIHARAAN: {
    title: "Dalam pemeliharaan",
    body: "Sensor toilet ini sedang dikalibrasi. Laporan sementara tidak dibuka.",
    color: "text-muted",
    soft: "bg-tile",
    icon: <IconSettings width={44} height={44} strokeWidth={1.8} />,
    canReport: false,
  },
};

export default function PublicStatus({
  roomId,
  roomName,
  state,
}: {
  roomId: string;
  roomName: string;
  state: string;
}) {
  const v = VIEW[state] ?? VIEW.BERSIH;
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 pb-8 pt-6 md:justify-center md:py-12">
      <Stagger className="flex flex-1 flex-col md:flex-none">
        <Item className="flex items-center gap-2">
          <Mark className="h-8 w-8" />
          <span className="text-sm font-extrabold tracking-tight">PHANTOM</span>
        </Item>

        <Item className="card relative mt-6 overflow-hidden px-6 pb-8 pt-10 text-center">
          <div
            className="pointer-events-none absolute -top-24 left-1/2 h-56 w-72 -translate-x-1/2 rounded-full bg-iris/10 blur-3xl"
            aria-hidden="true"
          />
          <p className="relative text-sm font-semibold text-muted">{roomName}</p>
          <div className="relative mx-auto mt-6 grid h-28 w-28 place-items-center">
            {/* Lingkaran berdenyut pelan di belakang ikon status */}
            <motion.span
              className={`absolute inset-0 rounded-full ${v.soft}`}
              animate={{ scale: [1, 1.18, 1], opacity: [0.9, 0.35, 0.9] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
              aria-hidden="true"
            />
            <motion.span
              className={`relative grid h-24 w-24 place-items-center rounded-full ${v.soft} ${v.color}`}
              initial={{ scale: 0.4, rotate: -30, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 220, damping: 14, delay: 0.15 }}
            >
              {v.icon}
            </motion.span>
          </div>
          <h1 className="relative mt-6 text-3xl font-extrabold tracking-tight">{v.title}</h1>
          <p className="relative mx-auto mt-2 max-w-xs text-muted">{v.body}</p>
        </Item>

        <Item className="mt-6">
          {state !== "PEMELIHARAAN" && <ReportButton roomId={roomId} canReport={v.canReport} />}
        </Item>

        <Item className="mt-auto pt-10 text-center text-xs text-faint md:mt-0">
          Dipantau PHANTOM untuk menjaga kebersihan masjid.
        </Item>
      </Stagger>
    </main>
  );
}
