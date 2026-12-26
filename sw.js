// Trzyma aplikację w telefonie, żeby działała bez internetu.
// Otwiera od razu zapisaną wersję, a nową pobiera w tle: zobaczysz ją przy następnym otwarciu.
const PACZKA = 'kanasta-1';
const PLIKI = ['./', 'manifest.webmanifest', 'ikona-180.png', 'ikona-192.png', 'ikona-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(PACZKA).then(c => c.addAll(PLIKI)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Pod tym samym adresem github.io mogą działać inne strony, więc ruszamy tylko swoje paczki.
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('kanasta-') && n !== PACZKA).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const klucz = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(PACZKA).then(async c => {
    const mam = await c.match(klucz);
    const nowe = fetch(e.request.mode === 'navigate' ? './' : e.request, { cache: 'no-cache' }).then(async r => {
      if (r.ok) await c.put(klucz, r.clone());
      return r;
    });
    if (!mam) return nowe;
    e.waitUntil(nowe.catch(() => {}));
    return mam;
  }));
});
