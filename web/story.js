// Edukasi Jaka: Layangan Kantong Plastik — gaya Ayam Tanpa Kepala rev4
// bean-head mata besar close-up 40-70% frame, outline putih sticker,
// dunia desa saturasi, kamera DIAM per shot + cut antar beat.
// Beat frame dari timing VO asli (align.py): VO 2042f + end card.
export const FPS = 30, TOTAL = 2160, DECK = 0.08;
export const SHOTS = [{ id: 'static', a: 0, b: 2159, light: 'sore' }];
export const shotAt = () => SHOTS[0];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (f, a, b) => clamp((f - a) / (b - a));
const q = (x, n = 3) => Math.round(x * 10 ** n) / 10 ** n;
// segmen nilai: [[f0,f1,v0,v1],...] smoothstep di dalam, tahan di luar
const seg = (f, list, v0) => {
  let v = v0;
  for (const [a, b, va, vb] of list) { if (f >= b) v = vb; else if (f >= a) return lerp(va, vb, smooth(ramp(f, a, b))); else return v; }
  return v;
};

export const LIGHTS = {
  soreAwal: { az: 62, el: 30, sky: '#dcebf8', ground: '#5a6a4a', hemi: 1.32, sun: '#ffe2b0', sunI: 3.0, fog: '#d4e4f0', fogNear: 60, fogFar: 520,
    skyTop: '#3a7cc2', skyHor: '#dceef6', sunDisc: '#fff3d0', sunSize: 0.004, sat: 1.16, gain: '#fff4e6', waterDeep: '#2c6c8c', waterShal: '#5aaec4',
    glint: '#ffe2a8', vig: 0.18, shadowExt: 20 },
  soreEmas: { az: 82, el: 14, sky: '#f2c9a0', ground: '#4a4238', hemi: 1.0, sun: '#ffb060', sunI: 2.5, fog: '#e8b490', fogNear: 55, fogFar: 480,
    skyTop: '#4a5a9e', skyHor: '#ff9a4e', sunDisc: '#ffd9a0', sunSize: 0.007, sat: 1.2, gain: '#ffe8d0', waterDeep: '#2c5c7c', waterShal: '#5a9ec4',
    glint: '#ffb060', vig: 0.24, shadowExt: 20 },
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

// ---------- kamera DIAM per shot, cut antar beat (rev4) ----------
const CAMS = [
  [0,    [0, 1.78, 8.1],    [-0.05, 1.52, 2.2], 44],   // A hook close Jaka + layangan biru besar
  [143,  [0.35, 1.85, 9.4], [0.35, 1.5, 1.9], 45],     // B teman datang, merah naik+sobek
  [299,  [0.15, 1.72, 8.2], [0.15, 1.5, 2.2], 44],     // C teman tertawa
  [389,  [0, 1.8, 8.6],     [0, 1.42, 2.2], 44],       // D rangka bambu + ikat sudut
  [567,  [0, 2.05, 10.8],   [0, 1.85, 1.5], 46],       // E lari 1, muter, turun
  [813,  [0, 1.8, 8.6],     [0, 1.42, 2.2], 44],       // F ikat ekor kain
  [902,  [0.1, 2.25, 10.4], [0.2, 2.35, 1.4], 46],     // G lari 2 naik lurus, teman wow
  [1074, [0.1, 2.3, 10.6],  [0.15, 2.4, 1.5], 46],     // H mekanisme
  [1523, [0.2, 1.95, 9.6],  [0.2, 1.95, 1.8], 45],     // I lentur vs kertas sobek
  [1720, [0, 2.3, 10.8],    [0.1, 2.45, 1.3], 46],     // J sore emas payoff + end card
];
export const camAt = (f) => {
  let c = CAMS[0];
  for (const k of CAMS) if (f >= k[0]) c = k;
  return { pos: c[1], look: c[2], fov: c[3], roll: 0, shadowAt: [0, 1.0, 0] };
};
export const dofAt = () => ({ focus: 6.4, cinf: 2.6, near: 1 });

// ---------- posisi aktor (kunci per beat) ----------
const jakaX = (f) => seg(f, [
  [567, 700, -2.25, 0.55], [760, 813, 0.55, -0.85], [902, 1010, -2.0, -0.2], [1074, 1140, -0.2, -0.85],
], -0.85);
const temanX = (f) => seg(f, [[143, 215, 3.3, 1.12]], 3.3);
const moving = (f, a, b) => f >= a && f < b;
const walkOpts = (f, x, segs, amp = 1.15) => {
  for (const [a, b, x0] of segs) if (moving(f, a, b)) {
    const fade = Math.min(ramp(f, a, a + 14), 1 - ramp(f, b - 14, b));
    return { walk: q((((x - x0) / 0.35) % 1 + 1) % 1), walkAmp: q(amp * Math.max(0.15, fade), 2),
             bob: q((0.5 + 0.5 * Math.cos(4 * Math.PI * (x - x0) / 0.35)) * 0.09 * fade) };
  }
  return { walk: null, walkAmp: 1, bob: q(Math.sin(f * 0.07) * 0.006) };
};

// ---------- layangan biru (prop utama, besar sejak hook) ----------
const kiteBlueAt = (f) => {
  const x = seg(f, [[567, 700, 0.55, 1.7], [725, 813, 1.7, 0.35], [902, 1040, 0.35, 1.75], [1720, 1850, 1.75, 1.55]], 0.55);
  const y = seg(f, [[567, 660, 1.5, 3.3], [725, 813, 3.3, 1.45], [902, 1040, 1.45, 4.2], [1720, 1850, 4.2, 4.55]], 1.5);
  const spin = f >= 643 && f < 760 ? Math.sin((f - 643) * 0.11) * 0.85 * ramp(f, 643, 675) * (1 - ramp(f, 725, 760)) : 0;
  const sway = (f >= 1040) ? Math.sin(f * 0.045) * 0.10 : Math.sin(f * 0.06) * 0.05;
  const flex = f >= 1523 && f < 1720 ? Math.sin((f - 1523) * 0.09) * 0.16 : Math.sin(f * 0.05) * 0.04;
  const groundTilt = (f >= 389 && f < 567) || (f >= 813 && f < 902) ? -0.42 : -0.08;
  return { x: q(x), y: q(y + (f >= 1040 ? Math.sin(f * 0.07) * 0.09 : 0)), z: 1.85,
           rz: q(spin + sway), rx: groundTilt, flex: q(flex) };
};
const kiteRedAt = (f) => {
  const x = f < 217 ? temanX(f) + 0.62 : seg(f, [[217, 258, 1.74, 2.1], [258, 292, 2.1, 1.85]], 1.74);
  const y = seg(f, [[217, 258, 1.35, 2.95], [258, 292, 2.95, 0.72]], 1.35);
  const rz = seg(f, [[217, 258, 0.1, -0.25], [258, 292, -0.25, 1.15]], 0.1);
  return { x: q(x), y: q(y), z: 1.7, rz: q(rz), torn: f >= 278 ? 1 : 0,
           visible: f >= 130 ? 1 : 0 };
};

export const worldAt = (f) => {
  const kb = kiteBlueAt(f), kr = kiteRedAt(f);
  const jx = jakaX(f);
  const flying = (f >= 600 && f < 760) || f >= 940;
  return {
    kb, kr,
    tail: seg(f, [[813, 885, 0, 1]], 0),                       // ekor kain muncul saat diikat
    wind: f < 65 ? 0.35 : 1,                                   // angin kencang sejak kalimat 2
    arrows: (f >= 1161 && f < 1523) ? ramp(f, 1161, 1200) * (1 - ramp(f, 1480, 1523)) : 0,
    string: { from: [q(jx + 0.52), 1.32, 2.45], to: [kb.x, q(kb.y - 0.72), kb.z], sag: flying ? 0.12 : 0.4 },
    endcard: ramp(f, 1960, 2050),
  };
};

const blinkAt = (f, seed) => { const per = 42 + (seed * 17) % 31, ph = (f + seed * 13) % per; return ph < 2 ? 0.5 : ph < 4 ? 1 : 0; };

export const actorsAt = (f, T) => {
  const out = [];
  // ---- JAKA (sheet terkunci: bean merah, tali silang kuning) ----
  const jx = jakaX(f);
  const jw = walkOpts(f, jx, [[567, 700, -2.25], [760, 813, 0.55], [902, 1010, -2.0], [1074, 1140, -0.2]], 1.3);
  let jo = { expr: 'wow', blink: blinkAt(f, 3), look: 0.7, L: 'hang', R: 'point', ...jw };
  if (jw.walk != null && (moving(f, 567, 700) || moving(f, 902, 1010))) jo = { ...jo, expr: 'happy', L: 'hang', R: 'hang' };
  else if (f >= 65 && f < 143) jo = { ...jo, expr: 'smile', look: 0.8, R: 'palm' };              // angin kencang
  else if (f >= 143 && f < 299) jo = { ...jo, expr: 'think', look: 0.9, R: 'think' };            // lihat merah sobek
  else if (f >= 299 && f < 389) jo = { ...jo, expr: 'think', look: 0.7, L: 'hang', R: 'hang' }; // ditertawakan, diam
  else if (f >= 389 && f < 567) jo = { ...jo, expr: 'smile', look: 0.6, L: 'hold', R: 'point' };// rangka + ikat sudut
  else if (f >= 643 && f < 725) jo = { ...jo, expr: 'wow', look: 0.8, R: 'up' };                 // muter-muter!
  else if (f >= 725 && f < 813) jo = { ...jo, expr: 'think', look: 0.7, L: 'hold', R: 'hold' };  // tarik turun
  else if (f >= 813 && f < 902) jo = { ...jo, expr: 'smile', look: 0.5, L: 'hold', R: 'point' };// ikat ekor
  else if (f >= 1010 && f < 1074) jo = { ...jo, expr: 'happy', look: 0.8, L: 'up', R: 'up' };   // naik lurus!
  else if (f >= 1074 && f < 1523) jo = { ...jo, expr: 'smile', look: 0.7, R: 'point' };          // mekanisme
  else if (f >= 1523 && f < 1720) jo = { ...jo, expr: 'smile', look: 0.6, R: 'palm' };           // lentur
  else if (f >= 1720 && f < 1960) jo = { ...jo, expr: 'happy', look: 0.7, L: 'up', R: 'up' };    // paling tinggi
  else if (f >= 1960) jo = { ...jo, expr: 'smile', look: 0, R: 'wave', wv: q(f * 0.35, 1) };     // end card
  out.push({ key: 'jaka' + JSON.stringify(jo), draw: (p) => T.jakaFront(p, jo), x: q(jx), y: 0.08, z: 2.65, s: 1.15, ground: 0.08 });

  // ---- TEMAN (teal, topi oranye — satu bentukan) ----
  const fx = temanX(f);
  const fw = walkOpts(f, fx, [[143, 215, 3.3]], 1.05);
  let fo = { expr: 'happy', blink: blinkAt(f, 7), look: -0.6, L: 'hang', R: 'palm', ...fw,
    body: '#1f8a8c', bodyDark: '#146264', cap: '#e07a2e', capDark: '#a8541c', arm: '#14484a' };
  if (f < 143) fo = { ...fo, expr: 'happy', R: 'wave', wv: q(f * 0.3, 1) };
  else if (fw.walk != null) fo = { ...fo, expr: 'happy', L: 'hang', R: 'hang' };
  else if (f >= 217 && f < 299) fo = { ...fo, expr: 'wow', look: 0.5, R: 'up' };                 // merah jatuh sobek
  else if (f >= 299 && f < 389) fo = { ...fo, expr: 'laugh', look: -0.8, R: 'point',
    tilt: q(Math.sin(f * 0.45) * 4, 1), bob: q(Math.abs(Math.sin(f * 0.45)) * 0.03) };           // tertawa
  else if (f >= 389 && f < 902) fo = { ...fo, expr: 'think', look: -0.7, R: 'think' };           // memperhatikan
  else if (f >= 902 && f < 1074) fo = { ...fo, expr: 'wow', look: 0.6, L: 'up', R: 'up' };       // mulut terbuka lebar
  else if (f >= 1074 && f < 1720) fo = { ...fo, expr: 'wow', look: 0.5, R: 'think' };            // mekanisme
  else if (f >= 1720) fo = { ...fo, expr: 'laugh', look: -0.5, L: 'up', R: 'up',
    bob: q(Math.abs(Math.sin(f * 0.4)) * 0.04) };                                                // ajari aku!
  out.push({ key: 'friend' + JSON.stringify(fo), draw: (p) => T.beanFront(p, fo), x: q(fx), y: 0.08, z: 2.6, s: 1.08, ground: 0.08 });
  return out;
};

export const fxAt = (f, T) => {
  const out = [];
  const FX = (kind, pos, s, opts = {}) => out.push({ key: kind + JSON.stringify(opts), draw: (p) => T.fxCard(p, kind, opts), x: pos[0], y: pos[1], z: pos[2], s, blob: false, shadow: false, order: 5 });
  const tag = (a, b, text, pos, s = 1.0) => {
    if (f >= a && f < b) FX('tag', pos, s, { text, t: q(ramp(f, a, a + 22) * (1 - ramp(f, b - 26, b))) });
  };
  tag(10, 140, 'kantong plastik!', [0.3, 2.45, 2.0], 1.05);
  tag(400, 479, 'rangka bambu', [0.3, 2.4, 2.0], 1.05);
  tag(490, 567, 'ikat empat sudut', [0.3, 2.4, 2.0], 1.05);
  tag(825, 902, 'ekor kain panjang', [0.3, 2.4, 2.0], 1.05);
  tag(1175, 1260, 'lebar + ringan', [0.1, 3.75, 1.6], 1.05);
  tag(1275, 1335, 'angin mengangkat', [0.1, 3.75, 1.6], 1.05);
  tag(1350, 1426, 'ekor = seimbang', [0.1, 3.75, 1.6], 1.05);
  tag(1440, 1523, 'tali menahan', [0.1, 3.75, 1.6], 1.05);
  tag(1540, 1631, 'plastik lentur', [0.15, 3.25, 1.7], 1.05);
  tag(1645, 1720, 'kertas kaku = sobek', [0.15, 3.25, 1.7], 1.0);
  tag(1740, 1900, 'paling tinggi!', [0.05, 4.0, 1.5], 1.1);
  return out;
};
