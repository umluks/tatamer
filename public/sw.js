/**
 * ==============================================================================
 * FIGHTCORE — SERVICE WORKER & NOTIFICAÇÕES WEB PUSH (PWA)
 * ==============================================================================
 * Gerencia a recepção de alertas push em segundo plano para dispositivos
 * Android (Chrome PWA) e iOS 16.4+ (Safari Web Push com PWA na Tela de Início).
 */

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Recepção de Notificação Web Push
self.addEventListener("push", (event) => {
  let data = {
    title: "FightCore Tatame",
    body: "Você recebeu uma nova notificação da sua academia.",
    icon: "/fightcore-icon.svg",
    badge: "/fightcore-icon.svg",
    url: "/",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch {
      data.body = event.data.text() || data.body;
    }
  }

  const notificationOptions = {
    body: data.body,
    icon: data.icon || "/fightcore-icon.svg",
    badge: data.badge || "/fightcore-icon.svg",
    vibrate: [100, 50, 100, 50, 100],
    data: {
      url: data.url || "/",
      timestamp: Date.now(),
    },
    tag: data.tag || "fightcore-alert",
    renotify: true,
    actions: [
      {
        action: "open",
        title: "Abrir Tatame",
      },
      {
        action: "dismiss",
        title: "Dispensar",
      },
    ],
  };

  event.waitUntil(
    self.registration.showNotification(data.title, notificationOptions)
  );
});

// Interação ao Clicar na Notificação Nativa
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  if (event.action === "dismiss") {
    return;
  }

  const targetUrl = event.notification.data?.url || "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        // Se já existe uma aba ou janela do PWA aberta, foca nela e redireciona
        for (const client of clientList) {
          if ("focus" in client) {
            client.focus();
            if ("navigate" in client && client.url !== targetUrl) {
              return client.navigate(targetUrl);
            }
            return client;
          }
        }
        // Se não houver janela aberta, abre uma nova janela do PWA
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
