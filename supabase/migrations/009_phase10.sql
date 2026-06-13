-- Phase 10: Mode kalibrasi + usulan ambang
-- Kolom calibration_until sudah ada di rooms (dari 001_init.sql).
-- Tidak ada perubahan schema baru.
-- Migrasi ini hanya menambahkan setting default persentil untuk kalkulasi usulan ambang.

INSERT INTO settings (key, value) VALUES
  ('calibration_voc_percentile',   '90'),  -- P90 VOC untuk usulan ambang
  ('calibration_usage_percentile', '75')   -- P75 pemakaian untuk usulan ambang
ON CONFLICT (key) DO NOTHING;
