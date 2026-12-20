// Edge Function: telegram-webhook — terima callback_query dari tombol Telegram.
// Runtime: Deno. verify_jwt = false (panggilan dari server Telegram, bukan browser).

import { createClient } from "npm:@supabase/supabase-js@2";
import { parseCallback } from "../_shared/cleaningLogic.ts";
import {
  answerCallbackQuery,
  editTelegramMessage,
  escMd,
  sendTelegramMessage,
} from "../_shared/telegram.ts";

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
  if (req.method !== "POST") return json({ ok: true });

  // Fungsi ini publik (verify_jwt = false) — tanpa pemeriksaan ini siapa pun yang tahu
  // URL-nya bisa memalsukan callback "Sudah Dibersihkan". Set secret yang sama saat
  // setWebhook (parameter secret_token); Telegram mengirimnya di header berikut.
  const webhookSecret = Deno.env.get("TELEGRAM_WEBHOOK_SECRET");
  if (webhookSecret && req.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret) {
    return json({ ok: false, error: "unauthorized" }, 401);
  }

  const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
  if (!token) return json({ ok: false, error: "TELEGRAM_BOT_TOKEN tidak ada" }, 500);

  let update: Record<string, unknown>;
  try {
    update = await req.json();
  } catch {
    return json({ ok: false }, 400);
  }

  const cbq = update.callback_query as
    | {
        id: string;
        from: { id: number; first_name: string };
        message: { message_id: number; chat: { id: number } };
        data: string;
      }
    | undefined;

  if (!cbq) return json({ ok: true });

  const parsed = parseCallback(cbq.data ?? "");

  // Identitas marbot = chat_id terdaftar & aktif di recipients (tanpa akun).
  // Cocokkan id pengguna ATAU id chat asal pesan (penerima bisa berupa grup Telegram).
  const { data: recipients } = await admin
    .from("recipients")
    .select("id")
    .in("chat_id", [cbq.from.id, cbq.message?.chat?.id].filter((v) => v !== undefined))
    .eq("active", true)
    .limit(1);
  if (!recipients?.length) {
    await answerCallbackQuery(token, cbq.id, "Akun Telegram Anda belum terdaftar sebagai petugas.");
    return json({ ok: true });
  }

  let toast: string | undefined;
  if (parsed.type === "clean") {
    toast = await handleConfirmClean(token, cbq, parsed.cleaningId);
  } else if (parsed.type === "checklist") {
    toast = await handleChecklist(token, cbq, parsed.cleaningId, parsed.item);
  }

  // Satu callback_query hanya boleh dijawab sekali — jawab di sini dengan toast handler.
  await answerCallbackQuery(token, cbq.id, toast);
  return json({ ok: true });
});

async function handleConfirmClean(
  token: string,
  cbq: { from: { id: number; first_name: string }; message: { message_id: number; chat: { id: number } } },
  cleaningId: string,
): Promise<string | undefined> {
  const { data: cleaning } = await admin
    .from("cleanings")
    .select("id, room_id, confirmed_at, notify_log")
    .eq("id", cleaningId)
    .maybeSingle();

  if (!cleaning) return "Data pembersihan tidak ditemukan.";
  if (cleaning.confirmed_at) return "Sudah dikonfirmasi sebelumnya.";

  const { data: settingsRows } = await admin.from("settings").select("key, value");
  const s: Record<string, string> = {};
  for (const row of settingsRows ?? []) s[row.key] = row.value;
  const verifyMinutes = Number(s.verify_minutes ?? 40);

  const now = new Date();
  const verifyDueAt = new Date(now.getTime() + verifyMinutes * 60_000).toISOString();

  // Konfirmasi cleaning + atur waktu verifikasi. Filter confirmed_at IS NULL mencegah
  // dua marbot yang menekan tombol bersamaan sama-sama memproses konfirmasi.
  const { data: claimed } = await admin.from("cleanings").update({
    confirmed_at: now.toISOString(),
    confirmed_by_chat_id: cbq.from.id,
    verify_due_at: verifyDueAt,
  }).eq("id", cleaningId).is("confirmed_at", null).select("id");
  if (!claimed?.length) return "Sudah dikonfirmasi sebelumnya.";

  // Reset state ruangan & baseline pemakaian.
  const { data: room } = await admin
    .from("rooms")
    .select("id, name, usage_baseline")
    .eq("id", cleaning.room_id)
    .maybeSingle();

  if (room) {
    // Ambil total pemakaian saat ini sebagai baseline baru.
    const { data: latestCounts } = await admin
      .from("stall_counts")
      .select("stall_id, cumulative_count")
      .in(
        "stall_id",
        (await admin.from("stalls").select("id").eq("room_id", room.id)).data?.map((s: { id: string }) => s.id) ?? [],
      )
      .order("id", { ascending: false })
      .limit(50);

    const seenStalls = new Set<string>();
    let newBaseline = 0;
    for (const row of latestCounts ?? []) {
      if (!seenStalls.has(row.stall_id)) {
        seenStalls.add(row.stall_id);
        newBaseline += row.cumulative_count;
      }
    }

    await admin.from("rooms").update({
      state: "BERSIH",
      state_changed_at: now.toISOString(),
      usage_baseline: newBaseline,
    }).eq("id", room.id);
  }

  // Edit semua pesan notifikasi → terkonfirmasi.
  const jam = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
  const namaMarbot = escMd(cbq.from.first_name);
  const namaRuangan = escMd(room?.name ?? "Ruangan");
  const editedText =
    `✅ *${namaRuangan}* sudah dibersihkan\n\nDikonfirmasi oleh ${namaMarbot} pukul ${escMd(jam)} WIB`;

  const notifyLog = (cleaning.notify_log as Array<{ chat_id: string; message_id: number }>) ?? [];
  for (const entry of notifyLog) {
    try {
      await editTelegramMessage(token, entry.chat_id, entry.message_id, editedText);
    } catch {
      // Pesan mungkin sudah dihapus — abaikan
    }
  }

  // Kirim checklist ke chat yang menekan tombol.
  await sendTelegramMessage(
    token,
    cbq.message.chat.id,
    `Tandai kondisi saat ini di *${namaRuangan}*:`,
    {
      inline_keyboard: [
        [
          { text: "🧴 Sabun ada", callback_data: `checklist:${cleaningId}:sabun` },
          { text: "🧻 Tisu ada", callback_data: `checklist:${cleaningId}:tisu` },
        ],
        [
          { text: "🪣 Gayung ada", callback_data: `checklist:${cleaningId}:gayung` },
          { text: "✔ Selesai", callback_data: `checklist:${cleaningId}:selesai` },
        ],
      ],
    },
  );
  return "Terima kasih, konfirmasi tersimpan.";
}

async function handleChecklist(
  token: string,
  cbq: { message: { message_id: number; chat: { id: number } }; from: { id: number } },
  cleaningId: string,
  item: string,
): Promise<string | undefined> {
  const { data: cleaning } = await admin
    .from("cleanings")
    .select("id, checklist")
    .eq("id", cleaningId)
    .maybeSingle();

  if (!cleaning) return "Data pembersihan tidak ditemukan.";

  if (item === "selesai") {
    const items = (cleaning.checklist as string[]) ?? [];
    const ringkasan = items.length
      ? items.map((i) => `• ${i}`).join("\n")
      : "_\\(tidak ada yang ditandai\\)_";
    await editTelegramMessage(
      token,
      cbq.message.chat.id,
      cbq.message.message_id,
      `✔ Checklist disimpan:\n${ringkasan}`,
    );
    return "Checklist disimpan.";
  }

  const existing = (cleaning.checklist as string[]) ?? [];
  if (!existing.includes(item)) {
    await admin
      .from("cleanings")
      .update({ checklist: [...existing, item] })
      .eq("id", cleaningId);
  }

  return `${item} ✓`;
}
