// Edge Function: cron-tick — dijalankan setiap 5 menit oleh pg_cron / Supabase Schedules.
// Tugas: (1) kirim pengingat notifikasi yang belum direspons, (2) verifikasi VOC pasca-bersih.

import { createClient } from "npm:@supabase/supabase-js@2";
import { needsReminder, needsVerification, shouldSendHeld } from "../_shared/cleaningLogic.ts";
import { escMd, sendTelegramMessage } from "../_shared/telegram.ts";
import { evaluateIncident, isDeviceOffline } from "../_shared/incidentLogic.ts";
import {
  formatLocalHHMM,
  isFridayReminderDue,
  isPrayerWindow,
  localDateStr,
  parseTimeToMs,
} from "../_shared/prayerLogic.ts";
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

Deno.serve(async (req) => {
  // Lindungi dengan secret sederhana agar tidak bisa dipanggil sembarangan.
  const cronSecret = Deno.env.get("CRON_SECRET");
  if (cronSecret) {
    const auth = req.headers.get("authorization") ?? "";
    if (auth !== `Bearer ${cronSecret}`) {
      return json({ error: "unauthorized" }, 401);
    }
  }

  const now = Date.now();
  const results = await Promise.allSettled([
    runReminders(now),
    runVerifications(now),
    runHeldNotifications(now),
    runOfflineDetection(now),
    runFridayReminder(now),
  ]);

  const errors = results
    .filter((r) => r.status === "rejected")
    .map((r) => (r as PromiseRejectedResult).reason?.message ?? "unknown");

  return json({ ok: errors.length === 0, errors });
});

async function getSettings(): Promise<Record<string, string>> {
  const { data } = await admin.from("settings").select("key, value");
  const s: Record<string, string> = {};
  for (const row of data ?? []) s[row.key] = row.value;
  return s;
}

async function getToken(): Promise<string | null> {
  return Deno.env.get("TELEGRAM_BOT_TOKEN") ?? null;
}

// ── Helper: jadwal sholat hari ini ────────────────────────────────────────────

async function getPrayerTimesMs(
  nowMs: number,
  s: Record<string, string>,
): Promise<number[]> {
  // Tanggal LOKAL masjid — prayer_times disimpan per tanggal lokal (lihat cron-daily).
  const offset = Number(s.prayer_utc_offset ?? 7);
  const todayStr = localDateStr(nowMs, offset);
  const { data } = await admin
    .from("prayer_times")
    .select("fajr, dhuhr, asr, maghrib, isha")
    .eq("date", todayStr)
    .maybeSingle();
  if (!data) return [];
  return [data.fajr, data.dhuhr, data.asr, data.maghrib, data.isha]
    .map((t) => parseTimeToMs(t, todayStr, offset));
}

// ── Gerbang okupansi — kirim notif yang tertahan ──────────────────────────────

async function runHeldNotifications(nowMs: number) {
  const s = await getSettings();
  const maxHoldMinutes = Number(s.max_hold_minutes ?? 60);
  const pirBusyThreshold = Number(s.pir_busy_threshold ?? 0);
  const token = await getToken();
  if (!token) return;

  const prayerTimesMs = await getPrayerTimesMs(nowMs, s);
  const prayerBeforeMs = Number(s.prayer_window_before_minutes ?? 10) * 60_000;
  const prayerAfterMs = Number(s.prayer_window_after_minutes ?? 20) * 60_000;
  const inPrayerWindow = isPrayerWindow(prayerTimesMs, nowMs, prayerBeforeMs, prayerAfterMs);

  // Cari cleaning yang masih ditahan (held_since ada, notified_at kosong).
  const { data: held } = await admin
    .from("cleanings")
    .select("id, room_id, held_since, reason, rooms(id, name, calibration_until)")
    .is("notified_at", null)
    .not("held_since", "is", null)
    .is("confirmed_at", null);

  for (const c of held ?? []) {
    // Ambil pir_count terbaru dari reading terakhir ruangan ini.
    const room = c.rooms as unknown as { id: string; name: string; calibration_until: string | null } | null;
    if (!room) continue;

    if (isInCalibration(room.calibration_until, nowMs)) continue;

    const { data: device } = await admin
      .from("devices")
      .select("id")
      .eq("room_id", room.id)
      .eq("kind", "room_node")
      .maybeSingle();

    let latestPir: number | null = null;
    if (device) {
      const { data: reading } = await admin
        .from("readings")
        .select("pir_count")
        .eq("device_id", device.id)
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();
      latestPir = reading?.pir_count ?? null;
    }

    // Jendela sholat berlaku seperti gerbang ramai — tahan tanpa batas timeout.
    if (inPrayerWindow) continue;

    const gate = shouldSendHeld({
      heldSince: c.held_since,
      pirCount: latestPir,
      nowMs,
      maxHoldMinutes,
      pirBusyThreshold,
    });

    if (!gate.send) continue;

    console.log(`Kirim notif tertahan (${gate.reason}): ${room.name}`);

    // Kirim notifikasi.
    const { data: recipients } = await admin
      .from("recipients").select("chat_id").eq("active", true);

    const text = `🚽 *${escMd(room.name)}* perlu dibersihkan\\!${gate.reason === "timeout" ? " \\(notifikasi terlambat — ruangan tadi ramai\\)" : ""}\n\nAlasan: ${escMd(c.reason ?? "")}`;
    const keyboard = {
      inline_keyboard: [[
        { text: "✅ Sudah Dibersihkan", callback_data: `clean:${c.id}` },
      ]],
    };

    const notifyLog: Array<{ chat_id: string; message_id: number }> = [];
    for (const r of recipients ?? []) {
      try {
        const sent = await sendTelegramMessage(token, r.chat_id, text, keyboard);
        notifyLog.push(sent);
      } catch (err) {
        console.error("Gagal kirim held notif:", err);
      }
    }

    await admin.from("cleanings").update({
      notified_at: new Date(nowMs).toISOString(),
      notify_log: notifyLog,
    }).eq("id", c.id);
  }
}

// ── Pengingat ──────────────────────────────────────────────────────────────────

async function runReminders(nowMs: number) {
  const s = await getSettings();
  const reminderMinutes = Number(s.reminder_minutes ?? 30);

  // Cari cleaning yang belum dikonfirmasi, belum diingatkan, dan sudah lewat batas waktu.
  const { data: pendingCleanings } = await admin
    .from("cleanings")
    .select("id, room_id, notified_at, reminded_at, notify_log, rooms(name, calibration_until)")
    .is("confirmed_at", null)
    .is("reminded_at", null)
    .not("notified_at", "is", null);

  const token = await getToken();
  if (!token) return;

  for (const c of pendingCleanings ?? []) {
    if (!needsReminder(c.notified_at, c.reminded_at, nowMs, reminderMinutes)) continue;

    const roomData = c.rooms as unknown as { name: string; calibration_until: string | null } | null;
    if (isInCalibration(roomData?.calibration_until ?? null, nowMs)) continue;

    const roomName = roomData?.name ?? "Ruangan";
    const { data: recipients } = await admin
      .from("recipients")
      .select("chat_id")
      .eq("active", true);

    for (const r of recipients ?? []) {
      try {
        await sendTelegramMessage(
          token,
          r.chat_id,
          `⏰ *Pengingat:* ${escMd(roomName)} masih perlu dibersihkan\\!\n\nBelum ada konfirmasi sejak notifikasi pertama\\.`,
          {
            inline_keyboard: [[
              { text: "✅ Sudah Dibersihkan", callback_data: `clean:${c.id}` },
            ]],
          },
        );
      } catch (err) {
        console.error("Gagal kirim pengingat:", err);
      }
    }

    await admin
      .from("cleanings")
      .update({ reminded_at: new Date(nowMs).toISOString() })
      .eq("id", c.id);

    await sendPushToAll(admin, "⏰ Pembersihan tertunda", `${roomName} belum dikonfirmasi`, "reminder").catch(() => {});
  }
}

// ── Verifikasi pasca-bersih ────────────────────────────────────────────────────

async function runVerifications(nowMs: number) {
  const s = await getSettings();
  const vocThreshold = Number(s.voc_dirty_threshold ?? 150);

  const { data: pendingVerifs } = await admin
    .from("cleanings")
    .select("id, room_id, verify_due_at, verify_result, rooms(id, name, state)")
    .is("verify_result", null)
    .not("verify_due_at", "is", null)
    .not("confirmed_at", "is", null);

  const token = await getToken();

  for (const c of pendingVerifs ?? []) {
    if (!needsVerification(c.verify_due_at, c.verify_result, nowMs)) continue;

    const room = c.rooms as unknown as { id: string; name: string; state: string } | null;
    if (!room) continue;

    // Ambil VOC terbaru untuk ruangan ini.
    const { data: device } = await admin
      .from("devices")
      .select("id")
      .eq("room_id", room.id)
      .eq("kind", "room_node")
      .maybeSingle();

    let latestVoc: number | null = null;
    if (device) {
      const { data: reading } = await admin
        .from("readings")
        .select("voc_index")
        .eq("device_id", device.id)
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();
      latestVoc = reading?.voc_index ?? null;
    }

    const vocOk = latestVoc === null || latestVoc <= vocThreshold;

    if (vocOk) {
      await admin
        .from("cleanings")
        .update({ verify_result: "ok" })
        .eq("id", c.id);
    } else {
      // Verifikasi gagal — bau masih terdeteksi.
      await admin
        .from("cleanings")
        .update({ verify_result: "fail" })
        .eq("id", c.id);

      // Buka siklus pembersihan BARU. Cleaning lama sudah ber-confirmed_at sehingga
      // tombol "Sudah Dibersihkan" yang merujuk id lama akan diabaikan webhook —
      // tanpa record baru ruangan macet di PERLU_DIBERSIHKAN selamanya.
      const nowIso = new Date(nowMs).toISOString();
      const { data: retry, error: retryErr } = await admin
        .from("cleanings")
        .insert({
          room_id: room.id,
          reason: `Bau masih terdeteksi setelah dibersihkan (VOC: ${latestVoc})`,
          notified_at: nowIso,
        })
        .select("id")
        .single();
      if (retryErr || !retry) {
        console.error("Gagal membuat cleaning ulang:", retryErr);
        continue;
      }

      await admin
        .from("rooms")
        .update({ state: "PERLU_DIBERSIHKAN", state_changed_at: nowIso })
        .eq("id", room.id);

      if (token) {
        const { data: recipients } = await admin
          .from("recipients")
          .select("chat_id")
          .eq("active", true);

        const notifyLog: Array<{ chat_id: string; message_id: number }> = [];
        for (const r of recipients ?? []) {
          try {
            const sent = await sendTelegramMessage(
              token,
              r.chat_id,
              `⚠️ *${escMd(room.name)}* — bau masih terdeteksi\\!\n\nVOC: ${escMd(String(latestVoc))} \\(ambang: ${escMd(String(vocThreshold))}\\)\\. Mohon periksa kembali\\.`,
              {
                inline_keyboard: [[
                  { text: "✅ Sudah Dibersihkan", callback_data: `clean:${retry.id}` },
                ]],
              },
            );
            notifyLog.push(sent);
          } catch (err) {
            console.error("Gagal kirim verifikasi gagal:", err);
          }
        }
        await admin.from("cleanings").update({ notify_log: notifyLog }).eq("id", retry.id);
      }
    }
  }
}

// ── Deteksi node offline ───────────────────────────────────────────────────────

async function runOfflineDetection(nowMs: number) {
  const s = await getSettings();
  const offlineMinutes = Number(s.offline_minutes ?? 15);
  const token = await getToken();

  const { data: devices } = await admin
    .from("devices")
    .select("id, name, kind, last_seen_at, room_id")
    .eq("active", true);

  for (const device of devices ?? []) {
    const offline = isDeviceOffline(device.last_seen_at, nowMs, offlineMinutes);

    const { data: open } = await admin
      .from("incidents")
      .select("id")
      .eq("device_id", device.id)
      .eq("type", "offline")
      .is("resolved_at", null)
      .maybeSingle();

    const action = evaluateIncident(offline, !!open);

    if (action === "open") {
      await admin.from("incidents").insert({
        device_id: device.id,
        room_id: device.room_id ?? null,
        type: "offline",
        detail: `Tidak melapor sejak ${device.last_seen_at ?? "belum pernah"}`,
        opened_at: new Date(nowMs).toISOString(),
      });
      if (token) {
        const { data: recipients } = await admin
          .from("recipients")
          .select("chat_id")
          .eq("active", true)
          .eq("role", "pengurus");
        const text = `📡 *${escMd(device.name)}* — tidak melapor selama lebih dari ${offlineMinutes} menit\\.`;
        for (const r of recipients ?? []) {
          try {
            await sendTelegramMessage(token, r.chat_id, text, undefined);
          } catch (err) {
            console.error("Gagal kirim offline notif:", err);
          }
        }
        await sendPushToAll(admin, "📡 Node offline", `${device.name} tidak melapor`, "offline").catch(() => {});
      }
    } else if (action === "close") {
      await admin.from("incidents").update({
        resolved_at: new Date(nowMs).toISOString(),
      }).eq("id", open!.id);
    }
  }
}

// ── Reminder pre-Jumat ─────────────────────────────────────────────────────────

async function runFridayReminder(nowMs: number) {
  const s = await getSettings();
  const token = await getToken();
  if (!token) return;

  const prayerTimesMs = await getPrayerTimesMs(nowMs, s);
  if (prayerTimesMs.length < 2) return; // dhuhr adalah indeks ke-1 (fajr, dhuhr, asr, maghrib, isha)

  const dhuhrMs = prayerTimesMs[1]; // urutan: fajr(0), dhuhr(1), asr(2), maghrib(3), isha(4)
  const reminderMs = Number(s.prayer_friday_reminder_minutes ?? 45) * 60_000;
  const windowMs = 5 * 60_000; // window = 1 siklus cron-tick

  const offset = Number(s.prayer_utc_offset ?? 7);
  const todayStr = localDateStr(nowMs, offset);
  const isFriday = new Date(`${todayStr}T00:00:00Z`).getUTCDay() === 5;

  if (!isFridayReminderDue(dhuhrMs, nowMs, isFriday, reminderMs, windowMs)) return;

  // Cegah pengiriman ganda dalam hari yang sama.
  if ((s.friday_reminder_last_date ?? "") === todayStr) return;

  const { data: recipients } = await admin
    .from("recipients")
    .select("chat_id")
    .eq("active", true)
    .eq("role", "marbot");

  const text =
    `🕌 *Pengingat Jumat* — Dzuhur sekitar ${formatLocalHHMM(dhuhrMs, offset)} WIB\\.\n\nMohon pastikan toilet sudah bersih dan air cukup sebelum sholat Jumat\\.`;

  for (const r of recipients ?? []) {
    try {
      await sendTelegramMessage(token, r.chat_id, text, undefined);
    } catch (err) {
      console.error("Gagal kirim reminder Jumat:", err);
    }
  }

  // Catat tanggal terakhir terkirim agar tidak kirim ulang hari ini.
  await admin
    .from("settings")
    .upsert({ key: "friday_reminder_last_date", value: todayStr }, { onConflict: "key" });

  console.log(`Reminder Jumat terkirim untuk ${todayStr}`);
}
