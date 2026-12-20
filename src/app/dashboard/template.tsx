"use client";

import { motion } from "motion/react";

/** Transisi antar halaman dashboard: halaman baru meluncur halus dari bawah. */
export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ type: "spring", stiffness: 200, damping: 28 }}
      className="pb-28 md:pb-12"
    >
      {children}
    </motion.div>
  );
}
