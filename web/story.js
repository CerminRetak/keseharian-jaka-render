// Keseharian Jaka: Satu Kampung Buang Air Cucian Beras, Jaka Malah Menyimpannya
// Gaya kit cartoon-audio-short / Ayam rev4: muka garis, dunia 3D muted, kamera meluncur.
// Hook paradoks 9 kata, ember biru besar sejak frame 0, ditertawakan, papan HARI 1-3,
// mekanisme sains, payoff 7 vs 23, VS + pertanyaan biner. 3522 frame = 117,4 dtk.
export const FPS = 30, TOTAL = 3522, DECK = 0;
export const SHOTS = [{ id: 'static', a: 0, b: 3521, light: 'pagi' }];
export const shotAt = () => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 3) => Math.round(x * 10 ** n) / 10 ** n;
const seg = (f, list, v0) => {
  let v = v0;
  for (const [a, b, va, vb] of list) { if (f >= b) v = vb; else if (f >= a) return lerp(va, vb, smooth(ramp(f, a, b))); else return v; }
  return v;
};
export const LIGHTS = {
  pagi: { az: 55, el: 34, sky: '#cfe0ea', ground: '#8a7a5c', hemi: 1.18, sun: '#ffe6bc', sunI: 2.7, fog: '#d9e5ec', fogNear: 25, fogFar: 195,
    skyTop: '#7fa8cc', skyHor: '#e6eef0', sunDisc: '#fff3d0', sunSize: 0.003, sat: 1.0, gain: '#fff6ea', waterDeep: '#2c6c8c', waterShal: '#5aaec4',
    glint: '#ffe2a8', vig: 0.14, shadowExt: 17 },
  emas: { az: 78, el: 17, sky: '#eec39e', ground: '#6a5c48', hemi: 0.98, sun: '#ffb878', sunI: 2.45, fog: '#eac49e', fogNear: 24, fogFar: 190,
    skyTop: '#9a86a8', skyHor: '#f6b57e', sunDisc: '#ffd9a0', sunSize: 0.006, sat: 1.04, gain: '#ffe9d2', waterDeep: '#2c5c7c', waterShal: '#5a9ec4',
    glint: '#ffb060', vig: 0.17, shadowExt: 17 },
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], t)).toString(16).padStart(2, '0')).join('');
const blend = (A, B, t) => { const o = {}; for (const k in A) o[k] = typeof A[k] === 'number' ? lerp(A[k], B[k], t) : (A[k][0] === '#' ? mixHex(A[k], B[k], t) : A[k]); return o; };
export const lightFor = (S, f) => f < 2832 ? { ...LIGHTS.pagi } : blend(LIGHTS.pagi, LIGHTS.emas, smooth(ramp(f, 2832, 3227)));
const CAMS = [
  [0, [-1.7, 1.65, 7.2], [-0.4, 1.15, 2.2], 42],
  [118, [-2.3, 1.7, 7.8], [-1.2, 1.2, 2.0], 42],
  [324, [0.4, 1.8, 8.6], [0.6, 1.15, 1.9], 43],
  [421, [-0.9, 1.6, 6.6], [-0.55, 1.1, 2.2], 42],
  [626, [0.2, 1.75, 8.8], [0.1, 1.25, 2.1], 43],
  [877, [-0.4, 1.9, 9.6], [-0.2, 1.2, 1.6], 44],
  [1058, [0.7, 1.7, 8.2], [0.5, 1.15, 1.5], 43],
  [1249, [-0.2, 1.85, 9.2], [0, 1.25, 1.5], 44],
  [1587, [0.5, 1.8, 8.8], [0.45, 1.3, 1.5], 43],
  [1802, [-0.3, 1.7, 8.0], [0.1, 1.25, 1.8], 43],
  [2199, [0.6, 1.55, 7.0], [0.85, 1.0, 1.5], 42],
  [2528, [-0.5, 1.75, 8.6], [0, 1.2, 1.7], 43],
  [2832, [0.1, 2.1, 10.6], [0, 1.45, 1.4], 45],
  [3127, [0.5, 1.9, 9.4], [0.4, 1.35, 1.5], 44],
  [3436, [0, 2.0, 10.2], [0, 1.4, 1.6], 44],
  [3521, [-0.2, 2.05, 10.6], [0, 1.42, 1.6], 44],
];
export const camAt = (f) => {
  let a = CAMS[0], b = CAMS[CAMS.length - 1];
  for (let i = 0; i < CAMS.length - 1; i++) if (f >= CAMS[i][0] && f <= CAMS[i + 1][0]) { a = CAMS[i]; b = CAMS[i + 1]; break; }
  if (f >= b[0]) a = b;
  const t = a === b ? 0 : smooth(ramp(f, a[0], b[0]));
  const mix3 = (u, v) => [q(lerp(u[0], v[0], t)), q(lerp(u[1], v[1], t)), q(lerp(u[2], v[2], t))];
  return { pos: mix3(a[1], b[1]), look: mix3(a[2], b[2]), fov: q(lerp(a[3], b[3], t), 2), roll: 0, shadowAt: [0, 1.0, 0] };
};
export const dofAt = (f) => {
  const C = camAt(f);
  const d = Math.hypot(C.pos[0] - C.look[0], C.pos[1] - C.look[1], C.pos[2] - C.look[2]);
  return { focus: q(d, 2), cinf: 2.1, near: 1 };
};
const moving = (f, a, b) => f >= a && f < b;
const jakaX = (f) => seg(f, [[760, 877, -1.15, -0.15], [972, 1058, -0.15, 0.55], [1152, 1249, 0.55, -0.15], [1702, 1802, -0.15, 0.1], [3227, 3324, 0.1, -0.5]], -1.15);
const tetanggaX = (f) => seg(f, [[528, 626, 3.6, 1.85], [1702, 1802, 1.85, 1.35], [3127, 3227, 1.35, 1.7]], 3.6);
const walkOpts = (f, x, segs) => {
  for (const [a, b, x0] of segs) if (moving(f, a, b)) {
    const fade = Math.min(ramp(f, a, a + 12), 1 - ramp(f, b - 12, b));
    const dist = Math.abs(x - x0);
    return { step: q(((dist / 0.55) % 1 + 1) % 1), bob: q(Math.abs(Math.sin(Math.PI * dist / 0.55)) * 0.035 * Math.max(0.2, fade)) };
  }
  return { step: 0, bob: q(Math.sin(f * 0.06) * 0.004) };
};
export const worldAt = (f) => {
  const bucketX = seg(f, [[760, 877, -0.35, 0.65], [972, 1058, 0.65, 1.35], [1152, 1249, 1.35, 0.75]], -0.35);
  const bucketY = seg(f, [[760, 820, 0, 0.38], [1152, 1249, 0.38, 0]], 0);
  return {
    bucket: { x: q(bucketX), y: q(bucketY), z: 2.35, tilt: (moving(f, 972, 1152)) ? -0.32 : 0 },
    pour: moving(f, 990, 1040) ? 1 : moving(f, 1075, 1140) ? 2 : 0,
    growthR: q(seg(f, [[1152, 1484, 1, 1.12], [1484, 1702, 1.12, 1.3], [2528, 2832, 1.3, 1.55]], 1)),
    fruitR: q(seg(f, [[2832, 3127, 0, 1]], 0)),
    fruitL: q(seg(f, [[2832, 3022, 0, 1]], 0)),
    day: f < 1152 ? '' : f < 1400 ? 'HARI 1' : f < 1587 ? 'HARI 2' : f < 2832 ? 'HARI 3' : 'SEMINGGU',
    microbes: q(seg(f, [[2199, 2419, 0, 1], [2832, 3022, 1, 0.35]], 0)),
    vs: q(seg(f, [[3324, 3436, 0, 1]], 0)),
    counts: q(seg(f, [[2939, 3127, 0, 1]], 0)),
    neighborBucket: q(seg(f, [[3227, 3324, 0, 1]], 0)),
    milky: q(seg(f, [[228, 324, 0, 1]], 0)),
  };
};
const blinkAt = (f, seed) => { const per = 42 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };
const JAKA_OUTFIT = { tunic: '#a83a30', skin: '#ffe2c2', cap: '#c9a35c', belt: '#5a6a72', pouch: '#647882' };
const IBU_OUTFIT = { tunic: '#7a5a8a', skin: '#f5c9a0', cap: '#5a4470', belt: '#4e3a5c', pouch: '#6a5480' };
const TETANGGA_OUTFIT = { tunic: '#7a5c3e', skin: '#f5c9a0', cap: '#6a4a30', belt: '#4e4234', pouch: '#5c4c3a' };
export const actorsAt = (f, T) => {
  const out = [];
  const jx = jakaX(f);
  const jw = walkOpts(f, jx, [[760, 877, -1.15], [972, 1058, -0.15], [1152, 1249, 0.55], [1702, 1802, -0.15], [3227, 3324, 0.1]]);
  let jo = { expr: 'grin', blink: blinkAt(f, 3), look: 0.6, facing: 0.25, L: 'hang', R: 'point', seed: 3, ...jw };
  if (moving(f, 760, 1152)) jo = { ...jo, expr: 'calm', L: 'lift', R: 'lift' };
  else if (f >= 626 && f < 760) jo = { ...jo, expr: 'stubborn', L: 'hang', R: 'hang' };
  else if (f >= 1152 && f < 1702) jo = { ...jo, expr: 'calm', R: 'reach' };
  else if (f >= 1802 && f < 2832) jo = { ...jo, expr: 'calm', R: 'point' };
  else if (f >= 2832 && f < 3324) jo = { ...jo, expr: 'grin', L: 'up', R: 'up' };
  else if (f >= 3324) jo = { ...jo, expr: 'grin', look: 0.1, R: 'wave', wv: q(f * 0.35, 1) };
  out.push({ key: 'jaka' + JSON.stringify(jo), draw: (p) => T.romanFront(p, JAKA_OUTFIT, jo), x: q(jx), y: 0, z: 2.7, s: 0.92, ground: 0 });
  const ibuX = seg(f, [[421, 528, -2.6, -3.4]], -2.6);
  const iw = walkOpts(f, ibuX, [[421, 528, -2.6]]);
  let io = { expr: 'calm', blink: blinkAt(f, 5), look: 0.5, facing: 0.2, L: 'belly', R: 'reach', seed: 5, ...iw };
  if (f >= 2832) io = { ...io, expr: 'laugh', L: 'up', R: 'up' };
  out.push({ key: 'ibu' + JSON.stringify(io), draw: (p) => T.romanFront(p, IBU_OUTFIT, io), x: q(ibuX), y: 0, z: 2.45, s: 0.88, ground: 0 });
  const tx = tetanggaX(f);
  const tw = walkOpts(f, tx, [[528, 626, 3.6], [1702, 1802, 1.85], [3127, 3227, 1.35]]);
  let to = { expr: 'grin', blink: blinkAt(f, 7), look: -0.6, facing: -0.2, L: 'hang', R: 'reach', seed: 11, ...tw };
  if (f >= 626 && f < 877) to = { ...to, expr: 'laugh', L: 'hip', R: 'point', tilt: q(Math.sin(f * 0.45) * 3, 1), bob: q(Math.abs(Math.sin(f * 0.45)) * 0.02) };
  else if (f >= 1249 && f < 1484) to = { ...to, expr: 'squint', L: 'hip', R: 'wave', wv: q(f * 0.5, 1) };
  else if (f >= 1802 && f < 2832) to = { ...to, expr: 'shock', R: 'cheek' };
  else if (f >= 3127 && f < 3324) to = { ...to, expr: 'shock', L: 'cheek', R: 'cheek' };
  else if (f >= 3324) to = { ...to, expr: 'laugh', L: 'lift', R: 'lift' };
  out.push({ key: 'tetangga' + JSON.stringify(to), draw: (p) => T.romanFront(p, TETANGGA_OUTFIT, to), x: q(tx), y: 0, z: 2.6, s: 0.9, ground: 0 });
  return out;
};
export const fxAt = () => [];
