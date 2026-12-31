import * as THREE from 'three';
import * as K from './props.js';
import { paint, surface, textPanel } from './materials.js';
import { KIND, kindOf, medalOf } from './wheelchair.js';
import { accessManager } from './booths.js';
export { kindOf, medalOf };

// 마라톤 시상식. 시상대 세 자리마다 뒤에 1:12 경사로가 있어 구르는 사람도 걷는 사람도 같은 길로 오른다. 자리는 앞이 -z.
/** 자리: [가운데 x, 높이]. 0은 시상대 앞 평평한 가운데 자리 */
export const SPOT = [[0, 0.06, -2.7], [0, 0.45, -0.35], [-1.95, 0.3, -0.35], [1.95, 0.18, -0.35]];
export function podium() {
  const g = new THREE.Group(), deck = surface('wood', 1, 1.4), side = paint(0xf4efe4, 0.7), rail = paint(0xc7ccca, 0.35, { metalness: 0.55 });
  for (let n = 1; n < 4; n++) {
    const [x, h] = SPOT[n], k = KIND[kindOf(n)], len = h * 12; g.add(K.box(1.82, h, 2.3, side, x, h / 2, 0), K.box(1.82, 0.03, 2.3, deck, x, h + 0.005, 0), K.box(1.82, 0.05, 0.06, paint(k[0], 0.45), x, h + 0.04, -1.13), K.ramp(1.5, [x, 0.02, 1.13 + len], [x, h + 0.01, 1.13], deck));
    const t = textPanel([String(n)], { w: 0.5, h: Math.max(0.15, h - 0.07), bg: `#${k[1].toString(16).padStart(6, '0')}`, size: h < 0.25 ? 120 : 210 }); t.position.set(x, h / 2, -1.157); t.rotation.y = Math.PI; g.add(t);
    if (h > 0.2) for (const s of [-1, 1]) { const X = x + s * 0.76; for (const v of [0.02, 0.5, 0.98]) g.add(K.cyl(0.018, 0.018, 0.75, rail, X, h * (1 - v) + 0.38, 1.13 + len * v, 10)); const bar = K.cyl(0.02, 0.02, Math.hypot(len, h), rail, X, h / 2 + 0.75, 1.13 + len / 2, 10); bar.rotation.x = Math.PI / 2 + Math.atan2(h, len); g.add(bar); }
  }
  g.add(K.box(7.4, 0.03, 2.6, surface('mat', 4.3, 1.5), 0, 0.045, -2.75));
  // 양옆 안내판과 풍선 다발
  for (const s of [-1, 1]) {
    const p = textPanel(s < 0 ? ['시상식', '몇 등이든 상이 있어요'] : ['모두 함께 5km', '구르고 걷고 달리고'], { w: 1.5, h: 0.72, bg: s < 0 ? '#2b7f88' : '#c9611f', size: 130 }); p.position.set(s * 4.15, 1.62, 0.2); p.rotation.y = Math.PI + s * 0.22; g.add(p, K.cyl(0.025, 0.025, 1.4, rail, s * 3.6, 0.7, 0.24, 10), K.cyl(0.025, 0.025, 1.4, rail, s * 4.7, 0.7, 0.24, 10));
    [[0, 2.5, 0xf2b632], [0.2, 2.75, 0xe8762c], [-0.18, 2.8, 0x35a7b0], [0.03, 3.02, 0xf7f3ea], [0.24, 2.4, 0xd6457a]].forEach(([x, y, c]) => g.add(K.mesh(new THREE.SphereGeometry(0.17, 22, 16).scale(1, 1.16, 1), paint(c, 0.25), s * 3.05 + x, y, 0.6), K.cyl(0.004, 0.004, y - 0.2, paint(0xe8e6df), s * 3.05 + x * 0.5, (y - 0.2) / 2, 0.6, 5)));
  }
  const giver = accessManager({ tag: ['자원', '봉사'], height: 1.68, style: 'pony', hairdo: 'pony+', face: 'face-f2' }); g.add(giver); g.userData.giver = giver; return g;
}
