// Edukasi Jaka: Layangan Kantong Plastik — gaya PERSIS Ayam Tanpa Kepala rev4 (v2)
// Karakter kit romanFront asli: kepala krem, muka garis kecil, outline hitam/plum
// tipis TANPA outline putih, tunik satu warna + sabuk, lengan-kaki stik.
// Dunia 3D low-poly muted/pastel, tanah coklat polos luas, rumah jauh, pohon
// cakram, gunung pucat berkabut, langit polos. Kamera MELUNCUR/glide + creep,
// shot size bervariasi. TANPA subtitle, TANPA tag melayang, TANPA end card.
// Cerita/narasi/VO/timing beat sama persis v1 (TOTAL 2160 frame, 72 dtk).
export const FPS = 30, TOTAL = 2160, DECK = 0;
export const SHOTS = [{ id: 'static', a: 0, b: 2159, light: 'sore' }];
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

// ---------- cahaya muted ala rev4 (sat ~1.0, sore lembut, emas di payoff) ----------
export const LIGHTS = {
  soreAwal: { az: 58, el: 32, sky: '#cfe0ea', ground: '#8a7a5c', hemi: 1.18, sun: '#ffe6bc', sunI: 2.7, fog: '#d9e5ec', fogNear: 25, fogFar: 195,
    skyTop: '#7fa8cc', skyHor: '#e6eef0', sunDisc: '#fff3d0', sunSize: 0.003, sat: 1.0, gain: '#fff6ea', waterDeep: '#2c6c8c', waterShal: '#5aaec4',
    glint: '#ffe2a8', vig: 0.14, shadowExt: 17 },
  soreEmas: { az: 80, el: 15, sky: '#eec39e', ground: '#6a5c48', hemi: 0.95, sun: '#ffb878', sunI: 2.4, fog: '#eac49e', fogNear: 24, fogFar: 190,
    skyTop: '#9a86a8', skyHor: '#f6b57e', sunDisc: '#ffd9a0', sunSize: 0.006, sat: 1.05, gain: '#ffe9d2', waterDeep: '#2c5c7c', waterShal: '#5a9ec4',
    glint: '#ffb060', vig: 0.18, shadowExt: 17 },
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], t)).toString(16).padStart(2, '0')).join('');
const blend = (A, B, t) => {
  const o = {};
  for (const k in A) o[k] = typeof A[k] === 'number' ? lerp(A[k], B[k], t) : (A[k][0] === '#' ? mixHex(A[k], B[k], t) : A[k]);
  return o;
};
export const lightFor = (S, f) => f < 1650 ? { ...LIGHTS.soreAwal }
  : blend(LIGHTS.soreAwal, LIGHTS.soreEmas, smooth(ramp(f, 1650, 1900)));

// ---------- kamera MELUNCUR: interpolasi smootherstep antar key + creep di hold ----------
// [frame, pos, look, fov] — glide antar beat, drift pelan selama hold, sudut bervariasi.
const CAMS = [
  [0,    [-1.9, 1.72, 7.4],  [-0.35, 1.30, 2.2], 42],  // hook medium, sedikit samping kiri
  [70,   [-1.35, 1.78, 8.0], [-0.15, 1.36, 2.1], 42],  // creep + mundur pelan (angin)
  [143,  [-0.7, 1.86, 8.8],  [0.05, 1.42, 2.0], 43],   // teman masuk frame
  [225,  [0.55, 2.0, 10.6],  [0.35, 1.55, 1.9], 44],   // wide: merah naik
  [299,  [0.9, 1.95, 10.0],  [0.45, 1.45, 1.95], 44],  // merah jatuh sobek, creep
  [360,  [-0.15, 1.74, 8.4], [0.1, 1.34, 2.1], 43],    // glide ke medium dua karakter (tertawa)
  [430,  [-0.95, 1.58, 6.4], [-0.45, 1.18, 2.15], 42], // close-up rangka bambu + ikat sudut
  [540,  [-0.75, 1.62, 6.9], [-0.35, 1.22, 2.1], 42],  // creep close, Jaka mundur siap lari
  [620,  [-0.5, 2.15, 11.4], [-0.1, 1.8, 1.7], 45],    // wide lari 1, layangan naik muter
  [725,  [0.35, 2.2, 11.0],  [0.3, 1.85, 1.7], 45],    // glide kanan, tarik turun sblm pisang
  [813,  [-0.55, 1.66, 7.2], [-0.3, 1.26, 2.1], 42],   // medium-close ikat ekor kain
  [902,  [-0.9, 1.8, 8.6],   [-0.3, 1.45, 2.0], 43],   // mundur, siap lari 2
  [985,  [0.1, 2.45, 11.8],  [0.25, 2.15, 1.6], 45],   // wide naik lurus, teman wow
  [1074, [0.45, 2.4, 11.2],  [0.35, 2.1, 1.65], 45],   // creep wide (kenapa bisa terbang)
  [1240, [-0.35, 2.05, 9.6], [0.05, 1.85, 1.85], 44],  // medium mekanisme, glide kiri
  [1430, [0.55, 2.1, 9.9],   [0.3, 1.9, 1.8], 44],     // glide kanan pelan (ekor/tali)
  [1560, [-0.25, 1.95, 9.2], [0.05, 1.75, 1.9], 44],   // lentur vs kertas sobek
  [1720, [0.15, 2.35, 11.6], [0.2, 2.1, 1.6], 45],     // wide sore emas payoff
  [1930, [0.65, 2.45, 12.2], [0.3, 2.2, 1.55], 45],    // creep mundur, paling tinggi
  [2060, [0.3, 2.2, 10.8],   [0.15, 1.9, 1.7], 44],    // glide turun medium (ajari aku + penutup)
  [2159, [0.05, 2.12, 10.3], [0.1, 1.85, 1.75], 44],   // creep akhir, tanpa end card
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

// ---------- posisi aktor (beat sama v1; mundur-siap-lari dibuat kontinu, tanpa lompat) ----------
const jakaX = (f) => seg(f, [
  [520, 567, -0.85, -2.2], [567, 700, -2.2, 0.55], [760, 813, 0.55, -0.85],
  [855, 902, -0.85, -2.0], [902, 1010, -2.0, -0.2], [1074, 1140, -0.2, -0.85],
], -0.85);
const temanX = (f) => seg(f, [[143, 215, 3.3, 1.12]], 3.3);
const moving = (f, a, b) => f >= a && f < b;
// gait romanFront: opts.step fase dari jarak tempuh (stride ~0,55 m), bob kecil (satuan HH)
const walkOpts = (f, x, segs) => {
  for (const [a, b, x0] of segs) if (moving(f, a, b)) {
    const fade = Math.min(ramp(f, a, a + 12), 1 - ramp(f, b - 12, b));
    const dist = Math.abs(x - x0);
    return { step: q(((dist / 0.55) % 1 + 1) % 1), bob: q(Math.abs(Math.sin(Math.PI * dist / 0.55)) * 0.035 * Math.max(0.2, fade)) };
  }
  return { step: 0, bob: q(Math.sin(f * 0.06) * 0.004) };
};

// ---------- layangan (ukuran realistis ~0,8 m, warna muted) ----------
const kiteBlueAt = (f) => {
  const x = seg(f, [[567, 700, -0.05, 1.35], [725, 813, 1.35, 0.15], [902, 1040, 0.15, 1.2], [1720, 1850, 1.2, 1.0]], -0.05);
  const y = seg(f, [[567, 660, 1.18, 2.95], [725, 813, 2.95, 1.15], [902, 1040, 1.15, 3.55], [1720, 1850, 3.55, 3.85]], 1.18);
  const spin = f >= 643 && f < 760 ? Math.sin((f - 643) * 0.11) * 0.8 * ramp(f, 643, 675) * (1 - ramp(f, 725, 760)) : 0;
  const sway = (f >= 1040) ? Math.sin(f * 0.045) * 0.09 : Math.sin(f * 0.06) * 0.04;
  const flex = f >= 1523 && f < 1720 ? Math.sin((f - 1523) * 0.09) * 0.15 : Math.sin(f * 0.05) * 0.035;
  const groundTilt = (f >= 389 && f < 567) || (f >= 813 && f < 902) ? -0.38 : -0.07;
  return { x: q(x), y: q(y + (f >= 1040 ? Math.sin(f * 0.07) * 0.08 : 0)), z: 1.95,
           rz: q(spin + sway), rx: groundTilt, flex: q(flex) };
};
const kiteRedAt = (f) => {
  const x = f < 217 ? temanX(f) + 0.58 : seg(f, [[217, 258, 1.7, 2.05], [258, 292, 2.05, 1.85]], 1.7);
  const y = seg(f, [[217, 258, 1.05, 2.55], [258, 292, 2.55, 0.5]], 1.05);
  const rz = seg(f, [[217, 258, 0.08, -0.22], [258, 292, -0.22, 1.1]], 0.08);
  return { x: q(x), y: q(y), z: 1.85, rz: q(rz), torn: f >= 278 ? 1 : 0,
           visible: f >= 130 ? 1 : 0 };
};

export const worldAt = (f) => {
  const kb = kiteBlueAt(f), kr = kiteRedAt(f);
  const jx = jakaX(f);
  const flying = (f >= 600 && f < 760) || f >= 940;
  return {
    kb, kr,
    tail: seg(f, [[813, 885, 0, 1]], 0),
    wind: f < 65 ? 0.35 : 1,
    string: { from: [q(jx + 0.4), 1.12, 2.45], to: [kb.x, q(kb.y - 0.42), kb.z], sag: flying ? 0.08 : 0.16 },
  };
};

const blinkAt = (f, seed) => { const per = 42 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };

// outfit custom gaya petani rev4: tunik polos satu warna + sabuk + kantong,
// rambut pirang-coklat tipis (BUKAN helmet/armor/spear/shield)
const JAKA_OUTFIT = { tunic: '#a83a30', skin: '#ffe2c2', cap: '#c9a35c', belt: '#5a6a72', pouch: '#647882' };
const TEMAN_OUTFIT = { tunic: '#7a5c3e', skin: '#f5c9a0', cap: '#6a4a30', belt: '#4e4234', pouch: '#5c4c3a' };

export const actorsAt = (f, T) => {
  const out = [];
  // ---- JAKA petani rev4 (tunik merah bata, rambut pirang-coklat) ----
  const jx = jakaX(f);
  const jw = walkOpts(f, jx, [[520, 567, -0.85], [567, 700, -2.2], [760, 813, 0.55], [855, 902, -0.85], [902, 1010, -2.0], [1074, 1140, -0.2]]);
  const jRun = moving(f, 567, 700) || moving(f, 902, 1010);
  let jo = { expr: 'grin', blink: blinkAt(f, 3), look: 0.7, facing: 0.25, L: 'hang', R: 'point', seed: 3, ...jw };
  if (jRun) jo = { ...jo, expr: 'grin', look: 0.6, L: 'hang', R: 'belly' };                       // lari narik tali
  else if (moving(f, 520, 567)) jo = { ...jo, expr: 'calm', R: 'belly' };              // mundur siap lari
  else if (moving(f, 855, 902)) jo = { ...jo, expr: 'calm', R: 'belly' };
  else if (f >= 65 && f < 143) jo = { ...jo, expr: 'calm', look: 0.8, R: 'reach' };              // angin kencang
  else if (f >= 143 && f < 299) jo = { ...jo, expr: 'squint', look: 0.9, R: 'cheek' };           // lihat merah sobek
  else if (f >= 299 && f < 389) jo = { ...jo, expr: 'stubborn', look: 0.7, L: 'hang', R: 'hang' };// ditertawakan, diam
  else if (f >= 389 && f < 567) jo = { ...jo, expr: 'calm', look: 0.6, L: 'belly', R: 'reach' };// rangka + ikat sudut
  else if (f >= 643 && f < 725) jo = { ...jo, expr: 'shock', look: 0.8, R: 'up' };                // muter-muter!
  else if (f >= 725 && f < 813) jo = { ...jo, expr: 'squint', look: 0.7, L: 'belly', R: 'belly' };// tarik turun
  else if (f >= 813 && f < 902) jo = { ...jo, expr: 'calm', look: 0.5, L: 'belly', R: 'reach' };// ikat ekor
  else if (f >= 1010 && f < 1074) jo = { ...jo, expr: 'grin', look: 0.8, L: 'up', R: 'up' };      // naik lurus!
  else if (f >= 1074 && f < 1523) jo = { ...jo, expr: 'calm', look: 0.7, R: 'point' };           // mekanisme
  else if (f >= 1523 && f < 1720) jo = { ...jo, expr: 'calm', look: 0.6, R: 'reach' };           // lentur
  else if (f >= 1720 && f < 1960) jo = { ...jo, expr: 'grin', look: 0.7, L: 'up', R: 'up' };      // paling tinggi
  else if (f >= 1960) jo = { ...jo, expr: 'calm', look: 0.2, R: 'wave', wv: q(f * 0.35, 1) };    // penutup, tanpa end card
  out.push({ key: 'jaka' + JSON.stringify(jo), draw: (p) => T.romanFront(p, JAKA_OUTFIT, jo), x: q(jx), y: 0, z: 2.6, s: 0.92, ground: 0 });

  // ---- TEMAN (tunik coklat muted, satu keluarga desain rev4) ----
  const fx = temanX(f);
  const fw = walkOpts(f, fx, [[143, 215, 3.3]]);
  let fo = { expr: 'grin', blink: blinkAt(f, 7), look: -0.6, facing: -0.2, L: 'hang', R: 'reach', seed: 11, ...fw };
  if (f < 143) fo = { ...fo, expr: 'grin', R: 'wave', wv: q(f * 0.3, 1) };
  else if (moving(f, 143, 215)) fo = { ...fo, expr: 'grin', L: 'hang', R: 'belly' };                           // datang bawa layangan merah
  else if (f >= 217 && f < 299) fo = { ...fo, expr: 'shock', look: 0.5, R: 'up' };                // merah jatuh sobek
  else if (f >= 299 && f < 389) fo = { ...fo, expr: 'laugh', look: -0.8, L: 'hip', R: 'point',
    tilt: q(Math.sin(f * 0.45) * 3, 1), bob: q(Math.abs(Math.sin(f * 0.45)) * 0.02) };            // tertawa
  else if (f >= 389 && f < 902) fo = { ...fo, expr: 'squint', look: -0.7, R: 'cheek' };          // memperhatikan
  else if (f >= 902 && f < 1074) fo = { ...fo, expr: 'shock', look: 0.6, L: 'cheek', R: 'cheek' };// mulut terbuka lebar
  else if (f >= 1074 && f < 1720) fo = { ...fo, expr: 'shock', look: 0.5, R: 'cheek' };          // mekanisme
  else if (f >= 1720) fo = { ...fo, expr: 'laugh', look: -0.5, L: 'up', R: 'up',
    bob: q(Math.abs(Math.sin(f * 0.4)) * 0.025) };                                                // ajari aku!
  out.push({ key: 'friend' + JSON.stringify(fo), draw: (p) => T.romanFront(p, TEMAN_OUTFIT, fo), x: q(fx), y: 0, z: 2.55, s: 0.88, ground: 0 });
  return out;
};

// rev4: TIDAK ADA subtitle/tag melayang sama sekali
export const fxAt = () => [];
