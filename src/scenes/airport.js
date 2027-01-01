import * as K from '../world/props.js';
import { paint, surface } from '../world/materials.js';
import { handControlCar } from '../world/vehicles.js';
import * as THREE from 'three';
import { hall, facade, tower, canopy as glassRoof } from '../world/terminal.js';

const Y = 0.16;
export default {
  id: 'airport', title: '제주공항', place: '1층 도착장에서 버스 타는 곳까지',
  intro: '제주에 도착했어요! 앞으로 가면 휠셰어가 있어요. 함께 여행할 보조기기부터 골라 볼까요?',
  after: '보도로 올라섰습니다. 저기 버스 정류장이 보여요.',
  barrier: { text: '횡단보도 끝에서 보도가 한 뼘 높아집니다. 내려앉은 턱이 없어 앞바퀴가 걸리고, 점자블록도 깨져 끊겼습니다.',
    detour: ['오른쪽 끝 경사로로 돌아가기', '조금 돌아가니 완만한 경사로가 있었어요.'],
    help: ['지나가는 분께 도움 요청하기', '이동식 경사판을 함께 놓았어요. "천천히 가세요!"'],
    record: ['개선 제안으로 기록하기', '턱을 낮춘 길을 그려 봅니다. 바퀴도, 여행 가방도 부드럽게 올라가요.'] },
  card: { where: '공항 앞 횡단보도와 보도가 만나는 곳', what: '보도 턱과 끊긴 점자블록', need: '턱을 낮춘 완만한 경사와 이어진 점자블록', who: '휠체어 이용자, 유아차, 큰 가방을 끄는 여행자' },
  build() {
    const root = new THREE.Group();
    // 보도는 z=-30에서 시작한다. 턱을 낮춘 곳은 보도 안쪽으로 파인 경사(2m에 0.16m, 약 1/12).
    const walk = (x0, x1) => K.slab('paving', x1 - x0, 2, (x0 + x1) / 2, Y, -31, 2.4), kerb = (x0, x1) => K.box(x1 - x0, 0.2, 0.16, paint(0xb9b6ad, 0.95), (x0 + x1) / 2, 0.063, -30);
    root.add(K.slab('asphalt', 90, 48, 0, 0, -8, 5), K.slab('paving', 90, 58, 0, Y, -61, 2.4), K.slab('grass', 400, 200, 0, -0.03, -80, 6));
    root.add(walk(-45, -1.6), walk(1.6, 5.5), walk(7.5, 45), kerb(-45, -1.6), kerb(1.6, 5.5), kerb(7.5, 45), K.ramp(2, [6.5, 0, -30], [6.5, Y, -32], surface('paving', 0.9, 0.9)));
    for (let i = 0; i < 13; i++) root.add(K.box(4.6, 0.012, 0.5, paint(0xf2f0e6, 0.9), 0, 0.004, -16.6 - i));
    for (const x of [-9, 9]) for (let z = 10; z > -29; z -= 5) root.add(K.box(0.14, 0.012, 2.4, paint(0xf2f0e6, 0.9), x, 0.004, z));
    root.add(K.at(facade(74), -31, 0, -27, Math.PI / 2), K.at(tower(), -30, 0, -86), K.at(glassRoof(13.4), 0, 0, -22.6));
    const inside = hall(30, 34); inside.position.set(0, 0, 26.2); root.add(inside); const near = new THREE.Vector3(), desk = { z: 31.2, done: false };
    for (const [x, z, h] of [[-6, -35, 7.5], [5.2, -39, 8.2], [-6.4, -45, 7], [6, -51, 7.6], [-5.8, -56, 8], [12, -36, 7], [14, -47, 8], [-13, -39, 7.8], [-14, -52, 7]]) root.add(K.at(K.palm(h), x, Y, z, x));
    root.add(K.at(K.hareubang(2.3), -4, Y, -37, 0.35), K.at(K.hareubang(2.1), 4.1, Y, -37.6, -0.35));
    root.add(K.at(K.sign(['버스 타는 곳', '앞으로 40m'], { bg: '#1d5f9e' }), -3.7, Y, -33), K.at(K.lamp(), 7.4, Y, -44), K.at(K.lamp(), -8, Y, -32, Math.PI));
    root.add(K.at(K.stoneWall(16, 0.9), 9.5, Y, -48), K.at(K.stoneWall(16, 0.9), -9.5, Y, -49));
    root.add(K.at(handControlCar(0xe9e6dd, false), 11, 0, -11), K.at(handControlCar(0x46616e, false), 14.6, 0, -11), K.at(handControlCar(0x8b3b31, false), 18, 0, -10));
    // 정류장 지붕
    root.add(K.box(5, 0.1, 1.9, paint(0x2f5d6b, 0.5), 4.6, Y + 2.6, -58), K.box(0.06, 2.4, 1.6, paint(0x9fc3cc, 0.1, { transparent: true, opacity: 0.35 }), 7, Y + 1.3, -58), K.at(K.bench(), 4.8, Y, -58.4));
    const hallasan = K.hill(150, 46, 0x6d8597); hallasan.position.set(40, -3, -260); root.add(hallasan);
    root.add(K.at(K.tactileLine(0, -35.2, -62.2, { end: true }), 0, Y, 0));
    const barrier = K.group(walk(-1.6, 1.6), kerb(-1.6, 1.6), K.at(K.brokenTactile(0, -30.4, -35.2), 0, Y, 0));
    const fixed = K.group(K.ramp(3.2, [0, 0, -30], [0, Y, -32], surface('paving', 1.35, 0.85)), K.at(K.tactileLine(0, -32.2, -35.2, { start: true }), 0, Y, 0));
    const helper = K.at(K.person({ top: 0xd8b45a }), 1.4, 0, -29.3, 1.1);
    const help = K.group(helper, K.ramp(1.1, [0, 0.02, -28.5], [0, Y + 0.02, -30.15], paint(0xbfc5c4, 0.45, { metalness: 0.5 })));
    const people = K.walkers([[-2.6, -14, -1], [2.5, -46, 1], [-4.6, -40, 1], [4.4, -8, -1], [1.6, -22, 1, 0.9, { baby: 0x7d5f86, wear: 'jacket' }], [-1.7, -54, 1, 0.6, { elder: true, cane: true, hat: true }], [-6.2, -20, -1]]); root.add(people);
    root.add(barrier, fixed, help);
    const cut = (x) => [{ x, z: -30, y: 0 }, { x, z: -32, y: Y }], straight = [...cut(0), { x: 0, z: -35 }];
    return { root, barrier, fixed, help, wet: { puddles: [[3.6, -14, 2, 2.6], [-4.4, -19, 1.8, 3], [-2.6, -7, 1.3, 1.8], [6.4, -24, 2.4, 2], [2.2, -2, 1.1, 1.5], [-2.5, -42, 1.2, 1.9], [2.6, -47, 1.4, 2.2], [-3, -53, 1.5, 2], [2.3, -38.5, 1, 1.4]] }, startZ: 37, indoorUntil: 9.2, keyUntil: 11, roof: inside.userData.roof, stop: { z: desk.z, shop: 'share', yaw: -0.5, say: '좋아요! 함께 가 봐요. 유리문을 나서면 소나기가 막 그친 제주예요.' }, waterY: (z) => (z < -35 ? Y : 0), yAfter: Y, keepBarrier: true,
      paths: { detour: [{ x: 6.2, z: -27.6 }, ...cut(6.5), { x: 5, z: -34 }, { x: 0.8, z: -36.2 }], help: [{ x: 0, z: -27.5, y: 0 }, { x: 0, z: -28.2, y: 0 }, { x: 0, z: -30.05, y: Y }, { x: 0, z: -35 }], record: straight },
      update(dt, t, p) { inside.visible = p.z > -4; if (inside.visible) { near.copy(p).sub(inside.position); K.standing(inside.userData.folk, t, dt, near); if (p.z > 24) inside.userData.staff.userData.wave(t); else inside.userData.staff.userData.idle(t); } people.userData.update(dt, t, p); people.children.forEach((c) => { c.position.y = c.position.z < -30 ? Y : 0; }); helper.userData.wave(t); } };
  },
};
