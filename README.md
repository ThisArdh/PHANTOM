# Pantau Toilet Masjid (IoT)

Pemantauan kebersihan toilet masjid: node ESP32 baterai (bau VOC, pemakaian per bilik, okupansi, level tandon, banjir) → Supabase → notifikasi Telegram marbot → dashboard pengurus → halaman publik QR jamaah.

Dokumen: `plans/plan-toilet-masjid.md` (fase implementasi) · `plans/prd-toilet-masjid.md` (PRD).

**Status: Fase 1** — tracer bullet: simulator → ingest → dashboard live.

## Struktur

| Folder | Isi |
|---|---|
| `src/` | Next.js (dashboard pengurus; nanti: halaman publik `/t/[slug]`) |
| `supabase/` | `migrations/*.sql` + Edge Functions (`ingest`; nanti: `telegram-webhook`, cron) |
| `simulator/` | Pengganti node ESP32 sampai hardware tiba — `pnpm simulate` |
| `firmware/` | (Fase F1) proyek PlatformIO ESP32 |

## Setup sekali (Supabase cloud, free tier)

1. Buat proyek di [supabase.com](https://supabase.com) (region Singapore).
2. **SQL Editor** → jalankan seluruh isi `supabase/migrations/001_init.sql`.
3. **Edge Functions** → buat fungsi baru bernama `ingest` → tempel isi
   `supabase/functions/ingest/index.ts` — sebelum simpan, ganti baris import
   `../_shared/contract.ts` dengan menempelkan isi file `supabase/functions/_shared/contract.ts`
   langsung di atasnya (dashboard tidak mendukung file terpisah), ATAU deploy via CLI:
   `supabase functions deploy ingest` (config sudah set `verify_jwt = false`).
   Bila lewat dashboard: **matikan "Enforce JWT verification"** untuk fungsi ini.
4. **Authentication → Users** → Add user: email + password pengurus (auto-confirm).
5. Salin `.env.example` → `.env.local`, isi `NEXT_PUBLIC_SUPABASE_URL` dan
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Settings → API).

## Menjalankan (verifikasi Fase 1)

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
pnpm test        # vitest: kontrak ingest, agregasi dashboard, generator simulator
```

## Catatan

- API key seed (`dev-node-*`) hanya untuk pengembangan — ganti saat pemasangan (Fase F2).
- Kontrak ingest BEKU (lihat plan): `x-device-key` + `seq` + counter kumulatif per bilik.
- `.npmrc` berisi timeout/retry agresif karena koneksi lambat — hapus bila tidak perlu.
