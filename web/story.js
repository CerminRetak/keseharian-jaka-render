// Keseharian Jaka: Satu Kampung Buang Air Cucian Beras, Jaka Malah Menyimpannya
// v2 SINKRON NARASI (perbaikan komplain Ajayy 2026-12-19 18:43 WIB "narasi ama visual beda").
// Narasi/VO/durasi TIDAK berubah (3522 frame = 117,4 dtk). Visual dirombak beat per beat
// mengikuti timestamp kata (work/words.json): tiap kalimat narasi = aksi/prop yang kelihatan.
// Zona: dapur+baskom Ibu kiri (x-2.3), dua pot cabai tengah (L-1.15 air biasa, R0.95 cucian),
// selokan kanan (x2.45). Kamera meluncur antar-zona mengikuti kalimat.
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
const between = (f, a, b) => f >= a && f < b;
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
// Kamera per beat narasi: [frame, pos, look, fov]
const CAMS = [
  [0,    [0.35, 1.95, 12.4], [0.3, 1.1, 2.0], 48],   // 1 hook: Jaka+ember biru, Ibu baskom kiri, tetangga selokan kanan
  [118,  [-1.9, 1.8, 8.2],  [-1.95, 1.05, 2.2], 42],  // 2 Ibu mencuci beras di dapur
  [228,  [-1.75, 1.65, 7.4], [-1.95, 0.95, 2.4], 42], // 3 air putih keruh (baskom dekat)
  [324,  [1.7, 1.75, 9.2], [1.8, 1.0, 2.0], 43],    // 4 dibuang ke selokan (tetangga menuang)
  [421,  [-1.65, 1.8, 9.2], [-1.7, 1.0, 2.2], 43],   // 5 Jaka menampung di ember biru (Ibu menuang baskom)
  [528,  [0.55, 1.85, 11.0], [0.45, 1.1, 2.0], 46],    // 6 tetangga lewat bawa ember kosong
  [626,  [-0.05, 1.7, 8.8], [-0.1, 1.1, 2.2], 43],    // 7 tetangga tertawa mengejek
  [760,  [-0.75, 1.7, 8.2], [-0.85, 1.05, 2.3], 42],  // 8 Jaka senyum mengangkat ember
  [877,  [-0.1, 1.85, 9.6], [-0.1, 1.1, 1.8], 44],    // 9 bawa ke dua pot cabai
  [972,  [-0.85, 1.7, 8.4], [-0.85, 0.95, 1.9], 42],  // 10 pot kiri disiram air biasa (ember abu)
  [1058, [0.55, 1.7, 8.4],  [0.55, 0.95, 1.9], 42],   // 11 pot kanan disiram cucian beras (ember biru)
  [1152, [-0.1, 1.85, 9.8], [-0.1, 1.15, 1.7], 44],   // 12 HARI 1 sama saja
  [1249, [0.75, 1.75, 8.8], [0.65, 1.1, 2.0], 43],    // 13 tetangga menggeleng "percuma"
  [1375, [-0.1, 1.8, 9.4],  [-0.1, 1.05, 1.8], 43],   // 14 HARI 2 menyiram lagi (kiri lalu kanan)
  [1484, [0.7, 1.6, 7.8],   [0.8, 1.0, 1.7], 42],     // 15 daun kanan lebih hijau (close pot kanan)
  [1587, [0.55, 1.7, 8.6],  [0.45, 1.1, 1.8], 43],    // 16 HARI 3 batang tegak
  [1702, [0.45, 1.75, 9.0], [0.35, 1.1, 1.9], 43],    // 17 tetangga mendekat
  [1802, [0.65, 1.7, 8.4],  [0.55, 1.1, 2.0], 42],    // 18 "kenapa cabaimu subur?"
  [1907, [0.35, 1.6, 7.6],  [0.4, 0.9, 2.3], 42],     // 19-21 ember biru dekat: pati/vitamin/mineral
  [2199, [0.8, 1.35, 7.4],  [0.9, 0.75, 1.7], 42],    // 22-23 mikroba + akar pot kanan (kamera rendah)
  [2419, [0.7, 1.7, 8.4],   [0.6, 1.1, 1.8], 42],     // 24 daun hijau batang kuat
  [2528, [0.1, 1.8, 9.2],   [0.0, 1.1, 1.9], 43],     // 25-27 jangan tiap hari / becek / 2-3x seminggu
  [2832, [-0.1, 1.95, 10.4], [-0.1, 1.2, 1.6], 45],   // 28 SEMINGGU beda jelas
  [2939, [-1.15, 1.5, 7.0], [-1.15, 0.95, 1.7], 42],  // 29 cabai biasa 7 biji
  [3022, [0.8, 1.75, 8.6],  [0.75, 1.1, 1.8], 42],    // 30 cucian beras 23 biji
  [3127, [0.7, 1.8, 9.2],   [0.6, 1.15, 1.9], 43],    // 31 tetangga menghitung melongo
  [3227, [-1.55, 1.85, 10.0], [-1.6, 1.05, 2.1], 45],  // 32 tetangga ikut menampung (di baskom Ibu)
  [3324, [-0.1, 2.0, 10.6], [-0.1, 1.25, 1.6], 45],   // 33 barang dibuang memberi makan tanaman
  [3436, [-0.1, 2.0, 10.4], [-0.1, 1.3, 1.6], 44],    // 34 tim buang atau tim simpan
  [3521, [-0.1, 2.05, 10.8], [-0.1, 1.32, 1.6], 44],
];
export const camAt = (f) => {
  let a = CAMS[0], b = CAMS[CAMS.length - 1];
  for (let i = 0; i < CAMS.length - 1; i++) if (f >= CAMS[i][0] && f <= CAMS[i + 1][0]) { a = CAMS[i]; b = CAMS[i + 1]; break; }
  if (f >= b[0]) a = b;
  const t = a === b ? 0 : smooth(ramp(f, b[0] - 36, b[0]));
  const mix3 = (u, v) => [q(lerp(u[0], v[0], t)), q(lerp(u[1], v[1], t)), q(lerp(u[2], v[2], t))];
  const P=mix3(a[1], b[1]), L=mix3(a[2], b[2]); P[0]=q(P[0]+Math.sin(f*0.021)*0.045); P[1]=q(P[1]+Math.sin(f*0.017)*0.02); L[0]=q(L[0]+Math.sin(f*0.021)*0.03);
  return { pos: P, look: L, fov: q(lerp(a[3], b[3], t), 2), roll: 0, shadowAt: [0, 1.0, 0] };
};
export const dofAt = (f) => {
  const C = camAt(f);
  const d = Math.hypot(C.pos[0] - C.look[0], C.pos[1] - C.look[1], C.pos[2] - C.look[2]);
  return { focus: q(d, 2), cinf: 2.1, near: 1 };
};
// ---- posisi aktor per beat ----
const jakaX = (f) => seg(f, [
  [118, 228, -0.75, -1.5], [324, 421, -1.5, -0.85], [421, 528, -0.85, -1.45],
  [528, 626, -1.45, -1.05], [626, 760, -1.05, -0.85], [877, 972, -0.85, -0.62], [972, 1058, -0.62, -0.6],
  [1058, 1152, -0.6, 0.35], [1152, 1249, 0.35, -0.1], [1375, 1430, -0.1, -0.62],
  [1430, 1484, -0.62, 0.35], [1484, 1587, 0.35, 0.1], [1907, 2199, 0.1, -0.45],
  [2528, 2832, -0.25, -0.35], [2832, 2939, -0.35, 0.15], [3022, 3127, 0.15, -0.35], [3227, 3324, -0.35, 0.1], [3324, 3436, 0.1, -0.55], 
], -0.75);
const ibuX = (f) => seg(f, [
  [528, 626, -2.35, -3.3], [3127, 3227, -3.3, -2.35], [3324, 3436, -2.35, -2.15],
], -2.35);
const tetanggaX = (f) => seg(f, [
  [421, 528, 2.05, 2.9], [528, 626, 2.75, 0.95], [877, 972, 0.95, 1.75],
  [1249, 1375, 1.75, 1.5], [1375, 1484, 1.5, 2.25], [1702, 1802, 2.25, 1.3],
  [2832, 2939, 1.3, 1.6], [3175, 3260, 1.6, -0.95], [3324, 3436, -0.85, 1.3],
], 2.05);
const walkOpts = (f, x, segs) => {
  for (const [a, b, x0] of segs) if (between(f, a, b)) {
    const fade = Math.min(ramp(f, a, a + 12), 1 - ramp(f, b - 12, b));
    const dist = Math.abs(x - x0);
    return { step: q(((dist / 0.55) % 1 + 1) % 1), bob: q(Math.abs(Math.sin(Math.PI * dist / 0.55)) * 0.035 * Math.max(0.2, fade)) };
  }
  return { step: 0, bob: q(Math.sin(f * 0.06) * 0.004) };
};
export const worldAt = (f) => {
  // ember biru (cucian beras): hook -> bawah baskom -> diangkat -> pot kanan -> mekanisme -> tengah
  const bx = seg(f, [
    [118, 228, -0.05, -1.75], [626, 760, -1.75, -0.35], [877, 972, -0.35, 0.45], [972, 1058, 0.45, 1.15], [1058, 1152, 1.15, 0.45],
    [1152, 1249, 0.45, 0.55], [1484, 1587, 0.55, -0.55], [1907, 2003, -0.55, 0.55], [2199, 2317, 0.55, -0.7], [2528, 2832, -0.55, 0.55],
    [3324, 3436, 0.35, -0.05],
  ], -0.05);
  const by = seg(f, [[760, 830, 0, 0.42], [925, 972, 0.42, 0], [1058, 1120, 0, 0.3], [1120, 1152, 0.3, 0], [1430, 1460, 0, 0.3], [1460, 1484, 0.3, 0]], 0);
  const bTilt = (between(f, 1065, 1145) || between(f, 1435, 1480)) ? -0.55 : 0;
  // ember hijau tetangga: selokan -> kosong dibawa -> tanah kanan -> baskom -> dipegang akhir
  const g2x = seg(f, [
    [421, 528, 2.15, 3.05], [528, 580, 3.05, 1.55], [580, 626, 1.55, 1.3], [877, 972, 1.45, 2.1],
    [3175, 3260, 2.1, -1.35], [3324, 3436, -1.25, 1.75],
  ], 2.15);
  const g2y = seg(f, [[528, 626, 0.25, 0.35], [760, 877, 0.35, 0], [3227, 3324, 0, 0.1], [3324, 3436, 0.1, 0.35]], 0.25);
  const g2Tilt = between(f, 20, 118) || between(f, 340, 415) ? -0.7 : 0;
  // ember abu air biasa di pot kiri
  const px = -1.05, py = seg(f, [[972, 1010, 0, 0.3], [1010, 1058, 0.3, 0], [1375, 1405, 0, 0.3], [1405, 1430, 0.3, 0]], 0);
  const pTilt = (between(f, 980, 1050) || between(f, 1380, 1425)) ? 0.35 : 0;
  // baskom Ibu di meja dapur, miring menuang saat menampung
  const basinTilt = (between(f, 445, 520) || between(f, 3250, 3315)) ? -0.5 : 0;
  // aliran tuang: satu per beat, dari -> ke, warna air
  let pour = { on: 0, from: [0, 0, 0], to: [0, 0, 0], col: '#eef2e8' };
  if (between(f, 30, 110) || between(f, 345, 410)) pour = { on: 1, from: [2.45, 0.9, 2.7], to: [2.75, 0.05, 2.6], col: '#dfe8e2' }; // tetangga buang ke selokan
  else if (between(f, 450, 515)) pour = { on: 1, from: [-1.95, 1.0, 2.55], to: [-1.75, 0.62, 2.5], col: '#f6f1e2' }; // baskom -> ember biru
  else if (between(f, 985, 1045) || between(f, 1385, 1428)) pour = { on: 1, from: [-1.05, 0.9, 2.0], to: [-1.15, 0.62, 1.5], col: '#cfe2ea' }; // air biasa -> pot kiri
  else if (between(f, 1070, 1140) || between(f, 1435, 1478)) pour = { on: 1, from: [0.72, 0.95, 2.1], to: [0.95, 0.62, 1.5], col: '#f6f1e2' }; // cucian -> pot kanan
  else if (between(f, 3255, 3310)) pour = { on: 1, from: [-1.95, 1.0, 2.55], to: [-1.6, 0.72, 2.9], col: '#f6f1e2' }; // baskom -> ember tetangga
  return {
    bucket: { x: q(bx), y: q(by), z: 2.45, tilt: bTilt, water: f < 450 ? 0 : 1 },
    bucket2: { x: q(g2x), y: q(g2y), z: (between(f, 0, 421) || between(f, 528, 877) || between(f, 3175, 3436)) ? 2.95 : 2.45, tilt: g2Tilt, water: (f < 110 || between(f, 3255, 3522)) ? 1 : 0, milky: f >= 3255 ? 1 : 0 },
    plain: { x: px, y: q(py), z: 1.95, tilt: pTilt },
    basin: { x: -2.3, y: 0.72, z: 2.55, tilt: basinTilt },
    pour,
    growthR: q(seg(f, [[1375, 1587, 1, 1.14], [1587, 1802, 1.14, 1.28], [2528, 2832, 1.28, 1.52]], 1)),
    growthL: q(seg(f, [[2528, 2832, 0.95, 0.9]], 0.95)),
    leafR: f >= 1484 ? 1 : 0,
    leafL: f >= 2832 ? 1 : 0,
    fruitR: q(seg(f, [[2832, 3127, 0, 1]], 0)),
    fruitL: q(seg(f, [[2832, 3022, 0, 1]], 0)),
    day: f < 1152 ? '' : f < 1375 ? 'HARI 1' : f < 1587 ? 'HARI 2' : f < 1907 ? 'HARI 3' : f < 2832 ? '' : f < 2939 ? 'SEMINGGU' : '',
    microbes: q(seg(f, [[2199, 2317, 0, 1], [2528, 2832, 1, 0.3]], 0)),
    roots: q(seg(f, [[2317, 2419, 0, 1], [2528, 2832, 1, 0.35]], 0)),
    particles: q(seg(f, [[1907, 2003, 0, 1], [2199, 2317, 1, 0]], 0)),
    mech: q(seg(f, [[1907, 2003, 0, 1], [2419, 2528, 1, 0]], 0)),
    mechText: f < 2098 ? 'PATI BERAS' : f < 2199 ? 'VITAMIN + MINERAL' : 'MIKROBA BAIK',
    mechSub: f < 2199 ? 'DI AIR CUCIAN' : 'DI TANAH',
    mud: q(seg(f, [[2633, 2732, 0, 1], [2832, 2939, 1, 0]], 0)),
    cal: q(seg(f, [[2732, 2780, 0, 1], [2832, 2939, 1, 0]], 0)),
    vs: q(seg(f, [[3324, 3436, 0, 1]], 0)),
    countL: q(seg(f, [[2939, 3022, 0, 1], [3227, 3275, 1, 0], [3324, 3380, 0, 1]], 0)),
    countR: q(seg(f, [[3022, 3127, 0, 1], [3227, 3275, 1, 0], [3324, 3380, 0, 1]], 0)),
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
  const jw = walkOpts(f, jx, [[118, 228, -0.75], [324, 421, -1.5], [421, 528, -0.85], [626, 760, -1.45], [877, 972, -1.35], [972, 1058, -0.15], [1058, 1152, -0.6], [1152, 1249, 0.35], [1375, 1430, -0.1], [1430, 1484, -0.6], [1484, 1587, 0.35], [1907, 2199, 0.1], [2528, 2832, -0.25], [3227, 3324, -0.35], [3324, 3436, -0.9]]);
  let jo = { expr: 'grin', blink: blinkAt(f, 3), look: 0.6, facing: 0.25, L: 'hang', R: 'point', seed: 3, ...jw };
  if (between(f, 118, 324)) jo = { ...jo, expr: 'calm', look: -0.7, facing: -0.3, R: 'point' }; // nonton Ibu mencuci
  else if (between(f, 324, 421)) jo = { ...jo, expr: 'neutral', look: 0.8, R: 'cheek' }; // lihat selokan
  else if (between(f, 421, 528)) jo = { ...jo, expr: 'calm', L: 'lift', R: 'lift' }; // menampung ember
  else if (between(f, 626, 760)) jo = { ...jo, expr: 'stubborn', L: 'hip', R: 'hip', look: 0.7 }; // diejek, teguh
  else if (between(f, 760, 972)) jo = { ...jo, expr: 'grin', L: 'lift', R: 'lift' }; // angkat + bawa ember
  else if (between(f, 972, 1152)) jo = { ...jo, expr: 'calm', L: 'reach', R: 'reach' }; // menyiram
  else if (between(f, 1375, 1484)) jo = { ...jo, expr: 'calm', L: 'reach', R: 'reach' }; // hari 2 menyiram lagi
  else if (between(f, 1484, 1907)) jo = { ...jo, expr: 'grin', R: 'point' }; // tunjuk daun/batang/subur
  else if (between(f, 1907, 2528)) jo = { ...jo, expr: 'calm', R: 'point' }; // jelaskan mekanisme
  else if (between(f, 2528, 2832)) jo = { ...jo, expr: 'stern', L: 'cross', R: 'cross' }; // jangan tiap hari
  else if (between(f, 2832, 3324)) jo = { ...jo, expr: 'grin', L: 'up', R: 'up' }; // payoff
  else if (f >= 3324) jo = { ...jo, expr: 'grin', look: 0.1, R: 'wave', wv: q(f * 0.35, 1) };
  out.push({ key: 'jaka' + JSON.stringify(jo), draw: (p) => T.romanFront(p, JAKA_OUTFIT, jo), x: q(jx), y: 0, z: 2.7, s: 0.92, ground: 0 });
  const ix = ibuX(f);
  const iw = walkOpts(f, ix, [[528, 626, -2.35], [3127, 3227, -3.3], [3324, 3436, -2.35]]);
  let io = { expr: 'calm', blink: blinkAt(f, 5), look: 0.5, facing: 0.2, L: 'reach', R: 'reach', seed: 5, ...iw };
  if (between(f, 0, 421)) io = { ...io, L: Math.floor(f / 14) % 2 ? 'belly' : 'reach', R: Math.floor(f / 14) % 2 ? 'reach' : 'belly', bob: q(Math.abs(Math.sin(f * 0.22)) * 0.02) }; // gerakan mencuci beras
  else if (between(f, 421, 528) || between(f, 3227, 3324)) io = { ...io, L: 'lift', R: 'lift' }; // menuang baskom
  else if (f >= 3324) io = { ...io, expr: 'laugh', L: 'up', R: 'up' };
  out.push({ key: 'ibu' + JSON.stringify(io), draw: (p) => T.romanFront(p, IBU_OUTFIT, io), x: q(ix), y: 0, z: 2.0, s: 0.88, ground: 0 });
  const tx = tetanggaX(f);
  const tw = walkOpts(f, tx, [[421, 528, 1.8], [528, 626, 2.75], [877, 972, 1.5], [1249, 1375, 1.75], [1375, 1484, 1.5], [1702, 1802, 1.75], [2832, 2939, 1.3], [3227, 3324, 1.6], [3324, 3436, -1.55]]);
  let to = { expr: 'calm', blink: blinkAt(f, 7), look: -0.6, facing: -0.2, L: 'hang', R: 'reach', seed: 11, ...tw };
  if (between(f, 0, 421)) to = { ...to, expr: 'calm', L: 'lift', R: 'lift' }; // membuang ke selokan
  else if (between(f, 528, 626)) to = { ...to, expr: 'grin', R: 'lift' }; // lewat bawa ember kosong
  else if (between(f, 626, 877)) to = { ...to, expr: 'laugh', L: 'hip', R: 'point', tilt: q(Math.sin(f * 0.45) * 3, 1), bob: q(Math.abs(Math.sin(f * 0.45)) * 0.02) }; // tertawa mengejek
  else if (between(f, 1249, 1375)) to = { ...to, expr: 'squint', L: 'hip', R: 'wave', wv: q(f * 0.5, 1), tilt: q(Math.sin(f * 0.3) * 4, 1) }; // menggeleng "percuma"
  else if (between(f, 1702, 1907)) to = { ...to, expr: 'shock', R: 'point' }; // mendekat + tanya subur
  else if (between(f, 1907, 2832)) to = { ...to, expr: 'shock', R: 'cheek' }; // dengar mekanisme
  else if (between(f, 3127, 3227)) to = { ...to, expr: 'shock', L: 'cheek', R: 'point', tilt: q(Math.sin(f * 0.25) * 3, 1) }; // menghitung melongo
  else if (between(f, 3227, 3324)) to = { ...to, expr: 'grin', L: 'lift', R: 'lift' }; // ikut menampung
  else if (f >= 3324) to = { ...to, expr: 'laugh', L: 'lift', R: 'lift' };
  out.push({ key: 'tetangga' + JSON.stringify(to), draw: (p) => T.romanFront(p, TETANGGA_OUTFIT, to), x: q(tx), y: 0, z: 2.6, s: 0.9, ground: 0 });
  return out;
};
export const fxAt = () => [];
