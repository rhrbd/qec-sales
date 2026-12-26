/* QEC Sales Portal app shell: lets the portal install as a phone app and open offline-first.
   Only this site's own files are cached; data calls to the CRM always go to the network. */
var CACHE = 'qec-sales-v11';
var SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/web.js?v=16', '/install.js?v=1'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n !== CACHE; }).map(function (n) { return caches.delete(n); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;   /* CRM data: network only */
  e.respondWith(fetch(e.request).then(function (r) {                              /* fresh first, cache as backup */
    var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); return r;
  }).catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match('/index.html'); }); }));
});
