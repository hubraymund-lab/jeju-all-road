import * as THREE from 'three';
import * as K from '../world/props.js';
import { course } from '../world/course.js';
import { paint, surface } from '../world/materials.js';
import { sfx } from '../sfx.js';
import { accessManager } from '../world/booths.js';

export default {
  id: 'marathon', title: '배리어프리 마라톤', place: '김녕 구좌체육관에서 동부 해안도로로',
  intro: '김녕 구좌체육관이에요! 걷는 사람, 구르는 사람, 줄을 함께 잡은 사람이 모두 같은 출발선에 섭니다.',
  after: '바닷바람이 불어와요. 앞에 보이는 주황색 문이 출발선입니다!',
  barrier: { text: '출발선으로 가는 문에 자동차를 막는 말뚝이 촘촘히 서 있어요. 사이가 좁아 휠체어 바퀴가 걸립니다.',
    detour: ['주차장 쪽 넓은 길로 돌아가기', '주차장 옆 넓은 길을 지나왔어요. 길을 묻던 유아차도 함께 왔습니다.'],
    help: ['자원봉사자에게 도움 요청하기', '"잠깐만요!" 자원봉사자가 가운데 말뚝 두 개를 차례로 뽑아 옆에 눕혔어요. 넓어진 길로 지나갑니다.'],
    record: ['개선 제안으로 기록하기', '말뚝 사이가 1.5m로 넓어지고 노란 길이 출발선까지 이어진 모습을 그려 봅니다.'] },
  card: { where: '체육공원에서 달리기 코스로 나가는 문', what: '촘촘하게 선 자동차 막는 말뚝', need: '말뚝 사이 1.5m 넓히기, 턱 없는 바닥, 출발선까지 이어지는 점자블록', who: '휠체어 러너, 유아차, 시각장애 러너와 가이드' },
  build() {
    const c = course(), root = c.root, steel = paint(0xc7ccca, 0.35, { metalness: 0.55 }), band = paint(0xe8762c, 0.6), post = (x) => K.at(K.group(K.cyl(0.09, 0.1, 0.85, steel, 0, 0.42, 0, 20), K.mesh(new THREE.SphereGeometry(0.09, 18, 10), steel, 0, 0.85, 0), K.cyl(0.103, 0.103, 0.11, band, 0, 0.66, 0, 20)), x, 0, -30), foot = (x) => K.group(K.cyl(0.17, 0.18, 0.03, paint(0x55595b, 0.7), x, 0.02, -30, 20), K.cyl(0.1, 0.1, 0.008, paint(0x0d0f10, 1), x, 0.033, -30, 20));
    const row = [-3, -2.2, -1.4, -0.6, 0.2, 1, 1.8, 2.6, 3.4].map((x) => post(x - 0.2)), pulled = row.slice(3, 5).reverse(), barrier = K.group(...row, ...row.map((q) => foot(q.position.x)), K.box(7.2, 0.06, 0.34, surface('paving', 3, 0.2), 0, 0.02, -30));
    const fixed = K.group(...[-2.7, -0.95, 0.95, 2.7].flatMap((x) => [post(x), foot(x)]), K.slab('mat', 1.7, 9, 0, 0.018, -34, 1.7), K.at(K.tactileLine(0, -27.4, -41, { start: true, end: true }), -1.45 + 0.02, 0.0, 0), K.at(K.sign(['출발선으로 가는 넓은 길', '말뚝 사이 1.5m'], { bg: '#2b7f88', w: 1.5, h: 0.6, y: 1.5 }), -3.2, 0, -31.4));
    const vol = K.at(accessManager({ tag: ['자원', '봉사'], top: 0x2b7f88, height: 1.7, face: 'face-m1', hairdo: 'crop' }), 1.1, 0, -30.9, 0), help = K.group(vol), gulls = K.gulls(9, -14, -36); pulled.forEach((q) => q.add(K.cyl(0.075, 0.075, 0.3, paint(0x8b9091, 0.5, { metalness: 0.4 }), 0, -0.15, 0, 18))); root.add(barrier, fixed, help, gulls);
    const people = K.walkers([[-2.5, -9, -1], [2.7, -20, 1], [-2.9, -24, 1, 0.8, { baby: 0x2b7f88 }], [2.4, -2, -1]]); root.add(people); let job = null; const seen = { userData: { grip: {} } };
    // 봉사자가 말뚝을 뽑는 차례: 다가가기 → 두 손으로 잡기 → 끙 하고 뽑기 → 들고 옆으로 → 눕히기. 말뚝은 늘 손을 따라간다
    const U = vol.userData, legs = U.kit.legs, REACH = 0.42, ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
    const carry = (dt, speed) => { const done = U.route(job.way, dt, speed), h = U.kit.hips.position.y, keep = legs.map(({ hip, knee }) => [hip.rotation.x, knee.rotation.x]); U.hands(1, 1.02, REACH); U.kit.hips.position.y = h; legs.forEach((l, i) => { l.hip.rotation.x = keep[i][0]; l.knee.rotation.x = keep[i][1]; }); return done; };
    const hold = (q, y, tilt = 0) => { const a = vol.rotation.y; q.position.set(vol.position.x + Math.sin(a) * REACH, y, vol.position.z + Math.cos(a) * REACH); q.rotation.set(0, 0, tilt); };
    const help_ = (dt, t) => {
      const q = pulled[job.n], next = (step) => { job.step = step; job.t = 0; }; job.t += dt;
      if (job.step === 'go') { if (U.route(job.way, dt, 1.7)) next('grip'); }
      else if (job.step === 'grip') { U.face(0, dt); U.hands(ease(job.t / 0.5), 0.62, REACH); if (job.t > 0.75) { next('pull'); sfx('drum'); } }
      else if (job.step === 'pull') { const u = ease((job.t - 0.45) / 0.8), shake = job.t < 0.5 ? Math.sin(job.t * 42) * 0.012 : 0; U.hands(1, 0.62 + u * 0.4, REACH); q.position.y = u * 0.4; q.position.x = q.userData.x0 + shake; if (job.t > 1.35) { sfx('ok'); job.way = [[1.5, -31.3], [2.15, -31.7 - job.n * 0.42]]; next('carry'); } }
      else if (job.step === 'carry') { if (carry(dt, 1.35)) next('lay'); hold(q, 0.4); }
      else if (job.step === 'lay') { U.face(Math.PI / 2, dt); const u = ease(job.t / 0.75); U.hands(job.t < 0.85 ? 1 : 1 - ease((job.t - 0.85) / 0.3), 1.02 - u * 0.8, REACH); hold(q, 0.4 - u * 0.29, -u * Math.PI / 2); if (job.t > 1.15) { job.n++; if (job.n < 2) { job.way = [[1.3, -31.1], [pulled[1].position.x, -30.46]]; next('go'); } else { job.way = [[1.75, -31.0]]; next('back'); } } }
      else if (U.route(job.way, dt, 1.4)) { job.n = 3; vol.userData.stand(vol.position.x, 0, vol.position.z, vol.rotation.y, true); }
    };
    pulled.forEach((q) => { q.userData.x0 = q.position.x; });
    const through = [{ x: 0, z: -29, wait: 0.1 }, { x: 0, z: -36 }];
    return { root, barrier, fixed, help, wet: { puddles: [[-2.4, -7, 1.2, 2], [2.5, -15, 1.2, 2.1], [-1.8, -21, 1, 1.6]] }, openSea: true, endZ: -1e4, rough: (z) => (z > -26 ? 0.3 : 0.15), seams: [[2, -40, 2.4]], shopStaff: c.staff, race: c.act,
      get pulling() { return job ? job.n : -1; }, paths: { detour: [{ x: 3, z: -24.6 }, { x: 8.7, z: -27 }, { x: 8.7, z: -33 }, { x: 3, z: -36.6 }, { x: 0.4, z: -38.5 }], help: [{ x: -1.75, z: -27.5, wait: 0.2, yaw: 0, call: () => { job ??= { n: 0, step: 'go', t: 0, way: [[pulled[0].position.x, -30.46]] }; }, until: () => job.n > 1 }, { x: -0.5, z: -29 }, { x: -0.4, z: -32 }, { x: 0, z: -36.5 }], record: through },
      onHelp() { barrier.visible = true; }, onCross(k) { if (k === 'record') { barrier.visible = false; fixed.visible = true; } }, onRecord: undefined,
      setFixed() {}, shot(to, look, tall) { if (!job || job.n > 1) return false; const w = tall <= 1; to.set(w ? 2.1 : 1.3, w ? 1.95 : 2.15, w ? -25.9 : -25.2); look.set(w ? 0.25 : 0.35, w ? 0.72 : 0.5, -30.4); return true; }, camSide: () => 0,
      update(dt, t, p, options) {
        const d = c.act.d ?? -Math.max(0, p.z + 46); c.act.update(dt, t, d, options.calm); if (d < 25) { people.userData.update(dt, t, p); gulls.userData.update(dt, t, p); c.staff.userData.look(p, dt); }
        if (!job || job.n > 2) { seen.position = p; vol.userData.update(dt, t, seen); return; }
        help_(dt, t);
      } };
  },
};
