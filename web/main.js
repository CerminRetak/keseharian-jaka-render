import * as THREE from './lib/three.module.js';
import * as T from './toon.js';
import * as P from './paint.js';
import { SHOTS, TOTAL, shotAt, camAt, dofAt, LIGHTS, lightFor, actorsAt, worldAt, fxAt } from './story.js';

const W = 540, H = 960;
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
const grad = (() => { const d = new Uint8Array([70,70,70,255, 140,140,140,255, 205,205,205,255, 255,255,255,255]); const t = new THREE.DataTexture(d, 4, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap: grad, ...opts });
const texM = (c, rx_ = 1, ry_ = 1, color = '#ffffff') => toon({ map: P.tex(c, rx_, ry_), color });
const M = {
  plank: texM(P.planks(1), 1, 6), beam: texM(P.beam(2), 1, 2), beamDark: texM(P.beam(3, [28, 36, 30]), 1, 2),
  rot: texM(P.rotten(4), 1, 1), rotB: texM(P.rotten(14), 1, 1),
  stone: texM(P.stone(4), 1, 1), stoneMoss: texM(P.mossy(P.stone(4), 5, 1.2), 1, 1),
  grass: texM(P.grass(6), 40, 40), dirt: texM(P.dirt(7), 6, 30), plaster: texM(P.plaster(8), 1, 1), plaster2: texM(P.plaster(18, 28), 1, 1),
  roof: texM(P.roof(9), 2, 2), marble: texM(P.marble(10), 1, 1), marbleTop: toon({ color: '#ece2cf' }),
  trunk: toon({ color: '#6a4a32' }), cypress: toon({ color: '#2f9e44' }), pine: toon({ color: '#51cf66' }), bush: toon({ color: '#69db7c' }),
  hill: toon({ color: '#7ed957' }), hillFar: toon({ color: '#9be15d' }), mount: toon({ color: '#8fa7b8' }), snow: toon({ color: '#f4f6fa' }),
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
sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 2;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog('#ffffff', 40, 600);

// ---------- world: kebun rumah Jaka (pot cabai + botol terbalik) ----------
// LOCK SOLID: semua objek berjarak jelas, tidak saling menembus. Kaki di dek y=0.08.
const DECK = 0;
const world = new THREE.Group(); scene.add(world);
const waterU = { t: { value: 0 }, deep: { value: new THREE.Color('#2f6f8f') }, shal: { value: new THREE.Color('#5fa8bf') }, glint: { value: new THREE.Color('#e9f6ff') } };
const metal = toon({ color: '#c8ccd4' }), metalDark = toon({ color: '#6a7078' }),
  terra = toon({ color: '#b85c38' }), terraDark = toon({ color: '#8f4226' }),
  soilM = toon({ color: '#4a3421' }), soilWet = toon({ color: '#2e2013' }),
  leafM = toon({ color: '#3f8a34' }), leafL = toon({ color: '#5aa843' }), stemM = toon({ color: '#4a6a2e' }),
  chiliR = toon({ color: '#d92b20', emissive: '#7a0f08', emissiveIntensity: 0.35 }),
  chiliG = toon({ color: '#7ab648' }), white = toon({ color: '#f2eee4' }),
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
// tanah rumput + dek paving tempat kaki/pot berpijak (top y=0.08) + bedeng tanah
const ground = add(new THREE.PlaneGeometry(340, 340), M.grass, 0, -0.04, -6, world, { cast: false }); ground.rotation.x = -Math.PI / 2;
add(tbox(16, 0.12, 12, 1.6), M.stone, 0, 0.02, 1.6, world);
add(tbox(9, 0.16, 2.6, 1.2), M.dirt, -0.6, 0.04, -1.7, world);            // bedeng belakang pot
for (let i = 0; i < 7; i++) {                                              // batu pijakan depan
  const st = add(new THREE.CylinderGeometry(0.26, 0.3, 0.07, 9), M.stone, -3.6 + i * 1.2, 0.1, 5.1, world);
  st.rotation.y = i * 0.7;
}
// ---- tanaman cabai (batang + cabang + daun + cabai) ----
const chiliPlant = (parent, s, nLeaf, nChili) => {
  const g = new THREE.Group(); parent.add(g);
  const stem = add(new THREE.CylinderGeometry(0.03 * s, 0.045 * s, 0.85 * s, 7), stemM, 0, 0.42 * s, 0, g);
  const r = P.rng(40 + nLeaf);
  const leaves = [], chilies = [];
  for (let i = 0; i < nLeaf; i++) {
    const a = r() * Math.PI * 2, h = (0.3 + r() * 0.6) * s, rad = (0.1 + r() * 0.26) * s;
    const lf = add(new THREE.SphereGeometry(0.12 * s, 8, 6), i % 2 ? leafM : leafL,
      Math.cos(a) * rad, h, Math.sin(a) * rad, g);
    lf.scale.set(1.25, 0.38, 0.75); lf.rotation.y = -a; lf.rotation.z = 0.35;
    leaves.push(lf);
    beamBetween([0, h - 0.12 * s, 0], [Math.cos(a) * rad * 0.85, h - 0.02 * s, Math.sin(a) * rad * 0.85], 0.028 * s, stemM, g);
  }
  for (let i = 0; i < nChili; i++) {
    const a = (i / nChili) * Math.PI * 2 + 0.5, h = (0.35 + (i % 3) * 0.18) * s, rad = 0.26 * s;
    const ch = add(new THREE.ConeGeometry(0.035 * s, 0.16 * s, 8), chiliG.clone(),
      Math.cos(a) * rad, h, Math.sin(a) * rad, g);
    ch.rotation.x = Math.PI; ch.rotation.z = Math.cos(a) * 0.4;
    chilies.push(ch);
  }
  return { g, leaves, chilies };
};
const pot = (x, z, s) => {
  const g = new THREE.Group(); g.position.set(x, 0.08, z); world.add(g);
  add(new THREE.CylinderGeometry(0.27 * s, 0.2 * s, 0.4 * s, 14), terra, 0, 0.2 * s, 0, g);
  add(new THREE.CylinderGeometry(0.3 * s, 0.28 * s, 0.09 * s, 14), terraDark, 0, 0.43 * s, 0, g);
  add(new THREE.CylinderGeometry(0.26 * s, 0.26 * s, 0.05 * s, 14), soilM, 0, 0.47 * s, 0, g);
  return g;
};
// HERO pot cabai + BOTOL TERBALIK BESAR (prop utama, jelas sejak hook)
const heroPot = pot(-3.5, 0.1, 0.95);
const heroPlant = chiliPlant(heroPot, 0.78, 22, 9); heroPlant.g.position.set(-0.1, 0.45, 0);
const moistDisc = add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 14), soilWet, 0.1, 0.49, 0, heroPot, { cast: false });
moistDisc.scale.set(0.25, 1, 0.25);
const bottleG = new THREE.Group(); bottleG.position.set(0.15, 0.47, 0.08); bottleG.scale.setScalar(0.23); heroPot.add(bottleG);
const bottleMat = new THREE.MeshBasicMaterial({ color: '#cfeefc', transparent: true, opacity: 0.30 });
const bottleWaterMat = new THREE.MeshBasicMaterial({ color: '#1593d8' });
add(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 10), toon({ color: '#d92b20' }), 0, 0.02, 0, bottleG); // tutup merah di tanah
const neckB = add(new THREE.CylinderGeometry(0.085, 0.21, 0.3, 12), bottleMat, 0, 0.24, 0, bottleG, { cast: false });
const bottleBody = add(new THREE.CylinderGeometry(0.23, 0.23, 0.95, 14), bottleMat, 0, 0.86, 0, bottleG, { cast: false });
add(new THREE.SphereGeometry(0.23, 14, 8), bottleMat, 0, 1.34, 0, bottleG, { cast: false }).scale.y = 0.45;
for (const ry of [0.55, 0.85, 1.15]) {
  const ring = add(new THREE.TorusGeometry(0.235, 0.018, 6, 20), bottleMat, 0, ry, 0, bottleG, { cast: false });
  ring.rotation.x = Math.PI / 2;
}
const bottleWater = add(new THREE.CylinderGeometry(0.205, 0.205, 1, 12), bottleWaterMat, 0, 0.8, 0, bottleG, { cast: false });
const bottleHi = add(tbox(0.05, 0.85, 0.02, 1), toon({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.9 }), -0.13, 0.88, 0.19, bottleG, { cast: false });
// tetes air dari tutup botol ke tanah (muncul saat menetes)
const drops = [];
for (let i = 0; i < 5; i++) {
  const d = add(new THREE.SphereGeometry(0.02, 8, 8), bottleWaterMat, 0.15, 0.46, 0.08, heroPot, { cast: false });
  d.scale.y = 1.5; drops.push(d);
}
// akar bercahaya di muka pot saat mekanisme (garis menyebar, di depan pot, tidak menembus)
const rootG = new THREE.Group(); rootG.position.set(0, 0.28, 0.34); rootG.scale.setScalar(0.5); heroPot.add(rootG);
for (let i = 0; i < 7; i++) {
  const a = -0.9 + i * 0.3;
  beamBetween([0.3, 0.5, 0], [0.3 + Math.sin(a) * 0.55, 0.5 - Math.cos(a) * 0.5, 0], 0.03,
    toon({ color: '#ffd94a', emissive: '#c8901a', emissiveIntensity: 0.7 }), rootG);
}
rootG.scale.setScalar(0.001);
// pot tetangga (teman) — layu hari 5
const nbPot = pot(5.3, 0.55, 1.0);
const nbPlant = chiliPlant(nbPot, 0.68, 17, 6); nbPlant.g.position.set(0, 0.45, 0);
// barisan pot lain kiri + belakang (kebun padat)
for (const [x, z, s] of [[3.9, 0.1, 0.95], [-1.8, -1.7, 0.85], [0.4, -1.8, 0.9], [2.4, -1.7, 0.85], [-4.6, -1.6, 0.9]]) {
  const p = pot(x, z, s); const pl = chiliPlant(p, s * 0.68, 13, 4); pl.g.position.y = 0.45 * s;
}
// gayung/ember siram teman (bergerak saat menyiram) + semprotan air
const bucketG = new THREE.Group(); bucketG.position.set(3.65, 0.08, 0.85); bucketG.scale.setScalar(0.62); world.add(bucketG);
add(new THREE.CylinderGeometry(0.34, 0.27, 0.52, 12), toon({ color: '#2e7ab8' }), 0, 0.26, 0, bucketG);
add(new THREE.CylinderGeometry(0.31, 0.31, 0.05, 12), bottleWaterMat, 0, 0.5, 0, bucketG, { cast: false });
const bHandle = add(new THREE.TorusGeometry(0.32, 0.03, 6, 16, Math.PI), metalDark, 0, 0.52, 0, bucketG);
const spray = [];
for (let i = 0; i < 26; i++) {
  const sp = add(new THREE.SphereGeometry(0.055, 6, 6), bottleWaterMat, 0, -10, 0, world, { cast: false });
  spray.push(sp);
}
// selang melingkar di tanah kanan + keran
for (let i = 0; i < 3; i++) {
  const hose = add(new THREE.TorusGeometry(0.34 - i * 0.08, 0.035, 7, 24), toon({ color: '#3a7a4a' }), 5.3, 0.12 + i * 0.07, 2.6, world);
  hose.rotation.x = Math.PI / 2;
}
add(tbox(0.1, 0.55, 0.1, 1), metalDark, 5.3, 0.35, 1.55, world);
add(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8), metal, 5.3, 0.62, 1.68, world).rotation.x = Math.PI / 2;
// bola teman (sore)
const ball = add(new THREE.SphereGeometry(0.17, 14, 12), toon({ color: '#d92b20' }), 2.6, -10, 3.0, world);
const ballStripe = add(new THREE.TorusGeometry(0.17, 0.03, 6, 20), white, 0, 0, 0, ball, { cast: false });
// penggaris Jaka (muncul saat mengukur)
const ruler = add(tbox(0.06, 0.6, 0.02, 1), toon({ color: '#f4d98a' }), -0.95, 0.6, 1.95, world);
ruler.rotation.z = 0.18; ruler.scale.setScalar(0.001);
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
// ---- warung + timbangan kanan belakang ----
const warung = new THREE.Group(); warung.position.set(4.7, 0.08, -3.4); warung.rotation.y = -0.14; world.add(warung);
add(tbox(3.4, 2.4, 2.4, 1.6), M.plank, 0, 1.2, -0.9, warung);
add(tbox(4.0, 0.14, 3.2, 1.2), M.roof, 0, 2.75, -0.4, warung).rotation.x = 0.16;
add(tbox(3.2, 0.12, 1.1, 1), M.wood, 0, 0.95, 0.85, warung);              // meja
for (const sx of [-1.45, 1.45]) add(tbox(0.14, 0.95, 0.9, 1), M.wood, sx, 0.48, 0.85, warung);
const signTxt = textPlane(2.9, 0.62, (g, W, H) => {
  g.fillStyle = '#7a3a1e'; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.fillStyle = '#ffe9b8'; g.font = '900 120px DejaVu Sans, sans-serif';
  g.fillText('WARUNG BU TINI', W / 2, H / 2 + 44);
});
signTxt.redraw(); signTxt.mesh.position.set(0, 2.25, 0.34); warung.add(signTxt.mesh);
// timbangan di meja: badan + dial + jarum + piringan cabai
const scaleG = new THREE.Group(); scaleG.position.set(0.15, 1.01, 0.85); scaleG.scale.setScalar(0.42); warung.add(scaleG);
add(tbox(0.62, 0.78, 0.5, 1), toon({ color: '#c23b2e' }), 0, 0.39, 0, scaleG);
const dial = add(new THREE.CylinderGeometry(0.27, 0.27, 0.07, 20), white, 0, 0.5, 0.27, scaleG);
dial.rotation.x = Math.PI / 2;
const needle = add(tbox(0.035, 0.24, 0.03, 1), toon({ color: '#1d1d22' }), 0, 0.5, 0.32, scaleG);
needle.geometry.translate(0, 0.1, 0);
add(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 8), metalDark, 0, 0.95, 0, scaleG);
add(new THREE.CylinderGeometry(0.42, 0.3, 0.1, 14), metal, 0, 1.16, 0, scaleG);
const scaleChilies = [];
for (let i = 0; i < 10; i++) {
  const a = i * 2.4, ch = add(new THREE.ConeGeometry(0.035, 0.16, 7), chiliR,
    Math.cos(a) * 0.18, 1.28 + (i % 3) * 0.05, Math.sin(a) * 0.18, scaleG, { cast: false });
  ch.rotation.set(Math.PI / 2.4, a, 0); ch.scale.setScalar(0.001); scaleChilies.push(ch);
}
// keranjang cabai di meja
add(new THREE.CylinderGeometry(0.24, 0.18, 0.24, 12), toon({ color: '#a87a48' }), 1.15, 1.13, 0.85, warung);
for (let i = 0; i < 8; i++) {
  const a = i * 1.9, ch = add(new THREE.ConeGeometry(0.035, 0.16, 7), i % 3 ? chiliR : chiliG,
    1.15 + Math.cos(a) * 0.12, 1.3, 0.85 + Math.sin(a) * 0.12, warung, { cast: false });
  ch.rotation.set(Math.PI / 2.2, a, 0);
}
// ---- buku catatan BESAR terbuka (mekanisme, tengah belakang) ----
const bookG = new THREE.Group(); bookG.position.set(1.55, 2.75, -3.6); world.add(bookG);
add(tbox(0.16, 2.2, 0.16, 1), M.wood, 0, -1.55, -0.25, bookG);            // penyangga
const bookDraw = (g, W, H) => {
  g.fillStyle = '#fff8e8'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#c23b2e'; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, H - 28);
  g.fillStyle = '#3a2a1a'; g.textAlign = 'center'; g.font = '900 64px DejaVu Sans, sans-serif';
  g.fillText('CATATAN JAKA', W / 2, 92);
  // pot penampang + tanah + akar + tetes
  g.fillStyle = '#b85c38'; g.beginPath();
  g.moveTo(W * 0.3, H * 0.42); g.lineTo(W * 0.7, H * 0.42); g.lineTo(W * 0.62, H * 0.88); g.lineTo(W * 0.38, H * 0.88); g.closePath(); g.fill();
  g.fillStyle = '#4a3421'; g.fillRect(W * 0.32, H * 0.42, W * 0.36, H * 0.1);
  g.strokeStyle = '#ffd94a'; g.lineWidth = 9; g.lineCap = 'round';
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(W * 0.5, H * 0.52); g.quadraticCurveTo(W * (0.5 + i * 0.05), H * 0.68, W * (0.5 + i * 0.085), H * 0.84); g.stroke(); }
  g.strokeStyle = '#4a6a2e'; g.lineWidth = 12;
  g.beginPath(); g.moveTo(W * 0.44, H * 0.42); g.lineTo(W * 0.44, H * 0.24); g.stroke();
  g.fillStyle = '#3f8a34';
  for (const [dx, dy] of [[-0.09, 0.2], [0.0, 0.15], [-0.04, 0.27]]) {
    g.beginPath(); g.ellipse(W * (0.44 + dx), H * dy, 52, 26, dx * 6, 0, 7); g.fill();
  }
  g.fillStyle = '#d92b20';
  for (const [dx, dy] of [[-0.1, 0.3], [0.03, 0.33]]) {
    g.beginPath(); g.ellipse(W * (0.44 + dx), H * dy, 15, 34, 0.3, 0, 7); g.fill();
  }
  // botol terbalik + tetes + panah kapiler
  g.fillStyle = '#bfe4f4'; g.strokeStyle = '#2c6c9c'; g.lineWidth = 7;
  g.beginPath(); g.roundRect(W * 0.58, H * 0.14, W * 0.11, H * 0.22, 26); g.fill(); g.stroke();
  g.fillStyle = '#3f9fd8'; g.fillRect(W * 0.595, H * 0.2, W * 0.08, H * 0.13);
  g.fillStyle = '#d92b20'; g.fillRect(W * 0.615, H * 0.36, W * 0.04, H * 0.045);
  g.fillStyle = '#3f9fd8';
  for (const dy of [0.43, 0.48]) { g.beginPath(); g.arc(W * 0.635, H * dy, 13, 0, 7); g.fill(); }
  g.strokeStyle = '#2c6c9c'; g.lineWidth = 8;
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(W * 0.635, H * 0.56); g.quadraticCurveTo(W * (0.635 + s * 0.1), H * 0.62, W * (0.635 + s * 0.16), H * 0.58); g.stroke();
  }
  g.fillStyle = '#2c6c9c'; g.font = '900 52px DejaVu Sans, sans-serif';
  g.fillText('tetes pelan → akar minum', W / 2, H * 0.96);
};
const bookTxt = textPlane(3.6, 2.7, bookDraw);
bookTxt.redraw(); bookG.add(bookTxt.mesh);
add(tbox(3.75, 2.85, 0.09, 1), toon({ color: '#c23b2e' }), 0, 0, -0.07, bookG);
bookG.scale.setScalar(0.001);
// ---- end card IKUTI ----
const endG = new THREE.Group(); endG.position.set(3.1, 2.7, -2.7); world.add(endG);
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
  add(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 7), toon({ color: '#c8a86a' }), x, 0.62, -4.6, world);
}
for (const ry of [0.45, 1.05]) {
  const rail = add(new THREE.CylinderGeometry(0.045, 0.045, 19.6, 7), toon({ color: '#b8945a' }), 0, ry, -4.6, world);
  rail.rotation.z = Math.PI / 2;
}
const banana = (x, z, s) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  add(new THREE.CylinderGeometry(0.16, 0.24, 2.9, 8), toon({ color: '#7aa85a' }), 0, 1.45, 0, g);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const lf = add(new THREE.SphereGeometry(0.85, 8, 6), i % 2 ? leafM : leafL,
      Math.cos(a) * 0.85, 3.05 - Math.abs(Math.sin(a)) * 0.25, Math.sin(a) * 0.85, g);
    lf.scale.set(1.35, 0.12, 0.4); lf.rotation.y = -a; lf.rotation.z = Math.cos(a) * 0.45;
  }
};
banana(-8.2, -3.4, 0.95); banana(8.6, -4.2, 1.05); banana(-7.4, 3.8, 0.8); banana(8.0, 4.6, 0.85);
for (const [x, z, s] of [[-6.4, 1.8, 0.9], [6.8, 0.6, 1.0], [-5.8, -3.6, 0.85], [6.2, -5.4, 0.95], [-6.8, 4.6, 0.55], [6.8, 4.6, 0.55]]) {
  const b = add(new THREE.SphereGeometry(s * 0.62, 10, 8), M.bush, x, s * 0.36, z, world); b.scale.y = 0.65;
}
const flowerCols = ['#e86a9a', '#ffd94a', '#e86a4a', '#c28ae8'];
for (let i = 0; i < 26; i++) {
  const r = P.rng(200 + i), x = -7 + r() * 14, z = 0.75 + r() * 0.4;
  add(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 5), stemM, x, 0.22, z, world, { cast: false });
  add(new THREE.SphereGeometry(0.055, 8, 6), toon({ color: flowerCols[i % 4] }), x, 0.39, z, world, { cast: false });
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

// ===== UPGRADE TES 3D: sawah terasering + sungai/jembatan bambu + jalan desa padat =====
const riceM = toon({ color: '#69b84a' }), riceL = toon({ color: '#93d65e' }),
  waterM = toon({ color: '#4fb3d9', emissive: '#1c6a8c', emissiveIntensity: 0.35 }),
  bambooM = toon({ color: '#c8a86a' }), trunkM = toon({ color: '#6a4a2e' });
// terasering sawah kiri-belakang: undakan hijau + strip air memantulkan langit
for (let i = 0; i < 5; i++) {
  add(tbox(8 - i * 0.6, 0.4, 2.1, 1.4), i % 2 ? riceM : riceL, -8.0 + i * 0.3, 0.12 + i * 0.4, 0.6 - i * 1.7, world);
  add(tbox(7.6 - i * 0.6, 0.06, 0.55, 1), waterM, -8.0 + i * 0.3, 0.38 + i * 0.4, 1.25 - i * 1.7, world, { cast: false });
  for (let j = 0; j < 16; j++) {
    const r = P.rng(500 + i * 31 + j);
    const tuft = add(new THREE.ConeGeometry(0.11, 0.42, 6), j % 2 ? riceL : riceM,
      -11.0 + r() * 6.8, 0.62 + i * 0.4, 0.1 - i * 1.7 + r() * 1.1, world, { cast: false });
    tuft.rotation.z = (r() - 0.5) * 0.35;
  }
}
// sungai di belakang jalan + jembatan bambu melengkung (solid, di atas air)
add(tbox(30, 0.1, 1.9, 1.2), waterM, 0, 0.03, -2.55, world, { cast: false });
for (const bz of [-3.55, -1.55]) add(tbox(30, 0.22, 0.4, 1.2), M.dirt, 0, 0.1, bz, world);
for (let i = 0; i < 9; i++) {
  const t = i / 8, bx = -2.4, bz = -3.9 + t * 2.7, by = 0.28 + Math.sin(t * Math.PI) * 0.55;
  const plank = add(tbox(1.5, 0.09, 0.34, 1), bambooM, bx, by, bz, world);
  plank.rotation.x = Math.cos(t * Math.PI) * 0.5;
}
for (const sx of [-0.72, 0.72]) for (let i = 0; i < 5; i++) {
  const t = i / 4;
  add(new THREE.CylinderGeometry(0.045, 0.045, 0.75, 6), bambooM, -2.4 + sx, 0.62 + Math.sin(t * Math.PI) * 0.55, -3.9 + t * 2.7, world);
}
// rumah desa tambahan tengah-belakang (variasi warna atap/dinding)
const miniHouse = (x, z, s, wall, roofC, rot) => {
  const g = new THREE.Group(); g.position.set(x, 0.08, z); g.rotation.y = rot; g.scale.setScalar(s); world.add(g);
  add(tbox(3.6, 2.8, 2.8, 1.4), toon({ color: wall }), 0, 1.4, 0, g);
  for (const rs of [-1, 1]) { const sl = add(tbox(4.1, 0.14, 2.1, 1.2), toon({ color: roofC }), 0, 3.35, rs * 0.8, g); sl.rotation.x = rs * 0.6; }
  add(tbox(0.9, 2.05, 0.12, 1), M.door, -0.8, 1.03, 1.44, g);
  add(tbox(1.0, 1.0, 0.12, 1), blueGlass, 0.85, 1.7, 1.44, g);
};
miniHouse(-1.6, -6.8, 1.0, '#f2e2c4', '#b85c38', 0.12);
miniHouse(2.2, -7.6, 0.9, '#cfe4f2', '#b85c38', -0.1);
miniHouse(8.6, -6.4, 1.05, '#f6d8c8', '#3f7a6a', -0.22);
miniHouse(-8.8, -6.0, 0.95, '#e8f0d0', '#c23b2e', 0.3);
// tiang lampu jalan desa (di belakang jalur Jaka, tidak menembus karakter)
for (const lx of [-5.4, -1.8, 1.9, 5.6]) {
  add(new THREE.CylinderGeometry(0.06, 0.08, 3.1, 7), metalDark, lx, 1.63, 0.35, world);
  add(new THREE.SphereGeometry(0.14, 10, 8), toon({ color: '#ffe9a8', emissive: '#c8901a', emissiveIntensity: 0.55 }), lx, 3.28, 0.35, world, { cast: false });
  add(new THREE.ConeGeometry(0.26, 0.2, 9), metalDark, lx, 3.48, 0.35, world);
}
// papan penunjuk arah + karung garam di warung
add(new THREE.CylinderGeometry(0.05, 0.05, 1.85, 7), trunkM, 3.15, 1.0, 0.5, world);
const dirSign = textPlane(1.2, 0.34, (g, W, H) => {
  g.fillStyle = '#7a4a22'; g.fillRect(0, 0, W, H); g.textAlign = 'center';
  g.fillStyle = '#fff3d0'; g.font = '900 92px DejaVu Sans, sans-serif'; g.fillText('WARUNG →', W / 2, H / 2 + 34);
});
dirSign.redraw(); dirSign.mesh.position.set(3.15, 1.68, 0.56); world.add(dirSign.mesh);
const salt = add(new THREE.SphereGeometry(0.27, 12, 9), white, 3.55, 0.34, 1.15, world); salt.scale.set(1, 0.95, 0.75);
add(new THREE.CylinderGeometry(0.12, 0.16, 0.14, 10), toon({ color: '#d8c8a8' }), 3.55, 0.62, 1.15, world);
const garamLbl = textPlane(0.46, 0.23, (g, W, H) => {
  g.fillStyle = '#fff8ea'; g.fillRect(0, 0, W, H); g.textAlign = 'center';
  g.fillStyle = '#b03a2e'; g.font = '900 150px DejaVu Sans, sans-serif'; g.fillText('GARAM', W / 2, H / 2 + 54);
});
garamLbl.redraw(); garamLbl.mesh.position.set(3.55, 0.34, 1.37); world.add(garamLbl.mesh);
// pohon rindang + semak/bunga di sepanjang jalan (kedalaman depan-belakang)
const shadeTree = (x, z, s) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); world.add(g);
  add(new THREE.CylinderGeometry(0.16, 0.26, 2.6, 8), trunkM, 0, 1.3, 0, g);
  for (const [dx, dy, dz, r] of [[0, 3.2, 0, 1.35], [-0.95, 2.75, 0.2, 0.95], [0.95, 2.8, -0.15, 1.0], [0.2, 3.75, 0.3, 0.9]]) {
    const c = add(new THREE.SphereGeometry(r, 12, 9), (dx + dy) % 2 ? leafM : leafL, dx, dy, dz, g); c.scale.y = 0.82;
  }
};
shadeTree(-6.6, -1.2, 1.15); shadeTree(6.9, -1.6, 1.25); shadeTree(-3.4, -5.6, 1.0); shadeTree(5.2, -5.8, 0.95);
for (let i = 0; i < 30; i++) {
  const r = P.rng(900 + i), x = -8 + r() * 16, z = -0.9 + r() * 0.5;
  
  add(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 5), stemM, x, 0.23, z, world, { cast: false });
  add(new THREE.SphereGeometry(0.06, 8, 6), toon({ color: flowerCols[i % 4] }), x, 0.42, z, world, { cast: false });
}
// rumpun padi foreground tepi frame (parallax, jauh dari jalur karakter)
for (const cx of [-6.9, 6.9]) for (let i = 0; i < 12; i++) {
  const r = P.rng(1200 + i + (cx > 0 ? 50 : 0));
  const st = add(new THREE.ConeGeometry(0.1, 0.65, 6), i % 2 ? riceL : riceM, cx + (r() - 0.5) * 1.3, 0.36, 5.9 + r() * 0.7, world, { cast: false });
  st.rotation.z = (r() - 0.5) * 0.4;
}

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
  // botol: miring pelan saat "membaliknya", air berkurang hari demi hari
  bottleG.rotation.z = W.bottleTilt * 0.22;
  const wl = Math.max(0.06, W.water);
  bottleWater.scale.y = wl * 0.92;
  bottleWater.position.y = 0.38 + (wl * 0.92) / 2;
  // tanah lembap menyebar (kapiler)
  const ms = 0.25 + W.moist * 0.95;
  moistDisc.scale.set(ms, 1, ms);
  // tetes jatuh tutup -> tanah, berputar
  drops.forEach((d, i) => {
    if (!W.drip) { d.position.y = -10; return; }
    const ph = ((f * 0.012) + i / drops.length) % 1;
    d.position.set(0.38, 1.08 - ph * 0.0 + (1 - ph) * 0.34, 0.12);
    d.scale.set(1 - ph * 0.4, 1.5, 1 - ph * 0.4);
  });
  // akar bercahaya saat mekanisme
  rootG.scale.setScalar(Math.max(0.001, W.roots));
  // cabai hero memerah saat panen
  heroPlant.chilies.forEach((ch, i) => {
    const t = clamp(W.red * 1.4 - i * 0.05);
    ch.material.color.set(t > 0.5 ? '#d92b20' : '#7ab648');
    ch.scale.setScalar(0.75 + W.red * 0.45);
  });
  heroPlant.g.rotation.z = Math.sin(f * 0.03) * 0.008;
  // tanaman tetangga layu: daun menunduk + menguning
  nbPlant.g.rotation.z = W.wilt * 0.16;
  nbPlant.leaves.forEach((lf, i) => {
    lf.rotation.z = 0.35 - W.wilt * 0.75;
    lf.material = W.wilt > 0.55 ? leafL : (i % 2 ? leafM : leafL);
  });
  // gayung teman: terangkat+menuang saat menyiram, diam di tanah selain itu
  const pour = W.pour;
  bucketG.position.set(3.65 - pour * 1.35, 0.08 + pour * 1.35, 0.85 + pour * 0.9);
  bucketG.rotation.z = pour * 1.15;
  spray.forEach((sp, i) => {
    if (pour < 0.15) { sp.position.y = -10; return; }
    const ph = ((f * 0.05) + i / spray.length) % 1;
    const a = (i % 7) / 7 * Math.PI * 2;
    sp.position.set(
      2.45 + Math.cos(a) * 0.42 * ph,
      1.75 - ph * ph * 0.85,
      0.85 + Math.sin(a) * 0.42 * ph);
  });
  // bola memantul sore hari di samping teman, lalu diam di tanah
  if (W.ball) {
    const bx = 3.15 + Math.sin(f * 0.045) * 0.5;
    ball.position.set(bx, 0.38 + Math.abs(Math.sin(f * 0.16)) * 0.7, 3.25);
    ball.rotation.z = f * 0.05;
  } else if (f >= 1980) ball.position.set(5.4, 0.38, 2.0);
  else ball.position.y = -10;
  // penggaris, buku besar, timbangan, end card
  ruler.scale.setScalar(Math.max(0.001, W.ruler));
  bookG.scale.setScalar(Math.max(0.001, W.book));
  bookG.position.y = 2.75 + Math.sin(f * 0.04) * 0.03 * W.book;
  scaleChilies.forEach((ch, i) => ch.scale.setScalar(Math.max(0.001, clamp(W.basket * 1.5 - i * 0.05))));
  needle.rotation.z = -W.needle * 2.0 + 0.9;
  endG.scale.setScalar(Math.max(0.001, W.endcard * 0.8));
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
