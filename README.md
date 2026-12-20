# PHANTOM — Pantau Higienitas Toilet Masjid (IoT)

Pemantauan kebersihan toilet masjid: node ESP32 baterai (bau VOC, pemakaian per bilik, okupansi, level tandon, banjir) → Supabase → notifikasi Telegram marbot → dashboard pengurus → halaman publik QR jamaah.

Dokumen: `plans/plan-toilet-masjid.md` (fase implementasi) · `plans/prd-toilet-masjid.md` (PRD) · `plans/keputusan-desain-toilet-masjid.md`.

**Status: Fase 1–11 selesai (software).** Firmware (Fase F1) menyusul saat hardware tiba.

## Struktur

| Folder | Isi |
|---|---|
| `src/` | Next.js: dashboard pengurus (`/dashboard`, detail ruangan, perangkat, pengaturan) + halaman publik `/t/[slug]` |
| `supabase/migrations/` | `001`–`011` — jalankan berurutan |
| `supabase/functions/` | Edge Functions `ingest`, `telegram-webhook`, `cron-tick`, `cron-daily`, `cron-weekly` (+ logika murni di `_shared/`) |
| `supabase/seed_demo.sql` | (opsional) data demo 24 jam untuk presentasi |
| `simulator/` | Pengganti node ESP32 sampai hardware tiba — `pnpm simulate` |
| `firmware/` | (Fase F1) proyek PlatformIO ESP32 |

## Setup sekali (Supabase cloud, free tier)

1. Buat proyek di [supabase.com](https://supabase.com) (region Singapore).
2. **SQL Editor** → jalankan isi `supabase/migrations/001_init.sql` sampai `011_security_fixes.sql`
   **berurutan**. (`011` wajib: menyalakan RLS di `incidents`/`prayer_times` dan menutup
   policy `cleanings` yang terbuka untuk anon.)
3. **Edge Functions** — deploy via CLI (semua fungsi mengimpor `_shared/`, dan `supabase/config.toml`
   sudah mematikan verifikasi JWT untuk fungsi yang diautentikasi sendiri):
   ```bash
   supabase functions deploy ingest telegram-webhook cron-tick cron-daily cron-weekly
   ```
4. **Edge Functions → Manage secrets**:
   - `TELEGRAM_BOT_TOKEN` — dari @BotFather
   - `TELEGRAM_WEBHOOK_SECRET` — string acak; dicek di header webhook Telegram
   - `CRON_SECRET` — string acak; dikirim penjadwal sebagai `Authorization: Bearer <CRON_SECRET>`
   - (opsional, web push) `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
5. **Daftarkan webhook Telegram** (sekali):
   ```bash
   curl "https://api.telegram.org/bot<TOKEN>/setWebhook" \
     -d url=https://<ref>.supabase.co/functions/v1/telegram-webhook \
     -d secret_token=<TELEGRAM_WEBHOOK_SECRET>
   ```
6. **Jadwalkan cron** (Integrations → Cron, atau `pg_cron` + `pg_net`), semua dengan header
   `Authorization: Bearer <CRON_SECRET>`:
   | Fungsi | Jadwal (UTC) |
   |---|---|
   | `cron-tick` | `*/5 * * * *` |
   | `cron-daily` | `5 17 * * *` (00:05 WIB) |
   | `cron-weekly` | `0 23 * * 0` (Senin 06:00 WIB) |
7. **Authentication → Users** → Add user: email + password pengurus (auto-confirm).
8. **Penerima notifikasi**: login dashboard → Pengaturan → tambah chat_id Telegram marbot/pengurus.
   Hanya chat_id yang terdaftar & aktif yang bisa menekan tombol "Sudah Dibersihkan".
9. Salin `.env.example` → `.env.local`, isi `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (Settings → API; service role
   dipakai API route laporan jamaah, push, kalibrasi), dan opsional `TELEGRAM_BOT_TOKEN`,
   `NEXT_PUBLIC_VAPID_PUBLIC_KEY`.

## Menjalankan

```powershell
pnpm install
pnpm dev                  # terminal 1 — buka http://localhost:3000, login pengurus
$env:SUPABASE_URL="https://xxxx.supabase.co"; pnpm simulate   # terminal 2
```

Yang harus terlihat:
- Simulator mencetak `→ 200 {"ok":true,"duplicate":false}` tiap 5 detik.
- Kartu **Toilet Pria / Toilet Wanita / Tandon Air** di dashboard berubah angkanya
  tanpa refresh (indikator "Live" hijau).
- Kirim ulang seq yang sama → `"duplicate":true`, data tidak ganda.
- Key salah: `curl -X POST <url>/functions/v1/ingest -H "x-device-key: ngawur"` → 401,
  tercatat di tabel `ingest_rejections`.

## Validasi kode

```powershell
pnpm typecheck
pnpm test        # vitest: kontrak ingest, aturan, siklus pembersihan, insiden, jadwal sholat, agregat
pnpm build
```

## Catatan

- API key seed (`dev-node-*`) hanya untuk pengembangan — ganti saat pemasangan (Fase F2).
- Kontrak ingest BEKU (lihat plan): `x-device-key` + `seq` + counter kumulatif per bilik.
- Semua tanggal "hari ini" (jadwal sholat, agregat harian, pengingat Jumat) memakai zona lokal
  dari setting `prayer_utc_offset` (default 7 = WIB), bukan UTC.
- `.npmrc` berisi timeout/retry agresif karena koneksi lambat — hapus bila tidak perlu.
