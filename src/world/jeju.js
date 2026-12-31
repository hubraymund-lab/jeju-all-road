import * as THREE from 'three';
import { paint, surface, textPanel, rand, contact } from './materials.js';
import { mesh, box, cyl, group, at } from './props.js';

// 제주 소품: 돌담, 감귤나무, 야자수, 돌하르방, 파라솔, 억새, 정낭, 초가, 해녀탈의장, 불턱, 점자블록.
// 모양은 한 번만 만들어 두고 여러 곳에서 같이 쓴다.
const V = THREE.Vector3, made = new Map();
export const once = (key, make) => { if (!made.has(key)) made.set(key, make()); return made.get(key); };
const dice = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const pick = (list) => list[(rand() * list.length) | 0];

export function merge(list) {
  const parts = list.map((g) => (g.index ? g.toNonIndexed() : g)), out = new THREE.BufferGeometry();
  for (const p of parts) if (!p.attributes.normal) p.computeVertexNormals(); // 면 방향이 빠진 부품이 하나라도 있으면 전체가 깨진다
  for (const [name, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
    if (!parts.every((p) => p.attributes[name])) continue;
    const a = new Float32Array(parts.reduce((t, p) => t + p.attributes[name].count * n, 0)); let o = 0;
    for (const p of parts) { a.set(p.attributes[name].array, o); o += p.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(a, n));
  }
  return out;
}
function tintGeo(g, r, gr = r, b = r) { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([r, gr, b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
/** 각진 면과 둥근 면을 섞은 법선. soft가 1이면 매끈하다. */
export function soften(g, soft) {
  g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, sum = new Map(), key = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`, v = new V(), f = new V();
  for (let i = 0; i < p.count; i++) { const k = key(i); if (!sum.has(k)) sum.set(k, new V()); sum.get(k).add(v.fromBufferAttribute(n, i)); }
  for (let i = 0; i < p.count; i++) { v.copy(sum.get(key(i))).normalize().multiplyScalar(soft); f.fromBufferAttribute(n, i).multiplyScalar(1 - soft).add(v).normalize(); n.setXYZ(i, f.x, f.y, f.z); }
  return g;
}
function drawing(w, h, paintIt) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paintIt(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData.shared = true; return t;
}
/** 잎 그림을 오려 붙이는 재질. 뒷면도 앞면과 같은 밝기로 보인다. */
function leafy(map, roughness = 0.75) {
  const m = new THREE.MeshStandardMaterial({ map, roughness, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); };
  m.customProgramCacheKey = () => 'leafy'; return m;
}

// ── 돌담 ─────────────────────────────────────────────
// 둥근 돌을 평평한 면 여러 개로 깎은 현무암 덩어리. detail이 클수록 곱다.
const stoneGeo = (k, detail) => once(`stone${k}:${detail}`, () => {
  const r = dice(k * 97 + 5), g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, d = new V();
  const cuts = Array.from({ length: 13 }, () => { const n = new V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); return [n, 0.56 + r() * 0.26]; });
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize(); let q = 1; for (const [n, h] of cuts) { const c = d.dot(n); if (c > 0.05) q = Math.min(q, h / c); }
    q *= 1 + 0.035 * Math.sin(d.x * 9 + k) * Math.sin(d.y * 8 + 2 * k) * Math.sin(d.z * 10); p.setXYZ(i, d.x * q, d.y * q, d.z * q);
  }
  // 요철 그림이 한쪽으로 쓸리지 않게 면이 향한 쪽에서 그림을 비춘다
  soften(g, 0.3); const uv = g.attributes.uv, nn = g.attributes.normal; for (let i = 0; i < p.count; i += 3) { d.set(0, 0, 0); for (let j = 0; j < 3; j++) d.add(new V().fromBufferAttribute(nn, i + j)); const ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z); for (let j = i; j < i + 3; j++) { const x = p.getX(j), y = p.getY(j), z = p.getZ(j); uv.setXY(j, (ax > ay && ax > az ? z : x) * 0.42 + k * 0.23, (ay > ax && ay > az ? z : y) * 0.42 + k * 0.37); } }
  return g;
});
const KINDS = 4;
const stoneMat = () => once('stoneMat', () => { const m = surface('basalt', 1, 1); m.color.multiplyScalar(1.55); m.envMapIntensity = 0.55; return m; });
/** 돌을 줄지어 쌓는다. place(t, y, 옆으로)가 돌이 놓일 자리와 방향을 정한다. */
function pile(len, h, place, near = 17) {
  const o = new THREE.Object3D(), c = new THREE.Color(), lists = Array.from({ length: KINDS }, () => []);
  const add = (t, y, dx, w, hh, dep, wild = 0.2) => {
    place(o, t, y, dx); o.rotateY((rand() - 0.5) * wild * 2.4); o.rotateX((rand() - 0.5) * wild * 1.6); o.rotateZ((rand() - 0.5) * wild * 1.3);
    if (rand() < 0.5) o.rotateY(Math.PI); o.scale.set(dep, hh, w); o.updateMatrix();
    const v = 0.72 + rand() * 0.6, moss = rand() < 0.1 ? 0.1 : 0; c.setRGB(v - moss * 0.3, v * 0.985 + moss * 0.25, v * 0.96 - moss * 0.7); lists[(rand() * KINDS) | 0].push([o.matrix.clone(), c.clone()]);
  };
  let y = 0, row = 0; const rows = [];
  while (y < h - 0.08) { const hr = Math.max(0.17, 0.33 - row * 0.045 + (rand() - 0.5) * 0.05); rows.push([y, hr]); y += hr * 0.9; row++; }
  rows.forEach(([y0, hr], k) => {
    const top = k === rows.length - 1; let t = -len / 2 - rand() * 0.2;
    while (t < len / 2) { const w = hr * (0.8 + rand() * 0.75); if (!top || rand() > 0.22) add(t + w / 2, y0 + hr * 0.5 + (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.1, w * 0.68, hr * (0.66 + rand() * 0.12), 0.25 + rand() * 0.07 - k * 0.012); t += w * 0.97; }
    if (k) for (let i = 0; i < len * 0.7; i++) add((rand() - 0.5) * len, y0 + 0.01, (rand() < 0.5 ? -1 : 1) * (0.17 + rand() * 0.05), 0.07 + rand() * 0.05, 0.05 + rand() * 0.04, 0.08, 0.9); // 틈에 끼운 잔돌
  });
  const m = stoneMat(), levels = [2, 1].map((detail) => group(lists.map((list, k) => {
    if (!list.length) return null; const im = new THREE.InstancedMesh(stoneGeo(k, detail), m, list.length);
    list.forEach(([mat, col], i) => { im.setMatrixAt(i, mat); im.setColorAt(i, col); }); im.castShadow = im.receiveShadow = true; return im;
  })));
  const lod = new THREE.LOD(); lod.addLevel(levels[0], 0); lod.addLevel(levels[1], near); return lod;
}
/** 현무암 밭담. 길이는 z 방향. */
export function stoneWall(len, h = 1) {
  const g = new THREE.Group(), n = Math.max(1, Math.round(len / 9)), part = len / n;
  for (let i = 0; i < n; i++) { const s = pile(part, h, (o, t, y, dx) => { o.position.set(dx, y, t); o.rotation.set(0, 0, 0); }); s.position.z = -len / 2 + part * (i + 0.5); g.add(s); }
  g.add(contact(1.05, len + 0.4)); return g;
}
/** 불턱: 해녀들이 불을 쬐고 옷을 갈아입던 둥근 돌담. 열린 쪽이 +z. */
export function bulteok(r = 1.7, h = 1.05) {
  const open = 0.75, len = (Math.PI * 2 - open) * r;
  const g = group(pile(len, h, (o, t, y, dx) => { const a = t / r + Math.PI * 1.5; o.position.set(Math.cos(a) * (r + dx), y, -Math.sin(a) * -(r + dx)); o.rotation.set(0, -a, 0); }), contact(r * 2 + 1.2, r * 2 + 1.2));
  const ash = cyl(0.42, 0.46, 0.05, paint(0x2b2725, 1), 0, 0.02, 0, 18); g.add(ash);
  for (let i = 0; i < 9; i++) { const a = i * 0.7, s = mesh(stoneGeo(i % KINDS, 1), stoneMat(), Math.cos(a) * 0.46, 0.07, Math.sin(a) * 0.46); s.scale.setScalar(0.12); g.add(s); }
  for (let i = 0; i < 5; i++) { const l = cyl(0.03, 0.035, 0.62, paint(0x4a392b, 1), 0, 0.12, 0, 7); l.rotation.set(1.25, i * 1.3, 0, 'YXZ'); g.add(l); }
  return g;
}

// ── 나무와 풀 ─────────────────────────────────────────
const leafMap = () => once('leafMap', () => drawing(256, 256, (g, s) => {
  const r = dice(31);
  for (let i = 0; i < 58; i++) {
    const a = i * 2.399, d = 104 * Math.sqrt((i + 0.5) / 58) * (0.85 + r() * 0.3), L = 34 + r() * 14, W = 13 + r() * 5; g.save(); g.translate(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d); g.rotate(r() * 6.28);
    const v = 0.6 + r() * 0.55; g.fillStyle = `rgb(${62 * v},${98 * v},${40 * v})`; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -W, L / 2, 0); g.quadraticCurveTo(0, W, -L / 2, 0); g.fill();
    g.strokeStyle = `rgba(150,176,100,.4)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke(); g.restore();
  }
}));
const treeParts = (k) => once('tangerine' + k, () => {
  const r = dice(400 + k * 13), cards = [], C = new V(0, 1.28, 0), n = new V(), o = new THREE.Object3D(), RX = 1.05, RY = 0.86;
  const lump = (d) => 1 + 0.12 * Math.sin(d.x * 4 + k) * Math.cos(d.z * 5 + k * 2) + 0.08 * Math.sin(d.y * 6 + k);
  for (let i = 0; i < 230; i++) {
    const y = 1 - 1.78 * ((i + 0.5) / 230), a = i * 2.39996 + r() * 0.4, q = Math.sqrt(1 - y * y); n.set(Math.cos(a) * q, y, Math.sin(a) * q); const depth = 0.8 + r() * 0.24, R = lump(n) * depth, S = 0.5 + r() * 0.24;
    const card = new THREE.PlaneGeometry(S, S); o.position.set(C.x + n.x * RX * R, C.y + n.y * RY * R, C.z + n.z * RX * R); o.lookAt(o.position.x + n.x + (r() - 0.5) * 1.1, o.position.y + n.y + (r() - 0.35) * 0.9, o.position.z + n.z + (r() - 0.5) * 1.1); o.rotateZ(r() * 6.28); o.updateMatrix(); card.applyMatrix4(o.matrix);
    const nn = card.attributes.normal, up = n.clone().add(new V(0, 0.35, 0)).normalize(); for (let j = 0; j < 4; j++) nn.setXYZ(j, up.x, up.y, up.z);
    const v = (0.62 + 0.45 * ease(0.78, 1.04, depth)) * (0.74 + 0.3 * (y * 0.5 + 0.5)) * (0.9 + r() * 0.25), fresh = r() < 0.12 ? 0.22 : 0; tintGeo(card, v + fresh, v + fresh * 0.9, v * 0.95); cards.push(card);
  }
  const core = new THREE.IcosahedronGeometry(1, 2), p = core.attributes.position; for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i).normalize(); const R = lump(n) * 0.8; p.setXYZ(i, n.x * RX * R, C.y + n.y * RY * R, n.z * RX * R); } soften(core, 1);
  const fruits = []; for (let i = 0; i < 46; i++) { const y = 0.75 - 1.45 * r(), a = r() * 6.28, q = Math.sqrt(1 - y * y); n.set(Math.cos(a) * q, y, Math.sin(a) * q); const R = lump(n) * (0.98 + r() * 0.07), f = new THREE.SphereGeometry(0.052 + r() * 0.014, 10, 7); f.scale(1, 0.86, 1); f.translate(C.x + n.x * RX * R, C.y + n.y * RY * R - 0.05, C.z + n.z * RX * R); const v = 0.82 + r() * 0.25; tintGeo(f, v, v * (0.85 + r() * 0.25), v); fruits.push(f); }
  const wood = []; for (let i = 0; i < 4; i++) { const a = i * 1.7 + k, c = new THREE.QuadraticBezierCurve3(new V(Math.cos(a) * 0.05, -0.02, Math.sin(a) * 0.05), new V(Math.cos(a) * 0.1, 0.45, Math.sin(a) * 0.1), new V(Math.cos(a) * 0.55, 1.05, Math.sin(a) * 0.55)); wood.push(new THREE.TubeGeometry(c, 5, i ? 0.05 : 0.075, 7)); }
  return { leaves: merge(cards), core, fruits: merge(fruits), wood: merge(wood) };
});
/** 길가 나무의 잎 뭉치. 가지 위에 여러 개 얹어 쓴다 */
export const crown = (k) => { const q = treeParts(k % 3); return [[q.leaves, once('leafMat', () => leafy(leafMap(), 0.62)), true], [q.core, once('coreMat', () => paint(0x1d2f17, 1)), false]]; };
/** 감귤나무. 낮고 둥글며 열매가 바깥 가지에 달린다. */
export function tangerineTree(s = 1) {
  const q = treeParts((rand() * 3) | 0), g = group(mesh(q.leaves, once('leafMat', () => leafy(leafMap(), 0.62))), mesh(q.core, once('coreMat', () => paint(0x1d2f17, 1))), mesh(q.fruits, once('fruitMat', () => paint(0xf07a16, 0.48, { vertexColors: true }))), mesh(q.wood, once('woodMat', () => paint(0x5a4a3a, 0.95))), contact(2.9, 2.9));
  g.children[1].castShadow = false; g.rotation.y = rand() * 6.28; const holder = group(g); g.scale.set(s * (0.94 + rand() * 0.12), s * (0.92 + rand() * 0.16), s * (0.94 + rand() * 0.12)); return holder;
}

const frondMap = () => once('frondMap', () => drawing(256, 512, (g, w, h) => {
  const r = dice(77), mid = w / 2; g.lineCap = 'round';
  for (let i = 0; i < 74; i++) for (const s of [-1, 1]) {
    const t = i / 74, y = h * (0.985 - t * 0.95), L = (w * 0.5 - 4) * Math.sin(Math.PI * clamp(0.12 + t * 0.86)) * (0.86 + r() * 0.16), v = 0.8 + r() * 0.35;
    g.strokeStyle = `rgb(${92 * v},${122 * v},${62 * v})`; g.lineWidth = 5.2 * (1 - t * 0.45); g.beginPath(); g.moveTo(mid, y); g.quadraticCurveTo(mid + s * L * 0.55, y - 14, mid + s * L, y - 34 - r() * 14); g.stroke();
  }
  g.strokeStyle = '#a99c62'; g.lineWidth = 7; g.beginPath(); g.moveTo(mid, h); g.lineTo(mid, h * 0.04); g.stroke();
}));
const barkMap = () => once('barkMap', () => { const t = drawing(128, 256, (g, w, h) => { const r = dice(9); g.fillStyle = '#85745d'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = `rgba(40,30,22,${0.35 + r() * 0.25})`; g.fillRect(0, y, w, 4 + r() * 3); g.fillStyle = 'rgba(205,188,160,.28)'; g.fillRect(0, y + 7, w, 4); } for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '45,34,26' : '190,172,146'},.25)`; g.fillRect(r() * w, r() * h, 2, 5 + r() * 12); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 9); return t; });
const palmParts = (k) => once('palm' + k, () => {
  const r = dice(900 + k * 31), H = 7.5, lean = (r() - 0.5) * 0.9, fronds = [], N = 34;
  const curve = new THREE.QuadraticBezierCurve3(new V(0, -0.05, 0), new V(lean * 0.15, H * 0.5, 0), new V(lean, H, 0)), trunk = new THREE.TubeGeometry(curve, 16, 1, 12), tp = trunk.attributes.position, c = new V();
  for (let i = 0; i <= 16; i++) { curve.getPointAt(i / 16, c); const R = 0.15 + 0.1 * Math.exp(-i * 0.7) + (i > 14 ? 0.05 : 0); for (let j = 0; j <= 12; j++) { const q = i * 13 + j; tp.setXYZ(q, c.x + (tp.getX(q) - c.x) * R, tp.getY(q) * R + c.y * (1 - R), tp.getZ(q) * R); } } trunk.computeVertexNormals();
  for (let i = 0; i < N; i++) {
    const age = i / N, dead = age > 0.86, L = 2.25 + r() * 0.5, geo = new THREE.PlaneGeometry(dead ? 0.75 : 1.05, L, 2, 9), p = geo.attributes.position, el = dead ? -1.15 : 1.15 - age * 1.45 + (r() - 0.5) * 0.2, sag = dead ? 0.25 : 0.55 + age * 0.75, a = i * 2.39996;
    for (let j = 0; j < p.count; j++) { const t = (p.getY(j) + L / 2) / L, x = p.getX(j), e = el - sag * t * 1.35, y = Math.sin(el) * t * L - sag * t * t * L * 0.42 - Math.abs(x) * 0.42, z = Math.cos((el + e) / 2) * t * L; p.setXYZ(j, x, y, z); }
    geo.computeVertexNormals(); geo.rotateY(a); geo.translate(lean, H - 0.05, 0);
    const nn = geo.attributes.normal; for (let j = 0; j < nn.count; j++) { c.fromBufferAttribute(nn, j); if (c.y < 0) c.negate(); c.y += 0.35; c.normalize(); nn.setXYZ(j, c.x, c.y, c.z); }
    const v = 0.8 + r() * 0.3; fronds.push(dead ? tintGeo(geo, 1.25 * v, 0.88 * v, 0.72 * v) : tintGeo(geo, v * (0.82 + age * 0.3), v, v * 0.85));
  }
  return { trunk, fronds: merge(fronds) };
});
export function palm(h = 7) {
  const q = palmParts((rand() * 3) | 0), g = group(mesh(q.trunk, once('barkMat', () => new THREE.MeshStandardMaterial({ map: barkMap(), roughness: 0.95 }))), mesh(q.fronds, once('frondMat', () => leafy(frondMap(), 0.7))), contact(1.1, 1.1));
  g.rotation.y = rand() * 6.28; g.scale.setScalar(h / 7.5); return group(g);
}

const grassMap = () => once('grassMap', () => drawing(512, 512, (g, w, h) => {
  const r = dice(55); g.lineCap = 'round';
  for (let i = 0; i < 120; i++) { const x = w / 2 + (r() - 0.5) * 90, e = (r() - 0.5) * w * 0.85, t = h * (0.25 + r() * 0.45), v = 0.75 + r() * 0.4; g.strokeStyle = `rgb(${150 * v},${142 * v},${84 * v})`; g.lineWidth = 2 + r() * 2.5; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + e * 0.15, t, w / 2 + e, t + Math.abs(e) * 0.5); g.stroke(); }
  for (let i = 0; i < 9; i++) { const x = w / 2 + (r() - 0.5) * 80, e = (r() - 0.5) * w * 0.78, t = h * (0.04 + r() * 0.3), tx = w / 2 + e; g.strokeStyle = '#b9a873'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + e * 0.2, h * 0.5, tx, t + 80); g.stroke();
    for (let k = 0; k < 64; k++) { const u = r(), q = Math.sign(e || 1), px = tx + q * u * u * 46 - q * (1 - u) * 5, py = t + 92 - Math.sin(u * 1.75) * 92, d = (1 - Math.abs(u - 0.35)) * 8, v = 0.8 + r() * 0.25; g.strokeStyle = `rgba(${206 * v},${186 * v},${152 * v},.95)`; g.lineWidth = 1.7; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (r() - 0.5) * d * 2 + q * 7, py + 10 + r() * 16); g.stroke(); } }
}));
/** 억새. list = [[x, z, 크기], ...] */
export function silverGrass(list) {
  const geo = once('grassGeo', () => merge([0, 1, 2].map((i) => { const p = new THREE.PlaneGeometry(1.5, 1.7); p.translate(0, 0.82, 0); p.rotateY(i * Math.PI / 3); const n = p.attributes.normal; for (let j = 0; j < 4; j++) n.setXYZ(j, 0, 1, 0); return tintGeo(p, 1); })));
  const m = new THREE.InstancedMesh(geo, once('grassMat', () => leafy(grassMap(), 0.95)), list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach(([x, z, s = 1], i) => { o.position.set(x, 0, z); o.rotation.y = rand() * 6; o.scale.set(s, s * (0.85 + rand() * 0.35), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const v = 0.62 + rand() * 0.3; m.setColorAt(i, c.setRGB(v, v * 0.95, v * 0.86)); });
  m.castShadow = m.receiveShadow = true; return m;
}
/** 돌담 너머로 억새를 흩뿌릴 자리 */
export const alongWall = (x, z0, z1, n, spread = 0.7) => Array.from({ length: n }, () => [x + (rand() - 0.5) * spread, z0 + rand() * (z1 - z0), 0.75 + rand() * 0.5]);

// ── 돌하르방 ───────────────────────────────────────────
// 원통을 앞에서 본 얼굴과 손 모양대로 부풀리고 파내어 새긴다.
const BODY = [[0, 0.4], [0.06, 0.435], [0.5, 0.455], [0.9, 0.435], [1.1, 0.385], [1.18, 0.315], [1.24, 0.29], [1.36, 0.305], [1.52, 0.315], [1.655, 0.3], [1.69, 0.31], [1.715, 0.375], [1.77, 0.39], [1.815, 0.365], [1.86, 0.31], [1.95, 0.27], [2.03, 0.19], [2.075, 0.09], [2.09, 0]];
function bodyR(y) { for (let i = 1; i < BODY.length; i++) if (y <= BODY[i][0]) { const [a, r] = BODY[i - 1], [b, q] = BODY[i]; return r + (q - r) * ease(a, b, y); } return 0; }
const dome = (d) => Math.sqrt(Math.max(0, 1 - d * d));
function seg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)); return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
function relief(a, y) {
  const r = bodyR(y), u = a * r, au = Math.abs(u); let up = 0, cut = 0;
  if (y > 1.2 && y < 1.7) {
    for (const s of [-1, 1]) { const d = Math.hypot((u - s * 0.128) / 0.086, (y - 1.553) / 0.066); up = Math.max(up, 0.062 * dome(d)); cut = Math.max(cut, 0.016 * Math.exp(-(((d - 1.16) / 0.13) ** 2))); }
    up = Math.max(up, 0.03 * ease(0.27, 0.2, au) * Math.exp(-(((y - 1.65) / 0.026) ** 2)));
    const wn = 0.036 + 0.054 * ease(1.62, 1.41, y); up = Math.max(up, 0.092 * ease(1.66, 1.45, y) * ease(1.36, 1.395, y) * dome(u / wn) ** 0.7);
    up = Math.max(up, 0.03 * ease(0.17, 0.1, au) * Math.exp(-(((y - 1.305) / 0.045) ** 2))); cut = Math.max(cut, 0.03 * ease(0.14, 0.11, au) * Math.exp(-(((y - 1.303) / 0.011) ** 2)));
    const e = Math.hypot((Math.abs(a) - Math.PI / 2) * r / 0.05, (y - 1.5) / 0.14); up = Math.max(up, 0.036 * dome(e)); cut = Math.max(cut, 0.012 * Math.exp(-(((e - 0.45) / 0.16) ** 2)));
  }
  if (y > 0.45 && y < 1.2) for (const s of [-1, 1]) {
    const yh = s > 0 ? 0.93 : 0.67, d = Math.min(seg(u, y, s * 0.6, 1.02, s * 0.66, 0.74), seg(u, y, s * 0.66, 0.74, s * 0.2, yh)), arm = 0.07 * dome(d / 0.1), hx = (u - s * 0.1) * s, h = Math.hypot(hx / 0.17, (y - yh) / 0.092), hand = 0.082 * dome(h) ** 0.8;
    if (Math.max(arm, hand) > up) up = Math.max(arm, hand); cut = Math.max(cut, 0.013 * Math.exp(-(((d - 0.112) / 0.018) ** 2)) * (h > 1 ? 1 : 0));
    if (h < 0.95 && hx < 0.05) cut = Math.max(cut, 0.016 * Math.max(0, Math.cos((y - yh) * Math.PI * 2 / 0.043)) ** 6 * ease(0.05, -0.02, hx));
  }
  if (y > 1.68 && y < 1.71) cut = Math.max(cut, 0.012);
  return [r, up, cut];
}
const hareubangGeo = () => once('hareubang', () => {
  const NX = 112, NY = 150, pos = [], uv = [], col = [], idx = [], H = 2.09;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const y = H * j / NY, a = (i / NX - 0.5) * Math.PI * 2, [r, up, cut] = relief(a, y), wob = 0.006 * Math.sin(a * 7 + y * 9) * Math.sin(y * 17 + a * 3) + 0.004 * Math.sin(a * 23 + y * 41), R = r ? Math.max(0, r + up - cut + wob) : 0;
    pos.push(Math.sin(a) * R, y, Math.cos(a) * R * 0.87); uv.push(i / NX * 2, y / H * 1.5); const v = clamp(0.8 + up * 2.6 - cut * 22 - (y < 0.12 ? 0.2 : 0), 0.28, 1.08); col.push(v, v, v * 0.98);
  }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const p = j * (NX + 1) + i, q = p + NX + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= NY; j++) { const p = j * (NX + 1), q = p + NX, x = n.getX(p) + n.getX(q), y = n.getY(p) + n.getY(q), z = n.getZ(p) + n.getZ(q), l = Math.hypot(x, y, z) || 1; n.setXYZ(p, x / l, y / l, z / l); n.setXYZ(q, x / l, y / l, z / l); } return g;
});
/** 돌하르방. 얼굴은 +z를 본다. */
export function hareubang(h = 2) { const g = group(mesh(hareubangGeo(), once('hareubangMat', () => { const m = surface('basalt', 1.3, 1.3, { vertexColors: true }); m.color.multiplyScalar(2.1); m.normalScale.setScalar(0.75); m.envMapIntensity = 0.5; return m; })), contact(1.6, 1.5)); g.scale.setScalar(h / 2.09); return g; }

// ── 파라솔 ────────────────────────────────────────────
function cloth(fn, NX, NY, color) {
  const pos = [], uv = [], col = [], idx = [], a = new THREE.Color(color), b = new THREE.Color(0xf6efe0);
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const [x, y, z, shade = 1] = fn(i / NX * Math.PI * 2, j / NY), c = Math.floor((i % NX) / NX * 8) % 2 ? b : a; pos.push(x, y, z); uv.push(i / NX, j / NY); col.push(c.r * shade, c.g * shade, c.b * shade); }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const p = j * (NX + 1) + i, q = p + NX + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** 파라솔. 접으면 끈으로 묶인 천 주름이, 펴면 여덟 폭 줄무늬와 늘어진 가장자리가 보인다. */
export function parasol(open = false, color = 0xe2613a) {
  const pole = once('poleMat', () => paint(0xe6e2d8, 0.35, { metalness: 0.3 })), fabric = once('clothMat', () => paint(0xffffff, 0.92, { vertexColors: true, side: THREE.DoubleSide }));
  const geo = once(`parasol${open}${color}`, () => (open
    ? cloth((a, t) => { const rib = Math.abs(Math.sin(a * 4)), edge = t > 0.86 ? (t - 0.86) / 0.14 : 0, q = Math.min(1, t / 0.86), R = 1.5 * q * (1 - 0.045 * rib * q); return [Math.cos(a) * R, 2.62 - 0.58 * q ** 1.5 - 0.05 * rib * q - edge * (0.13 + 0.05 * rib), Math.sin(a) * R, 1 - edge * 0.12]; }, 64, 12, color)
    : cloth((a, t) => { const y = 2.42 - t * 1.5, tie = Math.exp(-(((y - 1.32) / 0.09) ** 2)), R = (0.03 + 0.135 * ease(0, 0.72, t) + 0.05 * ease(0.8, 1, t)) * (1 - 0.5 * tie), fold = Math.cos(a * 8); return [Math.cos(a) * R * (0.76 + 0.24 * fold), y, Math.sin(a) * R * (0.76 + 0.24 * fold), 0.62 + 0.38 * (fold * 0.5 + 0.5)]; }, 96, 26, color)));
  const g = group(cyl(0.02, 0.024, 2.62, pole, 0, 1.3, 0, 10), mesh(geo, fabric), cyl(0.0, 0.035, 0.09, pole, 0, 2.66 - (open ? 0 : 0.18), 0, 10));
  if (!open) { const s = mesh(new THREE.TorusGeometry(0.085, 0.014, 6, 20), pole, 0, 1.32, 0); s.rotation.x = Math.PI / 2; g.add(s); }
  else for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = cyl(0.008, 0.008, 0.86, pole, Math.cos(a) * 0.4, 2.2, Math.sin(a) * 0.4, 5); r.rotation.set(0, -a, -1.12, 'YXZ'); g.add(r); }
  g.rotation.z = (rand() - 0.5) * 0.09; const foot = cyl(0.23, 0.27, 0.11, once('footMat', () => paint(0x8f8d87, 0.95)), 0, 0.055, 0, 20); return group(g, foot, contact(open ? 2.4 : 0.9, open ? 2.4 : 0.9));
}

// ── 마을과 해녀 ─────────────────────────────────────────
/** 정낭: 제주 집 어귀의 돌기둥(정주석)과 나무 막대 세 개. 폭은 z 방향. */
export function jeongnang(w = 2.6) {
  const stone = once('postMat', () => surface('basalt', 0.6, 1.2)), dark = paint(0x121212, 1), log = once('logMat', () => paint(0x7a6550, 0.9)), g = group();
  for (const s of [-1, 1]) { g.add(box(0.3, 1.35, 0.24, stone, 0, 0.67, s * w / 2), contact(0.8, 0.7, 0, s * w / 2)); for (const y of [0.4, 0.75, 1.1]) { const o = cyl(0.062, 0.062, 0.25, dark, 0, y, s * w / 2, 14); o.rotation.x = Math.PI / 2; g.add(o); } }
  for (const [y, k] of [[0.4, 1], [0.75, 1], [1.1, 0.98]]) { const l = cyl(0.043, 0.052, w * k + 0.32, log, 0, y, 0, 10); l.rotation.x = Math.PI / 2 + (rand() - 0.5) * 0.02; g.add(l); } return g;
}
/** 제주 초가: 현무암 벽에 띠를 덮고 새끼줄을 바둑판처럼 얽은 낮은 지붕. */
export function choga(w = 7, d = 4.4) {
  const straw = once('strawMat', () => { const t = drawing(512, 512, (g, s) => { const r = dice(12); g.fillStyle = '#a08a5f'; g.fillRect(0, 0, s, s); for (let i = 0; i < 5200; i++) { const v = 0.65 + r() * 0.6; g.strokeStyle = `rgba(${168 * v},${144 * v},${98 * v},.5)`; g.lineWidth = 1.3; const x = r() * s, y = r() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 7, y + 24); g.stroke(); } g.strokeStyle = '#5d4b2f'; g.lineWidth = 7; for (let i = 0; i < 4; i++) { const p = (i + 0.5) * s / 4; g.beginPath(); g.moveTo(p, 0); g.lineTo(p, s); g.moveTo(0, p); g.lineTo(s, p); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3); return new THREE.MeshStandardMaterial({ map: t, roughness: 1 }); });
  const roof = new THREE.PlaneGeometry(2, 2, 40, 28).rotateX(-Math.PI / 2), p = roof.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = Math.max(0, 1 - x ** 4) ** 0.5 * Math.max(0, 1 - z * z) ** 0.55, e = Math.max(Math.abs(x), Math.abs(z)); p.setXYZ(i, x * (w / 2 + 0.55), 1.95 + q * 1.35 - (e > 0.97 ? 0.3 : 0), z * (d / 2 + 0.55)); } roof.computeVertexNormals();
  const wood = paint(0x4d3b2b, 0.85), g = group(box(w, 2.05, d, surface('basalt', 3.5, 1.2), 0, 1.02, 0), mesh(roof, straw), contact(w + 1, d + 1));
  for (const x of [-w * 0.24, w * 0.2]) g.add(box(1.15, 1.6, 0.08, wood, x, 0.88, d / 2 + 0.02), box(0.05, 1.5, 0.1, paint(0x2c2119, 0.9), x, 0.88, d / 2 + 0.03)); return g;
}
export const taewak = (s = 1) => { // 테왁: 물 위에 띄워 몸을 기대는 주황색 부표와 그물 망사리
  const net = once('netMat', () => { const t = drawing(256, 256, (g, w) => { g.strokeStyle = '#2f6b52'; g.lineWidth = 6; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + w, w); g.moveTo(i * 32, 0); g.lineTo(i * 32 - w, w); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 2); return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 }); });
  const ball = mesh(new THREE.SphereGeometry(0.21, 24, 16), paint(0xf0641e, 0.55), 0, 0, 0); ball.scale.y = 0.8; const ring = mesh(new THREE.TorusGeometry(0.27, 0.017, 8, 32), paint(0x9c7b4a, 0.8), 0, -0.05, 0); ring.rotation.x = Math.PI / 2;
  const g = group(ball, ring, mesh(new THREE.LatheGeometry([[0.27, -0.05], [0.25, -0.28], [0.19, -0.48], [0.07, -0.58], [0, -0.59]].map(([x, y]) => new THREE.Vector2(x, y)), 24), net)); g.scale.setScalar(s); return g;
};
const wetsuit = () => { const m = once('suitMat', () => paint(0x17191b, 0.55)), cap = (r, l, x, y, rz = 0) => { const q = mesh(new THREE.CapsuleGeometry(r, l, 6, 14), m, x, y, 0); q.scale.z = 0.42; q.rotation.z = rz; return q; }, g = group(cap(0.19, 0.3, 0, -0.36), cap(0.17, 0.12, 0, -0.62), cap(0.062, 0.46, -0.235, -0.42, -0.2), cap(0.062, 0.46, 0.235, -0.42, 0.2), cap(0.078, 0.6, -0.092, -1.02, -0.03), cap(0.078, 0.6, 0.092, -1.02, 0.03), cap(0.075, 0.03, 0, -0.1)); const belt = cyl(0.186, 0.186, 0.035, once('beltMat', () => paint(0xe07b2d, 0.6)), 0, -0.6, 0, 22); belt.scale.z = 0.46; g.add(belt); return g; };
/** 해녀탈의장. 문은 +z. 앞마당에 잠수복과 테왁이 걸려 있다. */
export function haenyeoHouse() {
  const W = 6.2, H = 2.5, D = 4, wall = paint(0xeee7d8, 0.92), trim = paint(0x2b7f88, 0.55), G = paint(0x33505a, 0.12, { metalness: 0.5 }), g = group(box(W, H, D, wall, 0, H / 2, 0), contact(W + 1, D + 1));
  // 아래쪽은 돌을 쌓아 두르고 위는 회벽
  for (const [len, x, z, ry] of [[2.9, -1.65, D / 2 + 0.05, Math.PI / 2], [1.5, 2.35, D / 2 + 0.05, Math.PI / 2], [D, W / 2 + 0.05, 0, 0], [D, -W / 2 - 0.05, 0, 0]]) g.add(at(pile(len, 0.92, (o, t, y, dx) => { o.position.set(dx, y, t); o.rotation.set(0, 0, 0); }, 14), x, 0, z, ry));
  const roof = new THREE.BufferGeometry(), a = W / 2 + 0.45, b = D / 2 + 0.45, r = W / 2 - 1.1, y0 = H - 0.05, y1 = H + 0.95, q = (...pts) => pts.flat(), tri = [q([-a, y0, b], [a, y0, b], [r, y1, 0]), q([-a, y0, b], [r, y1, 0], [-r, y1, 0]), q([a, y0, -b], [-a, y0, -b], [-r, y1, 0]), q([a, y0, -b], [-r, y1, 0], [r, y1, 0]), q([a, y0, b], [a, y0, -b], [r, y1, 0]), q([-a, y0, -b], [-a, y0, b], [-r, y1, 0])];
  roof.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3)); roof.computeVertexNormals(); g.add(mesh(roof, paint(0xc2602f, 0.75, { side: THREE.DoubleSide })), box(a * 2, 0.12, b * 2, paint(0xd8d0bf, 0.9), 0, H - 0.08, 0));
  g.add(box(1.16, 2.05, 0.1, trim, 0.85, 1.02, D / 2 + 0.02), box(0.98, 1.92, 0.08, paint(0x8fb9b4, 0.6), 0.85, 0.98, D / 2 + 0.05), box(0.05, 0.22, 0.06, paint(0xd8d8d2, 0.3, { metalness: 0.7 }), 1.22, 1, D / 2 + 0.12));
  for (const [x, w] of [[-1.7, 1.5], [2.45, 0.8]]) g.add(box(w + 0.14, 0.84, 0.08, trim, x, 1.5, D / 2 + 0.02), box(w, 0.7, 0.08, G, x, 1.5, D / 2 + 0.04), box(0.05, 0.7, 0.1, trim, x, 1.5, D / 2 + 0.045));
  const s = textPanel('해녀탈의장', { w: 2.3, h: 0.44, bg: '#2b7f88', size: 130 }); s.position.set(-1.5, 2.17, D / 2 + 0.06); g.add(s);
  const pipe = paint(0x9aa3a5, 0.4, { metalness: 0.6 }); for (const x of [-3.1, 0]) g.add(cyl(0.03, 0.03, 1.85, pipe, x, 0.92, 3.9, 8)); const bar = cyl(0.025, 0.025, 3.3, pipe, -1.55, 1.8, 3.9, 8); bar.rotation.z = Math.PI / 2; g.add(bar, contact(3.6, 0.7, -1.55, 3.9));
  for (let i = 0; i < 4; i++) { const c = wetsuit(); c.position.set(-2.7 + i * 0.72, 1.78, 3.9); c.rotation.y = (rand() - 0.5) * 0.5; g.add(c); }
  for (const [x, y, z, k] of [[0.35, 0.62, 3.6, 1], [2.1, 1.12, D / 2 + 0.36, 0.9], [2.75, 1.05, D / 2 + 0.38, 1], [0.95, 0.6, 3.75, 0.9]]) g.add(at(taewak(k), x, y, z)); g.add(contact(1.4, 0.8, 0.65, 3.65));
  return g;
}

// ── 점자블록 ───────────────────────────────────────────
// 한 장이 30cm. 선형은 길을 따라가라는 뜻, 점형은 멈추거나 살피라는 뜻이다.
const TILE = 0.3;
const tileGeo = (dots) => once('tile' + dots, () => { const parts = [new THREE.BoxGeometry(TILE - 0.006, 0.03, TILE - 0.006)]; if (dots) for (let i = 0; i < 36; i++) { const c = new THREE.CylinderGeometry(0.011, 0.0165, 0.007, 8); c.translate((i % 6 - 2.5) * 0.048, 0.018, ((i / 6 | 0) - 2.5) * 0.048); parts.push(c); } else for (let i = 0; i < 4; i++) { const c = new THREE.CylinderGeometry(0.0125, 0.0185, 0.27, 4, 1); c.rotateY(Math.PI / 4); c.rotateX(Math.PI / 2); c.scale(1, 0.45, 1); c.translate((i - 1.5) * 0.072, 0.0165, 0); parts.push(c); } return merge(parts); });
const tileMat = () => once('tileMat', () => paint(0xe3ac22, 0.78));
function tiles(list) {
  const g = new THREE.Group(), o = new THREE.Object3D(), c = new THREE.Color();
  for (const dots of [false, true]) { const l = list.filter((t) => !!t.dots === dots); if (!l.length) continue; const m = new THREE.InstancedMesh(tileGeo(dots), tileMat(), l.length);
    l.forEach((t, i) => { o.position.set(t.x, t.y ?? 0.006, t.z); o.rotation.set(t.rx || 0, t.ry || 0, t.rz || 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const v = (0.84 + rand() * 0.22) * (t.worn ?? 1); m.setColorAt(i, c.setRGB(v, v * 0.985, v * (t.worn ? 1.25 : 0.96))); }); m.receiveShadow = true; m.castShadow = false; g.add(m); }
  return g;
}
/** 이어진 점자블록. 폭 60cm. ends로 처음과 끝에 점형 블록을 놓는다. */
export function tactileLine(x, z0, z1, { start = false, end = false } = {}) {
  const n = Math.round((z0 - z1) / TILE), list = []; for (let i = 0; i < n; i++) for (const s of [-1, 1]) list.push({ x: x + s * TILE / 2, z: z0 - (i + 0.5) * TILE, dots: (start && i < 2) || (end && i >= n - 2) }); return tiles(list);
}
/** 깨지고 끊긴 점자블록. 빠진 자리에는 시멘트 바닥이 드러난다. */
export function brokenTactile(x, z0, z1) {
  const n = Math.round((z0 - z1) / TILE), list = [], shards = new THREE.Group(), bed = once('bedMat', () => paint(0x6e6a62, 1));
  const shapes = once('shards', () => [[[-1, -1], [0.15, -1], [-0.1, 0.1], [-1, 0.35]], [[0.28, -1], [1, -1], [1, 0.2], [0.05, 0]], [[-1, 0.5], [-0.05, 0.22], [0.2, 1], [-1, 1]], [[0.12, 0.15], [1, 0.35], [1, 1], [0.36, 1]]].map((p) => { const s = new THREE.Shape(p.map(([a, b]) => new THREE.Vector2(a * 0.147, b * 0.147))); return new THREE.ExtrudeGeometry(s, { depth: 0.028, bevelEnabled: false }).rotateX(-Math.PI / 2); }));
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const px = x + s * TILE / 2, pz = z0 - (i + 0.5) * TILE, k = rand(), mid = Math.abs(i / (n - 1) - 0.5) < 0.2;
    if (k < 0.2 && !mid) list.push({ x: px, z: pz, worn: 0.8 });
    else if (k < 0.42 && !mid) list.push({ x: px + (rand() - 0.5) * 0.02, z: pz, y: 0.012, rx: (rand() - 0.5) * 0.13, rz: (rand() - 0.5) * 0.13, ry: (rand() - 0.5) * 0.1, worn: 0.75 });
    else {
      const b = box(TILE, 0.012, TILE, bed, px, 0.002, pz); b.castShadow = false; shards.add(b);
      const keep = mid ? 0.12 : k < 0.75 ? 0.8 : 0.25; shapes.forEach((geo) => { if (rand() > keep) return; const m = mesh(geo, tileMat(), px + (rand() - 0.5) * 0.05, 0.004, pz + (rand() - 0.5) * 0.05); m.rotation.set((rand() - 0.5) * 0.14, (rand() - 0.5) * 0.35, (rand() - 0.5) * 0.14); shards.add(m); });
    }
  }
  return group(tiles(list), shards);
}
