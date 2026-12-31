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

// v114-v115 : notifications de l'appli. Le texte (toujours générique, jamais de santé) est lu sur le serveur avec le code du téléphone, sans le lien de la personne.
const meta = (k, v) => caches.open('srvhb-meta').then(c => v === undefined ? c.match('/' + k).then(r => r ? r.text() : '') : c.put('/' + k, new Response(String(v))));
self.addEventListener('message', e => { const d = e.data || {}; const l = [];
  if (d.srvhbNom) l.push(meta('nom', String(d.srvhbNom).slice(0, 60))); if (d.srvhbSec) l.push(meta('sec', d.srvhbSec)); if (d.srvhbApi) l.push(meta('api', d.srvhbApi));
  if (l.length) e.waitUntil(Promise.all(l)); });
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    const nom = await meta('nom').catch(() => '') || 'SRVHB'; let corps = 'Nouvelle info dans l\'appli. Touche pour l\'ouvrir.';
    try { const sec = await meta('sec'), api = await meta('api');
      if (sec && api) { const r = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: 'notifLire', args: [sec] }) }).then(x => x.json());
        const l = r && r.ok && Array.isArray(r.data) ? r.data : []; if (l.length) corps = l.length > 1 ? l[l.length - 1] + ' (+' + (l.length - 1) + ' autre' + (l.length > 2 ? 's' : '') + ')' : l[0]; } } catch (err) {}
    await self.registration.showNotification(nom, { body: corps, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'srvhb-' + Date.now() });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const w = l.find(x => x.url.indexOf(self.registration.scope) === 0); return w ? w.focus() : self.clients.openWindow(self.registration.scope); }));
});
