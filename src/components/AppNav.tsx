"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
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
      {/* Bar atas */}
      <header className="sticky top-0 z-30 border-b border-white/60 bg-paper/75 backdrop-blur-xl print:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3 sm:px-6">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <Mark />
            <span className="text-[15px] font-extrabold tracking-tight">PHANTOM</span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden rounded-2xl bg-white p-1 shadow-card sm:flex">
            {LINKS.map((l) => {
              const active = isActive(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                    active ? "text-white" : "text-muted hover:text-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      transition={pill}
                      className="absolute inset-0 rounded-xl bg-iris shadow-[0_6px_16px_-8px_rgb(91_91_246/0.9)]"
                    />
                  )}
                  <span className="relative">{l.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <PushSubscribeButton />
            <button
              onClick={handleLogout}
              aria-label="Keluar"
              title="Keluar"
              className="hidden h-10 w-10 sm:grid place-items-center rounded-full bg-white text-muted shadow-card transition-colors hover:text-clay active:scale-95"
            >
              <IconLogout />
            </button>
          </div>
        </div>
      </header>

      {/* Tab bar bawah (ponsel): Beranda, Perangkat, [QR], Pengaturan, Keluar */}
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-3 bottom-3 z-30 flex items-stretch rounded-[1.75rem] border border-white/70 bg-white/85 p-1.5 shadow-lift backdrop-blur-xl sm:hidden print:hidden"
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
            className="fixed inset-x-0 bottom-0 z-50 rounded-t-[2rem] bg-white px-5 pt-3 shadow-lift"
            style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 500) onClose();
            }}
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-line" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-extrabold">QR untuk jamaah</h2>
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
                        className="flex items-center gap-3 rounded-2xl bg-tile p-3 transition-colors active:bg-iris-soft"
                      >
                        <span className="icon-tile bg-white text-iris shadow-card">
                          <IconQr width={20} height={20} />
                        </span>
                        <span className="flex-1 font-semibold">{r.name}</span>
                        <IconChevron className="text-faint" />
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
