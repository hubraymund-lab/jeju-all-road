import * as THREE from 'three';
import * as K from '../../world/props.js';
import { canopy, lowBoard, glassRail, noise, scope, shrubs, terrain, water } from '../../world/tourkit.js';
import { crags, pines } from '../../world/coast.js';
import { contact, paint, rand, surface, textPanel } from '../../world/materials.js';

// 성산일출봉: 바다에서 솟은 응회구. 실제 높이 180m, 분화구 지름 600m를 줄여 지었다. 정상 길은 계단이고 자연 그대로 지켜야 하는 곳이다.
const STEP = [0.15, 0.42], STAIR = -31.2, N = 58, CZ = -390, R = 135, H = 74, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const ring = (a, k, s) => { const u = (a / 6.2832 + 0.5) * k, n = noise(u, s, 1); return u > k - 1 ? n * (k - u) + noise(u - k, s, 1) * (u - k + 1) : n; }, peak = (n) => Math.max(0, 1 - Math.abs(n - 0.5) * 3.2);
const rim = (a) => H * (0.74 + 0.06 * Math.sin(a * 2 + 0.6)) + 21 * peak(ring(a, 46, 3)) + 9 * ring(a, 23, 8) + 5 * ring(a, 95, 5);
/** 정상으로 오르는 흙길의 가운데 x */
const trail = (z) => { const u = clamp((-54 - z) / 195, 0, 1); return 1.6 * Math.sin(2.85) + Math.sin(u * 15) * 15 * sm(0, 0.25, u); };
/** 땅 높이: 앞은 평평한 풀밭, 뒤로 갈수록 오르다가 왕관 모양 봉우리 */
export function land(x, z) {
  const dx = x * 0.92, dz = z - CZ, r = Math.hypot(dx, dz), a = Math.atan2(dx, dz), top = rim(a), groove = 1 + 0.42 * (ring(a, 58, 1 + r * 0.012) - 0.5) + 0.16 * (ring(a, 140, r * 0.03) - 0.5); let y = 0;
  if (r < R) y = 33 + (top - 33) * sm(R - 62, R, r) ** 1.25; else y = top * (1 - sm(R, R + 74 * groove, r)) ** 1.25;
  const hill = 7.5 * sm(-32, -78, z) * (1 - sm(70, 130, Math.abs(x + 8))) * (1 - sm(-150, -235, z) * 0.4), shore = -14 * sm(92 + 26 * noise(z * 0.03, 7, 2), 142 + 26 * noise(z * 0.03, 7, 2), Math.abs(x)) * sm(R + 6, R + 60, r) - 14 * sm(CZ - R - 40, CZ - R - 90, z);
  const rise = (0.42 + (STEP[0] / STEP[1]) * clamp(STAIR - z, 0, STEP[1] * N)) * sm(STAIR + 1, STAIR - 1.5, z), side = Math.max(0, Math.abs(x) - 2.2), spur = (rise - 0.32) * (1 - sm(1, 15, side)) * (1 - 0.3 * sm(-90, -170, z)), lump = z < -34 ? (noise(x * 0.09 + 20, z * 0.09, 3) - 0.5) * 2.6 * sm(-36, -62, z) * sm(1, 9, side) : 0;
  return Math.max(y + (r > R - 50 ? (noise(x * 0.12, z * 0.12 + 40, 2) - 0.5) * 3 * sm(4, 20, y) : 0), Math.max(hill, spur) + lump) + shore - 0.07;
}
export default {
  id: 'seongsan', title: '성산일출봉', place: '바다 위로 솟은 왕관 모양 봉우리', tease: '계단 앞에서 멈춘 길',
  intro: '성산일출봉이에요! 바다에서 솟아오른 커다란 왕관 같아요. 친구들과 함께 길을 올라가 봐요.',
  after: '낮은 전망 자리에서도 봉우리와 바다가 한눈에 들어와요. 친구들도 여기로 내려왔어요.',
  barrier: { text: '정상 가는 길은 모두 계단이에요. 오래 지켜야 할 자연이라 길을 함부로 바꿀 수도 없어요. 어떻게 함께 볼까요?',
    detour: ['왼쪽 바닷가 산책로로 가기', '풀밭을 따라 난 완만한 길로 왔어요. 옆에서 본 봉우리도 멋져요.'],
    help: ['접근성 매니저에게 도움 요청하기', '“함께 갈까요?” 매니저가 바닷가 산책로로 밀어 주며 봉우리 이야기를 들려줬어요.'],
    record: ['개선 제안으로 기록하기', '자연은 그대로 두고, 아래쪽에 모두가 만나는 낮은 전망 자리를 그려 봅니다.'] },
  card: { where: '성산일출봉 정상 길 아래', what: '끝까지 이어지는 계단, 높은 망원경', need: '완만한 데크와 낮은 전망 자리, 낮은 망원경, 정상 풍경을 바로 보여 주는 화면', who: '휠체어 이용자, 유아차, 어르신, 무릎이 아픈 사람' },
  mission: { title: '왕관 위를 날아요', goal: '길이 이어지면 상상 날개를 달고 분화구 위를 한 바퀴 돌아요.', where: '계단 앞을 지나면 시작해요', need: 1, done: '하늘에서 분화구를 한눈에 봤어요!', build: () => [] },
  fruit: [[1.6, -5], [-1.7, -10], [1.5, -16], [-1.2, -21.5]], view: { cam: [2.4, 2.7, -22.8], at: [-4.6, 0.9, -31], now: [0.6, 0.0, -27.6, 0], then: [-10.6, 0.7, -29.6, 0.2], tall: 1.1 },
  build() {
    const root = new THREE.Group(), wood = surface('deck', 1.2, 1.2), rope = paint(0xb79a6a, 0.95), stone = surface('basalt', 1.6, 0.4), G = new THREE.Color(), rock = new THREE.Color(0x6f6455), dark = new THREE.Color(0x3f3a34), green = new THREE.Color(0x7f9a4a), deep = new THREE.Color(0x4c6b34), dry = new THREE.Color(0xb0a65c), sand = new THREE.Color(0xc7b48e);
    const tone = (x, y, z, k) => { const n = noise(x * 0.07, z * 0.07, 3), r = Math.hypot(x * 0.92, z - CZ); G.copy(green).lerp(n > 0.55 ? dry : deep, Math.abs(n - 0.5) * 1.1); if (r < R + 84 && r > R - 60) G.lerp(rock, clamp((k - 0.12) * 3.4 + (n - 0.5) * 1.4, 0, 1)).lerp(dark, clamp((k - 0.42) * 2 + (noise(Math.atan2(x, z - CZ) * 40, y * 0.05) - 0.5) * 1.5, 0, 0.75)); if (r < R - 40) G.lerp(n > 0.5 ? dry : deep, 0.25); if (y < -4.6) G.lerp(sand, sm(-4.6, -6.2, y)); if (z < -53 && z > -250 && Math.abs(x - trail(z)) < 2.4) G.lerp(sand, 0.85); return G.multiplyScalar(0.92 + rand() * 0.16); };
    root.add(terrain({ x: [-230, 230], z: [-28, -620], nx: 230, nz: 290, h: land, tone, tile: 7 }), terrain({ x: [-230, 230], z: [110, -28], nx: 90, nz: 34, h: (x, z) => -0.07 - 14 * Math.max(sm(92 + 26 * noise(z * 0.03, 7, 2), 142 + 26 * noise(z * 0.03, 7, 2), Math.abs(x)), sm(40 + 20 * noise(x * 0.04, 3, 2), 90 + 20 * noise(x * 0.04, 3, 2), z)), tone, tile: 7 })); const sea = water(3600, 3600, 0, -6.5, -500, { tile: 16, color: 0x1a6787 }); root.add(sea);
    // 풀밭과 돌길
    root.add(K.slab('grass', 64, 38, 0, -0.045, -11, 5), K.slab('paving', 5.2, 36, 0, 0, -10, 2.2), K.ramp(5.2, [0, 0, -27], [0, 0.42, STAIR], surface('paving', 2.4, 2)));
    for (const s of [-1, 1]) { for (let i = 0; i < 15; i++) root.add(K.cyl(0.055, 0.065, 0.9, surface('wood', 0.3, 0.6), s * 2.95, 0.45, 5 - i * 2.2, 10)); for (const y of [0.42, 0.76]) for (let i = 0; i < 14; i++) { const m = K.mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * 2.95, y, 5 - i * 2.2), new THREE.Vector3(s * 2.95, y - 0.12, 3.9 - i * 2.2), new THREE.Vector3(s * 2.95, y, 2.8 - i * 2.2)), 8, 0.017, 6), rope, 0, 0, 0); root.add(m); } }
    root.add(K.at(K.stoneWall(15, 1), 6.4, 0, -4), K.at(K.stoneWall(13, 1), -7.4, 0, -5), K.at(K.hareubang(2.5), 4.1, 0, -19.5, -0.35), K.silverGrass(K.alongWall(8, 2, -20, 26)), K.silverGrass(K.alongWall(-9.4, 2, -20, 22)));
    // 유채밭
    const rape = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), paint(0xf3cf2d, 0.8, { emissive: 0x5a4200, emissiveIntensity: 0.35 }), 1500), O = new THREE.Object3D(); for (let i = 0; i < 1500; i++) { O.position.set(12 + rand() * 24, 0.35 + rand() * 0.4, -26 + rand() * 28); O.rotation.set(rand() * 6, rand() * 6, 0); O.scale.setScalar(0.5 + rand() * 0.9); O.updateMatrix(); rape.setMatrixAt(i, O.matrix); } root.add(rape); const stems = K.box(24, 0.42, 28, paint(0x6f8b3a, 1), 24, 0.16, -12); stems.castShadow = false; root.add(stems);
    root.add(pines([[-22, -14, 1, 0], [-27, -4, 1.15, 0], [-31, -20, 0.9, 0], ...[[40, -34], [46, -44], [-40, -40], [38, -60], [-34, -58], [52, -72], [-58, -76], [26, -84], [-22, -92], [64, -100], [-70, -110]].map(([x, z], i) => [x, z, 0.9 + (i % 3) * 0.15, land(x, z) - 0.2])], true), crags([[-19, -37, 1.1], [9, -34, 0.9], [13, -40, 1.5], [-21, -46, 1.6], [7, -47, 0.8], [-9, -52, 1], [18, -60, 1.8]].map(([x, z, r]) => [x, z, r, 0.8, land(x, z) - r * 0.25]), 1.15), shrubs(Array.from({ length: 170 }, () => { const x = (rand() - 0.5) * 150, z = -36 - rand() * 120; return [x, land(x, z) + 0.1, z, 0.5 + rand() ** 2 * 1.6]; }).filter(([x, , z]) => Math.abs(x - trail(z)) > 5 && !(x < -4 && z > -44))));
    // 끝까지 이어지는 계단
    const st = new THREE.InstancedMesh(new THREE.BoxGeometry(3.6, STEP[0] + 0.06, STEP[1] + 0.05), stone, N); for (let i = 0; i < N; i++) { O.position.set(Math.sin(i * 0.05) * 1.6, 0.42 + STEP[0] * (i + 0.5), STAIR - STEP[1] * (i + 0.5)); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); st.setMatrixAt(i, O.matrix); } st.castShadow = st.receiveShadow = true; root.add(st);
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const k = i * 5; root.add(K.cyl(0.05, 0.06, 1, surface('wood', 0.3, 0.6), Math.sin(k * 0.05) * 1.6 + s * 1.75, 0.42 + STEP[0] * (k + 1) + 0.45, STAIR - STEP[1] * (k + 0.5), 8)); }
    // 능선을 오르는 먼 길과 사람들
    const dots = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.24, 0.95, 3, 8), paint(0xffffff, 0.8), 34); for (let i = 0; i < 34; i++) { const z = -60 - i * 5.6 - rand() * 3, x = trail(z) + (rand() - 0.5) * 1.6; O.position.set(x, land(x, z) + 0.85, z); O.scale.setScalar(1); O.updateMatrix(); dots.setMatrixAt(i, O.matrix); dots.setColorAt(i, new THREE.Color([0xd8485a, 0x2f86a6, 0xf2b632, 0xf3efe4, 0x2b7f88][i % 5])); } root.add(dots);
    const gate = K.at(K.sign(['성산일출봉', '세계자연유산 · 정상까지 약 40분'], { bg: '#3a4a3a', w: 2.4, h: 0.86, y: 2.1 }), -4.2, 0, -24.6, 0.25); root.add(gate); const booth = K.group(K.box(3.4, 2.7, 2.6, surface('basalt', 1.4, 1.1), 0, 1.35, 0), K.box(3.9, 0.22, 3.2, paint(0x4b4640, 0.9), 0, 2.8, 0), K.box(1.7, 0.95, 0.06, paint(0x2e4c58, 0.1), 0, 1.6, 1.31)), ti = textPanel('매표소', { w: 1.3, h: 0.36, bg: '#4b4640', size: 200 }); ti.position.set(0, 2.42, 1.34); booth.add(ti); root.add(K.at(booth, 6.9, 0, -20.5, -0.9));
    // 지금: 두 단 위의 높은 망원경. 이어진 모습: 완만한 데크, 낮은 전망 자리, 정상 화면
    const barrier = K.group(K.at(K.group(K.box(2.4, 0.2, 2, stone, 0, 0.1, 0), K.box(1.9, 0.2, 1.5, stone, 0, 0.3, 0), K.at(scope(1.75), 0, 0.4, 0, 0.2)), -4.7, 0, -28.7)); const Y = 0.7, deckMat = surface('deck', 1.6, 2.4);
    const show = textPanel(['지금 정상에서는'], { w: 2.1, h: 0.34, bg: '#1f5f69', size: 150 }), view = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.18), new THREE.MeshBasicMaterial({ map: summit() })); view.position.set(0, 1.35, 0.05); show.position.set(0, 2.14, 0.05); const screen = K.group(K.box(2.3, 1.75, 0.08, paint(0x2f3a3e, 0.5), 0, 1.56, 0), view, show, K.box(0.12, 0.8, 0.12, paint(0x2f3a3e, 0.5), -0.8, 0.4, 0), K.box(0.12, 0.8, 0.12, paint(0x2f3a3e, 0.5), 0.8, 0.4, 0));
    const rampG = K.ramp(1.8, [-1.4, 0.01, -28.6], [-10.8, Y, -28.6], deckMat);
    const fixed = K.group(rampG, K.box(5, Y, 5.4, deckMat, -13.2, Y / 2, -29.6), K.at(glassRail(5), -13.2, Y, -32.2), K.at(glassRail(5.2), -15.65, Y, -29.6, Math.PI / 2), K.at(glassRail(8.8, { h: 0.95 }), -6.2, 0.36, -29.55), K.at(scope(0.95), -11.4, Y, -31.5, 0.15), K.at(lowBoard(['분화구 이야기', '바다에서 솟은 화산이에요']), -13, Y, -31.6, 0.1), K.at(screen, -14.9, Y, -28.4, 0.95));
    const mgr = K.at(K.accessManager(), 2.4, 0, -25.6, -0.5), help = K.group(mgr);
    const friends = [K.at(K.person({ top: 0xf2b632, wear: 'jacket', height: 1.66, style: 'pony', pack: 0x2f86a6, elder: false, cane: false }), 1.55, 0, -26.2, Math.PI), K.at(K.person({ top: 0x5b7a55, wear: 'jacket', height: 1.75, style: 'short', pack: 0xc7485a, elder: false, cane: false }), 2.35, 0, -25.9, Math.PI)], gulls = K.gulls(8, 20, -70, 14), people = K.walkers([[-2.1, -6, 1], [1.9, -14, -1], [-1.8, -18, 1]], [-22, 6]); root.add(...friends, gulls, people, barrier, fixed, help);
    const wing = canopy(); wing.visible = false; root.add(wing); let climb = -1, st0 = [0, 0]; const F = friends.map((f) => f.userData);
    /** 친구들이 계단을 오른다. s = 지난 시간 */
    const go = (s, dt) => friends.forEach((f, i) => { const k = Math.max(0, s * 1.6 - i * 0.9), z = -26.2 - k * 1.15, n = Math.max(0, (STAIR - z) / STEP[1]), y = z > -27 ? 0 : z > STAIR ? 0.42 * (-27 - z) / 4.2 : 0.42 + STEP[0] * Math.min(N, n); st0[i] += dt * 7.5; f.position.set((i ? 1.25 : -1.25) + Math.sin(n * 0.05) * 1.6, y, z); f.rotation.y = Math.PI; f.visible = n < N; F[i].walk(st0[i], 0.55); });
    return { root, barrier, fixed, help, noHills: true, openSea: true, endAfterCross: true, wet: { puddles: [[-1.6, -8, 1.2, 1.9], [1.7, -13, 1.1, 2.2], [-1.2, -20, 1.2, 1.6]] }, scatter: [6, -30], sea,
      paths: { detour: [{ x: -2.4, z: -26 }, { x: -9, z: -26.6 }, { x: -18, z: -29.5 }], help: [{ x: 0, z: -26.4, wait: 1.9, call: () => mgr.userData.join() }, { x: -4, z: -26 }, { x: -11, z: -26.8 }, { x: -18, z: -29.5, call: () => mgr.userData.part() }], record: [{ x: 0, z: -28.2 }, { x: -1.8, z: -28.6, y: 0.01 }, { x: -10.6, z: -28.6, y: Y }, { x: -12.6, z: -30.2 }] },
      onCross() { climb = -1; friends[0].visible = friends[1].visible = true; K.at(friends[0], -16.8, 0, -27.2, 1.2); K.at(friends[1], -19.6, 0, -28.2, 0.9); if (fixed.visible) { K.at(friends[0], -14.2, Y, -30.8, 1.9); K.at(friends[1], -11.2, Y, -28.3, -2.4); } },
      trial: { title: '오르막과 계단', text: '친구들과 정상에 오르려고 해요. 휠체어로 밀고 올라가면 어떤 느낌일까요?', how: [['↑', '눌러서 바퀴를 밀어요. 여러 번 누를수록 잘 올라가요.'], ['멈추면', '오르막이라 뒤로 밀려나요. 힘들면 꾹 누르고 있어도 돼요.']], felt: ['오르막에서 자꾸 뒤로 밀리고, 계단 앞에서 40분을 혼자 기다렸어요', '친구들과 같은 자리에서 같은 풍경을 봤어요'],
        async run(T) {
          const { S } = T, Q = T.C.climb; let d = 0, v = 0, beat = 0, hits = 0, slip = 0; T.btn('바퀴 밀기'); T.goal('바퀴를 밀어 오르막을 올라가요.');
          await T.run((dt, t) => {
            const n = T.tap() || (t > 26 && (beat += dt * 2, beat > 0.5) ? 1 : 0); if (n) { v = Math.min(1.5, v + 0.85); T.sfx('drum'); } beat += dt; if (T.held && beat > 0.5) { beat = 0; v = Math.min(1.1, v + 0.72); } v -= (1.25 + d * 0.06) * dt; v = Math.max(-Q.roll, v); d += v * T.k * dt; if (d < 0) { d = 0; v = 0; }
            if (v < -0.2 && d > 0.4) { slip += dt; T.goal('뒤로 밀려나요! 멈추면 내려가요.'); } else if (hits) T.goal('앞바퀴가 계단에 걸려요. 다시 밀어 볼까요?'); else T.goal('바퀴를 밀어 오르막을 올라가요.');
            if (d > 3.55) { hits++; d = 3.5; v = -0.95; T.pop('쿵!'); T.sfx('again'); S.kickV = 0.8; } Object.assign(S, { x: 0, z: -26.9 - d, y: 0.1 * d, speed: v, side: 0 }); S.yawTo = 0; S.slopeTo = 0.1; T.bar(d / 3.55); T.count(hits ? `계단 1칸 앞 ${hits}/3` : ''); T.cam([3.1, 1.9, -24.6 - d * 0.6], [0.3, 1.15, -29.6 - d * 0.4], { back: 1.5 }); return hits >= 3;
          });
          T.btn(''); T.bar(null); T.count(''); T.say('“우리 금방 다녀올게! 여기서 기다려 줄래?”'); climb = 0; await T.run((dt, t) => { climb = t * 1.15; Object.assign(S, { z: -29.6, y: 0.27, speed: 0 }); S.slopeTo = 0.1; T.goal('친구들이 계단을 올라가요.'); T.cam([-2.4, 2.1, -24.2], [0.4, 2.2, -33], { rate: 2, back: 1.35 }); return t > 4.6; }); T.say('');
          await T.run((dt, t) => { climb = 5.3 + t * 1.15; const m = Math.min(40, t * 6.6); T.count(`기다린 시간 ${Math.round(m)}분`); T.goal('정상까지 다녀오는 동안 혼자 기다려요.'); T.cam([1.8 + t * 0.5, 2.6 + t * 0.55, -23.4 + t * 0.4], [0.2, 1.3 + t * 0.12, -31], { rate: 2, back: 1.2 }); return t > 7.4; });
        }, end() { climb = -1; friends[0].visible = friends[1].visible = true; K.at(friends[0], 1.55, 0, -26.2, Math.PI); K.at(friends[1], 2.35, 0, -25.9, Math.PI); } },
      reward: { name: '하늘에서 본 일출봉', title: '상상 날개로 분화구 한 바퀴', text: '걸어서만 볼 수 있던 풍경을 하늘에서 만나요. 저절로 날아가니 풍경을 즐기면 돼요.', ok: '날아오르기', again: '한 번 더 날기', how: [['← →', '몸을 기울여 감귤을 모아요. 안 모아도 끝까지 날아요.'], ['사진', '멋진 곳에서 사진 단추나 P를 눌러요.']],
        async run(T) {
          const { S } = T; await T.cut(() => { barrier.visible = false; fixed.visible = true; wing.visible = true; Object.assign(S, { x: -16, y: 7, z: -34 }); T.me.userData.pushed(true); });
          await T.glide({ points: [[-17, 7, -32], [-30, 17, -58], [-66, 42, -120], [-112, 74, -205], [-104, 92, -300], [-52, 82, -372], [8, 66, -410], [58, 66, -396], [66, 78, -340], [40, 94, -268], [56, 78, -190], [44, 44, -118], [14, 22, -66], [-6, 11, -40]], speed: 25, min: 20, max: 32, pull: 1.5, lane: 4.5, side: 6, seat: 0, back: 8.5, high: 2.5, ahead: 16, ride: wing, goal: '← →로 기울여요. 아래에 분화구가 보여요!', tick: (dt, t, u) => { if (u > 0.33 && u < 0.62) T.goal('아흔아홉 봉우리가 분화구를 왕관처럼 둘러싸요.'); else if (u > 0.62) T.goal('바다 쪽 절벽을 돌아 풀밭으로 내려가요.'); },
            fruits: [0.08, 0.12, 0.16, 0.24, 0.28, 0.32, 0.42, 0.46, 0.5, 0.62, 0.66, 0.7, 0.8, 0.84].map((u, i) => [u, Math.sin(i * 1.3) * 3.2]) });
        }, end(T) { wing.visible = false; T.me.userData.pushed(false); } },
      update(dt, t, p, options, me) { sea.userData.update(t); gulls.userData.update(dt, t, p); people.userData.update(dt, t, p); if (climb >= 0) go(climb, dt); else friends.forEach((f, i) => { if (Math.floor(t / 4 + i * 0.5) % 3 === 0) F[i].wave(t); else F[i].idle(t); F[i].look(p, dt); }); if (help.visible) mgr.userData.update(dt, t, me); }, onHelp() { friends.forEach((f) => { f.visible = true; }); } };
  },
};
/** 정상에서 본 분화구 그림(손으로 그린 화면) */
function summit() { const c = document.createElement('canvas'); c.width = 512; c.height = 288; const g = c.getContext('2d'), s = g.createLinearGradient(0, 0, 0, 150); s.addColorStop(0, '#6fb0dd'); s.addColorStop(1, '#dcecf0'); g.fillStyle = s; g.fillRect(0, 0, 512, 160); g.fillStyle = '#2f7f9c'; g.fillRect(0, 118, 512, 60); g.fillStyle = '#5d5548'; g.beginPath(); g.moveTo(0, 190); for (let i = 0; i <= 32; i++) g.lineTo(i * 16, 128 + (i % 2 ? 14 : 0) + Math.sin(i * 1.7) * 9 + Math.abs(i - 16) * 0.9); g.lineTo(512, 288); g.lineTo(0, 288); g.fill(); const q = g.createRadialGradient(256, 240, 20, 256, 230, 260); q.addColorStop(0, '#9fb65a'); q.addColorStop(1, '#5c7a38'); g.fillStyle = q; g.beginPath(); g.ellipse(256, 246, 262, 82, 0, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
