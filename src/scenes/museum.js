import { atCenter } from '../world/terminal.js';
import * as THREE from 'three';
import * as K from '../world/props.js';
import * as M from '../world/hall.js';
import { paint, contact, surface, textPanel } from '../world/materials.js';

const Y = 0.3, FZ = -31;
export default {
  id: 'museum', title: '박물관', place: '제주의 삶을 전시한 박물관',
  intro: '돌하르방이 지키는 박물관입니다. 섬사람들이 쓰던 물건을 보러 가요.',
  after: '전시실에 들어왔습니다. 해녀의 테왁과 옹기가 나란히 놓여 있어요.',
  barrier: { text: '입구에 계단 두 단과 좁은 여닫이문이 있습니다. 안쪽 설명판은 선 사람의 눈높이에 걸려 있어요.',
    detour: ['옆문 경사로로 돌아가기', '건물 오른쪽에 경사로가 있었어요. 안내 표시가 있었다면 더 빨리 찾았겠죠.'],
    help: ['안내 직원에게 도움 요청하기', '직원이 이동식 경사로를 놓고 문을 잡아 주었어요.'],
    record: ['개선 제안으로 기록하기', '완만한 경사로와 자동문, 낮은 설명판을 그려 봅니다. 모두가 같은 문으로 들어가요.'] },
  card: { where: '박물관 정문과 전시실', what: '계단, 좁은 문, 높은 설명판', need: '정문 경사로와 자동문, 낮은 설명판과 점자 안내', who: '휠체어 이용자, 어린이, 시각장애인, 어르신' },
  build() {
    const root = new THREE.Group(), wall = paint(0xe9e2d3, 0.9), stone = surface('basalt', 1, 1, { roughness: 1, color: 0xffffff, emissive: 0x2a2622, emissiveIntensity: 0.8 });
    root.add(K.slab('paving', 14, 46, 0, 0, -9, 2.4), K.slab('grass', 400, 260, 0, -0.03, -60, 6), K.slab('wood', 11, 36, 0, Y, FZ - 18, 2.6, { roughness: 0.55 }));
    root.add(K.at(K.stoneWall(6, 1), -7, 0, -2), K.at(K.stoneWall(10.5, 1), -7, 0, -19.6), K.at(K.stoneWall(26, 1), 7, 0, -12)); for (const x of [-1, 1]) root.add( K.silverGrass(K.alongWall(x * 8, x < 0 ? -15 : 0, -24, 9)), K.at(K.hareubang(2.5), x * 3.9, 0, -24, -x * 0.3));
    for (const [x, z] of [[10, -4], [-11, -22], [12, -20], [-15, -17], [15, -12]]) root.add(K.at(K.tangerineTree(1.5), x, 0, z));
    const shop = atCenter('제주 보조공학센터', 'tech', 0x3c5a86); root.add(K.at(shop, -7.4, 0, -10, Math.PI / 2));
    // 정면 벽: 가운데 문(폭 2.6)과 오른쪽 옆문(폭 1.3)
    const T = 0.35, H = 4.4, wallSeg = (x0, x1, y0, y1) => root.add(M.tiled(x1 - x0, y1 - y0, T, stone, (x0 + x1) / 2, (y0 + y1) / 2, FZ));
    wallSeg(-12, -1.3, 0, H); wallSeg(1.3, 3.05, 0, H); wallSeg(4.35, 12, 0, H); wallSeg(-1.3, 1.3, Y + 2.5, H); wallSeg(3.05, 4.35, Y + 2.3, H); wallSeg(-1.3, 1.3, 0, Y - 0.02); wallSeg(3.05, 4.35, 0, Y - 0.02);
    root.add(K.box(25, 0.3, 3.2, paint(0x4b4640, 0.9), 0, H + 0.1, FZ + 0.6));
    const name = textPanel('섬의 살림 박물관', { w: 5, h: 0.62, bg: '#5a4a3a', fg: '#f3e4c4', size: 100 }); name.position.set(0, 3.55, FZ + 0.2); root.add(name);
    root.add(K.ramp(1.3, [3.7, 0, -27.1], [3.7, Y, FZ + 0.3], surface('paving', 0.6, 1.4)), K.box(1.3, Y, 0.6, surface('paving', 0.6, 0.3), 3.7, Y / 2 - 0.01, FZ));
    // 전시실
    for (const x of [-1, 1]) root.add(K.box(0.2, H, 36, wall, x * 5.4, H / 2, FZ - 18));
    root.add(K.box(11, H, 0.2, paint(0x2b6f77, 0.9), 0, H / 2, FZ - 36)); const ceil = K.box(11, 0.12, 36, paint(0xe6e0d4, 0.95, { emissive: 0x4a4238, emissiveIntensity: 0.6 }), 0, H, FZ - 18); root.add(ceil);
    root.add(M.trims(5.3, FZ, FZ - 36, Y, H));
    const items = [['허벅', '물을 길어 등에 지고 나르던 항아리', () => K.group(K.at(M.heobeok(1.15), -0.12, 0, 0), K.at(M.heobeok(0.8), 0.24, 0, 0.16))], ['테왁 망사리', '해녀가 바다에서 몸을 기대던 부표', () => K.at(K.taewak(0.95), 0, 0.58, 0)], ['옹기', '곡식과 장을 담던 숨 쉬는 그릇', () => K.group(K.at(M.onggi(1.15), -0.08, 0, -0.05), K.at(M.onggi(0.62), 0.27, 0, 0.2))], ['돌하르방', '마을 어귀를 지키던 돌 할아버지', () => K.hareubang(0.72)], ['구덕', '대나무로 엮어 짐을 나르던 바구니', () => K.group(K.at(M.gudeok(), 0, 0, 0, 0.3))]], hi = [], lo = [], back = paint(0x9c5a3c, 0.95);
    for (let i = 0; i < 8; i++) {
      const s = i % 2 ? 1 : -1, z = FZ - 4.2 - i * 3.6, [name1, sub1, make] = items[i % 5];
      root.add(K.at(M.plinth(make(), { glass: i % 5 === 0 || i % 5 === 2 }), s * 3.9, Y, z, -s * 0.5), M.spot(s, 5.3, z, H, 3.6, 3.4, 0.42)); if (i % 3 === 0) root.add(K.box(0.05, 2.9, 2.7, back, s * 5.29, Y + 1.75, z));
      const a = textPanel([name1, sub1], { w: 1.1, h: 0.5, bg: '#fbf7ec', fg: '#3b332b', size: 88 }); a.position.set(s * 5.24, Y + 2.45, z); a.rotation.y = -s * Math.PI / 2; hi.push(a);
      lo.push(K.at(M.lectern(name1, sub1), s * 2.75, Y, z + 0.55, s * 0.12));
    }
    // 전시실 끝: 갈옷과 테우
    root.add(K.at(M.teu(), 2.3, Y, FZ - 33.1, 0.5)); for (const x of [-3.9, -2.2]) root.add(K.at(M.galot(), x, Y + 1.25, FZ - 35.6)); const say = textPanel(['섬의 살림', '바다와 밭에서 함께 살아온 이야기'], { w: 3.6, h: 0.9, bg: '#2b6f77', size: 104 }); say.position.set(-2.6, 3.35, FZ - 35.86); root.add(say);
    for (const z of [-46, -58]) root.add(K.at(K.bench(), z === -46 ? 4.9 : -4.9, Y, z === -46 ? -44.2 : -58.6, z === -46 ? -Math.PI / 2 : Math.PI / 2));
    for (const z of [-38, -47, -57]) { const l = new THREE.PointLight(0xffdfb0, 15, 15, 1.7); l.position.set(0, 3.9, z); root.add(l); root.add(K.box(1.6, 0.05, 0.3, paint(0xfff0d0, 0.3, { emissive: 0xffe2b0, emissiveIntensity: 1.2 }), 0, H - 0.1, z)); }
    for (const x of [-2.6, 2.2]) { const l = new THREE.PointLight(0xffd9a0, 19, 13, 1.5); l.position.set(x, 3.6, FZ + 2.6); root.add(l); }
    const frame = paint(0x5b3f2a, 0.7);
    const barrier = K.group(K.box(2.6, 0.15, 0.9, stone, 0, 0.075, FZ + 0.85), K.box(2.6, 0.3, 0.45, stone, 0, 0.14, FZ + 0.4), K.box(0.88, 2.5, 0.12, frame, -0.86, Y + 1.25, FZ), K.box(0.88, 2.5, 0.12, frame, 0.86, Y + 1.25, FZ), K.box(0.82, 2.45, 0.07, surface('wood', 0.4, 1), 0, Y + 1.23, FZ + 0.02), K.mesh(new THREE.SphereGeometry(0.045, 12, 10), paint(0xd2b04a, 0.3, { metalness: 0.8 }), 0.3, Y + 1.05, FZ + 0.09), ...hi);
    const gl = () => K.box(1.25, 2.45, 0.05, paint(0xaed3da, 0.05, { transparent: true, opacity: 0.35 })), dl = gl(), dr = gl(); dl.position.set(-0.64, Y + 1.23, FZ); dr.position.set(0.64, Y + 1.23, FZ);
    const fixed = K.group(K.ramp(2.4, [0, 0, -27], [0, Y, FZ + 0.25], surface('paving', 1.2, 1.6)), dl, dr, ...lo, ...[-1.25, 1.25].flatMap((x) => [K.box(0.05, 0.05, 3.8, paint(0xc9cfd0, 0.3, { metalness: 0.7 }), x, 1.0, -28.9), K.cyl(0.025, 0.025, 1, paint(0xc9cfd0, 0.3, { metalness: 0.7 }), x, 0.5, -27.2), K.cyl(0.025, 0.025, 1, paint(0xc9cfd0, 0.3, { metalness: 0.7 }), x, 0.5, -30.4)]));
    const guide = K.at(K.person({ top: 0x2b6f77 }), 1.75, 0, -28.6, 1.2);
    const helpBits = K.group(K.ramp(1.1, [0, 0.02, -28], [0, Y + 0.03, FZ + 0.2], paint(0xbfc5c4, 0.45, { metalness: 0.5 })), K.box(0.05, 2.45, 0.82, surface('wood', 0.4, 1), -0.48, Y + 1.23, FZ + 0.45));
    const help = K.group(guide, helpBits), leaf = barrier.children[4], knob = barrier.children[5];
    const v1 = K.at(K.person({ wear: 'dress', top: 0xe0a030 }), -2.6, Y, -44, -2), v2 = K.at(K.person({ height: 1.2 }), 2.3, Y, -52.6, 2); root.add(v1, v2, barrier, fixed, help);
    return { root, shopStaff: shop.userData.staff, barrier, fixed, help, wet: { puddles: [[-2.7, -9, 1.4, 2.2], [2.9, -14, 1.5, 2.3], [-1.7, -19, 1.1, 1.7], [3.2, -22, 1.2, 1.5]] }, yAfter: Y, bounds: [-2.1, 2.1], indoorFrom: FZ, keyFrom: FZ - 6.5, roof: [ceil], keepBarrier: true,
      onHelp() { leaf.visible = knob.visible = false; barrier.children[0].visible = barrier.children[1].visible = false; },
      paths: { detour: [{ x: 3.7, z: -26 }, { x: 3.7, z: -27.1, y: 0 }, { x: 3.7, z: FZ + 0.25, y: Y }, { x: 3.6, z: -33 }, { x: 0.8, z: -35 }], help: [{ x: 0, z: -28, y: 0 }, { x: 0, z: FZ + 0.2, y: Y }, { x: 0, z: -34.5 }], record: [{ x: 0, z: -27, y: 0 }, { x: 0, z: FZ + 0.25, y: Y }, { x: 0, z: -34.5 }] },
      update(dt, t, p) { const open = Math.abs(p.z - FZ) < 4 ? 1.2 : 0; dl.position.x += (-0.64 - open - dl.position.x) * Math.min(1, dt * 3); dr.position.x += (0.64 + open - dr.position.x) * Math.min(1, dt * 3); guide.userData.wave(t); K.standing([v1, v2], t, dt, p); } };
  },
};
