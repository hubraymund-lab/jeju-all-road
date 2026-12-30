import * as THREE from 'three';
import * as K from '../world/props.js';
import { paint, textPanel } from '../world/materials.js';
import { handControlCar } from '../world/vehicles.js';

const CZ = -33, CX = 2.6;
export default {
  id: 'rental', title: '렌트카', place: '렌트카 주차장',
  intro: '손으로 가속과 제동을 하는 핸드컨트롤 차를 예약했어요. 빨간 손잡이가 보이는 저 차입니다.',
  after: '운전석으로 옮겨 앉고, 휠체어를 옆에 실었습니다. 이제 직접 달려 볼까요?',
  barrier: { text: '옆 차가 바짝 붙어 있어 휠체어가 운전석 문 옆으로 들어갈 수 없습니다.',
    detour: ['차를 넓은 곳으로 옮겨 타기', '직원이 차를 앞으로 빼 주어 넓은 자리에서 탔어요.'],
    help: ['옆 차 이동을 부탁하기', '옆 차 운전자가 웃으며 자리를 비켜 주었어요.'],
    record: ['개선 제안으로 기록하기', '문 옆 빗금 공간이 있는 자리를 그려 봅니다. 옮겨 타는 데 꼭 필요한 넓이예요.'] },
  card: { where: '렌트카 주차장', what: '문을 활짝 열 수 없는 좁은 주차 간격', need: '휠체어 폭만큼 비운 빗금 공간과 핸드컨트롤 차량 안내', who: '직접 운전하는 휠체어 이용자, 아이를 태우는 가족' },
  build() {
    const root = new THREE.Group();
    root.add(K.slab('asphalt', 60, 110, 0, 0, -36, 5), K.slab('grass', 400, 260, 0, -0.03, -60, 6));
    const line = paint(0xf2f0e6, 0.9);
    for (let i = -7; i <= 7; i++) if (i !== 0) root.add(K.box(0.1, 0.012, 5, line, CX - 1.2 + i * 2.4 + 0.15, 0.004, CZ));
    const colors = [0xe9e6dd, 0x46616e, 0x2f3437, 0x9aa3a5, 0x8b3b31, 0xd6cba8];
    [-6, -5, -4, -3, 1, 2, 4, 5].forEach((i, n) => root.add(K.at(handControlCar(colors[n % 6], false), CX + i * 2.4 - (i < 0 ? 0.9 : 0), 0, CZ + (n % 2) * 0.2, n % 3 ? 0 : Math.PI)));
    for (let i = -4; i <= 5; i++) if (Math.abs(i * 3) > 4) root.add(K.at(handControlCar(colors[(i + 9) % 6], false), i * 3, 0, -12 + (i % 2) * 0.2));
    const car = handControlCar(0xd8552f, true); car.position.set(CX, 0, CZ); root.add(car);
    const office = K.building(15, 4, 8, 0xefe9dc, { floors: 1, cols: 5 }); root.add(K.at(office, -13, 0, -52, 0.15));
    const s = textPanel(['렌트카 안내소', '핸드컨트롤 차량 상담'], { w: 6, h: 1.2, bg: '#2b6f77', size: 88 }); s.position.set(-12.4, 3.4, -47.7); s.rotation.y = 0.15; root.add(s);
    for (const [x, z] of [[-16, -20], [17, -24], [18, -44], [-20, -38], [10, -56], [-3, -60], [4, -62], [16, -60]]) root.add(K.at(K.palm(7.5), x, 0, z, x));
    root.add(K.at(K.stoneWall(44, 1), 6, 0, -58, Math.PI / 2), K.at(K.lamp(), 6.8, 0, -44), K.at(K.lamp(), -6.6, 0, -24, Math.PI));
    const h = K.hill(150, 45, 0x788a97); h.position.set(-70, -4, -240); root.add(h);
    const nb = handControlCar(0x9aa3a5, false); nb.position.set(CX - 2.1, 0, CZ + 0.15);
    const nbBarrier = K.group(nb), st = { nz: CZ + 0.15, cz: CZ };
    const hatch = K.group(); for (let i = 0; i < 9; i++) { const b = K.box(0.12, 0.013, 1.9, paint(0xf0b429, 0.8), CX - 1.72, 0.005, CZ - 2.1 + i * 0.52); b.rotation.y = 0.9; hatch.add(b); }
    hatch.add(K.box(0.1, 0.014, 5, paint(0x1d5f9e, 0.8), CX - 2.6, 0.005, CZ), K.at(K.sign(['휠체어 옮겨 타는 자리', '넓게 비워 주세요'], { w: 1.9, h: 0.7, y: 2.1, bg: '#1d5f9e', size: 88 }), CX - 1.7, 0, CZ - 4));
    const helper = K.at(K.person({ top: 0x2f5d7c }), -1.9, 0, -30, -0.6), help = K.group(helper);
    root.add(nbBarrier, hatch, help);
    const side = CX - 1.65, move = { t: -1, me: null }, ride = (me) => { move.me = me; move.t = 0; }; // 운전석으로 옮겨 앉고, 휠체어는 접어 뒷자리에 싣는다
    const part = (a, b) => Math.min(1, Math.max(0, (move.t - a) / (b - a))), SEAT = { x: 1.35, y: 0.06, z: -0.27, cx: 1.39, cy: 0.33, cz: 0.62 };
    const enter = (z) => [{ x: side - 0.1, z: z + 4.6 }, { x: side - 0.1, z: z + 0.42, call: ride, wait: 5.2 }];
    return { root, barrier: nbBarrier, fixed: hatch, help, wet: { puddles: [[-3.2, -8, 1.7, 2.3], [3.6, -17, 2.2, 2.6], [-2.4, -21, 1.4, 2], [4.8, -28, 1.7, 2], [-7, -30, 2.4, 2], [1.2, -24.5, 1, 1.2]] }, bounds: [-3, 3], endAfterCross: true, keepBarrier: true,
      paths: { detour: [{ x: 0.2, z: -26.8, call: () => { st.cz = CZ - 9; }, wait: 3 }, { x: -1.7, z: -30.2 }, { x: -1.7, z: -36.5 }, { x: side - 0.1, z: CZ - 6.6 }, { x: side - 0.1, z: CZ - 8.58, call: ride, wait: 5.2 }], help: [{ x: 0.2, z: -26.8, call: () => { st.nz = CZ - 16; }, wait: 3 }, ...enter(CZ)], record: enter(CZ) },
      update(dt, t) { if (move.t >= 0) { move.t += dt; move.me.userData.transfer(part(0.4, 1.9), part(1.9, 4.2), SEAT); car.userData.rear(part(1.7, 2.3) - part(4.2, 4.8)); car.userData.door(1 - part(4.2, 5)); } car.position.z += (st.cz - car.position.z) * Math.min(1, dt * 1.3); nb.position.z += (st.nz - nb.position.z) * Math.min(1, dt * 1.2); helper.userData.wave(t); } };
  },
};
