import * as THREE from 'three';
import { contact, paint, textPanel } from './materials.js';
import { box, cyl, group, mesh } from './props.js';
import { merge, soften, once } from './jeju.js';

// 차량 세 대: 저상버스(경사판), 장애인 콜택시(뒷문 리프트), 렌트카(핸드컨트롤).
// 옆모습 선(z, y)을 따라 얇은 껍데기를 만들어 속이 비어 있다. 앞이 -z.
const V2 = THREE.Vector2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = THREE.MathUtils.lerp;
const M = {
  glass: () => paint(0x16252c, 0.09, { transparent: true, opacity: 0.46, metalness: 0.1, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false }), dark: () => paint(0x1b1f21, 0.7), trim: () => paint(0x2c3235, 0.55), chrome: () => paint(0xc9cfd1, 0.22, { metalness: 0.85 }), tyre: () => paint(0x17181a, 0.95),
  floor: () => paint(0x646d70, 0.85), seat: () => paint(0x35586b, 0.92), yellow: () => paint(0xf0b429, 0.5), red: () => paint(0xc9281c, 0.35, { emissive: 0x7a1007, emissiveIntensity: 0.55 }), lampW: () => paint(0xfdf8ea, 0.15, { emissive: 0xffeec0, emissiveIntensity: 0.55 }), lampR: () => paint(0xb01c14, 0.2, { emissive: 0x6e0d06, emissiveIntensity: 0.6 }), white: () => paint(0xf3f2ec, 0.32, { side: THREE.DoubleSide, metalness: 0.05 }), plate: () => paint(0xf5f5f0, 0.5), belt: () => paint(0x23282b, 0.8), light: () => paint(0xfffaf0, 0.4, { emissive: 0xfff0d2, emissiveIntensity: 0.9 }),
};
const mat = (n) => once('car:' + n, M[n]);
const skinPaint = (color, extra = {}) => paint(color, 0.24, { metalness: 0.18, side: THREE.DoubleSide, shadowSide: THREE.BackSide, envMapIntensity: 1.2, ...extra });

/** 같은 재질끼리 하나로 합쳐 그리는 횟수를 줄이는 조립통 */
class Kit {
  parts = new Map();
  add(name, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { if (rx || ry || rz) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))); geo.translate(x, y, z); if (!this.parts.has(name)) this.parts.set(name, []); this.parts.get(name).push(geo); return this; }
  box(name, w, h, d, x, y, z, rx, ry, rz) { return this.add(name, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); }
  soft(name, w, h, d, x, y, z, r = 0.04, rx, ry, rz) { return this.add(name, softBox(w, h, d, r), x, y, z, rx, ry, rz); }
  rod(name, r, a, b, seg = 8) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); return this.add(name, g, ...A.add(B).multiplyScalar(0.5).toArray()); }
  bake() { const o = {}; for (const [n, l] of this.parts) o[n] = merge(l); return o; }
}
const assemble = (geos, custom = {}) => group(Object.entries(geos).map(([n, g]) => mesh(g, custom[n] || mat(n))));
/** 모서리가 둥근 상자 */
export function softBox(w, h, d, r = 0.04) {
  r = Math.min(r, w / 2.01, h / 2.01, d / 2.01); const g = new THREE.BoxGeometry(w, h, d, 4, 4, 4).toNonIndexed(), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3(), H = [w / 2, h / 2, d / 2], step = (x, half) => { const s = Math.sign(x), a = Math.abs(x) / half; return a < 0.01 ? 0 : s * (a > 0.9 ? half : half - r); };
  for (let i = 0; i < p.count; i++) { v.set(step(p.getX(i), H[0]), step(p.getY(i), H[1]), step(p.getZ(i), H[2])); c.set(clamp(v.x, -H[0] + r, H[0] - r), clamp(v.y, -H[1] + r, H[1] - r), clamp(v.z, -H[2] + r, H[2] - r)); v.sub(c); if (v.lengthSq() > 1e-9) v.setLength(r); v.add(c); p.setXYZ(i, v.x, v.y, v.z); }
  return soften(g, 0.92);
}

// ── 껍데기 만들기 ──
function refine(pos, max) { // 긴 변을 반씩 쪼개 곡면을 만들 수 있게 한다
  const out = [], stack = []; for (let i = 0; i < pos.length; i += 9) stack.push(pos.slice(i, i + 9));
  while (stack.length) {
    const t = stack.pop(), e = (a, b) => (t[a * 3] - t[b * 3]) ** 2 + (t[a * 3 + 1] - t[b * 3 + 1]) ** 2, l = [e(0, 1), e(1, 2), e(2, 0)], k = l.indexOf(Math.max(...l));
    if (l[k] <= max * max) { out.push(...t); continue; }
    const P = (i) => t.slice(i * 3, i * 3 + 3), a = P(k), b = P((k + 1) % 3), c = P((k + 2) % 3), m = a.map((v, i) => (v + b[i]) / 2); stack.push([...a, ...m, ...c], [...m, ...b, ...c]);
  }
  return out;
}
const flat = (pts, holes = []) => { const s = new THREE.Shape(pts.map((p) => new V2(...p))); s.holes = holes.map((h) => new THREE.Path(h.map((p) => new V2(...p)))); const g = new THREE.ShapeGeometry(s, 6).toNonIndexed(); return Array.from(g.attributes.position.array); };
function outward(pos, mid) { // 모든 면이 바깥을 보게 한다
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 9) { a.fromArray(pos, i); b.fromArray(pos, i + 3); c.fromArray(pos, i + 6); n.copy(b).sub(a).cross(c.clone().sub(a)); const m = a.clone().add(b).add(c).divideScalar(3); m.x -= 0; m.y -= mid[1]; m.z -= clamp(m.z, mid[0], mid[2]); if (n.dot(m) < 0) { b.toArray(pos, i + 6); c.toArray(pos, i + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
}
/** W 폭, top 옆모습 선, belt 위로 갈수록 좁아지는 정도 tumble, 모서리 둥글기 inset */
function shell({ W, top, belt, tumble, inset = 0.06, round = 0.12, mid }) {
  const dist = (z, y) => { let d = 9; for (let i = 1; i < top.length; i++) { const [a, b] = top[i - 1], [c, e] = top[i], dx = c - a, dy = e - b, t = clamp(((z - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1)); d = Math.min(d, Math.hypot(z - a - dx * t, y - b - dy * t)); } return d; };
  const X = (z, y) => { const e = 1 - Math.min(1, dist(z, y) / round); return W / 2 - tumble * Math.max(0, y - belt) - 0.05 * clamp((belt * 0.75 - y) / belt) ** 2 - inset * e * e; };
  return {
    X,
    side(s, pts, holes, off = 0, max = 0.16) { const p = refine(flat(pts, holes), max), o = []; for (let i = 0; i < p.length; i += 3) o.push(s * (X(p[i], p[i + 1]) + off), p[i + 1], p[i]); return outward(o, mid); },
    strip(pts, bulge = 0.04, off = 0) {
      const line = []; pts.forEach((p, i) => { if (!i) { line.push(p); return; } const q = pts[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.2)); for (let k = 1; k <= n; k++) line.push([lerp(q[0], p[0], k / n), lerp(q[1], p[1], k / n)]); });
      const N = 12, rows = line.map(([z, y], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nz = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, w = X(z, y); return Array.from({ length: N + 1 }, (_, j) => { const u = Math.sin((j / N - 0.5) * Math.PI), k = bulge * (1 - Math.abs(u) ** 5) + off; return [u * w, y + ny * k, z + nz * k]; }); }), o = [];
      for (let i = 1; i < rows.length; i++) for (let j = 1; j <= N; j++) { const a = rows[i - 1][j - 1], b = rows[i - 1][j], c = rows[i][j], d = rows[i][j - 1]; o.push(...a, ...b, ...c, ...a, ...c, ...d); }
      return outward(o, mid);
    },
  };
}
const arch = (z, r, y = 0.28) => Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [z + Math.cos(a) * r, Math.max(y, 0.33 + Math.sin(a) * r)]; }); // 뒤에서 앞으로

/** 바퀴. 축은 x. */
const wheelGeo = (r, w) => once(`wheel${r}:${w}`, () => {
  const k = new Kit(), t = [[r * 0.64, -w / 2], [r * 0.9, -w / 2], [r * 0.975, -w * 0.4], [r, -w * 0.22], [r, w * 0.22], [r * 0.975, w * 0.4], [r * 0.9, w / 2], [r * 0.64, w / 2]].map((p) => new V2(...p));
  k.add('tyre', new THREE.LatheGeometry(t, 36), 0, 0, 0, 0, 0, Math.PI / 2);
  k.add('chrome', new THREE.LatheGeometry([[r * 0.64, -w * 0.46], [r * 0.58, -w * 0.4], [r * 0.56, 0], [r * 0.58, w * 0.4], [r * 0.64, w * 0.46]].map((p) => new V2(...p)), 32), 0, 0, 0, 0, 0, Math.PI / 2).add('dark', new THREE.CylinderGeometry(r * 0.57, r * 0.57, w * 0.5, 24), 0, 0, 0, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7, b = softBox(w * 0.12, r * 0.5, r * 0.13, 0.012); b.translate(0, r * 0.33, 0); b.rotateX(a); k.add('chrome', b, s * w * 0.33); } k.add('chrome', new THREE.CylinderGeometry(r * 0.15, r * 0.17, w * 0.12, 16), s * w * 0.36, 0, 0, 0, 0, Math.PI / 2); }
  return k.bake();
});
export function wheel(r = 0.45, w = 0.26) { return assemble(wheelGeo(r, w)); }
const wheels = (g, list, r, w) => { const all = list.map(([x, z]) => { const o = wheel(r, w); o.position.set(x, r, z); g.add(o); return o; }); return (d) => all.forEach((o) => { o.rotation.x -= d / r; }); };
/** 판 없이 글자만 차체에 붙인다 */
function letters(p, color) { const c = p.material.map.image, g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), bg = [d.data[0], d.data[1], d.data[2]]; for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] = clamp((Math.abs(d.data[i] - bg[0]) + Math.abs(d.data[i + 1] - bg[1]) + Math.abs(d.data[i + 2] - bg[2])) / 380) * 255; g.putImageData(d, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); p.material.transparent = true; p.material.polygonOffset = true; p.material.polygonOffsetFactor = -2; }
const text = (g, lines, opt, x, y, z, ry = 0) => { const p = textPanel(lines, opt); p.position.set(x, y, z); p.rotation.y = ry; p.castShadow = false; g.add(p); return p; };
function seatAt(k, x, y, z, w = 0.46, name = 'seat') { k.box('dark', w * 0.55, 0.34, 0.3, x, y - 0.2, z + 0.02); k.soft(name, w, 0.13, 0.46, x, y, z, 0.05).soft(name, w, 0.62, 0.11, x, y + 0.34, z + 0.24, 0.05, 0.16).soft(name, w * 0.6, 0.17, 0.09, x, y + 0.74, z + 0.31, 0.04, 0.16); }

// ── 저상버스 ──
const BUS = { W: 2.45, F: 0.34, L: 5.3 };
const busGeo = () => once('busGeo', () => {
  const { W, F, L } = BUS, k = new Kit(), front = [[-L + 0.1, 0.28], [-L + 0.02, 0.8], [-L, 1.18]], shield = [[-L, 1.18], [-L + 0.05, 1.9], [-L + 0.16, 2.5]], head = [[-L + 0.16, 2.5], [-L + 0.26, 2.8], [-L + 0.5, 2.97]], roof = [[-L + 0.5, 2.97], [0, 3.0], [L - 0.4, 2.97]], tail = [[L - 0.4, 2.97], [L - 0.14, 2.82], [L - 0.06, 2.45]], rg = [[L - 0.06, 2.45], [L, 1.75]], back = [[L, 1.75], [L + 0.02, 1.1], [L - 0.04, 0.28]];
  const S = shell({ W, top: [...front, ...shield, ...head, ...roof, ...tail, ...rg, ...back], belt: 1.25, tumble: 0.035, inset: 0.09, round: 0.2, mid: [-L + 0.8, 1.5, L - 0.8] });
  const arches = (f) => [...arch(3.25, 0.58), ...arch(-3.3, 0.58)].filter(f || (() => true)), low = (a, b, list) => [[a, 1.28], [b, 1.28], ...(b === L ? [[L, 1.75], [L + 0.02, 1.1], [L - 0.04, 0.28]].slice(1) : [[b, 0.28]]), ...list, ...(a === -L ? [[-L + 0.1, 0.28], [-L + 0.02, 0.8], [-L, 1.18], [-L + 0.007, 1.28]] : [[a, 0.28]])];
  // 아래쪽 차체: 왼쪽은 앞문과 가운데 문 자리를 비운다
  const lower = [S.strip(front, 0.05), S.strip(back, 0.05), S.side(1, low(-L, L, arches()), [], 0, 0.3)];
  lower.push(S.side(-1, low(-L, -4.72, []), [], 0, 0.3), S.side(-1, low(-3.55, -0.68, arch(-2.75, 0.01).slice(0, 0)), [], 0, 0.3), S.side(-1, low(0.68, L, arch(3.25, 0.58)), [], 0, 0.3));
  k.add('body', soften(merge(lower), 0.85));
  // 유리 띠와 기둥
  const band = [[-L + 0.007, 1.28], [L, 1.28], [L, 1.75], [L - 0.06, 2.45], [L - 0.09, 2.52], [-L + 0.17, 2.52], [-L + 0.05, 1.9]], pane = (a, b) => [[a, 1.36], [b, 1.36], [b, 2.44], [a, 2.44]];
  const right = [-4.85, -3.5, -2.1, -0.7, 0.7, 2.1, 3.5].map((z) => pane(z + 0.05, z + 1.33)), left = [[-3.45, -2.12], [-2.04, -0.76], [0.78, 2.1], [2.18, 3.5], [3.58, 4.83]].map(([a, b]) => pane(a, b)), doorway = (a, b) => [[a, 1.29], [b, 1.29], [b, 2.44], [a, 2.44]];
  k.add('trim', soften(merge([S.side(1, band, right, 0, 0.3), S.side(-1, band, [...left, doorway(-4.7, -3.57), doorway(-0.66, 0.66)], 0, 0.3)]), 0.3)); for (const p of right) k.add('glass', S.side(1, p, [], -0.012, 0.6)); for (const p of [...left]) k.add('glass', S.side(-1, p, [], -0.012, 0.6));
  k.add('glass', S.strip(shield, 0.07)).add('glass', S.strip(rg, 0.05));
  const upper = [[-L + 0.17, 2.52], [L - 0.09, 2.52], [L - 0.14, 2.82], [L - 0.4, 2.97], [0, 3.0], [-L + 0.5, 2.97], [-L + 0.26, 2.8]]; k.add('white', soften(merge([S.side(1, upper, [], 0, 0.3), S.side(-1, upper, [], 0, 0.3), S.strip(head, 0.05), S.strip(roof, 0.03), S.strip(tail, 0.05)]), 0.85));
  k.soft('white', 1.7, 0.24, 2.6, 0, 3.12, -1.6, 0.09).soft('white', 1.5, 0.2, 1.3, 0, 3.1, 2.5, 0.08); // 냉방기
  for (const s of [-1, 1]) { k.soft('lampW', 0.36, 0.15, 0.08, s * 0.86, 0.78, -L - 0.02, 0.04).soft('lampR', 0.13, 0.5, 0.06, s * 1.0, 1.0, L + 0.05, 0.03).soft('yellow', 0.13, 0.13, 0.06, s * 1.0, 1.36, L + 0.05, 0.03).rod('trim', 0.022, [s * 1.12, 2.45, -L + 0.12], [s * 1.42, 2.2, -L - 0.22]).soft('trim', 0.2, 0.42, 0.1, s * 1.42, 1.98, -L - 0.22, 0.04); }
  k.box('trim', W - 0.34, 0.16, 0.04, 0, 0.42, -L + 0.0).box('plate', 0.44, 0.15, 0.02, 0, 0.6, -L - 0.055).box('plate', 0.44, 0.15, 0.02, 0, 0.62, L + 0.07).rod('trim', 0.012, [-0.5, 1.24, -L - 0.09], [0.1, 1.95, -L - 0.03]).rod('trim', 0.012, [0.5, 1.24, -L - 0.09], [1.0, 1.9, -L - 0.02]);
  // 실내
  k.box('floor', W - 0.16, 0.05, L * 2 - 0.4, 0, F - 0.025, 0).box('dark', W - 0.2, 0.1, L * 2 - 0.6, 0, F - 0.12, 0).box('white', W - 0.3, 0.03, L * 2 - 1, 0, 2.86, 0).box('light', 0.14, 0.03, 8.4, -0.45, 2.835, 0).box('light', 0.14, 0.03, 8.4, 0.45, 2.835, 0);
  for (let i = 0; i < 5; i++) for (const x of [0.88, 0.42]) seatAt(k, x, F + 0.46, 1.55 + i * 0.78, 0.42); for (let i = 0; i < 4; i++) seatAt(k, -0.86, F + 0.46, 1.75 + i * 0.86, 0.42); for (let i = 0; i < 2; i++) seatAt(k, 0.86, F + 0.46, -2.7 + i * 0.86, 0.42); seatAt(k, 0.55, F + 0.55, -4.2, 0.5, 'dark');
  for (const x of [-0.77, 0.77]) for (const z of [-3.3, 3.25]) k.soft('trim', 0.26, 0.62, 1.24, x, F + 0.3, z, 0.08); // 바퀴집
  k.soft('trim', 1.5, 0.75, 0.35, 0.3, F + 0.55, -4.95, 0.1).add('dark', new THREE.TorusGeometry(0.24, 0.022, 8, 28), 0.55, F + 1.02, -4.66, -0.85);
  for (const [x, z] of [[-0.95, 0.78], [-0.95, -0.78], [0.15, 1.1], [0.15, -1.15], [-0.6, 2.6], [0.15, -2.6]]) k.rod('yellow', 0.018, [x, F, z], [x, 2.85, z]); for (const x of [-0.5, 0.55]) k.rod('chrome', 0.016, [x, 2.45, -3.4], [x, 2.45, 4.6]);
  for (let i = 0; i < 9; i++) for (const x of [-0.5, 0.55]) k.add('yellow', new THREE.TorusGeometry(0.055, 0.009, 6, 16), x, 2.24, -2.8 + i * 0.8).box('dark', 0.02, 0.15, 0.03, x, 2.37, -2.8 + i * 0.8);
  // 휠체어 자리: 파란 바닥, 등받이판, 손잡이
  k.add('zone', new THREE.BoxGeometry(1.0, 0.012, 1.45), 0.6, F + 0.008, 0).soft('seat', 0.46, 0.85, 0.09, 0.62, F + 0.95, 0.72, 0.04).rod('yellow', 0.02, [1.1, F + 0.82, -0.62], [1.1, F + 0.82, 0.6]).rod('yellow', 0.02, [1.1, F + 0.82, -0.62], [1.17, F + 0.82, -0.7]);
  return k.bake();
});
const leafGeo = () => once('busLeaf', () => { const k = new Kit(); for (const [w, h, x, y] of [[0.05, 2.06, 0, 1.03]]) k.box('trim', 0.04, h, w, 0, y, -0.3).box('trim', 0.04, h, w, 0, y, 0.3).box('trim', 0.04, 0.09, 0.62, 0, 0.05, 0).box('trim', 0.04, 0.07, 0.62, 0, 2.03, 0).box('glass', 0.015, 1.9, 0.56, 0, 1.05, 0).rod('yellow', 0.013, [0.05, 0.75, 0.2], [0.05, 1.45, 0.2]); return k.bake(); });
/** 저상버스. 문은 왼쪽(-x). 가운데 문에서 경사판이 나온다. */
export function lowFloorBus() {
  const { W, F, L } = BUS, x = -W / 2, wheelchair = paint(0x2b6ea8, 0.75), g = assemble(busGeo(), { body: skinPaint(0x1f86a8), zone: wheelchair });
  const roll = wheels(g, [[1.06, -3.3], [-1.06, -3.3], [1.06, 3.25], [-1.06, 3.25]], 0.47, 0.28);
  text(g, ['표선 방면', '저상버스'], { w: 1.5, h: 0.34, bg: '#101416', fg: '#ffb53b', size: 78 }, x - 0.0, 2.69, 1.7, -Math.PI / 2); text(g, '휠체어 타는 문', { w: 1.2, h: 0.24, bg: '#1d5f9e', size: 120 }, x - 0.0, 2.69, 0, -Math.PI / 2);
  text(g, '표선  저상버스', { w: 1.6, h: 0.27, bg: '#101416', fg: '#ffb53b', size: 118 }, 0, 2.66, -L + 0.06, Math.PI); const livery = text(g, '모두를 태우는 버스', { w: 1.9, h: 0.27, size: 104 }, x + 0.004, 2.69, 3.62, -Math.PI / 2); letters(livery, '#1f6f8c');
  // 문짝: 0이면 닫힘, 1이면 옆으로 비켜 열림
  const leaves = [[-4.42, -1], [-3.84, 1], [-0.32, -1], [0.32, 1]].map(([z, s]) => { const l = assemble(leafGeo()); l.position.set(x + 0.02, F + 0.04, z); g.add(l); return { l, z, s }; });
  const door = (k, first = 2) => leaves.slice(first, first + 2).forEach(({ l, z, s }) => { l.position.z = z + s * 0.62 * k; l.position.x = x + 0.02 - Math.sin(Math.min(1, k * 2.4) * Math.PI / 2) * 0.09; });
  // 경사판: 문턱에 경첩, 0이면 접힘 1이면 펼침
  const hinge = new THREE.Group(); hinge.position.set(x + 0.02, F, 0); const plate = new Kit(); plate.box('chrome', 1.25, 0.035, 1.1, -0.625, 0, 0).box('yellow', 1.25, 0.055, 0.045, -0.625, 0.02, 0.53).box('yellow', 1.25, 0.055, 0.045, -0.625, 0.02, -0.53).box('yellow', 0.07, 0.038, 1.1, -1.215, 0.001, 0); for (let i = 0; i < 9; i++) plate.box('trim', 0.03, 0.037, 0.92, -0.14 - i * 0.12, 0.002, 0); hinge.add(assemble(plate.bake())); g.add(hinge);
  // 고정벨트 네 줄과 허리벨트, 하차벨
  const b = new Kit(), cx = 0.43, y = F + 0.03; for (const [sx, z, ex, ez] of [[-0.42, -0.72, -0.24, -0.4], [0.42, -0.72, 0.24, -0.4], [-0.42, 0.66, -0.22, 0.22], [0.42, 0.66, 0.22, 0.22]]) b.rod('yellow', 0.014, [cx + sx, y, z], [cx + ex, F + 0.36, ez], 6).soft('dark', 0.07, 0.04, 0.12, cx + sx, y, z, 0.015).soft('red', 0.05, 0.05, 0.07, cx + (sx + ex) / 2, (y + F + 0.36) / 2, (z + ez) / 2, 0.012); b.rod('yellow', 0.017, [1.12, F + 0.95, 0.35], [cx - 0.15, F + 0.58, -0.12], 6);
  const belts = assemble(b.bake()); belts.visible = false; const bellMat = paint(0xd8261a, 0.35, { emissive: 0xff3a22, emissiveIntensity: 0.25 }), bell = group(mesh(softBox(0.05, 0.15, 0.11, 0.02), mat('white')), mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 20).rotateZ(Math.PI / 2), bellMat, -0.03, 0, 0)); bell.position.set(1.1, F + 1.05, -0.3); g.add(belts, bell); text(g, '하차벨', { w: 0.22, h: 0.09, bg: '#c9281c', size: 330 }, 1.12, F + 1.2, -0.3, -Math.PI / 2);
  g.userData = { floor: F, doorX: x, roll, door, belts: (on) => { belts.visible = on; }, bell: (k) => { bellMat.emissiveIntensity = 0.25 + k * 2.2; }, set(k, drop = F) { const down = Math.asin(Math.min(1, drop / 1.25)); hinge.rotation.z = lerp(-Math.PI / 2 * 0.96, down, k); hinge.visible = k > 0.01; } };
  g.userData.set(0); door(0, 0); door(0); g.add(contact(W + 0.7, L * 2 + 0.8)); return g;
}

// ── 장애인 콜택시 ──
const VAN = { W: 1.95, F: 0.5, L: 2.45 };
const vanGeo = () => once('vanGeo', () => {
  const { W, F, L } = VAN, k = new Kit(), bump = [[-L + 0.1, 0.28], [-L - 0.0, 0.5], [-L + 0.02, 0.78], [-L + 0.16, 0.98]], hood = [[-L + 0.16, 0.98], [-1.95, 1.1], [-1.62, 1.18]], shield = [[-1.62, 1.18], [-0.86, 1.98]], roof = [[-0.86, 1.98], [-0.4, 2.12], [0.5, 2.18], [1.7, 2.17], [L - 0.05, 2.12]];
  const S = shell({ W, top: [...bump, ...hood, ...shield, ...roof], belt: 1.15, tumble: 0.13, inset: 0.08, round: 0.17, mid: [-L + 0.9, 1.05, L - 0.2] });
  const outline = [...bump, ...hood, ...shield, ...roof, [L, 1.5], [L, 0.28], ...arch(1.5, 0.42), ...arch(-1.55, 0.42)], win = [[[-1.28, 1.2], [-0.74, 1.78], [-0.36, 1.9], [-0.36, 1.2]], [[-0.24, 1.2], [-0.24, 1.92], [1.0, 1.97], [1.0, 1.2]], [[1.12, 1.2], [1.12, 1.97], [2.12, 1.94], [2.2, 1.24]]];
  k.add('body', soften(merge([S.side(1, outline, win), S.side(-1, outline, win), S.strip(bump, 0.07), S.strip(hood, 0.05), S.strip(roof, 0.04)]), 0.88)); k.add('glass', S.strip(shield, 0.06)); for (const s of [-1, 1]) for (const w of win) k.add('glass', S.side(s, w, [], -0.012));
  for (const s of [-1, 1]) {
    k.add('stripe', S.side(s, [[-1.05, 0.84], [2.4, 0.84], [2.4, 0.94], [-1.05, 0.94]], [], 0.004)); for (const z of [-1.02, -0.3, 1.06]) k.add('trim', S.side(s, [[z, 0.36], [z + 0.012, 0.36], [z + 0.012, 1.19], [z, 1.19]], [], 0.003)); for (const z of [-0.45, -0.12]) k.soft('chrome', 0.03, 0.035, 0.16, s * (W / 2 + 0.012), 1.05, z, 0.012);
    k.soft('lampW', 0.32, 0.14, 0.16, s * 0.7, 0.83, -L + 0.03, 0.05).soft('lampR', 0.1, 0.52, 0.07, s * 0.89, 1.22, L + 0.0, 0.03).soft('body', 0.09, 0.17, 0.13, s * 1.06, 1.27, -1.12, 0.04).soft('trim', 0.12, 1.72, 0.06, s * 0.87, 1.2, L - 0.02, 0.02).soft('trim', 0.03, 0.07, 3.4, s * 0.93, 0.31, 0, 0.012);
  }
  k.box('trim', 1.1, 0.17, 0.05, 0, 0.5, -L - 0.055).box('plate', 0.44, 0.13, 0.02, 0, 0.68, -L - 0.065).box('trim', W - 0.22, 0.14, 0.08, 0, 0.4, L).soft('trim', W - 0.16, 0.09, 0.08, 0, 2.08, L - 0.03, 0.03);
  k.box('floor', W - 0.18, 0.05, 3.3, 0, F - 0.03, 0.75).box('dark', W - 0.2, 0.1, 4.1, 0, F - 0.13, 0.2).box('dark', W - 0.24, 0.5, 0.35, 0, 1.0, -1.35).add('dark', new THREE.TorusGeometry(0.18, 0.018, 8, 26), -0.42, 1.2, -1.1, -0.45); for (const x of [-0.42, 0.42]) seatAt(k, x, F + 0.35, -0.72, 0.5, 'dark'); seatAt(k, 0.5, F + 0.35, 0.28, 0.46);
  for (const x of [-0.42, 0.42]) k.box('chrome', 0.045, 0.014, 2.2, x, F + 0.004, 1.2); k.rod('yellow', 0.018, [-0.86, F + 0.75, 0.4], [-0.86, F + 0.75, 2.0]);
  return k.bake();
});
/** 뒷문 리프트가 있는 장애인 콜택시. */
export function liftVan() {
  const { W, F, L } = VAN, white = skinPaint(0xf3f2ec), g = assemble(vanGeo(), { body: white, stripe: paint(0xf0b429, 0.4, { side: THREE.DoubleSide }) });
  const roll = wheels(g, [[0.85, -1.55], [-0.85, -1.55], [0.85, 1.5], [-0.85, 1.5]], 0.34, 0.22);
  for (const s of [-1, 1]) letters(text(g, '장애인 콜택시', { w: 1.5, h: 0.24, size: 140 }, s * (W / 2 + 0.006), 0.66, 0.3, s * Math.PI / 2), '#1d4d63');
  const cap = group(mesh(softBox(0.62, 0.15, 0.2, 0.05), mat('light'))); cap.position.set(0, 2.27, -0.35); g.add(cap); text(cap, '콜택시', { w: 0.5, h: 0.11, bg: '#fff3d6', fg: '#1d4d63', size: 190 }, 0, 0, 0.103); text(cap, '콜택시', { w: 0.5, h: 0.11, bg: '#fff3d6', fg: '#1d4d63', size: 190 }, 0, 0, -0.103, Math.PI);
  // 위로 열리는 뒷문
  const hatch = new THREE.Group(), h = new Kit(); hatch.position.set(0, 2.12, L); h.soft('body', W - 0.32, 0.95, 0.07, 0, -1.22, 0.02, 0.03).soft('body', W - 0.36, 0.1, 0.07, 0, -0.06, 0, 0.03).soft('body', 0.12, 0.72, 0.07, -0.74, -0.42, 0.01, 0.03).soft('body', 0.12, 0.72, 0.07, 0.74, -0.42, 0.01, 0.03).box('glass', 1.38, 0.66, 0.02, 0, -0.42, 0.01).box('plate', 0.44, 0.14, 0.02, 0, -1.2, 0.065); hatch.add(assemble(h.bake(), { body: white })); g.add(hatch);
  // 리프트: 접으면 뒤쪽에 세워지고, 펴면 바닥까지 내려온다
  const lift = new THREE.Group(), p = new Kit(); p.box('trim', 1.04, 0.045, 1.3, 0, 0, 0.7); for (let i = 0; i < 10; i++) p.box('chrome', 0.94, 0.01, 0.035, 0, 0.026, 0.16 + i * 0.12); for (const s of [-1, 1]) p.box('yellow', 0.04, 0.1, 1.3, s * 0.52, 0.05, 0.7); lift.add(assemble(p.bake())); const flap = mesh(new THREE.BoxGeometry(1.0, 0.03, 0.2).translate(0, 0, 0.1), mat('yellow'), 0, 0, 1.35); lift.add(flap); lift.position.set(0, 0.05, L + 0.04); g.add(lift);
  const arms = [-1, 1].map((s) => { const a = mesh(new THREE.BoxGeometry(0.06, 1, 0.09).translate(0, 0.5, 0), mat('trim'), s * 0.62, F, L - 0.05); g.add(a); return a; }), posts = group([-1, 1].map((s) => mesh(softBox(0.09, 1.25, 0.1, 0.03), mat('trim'), s * 0.72, F + 0.62, L - 0.12))); g.add(posts);
  const b = new Kit(), y = F + 0.02; for (const [sx, z, ex, ez] of [[-0.42, -0.1, -0.24, 0.35], [0.42, -0.1, 0.24, 0.35], [-0.42, 1.5, -0.22, 0.98], [0.42, 1.5, 0.22, 0.98]]) b.rod('yellow', 0.014, [sx, y, z], [ex, F + 0.36, ez], 6).soft('dark', 0.07, 0.04, 0.12, sx, y, z, 0.015).soft('red', 0.05, 0.05, 0.07, (sx + ex) / 2, (y + F + 0.36) / 2, (z + ez) / 2, 0.012); const belts = assemble(b.bake()); belts.visible = false; g.add(belts);
  let out = 1, up = 0; const pose = () => { hatch.rotation.x = -1.62 * out; lift.rotation.x = -(1 - clamp(out * 1.6 - 0.6)) * Math.PI / 2 * 0.97; lift.position.y = lerp(F + 0.12, 0.05 + up, clamp(out * 1.6 - 0.6)); lift.position.z = L + lerp(-0.12, 0.04, out); flap.rotation.x = up > 0.03 ? -1.1 : 0.12; arms.forEach((a) => { const dy = lift.position.y - F; a.scale.y = Math.max(0.12, Math.hypot(dy, 0.3)); a.rotation.x = Math.atan2(0.3, dy || 0.001); }); };
  g.userData = { floor: F, back: L, roll, belts: (on) => { belts.visible = on; }, set(v) { up = v; pose(); }, open(k) { out = k; pose(); } }; pose(); g.add(contact(W + 0.6, L * 2 + 0.5)); return g;
}

const grow = (o, d = 0.03) => { const cz = o.reduce((q, p) => q + p[0], 0) / o.length, cy = o.reduce((q, p) => q + p[1], 0) / o.length; return o.map(([z, y]) => [z + Math.sign(z - cz) * d, y + Math.sign(y - cy) * d]); }; // 유리는 창보다 조금 크게 해 틈으로 차체가 비치지 않게 한다
// ── 휠체어째 타는 승합차: 옆문 바닥 밑에서 두 단 경사로가 나온다 ──
// 실제 휠체어 승차 차량의 승하차 순서를 따랐다: 옆문 열기 → 경사로 꺼내기 → 이탈 방지판 세우기 → 뒤에서 밀어 올리기 → 앞을 보고 고정하기.
export const RVAN = { W: 1.9, F: 0.4, L: 2.35, door: 0.12, wide: 1.13, r1: 0.95, r2: 1.75, seat: [0.02, 0.24] };
const rampVanGeo = () => once('rampVan', () => {
  const { W, F, L } = RVAN, k = new Kit(), bump = [[-2.27, 0.28], [-L, 0.46], [-L - 0.01, 0.74], [-2.29, 1.0]], hood = [[-2.29, 1.0], [-2.14, 1.13], [-1.96, 1.2]], shield = [[-1.96, 1.2], [-1.2, 1.9]], roof = [[-1.2, 1.9], [-0.86, 2.02], [0, 2.07], [1.6, 2.07], [2.16, 2.03]], rear = [[2.16, 2.03], [2.31, 1.92], [2.35, 1.2]], tail = [[2.35, 1.2], [2.38, 0.6], [2.3, 0.28]];
  const S = shell({ W, top: [...bump, ...hood, ...shield, ...roof, ...rear, ...tail], belt: 1.15, tumble: 0.1, inset: 0.09, round: 0.17, mid: [-L + 0.9, 1.05, L - 0.4] });
  const outline = [...bump, ...hood, ...shield, ...roof, ...rear, ...tail, ...arch(1.52, 0.42), ...arch(-1.55, 0.42)], gate = [[-0.45, 0.36], [-0.45, 1.92], [0.68, 1.92], [0.68, 0.36]], w1 = [[-1.66, 1.22], [-1.14, 1.72], [-0.58, 1.82], [-0.58, 1.22]], w2 = [[-0.36, 1.22], [-0.36, 1.84], [0.6, 1.85], [0.6, 1.22]], w3 = [[0.8, 1.22], [0.8, 1.85], [2.06, 1.82], [2.16, 1.26]];
  k.add('body', soften(merge([S.side(1, outline, [w1, w2, w3].map((w) => grow(w, 0.022))), S.side(-1, outline, [grow(w1, 0.022), gate, grow(w3, 0.022)]), S.strip(bump, 0.07), S.strip(roof, 0.04), S.strip(tail, 0.05)]), 0.88)); k.add('gloss', soften(S.strip(hood, 0.055), 0.8)).add('glass', S.strip(shield, 0.06)).add('gloss', S.strip(rear, 0.045));
  for (const s of [-1, 1]) {
    for (const w of s < 0 ? [w1, w3] : [w1, w2, w3]) k.add('glass', S.side(s, grow(w), [], -0.014));
    // 창을 하나로 잇는 검은 띠와 아래쪽 검은 몰딩
    const cut = (a, b, h) => k.add('gloss', S.side(s, [[a, 1.14], [a, 1.9], [b, 1.9], [b, 1.14]], h, 0.013, 0.1)); k.add('gloss', S.side(s, [[-1.86, 1.16], [-1.2, 1.84], [-0.5, 1.9], [-0.5, 1.14], [-1.86, 1.14]], [w1], 0.013, 0.1)); if (s > 0) cut(-0.45, 0.68, [w2]); cut(0.72, 2.2, [w3]);
    const mold = (a, b) => k.add('trim', S.side(s, [[a, 0.29], [b, 0.29], [b, 0.5], [a, 0.5]], [], 0.007)); mold(-1.12, s < 0 ? -0.47 : 1.1); if (s < 0) mold(0.7, 1.1); mold(-2.25, -1.98); mold(1.95, 2.28);
    for (const z of [-1.55, 1.52]) { const o = arch(z, 0.47, 0.28), i = arch(z, 0.42, 0.28).reverse(); k.add('trim', S.side(s, [...o, ...i], [], 0.008)); }
    for (const z of s > 0 ? [-1.2, -0.48, 0.7] : [-1.2, 0.72]) k.add('dark', S.side(s, [[z, 0.5], [z + 0.011, 0.5], [z + 0.011, 1.14], [z, 1.14]], [], 0.003)); k.soft('body', 0.024, 0.04, 0.2, s * (W / 2 + 0.01), 1.02, -0.66, 0.012);
    k.soft('lampW', 0.03, 0.34, 0.05, s * 0.8, 0.93, -L + 0.0, 0.012, 0.12, 0, s * 0.5).soft('lampW', 0.2, 0.07, 0.06, s * 0.62, 0.76, -L - 0.05, 0.02).soft('lampR', 0.07, 0.72, 0.06, s * 0.83, 0.98, L - 0.035, 0.02).soft('gloss', 0.13, 0.24, 0.17, s * 1.09, 1.3, -1.5, 0.05).rod('trim', 0.02, [s * 0.93, 1.24, -1.45], [s * 1.06, 1.27, -1.48]);
  }
  k.soft('trim', 1.5, 0.2, 0.1, 0, 0.4, -L - 0.02, 0.04).box('plate', 0.44, 0.12, 0.02, 0, 0.56, -L - 0.085).soft('trim', 1.6, 0.2, 0.1, 0, 0.4, L + 0.0, 0.04).box('plate', 0.44, 0.12, 0.02, 0, 0.86, L + 0.075);
  // 실내: 평평한 바닥, 앞좌석, 접어 세운 뒷좌석
  k.box('floor', W - 0.16, 0.03, 2.9, 0, F - 0.015, 0.72).box('dark', W - 0.18, 0.1, 4.1, 0, F - 0.16, 0.1).box('ceil', W - 0.4, 0.02, 3.2, 0, 2.0, 0.55).box('light', 0.16, 0.02, 0.5, 0.2, 1.985, 0.5).box('dark', W - 0.24, 0.5, 0.4, 0, 0.98, -1.72).soft('trim', W - 0.26, 0.12, 0.5, 0, 1.2, -1.6, 0.04).box('gloss', 0.34, 0.2, 0.02, 0.02, 1.36, -1.42, -0.2);
  k.add('dark', new THREE.TorusGeometry(0.18, 0.018, 8, 28), -0.42, 1.22, -1.36, -0.5).rod('dark', 0.03, [-0.42, 1.2, -1.4], [-0.42, 1.08, -1.62]); for (const x of [-0.42, 0.46]) seatAt(k, x, F + 0.36, -1.0, 0.5, 'cloth');
  for (const x of [-0.45, 0.45]) { k.soft('cloth', 0.62, 0.14, 0.46, x, F + 0.42, 1.44, 0.05, -1.35).soft('cloth', 0.62, 0.66, 0.13, x, F + 0.68, 1.66, 0.05, 0.1).soft('cloth', 0.3, 0.18, 0.1, x, F + 1.1, 1.72, 0.04, 0.1).box('trim', 0.5, 0.3, 0.3, x, F + 0.15, 1.62); }
  for (const s of [-1, 1]) { k.box('trim', 0.03, 0.62, s > 0 ? 2.0 : 1.3, s * (W / 2 - 0.12), F + 0.36, s > 0 ? 0.8 : 1.4); k.rod('trim', 0.018, [s * 0.76, 1.74, 0.8], [s * 0.76, 1.74, 1.1]); }
  // 바닥의 노란 자리 표시: 네 모서리의 ㄱ자
  const [cx, cz] = RVAN.seat; for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box('yellow', 0.18, 0.006, 0.035, cx + sx * 0.33, F + 0.003, cz + sz * 0.62).box('yellow', 0.035, 0.006, 0.2, cx + sx * 0.405, F + 0.003, cz + sz * 0.535);
  for (const sx of [-1, 1]) for (const z of [cz - 0.74, cz + 0.72]) k.soft('dark', 0.09, 0.025, 0.12, cx + sx * 0.36, F + 0.012, z, 0.01); k.box('yellow', 0.05, 0.012, RVAN.wide - 0.06, -W / 2 + 0.11, F + 0.004, RVAN.door);
  const d = new Kit(), leaf = [[-0.45, 0.33], [-0.45, 1.92], [0.68, 1.92], [0.68, 0.33]]; d.add('body', soften(S.side(-1, leaf, [grow(w2, 0.022)]), 0.9)).add('glass', S.side(-1, grow(w2), [], -0.014)).add('gloss', S.side(-1, [[-0.45, 1.14], [-0.45, 1.9], [0.68, 1.9], [0.68, 1.14]], [w2], 0.013, 0.1)).add('trim', S.side(-1, [[-0.45, 0.33], [0.68, 0.33], [0.68, 0.5], [-0.45, 0.5]], [], 0.007)).add('trim', S.side(-1, [[-0.42, 0.4], [-0.42, 1.18], [0.65, 1.18], [0.65, 0.4]], [], -0.07)).soft('body', 0.024, 0.04, 0.2, -W / 2 - 0.01, 1.02, -0.3, 0.012);
  return { shell: k.bake(), door: d.bake() };
});
/** 휠체어째 타는 승합차. 옆문은 왼쪽(-x), 앞이 -z. 움직이는 곳: door(0~1), ramp(0~1), guard(0~1), strap(0~4), belt(0~1) */
export function rampVan(color = 0xf4f4f0) {
  const { W, F, L, door: DZ, wide, r1, r2, seat: [cx, cz] } = RVAN, body = skinPaint(color), gloss = paint(0x14181a, 0.16, { metalness: 0.2, side: THREE.DoubleSide, envMapIntensity: 1.3 }), cloth = paint(0x4a4f52, 0.92), own = { body, gloss, cloth, ceil: paint(0xd9d6cd, 0.9) }, geo = rampVanGeo(), g = assemble(geo.shell, own);
  const roll = wheels(g, [[0.83, -1.55], [-0.83, -1.55], [0.83, 1.52], [-0.83, 1.52]], 0.345, 0.22);
  const slide = assemble(geo.door, own); g.add(slide); for (const s of [-1, 1]) letters(text(s < 0 ? slide : g, '휠체어째 타는 차', { w: 0.95, h: 0.17, size: 150 }, s * (W / 2 + 0.014), 0.8, 0.12, s * Math.PI / 2), '#2b6f77');
  // 경사로: 첫 단이 바닥 밑에서 나오고 둘째 단이 그 안에서 더 나온다. 다 나온 뒤에 끝이 땅으로 내려온다
  const hinge = new THREE.Group(), one = new THREE.Group(), two = new THREE.Group(), grip = paint(0x2a2e30, 0.95), wing = []; hinge.position.set(-W / 2 + 0.03, F - 0.012, DZ); g.add(hinge); hinge.add(one, two);
  const stage = (host, len, w, y) => { const k = new Kit(); k.box('grip', len, 0.022, w - 0.06, -len / 2, y, 0).box('yellow', len * 0.98, 0.006, 0.2, -len / 2, y + 0.013, 0); for (const s of [-1, 1]) k.box('chrome', len, 0.04, 0.035, -len / 2, y, s * w / 2); for (let i = 1; i < 8; i++) k.box('trim', 0.014, 0.008, w - 0.1, -len * i / 8, y + 0.014, 0); host.add(assemble(k.bake(), { grip }));
    for (const s of [-1, 1]) { const v = new THREE.Group(), q = new Kit(); q.box('yellow', len * 0.94, 0.085, 0.018, -len / 2, 0.045, 0).box('dark', len * 0.8, 0.02, 0.022, -len / 2, 0.05, 0); v.position.set(0, y + 0.02, s * (w / 2 - 0.01)); v.add(assemble(q.bake())); host.add(v); wing.push({ v, s }); } };
  stage(one, r1, 0.86, 0); stage(two, r2 - r1 + 0.06, 0.78, -0.018); two.add(assemble(new Kit().rod('dark', 0.014, [-(r2 - r1) - 0.09, 0.02, -0.16], [-(r2 - r1) - 0.09, 0.02, 0.16]).box('yellow', 0.05, 0.02, 0.76, -(r2 - r1) - 0.05, -0.02, 0).bake()));
  // 네 귀퉁이 고정 벨트와 세 점 안전벨트
  const strap = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const k = new Kit(), a = [cx + sx * 0.36, F + 0.03, cz + sz * 0.72], b = [cx + sx * 0.21, F + (sz > 0 ? 0.42 : 0.36), cz + sz * 0.24], m = a.map((v, i) => (v + b[i]) / 2); k.rod('web', 0.013, a, b, 6).soft('dark', 0.08, 0.05, 0.13, a[0], a[1], a[2], 0.015).soft('chrome', 0.05, 0.04, 0.08, m[0], m[1], m[2], 0.012).soft('red', 0.03, 0.03, 0.045, m[0], m[1] + 0.025, m[2], 0.01); const o = assemble(k.bake(), { web: paint(0xb9c0c2, 0.8) }); g.add(o); return o; });
  const ribbon = (pts) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), q = new THREE.TubeGeometry(c, 40, 0.024, 6); return q; }, Y = F + 0.625, belt = group(mesh(ribbon([[0.84, 1.8, cz + 0.5], [0.5, Y + 0.62, cz + 0.24], [cx + 0.15, Y + 0.47, cz + 0.05], [cx + 0.03, Y + 0.3, cz - 0.09], [cx - 0.13, Y + 0.1, cz - 0.1], [cx - 0.24, Y - 0.06, cz + 0.05], [cx - 0.36, F + 0.05, cz + 0.4]]).scale(1, 1, 1), paint(0x23282b, 0.85)), mesh(ribbon([[cx + 0.36, F + 0.05, cz + 0.4], [cx + 0.24, Y - 0.04, cz + 0.05], [cx + 0.12, Y + 0.02, cz - 0.12], [cx - 0.12, Y + 0.02, cz - 0.12], [cx - 0.24, Y - 0.05, cz + 0.05]]), paint(0x23282b, 0.85))); g.add(belt);
  const u = g.userData = { roll, floor: F, foot: -W / 2 + 0.03 - Math.cos(Math.asin(F / r2)) * r2, doorZ: DZ, seat: RVAN.seat, side: -W / 2,
    door(k) { const e = Math.min(1, k * 5); slide.position.set(-0.075 * e, 0, 1.12 * Math.max(0, (k - 0.1) / 0.9)); },
    ramp(k) { const a = clamp(k / 0.45), b = clamp((k - 0.4) / 0.3), c = clamp((k - 0.68) / 0.32); hinge.visible = k > 0.01; one.position.x = (1 - a) * r1; two.position.x = one.position.x - (r1 - 0.06) * b; two.position.y = 0; hinge.rotation.z = Math.asin((F - 0.01) / r2) * c * c * (3 - 2 * c); },
    guard(k) { wing.forEach(({ v, s }) => { v.rotation.x = s * (1 - k) * -Math.PI / 2 * 0.98; }); },
    strap(n) { strap.forEach((o, i) => { o.visible = i < n; }); }, belt(k) { belt.visible = k > 0.02; } };
  u.door(0); u.ramp(0); u.guard(0); u.strap(0); u.belt(0); g.add(contact(W + 0.6, L * 2 + 0.4)); return g;
}

// ── 렌트카 ──
const CAR = { W: 1.8, L: 2.1 };
const carGeo = (open) => once('car' + open, () => {
  const { W } = CAR, k = new Kit(), bump = [[-2.02, 0.26], [-2.12, 0.42], [-2.1, 0.62], [-1.98, 0.78]], hood = [[-1.98, 0.78], [-1.55, 0.92], [-0.98, 1.0]], shield = [[-0.98, 1.0], [-0.2, 1.44]], roof = [[-0.2, 1.44], [0.25, 1.53], [0.85, 1.53], [1.42, 1.44]], rear = [[1.42, 1.44], [1.86, 1.06]], tail = [[1.86, 1.06], [2.03, 0.98], [2.06, 0.72], [2.12, 0.5], [2.04, 0.26]];
  const S = shell({ W, top: [...bump, ...hood, ...shield, ...roof, ...rear, ...tail], belt: 0.94, tumble: 0.3, inset: 0.085, round: 0.16, mid: [-1.3, 0.72, 1.3] });
  const outline = [...bump, ...hood, ...shield, ...roof, ...rear, ...tail, ...arch(1.32, 0.37, 0.26), ...arch(-1.34, 0.37, 0.26)], w1 = [[-0.76, 1.0], [-0.12, 1.37], [0.34, 1.43], [0.34, 1.0]], w2 = [[0.43, 1.0], [0.43, 1.435], [0.92, 1.43], [1.33, 1.34], [1.58, 1.08], [1.55, 1.0]], rearGate = [[0.42, 0.36], [0.42, 1.455], [0.92, 1.455], [1.36, 1.36], [1.62, 1.06], [1.5, 0.9], [1.0, 0.68], [0.93, 0.36]], gate = [[-0.86, 0.36], [-0.86, 0.96], [-0.14, 1.39], [0.38, 1.455], [0.38, 0.36]];
  k.add('body', soften(merge([S.side(1, outline, [w1, w2]), S.side(-1, outline, open ? [gate, rearGate] : [w1, w2]), S.strip(bump, 0.09), S.strip(hood, 0.05), S.strip(roof, 0.04), S.strip(tail, 0.07)]), 0.88)); k.add('glass', S.strip(shield, 0.05)).add('glass', S.strip(rear, 0.05)); for (const s of [-1, 1]) for (const w of [w1, w2]) if (!(open && s < 0)) k.add('glass', S.side(s, w, [], -0.012));
  for (const s of [-1, 1]) {
    for (const z of [-0.88, 0.385, 1.2]) if (!(open && s < 0)) k.add('trim', S.side(s, [[z, z > 1 ? 0.75 : 0.36], [z + 0.01, z > 1 ? 0.75 : 0.36], [z + 0.01, 0.99], [z, 0.99]], [], 0.003)); for (const z of [0.2, 1.02]) if (!(open && s < 0)) k.soft('chrome', 0.026, 0.03, 0.15, s * (W / 2 + 0.008), 0.87, z, 0.01);
    k.soft('lampW', 0.36, 0.11, 0.2, s * 0.62, 0.7, -2.02, 0.045, 0.2).soft('lampR', 0.38, 0.12, 0.12, s * 0.6, 0.87, 2.06, 0.04).soft('body', 0.17, 0.11, 0.1, s * 0.98, 1.04, -0.66, 0.04).soft('trim', 0.03, 0.09, 1.9, s * 0.86, 0.3, 0, 0.012);
  }
  k.soft('trim', 1.15, 0.15, 0.06, 0, 0.42, -2.18, 0.03).box('plate', 0.44, 0.12, 0.02, 0, 0.58, -2.195).box('plate', 0.44, 0.12, 0.02, 0, 0.66, 2.165).soft('trim', 1.3, 0.13, 0.06, 0, 0.36, 2.15, 0.03);
  k.box('dark', W - 0.2, 0.06, 3.3, 0, 0.27, 0.1).box('dark', W - 0.26, 0.4, 0.5, 0, 0.68, -0.95).soft('trim', W - 0.3, 0.12, 0.45, 0, 0.9, -0.82, 0.04); for (const x of [-0.4, 0.4]) seatAt(k, x, 0.47, 0.12, 0.5, open ? 'cloth' : 'dark'); if (open) { seatAt(k, 0.42, 0.47, 0.98, 0.5, 'cloth'); k.box('trim', 0.74, 0.04, 1.0, -0.36, 0.34, 0.95).box('yellow', 0.03, 0.045, 1.0, -0.7, 0.345, 0.95).box('yellow', 0.03, 0.045, 1.0, -0.02, 0.345, 0.95); } /* 뒷자리 왼쪽은 휠체어 싣는 자리 */ else seatAt(k, 0, 0.47, 0.98, 1.3, 'dark');
  if (open) { k.add('dark', new THREE.TorusGeometry(0.18, 0.02, 10, 30), -0.4, 0.93, -0.42, -0.42).rod('dark', 0.03, [-0.4, 0.92, -0.42], [-0.4, 0.82, -0.68]).box('dark', 0.3, 0.03, 0.05, -0.4, 0.93, -0.42, -0.42).rod('chrome', 0.013, [-0.24, 0.42, -0.72], [-0.16, 0.9, -0.36]).add('red', new THREE.SphereGeometry(0.042, 16, 12), -0.155, 0.92, -0.345).rod('chrome', 0.011, [-0.24, 0.42, -0.72], [-0.52, 0.36, -0.74]).add('red', new THREE.SphereGeometry(0.03, 14, 10), -0.49, 1.08, -0.35); }
  k.box('dark', W - 0.34, 0.05, 0.62, 0, 0.93, 1.58); for (const s of [-1, 1]) k.soft('dark', 0.2, 0.5, 0.78, s * 0.62, 0.56, 1.34, 0.08);
  const d = new Kit(); if (open) { const skin = S.side(-1, gate, [[[-0.76, 1.0], [-0.12, 1.34], [0.3, 1.4], [0.3, 1.0]]]); d.add('body', soften(skin, 0.9)).add('glass', S.side(-1, w1, [], -0.012)).add('trim', S.side(-1, [[-0.84, 0.4], [-0.84, 0.94], [0.36, 0.94], [0.36, 0.4]], [], -0.06)).soft('chrome', 0.026, 0.03, 0.15, -W / 2 - 0.008, 0.87, 0.2, 0.01); }
  const r = new Kit(); if (open) r.add('body', soften(S.side(-1, rearGate, [w2]), 0.9)).add('glass', S.side(-1, w2, [], -0.012)).add('trim', S.side(-1, [[0.45, 0.4], [0.45, 0.94], [1.4, 0.94], [1.0, 0.74], [0.9, 0.4]], [], -0.06)).soft('chrome', 0.026, 0.03, 0.15, -W / 2 - 0.008, 0.87, 0.82, 0.01);
  return { shell: k.bake(), door: open && d.bake(), rear: open && r.bake() };
});
/** 핸드컨트롤을 단 렌트카. 운전석은 왼쪽(-x). open이면 운전석 문이 열리고 안이 보인다. */
export function handControlCar(color = 0xd8552f, open = true) {
  const { W } = CAR, body = skinPaint(color), cloth = open && paint(0x8d8a80, 0.92), geo = carGeo(open), g = assemble(geo.shell, { body, cloth });
  const roll = wheels(g, [[0.79, -1.34], [-0.79, -1.34], [0.79, 1.32], [-0.79, 1.32]], 0.325, 0.2); g.userData = { roll, seat: { x: -0.4, z: 0.1, y: -0.04 } };
  if (open) { const d = new THREE.Group(), i = assemble(geo.door, { body }); d.position.set(-W / 2, 0, -0.86); i.position.set(W / 2, 0, 0.86); d.add(i); g.add(d); g.userData.door = (k) => { d.rotation.y = -1.2 * k; }; g.userData.door(1); const e = new THREE.Group(), j = assemble(geo.rear, { body }); e.position.set(-W / 2, 0, 0.42); j.position.set(W / 2, 0, -0.42); e.add(j); g.add(e); g.userData.rear = (k) => { e.rotation.y = -1.25 * k; }; g.userData.rear(0); }
  g.add(contact(W + 0.5, 4.7)); return g;
}
