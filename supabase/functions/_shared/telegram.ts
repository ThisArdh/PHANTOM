// Helper Telegram — murni fetch, tidak ada dependensi runtime.

export interface SentMessage {
  message_id: number;
  chat_id: string;
}

export async function sendTelegramMessage(
  token: string,
  chatId: number | bigint | string,
  text: string,
  replyMarkup?: unknown,
): Promise<SentMessage> {
  const body: Record<string, unknown> = {
    chat_id: String(chatId),
    text,
    parse_mode: "MarkdownV2",
  };
  if (replyMarkup) body.reply_markup = replyMarkup;

  const res = await fetch(
    `https://api.telegram.org/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Telegram sendMessage gagal: ${res.status} ${err}`);
  }
  const data = await res.json() as { result: { message_id: number } };
  return { message_id: data.result.message_id, chat_id: String(chatId) };
}

export async function editTelegramMessage(
  token: string,
  chatId: number | bigint | string,
  messageId: number,
  text: string,
  replyMarkup?: unknown,
): Promise<void> {
  const body: Record<string, unknown> = {
    chat_id: String(chatId),
    message_id: messageId,
    text,
    parse_mode: "MarkdownV2",
  };
  if (replyMarkup !== undefined) body.reply_markup = replyMarkup;

  const res = await fetch(
    `https://api.telegram.org/bot${token}/editMessageText`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Telegram editMessageText gagal: ${res.status} ${err}`);
  }
}

export async function answerCallbackQuery(
  token: string,
  callbackQueryId: string,
  text?: string,
): Promise<void> {
  const body: Record<string, unknown> = { callback_query_id: callbackQueryId };
  if (text) body.text = text;
  await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** Escape karakter khusus MarkdownV2 Telegram. */
export function escMd(text: string): string {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, "\\$&");
}
