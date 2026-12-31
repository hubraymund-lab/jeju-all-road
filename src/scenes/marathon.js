import * as THREE from 'three';
import * as K from '../world/props.js';
import { course } from '../world/course.js';
import { paint, surface } from '../world/materials.js';

export default {
  id: 'marathon', title: '배리어프리 마라톤', place: '김녕 구좌체육관에서 동부 해안도로로',
  intro: '김녕 구좌체육관이에요! 걷는 사람, 구르는 사람, 줄을 함께 잡은 사람이 모두 같은 출발선에 섭니다.',
  after: '바닷바람이 불어와요. 앞에 보이는 주황색 문이 출발선입니다!',
  barrier: { text: '출발선으로 가는 문에 자동차를 막는 말뚝이 촘촘히 서 있어요. 사이가 좁아 휠체어 바퀴가 걸립니다.',
    detour: ['주차장 쪽 넓은 길로 돌아가기', '주차장 옆 넓은 길을 지나왔어요. 길을 묻던 유아차도 함께 왔습니다.'],
    help: ['자원봉사자에게 도움 요청하기', '"잠깐만요!" 자원봉사자가 가운데 말뚝을 쏙 뽑아 길을 열어 주었어요.'],
    record: ['개선 제안으로 기록하기', '말뚝 사이가 1.5m로 넓어지고 노란 길이 출발선까지 이어진 모습을 그려 봅니다.'] },
  card: { where: '체육공원에서 달리기 코스로 나가는 문', what: '촘촘하게 선 자동차 막는 말뚝', need: '말뚝 사이 1.5m 넓히기, 턱 없는 바닥, 출발선까지 이어지는 점자블록', who: '휠체어 러너, 유아차, 시각장애 러너와 가이드' },
  build() {
    const c = course(), root = c.root, steel = paint(0xc7ccca, 0.35, { metalness: 0.55 }), band = paint(0xe8762c, 0.6), post = (x) => K.group(K.at(K.group(K.cyl(0.09, 0.1, 0.85, steel, 0, 0.42, 0, 20), K.mesh(new THREE.SphereGeometry(0.09, 18, 10), steel, 0, 0.85, 0), K.cyl(0.103, 0.103, 0.11, band, 0, 0.66, 0, 20), K.cyl(0.17, 0.18, 0.03, paint(0x55595b, 0.7), 0, 0.02, 0, 20)), x, 0, -30));
    const row = [-3, -2.2, -1.4, -0.6, 0.2, 1, 1.8, 2.6, 3.4].map((x) => post(x - 0.2)), pulled = row.slice(3, 5), barrier = K.group(...row, K.box(7.2, 0.06, 0.34, surface('paving', 3, 0.2), 0, 0.02, -30));
    const fixed = K.group(...[-2.7, -0.95, 0.95, 2.7].map(post), K.slab('mat', 1.7, 9, 0, 0.018, -34, 1.7), K.at(K.tactileLine(0, -27.4, -41, { start: true, end: true }), -1.45 + 0.02, 0.0, 0), K.at(K.sign(['출발선으로 가는 넓은 길', '말뚝 사이 1.5m'], { bg: '#2b7f88', w: 1.5, h: 0.6, y: 1.5 }), -3.2, 0, -31.4));
    const vol = K.at(K.person({ top: 0xe8762c, height: 1.7, style: 'crop', wear: 'shirt', hat: 'cap', pack: null }), 1.35, 0, -31.1, 0.4), help = K.group(vol), gulls = K.gulls(9, -14, -36); let lift = -1; root.add(barrier, fixed, help, gulls);
    const people = K.walkers([[-2.5, -9, -1], [2.7, -20, 1], [-2.9, -24, 1, 0.8, { baby: 0x2b7f88 }], [2.4, -2, -1]]); root.add(people); let st = null;
    const through = [{ x: 0, z: -29, wait: 0.1 }, { x: 0, z: -36 }];
    return { root, barrier, fixed, help, wet: { puddles: [[-2.4, -7, 1.2, 2], [2.5, -15, 1.2, 2.1], [-1.8, -21, 1, 1.6]] }, openSea: true, endZ: -1e4, rough: (z) => (z > -26 ? 0.3 : 0.15), seams: [[2, -40, 2.4]], shopStaff: c.staff, race: c.act,
      paths: { detour: [{ x: 3, z: -24.6 }, { x: 8.7, z: -27 }, { x: 8.7, z: -33 }, { x: 3, z: -36.6 }, { x: 0.4, z: -38.5 }], help: [{ x: -0.2, z: -27.6, wait: 1.9, call: () => { lift = 0; } }, { x: -0.2, z: -32 }, { x: 0, z: -36.5 }], record: through },
      onHelp() { barrier.visible = true; }, onCross(k) { if (k === 'record') { barrier.visible = false; fixed.visible = true; } }, onRecord: undefined,
      setFixed() {}, camSide: () => (lift >= 0 && lift < 1.9 ? 0.5 : 0),
      update(dt, t, p, options) {
        const d = c.act.d ?? -Math.max(0, p.z + 46); c.act.update(dt, t, d, options.calm); if (d < 25) { people.userData.update(dt, t, p); gulls.userData.update(dt, t, p); c.staff.userData.look(p, dt); }
        if (lift >= 0 && lift < 4) { lift += dt; const u = Math.min(1, lift / 1.2); pulled.forEach((q, i) => { q.position.y = Math.min(0.55, u * 0.8); if (lift > 1) { const k = Math.min(1, (lift - 1) / 0.7); q.position.x = k * (1.7 + i * 0.35 + (i ? 0 : 0.8)); q.position.z = k * -0.9; q.position.y = 0.55 * (1 - k); } }); vol.userData.pushing(); if (lift > 1.8) vol.userData.idle(t); } else vol.userData.wave(t); vol.userData.look(p, dt); st = t;
      } };
  },
};
