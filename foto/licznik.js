// Rozpoznaje karty na zdjęciu. Działa w telefonie, w osobnym wątku; zdjęcie nigdzie nie jest wysyłane.
// Sieć znajduje rogi kart i zgaduje, gdzie jest środek karty. Rogi z tym samym środkiem to jedna karta.
export const KARTY = ['A', '2', '3r', '3b', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'JOKER'];
const Z = 640, PROG = .35;

// Wyjście sieci: [cx, cy, w, h, 15 klas, środek x, środek y] dla każdego z n miejsc.
export function odczytaj(d, n, sk, x0, y0, prog = PROG) {
  const o = [], K = KARTY.length;
  for (let i = 0; i < n; i++) {
    let s = 0, c = 0;
    for (let k = 0; k < K; k++) { const v = d[(4 + k) * n + i]; if (v > s) { s = v; c = k; } }
    if (s < prog) continue;
    const w = d[2 * n + i] / sk, h = d[3 * n + i] / sk;
    o.push({ c, s, x: d[i] / sk + x0, y: d[n + i] / sk + y0, w, h, kx: d[(4 + K) * n + i] / sk + x0, ky: d[(5 + K) * n + i] / sk + y0 });
  }
  return o;
}

// Ten sam róg znaleziony kilka razy zostaje raz, z najwyższą pewnością.
export function bezPowtorek(o, prog = .4) {
  const k = [];
  for (const a of o.sort((p, q) => q.s - p.s)) {
    if (!k.some(b => {
      const w = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2);
      const h = Math.min(a.y + a.h / 2, b.y + b.h / 2) - Math.max(a.y - a.h / 2, b.y - b.h / 2);
      if (w <= 0 || h <= 0) return false;
      const p = w * h, m = Math.min(a.w * a.h, b.w * b.h);
      return p / (a.w * a.h + b.w * b.h - p) > prog || p / m > .75;
    })) k.push(a);
  }
  return k;
}

// Łączy rogi tej samej karty. Dwa rogi do siebie pasują, gdy wskazują ten sam środek, a leżą po różnych jego stronach.
export function polacz(o) {
  const kary = [];
  const pary = [];
  o.forEach((a, i) => o.forEach((b, j) => {
    if (j <= i) return;
    const ax = a.x - a.kx, ay = a.y - a.ky, bx = b.x - b.kx, by = b.y - b.ky, ra = Math.hypot(ax, ay), rb = Math.hypot(bx, by), r = (ra + rb) / 2;
    if (!r || Math.max(ra, rb) > 1.7 * Math.min(ra, rb)) return;
    const d = Math.hypot(a.kx - b.kx, a.ky - b.ky) / r;
    if (d > (a.c === b.c ? .6 : .3) || (ax * bx + ay * by) / (ra * rb) > .8) return;
    pary.push([d, i, j]);
  }));
  const gr = o.map((_, i) => [i]), nr = o.map((_, i) => i);
  for (const [, i, j] of pary.sort((p, q) => p[0] - q[0])) {
    const g = nr[i], h = nr[j];
    if (g === h || gr[g].length + gr[h].length > 4) continue;
    // Na jednej karcie nie ma dwóch rogów w tym samym miejscu.
    const kat = k => Math.atan2(o[k].y - o[k].ky, o[k].x - o[k].kx);
    if (gr[g].some(p => gr[h].some(q => Math.cos(kat(p) - kat(q)) > .8))) continue;
    for (const k of gr[h]) nr[k] = g;
    gr[g].push(...gr[h]); gr[h] = [];
  }
  // Karta ma już cztery rogi, a obok został jej własny: któryś z czterech należy do karty pod spodem, więc tego nie liczymy drugi raz.
  for (const [d, i, j] of pary) {
    const g = gr[nr[i]], h = gr[nr[j]];
    if (g !== h && d < .5 && o[i].c === o[j].c && (g.length === 4 && h.length === 1 || h.length === 4 && g.length === 1)) (g.length === 1 ? g : h).length = 0;
  }
  for (const g of gr) if (g.length) {
    const r = g.map(i => o[i]).sort((p, q) => q.s - p.s), a = r[0];
    // Pojedynczy, bardzo niepewny róg to zwykle tło albo tył karty.
    if (r.length < 2 && a.s < .45) continue;
    kary.push({ c: a.c, s: a.s, x: a.x, y: a.y, w: a.w, h: a.h, kx: a.kx, ky: a.ky, rogi: r.map(q => [q.x, q.y]), spor: r.some(q => q.c !== a.c) });
  }
  return kary;
}

// O ile ćwiartek w prawo obrócić zdjęcie. Z zasłoniętych kart wystają górne rogi, więc rogi razem wskazują górę.
export function obrot(o) {
  let vx = 0, vy = 0, poz = 0, n = 0;
  for (const a of o) {
    const x = a.x - a.kx, y = a.y - a.ky, r = Math.hypot(x, y);
    if (a.s < .5 || !r) continue;
    vx += x / r; vy += y / r; poz += Math.abs(x) > Math.abs(y) ? 1 : -1; n++;
  }
  if (n < 2) return 0;
  const pewne = Math.hypot(vx, vy) > .25 * n, bok = pewne ? Math.abs(vx) > Math.abs(vy) : poz > 0;
  if (bok) return vx > 0 ? 3 : 1;
  return pewne && vy > 0 ? 2 : 0;
}

// Kafle: całe zdjęcie naraz, a gdy karty są małe, także zbliżenia.
export function kafle(W, H, n) {
  if (n === 1) { const sk = Z / Math.max(W, H); return [{ x: 0, y: 0, sk }]; }
  const kr = Math.min(W, H), dl = Math.max(W, H), sk = Z * (n - (n - 1) * .2) / kr, bok = Z / sk, m = Math.max(1, Math.ceil((dl / bok - .2) / .8)), t = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = n > 1 ? i * (kr - bok) / (n - 1) : 0, b = m > 1 ? j * (dl - bok) / (m - 1) : 0;
    t.push(W <= H ? { x: a, y: b, sk } : { x: b, y: a, sk });
  }
  return t;
}

// Wycina kafel i przeskalowuje go uśredniając piksele (rgba → rgb 0..1 w układzie sieci).
export function wytnij(px, W, H, t, out) {
  const N = Z * Z, kr = 1 / t.sk, f = Math.max(1, Math.round(kr)), sub = f > 1 ? f : 1;
  out.fill(114 / 255);
  for (let y = 0; y < Z; y++) for (let x = 0; x < Z; x++) {
    let r = 0, g = 0, b = 0, w = 0;
    for (let v = 0; v < sub; v++) for (let u = 0; u < sub; u++) {
      const sx = t.x + (x + (u + .5) / sub) * kr - .5, sy = t.y + (y + (v + .5) / sub) * kr - .5;
      if (sx < -.5 || sy < -.5 || sx > W - .5 || sy > H - .5) continue;
      const x0 = Math.max(0, Math.floor(sx)), y0 = Math.max(0, Math.floor(sy)), x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1), a = Math.max(0, sx - x0), c = Math.max(0, sy - y0);
      const p = (y0 * W + x0) * 4, q = (y0 * W + x1) * 4, s = (y1 * W + x0) * 4, z = (y1 * W + x1) * 4, A = (1 - a) * (1 - c), B = a * (1 - c), C = (1 - a) * c, D = a * c;
      r += px[p] * A + px[q] * B + px[s] * C + px[z] * D; g += px[p + 1] * A + px[q + 1] * B + px[s + 1] * C + px[z + 1] * D; b += px[p + 2] * A + px[q + 2] * B + px[s + 2] * C + px[z + 2] * D; w++;
    }
    if (w) { const i = y * Z + x; out[i] = r / w / 255; out[N + i] = g / w / 255; out[2 * N + i] = b / w / 255; }
  }
  return out;
}

const mediana = a => a.length ? a.sort((p, q) => p - q)[a.length >> 1] : 0;

// siec(Float32Array) → { data, n }. Zwraca karty we współrzędnych zdjęcia.
// Wyrównuje światło przed liczeniem: karty w cieniu robią się tak jasne jak reszta stołu.
// Zdjęcie wyblakłe (najciemniejsze miejsca wcale nie są ciemne) dostaje zamiast tego zwykły kontrast.
export function wyrownaj(px, W, H) {
  const G = 32, sum = new Float64Array(G * G), ile = new Uint32Array(G * G), hist = new Uint32Array(256), szary = i => (px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8;
  for (let y = 0; y < H; y++) { const w = Math.min(G - 1, y * G / H | 0) * G; for (let x = 0; x < W; x++) { const g = szary((y * W + x) * 4), k = w + Math.min(G - 1, x * G / W | 0); sum[k] += g; ile[k]++; hist[g]++; } }
  const prog = q => { let n = 0, v = 0; while (v < 255 && (n += hist[v]) < q * W * H) v++; return v; }, lo = prog(.01), hi = prog(.99);
  if (lo > 90) {
    const t = Uint8ClampedArray.from({ length: 256 }, (_, v) => (v - lo) * 255 / Math.max(40, hi - lo));
    for (let i = 0; i < px.length; i += 4) { px[i] = t[px[i]]; px[i + 1] = t[px[i + 1]]; px[i + 2] = t[px[i + 2]]; }
    return px;
  }
  const waga = Array.from({ length: 33 }, (_, i) => Math.exp(-((i - 16) ** 2) / 32)), odbij = i => i < 0 ? -i : i >= G ? 2 * G - 2 - i : i;
  const rozmyj = (z, dx, dy) => Float32Array.from(z, (_, k) => { let a = 0, b = 0; const x = k % G, y = k / G | 0; for (let i = -16; i <= 16; i++) { const w = waga[i + 16]; a += w * z[odbij(y + i * dy) * G + odbij(x + i * dx)]; b += w; } return a / b; });
  const tlo = rozmyj(rozmyj(Float32Array.from(sum, (s, k) => ile[k] ? s / ile[k] : 125), 1, 0), 0, 1).map(v => Math.min(4, Math.max(.6, 125 / Math.max(8, v))) ** .7);
  const os = (n, d) => { const f = Math.min(G - 1, Math.max(0, (n + .5) * G / d - .5)), i = Math.min(G - 2, f | 0); return [i, f - i]; }, X = Array.from({ length: W }, (_, x) => os(x, W));
  for (let y = 0, p = 0; y < H; y++) {
    const [j, v] = os(y, H), a = j * G, b = a + G;
    for (let x = 0; x < W; x++, p += 4) { const [i, u] = X[x], k = (tlo[a + i] * (1 - u) + tlo[a + i + 1] * u) * (1 - v) + (tlo[b + i] * (1 - u) + tlo[b + i + 1] * u) * v; px[p] *= k; px[p + 1] *= k; px[p + 2] *= k; }
  }
  return px;
}

export async function policz(px, W, H, siec, postep = () => {}) {
  const buf = new Float32Array(3 * Z * Z);
  const przejdz = async (t, od, ile) => {
    let o = [];
    for (let i = 0; i < t.length; i++) {
      postep((od + i) / ile);
      const { data, n } = await siec(wytnij(px, W, H, t[i], buf)), brzeg = 3 / t[i].sk, x1 = t[i].x + Z / t[i].sk, y1 = t[i].y + Z / t[i].sk;
      // Róg ucięty krawędzią kafla pokaże się cały w sąsiednim.
      o.push(...odczytaj(data, n, t[i].sk, t[i].x, t[i].y).filter(a => !(a.x - a.w / 2 < t[i].x + brzeg && t[i].x > 1 || a.y - a.h / 2 < t[i].y + brzeg && t[i].y > 1 || a.x + a.w / 2 > x1 - brzeg && x1 < W - 1 || a.y + a.h / 2 > y1 - brzeg && y1 < H - 1)));
    }
    return o;
  };
  const t2 = kafle(W, H, 2), a = await przejdz(kafle(W, H, 1), 0, 1 + t2.length);
  const duze = mediana(a.map(r => Math.sqrt(r.w * r.h))) * Z / Math.max(W, H);
  const o = a.length > 2 && duze > 34 ? a : [...a, ...await przejdz(t2, 1, 1 + t2.length)];
  postep(1);
  return polacz(bezPowtorek(o));
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  let sesja, mam, opis, stary;
  const pobierz = async (adres, dalej) => {
    const r = await fetch(new URL(adres, import.meta.url));
    if (!r.ok) throw new Error('siec');
    // Bez internetu telefon może podać poprzedni model: wtedy nie podpisujemy go nowym numerem.
    if (adres.startsWith('karty')) stary = r.headers.has('x-stary');
    if (!r.body) { const b = await r.arrayBuffer(); dalej(b.byteLength); return b; }
    const k = [], cz = r.body.getReader(); let n = 0;
    for (;;) { const { done, value } = await cz.read(); if (done) break; k.push(value); n += value.length; dalej(value.length); }
    const b = new Uint8Array(n); let i = 0; for (const c of k) { b.set(c, i); i += c.length; }
    return b.buffer;
  };
  const start = async (plik, mow) => {
    const ort = await import('./ort.wasm.min.mjs');
    let n = 0; const dalej = b => mow((n += b) / ROZMIAR);
    const [wasm, model] = await Promise.all([pobierz('ort-wasm-simd-threaded.wasm', dalej), pobierz(plik, dalej)]);
    ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = wasm; ort.env.wasm.wasmPaths = new URL('./', import.meta.url).href;
    const s = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
    return async x => { const w = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, Z, Z]) }), t = w[s.outputNames[0]]; return { data: t.data, n: t.dims[2] }; };
  };
  const ROZMIAR = 2e7;
  let kolejka = Promise.resolve();
  self.onmessage = ({ data }) => { kolejka = kolejka.then(() => zrob(data)); };
  const zrob = async ({ id, co, px, W, H }) => {
    const mow = (co, ile) => postMessage({ id, co, ile });
    try {
      // Numer modelu sprawdzamy przy każdym zdjęciu: gdy na stronie jest nowszy, pobiera się sam.
      const w = await fetch(new URL('wersja.json', import.meta.url)).then(r => r.ok ? r.json() : null).catch(() => null), plik = w?.model || mam;
      if (!plik && !sesja) throw new Error('siec');
      if (!sesja || plik && plik !== mam) {
        const stara = sesja, nowa = start(plik, p => mow('pobieram', Math.min(1, p)));
        try { await nowa; sesja = nowa; mam = stary ? '' : plik; opis = stary || !w ? null : w; } catch (e) { if (!stara) throw e; }
      }
      const siec = await sesja;
      if (co === 'obrot') {
        const t = kafle(W, H, 1)[0], { data, n } = await siec(wytnij(new Uint8ClampedArray(px), W, H, t, new Float32Array(3 * Z * Z)));
        return postMessage({ id, co: 'gotowe', obrot: obrot(bezPowtorek(odczytaj(data, n, t.sk, 0, 0))) });
      }
      postMessage({ id, co: 'gotowe', wersja: opis, karty: await policz(wyrownaj(new Uint8ClampedArray(px), W, H), W, H, siec, p => mow('szukam', p)) });
    } catch (e) { sesja = mam = null; postMessage({ id, co: 'blad', tekst: String(e?.message || e) }); }
  };
}
