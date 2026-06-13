// Edge Function: cron-tick — dijalankan setiap 5 menit oleh pg_cron / Supabase Schedules.
// Tugas: (1) kirim pengingat notifikasi yang belum direspons, (2) verifikasi VOC pasca-bersih.

import { createClient } from "npm:@supabase/supabase-js@2";
import { needsReminder, needsVerification } from "../_shared/cleaningLogic.ts";
import { escMd, sendTelegramMessage } from "../_shared/telegram.ts";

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

// ── Pengingat ──────────────────────────────────────────────────────────────────

async function runReminders(nowMs: number) {
  const s = await getSettings();
  const reminderMinutes = Number(s.reminder_minutes ?? 30);

  // Cari cleaning yang belum dikonfirmasi, belum diingatkan, dan sudah lewat batas waktu.
  const { data: pendingCleanings } = await admin
    .from("cleanings")
    .select("id, room_id, notified_at, reminded_at, notify_log, rooms(name)")
    .is("confirmed_at", null)
    .is("reminded_at", null)
    .not("notified_at", "is", null);

  const token = await getToken();
  if (!token) return;

  for (const c of pendingCleanings ?? []) {
    if (!needsReminder(c.notified_at, c.reminded_at, nowMs, reminderMinutes)) continue;

    const roomName = (c.rooms as { name: string } | null)?.name ?? "Ruangan";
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

    const room = c.rooms as { id: string; name: string; state: string } | null;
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

      await admin
        .from("rooms")
        .update({ state: "PERLU_DIBERSIHKAN", state_changed_at: new Date(nowMs).toISOString() })
        .eq("id", room.id);

      if (token) {
        const { data: recipients } = await admin
          .from("recipients")
          .select("chat_id")
          .eq("active", true);

        for (const r of recipients ?? []) {
          try {
            await sendTelegramMessage(
              token,
              r.chat_id,
              `⚠️ *${escMd(room.name)}* — bau masih terdeteksi\\!\n\nVOC: ${latestVoc} \\(ambang: ${vocThreshold}\\)\\. Mohon periksa kembali\\.`,
              {
                inline_keyboard: [[
                  { text: "✅ Sudah Dibersihkan", callback_data: `clean:${c.id}` },
                ]],
              },
            );
          } catch (err) {
            console.error("Gagal kirim verifikasi gagal:", err);
          }
        }
      }
    }
  }
}
