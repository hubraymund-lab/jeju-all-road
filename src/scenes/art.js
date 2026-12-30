import * as THREE from 'three';
import * as K from '../world/props.js';
import { softBox } from '../world/vehicles.js';
import * as M from '../world/hall.js';
import { paint, contact, surface, textPanel } from '../world/materials.js';

const PAL = [['#8fc1d4', '#f3dcb7', '#4f7d86', '#2c5a63', '#d9a05a', '#f6e7c5'], ['#f2b37a', '#f7dcae', '#a9503a', '#6d3538', '#3e2e3b', '#fff0c8'], ['#c9d8b8', '#eef0dc', '#7c9a5a', '#4d6e43', '#e08a2e', '#f7f3e0'], ['#3b4c77', '#d98e7a', '#27304d', '#50456b', '#8a5a6d', '#ffe3a8']];
export default {
  id: 'art', title: '미술관', place: '빛과 소리가 많은 전시실',
  intro: '바다를 그린 그림들이 걸린 미술관입니다. 안쪽에서 큰 소리와 번쩍이는 빛이 새어 나와요.',
  after: '소리가 멀어지고 그림이 가까워졌습니다. 이제 천천히 볼 수 있어요.',
  barrier: { text: '미디어 작품의 큰 소리와 번쩍이는 빛이 한꺼번에 쏟아집니다. 소리와 빛에 예민한 사람은 여기서 돌아서야 해요.',
    detour: ['조용한 옆 통로로 지나가기', '벽 쪽 조용한 통로를 따라 걸으니 숨이 편해졌어요.'],
    help: ['안내 직원에게 도움 요청하기', '직원이 소리를 줄이고 소음차단 헤드폰을 빌려 주었어요.'],
    record: ['개선 제안으로 기록하기', '감각안정가방과 조용한 쉼 공간을 그려 봅니다. 헤드폰, 선글라스, 그림 카드가 들어 있어요.'] },
  card: { where: '미술관 미디어 전시실', what: '피할 곳 없는 큰 소리와 번쩍이는 빛', need: '감각안정가방 대여 시범 도입과 조용한 쉼 공간', who: '자폐성 장애인, 감각이 예민한 사람, 어린이, 어르신' },
  build() {
    const root = new THREE.Group(), wall = paint(0xf1eee7, 0.95), H = 4.4, ceil = K.box(11, 0.12, 90, paint(0xe6e2d8, 0.95, { emissive: 0x4a4540, emissiveIntensity: 0.6 }), 0, H, -32);
    root.add(K.slab('wood', 11, 90, 0, 0, -32, 2.6, { roughness: 0.42, color: 0xd9cbb5 }));
    for (const x of [-1, 1]) root.add(K.box(0.2, H, 90, wall, x * 5.4, H / 2, -32));
    root.add(K.box(11, H, 0.2, paint(0x27434a, 0.9), 0, H / 2, -72), K.box(11, H, 0.2, wall, 0, H / 2, 10), ceil);
    root.add(M.trims(5.3, 10, -72, 0, H, 0xd8d2c5)); const TITLE = ['표선의 저녁', '물질하는 날', '감귤 익는 밭', '오름에 부는 바람'];
    for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, z = -5 - Math.floor(i / 2) * 8.2; if ((z < -26 && z > -38 && s > 0) || (s < 0 && z < -26 && z > -34)) continue; const w = 2.4 + (i % 3) * 0.5; root.add(K.at(M.painting(w, 1.6, PAL[i % 4], i % 3), s * 5.29, 1.72, z, -s * Math.PI / 2), M.spot(s, 5.3, z, H, w + 1.6, 3.5, 0.5)); const cap = textPanel([TITLE[i % 4], '그림 설명과 음성 안내'], { w: 0.62, h: 0.3, bg: '#fbf8f0', fg: '#2d3436', size: 120 }); cap.position.set(s * 5.285, 0.95, z + s * (w / 2 + 0.55)); cap.rotation.y = -s * Math.PI / 2; root.add(cap); }
    for (const z of [-6, -20, -42, -56]) { const l = new THREE.PointLight(0xfff0d8, 17, 18, 1.6); l.position.set(0, 4, z); root.add(l); root.add(K.box(0.2, 0.05, 5, paint(0xfff6e4, 0.3, { emissive: 0xfff0d8, emissiveIntensity: 1.1 }), 0, H - 0.09, z)); }
    for (const z of [-14, -48]) root.add(K.at(K.group(contact(2.5, 1.1), K.mesh(softBox(2, 0.16, 0.62, 0.05), paint(0x4d5c5e, 0.95), 0, 0.38, 0), K.box(1.8, 0.3, 0.42, surface('wood', 1, 0.3), 0, 0.15, 0)), -1.9, 0, z, Math.PI / 2));
    // 미디어 작품: 오른쪽 벽의 화면과 스피커
    const scr = [], cols = [0xff4a3a, 0xffc02e, 0x38a6ff, 0xe65bd0];
    for (let i = 0; i < 12; i++) { const m = paint(cols[i % 4], 0.4, { emissive: cols[i % 4], emissiveIntensity: 0.8 }); scr.push(m); root.add(K.box(0.08, 1.25, 1.6, m, 5.22, 0.85 + (i % 3) * 1.3, -28.5 - ((i / 3) | 0) * 1.68)); }
    const media = new THREE.PointLight(0xff6a4a, 40, 12, 1.5); media.position.set(3.6, 2.2, -31); root.add(media);
    for (const z of [-27.2, -35.2]) { const cone = (y, r) => K.group(K.at(K.mesh(new THREE.TorusGeometry(r, r * 0.1, 10, 32).rotateY(Math.PI / 2), paint(0x3a4043, 0.4)), 4.335, y, z), K.at(K.mesh(new THREE.SphereGeometry(r * 0.95, 24, 10, 0, 6.3, 0, 0.9).rotateZ(Math.PI / 2).scale(0.5, 1, 1), paint(0x23282a, 0.75)), 4.42, y, z)); root.add(K.at(K.mesh(softBox(0.5, 1.5, 0.5, 0.03), paint(0x1b1f21, 0.7)), 4.6, 0.75, z), cone(0.5, 0.19), cone(0.98, 0.15), cone(1.3, 0.06), contact(0.9, 0.9, 4.6, z, 0.012)); }
    const rings = K.group(); for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.016, 8, 48), new THREE.MeshBasicMaterial({ color: 0xff7a4a, transparent: true, depthWrite: false })); r.position.set(4.2, 1.2, i % 2 ? -35.2 : -27.2); r.rotation.y = Math.PI / 2; r.userData.k = Math.floor(i / 2) / 4; rings.add(r); }
    const barrier = K.group(rings);
    // 감각안정 공간(시범 도입 제안)
    const board = textPanel(['감각안정가방 빌리는 곳', '시범 도입 제안'], { w: 2.3, h: 0.7, bg: '#2b6f77', size: 82 }); board.position.set(-4.3, 2.3, -31.3); board.rotation.y = 0.75;
    const desk = K.group(contact(2.4, 1.2, 0, 0, 0.012), K.mesh(softBox(1.9, 0.05, 0.75, 0.015), surface('wood', 1, 0.5), 0, 0.735, 0), K.box(1.75, 0.68, 0.06, paint(0xeee7da, 0.9), 0, 0.37, -0.28), ...[-1, 1].map((s) => K.box(0.06, 0.71, 0.62, paint(0xeee7da, 0.9), s * 0.85, 0.355, 0)), K.at(M.sensoryKit(), -0.05, 0.762, 0)); // 아래가 비어 휠체어 무릎이 들어간다
    // 감각안정 공간: 소리를 먹는 펠트 벽, 어두운 등, 몸을 감싸는 의자
    const felt = paint(0x7fa7a5, 1), lampG = K.group(K.cyl(0.012, 0.012, 1.4, paint(0x4b4f50, 0.5), 0, 0.7, 0, 8), K.mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.26, 28, 1, true), paint(0xf6e3bf, 0.9, { emissive: 0xffc987, emissiveIntensity: 0.55, side: THREE.DoubleSide }), 0, 1.45, 0), K.cyl(0.14, 0.15, 0.03, paint(0x4b4f50, 0.5), 0, 0.015, 0, 22)), nookSign = textPanel(['감각안정 공간', '쉬었다 가세요 · 시범 도입 제안'], { w: 1.7, h: 0.5, bg: '#55807e', size: 100 }); nookSign.position.set(-2.415, 1.45, -36.3); nookSign.rotation.y = Math.PI / 2;
    const ribs = K.group(); for (let i = 0; i < 16; i++) ribs.add(K.mesh(softBox(0.16, 1.9, 0.235, 0.05), felt, -2.5, 0.95, -35.4 - i * 0.25)); for (let i = 0; i < 11; i++) ribs.add(K.mesh(softBox(0.235, 1.9, 0.16, 0.05), felt, -5.15 + i * 0.25, 0.95, -39.4));
    const fixed = K.group(board, K.at(desk, -3.9, 0, -31.2, 0.75), K.at(M.beanbag(0x5f8f94), -4.45, 0, -36.6, 1.2), K.at(M.beanbag(0xd9a861), -3.4, 0, -38.2, 0.2), K.at(M.beanbag(0x9c89a8), -4.6, 0, -38.3, 0.7), K.at(lampG, -4.95, 0, -37.4), K.at(K.mesh(softBox(2.5, 0.03, 3.7, 0.012), paint(0xcfc4ad, 1)), -3.9, 0.012, -37.4), ribs, nookSign);
    const guide = K.at(K.person({ top: 0x2b6f77 }), -1.7, 0, -30.4, 0.4), help = K.group(guide);
    const v = [K.at(K.person(), 3.4, 0, -12.6, 1.6), K.at(K.person({ wear: 'dress' }), -3.4, 0, -46, -1.6), K.at(K.person({ height: 1.25 }), 3.1, 0, -53, 1.7)]; root.add(...v, barrier, fixed, help);
    let quiet = 0; const calm = () => { quiet = 1; };
    return { root, barrier, fixed, help, bounds: [-2.2, 3], indoorFrom: 100, keyFrom: 100, roof: [ceil], headphonesOn: ['help', 'record'], onCross: (c) => { if (c !== 'detour') calm(); }, setFixed: (on) => { quiet = on ? 1 : 0; },
      paths: { detour: [{ x: -3.9, z: -29 }, { x: -4.1, z: -36 }, { x: -1, z: -39.5 }], help: [{ x: -0.6, z: -29, wait: 1.2 }, { x: 0, z: -37 }], record: [{ x: -1.9, z: -29.6, wait: 1.4 }, { x: -0.8, z: -33 }, { x: 0, z: -39 }] },
      // 빛은 1초에 한 번 이하로만 천천히 바뀐다(광과민성 발작 예방).
      update(dt, t, p, opt) { K.standing(v, t, dt, p); guide.userData.idle(t); guide.userData.look(p, dt); const loud = quiet ? 0.12 : 1, sp = opt.calm ? 0 : 1; scr.forEach((m, i) => { m.emissiveIntensity = (0.4 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.2 * sp + i * 1.9))) * (quiet ? 0.25 : 1); }); media.intensity += ((30 + 14 * Math.sin(t * 2 * sp)) * loud - media.intensity) * Math.min(1, dt * 3); rings.children.forEach((r) => { const k = (r.userData.k + t * 0.35) % 1; r.scale.setScalar(0.2 + k * 2.3); r.position.x = 4.2 - k * 3.2; r.material.opacity = (1 - k) * 0.6 * loud; }); } };
  },
};
