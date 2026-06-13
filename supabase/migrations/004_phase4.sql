-- Phase 4: Gerbang okupansi — tahan notif saat ramai, kirim saat sepi / timeout

ALTER TABLE cleanings ADD COLUMN held_since timestamptz;

CREATE INDEX ON cleanings (held_since) WHERE notified_at IS NULL AND held_since IS NOT NULL;

INSERT INTO settings (key, value) VALUES
  ('pir_busy_threshold', '0')   -- pir_count > nilai ini → dianggap ramai
ON CONFLICT (key) DO NOTHING;
