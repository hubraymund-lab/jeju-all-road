import * as THREE from 'three';
import { contact, paint, surface, textPanel, rand } from './materials.js';
import { merge, once } from './jeju.js';
import { softBox } from './vehicles.js';
import { box, cyl, group, mesh, at } from './props.js';
import { dye, loft, piece } from './people.js';

// 박물관과 미술관에서 쓰는 것: 벽, 조명, 전시대, 낮은 설명판과 점자, 그림, 감각안정가방.

/** 크기가 달라도 무늬 크기가 같은 상자. tile은 무늬 한 장의 크기(m) */
export function tiled(w, h, d, mat, x, y, z, tile = 1) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, S = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * S[f][0] / tile + x * 0.37, uv.getY(k) * S[f][1] / tile + y * 0.21); }
  return mesh(g, mat, x, y, z);
}
/** 벽 아래 걸레받이와 천장 조명 레일 */
export function trims(half, z0, z1, y = 0, H = 4.4, color = 0x4c4238) {
  const L = Math.abs(z1 - z0), z = (z0 + z1) / 2, g = group(), m = paint(color, 0.6), rail = paint(0x24282a, 0.5);
  for (const s of [-1, 1]) { const r = box(0.04, 0.04, L, rail, s * 2.5, H - 0.1, z); r.castShadow = false; g.add(box(0.03, 0.14, L, m, s * (half - 0.015), y + 0.07, z), r); } return g;
}
const washMap = () => once('washMap', () => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'), a = g.createRadialGradient(64, 40, 3, 64, 62, 62); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(0.45, 'rgba(255,255,255,.42)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.userData.shared = true; return t; });
/** 벽을 비추는 작은 등과 그 빛 웅덩이. s는 벽 쪽(-1 왼쪽, 1 오른쪽) */
export function spot(s, half, z, H = 4.4, w = 3.4, h = 3.2, k = 0.36) {
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: washMap(), color: new THREE.Color(1, 0.86, 0.66).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); wash.position.set(s * (half - 0.012), H - h / 2 - 0.55, z); wash.rotation.y = -s * Math.PI / 2;
  const can = piece([dye(new THREE.CylinderGeometry(0.055, 0.075, 0.22, 16, 1, true), 0x24282a), dye(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 16).translate(0, 0.06, 0), 0x24282a)]), bulb = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 16), once('bulbMat', () => paint(0xfff3dc, 0.4, { emissive: 0xffe4b4, emissiveIntensity: 1.6 })), 0, -0.09, 0); can.add(bulb); can.position.set(s * 2.5, H - 0.24, z); can.rotation.z = s * 0.72; can.castShadow = bulb.castShadow = false; return group(wash, can);
}

// ── 한글 점자 ── (약자 포함. 나·다·마·바·자·카·타·파·하는 'ㅏ'를 줄여 적되, 뒤에 모음이 바로 오면 줄이지 않는다)
const CHO = ['4', '6 4', '14', '24', '6 24', '5', '15', '45', '6 45', '6', '6 6', '', '46', '6 46', '56', '124', '125', '145', '245'];
const JUNG = ['126', '1235', '345', '345 1235', '234', '1345', '156', '34', '136', '1236', '1236 1235', '13456', '346', '134', '1234', '1234 1235', '134 1235', '146', '246', '2456', '135'];
const JONG = ['', '1', '1 1', '1 3', '25', '25 13', '25 356', '35', '2', '2 1', '2 26', '2 12', '2 3', '2 236', '2 256', '2 356', '26', '12', '12 3', '3', '34', '2356', '13', '23', '235', '236', '256', '356'];
const SHORT = { '4,1': '1456', '4,4': '23456', '4,8': '2345', '6,4': '16', '6,8': '1256', '6,21': '12456', '8,1': '1346', '8,4': '12356', '8,21': '123456', '13,4': '1245', '13,8': '12346', '18,4': '1356', '18,8': '2346', '20,4': '12345' };
export function braille(text) {
  const cells = [], put = (s) => s && s.split(' ').forEach((c) => cells.push(c)), chars = [...text];
  chars.forEach((ch, i) => {
    const n = ch.charCodeAt(0) - 0xac00; if (ch === ' ') { cells.push(''); return; } if (n < 0 || n > 11171) return;
    const c = (n / 588) | 0, v = ((n % 588) / 28) | 0, f = n % 28, next = (chars[i + 1] || '').charCodeAt(0) - 0xac00, bare = next >= 0 && ((next / 588) | 0) === 11 && !f, brief = SHORT[`${v},${f}`];
    if (brief && !(v === 6 && f === 21 && [9, 10, 12, 13, 14].includes(c))) { put(CHO[c]); put(brief); return; }
    if (v === 0 && c === 0) put('1246'); else if (v === 0 && c === 9) put('123'); else if (v === 0 && [2, 3, 6, 7, 12, 15, 16, 17, 18].includes(c) && !bare) put(CHO[c]); else { put(CHO[c]); put(JUNG[v]); }
    put(JONG[f]);
  }); return cells;
}
const dotGeo = () => once('brailleDot', () => new THREE.SphereGeometry(1, 8, 5, 0, 6.3, 0, Math.PI / 2).rotateX(Math.PI / 2));
/** 낮은 설명판: 앉은 눈높이로 기울인 판, 큰 글씨, 만질 수 있는 점자. 앞이 +z */
export function lectern(title, sub, w = 0.95) {
  const h = 0.5, plate = textPanel([title, sub], { w, h: h * 0.68, bg: '#1f4f59', size: 104 }); plate.position.set(0, h * 0.14, 0.021);
  const cells = braille(title), p = Math.min(0.03, (w - 0.1) / Math.max(1, cells.length)), r = p * 0.13, dots = []; cells.forEach((c, i) => [...c].forEach((d) => { const n = +d - 1; dots.push([(i - (cells.length - 1) / 2) * p + ((n / 3 | 0) - 0.5) * p * 0.38, -h * 0.34 + (1 - n % 3) * p * 0.38]); }));
  const m = new THREE.InstancedMesh(dotGeo(), once('dotMat', () => paint(0xf3efe2, 0.4)), Math.max(1, dots.length)), o = new THREE.Object3D(); dots.forEach(([x, y], i) => { o.position.set(x, y, 0.02); o.scale.setScalar(r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  const face = group(mesh(softBox(w + 0.04, h + 0.03, 0.04, 0.012), paint(0x173d45, 0.5)), plate, m); face.rotation.x = -0.82; face.position.y = 0.84;
  return group(face, box(0.07, 0.8, 0.05, paint(0x4b4f50, 0.45, { metalness: 0.5 }), 0, 0.4, -0.05), box(0.42, 0.02, 0.32, paint(0x4b4f50, 0.45, { metalness: 0.5 }), 0, 0.01, -0.03), contact(0.6, 0.5, 0, -0.03, 0.012));
}
/** 전시대. 위에 물건을 올리고 유리 덮개를 씌울 수 있다. */
export function plinth(thing, { w = 0.95, h = 0.82, color = 0xf2ede2, glass = false } = {}) {
  const g = group(mesh(softBox(w, h, w, 0.012).translate(0, h / 2, 0), paint(color, 0.85)), box(w - 0.1, 0.06, w - 0.1, paint(0x2b2a28, 0.9), 0, 0.03, 0), contact(w + 0.7, w + 0.7, 0, 0, 0.012)); thing.position.y += h + 0.004; g.add(thing);
  if (glass) { const m = mesh(new THREE.BoxGeometry(w - 0.06, 0.8, w - 0.06), paint(0xd9edf0, 0.04, { transparent: true, opacity: 0.13, depthWrite: false, envMapIntensity: 1.6 }), 0, h + 0.4, 0); m.castShadow = false; g.add(m); } return g;
}

// ── 섬의 살림 ──
const turned = (pts, tone, seg = 34) => piece([loft(pts, tone, seg)]);
/** 허벅: 물을 길어 등에 지던 목이 좁은 항아리 */
export function heobeok(s = 1) { const A = new THREE.Color(0x6d3f28), B = new THREE.Color(0x8f5a37), g = turned([[0, 0.001], [0.001, 0.1], [0.05, 0.135], [0.16, 0.19], [0.24, 0.2], [0.32, 0.175], [0.375, 0.11], [0.4, 0.05], [0.435, 0.043], [0.46, 0.06], [0.468, 0.056], [0.44, 0.03]], (a, y) => A.clone().lerp(B, 0.5 + 0.5 * Math.sin(y * 34 + Math.sin(a * 2)))); g.scale.setScalar(s); return g; }
/** 옹기 항아리 */
export function onggi(s = 1) { const A = new THREE.Color(0x4a2d20), B = new THREE.Color(0x6b4029), g = turned([[0, 0.001], [0.001, 0.13], [0.12, 0.2], [0.27, 0.235], [0.38, 0.215], [0.45, 0.165], [0.468, 0.182], [0.485, 0.178], [0.47, 0.15], [0.3, 0.16]], (a, y) => (Math.abs(y - 0.33) < 0.02 ? B.clone().multiplyScalar(1.3) : A.clone().lerp(B, 0.5 + 0.5 * Math.sin(a * 3 + y * 20)))); g.scale.setScalar(s); return g; }
/** 구덕: 대나무로 엮은 바구니 */
export function gudeok() { const A = new THREE.Color(0xb8955a), B = new THREE.Color(0x8d6c3b), g = turned([[0, 0.001], [0.001, 0.17], [0.03, 0.18], ...Array.from({ length: 11 }, (_, i) => [0.05 + i * 0.022, 0.185 + i * 0.005]), [0.3, 0.255], [0.315, 0.25], [0.3, 0.23], [0.06, 0.17]], (a, y) => ((Math.round(a * 9.5) + Math.round(y * 45)) % 2 ? A : B), 60); g.scale.z = 0.72; return g; }
/** 갈옷: 감물로 물들인 옷을 걸어 둔 모습 */
export function galot() { const c = new THREE.Color(0xa25a2d), f = (a, y) => c.clone().multiplyScalar(0.82 + 0.2 * Math.sin(a * 7 + y * 9)); return group(piece([loft([[-0.02, 0.25, 0.09], [0.2, 0.235, 0.09], [0.45, 0.225, 0.095], [0.6, 0.2, 0.08], [0.655, 0.09, 0.055], [0.66, 0.06, 0.05]], f, 28), ...[-1, 1].map((s) => loft([[0, 0.075, 0.05], [0.52, 0.06, 0.045]], f, 14).rotateZ(-s * 1.25).translate(s * 0.13, 0.52, 0)), loft([[-0.62, 0.13, 0.08, 0, -0.1], [-0.02, 0.12, 0.085, 0, -0.09]], f, 18), loft([[-0.62, 0.13, 0.08, 0, 0.1], [-0.02, 0.12, 0.085, 0, 0.09]], f, 18)]), cyl(0.012, 0.012, 1.3, paint(0x5c4128, 0.9), 0, 0.5, -0.02, 8)); }
/** 테우: 통나무를 엮은 제주 뗏목배와 돛 */
export function teu() {
  const wood = surface('wood', 0.4, 2.4), g = group(contact(2.9, 4.8, 0, 0, 0.012)); for (let i = 0; i < 9; i++) { const l = cyl(0.115, 0.13, 3.7 + (i % 2) * 0.24 - Math.abs(i - 4) * 0.14, wood, (i - 4) * 0.235, 0.32, 0, 14); l.rotation.x = Math.PI / 2; g.add(l); }
  for (const z of [-1.2, 0, 1.2]) { const l = cyl(0.055, 0.055, 2.2, wood, 0, 0.47, z, 10); l.rotation.z = Math.PI / 2; g.add(l, box(1.7, 0.2, 0.16, paint(0x3a2f26, 0.9), 0, 0.1, z)); }
  g.add(cyl(0.04, 0.055, 2.9, wood, 0, 1.8, -0.3, 10), cyl(0.022, 0.022, 1.9, wood, 0, 3.12, -0.3, 8).rotateZ(Math.PI / 2)); const sail = new THREE.PlaneGeometry(1.75, 1.85, 14, 10), p = sail.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.26 * Math.cos(p.getX(i) * 1.7) * Math.cos(p.getY(i) * 1.5) + 0.012 * Math.sin(p.getY(i) * 26)); sail.computeVertexNormals(); g.add(mesh(sail, paint(0xb9834e, 0.95, { side: THREE.DoubleSide }), 0, 2.17, -0.3)); return g;
}

// ── 그림 ──
/** 붓 자국으로 그린 제주 바다와 오름 */
export function painting(w, h, pal, kind = 0) {
  const c = document.createElement('canvas'); c.width = 768; c.height = Math.round(768 * h / w); const g = c.getContext('2d'), W = 768, H = c.height, rgb = (s) => new THREE.Color(s), tone = (s, k) => `#${rgb(s).offsetHSL((rand() - 0.5) * 0.02, (rand() - 0.5) * 0.08, k).getHexString()}`; g.lineCap = 'round'; g.fillStyle = pal[1]; g.fillRect(0, 0, W, H * 0.6); g.fillStyle = pal[kind === 2 ? 4 : 3]; g.fillRect(0, H * (kind === 1 ? 0.62 : 0.5), W, H);
  const dab = (x, y, L, a, s, wd) => { g.strokeStyle = s; g.lineWidth = wd; g.beginPath(); g.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); g.quadraticCurveTo(x, y + 3, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }, hz = H * (kind === 1 ? 0.62 : 0.5);
  for (let i = 0; i < 900; i++) { const y = rand() * hz * 1.05, u = y / hz; dab(rand() * W, y, 16 + rand() * 26, (rand() - 0.5) * 0.35, tone(rgb(pal[0]).lerp(rgb(pal[1]), u + (rand() - 0.5) * 0.3), (rand() - 0.5) * 0.06), 5 + rand() * 9); }
  const sx = W * (0.25 + rand() * 0.5); for (let i = 0; i < 90; i++) { const a = rand() * 6.3, r = Math.sqrt(rand()) * H * 0.075; dab(sx + Math.cos(a) * r, hz * 0.42 + Math.sin(a) * r, 6, a + 1.57, tone(pal[5], (rand() - 0.4) * 0.05), 6); }
  const ridge = (b, amp, p, col) => { const f = (x) => hz - b - Math.exp(-(((x - p * W) / (W * 0.22)) ** 2)) * amp - Math.sin(x / 70 + p * 9) * 5; for (let x = 0; x < W; x += 5) for (let k = 0; k < 4; k++) { const y0 = f(x), y = y0 + rand() * (hz - y0 + 6); dab(x, y, 9 + rand() * 9, 0.5 + (x / W - p) * 1.4, tone(col, (rand() - 0.5) * 0.09), 6); } };
  ridge(6, H * 0.2, 0.22 + rand() * 0.2, rgb(pal[2]).lerp(rgb(pal[1]), 0.45)); ridge(0, H * 0.12, 0.65 + rand() * 0.2, pal[2]);
  for (let i = 0; i < 1000; i++) { const y = hz + rand() * (H - hz), u = (y - hz) / (H - hz), glow = Math.abs(rand() * W - sx) < 40 && rand() < 0.5, field = kind === 2; dab(rand() * W, y, field ? 5 + u * 10 : 10 + u * 30, field ? -1.4 + rand() * 0.4 : (rand() - 0.5) * 0.12, tone(glow ? pal[5] : rgb(pal[field ? 4 : 3]).lerp(rgb(pal[1]), (1 - u) * 0.35 + (rand() < 0.1 ? 0.35 : 0)), (rand() - 0.5) * 0.08), 4 + u * 8); }
  if (kind === 1) for (let i = 0; i < 5; i++) { const x = W * (0.2 + rand() * 0.6), y = hz + (H - hz) * (0.25 + rand() * 0.5); g.fillStyle = '#e8762c'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#20262a'; g.beginPath(); g.arc(x + 19, y - 3, 7, 0, 7); g.fill(); dab(x + 19, y + 7, 12, 0.1, '#eef2ee', 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const wood = surface('wood', 1, 0.1), f = 0.07, g3 = group(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.6, roughness: 0.62 }), 0, 0, 0.03), box(w + 0.02, h + 0.02, 0.03, paint(0x2a2521, 0.9), 0, 0, 0.012)); for (const s of [-1, 1]) g3.add(box(w + f * 2, f, 0.07, wood, 0, s * (h + f) / 2, 0.035), box(f, h, 0.07, wood, s * (w + f) / 2, 0, 0.035)); return g3;
}

// ── 감각안정가방 ──
/** 감각안정가방과 그 안에 든 것: 소음차단 헤드폰, 선글라스, 그림 카드(AAC). 시범 도입 제안. */
export function sensoryKit() {
  const o = 0xe8762c, g = group(), bag = piece([loft([[0, 0.15, 0.08], [0.012, 0.175, 0.1], [0.24, 0.18, 0.1], [0.31, 0.16, 0.085], [0.335, 0.11, 0.05]], (a, y) => new THREE.Color(o).multiplyScalar(y > 0.25 ? 0.8 : 1), 28, (a) => 1 + 0.08 * Math.cos(a * 4 + Math.PI)), loft([[0.03, 0.12, 0.028, 0.095], [0.05, 0.13, 0.036, 0.097], [0.17, 0.128, 0.034, 0.097], [0.185, 0.11, 0.022, 0.095]], 0xf6d9a8, 20), dye(new THREE.TorusGeometry(0.06, 0.009, 8, 18, Math.PI).translate(0, 0.33, 0), 0x9c4a18), dye(new THREE.TorusGeometry(0.03, 0.006, 6, 20).translate(0, 0.11, 0.134), 0x2b6f77)]);
  const phones = piece([dye(new THREE.TorusGeometry(0.095, 0.011, 10, 30, Math.PI).translate(0, 0.07, 0), o), ...[-1, 1].flatMap((s) => [loft([[-0.022, 0.034, 0.042], [-0.016, 0.044, 0.052], [0.014, 0.042, 0.05], [0.022, 0.03, 0.038]], 0x22282b, 20).rotateZ(Math.PI / 2).translate(s * 0.095, 0.055, 0)])]);
  const lens = (s) => dye(new THREE.CylinderGeometry(0.03, 0.03, 0.005, 22).rotateX(Math.PI / 2).scale(1.15, 0.85, 1).translate(s * 0.036, 0.026, 0), 0x1a1f22), shades = piece([lens(-1), lens(1), dye(new THREE.BoxGeometry(0.018, 0.005, 0.005).translate(0, 0.032, 0), 0x2b6f77), ...[-1, 1].map((s) => dye(new THREE.BoxGeometry(0.005, 0.006, 0.12).translate(s * 0.071, 0.032, -0.06), 0x2b6f77)), ...[-1, 1].map((s) => dye(new THREE.TorusGeometry(0.031, 0.0035, 6, 24).scale(1.15, 0.85, 1).translate(s * 0.036, 0.026, 0), 0x2b6f77))]);
  const cards = [['쉬고 싶어요', '#f0b429'], ['조용히 해 주세요', '#8cc3cb'], ['도와주세요', '#ee9c7a']].map(([t, bg], i) => { const c = document.createElement('canvas'); c.width = 256; c.height = 320; const q = c.getContext('2d'); q.fillStyle = bg; q.fillRect(0, 0, 256, 320); q.fillStyle = '#fffaf0'; q.beginPath(); q.arc(128, 122, 84, 0, 7); q.fill(); q.strokeStyle = q.fillStyle = '#26323a'; q.lineWidth = 11; q.lineCap = 'round'; q.beginPath();
    if (i === 0) { q.moveTo(76, 150); q.lineTo(182, 150); q.moveTo(76, 100); q.lineTo(76, 176); q.moveTo(182, 150); q.lineTo(182, 176); q.stroke(); q.beginPath(); q.arc(104, 124, 15, 0, 7); q.fill(); q.beginPath(); q.moveTo(130, 130); q.lineTo(176, 134); q.stroke(); } else if (i === 1) { q.arc(128, 116, 46, 0, 7); q.stroke(); q.beginPath(); q.moveTo(128, 104); q.lineTo(128, 168); q.moveTo(104, 138); q.lineTo(152, 138); q.stroke(); } else { q.moveTo(80, 160); q.quadraticCurveTo(128, 186, 178, 160); q.moveTo(128, 154); q.lineTo(128, 96); q.moveTo(108, 118); q.lineTo(128, 94); q.lineTo(148, 118); q.stroke(); }
    q.font = '700 34px "Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif'; q.textAlign = 'center'; q.fillText(t, 128, 272, 236); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; const m = mesh(new THREE.PlaneGeometry(0.17, 0.2125), new THREE.MeshStandardMaterial({ map: x, roughness: 0.5 }), 0.32 + i * 0.2, 0.1, 0.05); m.rotation.x = -0.5; m.rotation.y = -0.08; return group(m, box(0.12, 0.012, 0.08, paint(0x5a4632, 0.8), 0.32 + i * 0.2, 0.006, 0.02)); });
  g.add(at(bag, -0.52, 0, -0.02, 0.25), at(phones, -0.12, 0, 0.08, -0.3), at(shades, 0.1, 0, 0.17, -0.2), ...cards); return g;
}
/** 빈백 의자 */
export function beanbag(color) { const c = new THREE.Color(color); const m = piece([loft([[0, 0.001], [0.01, 0.34], [0.09, 0.46], [0.22, 0.455, 0.46], [0.36, 0.36, 0.33, -0.08], [0.5, 0.24, 0.17, -0.18], [0.6, 0.12, 0.08, -0.23], [0.63, 0.001, 0.001, -0.24]], (a, y) => c.clone().multiplyScalar(0.86 + 0.14 * Math.sin(a * 6 + y * 5)), 36, (a, y) => 1 + 0.025 * Math.sin(a * 6) + 0.012 * Math.sin(a * 17 + y * 30))]); return group(m, contact(1.25, 1.25, 0, 0, 0.012)); }
