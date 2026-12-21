"use client";

// Semua yang berhubungan dengan "sedang memuat": spinner, kerangka shimmer,
// bar progres navigasi di atas layar, dan indikator per tautan.

import { AnimatePresence, motion } from "motion/react";
import { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export function Spinner({ className = "h-4 w-4", light = true }: { className?: string; light?: boolean }) {
  return (
    <motion.span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full border-2 ${
        light ? "border-white/30 border-t-white" : "border-iris/20 border-t-iris"
      } ${className}`}
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, duration: 0.75, ease: "linear" }}
    />
  );
}

/** Blok kerangka. Pakai className untuk ukuran & bentuk. */
export function Bone({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

/** Pembungkus halaman kerangka: muncul halus (tidak berkedip bila muatnya cepat). */
export function SkeletonPage({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <main
      className="mx-auto max-w-6xl animate-appear px-4 pt-6 sm:px-6 md:px-8 md:pt-8"
      aria-busy="true"
      aria-live="polite"
    >
      <span className="sr-only">{label}</span>
      {children}
    </main>
  );
}

/** Titik kecil berdenyut di dalam <Link> selama navigasinya berjalan. */
export function LinkPendingDot({ className = "" }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <AnimatePresence>
      {pending && (
        <motion.span
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.4 }}
          className={`inline-flex ${className}`}
          aria-hidden="true"
        >
          <Spinner className="h-3.5 w-3.5" light={false} />
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/** Ganti isi tautan dengan spinner selama navigasinya berjalan. */
export function LinkPendingSwap({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  const { pending } = useLinkStatus();
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={pending ? "p" : "i"}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.6 }}
        className="inline-flex"
      >
        {pending ? <Spinner className="h-4 w-4" light={light} /> : children}
      </motion.span>
    </AnimatePresence>
  );
}


/**
 * Bar tipis bergradasi di atas layar. Mulai saat tautan internal diklik,
 * merayap pelan selama server menyiapkan halaman, lalu melesat penuh dan pudar
 * begitu alamat berganti.
 */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [phase, setPhase] = useState<"idle" | "loading" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      const url = new URL(href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname + url.search === location.pathname + location.search) return;
      if (timer.current) clearTimeout(timer.current);
      setPhase("loading");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    setPhase((p) => (p === "loading" ? "done" : p));
    timer.current = setTimeout(() => setPhase("idle"), 450);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [pathname, search]);

  return (
    <AnimatePresence>
      {phase !== "idle" && (
        <motion.div
          key="bar"
          className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] print:hidden"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25, delay: 0.1 } }}
          aria-hidden="true"
        >
          <motion.div
            className="h-full rounded-r-full bg-gradient-to-r from-[#8b5cf6] via-iris to-[#60a5fa] shadow-[0_0_12px_rgb(91_91_246/0.7)]"
            initial={{ width: "0%" }}
            animate={
              phase === "loading"
                ? { width: ["0%", "35%", "65%", "85%"], transition: { duration: 7, times: [0, 0.06, 0.3, 1], ease: "easeOut" } }
                : { width: "100%", transition: { duration: 0.2, ease: "easeOut" } }
            }
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
