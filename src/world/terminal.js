import * as THREE from 'three';
import * as K from './props.js';
import { paint, textPanel, contact } from './materials.js';
import { once } from './jeju.js';
import { GEAR } from './wheelchair.js';
import { handControlCar, softBox } from './vehicles.js';

// 제주공항. 사진을 보고 알아볼 수 있는 특징을 옮겼다: 격자 천장과 네모 조명, 나무 살을 두른 둥근 기둥, 검은 매달린 안내판,
// 은빛 둥근 지붕과 푸른 유리벽, 흰 난간의 2층 도로, 초록 유리 고리가 있는 흰 관제탑. 실제 배치와는 다를 수 있다.
const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const O = new THREE.Object3D();
/** 같은 상자를 여러 곳에: list = [[x, y, z, 너비배, 높이배, 깊이배, 회전y], ...] */
const many = (geo, mat, list, cast = true) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, a = 1, b = 1, c = 1, r = 0], i) => { O.position.set(x, y, z); O.scale.set(a, b, c); O.rotation.set(0, r, 0); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = cast; m.receiveShadow = true; return m; };
const unit = () => once('unitBox', () => new THREE.BoxGeometry(1, 1, 1));
/** 바탕 없이 글자만 */
export function lettering(text, h, color, ry = 0) { const w = h * text.length * 1.02, m = new THREE.Mesh(new THREE.PlaneGeometry(w, h * 1.2), new THREE.MeshStandardMaterial({ map: canvas(text.length * 128, 150, (g, W, H) => { g.fillStyle = color; g.font = `800 122px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 6, W - 6); }), transparent: true, alphaTest: 0.3, roughness: 0.6 })); m.rotation.y = ry; return m; }
/** 검은 안내판: 그림 글자와 노란 숫자 */
const hanging = (lines, w = 2.6) => {
  const t = canvas(1024, Math.round(1024 * 0.42 / w * 1.0) || 160, (g, W, H) => { g.fillStyle = '#14181a'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.font = `700 ${H * 0.52}px ${FONT}`; let x = 34; for (const [s, c] of lines) { g.fillStyle = c || '#fff'; g.fillText(s, x, H / 2 + 3); x += g.measureText(s).width + 26; } });
  const face = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.5 }), dark = paint(0x14181a, 0.5), m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, 0.12), [dark, dark, dark, dark, face, face]);
  return K.group(m, K.cyl(0.012, 0.012, 0.6, paint(0x9aa2a4, 0.4), -w * 0.35, 0.5, 0, 6), K.cyl(0.012, 0.012, 0.6, paint(0x9aa2a4, 0.4), w * 0.35, 0.5, 0, 6));
};
const cart = () => { const m = paint(0xc3c9cb, 0.35, { metalness: 0.6 }), g = K.group(K.box(0.55, 0.05, 0.8, m, 0, 0.2, 0), K.box(0.55, 0.3, 0.04, m, 0, 0.36, 0.4), K.box(0.5, 0.22, 0.03, paint(0x2f86a6, 0.5), 0, 0.72, -0.42), contact(0.7, 1)); for (const s of [-1, 1]) g.add(K.cyl(0.015, 0.015, 0.95, m, s * 0.26, 0.62, -0.42, 8), ...[-0.3, 0.32].map((z) => { const w = K.cyl(0.07, 0.07, 0.04, paint(0x1b1c1e), s * 0.23, 0.07, z, 12); w.rotation.z = Math.PI / 2; return w; })); g.add(K.box(0.56, 0.035, 0.035, m, 0, 1.08, -0.44)); return g; };
export const seats = (n) => { const g = new THREE.Group(), m = paint(0x5c6468, 0.45, { metalness: 0.35 }), l = paint(0xb7bec0, 0.35, { metalness: 0.7 }); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.58, a = K.mesh(softBox(0.52, 0.05, 0.48, 0.02), m, x, 0.44, 0), b = K.mesh(softBox(0.52, 0.5, 0.05, 0.02), m, x, 0.72, -0.26); b.rotation.x = -0.18; g.add(a, b, K.box(0.03, 0.03, 0.4, l, x + 0.29, 0.62, -0.02)); } g.add(K.box(n * 0.58, 0.06, 0.06, l, 0, 0.38, -0.05)); for (const s of [-1, 1]) g.add(K.box(0.05, 0.36, 0.05, l, s * n * 0.2, 0.19, -0.05), K.box(0.05, 0.03, 0.6, l, s * n * 0.2, 0.02, -0.05)); g.add(contact(n * 0.6 + 0.2, 0.9)); return g; };
export const bag = (c) => { const g = K.group(K.mesh(softBox(0.42, 0.62, 0.26, 0.06), paint(c, 0.45), 0, 0.41, 0), contact(0.6, 0.45), K.box(0.24, 0.03, 0.03, paint(0x22282b), 0, 1.06, -0.09)); for (const s of [-1, 1]) g.add(K.cyl(0.009, 0.009, 0.36, paint(0x9aa2a4, 0.4), s * 0.1, 0.88, -0.09, 8)); return g; };

/** 보조기기를 빌리는 곳. 앞이 +z. 흰빛과 하늘빛 안내대, 낮은 계산대, 앉아 볼 수 있는 기기들 */
export function wheelShare() {
  const g = new THREE.Group(), white = paint(0xf6f8f8, 0.45), sky = paint(0x7cc3dc, 0.5), wood = paint(0xc99f6c, 0.7), staff = K.person({ top: 0x2f86a6, wear: 'jacket', style: 'bob', hat: false, height: 1.63, pack: null });
  g.add(K.box(6.6, 2.9, 0.14, white, 0, 1.45, -1.75), K.box(6.6, 0.34, 0.5, sky, 0, 2.98, -1.6), K.box(0.14, 2.9, 1.9, white, -3.3, 1.45, -0.85), K.box(6.6, 0.03, 3.6, paint(0xdbe9ee, 0.6), 0, 0.015, -0.1));
  const logo = lettering('휠셰어', 0.62, '#2585b4'); logo.position.set(-1.35, 2.25, -1.665); g.add(logo); const sub = lettering('휠체어에 여행을 담다', 0.24, '#3c4a50'); sub.position.set(-1.35, 1.68, -1.665); g.add(sub); const top = lettering('보조기기 무료로 빌려드려요', 0.24, '#ffffff'); top.position.set(0, 2.98, -1.34); g.add(top);
  // 낮은 계산대와 태블릿
  g.add(K.mesh(softBox(2.1, 0.72, 0.6, 0.05), white, -1.9, 0.38, -0.35), K.mesh(softBox(2.24, 0.06, 0.78, 0.02), wood, -1.9, 0.76, -0.3), K.box(2.1, 0.1, 0.02, sky, -1.9, 0.5, -0.04), K.at(K.box(0.26, 0.18, 0.015, paint(0x14181a, 0.2), 0, 0, 0), -1.4, 0.89, -0.25), K.box(0.3, 0.015, 0.21, paint(0xffffff, 0.8), -2.2, 0.8, -0.22), K.cyl(0.035, 0.03, 0.1, paint(0xe8762c, 0.6), -2.6, 0.84, -0.35, 14));
  K.at(staff, -1.95, 0, -1.05, 0); g.add(staff);
  // 앉아 볼 수 있는 기기 넷
  g.add(K.mesh(softBox(3.7, 0.07, 1.35, 0.03), paint(0xbfe0ea, 0.6), 1.35, 0.035, -0.85)); ['tail', 'hub', 'fold'].forEach((id, i) => { const { g: c } = GEAR[id](); g.add(K.at(c, 0.05 + i * 1.22, 0.07, -0.95, 0.35), K.at(contact(0.9, 1.1), 0.05 + i * 1.22, 0.085, -0.95)); });
  for (let i = 0; i < 3; i++) { const p = textPanel([['꼬리형 키트', '조이스틱 키트', '접이식 전동'][i], ['뒤에서 밀어 줘요', '모터 바퀴', '가볍게 접혀요'][i]], { w: 0.8, h: 0.36, bg: '#ffffff', fg: '#2b4a56', size: 128 }); p.position.set(0.05 + i * 1.22, 1.62, -1.67); g.add(p); }
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.95), new THREE.MeshStandardMaterial({ map: canvas(400, 1000, (c, w, h) => { c.fillStyle = '#f7fbfc'; c.fillRect(0, 0, w, h); c.fillStyle = '#8fd0e4'; c.beginPath(); c.arc(60, 860, 210, 0, 7); c.fill(); c.fillStyle = '#5fb6d3'; c.beginPath(); c.arc(350, 960, 190, 0, 7); c.fill(); c.textAlign = 'center'; c.fillStyle = '#2585b4'; c.font = `800 92px ${FONT}`; c.fillText('휠체어', w / 2, 190); c.fillText('무료대여', w / 2, 300); c.fillStyle = '#3c4a50'; c.font = `600 44px ${FONT}`; ['전동키트', '접이식 전동휠체어', '미리 예약하면', '바로 받아요'].forEach((s, i) => c.fillText(s, w / 2, 420 + i * 66)); }), roughness: 0.8, side: THREE.DoubleSide })); ban.position.set(3.75, 1.02, 0.35); ban.rotation.y = -0.3; g.add(ban, K.box(0.7, 0.05, 0.3, paint(0x9aa2a4, 0.4), 3.75, 0.03, 0.33));
  g.userData.staff = staff; return g;
}

/** 1층 도착장. 바닥 가운데가 원점, 나가는 문은 -z 쪽(z=-L/2). W 너비, L 길이 */
export function hall(W = 30, L = 34, H = 4.4) {
  const g = new THREE.Group(), roof = [], white = paint(0xe9e7e0, 0.9), steel = paint(0xaab2b4, 0.35, { metalness: 0.6 }), dark = paint(0x23292c, 0.5), z0 = -L / 2;
  const tile = canvas(512, 512, (c) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 214 + ((x * 7 + y * 13) % 5) * 4; c.fillStyle = `rgb(${v},${v - 5},${v - 14})`; c.fillRect(x * 128, y * 128, 128, 128); } for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${i % 2 ? '120,110,95' : '255,255,250'},.16)`; c.fillRect((i * 97) % 512, (i * 61 + (i >> 3) * 17) % 512, 2, 2); } c.strokeStyle = 'rgba(120,112,100,.6)'; c.lineWidth = 2; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, 512); c.moveTo(0, i * 128); c.lineTo(512, i * 128); c.stroke(); } }); tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(W / 4, L / 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.16, metalness: 0.05 })); floor.position.y = 0.012; floor.receiveShadow = true; g.add(floor);
  // 격자 천장: 깊은 네모 칸과 그 안의 조명
  const lid = K.box(W, 0.2, L, white, 0, H + 0.65, 0); roof.push(lid); g.add(lid); const P = 1.5, bx = [], lights = []; for (let x = -W / 2; x <= W / 2 + 0.01; x += P) bx.push([x, H + 0.28, 0, 0.26, 0.56, L]); for (let z = -L / 2; z <= L / 2 + 0.01; z += P) bx.push([0, H + 0.28, z, W, 0.56, 0.26]);
  for (let i = 0; (i + 0.5) * P < W; i++) for (let j = 0; (j + 0.5) * P < L; j++) if ((i + j * 2) % 5 === 0) lights.push([-W / 2 + (i + 0.5) * P, H + 0.4, -L / 2 + (j + 0.5) * P, 0.8, 0.06, 0.8]);
  const grid = many(unit(), paint(0xdedbd2, 0.95), bx, false), lamp = many(unit(), paint(0xffffff, 0.4, { emissive: 0xfff3dc, emissiveIntensity: 1.5 }), lights, false); g.add(grid, lamp);
  // 나무 살을 두른 둥근 기둥
  const slat = canvas(512, 256, (c) => { for (let i = 0; i < 24; i++) { const v = (i * 37) % 23; c.fillStyle = `rgb(${128 + v},${88 + v},${54 + v * 0.7})`; c.fillRect(i * 512 / 24, 0, 512 / 24 - 3, 256); c.fillStyle = '#2b1c10'; c.fillRect((i + 1) * 512 / 24 - 3, 0, 3, 256); c.fillRect(i * 512 / 24, (i * 83) % 256, 512 / 24, 3); } }); slat.wrapS = slat.wrapT = THREE.RepeatWrapping; slat.repeat.set(2, 2);
  const post = new THREE.MeshStandardMaterial({ map: slat, roughness: 0.6 }); for (const x of [-5.6, 5.6]) for (let z = z0 + 5; z < L / 2 - 2; z += 8) { if (x > 0 && Math.abs(z - 4) < 4) continue; g.add(K.cyl(0.42, 0.42, H, post, x, H / 2, z, 32), K.cyl(0.46, 0.46, 0.24, steel, x, 0.12, z, 32), K.at(contact(1.4, 1.4), x, 0.02, z)); }
  // 벽
  g.add(K.box(0.25, H + 0.6, L, white, -W / 2, H / 2 + 0.3, 0), K.box(0.25, H + 0.6, L, white, W / 2, H / 2 + 0.3, 0), K.box(W, H + 0.6, 0.25, white, 0, H / 2 + 0.3, L / 2));
  // 나가는 문: 유리벽, 가운데는 열린 자동문
  const glass = paint(0xb9dcd8, 0.05, { transparent: true, opacity: 0.22, depthWrite: false }), mull = []; for (const s of [-1, 1]) { const pane = K.box(W / 2 - 1.6, 3.1, 0.03, glass, s * (W / 4 + 0.8), 1.55, z0); pane.castShadow = false; const door = K.box(1.5, 2.6, 0.03, glass, s * 2.4, 1.3, z0 + 0.12); door.castShadow = false; g.add(pane, door, K.box(0.05, 2.6, 0.06, steel, s * 1.66, 1.3, z0 + 0.12), K.box(0.05, 2.6, 0.06, steel, s * 3.14, 1.3, z0 + 0.12)); for (let x = 1.6; x <= W / 2; x += 2.2) mull.push([s * x, 1.55, z0, 0.07, 3.1, 0.12]); } mull.push([0, 3.1, z0, W, 0.14, 0.16], [0, 0.06, z0, W, 0.02, 0.2]); g.add(many(unit(), steel, mull), K.box(W, H - 3.1 + 0.6, 0.2, dark, 0, 3.1 + (H - 2.5) / 2, z0));
  for (const s of [-1, 1]) { const t = lettering('4번 게이트', 0.5, '#ffffff', s < 0 ? Math.PI : 0); t.position.set(0, 3.62, z0 + s * 0.13); g.add(t); }
  // 안내판, 항공편 전광판
  g.add(K.at(hanging([['↑', '#ffd23f'], ['4번 게이트', '#ffd23f'], ['버스 · 택시']], 3), -2.2, 3.5, 6), K.at(hanging([['휠셰어'], ['보조기기 빌리는 곳', '#8fd8ee'], ['→', '#ffd23f']], 3.2), 2.6, 3.5, 10.5), K.at(hanging([['←', '#ffd23f'], ['관광안내'], ['화장실'], ['♿', '#8fd8ee']], 3), -2.2, 3.5, -5));
  const board = canvas(1024, 640, (c) => { c.fillStyle = '#1b1414'; c.fillRect(0, 0, 1024, 640); c.font = `700 46px ${FONT}`; c.fillStyle = '#ffd23f'; c.fillText('도착  Arrivals', 40, 66); [['김포', '14:05', '도착'], ['부산', '14:10', '도착'], ['청주', '14:20', '착륙'], ['광주', '14:35', '예정'], ['김포', '14:40', '예정'], ['대구', '14:55', '예정'], ['여수', '15:10', '예정']].forEach((r, i) => { const y = 140 + i * 70; c.fillStyle = i % 2 ? '#2a1c1a' : '#221818'; c.fillRect(20, y - 46, 984, 62); c.fillStyle = '#ff8a4c'; r.forEach((s, k) => c.fillText(s, [60, 420, 760][k], y)); }); });
  const flights = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.5), new THREE.MeshStandardMaterial({ map: board, emissiveMap: board, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.4 })); flights.position.set(-W / 2 + 0.2, 2.5, 6); flights.rotation.y = Math.PI / 2; g.add(flights, K.box(0.1, 2.7, 4.2, dark, -W / 2 + 0.13, 2.5, 6));
  // 왼쪽: 관광안내소와 귤 초콜릿 가게, 오른쪽: 우체국과 보조기기 빌리는 곳
  const shop = (name, sub, color, z, side, goods) => { const s = new THREE.Group(), P2 = paint(color, 0.7); s.add(K.box(6, 0.6, 0.4, P2, 0, 3.0, 0.2), K.box(6, 2.7, 0.1, paint(0xf3ead8, 0.8, { emissive: 0xffe2b0, emissiveIntensity: 0.25 }), 0, 1.35, -1.6), K.mesh(softBox(4.2, 0.85, 0.7, 0.05), white, 0, 0.43, 0.1), K.mesh(softBox(4.3, 0.05, 0.8, 0.02), P2, 0, 0.88, 0.1)); const t = lettering(name, 0.42, '#ffffff'); t.position.set(0, 3.0, 0.41); s.add(t); const u = lettering(sub, 0.17, '#5a5046'); u.position.set(0, 0.45, 0.47); s.add(u); goods?.(s); return K.at(s, side * (W / 2 - 1.9), 0, z, -side * Math.PI / 2); };
  const boxes = (s) => { const c = [0xf08a24, 0x7a4a2c, 0x35562c, 0xe0c04a], l = c.map(() => []); for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) l[(i * 3 + r) % 4].push([-2.6 + i * 0.35, 0.95 + r * 0.42, -1.38, 0.28, 0.2 + ((i * r) % 3) * 0.04, 0.22]); l.forEach((q, i) => s.add(many(unit(), paint(c[i], 0.6), q, false))); for (let r = 0; r < 4; r++) s.add(K.box(5.8, 0.03, 0.36, paint(0xc99f6c, 0.7), 0, 0.83 + r * 0.42, -1.4)); };
  g.add(shop('귤빛 선물가게', '감귤 초콜릿 · 오메기떡 · 한라봉', 0xe07a2a, -7.5, -1, boxes), shop('관광안내소', '무장애 여행 지도 드려요', 0x2b7f88, -14 + 13.3, -1, (s) => { const m = textPanel(['제주 여행 지도'], { w: 3.4, h: 1.5, bg: '#bfe0e4', fg: '#1f5f69', size: 80 }); m.position.set(0, 1.9, -1.53); s.add(m); }), shop('우체국', '편지 · 소포', 0xb9432b, -10.5, 1, boxes));
  const share = K.at(wheelShare(), W / 2 - 8.2, 0, 4, -Math.PI / 2); g.add(share);
  for (const [x, z, r] of [[-7.2, 12.5, 0], [-7.2, 10.9, Math.PI], [8.4, -4.6, -Math.PI / 2], [-4.2, 14.5, 0]]) g.add(K.at(seats(4), x, 0, z, r)); for (let i = 0; i < 4; i++) g.add(K.at(cart(), 12.2, 0, 12 - i * 0.42, -0.1)); g.add(K.at(cart(), -3.9, 0, 2.6, 0.6), K.at(bag(0x2f86a6), -3.8, 0.27, 2.5, 0.6));
  const line = K.tactileLine(0, L / 2 - 3, z0 - 0.6, { start: true }); g.add(K.at(line, -2.5, 0.0, 0));
  const folk = [[-6.4, 8, 1.2, { bagc: 0xb6503a }], [-3.8, 0.5, 2.4, { bagc: 0xe0a030 }], [4.6, -7.8, -1.9, {}], [-7.6, -8, -1.6, { bagc: 0x35562c }], [3.9, 13.6, 2.7, { bagc: 0x7d5f86 }]].map(([x, z, r, o]) => { const p = K.at(K.person({ hat: false, pack: null }), x, 0, z, r); if (o.bagc) g.add(K.at(bag(o.bagc), x + 0.5, 0, z + 0.1, r)); g.add(p); return p; });
  for (const z of [10, 0, -10]) { const l = new THREE.PointLight(0xfff0d8, 26, 22, 1.6); l.position.set(0, H - 0.3, z); g.add(l); }
  g.userData = { roof: [...roof, grid], folk, staff: share.userData.staff }; return g;
}

/** 바깥 모습 한 줄. 앞이 +z, 길이 L */
export function facade(L = 74) {
  const g = new THREE.Group(), white = paint(0xecebe6, 0.55), silver = paint(0xc2c9cc, 0.32, { metalness: 0.65 }), green = paint(0x5fa79a, 0.08, { metalness: 0.55, envMapIntensity: 1.4 }), dark = paint(0x1d2224, 0.6), steel = paint(0x9aa2a4, 0.4, { metalness: 0.6 });
  g.add(K.box(L, 4.9, 0.3, paint(0x38504f, 0.1, { metalness: 0.5 }), 0, 2.45, -3), K.box(L, 0.75, 0.3, dark, 0, 4.2, 0.4), K.box(L, 0.5, 9, white, 0, 5.05, 3.6)); const cols = [], mull = [], joints = [], ribs = []; for (let x = -L / 2 + 3; x < L / 2; x += 8) cols.push([x, 2.4, 6.2, 0.7, 4.8, 0.7], [x, 2.4, -0.4, 0.6, 4.8, 0.6]); for (let x = -L / 2; x <= L / 2; x += 1.6) mull.push([x, 7.6, -0.85, 0.08, 4.4, 0.14], [x, 2.4, -2.8, 0.07, 4.6, 0.1]); mull.push([0, 7.9, -0.85, L, 0.1, 0.16], [0, 9.7, -0.6, L, 0.35, 0.6]); for (let x = -L / 2; x <= L / 2; x += 3) joints.push([x, 5.2, 8.36, 0.05, 1.3, 0.3]);
  g.add(many(unit(), white, cols), many(unit(), steel, mull, false), K.box(L, 4.4, 0.2, green, 0, 7.6, -1));
  // 흰 난간: 아래가 안으로 말린 둥근 판
  const curve = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, L, 20, 1, true, Math.PI, Math.PI / 2).rotateZ(Math.PI / 2), paint(0xe6e8e6, 0.45, { side: THREE.DoubleSide })); const lip = new THREE.Shape([[8.05, 6.1], [8.32, 6.1], [8.45, 5.6], [8.3, 5.05], [7.9, 4.75], [7.4, 4.65], [7.4, 4.8], [7.85, 4.95], [8.1, 5.4]].map((p) => new THREE.Vector2(...p))), rail = new THREE.Mesh(new THREE.ExtrudeGeometry(lip, { depth: L, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(L / 2, 0, 0), curve.material); curve.geometry.dispose(); rail.castShadow = rail.receiveShadow = true; g.add(rail, many(unit(), paint(0x9da4a5, 0.6), joints, false));
  // 은빛 둥근 지붕과 골
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, L, 28, 1, true, -Math.PI / 2, Math.PI * 0.62).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), silver); silver.side = THREE.DoubleSide; vault.position.set(0, 9.6, -5.2); vault.castShadow = true; g.add(vault); const rib = new THREE.TorusGeometry(5.23, 0.035, 5, 26, Math.PI * 0.62).rotateY(-Math.PI / 2); for (let x = -L / 2; x <= L / 2; x += 1.1) ribs.push([x, 9.6, -5.2]); g.add(many(rib, paint(0x8f989b, 0.5, { metalness: 0.5 }), ribs, false));
  const name = lettering('제주국제공항', 2.1, '#3a4f7c'); name.position.set(10, 12.5, 0.55); g.add(name, K.box(13.5, 0.12, 0.3, steel, 10, 11.2, 0.1)); [['3번 게이트', -20], ['4번 게이트', 0], ['5번 게이트', 20]].forEach(([t, x]) => { const q = lettering(t, 0.42, '#ffffff'); q.position.set(x, 4.2, 0.57); g.add(q); });
  for (const [x, c] of [[-16, 0xe9e6dd], [2, 0x2f3437], [21, 0x8b3b31]]) { const car = handControlCar(c, false); g.add(K.at(car, x, 5.3, 5.4, -Math.PI / 2)); } return g;
}
/** 관제탑: 흰 기둥과 초록 유리 고리 둘 */
export function tower() { const w = paint(0xf2f2ee, 0.6), gl = paint(0x4d9a8c, 0.1, { metalness: 0.5 }); return K.group(K.cyl(1.9, 2.3, 26, w, 0, 13, 0, 28), K.cyl(4, 2.2, 1.8, w, 0, 26.6, 0, 32), K.cyl(3.9, 3.7, 1.5, gl, 0, 28.2, 0, 32), K.cyl(4.2, 4.2, 0.4, w, 0, 29.2, 0, 32), K.cyl(2.7, 2.6, 0.9, w, 0, 29.9, 0, 28), K.cyl(3, 2.7, 1.6, gl, 0, 31.1, 0, 28), K.cyl(3.2, 3.2, 0.35, w, 0, 32.1, 0, 28), K.cyl(0.9, 1.2, 1.2, w, 0, 32.8, 0, 20), K.cyl(0.05, 0.05, 3, w, 0, 34.8, 0, 6)); }
/** 길을 건너는 곳의 둥근 유리 지붕 */
export function canopy(L = 13) { const g = new THREE.Group(), pipe = paint(0xf2f3f0, 0.4), gl = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, L, 20, 1, true, -Math.PI * 0.29, Math.PI * 0.58).rotateX(-Math.PI / 2), paint(0x9cc6bd, 0.12, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false })); gl.position.y = 0.9; g.add(gl); const arc = new THREE.TorusGeometry(3.62, 0.06, 6, 22, Math.PI * 0.58).rotateZ(Math.PI * 0.21), l = []; for (let z = -L / 2; z <= L / 2 + 0.01; z += L / 6) l.push([0, 0.9, z]); g.add(many(arc, pipe, l)); for (const s of [-1, 1]) for (const z of [-L / 2 + 0.5, L / 2 - 0.5]) g.add(K.cyl(0.13, 0.15, 3.2, pipe, s * 2.85, 1.6, z, 16)); g.add(K.box(0.12, 0.12, L, pipe, -2.85, 3.16, 0), K.box(0.12, 0.12, L, pipe, 2.85, 3.16, 0)); return g; }
/** 키 큰 워싱턴야자 */
export function tallPalm(h = 13) { const p = K.palm(h); return p; }

/** 보조기기센터: 유리 진열창과 낮은 문턱, 안에 놓인 기기들. 앞이 +z */
export function atCenter(name, kind, color) {
  const g = new THREE.Group(), white = paint(0xf4f1e9, 0.75), c = paint(color, 0.6), steel = paint(0x9aa2a4, 0.4, { metalness: 0.5 }), glass = paint(0xb9dcd8, 0.05, { transparent: true, opacity: 0.2, depthWrite: false }), W = 7.4;
  g.add(K.box(W, 0.14, 4.2, paint(0xd8d3c6, 0.8), 0, 0.05, -2.1), K.box(W, 3.3, 0.16, white, 0, 1.65, -4.2), K.box(0.16, 3.3, 4.2, white, -W / 2, 1.65, -2.1), K.box(0.16, 3.3, 4.2, white, W / 2, 1.65, -2.1), K.box(W + 0.5, 0.22, 4.9, white, 0, 3.4, -1.9), K.box(W + 0.52, 0.72, 0.12, c, 0, 3.05, 0.3), K.box(W - 0.4, 0.05, 0.4, paint(0xffffff, 0.4, { emissive: 0xfff0d0, emissiveIntensity: 1.4 }), 0, 3.24, -2));
  const t = lettering(name, 0.46, '#ffffff'); t.position.set(0, 3.06, 0.37); g.add(t); for (const [x, w] of [[-2.35, 2.6], [2.35, 2.6]]) { const p = K.box(w, 2.6, 0.03, glass, x, 1.38, 0); p.castShadow = false; g.add(p, K.box(0.06, 2.65, 0.09, steel, x - w / 2, 1.38, 0), K.box(0.06, 2.65, 0.09, steel, x + w / 2, 1.38, 0)); }
  const r = K.ramp(2.1, [0, 0, 0.75], [0, 0.12, -0.05], paint(0xcfc9bb, 0.85)); g.add(r, K.box(1.9, 0.012, 0.3, paint(0xe8b82e, 0.8), 0, 0.128, -0.35));
  ({ at: ['scooter', 'fold'], tech: ['sport', 'trike', 'front'] })[kind].forEach((id, i, l) => { const { g: q } = GEAR[id](), x = l.length === 3 ? [-2.9, -1.75, 2.3][i] : [-2.3, 2.3][i]; g.add(K.at(q, x, 0.12, -1.15, -x * 0.12), K.at(contact(0.9, 1.1), x, 0.135, -1.15)); });
  const shelf = [], cc = [0x2f86a6, 0xe07a2a, 0x35562c]; for (let k = 0; k < 3; k++) shelf.push([]); for (let y = 0; y < 3; y++) { g.add(K.box(W - 0.6, 0.04, 0.4, paint(0xc99f6c, 0.7), 0, 0.9 + y * 0.6, -3.9)); for (let i = 0; i < 14; i++) shelf[(i + y) % 3].push([-3.2 + i * 0.49, 1.05 + y * 0.6, -3.9, 0.34, 0.26, 0.26]); } shelf.forEach((l, k) => g.add(many(unit(), paint(cc[k], 0.7), l, false)));
  const staff = K.person({ top: 0x2b6f77, wear: 'shirt', hat: false, height: 1.68, pack: null }); g.add(K.at(staff, 1.25, 0, 0.75, 0.1)); g.userData.staff = staff; return g;
}
