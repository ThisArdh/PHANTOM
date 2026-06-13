-- Phase 5: Insiden & Kesehatan Sistem

CREATE TABLE incidents (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id   uuid        REFERENCES devices(id),
  room_id     uuid        REFERENCES rooms(id),
  type        text        NOT NULL CHECK (type IN ('water_low', 'flood', 'battery_low', 'offline', 'jamaah_report')),
  detail      text,
  opened_at   timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  notified_at timestamptz
);

-- Satu insiden terbuka per (device, type) — dedupe via partial unique index
CREATE UNIQUE INDEX incidents_open_unique ON incidents (device_id, type) WHERE resolved_at IS NULL;

-- Index untuk kueri insiden terbuka
CREATE INDEX ON incidents (device_id) WHERE resolved_at IS NULL;

INSERT INTO settings (key, value) VALUES
  ('tank_low_pct',    '20'),   -- level air < 20% → water_low
  ('battery_low_pct', '20'),   -- baterai < 20%   → battery_low
  ('offline_minutes', '15')    -- tidak melapor > 15 menit → offline
ON CONFLICT (key) DO NOTHING;
