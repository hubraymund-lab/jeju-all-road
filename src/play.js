import * as THREE from 'three';
import { FRUIT, MISSIONS, playSpots } from './missions.js';
import { paint, contact } from './world/materials.js';
import { once } from './world/jeju.js';
import { options, noteHTML } from './ui.js';
import { sfx } from './sfx.js';
import { drivePractice } from './drive.js';
import { GAMES } from './games.js';
import { createParts } from './parts.js';
import { MAIN } from './scenes/index.js';

// 놀이 요소: 길 위의 감귤 모으기, 장면마다 미션 하나, 도장, 여행 사진. 놓쳐도 실패가 아니고 '이어진 길' 점수와 따로 센다.
const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms));
function tangerine() {
  const g = new THREE.Group(), fruit = new THREE.Mesh(once('fruitGeo', () => new THREE.SphereGeometry(0.17, 22, 16).scale(1, 0.86, 1)), once('fruitMat', () => paint(0xf08a24, 0.42, { emissive: 0xc24a00, emissiveIntensity: 0.35 }))), leaf = new THREE.Mesh(once('fruitLeaf', () => new THREE.SphereGeometry(0.1, 10, 6).scale(1, 0.12, 0.5).translate(0.085, 0.165, 0)), once('fruitLeafMat', () => paint(0x3f7a36, 0.6))), spin = new THREE.Group();
  fruit.castShadow = true; spin.add(fruit, leaf); spin.position.y = 0.72; g.add(spin, contact(0.5, 0.5)); g.userData.spin = spin; return g;
}
function marker() {
  const g = new THREE.Group(), pin = new THREE.Mesh(once('pinGeo', () => new THREE.OctahedronGeometry(0.15).scale(0.8, 1.25, 0.8)), once('pinMat', () => new THREE.MeshBasicMaterial({ color: 0xffd23f, fog: false }))), rim = new THREE.Mesh(once('pinRim', () => new THREE.OctahedronGeometry(0.19).scale(0.8, 1.25, 0.8)), once('pinRimMat', () => new THREE.MeshBasicMaterial({ color: 0x20282b, side: THREE.BackSide, fog: false }))); g.add(pin, rim); return g;
}

/** 폰에는 없는 글쇠 이름을 화면 단추 이름으로 바꾸고, 키보드 설명은 뺀다 */
const touchWords = (how) => (document.body.classList.contains('phone') ? how.filter(([k]) => k !== '키보드').map(([k, t]) => [{ E: '단추', Esc: '나가기', '1 2 3': '고르기', 화살표: '자리', 엔터: '놓기' }[k] || k, t]) : how);
export function createPlay({ S, C, ui, me, chapters, wear, shoot }) {
  const quests = chapters.map((c, i) => c.mission || MISSIONS[i]), P = C.play, api = {}, total = FRUIT.flat().length, places = () => MAIN + (window.__game?.tour.seen.size || 0), main = () => [...stamps].filter((i) => i < MAIN).length; let taken = {}; const won = new Set(); let fruit = 0, picked = 0, stamps = new Set(), photos = new Map(), spots = [], fruits = [], pins = [], count = 0, near = null, busy = false, m = null, at = -1, world = null, toastT = 0, leaving = [], passed = false;
  const ctx = {
    count: () => count, wear, game: (id) => game(id), shop: (kind) => window.__game.gear.open(kind), toast: (t) => api.toast(t), photo: () => api.photo(),
    async ask(text, items) { const back = S.mode; S.mode = 'dialog'; S.speed = 0; const a = await ui.ask(text, items); S.mode = back === 'dialog' ? 'drive' : back; return a; },
    /** 막대 위를 오가는 표시를 초록 칸에 맞춘다. 놓칠 때마다 칸이 넓어져 누구나 끝낼 수 있다 */
    gauge({ title, text, button, low, high, say, drum }) {
      return mini(title, text, (body, done, tell) => {
        body.innerHTML = `<div class="gauge" aria-hidden="true"><i class="zone"></i><i class="mark"></i></div><div class="ends"><span>${low}</span><span>${high}</span></div><button type="button" class="primary big">${button}</button>`;
        const zone = body.querySelector('.zone'), mark = body.querySelector('.mark'), b = body.querySelector('button'); let hit = 0, w = P.gauge.zone, z = 0.62, v = 0, t0 = performance.now(), live = true;
        const place = () => { z = Math.max(0, Math.min(z, 1 - w)); zone.style.left = `${z * 100}%`; zone.style.width = `${w * 100}%`; }; place(); const period = P.gauge.period * (options.slow ? P.gauge.slow : 1) * 1000;
        const run = (now) => { if (!live) return; v = 0.5 - 0.5 * Math.cos((now - t0) / period * Math.PI * 2); mark.style.left = `${v * 100}%`; requestAnimationFrame(run); }; requestAnimationFrame(run);
        b.onclick = () => { if (hit >= 3) return; if (v >= z - 0.02 && v <= z + w + 0.02) { hit++; sfx(drum ? 'drum' : 'ok'); tell(`${say[hit - 1]} (${hit}/3)`); w = P.gauge.zone; z = [0.62, 0.12, 0.4][hit % 3]; if (hit === 3) { live = false; setTimeout(() => done(true), 700); } } else { sfx('again'); w = Math.min(1, w + P.gauge.grow); z = Math.max(0, Math.min(1 - w, z - P.gauge.grow / 2)); tell('조금 넓혀 둘게요. 한 번 더!'); } place(); };
        return { focus: b, stop: () => { live = false; } };
      });
    },
    /** 핸드컨트롤: 당겨서 출발하고 밀어서 멈춘다. 시간 제한이 없다 */
    drive() { return mini('핸드컨트롤 연습', '발 대신 손으로 운전하는 차예요. 손잡이를 몸 쪽으로 당기면 달리고, 앞으로 밀면 멈춰요. 시간 제한이 없으니 천천히 해 보세요.', drivePractice); },
    /** 실제 해변용 휠체어 사진 */
    picture() { return mini('해변용 휠체어', '넓은 풍선 바퀴는 모래에 빠지지 않고, 주황 팔걸이는 부표가 되어 물에 떠요. 뒤에서 함께 미는 사람이 있으면 바다까지 들어갈 수 있어요.', (body) => { body.innerHTML = '<img class="real" src="assets/photo/beach-chair.jpg" alt="파란 줄무늬 천 의자에 노란 풍선 바퀴 세 개와 주황색 부표 팔걸이가 달린 해변용 휠체어 두 대"><p class="credit">실제 해변용 휠체어 사진</p>'; return {}; }, '닫기'); },
    /** 원이 커지면 들이쉬고 작아지면 내쉰다. 누를 것이 없다 */
    breathe() {
      return mini('숨 고르기', '원이 커질 때 들이쉬고, 작아질 때 내쉬어 보세요. 가만히 있어도 이어집니다.', (body, done, tell) => {
        body.innerHTML = '<div class="breath" aria-hidden="true"><i></i></div>'; const c = body.querySelector('i'), sec = P.breath * (options.slow ? 1.4 : 1); c.style.transition = options.calm ? 'none' : `transform ${sec}s ease-in-out`; let live = true;
        (async () => { await wait(500); for (let i = 1; i <= 3 && live; i++) { tell(`들이쉬어요 (${i}/3)`); c.classList.add('in'); await wait(sec * 1000); if (!live) return; tell(`내쉬어요 (${i}/3)`); c.classList.remove('in'); await wait(sec * 1000); } if (live) done(true); })();
        return { stop: () => { live = false; } };
      });
    },
  };
  function mini(title, text, make, close = '그만하고 여행 계속하기') {
    $('miniStop').textContent = close;
    const d = $('mini'); $('miniTitle').textContent = title; $('miniText').textContent = text; const msg = $('miniSay'); msg.textContent = ''; $('miniStop').hidden = false; $('miniBody').className = ''; $('miniBody').innerHTML = ''; const back = S.mode === 'dialog' || S.mode === 'fit' ? 'drive' : S.mode; S.mode = 'dialog'; S.speed = 0;
    return new Promise((ok) => { let over = false; const end = (v) => { if (over) return; over = true; game.stop?.(); d.oncancel = null; d.close(); S.mode = back; ok(v); }; const game = make($('miniBody'), end, (t) => { msg.textContent = t; }); const leave = () => end(!!game.won?.()); $('miniStop').onclick = leave; d.oncancel = (e) => { e.preventDefault(); leave(); }; d.showModal(); (game.focus || $('miniStop')).focus(); });
  }
  /** 하는 방법 카드. how = [[누를 것, 설명], …]. 시작하면 true */
  function card({ title, text, how, ok = '시작하기', close = '그만두기', art = '' }) {
    return mini(title, text, (body, done) => { body.innerHTML = `${art}<h3 class="howto">이렇게 해요</h3><ol class="howto">${touchWords(how).map(([k, t]) => `<li>${k ? `<kbd>${k}</kbd>` : ''}<span>${t}</span></li>`).join('')}</ol><button type="button" class="primary big">${ok}</button>`; const b = body.querySelector('button'); b.onclick = () => done(true); return { focus: b }; }, close);
  }
  /** 놀이 한 판: 하는 방법 → 감귤 내기 → 놀이 → 부품. 감귤이 모자라면 이웃이 나눠 준다 */
  async function game(id) {
    const g = GAMES[id], Q = C.games, short = Math.max(0, Q.cost - fruit), first = !won.has(id); S.mode = 'drive';
    if (!(await card({ title: g.title, text: `${g.text} ${first ? '처음 이기면 휠체어 부품을 하나 받아요.' : `이번에 이기면 감귤 ${Q.again}개를 받아요.`}`, how: g.how, ok: short ? `이웃에게 감귤 ${short}개 받고 ${g.ok || '시작하기'}` : `감귤 ${Q.cost}개 내고 ${g.ok || '시작하기'}`, close: '다음에 하기' }))) return false;
    if (short) { fruit += short; api.toast(`이웃이 감귤 ${short}개를 나눠 줬어요.`); } fruit -= Q.cost; draw(); let now = null; api.playing = id; const got = await mini(g.title, '', (b, d, t) => (now = api.now = g.make(b, d, t)), '그만하고 여행 계속하기'); api.playing = null; api.now = null; if (!got) { fruit += Q.cost; draw(); api.toast(`감귤 ${Q.cost}개를 돌려받았어요. 언제든 다시 오세요.`); return false; }
    if (first && !parts.full) { won.add(id); parts.gain(); await parts.open(); } else { won.add(id); fruit += Q.again; picked += Q.again; draw(); api.toast(`또 해냈어요! 감귤 ${Q.again}개를 받았어요.`); } return true;
  }
  /** 미션 자리를 모르고 지나칠 때 한 번만 묻는다 */
  async function offer(s) { s.offered = busy = true; near = null; $('act').hidden = true; const w = world, a = await ctx.ask(s.offer.text, [['look', s.offer.yes], ['pass', '그냥 지나가기']]); if (w !== world) return; busy = false; if (a === 'look') { near = s; await api.act(); } }
  /** 앞 장면의 알림을 치운다 */
  function clear() { toastT = 0; for (const k of ['toast', 'stampPop', 'snap', 'act']) $(k).hidden = true; }
  const goal = () => (m.clues ? m.clues[Math.min(count, m.clues.length - 1)] : m.goal);
  function draw() {
    const all = stamps.has(at); $('quest').classList.toggle('done', all); $('questTitle').textContent = m.title; $('questGoal').textContent = all ? `완료! ${m.done}` : goal(); $('questWhere').textContent = all ? '' : m.where; $('questCount').textContent = `${Math.min(count, m.need)}/${m.need}`;
    $('fruitCount').textContent = fruit; $('stampCount').textContent = stamps.size; document.querySelectorAll('.of').forEach((o) => { o.textContent = Math.max(places(), stamps.size); });
  }
  function fill() { count++; if (count >= m.need && !stamps.has(at)) { stamps.add(at); sfx('stamp'); if (!parts.full) { parts.gain(); setTimeout(() => api.toast('부품을 하나 받았어요! ' + (document.body.classList.contains('phone') ? '메뉴에서 ' : '') + '‘부품 달기’를 누르면 휠체어가 좋아져요.'), 2600); } $('stampPop').textContent = m.title; $('stampPop').hidden = false; clearTimeout(fill.t); fill.t = setTimeout(() => { $('stampPop').hidden = true; }, P.stampSec * 1000); } else sfx('ok'); draw(); }

  const parts = createParts({ C, play: api });
  Object.defineProperties(api, Object.getOwnPropertyDescriptors({
    get state() { return { fruit, picked, stamps: stamps.size, photos: photos.size, count, spots: spots.length, near: near?.label || '' }; }, get fruit() { return fruit; }, /** 감귤을 쓴다. 모자라면 false */ pay(n) { if (fruit < n) return false; fruit -= n; draw(); return true; }, earn(n) { fruit += n; picked += n; draw(); }, stamp() { if (count < m.need) { count = m.need - 1; fill(); } }, get spots() { return spots; }, get mission() { return m; }, get busy() { return busy; },
    game, parts, playing: null, now: null, get won() { return won.size; },
    reset() { parts.reset(); won.clear(); fruit = picked = 0; stamps = new Set(); photos = new Map(); taken = {}; }, /** 첫 화면에서는 모두 감춘다 */ hide() { clear(); $('noted').hidden = $('quest').hidden = $('btnPhoto').hidden = true; },
    enter(i) {
      clear(); if (i !== at + 1) $('noted').hidden = true; /* 이어서 가는 장면에서만 기록 카드를 남겨 둔다 */ at = i; passed = false; m = quests[i]; count = stamps.has(i) ? m.need : 0; near = null; busy = false; world = S.world; leaving = []; const w = S.world, root = new THREE.Group(); w.root.add(root); const add = (...o) => root.add(...o);
      const had = taken[i] ??= new Set(); fruits = (chapters[i].fruit || FRUIT[i]).map((q, n) => [...q, n]).filter((q) => !had.has(q[2])).map(([x, z, n]) => { const g = tangerine(); g.userData.n = n; g.position.set(x, z < -32 ? w.yAfter || 0 : w.y0 || 0, z); add(g); return g; });
      spots = [...m.build(add, w), ...playSpots(i, add, w)].map((s) => { const p = marker(); p.position.set(...s.at); add(p); return { ...s, pin: p, used: false }; }); draw();
    },
    mini, card, get ctx() { return ctx; },
    /** 마라톤 길 위의 감귤 */
    scatter(list, root) { return list.map((p) => { const g = tangerine(); g.position.set(p.x, p.y, p.z); root.add(g); return g; }); },
    /** 다음 미션 자리가 가까운가. 폰에서 미션 설명을 늦지 않게 펼친다 */
    get soon() { return !stamps.has(at) && spots.some((s) => !s.used && !s.keep && !s.repeat && S.z - s.z > 0 && S.z - s.z < P.soon); },
    /** 방금 기록한 제안 카드를 잠깐 보여 준다 */
    noted(ch, n) { const c = $('noted'); c.innerHTML = `<b>제안 기록 ${n}장째 · ${ch.title}</b>${noteHTML(ch)}<p>${document.body.classList.contains('phone') ? '메뉴의 ‘제안 기록’' : '위쪽 ‘기록’'}에서 다시 볼 수 있어요.</p>`; c.hidden = false; sfx('ok'); clearTimeout(api.noted.t); api.noted.t = setTimeout(() => { c.hidden = true; }, P.notedSec * (options.slow ? 1.7 : 1) * 1000); },
    toast(text) { const t = $('toast'); t.textContent = text; t.hidden = false; toastT = P.toastSec * (options.slow ? 1.7 : 1); },
    async act() {
      const s = near; if (!s || busy || S.mode !== 'drive') return false; busy = true; $('act').hidden = true; const here = at, got = await s.run(ctx); busy = false; if (here !== at) return true; if (got) { if (!s.repeat) s.used = true; fill(); } return true;
    },
    photo() {
      if (!['drive', 'cross', 'arrive', 'finale', 'sea', 'race', 'ride', 'show', 'tour'].includes(S.mode) || !chapters[S.i]) return; const src = shoot(), c = document.createElement('canvas'), k = Math.min(1, 960 / src.width); c.width = Math.round(src.width * k); c.height = Math.round(src.height * k); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
      photos.set(S.i, c.toDataURL('image/jpeg', 0.86)); sfx('shutter'); const p = $('snap'); p.querySelector('img').src = photos.get(S.i); p.querySelector('span').textContent = `${chapters[S.i].title} 사진을 남겼어요 (${photos.size}장)`; p.hidden = false; clearTimeout(api.photo.t); api.photo.t = setTimeout(() => { p.hidden = true; }, P.toastSec * 1000);
      if (m.photo !== undefined && at === S.i && S.z < m.photo && !stamps.has(at)) { spots.forEach((s) => { if (!s.keep) s.used = true; }); fill(); }
    },
    update(dt, t) {
      const on = S.world === world && ['drive', 'cross', 'dialog', 'arrive'].includes(S.mode); $('quest').hidden = !on; $('btnPhoto').hidden = !on; if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').hidden = true; } if (!on) { if (S.mode === 'sea' || S.mode === 'finale' || S.mode === 'race' || S.mode === 'ride' || S.mode === 'show' || S.mode === 'tour') spots.forEach((s) => { s.pin.visible = false; }); if (!['sea', 'race', 'ride', 'show', 'tour'].includes(S.mode)) $('act').hidden = true; else $('btnPhoto').hidden = false; near = null; if (S.mode === 'view') $('toast').hidden = true; return; }
      const p = me.position;
      for (const g of [...fruits]) { const u = g.userData.spin; if (!options.calm) { u.rotation.y = t * 1.6 + g.position.z; u.position.y = 0.72 + Math.sin(t * 2.2 + g.position.z) * 0.05; } if ((S.mode === 'drive' || S.mode === 'cross') && Math.hypot(g.position.x - p.x, g.position.z - p.z) < P.reach + parts.feel.reach) { taken[at].add(g.userData.n); fruits.splice(fruits.indexOf(g), 1); leaving.push({ g, u: 0 }); fruit++; picked++; sfx('pick', 4 - fruits.length); draw(); const c = $('fruitCount').parentNode; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
      for (const l of [...leaving]) { l.u += dt / 0.45; l.g.position.y += dt * 2.4; l.g.scale.setScalar(Math.max(0.001, 1 - l.u)); if (l.u >= 1) { l.g.visible = false; leaving.splice(leaving.indexOf(l), 1); } }
      const full = stamps.has(at); let best = null, bd = 1e9;
      for (const s of spots) { s.update?.(dt, t, p); const open = !s.used && (s.ready ? s.ready() : true), d = Math.hypot(s.x - p.x, s.z - p.z); s.pin.visible = open && !full && Math.abs(s.z - p.z) < P.see; s.pin.rotation.y = options.calm ? 0 : t * 1.4; s.pin.position.y = s.at[1] + (options.calm ? 0 : Math.sin(t * 2.4 + s.z) * 0.07); if (open && d < s.r && d < bd) { best = s; bd = d; }
        if (s.block && !s.used && S.mode === 'drive' && Math.hypot(s.x - S.x, s.z - S.z) < s.block + 0.5) { S.x += (S.x >= s.x ? 1 : -1) * dt * 2.6 * Math.min(1, Math.abs(S.speed) + 0.2); } } // 가방 앞에서는 옆으로 비켜 간다
      if (S.mode === 'drive' && !busy && !full && S.speed > 0.3) {
        const o = spots.find((s) => s.offer && !s.used && !s.offered && S.z < s.offer.z); if (o) { offer(o); return; }
        const own = spots.filter((s) => !s.keep && !s.repeat); if (!passed && at < MAIN && own.length >= m.need && own.every((s) => s.used || S.z < s.z - P.passed)) { passed = true; api.toast('이 미션은 남겨 두어도 괜찮아요. 왼쪽 위 ‘뒤로’를 누르면 이 장소를 다시 해 볼 수 있어요.'); }
      }
      const show = S.mode === 'drive' && !busy ? best : null; if (show !== near) { near = show; $('act').hidden = !near; if (near) { $('actLabel').textContent = near.label; ui.hint(''); } } else if (near && $('act').hidden) $('act').hidden = false;
    },
    /** 여행을 마칠 때: 칭호, 도장판, 사진첩 */
    ending(cards) {
      clear();
      const T = [[main() === MAIN, '모두의 길 지기', '도장을 모두 모았어요'], [cards >= places(), '길을 잇는 기록가', '들른 곳을 모두 기록했어요'], [window.__game.tour.seen.size >= 3, '섬 한 바퀴 여행자', `관광지 ${window.__game.tour.seen.size}곳에 들렀어요`], [picked >= total, '감귤 부자', `감귤을 ${picked}개나 모았어요`], [picked >= total / 2 && picked < total, '감귤 나들이꾼', `감귤을 ${picked}개 모았어요`], [photos.size >= 5, '길 위의 사진가', `사진을 ${photos.size}장 남겼어요`], [stamps.size >= 3 && main() < MAIN, '다정한 이웃', `미션 ${stamps.size}개를 함께했어요`]].filter((q) => q[0]); if (!T.length) T.push([1, '바람 따라 여행자', '내 속도로 구름 위까지 왔어요']);
      $('titles').innerHTML = T.map(([, a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('');
      $('stamps').innerHTML = quests.map((q, i) => (i >= MAIN && !window.__game.tour.seen.has(i) ? '' : `<li class="${stamps.has(i) ? 'on' : ''}"><b>${chapters[i].title}</b><span>${q.title}</span><em>${stamps.has(i) ? '도장 받음' : '다음 여행에서'}</em></li>`)).join('');
      $('album').innerHTML = [...photos].sort((a, b) => a[0] - b[0]).map(([i, src]) => `<figure><img src="${src}" alt="${chapters[i].title}에서 찍은 여행 사진"><figcaption>${chapters[i].title}<a href="${src}" download="제주-모두의-길-${i + 1}.jpg">저장</a></figcaption></figure>`).join('') || '<p>이번에는 사진이 없어요. 여행 중에 P 키나 사진 단추를 누르면 여기에 모입니다.</p>';
      $('tripSum').textContent = `감귤 ${picked}개, 도장 ${stamps.size}/${places()}개, 사진 ${photos.size}장, 놀이 ${won.size}가지. 함께한 보조기기: ${window.__game.gear.info.name}`;
    },
  }));
  $('act').onclick = () => (S.mode === 'sea' ? window.__game.sea.act() : S.mode === 'race' ? window.__game.race.act() : S.mode === 'tour' ? window.__game.tour.act() : S.mode === 'ride' ? true : S.mode === 'show' ? window.__game.show.act() : api.act()); $('btnPhoto').onclick = () => api.photo(); return api;
}
