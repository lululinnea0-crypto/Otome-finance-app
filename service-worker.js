
// OTOME FINANCE SERVICE WORKER ♡

self.addEventListener('install', event => {
  console.log('Otome Finance está listo para instalarse ♡');
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  console.log('Otome Finance está activo ♡');
  event.waitUntil(self.clients.claim());
});

// RECIBIR MENSAJES SORPRESA ♡
self.addEventListener('push', event => {
  let data = {
    title: 'Otome Finance ♡',
    body: 'Uno de los chicos tiene un mensaje para ti.',
    character: 'Otome Finance'
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch {
      data.body = event.data.text();
    }
  }

 const options = {
  body: data.body,
  tag: 'otome-finance-' + Date.now(),
  renotify: true,
  silent: false,
  data: {
    url: self.registration.scope
  }
};
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// AL TOCAR LA NOTIFICACIÓN ♡
self.addEventListener('notificationclick', event => {
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then(clients => {
      for (const client of clients) {
        if ('focus' in client) {
          return client.focus();
        }
      }

      return self.clients.openWindow(
        event.notification.data.url
      );
    })
  );
});
