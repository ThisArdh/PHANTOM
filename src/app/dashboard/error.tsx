"use client";

import { motion } from "motion/react";
import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/Loading";
import { IconAlert } from "@/components/icons";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto grid min-h-[70vh] max-w-md place-items-center px-5">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 22 }}
        className="card w-full p-8 text-center"
        role="alert"
      >
        <motion.span
          className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-clay-soft text-clay"
          animate={{ rotate: [0, -8, 8, -4, 4, 0] }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <IconAlert width={28} height={28} />
        </motion.span>
        <h1 className="mt-5 text-xl font-extrabold">Data belum bisa dimuat</h1>
        <p className="mt-2 text-sm text-muted">
          Server atau koneksi internet sedang bermasalah. Sensor tetap merekam; coba muat ulang sebentar lagi.
        </p>
        <button
          className="btn-primary mt-6 w-full"
          disabled={pending}
          onClick={() =>
            start(() => {
              router.refresh();
              reset();
            })
          }
        >
          {pending && <Spinner />} {pending ? "Memuat ulang…" : "Coba lagi"}
        </button>
      </motion.div>
    </main>
  );
}
