"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Mark from "@/components/Mark";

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
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError("Email atau kata sandi salah. Periksa lalu coba lagi.");
      setLoading(false);
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2.5">
          <Mark className="h-9 w-9" />
          <div>
            <p className="text-lg font-extrabold leading-none tracking-tight">PHANTOM</p>
            <p className="mt-1 text-sm text-muted">Pantau kebersihan toilet masjid</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="panel mt-8 space-y-4 p-6">
          <h1 className="text-xl font-bold">Masuk sebagai pengurus</h1>
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium">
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
            <label htmlFor="password" className="mb-1 block text-sm font-medium">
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

          {error && (
            <p role="alert" className="rounded-lg bg-clay-soft px-3 py-2 text-sm text-clay">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? "Memeriksa…" : "Masuk"}
          </button>
        </form>

        <p className="mt-4 text-sm text-muted">
          Akun dibuat oleh admin masjid. Jamaah tidak perlu masuk; cukup pindai QR di pintu toilet.
        </p>
      </div>
    </main>
  );
}
