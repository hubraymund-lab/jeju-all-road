import * as THREE from 'three';
import * as K from '../world/props.js';
import { paint, textPanel } from '../world/materials.js';
import { handControlCar, rampVan } from '../world/vehicles.js';
import { sfx } from '../sfx.js';

// 차 자리와 경사로가 놓일 자리. 경사로 1.75m + 휠체어가 돌아설 1.2m가 비어야 한다.
const CZ = -33, CX = 3.25;
export default {
  id: 'rental', title: '렌트카', place: '렌트카 주차장',
  intro: '휠체어에 앉은 채 타는 차를 예약했어요. 옆문에서 경사로가 나오는 저 하얀 차입니다. 동행 매니저가 운전을 맡아요.',
  after: '바퀴를 잠그고, 네 귀퉁이를 묶고, 벨트까지 맸습니다. 이제 제주시내로 나가 볼까요?',
  barrier: { text: '옆 차가 바짝 붙어 있어 경사로를 펼 자리가 없습니다.',
    detour: ['차를 넓은 곳으로 옮겨 타기', '매니저가 차를 앞으로 빼 주어 넓은 자리에서 경사로를 폈어요.'],
    help: ['옆 차 이동을 부탁하기', '옆 차 운전자가 웃으며 자리를 비켜 주었어요.'],
    record: ['개선 제안으로 기록하기', '경사로를 펴고 돌아설 만큼 비워 둔 빗금 자리를 그려 봅니다.'] },
  card: { where: '렌트카 주차장', what: '옆문 경사로를 펼 수 없는 좁은 주차 간격', need: '경사로와 휠체어가 돌아설 넓이를 비운 빗금 자리와 휠체어 승차 차량 안내', who: '휠체어째 타는 여행자, 유아차 가족, 짐이 많은 사람' },
  build() {
    const root = new THREE.Group();
    root.add(K.slab('asphalt', 60, 110, 0, 0, -36, 5), K.slab('grass', 400, 260, 0, -0.03, -60, 6));
    const line = paint(0xf2f0e6, 0.9);
    for (let i = -7; i <= 7; i++) if (i !== 0 && i !== -1) root.add(K.box(0.1, 0.012, 5, line, CX - 1.05 + i * 2.4, 0.004, CZ));
    const colors = [0xe9e6dd, 0x46616e, 0x2f3437, 0x9aa3a5, 0x8b3b31, 0xd6cba8];
    [-6, -5, -4, -3, 1, 2, 4, 5].forEach((i, n) => root.add(K.at(handControlCar(colors[n % 6], false), CX + i * 2.4 + (i > 0 ? 0.25 : -0.6), 0, CZ + (n % 2) * 0.2, n % 3 ? 0 : Math.PI)));
    for (let i = -4; i <= 5; i++) if (Math.abs(i * 3) > 4) root.add(K.at(handControlCar(colors[(i + 9) % 6], false), i * 3, 0, -12 + (i % 2) * 0.2));
    const van = rampVan(), V = van.userData; van.position.set(CX, 0, CZ); root.add(van);
    const office = K.building(15, 4, 8, 0xefe9dc, { floors: 1, cols: 5 }); root.add(K.at(office, -13, 0, -52, 0.15));
    const s = textPanel(['렌트카 안내소', '휠체어 승차 차량 · 핸드컨트롤 상담'], { w: 6, h: 1.2, bg: '#2b6f77', size: 72 }); s.position.set(-12.4, 3.4, -47.7); s.rotation.y = 0.15; root.add(s);
    for (const [x, z] of [[-16, -20], [17, -24], [18, -44], [-20, -38], [10, -56], [-3, -60], [4, -62], [16, -60]]) root.add(K.at(K.palm(7.5), x, 0, z, x));
    root.add(K.at(K.stoneWall(44, 1), 6, 0, -58, Math.PI / 2), K.at(K.lamp(), 7.4, 0, -44), K.at(K.lamp(), -6.6, 0, -24, Math.PI));
    const h = K.hill(150, 45, 0x788a97); h.position.set(-70, -4, -240); root.add(h);
    const nb = handControlCar(0x9aa3a5, false); nb.position.set(CX - 2.3, 0, CZ + 0.15);
    const nbBarrier = K.group(nb), st = { nz: CZ + 0.15, cz: CZ };
    // 이어진 모습: 경사로 자리만큼 비운 노란 빗금과 표지
    const yellow = paint(0xf0b429, 0.8), blue = paint(0x1d5f9e, 0.8), hatch = K.group(), hx = CX - 2.35;
    for (let i = 0; i < 9; i++) { const b = K.box(0.12, 0.013, 2.5, yellow, hx, 0.005, CZ - 2.1 + i * 0.52); b.rotation.y = 1.05; hatch.add(b); }
    for (const x of [-1.2, 1.2]) hatch.add(K.box(0.1, 0.014, 5.2, blue, hx + x, 0.005, CZ)); for (const z of [-2.6, 2.6]) hatch.add(K.box(2.5, 0.014, 0.1, blue, hx, 0.005, CZ + z));
    hatch.add(K.at(K.sign(['경사로 펴는 자리', '넓게 비워 주세요'], { w: 1.9, h: 0.7, y: 2.1, bg: '#1d5f9e', size: 88 }), hx, 0, CZ - 4));
    const helper = K.at(K.person({ top: 0x2f5d7c, wear: 'jacket', long: true }), -1.7, 0, -37.6, 0.25), help = K.group(helper), crew = K.accessManager(), M = crew.userData; crew.position.set(CX - 2.6, 0, CZ + 4.2); crew.rotation.y = -0.5; M.with = true; // 타는 일을 함께하는 사람이라 비켜서지 않는다
    root.add(nbBarrier, hatch, help, crew);

    // ── 타는 순서 ── zD: 옆문 가운데, slope: 경사로 위 높이
    const zD = () => van.position.z + V.doorZ, foot = CX + V.foot, sill = CX + V.side, slope = (x) => V.floor * Math.min(1, Math.max(0, (x - foot) / (sill - foot))), under = () => slope(crew.position.x);
    const at = { s: 'wait', t: 0, me: null, door: 0, ramp: 0, guard: 0, way: [] }, go = (n, way = []) => { at.s = n; at.t = 0; at.way = way; }, k01 = (a, b) => Math.min(1, Math.max(0, (at.t - a) / (b - a)));
    const ready = (me) => { at.me = me; go('walk', [[sill - 0.55, zD() + 1.1]]); };
    const tie = (me) => { at.me = me; go('turn'); };
    const board = (x0, z0) => [{ x: x0, z: z0 }, { x: -1.7, z: () => zD() }, { x: -1.25, z: () => zD(), yaw: -Math.PI / 2, call: ready, wait: 0.3, until: () => at.s === 'push' }, { x: foot + 0.05, z: () => zD(), y: 0, v: 0.8 }, { x: sill + 0.1, z: () => zD(), y: V.floor, v: 0.8 }, { x: CX + V.seat[0], z: () => van.position.z + V.seat[1], y: V.floor, v: 0.7, yaw: 0, call: tie, wait: 0.3, until: () => at.s === 'done' && at.t > 0.6 }];
    const path = (x0, z0) => board(x0, z0).map((p) => (typeof p.z === 'function' ? { ...p, get z() { return board.z(p); } } : p)); board.z = (p) => p.z();
    const STEP = {
      wait(dt, t, pos) { M.greet(t, pos.distanceTo(crew.position) < 9); M.look(pos, dt); },
      walk(dt) { if (M.route(at.way, dt, 1.7)) go('door'); },
      door(dt) { M.face(Math.PI / 2, dt); M.hands(k01(0, 0.3), 0.95, 0.3); at.door = k01(0.2, 1.3); if (at.t > 1.4) go('side', [[foot - 0.42, zD() + 0.72], [foot - 0.36, zD()]]); },
      side(dt) { if (M.route(at.way, dt, 1.9)) go('pull'); },
      // 손잡이를 잡고 뒷걸음으로 경사로를 꺼낸 뒤 바닥에 내려놓는다
      pull(dt) { M.face(Math.PI / 2, dt); at.ramp = k01(0.35, 1.9); const u = Math.min(1, at.ramp / 0.7), down = Math.max(0, (at.ramp - 0.68) / 0.32); crew.position.x = Math.min(foot - 0.36, sill - 0.5 - u * 1.62); M.hands(1, 0.38 - down * 0.32, 0.38); if (at.ramp >= 1 && !at.click) { at.click = true; sfx('drum'); } at.guard = k01(1.95, 2.5); if (at.t > 2.6) { M.hands(0); go('behind', [[foot - 0.5, zD() + 1.15], [-2.25, zD() + 1.1], [-2.25, zD()]]); } },
      behind(dt) { if (M.route(at.way, dt, 2)) { M.grab(at.me); at.me.userData.pushed(true); go('push'); } },
      push(dt, t) { M.stoop = Math.min(1, Math.max(0, (crew.position.x - (sill - 0.75)) / 0.5)); M.update(dt, t, at.me, under); },
      // 차 안: 앞을 보고 돌아선 뒤 바퀴를 잠그고, 네 귀퉁이와 벨트를 맨다
      turn(dt, t) { M.stoop = 1; M.update(dt, t, at.me, under); if (at.t > 1.3) { sfx('drum'); go('strap'); } },
      strap(dt) { const n = Math.floor(at.t / 0.62), z = van.position.z + V.seat[1]; if (n !== at.n && n < 6) { at.n = n; sfx('ok'); } V.strap(Math.min(4, n)); V.belt(n >= 5 ? 1 : 0); const [x, dz, yaw] = [[-0.3, 1.02, 2.9], [0.32, 1.02, -2.9], [-0.62, 0.35, 2.1], [-0.62, 0.35, 2.1], [-0.62, 0.2, 1.7]][Math.min(4, n)]; crew.position.x += (CX + V.seat[0] + x - crew.position.x) * Math.min(1, dt * 5); crew.position.z += (z + dz - crew.position.z) * Math.min(1, dt * 5); crew.position.y = V.floor; M.face(yaw, dt); M.stoop = 0; M.hands(1, n < 4 ? 0.28 : 0.72, 0.36, 1); if (at.t > 3.6) { M.hands(0); at.me.userData.pushed(false); go('out', [[sill - 0.3, zD()], [foot - 0.35, zD()]]); } },
      out(dt) { if (M.route(at.way, dt, 1.7, under)) go('stow'); },
      stow(dt) { M.face(Math.PI / 2, dt); at.guard = 1 - k01(0, 0.35); at.ramp = 1 - k01(0.3, 1.5); const u = Math.min(1, at.ramp / 0.7); crew.position.x = Math.max(crew.position.x, sill - 0.5 - u * 1.62 + 0.02); M.hands(1, 0.38 - Math.max(0, (at.ramp - 0.68) / 0.32) * 0.32, 0.38); if (at.t > 1.55) { M.hands(0); go('shut', [[sill - 0.5, zD() + 1.0]]); } },
      shut(dt) { if (at.way.length) { M.route(at.way, dt, 1.7); at.t = 0; return; } M.face(Math.PI / 2, dt); M.hands(1 - k01(0.9, 1.2), 0.95, 0.3); at.door = 1 - k01(0.1, 0.9); if (at.t > 1.2) { sfx('drum'); go('done'); } },
      done(dt, t) { M.greet(t, true); },
    };
    return { root, barrier: nbBarrier, fixed: hatch, help, wet: { puddles: [[-3.2, -8, 1.7, 2.3], [3.6, -17, 2.2, 2.6], [-2.4, -21, 1.4, 2], [4.8, -28, 1.7, 2], [-7, -30, 2.4, 2], [1.2, -24.5, 1, 1.2]] }, bounds: [-3, 3], endAfterCross: true, keepBarrier: true, ride: true, board: at,
      paths: { detour: [{ x: 0.2, z: -26.8, call: () => { st.cz = CZ - 9; }, wait: 2.6 }, ...path(-1.6, -35)], help: [{ x: 0.2, z: -26.8, call: () => { st.nz = CZ - 18; }, wait: 2.4 }, ...path(-1.4, -30.4)], record: [{ x: -0.9, z: -27.6 }, ...path(-1.4, -30.4)] }, // 직원 앞을 돌아간다
      // 경사로에서는 비스듬히, 차 안에서는 열린 문밖에서 들여다본다
      camSide: () => ({ turn: -1.28, strap: -1.28, out: -1.12, stow: -0.98, shut: -0.8, done: -0.7 }[at.s] ?? (['walk', 'door', 'side', 'pull', 'behind', 'push'].includes(at.s) ? 0.42 : 0)), camMax: 1.75,
      setFixed(on) { at.door = at.ramp = at.guard = on ? 1 : 0; crew.position.set(CX - 2.3, 0, CZ + 2.9); },
      update(dt, t, pos) {
        at.t += dt; (STEP[at.s] || STEP.wait)(dt, t, pos); V.door(at.door); V.ramp(at.ramp); V.guard(at.guard);
        van.position.z += (st.cz - van.position.z) * Math.min(1, dt * 1.5); V.roll((st.cz - van.position.z) * -dt * 1.5); nb.position.z += (st.nz - nb.position.z) * Math.min(1, dt * 1.2); helper.userData.wave(t);
      } };
  },
};
