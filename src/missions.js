import * as THREE from 'three';
import * as K from './world/props.js';
import { paint, textPanel, contact } from './world/materials.js';
import { softBox } from './world/vehicles.js';
import { tangerineBox } from './world/wheelchair.js';
import { sfx } from './sfx.js';
import { gameStand, kitchen, bocciaCourt } from './world/stand.js';

// 장면마다 하나씩 있는 미션과 길 위의 감귤 자리. 하지 않아도 여행은 이어지고 점수도 그대로다.
// at: 표시가 뜨는 곳 [x, 높이, z] / 다가가 단추를 누르면 run이 돌고, true를 돌려주면 한 칸 채운다
export const FRUIT = [
  [[-1.4, 27], [1.6, 21], [-0.6, 15], [1.6, -7], [-2, -13], [2.1, -19], [-1.9, -38.5], [1.9, -45]],
  [[0.8, -5], [-2.3, -8.5], [0.6, -15.5], [-2.2, -19.5], [0.6, -24]],
  [[0.9, -4], [-1.4, -10], [0.8, -13.5], [-1.2, -17], [0.9, -23.5]],
  [[-2, -5], [1.8, -9], [-1.8, -14], [1.8, -19], [-2, -23.5]],
  [[1.5, -6], [-1.6, -12], [1.5, -18], [0.9, -40.6], [-1, -47.8]],
  [[2, -6], [-1.4, -10], [2.2, -18], [1.6, -41], [-1.4, -53]],
  [[1.5, -5], [-1.6, -11], [1.7, -17], [-1.2, -23.5]],
  [[1.6, -8.3], [-1.7, -14.9], [1.8, -21.5], [-1.9, -43], [1.8, -50.5]],
  [[2, -6], [-2, -12], [1.8, -18], [-0.7, -40], [0.7, -45.5]],
];
const suitcase = (c) => { const g = K.group(K.mesh(softBox(0.42, 0.62, 0.26, 0.06), paint(c, 0.45), 0, 0.41, 0), contact(0.6, 0.45)); for (const s of [-1, 1]) g.add(K.cyl(0.03, 0.03, 0.03, paint(0x22282b), s * 0.15, 0.05, 0.08, 10), K.cyl(0.009, 0.009, 0.36, paint(0x9aa2a4, 0.4), s * 0.1, 0.88, -0.09, 8), K.box(0.018, 0.5, 0.27, paint(c, 0.6), s * 0.1, 0.41, 0.004)); g.add(K.box(0.24, 0.03, 0.03, paint(0x22282b), 0, 1.06, -0.09)); return g; };
const STAMP = { // 부스마다 받는 것
  '감귤 구이': '따끈한 구운 감귤! 껍질까지 달콤해요.', '오메기떡': '쫀득한 오메기떡을 하나 맛봤어요.', '해녀 부엌': '해녀 삼춘이 뿔소라를 건네며 웃어 주었어요.', '돌하르방 공방': '작은 정으로 돌하르방 코를 콩콩 다듬었어요.', '갈옷 물들이기': '풋감 물에 손수건을 담갔더니 감빛이 스며요.', '제주 메밀': '메밀국수 한 젓가락! 계산대가 낮아 먹기 편해요.', '한라봉 주스': '손잡이 달린 컵에 담긴 한라봉 주스예요.', '바다 책방': '큰 글씨로 된 바다 이야기를 한 쪽 읽었어요.', '무릉 찻집': '귤피차 향이 코끝에 닿아요.', '전통 놀이': '앉은 자리에서 던진 화살이 쏙 들어갔어요!', '귤빛 사진관': '카메라 높이를 낮춰 눈을 맞추고 찰칵!', '섬 그릇 가게': '손끝으로 그릇의 결을 느껴 봤어요.',
};

/** 감귤을 쓰는 보조기기센터. 미션 칸은 채우지 않는다 */
const center = (w, x, z, at, kind, label, r) => ({ x, z, r, at, label, repeat: true, keep: true, async run(c) { await c.shop(kind); return false; }, update(dt, t, p) { w.shopStaff?.userData.wave(t); } });
/** 놀이 수레. 미션 칸은 채우지 않고, 이기면 부품을 받는다. [장면] = [놀이, x, z, 방향, 색, 높이] */
const PLAYS = [['blocks', -4.1, 12, 1.2, 0x2f86a6], ['match', -4.2, -18.4, 1.2, 0xf08a24], ['merge', -3.95, -14.6, 1.2, 0x6f9a52], ['road', -4.3, -10.5, 1.15, 0xd8485a], ['pairs', 3.9, -7, -1.2, 0x8a6fb0], ['puzzle', 4, -13.5, -1.2, 0xe0a030]], NAMES = { blocks: '여행 가방 채우기', match: '감귤 세 개 맞추기', merge: '감귤 키우기', road: '해안도로 잇기', pairs: '제주어 짝 맞추기', puzzle: '그림 조각 맞추기' };
export function playSpots(i, add, w) {
  const p = PLAYS[i]; if (!p) return []; const [id, x, z, ry, c] = p, g = K.at(gameStand(NAMES[id], c, id === 'match' || id === 'merge'), x, z < -32 ? w.yAfter || 0 : w.y0 || 0, z, ry); add(g);
  return [{ x: x - Math.sign(x) * 1.5, z, r: 2.6, at: [x - Math.sign(x) * 0.2, 2.75, z], label: `놀이: ${NAMES[id]}`, repeat: true, keep: true, run: async (q) => { await q.game(id); return false; }, update: (dt, t, to) => g.userData.update(t, to) }];
}
export const MISSIONS = [
  { title: '노란 길을 비워 주세요', goal: '횡단보도 건너편, 점자블록 위에 놓인 여행 가방 세 개의 주인에게 말을 건네요.', where: '공항을 나가 횡단보도를 건너면 보여요', need: 3, done: '노란 길이 이어졌어요. 그대로 앞으로 가면 버스 정류장이에요.',
    build(add) {
      return [[-42, 0xb6503a, 1], [-48, 0x2f86a6, -1], [-54, 0xe0a030, 1]].map(([z, c, s], i) => {
        const bag = K.at(suitcase(c), 0, 0.17, z, 0.2 - i * 0.3), owner = K.at(K.person({ pack: null, height: 1.6 + i * 0.06 }), s * 2.75, 0.16, z - 0.6, -s * 1.2); add(bag, owner); let go = 0;
        return { x: 0, z, r: 2.6, at: [0, 1.45, z], label: '가방 주인에게 말 건네기', block: 0.85, offer: i ? null : { z: -40.5, text: '노란 점자블록 위에 여행 가방이 놓여 있어요. 주인에게 말을 건네 볼까요?', yes: '말 건네기' }, run: (c) => { go = 1; c.toast(['“앗, 여기가 점자블록이었군요!” 가방이 비켜났어요.', '“몰랐어요. 알려 줘서 고마워요!”', '“이제 누구나 따라갈 수 있겠네요.”'][i]); return true; },
          update(dt, t, p) { if (go) { bag.position.x += (s * 2.1 - bag.position.x) * Math.min(1, dt * 2.4); owner.userData.wave(t); } else owner.userData.idle(t); owner.userData.look(p, dt); } };
      });
    } },
  { title: '탈 수 있는 버스 찾기', goal: '도착 안내판을 읽고 표선으로 가는 저상버스를 골라요.', where: '왼쪽 돌담 앞 안내판', need: 1, done: '탈 버스를 찾았어요. 정류장으로 가 볼까요?',
    build(add) {
      const board = textPanel(['버스 도착 안내', '가까이 와서 읽어 보세요'], { w: 1.5, h: 0.7, bg: '#12262b', fg: '#ffd27a', size: 104 }); board.position.set(0, 1.35, 0.05); const g = K.group(board, K.box(1.6, 0.8, 0.07, paint(0x2f3a3e, 0.5), 0, 1.35, 0), K.cyl(0.05, 0.05, 1, paint(0x7f8a8d, 0.4), 0, 0.5, 0), contact(0.7, 0.5)); add(K.at(g, -3.7, 0, -12.5, 1.05));
      return [{ x: -3.2, z: -12, r: 4.7, at: [-3.7, 2.15, -12.5], label: '도착 안내판 읽기', offer: { z: -12.4, text: '왼쪽에 버스 도착 안내판이 있어요. 표선으로 가는 버스를 찾아볼까요?', yes: '안내판 읽기' }, async run(c) {
        for (let n = 0; ; n++) { const a = await c.ask(n ? '표선으로 가고, 휠체어 그림이 있는 버스를 다시 찾아볼까요?' : '표선까지 휠체어로 타고 갈 수 있는 버스는 어느 것일까요?', [['no1', '표선 방면 · 계단 있는 버스 · 1분 뒤'], ['yes', '표선 방면 · 휠체어 그림 저상버스 · 4분 뒤'], ['no2', '성산 방면 · 휠체어 그림 저상버스 · 2분 뒤']]); if (a === 'yes') break; sfx('again'); c.toast(a === 'no1' ? '이 버스에는 계단이 있어요.' : '이 버스는 다른 마을로 가요.'); }
        c.toast('맞아요! 바닥이 낮고 경사판이 나오는 버스예요.'); return true; } }];
    } },
  { title: '감귤 상자 배달', goal: '이웃의 감귤 상자를 무릎에 싣고 할머니께 가져다드려요.', where: '왼쪽 돌담 앞에서 손을 흔드는 이웃', need: 2, done: '이번에는 내가 도움을 건넸어요.',
    build(add, w) {
      const from = K.at(K.person({ top: 0x5b7a55, hat: 'straw', height: 1.7, pack: null }), -3.9, 0, -6.6, 1.3), gran = K.at(K.person({ elder: true, cane: true, top: 0xd8b7a2, style: 'perm', height: 1.5, pack: null }), -3.7, 0, -21, 1.2), box = tangerineBox(), got = tangerineBox(), stool = K.box(0.6, 0.4, 0.44, paint(0x9c7142, 0.9), -3.4, 0.2, -7.7), table = K.box(0.7, 0.42, 0.5, paint(0x9c7142, 0.9), -3.6, 0.21, -22.2); box.position.set(-3.4, 0.4, -7.7); got.position.set(-3.6, 0.42, -22.2); got.visible = false; add(from, gran, box, got, stool, table); let step = 0;
      return [{ x: -3, z: -7.3, r: 2.5, at: [-3.4, 1.35, -7.7], label: '감귤 상자 싣기', run: (c) => { step = 1; box.visible = false; c.wear('carry', true); c.toast('“저 앞 할머니께 부탁해요!” 상자를 무릎에 실었어요.'); return true; }, update(dt, t, p) { step ? from.userData.idle(t) : from.userData.wave(t); from.userData.look(p, dt); } },
        { x: -3, z: -21.3, r: 2.6, at: [-3.7, 2, -21], label: '감귤 상자 건네기', ready: () => step === 1, run: (c) => { step = 2; got.visible = true; c.wear('carry', false); c.toast('“아이고, 고마워라! 하나 먹고 가요.”'); return true; }, update(dt, t, p) { step === 2 ? gran.userData.wave(t) : gran.userData.idle(t); gran.userData.look(p, dt); } }, center(w, 1.2, -8, [5.6, 2.6, -8], 'at', '보조기기센터 들르기', 4.4)];
    } },
  { title: '핸드컨트롤 연습', goal: '손잡이를 당겨 출발하고, 밀어서 멈춰 봐요.', where: '오른쪽 연습대', need: 1, done: '손끝으로 달릴 준비가 끝났어요.',
    build(add) {
      const g = K.group(K.box(0.7, 0.72, 0.4, paint(0x2f3a3e, 0.6), 0, 0.36, 0), K.at(K.mesh(new THREE.TorusGeometry(0.19, 0.02, 10, 32), paint(0x1b1f21, 0.6)), 0, 0.98, 0.1), K.cyl(0.018, 0.018, 0.34, paint(0xaab2b4, 0.3, { metalness: 0.6 }), -0.27, 0.9, 0.12, 10), K.mesh(new THREE.SphereGeometry(0.042, 16, 12), paint(0xd9342b, 0.4), -0.27, 1.09, 0.12), contact(1, 0.7)); g.children[1].rotation.x = -0.5; const s = textPanel(['핸드컨트롤 연습대', '밀면 멈추고 당기면 달려요'], { w: 1.4, h: 0.5, bg: '#2b6f77', size: 100 }); s.position.set(0, 1.62, -0.12); g.add(s, K.cyl(0.03, 0.03, 1.5, paint(0x7f8a8d), 0, 0.75, -0.16)); add(K.at(g, 3.7, 0, -15.5, -0.95));
      return [{ x: 3.1, z: -15, r: 2.6, at: [3.7, 2.15, -15.5], label: '손잡이 연습하기', run: (c) => c.drive() }];
    } },
  { title: '이름을 잃은 물건', goal: '', where: '전시실 안 진열대', need: 3, done: '물건마다 제 이름을 찾았어요.', clues: ['샘에서 길은 물을 등에 지고 나르던 것은 무엇일까요?', '해녀가 바다에서 숨을 고를 때 몸을 기대던 것은?', '대나무로 엮어 짐도 담고 아기도 눕히던 것은?'],
    build(add, w) {
      const answer = ['허벅', '테왁', '구덕'], names = ['허벅', '테왁', '옹기', '돌하르방', '구덕', '허벅', '테왁', '옹기'], found = [];
      return [center(w, -2, -10, [-5.2, 2.6, -10], 'tech', '보조공학센터 들르기', 3.2), ...names.map((n, i) => { const s = i % 2 ? 1 : -1, z = -35.2 - i * 3.6; return { x: s * 2.7, z: z + 0.2, r: 2.05, at: [s * 3.5, 2.3, z], label: '이 물건 고르기', repeat: true, ready: () => found.length < 3 && !found.includes(n), run: (c) => { if (answer[c.count()] === n) { found.push(n); c.toast(`맞아요, ${n}이에요!`); return true; } sfx('again'); c.toast(`이건 ${n}${n === '옹기' ? '예요. 곡식과 장을 담던 그릇이죠.' : n === '돌하르방' ? '이에요. 마을을 지키던 돌이죠.' : '이에요. 다른 물건도 살펴볼까요?'}`); return false; } }; })];
    } },
  { title: '그림 앞에서 숨 고르기', goal: '조용한 의자 옆에서 천천히 세 번 숨을 쉬어요.', where: '안쪽 왼쪽 의자', need: 1, done: '마음이 고요해졌어요.',
    build: () => [{ x: -1.4, z: -46.4, r: 2.4, at: [-1.9, 1.5, -48], label: '숨 고르기', run: (c) => c.breathe() }] },
  { title: '모두 함께 5km', goal: '출발선에 서서 해안도로를 함께 달려요. 몇 등이든 상이 있어요.', where: '말뚝 문을 지나 주황색 출발문', need: 1, done: '완주 메달을 목에 걸었어요!',
    build: (add, w) => [center(w, 2.9, -9.5, [5, 3.3, -9.5], 'tent', '달리기 전에 보조기기 점검하기', 2.7)] },
  { title: '부스 도장 세 개', goal: '마음에 드는 부스 세 곳에 들러 도장을 받아요.', where: '길 양쪽 부스 어디든', need: 3, done: '도장 세 개를 모두 모았어요.',
    build(add, w) {
      const list = w.stalls.map((b) => { const s = Math.sign(b.position.x), z = b.position.z, n = b.userData.name; return { x: s * 4.3, z, r: 2.5, at: [s * 4.7, 3.25, z], label: `${n} 들르기`, run: (c) => { b.userData.greet(); c.toast(STAMP[n]); return true; } }; });
      list.push({ x: 2, z: -53.5, r: 1.9, at: [2.4, 1.7, -54.2], label: '북 장단 맞추기', run: (c) => c.gauge({ title: '북 장단 맞추기', text: '둥근 표시가 색칠한 칸에 올 때 북을 쳐 주세요. 놓칠 때마다 칸이 넓어져요.', button: '둥!', low: '덩', high: '덕', drum: true, say: ['덩!', '덩 덕!', '덩 덕 쿵덕! 모두가 손뼉을 칩니다.'] }) });
      const d = K.group(K.mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 26), paint(0xb9432b, 0.6), 0, 0.45, 0), K.cyl(0.285, 0.285, 0.52, paint(0xf0e4c8, 0.9), 0, 0.45, 0, 26), K.cyl(0.32, 0.32, 0.05, paint(0x2f3a3e), 0, 0.22, 0, 26), contact(0.8, 0.8)); add(K.at(d, 2.4, 0, -54.2));
      let heard = false; list.push({ x: 0, z: -56, r: 2.3, at: [0, 2.3, -57.6], label: '해녀 삼춘 공연 보기', repeat: true, keep: true, async run(c) { const all = await window.__game.show.open(); if (all) { c.toast(heard ? '또 들어도 참 좋은 소리예요.' : '끝까지 함께 들었어요! 삼춘들이 감귤 3개를 쥐여 주었어요.'); if (!heard) window.__game.play.earn(3); } if (all && !heard) { heard = true; return true; } return false; } },
        { x: -2.8, z: -53, r: 1.7, at: [-3.9, 1.7, -53.2], label: '무대 모형 만져 보기', repeat: true, keep: true, run: (c) => { c.toast('손끝으로 반달 모양 마루와 둘러앉은 삼춘들의 자리를 읽었어요. 이제 무대가 머릿속에 그려져요.'); return false; } });
      const cookery = K.at(kitchen(), 5.1, 0, -44.7, -1.5); add(cookery, K.at(bocciaCourt(), -5.8, 0, -50.8, 0));
      list.push({ x: 2.9, z: -44.7, r: 2.2, at: [4.2, 2.95, -44.7], label: '빙떡·기름떡 만들기', repeat: true, keep: true, async run(c) { const a = await c.ask('“혼저 옵서! 어떤 거 멩글아 보쿠과?” (어서 오세요! 어떤 것을 만들어 볼까요?)', [['bingtteok', '빙떡: 메밀전에 무나물을 넣어 돌돌'], ['gireumtteok', '기름떡: 별 모양으로 지져 설탕 솔솔'], ['no', '구경만 할게요']]); if (a !== 'no' && (await c.game(a))) c.toast(a === 'bingtteok' ? '빙떡을 한입! 담백하고 아삭해요.' : '기름떡을 한입! 쫀득하고 달콤해요.'); return false; }, update: (dt, t, to) => cookery.userData.update(t, to) });
      list.push({ x: -2.9, z: -50.2, r: 2, at: [-4.9, 1.6, -50.2], label: '놀이: 모두의 보치아', repeat: true, keep: true, async run(c) { await c.game('boccia'); return false; } });
      list.push({ x: -2.9, z: -44.4, r: 2.8, at: [-4.4, 3.1, -44.6], label: '무장애 서비스센터 들르기', repeat: true, ready: () => w.fixed.visible, async run(c) {
        const a = await c.ask('“어서 오세요! 무엇이 필요하세요?” 접근성 매니저가 물어요.', [['push', '무대 앞까지 함께 가기'], ['check', '휠체어 충전하고 바퀴 점검하기'], ['guide', '큰 글자 안내도 받기'], ['bye', '둘러보기만 할게요']]);
        if (a === 'push') w.escort(); if (a !== 'bye') sfx('ok'); c.toast({ push: '“밀어 드릴게요. 멈추고 싶으면 말씀하세요.”', check: '배터리를 채우고 바퀴에 공기도 넣었어요. 한결 가볍게 굴러가요!', guide: '큰 글자와 그림으로 된 안내도예요. 쉼터와 화장실 자리도 있어요.', bye: '“필요하면 언제든 오세요!”' }[a]); return false; } }); return list;
    } },
  { title: '바다에 둥실, 노을 사진', goal: '물가까지 가서 노을을 사진에 담아요. 바다에도 들어가 볼 수 있어요.', where: '모래밭 끝, 물가', need: 1, done: '오늘의 바다가 사진 한 장에 담겼어요.', photo: -44,
    build: (add, w) => [{ x: 0, z: -50, r: 3.4, at: [0, 2.1, -54.5], label: '노을 사진 찍기', run: (c) => { c.photo(); return false; } },
      { x: 2.8, z: -20.6, r: 2.1, at: [4.2, 2.05, -21.2], label: '해변용 휠체어 사진 보기', repeat: true, keep: true, async run(c) { await c.picture(); return false; } },
      { x: 2.9, z: -40.2, r: 2.7, at: [4.4, 3, -40.5], label: '무장애 해변 서비스센터 들르기', repeat: true, keep: true, ready: () => w.fixed.visible, async run(c) {
        const on = w.riding(), a = await c.ask('“어서 오세요! 무엇이 필요하세요?” 접근성 매니저가 물어요.', [on ? ['shade', '그늘에서 잠깐 쉬기'] : ['chair', '해변용 휠체어로 갈아타기'], ['photo', '해변용 휠체어 사진 보기'], ['info', '물놀이 안내 듣기'], ['bye', '둘러보기만 할게요']]);
        if (a === 'photo') { await c.picture(); return false; } if (a === 'chair') { c.wear('beach', true); w.escort(); } if (a !== 'bye') sfx('ok');
        c.toast({ chair: '매니저가 뒤에서 밀어 드려요. 이대로 물에도 들어갈 수 있어요!', shade: '줄무늬 그늘 아래에서 숨을 돌렸어요.', info: '구명조끼를 입고, 매니저와 함께, 허리 깊이까지만 들어가요.', bye: '“필요하면 언제든 오세요!”' }[a]); return false; } }] },
];
