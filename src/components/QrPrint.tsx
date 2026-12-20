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
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6 print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={`/dashboard/rooms/${roomId}`}
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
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
      <div className="mx-auto mt-8 flex max-w-sm flex-col items-center rounded-3xl border-2 border-ink bg-white px-8 pb-8 pt-7 text-center print:mt-0 print:border-[3px]">
        <div className="flex items-center gap-2">
          <Mark className="h-6 w-6" />
          <span className="text-sm font-extrabold tracking-tight">PHANTOM</span>
        </div>
        <h1 className="mt-5 text-3xl font-extrabold tracking-tight">{roomName}</h1>
        <p className="mt-2 text-base text-muted">Toilet kotor? Pindai untuk melapor ke marbot.</p>

        <div className="mt-6 rounded-2xl border border-line p-4">
          <QRCodeSVG value={url} size={208} level="M" fgColor="#17302b" />
        </div>

        <p className="mt-5 text-sm font-medium">Jagalah kebersihan, sebagian dari iman.</p>
        <p className="mt-3 break-all text-xs text-faint">{url}</p>
      </div>
    </main>
  );
}
