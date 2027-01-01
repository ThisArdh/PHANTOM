# Sistem Pemantauan Kebersihan Toilet Masjid (IoT)

Sistem IoT untuk memantau kebersihan toilet masjid: node ESP32 bertenaga baterai (sensor bau VOC + suhu/RH BME680 — menggantikan SGP40+SHT31 yang tidak tersedia lokal, lihat `docs/hardware.md` — reed switch per bilik, PIR, level tandon, probe banjir) → Supabase → notifikasi Telegram ke marbot dengan tombol konfirmasi → dashboard Next.js untuk pengurus → halaman publik QR untuk jamaah.

## Dokumen sumber kebenaran (baca sebelum mengerjakan apa pun)

1. `plans/plan-toilet-masjid.md` — **plan implementasi 13 fase**; bagian "Architectural decisions" di kepalanya mengunci rute, skema, state machine, dan kontrak ingest yang TIDAK boleh diubah antar fase.
2. `plans/prd-toilet-masjid.md` — PRD: 29 user story, implementation decisions, out of scope.
3. `plans/keputusan-desain-toilet-masjid.md` — keputusan desain hasil interview (alasan di balik PRD).

Semua keputusan di dokumen-dokumen itu sudah dikonfirmasi user satu per satu — jangan re-litigasi (mis. jangan usulkan sensor MQ, WhatsApp gateway, atau multi-tenant; semuanya sudah eksplisit ditolak).

## Tata letak repo

Next.js berada di ROOT repo (satu package.json — mengikuti konvensi proyek user yang lain), bukan subfolder `app/`:

- `src/` — Next.js dashboard + halaman publik (`src/app`, `src/components`, `src/lib`, `src/types`; Supabase Auth, Realtime)
- `supabase/` — `migrations/*.sql` bernomor + Edge Functions (`functions/ingest`, nanti: `telegram-webhook`, `cron-tick`, `cron-daily`, `cron-weekly`); logika murni yang dipakai lintas lingkungan ada di `functions/_shared/` (diuji vitest dari root)
- `simulator/` — script Node (tsx) yang berpura-pura jadi node ESP32 (skenario: normal, bau_tinggi, jumat_ramai, air_habis, banjir, baterai_lemah, offline, bersih_palsu) — `pnpm simulate`
- `firmware/` — proyek PlatformIO ESP32 (Fase F1, dikerjakan saat hardware tiba)

Validasi: `pnpm typecheck` + `pnpm test` (vitest; file Deno entrypoint `supabase/functions/*/index.ts` di-exclude dari tsc).

## Aturan pengerjaan

- Fase software (1-11): skill `do-work`. Fase F1/perubahan apa pun di `firmware/`: skill `do-work-embedded`.
- Kontrak ingest beku sejak Fase 1: header `x-device-key`, body dengan `seq` + counter kumulatif per bilik; idempoten via (device, seq).
- Bahasa UI dan pesan Telegram: Bahasa Indonesia.
- Kerjakan fase secara berurutan; satu fase = satu unit kerja utuh dengan acceptance criteria tercentang sebelum commit.
