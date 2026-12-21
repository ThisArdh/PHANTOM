"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { LinkPendingSwap } from "./Loading";
import Mark from "./Mark";
import PushSubscribeButton from "./PushSubscribeButton";
import { IconChevron, IconChip, IconHome, IconLogout, IconQr, IconSettings } from "./icons";

const LINKS = [
  { href: "/dashboard", label: "Beranda", icon: IconHome },
  { href: "/dashboard/devices", label: "Perangkat", icon: IconChip },
  { href: "/dashboard/settings", label: "Pengaturan", icon: IconSettings },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") {
    return pathname === "/dashboard" || pathname.startsWith("/dashboard/rooms");
  }
  return pathname.startsWith(href);
}

const pill = { type: "spring", stiffness: 420, damping: 34 } as const;

export default function AppNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [qrOpen, setQrOpen] = useState(false);

  // Tutup lembar QR setiap kali halaman berganti.
  useEffect(() => setQrOpen(false), [pathname]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      {/* Bar atas (ponsel) */}
      <header className="sticky top-0 z-30 border-b border-white/60 bg-paper/75 backdrop-blur-xl md:hidden print:hidden">
        <div className="flex items-center gap-3 px-4 py-3">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <Mark />
            <span className="text-[15px] font-extrabold tracking-tight">PHANTOM</span>
          </Link>
          <div className="ml-auto">
            <PushSubscribeButton />
          </div>
        </div>
      </header>

      {/* Sidebar (tablet & desktop): ikon saja di md, berlabel di lg */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-20 flex-col border-r border-white/70 bg-white/70 px-3 py-5 backdrop-blur-xl md:flex lg:w-64 lg:px-4 print:hidden">
        <Link href="/dashboard" className="flex items-center gap-3 px-1.5 lg:px-2">
          <Mark className="h-10 w-10" />
          <span className="hidden text-lg font-extrabold tracking-tight lg:inline">PHANTOM</span>
        </Link>

        <nav aria-label="Navigasi utama" className="mt-8 flex flex-col gap-1">
          {LINKS.map((l) => {
            const active = isActive(pathname, l.href);
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                title={l.label}
                className={`relative flex items-center justify-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition-colors lg:justify-start ${
                  active ? "text-white" : "text-muted hover:bg-tile hover:text-ink"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="side-pill"
                    transition={pill}
                    className="absolute inset-0 rounded-2xl bg-iris shadow-[0_10px_22px_-12px_rgb(91_91_246/0.9)]"
                  />
                )}
                <Icon width={20} height={20} className="relative shrink-0" />
                <span className="relative hidden lg:inline">{l.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Kartu QR (lg) / tombol QR bulat (md) */}
        <motion.button
          type="button"
          onClick={() => setQrOpen(true)}
          aria-haspopup="dialog"
          aria-label="Buka QR jamaah"
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.97 }}
          transition={pill}
          className="relative mt-8 grid h-12 w-12 place-items-center self-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#2b2c5c] to-ink text-white shadow-lift lg:block lg:h-auto lg:w-full lg:p-4 lg:text-left"
        >
          <span className="pointer-events-none absolute -right-8 -top-10 hidden h-28 w-28 rounded-full bg-iris/50 blur-2xl lg:block" aria-hidden="true" />
          <IconQr width={22} height={22} className="relative lg:hidden" />
          <span className="relative hidden lg:block">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10">
              <IconQr width={20} height={20} />
            </span>
            <span className="mt-3 block font-bold">QR untuk jamaah</span>
            <span className="mt-0.5 block text-xs text-white/60">Cetak dan tempel di pintu toilet supaya jamaah bisa melapor.</span>
            <span className="mt-3 inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-bold text-ink">
              Pilih ruangan
            </span>
          </span>
        </motion.button>

        <div className="mt-auto flex flex-col items-center gap-2 lg:items-stretch">
          <PushSubscribeButton />
          <button
            onClick={handleLogout}
            title="Keluar"
            className="flex items-center justify-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold text-muted transition-colors hover:bg-clay-soft hover:text-clay lg:justify-start"
          >
            <IconLogout width={20} height={20} />
            <span className="hidden lg:inline">Keluar</span>
          </button>
        </div>
      </aside>

      {/* Tab bar bawah (ponsel): Beranda, Perangkat, [QR], Pengaturan, Keluar */}
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-3 bottom-3 z-30 flex items-stretch rounded-[1.75rem] border border-white/70 bg-white/85 p-1.5 shadow-lift backdrop-blur-xl md:hidden print:hidden"
        style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
      >
        <TabLink link={LINKS[0]} active={isActive(pathname, LINKS[0].href)} />
        <TabLink link={LINKS[1]} active={isActive(pathname, LINKS[1].href)} />
        <div className="relative flex flex-1 justify-center">
          <motion.button
            type="button"
            onClick={() => setQrOpen(true)}
            aria-label="Buka QR jamaah"
            aria-haspopup="dialog"
            whileTap={{ scale: 0.9 }}
            whileHover={{ scale: 1.05 }}
            transition={pill}
            className="absolute -top-7 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[#7c7cff] to-iris-deep text-white shadow-fab ring-4 ring-paper"
          >
            <IconQr width={24} height={24} />
          </motion.button>
          <span className="mt-auto pb-1 text-[11px] font-semibold text-faint">QR</span>
        </div>
        <TabLink link={LINKS[2]} active={isActive(pathname, LINKS[2].href)} />
        <button
          type="button"
          onClick={handleLogout}
          className="relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold text-faint active:text-clay"
        >
          <IconLogout width={22} height={22} />
          Keluar
        </button>
      </nav>

      <QrSheet open={qrOpen} onClose={() => setQrOpen(false)} />
    </>
  );
}

function TabLink({ link, active }: { link: (typeof LINKS)[number]; active: boolean }) {
  const Icon = link.icon;
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition-colors ${
        active ? "text-iris" : "text-faint"
      }`}
    >
      {active && (
        <motion.span layoutId="tab-pill" transition={pill} className="absolute inset-0 rounded-2xl bg-iris-soft" />
      )}
      <motion.span className="relative" animate={{ y: active ? -1 : 0, scale: active ? 1.08 : 1 }} transition={pill}>
        <Icon width={22} height={22} />
      </motion.span>
      <span className="relative">{link.label}</span>
    </Link>
  );
}

/** Lembar bawah berisi daftar ruangan; pilih satu untuk membuka lembar QR-nya. */
function QrSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [rooms, setRooms] = useState<{ id: string; name: string }[] | null>(null);
  const [desktop, setDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!open || rooms) return;
    const supabase = createClient();
    supabase
      .from("rooms")
      .select("id, name")
      .order("name")
      .then(({ data }) => setRooms((data ?? []) as { id: string; name: string }[]));
  }, [open, rooms]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            key="sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Pilih ruangan untuk QR jamaah"
            className={
              desktop
                ? "fixed left-1/2 top-[18vh] z-50 w-[26rem] -ml-[13rem] rounded-[1.75rem] bg-white p-6 shadow-lift"
                : "fixed inset-x-0 bottom-0 z-50 rounded-t-[2rem] bg-white px-5 pt-3 shadow-lift"
            }
            style={desktop ? undefined : { paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
            initial={desktop ? { opacity: 0, scale: 0.92, y: 16 } : { y: "100%" }}
            animate={desktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={desktop ? { opacity: 0, scale: 0.95, y: 8 } : { y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            drag={desktop ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (!desktop && (info.offset.y > 90 || info.velocity.y > 500)) onClose();
            }}
          >
            {!desktop && <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" aria-hidden="true" />}
            <h2 className="text-lg font-extrabold">QR untuk jamaah</h2>
            <p className="text-sm text-muted">Pilih ruangan, lalu cetak dan tempel di pintunya.</p>
            <ul className="mt-4 space-y-2">
              {rooms === null
                ? [0, 1].map((i) => <li key={i} className="h-16 animate-pulse rounded-2xl bg-tile" />)
                : rooms.map((r, i) => (
                    <motion.li
                      key={r.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 * i, type: "spring", stiffness: 300, damping: 26 }}
                    >
                      <Link
                        href={`/dashboard/rooms/${r.id}/qr`}
                        className="flex items-center gap-3 rounded-2xl bg-tile p-3 transition-colors hover:bg-iris-soft active:bg-iris-soft"
                      >
                        <span className="icon-tile bg-white text-iris shadow-card">
                          <IconQr width={20} height={20} />
                        </span>
                        <span className="flex-1 font-semibold">{r.name}</span>
                        <span className="text-faint">
                          <LinkPendingSwap>
                            <IconChevron />
                          </LinkPendingSwap>
                        </span>
                      </Link>
                    </motion.li>
                  ))}
              {rooms !== null && rooms.length === 0 && (
                <li className="rounded-2xl bg-tile p-4 text-sm text-muted">Belum ada ruangan terdaftar.</li>
              )}
            </ul>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
