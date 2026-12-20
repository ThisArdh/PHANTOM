"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Mark from "@/components/Mark";
import { Item, Ring, Stagger } from "@/components/motion";
import { IconArrowRight, IconBroom, IconCheck, IconDroplet } from "@/components/icons";

/** Kartu kecil yang melayang naik-turun pelan — pengganti ilustrasi. */
function Floating({
  children,
  className,
  delay = 0,
  distance = 8,
}: {
  children: React.ReactNode;
  className: string;
  delay?: number;
  distance?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.9 }}
      animate={{ opacity: 1, y: [0, -distance, 0], scale: 1 }}
      transition={{
        opacity: { delay, duration: 0.5 },
        scale: { delay, type: "spring", stiffness: 200, damping: 18 },
        y: { delay: delay + 0.5, duration: 4 + delay, repeat: Infinity, ease: "easeInOut" },
      }}
      className={`absolute rounded-2xl bg-white/95 p-3 shadow-lift backdrop-blur ${className}`}
    >
      {children}
    </motion.div>
  );
}

function Illustration() {
  return (
    <div className="relative mx-auto h-64 w-full max-w-sm sm:h-80" aria-hidden="true">
      <div className="absolute inset-x-6 bottom-0 top-8 rounded-[2rem] bg-gradient-to-br from-iris/25 via-iris-soft to-rose/15" />
      <Floating className="left-0 top-2 flex items-center gap-3" delay={0.1}>
        <span className="icon-tile bg-jade-soft text-jade">
          <IconCheck width={18} height={18} />
        </span>
        <div>
          <p className="text-xs font-bold">Toilet Pria</p>
          <p className="text-[11px] text-jade-deep">Bersih</p>
        </div>
      </Floating>
      <Floating className="right-0 top-16 w-36" delay={0.3} distance={10}>
        <p className="text-[11px] font-semibold text-muted">Kebersihan</p>
        <div className="mt-1 flex items-center gap-2">
          <Ring value={0.85} size={48} stroke={6}>
            <span className="text-[11px] font-extrabold">85%</span>
          </Ring>
          <p className="text-[11px] leading-tight text-muted">hari ini</p>
        </div>
      </Floating>
      <Floating className="bottom-16 left-4 flex items-center gap-3" delay={0.5} distance={6}>
        <span className="icon-tile bg-saffron-soft text-saffron">
          <IconBroom width={18} height={18} />
        </span>
        <div>
          <p className="text-xs font-bold">Marbot diberi tahu</p>
          <p className="text-[11px] text-muted">lewat Telegram</p>
        </div>
      </Floating>
      <Floating className="bottom-2 right-6 flex items-center gap-2" delay={0.7} distance={9}>
        <span className="icon-tile h-8 w-8 bg-water-soft text-water">
          <IconDroplet width={16} height={16} />
        </span>
        <p className="text-xs font-bold">Tandon 64%</p>
      </Floating>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    if (signInError) {
      setError("Email atau kata sandi salah. Periksa lalu coba lagi.");
      setLoading(false);
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-6xl items-center gap-8 px-5 py-8 lg:grid-cols-2 lg:gap-16">
      <Stagger className="order-1">
        <Item className="flex items-center gap-2.5">
          <Mark className="h-10 w-10" />
          <span className="text-lg font-extrabold tracking-tight">PHANTOM</span>
        </Item>
        <Item>
          <h1 className="mt-8 text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
            Toilet masjid
            <br />
            <span className="bg-gradient-to-r from-iris to-[#8b5cf6] bg-clip-text text-transparent">selalu terpantau</span>
            <br />
            dalam satu tempat
          </h1>
          <p className="mt-4 max-w-md text-muted">
            Bau, pemakaian, air tandon, dan baterai sensor terlihat langsung. Marbot diberi tahu begitu toilet perlu
            dibersihkan.
          </p>
        </Item>
        <Item className="mt-6 lg:mt-10">
          <Illustration />
        </Item>
      </Stagger>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 160, damping: 22, delay: 0.25 }}
        className="order-2 w-full max-w-md justify-self-center lg:justify-self-end"
      >
        <form onSubmit={handleSubmit} className="card space-y-4 p-6 sm:p-8">
          <div>
            <h2 className="text-xl font-extrabold">Masuk sebagai pengurus</h2>
            <p className="mt-1 text-sm text-muted">Jamaah tidak perlu masuk; cukup pindai QR di pintu toilet.</p>
          </div>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">
              Kata sandi
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
            />
          </div>

          <AnimatePresence>
            {error && (
              <motion.p
                role="alert"
                initial={{ opacity: 0, height: 0, x: 0 }}
                animate={{ opacity: 1, height: "auto", x: [0, -8, 8, -5, 5, 0] }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ x: { duration: 0.4 } }}
                className="rounded-2xl bg-clay-soft px-4 py-2.5 text-sm text-clay-deep"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          <button type="submit" disabled={loading} className="btn-dark w-full py-3.5">
            {loading ? (
              <>
                <motion.span
                  className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white"
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                />
                Memeriksa…
              </>
            ) : (
              <>
                Masuk <IconArrowRight />
              </>
            )}
          </button>
          <p className="text-center text-xs text-faint">Akun dibuat oleh admin masjid.</p>
        </form>
      </motion.div>
    </main>
  );
}
