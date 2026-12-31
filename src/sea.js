import { sfx } from './sfx.js';
import { options } from './ui.js';
import { AREA, floorAt } from './world/reef.js';

// 표선 바다 물놀이: 물가 → 해변용 휠체어로 물에 뜨기 → 스노클링·서핑 고르기 → 노을 사진.
// 시간 제한도 실패도 없다. 어느 것이든 건너뛸 수 있고 점수에 영향을 주지 않는다.
const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), DEEP = -40;
const UP = () => (document.body.classList.contains('phone') ? '앞으로' : '↑'); // 폰에는 ↑ 단추 대신 '앞으로' 단추가 있다
export function createSea({ S, C, ui, me, play, wear, keys, light, finish }) {
  const A = C.sea; let task = null, view = null, afloat = false, quit = false, canQuit = false, big = 0, did = new Set(); const at = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, side: 0, v: 0, spin: 0 }, eye = { x: 0, y: 0, z: 0, yaw: 0 }; let trick = null;
  /** fn(dt, 지난 시간)이 true를 돌려줄 때까지 매 장면 부른다 */
  const run = (fn) => new Promise((ok) => { task = { fn, ok, t: 0 }; }), rest = (sec) => run((dt, t) => t > sec * (options.slow ? 1.5 : 1));
  /** 화면이 어두워진 사이에 장면을 바꾼다 */
  const cut = async (fn) => { button(''); await run((dt) => { S.fade = Math.min(1.15, S.fade + dt * 3.9); return S.fade >= 1.1; }); fn(); };
  function button(label) { canQuit = !!label; quit = false; $('act').hidden = !label; if (label) $('actLabel').textContent = label; }
  const W = () => S.world.sea, slow = () => (options.slow ? C.player.slowFactor : 1);
  /** 왼쪽 안내판. 무엇을 하는지, 얼마나 했는지, 무엇을 누르는지 늘 보여 준다 */
  function panel(title, keysText) { $('sea').hidden = !title; document.body.classList.toggle('diving', !!title); if (!title) return; $('seaTitle').textContent = title; $('seaKeys').textContent = keysText; $('seaList').innerHTML = ''; $('seaGoal').textContent = ''; $('seaCount').textContent = ''; }
  const put = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
  $('seaQuit').onclick = () => { if (S.mode === 'tour') { window.__game.tour.quit(); $('seaQuit').blur(); return; } if (S.mode === 'show') { window.__game.show.leave(); return; } quit = true; $('seaQuit').blur(); };
  const steer = (dt, speed, lim) => { const want = keys.right - keys.left; at.side += (want - at.side) * Math.min(1, dt * 4); at.x = clamp(at.x + at.side * speed * slow() * dt, -lim, lim); };

  async function shore() {
    S.mode = 'sea'; S.speed = 0; S.swam = true; button(''); ui.hint(''); did = new Set(); at.x = 0; const own = !S.wear.beach;
    const a = await ui.ask(own ? '물가에 닿았어요. 접근성 매니저가 물에 뜨는 해변용 휠체어를 가지고 왔습니다. 바다에 들어가 볼까요?' : '물가에 닿았어요. 해변용 휠체어는 팔걸이가 부표라서 물에도 뜹니다. 바다에 들어가 볼까요?', [['in', own ? '갈아타고 매니저와 함께 바다로 들어가기' : '매니저와 함께 바다로 들어가기'], ['no', '물가에서 노을 사진 찍기']]);
    if (a === 'in') {
      if (own) await cut(() => { wear('beach', true); W().manager.userData.grab(me); }); wear('vest', true); ui.say('구명조끼를 입고, 매니저가 뒤에서 천천히 밀어 줍니다.');
      await enter(); for (;;) { const b = await menu(); if (b === 'back') break; await { snorkel, surf, float }[b](); }
    }
    await sunset();
  }
  async function enter() {
    let told = false; await run((dt) => { const v = A.push * slow(); S.x += -S.x * Math.min(1, dt * 0.8); S.z -= v * dt; S.speed = v; S.yawTo = 0; const up = sit(dt); if (up && !told) { told = true; sfx('splash'); ui.say('둥실! 해변용 휠체어가 물에 떴어요. 주황 팔걸이가 부표처럼 몸을 받쳐 줍니다.'); } return S.z <= A.deep; }); S.speed = 0; afloat = true; await rest(2.4);
  }
  /** 바퀴가 바닥에 닿으면 바닥 높이로, 깊어지면 물 높이에 맞춰 뜬다. 떴으면 true */
  function sit() {
    const w = W().water, floor = w.bed(S.z), level = w.height(S.x, S.z, S.t) - A.draft, up = level > floor; S.y = Math.max(floor, level); if (up) S.slopeTo = options.calm ? 0 : Math.sin(S.t * 1.1) * A.bob; const wet = floor < -0.08 && view === null;
    w.ring(0, wet, S.x, S.z - 0.35, 1.35, 1.9, S.t); w.ring(1, wet && S.wear.beach, S.x, S.z + me.userData.grip.back, 0.8, 0.8, S.t); return up;
  }
  function menu() {
    const again = (k, a, b) => (did.has(k) ? b : a), items = [['snorkel', again('snorkel', '스노클링하며 바다 친구 만나기', '스노클링 한 번 더 하기')], ['surf', again('surf', '서핑보드 타고 파도 만나기', '서핑보드 한 번 더 타기')], ['float', '이대로 둥둥 떠서 쉬기'], ['back', '물가로 돌아가 노을 사진 찍기']];
    if (did.has('snorkel') && did.has('surf')) items.unshift(items.pop()); return ui.ask(did.size ? '이번에는 무엇을 해 볼까요?' : '물에 떴어요! 무엇을 해 볼까요?', items);
  }
  async function float() { did.add('float'); ui.say('귀에 닿는 물소리, 발끝을 흔드는 물결. 매니저가 손잡이를 잡고 곁을 지켜 줍니다.'); button('그만 쉬기'); await run((dt, t) => t > 9 || quit); button(''); }

  async function snorkel() {
    const w = W(), M = w.manager, N = A.snorkel; ui.say('');
    if (!(await play.card({ title: '스노클링: 바닷속 정원 산책', text: '물안경과 숨대롱을 쓰고 표선 바닷속을 마음대로 헤엄쳐요. 접근성 매니저가 곁에서 함께 헤엄치니 안심하세요. 시간 제한은 없어요.', how: [['← →', '몸을 돌려 가고 싶은 쪽을 봐요.'], [UP(), '누르고 있으면 앞으로 헤엄쳐요.'], ['↓', '누르고 있으면 아래로 내려가요. 손을 떼면 저절로 천천히 떠올라요.'], ['반짝이', '노란 반짝이가 있는 쪽에 바다 친구가 있어요. 가까이 가면 인사해 줘요. 모두 여덟 친구예요.'], ['덤', `바닥의 쓰레기 여섯 개를 모두 주우면 바다가 감귤 ${N.prize}개를 선물해요.`]], ok: '바닷속으로 들어가기', close: '다른 것 고르기' }))) return;
    let met = 0, got = 0, gasp = 0, tip = 0, all = false, far = 0; const fresh = !did.has('snorkel');
    await cut(() => { view = 'snorkel'; afloat = false; w.reef ??= w.makeReef(); w.reef.root.visible = true; if (w.reef.friends.every((f) => f.met)) w.reef.friends.forEach((f) => { f.met = false; }); me.visible = M.visible = false; Object.assign(at, { x: 0, y: -0.3, z: 2.5, yaw: 0, pitch: 0, side: 0, v: 0 }); Object.assign(eye, { x: 0, y: -0.9, z: 7, yaw: 0 }); light(true); sit(); panel('바닷속 산책', '← → 돌기 · ↑ 헤엄치기 · ↓ 내려가기'); w.star ??= w.glints[25]; w.star.visible = true; });
    const R = w.reef; met = R.friends.filter((f) => f.met).length; got = R.trash.filter((q) => q.got).length; $('seaList').innerHTML = R.friends.map((f) => `<li class="${f.met ? 'on' : ''}">${f.name}</li>`).join('');
    ui.say(fresh ? '물안경 너머로 바닷속이 환해요. 매니저가 엄지를 들어 보입니다. “천천히 가요!”' : '다시 바닷속이에요. 못 만난 친구를 찾아볼까요?'); button('물 위로 올라가기');
    await run((dt, t) => {
      const k = slow(), want = keys.right - keys.left; at.side += (want - at.side) * Math.min(1, dt * 4); at.yaw -= at.side * N.turn * k * dt;
      const v = (keys.up ? N.swim : N.drift) * k; at.v += (v - at.v) * Math.min(1, dt * 2.2); const nx = at.x - Math.sin(at.yaw) * at.v * dt, nz = at.z - Math.cos(at.yaw) * at.v * dt;
      at.x += (clamp(nx, -AREA.x, AREA.x) - at.x); at.z += (clamp(nz, AREA.far, AREA.near) - at.z);
      gasp = at.y < -0.7 ? gasp + dt / (options.slow ? 1.6 : 1) : 0; const down = keys.down && gasp < N.breath; if (keys.down && gasp >= N.breath && gasp - dt < N.breath) ui.say('숨 쉬러 잠깐 올라가요. 푸우! 그리고 다시 내려가면 돼요.');
      const vy = down ? -N.dive : at.y < -0.32 ? N.rise * (gasp >= N.breath ? 3 : keys.up ? 0.45 : 1) : 0; at.vy = (at.vy || 0) + (vy * k - (at.vy || 0)) * Math.min(1, dt * 2.5); at.y = Math.min(-0.3, at.y + at.vy * dt); const low = floorAt(at.x, at.z) + 0.62; if (at.y < low) at.y += (low - at.y) * Math.min(1, dt * 6); if (keys.down) gasp = gasp >= N.breath && at.y > -0.45 ? 0 : gasp;
      at.pitch += (clamp(at.vy * 0.55, -0.62, 0.3) - at.pitch) * Math.min(1, dt * 3);
      // 바다 친구와 쓰레기
      let next = null, nd = 1e9; for (const f of R.friends) { if (f.met) continue; const p = f.obj.position, d = Math.hypot(p.x - at.x, p.z - at.z), dy = Math.abs(p.y - at.y); if (d < f.r && dy < f.r + 0.9) { f.met = true; met++; sfx('pick', met); play.toast(`바다 친구 ${met}/${R.friends.length}: ${f.name}`); ui.say(f.text); $('seaList').children[R.friends.indexOf(f)].className = 'on'; if (f.name === '남방큰돌고래') sfx('dolphin'); if (met === R.friends.length && !all) { all = true; sfx('stamp'); } } else if (d < nd) { nd = d; next = f; } }
      for (const q of R.trash) { if (q.got) continue; const p = q.obj.position, d = Math.hypot(p.x - at.x, p.y - at.y - (at.y < p.y + 1.6 ? 0.9 : 0), p.z - at.z); if (d < N.pick) { q.got = true; q.obj.visible = false; got++; sfx('ok'); play.toast(got === R.trash.length ? `쓰레기를 모두 주웠어요! 감귤 ${N.prize}개를 받았어요.` : `쓰레기를 주웠어요 ${got}/${R.trash.length}. 바다가 한결 맑아졌어요.`); if (got === R.trash.length) play.earn(N.prize); } }
      if (w.star) { w.star.visible = !!next; if (next) { w.star.position.set(next.obj.position.x, DEEP + next.obj.position.y + 0.95, next.obj.position.z); w.star.scale.setScalar(clamp(nd * 0.06, 0.4, 1.1) * (options.calm ? 1 : 1 + Math.sin(S.t * 4) * 0.12)); } }
      tip -= dt; if (tip <= 0) { tip = 0.4; put('seaCount', `친구 ${met}/${R.friends.length} · 쓰레기 ${got}/${R.trash.length}`); if (next) { const a = Math.atan2(-(next.obj.position.x - at.x), -(next.obj.position.z - at.z)) - at.yaw, q = Math.atan2(Math.sin(a), Math.cos(a)), dir = Math.abs(q) < 0.4 ? '앞쪽' : Math.abs(q) > 2.5 ? '뒤쪽' : q > 0 ? (q < 1.2 ? '왼쪽 앞' : '왼쪽') : q > -1.2 ? '오른쪽 앞' : '오른쪽'; put('seaGoal', `다음 친구는 ${dir} ${Math.max(1, Math.round(nd))}m${next.obj.position.y < at.y - 1.3 && nd < 6 ? ', 아래쪽이에요 (↓)' : ''}`); } else put('seaGoal', '여덟 친구를 모두 만났어요! 더 놀아도 좋아요.'); }
      // 두 사람. 매니저는 다음 친구가 있는 쪽 곁에서 헤엄친다
      const b = options.calm ? 0 : Math.sin(S.t * 1.2) * 0.03, side = 1.35; R.hero.position.set(at.x, at.y + b, at.z); R.hero.rotation.set(at.pitch, at.yaw, 0); R.hero.userData.swim(S.t * (1 + at.v), at.side, options.calm);
      const cx = Math.cos(at.yaw), sx = Math.sin(at.yaw), tx = at.x + cx * side - sx * 0.35, tz = at.z - sx * side - cx * 0.35, q = Math.min(1, dt * 2.4), py = Math.max(at.y + 0.1, floorAt(tx, tz) + 0.5), P = R.pal.position; if (t < 0.1) P.set(tx, py, tz); P.x += (tx - P.x) * q; P.y += (Math.min(-0.25, py) - P.y) * q; P.z += (tz - P.z) * q; R.pal.rotation.set(at.pitch * 0.8, at.yaw, 0); R.pal.userData.swim(S.t, at.side * 0.6, options.calm);
      far -= dt; if (far < 0 && at.y < -0.6) { far = 0.16 + Math.random() * 0.5; const hx = at.x - sx * 0.8, hz = at.z - cx * 0.8; R.bubble(hx, at.y + 0.15, hz); if (Math.random() < 0.5) R.bubble(P.x - sx * 0.8, P.y + 0.15, P.z - cx * 0.8); } R.update(dt, S.t, options.calm);
      return quit;
    });
    did.add('snorkel'); panel(''); await cut(() => { view = null; afloat = true; R.root.visible = false; if (w.star) w.star.visible = false; me.visible = M.visible = true; light(false); M.userData.grab(me); }); ui.say(met ? `바다 친구 ${met}종을 만나고 올라왔어요.${met < R.friends.length ? ' 못 만난 친구는 언제든 다시 만나러 갈 수 있어요.' : ' 모두 만났어요!'}` : '물 위로 올라왔어요. 물속은 언제든 다시 볼 수 있어요.'); await rest(1.8);
  }

  async function surf() {
    const U = A.surf, first = !did.has('surf'); ui.say('');
    if (first && !(await play.card({ title: '적응형 서핑: 파도 타기', text: '넓고 폭신한 보드에 엎드려 타요. 뒤에서는 매니저가 파도에 맞춰 밀어 주고, 물가에서는 리턴 매니저가 보드를 받아 줘요. 넘어지지 않으니 마음껏 움직여 보세요.', how: [['← →', '몸을 기울이면 보드가 그쪽으로 미끄러져요.'], [`${UP()} ↓`, '무게를 앞에 실으면 파도 앞으로 빠르게, 뒤에 실으면 파도 위로 올라가요.'], ['윤슬', '반짝이는 윤슬을 따라가며 주워요. 이어서 주우면 연속 점수가 붙어요.'], ['E 또는 스페이스', '단추를 누르면 보드가 빙글 한 바퀴! 파도 위 어디서든 할 수 있어요.'], ['끝', '물가에 다다르면 리턴 매니저가 두 손으로 보드를 잡아 세워 줘요.']], ok: '보드에 엎드리기', close: '다른 것 고르기' }))) return;
    for (let kind = 'calm'; ;) {
      if (first || kind) kind = await ui.ask('어떤 파도를 탈까요?', [['calm', '잔잔한 파도: 천천히 연습하기'], ['big', '신나는 파도: 높고 빠르게'], ['no', '이제 그만 타기']]); if (kind === 'no') break; if ((await ride(kind)) === 'quit') break;
    }
    const w = W(), Q = w.water, M = w.manager; if (view === 'surf') { ui.hint(''); await cut(() => { view = null; afloat = true; w.surfer.visible = w.catcher.visible = false; Q.wave.a = 0; w.glints.forEach((g) => { g.visible = false; }); me.visible = true; sit(); M.userData.grab(me); }); ui.say('다시 해변용 휠체어로 돌아왔어요.'); await rest(1.6); }
  }
  /** 파도 한 번. 밀어 주는 매니저에서 받아 주는 매니저까지 */
  async function ride(kind) {
    const w = W(), Q = w.water, M = w.manager, R = w.catcher, B = w.surfer, U = A.surf, wave = U.waves[kind]; let got = 0, chain = 0, best = 0, spins = 0, up = 0, riding = false, caught = 0, slide = 0, lean = 0, sv = 0, tip = 0;
    await cut(() => { view = 'surf'; afloat = false; me.visible = false; Q.ring(0, false); Q.ring(1, false); B.visible = R.visible = true; Object.assign(at, { x: 0, z: U.from, side: 0, v: 0, spin: 0 }); Q.wave.a = 0; Q.wave.z = U.from - 1.2 - wave.speed * U.wait; M.visible = true; M.userData.stand(-0.95, Q.bed(U.from), U.from - 1.7, 0, 'busy'); R.userData.stand(0, Q.bed(U.to + 1.7), U.to + 1.7, Math.PI, true);
      const len = U.to - U.from - 9; w.glints.forEach((g, i) => { g.userData.big = i % 6 === 5; g.visible = i < 25; const u = i / 24; g.position.set(Math.sin(u * 7.2 + (kind === 'big' ? 1.6 : 0.4)) * U.lane * (kind === 'big' ? 0.72 : 0.5), 0.5, U.from + 5 + u * len); g.scale.setScalar(g.userData.big ? 1.25 : 0.7); }); panel(kind === 'big' ? '신나는 파도' : '잔잔한 파도', '← → 기울이기 · ↑ ↓ 앞뒤로 · E 빙글'); });
    const say = () => { put('seaCount', `윤슬 ${got}`); }; say(); put('seaGoal', '매니저가 파도를 고르고 있어요.'); ui.say('밀어 주는 매니저가 보드 뒤를 잡았어요. “파도가 와요. 하나, 둘, 셋!”'); button('빙글 돌기'); quit = false;
    trick = () => { if (!riding || caught || at.spin > 0) return; at.spin = 0.0001; spins++; got += 2; sfx('whoosh'); play.toast(['빙글! 한 바퀴 돌았어요. 윤슬 +2', '또 빙글! 멋져요. 윤슬 +2', '물보라가 반짝! 윤슬 +2'][spins % 3]); say(); };
    const res = await run((dt, t) => {
      const k = slow(), v = wave.speed * k, end = at.z > U.to - 0.02; if (!caught) Q.wave.z += v * dt; const fade = clamp((U.to + 1 - at.z) / 6, 0.2, 1); Q.wave.a += (wave.height * (caught ? 0 : fade) * Math.min(1, t * k / 1.6) - Q.wave.a) * Math.min(1, dt * 2.5);
      if (!riding && Q.wave.z + 1.2 >= at.z) { riding = true; sfx('splash'); ui.say('“지금이에요!” 매니저가 힘껏 밀자 파도가 보드를 들어 올립니다.'); }
      if (riding) { const wantX = (caught ? 0 : keys.right - keys.left); at.side += (wantX - at.side) * Math.min(1, dt * 4.5); at.x = clamp(at.x + at.side * U.side * (0.75 + wave.height * 0.35) * k * dt, -U.lane, U.lane); if (Math.abs(at.x) >= U.lane) at.side *= 0.9; lean += ((caught ? 0 : keys.up - keys.down) - lean) * Math.min(1, dt * 3); slide += (lean * U.slide - slide) * Math.min(1, dt * 1.6); } else at.side *= 0.9;
      if (riding && !caught) at.z = Math.min(U.to, Math.max(at.z, Q.wave.z + 1.2 + slide)); if (riding && !caught && slide < -0.1) at.z += (Q.wave.z + 1.2 + slide - at.z) * Math.min(1, dt * 4);
      if (at.spin > 0) { at.spin += dt / U.spin; if (at.spin >= 1) at.spin = 0; } const e = at.spin ? at.spin * at.spin * (3 - 2 * at.spin) : 0, tw = options.calm ? 0 : e * Math.PI * 2;
      const h = Q.height(at.x, at.z, S.t), dz = (Q.height(at.x, at.z + 0.9, S.t) - Q.height(at.x, at.z - 0.9, S.t)) / 1.8; B.position.set(at.x, h + 0.03 + (at.spin ? Math.sin(at.spin * Math.PI) * 0.1 : 0), at.z); B.rotation.set(Math.atan(dz) * 0.9 * Math.cos(tw) + lean * 0.05, Math.PI + at.side * 0.5 + tw, -at.side * (options.calm ? 0.08 : 0.3), 'YXZ'); B.userData.ride(S.t, at.side, options.calm, caught > 0.9 || at.spin > 0 || (up -= dt) > 0);
      if (riding && !caught && !options.calm) { for (const s of [-0.3, 0.3]) Q.splash(at.x + s, h + 0.05, at.z - 0.7, 1, 1.4 + wave.height * 0.6, 1.6); if (Math.abs(at.side) > 0.6) Q.splash(at.x - at.side * 0.4, h + 0.1, at.z, 2, 1.9, 1.4); }
      M.position.y = Q.bed(M.position.z); if (riding && Q.wave.z > U.from + 3) { M.userData.hands(0); M.userData.idle(S.t); M.userData.wave(S.t); } else M.userData.hands(1, 1.0, riding ? 0.72 : 0.5);
      // 리턴 매니저: 보드가 오는 쪽으로 걸어가 두 손을 내민다
      const near = clamp((at.z - U.to + 13) / 9, 0, 1), rx = clamp((at.x - R.position.x) * 2, -1.5, 1.5) * near * (caught ? 0 : 1); R.position.x += rx * dt * 1.6; R.position.z = U.to + 1.75; R.position.y = Q.bed(R.position.z); if (near > 0.45) R.userData.hands(Math.min(1, (near - 0.45) * 3), 0.74, 0.5); else R.userData.wave(S.t); if (caught) at.x += (R.position.x - at.x) * Math.min(1, dt * 2);
      for (const g of w.glints) if (g.visible && g !== w.star) { g.position.y = Q.height(g.position.x, g.position.z, S.t) + 0.45; if (!options.calm) g.material.rotation = Math.sin(S.t * 2 + g.position.z) * 0.3; if (Math.hypot(g.position.x - at.x, g.position.z - at.z - 0.5) < U.reach * (g.userData.big ? 1.25 : 1)) { g.visible = false; chain++; best = Math.max(best, chain); got += g.userData.big ? 3 : 1; sfx('pick', chain); up = g.userData.big ? 0.9 : up; if (chain >= 3) play.toast(`${chain}번 연속! 윤슬 ${got}`); say(); } else if (g.position.z < at.z - 1.6) { g.visible = false; chain = 0; } }
      if (riding && !caught) { tip -= dt; if (tip < 0) { tip = 0.5; const g = w.glints.find((q) => q.visible && q.position.z > at.z + 1); const d = g ? g.position.x - at.x : 0; put('seaGoal', near > 0.5 ? '리턴 매니저가 두 팔을 벌리고 있어요. 그대로 가면 돼요!' : !g ? '물가까지 미끄러져 가요.' : Math.abs(d) < 0.9 ? '좋아요, 그대로!' : d > 0 ? '윤슬이 오른쪽에 있어요 (→)' : '윤슬이 왼쪽에 있어요 (←)'); } }
      if (end && !caught) { caught = 0.01; at.spin = 0; sfx('stamp'); button(''); ui.say('“받았어요!” 리턴 매니저가 두 손으로 보드 앞을 잡아 부드럽게 세워 줍니다.'); put('seaGoal', `이번 파도: 윤슬 ${got}, 가장 길게 ${best}번 연속, 빙글 ${spins}번`); } if (caught) caught += dt; if (caught > 1.6 && caught - dt <= 1.6) { sfx('clap'); play.toast('리턴 매니저와 하이파이브!'); }
      return quit || caught > 3.4;
    });
    const left = quit; trick = null; button(''); did.add('surf'); panel(''); return left ? 'quit' : res;
  }

  async function sunset() {
    const w = W(), M = w.manager; ui.say('');
    await cut(() => { view = 'photo'; afloat = false; w.water.ring(0, false); w.water.ring(1, false); Object.assign(S, { x: 0, z: A.photo.z, y: 0, speed: 0, slope: 0 }); S.yaw = S.yawTo = A.photo.yaw; S.glow = 1; M.visible = true; M.userData.stand(-1.35, 0, A.photo.z - 0.35, 0.25, true); w.board.visible = did.has('surf'); }); await rest(0.9);
    for (let first = true; ; first = false) {
      const p = await ui.ask(first ? '해가 바다로 내려앉습니다. 노을 앞에서 어떤 모습으로 찍을까요?' : '이번에는 어떤 모습으로 찍을까요?', [['cheer', '두 팔을 번쩍 들고'], ['wave', '손을 흔들며'], ['sea', '노을을 바라보며']]);
      S.yawTo = p === 'sea' ? 0.12 : A.photo.yaw; wear('pose', p === 'sea' ? null : p); for (const n of ['셋', '둘', '하나']) { ui.say(n); await rest(n === '셋' ? 1.3 : 0.8); } ui.say(''); await run((dt, t) => t > 0.05); play.photo(); $('snap').classList.add('big'); big = 1; await rest(A.photo.sec);
      const q = await ui.ask('사진이 마음에 드나요? 여행을 마친 뒤에도 사진첩에서 저장할 수 있어요.', [['done', '좋아요, 여행 마치기'], ['again', '다시 찍기']]); frame(); if (q === 'done') break;
    }
    await cut(() => { view = null; wear('pose', null); S.glow = 0; S.yaw = S.yawTo = 0; if (S.wear.beach) M.userData.grab(me); }); finish();
  }
  function frame() { big = 0; $('snap').classList.remove('big'); $('snap').hidden = true; }

  return {
    shore, get view() { return view; }, get at() { return at; }, get did() { return did; },
    act() { if (trick) { trick(); return true; } if (!canQuit) return false; quit = true; return true; }, get spin() { return at.spin; },
    /** 언제든 그만두기 */
    leave() { if (!$('sea').hidden) { quit = true; return true; } return false; },
    reset() { task = null; view = null; afloat = false; canQuit = false; trick = null; panel(''); if (big) frame(); S.swam = false; S.glow = 0; light(false); },
    update(dt) {
      if (big) $('snap').hidden = false; if (afloat) sit(); if (task) { const q = task; q.t += dt; if (q.fn(dt, q.t)) { if (task === q) task = null; q.ok(); } }
    },
    /** 물놀이와 사진 장면의 카메라. 다른 때는 false를 돌려주어 늘 쓰던 카메라를 쓴다 */
    camera(to, look, tall) {
      if (view === 'snorkel') { // 뒤에서 따라가되 물낯 위로는 나가지 않는다
        eye.yaw += Math.atan2(Math.sin(at.yaw - eye.yaw), Math.cos(at.yaw - eye.yaw)) * 0.05; const b = 3.5 * tall, sx = Math.sin(eye.yaw), cx = Math.cos(eye.yaw), wx = at.x + sx * b - cx * 0.55, wz = at.z + cx * b + sx * 0.55; let wy = at.y + 0.62 - at.pitch * 1.1; wy = Math.min(-0.42, Math.max(wy, floorAt(wx, wz) + 0.4)); const q = Math.hypot(eye.x - wx, eye.z - wz) > 6 ? 1 : 0.11; eye.x += (wx - eye.x) * q; eye.y += (wy - eye.y) * q; eye.z += (wz - eye.z) * q;
        to.set(eye.x, DEEP + eye.y, eye.z); look.set(at.x - sx * 3.2, DEEP + at.y - 0.45 + at.pitch * 2.2, at.z - cx * 3.2); return true; }
      if (view === 'surf') { // 파도 앞쪽 옆에서 얼굴이 보이게, 물가가 가까우면 리턴 매니저까지 담는다
        const n = clamp((at.z - A.surf.to + 11) / 9, 0, 1); to.set(at.x * 0.8 - 2.1 - n * 1.6, 1.55 + n * 0.35, at.z + (5.2 - n * 2.2) * tall); look.set(at.x * 0.92 + 0.15 + n * 0.3, 0.55 + n * 0.12, at.z - 1.2 + n * 1.9); return true; }
      if (view === 'photo') { const n = tall > 1; to.set(n ? -0.75 : -0.55, 1.15, A.photo.z + (n ? 5.4 : 3.7)); look.set(n ? -0.5 : 0.12, 1.02, A.photo.z - 2); return true; } return false;
    },
  };
}
