// Keseharian Jaka Pilot 1: Kenapa Jaka Menyiram Cabai dari Bawah?
// Beat frame dari timing VO asli (align.py). TOTAL = VO 4055f + end card.
// LOCK SOLID: kaki sole di dek y=0.08 + contact shadow; objek berjarak, anti-tembus.
export const FPS = 30, TOTAL = 4160, DECK = 0.08;
export const SHOTS = [{ id: 'glide', a: 0, b: 4159, light: 'pagi' }];
export const shotAt = () => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const ramp = (f, a, b) => clamp((f - a) / (b - a));

export const LIGHTS = {
  pagi: { az: 55, el: 36, sky: '#d8e8f8', ground: '#5a6a4a', hemi: 1.3, sun: '#ffe9c0', sunI: 2.9, fog: '#cfe0ee', fogNear: 60, fogFar: 520,
    skyTop: '#3f7fc4', skyHor: '#d8ecf6', sunDisc: '#fff3d0', sunSize: 0.0035, sat: 1.12, gain: '#fff4e6', waterDeep: '#2c6c8c', waterShal: '#5aaec4',
    glint: '#ffe2a8', vig: 0.18, shadowExt: 20 },
  siang: { az: 20, el: 62, sky: '#e4f0fc', ground: '#66744e', hemi: 1.42, sun: '#fff6e0', sunI: 3.2, fog: '#d8ecf6', fogNear: 65, fogFar: 540,
    skyTop: '#2f74c8', skyHor: '#e2f2fa', sunDisc: '#ffffff', sunSize: 0.003, sat: 1.14, gain: '#ffffff', waterDeep: '#2c6c8c', waterShal: '#5aaec4',
    glint: '#ffffff', vig: 0.16, shadowExt: 20 },
  sore: { az: 80, el: 15, sky: '#f2c9a0', ground: '#4a4238', hemi: 0.98, sun: '#ffb060', sunI: 2.45, fog: '#e8b490', fogNear: 55, fogFar: 480,
    skyTop: '#4a5a9e', skyHor: '#ff9a4e', sunDisc: '#ffd9a0', sunSize: 0.006, sat: 1.18, gain: '#ffe8d0', waterDeep: '#2c5c7c', waterShal: '#5a9ec4',
    glint: '#ffb060', vig: 0.24, shadowExt: 20 },
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], t)).toString(16).padStart(2, '0')).join('');
const blend = (A, B, t) => {
  const o = {};
  for (const k in A) o[k] = typeof A[k] === 'number' ? lerp(A[k], B[k], t) : (A[k][0] === '#' ? mixHex(A[k], B[k], t) : A[k]);
  return o;
};
// pagi -> siang (hari 3) -> sore (main bola) -> pagi (mekanisme) -> sore emas (panen/end)
export const lightFor = (S, f) => {
  if (f < 1142) return { ...LIGHTS.pagi };
  if (f < 1400) return blend(LIGHTS.pagi, LIGHTS.siang, smooth(ramp(f, 1142, 1400)));
  if (f < 1700) return { ...LIGHTS.siang };
  if (f < 1950) return blend(LIGHTS.siang, LIGHTS.sore, smooth(ramp(f, 1700, 1950)));
  if (f < 2228) return { ...LIGHTS.sore };
  if (f < 2500) return blend(LIGHTS.sore, LIGHTS.pagi, smooth(ramp(f, 2228, 2500)));
  if (f < 3139) return { ...LIGHTS.pagi };
  if (f < 3450) return blend(LIGHTS.pagi, LIGHTS.sore, smooth(ramp(f, 3139, 3450)));
  return { ...LIGHTS.sore };
};

// Kamera meluncur satu jalur. Hero pot+bottle di (0, ~1.2, 1.2), Jaka kiri, Teman kanan.
const KEYS = [
  { f: 0,    pos: [0.05, 1.7, 9.9], look: [0.05, 1.45, 1.4], fov: 44 },
  { f: 134,  pos: [1.5, 1.85, 10.8],  look: [0.6, 1.3, 0.9], fov: 46 },
  { f: 331,  pos: [-1.0, 1.7, 8.0],   look: [-0.3, 1.55, 1.3],  fov: 43 },
  { f: 562,  pos: [0.9, 1.75, 9.8],   look: [0.3, 1.4, 1.5], fov: 44 },
  { f: 730,  pos: [1.5, 1.8, 10.0],   look: [0.7, 1.4, 1.4],  fov: 45 },
  { f: 863,  pos: [-1.3, 1.7, 9.0],   look: [-0.65, 1.35, 1.7], fov: 44 },
  { f: 1142, pos: [1.7, 2.0, 11.4],   look: [0.6, 1.25, 0.7], fov: 47 },
  { f: 1386, pos: [-0.6, 1.55, 7.8],  look: [-0.05, 1.25, 1.2], fov: 43 },
  { f: 1612, pos: [0.25, 1.9, 10.6],  look: [0.25, 1.35, 1.0],  fov: 46 },
  { f: 1874, pos: [1.9, 1.9, 10.8],   look: [1.1, 1.2, 1.3],   fov: 46 },
  { f: 2004, pos: [-1.2, 1.7, 8.8],   look: [-0.55, 1.4, 1.5], fov: 44 },
  { f: 2336, pos: [1.3, 1.8, 9.8],    look: [0.6, 1.45, 1.5],   fov: 44 },
  { f: 2567, pos: [0.2, 2.3, 10.0],   look: [0.4, 2.45, -1.6],   fov: 45 },
  { f: 2772, pos: [-0.8, 1.65, 7.8],  look: [-0.05, 1.4, 1.2], fov: 43 },
  { f: 3002, pos: [0.5, 2.2, 11.6],   look: [0.1, 1.5, 0.3],  fov: 47 },
  { f: 3218, pos: [-0.9, 1.8, 8.8],   look: [-0.25, 1.6, 1.3], fov: 44 },
  { f: 3384, pos: [3.1, 1.9, 7.6],    look: [3.85, 1.55, -1.6], fov: 45 },
  { f: 3609, pos: [0.9, 1.85, 10.2],  look: [0.5, 1.45, 1.3],   fov: 45 },
  { f: 3772, pos: [0, 2.0, 11.8],     look: [0.05, 1.6, 0.7],  fov: 47 },
  { f: 3990, pos: [-0.3, 1.95, 10.8], look: [-0.05, 1.9, -0.5], fov: 46 },
  { f: 4159, pos: [-0.3, 2.0, 11.4],  look: [-0.05, 1.9, -0.5], fov: 46 },
];
export const camAt = (f) => {
  let c;
  if (f <= KEYS[0].f) c = { ...KEYS[0] };
  else if (f >= KEYS[KEYS.length - 1].f) c = { ...KEYS[KEYS.length - 1] };
  else for (let i = 0; i < KEYS.length - 1; i++) if (f >= KEYS[i].f && f <= KEYS[i + 1].f) {
    const t = smooth((f - KEYS[i].f) / (KEYS[i + 1].f - KEYS[i].f)), a = KEYS[i], b = KEYS[i + 1];
    c = { pos: lerp3(a.pos, b.pos, t), look: lerp3(a.look, b.look, t), fov: lerp(a.fov, b.fov, t), roll: 0 };
  }
  c.shadowAt = [0, 1.0, 0];
  return c;
};
export const dofAt = (f) => (f >= 300 && f < 560) || (f >= 1350 && f < 1620) || (f >= 2700 && f < 3020)
  ? { focus: 6.2, cinf: 4.5, near: 1 } : { focus: 8.5, cinf: 3.2, near: 1 };

export const worldAt = (f) => ({
  pour: Math.max(ramp(f, 150, 200) * (1 - ramp(f, 290, 330)), ramp(f, 1160, 1210) * (1 - ramp(f, 1300, 1345))),
  bottleTilt: ramp(f, 400, 500) * (1 - ramp(f, 500, 560)),
  water: 1 - 0.5 * ramp(f, 900, 1486) - 0.25 * ramp(f, 1650, 2092) - 0.1 * ramp(f, 2600, 3600),
  drip: f >= 1123 ? 1 : 0,
  moist: ramp(f, 1123, 1700),
  wilt: ramp(f, 1650, 1900),
  ball: f >= 1777 && f < 1980 ? 1 : 0,
  ruler: ramp(f, 1942, 2004) * (1 - ramp(f, 2150, 2228)),
  book: ramp(f, 2465, 2580) * (1 - ramp(f, 3060, 3160)),
  roots: ramp(f, 2772, 3002) * (1 - ramp(f, 3060, 3160)),
  red: ramp(f, 3139, 3290),
  basket: ramp(f, 3218, 3384),
  needle: ramp(f, 3290, 3450),
  endcard: ramp(f, 3960, 4060),
});

const blinkAt = (f, seed) => { const per = 42 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const q = (x, n = 2) => Math.round(x * 10 ** n) / 10 ** n;
// gerak jalan: posisi meluncur antar titik + bob langkah, kaki tetap di dek
const walk = (f, keys) => {
  if (f <= keys[0][0]) return [keys[0][1], keys[0][2], 0];
  for (let i = 0; i < keys.length - 1; i++) {
    const [fa, xa, za] = keys[i], [fb, xb, zb] = keys[i + 1];
    if (f >= fa && f <= fb) {
      const t = smooth((f - fa) / Math.max(1, fb - fa));
      const moving = (xa !== xb || za !== zb) && t > 0.02 && t < 0.98 ? 1 : 0;
      return [lerp(xa, xb, t), lerp(za, zb, t), moving];
    }
  }
  const last = keys[keys.length - 1]; return [last[1], last[2], 0];
};

export const actorsAt = (f, T) => {
  const out = [];
  const idle = Math.sin(f * 0.07) * 0.006;
  // ---- JAKA ----
  let jo = { expr: 'wow', blink: blinkAt(f, 3), look: 0.6, L: 'hang', R: 'point', bob: q(idle, 3) };
  const [jx, jz, jmove] = walk(f, [
    [0, -1.18, 2.7], [3139, -1.18, 2.7], [3260, -1.05, 2.55], [3384, 1.55, 2.2],
    [3609, 0.15, 2.7], [4159, -1.1, 2.7],
  ]);
  if (jmove) jo = { ...jo, expr: 'smile', L: 'hang', R: 'hang', bob: q(Math.abs(Math.sin(f * 0.32)) * 0.035, 3), tilt: q(Math.sin(f * 0.32) * 2.5, 1) };
  else if (f >= 134 && f < 331) jo = { ...jo, expr: 'think', R: 'think', look: 0.8 };
  else if (f >= 562 && f < 808) jo = { ...jo, expr: 'think', L: 'hang', R: 'hang', look: 0.7 };        // diam ditertawakan
  else if (f >= 808 && f < 1142) jo = { ...jo, expr: 'smile', L: 'hold', R: 'hold', look: 0.2 };       // mencatat HARI 1
  else if (f >= 1323 && f < 1612) jo = { ...jo, expr: 'smile', R: 'palm', look: 0.6 };                 // sentuh tanah lembap
  else if (f >= 1942 && f < 2228) jo = { ...jo, expr: 'smile', L: 'hold', R: 'point', look: 0.5 };     // ukur + catat
  else if (f >= 2336 && f < 2772) jo = { ...jo, expr: 'smile', L: 'hold', R: 'point', look: 0.4 };     // buka buku, jelaskan
  else if (f >= 2772 && f < 3139) jo = { ...jo, expr: 'wow', R: 'point', look: 0.7 };                  // kapiler/akar
  else if (f >= 3139 && f < 3384) jo = { ...jo, expr: 'happy', L: 'up', R: 'up', look: 0.5 };          // panen!
  else if (f >= 3384 && f < 3772) jo = { ...jo, expr: 'happy', R: 'palm', look: 0.4 };
  else if (f >= 3772 && f < 3931) jo = { ...jo, expr: 'wow', L: 'palm', R: 'palm', look: 0 };          // VS tanya penonton
  else if (f >= 3931) jo = { ...jo, expr: 'smile', R: 'wave', wv: q(f * 0.35, 1), look: 0 };
  out.push({ key: 'jaka' + JSON.stringify(jo), draw: (p) => T.jakaFront(p, jo), x: q(jx), y: 0.08, z: q(jz), s: 1.05, ground: 0.08 });
  // buku catatan kecil di depan dada Jaka saat mencatat/menjelaskan (solid, tidak menembus badan)
  if ((f >= 808 && f < 1142) || (f >= 2004 && f < 2772)) {
    const t = Math.min(ramp(f, 808, 850), 1) * (f < 1142 ? 1 - ramp(f, 1100, 1142) : 1);
    out.push({ key: 'notebook' + q(t), draw: (p) => T.notebookCard(p, { t }), x: q(jx), y: 0.66, z: q(jz + 0.45), s: 0.5, blob: false, shadow: false, order: 5 });
  }
  // ---- TEMAN (teal, topi oranye — sheet pendukung) ----
  let fo = { expr: 'happy', blink: blinkAt(f, 7), look: -0.5, L: 'hang', R: 'pour', bob: q(Math.sin(f * 0.06 + 2) * 0.006, 3),
    body: '#1f8a8c', bodyDark: '#146264', cap: '#e07a2e', capDark: '#a8541c', arm: '#14484a' };
  const [fx, fz, fmove] = walk(f, [
    [0, 1.3, 2.55], [1612, 1.3, 2.55], [1777, 2.25, 2.9], [1980, 2.25, 2.9],
    [2150, 1.3, 2.55], [3139, 1.3, 2.55], [3300, 0.95, 2.7], [4159, 1.05, 2.7],
  ]);
  if (fmove) fo = { ...fo, expr: 'happy', L: 'hang', R: 'hang', bob: q(Math.abs(Math.sin(f * 0.34)) * 0.04, 3), tilt: q(Math.sin(f * 0.34) * 3, 1) };
  else if (f >= 539 && f < 863) fo = { ...fo, expr: 'laugh', R: 'point', tilt: q(Math.sin(f * 0.45) * 4, 1), bob: q(Math.abs(Math.sin(f * 0.45)) * 0.03, 3) };
  else if (f >= 863 && f < 1142) fo = { ...fo, expr: 'happy', R: 'pour' };
  else if (f >= 1142 && f < 1386) fo = { ...fo, expr: 'happy', R: 'pour', bob: q(Math.sin(f * 0.3) * 0.012, 3) };
  else if (f >= 1386 && f < 1777) fo = { ...fo, expr: 'wow', R: 'think', look: -0.8 };                  // kaget tanah lembap
  else if (f >= 1777 && f < 1980) fo = { ...fo, expr: 'laugh', L: 'up', R: 'up', bob: q(Math.abs(Math.sin(f * 0.4)) * 0.045, 3) }; // main bola
  else if (f >= 2228 && f < 3139) fo = { ...fo, expr: 'wow', R: 'think', look: -0.6 };
  else if (f >= 3139) fo = { ...fo, expr: 'happy', L: 'up', R: 'up', look: -0.4 };
  out.push({ key: 'friend' + JSON.stringify(fo), draw: (p) => T.beanFront(p, fo), x: q(fx), y: 0.08, z: q(fz), s: 0.98, ground: 0.08 });
  // ---- PAK RT (coklat, peci hitam, kacamata — satu bentukan) ----
  let go = { expr: 'stern', blink: blinkAt(f, 11), look: -0.5, L: 'hip', R: 'point', bob: q(Math.sin(f * 0.055 + 4) * 0.006, 3),
    body: '#7a5c34', bodyDark: '#57401f', cap: '#22242c', capDark: '#101116', arm: '#4a381e', glasses: true, peci: true };
  const [gx, gz, gmove] = walk(f, [
    [0, 5.6, 1.6], [620, 5.6, 1.6], [730, 2.3, 2.35], [1142, 2.3, 2.35], [1330, 5.8, 1.4],
    [2180, 5.8, 1.4], [2336, 2.25, 2.45], [3139, 2.25, 2.45], [3320, 2.9, 1.95],
    [3609, 2.1, 2.6], [4159, 2.3, 2.6],
  ]);
  if (gmove) go = { ...go, expr: 'stern', L: 'hang', R: 'hang', bob: q(Math.abs(Math.sin(f * 0.3)) * 0.03, 3) };
  else if (f >= 2228 && f < 3139) go = { ...go, expr: 'wow', R: 'think', look: -0.7 };                  // kok bisa?
  else if (f >= 3139 && f < 3609) go = { ...go, expr: 'happy', R: 'palm', look: -0.5 };
  else if (f >= 3609) go = { ...go, expr: 'happy', L: 'up', R: 'up', look: -0.3 };                      // ajari aku!
  out.push({ key: 'pakrt' + JSON.stringify(go), draw: (p) => T.beanFront(p, go), x: q(gx), y: 0.08, z: q(gz), s: 1.0, ground: 0.08 });
  return out;
};

export const fxAt = (f, T) => {
  const out = [];
  const FX = (kind, pos, s, opts = {}) => out.push({ key: kind + JSON.stringify(opts), draw: (p) => T.fxCard(p, kind, opts), x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5 });
  const tag = (a, b, text, pos, s = 1.05) => {
    if (f >= a && f < b) FX('tag', pos, s, { text, t: q(ramp(f, a, a + 25) * (1 - ramp(f, b - 30, b))) });
  };
  tag(20, 200, 'DARI BAWAH?', [-0.15, 2.52, 2.3]);
  tag(360, 560, 'botol 1,5 liter', [-0.15, 2.52, 2.3]);
  tag(863, 1142, 'HARI 1', [-0.90, 2.52, 2.3]);
  tag(1142, 1420, 'HARI 3', [0.45, 2.52, 2.3]);
  tag(1486, 1700, 'tinggal setengah', [-0.15, 2.52, 2.3]);
  tag(1612, 1900, 'HARI 5', [0.45, 2.52, 2.3]);
  tag(2092, 2300, 'tinggal seperempat', [-0.15, 2.52, 2.3]);
  tag(2772, 3002, 'kapiler', [-0.15, 2.52, 2.3]);
  tag(3139, 3384, 'SEMINGGU KEMUDIAN', [0.00, 2.52, 2.3]);
  tag(3384, 3620, '240 gram = Rp12.000', [1.1, 2.52, 2.3]);
  tag(3772, 3960, 'SIRAM ATAS', [-1.39, 2.52, 2.3]);
  tag(3772, 3960, 'BOTOL TETES', [1.39, 2.52, 2.3]);
  if (f >= 3840 && f < 3960) FX('q', [0, 2.5, 2.3], 0.7, { t: q(ramp(f, 3840, 3880)) });
  return out;
};
