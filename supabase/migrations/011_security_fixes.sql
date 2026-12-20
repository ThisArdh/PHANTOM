-- 011: Perbaikan keamanan RLS + Realtime.
-- Jalankan setelah 001–010. Aman dijalankan ulang (idempoten).
--
-- Masalah yang diperbaiki:
-- 1. incidents & prayer_times dibuat TANPA RLS → siapa pun yang memegang anon key
--    (yang memang publik, tertanam di bundle browser) bisa membaca/menulis/menghapus.
-- 2. Policy "tulis cleanings (service)" tidak punya klausa TO → berlaku untuk PUBLIC,
--    termasuk anon: siapa pun bisa memalsukan/menghapus riwayat pembersihan.
--    Service role sudah mem-bypass RLS, jadi policy itu tidak diperlukan sama sekali.
-- 3. incidents tidak ada di publikasi Realtime → halaman Perangkat yang men-subscribe
--    perubahan incidents tidak pernah ter-update live.

-- 1. incidents: pengurus hanya baca; tulis lewat Edge Function / API route (service role)
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pengurus baca incidents" ON incidents;
CREATE POLICY "pengurus baca incidents" ON incidents
  FOR SELECT TO authenticated USING (true);

-- prayer_times: pengurus hanya baca; diisi cron-daily (service role)
ALTER TABLE prayer_times ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "pengurus baca prayer_times" ON prayer_times;
CREATE POLICY "pengurus baca prayer_times" ON prayer_times
  FOR SELECT TO authenticated USING (true);

-- 2. cleanings: hapus policy tulis yang terbuka untuk anon
DROP POLICY IF EXISTS "tulis cleanings (service)" ON cleanings;

-- 3. Realtime untuk incidents
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'incidents'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.incidents;
  END IF;
END $$;
