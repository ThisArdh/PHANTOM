"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, useTransition } from "react";
import { addRecipient, deleteRecipient, toggleRecipient, upsertSetting } from "@/app/actions";
import {
  SETTING_DEFS,
  SETTING_GROUPS,
  type RecipientRow,
  type SettingDef,
  type SettingGroup,
  type SettingsPageData,
} from "@/lib/settingsData";
import { Spinner } from "./Loading";
import Mark from "./Mark";
import { CountUp, Item, Stagger, spring } from "./motion";
import {
  IconBell,
  IconBroom,
  IconCheck,
  IconChevronDown,
  IconChip,
  IconDownload,
  IconMoon,
  IconPlus,
  IconUsers,
} from "./icons";

// ─── Baris isian ──────────────────────────────────────────────────────────────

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
      setTimeout(() => setFlash(false), 1800);
    });
  }

  return (
    <div className="grid gap-x-6 gap-y-2 py-3.5 sm:grid-cols-[1fr_auto] sm:items-center">
      <div>
        <label htmlFor={`s-${id}`} className="text-sm font-semibold">
          {label}
        </label>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
        <AnimatePresence>
          {error && (
            <motion.p
              role="alert"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-1 text-sm text-clay"
            >
              {error}
            </motion.p>
          )}
        </AnimatePresence>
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
            className={`field ${wide ? "w-44" : "w-36"} ${unit ? "pr-16" : ""}`}
            {...inputProps}
          />
          {unit && (
            <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-faint">
              {unit}
            </span>
          )}
        </div>
        <div className="w-[6.5rem]">
          <AnimatePresence mode="wait" initial={false}>
            {dirty ? (
              <motion.button
                key="save"
                type="submit"
                disabled={pending}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                className="btn-primary w-full"
              >
                {pending ? <Spinner /> : "Simpan"}
              </motion.button>
            ) : flash ? (
              <motion.span
                key="ok"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-1 text-sm font-semibold text-jade"
              >
                <IconCheck /> Tersimpan
              </motion.span>
            ) : null}
          </AnimatePresence>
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

// ─── Menu lipat ───────────────────────────────────────────────────────────────

function MenuSection({
  icon,
  tone,
  title,
  intro,
  badge,
  open,
  onToggle,
  children,
}: {
  icon: React.ReactNode;
  tone: string;
  title: string;
  intro: string;
  badge?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <Item className="card overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-tile/60 sm:p-5"
      >
        <span className={`icon-tile ${tone}`}>{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">{title}</span>
          <span className="block truncate text-sm text-muted">{intro}</span>
        </span>
        {badge && <span className="chip bg-iris-soft text-iris">{badge}</span>}
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={spring} className="text-faint">
          <IconChevronDown width={20} height={20} />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 32 }}
          >
            <div className="border-t border-line px-4 pb-4 sm:px-5 sm:pl-[4.75rem]">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </Item>
  );
}

// ─── Penerima ─────────────────────────────────────────────────────────────────

function Switch({ on, disabled, label, onChange }: { on: boolean; disabled?: boolean; label: string; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative flex h-7 w-12 items-center rounded-full p-0.5 transition-colors duration-300 disabled:opacity-50 ${
        on ? "bg-iris" : "bg-line"
      } ${on ? "justify-end" : "justify-start"}`}
    >
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className="h-6 w-6 rounded-full bg-white shadow" />
    </button>
  );
}

function RecipientItem({ r }: { r: RecipientRow }) {
  const [pending, start] = useTransition();
  const [active, setActive] = useState(r.active);
  const [error, setError] = useState<string | null>(null);

  function run(fn: () => Promise<unknown>, rollback?: () => void) {
    setError(null);
    start(async () => {
      try {
        await fn();
      } catch (err) {
        rollback?.();
        setError((err as Error).message);
      }
    });
  }

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 30 }}
      className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3"
    >
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${
          r.role === "marbot" ? "bg-saffron-soft text-saffron-deep" : "bg-iris-soft text-iris"
        }`}
        aria-hidden="true"
      >
        {r.name.trim().charAt(0).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className={`font-semibold ${active ? "" : "text-muted"}`}>{r.name}</p>
        <p className="text-xs text-faint">
          {r.role === "marbot" ? "Marbot" : "Pengurus"}, chat ID {r.chat_id}
        </p>
        {error && <p className="text-sm text-clay">{error}</p>}
      </div>
      <Switch
        on={active}
        disabled={pending}
        label={`Kirim notifikasi ke ${r.name}`}
        onChange={() => {
          const next = !active;
          setActive(next);
          run(() => toggleRecipient(r.id, next), () => setActive(!next));
        }}
      />
      <button
        type="button"
        onClick={() => {
          if (confirm(`Hapus ${r.name} dari daftar penerima?`)) run(() => deleteRecipient(r.id));
        }}
        disabled={pending}
        className="rounded-xl px-2.5 py-1.5 text-sm font-medium text-muted transition-colors hover:bg-clay-soft hover:text-clay"
      >
        Hapus
      </button>
    </motion.li>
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
    <form key={key} action={handleSubmit} className="mt-3 rounded-2xl bg-tile p-4">
      <p className="text-sm font-semibold">Tambah penerima</p>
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
          {pending ? <Spinner /> : <IconPlus />} {pending ? "Menambah…" : "Tambah"}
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
    <div className="flex flex-wrap items-end gap-3 pt-4">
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

// ─── Halaman ──────────────────────────────────────────────────────────────────

const GROUP_STYLE: Record<SettingGroup, { icon: React.ReactNode; tone: string }> = {
  kotor: { icon: <IconBroom width={20} height={20} />, tone: "bg-saffron-soft text-saffron" },
  notif: { icon: <IconBell width={20} height={20} />, tone: "bg-iris-soft text-iris" },
  sholat: { icon: <IconMoon width={20} height={20} />, tone: "bg-water-soft text-water" },
  perangkat: { icon: <IconChip width={20} height={20} />, tone: "bg-jade-soft text-jade" },
};

export default function SettingsPanel({ data }: { data: SettingsPageData }) {
  const v = data.values;
  const [open, setOpen] = useState<string | null>("kotor");
  const toggle = (id: string) => setOpen((cur) => (cur === id ? null : id));
  const activeRecipients = data.recipients.filter((r) => r.active).length;

  return (
    <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 md:px-8 md:pt-8">
      <Stagger className="grid gap-3 lg:grid-cols-[22rem_minmax(0,1fr)] lg:items-start lg:gap-6">
        {/* Kartu header gelap — menempel di kiri pada layar lebar */}
        <Item className="relative overflow-hidden rounded-[1.75rem] bg-ink p-6 text-white shadow-lift lg:sticky lg:top-8">
          <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-iris/40 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-20 left-10 h-40 w-40 rounded-full bg-rose/20 blur-3xl" aria-hidden="true" />
          <div className="relative flex items-center gap-4">
            <Mark className="h-14 w-14" />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Pengaturan</h1>
              <p className="text-sm text-white/60">Berlaku pada pembacaan sensor berikutnya.</p>
            </div>
          </div>
          <dl className="relative mt-6 grid grid-cols-3 divide-x divide-white/10 rounded-2xl bg-white/[0.07] py-3 text-center">
            {[
              { label: "Ruangan", value: data.roomCount },
              { label: "Perangkat", value: data.deviceCount },
              { label: "Penerima aktif", value: activeRecipients },
            ].map((s) => (
              <div key={s.label}>
                <dd className="text-2xl font-extrabold">
                  <CountUp value={s.value} />
                </dd>
                <dt className="text-xs text-white/60">{s.label}</dt>
              </div>
            ))}
          </dl>
        </Item>

        <div className="space-y-3">
        {SETTING_GROUPS.map((g) => (
          <MenuSection
            key={g.id}
            icon={GROUP_STYLE[g.id].icon}
            tone={GROUP_STYLE[g.id].tone}
            title={g.title}
            intro={g.intro}
            open={open === g.id}
            onToggle={() => toggle(g.id)}
          >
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
          </MenuSection>
        ))}

        <MenuSection
          icon={<IconUsers width={20} height={20} />}
          tone="bg-rose-soft text-rose"
          title="Penerima Telegram"
          intro="Siapa yang menerima notifikasi"
          badge={`${data.recipients.length}`}
          open={open === "penerima"}
          onToggle={() => toggle("penerima")}
        >
          <p className="pt-3 text-sm text-muted">
            Marbot menerima permintaan pembersihan dan insiden fisik. Pengurus menerima laporan perangkat offline dan
            rekap mingguan.
          </p>
          {data.recipients.length === 0 ? (
            <p className="py-3 text-sm text-muted">
              Belum ada penerima. Tambahkan minimal satu marbot supaya notifikasi terkirim.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              <AnimatePresence initial={false}>
                {data.recipients.map((r) => (
                  <RecipientItem key={r.id} r={r} />
                ))}
              </AnimatePresence>
            </ul>
          )}
          <AddRecipientForm />
        </MenuSection>

        <MenuSection
          icon={<IconDownload width={20} height={20} />}
          tone="bg-tile text-muted"
          title="Unduh data"
          intro="CSV untuk Excel atau Google Sheets"
          open={open === "unduh"}
          onToggle={() => toggle("unduh")}
        >
          <ExportSection />
        </MenuSection>
        </div>
      </Stagger>
    </main>
  );
}
