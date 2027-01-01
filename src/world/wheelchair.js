import * as THREE from 'three';
import { paint, contact, textPanel } from './materials.js';
import { group, mesh } from './props.js';
import { merge, once } from './jeju.js';
import { dye, human, loft, piece, reach } from './people.js';
import { HERO, lifeVest } from './swim.js';

const V = THREE.Vector3, damp = (a, b, k) => a + (b - a) * Math.min(1, k), HUB = { x: 0.315, y: 0.305, z: -0.06 }, R = 0.305, RIM = 0.265;
const pipe = (pts, r, c, seg = 20) => dye(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V(...p)), false, 'catmullrom', 0.12), seg, r, 9), c);
const slab = (w, h, d, c, x, y, z, rx = 0) => dye(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), c);
const metal = () => once('chairMetal', () => paint(0xffffff, 0.3, { metalness: 0.65, vertexColors: true })), soft = () => once('chairSoft', () => paint(0xffffff, 0.88, { vertexColors: true, side: THREE.DoubleSide }));
export const KIND = { gold: [0xf4bd34, 0xc98a16], silver: [0xd6dbe0, 0x939ba3], bronze: [0xc98148, 0x8d5328], sea: [0x35a7b0, 0x1d6c78] };
export const kindOf = (n) => ['sea', 'gold', 'silver', 'bronze'][n] || 'sea';
/** 메달. 목 아래에서 가슴까지 늘어진 파란 끈 */
export function medalOf(kind) {
  const [a, b] = KIND[kind];
  return piece([...[-1, 1].map((s) => pipe([[s * 0.075, 0.5, 0.03], [s * 0.07, 0.42, 0.128], [s * 0.012, 0.275, 0.155]], 0.008, 0x2f86a6, 10)), dye(new THREE.CylinderGeometry(0.052, 0.052, 0.013, 32).rotateX(Math.PI / 2 - 0.12).translate(0, 0.23, 0.164), a), dye(new THREE.TorusGeometry(0.05, 0.007, 8, 32).rotateX(-0.12).translate(0, 0.23, 0.168), b), dye(new THREE.CylinderGeometry(0.026, 0.026, 0.018, 5).rotateX(Math.PI / 2 - 0.12).translate(0, 0.23, 0.164), b)], metal());
}

/** 쓰던 흔적: 땅에 닿는 바깥쪽은 먼지가 앉고 옆은 검은 채로, 손이 닿는 고리는 군데군데 닳았다 */
function worn(geo, r0, r1, to, k) { const p = geo.attributes.position, c = geo.attributes.color, q = new THREE.Color(to), b = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x), n = 0.55 + 0.3 * Math.sin(a * 7 + 1) * Math.sin(a * 3) + 0.15 * Math.sin(a * 31), f = THREE.MathUtils.smoothstep(r, r0, r1) * n * k; b.fromBufferAttribute(c, i).lerp(q, Math.max(0, Math.min(1, f))); c.setXYZ(i, b.r, b.g, b.b); } return geo; }
/** 바닥 무늬: 비스듬한 홈이 난 타이어 */
const tread = () => { const L = []; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, s = i % 2 ? 1 : -1; L.push(dye(new THREE.BoxGeometry(0.0022, 0.0036, 0.011).rotateX(s * 0.6).translate(R + 0.0002, 0, s * 0.0045).rotateZ(a), 0x3a3734)); } return L; };
/** 큰 뒷바퀴: 타이어, 테, 살 24개, 손으로 미는 고리. 축은 x. */
function bigWheel(s, { spoke = 0xd5dadb, knob = false } = {}) {
  const t = (r, w, c, seg = 48) => dye(new THREE.TorusGeometry(r, w, 10, seg), c), spokes = [];
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, k = i % 2 ? 1 : -1, h = a + k * 0.5, A = new V(Math.cos(h) * 0.024, Math.sin(h) * 0.024, k * 0.022), B = new V(Math.cos(a) * 0.278, Math.sin(a) * 0.278, 0), g = new THREE.CylinderGeometry(0.0013, 0.0013, A.distanceTo(B), 4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray()); spokes.push(dye(g, spoke)); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; spokes.push(dye(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6).rotateX(Math.PI / 2).translate(Math.cos(a) * RIM, Math.sin(a) * RIM, s * 0.018), 0x9aa2a4)); }
  const g = group(new THREE.Mesh(merge([t(0.282, 0.008, 0x23282b), worn(t(RIM, 0.0088, 0xc9cfd1, 96), 0.2, 0.21, 0x7d7a74, 0.55).translate(0, 0, s * 0.034), dye(new THREE.CylinderGeometry(0.026, 0.026, 0.056, 16).rotateX(Math.PI / 2), 0x2b3135), ...spokes]), metal()), new THREE.Mesh(merge(knob ? [t(R - 0.024, 0.024, 0x1b1c1e), ...Array.from({ length: 60 }, (_, i) => { const a = i / 60 * Math.PI * 2; return dye(new THREE.BoxGeometry(0.014, 0.014, 0.014).rotateZ(a).translate(Math.cos(a) * (R + 0.001), Math.sin(a) * (R + 0.001), ((i % 3) - 1) * 0.014), 0x232426); })] : [worn(t(R - 0.0125, 0.0125, 0x1b1c1e, 96), R - 0.009, R, 0x8b8172, 0.85), ...tread()]), soft()));
  g.children.forEach((m) => { m.castShadow = m.receiveShadow = true; }); const turn = group(g); g.rotation.y = Math.PI / 2; return turn;
}
/** 수동 휠체어. 앞이 +z. */
/** o: frame 틀 색, camber 바퀴 기울기, casters 앞바퀴, bag 배낭, spoke 살 색, knob 산길 바퀴 */
export function wheelchair(accent, o = {}) {
  const g = new THREE.Group(), frame = o.frame ?? 0x2f373c, bag = o.bag ?? true, dark = 0x1d2326, bigs = [], casters = [], fm = [], sm = [];
  for (const s of [-1, 1]) {
    fm.push(pipe([[s * 0.205, 0.5, -0.2], [s * 0.205, 0.505, 0.12], [s * 0.2, 0.46, 0.3], [s * 0.17, 0.26, 0.4], [s * 0.15, 0.09, 0.45]], 0.0135, frame, 34), pipe([[s * 0.205, 0.24, -0.14], [s * 0.205, 0.235, 0.24], [s * 0.196, 0.4, 0.335]], 0.012, frame), pipe([[s * 0.205, 0.22, -0.15], [s * 0.2, 0.5, -0.19], [s * 0.195, 0.9, -0.235], [s * 0.195, 0.925, -0.33]], 0.0125, frame, 30), pipe([[s * 0.205, 0.5, 0.05], [s * 0.205, 0.24, 0.05]], 0.011, frame, 4), pipe([[s * 0.205, HUB.y, HUB.z], [s * 0.285, HUB.y, HUB.z]], 0.013, frame, 2));
    sm.push(pipe([[s * 0.195, 0.925, -0.25], [s * 0.195, 0.927, -0.345]], 0.0175, dark, 4)); // 보호자 손잡이
    sm.push(loft([[-0.2, 0.004, 0.08, 0], [0.17, 0.004, 0.05, 0]], accent, 12).rotateX(Math.PI / 2).translate(s * 0.232, 0.59, -0.03)); // 바퀴 덮개
    const w = new THREE.Group(), wheel = bigWheel(s, o); w.position.set(s * (HUB.x + (o.wide || 0)), HUB.y, HUB.z); w.rotation.z = s * (o.camber ?? 0.045); w.add(wheel); bigs.push(wheel); g.add(w);
    if (o.casters === false) continue;
    const c = new THREE.Group(); c.position.set(s * 0.215, 0.215, 0.27); const wheelS = new THREE.Mesh(merge([dye(new THREE.CylinderGeometry(0.062, 0.062, 0.026, 22).rotateZ(Math.PI / 2), 0x1b1c1e), dye(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 5).rotateZ(Math.PI / 2), 0xc9cfd1)]), soft()); wheelS.position.set(0, -0.153, -0.035); wheelS.castShadow = true;
    const fork = new THREE.Mesh(merge([-1, 1].map((k) => pipe([[0, -0.03, 0], [k * 0.021, -0.06, -0.008], [k * 0.021, -0.153, -0.035]], 0.006, 0xaab2b4, 8)).concat(dye(new THREE.CylinderGeometry(0.015, 0.015, 0.05, 10), frame))), metal()); fork.castShadow = true; c.add(wheelS, fork); casters.push({ c, wheel: wheelS }); g.add(c);
  }
  fm.push(pipe([[-0.205, 0.235, 0.05], [0.205, 0.235, 0.05]], 0.011, frame, 2), pipe([[-0.205, 0.24, -0.12], [0.205, 0.24, -0.12]], 0.011, frame, 2), pipe([[-0.15, 0.09, 0.45], [0.15, 0.09, 0.45]], 0.011, frame, 2), dye(new THREE.CylinderGeometry(0.0135, 0.0135, 0.6, 10).rotateZ(Math.PI / 2).translate(0, HUB.y, HUB.z), frame));
  sm.push(slab(0.3, 0.014, 0.17, 0x2b3135, 0, 0.082, 0.5, -0.12), loft([[-0.215, 0.18, 0.018], [-0.2, 0.196, 0.03], [0.18, 0.194, 0.03], [0.205, 0.18, 0.018]], 0x23292c, 20).rotateX(Math.PI / 2).translate(0, 0.525, 0.02));
  sm.push(loft([[0.55, 0.186, 0.012, -0.21], [0.57, 0.195, 0.022, -0.212], [0.75, 0.192, 0.026, -0.235], [0.87, 0.185, 0.022, -0.245], [0.885, 0.17, 0.01, -0.246]], 0x23292c, 22));
  // 등받이에 건 배낭: 덮개와 앞주머니
  const A = new THREE.Color(accent), low = A.clone().multiplyScalar(0.72); if (bag) sm.push(loft([[0.5, 0.12, 0.05, -0.315], [0.52, 0.148, 0.072, -0.318], [0.72, 0.15, 0.076, -0.318], [0.8, 0.14, 0.066, -0.31], [0.835, 0.1, 0.04, -0.3], [0.842, 0.01, 0.01, -0.3]], (a, y) => (y > 0.77 ? low : A), 24, (a) => 1 + 0.09 * Math.cos(a * 4 + Math.PI)), loft([[0.535, 0.09, 0.02, -0.39], [0.55, 0.105, 0.032, -0.39], [0.66, 0.103, 0.03, -0.39], [0.675, 0.09, 0.016, -0.39]], low, 18)); if (bag) for (const s of [-1, 1]) sm.push(pipe([[s * 0.09, 0.82, -0.31], [s * 0.14, 0.88, -0.29], [s * 0.185, 0.905, -0.27]], 0.008, low, 8));
  const F = new THREE.Mesh(merge(fm), metal()), T = new THREE.Mesh(merge(sm), soft()); for (const m of [F, T]) m.castShadow = m.receiveShadow = true; g.add(F, T);
  return { g, bigs, casters, roll: [], hands: 'rim' };
}
const small = (r, w, rim = 0xc9cfd1) => { const m = new THREE.Mesh(merge([dye(new THREE.TorusGeometry(r - w * 0.42, w * 0.42, 10, 30).rotateY(Math.PI / 2), 0x1b1c1e), dye(new THREE.CylinderGeometry(r * 0.72, r * 0.72, w * 0.55, 24).rotateZ(Math.PI / 2), 0x33393c), ...Array.from({ length: 5 }, (_, i) => dye(new THREE.BoxGeometry(w * 0.62, r * 0.62, r * 0.16).translate(0, r * 0.36, 0).rotateX(i / 5 * Math.PI * 2), rim)), dye(new THREE.CylinderGeometry(r * 0.2, r * 0.2, w * 0.8, 14).rotateZ(Math.PI / 2), rim)]), soft()); m.castShadow = true; return m; };
const put = (g, o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
const rbox = (w, h, d, c, x, y, z, rx = 0) => loft([[-h / 2, w / 2 - 0.02, d / 2 - 0.02], [-h / 2 + 0.012, w / 2, d / 2], [h / 2 - 0.012, w / 2, d / 2], [h / 2, w / 2 - 0.02, d / 2 - 0.02]], c, 28, (a) => 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))) * (0.86 + 0.14 * Math.abs(Math.sin(2 * a)) ** 0.4 * 0.2)).rotateX(rx).translate(x, y, z);
/** 오른쪽 팔걸이에 달린 조이스틱 */
const stick = (sm, fm, y = 0.735) => { for (const s of [-1, 1]) { fm.push(pipe([[s * 0.255, 0.5, 0.04], [s * 0.262, y - 0.03, 0.05]], 0.011, 0x2f373c, 4)); sm.push(rbox(0.06, 0.032, 0.3, 0x1d2326, s * 0.262, y - 0.012, 0.03)); } sm.push(rbox(0.066, 0.045, 0.1, 0x14181a, -0.262, y, 0.215), dye(new THREE.CylinderGeometry(0.006, 0.006, 0.05, 8).translate(-0.262, y + 0.045, 0.225), 0x9aa2a4), dye(new THREE.SphereGeometry(0.015, 12, 10).translate(-0.262, y + 0.075, 0.225), 0x1d2326), slab(0.03, 0.004, 0.018, 0x59d08a, -0.262, y + 0.024, 0.185)); };
/** 고를 수 있는 보조기기. 두 센터와 휠셰어 누리집에 올라 있는 종류를 보고, 상표 없이 모양만 살려 만들었다. 앞이 +z */
export const GEAR = {
  manual: () => wheelchair(0xe8762c),
  // 꼬리형 전동 키트: 차축 뒤에 붙는 작은 구동 바퀴
  tail() {
    const q = wheelchair(0xe8762c), sm = [loft([[-0.2, 0.012, 0.012], [-0.185, 0.034, 0.034], [-0.05, 0.043, 0.043], [0.1, 0.038, 0.038], [0.16, 0.018, 0.018]], (a, y) => new THREE.Color(Math.abs(y + 0.02) < 0.012 ? 0x59b7d8 : 0xf0f1ee), 22).rotateX(Math.PI / 2 + 0.42).translate(0, 0.235, -0.27), rbox(0.075, 0.03, 0.1, 0x14181a, -0.2, 0.545, 0.2), dye(new THREE.CylinderGeometry(0.02, 0.022, 0.018, 18).translate(-0.2, 0.568, 0.2), 0x59b7d8)], fm = [pipe([[0, 0.305, -0.08], [0, 0.26, -0.2]], 0.014, 0x2f373c, 4)]; for (const s of [-1, 1]) fm.push(pipe([[s * 0.026, 0.19, -0.38], [s * 0.034, 0.115, -0.47]], 0.008, 0xaab2b4, 4)); q.g.add(piece(sm, soft()), piece(fm, metal())); q.roll.push({ o: put(q.g, small(0.112, 0.05, 0x59b7d8), 0, 0.112, -0.47), r: 0.112 }); q.hands = 'puck'; return q;
  },
  // 가벼운 접이식 전동휠체어: 작은 바퀴와 조이스틱
  fold() {
    const g = new THREE.Group(), fm = [], sm = [], roll = [], casters = [], T = 0x23292c, O = 0xe8762c; for (const s of [-1, 1]) {
      fm.push(pipe([[s * 0.21, 0.17, -0.2], [s * 0.21, 0.5, 0.14]], 0.016, T, 6), pipe([[s * 0.225, 0.19, 0.34], [s * 0.225, 0.47, -0.16]], 0.016, O, 6), pipe([[s * 0.205, 0.5, -0.2], [s * 0.205, 0.505, 0.16], [s * 0.19, 0.36, 0.36], [s * 0.15, 0.1, 0.45]], 0.014, T, 26), pipe([[s * 0.21, 0.46, -0.16], [s * 0.205, 0.9, -0.24], [s * 0.2, 0.93, -0.34]], 0.014, T, 20)); sm.push(pipe([[s * 0.2, 0.93, -0.26], [s * 0.2, 0.935, -0.35]], 0.018, 0x1d2326, 4), rbox(0.075, 0.1, 0.22, 0x33393c, s * 0.13, 0.4, -0.06), slab(0.076, 0.012, 0.1, O, s * 0.13, 0.4, 0.056)); roll.push({ o: put(g, small(0.155, 0.06, 0x9aa2a4), s * 0.265, 0.155, -0.16), r: 0.155 });
      const c = new THREE.Group(), w = small(0.088, 0.04, 0x9aa2a4); w.position.set(0, -0.112, -0.03); c.add(w, piece([pipe([[0, 0, 0], [s * 0.03, -0.05, -0.01], [s * 0.03, -0.112, -0.03]], 0.008, 0xaab2b4, 8)], metal())); c.position.set(s * 0.235, 0.2, 0.33); g.add(c); casters.push({ c, wheel: w, r: 0.088 }); }
    fm.push(pipe([[-0.21, 0.2, -0.18], [0.21, 0.2, -0.18]], 0.012, T, 2), pipe([[-0.15, 0.1, 0.45], [0.15, 0.1, 0.45]], 0.011, T, 2)); sm.push(rbox(0.4, 0.06, 0.4, 0x23292c, 0, 0.515, 0.0), rbox(0.39, 0.05, 0.38, 0x2c3337, 0, 0.72, -0.235, Math.PI / 2 - 0.1), slab(0.3, 0.012, 0.012, O, 0, 0.9, -0.215), slab(0.3, 0.014, 0.17, 0x2b3135, 0, 0.085, 0.5, -0.12)); stick(sm, fm); g.add(piece(fm, metal()), piece(sm, soft())); return { g, bigs: [], casters, roll, hands: 'stick' };
  },
  // 수·전동 휠체어: 바퀴 속 모터. 손으로도 밀고 조이스틱으로도 간다
  hub() { const q = wheelchair(0x2f86a6, { frame: 0x1f2426 }), sm = [rbox(0.24, 0.12, 0.18, 0x2c3337, 0, 0.36, -0.03), slab(0.1, 0.05, 0.004, 0x59b7d8, 0, 0.37, 0.062)], fm = []; for (const s of [-1, 1]) sm.push(loft([[-0.03, 0.07, 0.07], [-0.024, 0.094, 0.094], [0.024, 0.094, 0.094], [0.03, 0.07, 0.07]], 0xb9bfc1, 30).rotateZ(Math.PI / 2).translate(s * 0.31, 0.305, -0.06)); stick(sm, fm); q.g.add(piece(sm, soft()), piece(fm, metal())); q.hands = 'stick'; return q; },
  // 접이식 전동 스쿠터: 손잡이 기둥을 잡고 탄다
  scooter() {
    const g = new THREE.Group(), B = 0x2f6fae, D = 0x23292c, roll = [], fm = [pipe([[0, 0.14, 0.62], [0, 0.5, 0.52], [0, 0.86, 0.4]], 0.021, 0xb9bfc1, 14), pipe([[-0.23, 0.9, 0.34], [-0.12, 0.915, 0.39], [0.12, 0.915, 0.39], [0.23, 0.9, 0.34]], 0.013, D, 20), pipe([[0, 0.14, -0.12], [0, 0.48, -0.06]], 0.024, 0xb9bfc1, 4)], sm = [rbox(0.36, 0.045, 0.62, D, 0, 0.13, 0.2), rbox(0.3, 0.012, 0.44, 0x3b4347, 0, 0.158, 0.28), rbox(0.38, 0.12, 0.26, D, 0, 0.2, -0.2), slab(0.3, 0.02, 0.006, B, 0, 0.22, -0.335), rbox(0.42, 0.065, 0.4, B, 0, 0.515, -0.01), rbox(0.4, 0.055, 0.34, B, 0, 0.71, -0.235, Math.PI / 2 - 0.12), rbox(0.17, 0.05, 0.1, 0x14181a, 0, 0.93, 0.385, 0.5), slab(0.1, 0.004, 0.05, 0x59d08a, 0, 0.957, 0.37, 0.5), rbox(0.16, 0.14, 0.08, B, 0, 0.34, 0.6)]; for (const s of [-1, 1]) { sm.push(pipe([[s * 0.15, 0.908, 0.375], [s * 0.24, 0.895, 0.33]], 0.018, 0x1d2326, 5), pipe([[s * 0.2, 0.9, -0.255], [s * 0.2, 0.905, -0.34]], 0.017, D, 4), rbox(0.05, 0.03, 0.24, D, s * 0.25, 0.7, 0)); fm.push(pipe([[s * 0.23, 0.52, -0.16], [s * 0.25, 0.69, -0.12]], 0.011, D, 4), pipe([[s * 0.18, 0.78, -0.24], [s * 0.2, 0.9, -0.27]], 0.011, D, 4)); roll.push({ o: put(g, small(0.112, 0.055), s * 0.22, 0.112, -0.24), r: 0.112 }, { o: put(g, small(0.105, 0.05), s * 0.1, 0.105, 0.64), r: 0.105 }); }
    g.add(piece(fm, metal()), piece(sm, soft())); return { g, bigs: [], casters: [], roll, hands: 'bar', bar: [0.2, 0.905, 0.35] };
  },
  // 물놀이용 공기압 휠체어: 배터리 없이 공기통의 힘으로 가고 통째로 물에 젖어도 된다. 조이스틱, 허리띠, 젤 방석
  water() {
    const g = new THREE.Group(), fm = [], sm = [], roll = [], casters = [], Y = 0xf4c21f, B = 0x1f86b4, W = 0xf2f4f1; for (const s of [-1, 1]) {
      fm.push(pipe([[s * 0.24, 0.17, -0.3], [s * 0.24, 0.3, -0.26], [s * 0.24, 0.5, -0.22], [s * 0.235, 0.96, -0.34]], 0.021, W, 20), pipe([[s * 0.24, 0.3, -0.26], [s * 0.24, 0.3, 0.26], [s * 0.2, 0.26, 0.4], [s * 0.17, 0.1, 0.52]], 0.021, W, 24), pipe([[s * 0.24, 0.3, 0.16], [s * 0.24, 0.5, 0.18], [s * 0.25, 0.7, 0.16], [s * 0.25, 0.71, -0.22]], 0.018, W, 20), pipe([[s * 0.24, 0.96, -0.34], [s * 0.24, 0.97, -0.46]], 0.018, W, 4)); sm.push(pipe([[s * 0.24, 0.965, -0.38], [s * 0.24, 0.97, -0.47]], 0.024, B, 4), rbox(0.075, 0.035, 0.3, B, s * 0.25, 0.735, 0.0), dye(new THREE.CapsuleGeometry(0.072, 0.3, 6, 18).rotateX(Math.PI / 2).translate(s * 0.1, 0.24, -0.14), Y), dye(new THREE.CylinderGeometry(0.074, 0.074, 0.02, 20).rotateX(Math.PI / 2).translate(s * 0.1, 0.24, -0.02), 0x23292c));
      roll.push({ o: put(g, small(0.16, 0.075, W), s * 0.3, 0.16, -0.24), r: 0.16 }); const c = new THREE.Group(), w = small(0.1, 0.06, W); w.position.set(0, -0.115, -0.035); c.add(w, piece([pipe([[0, 0, 0], [s * 0.036, -0.05, -0.01], [s * 0.036, -0.115, -0.035]], 0.011, W, 8)], metal())); c.position.set(s * 0.24, 0.215, 0.33); g.add(c); casters.push({ c, wheel: w, r: 0.1 }); }
    sm.push(rbox(0.42, 0.075, 0.42, B, 0, 0.51, 0.0), rbox(0.4, 0.05, 0.44, B, 0, 0.76, -0.27, Math.PI / 2 - 0.12), slab(0.36, 0.016, 0.19, W, 0, 0.09, 0.56, -0.1), slab(0.3, 0.02, 0.02, Y, 0, 0.93, -0.265), rbox(0.12, 0.05, 0.1, 0x23292c, -0.25, 0.765, 0.17), pipe([[-0.25, 0.78, 0.17], [-0.25, 0.86, 0.175]], 0.009, 0x23292c, 3), dye(new THREE.SphereGeometry(0.022, 14, 10).translate(-0.25, 0.87, 0.176), Y), pipe([[-0.25, 0.74, 0.12], [-0.28, 0.5, -0.05], [-0.16, 0.3, -0.1]], 0.007, 0x23292c, 16), pipe([[-0.215, 0.6, -0.12], [-0.12, 0.72, 0.03], [0, 0.745, 0.06], [0.12, 0.72, 0.03], [0.215, 0.6, -0.12]], 0.014, 0x23292c, 24), rbox(0.06, 0.03, 0.05, Y, 0, 0.745, 0.065));
    g.add(piece(fm, metal()), piece(sm, soft())); return { g, bigs: [], casters, roll, hands: 'stick' };
  },
  // 스포츠형: 바퀴가 여덟 팔 자로 벌어져 빠르고 잘 돈다
  sport() { const q = wheelchair(0x2f9fd0, { frame: 0x2f9fd0, camber: 0.24, wide: 0.05, bag: false, spoke: 0x2f7fd0 }), fm = [pipe([[-0.17, 0.12, 0.47], [-0.19, 0.12, 0.62], [0, 0.12, 0.67], [0.19, 0.12, 0.62], [0.17, 0.12, 0.47]], 0.012, 0x2f9fd0, 26)]; q.g.add(piece(fm, metal())); q.fast = 1; return q; },
  // 산길용: 우툴두툴한 큰 바퀴 둘과 뒤쪽 작은 바퀴, 두 손으로 젓는 지렛대
  trike() {
    const q = wheelchair(0x2b63b0, { frame: 0x2b63b0, wide: 0.03, casters: false, bag: false, knob: true, spoke: 0x9aa2a4 }), fm = [pipe([[0, 0.3, -0.06], [0, 0.34, -0.26], [0, 0.29, -0.44], [0, 0.14, -0.5]], 0.018, 0x2b63b0, 16), pipe([[-0.17, 0.26, 0.4], [-0.12, 0.22, 0.1], [0, 0.29, -0.06]], 0.013, 0x2b63b0, 10), pipe([[0.17, 0.26, 0.4], [0.12, 0.22, 0.1], [0, 0.29, -0.06]], 0.013, 0x2b63b0, 10)], sm = [rbox(0.34, 0.05, 0.2, 0x23292c, 0, 0.98, -0.255, Math.PI / 2 - 0.05)]; q.g.add(piece(fm, metal()), piece(sm, soft())); q.roll.push({ o: put(q.g, small(0.135, 0.065), 0, 0.135, -0.5), r: 0.135 });
    q.levers = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * 0.272, 0.31, 0.02); l.add(piece([pipe([[0, 0, 0], [0, 0.3, 0.03], [0, 0.5, 0.05]], 0.012, 0xaab2b4, 8)], metal()), piece([pipe([[0, 0.48, 0.047], [0, 0.6, 0.06]], 0.018, 0x1d2326, 4), pipe([[0, 0.5, 0.07], [0, 0.58, 0.1]], 0.005, 0xaab2b4, 4)], soft())); q.g.add(l); return l; }); q.hands = 'lever'; return q;
  },
  // 앞에 끼우는 보조동력: 손잡이가 달린 전동 앞바퀴
  front() {
    const q = wheelchair(0xe8762c), D = 0x23292c, fm = [pipe([[0, 0.36, 0.84], [0, 0.62, 0.68], [0, 0.88, 0.42]], 0.019, D, 14), pipe([[-0.26, 0.93, 0.3], [-0.2, 0.93, 0.38], [0.2, 0.93, 0.38], [0.26, 0.93, 0.3]], 0.013, D, 24), pipe([[-0.17, 0.27, 0.4], [-0.1, 0.36, 0.62], [0, 0.42, 0.79]], 0.013, 0xaab2b4, 10), pipe([[0.17, 0.27, 0.4], [0.1, 0.36, 0.62], [0, 0.42, 0.79]], 0.013, 0xaab2b4, 10)], sm = [rbox(0.13, 0.2, 0.1, 0x14181a, 0, 0.6, 0.72, -0.55), slab(0.09, 0.02, 0.006, 0x59d08a, 0, 0.665, 0.735, -0.55), rbox(0.1, 0.03, 0.06, 0x14181a, 0, 0.955, 0.38, 0.5), dye(new THREE.SphereGeometry(0.035, 14, 10).scale(1, 1, 0.6).translate(0, 0.47, 0.86), 0xfdf4d8), dye(new THREE.TorusGeometry(0.2, 0.012, 6, 20, Math.PI * 0.8).rotateY(Math.PI / 2).rotateX(-0.3).scale(5, 1, 1).translate(0, 0.18, 0.86), D)]; for (const s of [-1, 1]) { fm.push(pipe([[s * 0.045, 0.38, 0.84], [s * 0.05, 0.18, 0.86]], 0.011, D, 4)); sm.push(pipe([[s * 0.21, 0.93, 0.365], [s * 0.265, 0.93, 0.295]], 0.017, 0x1d2326, 5)); } q.g.add(piece(fm, metal()), piece(sm, soft())); q.roll.push({ o: put(q.g, small(0.18, 0.06, 0x9aa2a4), 0, 0.18, 0.86), r: 0.18 }); q.hands = 'bar'; q.bar = [0.23, 0.93, 0.335]; return q;
  },
};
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
const glow = (c) => once('glow' + c, () => new THREE.MeshBasicMaterial({ color: c }));
const DECO = {
  light() { const g = new THREE.Group(); for (let i = 0; i < 4; i++) g.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.006, 6, 40).rotateY(Math.PI / 2), glow(0xffb84d))); return g; },
  flag() { const red = 0xd6303f, sm = [pipe([[0.17, 0.5, -0.27], [0.17, 1.1, -0.3], [0.17, 1.62, -0.34]], 0.006, 0xd5dadb, 6)]; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; sm.push(dye(new THREE.SphereGeometry(0.05, 12, 8).scale(1, 1, 0.35).translate(0.17 + Math.cos(a) * 0.05, 1.66 + Math.sin(a) * 0.05, -0.34), red)); } sm.push(dye(new THREE.SphereGeometry(0.028, 12, 8).scale(1, 1, 0.9).translate(0.17, 1.66, -0.335), 0xf2c02e), dye(new THREE.SphereGeometry(0.05, 10, 6).scale(1, 0.4, 0.2).rotateZ(0.6).translate(0.26, 1.6, -0.34), 0x35562c)); const g = new THREE.Group(); g.add(piece(sm, soft())); return g; },
};
/** look: 옷과 얼굴, id: 처음 타는 보조기기. 비우면 주인공 */
export function rider(look = {}, id = 'manual') {
  const root = new THREE.Group(), all = new THREE.Group(); all.rotation.y = Math.PI; root.add(all); // 안쪽은 +z를 앞으로 만든다
  const made = {}, decos = {}; let decoOn = [];
  const { g: beach, wheels } = beachChair(); beach.visible = false; let cur, gear = '';
  const use = (id) => { if (id === gear || !GEAR[id]) return; if (cur) cur.g.visible = false; gear = id; cur = made[id]; if (!cur) { cur = made[id] = GEAR[id](); all.add(cur.g); } cur.g.visible = !onBeach; };
  const k = human({ ...HERO, face: 'face-hero', hairdo: 'pony+', body: 'body-hero', ...look }), body = new THREE.Group(); body.add(k.root); k.hips.position.set(0, 0.625, -0.09);
  k.legs.forEach(({ s, hip, knee }) => { hip.rotation.set(-1.5, 0, s * 0.05, 'XYZ'); knee.rotation.x = 1.17; });
  const phones = piece([dye(new THREE.TorusGeometry(0.1, 0.0095, 8, 26, Math.PI).translate(0, 0.12, 0), 0xe8762c), ...[-1, 1].map((s) => dye(new THREE.CylinderGeometry(0.04, 0.036, 0.034, 20).rotateZ(Math.PI / 2).translate(s * 0.095, 0.098, 0), 0x22282b)), ...[-1, 1].map((s) => dye(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 18).rotateZ(Math.PI / 2).translate(s * 0.115, 0.098, 0), 0xe8762c))]); phones.visible = false; k.head.add(phones);
  const shades = piece([-1, 1].flatMap((s) => [dye(new THREE.SphereGeometry(0.022, 14, 10).scale(1.1, 0.85, 0.35).translate(s * 0.031, 0.104, 0.092), 0x14181a), dye(new THREE.BoxGeometry(0.005, 0.006, 0.09).translate(s * 0.076, 0.107, 0.045), 0x14181a)]), metal()); shades.visible = false; k.head.add(shades);
  const vest = lifeVest(0xffc52e); vest.visible = false; k.upper.add(vest);
  const medal = piece([...[-1, 1].map((s) => pipe([[s * 0.075, 0.5, 0.03], [s * 0.07, 0.42, 0.128], [s * 0.012, 0.275, 0.155]], 0.007, 0x2f86a6, 10)), dye(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 28).rotateX(Math.PI / 2 - 0.12).translate(0, 0.235, 0.162), 0xf2b632), dye(new THREE.TorusGeometry(0.043, 0.006, 8, 28).rotateX(-0.12).translate(0, 0.235, 0.165), 0xd98f1c)], metal()); medal.visible = false; k.upper.add(medal); const medals = {}; let worn = null;
  const bib = textPanel([look.no || '64', '제주, 모두의 길'], { w: 0.2, h: 0.14, bg: '#ffffff', fg: '#c44a16', size: 400 }); bib.position.set(0, 0.31, 0.142); bib.rotation.x = -0.12; bib.visible = false; k.upper.add(bib);
  const shadow = contact(1.05, 1.5); all.add(beach, body, shadow);
  const GRIP = { back: 0.74, y: 0.95, z: 0.38, x: 0.195 }, BEACH = { back: 1.12, y: 0.99, z: 0.62, x: 0.17 }; let pose = null, clock = 0;
  const SEAT = { raft: { y: -0.46, z: 0, hip: -1.5, knee: 0.12, wide: 0.06, lean: -0.24 }, dinghy: { y: -0.44, z: 0, hip: -1.62, knee: 0.42, wide: 0.05, lean: -0.3 }, sling: { y: 0, z: 0, hip: -1.75, knee: 1.1, wide: 0.02, lean: -0.3 }, seat: { y: 0, z: 0, hip: -1.5, knee: 1.45, wide: 0.05, lean: -0.1 } }; let perch = null, grabs = null, dry = '';
  var onBeach = false; let slap = 0, phase = 0, isPushed = false, box = null, act = 0; const goal = new V(), lap = new V(), rim = new V();
  /** 바퀴 고리 위의 점(각도 a, 0이 맨 위 +가 앞)을 몸통 좌표로 옮긴다 */
  const local = (v) => { v.sub(k.hips.position); const c = Math.cos(-k.upper.rotation.x), n = Math.sin(-k.upper.rotation.x), y = v.y * c - v.z * n, z = v.y * n + v.z * c; return v.set(v.x, y, z); };
  use(id);
  root.userData = {
    kit: k, headphones(on) { phones.visible = on; }, shades(on) { shades.visible = on; },
    /** 다른 사람이 밀어 주는 동안에는 손을 무릎에 둔다 */
    pushed(on) { isPushed = !!on; },
    /** 무릎에 올려 나르는 감귤 상자 */
    carry(on) { if (on && !box) { box = tangerineBox(); box.position.set(0, 0.655, 0.27); body.add(box); } if (box) box.visible = !!on; },
    /** 보조기기를 바꿔 탄다 */
    gear(id) { if (id) use(id); return gear; },
    /** 귤로 꾸민 것: 바퀴 조명, 동백 깃발 */
    deco(list) { for (const n of Object.keys(DECO)) { const on = list.includes(n); if (on && !decos[n]) { decos[n] = DECO[n](); all.add(decos[n]); } if (decos[n]) decos[n].visible = on && !onBeach; } if (decos.light) { const at = cur.bigs.length ? [-1, 1].map((s) => [s * 0.34, HUB.y, HUB.z, 0.2]) : cur.roll.slice(0, 4).map(({ o, r }) => { cur.g.updateMatrixWorld(true); const v = cur.g.worldToLocal(o.getWorldPosition(new V())); return [v.x + (Math.sign(v.x) || 0) * 0.035, v.y, v.z, r * 0.78]; }); decos.light.children.forEach((m, i) => { m.visible = !!at[i]; if (at[i]) { m.position.set(...at[i].slice(0, 3)); m.scale.setScalar(at[i][3] / 0.2); } }); } decoOn = list; },
    /** 완주 메달과 가슴 번호 */
    medal(on) { if (worn) worn.visible = false; medal.visible = on === true; if (typeof on === 'string') { worn = medals[on] ??= medalOf(on); worn.visible = true; k.upper.add(worn); } }, bib(on) { bib.visible = !!on; },
    beach(on) { onBeach = on; root.userData.deco(decoOn); cur.g.visible = !on; beach.visible = on; body.position.set(0, on ? -0.13 : 0, on ? 0.02 : 0); k.legs.forEach(({ s, hip, knee }) => { hip.rotation.x = on ? -1.52 : -1.5; hip.rotation.z = s * (on ? 0.03 : 0.05); knee.rotation.x = on ? 0.14 : 1.17; }); },
    vest(on) { vest.visible = !!on; },
    /** 물놀이용 공기압 휠체어로 갈아탄다. 끄면 원래 타던 것으로 돌아온다 */
    water(on) { if (on && gear !== 'water') { dry = gear; use('water'); } else if (!on && gear === 'water') use(dry || 'manual'); root.userData.deco(on ? [] : decoOn); },
    /** 휠체어에서 내려 다른 자리에 앉는다: raft 튜브배, dinghy 작은 요트, sling 리프트 천, seat 좌석. 비우면 다시 휠체어 */
    seat(mode) { perch = mode || null; const Q = SEAT[perch]; cur.g.visible = !perch && !onBeach; shadow.visible = !perch; for (const o of Object.values(decos)) o.visible = !perch && o.visible; body.position.set(0, Q ? Q.y : 0, Q ? Q.z : 0); k.legs.forEach(({ s, hip, knee }) => { hip.rotation.x = Q ? Q.hip : -1.5; hip.rotation.z = s * (Q ? Q.wide : 0.05); knee.rotation.x = Q ? Q.knee : 1.17; }); if (!perch) root.userData.deco(decoOn); },
    /** 자리에 앉아 잡는 곳(몸 기준 [왼손], [오른손]) */
    grab(a, b) { grabs = a ? [a, b] : null; },
    /** 뒤에서 미는 사람이 설 자리와 손잡이 자리(뒤로 몇 m, 높이, 좌우) */
    get grip() { return onBeach ? BEACH : GRIP; },
    /** 사진 자세: 'cheer' 두 팔 번쩍, 'wave' 손 흔들기, null 평소 */
    pose(v) { pose = v || null; }, beachRoot: beach,
    /** 길가 사람과 손뼉을 마주친다. 1 오른쪽, -1 왼쪽, 0 없음 */
    five(s) { slap = s; },
    animate(dt, speed, side, slope) {
      clock += dt;
      const { bigs, casters, hands } = cur; cur.roll.forEach(({ o, r }) => { o.rotation.x += (speed * dt) / r; });
      bigs.forEach((b, i) => { b.rotation.x += ((speed + (i ? -1 : 1) * side * -0.35 * Math.min(1, Math.abs(speed) + 0.4)) * dt) / R; }); wheels.forEach((b) => { b.rotation.x += (speed * dt) / b.userData.r; });
      const steer = THREE.MathUtils.clamp(-side * 0.75, -1.1, 1.1) + (speed < -0.1 ? Math.PI : 0); casters.forEach(({ c, wheel, r = 0.062 }) => { c.rotation.y = damp(c.rotation.y, steer, dt * 7); wheel.rotation.x += (speed * dt) / r; }); // 앞바퀴는 가는 쪽으로 늦게 따라 돈다
      const moving = Math.min(1, Math.abs(speed) / 1.2) * (perch || onBeach || isPushed || (hands !== 'rim' && hands !== 'lever') ? 0 : 1); act = damp(act, moving, dt * 5); const rate = 3.6 + Math.abs(speed) * 0.75; phase += dt * rate * moving;
      // 한 번 밀기: 앞 45%는 고리를 잡고 밀고, 나머지는 손을 떼어 뒤로 돌아온다
      const u = (phase / (Math.PI * 2)) % 1, push = u < 0.45, w = push ? u / 0.45 : (u - 0.45) / 0.55, sw = w * w * (3 - 2 * w), ang = push ? -0.42 + sw * 1.24 : 0.82 - sw * 1.24, off = push ? 0 : Math.sin(w * Math.PI) * 0.075, thrust = push ? Math.sin(w * Math.PI) : -0.25 * Math.sin(w * Math.PI);
      const lean = act * (0.13 + thrust * 0.11) + Math.max(0, slope) * 1.5 + Math.min(0, slope) * 0.7; k.upper.rotation.x = damp(k.upper.rotation.x, THREE.MathUtils.clamp(lean + (perch ? SEAT[perch].lean : onBeach ? (pose ? -0.2 : -0.36) : 0), -0.42, 0.5), dt * 9); k.upper.rotation.y = damp(k.upper.rotation.y, -side * 0.1, dt * 4); k.upper.rotation.z = damp(k.upper.rotation.z, side * 0.05, dt * 4);
      k.head.rotation.x = -k.upper.rotation.x * 0.75; k.head.rotation.y = damp(k.head.rotation.y, -side * 0.3, dt * 4);
      k.arms.forEach((a) => {
        if (pose === 'cheer' || (pose === 'wave' && a.s > 0)) { const q = Math.min(1, dt * 7), w = Math.sin(clock * (pose === 'cheer' ? 5 : 6)); a.sh.rotation.x = damp(a.sh.rotation.x, 0, q); a.sh.rotation.z = damp(a.sh.rotation.z, a.s * (pose === 'cheer' ? 2.62 + w * 0.08 : 2.3), q); a.el.rotation.x = damp(a.el.rotation.x, -0.25, q); a.el.rotation.z = damp(a.el.rotation.z, a.s * (pose === 'cheer' ? 0.1 : 0.35 + w * 0.42), q); return; }
        const hold = grabs?.[a.s > 0 ? 0 : 1]; if (hold) { goal.set(...hold); reach(a, ...local(goal).toArray(), Math.min(1, dt * 14)); a.el.rotation.z = damp(a.el.rotation.z, 0, dt * 6); return; }
        if (slap && a.s === -slap) { goal.set(a.s * 0.62, 1.24, 0.3); reach(a, ...local(goal).toArray(), Math.min(1, dt * 20)); return; }
        if (hands === 'lever' && !perch && !onBeach && !isPushed) { const q = -0.26 + Math.sin(phase + (a.s > 0 ? 0 : 0)) * 0.3 * act + 0.3; cur.levers[a.s > 0 ? 1 : 0].rotation.x = q; goal.set(a.s * 0.285, 0.31 + Math.cos(q) * 0.55, 0.075 + Math.sin(q) * 0.55); reach(a, ...local(goal).toArray(), Math.min(1, dt * 18)); a.el.rotation.z = damp(a.el.rotation.z, 0, dt * 6); return; }
        if (hands === 'bar' && !perch && !onBeach && !isPushed) { goal.set(a.s * cur.bar[0], cur.bar[1] + 0.02, cur.bar[2]); reach(a, ...local(goal).toArray(), Math.min(1, dt * 16)); a.el.rotation.z = damp(a.el.rotation.z, 0, dt * 6); return; }
        const r = RIM + 0.012 + off; rim.set(a.s * (HUB.x + 0.034 + (cur.fast ? 0.0 : 0) + off * 0.5), HUB.y + Math.cos(ang) * r, HUB.z + Math.sin(ang) * r); local(rim);
        if (onBeach) lap.set(a.s * 0.385, 0.93, 0.06); else if (perch === 'raft') lap.set(a.s * 0.44, 0.72, 0.16); else if (hands === 'stick' && !isPushed && !perch) lap.set(a.s * 0.262, a.s < 0 ? 0.81 : 0.755, a.s < 0 ? 0.215 : 0.13); else if (hands === 'puck' && a.s < 0 && !isPushed) lap.set(-0.2, 0.62, 0.2); else lap.set(a.s * 0.1, 0.72, 0.2); local(lap); goal.copy(lap).lerp(rim, act); reach(a, goal.x, goal.y, goal.z, Math.min(1, dt * 16)); a.el.rotation.z = damp(a.el.rotation.z, -a.s * 0.1 * (1 - act), dt * 6);
      });
    },
  };
  return root;
}
