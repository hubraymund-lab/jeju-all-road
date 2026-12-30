import * as THREE from 'three';
import { paint, surface, textPanel, contact } from './materials.js';
import { box, cyl, group, at, mesh, slab } from './props.js';
import { dye, loft, piece } from './people.js';
import { once } from './jeju.js';
import { accessManager } from './booths.js';
import { beachChair, wheelchair } from './wheelchair.js';
import { lifeVest } from './swim.js';

// 무장애 서비스센터: 처음에는 없다가 '이어진 길'에서 생긴다. 줄무늬 지붕, 낮은 계산대, 접근성 매니저. 앞이 +z.
const FONT = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const stripes = (a, b, n) => canvas(512, 64, (g, w, h) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / n, 0, w / n + 1, h); } });
const scallop = (color) => canvas(1024, 96, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = color; g.fillRect(0, 0, w, 40); for (let i = 0; i < 16; i++) { g.beginPath(); g.arc((i + 0.5) * w / 16, 40, w / 32, 0, Math.PI); g.fill(); } g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, 26, w, 5); });
/** 안내 배너: 여기에서 하는 일을 큰 글자로 */
const banner = (title, list) => canvas(480, 1180, (g, w, h) => {
  g.fillStyle = '#f6f7fb'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#28323a'; g.font = `800 74px ${FONT}`; title.forEach((t, i) => g.fillText(t, w / 2, 150 + i * 92)); g.fillStyle = '#c8452f'; g.font = `700 42px ${FONT}`; g.fillText('먼저 여기로 오세요', w / 2, 150 + title.length * 92);
  g.strokeStyle = '#2f5fb0'; g.lineWidth = 6; g.beginPath(); g.roundRect(30, 440, w - 60, 90 + list.length * 96, 24); g.stroke(); g.textAlign = 'left'; list.forEach((t, i) => { g.strokeStyle = '#c8452f'; g.lineWidth = 9; g.beginPath(); g.moveTo(58, 520 + i * 96); g.lineTo(74, 538 + i * 96); g.lineTo(102, 500 + i * 96); g.stroke(); g.fillStyle = '#28323a'; g.font = `700 41px ${FONT}`; g.fillText(t, 122, 535 + i * 96, w - 170); });
  g.fillStyle = '#2f5fb0'; g.fillRect(30, h - 190, w - 60, 130); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 38px ${FONT}`; g.fillText('주황 조끼를 입은', w / 2, h - 138); g.fillText('접근성 매니저를 찾으세요', w / 2, h - 88);
});
function roof(w, d, h, a, b) {
  const W = w / 2 + 0.22, D = d / 2 + 0.22, map = [stripes(a, b, 14), stripes(a, b, 10)], g = new THREE.Group();
  [[[-W, D], [W, D], 0], [[W, D], [W, -D], 1], [[W, -D], [-W, -D], 0], [[-W, -D], [-W, D], 1]].forEach(([p, q, m]) => {
    const n = 8, pos = [], uv = [], idx = []; for (let j = 0; j <= n; j++) { const k = j / n, s = 1 - k * 0.985, y = h * (0.75 * k + 0.25 * k * k); for (const [e, u] of [[p, 0], [q, 1]]) { pos.push(e[0] * s, y, e[1] * s); uv.push(0.5 + (u - 0.5) * s, k); } } for (let j = 0; j < n; j++) idx.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2);
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setIndex(idx); o.computeVertexNormals(); g.add(mesh(o, paint(0xffffff, 0.85, { map: map[m], side: THREE.DoubleSide })));
  }); return g;
}
/** 실제 해변용 휠체어 사진 판 */
export function photoBoard(title = '이렇게 생겼어요: 해변용 휠체어') {
  const t = new THREE.TextureLoader().load('assets/photo/beach-chair.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.02), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 })); pic.position.set(0, 1.12, 0.035); const cap = textPanel([title, '모래에 빠지지 않고 물에 떠요'], { w: 1.3, h: 0.27, bg: '#1f5f69', size: 80 }); cap.position.set(0, 0.46, 0.035);
  return group(box(1.42, 1.44, 0.05, surface('wood', 0.8, 0.8), 0, 0.98, 0), pic, cap, cyl(0.03, 0.03, 1.7, paint(0x6b4a30, 0.8), -0.6, 0.85, -0.05, 8), cyl(0.03, 0.03, 1.7, paint(0x6b4a30, 0.8), 0.6, 0.85, -0.05, 8), contact(1.6, 0.6));
}
function sunbed() { const f = paint(0xe9e5da, 0.5), cloth = paint(0xffffff, 0.9, { map: stripes('#2f5fa8', '#f3efe2', 9), side: THREE.DoubleSide }), g = group(contact(0.9, 1.9)); for (const s of [-1, 1]) g.add(box(0.05, 0.05, 1.75, f, s * 0.3, 0.4, 0), box(0.05, 0.4, 0.05, f, s * 0.3, 0.2, 0.75), box(0.05, 0.4, 0.05, f, s * 0.3, 0.2, -0.45)); const seat = box(0.6, 0.05, 1.15, cloth, 0, 0.44, 0.3), back = box(0.6, 0.05, 0.75, cloth, 0, 0.62, -0.56); back.rotation.x = 0.6; g.add(seat, back); return g; }
function vests() { const p = paint(0xaab2b4, 0.35, { metalness: 0.6 }), g = group(cyl(0.02, 0.02, 1.35, p, -0.75, 0.67, 0, 8), cyl(0.02, 0.02, 1.35, p, 0.75, 0.67, 0, 8), box(1.5, 0.03, 0.03, p, 0, 1.34, 0), contact(1.7, 0.6)); [0xff6a13, 0xffc52e, 0x2f86a6, 0xff6a13].forEach((c, i) => { const v = lifeVest(c); v.position.set(-0.52 + i * 0.35, 0.82, 0); v.rotation.y = 1.25; v.scale.setScalar(0.92); g.add(v); }); return g; }
/** 전동휠체어 충전기와 바퀴 공기 넣는 기구 */
function charger() { const s = textPanel(['충전 · 공기'], { w: 0.42, h: 0.16, bg: '#1d5f9e', size: 190 }); s.position.set(0, 1.12, 0.137); const cable = piece([dye(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.16, 0.8, 0.14], [0.3, 0.45, 0.24], [0.2, 0.1, 0.3], [0.02, 0.16, 0.24], [0.06, 0.72, 0.15]].map((q) => new THREE.Vector3(...q))), 30, 0.012, 7), 0x1e2224)]); return group(box(0.5, 1.3, 0.26, paint(0xf3f1ea, 0.5), 0, 0.65, 0), box(0.36, 0.2, 0.01, paint(0x14343c, 0.2, { emissive: 0x2fd0a0, emissiveIntensity: 0.35 }), 0, 0.92, 0.133), s, cable, contact(0.8, 0.6)); }

/** beach면 해변용 휠체어와 구명조끼, 아니면 빌려주는 휠체어와 충전기를 둔다 */
export function serviceCenter({ beach = false } = {}) {
  const w = 4.2, d = 3, H = 2.5, white = paint(0xf4f2ec, 0.55), g = new THREE.Group(), staff = accessManager();
  const top = beach ? roof(w, d, 1.15, '#d9553f', '#f8f2e4') : roof(w, d, 1.15, '#1f7f8c', '#f8f2e4'); top.position.y = H; g.add(top);
  const V = (len) => new THREE.MeshStandardMaterial({ map: (() => { const t = scallop(beach ? '#f0bd4a' : '#e8762c'); t.wrapS = THREE.RepeatWrapping; t.repeat.x = len / 4.6; return t; })(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  for (const [x, z, l, ry] of [[0, d / 2 + 0.22, w + 0.44, 0], [0, -d / 2 - 0.22, w + 0.44, 0], [w / 2 + 0.22, 0, d + 0.44, Math.PI / 2], [-w / 2 - 0.22, 0, d + 0.44, Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, 0.36), V(l)); m.position.set(x, H - 0.16, z); m.rotation.y = ry; m.castShadow = true; g.add(m); }
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) g.add(cyl(0.04, 0.04, H, white, x, H / 2, z, 12), at(contact(0.35, 0.35), x, 0.012, z));
  g.add(cyl(0.02, 0.02, 0.9, white, 0, H + 1.5, 0, 8)); const flag = textPanel(['무장애'], { w: 0.72, h: 0.36, bg: '#2f5fb0', size: 250 }); flag.material.side = THREE.DoubleSide; flag.position.set(0.38, H + 1.76, 0); g.add(flag);
  const name = textPanel([beach ? '무장애 해변 서비스센터' : '무장애 서비스센터'], { w: 3.3, h: 0.44, bg: '#fdfaf1', fg: '#1f5f8c', size: 92 }); name.position.set(0, H - 0.17, d / 2 + 0.27); g.add(name, box(3.36, 0.5, 0.02, white, 0, H - 0.17, d / 2 + 0.255));
  // 앉은 채 무릎이 들어가는 낮은 계산대
  const wood = surface('wood', 1.4, 0.4); g.add(box(2, 0.045, 0.66, wood, -0.75, 0.75, 0.75), box(0.05, 0.73, 0.6, white, -1.7, 0.365, 0.75), box(0.05, 0.73, 0.6, white, 0.2, 0.365, 0.75), at(contact(2.3, 0.9), -0.75, 0.012, 0.75));
  const map = textPanel(beach ? ['바다까지 가는 길', '매트 · 물가 · 그늘'] : ['축제 마당 안내도', '큰 글자 · 점자 · 그림'], { w: 0.62, h: 0.4, bg: '#fff6dc', fg: '#24434a', size: 104 }); map.rotation.x = -1.2; map.position.set(-1.2, 0.8, 0.86); g.add(map, at(box(0.3, 0.02, 0.22, paint(0x2f86a6, 0.6), 0, 0, 0), -0.35, 0.785, 0.86, 0.2), cyl(0.045, 0.04, 0.11, paint(0xe8762c, 0.6), 0, 0.83, 0.75, 14));
  const x = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.72), new THREE.MeshStandardMaterial({ map: banner(beach ? ['무장애 해변', '서비스센터'] : ['무장애', '서비스센터'], beach ? ['해변용 휠체어 대여', '구명조끼 · 부력판', '스노클링 · 서핑 접수', '그늘 쉼터와 선베드', '접근성 매니저 상주'] : ['함께 이동하기', '휠체어 충전 · 점검', '휠체어 대여', '큰 글자 · 필담 안내', '접근성 매니저 상주']), roughness: 0.6, side: THREE.DoubleSide })); x.position.set(w / 2 + 0.1, 0.98, d / 2 + 0.55); x.rotation.set(-0.05, -0.25, 0); g.add(x, at(contact(0.9, 0.5), w / 2 + 0.1, 0.012, d / 2 + 0.5));
  staff.position.set(-0.75, 0, -0.1); g.add(staff);
  if (beach) g.add(at(beachChair().g, 1.25, 0, -0.35, 0.15), at(vests(), -0.9, 0, -1.15), at(sunbed(), -w / 2 - 0.85, 0, -0.1, 0.25)); else g.add(at(wheelchair(0x2b7f88).g, 0.95, 0, -0.45, 0.35), at(charger(), 1.65, 0, -0.95, -0.2), at(sunbed(), -1.45, 0, -0.75, 1.57));
  g.userData.staff = staff; return g;
}
