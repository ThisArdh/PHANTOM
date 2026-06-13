-- Phase 7: Halaman publik QR + laporan jamaah

CREATE TABLE jamaah_reports (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id      uuid        NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  visitor_hash text        NOT NULL,
  reported_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX jamaah_reports_room_idx    ON jamaah_reports (room_id, reported_at DESC);
CREATE INDEX jamaah_reports_visitor_idx ON jamaah_reports (visitor_hash, room_id, reported_at DESC);

-- RLS: service role handles inserts; authenticated users (pengurus) can read
ALTER TABLE jamaah_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pengurus baca jamaah_reports" ON jamaah_reports
  FOR SELECT TO authenticated USING (true);

-- Allow anon to read rooms (public page does not expose sensor data)
CREATE POLICY "publik baca rooms" ON rooms
  FOR SELECT TO anon USING (true);

-- Cooldown settings
INSERT INTO settings (key, value) VALUES
  ('report_room_cooldown_minutes',     '30'),
  ('report_visitor_cooldown_minutes',  '5')
ON CONFLICT (key) DO NOTHING;
