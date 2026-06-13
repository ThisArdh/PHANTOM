// Edge Function: cron-daily — dijalankan sekali sehari (00:05 waktu server).
// Tugas: cache jadwal sholat dari Aladhan API untuk hari ini.

import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

Deno.serve(async (req) => {
  const cronSecret = Deno.env.get("CRON_SECRET");
  if (cronSecret) {
    const auth = req.headers.get("authorization") ?? "";
    if (auth !== `Bearer ${cronSecret}`) return json({ error: "unauthorized" }, 401);
  }

  const results = await Promise.allSettled([
    cachePrayerTimes(),
  ]);

  const errors = results
    .filter((r) => r.status === "rejected")
    .map((r) => (r as PromiseRejectedResult).reason?.message ?? "unknown");

  return json({ ok: errors.length === 0, errors });
});

async function cachePrayerTimes() {
  const { data: settingsRows } = await admin.from("settings").select("key, value");
  const s: Record<string, string> = {};
  for (const row of settingsRows ?? []) s[row.key] = row.value;

  const city = s.prayer_city ?? "Jakarta";
  const country = s.prayer_country ?? "Indonesia";
  const method = s.prayer_method ?? "11";

  const todayStr = new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"

  const url =
    `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=${method}`;

  const res = await fetch(url, {
    headers: { "accept": "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Aladhan API gagal: ${res.status} ${await res.text()}`);
  }

  const body = await res.json() as {
    code: number;
    data: {
      timings: Record<string, string>;
    };
  };

  if (body.code !== 200) {
    throw new Error(`Aladhan API error code: ${body.code}`);
  }

  const t = body.data.timings;

  // Simpan ke tabel — timings mungkin mengandung "(+01)" suffix; kita ambil "HH:MM" saja.
  function cleanTime(raw: string): string {
    return (raw ?? "").replace(/\s*\(.*?\)/, "").trim().slice(0, 5);
  }

  await admin.from("prayer_times").upsert({
    date: todayStr,
    fajr: cleanTime(t.Fajr),
    sunrise: cleanTime(t.Sunrise),
    dhuhr: cleanTime(t.Dhuhr),
    asr: cleanTime(t.Asr),
    maghrib: cleanTime(t.Maghrib),
    isha: cleanTime(t.Isha),
    cached_at: new Date().toISOString(),
  }, { onConflict: "date" });

  console.log(`Prayer times cached for ${todayStr}: Fajr=${cleanTime(t.Fajr)} Dhuhr=${cleanTime(t.Dhuhr)}`);
}
