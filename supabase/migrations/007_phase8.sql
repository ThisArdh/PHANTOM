-- Phase 8: Jadwal sholat — cache harian + reminder Jumat + jendela waktu sholat

CREATE TABLE prayer_times (
  date        date        NOT NULL PRIMARY KEY,
  fajr        text        NOT NULL, -- "HH:MM" waktu lokal
  sunrise     text        NOT NULL,
  dhuhr       text        NOT NULL,
  asr         text        NOT NULL,
  maghrib     text        NOT NULL,
  isha        text        NOT NULL,
  cached_at   timestamptz NOT NULL DEFAULT now()
);

-- Settings: konfigurasi kota + parameter jadwal
INSERT INTO settings (key, value) VALUES
  ('prayer_city',                   'Jakarta'),
  ('prayer_country',                'Indonesia'),
  ('prayer_utc_offset',             '7'),         -- WIB = UTC+7
  ('prayer_method',                 '11'),        -- MUIS (Asia Tenggara)
  ('prayer_window_before_minutes',  '10'),        -- tahan notif N mnt sebelum sholat
  ('prayer_window_after_minutes',   '20'),        -- tahan notif N mnt setelah sholat
  ('prayer_friday_reminder_minutes','45'),        -- reminder Jumat N mnt sebelum Dzuhur
  ('friday_reminder_last_date',     '')           -- tanggal terakhir reminder Jumat terkirim
ON CONFLICT (key) DO NOTHING;
