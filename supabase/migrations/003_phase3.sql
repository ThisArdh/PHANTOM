-- Phase 3: Loop konfirmasi — cleanings, pengingat, verifikasi pasca-bersih

CREATE TABLE cleanings (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id              uuid NOT NULL REFERENCES rooms(id),
  triggered_at         timestamptz NOT NULL DEFAULT now(),
  reason               text,
  -- Array JSON [{chat_id, message_id}] per penerima — untuk edit pesan Telegram
  notify_log           jsonb NOT NULL DEFAULT '[]'::jsonb,
  notified_at          timestamptz,
  reminded_at          timestamptz,
  confirmed_at         timestamptz,
  confirmed_by_chat_id bigint,
  -- Item checklist yang ditandai marbot, mis. ["sabun","tisu"]
  checklist            jsonb NOT NULL DEFAULT '[]'::jsonb,
  -- Waktu cron-tick harus memeriksa VOC pasca-pembersihan
  verify_due_at        timestamptz,
  verify_result        text CHECK (verify_result IN ('ok', 'fail'))
);

CREATE INDEX ON cleanings (room_id, triggered_at DESC);
CREATE INDEX ON cleanings (verify_due_at) WHERE verify_result IS NULL;

-- Tambah parameter waktu ke settings
INSERT INTO settings (key, value) VALUES
  ('reminder_minutes', '30'),
  ('verify_minutes',   '40')
ON CONFLICT (key) DO NOTHING;

-- RLS
ALTER TABLE cleanings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "baca cleanings (auth)" ON cleanings FOR SELECT TO authenticated USING (true);
CREATE POLICY "tulis cleanings (service)" ON cleanings FOR ALL USING (true) WITH CHECK (true);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE cleanings;
