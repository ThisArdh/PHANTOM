// Edge Function: ingest — pintu masuk data dari node ESP32 / simulator.
// Runtime: Deno (file ini di-exclude dari tsc root; logika murni ada di _shared).
//
// Autentikasi: header x-device-key (bukan JWT — set verify_jwt=false).
// Idempotensi: unique (device_id, seq) → duplikat dijawab ok tanpa insert ganda.

import { createClient } from "npm:@supabase/supabase-js@2";
import { validatePayload } from "../_shared/contract.ts";
import { evaluateDirty, type DirtyRules } from "../_shared/rules.ts";
import { escMd, sendTelegramMessage } from "../_shared/telegram.ts";
import { shouldSendHeld } from "../_shared/cleaningLogic.ts";
import { isPrayerWindow, localDateStr, parseTimeToMs } from "../_shared/prayerLogic.ts";
import {
  evaluateIncident,
  isBatteryLow,
  isFlood,
  isWaterLow,
} from "../_shared/incidentLogic.ts";
import { isInCalibration } from "../_shared/calibrationLogic.ts";
import { sendPushToAll } from "../_shared/webPush.ts";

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
    .select("id, room_id, kind, name, active")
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

  if (insertError) return json({ error: insertError.message }, 500);

  const duplicate = inserted === null;

  if (!duplicate && device.room_id && payload.stall_counts?.length) {
    const { data: stalls, error: stallsError } = await admin
      .from("stalls")
      .select("id, label")
      .eq("room_id", device.room_id);
    if (stallsError) return json({ error: stallsError.message }, 500);

    const byLabel = new Map((stalls ?? []).map((s) => [s.label, s.id]));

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

  await admin
    .from("devices")
    .update({
      last_seen_at: new Date().toISOString(),
      ...(payload.metrics.battery_pct !== undefined
        ? { battery_pct: payload.metrics.battery_pct }
        : {}),
    })
    .eq("id", device.id);

  if (!duplicate && device.room_id && device.kind === "room_node") {
    await evaluateDirtyAndNotify(
      device.room_id,
      payload.metrics.voc_index ?? null,
      payload.stall_counts,
      payload.pir_count ?? null,
    );
  }

  if (!duplicate) {
    await handleIncidents(device, payload);
  }

  return json({ ok: true, duplicate });
});

async function evaluateDirtyAndNotify(
  roomId: string,
  vocIndex: number | null,
  stallCounts: { stall_label: string; cumulative_count: number }[] | undefined,
  pirCount: number | null,
) {
  const { data: room } = await admin
    .from("rooms")
    .select("id, name, state, state_changed_at, usage_baseline, calibration_until")
    .eq("id", roomId)
    .maybeSingle();

  if (!room || room.state !== "BERSIH") return;

  // Dalam mode kalibrasi: kumpulkan data diam, jangan kirim notif kotor.
  if (isInCalibration(room.calibration_until, Date.now())) {
    console.log(`Kalibrasi aktif — notif kotor dilewati: ${room.name}`);
    return;
  }

  const { data: settingsRows } = await admin.from("settings").select("key, value");
  const s: Record<string, string> = {};
  for (const row of settingsRows ?? []) s[row.key] = row.value;

  const rules: DirtyRules = {
    vocThreshold: Number(s.voc_dirty_threshold ?? 150),
    usageThreshold: Number(s.usage_dirty_threshold ?? 15),
    timeHours: Number(s.time_dirty_hours ?? 5),
  };
  const pirBusyThreshold = Number(s.pir_busy_threshold ?? 0);
  const maxHoldMinutes = Number(s.max_hold_minutes ?? 60);

  const currentUsage = (stallCounts ?? []).reduce(
    (sum, sc) => sum + sc.cumulative_count,
    0,
  );
  const usageSinceClean = Math.max(0, currentUsage - (room.usage_baseline ?? 0));

  const stateChangedAt = room.state_changed_at
    ? new Date(room.state_changed_at).getTime()
    : 0;
  const hoursSinceClean = (Date.now() - stateChangedAt) / (1000 * 60 * 60);

  const evaluation = evaluateDirty({ vocIndex, usageSinceClean, hoursSinceClean, rules });
  if (!evaluation.dirty) return;

  const now = new Date();
  const nowIso = now.toISOString();
  const isBusy = pirCount !== null && pirCount > pirBusyThreshold;

  // Cek jendela waktu sholat — tahan notif seperti gerbang ramai.
  // Tanggal LOKAL masjid (bukan UTC) agar jadwal Subuh dini hari tidak salah hari.
  const prayerOffset = Number(s.prayer_utc_offset ?? 7);
  const todayStr = localDateStr(now.getTime(), prayerOffset);
  const { data: prayerRow } = await admin
    .from("prayer_times")
    .select("fajr, dhuhr, asr, maghrib, isha")
    .eq("date", todayStr)
    .maybeSingle();
  const prayerTimesMs = prayerRow
    ? [prayerRow.fajr, prayerRow.dhuhr, prayerRow.asr, prayerRow.maghrib, prayerRow.isha]
        .map((t) => parseTimeToMs(t, todayStr, prayerOffset))
    : [];
  const prayerBeforeMs = Number(s.prayer_window_before_minutes ?? 10) * 60_000;
  const prayerAfterMs = Number(s.prayer_window_after_minutes ?? 20) * 60_000;
  const inPrayerWindow = isPrayerWindow(prayerTimesMs, now.getTime(), prayerBeforeMs, prayerAfterMs);

  if (isBusy || inPrayerWindow) {
    // Ruangan ramai — tahan notifikasi, catat held_since.
    await admin.from("cleanings").insert({
      room_id: room.id,
      reason: evaluation.reason,
      held_since: nowIso,
      // notified_at sengaja null — cron-tick akan isi saat sepi
    });
    await admin.from("rooms")
      .update({ state: "PERLU_DIBERSIHKAN", state_changed_at: nowIso })
      .eq("id", room.id);
    console.log(`Notif ditahan (${inPrayerWindow ? "jendela sholat" : `ramai, pir=${pirCount}`}): ${room.name}`);
    return;
  }

  // Ruangan kosong — buat cleaning record + kirim notif langsung.
  const { data: cleaning, error: cleanErr } = await admin
    .from("cleanings")
    .insert({ room_id: room.id, reason: evaluation.reason, notified_at: nowIso })
    .select("id")
    .single();
  if (cleanErr || !cleaning) return;

  await admin.from("rooms")
    .update({ state: "PERLU_DIBERSIHKAN", state_changed_at: nowIso })
    .eq("id", room.id);

  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  if (!token) return;

  await sendNotification(token, cleaning.id, room.name, evaluation.reason ?? "");
}

async function sendNotification(
  token: string,
  cleaningId: string,
  roomName: string,
  reason: string,
) {
  const { data: recipients } = await admin
    .from("recipients").select("chat_id").eq("active", true);

  const text = `🚽 *${escMd(roomName)}* perlu dibersihkan\\!\n\nAlasan: ${escMd(reason)}`;
  const keyboard = {
    inline_keyboard: [[
      { text: "✅ Sudah Dibersihkan", callback_data: `clean:${cleaningId}` },
    ]],
  };

  const notifyLog: Array<{ chat_id: string; message_id: number }> = [];
  for (const r of recipients ?? []) {
    try {
      const sent = await sendTelegramMessage(token, r.chat_id, text, keyboard);
      notifyLog.push(sent);
    } catch (err) {
      console.error(`Gagal kirim Telegram ke ${r.chat_id}:`, err);
    }
  }

  await admin.from("cleanings").update({ notify_log: notifyLog }).eq("id", cleaningId);
}

// ── Deteksi & pengelolaan insiden ────────────────────────────────────────────

async function handleIncidents(
  device: { id: string; room_id: string | null; kind: string; name: string },
  payload: { metrics: { battery_pct?: number; flood?: boolean; tank_level_pct?: number } },
) {
  const { data: settingsRows } = await admin.from("settings").select("key, value");
  const s: Record<string, string> = {};
  for (const row of settingsRows ?? []) s[row.key] = row.value;

  const tankLowPct = Number(s.tank_low_pct ?? 20);
  const batteryLowPct = Number(s.battery_low_pct ?? 20);
  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");

  const { data: open } = await admin
    .from("incidents")
    .select("id, type")
    .eq("device_id", device.id)
    .is("resolved_at", null);
  const openByType = new Map((open ?? []).map((i: { id: string; type: string }) => [i.type, i.id]));

  const nowIso = new Date().toISOString();

  // Tutup insiden offline jika perangkat kembali online (sudah terjangkau oleh ingest ini).
  if (openByType.has("offline")) {
    await admin.from("incidents").update({ resolved_at: nowIso }).eq("id", openByType.get("offline"));
    console.log(`Insiden offline ditutup: ${device.name}`);
  }

  // Flood (hanya room_node)
  if (device.kind === "room_node") {
    const floodOn = isFlood(payload.metrics.flood);
    const action = evaluateIncident(floodOn, openByType.has("flood"));
    if (action === "open") {
      await admin.from("incidents").insert({
        device_id: device.id,
        room_id: device.room_id,
        type: "flood",
        detail: "Banjir terdeteksi",
        opened_at: nowIso,
      });
      if (token) await notifyIncident(token, "flood", device.name, "Banjir terdeteksi", "all");
      await sendPushToAll(admin, "🚨 Banjir terdeteksi", device.name, "flood").catch(() => {});
    } else if (action === "close") {
      await admin.from("incidents").update({ resolved_at: nowIso }).eq("id", openByType.get("flood"));
    }
  }

  // Water low (hanya tank_node)
  if (device.kind === "tank_node") {
    const waterOn = isWaterLow(payload.metrics.tank_level_pct ?? null, tankLowPct);
    const action = evaluateIncident(waterOn, openByType.has("water_low"));
    if (action === "open") {
      const detail = `Level air: ${payload.metrics.tank_level_pct ?? "?"}%`;
      await admin.from("incidents").insert({
        device_id: device.id,
        type: "water_low",
        detail,
        opened_at: nowIso,
      });
      if (token) await notifyIncident(token, "water_low", device.name, detail, "all");
      await sendPushToAll(admin, "🪣 Air hampir habis", `${device.name} — ${detail}`, "water_low").catch(() => {});
    } else if (action === "close") {
      await admin.from("incidents").update({ resolved_at: nowIso }).eq("id", openByType.get("water_low"));
    }
  }

  // Battery low (semua perangkat)
  const batteryOn = isBatteryLow(payload.metrics.battery_pct ?? null, batteryLowPct);
  const battAction = evaluateIncident(batteryOn, openByType.has("battery_low"));
  if (battAction === "open") {
    const detail = `Baterai: ${payload.metrics.battery_pct ?? "?"}%`;
    await admin.from("incidents").insert({
      device_id: device.id,
      room_id: device.room_id ?? null,
      type: "battery_low",
      detail,
      opened_at: nowIso,
    });
    if (token) await notifyIncident(token, "battery_low", device.name, detail, "all");
  } else if (battAction === "close") {
    await admin.from("incidents").update({ resolved_at: nowIso }).eq("id", openByType.get("battery_low"));
  }
}

async function notifyIncident(
  token: string,
  type: string,
  deviceName: string,
  detail: string,
  audience: "all" | "pengurus",
) {
  const ICONS: Record<string, string> = {
    flood: "🚨",
    water_low: "🪣",
    battery_low: "🔋",
    offline: "📡",
  };
  const icon = ICONS[type] ?? "⚠️";

  let query = admin.from("recipients").select("chat_id").eq("active", true);
  if (audience === "pengurus") query = query.eq("role", "pengurus");

  const { data: recipients } = await query;
  const text = `${icon} *${escMd(deviceName)}* — ${escMd(detail)}`;

  for (const r of recipients ?? []) {
    try {
      await sendTelegramMessage(token, r.chat_id, text, undefined);
    } catch (err) {
      console.error(`Gagal kirim insiden ke ${r.chat_id}:`, err);
    }
  }
}
