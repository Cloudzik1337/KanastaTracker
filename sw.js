// Trzyma aplikację w telefonie, żeby działała bez internetu.
// Otwiera od razu zapisaną wersję, a nową pobiera w tle: zobaczysz ją przy następnym otwarciu.
// Zmiana 2: aparat na Androidzie.
const PACZKA = 'kanasta-1';
const PLIKI = ['./', 'manifest.webmanifest', 'ikona-180.png', 'ikona-192.png', 'ikona-512.png', 'foto/licznik.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(PACZKA).then(c => c.addAll(PLIKI.map(p => new Request(p, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Pod tym samym adresem github.io mogą działać inne strony, więc ruszamy tylko swoje paczki.
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('kanasta-') && n !== PACZKA).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const sciezka = new URL(e.request.url).pathname;
  if (sciezka.endsWith('/foto/wersja.json')) return e.respondWith(numer(e.request));
  if (/\/foto\/karty-\w+\.onnx$/.test(sciezka)) return e.respondWith(model(e.request));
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

// Numer modelu zawsze ze strony, a bez internetu ostatni znany.
async function numer(r) {
  const c = await caches.open(PACZKA);
  try {
    const n = await fetch(r.url, { cache: 'no-store' });
    if (!n.ok) throw 0;
    await c.put(r.url, n.clone());
    return n;
  } catch { return await c.match(r.url) || Response.error(); }
}

// Model ma numer w nazwie: pobiera się raz, a po zapisaniu nowego stare znikają.
async function model(r) {
  const c = await caches.open(PACZKA), mam = await c.match(r.url);
  if (mam) return mam;
  const stare = (await c.keys()).filter(k => /\/foto\/karty[^/]*\.onnx$/.test(k.url));
  try {
    const n = await fetch(r.url);
    if (!n.ok) throw 0;
    const b = await n.blob();
    await c.put(r.url, new Response(b, { headers: { 'content-type': 'application/octet-stream' } }));
    await Promise.all(stare.map(k => c.delete(k)));
    return new Response(b);
  } catch { return stare.length ? new Response(await (await c.match(stare[0])).blob(), { headers: { 'x-stary': '1' } }) : Response.error(); }
}
