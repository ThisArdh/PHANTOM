// Helper kirim pesan Telegram — murni fetch, tidak ada dependensi runtime.

export async function sendTelegramMessage(
  token: string,
  chatId: number | bigint | string,
  text: string,
  replyMarkup?: unknown,
): Promise<void> {
  const body: Record<string, unknown> = {
    chat_id: String(chatId),
    text,
    parse_mode: "Markdown",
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
}
