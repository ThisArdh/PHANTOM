"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Mark from "./Mark";
import PushSubscribeButton from "./PushSubscribeButton";

const LINKS = [
  { href: "/dashboard", label: "Ruangan" },
  { href: "/dashboard/devices", label: "Perangkat" },
  { href: "/dashboard/settings", label: "Pengaturan" },
];

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") {
    return pathname === "/dashboard" || pathname.startsWith("/dashboard/rooms");
  }
  return pathname.startsWith(href);
}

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
    <header className="border-b border-line bg-white print:hidden">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/dashboard" className="flex items-center gap-2">
          <Mark />
          <span className="text-[15px] font-extrabold tracking-tight">PHANTOM</span>
        </Link>

        <nav aria-label="Navigasi utama" className="order-3 -mx-1 flex w-full gap-1 sm:order-none sm:w-auto">
          {LINKS.map((l) => {
            const active = isActive(pathname, l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-jade-soft text-jade-deep"
                    : "text-muted hover:bg-tile hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <PushSubscribeButton />
          <button
            onClick={handleLogout}
            className="rounded-md px-2.5 py-1.5 text-sm font-medium text-muted hover:bg-tile hover:text-ink"
          >
            Keluar
          </button>
        </div>
      </div>
    </header>
  );
}
