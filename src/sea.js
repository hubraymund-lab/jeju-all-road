import { sfx } from './sfx.js';
import { options } from './ui.js';
import { LEN } from './world/reef.js';

// 표선 바다 물놀이: 물가 → 해변용 휠체어로 물에 뜨기 → 스노클링·서핑 고르기 → 노을 사진.
// 시간 제한도 실패도 없다. 어느 것이든 건너뛸 수 있고 점수에 영향을 주지 않는다.
const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), DEEP = -40;
export function createSea({ S, C, ui, me, play, wear, keys, light, finish }) {
  const A = C.sea; let task = null, view = null, afloat = false, quit = false, canQuit = false, big = 0, did = new Set(); const at = { x: 0, z: 0, side: 0, v: 0 };
  /** fn(dt, 지난 시간)이 true를 돌려줄 때까지 매 장면 부른다 */
  const run = (fn) => new Promise((ok) => { task = { fn, ok, t: 0 }; }), rest = (sec) => run((dt, t) => t > sec * (options.slow ? 1.5 : 1));
  /** 화면이 어두워진 사이에 장면을 바꾼다 */
  const cut = async (fn) => { button(''); await run((dt) => { S.fade = Math.min(1.15, S.fade + dt * 3.9); return S.fade >= 1.1; }); fn(); };
  function button(label) { canQuit = !!label; quit = false; $('act').hidden = !label; if (label) $('actLabel').textContent = label; }
  const W = () => S.world.sea, slow = () => (options.slow ? C.player.slowFactor : 1);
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
    const w = W(), M = w.manager; let met = 0; ui.say('');
    await cut(() => { view = 'snorkel'; afloat = false; w.reef ??= w.makeReef(); w.reef.root.visible = true; w.reef.friends.forEach((f) => { f.met = false; }); me.visible = M.visible = false; Object.assign(at, { x: 0, z: 0, side: 0, v: 0 }); light(true); sit(); });
    ui.say('물안경을 쓰고 부력판을 잡았어요. 매니저도 곁에서 함께 헤엄칩니다.'); ui.hint('← → 방향 바꾸기, ↑ 빠르게'); button('물 위로 올라가기'); const R = w.reef;
    await run((dt, t) => {
      steer(dt, A.snorkel.side, 1.7); const near = R.friends.some((f) => Math.abs(f.z - (at.z - 2.4)) < 1.5), v = (keys.up ? A.snorkel.fast : near ? A.snorkel.look : A.snorkel.speed) * slow(); at.v += (v - at.v) * Math.min(1, dt * 2); at.z -= at.v * dt;
      for (const f of R.friends) if (!f.met && at.z - 3.1 < f.z) { f.met = true; met++; sfx('pick', met); play.toast(`바다 친구 ${met}/${R.friends.length}: ${f.name}`); ui.say(f.text); ui.hint(''); }
      R.hero.position.set(at.x, -0.16 + (options.calm ? 0 : Math.sin(S.t * 1.2) * 0.03), at.z); R.hero.userData.swim(S.t, at.side, options.calm); R.pal.position.set(at.x * 0.7 + 1.45, -0.2 + (options.calm ? 0 : Math.sin(S.t * 1.2 + 1) * 0.03), at.z + 0.25); R.pal.userData.swim(S.t, at.side * 0.6, options.calm); R.update(dt, S.t, options.calm);
      return at.z < -LEN + 1 || quit;
    });
    did.add('snorkel'); ui.hint(''); await cut(() => { view = null; afloat = true; R.root.visible = false; me.visible = M.visible = true; light(false); M.userData.grab(me); }); ui.say(met ? `바다 친구 ${met}종을 만나고 올라왔어요.` : '물 위로 올라왔어요. 물속은 언제든 다시 볼 수 있어요.'); await rest(1.8);
  }

  async function surf() {
    const w = W(), Q = w.water, M = w.manager, B = w.surfer, U = A.surf; let got = 0, riding = false, done = 0; ui.say('');
    await cut(() => { view = 'surf'; afloat = false; me.visible = false; Q.ring(0, false); Q.ring(1, false); B.visible = true; Object.assign(at, { x: 0, z: U.from, side: 0, v: 0 }); Q.wave.a = 0; Q.wave.z = U.from - 1.2 - U.speed * U.wait; M.userData.stand(-0.95, Q.bed(U.from), U.from - 1.7, 0, true); w.glints.forEach((g, i) => { g.visible = true; g.position.set(Math.sin(i * 1.25 + 0.6) * 2.6, 0.5, U.from + 3 + i * 1.75); }); });
    ui.say('적응형 서핑보드에 엎드렸어요. 매니저가 파도를 골라 보드를 밀어 줍니다. 하나, 둘, 셋!'); ui.hint('← → 보드 기울이기'); button('그만 타기');
    await run((dt, t) => {
      const k = slow(), end = at.z > U.to; if (!end) Q.wave.z += U.speed * k * dt; const fade = clamp((U.to - at.z) / 5, 0.25, 1); Q.wave.a += (U.height * (end ? 0 : fade) * Math.min(1, t * k / 1.6) - Q.wave.a) * Math.min(1, dt * 2.5);
      if (!riding && Q.wave.z + 1.2 >= at.z) { riding = true; sfx('splash'); ui.say('파도가 보드를 들어 올립니다! 몸을 기울이면 보드도 따라가요.'); }
      if (riding && !end) at.z = Math.max(at.z, Q.wave.z + 1.2); if (riding) steer(dt, U.side * (end ? 0.2 : 1), 6); else at.side *= 0.9;
      const h = Q.height(at.x, at.z, S.t), dz = (Q.height(at.x, at.z + 0.9, S.t) - Q.height(at.x, at.z - 0.9, S.t)) / 1.8; B.position.set(at.x, h + 0.03, at.z); B.rotation.set(Math.atan(dz) * 0.9, Math.PI + at.side * 0.34, -at.side * (options.calm ? 0.08 : 0.2), 'YXZ'); B.userData.ride(S.t, at.side, options.calm, riding && (done > 0 || t % 7 > 5));
      if (riding && !end && !options.calm) { Q.splash(at.x + 0.3, h + 0.05, at.z - 0.6, 1, 1.5, 1.6); Q.splash(at.x - 0.3, h + 0.05, at.z - 0.6, 1, 1.5, 1.6); } M.position.y = Q.bed(M.position.z);
      for (const g of w.glints) if (g.visible) { g.position.y = Q.height(g.position.x, g.position.z, S.t) + 0.5; if (!options.calm) g.rotation.y = S.t * 2; if (Math.hypot(g.position.x - at.x, g.position.z - at.z - 0.7) < U.reach) { g.visible = false; got++; sfx('pick', got); play.toast(`윤슬 ${got}개`); } else if (g.position.z < at.z - 1.5) g.visible = false; }
      if (end && !done) { done = 0.01; sfx('stamp'); ui.say(`바닷가까지 미끄러져 왔어요! ${got ? `윤슬 ${got}개를 모으고, ` : ''}모두가 손을 흔들어 줍니다.`); button(''); } if (done) done += dt; return done > 3 || quit;
    });
    did.add('surf'); ui.hint(''); await cut(() => { view = null; afloat = true; B.visible = false; Q.wave.a = 0; w.glints.forEach((g) => { g.visible = false; }); me.visible = true; sit(); M.userData.grab(me); }); ui.say('다시 해변용 휠체어로 돌아왔어요.'); await rest(1.6);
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
    act() { if (!canQuit) return false; quit = true; return true; },
    reset() { task = null; view = null; afloat = false; canQuit = false; if (big) frame(); S.swam = false; S.glow = 0; light(false); },
    update(dt) {
      if (big) $('snap').hidden = false; if (afloat) sit(); if (task) { const q = task; q.t += dt; if (q.fn(dt, q.t)) { if (task === q) task = null; q.ok(); } }
    },
    /** 물놀이와 사진 장면의 카메라. 다른 때는 false를 돌려주어 늘 쓰던 카메라를 쓴다 */
    camera(to, look, tall) {
      if (view === 'snorkel') { to.set(at.x * 0.55 - 1.05, DEEP - 1.05, at.z + 3.9 * tall); look.set(at.x * 0.75 + 0.35, DEEP - 1.12, at.z - 4); return true; }
      if (view === 'surf') { to.set(at.x * 0.72 - 2, 1.45, at.z + 5.3 * tall); look.set(at.x * 0.9 + 0.2, 0.5, at.z - 1.5); return true; }
      if (view === 'photo') { const n = tall > 1; to.set(n ? -0.75 : -0.55, 1.15, A.photo.z + (n ? 5.4 : 3.7)); look.set(n ? -0.5 : 0.12, 1.02, A.photo.z - 2); return true; } return false;
    },
  };
}
