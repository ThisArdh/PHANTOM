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

  if (parsed.type === "clean") {
    await handleConfirmClean(token, cbq, parsed.cleaningId);
  } else if (parsed.type === "checklist") {
    await handleChecklist(token, cbq, parsed.cleaningId, parsed.item);
  }

  await answerCallbackQuery(token, cbq.id);
  return json({ ok: true });
});

async function handleConfirmClean(
  token: string,
  cbq: { from: { id: number; first_name: string }; message: { message_id: number; chat: { id: number } } },
  cleaningId: string,
) {
  const { data: cleaning } = await admin
    .from("cleanings")
    .select("id, room_id, confirmed_at, notify_log")
    .eq("id", cleaningId)
    .maybeSingle();

  if (!cleaning || cleaning.confirmed_at) return; // sudah dikonfirmasi

  const { data: settingsRows } = await admin.from("settings").select("key, value");
  const s: Record<string, string> = {};
  for (const row of settingsRows ?? []) s[row.key] = row.value;
  const verifyMinutes = Number(s.verify_minutes ?? 40);

  const now = new Date();
  const verifyDueAt = new Date(now.getTime() + verifyMinutes * 60_000).toISOString();

  // Konfirmasi cleaning + atur waktu verifikasi.
  await admin.from("cleanings").update({
    confirmed_at: now.toISOString(),
    confirmed_by_chat_id: cbq.from.id,
    verify_due_at: verifyDueAt,
  }).eq("id", cleaningId);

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
}

async function handleChecklist(
  token: string,
  cbq: { message: { message_id: number; chat: { id: number } }; from: { id: number } },
  cleaningId: string,
  item: string,
) {
  const { data: cleaning } = await admin
    .from("cleanings")
    .select("id, checklist")
    .eq("id", cleaningId)
    .maybeSingle();

  if (!cleaning) return;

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
    return;
  }

  const existing = (cleaning.checklist as string[]) ?? [];
  if (!existing.includes(item)) {
    await admin
      .from("cleanings")
      .update({ checklist: [...existing, item] })
      .eq("id", cleaningId);
  }

  await answerCallbackQuery(token, "", `${item} ✓`);
}
