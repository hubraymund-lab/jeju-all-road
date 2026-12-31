import * as THREE from 'three';
import { paint } from './materials.js';
import { once } from './jeju.js';
import { garment } from './cast.js';
import { dye, human, loft, piece, reach } from './people.js';

// 물놀이: 구명조끼, 물안경, 스노클링하는 사람, 적응형 서핑보드
export const HERO = { skin: 0xe2b08a, hair: 0x231c19, style: 'pony', top: 0x2b6f77, inner: 0xf1e6cf, bottom: 0x3a4658, long: true, wear: 'jacket', shoe: 0xf5f2ea };
const V = THREE.Vector3, C = (c) => new THREE.Color(c), gloss = () => once('swimGloss', () => paint(0xffffff, 0.35, { vertexColors: true, side: THREE.DoubleSide }));
const tube = (pts, r, c, seg = 14) => dye(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V(...p))), seg, r, 8), c);
const box = (w, h, d, c, x, y, z) => dye(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);

/** 구명조끼. 몸통(upper) 좌표에 입힌다 */
export const lifeVest = (color = 0xff6a13) => garment('jacket', color);
/** 물안경과 숨대롱. 머리 좌표에 씌운다 */
export function snorkelMask(color = 0x2f86a6) {
  return piece([loft([[0.074, 0.05, 0.02, 0.082], [0.08, 0.062, 0.034, 0.086], [0.125, 0.064, 0.034, 0.086], [0.132, 0.052, 0.02, 0.082]], 0x1c2326, 20), box(0.1, 0.034, 0.006, 0x9fd8e6, 0, 0.104, 0.121), dye(new THREE.TorusGeometry(0.089, 0.007, 6, 28).rotateX(Math.PI / 2).scale(1, 1, 1.12).translate(0, 0.106, -0.004), 0x1c2326), tube([[0.004, 0.044, 0.098], [0.06, 0.04, 0.1], [0.096, 0.08, 0.05], [0.1, 0.2, 0.0], [0.096, 0.36, -0.05]], 0.011, color, 26)], gloss());
}
/** 엎드린 사람. 앞(머리 쪽)이 -z, 얼굴은 아래. 원점은 골반 */
function prone(look) {
  const k = human({ face: 'face-hero', body: 'body-swim', ...look }), out = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group(); k.hips.position.y = 0; spin.rotation.y = Math.PI; spin.add(k.root); tilt.rotation.x = -Math.PI / 2; tilt.add(spin); out.add(tilt); out.userData.kit = k; return out;
}
const wet = (o) => ({ ...HERO, wear: 'shirt', top: 0x1f5f69, bottom: 0x23343a, shoe: HERO.skin, ...o });
/** 스노클링: 작은 부력판을 잡고 물낯에 엎드려 물속을 본다. kick이면 다리를 찬다(곁에서 헤엄치는 매니저) */
export function snorkeler({ kick = false, vest = 0xffc52e, ...o } = {}) {
  const g = prone(wet(o)), k = g.userData.kit; k.upper.add(lifeVest(vest)); k.head.add(snorkelMask(kick ? 0xff6a13 : 0x2f86a6));
  const bar = piece([loft([[-0.27, 0.05, 0.03], [-0.25, 0.1, 0.042], [0, 0.14, 0.045], [0.25, 0.1, 0.042], [0.27, 0.05, 0.03]], (a, y) => C(Math.abs(y) < 0.03 ? 0xf6f1e4 : kick ? 0xff8a3c : 0xffd23f), 20).rotateZ(Math.PI / 2)], gloss()); bar.position.set(0, 0.06, -1.02); g.add(bar);
  g.userData.swim = (t, side = 0, calm = false) => {
    const m = calm ? 0.35 : 1; k.arms.forEach((a) => { reach(a, a.s * 0.19, 0.93, 0.02); }); k.head.rotation.x = -0.3; k.upper.rotation.x = -0.08; g.rotation.z = -side * 0.22; g.rotation.y = -side * 0.3;
    k.legs.forEach(({ s, hip, knee }) => { const p = kick ? Math.sin(t * 5 + s * 1.57) * 0.2 : Math.sin(t * 1.1 + s * 0.6) * 0.05; hip.rotation.x = 0.06 + p * m; knee.rotation.x = 0.12 + (kick ? Math.max(0, p) * 0.9 : Math.sin(t * 1.1 + s - 0.8) * 0.06) * m; hip.rotation.z = s * 0.05; });
  }; return g;
}
/** 적응형 서핑보드: 넓고 두툼한 폼 보드, 손잡이 네 개, 가슴받이. 머리 쪽이 -z */
export function surfboard() {
  const Y = C(0xffd23f), T = C(0x1f8a94), W = C(0xf8f4e8), L = [[-1.55, 0.02, 0.012, 0.13], [-1.5, 0.12, 0.03, 0.115], [-1.3, 0.235, 0.05, 0.07], [-0.9, 0.325, 0.062, 0.02], [0, 0.36, 0.066, 0], [0.8, 0.335, 0.062, 0], [1.25, 0.265, 0.05, 0.012], [1.45, 0.19, 0.034, 0.02], [1.5, 0.05, 0.012, 0.022]], fine = [];
  for (let i = 1; i < L.length; i++) for (let j = 0; j < 5; j++) fine.push(L[i - 1].map((q, n) => q + (L[i][n] - q) * j / 5)); fine.push(L.at(-1));
  const g = piece([loft(fine.map(([y, a, b, c]) => [y, a, b, -c]), (a, y) => (Math.cos(a) > 0 ? W : Math.abs(Math.sin(a)) < 0.12 ? W : Math.abs(y + 1.05) < 0.09 || Math.abs(y - 1.05) < 0.09 ? T : Y), 28).rotateX(Math.PI / 2), ...[-1, 1].flatMap((s) => [-0.62, 0.35].map((z) => dye(new THREE.TorusGeometry(0.075, 0.013, 8, 18, Math.PI).rotateY(Math.PI / 2).translate(s * 0.27, 0.055, z), 0x23292c))), loft([[-0.2, 0.15, 0.03], [-0.18, 0.17, 0.05], [0.16, 0.17, 0.05], [0.2, 0.15, 0.03]], 0x2f6f86, 18).rotateX(Math.PI / 2).translate(0, 0.075, -0.42)], gloss()); return g;
}
/** 보드에 엎드려 상체를 든 서퍼. 머리 쪽이 -z */
export function surfer() {
  const g = new THREE.Group(), board = surfboard(), p = prone(wet({})), k = p.userData.kit; k.upper.add(lifeVest(0xffc52e)); p.position.set(0, 0.2, 0.18); g.add(board, p); g.userData.kit = k;
  g.userData.ride = (t, lean = 0, calm = false, cheer = 0) => {
    const w = calm ? 0 : Math.sin(t * 2.6) * 0.03; k.upper.rotation.x = -0.52 + w; k.upper.rotation.z = lean * 0.22; k.head.rotation.x = -0.72; k.head.rotation.y = -lean * 0.3;
    k.arms.forEach((a) => { if (cheer && a.s > 0) { a.sh.rotation.set(-0.5, 0, 1.9 + (calm ? 0 : Math.sin(t * 7) * 0.2)); a.el.rotation.x = -0.2; } else { const n = Math.sin(-k.upper.rotation.x), c = Math.cos(-k.upper.rotation.x), y = 0.62, z = 0.115; reach(a, a.s * 0.27, y * c - z * n, z * c + y * n); } });
    k.legs.forEach(({ s, hip, knee }) => { hip.rotation.set(0.04, 0, s * 0.06); knee.rotation.x = 0.05; });
  }; return g;
}

/** 물질하는 해녀. 검은 고무옷, 둥근 물안경, 손에는 호미와 그물 */
export function haenyeo() {
  const S = 0x1b1e20, g = prone({ skin: 0xd59f78, hair: 0x2b2b2d, style: 'short', wear: 'shirt', top: S, bottom: S, long: true, shoe: S, face: 'face-of' }), k = g.userData.kit;
  k.head.add(piece([dye(new THREE.TorusGeometry(0.066, 0.012, 8, 28).scale(1, 0.8, 1).translate(0, 0.1, 0.104), 0x14181a), dye(new THREE.CircleGeometry(0.062, 24).scale(1, 0.8, 1).translate(0, 0.1, 0.108), 0xa9dbe4), loft([[0.0, 0.078, 0.095], [0.1, 0.1, 0.115], [0.18, 0.085, 0.1], [0.225, 0.02, 0.03]], S, 20).translate(0, 0, -0.022)], gloss()));
  g.userData.swim = (t, calm) => { const m = calm ? 0.3 : 1; k.arms.forEach((a) => reach(a, a.s * 0.17, 0.86 + Math.sin(t * 0.9 + a.s) * 0.05 * m, 0.1)); k.head.rotation.x = -0.35; k.legs.forEach(({ s, hip, knee }) => { const p = Math.sin(t * 2.6 + s * 1.57) * 0.28 * m; hip.rotation.x = 0.05 + p; knee.rotation.x = 0.1 + Math.max(0, p) * 0.7; }); }; return g;
}
/** 테왁과 망사리 */
export function tewak() { const net = [], C1 = 0xe8dcc0; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; net.push(tube([[Math.cos(a) * 0.3, -0.05, Math.sin(a) * 0.3], [Math.cos(a + 0.4) * 0.27, -0.35, Math.sin(a + 0.4) * 0.27], [Math.cos(a + 0.8) * 0.05, -0.7, Math.sin(a + 0.8) * 0.05]], 0.006, C1, 10), tube([[Math.cos(a) * 0.3, -0.05, Math.sin(a) * 0.3], [Math.cos(a - 0.4) * 0.27, -0.35, Math.sin(a - 0.4) * 0.27], [Math.cos(a - 0.8) * 0.05, -0.7, Math.sin(a - 0.8) * 0.05]], 0.006, C1, 10)); } return piece([dye(new THREE.SphereGeometry(0.21, 24, 16).translate(0, 0.02, 0), 0xf2772a), dye(new THREE.TorusGeometry(0.3, 0.016, 8, 30).rotateX(Math.PI / 2).translate(0, -0.05, 0), 0xf0e6cc), ...net], gloss()); }
