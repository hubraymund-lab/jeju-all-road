import { wetGround, hideInMirror } from '../world/ground.js';
import * as THREE from 'three';
import * as K from '../world/props.js';
import { beachChair } from '../world/wheelchair.js';
import { serviceCenter, photoBoard } from '../world/center.js';
import { shallows, glint } from '../world/water.js';
import { reef } from '../world/reef.js';
import { surfer, surfboard } from '../world/swim.js';
import { bay, crags, float, pines } from '../world/coast.js';
import { contact, paint, surface, textPanel } from '../world/materials.js';

export default {
  id: 'beach', title: '표선 무장애 해변', place: '노을 지는 표선해수욕장',
  intro: '여행의 마지막, 표선 바다입니다. 데크 끝에서 모래밭이 시작돼요.',
  after: '파도 소리가 가까워집니다. 물가까지 가 볼까요?',
  finale: '바다는 원래 모두의 것입니다.',
  barrier: { text: '데크가 끝나고 고운 모래가 시작됩니다. 바퀴가 푹 빠져 물가까지 갈 수 없어요.',
    detour: ['해변용 휠체어로 갈아타기', '바퀴가 풍선처럼 넓은 해변용 휠체어예요. 접근성 매니저가 뒤에서 밀어 모래 위를 둥실 지나갑니다.'],
    help: ['접근성 매니저에게 도움 요청하기', '“밀어 드려도 될까요?” 매니저가 해변용 휠체어를 가져와 뒤에서 밀어 줍니다.'],
    record: ['개선 제안으로 기록하기', '물가까지 이어진 매트와 무장애 해변 서비스센터를 그려 봅니다. 누구나 스스로 바다에 닿는 길이에요.'] },
  card: { where: '해변 데크 끝에서 물가까지', what: '바퀴가 빠지는 모래밭', need: '물가까지 이어지는 배리어프리 매트, 해변용 휠체어를 빌려주고 접근성 매니저가 돕는 무장애 해변 서비스센터', who: '휠체어 이용자, 유아차, 모래가 버거운 어르신' },
  build() {
    const root = new THREE.Group();
    root.add(K.slab('sand', 260, 116, 0, -0.02, -18, 5), K.slab('deck', 6.4, 44, 0, 0.04, -8, 2.4));
    const seaGeo = new THREE.PlaneGeometry(1500, 780, 170, 120).rotateX(-Math.PI / 2), base = seaGeo.attributes.position.array.slice();
    const sea = new THREE.Mesh(seaGeo, new THREE.MeshStandardMaterial({ color: 0x2f6d7c, roughness: 0.2, metalness: 0.25 })); sea.position.set(0, -0.12, -452); hideInMirror(sea); wetGround(sea); root.add(sea);
    // 물거품: 앞쪽 가장자리는 진하고 뒤로 갈수록 구멍이 숭숭한 그물 무늬
    const lace = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = '#fff';
      for (let i = 0; i < 1500; i++) { const u = Math.random() ** 2.4, x = Math.random() * 1024, y = 112 - u * 100, r = 2 + u * 9 + Math.random() * 3; g.globalAlpha = (1 - u) * 0.6; g.lineWidth = 1 + (1 - u) * 1.6; for (const o of [-1024, 0, 1024]) { g.beginPath(); g.ellipse(x + o, y, r * 1.5, r * 0.8, 0, 0, 7); g.stroke(); } }
      const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(26, 1); t.anisotropy = 8; return t; })();
    const foam = [0, 1, 2].map((i) => { const g = new THREE.PlaneGeometry(260, 1.9, 130, 1).rotateX(-Math.PI / 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, p.getZ(k) * (0.6 + 0.4 * Math.sin(p.getX(k) * 0.9 + i)) + Math.sin(p.getX(k) * 0.16 + i * 2) * 0.9 + Math.sin(p.getX(k) * 0.43) * 0.3); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xfff3e6, alphaMap: lace, transparent: true, depthWrite: false, roughness: 0.9 })); root.add(m); return m; });
    const coast = bay(); root.add(coast);
    // 모래밭 양 끝의 검은 너럭바위와 뒤편 해송 숲
    root.add(crags([[-15, -52, 1.6, 0.8, -0.2], [-17.5, -54, 2.3, 0.9, -0.3], [-20, -50.5, 1.9, 0.7, -0.2], [-13, -55.5, 1.0, 0.7, -0.15], [-16, -57.5, 1.5, 0.8, -0.3], [-22, -56, 2.6, 1, -0.3], [-11.4, -53.6, 0.55, 0.8, -0.1], [-24, -61, 2.2, 0.9, -0.4], [17, -53, 1.7, 0.8, -0.25], [19.6, -55.5, 2.4, 0.9, -0.3], [15.2, -56.4, 0.9, 0.8, -0.2], [21.5, -51.5, 1.8, 0.8, -0.2], [24, -58, 2.7, 1, -0.4], [14, -54.3, 0.5, 0.7, -0.1], [12.8, -58.6, 0.8, 0.8, -0.3]]), pines(Array.from({ length: 34 }, (_, i) => [(i % 2 ? 1 : -1) * (17 + (i * 7) % 19), 6 - (i * 11) % 52, 0.8 + (i % 5) * 0.1]), true));
    const floats = [[-9, -70, 0xffc22e], [-12.5, -76, 0x3f9fd0], [10.5, -73, 0xf0648c], [14, -82, 0xffc22e]].map(([x, z, c]) => { const f = float(c); f.position.set(x, 0, z); root.add(f); return f; });
    root.add(K.at(K.stoneWall(38, 1), -7.4, 0, -6), K.at(K.stoneWall(38, 1), 9.4, 0, -6));
    for (const [x, z] of [[-10, -2], [12, -4]]) root.add(K.at(K.palm(7.6), x, 0, z, x));
    root.add(K.at(K.haenyeoHouse(), -10.6, 0, -35.5, 0.5), K.at(K.bulteok(), -13.5, 0, -28.5, 0.9), K.silverGrass([...K.alongWall(-8.6, 6, -24, 18), ...K.alongWall(10.5, 6, -24, 18)]));
    const store = K.group(K.box(3.6, 0.14, 2.8, paint(0x2b7f88, 0.7), 0, 2.45, 0), K.box(3.4, 2.3, 0.1, surface('wood', 1.6, 1), 0, 1.15, -1.3)); for (const x of [-1.7, 1.7]) for (const z of [-1.3, 1.3]) store.add(K.cyl(0.05, 0.05, 2.4, paint(0xe8e3d8), x, 1.2, z)); const ss = textPanel('해변용 휠체어 보관소', { w: 3, h: 0.42, bg: '#f4ead6', fg: '#24434a', size: 100 }); ss.position.set(0, 2.1, 1.36); store.add(ss);
    const spare = [-0.85, 0.75].map((x) => K.at(beachChair().g, x, 0, -0.55)); store.add(...spare); root.add(K.at(photoBoard(), 4.25, 0, -21.2, -0.38));
    root.add(K.at(store, 5.8, 0, -25.5, -0.5));
    for (const [x, z, c] of [[-5.2, -39.5, 0xe2613a], [-8.2, -42, 0xf0b429], [-6.8, -45.4, 0x2f86a6], [11.5, -35, 0xf4efe2], [12.5, -45, 0xe2613a]]) root.add(K.at(K.parasol(false, c), x, 0, z));
    const wavers = [[-4.6, -46.5], [-5.9, -47.3], [-3.9, -48]].map(([x, z], i) => { const p = K.at(K.person({ hat: i === 1 }), x, 0, z, 0.5); root.add(p); return p; }); root.add(K.at(K.parasol(true, 0xf0b429), -5.1, 0, -47.6));
    const flock = K.gulls(16, 2.8, -45); root.add(flock);
    const lump = K.group(); for (let i = 0; i < 9; i++) { const m = K.mesh(new THREE.SphereGeometry(0.7, 16, 10), surface('sand', 1, 1), -2.6 + i * 0.66, -0.12, -30.3 + (i % 2) * 0.35); m.scale.set(1, 0.34, 0.8); lump.add(m); }
    const rut = [-0.3, 0.3].map((x) => contact(0.24, 2.9, x, -32.2, -0.012)); const barrier = K.group(lump, ...rut);
    const mat = K.group(); for (let i = 0; i < 16; i++) { const s = K.slab('mat', 2.2, 1.84, 0, 0.03, -30.9 - i * 1.86, 1.86); mat.add(s); } const fixed = K.group(mat, K.at(K.sign(['바다까지 이어진 길', '배리어프리 매트'], { bg: '#2b7f88', w: 1.25, h: 0.55, y: 1.45 }), -2.3, 0, -33));
    const center = K.at(serviceCenter({ beach: true }), 6.5, 0, -41, -Math.PI / 2 + 0.62); fixed.add(center); const manager = K.at(K.accessManager(), 3.5, 0.02, -27.6, -1), help = K.group(); root.add(barrier, fixed, help, manager);
    // 물놀이: 얕은 바다, 서핑보드, 윤슬. 물속 장면은 스노클링을 고를 때 만든다
    const water = shallows(lace), ride = surfer(), glints = Array.from({ length: 26 }, glint), catcher = K.accessManager({ hair: 0x3a2a20, style: 'bob', hairdo: 'bob', height: 1.66, skin: 0xe0aa84, face: 'face-f1' }), board = surfboard(); root.add(water.root, ride, board, catcher, ...glints); catcher.visible = false; ride.visible = board.visible = false; glints.forEach((g) => { g.visible = false; }); board.rotation.set(1.62, 0.1, Math.PI, 'ZYX'); board.position.set(-2.75, 1.35, -54.4);
    const s = [{ x: 0, z: -30.4, y: 0.03 }, { x: 0, z: -36 }], join = (me) => { spare[0].visible = false; manager.userData.join(); }, tail = [{ x: 0.6, z: -30.6, y: 0.02 }, { x: 0, z: -36.5 }]; let me0 = null;
    return { root, barrier, fixed, help, wet: { shore: [-46, -56] }, openSea: true, seams: [[2, -30, 2.4], [-31, -58, 1.86]], rough: (z) => (z > -30 ? 0.35 : z > -56 ? 0.6 : 0.05), yAfter: 0.0, y0: 0.04, endZ: -57.5, paths: { detour: [{ x: 1.9, z: -26.4, wait: 2, swap: true, call: join }, ...tail], help: [{ x: 0.2, z: -27.2, wait: 2, swap: true, call: join }, ...tail], record: s },
      camSide: () => (manager.userData.mode() === 'push' || manager.userData.mode() === 'come' ? -0.55 : 0), riding: () => manager.userData.mode() === 'push', escort() { spare[0].visible = false; manager.userData.grab(me0); },
      sea: { water, surfer: ride, glints, board, manager, catcher, reef: null, makeReef() { const r = reef(); r.root.position.y = -40; root.add(r.root); return r; } },
      onCross: (c) => { if (c === 'record') manager.userData.stand(3.9, 0, -37.4, -1); }, onRecord() { barrier.visible = false; fixed.visible = true; },
      update(dt, t, p, options, me) { me0 = me; manager.userData.update(dt, t, me, water.bed); center.userData.staff.userData.greet(t, p.z < -28); water.update(dt, t); coast.userData.update(t); floats.forEach((f, i) => { f.position.y = water.height(f.position.x, f.position.z, t) + 0.06; f.rotation.set(Math.sin(t + i) * 0.08, t * 0.05 + i, Math.cos(t * 0.8 + i) * 0.08); }); flock.userData.update(dt, t, p); wavers.forEach((w, i) => { if (p.z < -33) w.userData.wave(t + i * 0.7); });
        foam.forEach((f, i) => { f.position.set(0, 0.012 + i * 0.003, -60.2 - i * 3.1 + Math.sin(t * 0.55 + i * 1.8) * 1.3); f.material.opacity = 0.55 + 0.35 * Math.sin(t * 0.55 + i * 1.8); });
        const a = seaGeo.attributes.position; for (let i = 0; i < a.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; a.array[i * 3 + 1] = z > 345 ? 0 : Math.min(1, (345 - z) / 30) * (Math.sin(x * 0.12 + t * 0.9) * 0.1 + Math.sin(z * 0.21 + x * 0.05 + t * 1.2) * 0.14); } a.needsUpdate = true; seaGeo.computeVertexNormals(); } };
  },
};
