// SEREVATHIA FINANCE — SERVICE WORKER ♡
// Los identificadores de los compañeros siguen siendo compatibles con Supabase.
const companionNames = Object.freeze({
  nathaniel: 'Aelric Asterion',
  castiel: 'Darian Valthor',
  kentin: 'Renard Everwyn',
  lysandro: 'Eryndel Sylvaeris',
  armin: 'Vael Nytheris'
});
const appTitle = 'Serevathia Finance ♡';
const defaultBody = 'Tu compañero tiene un mensaje para ti.';
let notificationSequence = 0;

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

function notificationTitle(title, character) {
  const raw = typeof title === 'string' ? title.trim() : '';
  if (raw) {
    return raw
      .replace(/\b(?:CDM|Otome) Finance\b/gi, 'Serevathia Finance')
      .replace(/\b(Nathaniel|Castiel|Kentin|Lysandro|Armin)\b/gi,
        name => companionNames[name.toLowerCase()]);
  }
  const key = typeof character === 'string' ? character.trim().toLowerCase() : '';
  const name = Object.prototype.hasOwnProperty.call(companionNames, key)
    ? companionNames[key]
    : Object.values(companionNames).find(n => n.toLowerCase() === key);
  return name ? `${name} ♡` : appTitle;
}

// RECIBIR MENSAJES SORPRESA ♡
self.addEventListener('push', event => {
  let data = {};
  if (event.data) {
    try {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        data = parsed;
      } else if (typeof parsed === 'string') {
        data.body = parsed;
      }
    } catch {
      data.body = event.data.text();
    }
  }

  const options = {
    body: typeof data.body === 'string' && data.body.trim() ? data.body : defaultBody,
    tag: 'serevathia-finance-' + Date.now() + '-' + (++notificationSequence),
    renotify: true,
    silent: false,
    data: { url: self.registration.scope }
  };
  event.waitUntil(self.registration.showNotification(
    notificationTitle(data.title, data.character), options
  ));
});

// AL TOCAR LA NOTIFICACIÓN ♡
// Abrir o enfocar únicamente la aplicación de este service worker.
function belongsToApp(clientUrl, scopeUrl) {
  try {
    const client = new URL(clientUrl);
    const scope = new URL(scopeUrl);
    const base = scope.pathname.endsWith('/') ? scope.pathname : scope.pathname + '/';
    return client.origin === scope.origin &&
      (client.pathname === scope.pathname || client.pathname.startsWith(base));
  } catch {
    return false;
  }
}

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const scope = self.registration.scope;
    const clients = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });
    for (const client of clients) {
      if (belongsToApp(client.url, scope) && typeof client.focus === 'function') {
        try { return await client.focus(); } catch { /* Probar otra ventana. */ }
      }
    }
    return self.clients.openWindow(scope);
  })());
});
