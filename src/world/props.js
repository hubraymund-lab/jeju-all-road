import * as THREE from 'three';
import { paint, surface, textPanel, rand, contact } from './materials.js';
import { wetGround, hideInMirror } from './ground.js';

export * from './life.js'; // 행인, 갈매기, 유아차
export * from './jeju.js'; // 돌담, 나무, 돌하르방, 파라솔 같은 제주 소품

const V = THREE.Vector3;
export function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = cast && !mat.transparent && !(mat.emissiveIntensity > 1); m.receiveShadow = true; // 유리와 켜진 등은 그림자를 만들지 않는다
  return m;
}
export const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
export const cyl = (r1, r2, h, mat, x, y, z, seg = 16) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
export const group = (...kids) => { const g = new THREE.Group(); kids.flat().forEach((k) => k && g.add(k)); return g; };
export const at = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };

/** 바닥판. 윗면이 y에 오도록 놓는다. */
export function slab(name, w, d, x, y, z, tile = 2, extra) {
  const m = mesh(new THREE.BoxGeometry(w, 0.3, d), surface(name, w / tile, d / tile, extra), x, y - 0.15, z);
  m.castShadow = false; hideInMirror(m); if (name !== 'mat' && name !== 'wood' && name !== 'deck') wetGround(m, { grass: 1, sand: 0.6, gravel: 0.7, paving: 0.4 }[name] ?? 0.2); return m;
}
/** 점 a에서 b까지 이어지는 경사판 */
export function ramp(w, a, b, mat) {
  const A = new V(...a), B = new V(...b), len = A.distanceTo(B);
  const m = box(w, 0.06, len, mat);
  m.position.copy(A).lerp(B, 0.5); m.lookAt(B); m.position.y -= 0.02;
  return m;
}

const SKIN = [0xe6b48f, 0xd79f78, 0xf0c5a2, 0xb9825e];
const WEAR = [0x2f5d7c, 0xb6503a, 0xd8b45a, 0x5b7a55, 0x7d5f86, 0xe5ded0, 0x37474f, 0xc77f4a];

/** 길을 따라 걷는 사람들. 주인공이 가까워지면 옆으로 비켜 준다. */

export function sign(lines, { w = 1.7, h = 0.8, y = 2.3, bg, size } = {}) {
  const pole = paint(0x7f8a8d, 0.4, { metalness: 0.6 });
  const p = textPanel(lines, { w, h, bg, size }); p.position.set(0, y, 0.085);
  return group(contact(0.42, 0.42), cyl(0.04, 0.04, y + h / 2, pole, 0, (y + h / 2) / 2, 0, 10), box(w + 0.08, h + 0.08, 0.04, pole, 0, y, 0.06), p);
}
export function lamp(h = 6) {
  const m = paint(0x6a7376, 0.45, { metalness: 0.5 });
  return group(contact(0.6, 0.6), cyl(0.05, 0.08, h, m, 0, h / 2, 0, 10), box(1.3, 0.06, 0.1, m, -0.6, h, 0), box(0.5, 0.06, 0.2, paint(0xfff1cf, 0.4, { emissive: 0xffd999, emissiveIntensity: 0.4 }), -1.1, h - 0.05, 0));
}
export function bench() {
  const w = surface('wood', 1, 0.3), m = paint(0x3d4548, 0.5);
  return group(contact(2.1, 0.9), box(1.7, 0.06, 0.45, w, 0, 0.45, 0), box(1.7, 0.36, 0.05, w, 0, 0.75, -0.22), box(0.06, 0.45, 0.4, m, -0.7, 0.22, 0), box(0.06, 0.45, 0.4, m, 0.7, 0.22, 0));
}

export function booth(title, color = 0xd9542f, w = 3) {
  const cloth = paint(color, 0.9, { side: THREE.DoubleSide }), pole = paint(0xdfe0dc, 0.4), g = new THREE.Group();
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(cyl(0.03, 0.03, 2.3, pole, x * w / 2, 1.15, z * 1.1, 8));
  const roof = mesh(new THREE.ConeGeometry(w * 0.76, 0.85, 4, 1, true), cloth, 0, 2.7, 0); roof.rotation.y = Math.PI / 4; roof.scale.z = 2.5 / w; g.add(roof);
  const p = textPanel(title, { w, h: 0.4, bg: '#f4ead6', fg: '#3a2a20', size: 84 }); p.position.set(0, 2.12, 1.14); g.add(p);
  g.add(box(w - 0.3, 0.72, 0.6, surface('wood', 2, 0.6), 0, 0.36, 0.75), contact(w + 0.3, 1.4, 0, 0.75));
  for (let i = 0; i < 7; i++) g.add(mesh(new THREE.SphereGeometry(0.09, 10, 8), paint(0xee7d1f, 0.5), -w / 2 + 0.5 + i * (w - 1) / 6, 0.8, 0.75 + (rand() - 0.5) * 0.3));
  return g;
}
export function cone() { return group(mesh(new THREE.ConeGeometry(0.16, 0.6, 14), paint(0xe8602c, 0.6), 0, 0.33, 0), cyl(0.105, 0.13, 0.1, paint(0xf6f4ef), 0, 0.33, 0), box(0.4, 0.04, 0.4, paint(0x2f3335), 0, 0.02, 0)); }

export function building(w, h, d, color, { floors = 2, cols = 5 } = {}) {
  const g = group(box(w, h, d, paint(color, 0.88), 0, h / 2, 0), box(w + 0.3, 0.22, d + 0.3, paint(0xb9b3a7, 0.9), 0, h + 0.1, 0));
  const glass = paint(0x4d6c7c, 0.18, { metalness: 0.45 }), frame = paint(0xe9e5dc, 0.7), n = floors * cols;
  const a = new THREE.InstancedMesh(new THREE.BoxGeometry(w / cols * 0.62, h / floors * 0.5, 0.06), glass, n * 2), b = new THREE.InstancedMesh(new THREE.BoxGeometry(w / cols * 0.7, h / floors * 0.58, 0.04), frame, n * 2), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) for (const s of [0, 1]) { o.position.set(-w / 2 + ((i % cols) + 0.5) * w / cols, ((i / cols | 0) + 0.52) * h / floors, (s ? -1 : 1) * (d / 2 + 0.03)); o.updateMatrix(); a.setMatrixAt(i * 2 + s, o.matrix); b.setMatrixAt(i * 2 + s, o.matrix); }
  g.add(a, b); return g;
}

export function hill(r, h, color, crater = false) {
  const geo = new THREE.ConeGeometry(r, h, 48, 12, true), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = (y + h / 2) / h, a = Math.atan2(z, x);
    const n = Math.sin(a * 5) * 0.08 + Math.sin(a * 11 + 2) * 0.05;
    const k = crater ? (t > 0.55 ? (1 - 0.55) / Math.max(0.02, 1 - t) * (0.95 - (t - 0.55) * 0.35) : 1) : 1 + t * 0.5;
    p.setXYZ(i, x * k * (1 + n), (crater && t > 0.55 ? 0.55 + (t - 0.55) * 0.55 : t * (1 - 0.25 * t)) * h * (1 + n * 0.8), z * k * (1 + n));
  }
  geo.computeVertexNormals();
  const m = mesh(geo, paint(color, 1, { side: THREE.DoubleSide })); m.castShadow = false; return m;
}

/** 멀리 둘러선 오름 능선. 풀밭 끝이 칼로 자른 듯 보이지 않게 하늘과 땅을 잇는다. */
export function oreums() {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), mats = [0x6d7f52, 0x5f7450, 0x7b8659].map((c) => paint(c, 1));
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + rand() * 0.12, r = 150 + rand() * 45, m = new THREE.Mesh(geo, mats[i % 3]);
    m.position.set(Math.sin(a) * r, -2.5, -50 - Math.cos(a) * r); m.scale.set(26 + rand() * 26, 4 + rand() * rand() * 15, 24); m.rotation.y = -a; g.add(m);
  }
  return g;
}
