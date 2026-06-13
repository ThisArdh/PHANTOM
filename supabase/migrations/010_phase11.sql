-- Phase 11: Web push pengurus

CREATE TABLE push_subscriptions (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at  timestamptz NOT NULL DEFAULT now(),
  endpoint    text        UNIQUE NOT NULL,
  p256dh      text        NOT NULL,
  auth        text        NOT NULL,
  user_agent  text,
  active      boolean     NOT NULL DEFAULT true
);

ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Pengurus (authenticated) dapat mengelola langganan push-nya sendiri.
CREATE POLICY "pengurus kelola push_subscriptions" ON push_subscriptions
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
