"use client";

// Primitif animasi bersama. Semua memakai pegas (spring) supaya gerakan terasa
// luwes, dan MotionConfig reducedMotion="user" mematikannya bila pengguna
// meminta gerak minimal di sistem operasinya.

import {
  animate,
  motion,
  MotionConfig,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type HTMLMotionProps,
  type Transition,
  type Variants,
} from "motion/react";
import { useEffect, useRef } from "react";

export const spring: Transition = { type: "spring", stiffness: 260, damping: 30, mass: 0.9 };
export const softSpring: Transition = { type: "spring", stiffness: 140, damping: 22 };

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={spring}>
      {children}
    </MotionConfig>
  );
}

// ─── Stagger masuk ────────────────────────────────────────────────────────────

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
};

export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.985 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 220, damping: 26 } },
};

export function Stagger({ children, className, ...rest }: HTMLMotionProps<"div">) {
  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show" className={className} {...rest}>
      {children}
    </motion.div>
  );
}

export function Item({ children, className, ...rest }: HTMLMotionProps<"div">) {
  return (
    <motion.div variants={itemVariants} className={className} {...rest}>
      {children}
    </motion.div>
  );
}

/** Kartu yang sedikit terangkat saat disorot dan mengecil lembut saat ditekan. */
export function PressCard({ children, className, ...rest }: HTMLMotionProps<"div">) {
  return (
    <motion.div
      variants={itemVariants}
      whileHover={{ y: -3, boxShadow: "var(--shadow-lift)" }}
      whileTap={{ scale: 0.985 }}
      transition={spring}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

// ─── Angka berjalan ───────────────────────────────────────────────────────────

/** Angka yang menghitung naik saat muncul, lalu meluncur halus ke nilai baru. */
export function CountUp({
  value,
  decimals = 0,
  suffix = "",
  className,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const mv = useMotionValue(0);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { type: "spring", stiffness: 70, damping: 20, restDelta: 0.01 });
    return () => controls.stop();
  }, [inView, value, mv, reduce]);

  useEffect(
    () =>
      mv.on("change", (v) => {
        if (ref.current) ref.current.textContent = `${v.toFixed(decimals)}${suffix}`;
      }),
    [mv, decimals, suffix],
  );

  return (
    <span ref={ref} className={className}>
      {`${(0).toFixed(decimals)}${suffix}`}
    </span>
  );
}

// ─── Ring progres ─────────────────────────────────────────────────────────────

export function Ring({
  value,
  size = 96,
  stroke = 10,
  color = "var(--color-iris)",
  track = "var(--color-iris-soft)",
  children,
}: {
  /** 0..1 */
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: v === 0 ? 0.0001 : v }}
          transition={{ type: "spring", stiffness: 50, damping: 16, delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

// ─── Batang progres ───────────────────────────────────────────────────────────

export function Bar({
  value,
  color,
  marker,
  label,
}: {
  /** 0..1 */
  value: number;
  color: string;
  /** posisi garis ambang 0..1 */
  marker?: number;
  label: string;
}) {
  return (
    <div
      className="relative h-2 rounded-full bg-tile"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
    >
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
        transition={{ type: "spring", stiffness: 60, damping: 18, delay: 0.2 }}
      />
      {marker !== undefined && (
        <div
          className="absolute -top-1 h-4 w-[3px] rounded-full bg-ink/25"
          style={{ left: `calc(${marker * 100}% - 1.5px)` }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

/** Ketinggian air yang menyesuaikan dengan pegas lambat (lihat TankCard). */
export function useSpringHeight(pct: number) {
  const mv = useMotionValue(0);
  const height = useTransform(mv, (v) => `${v}%`);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      mv.set(pct);
      return;
    }
    const c = animate(mv, pct, { type: "spring", stiffness: 35, damping: 14, delay: 0.2 });
    return () => c.stop();
  }, [pct, mv, reduce]);
  return height;
}
