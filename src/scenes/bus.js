import * as THREE from 'three';
import * as K from '../world/props.js';
import { paint, surface } from '../world/materials.js';
import { lowFloorBus } from '../world/vehicles.js';

const NEAR = 3.62, FAR = 5.15, DOOR = -33, FLOOR = 0.19;
export default {
  id: 'bus', title: '저상버스', place: '돌담 옆 버스 정류장',
  intro: '돌담길 옆 정류장으로 저상버스가 들어옵니다. 가운데 문에서 경사판이 나오는 버스예요.',
  after: '경사판을 올라 휠체어 자리에 앉았습니다.',
  barrier: { text: '버스가 보도에서 멀리 떨어져 섰습니다. 경사판을 펴도 보도에 닿지 않아요.',
    detour: ['다음 버스를 기다리기', '먼저 온 버스를 보냈어요. 바다 냄새를 맡으며 다음 버스를 기다립니다.'],
    help: ['기사님께 가까이 대 달라고 하기', '손을 흔들자 버스가 천천히 다가와 경사판을 내려 주었어요.'],
    record: ['개선 제안으로 기록하기', '버스가 바짝 설 수 있게 비워 둔 정류장을 그려 봅니다.'] },
  card: { where: '버스 정류장 승차 지점', what: '버스와 보도 사이의 넓은 틈', need: '버스가 바짝 설 수 있는 정차 공간과 휠체어 승차 위치 표시', who: '휠체어 이용자, 어르신, 유아차와 함께 타는 가족' },
  build() {
    const root = new THREE.Group();
    root.add(K.slab('paving', 7.5, 90, -1.45, 0, -30, 2.4), K.slab('asphalt', 9, 170, 6.8, -0.15, -40, 5), K.slab('grass', 300, 260, -155.2, -0.02, -60, 6), K.slab('grass', 300, 260, 161.3, -0.02, -60, 6));
    root.add(K.box(0.2, 0.2, 90, paint(0xaaa79f, 0.95), 2.3, -0.08, -30));
    for (let z = 14; z > -110; z -= 6) root.add(K.box(0.14, 0.012, 3, paint(0xf0e6c0, 0.9), 7, -0.146, z));
    root.add(K.at(K.stoneWall(60, 1.15), -5.6, 0, -30), K.at(K.stoneWall(80, 1), 12, 0, -36));
    for (let i = 0; i < 15; i++) root.add(K.at(K.tangerineTree(1.05 + (i % 3) * 0.15), -8 - (i % 3) * 3.2, 0, 4 - i * 4.6, i));
    for (let i = 0; i < 8; i++) root.add(K.at(K.palm(7 + (i % 3)), 14.5 + (i % 2), 0, 2 - i * 11, i));
    root.add(K.silverGrass([...K.alongWall(-6.4, 6, -60, 34), ...K.alongWall(12.9, 2, -74, 30)]));
    const waiting = [K.at(K.person({ top: 0xb6503a, hat: true, elder: true, cane: true }), -3.1, 0, -31.6, 1.4), K.at(K.person({ pack: 0x3c5a86, wear: 'shirt' }), -3.3, 0, -36, 1.6), K.at(K.person({ height: 1.22, top: 0xe0a030 }), -2.75, 0, -36.5, 1.2)], people = K.walkers([[-3.7, -4, -1], [-1.9, -52, 1], [-2.2, -20, 1, 0.8, { baby: 0xd9542f }]]);
    // 정류장 지붕과 의자
    root.add(K.box(1.9, 0.1, 6, paint(0x2f5d6b, 0.5), -3.7, 2.7, -33), K.box(0.05, 1.9, 5.4, paint(0xa9ccd3, 0.08, { transparent: true, opacity: 0.32 }), -4.55, 1.4, -33));
    for (const z of [-30.2, -35.8]) root.add(K.cyl(0.05, 0.05, 2.7, paint(0x7f8a8d, 0.4, { metalness: 0.5 }), -4.55, 1.35, z));
    root.add(K.at(K.bench(), -4, 0, -34.4, Math.PI / 2), K.at(K.sign(['표선 방면', '저상버스 운행'], { bg: '#1d5f9e' }), -2.6, 0, -37.4), ...waiting, people);
    root.add(K.tactileLine(-1.2, 2, -19), K.tactileLine(-1.2, -22.9, -31.6, { end: true })); const h = K.hill(150, 44, 0x71879a); h.position.set(-120, -4, -230); root.add(h);
    const bus = lowFloorBus(); bus.position.set(FAR, -0.15, DOOR); root.add(bus);
    const gone = lowFloorBus(); gone.visible = false; root.add(gone); // 먼저 떠나 멀어지는 버스
    const st = { tx: FAR, tz: DOOR, vz: 0, ramp: 0, rampT: 0, near: false, door: 0, bell: 9 }; // near: 보도에 바짝 붙어 섰는지
    const cones = K.group(K.at(K.cone(), 2.85, -0.15, -29.4), K.at(K.cone(), 2.85, -0.15, -36.6));
    const barrier = K.group(cones, K.brokenTactile(-1.2, -19, -22.9));
    const mark = K.box(1.3, 0.012, 1.3, paint(0x1d5f9e, 0.8), 1.25, 0.004, DOOR), edge = K.box(0.22, 0.014, 7, paint(0xf0b429, 0.8), 2.05, 0.004, DOOR);
    const fixed = K.group(mark, edge, K.tactileLine(1.25, -31.4, -32.3, { start: true }), K.tactileLine(-1.2, -19, -22.9), K.at(K.sign('휠체어 타는 곳', { w: 1.5, h: 0.45, y: 2.2, bg: '#1d5f9e' }), 1.6, 0, -35.2));
    const help = K.group(); root.add(barrier, fixed, help);
    const board = [{ x: 0.3, z: -30.4 }, { x: 0.45, z: DOOR, call: () => { st.near = true; st.rampT = 0; st.tx = NEAR; }, wait: 3 }, { x: 0.6, z: DOOR, call: () => { st.rampT = 1; }, wait: 1.4 }, { x: 1.2, z: DOOR, y: 0 }, { x: 2.45, z: DOOR, y: FLOOR }, { x: 4.05, z: DOOR, wait: 1.4, call: () => { bus.userData.belts(true); st.bell = 0; st.in = true; } }];
    const next = [{ x: 0.2, z: -30.4, call: () => { st.near = true; st.rampT = 0; st.leave = 0.5; }, wait: 2.4 }, { x: 0.3, z: -31, call: () => { gone.position.copy(bus.position); gone.visible = true; bus.position.set(NEAR, -0.15, -11); st.tx = NEAR; st.tz = DOOR; st.vz = -9; st.soft = true; }, wait: 1, until: () => Math.abs(DOOR - bus.position.z) < 0.12 && Math.abs(st.vz) < 0.25 }, { ...board[1], say: '다음 버스는 보도에 바짝 붙어 섰어요. 경사판이 보도에 닿습니다.', wait: 1.2 }, ...board.slice(2)];
    // 자리에 앉으면 열린 문으로 들여다본다. 버스 지붕과 옆면이 화면을 가리지 않는다
    const seat = (to, look, tall) => { if (!st.in) return false; to.set(4.05 - 4.3 * tall, 1.75, DOOR + 0.5); look.set(4.05, 1.05, DOOR + (tall > 1 ? 0 : 0.8)); return true; };
    return { root, barrier, fixed, help, seat, wet: { puddles: [[0.7, -20.5, 1, 1.7], [-3.1, -9, 1, 1.8], [-3, -23, 0.9, 1.6], [5, -14, 1.3, 3], [8.6, -24, 1.6, 3.5], [5.2, -46, 1.5, 3]] }, camMax: 2.35, bounds: [-3, 1.2], endAfterCross: true, paths: { detour: next, help: board, record: board },
      setFixed(on) { bus.position.x = st.tx = on ? NEAR : FAR; st.near = on; st.ramp = st.rampT = st.door = on ? 1 : 0; },
      update(dt, t, p) {
        people.userData.update(dt, t, p); K.standing(waiting, t, dt, p);
        if (!st.near && p.z < -17) st.rampT = 1; // 멀리 선 버스가 경사판을 펴 보지만 보도에 닿지 않는다
        if (st.leave > 0 && (st.leave -= dt) <= 0) st.tz = -120;
        const parked = Math.abs(st.tz - bus.position.z) < 0.4 && !(st.leave > 0); st.door += Math.sign((parked ? 1 : 0) - st.door) * Math.min(Math.abs((parked ? 1 : 0) - st.door), dt * 1.4); bus.userData.door(st.door);
        st.bell += dt; bus.userData.bell(st.bell < 2.4 ? Math.abs(Math.sin(st.bell * 5)) : 0); bus.userData.roll(-st.vz * dt);
        if (gone.visible) { gone.position.z -= 22 * dt; gone.userData.roll(22 * dt); if (gone.position.z < -125) gone.visible = false; }
        const dz = st.tz - bus.position.z, dx = st.tx - bus.position.x;
        const v = Math.sign(dz) * Math.min(Math.abs(dz) * (st.soft ? 1 : 1.3), 24); st.vz += (v - st.vz) * Math.min(1, dt * (st.soft ? 4 : 2.2)); // soft: 지나치지 않고 부드럽게 선다
        bus.position.z = Math.abs(dz) < 0.02 && Math.abs(st.vz) < 0.2 ? st.tz : bus.position.z + st.vz * dt; bus.position.x += dx * Math.min(1, dt * 1.7);
        st.ramp += Math.sign(st.rampT - st.ramp) * Math.min(Math.abs(st.rampT - st.ramp), dt * 0.9); bus.userData.set(st.ramp, st.near ? FLOOR : 0.34);
      } };
  },
};
