import { atCenter } from '../world/terminal.js';
import * as THREE from 'three';
import * as K from '../world/props.js';
import { paint, textPanel } from '../world/materials.js';
import { liftVan } from '../world/vehicles.js';

const LANE = 3.7, STOP = -36;
export default {
  id: 'calltaxi', title: '장애인 콜택시', place: '감귤밭이 있는 마을 길',
  intro: '버스가 닿지 않는 마을 길. 장애인 콜택시를 부르고, 만나기로 한 곳으로 갑니다.',
  after: '리프트가 천천히 올라가고, 휠체어를 단단히 고정했습니다.',
  barrier: { text: '차가 언제 올지 알 수 없습니다. 햇볕을 피할 곳도, 도착을 알려 주는 안내도 없어요.',
    detour: ['그늘이 있는 나무 아래에서 기다리기', '감귤나무 그늘에서 숨을 돌리니 콜택시가 도착했어요.'],
    help: ['마을 주민에게 위치 설명 부탁하기', '주민이 큰길 이름을 알려 준 덕분에 기사님이 바로 찾아왔어요.'],
    record: ['개선 제안으로 기록하기', '지붕과 도착 알림이 있는 쉼터를 그려 봅니다. 기다림이 예측할 수 있는 시간이 됩니다.'] },
  card: { where: '콜택시를 만나는 마을 길', what: '알 수 없는 대기 시간과 그늘 없는 기다림', need: '도착 예정 알림과 지붕이 있는 대기 쉼터', who: '콜택시 이용자, 버스를 기다리는 주민' },
  build() {
    const root = new THREE.Group();
    root.add(K.slab('paving', 6.6, 100, -1.4, 0, -34, 2.4), K.slab('asphalt', 6.4, 170, 5.1, -0.0, -40, 5), K.slab('grass', 300, 260, -154.6, -0.02, -60, 6), K.slab('grass', 300, 260, 158.2, -0.02, -60, 6));
    root.add(K.at(K.stoneWall(70, 1), -5.1, 0, -30), K.at(K.stoneWall(7, 1.1), 9, 0, 2.5), K.at(K.stoneWall(56, 1.1), 9, 0, -46), K.at(K.jeongnang(2.7), 9, 0, -16.5), K.silverGrass([...K.alongWall(-5.9, 0, -66, 30), ...K.alongWall(9.9, 4, -13, 8), ...K.alongWall(9.9, -20, -72, 26)]));
    for (let i = 0; i < 16; i++) { root.add(K.at(K.tangerineTree(1.15 + (i % 3) * 0.12), -7.4 - (i % 3) * 3, 0, 4 - i * 4.3, i)); if (i % 2) root.add(K.at(K.tangerineTree(1.2), 11.5 + (i % 3) * 2, 0, 2 - i * 4.6, i)); }
    for (const [x, z, c] of [[20, -34, 0xd9d3c6], [22, -58, 0xe7ddcb]]) { const b = K.building(9, 3.2, 7, c, { floors: 1, cols: 3 }); const roof = K.mesh(new THREE.ConeGeometry(7.2, 2, 4), paint(x < 0 ? 0xc8683d : 0x3f6f86, 0.8), 0, 4.3, 0); roof.rotation.y = Math.PI / 4; b.add(roof); root.add(K.at(b, x, 0, z, 0.2)); }
    root.add(K.at(K.tangerineTree(1.9), -3.9, 0, -30.2), K.at(K.lamp(5), -4.4, 0, -40, Math.PI));
    root.add(K.at(K.choga(), 17.5, 0, -17.5, -Math.PI / 2 + 0.25), K.at(K.choga(6.4), -19, 0, -40, 0.9));
    const shop = atCenter('제주 보조기기센터', 'at', 0x2b6f77); root.add(K.at(shop, 9.2, 0, -8, -Math.PI / 2), K.slab('paving', 2.4, 8, 8.4, 0.005, -8, 2.4));
    const h = K.hill(140, 42, 0x768a99); h.position.set(60, -4, -230); root.add(h);
    const van = liftVan(); van.position.set(LANE, 0, 60); root.add(van); van.userData.set(0); van.userData.open(0);
    const st = { tz: 60, v: 0, open: 0 };
    const q = textPanel(['도착 시간', '알 수 없음'], { w: 1.3, h: 0.7, bg: '#6d6a62' }); q.position.set(0, 1.9, 0.04);
    const barrier = K.group(K.at(K.group(K.cyl(0.04, 0.04, 2.2, paint(0x7f8a8d), 0, 1.1, 0), q), -0.2, 0, -32.6));
    const eta = textPanel(['콜택시 3분 뒤 도착', '기다려 주셔서 고맙습니다'], { w: 2.2, h: 0.62, bg: '#12262b', fg: '#ffd27a', size: 80 }); eta.position.set(-1.2, 2.25, -32.55); const here = textPanel(['콜택시가 도착했습니다', '리프트를 내리고 있어요'], { w: 2.2, h: 0.62, bg: '#1d5f4a', fg: '#fff', size: 80 }); here.position.copy(eta.position); here.visible = false;
    const fixed = K.group(K.box(3.6, 0.1, 2.2, paint(0x2f5d6b, 0.5), -1.3, 2.75, -33.4), K.box(3.4, 1.7, 0.05, paint(0xa9ccd3, 0.08, { transparent: true, opacity: 0.3 }), -1.3, 1.3, -34.4), here, ...[[-3, -34.4], [0.4, -34.4], [-3, -32.4], [0.4, -32.4]].map(([x, z]) => K.cyl(0.045, 0.045, 2.75, paint(0x7f8a8d, 0.4, { metalness: 0.5 }), x, 1.37, z)), eta, K.at(K.bench(), -2, 0, -34));
    const helper = K.at(K.person({ top: 0x5b7a55, hat: true }), 2.05, 0, -30.8, 2.2), help = K.group(helper);
    const driver = K.at(K.person({ top: 0x2b6f77 }), LANE - 1.6, 0, STOP + 3.3, -0.9); driver.visible = driver.userData.shown = false; const people = K.walkers([[-2.5, -8, -1], [-2.7, -50, 1, 0.55, { elder: true, cane: true, hat: true }], [-2.2, -62, 1]]); root.add(driver, barrier, fixed, help, people);
    const back = STOP + van.userData.back, lift = (k, y) => van.userData.set(Math.max(0, y - 0.05));
    const go = () => { st.tz = STOP; };
    const board = (x, z, wait) => [{ x, z, call: go, wait }, { x: LANE, z: back + 4, call: () => { driver.visible = true; }, wait: 0.5 }, { x: LANE, z: back + 0.75, y: 0.08, wait: 0.5 }, { x: LANE, z: back + 0.75, y: van.userData.floor + 0.03, during: lift, wait: 0.3 }, { x: LANE, z: STOP + 0.75, wait: 1.2, call: () => van.userData.belts(true) }];
    return { root, shopStaff: shop.userData.staff, barrier, fixed, help, wet: { puddles: [[3.9, -11, 1.3, 2.8], [-2.9, -14, 1.1, 2], [0.5, -20, 1, 1.7], [5.8, -21, 1.4, 3], [3.8, -38, 1.3, 2.6], [-2.4, -44, 1.2, 2.2], [4.6, -52, 1.4, 3]] }, bounds: [-3, 1.4], endAfterCross: true, paths: { detour: board(-2.5, -29.6, 5.2), help: board(0.9, -29.4, 5.2), record: board(-0.6, -31.2, 5.2) },
      setFixed(on) { st.tz = on ? STOP : 60; van.position.z = st.tz; st.v = 0; st.open = on ? 1 : 0; van.userData.open(st.open); van.userData.set(0); driver.visible = driver.userData.shown = on; },
      update(dt, t, p) { const dz = st.tz - van.position.z, v = Math.sign(dz) * Math.min(Math.abs(dz) * 1.2, 26); st.v += (v - st.v) * Math.min(1, dt * 3); van.position.z += st.v * dt; if (Math.abs(dz) < 0.03) van.position.z = st.tz; van.userData.roll(-st.v * dt); people.userData.update(dt, t, p); driver.userData.idle(t); driver.userData.look(p, dt); const stop = st.tz === STOP && Math.abs(dz) < 0.25; if (stop && st.open < 1) { st.open = Math.min(1, st.open + dt * 0.75); van.userData.open(st.open); } eta.visible = !stop; here.visible = stop; helper.userData.wave(t); } };
  },
};
