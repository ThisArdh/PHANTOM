-- seed_demo.sql — Data demo PHANTOM
-- Jalankan sekali di Supabase SQL Editor setelah semua migrasi diterapkan.
-- Aman dijalankan ulang: data lama dihapus dulu sebelum diisi ulang.

DO $$
DECLARE
  d_pria    uuid;
  d_wanita  uuid;
  d_tandon  uuid;
  r_pria    uuid;
  r_wanita  uuid;
  s_pria    uuid[];
  s_wanita  uuid[];
  i         int;
  j         int;
  t         timestamptz;
  v_voc     numeric;
  v_bat     numeric;
  v_tank    numeric;
  v_cum     int[];
  v_rid     bigint;
BEGIN
  -- ── Ambil ID ──────────────────────────────────────────────────────────
  SELECT id INTO d_pria   FROM devices WHERE api_key = 'dev-node-pria';
  SELECT id INTO d_wanita FROM devices WHERE api_key = 'dev-node-wanita';
  SELECT id INTO d_tandon FROM devices WHERE api_key = 'dev-node-tandon';
  SELECT id INTO r_pria   FROM rooms WHERE slug = 'toilet-pria';
  SELECT id INTO r_wanita FROM rooms WHERE slug = 'toilet-wanita';

  SELECT ARRAY(SELECT id FROM stalls WHERE room_id = r_pria   ORDER BY label) INTO s_pria;
  SELECT ARRAY(SELECT id FROM stalls WHERE room_id = r_wanita ORDER BY label) INTO s_wanita;

  -- ── Bersihkan data lama ────────────────────────────────────────────────
  DELETE FROM cleanings  WHERE room_id   IN (r_pria, r_wanita);
  DELETE FROM incidents  WHERE device_id IN (d_pria, d_wanita, d_tandon);
  DELETE FROM readings   WHERE device_id IN (d_pria, d_wanita, d_tandon);

  -- ── Toilet Pria — 24 jam (288 tick × 5 menit) ─────────────────────────
  -- Pola VOC: bersih dini hari → naik siang → kotor (sudah dibersihkan 2 jam lalu) → bersih lagi
  v_cum := ARRAY[0,0,0,0,0,0];
  FOR i IN 0..287 LOOP
    t := NOW() - ((287 - i) * interval '5 minutes');

    v_voc := CASE
      WHEN i < 48  THEN 82  + random() * 18   -- dini hari
      WHEN i < 96  THEN 95  + random() * 30   -- pagi, mulai ramai
      WHEN i < 156 THEN 162 + random() * 38   -- siang, kotor
      WHEN i < 180 THEN 105 + random() * 25   -- baru selesai dibersihkan
      WHEN i < 260 THEN 83  + random() * 22   -- sore/maghrib
      ELSE               76  + random() * 18  -- malam
    END;
    v_bat := 72.5 - (i * 0.009) + (random() - 0.5);

    FOR j IN 1..6 LOOP
      IF random() < 0.18 THEN v_cum[j] := v_cum[j] + 1; END IF;
    END LOOP;

    INSERT INTO readings (device_id, seq, sampled_at, voc_index, temp_c, rh_pct, battery_pct, flood, pir_count)
    VALUES (d_pria, i, t,
            ROUND(v_voc::numeric, 1),
            ROUND((28 + random()*4)::numeric, 1),
            ROUND((73 + random()*12)::numeric, 1),
            ROUND(GREATEST(v_bat, 60)::numeric, 1),
            false, floor(random()*3)::int)
    RETURNING id INTO v_rid;

    FOR j IN 1..6 LOOP
      INSERT INTO stall_counts (reading_id, stall_id, seq, cumulative_count)
      VALUES (v_rid, s_pria[j], i, v_cum[j]);
    END LOOP;
  END LOOP;

  -- ── Toilet Wanita — 24 jam ────────────────────────────────────────────
  -- Pola VOC: lebih konsisten bersih, sedikit naik tadi sore (sudah bersih 1 jam lalu)
  v_cum := ARRAY[0,0,0,0,0,0];
  FOR i IN 0..287 LOOP
    t := NOW() - ((287 - i) * interval '5 minutes');

    v_voc := CASE
      WHEN i < 60  THEN 78  + random() * 15
      WHEN i < 120 THEN 85  + random() * 28
      WHEN i < 240 THEN 80  + random() * 22
      WHEN i < 264 THEN 155 + random() * 32   -- sore, sempat kotor
      ELSE               85  + random() * 18  -- sudah bersih
    END;
    v_bat := 81.2 - (i * 0.007) + (random() - 0.5);

    FOR j IN 1..6 LOOP
      IF random() < 0.14 THEN v_cum[j] := v_cum[j] + 1; END IF;
    END LOOP;

    INSERT INTO readings (device_id, seq, sampled_at, voc_index, temp_c, rh_pct, battery_pct, flood, pir_count)
    VALUES (d_wanita, i, t,
            ROUND(v_voc::numeric, 1),
            ROUND((27 + random()*4)::numeric, 1),
            ROUND((76 + random()*10)::numeric, 1),
            ROUND(GREATEST(v_bat, 65)::numeric, 1),
            false, floor(random()*2)::int)
    RETURNING id INTO v_rid;

    FOR j IN 1..6 LOOP
      INSERT INTO stall_counts (reading_id, stall_id, seq, cumulative_count)
      VALUES (v_rid, s_wanita[j], i, v_cum[j]);
    END LOOP;
  END LOOP;

  -- ── Node Tandon — 24 jam ──────────────────────────────────────────────
  -- Level turun pelan, diisi ulang di tengah malam (sekitar tick 48)
  v_tank := 76.0;
  FOR i IN 0..287 LOOP
    t := NOW() - ((287 - i) * interval '5 minutes');
    v_bat := 91.5 - (i * 0.004);

    IF i = 48 THEN
      v_tank := 95.0;  -- diisi ulang
    ELSE
      v_tank := v_tank - random() * 0.12;
    END IF;
    v_tank := GREATEST(v_tank, 48.0);

    INSERT INTO readings (device_id, seq, sampled_at, tank_level_pct, battery_pct)
    VALUES (d_tandon, i, t,
            ROUND(v_tank::numeric, 1),
            ROUND(v_bat::numeric, 1));
  END LOOP;

  -- ── Update status perangkat ───────────────────────────────────────────
  UPDATE devices SET last_seen_at = NOW() - interval '2 minutes',  battery_pct = 70.2 WHERE id = d_pria;
  UPDATE devices SET last_seen_at = NOW() - interval '1 minute',   battery_pct = 79.0 WHERE id = d_wanita;
  UPDATE devices SET last_seen_at = NOW() - interval '3 minutes',  battery_pct = 90.1 WHERE id = d_tandon;

  -- ── Reset ruangan ke BERSIH, usage_baseline = total pemakaian sekarang ─
  UPDATE rooms SET
    state            = 'BERSIH',
    state_changed_at = NOW() - interval '2 hours',
    usage_baseline   = (
      SELECT COALESCE(SUM(sc.cumulative_count), 0)
      FROM stall_counts sc
      JOIN readings r ON r.id = sc.reading_id
      WHERE r.device_id = d_pria AND r.seq = 287
    )
  WHERE id = r_pria;

  UPDATE rooms SET
    state            = 'BERSIH',
    state_changed_at = NOW() - interval '1 hour',
    usage_baseline   = (
      SELECT COALESCE(SUM(sc.cumulative_count), 0)
      FROM stall_counts sc
      JOIN readings r ON r.id = sc.reading_id
      WHERE r.device_id = d_wanita AND r.seq = 287
    )
  WHERE id = r_wanita;

  -- ── Riwayat pembersihan (completed) ───────────────────────────────────
  INSERT INTO cleanings
    (room_id, triggered_at, reason, notified_at, confirmed_at,
     confirmed_by_chat_id, checklist, verify_due_at, verify_result)
  VALUES
    -- Pria: 2 jam lalu (bau tinggi)
    (r_pria,
     NOW() - interval '2 hours 8 minutes', 'voc_high',
     NOW() - interval '2 hours 7 minutes 30 seconds',
     NOW() - interval '2 hours 1 minute',
     6281234567890,
     '["sabun cair","tisu gulung","deodoran ruangan"]'::jsonb,
     NOW() - interval '1 hour 21 minutes', 'ok'),

    -- Pria: kemarin pagi (pemakaian tinggi)
    (r_pria,
     NOW() - interval '22 hours', 'usage',
     NOW() - interval '21 hours 59 minutes',
     NOW() - interval '21 hours 28 minutes',
     6281234567890,
     '["sabun cair","tisu gulung"]'::jsonb,
     NOW() - interval '20 hours 48 minutes', 'ok'),

    -- Pria: 2 hari lalu (jadwal rutin)
    (r_pria,
     NOW() - interval '2 days 5 hours', 'time',
     NOW() - interval '2 days 4 hours 59 minutes',
     NOW() - interval '2 days 4 hours 30 minutes',
     6281234567890,
     '["sabun cair","tisu gulung","pel lantai"]'::jsonb,
     NOW() - interval '2 days 3 hours 50 minutes', 'ok'),

    -- Wanita: 1 jam lalu (bau tinggi)
    (r_wanita,
     NOW() - interval '1 hour 12 minutes', 'voc_high',
     NOW() - interval '1 hour 11 minutes 45 seconds',
     NOW() - interval '1 hour 2 minutes',
     6281234567890,
     '["sabun cair","tisu gulung","pewangi ruangan"]'::jsonb,
     NOW() - interval '22 minutes', 'ok'),

    -- Wanita: kemarin sore
    (r_wanita,
     NOW() - interval '18 hours', 'time',
     NOW() - interval '17 hours 59 minutes',
     NOW() - interval '17 hours 28 minutes',
     6281234567890,
     '["sabun cair","tisu gulung"]'::jsonb,
     NOW() - interval '16 hours 48 minutes', 'ok'),

    -- Wanita: 3 hari lalu
    (r_wanita,
     NOW() - interval '3 days 3 hours', 'voc_high',
     NOW() - interval '3 days 2 hours 59 minutes',
     NOW() - interval '3 days 2 hours 35 minutes',
     6281234567890,
     '["sabun cair","tisu gulung","pel lantai","pewangi"]'::jsonb,
     NOW() - interval '3 days 1 hour 55 minutes', 'ok');

  RAISE NOTICE '✓ Demo seed selesai — % ruangan, % jam data, % riwayat pembersihan',
    2, 24, 6;
END $$;
