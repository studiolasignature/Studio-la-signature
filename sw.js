// Opens the app at once from the phone, then looks for a newer version for the next opening.
// Only the files of the app are kept here. Bookings, clients and money are never stored by this file.
const KEEP = 'la-signature-v2', PAGE = 'index.html';
const FILES = [PAGE, 'client.html', 'fond-1.webp', 'fond-2.webp', 'fond-3.webp', 'config.js', 'app-equipe.webmanifest', 'app-clients.webmanifest', 'app-creatifs.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-apple.png'];
const at = f => new URL(f, self.registration.scope).href;
const fresh = async f => { const r = await fetch(at(f), { cache: 'no-cache' }); if (r.ok && !r.redirected) await (await caches.open(KEEP)).put(at(f), r.clone()); return r; };
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(Promise.all(FILES.map(fresh))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('la-signature-') && k !== KEEP).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const f = u.pathname === new URL(self.registration.scope).pathname ? PAGE : FILES.find(x => at(x) === u.origin + u.pathname); if (!f) return;
  const net = fresh(f); e.waitUntil(net.catch(() => { }));
  e.respondWith(caches.open(KEEP).then(c => c.match(at(f))).then(k => k || net));
});
// Alerts for the team. Google or Apple only wakes this phone: the message is then read from the studio's own script.
let last = null;
async function news() {
  let l = [];
  try { const p = await (await (await caches.open('signature-push')).match(at('push.json'))).json(), r = await (await fetch(p.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'pushNews', data: { id: p.id, key: p.key } }) })).json(); l = r.ok ? r.data.l : []; } catch (e) { }
  const show = (n, quiet) => self.registration.showNotification(n.t, { body: n.b, tag: 'n' + n.i, data: { o: n.o }, icon: at('icon-192.png'), badge: at('icon-badge.png'), silent: !!quiet, lang: 'fr' });
  if (l.length) { for (const n of l) await show(n); last = { n: l[l.length - 1], at: Date.now() }; }
  else if (last && Date.now() - last.at < 60000) await show(last.n, true);
  else await show({ i: 'app', t: 'Studio La Signature', b: 'Il y a du nouveau dans l’application.', o: '' });
  (await self.clients.matchAll({ type: 'window' })).forEach(c => c.postMessage({ news: 1 }));
}
self.addEventListener('push', e => e.waitUntil(news()));
self.addEventListener('notificationclick', e => {
  e.notification.close(); const o = (e.notification.data || {}).o || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const w = l.find(c => c.url.startsWith(self.registration.scope) && !/[?&]page=/.test(c.url)); if (w) { w.postMessage({ open: o }); return w.focus(); } return self.clients.openWindow(at('./') + (o ? '?n=' + encodeURIComponent(o) : '')); }));
});
