"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  addRecipient,
  deleteRecipient,
  toggleRecipient,
  upsertSetting,
} from "@/app/actions";
import { SETTING_DEFS, type SettingsPageData, type RecipientRow } from "@/lib/settingsData";

function SettingRow({
  def,
  value,
}: {
  def: typeof SETTING_DEFS[number];
  value: string;
}) {
  const [local, setLocal] = useState(value);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  async function save() {
    start(async () => {
      try {
        await upsertSetting(def.key, local);
      } catch (err) {
        alert((err as Error).message);
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  }

  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-50 py-3 last:border-0">
      <div>
        <p className="text-sm font-medium">{def.label}</p>
        <p className="text-xs text-slate-400">{def.unit}</p>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={def.min}
          step={def.step}
          value={local}
          onChange={e => setLocal(e.target.value)}
          className="w-24 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
        />
        <button
          onClick={save}
          disabled={pending || local === value}
          className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
        >
          {saved ? "✓" : "Simpan"}
        </button>
      </div>
    </div>
  );
}

function RecipientCard({ r }: { r: RecipientRow }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
      <div>
        <p className="text-sm font-medium">{r.name}</p>
        <p className="text-xs text-slate-400">
          {r.chat_id} · {r.role}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => start(() => toggleRecipient(r.id, !r.active).catch((err: Error) => alert(err.message)))}
          disabled={pending}
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            r.active
              ? "bg-emerald-100 text-emerald-700"
              : "bg-slate-100 text-slate-500"
          }`}
        >
          {r.active ? "Aktif" : "Nonaktif"}
        </button>
        <button
          onClick={() => {
            if (confirm(`Hapus ${r.name}?`)) start(() => deleteRecipient(r.id).catch((err: Error) => alert(err.message)));
          }}
          disabled={pending}
          className="text-xs text-red-400 hover:text-red-600"
        >
          Hapus
        </button>
      </div>
    </div>
  );
}

function TextSettingRow({ settingKey, label, hint, value }: {
  settingKey: string;
  label: string;
  hint?: string;
  value: string;
}) {
  const [local, setLocal] = useState(value);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  async function save() {
    start(async () => {
      try {
        await upsertSetting(settingKey, local);
      } catch (err) {
        alert((err as Error).message);
        return;
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  }

  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-50 py-3 last:border-0">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={local}
          onChange={e => setLocal(e.target.value)}
          className="w-36 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
        />
        <button
          onClick={save}
          disabled={pending || local === value}
          className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-40"
        >
          {saved ? "✓" : "Simpan"}
        </button>
      </div>
    </div>
  );
}

function AddRecipientForm() {
  const [pending, start] = useTransition();
  const [key, setKey] = useState(0);

  async function handleSubmit(formData: FormData) {
    start(async () => {
      try {
        await addRecipient(formData);
      } catch (err) {
        alert((err as Error).message);
        return;
      }
      setKey(k => k + 1);
    });
  }

  return (
    <form key={key} action={handleSubmit} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
      <input name="chat_id" placeholder="Chat ID" required
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
      <input name="name" placeholder="Nama" required
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
      <select name="role"
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300">
        <option value="marbot">Marbot</option>
        <option value="pengurus">Pengurus</option>
      </select>
      <button type="submit" disabled={pending}
        className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white disabled:opacity-40">
        + Tambah
      </button>
    </form>
  );
}

function ExportSection() {
  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10);
  const [from, setFrom] = useState(weekAgo);
  const [to, setTo] = useState(today);

  return (
    <div className="mt-4 flex flex-wrap items-end gap-3">
      <div>
        <label className="mb-1 block text-xs text-slate-400">Dari</label>
        <input type="date" value={from} onChange={e => setFrom(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
      </div>
      <div>
        <label className="mb-1 block text-xs text-slate-400">Sampai</label>
        <input type="date" value={to} onChange={e => setTo(e.target.value)}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300" />
      </div>
      <a href={`/api/export?type=readings&from=${from}&to=${to}`} target="_blank"
        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
        ↓ Readings CSV
      </a>
      <a href={`/api/export?type=cleanings&from=${from}&to=${to}`} target="_blank"
        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
        ↓ Cleanings CSV
      </a>
    </div>
  );
}

export default function SettingsPanel({ data }: { data: SettingsPageData }) {
  return (
    <main className="mx-auto max-w-3xl p-4 sm:p-6">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <Link href="/dashboard" className="text-xs text-slate-400 hover:text-slate-600">← Dashboard</Link>
          <h1 className="mt-1 text-2xl font-bold">Pengaturan</h1>
        </div>
      </header>

      <section className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-1 text-base font-semibold">Ambang & Parameter</h2>
        <p className="mb-3 text-xs text-slate-400">Perubahan langsung berlaku pada evaluasi berikutnya.</p>
        {SETTING_DEFS.map(def => (
          <SettingRow key={def.key} def={def} value={data.values[def.key] ?? ""} />
        ))}
      </section>

      <section className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-1 text-base font-semibold">Jadwal Sholat</h2>
        <p className="mb-3 text-xs text-slate-400">
          Kota dipakai untuk cache otomatis jadwal harian via Aladhan API.
          Metode: 11 = MUIS (Asia Tenggara), lihat aladhan.com/prayer-times-api untuk pilihan lain.
        </p>
        <TextSettingRow settingKey="prayer_city" label="Kota" hint="Contoh: Jakarta" value={data.values.prayer_city ?? "Jakarta"} />
        <TextSettingRow settingKey="prayer_country" label="Negara" hint="Contoh: Indonesia" value={data.values.prayer_country ?? "Indonesia"} />
        <TextSettingRow settingKey="prayer_method" label="Metode" hint="Nomor metode Aladhan" value={data.values.prayer_method ?? "11"} />
      </section>

      <section className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-1 text-base font-semibold">Penerima Telegram</h2>
        <p className="mb-3 text-xs text-slate-400">Marbot menerima notif kotor & insiden fisik. Pengurus menerima notif offline.</p>
        <div className="flex flex-col gap-2">
          {data.recipients.map(r => <RecipientCard key={r.id} r={r} />)}
          {data.recipients.length === 0 && (
            <p className="text-sm text-slate-400">Belum ada penerima.</p>
          )}
        </div>
        <AddRecipientForm />
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-1 text-base font-semibold">Ekspor Data</h2>
        <p className="mb-1 text-xs text-slate-400">Unduh CSV per rentang tanggal.</p>
        <ExportSection />
      </section>
    </main>
  );
}
