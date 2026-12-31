/*! SRVHB © 2026 Alexandre GUERIN - AG Athletic Lab. Tous droits réservés. */
// Hors connexion : réseau d'abord, copie gardée seulement si le réseau ne répond pas (les mises à jour passent toujours en premier).
// Illustrations des exercices (autres sites) : gardées aussi, pour voir sa séance sans réseau. Vidéos : en ligne seulement.
const C = 'srvhb-v1', CI = 'srvhb-img-v1', MAX_IMG = 150;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
async function rangerImg(cle, res) {
  const c = await caches.open(CI); await c.put(cle, res);
  const k = await c.keys(); for (let i = 0; i < k.length - MAX_IMG; i++) await c.delete(k[i]);
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) {
    if (r.destination !== 'image' || !/^https:/.test(r.url)) return;
    e.respondWith(fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const cp = res.clone(); rangerImg(r.url, cp).catch(() => {}); } return res; })
      .catch(() => caches.open(CI).then(c => c.match(r.url)).then(x => x || Response.error())));
    return;
  }
  const cle = r.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname) ? u.pathname.replace(/index\.html$/, '') : u.pathname;
  e.respondWith(fetch(r).then(res => { if (res.ok && !u.searchParams.has('maj')) { const cp = res.clone(); caches.open(C).then(c => c.put(cle, cp)); } return res; })
    .catch(() => caches.open(C).then(c => c.match(cle)).then(x => x || Response.error())));
});

// v114 : notifications directes de l'appli (sans contenu : texte générique, jamais de nom ni de santé)
self.addEventListener('message', e => { const n = e.data && e.data.srvhbNom; if (n) e.waitUntil(caches.open('srvhb-meta').then(c => c.put('/nom', new Response(String(n).slice(0, 60))))); });
self.addEventListener('push', e => {
  e.waitUntil(caches.open('srvhb-meta').then(c => c.match('/nom')).then(r => r ? r.text() : '').catch(() => '').then(nom =>
    self.registration.showNotification(nom || 'SRVHB', { body: 'Nouvelle info dans l\'appli. Touche pour l\'ouvrir.', icon: 'icon-192.png', badge: 'icon-192.png', tag: 'srvhb' })));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const w = l.find(x => x.url.indexOf(self.registration.scope) === 0); return w ? w.focus() : self.clients.openWindow(self.registration.scope); }));
});
