// Edge Function: ingest — pintu masuk data dari node ESP32 / simulator.
// Runtime: Deno (file ini di-exclude dari tsc root; logika murni ada di _shared).
//
// Autentikasi: header x-device-key (bukan JWT — set verify_jwt=false).
// Idempotensi: unique (device_id, seq) → duplikat dijawab ok tanpa insert ganda.

import { createClient } from "npm:@supabase/supabase-js@2";
import { validatePayload } from "../_shared/contract.ts";
import { evaluateDirty, type DirtyRules } from "../_shared/rules.ts";
import { sendTelegramMessage } from "../_shared/telegram.ts";

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function logRejection(key: string | null, reason: string) {
  await admin.from("ingest_rejections").insert({
    attempted_key_prefix: key ? key.slice(0, 12) : null,
    reason,
  });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return json({ error: "gunakan POST" }, 405);
  }

  const key = req.headers.get("x-device-key");
  if (!key) {
    await logRejection(null, "header x-device-key tidak ada");
    return json({ error: "x-device-key wajib" }, 401);
  }

  const { data: device } = await admin
    .from("devices")
    .select("id, room_id, kind, active")
    .eq("api_key", key)
    .maybeSingle();

  if (!device || !device.active) {
    await logRejection(key, "api key tidak dikenal / perangkat nonaktif");
    return json({ error: "perangkat tidak dikenal" }, 401);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    await logRejection(key, "body bukan JSON");
    return json({ error: "body bukan JSON" }, 400);
  }

  const validation = validatePayload(body);
  if (!validation.ok) {
    await logRejection(key, `payload tidak valid: ${validation.reason}`);
    return json({ error: validation.reason }, 400);
  }
  const payload = validation.payload;

  // Insert reading — idempoten via unique (device_id, seq).
  const { data: inserted, error: insertError } = await admin
    .from("readings")
    .upsert(
      {
        device_id: device.id,
        seq: payload.seq,
        sampled_at: payload.sampled_at,
        voc_index: payload.metrics.voc_index ?? null,
        temp_c: payload.metrics.temp_c ?? null,
        rh_pct: payload.metrics.rh_pct ?? null,
        battery_pct: payload.metrics.battery_pct ?? null,
        flood: payload.metrics.flood ?? null,
        tank_level_pct: payload.metrics.tank_level_pct ?? null,
        pir_count: payload.pir_count ?? null,
      },
      { onConflict: "device_id,seq", ignoreDuplicates: true },
    )
    .select("id")
    .maybeSingle();

  if (insertError) {
    return json({ error: insertError.message }, 500);
  }

  const duplicate = inserted === null;

  // Stall counts hanya untuk reading baru pada node ruangan.
  if (!duplicate && device.room_id && payload.stall_counts?.length) {
    const { data: stalls, error: stallsError } = await admin
      .from("stalls")
      .select("id, label")
      .eq("room_id", device.room_id);
    if (stallsError) return json({ error: stallsError.message }, 500);

    const byLabel = new Map((stalls ?? []).map((s) => [s.label, s.id]));

    // Label baru dari perangkat → buat bilik otomatis.
    const unknown = payload.stall_counts.filter((sc) => !byLabel.has(sc.stall_label));
    if (unknown.length) {
      const { data: created, error: createError } = await admin
        .from("stalls")
        .insert(unknown.map((sc) => ({ room_id: device.room_id, label: sc.stall_label })))
        .select("id, label");
      if (createError) return json({ error: createError.message }, 500);
      for (const s of created ?? []) byLabel.set(s.label, s.id);
    }

    const rows = payload.stall_counts.map((sc) => ({
      reading_id: inserted!.id,
      stall_id: byLabel.get(sc.stall_label)!,
      seq: payload.seq,
      cumulative_count: sc.cumulative_count,
    }));
    const { error: countsError } = await admin
      .from("stall_counts")
      .upsert(rows, { onConflict: "stall_id,seq", ignoreDuplicates: true });
    if (countsError) return json({ error: countsError.message }, 500);
  }

  // Tanda hidup perangkat.
  await admin
    .from("devices")
    .update({
      last_seen_at: new Date().toISOString(),
      ...(payload.metrics.battery_pct !== undefined
        ? { battery_pct: payload.metrics.battery_pct }
        : {}),
    })
    .eq("id", device.id);

  // === Evaluasi aturan kotor (hanya untuk reading baru dari node ruangan) ===
  if (!duplicate && device.room_id && device.kind === "room_node") {
    await evaluateDirtyAndNotify(device.room_id, payload.metrics.voc_index ?? null, payload.stall_counts);
  }

  return json({ ok: true, duplicate });
});

async function evaluateDirtyAndNotify(
  roomId: string,
  vocIndex: number | null,
  stallCounts: { stall_label: string; cumulative_count: number }[] | undefined,
) {
  const { data: room } = await admin
    .from("rooms")
    .select("id, name, state, state_changed_at, usage_baseline")
    .eq("id", roomId)
    .maybeSingle();

  // Hanya evaluasi jika ruangan sedang BERSIH — kondisi kotor berlanjut tidak kirim ulang.
  if (!room || room.state !== "BERSIH") return;

  const { data: settingsRows } = await admin.from("settings").select("key, value");
  const s: Record<string, string> = {};
  for (const row of settingsRows ?? []) s[row.key] = row.value;

  const rules: DirtyRules = {
    vocThreshold: Number(s.voc_dirty_threshold ?? 150),
    usageThreshold: Number(s.usage_dirty_threshold ?? 15),
    timeHours: Number(s.time_dirty_hours ?? 5),
  };

  const currentUsage = (stallCounts ?? []).reduce((sum, sc) => sum + sc.cumulative_count, 0);
  const usageSinceClean = Math.max(0, currentUsage - (room.usage_baseline ?? 0));

  const stateChangedAt = room.state_changed_at ? new Date(room.state_changed_at).getTime() : 0;
  const hoursSinceClean = (Date.now() - stateChangedAt) / (1000 * 60 * 60);

  const evaluation = evaluateDirty({ vocIndex, usageSinceClean, hoursSinceClean, rules });
  if (!evaluation.dirty) return;

  // Transisi state.
  await admin
    .from("rooms")
    .update({ state: "PERLU_DIBERSIHKAN", state_changed_at: new Date().toISOString() })
    .eq("id", room.id);

  // Kirim Telegram ke semua penerima aktif.
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  if (!token) return;

  const { data: recipients } = await admin
    .from("recipients")
    .select("chat_id")
    .eq("active", true);

  const text = `🚽 *${room.name}* perlu dibersihkan\\!\n\nAlasan: ${evaluation.reason}`;
  for (const r of recipients ?? []) {
    try {
      await sendTelegramMessage(token, r.chat_id, text);
    } catch (err) {
      console.error(`Gagal kirim Telegram ke ${r.chat_id}:`, err);
    }
  }
}
