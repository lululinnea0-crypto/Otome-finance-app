// OTOME FINANCE SERVICE WORKER ♡

self.addEventListener('install', event => {
  console.log('Otome Finance está listo para instalarse ♡');
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  console.log('Otome Finance está activo ♡');
  event.waitUntil(self.clients.claim());
});