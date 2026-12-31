import { sfx, engine } from './sfx.js';
import { options } from './ui.js';
import { AREAS, city, place } from './world/city.js';

// 제주시내 달리기: 핸드컨트롤 경주차로 시내를 한 바퀴 돈다. 저절로 앞으로 가고, 당기면 빨라지고 밀면 느려진다.
// 부딪혀도 통 튕길 뿐 멈추지 않고, 몇 번째로 들어와도 똑같이 축하한다. 별 다섯 개: 감귤, 터보, 점프, 앞지르기, 바람 타기.
const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k) => a + (b - a) * Math.min(1, k), ORANGE = [0xe8762c, 0xf2b632, 0xf7f3ea, 0x2b7f88, 0xd6457a], LEAF = [0x7fa04a, 0x5b7a3a, 0xb7b35a], DROP = [0xe8f4f8, 0xbcd9e4];
export const RIDE_STARS = [['fruit', '귤', '감귤 줍기'], ['turbo', '터보', '터보 쓰기'], ['jump', '점프', '점프대 뛰어넘기'], ['pass', '차', '앞지르기'], ['draft', '바람', '앞차 뒤에서 바람 타기']];
export function createRide({ S, C, ui, me, play, keys, camera, load, finish }) {
  const R = C.ride, touch = matchMedia('(pointer:coarse)').matches, GO = touch ? '노란 단추를' : '↑를'; let task = null, r = null, w = null, held = 0, up = 0; const slow = () => (options.slow ? C.player.slowFactor : 1);
  const run = (fn) => new Promise((ok) => { task = { fn, ok, t: 0 }; }), rest = (s) => run((dt, t) => t > s), cut = async (fn) => { await run((dt) => { S.fade = Math.min(1.15, S.fade + dt * 3.9); return S.fade >= 1.1; }); fn(); };
  const pop = (text) => { const p = $('racePop'); p.textContent = text; p.hidden = false; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); clearTimeout(pop.t); pop.t = setTimeout(() => { p.hidden = true; }, 950); };
  const star = (k) => { if (r.stars.has(k)) return; r.stars.add(k); sfx('stamp'); play.toast(`별 하나! ${RIDE_STARS.find((q) => q[0] === k)[2]}`); }, feed = (v) => { const was = r.meter; r.meter = Math.min(1, r.meter + v); if (was < 1 && r.meter >= 1) { pop('터보 준비!'); sfx('ok'); } };
  const rank = () => 1 + w.rivals.filter((q) => q.d > r.d).length, label = () => (r.phase !== 'run' ? '' : r.meter >= 1 ? '터보!' : touch ? '꾹 당기기' : '당기기');
  const goal = () => {
    const n = r.n, q = R.need, d = r.d; if (d < 60) return `${GO} 누르고 있으면 손잡이를 당겨 빨라져요. ← →로 움직여요.`; if (r.meter >= 1) return '터보가 가득 찼어요! 노란 단추(스페이스)를 눌러요.'; if (r.near) return '앞차 바로 뒤예요. 바람을 타면 터보가 빨리 차요!';
    if ((d > 520 && d < 575) || (d > 1115 && d < 1170)) return '점프대가 보여요! 가운데로 달리면 하늘의 감귤을 주워요.'; if (d > 735 && d < 975) return '나뭇가지가 하늘을 덮은 길이에요.'; if (d > R.len - 130) return '결승선이 코앞이에요!'; return `감귤 ${n.fruit}/${q.fruit} · 앞지르기 ${Math.min(n.pass, q.pass)}/${q.pass} · 터보 ${Math.min(n.turbo, q.turbo)}/${q.turbo}`;
  };
  function hud() {
    $('race').hidden = false; const k = clamp(r.d / R.len, 0, 1); $('raceTitle').textContent = `${rank()}번째`; $('raceKm').textContent = `시속 ${Math.round(r.v * 3.6)}km`; $('raceBar').firstElementChild.style.width = `${k * 97}%`; const g = goal(); if ($('raceGoal').textContent !== g) $('raceGoal').textContent = g;
    const key = [...r.stars].join(); if (key !== r.key) { r.key = key; $('raceStars').innerHTML = RIDE_STARS.map(([k, s, n]) => `<li class="${r.stars.has(k) ? 'on' : ''}" aria-label="${n}${r.stars.has(k) ? ' 완료' : ''}">${r.stars.has(k) ? '★' : s}</li>`).join(''); }
    $('raceWind').style.width = `${(r.boost > 0 ? r.boost / R.turbo[1] : r.meter) * 100}%`; $('race').classList.toggle('full', r.meter >= 1 || r.boost > 0); $('raceWindText').textContent = '터보'; $('wind').classList.toggle('on', r.boost > 0 || r.pad > 0); const l = label(); $('act').hidden = !l; if (l && $('actLabel').textContent !== l) $('actLabel').textContent = l;
    const a = AREAS.filter(([d]) => r.d >= d).length - 1; if (a !== r.area && a >= 0) { r.area = a; where(AREAS[a][1]); if (a) play.toast(AREAS[a][1]); }
  }
  const where = (t) => { $('chapterPlace').textContent = t; };
  function reset() { task = null; if (r) { $('race').hidden = $('racePop').hidden = $('act').hidden = true; $('wind').classList.remove('on'); $('snap').classList.remove('big'); } r = w = null; held = 0; S.rode = false; }
  const card = (again) => play.card({ title: '제주시내 한 바퀴', text: '길을 비우고 여는 달리기 대회를 상상해 만들었어요. 핸드컨트롤을 단 경주차로 노형동에서 이도2동까지 달려요. 1분쯤 걸리고, 몇 번째로 들어와도 괜찮아요. 실제 길에서는 제한 속도를 꼭 지켜요.', how: [[touch ? '꾹' : '↑', `${GO} 누르고 있으면 손잡이를 몸 쪽으로 당겨 빨라져요. 안 눌러도 천천히 앞으로 가요.`], [touch ? '← →' : '← →', '좌우로 움직여 감귤을 줍고 고깔을 피해요. 부딪혀도 통 튕길 뿐이에요.'], ...(touch ? [] : [['↓', '손잡이를 앞으로 밀어 천천히 가요. 안 써도 돼요.']]), [touch ? '터보!' : '스페이스', '감귤을 줍거나 앞차 바로 뒤에 붙으면 터보가 차요. 가득 차면 눌러서 쌩!'], ['점프', '주황색 점프대를 지나면 붕 떠서 하늘의 감귤을 주워요.']], ok: again ? '한 번 더 달리기' : '출발선으로 가기', close: '이번에는 창밖 구경하기' });
  async function begin() {
    S.rode = true; S.mode = 'ride'; S.speed = 0; for (const k in keys) keys[k] = 0; ui.say(''); ui.hint(''); if (!(await card(false))) { S.mode = 'arrive'; finish(); return; }
    await cut(() => { load(S.i, false, city); S.mode = 'ride'; ui.say(''); }); let more = true; while (more && S.mode === 'ride') more = await lap(); if (S.mode === 'ride') { $('race').hidden = true; finish(); }
  }
  async function lap() {
    const here = S.world; w = here.act; me.visible = false; where('노형동 출발선'); r = { d: -6, off: 0, v: 0, side: 0, h: 0, vh: 0, tilt: 0, meter: 0, boost: 0, pad: 0, push: 0, hit: 0, shake: 0, near: false, stars: new Set(), n: { fruit: 0, turbo: 0, jump: 0, pass: 0, draft: 0 }, phase: 'wait', view: 'grid', area: -1, t: 0, key: null };
    w.made ??= play.scatter(w.fruits.map((f) => place(f.d, f.off, f.h)), here.root); w.fruits.forEach((f, i) => { f.o = w.made[i]; f.got = 0; f.o.scale.setScalar(1); f.o.visible = true; const p = place(f.d, f.off, f.h); f.o.position.set(p.x, p.y, p.z); }); for (const l of [w.pads, w.jumps, w.pools]) l.forEach((o) => { o.hit = 0; }); w.cones.forEach((c) => { c.hit = 0; c.v.set(0, 0, 0); c.o.position.copy(c.home); c.o.rotation.set(0, 0, 0); });
    w.rivals.forEach((q, i) => { Object.assign(q, { d: 1 + i * 5.4, off: i % 2 ? 2.8 : -2.8, v: 0, ahead: true, spin: 0 }); }); hud(); await rest(options.calm ? 1.2 : 2.8); r.view = 'run'; await rest(0.7);
    for (const n of [3, 2, 1]) { pop(String(n)); sfx('count', n); await rest(options.slow ? 1.4 : 0.85); } pop('출발!'); sfx('count', 0); w.toss(place(6, 0, 5), 60, ORANGE, { up: 2, wide: 9 }); r.phase = 'run'; await run(tick);
    r.phase = 'end'; r.place = rank(); $('act').hidden = true; $('wind').classList.remove('on'); sfx('whoosh'); pop('결승선 통과!'); w.toss(place(R.len + 4, 0, 5), 110, ORANGE, { up: 3, wide: 10 }); r.view = 'end'; await run((dt, t) => { r.boost = 0; r.v = damp(r.v, t < 1 ? 15 : 0, dt * 1.5); r.d += r.v * dt; r.off = damp(r.off, 0, dt); r.side = 0; return t > 3.2; });
    $('race').hidden = true; w.toss(place(r.d, 0, 3), 80, ORANGE, { up: 4, wide: 6 }); await rest(0.4); play.photo(); $('snap').classList.add('big'); await rest(2.2); $('snap').classList.remove('big'); $('snap').hidden = true; const gift = r.stars.size * R.starBonus, part = !S.rideWon && !play.parts.full; S.rideWon = true; if (gift) play.earn(gift); if (part) play.parts.gain();
    const a = await ui.ask(`${r.place === 1 ? '가장 먼저' : `${r.place}번째로`} 들어왔어요! 함께 달린 사람들과 길가의 사람들이 박수를 보냅니다. 별 ${r.stars.size}개, 감귤 ${r.n.fruit}개.${gift ? ` 별마다 감귤을 받아 ${gift}개가 늘었어요.` : ''}${part ? ' 휠체어 부품도 하나 받았어요.' : ''}`, [['on', '박물관으로 가기'], ['again', '한 번 더 달리기']]); if (a === 'again') { await cut(() => {}); return true; } return false;
  }
  function turbo() { r.meter = 0; r.boost = R.turbo[1]; r.n.turbo++; if (r.n.turbo >= R.need.turbo) star('turbo'); pop('터보!'); sfx('whoosh'); }
  function tick(dt) {
    const k = slow(), n = r.n, d0 = r.d, p = place(r.d), on = keys.up || held; r.t += dt; if (keys.up && !up && r.meter >= 1 && touch) turbo(); up = keys.up; r.push = damp(r.push, on ? 1 : keys.down ? -1 : 0, dt * 4);
    let v = r.push > 0 ? R.speed + (R.pull - R.speed) * r.push : R.speed + (R.speed - R.push) * r.push; if (r.boost > 0) { v += R.turbo[0]; r.boost -= dt; } if (r.pad > 0) { v += R.pad[0]; r.pad -= dt; } if (r.hit > 0) { v *= 0.72; r.hit -= dt; } r.v += (v * k - r.v) * Math.min(1, dt * (v * k > r.v ? 1.9 : 2.6)); r.d += r.v * dt; if (on) feed(R.gain.hold * dt);
    const want = keys.right - keys.left; r.side += (want - r.side) * Math.min(1, dt * 7); r.off += (r.side * R.side * Math.min(1, r.v / 12) * (options.slow ? 0.8 : 1) - (r.h ? 0 : p.bend * r.v * r.v * R.curve * (options.slow || options.calm ? 0.4 : 1))) * dt; if (Math.abs(r.off) > R.lane) { if (!r.edge) { r.edge = 1; sfx('drum'); r.shake = 0.2; w.toss(place(r.d, r.off * 1.15, 0.4), 6, [0xffd98a, 0xffa53a], { up: 2, wide: 0.6, fwd: r.v * 0.5, yaw: p.yaw }); } r.off = clamp(r.off, -R.lane, R.lane); } else if (Math.abs(r.off) < R.lane - 0.4) r.edge = 0;
    const near = (o, a, b) => o.d > d0 - a && o.d < r.d + a && Math.abs(r.off - o.off) < b;
    if (r.h > 0 || r.vh > 0) { r.vh -= R.fall * dt; r.h += r.vh * dt; if (r.h <= 0) { r.h = r.vh = 0; r.shake = 0.35; sfx('drum'); w.toss(place(r.d, r.off, 0.2), 10, [0xb9b0a0, 0xd8cfbd], { up: 2, wide: 2.4 }); } }
    for (const o of w.jumps) if (!o.hit && near(o, 1.2, 3)) { o.hit = 1; r.vh = R.jump * (options.calm ? 0.75 : 1); r.h = 0.6; n.jump++; pop('붕!'); sfx('whoosh'); if (n.jump >= R.need.jump) star('jump'); }
    for (const f of w.fruits) if (!f.got && near(f, 1.7, 1.75) && Math.abs(r.h - f.h) < 1.7) { f.got = 0.001; n.fruit++; play.earn(R.fruitEach); sfx('pick', n.fruit); feed(R.gain.fruit); if (n.fruit >= R.need.fruit) star('fruit'); }
    for (const o of w.pads) if (!o.hit && !r.h && near(o, 2.4, 1.9)) { o.hit = 1; r.pad = R.pad[1]; pop('순풍!'); sfx('whoosh'); }
    for (const c of w.cones) if (!c.hit && r.h < 0.5 && near(c, 1.8, 1.05)) { c.hit = 1; const a = p.yaw; c.v.set(-Math.sin(a) * r.v * 0.7 + (Math.random() - 0.5) * 5, 5 + Math.random() * 2, -Math.cos(a) * r.v * 0.7); r.hit = 0.45; r.shake = 0.25; pop('콩!'); sfx('clap'); }
    for (const o of w.pools) if (!o.hit && !r.h && near(o, 2, o.r + 0.4)) { o.hit = 1; sfx('splash'); w.toss(place(r.d, r.off, 0.2), 30, DROP, { up: 4, wide: 2.6, fwd: r.v * 0.4, yaw: p.yaw }); }
    // 앞차 뒤에서 바람 타기, 앞지르기, 톡 부딪히기
    r.near = false; for (const q of w.rivals) { const gap = q.d - r.d, side = q.off - r.off; if (gap > 3.6 && gap < 13 && Math.abs(side) < 1.3 && r.boost <= 0) { r.near = true; n.draft += dt; feed(R.gain.draft * dt); if (n.draft >= R.need.draft) star('draft'); } if (q.ahead && gap < -2.5) { q.ahead = false; n.pass++; feed(R.gain.pass); pop('앞질렀다!'); sfx('ok'); if (n.pass >= R.need.pass) star('pass'); } else if (!q.ahead && gap > 6) q.ahead = true; if (Math.abs(gap) < 3.9 && Math.abs(side) < 1.85 && !r.h) { const s = Math.sign(side) || 1; q.off += s * dt * 6; r.off -= s * dt * 5; if (!q.bump) { q.bump = 1; r.shake = 0.2; sfx('drum'); if (gap > 2) r.hit = 0.25; } } else q.bump = 0; }
    if (r.d > 735 && r.d < 975 && !options.calm && Math.random() < dt * 14) w.toss(place(r.d + 16 + Math.random() * 16, (Math.random() - 0.5) * 10, 5), 1, LEAF, { up: 0.2, wide: 1 }); return r.d >= R.len;
  }
  /** 함께 달리는 차들. 멀어지면 저마다 속도를 맞춰 곁으로 온다 */
  function others(dt) {
    const go = r.phase !== 'wait', k = slow(); w.rivals.forEach((q, i) => {
      const left = 1 - clamp(r.d / R.len, 0, 1), want = 12 * left + Math.sin(r.t * 0.42 + i * 1.7) * 15 - i * 1.5, pull = clamp((want - (q.d - r.d)) * 0.3, -9, 9), done = r.phase === 'end', on = done && q.d - r.d > 0.5, top = done ? (on ? 22 : clamp((r.d - (i < 2 ? 1.6 : 7) - (i % 2) - q.d) * 1.3 + r.v, 0, 24)) : Math.max(8, (R.speed * q.pace * k * 0.35 + r.v * 0.65) / k + pull); q.v = damp(q.v, go ? top * (done ? 1 : k) : 0, dt * (done ? 3 : 1.4)); q.d += Math.max(0, q.v) * dt;
      let to = Math.sin(q.d * 0.017 + i * 2.1) * 3.4; for (const c of w.cones) if (!c.hit && c.d > q.d && c.d - q.d < 22 && Math.abs(c.off - to) < 1.9) to = c.off + (c.off > 0 ? -2.6 : 2.6); for (const o of w.rivals) if (o !== q && Math.abs(o.d - q.d) < 5 && Math.abs(o.off - q.off) < 2.1) to = q.off + (q.off >= o.off ? 1 : -1) * 1.6; if (done && !on) to = i % 2 ? 2.7 : -2.7; const was = q.off; q.off = clamp(damp(q.off, clamp(to, -4.8, 4.8), dt * (go ? 1.1 : 0)), -4.9, 4.9);
      const p = place(q.d, q.off), o = q.o, J = w.jumps.find((j) => q.d > j.d - 1.6 && q.d < j.d + 17); q.h = J ? Math.max(0, Math.sin(clamp((q.d - J.d + 1.6) / 18, 0, 1) * Math.PI)) * 1.5 : 0; o.visible = Math.abs(q.d - r.d) < 160 && !(r.view === 'end' && q.d - r.d > 0.5 && q.d - r.d < 16) && !(r.view === 'run' && q.d - r.d < -2 && q.d - r.d > -11 && Math.abs(q.off - r.off * 0.85) < 2); o.position.set(p.x, p.y + q.h, p.z); o.rotation.set(Math.atan(p.slope), p.yaw - clamp((q.off - was) / Math.max(dt, 0.001) * 0.05, -0.2, 0.2), 0, 'YXZ'); o.userData.roll(q.v * dt); });
    for (const f of w.fruits) { const s = f.o.userData.spin; if (!options.calm) s.rotation.y = S.t * 1.8 + f.d; f.o.visible = f.d - r.d < 110 && f.d - r.d > -8 && !(f.got > 0.4); if (f.got) { f.got += dt; f.o.position.y += dt * 5; f.o.scale.setScalar(Math.max(0.01, 1 - f.got / 0.4)); } }
  }
  function car(dt) {
    const p = place(r.d, r.off, r.h), c = w.car, b = c.userData.body; r.shake = Math.max(0, r.shake - dt); r.tilt = damp(r.tilt, r.side, dt * 6); c.position.set(p.x, p.y, p.z); c.rotation.set(Math.atan(p.slope) + (r.h ? clamp(r.vh * 0.045, -0.22, 0.25) : 0), p.yaw - r.tilt * 0.2, 0, 'YXZ'); b.rotation.z = options.calm ? 0 : r.tilt * 0.05 + p.bend * r.v * 0.35 + Math.sin(S.t * 60) * r.shake * 0.04; b.position.y = options.calm ? 0 : Math.sin(S.t * 31) * 0.006 * Math.min(1, r.v / 15) + Math.sin(S.t * 48) * r.shake * 0.06; c.userData.roll(r.v * dt); const f = r.boost > 0; c.userData.flames.forEach((q, i) => { q.visible = f; q.scale.z = 0.8 + Math.abs(Math.sin(S.t * 40 + i)) * 0.7; });
    Object.assign(S, { x: p.x, y: p.y, z: p.z, speed: 0, slopeTo: 0, yawTo: p.yaw, side: 0 });
  }
  addEventListener('keydown', (e) => { if (r && (e.code === 'Space' || e.code === 'KeyE') && !e.target.closest?.('dialog')) held = 1; }); addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'KeyE') held = 0; }); addEventListener('blur', () => { held = 0; }); let finger = null; $('act').addEventListener('pointerdown', (e) => { if (r) { held = 1; finger = e.pointerId; api.act(); } }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (e.pointerId === finger) { held = 0; finger = null; } }); // 방향 단추에서 뗀 손가락은 상관하지 않는다
  const api = {
    begin, reset, get on() { return !!r; }, get state() { return r && { d: r.d, off: r.off, v: r.v, push: r.push, h: r.h, meter: r.meter, boost: r.boost, stars: [...r.stars], ...r.n, phase: r.phase, view: r.view, rank: rank() }; }, get act_() { return w; },
    act() { if (r?.phase === 'run' && r.meter >= 1) turbo(); return true; },
    update(dt) { if (task) { const q = task; q.t += dt; if (q.fn(dt, q.t)) { if (task === q) task = null; q.ok(); } } if (!r || !w) { S.speed = 0; return; } car(dt); others(dt); w.update(dt, S.t, r.d, options.calm); if (r.phase === 'run') { hud(); engine(r.v, r.boost > 0 ? 1 : Math.max(0, r.push)); } },
    camera(to, look, tall) {
      if (!r) return false; const wide = tall <= 1; if (r.view === 'grid') { const u = options.calm ? 0.6 : clamp((S.t - (r.t0 ??= S.t)) / 2.8, 0, 1), f = wide ? 1 : 1.55, a = place(-6 + (4.5 - u * 2.5) * f, (4.4 - u * 0.6) * (wide ? 1 : 1.1), (1.1 + u * 0.5) * f), b = place(-5.6, -0.4, wide ? 0.75 : 0.3); to.set(a.x, a.y, a.z); look.set(b.x, b.y, b.z); return true; }
      if (r.view === 'end') { const a = place(r.d + (wide ? 7.5 : 11), 3.4, 1.5), b = place(r.d, wide ? -0.4 : 0, 0.8); to.set(a.x, a.y, a.z); look.set(b.x, b.y, b.z); return true; }
      const back = (6.6 + (options.calm ? 0 : Math.min(2, r.v * 0.04))) * tall, p = place(r.d - back, r.off * 0.8, 2.75 * tall + r.h * 0.55), q = place(r.d + 10, r.off * 0.72, 0.9 + r.h * 0.5); to.set(p.x, p.y, p.z); if (!options.calm && r.shake) to.y += Math.sin(S.t * 55) * r.shake * 0.12; look.set(q.x, q.y + (wide ? 0 : 1.2), q.z); return true;
    },
    get rate() { return 15; },
    /** 빨라질수록 화면이 넓어진다 */
    get zoom() { return !r || options.calm || r.phase !== 'run' ? 0 : r.boost > 0 ? 17 : r.pad > 0 ? 12 : 7 * Math.max(0, r.push); },
  };
  return api;
}
