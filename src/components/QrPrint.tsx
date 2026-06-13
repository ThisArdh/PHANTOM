"use client";

import { QRCodeSVG } from "qrcode.react";

export default function QrPrint({ url, roomName }: { url: string; roomName: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white p-8 print:p-4">
      <div className="flex flex-col items-center gap-6 rounded-2xl border-2 border-dashed border-slate-300 p-10 print:border-slate-400">
        <p className="text-sm font-medium uppercase tracking-widest text-slate-400">
          Pantau Toilet Masjid
        </p>
        <h1 className="text-center text-3xl font-bold">{roomName}</h1>

        <QRCodeSVG value={url} size={220} level="M" />

        <div className="text-center">
          <p className="text-sm font-medium text-slate-600">Scan untuk melaporkan kotor</p>
          <p className="mt-1 break-all text-xs text-slate-400">{url}</p>
        </div>
      </div>

      <button
        onClick={() => window.print()}
        className="mt-8 rounded-xl bg-slate-800 px-6 py-2.5 text-sm font-medium text-white hover:bg-slate-700 print:hidden"
      >
        Cetak
      </button>
    </main>
  );
}
