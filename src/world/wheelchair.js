import * as THREE from 'three';
import { paint, contact } from './materials.js';
import { group, mesh } from './props.js';
import { merge, once } from './jeju.js';
import { dye, human, loft, piece, reach } from './people.js';
import { HERO, lifeVest } from './swim.js';

const V = THREE.Vector3, damp = (a, b, k) => a + (b - a) * Math.min(1, k), HUB = { x: 0.315, y: 0.305, z: -0.06 }, R = 0.305, RIM = 0.265;
const pipe = (pts, r, c, seg = 20) => dye(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V(...p)), false, 'catmullrom', 0.12), seg, r, 9), c);
const slab = (w, h, d, c, x, y, z, rx = 0) => dye(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), c);
const metal = () => once('chairMetal', () => paint(0xffffff, 0.3, { metalness: 0.65, vertexColors: true })), soft = () => once('chairSoft', () => paint(0xffffff, 0.88, { vertexColors: true, side: THREE.DoubleSide }));

/** 큰 뒷바퀴: 타이어, 테, 살 24개, 손으로 미는 고리. 축은 x. */
function bigWheel(s) {
  const t = (r, w, c, seg = 48) => dye(new THREE.TorusGeometry(r, w, 10, seg), c), spokes = [];
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, k = i % 2 ? 1 : -1, h = a + k * 0.5, A = new V(Math.cos(h) * 0.024, Math.sin(h) * 0.024, k * 0.022), B = new V(Math.cos(a) * 0.278, Math.sin(a) * 0.278, 0), g = new THREE.CylinderGeometry(0.0013, 0.0013, A.distanceTo(B), 4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray()); spokes.push(dye(g, 0xd5dadb)); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; spokes.push(dye(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6).rotateX(Math.PI / 2).translate(Math.cos(a) * RIM, Math.sin(a) * RIM, s * 0.018), 0x9aa2a4)); }
  const g = group(new THREE.Mesh(merge([t(0.282, 0.008, 0x23282b), t(RIM, 0.0088, 0xc9cfd1).translate(0, 0, s * 0.034), dye(new THREE.CylinderGeometry(0.026, 0.026, 0.056, 16).rotateX(Math.PI / 2), 0x2b3135), ...spokes]), metal()), new THREE.Mesh(merge([t(R - 0.0125, 0.0125, 0x1b1c1e)]), soft()));
  g.children.forEach((m) => { m.castShadow = m.receiveShadow = true; }); const turn = group(g); g.rotation.y = Math.PI / 2; return turn;
}
/** 수동 휠체어. 앞이 +z. */
export function wheelchair(accent) {
  const g = new THREE.Group(), frame = 0x2f373c, dark = 0x1d2326, bigs = [], casters = [], fm = [], sm = [];
  for (const s of [-1, 1]) {
    fm.push(pipe([[s * 0.205, 0.5, -0.2], [s * 0.205, 0.505, 0.12], [s * 0.2, 0.46, 0.3], [s * 0.17, 0.26, 0.4], [s * 0.15, 0.09, 0.45]], 0.0135, frame, 34), pipe([[s * 0.205, 0.24, -0.14], [s * 0.205, 0.235, 0.24], [s * 0.196, 0.4, 0.335]], 0.012, frame), pipe([[s * 0.205, 0.22, -0.15], [s * 0.2, 0.5, -0.19], [s * 0.195, 0.9, -0.235], [s * 0.195, 0.925, -0.33]], 0.0125, frame, 30), pipe([[s * 0.205, 0.5, 0.05], [s * 0.205, 0.24, 0.05]], 0.011, frame, 4), pipe([[s * 0.205, HUB.y, HUB.z], [s * 0.285, HUB.y, HUB.z]], 0.013, frame, 2));
    sm.push(pipe([[s * 0.195, 0.925, -0.25], [s * 0.195, 0.927, -0.345]], 0.0175, dark, 4)); // 보호자 손잡이
    sm.push(loft([[-0.2, 0.004, 0.08, 0], [0.17, 0.004, 0.05, 0]], accent, 12).rotateX(Math.PI / 2).translate(s * 0.232, 0.59, -0.03)); // 바퀴 덮개
    const w = new THREE.Group(), wheel = bigWheel(s); w.position.set(s * HUB.x, HUB.y, HUB.z); w.rotation.z = s * 0.045; w.add(wheel); bigs.push(wheel); g.add(w);
    const c = new THREE.Group(); c.position.set(s * 0.215, 0.215, 0.27); const wheelS = new THREE.Mesh(merge([dye(new THREE.CylinderGeometry(0.062, 0.062, 0.026, 22).rotateZ(Math.PI / 2), 0x1b1c1e), dye(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 5).rotateZ(Math.PI / 2), 0xc9cfd1)]), soft()); wheelS.position.set(0, -0.153, -0.035); wheelS.castShadow = true;
    const fork = new THREE.Mesh(merge([-1, 1].map((k) => pipe([[0, -0.03, 0], [k * 0.021, -0.06, -0.008], [k * 0.021, -0.153, -0.035]], 0.006, 0xaab2b4, 8)).concat(dye(new THREE.CylinderGeometry(0.015, 0.015, 0.05, 10), frame))), metal()); fork.castShadow = true; c.add(wheelS, fork); casters.push({ c, wheel: wheelS }); g.add(c);
  }
  fm.push(pipe([[-0.205, 0.235, 0.05], [0.205, 0.235, 0.05]], 0.011, frame, 2), pipe([[-0.205, 0.24, -0.12], [0.205, 0.24, -0.12]], 0.011, frame, 2), pipe([[-0.15, 0.09, 0.45], [0.15, 0.09, 0.45]], 0.011, frame, 2), dye(new THREE.CylinderGeometry(0.0135, 0.0135, 0.6, 10).rotateZ(Math.PI / 2).translate(0, HUB.y, HUB.z), frame));
  sm.push(slab(0.3, 0.014, 0.17, 0x2b3135, 0, 0.082, 0.5, -0.12), loft([[-0.215, 0.18, 0.018], [-0.2, 0.196, 0.03], [0.18, 0.194, 0.03], [0.205, 0.18, 0.018]], 0x23292c, 20).rotateX(Math.PI / 2).translate(0, 0.525, 0.02));
  sm.push(loft([[0.55, 0.186, 0.012, -0.21], [0.57, 0.195, 0.022, -0.212], [0.75, 0.192, 0.026, -0.235], [0.87, 0.185, 0.022, -0.245], [0.885, 0.17, 0.01, -0.246]], 0x23292c, 22));
  // 등받이에 건 배낭: 덮개와 앞주머니
  const A = new THREE.Color(accent), low = A.clone().multiplyScalar(0.72); sm.push(loft([[0.5, 0.12, 0.05, -0.315], [0.52, 0.148, 0.072, -0.318], [0.72, 0.15, 0.076, -0.318], [0.8, 0.14, 0.066, -0.31], [0.835, 0.1, 0.04, -0.3], [0.842, 0.01, 0.01, -0.3]], (a, y) => (y > 0.77 ? low : A), 24, (a) => 1 + 0.09 * Math.cos(a * 4 + Math.PI)), loft([[0.535, 0.09, 0.02, -0.39], [0.55, 0.105, 0.032, -0.39], [0.66, 0.103, 0.03, -0.39], [0.675, 0.09, 0.016, -0.39]], low, 18)); for (const s of [-1, 1]) sm.push(pipe([[s * 0.09, 0.82, -0.31], [s * 0.14, 0.88, -0.29], [s * 0.185, 0.905, -0.27]], 0.008, low, 8));
  const F = new THREE.Mesh(merge(fm), metal()), T = new THREE.Mesh(merge(sm), soft()); for (const m of [F, T]) m.castShadow = m.receiveShadow = true; g.add(F, T);
  return { g, bigs, casters };
}
/** 감귤 상자. 바닥이 y=0 */
export function tangerineBox() {
  const o = [slab(0.34, 0.016, 0.24, 0x9c7142, 0, 0.008, 0)]; for (const s of [-1, 1]) for (const h of [0.035, 0.09]) o.push(slab(0.34, 0.044, 0.012, 0xc4965f, 0, h, s * 0.12), slab(0.012, 0.044, 0.24, 0xc4965f, s * 0.17, h, 0));
  for (let i = 0; i < 18; i++) { const l = i > 11 ? 1 : 0, c = l ? i - 12 : i; o.push(dye(new THREE.SphereGeometry(0.036, 12, 9).scale(1, 0.86, 1).translate(((c % (4 - l)) - (3 - l) / 2) * 0.076, 0.05 + l * 0.052, (((c / (4 - l)) | 0) - (l ? 0.5 : 1)) * 0.07), i % 4 ? 0xf08a24 : 0xe87a18)); if (l) o.push(dye(new THREE.BoxGeometry(0.03, 0.003, 0.014).rotateY(i).translate(((c % 3) - 1) * 0.076, 0.136, (((c / 3) | 0) - 0.5) * 0.07), 0x3f6b35)); }
  const m = new THREE.Mesh(merge(o), soft()); m.castShadow = m.receiveShadow = true; return m;
}
/** 줄무늬 천 한 폭. rows = [[높이, 앞뒤, 반폭, 가운데 처짐], ...] */
function sling(rows, n = 22) {
  const A = new THREE.Color(0x4a78ac), B = new THREE.Color(0xe9e2cc), pos = [], col = [], idx = [];
  rows.forEach(([y, z, w, sag = 0.02]) => { for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, d = (1 - u * u) * sag, c = i % 3 === 1 ? B : A; pos.push(u * w, y - d, z - d * 0.4); col.push(c.r, c.g, c.b); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const q = j * (n + 1) + i; idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** 해변용 휠체어: 노란 풍선 바퀴 셋, 줄무늬 천, 부표가 되는 주황 팔걸이. 앞이 +z. 실제 사진(assets/photo/beach-chair.jpg)을 보고 만들었다 */
export function beachChair() {
  const g = new THREE.Group(), wheels = [], tube = 0xd3d8da, orange = new THREE.Color(0xff6a1a), deep = new THREE.Color(0xe4520a), black = 0x1e2224, fm = [], sm = [];
  const balloon = (r, w) => { const rings = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI; rings.push([-Math.cos(a) * w / 2, r * 0.5 + Math.sin(a) ** 0.62 * r * 0.5]); } const y = new THREE.Color(0xf2a81d), y2 = new THREE.Color(0xd98f14), m = piece([loft(rings, (a, q) => (Math.abs(q) < w * 0.03 ? y2 : y), 44).rotateZ(Math.PI / 2), dye(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w * 0.62, 28).rotateZ(Math.PI / 2), 0xe7e4da), ...[-1, 1].flatMap((s) => [dye(new THREE.CylinderGeometry(r * 0.12, r * 0.12, 0.05, 14).rotateZ(Math.PI / 2).translate(s * w * 0.32, 0, 0), 0x8b9396), ...Array.from({ length: 6 }, (_, i) => dye(new THREE.BoxGeometry(0.02, r * 0.36, 0.03).translate(0, r * 0.28, 0).rotateX(i / 6 * Math.PI * 2).translate(s * w * 0.31, 0, 0), 0xc9c6bb))])], soft()); m.userData.r = r; wheels.push(m); return m; };
  for (const s of [-1, 1]) { const m = balloon(0.25, 0.22); m.position.set(s * 0.41, 0.25, -0.3); g.add(m); }
  const front = balloon(0.2, 0.17); front.position.set(0, 0.2, 1.06); g.add(front);
  for (const s of [-1, 1]) {
    // 긴 옆대: 뒤축에서 앞머리까지
    fm.push(pipe([[s * 0.235, 0.27, -0.34], [s * 0.25, 0.33, 0.05], [s * 0.25, 0.37, 0.5], [s * 0.235, 0.46, 0.92], [s * 0.15, 0.49, 1.0], [0, 0.495, 1.02]], 0.0165, tube, 40));
    // 앉는 자리 틀과 받침
    fm.push(pipe([[s * 0.235, 0.44, -0.2], [s * 0.235, 0.455, 0.14], [s * 0.22, 0.44, 0.29], [s * 0.1, 0.435, 0.31], [0, 0.435, 0.31]], 0.0145, tube, 28), pipe([[s * 0.235, 0.33, 0.02], [s * 0.235, 0.45, 0.08]], 0.013, tube, 4), pipe([[s * 0.235, 0.36, 0.3], [s * 0.225, 0.44, 0.24]], 0.013, tube, 4));
    // 등받이: 위가 둥근 긴 틀
    fm.push(pipe([[s * 0.235, 0.33, -0.16], [s * 0.235, 0.62, -0.28], [s * 0.225, 0.95, -0.42], [s * 0.17, 1.16, -0.515], [s * 0.08, 1.235, -0.55], [0, 1.25, -0.556]], 0.0165, tube, 44));
    // 미는 손잡이, 팔걸이 기둥, 등받이 버팀대
    fm.push(pipe([[s * 0.222, 0.98, -0.435], [s * 0.225, 0.985, -0.56], [s * 0.17, 0.985, -0.625], [0, 0.985, -0.63]], 0.0165, tube, 26), pipe([[s * 0.245, 0.35, 0.16], [s * 0.36, 0.42, 0.17], [s * 0.37, 0.6, 0.17]], 0.0125, tube, 14), pipe([[s * 0.23, 0.66, -0.3], [s * 0.37, 0.68, -0.27]], 0.015, tube, 4), pipe([[s * 0.235, 0.27, -0.34], [s * 0.235, 0.6, -0.275]], 0.013, tube, 6), pipe([[s * 0.012, 0.3, -0.3], [s * 0.41, 0.25, -0.3]], 0.017, tube, 6));
    // 주황 부표 팔걸이: 뒤가 굵고 앞으로 가며 가늘어진다. 바깥쪽에 손잡이 살
    const F = loft([[-0.4, 0.02, 0.03, 0], [-0.385, 0.062, 0.07], [-0.33, 0.092, 0.105], [-0.15, 0.105, 0.118], [0.02, 0.092, 0.1], [0.16, 0.086, 0.09], [0.28, 0.092, 0.095], [0.35, 0.078, 0.08], [0.385, 0.045, 0.045], [0.392, 0.01, 0.01]], (a) => (Math.cos(a) > 0.7 ? deep : orange), 26).rotateX(Math.PI / 2).rotateX(0.13).translate(s * 0.385, 0.695, -0.01);
    sm.push(F, pipe([[s * 0.42, 0.75, -0.38], [s * 0.5, 0.735, -0.3], [s * 0.512, 0.7, -0.05], [s * 0.505, 0.655, 0.22], [s * 0.43, 0.635, 0.35]], 0.0165, orange, 30)); fm.push(pipe([[s * 0.385, 0.72, 0.17], [s * 0.385, 0.775, 0.19], [s * 0.385, 0.76, 0.3], [s * 0.385, 0.7, 0.31]], 0.011, tube, 18));
    sm.push(pipe([[s * 0.2, 1.05, -0.45], [s * 0.18, 0.86, -0.32], [s * 0.15, 0.68, -0.2], [s * 0.2, 0.52, -0.13]], 0.013, black, 18)); // 어깨띠
  }
  fm.push(pipe([[-0.235, 0.27, -0.34], [0.235, 0.27, -0.34]], 0.015, tube, 2), pipe([[-0.25, 0.37, 0.5], [0.25, 0.37, 0.5]], 0.013, tube, 2), pipe([[-0.235, 0.33, 0.02], [0.235, 0.33, 0.02]], 0.013, tube, 2), pipe([[0, 0.49, 1.0], [0, 0.5, 1.1]], 0.018, tube, 3), dye(new THREE.CylinderGeometry(0.026, 0.026, 0.13, 14).translate(0, 0.48, 1.12), tube));
  for (const s of [-1, 1]) fm.push(pipe([[0, 0.43, 1.12], [s * 0.09, 0.41, 1.11], [s * 0.115, 0.3, 1.08], [s * 0.1, 0.2, 1.06]], 0.0115, tube, 16));
  sm.push(sling([[0.435, -0.2, 0.225, 0.05], [0.45, -0.05, 0.228, 0.06], [0.452, 0.12, 0.228, 0.055], [0.437, 0.29, 0.215, 0.03]]), sling([[0.355, 0.36, 0.24, 0.02], [0.37, 0.5, 0.245, 0.05], [0.41, 0.7, 0.24, 0.05], [0.455, 0.9, 0.225, 0.02]]), sling([[0.4, -0.185, 0.225, 0.02], [0.62, -0.275, 0.222, 0.045], [0.82, -0.36, 0.215, 0.05], [1.0, -0.435, 0.2, 0.035], [1.13, -0.495, 0.165, 0.015], [1.2, -0.525, 0.11, 0]]));
  sm.push(slab(0.5, 0.045, 0.012, black, 0, 0.45, 0.72, 1.3), slab(0.07, 0.06, 0.02, black, 0, 0.462, 0.72, 1.3)); // 다리띠
  g.add(piece(fm, metal()), piece(sm, soft())); return { g, wheels };
}

/** 주인공과 휠체어. 앞이 -z. */
export function rider() {
  const root = new THREE.Group(), all = new THREE.Group(); all.rotation.y = Math.PI; root.add(all); // 안쪽은 +z를 앞으로 만든다
  const { g: chair, bigs, casters } = wheelchair(0xe8762c), { g: beach, wheels } = beachChair(); beach.visible = false;
  const k = human(HERO), body = new THREE.Group(); body.add(k.root); k.hips.position.set(0, 0.625, -0.09);
  k.legs.forEach(({ s, hip, knee }) => { hip.rotation.set(-1.5, 0, s * 0.05, 'XYZ'); knee.rotation.x = 1.17; });
  const phones = piece([dye(new THREE.TorusGeometry(0.1, 0.0095, 8, 26, Math.PI).translate(0, 0.12, 0), 0xe8762c), ...[-1, 1].map((s) => dye(new THREE.CylinderGeometry(0.04, 0.036, 0.034, 20).rotateZ(Math.PI / 2).translate(s * 0.095, 0.098, 0), 0x22282b)), ...[-1, 1].map((s) => dye(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 18).rotateZ(Math.PI / 2).translate(s * 0.115, 0.098, 0), 0xe8762c))]); phones.visible = false; k.head.add(phones);
  const shades = piece([-1, 1].flatMap((s) => [dye(new THREE.SphereGeometry(0.022, 14, 10).scale(1.1, 0.85, 0.35).translate(s * 0.031, 0.104, 0.092), 0x14181a), dye(new THREE.BoxGeometry(0.005, 0.006, 0.09).translate(s * 0.076, 0.107, 0.045), 0x14181a)]), metal()); shades.visible = false; k.head.add(shades);
  const vest = lifeVest(0xffc52e); vest.visible = false; k.upper.add(vest);
  const shadow = contact(1.05, 1.5); all.add(chair, beach, body, shadow);
  const GRIP = { back: 0.74, y: 0.95, z: 0.38, x: 0.195 }, BEACH = { back: 1.12, y: 0.99, z: 0.62, x: 0.17 }; let pose = null, clock = 0;
  let phase = 0, onBeach = false, isPushed = false, box = null, seated = 0, act = 0; const goal = new V(), lap = new V(), rim = new V();
  /** 바퀴 고리 위의 점(각도 a, 0이 맨 위 +가 앞)을 몸통 좌표로 옮긴다 */
  const local = (v) => { v.sub(k.hips.position); const c = Math.cos(-k.upper.rotation.x), n = Math.sin(-k.upper.rotation.x), y = v.y * c - v.z * n, z = v.y * n + v.z * c; return v.set(v.x, y, z); };
  root.userData = {
    kit: k, headphones(on) { phones.visible = on; }, shades(on) { shades.visible = on; },
    /** 다른 사람이 밀어 주는 동안에는 손을 무릎에 둔다 */
    pushed(on) { isPushed = !!on; },
    /** 무릎에 올려 나르는 감귤 상자 */
    carry(on) { if (on && !box) { box = tangerineBox(); box.position.set(0, 0.655, 0.27); body.add(box); } if (box) box.visible = !!on; },
    beach(on) { onBeach = on; chair.visible = !on; beach.visible = on; body.position.set(0, on ? -0.13 : 0, on ? 0.02 : 0); k.legs.forEach(({ s, hip, knee }) => { hip.rotation.x = on ? -1.52 : -1.5; hip.rotation.z = s * (on ? 0.03 : 0.05); knee.rotation.x = on ? 0.14 : 1.17; }); },
    vest(on) { vest.visible = !!on; },
    /** 뒤에서 미는 사람이 설 자리와 손잡이 자리(뒤로 몇 m, 높이, 좌우) */
    get grip() { return onBeach ? BEACH : GRIP; },
    /** 사진 자세: 'cheer' 두 팔 번쩍, 'wave' 손 흔들기, null 평소 */
    pose(v) { pose = v || null; }, beachRoot: beach,
    /** 자동차로 옮겨 타기. a: 몸이 좌석으로 옮겨 앉은 정도, b: 휠체어를 접어 뒷자리에 실은 정도. to = 좌석과 짐칸 자리 */
    transfer(a = 0, b = 0, to) {
      seated = a; const e = a * a * (3 - 2 * a); body.position.set(-(to?.x || 0) * e, (to?.y || 0) * e + Math.sin(a * Math.PI) * 0.1, -(to?.z || 0) * e); shadow.visible = a < 0.5;
      const f = Math.min(1, b / 0.3), back = Math.min(1, Math.max(0, (b - 0.25) / 0.3)), inn = Math.max(0, (b - 0.55) / 0.45), q = inn * inn * (3 - 2 * inn); chair.scale.x = 1 - 0.55 * f; chair.position.set(-(to?.cx || 0) * q, (to?.cy || 0) * Math.min(1, q * 2.2), -(to?.cz || 0) * back + 0); beach.position.set(0, 0, 0);
    },
    animate(dt, speed, side, slope) {
      clock += dt;
      bigs.forEach((b, i) => { b.rotation.x += ((speed + (i ? -1 : 1) * side * -0.35 * Math.min(1, Math.abs(speed) + 0.4)) * dt) / R; }); wheels.forEach((b) => { b.rotation.x += (speed * dt) / b.userData.r; });
      const steer = THREE.MathUtils.clamp(-side * 0.75, -1.1, 1.1) + (speed < -0.1 ? Math.PI : 0); casters.forEach(({ c, wheel }) => { c.rotation.y = damp(c.rotation.y, steer, dt * 7); wheel.rotation.x += (speed * dt) / 0.062; }); // 앞바퀴는 가는 쪽으로 늦게 따라 돈다
      const moving = Math.min(1, Math.abs(speed) / 1.2) * (onBeach || seated || isPushed ? 0 : 1); act = damp(act, moving, dt * 5); const rate = 3.6 + Math.abs(speed) * 0.75; phase += dt * rate * moving;
      // 한 번 밀기: 앞 45%는 고리를 잡고 밀고, 나머지는 손을 떼어 뒤로 돌아온다
      const u = (phase / (Math.PI * 2)) % 1, push = u < 0.45, w = push ? u / 0.45 : (u - 0.45) / 0.55, sw = w * w * (3 - 2 * w), ang = push ? -0.42 + sw * 1.24 : 0.82 - sw * 1.24, off = push ? 0 : Math.sin(w * Math.PI) * 0.075, thrust = push ? Math.sin(w * Math.PI) : -0.25 * Math.sin(w * Math.PI);
      const lean = act * (0.13 + thrust * 0.11) + Math.max(0, slope) * 1.5 + Math.min(0, slope) * 0.7; k.upper.rotation.x = damp(k.upper.rotation.x, THREE.MathUtils.clamp(lean + (onBeach ? (pose ? -0.2 : -0.36) : 0), -0.42, 0.5), dt * 9); k.upper.rotation.y = damp(k.upper.rotation.y, -side * 0.1, dt * 4); k.upper.rotation.z = damp(k.upper.rotation.z, side * 0.05, dt * 4);
      k.head.rotation.x = -k.upper.rotation.x * 0.75; k.head.rotation.y = damp(k.head.rotation.y, -side * 0.3, dt * 4);
      k.arms.forEach((a) => {
        if (pose === 'cheer' || (pose === 'wave' && a.s > 0)) { const q = Math.min(1, dt * 7), w = Math.sin(clock * (pose === 'cheer' ? 5 : 6)); a.sh.rotation.x = damp(a.sh.rotation.x, 0, q); a.sh.rotation.z = damp(a.sh.rotation.z, a.s * (pose === 'cheer' ? 2.62 + w * 0.08 : 2.3), q); a.el.rotation.x = damp(a.el.rotation.x, -0.25, q); a.el.rotation.z = damp(a.el.rotation.z, a.s * (pose === 'cheer' ? 0.1 : 0.35 + w * 0.42), q); return; }
        const r = RIM + 0.012 + off; rim.set(a.s * (HUB.x + 0.034 + off * 0.5), HUB.y + Math.cos(ang) * r, HUB.z + Math.sin(ang) * r); local(rim);
        if (seated > 0.6) lap.set(a.s * 0.14, 0.93, 0.33); else if (onBeach) lap.set(a.s * 0.385, 0.93, 0.06); else lap.set(a.s * 0.1, 0.72, 0.2); local(lap); goal.copy(lap).lerp(rim, act); reach(a, goal.x, goal.y, goal.z, Math.min(1, dt * 16)); a.el.rotation.z = damp(a.el.rotation.z, -a.s * 0.1 * (1 - act), dt * 6);
      });
    },
  };
  return root;
}
