self.addEventListener("push", (event) => {
  let data = { title: "Pantau Toilet Masjid", body: "", tag: "toilet" };
  try { data = Object.assign(data, event.data?.json()); } catch {}
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      tag: data.tag,
      icon: "/favicon.ico",
      requireInteraction: true,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow("/dashboard"));
});
