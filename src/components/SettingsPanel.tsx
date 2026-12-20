"use client";

import { useState, useTransition } from "react";
import {
  addRecipient,
  deleteRecipient,
  toggleRecipient,
  upsertSetting,
} from "@/app/actions";
import {
  SETTING_DEFS,
  SETTING_GROUPS,
  type RecipientRow,
  type SettingDef,
  type SettingsPageData,
} from "@/lib/settingsData";
import { IconCheck, IconDownload, IconPlus } from "./icons";

/** Satu baris pengaturan: label + penjelasan di kiri, isian + tombol simpan di kanan. */
function FieldRow({
  id,
  label,
  hint,
  unit,
  initial,
  inputProps,
  wide = false,
}: {
  id: string;
  label: string;
  hint?: string;
  unit?: string;
  initial: string;
  inputProps: React.InputHTMLAttributes<HTMLInputElement>;
  wide?: boolean;
}) {
  const [saved, setSaved] = useState(initial);
  const [local, setLocal] = useState(initial);
  const [flash, setFlash] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const dirty = local !== saved;

  function save() {
    setError(null);
    start(async () => {
      try {
        await upsertSetting(id, local.trim());
      } catch (err) {
        setError((err as Error).message);
        return;
      }
      setSaved(local.trim());
      setFlash(true);
      setTimeout(() => setFlash(false), 2000);
    });
  }

  return (
    <div className="grid gap-x-6 gap-y-2 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
      <div>
        <label htmlFor={`s-${id}`} className="font-medium">
          {label}
        </label>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
        {error && (
          <p role="alert" className="mt-1 text-sm text-clay">
            {error}
          </p>
        )}
      </div>
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (dirty) save();
        }}
      >
        <div className="relative">
          <input
            id={`s-${id}`}
            value={local}
            onChange={(e) => setLocal(e.target.value)}
            className={`field ${wide ? "w-40" : "w-32"} ${unit ? "pr-16" : ""}`}
            {...inputProps}
          />
          {unit && (
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-faint">
              {unit}
            </span>
          )}
        </div>
        <div className="w-24">
          {dirty ? (
            <button type="submit" disabled={pending} className="btn-primary w-full">
              {pending ? "Menyimpan…" : "Simpan"}
            </button>
          ) : flash ? (
            <span className="flex items-center gap-1 text-sm font-medium text-jade">
              <IconCheck /> Tersimpan
            </span>
          ) : null}
        </div>
      </form>
    </div>
  );
}

function NumberRow({ def, value }: { def: SettingDef; value: string }) {
  return (
    <FieldRow
      id={def.key}
      label={def.label}
      hint={def.hint}
      unit={def.unit}
      initial={value}
      inputProps={{ type: "number", min: def.min, step: def.step, inputMode: "decimal", required: true }}
    />
  );
}

function Section({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-x-10 gap-y-2 border-t border-line py-8 md:grid-cols-[16rem_1fr]">
      <div>
        <h2 className="text-lg font-bold leading-snug">{title}</h2>
        {intro && <p className="mt-1.5 text-sm text-muted">{intro}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function RecipientItem({ r }: { r: RecipientRow }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(fn: () => Promise<unknown>) {
    setError(null);
    start(async () => {
      try {
        await fn();
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
      <div className="min-w-0 flex-1">
        <p className={`font-medium ${r.active ? "" : "text-muted"}`}>{r.name}</p>
        <p className="text-sm text-faint">
          {r.role === "marbot" ? "Marbot" : "Pengurus"}, chat ID {r.chat_id}
        </p>
        {error && <p className="text-sm text-clay">{error}</p>}
      </div>
      <div className="flex items-center gap-2 text-sm text-muted">
        <button
          type="button"
          role="switch"
          aria-checked={r.active}
          aria-label={`Kirim notifikasi ke ${r.name}`}
          disabled={pending}
          onClick={() => run(() => toggleRecipient(r.id, !r.active))}
          className={`relative h-6 w-10 rounded-full transition-colors disabled:opacity-50 ${
            r.active ? "bg-jade" : "bg-line"
          }`}
        >
          <span
            className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
              r.active ? "translate-x-[18px]" : "translate-x-0.5"
            }`}
          />
        </button>
        <span className="w-16">{r.active ? "Menerima" : "Dijeda"}</span>
      </div>
      <button
        type="button"
        onClick={() => {
          if (confirm(`Hapus ${r.name} dari daftar penerima?`)) run(() => deleteRecipient(r.id));
        }}
        disabled={pending}
        className="rounded-md px-2 py-1 text-sm text-muted hover:bg-clay-soft hover:text-clay"
      >
        Hapus
      </button>
    </li>
  );
}

function AddRecipientForm() {
  const [pending, start] = useTransition();
  const [key, setKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    setError(null);
    start(async () => {
      try {
        await addRecipient(formData);
      } catch (err) {
        setError((err as Error).message);
        return;
      }
      setKey((k) => k + 1);
    });
  }

  return (
    <form key={key} action={handleSubmit} className="mt-4 rounded-xl bg-tile p-4">
      <p className="font-medium">Tambah penerima</p>
      <p className="mt-0.5 text-sm text-muted">
        Minta orangnya mengirim pesan ke bot dulu, lalu ambil chat ID-nya dari @userinfobot.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_9rem_auto]">
        <input name="name" placeholder="Nama" aria-label="Nama" required className="field" />
        <input
          name="chat_id"
          placeholder="Chat ID"
          aria-label="Chat ID Telegram"
          inputMode="numeric"
          pattern="-?[0-9]+"
          required
          className="field"
        />
        <select name="role" aria-label="Peran" className="field">
          <option value="marbot">Marbot</option>
          <option value="pengurus">Pengurus</option>
        </select>
        <button type="submit" disabled={pending} className="btn-primary">
          <IconPlus /> Tambah
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-clay">
          {error}
        </p>
      )}
    </form>
  );
}

function ExportSection() {
  const today = new Date().toISOString().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10);
  const [from, setFrom] = useState(weekAgo);
  const [to, setTo] = useState(today);

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div>
        <label htmlFor="exp-from" className="mb-1 block text-sm text-muted">
          Dari
        </label>
        <input id="exp-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="field w-auto" />
      </div>
      <div>
        <label htmlFor="exp-to" className="mb-1 block text-sm text-muted">
          Sampai
        </label>
        <input id="exp-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="field w-auto" />
      </div>
      <a href={`/api/export?type=readings&from=${from}&to=${to}`} className="btn-quiet">
        <IconDownload /> Data sensor
      </a>
      <a href={`/api/export?type=cleanings&from=${from}&to=${to}`} className="btn-quiet">
        <IconDownload /> Riwayat pembersihan
      </a>
    </div>
  );
}

export default function SettingsPanel({ data }: { data: SettingsPageData }) {
  const v = data.values;
  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Pengaturan</h1>
      <p className="mt-2 max-w-prose text-sm text-muted">
        Perubahan berlaku pada pembacaan sensor berikutnya, biasanya dalam beberapa menit.
      </p>

      <div className="mt-8">
        {SETTING_GROUPS.map((g) => (
          <Section key={g.id} title={g.title} intro={g.intro}>
            <div className="divide-y divide-line">
              {g.id === "sholat" && (
                <>
                  <FieldRow
                    id="prayer_city"
                    label="Kota"
                    hint="Jadwal sholat diambil otomatis tiap hari untuk kota ini."
                    initial={v.prayer_city ?? "Jakarta"}
                    inputProps={{ type: "text", required: true, autoComplete: "address-level2" }}
                    wide
                  />
                  <FieldRow
                    id="prayer_country"
                    label="Negara"
                    initial={v.prayer_country ?? "Indonesia"}
                    inputProps={{ type: "text", required: true }}
                    wide
                  />
                  <FieldRow
                    id="prayer_method"
                    label="Metode perhitungan"
                    hint="Nomor metode Aladhan. 20 = Kemenag RI, 11 = MUIS."
                    initial={v.prayer_method ?? "11"}
                    inputProps={{ type: "number", min: 0, step: 1, required: true }}
                  />
                </>
              )}
              {SETTING_DEFS.filter((d) => d.group === g.id).map((def) => (
                <NumberRow key={def.key} def={def} value={v[def.key] ?? ""} />
              ))}
            </div>
          </Section>
        ))}

        <Section
          title="Penerima Telegram"
          intro="Marbot menerima permintaan pembersihan dan insiden fisik. Pengurus menerima laporan perangkat offline dan rekap mingguan."
        >
          {data.recipients.length === 0 ? (
            <p className="py-3 text-sm text-muted">
              Belum ada penerima. Tambahkan minimal satu marbot supaya notifikasi terkirim.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {data.recipients.map((r) => (
                <RecipientItem key={r.id} r={r} />
              ))}
            </ul>
          )}
          <AddRecipientForm />
        </Section>

        <Section title="Unduh data" intro="Berkas CSV untuk dibuka di Excel atau Google Sheets.">
          <ExportSection />
        </Section>
      </div>
    </main>
  );
}
