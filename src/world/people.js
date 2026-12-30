import * as THREE from 'three';
import { contact, paint, rand } from './materials.js';
import { merge, once } from './jeju.js';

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
const HEAD = [[-0.004, 0.02, 0.02, 0.045], [0.004, 0.037, 0.04, 0.04], [0.026, 0.052, 0.062, 0.026], [0.058, 0.063, 0.08, 0.012], [0.095, 0.071, 0.09, 0.005], [0.13, 0.075, 0.095, 0.001], [0.165, 0.073, 0.093, -0.003], [0.196, 0.06, 0.077, -0.005], [0.216, 0.037, 0.049, -0.006], [0.224, 0.002, 0.002, -0.006]];
const STYLES = { short: [0.03, 0.014], crop: [0.035, 0.006], bob: [0.0, 0.022], long: [-0.1, 0.02], bun: [0.03, 0.01], pony: [0.03, 0.012], perm: [0.035, 0.034] };
function headGeo({ skin, hair, style, hat, shades }) {
  const S = col(skin), blush = S.clone().lerp(new THREE.Color(0xd06a50), 0.2), dark = col(0x1c1614), parts = [loft(HEAD, (a, y) => (Math.abs(Math.abs(Math.sin(a)) - 0.62) < 0.2 && Math.cos(a) > 0.2 && y > 0.04 && y < 0.08 ? blush : S), 20)];
  parts.push(loft([[0.108, 0.006, 0.006, 0.092], [0.085, 0.009, 0.014, 0.095], [0.07, 0.014, 0.018, 0.097], [0.062, 0.011, 0.01, 0.092]], S, 8)); // 코
  for (const s of [-1, 1]) parts.push(ball(0.02, S, s * 0.076, 0.092, -0.004, 0.42, 1.25, 0.8, 8), ball(0.0085, dark, s * 0.029, 0.105, 0.0885, 1.25, 1, 0.5, 8), dye(new THREE.BoxGeometry(0.026, 0.005, 0.006).rotateZ(-s * 0.03).translate(s * 0.03, 0.127, 0.0895), col(hair).clone().lerp(S, 0.25)));
  parts.push(ball(0.019, S.clone().lerp(new THREE.Color(0xa83c34), 0.45), 0, 0.044, 0.082, 1, 0.24, 0.4, 8));
  const [lo, puff] = STYLES[style], H = col(hair), top = hat ? 0.17 : 1, rows = []; if (lo < 0) rows.push([lo, 0.072, 0.045, -0.052]); if (lo <= 0) rows.push([0.0, 0.066 + puff * 0.7, 0.055 + puff * 0.4, -0.038]);
  for (const [y, rx, rz, zo] of dense(HEAD, 0.012)) if (y >= Math.max(0.028, lo) && y < top) { const k = lo > 0 && style !== 'perm' ? puff * clamp((y - lo) / 0.09, 0.12, 1) : puff; rows.push([y + puff * (y > 0.2 ? 0.75 : 0.15), rx + k, rz + k, zo - 0.004]); }
  const cut = (a, y) => { const front = Math.cos(a), full = lo <= 0, line = (full ? 0.142 : 0.15) + 0.01 * Math.sin(a * 3 + 0.8), side = full ? -1 : 0.118 - (front + 0.35) * 0.05; return front > 0.42 && y < line ? 0.6 : front > 0.12 && y < (full ? 0.02 : 0.132) ? 0.7 : !full && front > -0.42 && y < side ? 0.72 : style === 'perm' ? 1 + 0.05 * Math.sin(a * 9) * Math.sin(y * 150) : 1; };
  parts.push(loft(rows, (a, y) => H.clone().multiplyScalar(0.85 + 0.3 * clamp(y / 0.2, 0, 1) + 0.08 * Math.sin(a * 13)), 24, cut));
  if (style === 'bun') parts.push(ball(0.036, H, 0, 0.19, -0.095, 1, 0.9, 0.9)); if (style === 'pony') parts.push(ball(0.024, 0xe8762c, 0, 0.15, -0.105, 1, 1, 0.7, 8), loft([[0.155, 0.018, 0.018, -0.112], [0.11, 0.028, 0.026, -0.135], [0.03, 0.026, 0.024, -0.14], [-0.05, 0.016, 0.015, -0.128], [-0.09, 0.003, 0.003, -0.12]], H, 10));
  if (hat === 'straw') { const c = col(0xd8bd84), b = c.clone().multiplyScalar(0.8); parts.push(loft([[0.15, 0.215, 0.225], [0.162, 0.2, 0.21], [0.172, 0.095, 0.112], [0.19, 0.092, 0.109], [0.25, 0.082, 0.098], [0.268, 0.06, 0.07], [0.272, 0.002, 0.002]], (a, y) => (y > 0.165 && y < 0.2 ? col(0x7a4a2c) : Math.sin(y * 900) > 0 ? c : b), 26)); }
  if (hat === 'cap' || hat === 'bucket') { const c = col(pick([0x2f4a63, 0xe9e3d4, 0xb6503a, 0x55705a])), bucket = hat === 'bucket'; parts.push(loft([...(bucket ? [[0.135, 0.125, 0.14]] : []), [0.16, 0.086, 0.106], [0.2, 0.078, 0.095], [0.234, 0.05, 0.062], [0.244, 0.002, 0.002]], c, 22)); if (!bucket) parts.push(dye(new THREE.CylinderGeometry(0.08, 0.08, 0.008, 18, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.05).rotateX(0.18).translate(0, 0.158, 0.075), c)); }
  if (shades) for (const s of [-1, 1]) parts.push(ball(0.021, 0x14181a, s * 0.031, 0.104, 0.091, 1.1, 0.85, 0.35, 12), dye(new THREE.BoxGeometry(0.005, 0.006, 0.09).translate(s * 0.074, 0.107, 0.045), 0x14181a));
  return parts;
}
/** 관절 인형 뼈대. look: { skin, hair, style, hat, top, inner, bottom, long, wear, pattern, pack, big } */
export function human(look = {}) {
  const L = { skin: pick(SKIN), hair: 0x1d1815, style: 'short', top: 0x2b7f88, bottom: 0x2e3440, long: true, wear: 'shirt', pattern: 'plain', shoe: 0xeceae4, big: 1, ...look }, S = col(L.skin), T = col(L.top), I = col(L.inner ?? 0xf3efe6), B = col(L.bottom), stripe = col(L.top).clone().lerp(new THREE.Color(0xffffff), 0.75), fold = (c, k) => c.clone().multiplyScalar(k);
  const cloth = (a, y) => { const open = L.wear === 'jacket' && Math.cos(a) > 0.955 - y * 0.12, base = open ? I : L.pattern === 'stripe' && ((y * 26) | 0) % 2 ? stripe : L.pattern === 'yoke' && y > 0.36 ? stripe : T; return fold(base, 0.92 + 0.08 * Math.sin(a * 5 + y * 21) - (y < -0.08 ? 0.14 : 0)); };
  const root = new THREE.Group(), hips = new THREE.Group(), upper = new THREE.Group(), head = new THREE.Group(); hips.position.y = 0.9; root.add(hips); hips.add(upper);
  const w = L.big, dress = L.wear === 'dress' || L.wear === 'skirt', torso = [loft(dense([[-0.13, 0.16 * w, 0.112 * w], [-0.11, 0.172 * w, 0.122 * w], [0, 0.163 * w, 0.118 * w], [0.11, 0.148 * w, 0.106 * w, 0.004], [0.24, 0.162 * w, 0.116 * w, 0.008], [0.35, 0.176, 0.114, 0.004], [0.42, 0.182, 0.1], [0.462, 0.16, 0.086, -0.004], [0.495, 0.1, 0.07, -0.006], [0.515, 0.062, 0.062, -0.004]], L.pattern === 'plain' && L.wear !== 'jacket' ? 1 : 0.013), cloth, L.wear === 'jacket' ? 48 : 24), loft([[0.49, 0.056, 0.056, -0.004], [0.53, 0.05, 0.052, 0.002], [0.6, 0.047, 0.052, 0.012]], S, 14)];
  if (L.wear !== 'shirt') torso.push(loft([[0.5, 0.071, 0.073, -0.006], [0.53, 0.064, 0.066, -0.004], [0.536, 0.056, 0.058, -0.004]], fold(T, 0.85), 18)); // 깃
  if (dress) torso.push(loft([[-0.4, 0.27, 0.23], [-0.385, 0.268, 0.228], [-0.2, 0.215, 0.18], [-0.05, 0.168, 0.124], [0.1, 0.149, 0.108]], (a, y) => fold(L.wear === 'dress' ? T : B, 0.86 + 0.16 * Math.sin(a * 11)), 30, (a) => 1 + 0.03 * Math.sin(a * 11)));
  else torso.push(loft([[-0.16, 0.13, 0.1], [-0.1, 0.158, 0.114], [0.02, 0.15, 0.108]], B, 18));
  if (L.pack) { const c = col(L.pack); torso.push(loft([[0.02, 0.1, 0.05, -0.165], [0.06, 0.13, 0.075, -0.17], [0.3, 0.125, 0.07, -0.16], [0.4, 0.09, 0.05, -0.145], [0.42, 0.01, 0.01, -0.14]], c, 16), loft([[0.05, 0.085, 0.03, -0.225], [0.17, 0.08, 0.03, -0.225]], fold(c, 0.8), 12)); for (const s of [-1, 1]) torso.push(dye(new THREE.TorusGeometry(0.128, 0.012, 6, 20, Math.PI * 1.15).rotateZ(-Math.PI * 0.42).rotateY(-Math.PI / 2).scale(1.6, 1.15, 1).translate(s * 0.1, 0.32, -0.006), fold(c, 0.7))); }
  upper.add(piece(torso)); head.position.y = 0.562; upper.add(head); head.add(piece(headGeo(L)));
  const sleeve = (y) => (L.long || y > -0.15 ? T : S), arms = [], legs = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(), el = new THREE.Group(); sh.position.set(s * 0.168, 0.425, -0.004); el.position.y = -0.27; sh.add(el); upper.add(sh);
    sh.add(piece([loft([[0.05, 0.008, 0.01], [0.044, 0.028, 0.032], [0.026, 0.046, 0.052], [0, 0.053, 0.059], [-0.1, 0.048, 0.052], [-0.149, 0.047, 0.05], [-0.151, L.long ? 0.046 : 0.038, L.long ? 0.049 : 0.041], [-0.27, 0.039, 0.042], [-0.292, 0.012, 0.014]], (a, y) => sleeve(y), 14)]));
    const cuff = L.long ? T : S; el.add(piece([loft([[0.03, 0.012, 0.014], [0.012, 0.037, 0.04], [-0.1, 0.037, 0.039], [-0.225, 0.031, 0.032], [-0.228, 0.004, 0.004]], cuff, 14), loft([[-0.2, 0.021, 0.024], [-0.245, 0.021, 0.027], [-0.28, 0.019, 0.04, 0.004], [-0.315, 0.017, 0.038, 0.006], [-0.35, 0.012, 0.026, 0.004], [-0.366, 0.003, 0.006]], S, 10), ball(0.013, S, -s * 0.012, -0.272, 0.038, 1, 2.1, 1, 8)]));
    arms.push({ s, sh, el });
    const hip = new THREE.Group(), knee = new THREE.Group(), pant = dress ? S : B; hip.position.x = s * 0.086; knee.position.y = -0.41; hip.add(knee); hips.add(hip);
    hip.add(piece([loft([[0.05, 0.03, 0.04], [0.02, 0.079, 0.092], [-0.1, 0.079, 0.088], [-0.28, 0.063, 0.069], [-0.41, 0.054, 0.058], [-0.445, 0.02, 0.022]], pant, 14)]));
    knee.add(piece([loft([[0.035, 0.02, 0.022], [0.01, 0.052, 0.057], [-0.12, 0.052, 0.059, -0.008], [-0.3, dress ? 0.036 : 0.048, dress ? 0.038 : 0.052], [-0.405, dress ? 0.031 : 0.05, dress ? 0.035 : 0.056], [-0.41, 0.01, 0.01]], pant, 14), loft([[-0.38, 0.034, 0.036], [-0.43, 0.036, 0.038]], S, 10), loft([[-0.075, 0.018, 0.02, -0.002], [-0.065, 0.036, 0.034, -0.002], [0.02, 0.038, 0.034, 0.002], [0.11, 0.045, 0.024, 0.012], [0.165, 0.036, 0.016, 0.018], [0.182, 0.008, 0.006, 0.022]], L.shoe, 14).rotateX(Math.PI / 2).translate(0, -0.448, 0.01), dye(new THREE.CylinderGeometry(0.046, 0.046, 0.018, 16).scale(0.92, 1, 2.72).translate(0, -0.476, 0.056), fold(col(L.shoe), 0.55))]));
    legs.push({ s, hip, knee });
  }
  return { root, hips, upper, head, arms, legs };
}
/** 팔을 목표 지점으로 뻗는다. 목표는 몸통(upper) 좌표. */
export function reach({ s, sh, el }, x, y, z, k = 1) {
  const A = 0.27, B = 0.285, dy = y - sh.position.y, dz = z - sh.position.z, dx = x - sh.position.x, d = clamp(Math.hypot(dx, dy, dz), 0.09, A + B - 0.004), base = Math.atan2(dz, -dy), off = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), flex = Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  sh.rotation.x += (-(base - off) - sh.rotation.x) * k; el.rotation.x += (-flex - el.rotation.x) * k; sh.rotation.z += (Math.asin(clamp(dx / d, -0.9, 0.9)) - sh.rotation.z) * k;
}

/** 서 있거나 걷는 사람. 옷, 머리, 키가 저마다 다르다. */
export function person({ top = pick(TOPS), bottom = pick(BOTTOMS), hat = false, height = 1.55 + rand() * 0.25, style, wear, cane = false, elder = false, ...rest } = {}) {
  const child = height < 1.36, grey = elder || rand() < 0.14, f = rand() < 0.5, k = human({ top, bottom, style: style ?? (grey && f ? 'perm' : f ? pick(['bob', 'long', 'bun', 'pony']) : pick(['short', 'crop', 'short'])), hair: grey ? pick(HAIR.slice(3)) : pick(HAIR.slice(0, 3)), hat: hat === true ? pick(['straw', 'bucket', 'cap']) : hat || null, long: rand() < 0.6, wear: wear ?? (f ? pick(['shirt', 'dress', 'skirt', 'jacket']) : pick(['shirt', 'jacket', 'shirt'])), pattern: pick(['plain', 'plain', 'stripe', 'yoke']), pack: rand() < 0.28 ? pick([0x3c5a86, 0x8b3b31, 0x5b7a55, 0xe0a030, 0x2c3235]) : null, shoe: pick([0xeceae4, 0x2b2b2d, 0x8a5a3a, 0xc9c2b4]), big: 0.94 + rand() * 0.2, ...rest });
  const g = new THREE.Group(), body = k.root, u = g.userData, bend = grey ? 0.13 : 0; body.scale.setScalar(height / 1.73); if (child) k.head.scale.setScalar(1.26); g.add(body, contact(0.75, 0.65));
  if (cane) { const c = piece([dye(new THREE.CylinderGeometry(0.011, 0.011, 0.86, 8).translate(0, -0.43, 0), 0x6b4a30), dye(new THREE.TorusGeometry(0.035, 0.011, 6, 12, Math.PI).translate(0, 0, 0).rotateY(Math.PI / 2), 0x6b4a30)]); c.position.set(0, -0.3, 0.03); k.arms[1].el.add(c); u.cane = c; }
  u.kit = k; u.phase = rand() * 6; let waving = 0;
  const rest0 = () => { k.arms.forEach(({ s, sh, el }) => { sh.rotation.set(0.04, 0, s * 0.1); el.rotation.x = -0.22; }); if (cane) { k.arms[1].sh.rotation.x = -0.28; k.arms[1].el.rotation.x = -0.5; u.cane.rotation.x = 0.7; } k.upper.rotation.x = bend; }; rest0();
  u.walk = (p, amp = 0.5) => {
    const q = amp / 0.5; k.legs.forEach(({ s, hip, knee }) => { const a = p + (s > 0 ? Math.PI : 0); hip.rotation.x = -Math.sin(a) * amp * 0.92 - 0.04 * q; knee.rotation.x = (0.1 + Math.max(0, Math.sin(a - 1.05 + Math.PI)) * 0.0 + Math.max(0, Math.cos(a)) ** 1.5 * 0.95) * q; });
    k.arms.forEach(({ s, sh, el }) => { if (cane && s > 0) return; const a = p + (s > 0 ? 0 : Math.PI); if (waving && s > 0) return; sh.rotation.x = -Math.sin(a) * amp * 0.72 + 0.03; el.rotation.x = -0.28 - Math.max(0, Math.sin(a)) * 0.35 * q; });
    k.hips.position.y = 0.9 - 0.018 * q + Math.abs(Math.cos(p)) * 0.0 + 0.02 * q * Math.cos(p * 2 + Math.PI) * 0.6; k.upper.rotation.y = Math.sin(p) * 0.09 * q; k.upper.rotation.x = bend + 0.045 * q; k.head.rotation.x = -bend * 0.8;
  };
  u.wave = (t) => { waving = 1; const { sh, el } = k.arms[1]; sh.rotation.set(0, 0, 2.35); el.rotation.set(-0.3, 0, 0.35 + Math.sin(t * 6) * 0.42); k.upper.rotation.z = -0.05; };
  u.idle = (t) => { const a = t * 0.8 + u.phase; k.upper.rotation.z = Math.sin(a) * 0.025; k.upper.rotation.x = bend + Math.sin(a * 1.9) * 0.008; k.legs.forEach(({ s, hip, knee }) => { const r = Math.max(0, s * Math.sin(a * 0.35)); hip.rotation.x = -r * 0.16; knee.rotation.x = r * 0.3; }); };
  u.clap = (t) => { const o = 0.05 + 0.07 * Math.abs(Math.sin(t * 5.2 + u.phase)); k.arms.forEach((a) => { reach(a, a.s * o, 0.36, 0.3); a.el.rotation.z = 0; }); };
  u.drum = (t) => { k.arms.forEach((a) => { const h = Math.max(0, Math.sin(t * 7 + (a.s > 0 ? Math.PI : 0))); reach(a, a.s * 0.2, 0.18 + h * 0.34, 0.3 - h * 0.08); }); k.upper.rotation.y = Math.sin(t * 7) * 0.12; k.upper.rotation.x = 0.06; };
  u.pushing = () => k.arms.forEach((a) => reach(a, a.s * 0.17, 0.1, 0.36));
  u.look = (to, dt = 0.03) => { const yaw = to ? clamp(Math.atan2(Math.sin(Math.atan2(to.x - g.position.x, to.z - g.position.z) - g.rotation.y), Math.cos(Math.atan2(to.x - g.position.x, to.z - g.position.z) - g.rotation.y)), -1.05, 1.05) : 0; k.head.rotation.y += (yaw - k.head.rotation.y) * Math.min(1, dt * 4); k.head.rotation.x += ((to && to.distanceTo(g.position) < 3.5 ? 0.16 : -bend * 0.8) - k.head.rotation.x) * Math.min(1, dt * 4); };
  return g;
}
