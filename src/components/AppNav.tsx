"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { createClient } from "@/lib/supabase/client";
import Mark from "./Mark";
import PushSubscribeButton from "./PushSubscribeButton";
import { IconChip, IconHome, IconLogout, IconSettings } from "./icons";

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
              className="grid h-10 w-10 place-items-center rounded-full bg-white text-muted shadow-card transition-colors hover:text-clay active:scale-95"
            >
              <IconLogout />
            </button>
          </div>
        </div>
      </header>

      {/* Tab bar bawah (ponsel) */}
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-3 bottom-3 z-30 flex justify-around rounded-[1.75rem] border border-white/70 bg-white/85 p-1.5 shadow-lift backdrop-blur-xl sm:hidden print:hidden"
        style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
      >
        {LINKS.map((l) => {
          const active = isActive(pathname, l.href);
          const Icon = l.icon;
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition-colors ${
                active ? "text-iris" : "text-faint"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="tab-pill"
                  transition={pill}
                  className="absolute inset-0 rounded-2xl bg-iris-soft"
                />
              )}
              <motion.span
                className="relative"
                animate={{ y: active ? -1 : 0, scale: active ? 1.08 : 1 }}
                transition={pill}
              >
                <Icon width={22} height={22} />
              </motion.span>
              <span className="relative">{l.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
