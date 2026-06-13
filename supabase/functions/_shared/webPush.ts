// Helper pengiriman web push — dipakai dari Edge Functions (Deno + npm:web-push).

import webpush from "npm:web-push@3.6.7";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

let vapidReady = false;

function ensureVapid(): boolean {
  if (vapidReady) return true;
  const subject   = Deno.env.get("VAPID_SUBJECT");
  const publicKey = Deno.env.get("VAPID_PUBLIC_KEY");
  const privateKey= Deno.env.get("VAPID_PRIVATE_KEY");
  if (!subject || !publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidReady = true;
  return true;
}

export async function sendPushToAll(
  admin: SupabaseClient,
  title: string,
  body: string,
  tag: string,
): Promise<void> {
  if (!ensureVapid()) return; // VAPID belum dikonfigurasi — diam
  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .eq("active", true);
  for (const sub of subs ?? []) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ title, body, tag }),
      );
    } catch (err: unknown) {
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 410 || status === 404) {
        // Endpoint kedaluwarsa — nonaktifkan
        await admin.from("push_subscriptions").update({ active: false }).eq("id", sub.id);
      }
    }
  }
}
