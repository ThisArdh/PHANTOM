"use client";

import { useEffect, useState } from "react";
import { IconBell } from "./icons";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

type Status = "idle" | "subscribed" | "unsupported" | "loading";

export default function PushSubscribeButton() {
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("unsupported");
      return;
    }
    navigator.serviceWorker.ready.then(async (reg) => {
      const sub = await reg.pushManager.getSubscription();
      if (sub) setStatus("subscribed");
    });
  }, []);

  async function handleSubscribe() {
    if (!VAPID_PUBLIC_KEY) {
      alert("VAPID public key belum dikonfigurasi.");
      return;
    }
    setStatus("loading");
    try {
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setStatus("idle"); return; }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: VAPID_PUBLIC_KEY,
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      if (res.ok) setStatus("subscribed");
      else setStatus("idle");
    } catch {
      setStatus("idle");
    }
  }

  async function handleUnsubscribe() {
    setStatus("loading");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
        await sub.unsubscribe();
      }
      setStatus("idle");
    } catch {
      setStatus("idle");
    }
  }

  if (status === "unsupported") return null;

  if (status === "subscribed") {
    return (
      <button
        onClick={handleUnsubscribe}
        className="flex h-10 items-center gap-2 rounded-full bg-iris-soft px-3 text-sm font-semibold text-iris transition-transform active:scale-95"
        title="Notifikasi di perangkat ini aktif. Klik untuk mematikan."
        aria-label="Matikan notifikasi di perangkat ini"
      >
        <IconBell width={18} height={18} /> <span className="hidden lg:inline">Notifikasi aktif</span>
      </button>
    );
  }

  return (
    <button
      onClick={handleSubscribe}
      disabled={status === "loading"}
      className="flex h-10 items-center gap-2 rounded-full bg-white px-3 text-sm font-semibold text-muted shadow-card transition-[color,transform] hover:text-ink active:scale-95 disabled:opacity-50"
      title="Terima notifikasi di perangkat ini"
      aria-label="Nyalakan notifikasi di perangkat ini"
    >
      <IconBell width={18} height={18} /> <span className="hidden lg:inline">Nyalakan notifikasi</span>
    </button>
  );
}
