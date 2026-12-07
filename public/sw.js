self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(data.title ?? "QuickImg", {
      body: data.body ?? "Your shared file was viewed.",
      icon: "/favicon.ico",
      badge: "/favicon.ico",
      tag: data.token ?? "quickimg-notify",
      data: { token: data.token },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      if (list.length > 0) return list[0].focus();
      return clients.openWindow("/");
    })
  );
});
