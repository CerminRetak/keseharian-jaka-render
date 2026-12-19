import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.08, 1500);
const rx = (a) => a * Math.PI / 180;

// ---------- materials ----------
const grad = (() => { const d = new Uint8Array([90, 90, 90, 255, 255, 255, 255, 255]); const t = new THREE.DataTexture(d, 2, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#3f6b36' }), pine: toon({ color: '#5c8a3c' }), bush: toon({ color: '#6c9a42' }),
  hill: toon({ color: '#7aa64c' }), hillFar: toon({ color: '#86ad60' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
  iron: toon({ color: '#5c5a57' }), bronze: toon({ color: '#b08a4a' }), wood: toon({ color: '#7a5434' }), door: toon({ color: '#5a3a24' }),
  window: toon({ color: '#2b2430' }), red: toon({ color: '#b8282b' }),
};
M.banner = new THREE.MeshToonMaterial({ gradientMap: grad, map: P.tex(P.banner()), alphaTest: 0.5, side: THREE.DoubleSide });
// helmet
const helmetIn = P.tex(P.helmetInside()); helmetIn.wrapS = helmetIn.wrapT = THREE.ClampToEdgeWrapping;
M.helmIn = new THREE.MeshToonMaterial({ gradientMap: grad, map: helmetIn, side: THREE.BackSide });
M.helmOut = toon({ color: '#8f8a7e' });

// ---------- ink / normal-depth contract ----------
const NOINK = 'noink'; // userData flag: never outlined (cards, fx, water handled specially)
const ndMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vN; varying float vD; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vN; varying float vD; void main(){ vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; gl_FragColor = vec4(n*.5+.5, vD); }`,
  side: THREE.DoubleSide,
});
const cardNd = (map) => new THREE.ShaderMaterial({
  uniforms: { map: { value: map } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vD; void main(){ if(texture2D(map,vUv).a<.5) discard; gl_FragColor=vec4(0.,0.,0.,vD); }`,
  side: THREE.DoubleSide,
});
const waterNd = new THREE.ShaderMaterial({
  vertexShader: `varying float vD; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(.5,1.,.5,vD); }`,
});

// ---------- helpers ----------
const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene, opts = {}) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = opts.cast ?? true; m.receiveShadow = true; parent.add(m); return m;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const uvScale = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); return geo; };
/** box with world-scaled UVs per face (texel density 1 tile per `t` metres) */
const tbox = (w, h, d, t = 2) => {
  const g = box(w, h, d), uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / t, uv.getY(i) * dims[f][1] / t); }
  return g;
};

// ---------- sky ----------
const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunSize: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol; uniform float sunSize; varying vec3 vP;
    void main(){ float h = clamp(vP.y,0.,1.); vec3 c = mix(hor, top, pow(h, .4)); if(vP.y<0.) c = hor;
      float s = dot(normalize(vP), normalize(sunDir)); c += sunCol * (smoothstep(1.-sunSize, 1.-sunSize*.6, s) + .35*pow(max(s,0.), 24.)*step(.001,sunSize));
      gl_FragColor = vec4(c,1.); }`,
}));
sky.userData.sky = true; scene.add(sky);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffffff', 2); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world: lapangan desa sore (layangan kantong plastik) ----------
// LOCK SOLID: objek berjarak jelas, anti-tembus. Kaki di dek y=0.08.
const DECK = 0;
const world = new THREE.Group(); scene.add(world);
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#2f6f8f') }, shal: { value: new THREE.Color('#5fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
const metal = toon({ color: '#c8ccd4' }), metalDark = toon({ color: '#6a7078' }),
  terra = toon({ color: '#b85c38' }), terraDark = toon({ color: '#8f4226' }),
  leafM = toon({ color: '#3f8a34' }), leafL = toon({ color: '#5aa843' }), stemM = toon({ color: '#4a6a2e' }),
  white = toon({ color: '#f2eee4' }), bamboo = toon({ color: '#d8b878' }),
  blueGlass = toon({ color: '#7ec8e8', emissive: '#2c6c9c', emissiveIntensity: 0.35 });
const beamBetween = (a, b, t, mat, parent = world) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), len = d.length();
  const m = add(box(t, t, len), mat, 0, 0, 0, parent);
  m.position.copy(A).addScaledVector(d, 0.5); m.lookAt(B); return m;
};
const textPlane = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
  const tex = P.tex(c); tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  mesh.userData.ndSkip = false;
  return { mesh, canvas: c, tex, redraw: () => { draw(c.getContext('2d'), c.width, c.height); tex.needsUpdate = true; } };
};
// tanah rumput lapangan + dek paving tempat kaki berpijak (top y=0.08)
const ground = add(new THREE.PlaneGeometry(340, 340), M.grass, 0, -0.04, -6, world, { cast: false }); ground.rotation.x = -Math.PI / 2;
add(tbox(16, 0.12, 12, 1.6), M.stone, 0, 0.02, 1.6, world);
add(tbox(11, 0.1, 2.2, 1.2), M.dirt, 0, 0.03, -2.2, world);              // jalur tanah belakang
for (let i = 0; i < 7; i++) {
  const st = add(new THREE.CylinderGeometry(0.42, 0.48, 0.09, 9), M.stone, -3.6 + i * 1.2, 0.1, 5.3, world);
  st.rotation.y = i * 0.7;
}
// ---- LAYANGAN (diamond + rangka bambu + outline putih) ----
const diamondGeo = (w, h) => {
  const sh = new THREE.Shape();
  sh.moveTo(0, h / 2); sh.lineTo(w / 2, h * 0.08); sh.lineTo(0, -h / 2); sh.lineTo(-w / 2, h * 0.08); sh.closePath();
  return new THREE.ShapeGeometry(sh);
};
const halfDiamondGeo = (w, h, side) => {
  const sh = new THREE.Shape();
  sh.moveTo(0, h / 2); sh.lineTo(side * w / 2, h * 0.08); sh.lineTo(0, -h / 2); sh.closePath();
  return new THREE.ShapeGeometry(sh);
};
const makeKite = (w, h, colHex, hiHex) => {
  const g = new THREE.Group(); world.add(g);
  const border = add(diamondGeo(w * 1.09, h * 1.07), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), 0, 0, -0.015, g, { cast: false });
  const body = add(diamondGeo(w, h), new THREE.MeshToonMaterial({ gradientMap: grad, color: colHex, side: THREE.DoubleSide,
    emissive: colHex, emissiveIntensity: 0.18 }), 0, 0, 0, g);
  // kilau plastik: strip putih miring
  const hi = add(tbox(w * 0.16, h * 0.62, 0.012, 1), new THREE.MeshBasicMaterial({ color: hiHex, transparent: true, opacity: 0.55 }),
    -w * 0.18, h * 0.05, 0.012, g, { cast: false });
  hi.rotation.z = 0.5;
  // rangka bambu silang di depan plastik
  const v = add(new THREE.CylinderGeometry(0.022, 0.022, h * 0.98, 7), bamboo, 0, 0, 0.03, g);
  const hz = add(new THREE.CylinderGeometry(0.022, 0.022, w * 0.96, 7), bamboo, 0, h * 0.08, 0.03, g);
  hz.rotation.z = Math.PI / 2;
  for (const [tx, ty] of [[0, h / 2], [0, -h / 2], [-w / 2, h * 0.08], [w / 2, h * 0.08]])
    add(new THREE.SphereGeometry(0.045, 8, 6), toon({ color: '#8a5a2e' }), tx, ty, 0.03, g, { cast: false });
  return { g, body, border, hi };
};
const kiteBlue = makeKite(1.25, 1.6, '#1e8fe8', '#cfeeff');
// pegangan kantong plastik di puncak layangan biru (ciri kantong bekas)
for (const sx of [-1, 1]) {
  const handle = add(new THREE.TorusGeometry(0.13, 0.028, 6, 14, Math.PI), toon({ color: '#57b6f2' }),
    sx * 0.22, 0.82, 0, kiteBlue.g, { cast: false });
  handle.rotation.z = sx * 0.25;
}
// ekor kain panjang: segmen pita warna-warni berantai di bawah layangan biru
const tailSegs = [];
const tailCols = ['#e84a6a', '#ffd94a', '#3fbf6a', '#ff8a3d', '#c28ae8', '#e84a6a', '#ffd94a', '#3fbf6a'];
for (let i = 0; i < 8; i++) {
  const segm = add(tbox(0.30, 0.15, 0.02, 1), toon({ color: tailCols[i] }), 0, -0.95 - i * 0.24, -0.02, kiteBlue.g, { cast: false });
  tailSegs.push(segm);
}
const kiteRed = makeKite(1.05, 1.38, '#e83a2e', '#ffd9d0');
// belahan sobek layangan merah (muncul saat torn, badan utuh disembunyikan)
const redHalfL = add(halfDiamondGeo(1.05, 1.38, -1), new THREE.MeshToonMaterial({ gradientMap: grad, color: '#e83a2e', side: THREE.DoubleSide }), 0, 0, 0.005, kiteRed.g);
const redHalfR = add(halfDiamondGeo(1.05, 1.38, 1), new THREE.MeshToonMaterial({ gradientMap: grad, color: '#d92b20', side: THREE.DoubleSide }), 0, 0, 0.005, kiteRed.g);
redHalfL.visible = redHalfR.visible = false;
// tali layangan: dua segmen silinder (kendur di tengah)
const stringMat = new THREE.MeshBasicMaterial({ color: '#fff6e0' });
const stringSegs = [0, 1].map(() => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 5), stringMat);
  m.userData.ndSkip = true; world.add(m); return m;
});
const setBeam = (m, a, b) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.scale.set(1, Math.max(d.length(), 0.001), 1);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
};
// gulungan tali di tanah dekat Jaka
const spool = new THREE.Group(); spool.position.set(-2.5, 0.08, 3.4); world.add(spool);
add(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 12), toon({ color: '#a87a48' }), 0, 0.16, 0, spool).rotation.z = Math.PI / 2;
add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), toon({ color: '#7a5434' }), -0.17, 0.16, 0, spool).rotation.z = Math.PI / 2;
add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), toon({ color: '#7a5434' }), 0.17, 0.16, 0, spool).rotation.z = Math.PI / 2;
// ---- angin: garis hembusan + daun beterbangan ----
const streaks = [];
for (let i = 0; i < 14; i++) {
  const m = add(tbox(0.85, 0.035, 0.035, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5 }),
    0, -10, 0, world, { cast: false });
  m.userData.ndSkip = true; m.userData.seed = i * 1.37; streaks.push(m);
}
const leaves = [];
for (let i = 0; i < 10; i++) {
  const m = add(new THREE.SphereGeometry(0.09, 7, 5), i % 2 ? leafM : leafL, 0, -10, 0, world, { cast: false });
  m.scale.set(1.4, 0.35, 0.8); m.userData.seed = i * 2.11; leaves.push(m);
}
// ---- panah angin mekanisme (menekan ke atas layangan) ----
const arrows = [];
for (let i = 0; i < 3; i++) {
  const g = new THREE.Group(); world.add(g);
  const am = new THREE.MeshBasicMaterial({ color: '#ffd94a' });
  add(new THREE.CylinderGeometry(0.055, 0.055, 0.85, 8), am, 0, 0, 0, g, { cast: false });
  add(new THREE.ConeGeometry(0.17, 0.42, 10), am, 0, 0.62, 0, g, { cast: false });
  g.rotation.z = -0.5; g.userData.ndSkip = true; arrows.push(g);
}
// ---- rumah belakang kiri ----
const house = new THREE.Group(); house.position.set(-4.6, 0.08, -6.2); house.rotation.y = 0.22; world.add(house);
add(tbox(5.6, 3.1, 3.6, 1.6), M.plaster2, 0, 1.55, 0, house);
for (const rs of [-1, 1]) {
  const slab = add(tbox(6.3, 0.16, 2.6, 1.4), M.roof, 0, 3.85, rs * 1.02, house);
  slab.rotation.x = rs * 0.62;
}
add(tbox(6.3, 0.18, 0.3, 1), terraDark, 0, 4.62, 0, house);
add(tbox(1.0, 2.1, 0.14, 1), M.door, -1.2, 1.05, 1.84, house);
for (const wx of [0.9, 2.1]) {
  add(tbox(0.95, 1.05, 0.12, 1), blueGlass, wx, 1.85, 1.84, house);
  add(tbox(1.05, 0.1, 0.16, 1), M.wood, wx, 2.42, 1.84, house);
}
for (const px of [-2.5, 2.5]) add(tbox(0.16, 2.5, 0.16, 1), M.wood, px, 1.25, 2.6, house);
add(tbox(5.8, 0.14, 1.5, 1.2), M.roof, 0, 2.62, 2.35, house).rotation.x = 0.18;
// ---- warung kanan belakang ----
const warung = new THREE.Group(); warung.position.set(4.9, 0.08, -3.6); warung.rotation.y = -0.3; world.add(warung);
add(tbox(3.4, 2.4, 2.4, 1.6), M.plank, 0, 1.2, -0.9, warung);
add(tbox(4.0, 0.14, 3.2, 1.2), M.roof, 0, 2.75, -0.4, warung).rotation.x = 0.16;
add(tbox(3.2, 0.12, 1.1, 1), M.wood, 0, 0.95, 0.85, warung);
for (const sx of [-1.45, 1.45]) add(tbox(0.14, 0.95, 0.9, 1), M.wood, sx, 0.48, 0.85, warung);
const signTxt = textPlane(2.9, 0.62, (g, W, H) => {
  g.fillStyle = '#7a3a1e'; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.fillStyle = '#ffe9b8'; g.font = '900 120px DejaVu Sans, sans-serif';
  g.fillText('WARUNG BU TINI', W / 2, H / 2 + 44);
});
signTxt.redraw(); signTxt.mesh.position.set(0, 2.25, 0.34); warung.add(signTxt.mesh);
for (let i = 0; i < 4; i++)
  add(new THREE.CylinderGeometry(0.24, 0.19, 0.55, 10), toon({ color: ['#e8d27a', '#c23b2e', '#3f8a34', '#e07a2e'][i] }),
    -1.2 + i * 0.75, 1.3, 0.85, warung);
// ---- end card IKUTI ----
const endG = new THREE.Group(); endG.position.set(-1.05, 3.25, -2.4); world.add(endG);
const endTxt = textPlane(3.9, 2.2, (g, W, H) => {
  g.fillStyle = '#1e4a2e'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#ffd94a'; g.lineWidth = 14; g.strokeRect(18, 18, W - 36, H - 36);
  g.textAlign = 'center'; g.fillStyle = '#ffd94a'; g.font = '900 150px DejaVu Sans, sans-serif';
  g.fillText('IKUTI', W / 2, H * 0.44);
  g.fillStyle = '#ffffff'; g.font = '900 84px DejaVu Sans, sans-serif';
  g.fillText('Keseharian Jaka', W / 2, H * 0.68);
  g.font = 'bold 54px DejaVu Sans, sans-serif'; g.fillStyle = '#bfe8c8';
  g.fillText('besok kegiatan apa lagi?', W / 2, H * 0.86);
});
endTxt.redraw(); endG.add(endTxt.mesh);
add(tbox(4.05, 2.35, 0.09, 1), M.wood, 0, 0, -0.07, endG);
for (const sx of [-1.7, 1.7]) add(tbox(0.15, 1.6, 0.15, 1), M.wood, sx, -1.85, -0.1, endG);
endG.scale.setScalar(0.001);
// ---- lingkungan padat: pagar bambu, pohon pisang, semak, bunga, gunung, awan ----
for (let i = 0; i < 17; i++) {
  const x = -9.6 + i * 1.2;
  add(new THREE.CylinderGeometry(0.06, 0.06, 1.25, 7), toon({ color: '#c8a86a' }), x, 0.7, -4.6, world);
}
for (const ry of [0.45, 1.05]) {
  const rail = add(new THREE.CylinderGeometry(0.045, 0.045, 19.6, 7), toon({ color: '#b8945a' }), 0, ry, -4.6, world);
  rail.rotation.z = Math.PI / 2;
}
const bananaLeaves = [];
const banana = (x, z, s) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  add(new THREE.CylinderGeometry(0.16, 0.24, 2.9, 8), toon({ color: '#7aa85a' }), 0, 1.45, 0, g);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const lf = add(new THREE.SphereGeometry(1.15, 8, 6), i % 2 ? leafM : leafL,
      Math.cos(a) * 1.05, 3.15 - Math.abs(Math.sin(a)) * 0.25, Math.sin(a) * 1.05, g);
    lf.scale.set(1.5, 0.12, 0.42); lf.rotation.y = -a; lf.rotation.z = Math.cos(a) * 0.45;
    lf.userData.rz0 = lf.rotation.z; bananaLeaves.push(lf);
  }
};
banana(4.7, -1.7, 1.05); banana(-8.2, -3.4, 1.25); banana(8.6, -4.2, 1.4); banana(-7.4, 3.8, 1.0); banana(8.0, 4.6, 1.1);
for (const [x, z, s] of [[-6.4, 1.8, 0.9], [6.8, 0.6, 1.0], [-5.8, -3.6, 0.85], [6.2, -5.4, 0.95], [-3.4, 5.0, 0.7], [4.6, 5.2, 0.75]]) {
  const b = add(new THREE.SphereGeometry(s, 10, 8), M.bush, x, s * 0.55, z, world); b.scale.y = 0.65;
}
const flowerCols = ['#e86a9a', '#ffd94a', '#e86a4a', '#c28ae8'];
for (let i = 0; i < 26; i++) {
  const r = P.rng(200 + i), x = -7 + r() * 14, z = 4.4 + r() * 1.6;
  add(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 5), stemM, x, 0.28, z, world, { cast: false });
  add(new THREE.SphereGeometry(0.09, 8, 6), toon({ color: flowerCols[i % 4] }), x, 0.52, z, world, { cast: false });
}
const mountain = (x, z, r, h, mat) => {
  add(new THREE.ConeGeometry(r, h, 9), mat, x, h / 2 - 0.05, z, world);
  add(new THREE.ConeGeometry(r * 0.3, h * 0.26, 9), M.snow, x, h - h * 0.13 - 0.05, z, world);
};
mountain(-26, -46, 11, 16, M.mount); mountain(27, -48, 12, 18, M.mount); mountain(0, -60, 16, 20, M.mount);
for (const [x, z, r] of [[-42, -62, 30], [44, -66, 34], [0, -92, 46]]) {
  const h = add(new THREE.SphereGeometry(r, 18, 10), M.hillFar, x, -r * 0.55, z, world, { cast: false }); h.scale.y = 0.5;
}
const nearClouds = [];
for (const [x, y, z, s] of [[-16, 22, -44, 2.2], [14, 24, -50, 2.7], [-4, 27, -58, 3.2], [24, 21, -36, 1.9]]) {
  const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
  const cm = new THREE.MeshBasicMaterial({ color: '#eef4fb', fog: false, transparent: true, opacity: 0.88 });
  for (const [dx, dy, r] of [[0, 0, 1.6], [-1.7, -0.25, 1.15], [1.7, -0.2, 1.25], [0.6, 0.55, 1.05]]) {
    const puff = add(new THREE.SphereGeometry(r, 14, 10), cm, dx, dy, 0, g, { cast: false }); puff.scale.y = 0.55;
  }
  g.scale.setScalar(s); g.userData.x0 = x; nearClouds.push(g);
}
const clouds = [];
{ const r = P.rng(90);
  for (let i = 0; i < 12; i++) {
    const c = document.createElement('canvas'); c.width = 600; c.height = 400; const pen = new T.Pen(c.getContext('2d')); pen.ol = 0;
    pen.g.translate(300, 200); pen.g.scale(1.4, 1.2); pen.g.translate(-300, -200); T.fxCloud(pen, i + 1);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.667), new THREE.MeshBasicMaterial({ map: P.tex(c), transparent: true, fog: false, depthWrite: false }));
    const a = r() * Math.PI * 2, d = 650 + r() * 250; m.position.set(Math.cos(a) * d, 120 + r() * 160, Math.sin(a) * d); m.scale.setScalar(160 + r() * 140);
    m.userData.ndSkip = true; m.renderOrder = -1; scene.add(m); clouds.push(m);
  } }
// ---------- cards ----------
const CW = 1200, CH = 2000, CM = 2.25; // canvas px, card height in metres (design 600x1000 -> 2.25 m)
const cardGeo = new THREE.PlaneGeometry(CM * 0.6, CM); cardGeo.translate(0, CM / 2 - CM * 0.025, 0);
const blobTex = P.tex(P.radial('20,14,30', 0.6));
class Card {
  constructor(scale = 1) {
    [this.c, this.g] = (() => { const c = document.createElement('canvas'); c.width = CW; c.height = CH; return [c, c.getContext('2d')]; })();
    this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4;
    this.mat = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.02, side: THREE.DoubleSide, fog: true });
    this.mesh = new THREE.Mesh(cardGeo, this.mat); this.mesh.userData.nd = cardNd(this.t); this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.t, alphaTest: 0.5 });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, fog: true }));
    this.blob.rotation.x = -Math.PI / 2; this.blob.userData.ndSkip = true; this.blob.renderOrder = 1;
    scene.add(this.mesh); scene.add(this.blob); this.key = ''; this.mesh.visible = this.blob.visible = false;
  }
  draw(key, fn, sticker = false) {
    if (key === this.key) return; this.key = key;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.setTransform(CW / 600, 0, 0, CH / 1000, 0, 0);
    const p = new T.Pen(g); fn(p); this.t.needsUpdate = true;
    if (sticker) {
      // ricksclips house style: thick white "sticker" halo around the character silhouette,
      // stamped in 8 directions behind the drawing so the character always pops off the background
      const sil = document.createElement('canvas'); sil.width = CW; sil.height = CH;
      const sg = sil.getContext('2d'); sg.drawImage(this.c, 0, 0);
      sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#ffffff'; sg.fillRect(0, 0, CW, CH);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over';
      const d = 24; // canvas px (~12 design units)
      for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]]) g.drawImage(sil, dx, dy);
      g.restore();
      this.t.needsUpdate = true;
    }
  }
}
const cards = []; const getCard = (i) => cards[i] || (cards[i] = new Card());

// ---------- render targets & post ----------
const rtColor = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtNd = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const rtInk = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsGeo = new THREE.PlaneGeometry(2, 2);
const fs = (mat) => { const s = new THREE.Scene(); s.add(new THREE.Mesh(fsGeo, mat)); return s; };
const inkU = { col: { value: rtColor.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, px: { value: 1.6 }, fogCol: { value: new THREE.Color() },
  sat: { value: 1.08 }, lift: { value: new THREE.Color(0, 0, 0) }, gain: { value: new THREE.Color(1, 1, 1) }, vig: { value: 0.22 }, flash: { value: 0 } };
const inkScene = fs(new THREE.ShaderMaterial({ uniforms: inkU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D col, nd; uniform vec2 res; uniform float px, sat, vig, flash; uniform vec3 fogCol, lift, gain; varying vec2 vUv;
  float edgeAt(vec2 uv, float r){
    vec4 c = texture2D(nd, uv); if (dot(c.rgb,c.rgb) < .01) return 0.; float d = c.a; vec3 n = c.rgb*2.-1.;
    float e = 0.; float rr = r * clamp(7./d, .62, 1.25);
    for (int i=0;i<16;i++){ float a = float(i)*.785398 + (i>7 ? .39 : 0.); float k = i>7 ? .5 : 1.;
      vec2 o = vec2(cos(a), sin(a))*rr*k/res; vec4 s = texture2D(nd, uv+o);
      float ds = s.a; bool card = dot(s.rgb,s.rgb) < .01;
      if (card && ds > 0.) continue;            // character cards: never outlined by the world ink
      if (card) ds = 1e4;                        // sky
      vec3 ns = s.rgb*2.-1.;
      e = max(e, smoothstep(.006, .02, (ds - d)/d));                           // depth jump, near side only
      if (!card && abs(ds-d)/d < .06) e = max(e, smoothstep(.88, .72, dot(n, ns)) * .9); // crease
    }
    return e * (1. - smoothstep(100., 400., d)*.85);
  }
  void main(){
    vec3 c = texture2D(col, vUv).rgb;
    float e = edgeAt(vUv, px);
    c = mix(c, vec3(.012,.01,.014), e);
    if (flash < -0.5) c = vec3(e);
    float l = dot(c, vec3(.299,.587,.114)); c = mix(vec3(l), c, sat);
    c = c*gain + lift;
    vec2 q = vUv-.5; c *= 1. - vig*dot(q*vec2(1.,.75), q*vec2(1.,.75))*2.2;
    c = mix(c, vec3(1.), flash);
    gl_FragColor = vec4(c,1.); }` }));
const dofU = { src: { value: rtInk.texture }, nd: { value: rtNd.texture }, res: { value: new THREE.Vector2(W, H) }, focus: { value: 5 }, cinf: { value: 0 }, near: { value: 1 } };
const dofScene = fs(new THREE.ShaderMaterial({ uniforms: dofU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `uniform sampler2D src, nd; uniform vec2 res; uniform float focus, cinf, near; varying vec2 vUv;
  float coc(vec2 uv){ float d = texture2D(nd, uv).a; if (d <= 0.) d = 2000.; float k = 1. - focus/d; return k > 0. ? cinf*k : min(-k*cinf*near, cinf*1.4); }
  void main(){
    float c0 = coc(vUv);
    if (cinf < .5 || c0 < .6) { gl_FragColor = linearToOutputTexel(vec4(texture2D(src, vUv).rgb, 1.)); return; }
    vec3 acc = vec3(0.); float wsum = 0.;
    for (int i=0;i<48;i++){ float fi = float(i); float r = sqrt((fi+.5)/48.); float a = fi*2.39996;
      vec2 o = vec2(cos(a), sin(a))*r*c0/res; float cs = coc(vUv+o);
      float w = smoothstep(r*c0-1.5, r*c0+.5, cs + .5);
      acc += texture2D(src, vUv+o).rgb*w; wsum += w; }
    gl_FragColor = linearToOutputTexel(vec4(acc/max(wsum,1e-3), 1.)); }` }));
// final copy with sRGB handled by the renderer output (we render to screen with linear->sRGB in the shader chunk)
dofScene.children[0].material.toneMapped = false;

const tmpV = new THREE.Vector3();
function applyLight(L, f) {
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI;
  scene.fog.color.set(L.fog); scene.fog.near = L.fogNear; scene.fog.far = L.fogFar;
  skyU.top.value.set(L.skyTop); skyU.hor.value.set(L.skyHor); skyU.sunCol.value.set(L.sunDisc || '#000'); skyU.sunSize.value = L.sunSize || 0;
  inkU.sat.value = L.sat; inkU.gain.value.set(L.gain || '#ffffff'); inkU.lift.value.set(L.lift || '#000000');
  waterU.deep.value.set(L.waterDeep); waterU.shal.value.set(L.waterShal); waterU.glint.value.set(L.glint);
}
function placeSun(L, focus) {
  // sun direction from azimuth/elevation in world space
  const az = rx(L.az), el = rx(L.el); tmpV.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  skyU.sunDir.value.copy(tmpV);
  sun.position.copy(focus).addScaledVector(tmpV, 80); sun.target.position.copy(focus);
  const ext = L.shadowExt || 30, sc = sun.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
}

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
function worldState(S, f) {
  const W = worldAt(f);
  // layangan biru: posisi/putaran/lentur dari story
  kiteBlue.g.position.set(W.kb.x, W.kb.y, W.kb.z);
  kiteBlue.g.rotation.set(W.kb.rx, W.kb.flex * 1.4, W.kb.rz);
  kiteBlue.g.scale.set(1 + W.kb.flex * 0.5, 1, 1);
  // ekor kain: segmen muncul berurutan saat diikat, lalu bergelombang
  tailSegs.forEach((m, i) => {
    const on = clamp(W.tail * 8 - i);
    m.scale.setScalar(Math.max(0.001, on));
    m.position.x = Math.sin(f * 0.09 - i * 0.85) * 0.13 * (0.4 + i / 8);
    m.rotation.z = Math.sin(f * 0.09 - i * 0.85 + 0.6) * 0.45;
  });
  // layangan merah: naik, jatuh, sobek jadi dua belahan
  kiteRed.g.visible = !!W.kr.visible;
  kiteRed.g.position.set(W.kr.x, W.kr.y, W.kr.z);
  kiteRed.g.rotation.set(-0.06, 0, W.kr.rz);
  kiteRed.body.visible = kiteRed.border.visible = kiteRed.hi.visible = !W.kr.torn;
  redHalfL.visible = redHalfR.visible = !!W.kr.torn;
  if (W.kr.torn) {
    redHalfL.rotation.z = 0.35; redHalfL.position.x = -0.09;
    redHalfR.rotation.z = -0.5; redHalfR.position.x = 0.11; redHalfR.position.y = -0.07;
  }
  // tali dari tangan Jaka ke layangan biru (kendur di tengah)
  const { from, to, sag } = W.string;
  const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - sag, (from[2] + to[2]) / 2];
  setBeam(stringSegs[0], from, mid);
  setBeam(stringSegs[1], mid, to);
  // angin: garis hembusan + daun beterbangan ke kanan
  streaks.forEach((m, i) => {
    const sp = 0.055 * W.wind, ph = ((f * sp + m.userData.seed) % 1 + 1) % 1;
    m.position.set(-5.5 + ph * 11, 0.7 + (i % 5) * 0.62 + Math.sin(f * 0.08 + i) * 0.08, 0.4 + (i % 4) * 0.85);
    m.material.opacity = 0.42 * W.wind * Math.sin(Math.PI * ph);
  });
  leaves.forEach((m, i) => {
    const ph = ((f * 0.011 * W.wind + m.userData.seed) % 1 + 1) % 1;
    m.position.set(-5 + ph * 10.5, 0.5 + (i % 4) * 0.55 + Math.sin(f * 0.11 + i * 2) * 0.22, 1.0 + (i % 3) * 1.1);
    m.rotation.set(f * 0.06 + i, f * 0.045, 0);
  });
  // daun pisang melambai kena angin
  bananaLeaves.forEach((lf, i) => { lf.rotation.z = lf.userData.rz0 + Math.sin(f * 0.07 + i * 1.3) * 0.05 * W.wind; });
  // panah angin mekanisme: menekan naik ke layangan biru
  arrows.forEach((g, i) => {
    const ph = ((f * 0.02 + i / 3) % 1 + 1) % 1;
    g.visible = W.arrows > 0.02;
    g.position.set(W.kb.x - 1.35 + ph * 0.75, W.kb.y - 1.5 + ph * 0.85, W.kb.z + 0.25);
    g.scale.setScalar(Math.max(0.001, W.arrows * (0.75 + ph * 0.45)));
  });
  endG.scale.setScalar(Math.max(0.001, W.endcard));
  endG.position.y = 3.25 + Math.sin(f * 0.04) * 0.03 * W.endcard;
  for (const [i, g] of nearClouds.entries()) g.position.x = g.userData.x0 + Math.sin(f * 0.0022 + i * 1.7) * 1.6;
}
function drawActors(list, cam) {
  cards.forEach((c) => { c.mesh.visible = c.blob.visible = false; });
  list.forEach((a, i) => {
    const c = getCard(i);
    c.draw(a.key, a.draw, a.sticker);
    c.mesh.visible = true; c.mesh.position.set(a.x, a.y, a.z);
    const s = a.s || 1; c.mesh.scale.set(s * (a.flip ? -1 : 1), s, s);
    c.mesh.rotation.set(0, Math.atan2(cam.position.x - a.x, cam.position.z - a.z) + (a.yaw || 0), a.roll || 0);
    c.mat.color.set(a.tint || '#ffffff'); c.mat.opacity = a.alpha ?? 1;
    c.mesh.castShadow = a.shadow !== false;
    c.mesh.renderOrder = a.order || 2;
    if (a.blob !== false && a.y < DECK + 0.5) { c.blob.visible = true; c.blob.position.set(a.x, (a.ground ?? DECK) + 0.02, a.z); c.blob.scale.set(0.95 * s, 0.6 * s, 1); }
  });
}


const swapForNd = (on) => {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (on) {
      o.userData.mat0 = o.material;
      if (o.userData.ndSkip) { o.userData.vis0 = o.visible; o.visible = false; return; }
      if (o === sky || o.userData.sky) { o.userData.vis0 = o.visible; o.visible = false; return; }
      o.material = o.userData.nd || ndMat;
    } else {
      o.material = o.userData.mat0; if (o.userData.vis0 !== undefined) { o.visible = o.userData.vis0; delete o.userData.vis0; }
    }
  });
};

window.renderFrame = (fIn) => {
  const f = Math.min(TOTAL - 1, fIn);
  const S = shotAt(f), L = lightFor(S, f), C = camAt(f);
  applyLight(L, f);
  camera.position.set(...C.pos); camera.up.set(0, 1, 0); camera.lookAt(...C.look); camera.rotateZ(rx(C.roll || 0));
  camera.fov = C.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  worldState(S, f);
  placeSun(L, new THREE.Vector3(...(C.shadowAt || C.look)));
  drawActors([...actorsAt(f, T), ...fxAt(f, T)], camera);
  sky.position.copy(camera.position);
  for (const c of clouds) c.quaternion.copy(camera.quaternion);
  renderer.setRenderTarget(rtColor); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
  const fog = scene.fog; scene.fog = null; const sm = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false;
  swapForNd(true); renderer.setRenderTarget(rtNd); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); swapForNd(false);
  scene.fog = fog; renderer.shadowMap.enabled = sm; renderer.shadowMap.autoUpdate = true;
  if (window.DEBUG_ND) { const dm = new THREE.MeshBasicMaterial({ map: rtNd.texture }); const ds = fs(dm); renderer.setRenderTarget(null); renderer.render(ds, fsCam); return true; }
  const D = dofAt(f);
  inkU.px.value = 2.0; inkU.flash.value = window.DEBUG_E ? -1 : (C.flash || 0); inkU.vig.value = L.vig ?? 0.22;
  renderer.setRenderTarget(rtInk); renderer.render(inkScene, fsCam);
  dofU.focus.value = D.focus; dofU.cinf.value = D.cinf; dofU.near.value = D.near ?? 1;
  renderer.setRenderTarget(null); renderer.render(dofScene, fsCam);
  return true;
};
window.TOTAL = TOTAL;
window.ready = true;
