import * as THREE from 'three';
import { contact, paint, rand } from './materials.js';
import { merge, once } from './jeju.js';
import { flesh, joints } from './cast.js';

// 사람. 관절(어깨, 팔꿈치, 엉덩이, 무릎, 목)마다 한 덩어리씩, 색은 점마다 칠해 재질 하나로 그린다. 앞이 +z.
const col = (c) => (c?.isColor ? c : new THREE.Color(c)), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), pick = (l) => l[(rand() * l.length) | 0];
/** 고리를 이어 붙인 부드러운 덩어리. 고리 = [높이, 옆 반지름, 앞뒤 반지름, 앞뒤 치우침, 옆 치우침]. tone(각도, 높이)은 색 */
export function loft(rings, tone, seg = 14, shape) {
  const pos = [], colr = [], idx = [], n = rings.length, base = typeof tone === 'function' ? tone : ((c) => () => c)(col(tone));
  rings.forEach(([y, rx, rz = rx, zo = 0, xo = 0]) => { for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, k = shape ? shape(a, y) : 1, c = base(a, y); pos.push(xo + Math.sin(a) * rx * k, y, zo + Math.cos(a) * rz * k); colr.push(c.r, c.g, c.b); } });
  const up = rings[n - 1][0] > rings[0][0]; for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + (i + 1) % seg, c = a + seg, d = b + seg; up ? idx.push(a, b, c, c, b, d) : idx.push(a, c, b, c, d, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** 고리 사이를 촘촘히 채워 줄무늬와 경계가 또렷하게 */
function dense(rings, step) { const o = [rings[0]]; for (let i = 1; i < rings.length; i++) { const a = rings[i - 1], b = rings[i], n = Math.max(1, Math.round(Math.abs(b[0] - a[0]) / step)); for (let k = 1; k <= n; k++) o.push([0, 1, 2, 3].map((j) => { const p = a[j] ?? (j === 2 ? a[1] : 0), q = b[j] ?? (j === 2 ? b[1] : 0); return p + (q - p) * k / n; })); } return o; }
export function dye(g, c) { c = col(c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, s = 10) => dye(new THREE.SphereGeometry(r, s, Math.max(6, s - 3)).scale(sx, sy, sz).translate(x, y, z), c);
export const bodyMat = () => once('bodyMat', () => paint(0xffffff, 0.82, { vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.BackSide }));
export const piece = (parts, m = bodyMat()) => { const o = new THREE.Mesh(merge(parts), m); o.castShadow = o.receiveShadow = true; return o; };

const SKIN = [0xe6b694, 0xd9a27c, 0xc98f68, 0xefc7a8, 0xb27b55], HAIR = [0x1d1815, 0x2b2019, 0x46301f, 0x8d8983, 0xc9c5bd];
const TOPS = [0xd9542f, 0x2b7f88, 0xe0a030, 0xf0ead9, 0x5b7a55, 0x7d5f86, 0x9c5a34, 0x3c5a86, 0xd8b7a2, 0x9fb8c4, 0xc7485a, 0x4a4d52], BOTTOMS = [0x2e3440, 0x5a5046, 0x4b5d73, 0xb8a888, 0x6f6a62, 0x3d4a3c, 0x8a93a0];
/** 모자와 색안경. 얼굴과 머리카락은 cast.js의 자료가 맡는다 */
function hatGeo({ hat, shades }) {
  const parts = [];
  if (hat === 'straw') { const c = col(0xd8bd84), b = c.clone().multiplyScalar(0.8); parts.push(loft([[0.15, 0.215, 0.225], [0.162, 0.2, 0.21], [0.172, 0.095, 0.112], [0.19, 0.092, 0.109], [0.25, 0.082, 0.098], [0.268, 0.06, 0.07], [0.272, 0.002, 0.002]], (a, y) => (y > 0.165 && y < 0.2 ? col(0x7a4a2c) : Math.sin(y * 900) > 0 ? c : b), 26)); }
  if (hat === 'cap' || hat === 'bucket') { const c = col(pick([0x2f4a63, 0xe9e3d4, 0xb6503a, 0x55705a])), bucket = hat === 'bucket'; parts.push(loft([...(bucket ? [[0.135, 0.125, 0.14]] : []), [0.16, 0.086, 0.106], [0.2, 0.078, 0.095], [0.234, 0.05, 0.062], [0.244, 0.002, 0.002]], c, 22)); if (!bucket) parts.push(dye(new THREE.CylinderGeometry(0.08, 0.08, 0.008, 18, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.05).rotateX(0.18).translate(0, 0.158, 0.075), c)); }
  if (shades) for (const s of [-1, 1]) parts.push(ball(0.021, 0x14181a, s * 0.031, 0.104, 0.091, 1.1, 0.85, 0.35, 12), dye(new THREE.BoxGeometry(0.005, 0.006, 0.09).translate(s * 0.074, 0.107, 0.045), 0x14181a));
  return parts;
}
/** 차림에 맞는 얼굴·머리·몸 자료 이름 */
const FACE = { f: ['face-f1', 'face-f2'], m: ['face-m1', 'face-m2'] }, HAIRS = ['short', 'crop', 'pony', 'bun', 'bob', 'long', 'perm'];
/** 관절 인형 뼈대. look: { skin, hair, style, hat, top, inner, bottom, long, wear, pattern, pack, big } */
export function human(look = {}) {
  const L = { skin: pick(SKIN), hair: 0x1d1815, style: 'short', top: 0x2b7f88, bottom: 0x2e3440, long: true, wear: 'shirt', pattern: 'plain', shoe: 0xeceae4, big: 1, ...look }, T = col(L.top), B = col(L.bottom), fold = (c, k) => c.clone().multiplyScalar(k), skirt = L.wear === 'dress' || L.wear === 'skirt', male = L.male ?? (L.style === 'short' || L.style === 'crop'), sex = male ? 'm' : 'f';
  const body = L.body || `body-${skirt ? 'f-dress' : sex + (L.long ? '-long' : '-short')}`, face = L.face || pick(FACE[sex]), J = joints(body), root = new THREE.Group(), hips = new THREE.Group(), upper = new THREE.Group(), head = new THREE.Group(), arms = [], legs = [];
  hips.position.y = 0.9; root.add(hips); hips.add(upper); head.position.set(...J.head); upper.add(head);
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(), el = new THREE.Group(), hip = new THREE.Group(), knee = new THREE.Group(); sh.position.set(s * J.sh[0], J.sh[1], J.sh[2]); el.position.y = -0.29; sh.add(el); upper.add(sh); arms.push({ s, sh, el });
    hip.position.set(s * J.hip[0], J.hip[1], J.hip[2]); knee.position.y = -0.42; hip.add(knee); hips.add(hip); legs.push({ s, hip, knee });
  }
  const k = { root, hips, upper, head, arms, legs }; k.skin = flesh(k, L, { face, hair: L.hairdo || (HAIRS.includes(L.style) ? L.style : 'short'), body, hat: L.hat }); root.add(k.skin);
  const extra = []; if (skirt) extra.push(loft([[-0.42, 0.265, 0.235], [-0.405, 0.263, 0.232], [-0.2, 0.222, 0.19], [-0.05, 0.186, 0.146], [0.05, 0.166, 0.13], [0.09, 0.157, 0.122]], (a, y) => fold(L.wear === 'dress' ? T : B, 0.8 + 0.2 * Math.sin(a * 11 + y * 4) - (y < -0.4 ? 0.12 : 0)), 44, (a, y) => 1 + (0.045 * clamp(0.1 - y, 0, 0.5) * 2 + 0.006) * Math.sin(a * 11 + y * 4)));
  if (L.pack) { const c = col(L.pack); extra.push(loft([[0.02, 0.1, 0.05, -0.18], [0.06, 0.13, 0.075, -0.185], [0.3, 0.125, 0.07, -0.18], [0.4, 0.09, 0.05, -0.165], [0.42, 0.01, 0.01, -0.16]], c, 16), loft([[0.05, 0.085, 0.03, -0.24], [0.17, 0.08, 0.03, -0.24]], fold(c, 0.8), 12)); for (const s of [-1, 1]) extra.push(dye(new THREE.TorusGeometry(0.128, 0.012, 6, 20, Math.PI * 1.15).rotateZ(-Math.PI * 0.42).rotateY(-Math.PI / 2).scale(1.6, 1.2, 1.12).translate(s * 0.096, 0.335, -0.006), fold(c, 0.7))); }
  if (extra.length) upper.add(piece(extra)); const top = hatGeo(L); if (top.length) head.add(piece(top)); return k;
}
/** 팔을 목표 지점으로 뻗는다. 목표는 몸통(upper) 좌표. */
export function reach({ s, sh, el }, x, y, z, k = 1) {
  const A = -el.position.y, B = 0.285, dy = y - sh.position.y, dz = z - sh.position.z, dx = x - sh.position.x, d = clamp(Math.hypot(dx, dy, dz), 0.09, A + B - 0.004), base = Math.atan2(dz, -dy), off = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), flex = Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  sh.rotation.x += (-(base - off) - sh.rotation.x) * k; el.rotation.x += (-flex - el.rotation.x) * k; sh.rotation.z += (Math.asin(clamp(dx / d, -0.9, 0.9)) - sh.rotation.z) * k;
}

/** 서 있거나 걷는 사람. 옷, 머리, 키가 저마다 다르다. */
export function person({ top = pick(TOPS), bottom = pick(BOTTOMS), hat = false, height = 1.55 + rand() * 0.25, style, wear, cane = false, elder = false, ...rest } = {}) {
  const child = height < 1.36, grey = elder || rand() < 0.14, f = rand() < 0.5, k = human({ top, bottom, style: style ?? (grey && f ? 'perm' : f ? pick(['bob', 'long', 'bun', 'pony']) : pick(['short', 'crop', 'short'])), hair: grey ? pick(HAIR.slice(3)) : pick(HAIR.slice(0, 3)), hat: hat === true ? pick(['straw', 'bucket', 'cap']) : hat || null, long: rand() < 0.6, wear: wear ?? (f ? pick(['shirt', 'dress', 'skirt', 'jacket']) : pick(['shirt', 'jacket', 'shirt'])), pattern: pick(['plain', 'plain', 'stripe', 'yoke']), pack: rand() < 0.28 ? pick([0x3c5a86, 0x8b3b31, 0x5b7a55, 0xe0a030, 0x2c3235]) : null, shoe: pick([0xeceae4, 0x2b2b2d, 0x8a5a3a, 0xc9c2b4]), big: 0.94 + rand() * 0.2, ...(child ? { face: 'face-c' } : grey ? { face: f ? 'face-of' : 'face-om' } : {}), ...rest });
  const g = new THREE.Group(), body = k.root, u = g.userData, bend = grey ? 0.13 : 0; body.scale.setScalar(height / 1.73); body.scale.x *= clamp(k.big ?? 1, 0.95, 1.06); if (child) k.head.scale.setScalar(1.3); g.add(body, contact(0.75, 0.65));
  if (cane) { const c = piece([dye(new THREE.CylinderGeometry(0.011, 0.011, 0.86, 8).translate(0, -0.43, 0), 0x6b4a30), dye(new THREE.TorusGeometry(0.035, 0.011, 6, 12, Math.PI).translate(0, 0, 0).rotateY(Math.PI / 2), 0x6b4a30)]); c.position.set(0, -0.3, 0.03); k.arms[1].el.add(c); u.cane = c; }
  u.kit = k; u.phase = rand() * 6; let waving = 0;
  const rest0 = () => { k.arms.forEach(({ s, sh, el }) => { sh.rotation.set(0.04, 0, s * 0.1); el.rotation.x = -0.22; }); if (cane) { k.arms[1].sh.rotation.x = -0.28; k.arms[1].el.rotation.x = -0.5; u.cane.rotation.x = 0.7; } k.upper.rotation.x = bend; }; rest0();
  u.walk = (p, amp = 0.5) => {
    const q = amp / 0.5; k.legs.forEach(({ s, hip, knee }) => { const a = p + (s > 0 ? Math.PI : 0); hip.rotation.x = -Math.sin(a) * amp * 0.92 - 0.04 * q; knee.rotation.x = (0.1 + Math.max(0, Math.sin(a - 1.05 + Math.PI)) * 0.0 + Math.max(0, Math.cos(a)) ** 1.5 * 0.95) * q; });
    k.arms.forEach(({ s, sh, el }) => { if (cane && s > 0) return; const a = p + (s > 0 ? 0 : Math.PI); if (waving && s > 0) return; sh.rotation.x = -Math.sin(a) * amp * 0.72 + 0.03; el.rotation.x = -0.28 - Math.max(0, Math.sin(a)) * 0.35 * q; });
    k.hips.position.y = 0.9 - 0.018 * q + Math.abs(Math.cos(p)) * 0.0 + 0.02 * q * Math.cos(p * 2 + Math.PI) * 0.6; k.upper.rotation.y = Math.sin(p) * 0.09 * q; k.upper.rotation.x = bend + 0.045 * q; k.head.rotation.x = -bend * 0.8;
  };
  u.run = (p) => { u.walk(p, 0.95); k.arms.forEach(({ s, sh, el }) => { const a = p + (s > 0 ? 0 : Math.PI); sh.rotation.set(-Math.sin(a) * 0.72 + 0.12, 0, s * 0.12); el.rotation.x = -1.45 - Math.sin(a) * 0.25; }); k.upper.rotation.x = 0.12; k.hips.position.y = 0.91 + 0.035 * Math.abs(Math.sin(p)); };
  u.wave = (t) => { waving = 1; const { sh, el } = k.arms[1]; sh.rotation.set(0, 0, 2.35); el.rotation.set(-0.3, 0, 0.35 + Math.sin(t * 6) * 0.42); k.upper.rotation.z = -0.05; };
  u.idle = (t) => { const a = t * 0.8 + u.phase; k.upper.rotation.z = Math.sin(a) * 0.025; k.upper.rotation.x = bend + Math.sin(a * 1.9) * 0.008; k.legs.forEach(({ s, hip, knee }) => { const r = Math.max(0, s * Math.sin(a * 0.35)); hip.rotation.x = -r * 0.16; knee.rotation.x = r * 0.3; }); };
  u.clap = (t) => { const o = 0.05 + 0.07 * Math.abs(Math.sin(t * 5.2 + u.phase)); k.arms.forEach((a) => { reach(a, a.s * o, 0.36, 0.3); a.el.rotation.z = 0; }); };
  u.drum = (t) => { k.arms.forEach((a) => { const h = Math.max(0, Math.sin(t * 7 + (a.s > 0 ? Math.PI : 0))); reach(a, a.s * 0.2, 0.18 + h * 0.34, 0.3 - h * 0.08); }); k.upper.rotation.y = Math.sin(t * 7) * 0.12; k.upper.rotation.x = 0.06; };
  u.pushing = () => k.arms.forEach((a) => reach(a, a.s * 0.17, 0.1, 0.36));
  u.look = (to, dt = 0.03) => { const yaw = to ? clamp(Math.atan2(Math.sin(Math.atan2(to.x - g.position.x, to.z - g.position.z) - g.rotation.y), Math.cos(Math.atan2(to.x - g.position.x, to.z - g.position.z) - g.rotation.y)), -1.05, 1.05) : 0; k.head.rotation.y += (yaw - k.head.rotation.y) * Math.min(1, dt * 4); k.head.rotation.x += ((to && to.distanceTo(g.position) < 3.5 ? 0.16 : -bend * 0.8) - k.head.rotation.x) * Math.min(1, dt * 4); };
  return g;
}
