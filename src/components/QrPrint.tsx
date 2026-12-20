"use client";

import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import Mark from "./Mark";
import { IconArrowLeft, IconPrint } from "./icons";

export default function QrPrint({
  url,
  roomName,
  roomId,
}: {
  url: string;
  roomName: string;
  roomId: string;
}) {
  return (
    <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 md:px-8 md:pt-8 print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/dashboard/rooms/${roomId}`}
          className="inline-flex items-center gap-2 rounded-full bg-white py-2 pl-3 pr-4 text-sm font-semibold shadow-card"
        >
          <IconArrowLeft /> {roomName}
        </Link>
        <button onClick={() => window.print()} className="btn-primary">
          <IconPrint /> Cetak
        </button>
      </div>
      <p className="mt-3 max-w-prose text-sm text-muted print:hidden">
        Tempel di pintu masuk toilet. Jamaah memindai kode ini untuk melihat status dan melapor
        bila toilet kotor.
      </p>

      {/* Lembar cetak: ukuran kira-kira A5 */}
      <div className="mx-auto mt-8 flex max-w-sm flex-col items-center rounded-[2rem] bg-white px-8 pb-8 pt-7 text-center shadow-lift ring-1 ring-line print:mt-0 print:shadow-none print:ring-2 print:ring-ink">
        <div className="flex items-center gap-2">
          <Mark className="h-6 w-6" />
          <span className="text-sm font-extrabold tracking-tight">PHANTOM</span>
        </div>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight">{roomName}</h1>
        <p className="mt-2 text-base text-muted">Toilet kotor? Pindai untuk melapor ke marbot.</p>

        <div className="mt-6 rounded-3xl bg-iris-soft p-4"><div className="rounded-2xl bg-white p-3">
          <QRCodeSVG value={url} size={200} level="M" fgColor="#1b1c3a" />
        </div></div>

        <p className="mt-5 text-sm font-medium">Jagalah kebersihan, sebagian dari iman.</p>
        <p className="mt-3 break-all text-xs text-faint">{url}</p>
      </div>
    </main>
  );
}
