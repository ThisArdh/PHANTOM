-- Phase 2: Aturan kotor + notifikasi Telegram

-- Ambang & parameter sistem (key-value, dapat diubah tanpa deploy ulang)
CREATE TABLE settings (
  key   text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO settings (key, value) VALUES
  ('voc_dirty_threshold',   '150'),   -- VOC index di atas ini → kotor
  ('usage_dirty_threshold', '15'),    -- pemakaian sejak bersih → kotor
  ('time_dirty_hours',      '5'),     -- jam sejak bersih → kotor
  ('max_hold_minutes',      '60');    -- batas tahan gerbang okupansi (Fase 4)

-- Penerima notifikasi Telegram (marbot + pengurus)
CREATE TABLE recipients (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id    bigint NOT NULL UNIQUE,
  name       text   NOT NULL,
  role       text   NOT NULL CHECK (role IN ('marbot', 'pengurus')),
  active     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Baseline pemakaian per ruangan — di-reset saat ruangan dikonfirmasi bersih (Fase 3)
ALTER TABLE rooms ADD COLUMN usage_baseline integer NOT NULL DEFAULT 0;

-- RLS
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE recipients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "baca settings" ON settings FOR SELECT USING (true);
CREATE POLICY "ubah settings (auth)" ON settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "baca recipients (auth)" ON recipients FOR SELECT TO authenticated USING (true);
CREATE POLICY "kelola recipients (auth)" ON recipients FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE settings;
ALTER PUBLICATION supabase_realtime ADD TABLE recipients;
