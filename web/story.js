// Tes reel-skills cartoon-3d (palet #3aa7ff/#7ed957, toon 4-step, caption karaoke) + Jaka terkunci
// Tes upgrade 3D Keseharian Jaka: kartun simpel wajah bulat + latar 3D beragam setting
// (sawah terasering -> sungai/jembatan bambu -> jalan desa -> warung), kamera meluncur.
// LOCK SOLID: kaki sole di dek y=0.08 + contact shadow; jalur Jaka z=2.9 bebas objek.
export const FPS = 30, TOTAL = 1065, DECK = 0.08;
export const SHOTS = [{ id: 'glide', a: 0, b: 1064, light: 'pagi' }];
export const shotAt = () => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (f, a, b) => clamp((f - a) / (b - a));

export const LIGHTS = {
  pagi: { az: 38, el: 24, sky: '#b8d4e8', ground: '#4a5638', hemi: 1.02, sun: '#ffd9a0', sunI: 3.3, fog: '#c8dcea', fogNear: 16, fogFar: 130,
    skyTop: '#4a90d9', skyHor: '#d8e8f2', sunDisc: '#fff3d0', sunSize: 0.0035, sat: 1.12, gain: '#fff0dc', waterDeep: '#2c6c8c', waterShal: '#5aaec4',
    glint: '#ffe2a8', vig: 0.34, shadowExt: 18 },
  sore: { az: 80, el: 18, sky: '#f2c9a0', ground: '#4a4238', hemi: 1.02, sun: '#ffb060', sunI: 2.5, fog: '#e8b490', fogNear: 55, fogFar: 480,
    skyTop: '#4a5a9e', skyHor: '#ff9a4e', sunDisc: '#ffd9a0', sunSize: 0.006, sat: 1.18, gain: '#ffe8d0', waterDeep: '#2c5c7c', waterShal: '#5a9ec4',
    glint: '#ffb060', vig: 0.22, shadowExt: 22 },
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], t)).toString(16).padStart(2, '0')).join('');
const blend = (A, B, t) => {
  const o = {};
  for (const k in A) o[k] = typeof A[k] === 'number' ? lerp(A[k], B[k], t) : (A[k][0] === '#' ? mixHex(A[k], B[k], t) : A[k]);
  return o;
};
export const lightFor = (S, f) => ({ ...LIGHTS.pagi }); // pagi terus: perjalanan beli garam sebentar, bukan sampai sore

const JKEYS = [
  [0, -4.4], [157, -3.7], [343, -1.9], [508, -0.1], [586, 0.7],
  [712, 1.9], [842, 2.72], [900, 2.92], [1064, 2.92],
];
// PCHIP (monotone cubic): kecepatan kontinu antar-key. Smoothstep per segmen
// bikin kecepatan nol di tiap key -> jalan tersendat/geter (komplain Ajayy).
const pchip = (keys) => {
  const n = keys.length, h = [], d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h[i] = keys[i + 1][0] - keys[i][0]; d[i] = (keys[i + 1][1] - keys[i][1]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else { const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1]; m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]); }
  }
  // ujung datar (berhenti di akhir) + ramp masuk halus
  m[0] = 0; if (d[n - 2] === 0) m[n - 1] = 0;
  return (f) => {
    if (f <= keys[0][0]) return keys[0][1];
    if (f >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0; while (f > keys[i + 1][0]) i++;
    const t = (f - keys[i][0]) / h[i], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * keys[i][1] + (t3 - 2 * t2 + t) * h[i] * m[i]
      + (-2 * t3 + 3 * t2) * keys[i + 1][1] + (t3 - t2) * h[i] * m[i + 1];
  };
};
const jakaX = pchip(JKEYS);
// Kamera per beat seperti referensi: close-up 40-60% frame, zoom/pan dramatis
// antar-beat (zoom cepat 15-25 frame), satu wide jalan buat kedalaman.
const CKEYS = [
  { f: 0,    dx: 0.25, y: 1.5,  z: 7.2, ly: 1.12, fov: 42 },  // hook close-up Jaka+Ibu
  { f: 140,  dx: 0.4,  y: 1.55, z: 7.6, ly: 1.1,  fov: 43 },  // pull pelan
  { f: 165,  dx: -0.5, y: 1.45, z: 6.8, ly: 1.15, fov: 42 },  // zoom cepat beat berangkat
  { f: 330,  dx: -1.15, y: 1.7, z: 8.7, ly: 1.05, fov: 45 },  // wide jalan desa, kedalaman
  { f: 455,  dx: 0.7,  y: 1.45, z: 6.9, ly: 1.15, fov: 42 },  // zoom ke teman melambai
  { f: 600,  dx: -0.6, y: 1.55, z: 7.5, ly: 1.1,  fov: 43 },  // pan mengikuti
  { f: 700,  dx: 0.9,  y: 1.5,  z: 7.0, ly: 1.12, fov: 42 },  // papan warung
  { f: 845,  dx: 0.75, y: 1.42, z: 6.7, ly: 1.1,  fov: 42 },  // close prop karung+timbangan
  { f: 960,  dx: 0.3,  y: 1.6,  z: 7.8, ly: 1.12, fov: 44 },  // pull out end
  { f: 1064, dx: 0.3,  y: 1.65, z: 8.1, ly: 1.15, fov: 44 },
];
const camP = {}; for (const k of ['dx', 'y', 'z', 'ly', 'fov']) camP[k] = pchip(CKEYS.map((c) => [c.f, c[k]]));
export const camAt = (f) => {
  const c = { dx: camP.dx(f), y: camP.y(f), z: camP.z(f), ly: camP.ly(f), fov: camP.fov(f) };
  const jx = jakaX(f);
  return { pos: [jx + c.dx, c.y, c.z], look: [jx + c.dx * 0.35, c.ly, 2.1], fov: c.fov, roll: 0, shadowAt: [jx, 1.0, 0] };
};
export const dofAt = (f) => ({ focus: 4.4, cinf: 3.0, near: 1 });

export const worldAt = (f) => ({
  pour: 0, bottleTilt: 0, water: 0.8, drip: 0, moist: 0.4, wilt: 0, ball: 0,
  ruler: 0, book: 0, roots: 0, red: 1, basket: 1, needle: ramp(f, 700, 820),
  endcard: ramp(f, 985, 1045),
});

const blinkAt = (f, seed) => { const per = 42 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;

export const actorsAt = (f, T) => {
  const out = [];
  const jx = jakaX(f);
  const moving = f < 900;
  // Fase langkah dari JARAK tempuh (bukan waktu): 1 siklus penuh = 0.35 m
  // (cadence lebih santai, WA kaki 36px = 0.35/4 m persis -> stance tanpa skating).
  // Amp ramp-in/out smooth supaya mulai & berhenti tidak pop/geter.
  const walkU = (jx - JKEYS[0][1]) / 0.35;
  const walkAmp = moving ? smooth(ramp(f, 0, 40)) * (1 - smooth(ramp(f, 850, 900))) : 0;
  let jo = { expr: 'worried', blink: blinkAt(f, 3), look: 0.3, L: 'hang', R: 'point', bob: 0 };
  if (moving) jo = { ...jo, expr: f < 165 ? 'worried' : (f < 455 ? 'smirk' : 'smile'),
    L: 'hang', R: f >= 546 && f < 670 ? 'wave' : (f >= 690 ? 'point' : 'hang'),
    wv: f * 0.35,
    walk: ((walkU % 1) + 1) % 1, walkAmp,
    // bob halus kecil (2x per siklus), tilt kecil: tanpa geter
    bob: (0.5 + 0.5 * Math.cos(4 * Math.PI * walkU)) * 0.1 * walkAmp,
    tilt: Math.sin(2 * Math.PI * walkU) * 1.3 * walkAmp };
  if (f >= 842 && f < 900) jo = { ...jo, expr: 'happy', L: 'hang', R: 'point' }; // sampai karung garam
  if (f >= 900) jo = { ...jo, expr: 'happy', L: 'hang', R: 'wave', wv: f * 0.35, look: 0, bob: Math.sin(f * 0.07) * 0.006, tilt: 0 };
  out.push({ key: 'jaka' + JSON.stringify(jo), draw: (p) => T.jakaFront(p, jo), x: jx, y: 0.08, z: 2.9, s: 1.15, ground: 0.08, sticker: false });
  let fo = { expr: 'happy', blink: blinkAt(f, 7), look: -0.4, L: 'hang', R: 'hang', bob: Math.sin(f * 0.06 + 2) * 0.006,
    body: '#1f8a8c', bodyDark: '#146264', cap: '#e07a2e', capDark: '#a8541c', arm: '#14484a' };
  if (f >= 400 && f < 640) fo = { ...fo, expr: 'happy', R: 'wave', wv: f * 0.35, bob: Math.sin(f * 0.38) ** 2 * 0.03 }; // teman melambai, bukan tertawa
  out.push({ key: 'friend' + JSON.stringify(fo), draw: (p) => T.beanFront(p, fo), x: -0.55, y: 0.08, z: 1.3, s: 0.98, ground: 0.08, sticker: false });
  if (f < 420) {
    const io = { expr: 'smile', blink: blinkAt(f, 5), look: 0.5, L: 'hang', R: 'wave', wv: f * 0.3,
      bob: Math.sin(f * 0.06 + 1) * 0.006,
      body: '#8c4a9e', bodyDark: '#65356f', cap: '#b87ac4', capDark: '#8c4a9e', hijab: true };
    out.push({ key: 'ibu' + JSON.stringify(io), draw: (p) => T.beanFront(p, io), x: -5.05, y: 0.08, z: 2.2, s: 1.0, ground: 0.08, sticker: false });
  }
  return out;
};

// Tanpa tag melayang (referensi tidak punya) — prop besar di dunia yang bicara.
export const fxAt = (f, T) => [];
