import * as THREE from 'three';
import * as K from '../world/props.js';
import { paint, surface, textPanel } from '../world/materials.js';
import { serviceCenter } from '../world/center.js';

export default {
  id: 'festival', title: '제주 축제', place: '해 질 무렵의 축제 마당',
  intro: '북소리와 귤 굽는 냄새! 해 질 무렵 축제 마당에 불이 켜집니다. 무대까지 가 볼까요?',
  after: '무대 앞, 음악이 잘 들리는 자리에 도착했어요.',
  barrier: { text: '무대 앞길이 자갈과 전선 덮개로 울퉁불퉁합니다. 앞바퀴가 자꾸 파묻혀요.',
    detour: ['천막 뒤 포장길로 돌아가기', '천막 뒤로 단단한 길이 있었어요. 조금 멀지만 편안했습니다.'],
    help: ['접근성 매니저에게 도움 요청하기', '주황 조끼를 입은 매니저가 "밀어 드려도 될까요?" 하고 먼저 물었어요. 함께 자갈길을 건넙니다.'],
    record: ['개선 제안으로 기록하기', '무대까지 이어지는 매트 길, 휠체어 관람석, 그리고 무장애 서비스센터를 그려 봅니다.'] },
  card: { where: '축제 마당 무대 앞길', what: '자갈 바닥과 솟아오른 전선 덮개', need: '무대까지 이어지는 이동 매트, 휠체어 관람석, 접근성 매니저가 있는 무장애 서비스센터', who: '휠체어 이용자, 유아차, 걸음이 느린 어르신' },
  build() {
    const root = new THREE.Group();
    root.add(K.slab('grass', 400, 260, 0, -0.03, -60, 6), K.slab('paving', 8, 38, 0, 0, -7, 2.4), K.slab('gravel', 8, 13, 0, 0.0, -32.5, 2.2), K.slab('paving', 13, 40, 0, 0, -59, 2.4), K.slab('paving', 2.2, 20, 8.2, 0.005, -32, 2.4), K.slab('paving', 7, 2.2, 5.4, 0.006, -23.4, 2.4), K.slab('paving', 7, 2.2, 5.4, 0.006, -40.6, 2.4));
    const names = ['감귤 구이', '오메기떡', '해녀 부엌', '돌하르방 공방', '갈옷 물들이기', '제주 메밀', '한라봉 주스', '바다 책방'], stalls = [], stall = (n, s, z) => { const b = K.at(K.booth(n), s * 5.9, 0, z, -s * Math.PI / 2); stalls.push(b); root.add(b); };
    names.forEach((n, i) => { const s = i % 2 ? 1 : -1, z = -5 - ((i / 2) | 0) * 6.6 - (i > 5 ? 25.8 : 0); stall(n, s, z); });
    stall('무릉 찻집', 1, -29); stall('섬 그릇 가게', -1, -29); stall('전통 놀이', 1, -35); stall('귤빛 사진관', -1, -35);
    // 부스 뒤: 돌담과 감귤나무, 억새
    for (const s of [-1, 1]) root.add(K.at(K.stoneWall(58, 1), s * 10.6, 0, -26), K.silverGrass(K.alongWall(s * 11.4, 2, -54, 16)));
    for (let i = 0; i < 12; i++) root.add(K.at(K.tangerineTree(1.35 + (i % 3) * 0.15), (i % 2 ? 1 : -1) * (12.6 + (i % 3) * 1.1), 0, -2 - i * 4.4, i));
    // 줄등
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), paint(0xffe0a0, 0.4, { emissive: 0xffc060, emissiveIntensity: 1.8 }), 8 * 13), o = new THREE.Object3D(); let n = 0;
    for (const z of [-1.9, -8.3, -14.9, -25.4, -32, -38.6, -48.4, -54]) { const pts = []; // 기둥은 부스 사이에 세워 간판을 가리지 않는다
      for (let i = 0; i < 13; i++) { const u = i / 12, x = -4.5 + 9 * u, y = 4.3 - Math.sin(u * Math.PI) * 0.75; o.position.set(x, y, z); o.updateMatrix(); bulbs.setMatrixAt(n++, o.matrix); pts.push(new THREE.Vector3(x, y + 0.1, z)); } root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x3a3430 }))); for (const s of [-1, 1]) root.add(K.cyl(0.05, 0.06, 4.4, paint(0x5a4a3a), s * 4.5, 2.2, z, 8)); }
    root.add(bulbs);
    // 무대
    const st = K.group(K.box(11, 0.9, 6, surface('wood', 4, 1), 0, 0.45, 0), K.box(11.4, 5.2, 0.3, paint(0x263c52, 0.9), 0, 3.2, -3), K.box(12, 0.35, 6.5, paint(0xb9432b, 0.8), 0, 5.9, 0)); for (const x of [-5.7, 5.7]) st.add(K.cyl(0.14, 0.14, 5.8, paint(0xb9432b, 0.8), x, 2.9, 2.9));
    const banner = textPanel(['모두의 제주 축제', '함께라서 더 즐거운 길'], { w: 7, h: 1.7, bg: '#263c52', fg: '#ffd890', size: 100 }); banner.position.set(0, 4.1, -2.8); st.add(banner);
    const drums = [-2.4, 0, 2.4].map((x) => { const p = K.person({ top: 0xf4efe2, bottom: 0xb9432b }); p.position.set(x, 0.9, -0.5); const d = K.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 24).rotateX(Math.PI / 2), paint(0xb9432b, 0.7), x, 1.75, 0.25); d.add(K.mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.52, 24).rotateX(Math.PI / 2), paint(0xf0e4c8, 0.9))); st.add(d); st.add(p); return p; });
    root.add(K.at(st, 0, 0, -70)); const sl = new THREE.PointLight(0xffb060, 90, 22, 1.5); sl.position.set(0, 4.8, -65); root.add(sl);
    const crowd = []; for (let i = 0; i < 26; i++) { const p = K.person({ hat: i % 6 === 0, height: i % 5 === 0 ? 1.2 : undefined }); const x = (i % 9 - 4) * 1.2; if (Math.abs(x) < 1.3) continue; p.position.set(x + Math.sin(i * 7) * 0.3, 0, -59.6 - ((i / 9) | 0) * 1.25); p.rotation.y = Math.PI; crowd.push(p); root.add(p); }
    // 끼리끼리 이야기하는 사람들
    const chat = [[-3.4, -12.2, 1.1], [-2.7, -12, -1.3], [3.4, -20.4, -0.6], [3.1, -19.6, 2.6], [3, -48.6, 0.9], [3.6, -48.2, -2.2]].map(([x, z, a], i) => K.at(K.person({ height: i === 3 ? 1.18 : undefined }), x, 0, z, a)); root.add(...chat);
    const people = K.walkers([[-2.7, -8, -1], [2.6, -18, 1], [-2.4, -26, 1], [2.9, -44, -1], [-3, -50, 1], [1.7, -4, -1], [-1.8, -38, -1], [3.2, -30, 1, 0.8, { baby: 0x2b7f88 }], [-3.6, -22, -1, 0.55, { elder: true, cane: true }], [2.1, -36, 1, 0.9, { height: 1.2 }], [2.75, -36.2, 1, 0.9]]); root.add(people);
    for (let i = 0; i < 8; i++) root.add(K.at(K.palm(8), (i % 2 ? 1 : -1) * (13 + (i % 3)), 0, -4 - i * 8, i)); const h = K.hill(150, 44, 0x94785a); h.position.set(-60, -4, -250); root.add(h);
    const covers = K.group(); for (const z of [-28.6, -31.6, -34.4]) { const c = K.box(7.6, 0.13, 0.42, paint(0x26292b, 0.8), 0, 0.05, z); covers.add(c, K.box(7.6, 0.135, 0.07, paint(0xf0b429, 0.7), 0, 0.055, z)); }
    const barrier = K.group(covers);
    const seat = textPanel('휠체어 관람석', { w: 2.2, h: 0.42, bg: '#1d5f9e', size: 104 }); seat.position.set(-3, 1.15, -55.6);
    const fixed = K.group(K.slab('mat', 2, 36, 0, 0.035, -43, 2), K.box(3.4, 0.02, 2.4, paint(0x1d5f9e, 0.8), -3, 0.012, -56.9), seat, K.cyl(0.03, 0.03, 1, paint(0x7f8a8d), -3, 0.5, -55.65)), center = K.at(serviceCenter(), -6.4, 0, -45, Math.PI / 2 - 0.4); fixed.add(center);
    const manager = K.at(K.accessManager(), 2.35, 0, -27.6, 0.4), help = K.group(); root.add(barrier, fixed, help, manager);
    const s = [{ x: 0, z: -30 }, { x: 0, z: -40 }], pushed = [{ x: 0, z: -27.6, call: (me) => { me.userData.pushed(true); manager.userData.join(); }, wait: 1.9 }, { x: 0, z: -30 }, { x: 0, z: -41 }, { x: 0, z: -41.2, call: (me) => { manager.userData.part(); me.userData.pushed(false); }, wait: 1.5 }];
    let me0 = null, along = false; const open = () => { if (manager.userData.mode() === 'wait') manager.userData.stand(-3.7, 0, -42.3, 0.6); };
    return { root, barrier, fixed, help, wet: { puddles: [[-1.9, -9, 1.2, 2.1], [2.2, -13.5, 1.3, 2.3], [-2.4, -18.5, 1.2, 2], [1.5, -21.5, 1, 1.4], [2.7, -42, 1.3, 2.3], [-2.9, -46.5, 1.4, 2.5], [3, -52, 1.4, 2.3]] }, bumps: [-28.6, -31.6, -34.4], rough: (z) => (z < -26 && z > -39 ? 1 : 0.2), endZ: -57, paths: { detour: [{ x: 2.2, z: -24.6 }, { x: 3.4, z: -23.4 }, { x: 8.2, z: -24 }, { x: 8.2, z: -40 }, { x: 4, z: -40.7 }, { x: 0.6, z: -42.5 }], help: pushed, record: s }, stalls, camSide: () => (manager.userData.mode() === 'push' || manager.userData.mode() === 'come' ? 0.72 : 0),
      onCross: (c) => { if (c === 'record') open(); }, onRecord() { barrier.visible = false; fixed.visible = true; if (manager.userData.mode() !== 'push') { manager.userData.stand(-3.7, 0, -42.3, 0.6); me0?.userData.pushed(false); } }, escort() { along = true; me0.userData.pushed(true); manager.userData.join(); },
      update(dt, t, p, options, me) { me0 = me; center.userData.staff.userData.greet(t, p.z < -28); if (along && p.z < -53) { along = false; manager.userData.part(); me.userData.pushed(false); } people.userData.update(dt, t, p, manager.position); drums.forEach((d, i) => d.userData.drum(t + i * 0.2)); crowd.forEach((c, i) => { c.position.y = Math.max(0, Math.sin(t * 4 + i * 1.7)) * 0.05; c.rotation.z = Math.sin(t * 2 + i) * 0.03; i % 4 === 0 ? c.userData.wave(t + i) : i % 3 ? c.userData.clap(t) : c.userData.idle(t); }); K.standing(chat, t, dt, p); stalls.forEach((b) => b.userData.update(dt, t, p)); manager.userData.update(dt, t, me); } };
  },
};
