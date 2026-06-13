-- Phase 9: Agregasi harian + laporan mingguan + retensi data mentah

CREATE TABLE daily_aggregates (
  id                    uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id               uuid    NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  date                  date    NOT NULL,
  avg_voc               numeric,
  max_voc               numeric,
  total_usage           integer NOT NULL DEFAULT 0,
  cleaning_count        integer NOT NULL DEFAULT 0,
  avg_response_minutes  numeric,
  UNIQUE (room_id, date)
);

CREATE INDEX daily_aggregates_room_date_idx ON daily_aggregates (room_id, date DESC);

-- RLS: pengurus dapat membaca
ALTER TABLE daily_aggregates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pengurus baca daily_aggregates" ON daily_aggregates
  FOR SELECT TO authenticated USING (true);

-- Settings
INSERT INTO settings (key, value) VALUES
  ('retention_days',       '90'),  -- hapus readings mentah > N hari
  ('weekly_report_utc_hour', '23') -- jam UTC pengiriman laporan Senin (23 = 06:00 WIB Senin)
ON CONFLICT (key) DO NOTHING;
