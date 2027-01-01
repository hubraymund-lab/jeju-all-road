import { sfx } from './sfx.js';
import { options } from './ui.js';
import { place } from './world/course.js';
import { SPOT, kindOf, medalOf } from './world/award.js';

// 배리어프리 마라톤: 저절로 앞으로 가고, 좌우로 움직여 줍고 만나고, 단추 하나로 민다. 시간 제한이 없고 놓쳐도 끝까지 간다. 결승선 순서대로 시상하되 몇 등이든 상이 있다.
// 별 여섯 개: 감귤, 하이파이브, 발맞추기, 바람막이, 돌고래, 마지막 질주. 신바람이 가득 차면 단추로 질주한다.
const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k) => a + (b - a) * Math.min(1, k);
export const STARS = [['fruit', '귤', '감귤 줍기'], ['five', '손', '하이파이브'], ['together', '발', '발맞춰 달리기'], ['draft', '바람', '바람막이 뒤에서 쉬기'], ['dolphin', '물결', '돌고래 사진'], ['sprint', '힘', '마지막 질주']];
const TOGETHER = [130, 208], HEAD = [206, 266], SEA = [276, 326], SPRINT = 366;
export function createRace({ S, C, ui, me, play, gear, wear, keys, camera, finish, mirror }) {
  const R = C.race, GO = matchMedia('(pointer:coarse)').matches ? '노란 단추를' : '↑를'; let task = null, r = null, up = 0, held = 0; const slow = () => (options.slow ? C.player.slowFactor : 1);
  const run = (fn) => new Promise((ok) => { task = { fn, ok, t: 0 }; }), rest = (s) => run((dt, t) => t > s), cut = async (fn) => { await run((dt) => { S.fade = Math.min(1.15, S.fade + dt * 3.9); return S.fade >= 1.1; }); fn(); };
  const pop = (text) => { const p = $('racePop'); p.textContent = text; p.hidden = false; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); clearTimeout(pop.t); pop.t = setTimeout(() => { p.hidden = true; }, 950); };
  const star = (k) => { if (r.stars.has(k)) return; r.stars.add(k); sfx('stamp'); play.toast(`별 하나! ${STARS.find((q) => q[0] === k)[2]}`); };
  const feed = (v) => { const was = r.wind; r.wind = Math.min(1, r.wind + v); if (was < 1 && r.wind >= 1) { pop('신바람 가득!'); sfx('ok'); } };
  const sit = () => { const p = place(r.d, r.off); Object.assign(S, { x: p.x, y: p.y, z: p.z, speed: r.v, slopeTo: p.slope, yawTo: p.yaw - r.side * 0.3, side: r.side }); };
  const label = () => (r.phase !== 'run' ? '' : r.dolphin === 1 ? '돌고래 찍기!' : r.wind >= 1 ? '신바람 쓰기!' : gear.feel.push ? '힘껏 밀기' : '속도 올리기');
  /** 같이 달리는 일곱 사람 가운데 지금 몇 등인지. 돌이와 하늘 님 짝, 바람막이는 세지 않는다 */
  const rank = () => 1 + S.world.race.mates.filter((m) => m.d > r.d).length;
  const goal = () => {
    const n = r.n, q = R.need; if (r.d < 8) return `${GO} 누르고 있으면 점점 빨라져요. ← →로 움직여요.`; if (r.d < 64) return `감귤을 주우면 신바람이 차요. 파란 화살표는 순풍이에요. (감귤 ${n.fruit}/${q.fruit})`; if (r.d < TOGETHER[0]) return `손 내민 사람 가까이 지나가면 하이파이브! (${n.five}/${q.five})`;
    if (r.d < TOGETHER[1]) return r.stars.has('together') ? '하늘 님과 발이 척척 맞아요!' : `하늘 님과 가이드 옆에서 나란히 달려요. (${Math.floor(n.together)}/${q.together})`; if (r.d < HEAD[1]) return r.stars.has('draft') ? '고갯마루가 보여요!' : `맞바람 오르막! 풍선 단 사람들 바로 뒤로 가면 바람을 막아 줘요. (${Math.floor(n.draft)}/${q.draft})`;
    if (r.d < SEA[1]) return r.stars.has('dolphin') ? '돌고래가 함께 헤엄쳐요. 내리막을 즐겨요!' : '왼쪽 바다를 봐요! 돌고래가 뛰면 단추를 눌러 찍어요.'; if (r.d < SPRINT) return `결승선이 가까워요. 감귤 ${n.fruit}/${q.fruit}, 하이파이브 ${n.five}/${q.five}`; return `마지막 질주! ${GO} 꾹 누르고 돌이와 나란히! (${Math.min(q.sprint, n.sprint)}/${q.sprint})`;
  };
  function hud() {
    $('race').hidden = false; $('raceTitle').textContent = `지금 ${rank()}등 / 7명`; $('raceKm').textContent = `${document.body.classList.contains('phone') ? `${rank()}등 · ` : ''}시속 ${Math.round(r.v * 3.6)}km · ${(clamp(r.d / R.len, 0, 1) * 5).toFixed(1)} / 5km`; $('raceBar').firstElementChild.style.width = `${clamp(r.d / R.len, 0, 1) * 97}%`; const g = goal(); if ($('raceGoal').textContent !== g) $('raceGoal').textContent = g;
    const key = [...r.stars].join(); if (key !== r.key) { r.key = key; $('raceStars').innerHTML = STARS.map(([k, s, n]) => `<li class="${r.stars.has(k) ? 'on' : ''}" aria-label="${n}${r.stars.has(k) ? ' 완료' : ''}">${r.stars.has(k) ? '★' : s}</li>`).join(''); }
    $('raceWind').style.width = `${(r.boost > 0 ? r.boost / R.wind[1] : r.wind) * 100}%`; $('race').classList.toggle('full', r.wind >= 1 || r.boost > 0); $('raceWindText').textContent = r.boost > 0 ? '질주!' : '신바람'; $('wind').classList.toggle('on', r.boost > 0 || r.pad > 0 || r.push > 0.85);
    const l = label(); $('act').hidden = !l; if (l && $('actLabel').textContent !== l) $('actLabel').textContent = l;
  }
  function reset() { task = null; document.body.classList.remove('award'); if (r) { $('race').hidden = $('racePop').hidden = $('act').hidden = true; $('wind').classList.remove('on'); $('snap').classList.remove('big'); } r = null; S.raced = false; }
  async function begin() {
    const w = S.world.race; S.raced = true; for (const k in keys) keys[k] = 0; S.speed = 0; ui.say(''); ui.hint('');
    r = { d: R.line - S.z, off: S.x, v: 0, side: 0, wind: 0, boost: 0, pad: 0, kick: 0, cool: 0, push: 0, beat: 0, stars: new Set(), n: { fruit: 0, five: 0, together: 0, draft: 0, sprint: 0 }, phase: 'wait', dolphin: 0, dt: 0, ph: 0, view: 'run', rd: 44, ro: 2.4, kiss: 0, jump: 0 }; w.d = r.d; S.mode = 'race'; w.fruitsMade ??= play.scatter(w.fruits.map((f) => place(f.d, f.off)), S.world.root); w.fruits.forEach((f, i) => { f.o = w.fruitsMade[i]; }); wear('bib', true);
    const a = await ui.ask(`배리어프리 마라톤 5km 출발선이에요! 가만히 있어도 앞으로 가고, ${GO} 누르고 있으면 점점 빨라져요. ← →로 움직여 감귤을 주워요. 몇 등으로 들어와도 상이 있고, 시간 제한은 없어요.`, [['go', '모두와 함께 달리기'], ['skip', '이번에는 결승선에서 응원하기']]);
    if (a === 'skip') { await cut(() => { r.d = R.len - 9; r.off = 3.1; sit(); r.view = 'cheer'; S.yaw = S.yawTo = place(r.d).yaw + 0.9; me.userData.pose('wave'); S.speed = 0; }); ui.say('결승선 옆에서 손을 흔들었어요. 들어오는 사람마다 활짝 웃어 줍니다.'); await rest(4.5); me.userData.pose(null); wear('bib', false); $('race').hidden = true; await ceremony(0); finish(); return; }
    mirror.set({}); hud(); await run((dt) => { r.d = damp(r.d, -1.2, dt * 2.2); r.off = damp(r.off, 0, dt * 2.2); r.v = r.d < -1.35 ? 1.4 : 0; return r.v === 0; });
    for (const n of [3, 2, 1]) { pop(String(n)); sfx('count', n); await rest(options.slow ? 1.4 : 0.9); } pop('출발!'); sfx('count', 0); w.toss(place(3, 0, 5), 70, 2, 9); r.phase = 'run'; await run(tick);
    // 결승
    r.rank = rank(); r.phase = 'end'; $('act').hidden = true; $('wind').classList.remove('on'); sfx('whoosh'); pop(`${r.rank}등 완주!`); w.toss(place(R.len + 3, 0, 5.6), 160, 2.5, 10); play.stamp(); await run((dt, t) => { r.boost = r.pad = 0; r.v = damp(r.v, t < 1.2 ? 4 : 0, dt * 1.8); r.side = 0; r.off = damp(r.off, 0, dt); r.d += r.v * dt; if (w.ribbon.visible) { w.ribbon.visible = t < 0.5; w.ribbon.position.z -= r.v * dt; } return t > 2.6; });
    await ceremony(r.rank); finish();
  }
  /** 시상식: 3등부터 부르고, 1~3등은 경사로로 시상대에 오른다. 4등부터는 시상대 앞에서 이름 있는 상을 받는다. n이 0이면 응원상 */
  async function ceremony(n) {
    const w = S.world.race, A = w.award, P = C.prize, base = place(R.len + 17), k = options.slow ? 1.5 : 1, at = (x, y, z) => { const c = Math.cos(base.yaw), s = Math.sin(base.yaw); return { x: base.x + x * c + z * s, y: base.y + y, z: base.z - x * s + z * c }; };
    const list = [...w.mates].sort((a, b) => b.d - a.d); if (n) list.splice(n - 1, 0, null); const mine = n >= 1 && n <= 3 ? n : 0, spot = SPOT[mine], ramp = spot[1] * 12, name = (m) => `${m.no}번 선수`, title = n ? P.names[n - 1] : P.cheer, fruit = (P.fruit[n - 1] ?? P.rest), giver = A.userData.giver;
    const go = (x, z) => { const h = mine ? spot[1] * clamp((1.13 + ramp - z) / ramp, 0, 1) : spot[1], p = at(x, h, z); Object.assign(S, { x: p.x, y: p.y, z: p.z }); }, wait = (s) => { r.fast = false; $('act').hidden = false; $('actLabel').textContent = '다음'; return run((dt, t) => t > s * k || r.fast); };
    await cut(() => {
      r.phase = r.view = 'award'; document.body.classList.add('award'); $('race').hidden = true; w.ribbon.visible = false; A.visible = true; wear('pose', null); S.speed = 0; r.aw = { list, at, base, called: new Set(), look: null, mine }; list.forEach((m) => { if (m?.medal) m.medal.visible = false; });
      go(mine ? spot[0] : 3.6, mine ? 1.7 + ramp : -2.7); S.yaw = S.yawTo = base.yaw + (mine ? 0 : Math.PI / 2); mine ? giver.userData.stand(spot[0] + 0.74, spot[1], spot[2] - 0.5, 0, 'busy') : giver.userData.stand(-4.7, 0, -3.3, 1.5, 'busy'); r.aw.way = mine ? [] : [[-0.84, spot[2] - 0.56]]; r.aw.giver = giver; giver.userData.with = true; /* 메달을 걸어 주려고 다가서는 사람 */ r.aw.prop = medalOf(kindOf(mine)); A.add(r.aw.prop); r.aw.lift = 0;
    });
    ui.say('시상식을 시작해요! 시상대마다 경사로가 있어서 누구나 같은 길로 올라가요.'); await wait(P.call * 1.25);
    const receive = async () => {
      r.aw.look = 'me'; const from = mine ? 1.7 + ramp : 3.6, to = mine ? spot[2] : 0; S.speed = 1.6; r.aw.fixed = true; await run((dt, t) => { const u = clamp(t / (P.roll * k), 0, 1), e = u * u * (3 - 2 * u); mine ? go(spot[0], from + (to - from) * e) : go(from + (to - from) * e, -2.7); S.speed = Math.abs(to - from) / (P.roll * k) * 6 * u * (1 - u); return u >= 1; }); S.speed = 0; S.yawTo = base.yaw;
      ui.say(mine ? `${n}등, 64번 선수! 자원봉사자가 ${title}을 목에 걸어 줍니다.` : n ? `${n}등으로 들어온 64번 선수에게는 ‘${title}’을 드립니다!` : `결승선에서 끝까지 손을 흔들어 준 64번 선수에게 ‘${title}’을 드립니다!`); await run((dt, t) => { r.aw.lift = clamp(t / (P.hang * k), 0, 1); return t > P.hang * k; });
      r.aw.prop.visible = false; r.aw.done = true; wear('medal', kindOf(mine)); me.userData.pose('cheer'); sfx('stamp'); pop(title + '!'); const p = at(spot[0], 3.4, spot[2]); w.toss(p, 110, 2, 3.5); await wait(P.call);
    };
    for (const q of [3, 2, 1]) { if (q === n) { await receive(); continue; } const m = list[q - 1]; r.aw.look = q; ui.say(`${q}등, ${name(m)}! ${P.names[q - 1]}입니다.`); r.aw.called.add(m); if (m.medal) m.medal.removeFromParent(); m.medal = medalOf(kindOf(q)); m.o.userData.kit.upper.add(m.medal); sfx('clap'); w.toss(at(SPOT[q][0], 3.2, -0.4), 50, 2, 2.4); await wait(P.call); }
    if (!mine) await receive(); $('act').hidden = true;
    r.aw.look = null; r.aw.all = true; ui.say(''); w.toss(at(0, 4, -1), 130, 2, 7); await rest(1.5); play.photo(); $('snap').classList.add('big'); await rest(2.4 * k); $('snap').classList.remove('big'); $('snap').hidden = true;
    const gift = r.stars.size * R.starBonus; play.earn(gift + fruit);
    await ui.ask(n ? `5km 완주! ${n}등으로 들어와 ${title}을 받았어요. 별 ${r.stars.size}개, 하이파이브 ${r.n.five}번. 감귤 ${gift + fruit}개를 선물로 받았습니다.` : `${title}과 감귤 ${fruit}개를 받았어요. 응원도 함께 달리는 일입니다.`, [['on', '메달을 걸고 축제로 가기']]); me.userData.pose(null); S.wear.pose = null; document.body.classList.remove('award');
  }
  /** 시상식에서 사람들이 서 있는 자리 */
  function gather(dt) {
    const w = S.world.race, a = r.aw, t = S.t, { at, base } = a, side = [[-3.4, -1.7], [3.4, -1.7], [-4.15, -2.2], [4.15, -2.2]]; let s = 0;
    const set = (o, x, y, z, turn, front) => { const p = at(x, y, z); o.visible = o.userData.shown = true; o.position.set(p.x, p.y, p.z); o.rotation.set(0, base.yaw + turn + (front ? Math.PI : 0), 0); };
    a.list.forEach((m, i) => { if (!m) return; const up = i < 3, q = up ? SPOT[i + 1] : [side[s][0], 0, side[s++][1]], u = m.o.userData, joy = a.all || a.called.has(m) && a.look === i + 1; set(m.o, q[0], q[1], q[2], up ? 0 : Math.sign(q[0]) * 0.75, !m.wheel); if (m.wheel) { u.pose(joy ? 'cheer' : a.called.has(m) || !up ? 'wave' : null); u.animate(dt, 0, 0, 0); } else { u.idle(t); if (joy || i === 4) u.wave(t); else u.clap(t); } });
    set(w.pair, -5.0, 0, -2.7, -0.85, 1); w.pair.children.slice(0, 2).forEach((p) => p.userData.clap?.(t)); set(w.rival, 5.0, 0, -2.7, 0.85, 1); w.rival.userData.run(Math.sin(t * 5) * 0.6); w.pacers.visible = false; for (const f of w.fruits) if (f.o) f.o.visible = false; w.dolphins.forEach((d) => { d.o.visible = false; });
    // 메달을 두 손에 들고 있다가 머리 위로 올려 목에 건다
    const g = a.giver, U = g.userData, q = SPOT[a.mine], u = a.lift, up = clamp(u / 0.4, 0, 1), down = clamp((u - 0.5) / 0.4, 0, 1), y = 1.0 + up * 0.5 - down * 0.34, z = 0.36 + up * 0.2; const walk = a.look === 'me' && a.way.length; if (walk) U.route(a.way, dt, 2.4); else if (a.mine || a.look === 'me' || a.all) g.rotation.y = damp(g.rotation.y, Math.atan2(a.mine ? -0.74 : 0.74, 0.5), dt * 6);
    if (a.done) { U.idle(t); U.clap(t); } else { const legs = U.kit.legs.map(({ hip, knee }) => [hip.rotation.x, knee.rotation.x]); U.hands(1, y, z); if (walk) U.kit.legs.forEach((l, i) => { l.hip.rotation.x = legs[i][0]; l.knee.rotation.x = legs[i][1]; }); const n = g.rotation.y, k = up * up * (3 - 2 * up), hx = g.position.x + Math.sin(n) * z, hz = g.position.z + Math.cos(n) * z; a.prop.position.set(hx + (q[0] - hx) * k, g.position.y + y - 0.46, hz + (q[2] - 0.12 - hz) * k); a.prop.rotation.y = Math.PI; }
  }
  const near = (o, a, b) => Math.abs(r.d - o.d) < a && Math.abs(r.off - o.off) < b;
  function tick(dt) {
    const w = S.world.race, k = slow(), f = gear.feel, n = r.n, q = R.need, d = r.d; r.ph += dt;
    const on = !!(keys.up || held); if (keys.up && !up) act(); up = keys.up;
    // 누르고 있으면 점점 빨라지고, 놓으면 천천히 제 속도로 돌아온다
    r.push = clamp(r.push + dt * (on ? 1 / R.rise : -1 / R.fall), 0, 1); if (on) { feed(R.gain.hold * dt); r.beat += dt * (1 + r.push); if (r.beat > 0.55) { r.beat = 0; sfx('drum'); if (d > SPRINT) hurry(); } }
    // 빠르기
    const head = d > HEAD[0] && d < HEAD[1] && !r.shelter && r.boost <= 0; let v = R.speed * Math.sqrt(f.speed) * (head ? R.head : r.shelter ? 1.05 : 1); if (r.boost > 0) { v += R.wind[0]; r.boost -= dt; } if (r.pad > 0) { v += R.pad[0]; r.pad -= dt; } r.kick = Math.max(0, r.kick - dt * 1.4); r.cool -= dt; v += r.kick + R.hold * r.push * (head ? 0.6 : 1); r.v += (v * k - r.v) * Math.min(1, dt * 3.4); r.d += r.v * dt;
    const want = keys.right - keys.left; r.side += (want - r.side) * Math.min(1, dt * 6); r.off = clamp(r.off + r.side * R.side * Math.sqrt(f.side) * (options.slow ? 0.75 : 1) * dt, -R.lane, R.lane);
    for (const o of w.fruits) if (o.o.visible && !o.got && near(o, 0.95, 0.95)) { o.got = 0.001; n.fruit++; play.earn(R.fruitEach); sfx('pick', n.fruit); feed(R.gain.fruit); if (n.fruit >= q.fruit) star('fruit'); }
    for (const o of w.pads) if (!o.hit && near(o, 1.6, 1.15)) { o.hit = 1; r.pad = R.pad[1]; pop('순풍!'); sfx('whoosh'); }
    for (const o of w.fives) if (!o.hit && Math.abs(d - o.d) < 0.9 && r.off * o.s > 1.35) { o.hit = 1; n.five++; r.clap = [o.s, 0.45]; pop('짝!'); sfx('clap'); feed(R.gain.five); w.toss(place(o.d, o.s * 3, 1.6), 8, 2.4, 0.4); if (n.five >= q.five) star('five'); }
    if (d > TOGETHER[0] && d < TOGETHER[1]) { const beside = Math.abs(r.off - r.po) < 2.35 && Math.abs(r.pd - r.d) < 2.6; if (beside && !r.stars.has('together')) { const a = Math.floor(n.together); n.together += dt; feed(R.gain.together * dt); if (Math.floor(n.together) > a) { pop(['하나', '둘', '셋', '넷', '다섯!'][a] || '척척'); sfx('drum'); } if (n.together >= q.together) { star('together'); r.wind = 1; } } }
    r.shelter = d > HEAD[0] && d < HEAD[1] && Math.abs(r.off - r.co) < 1.15; if (r.shelter && !r.stars.has('draft')) { n.draft += dt; if (n.draft >= q.draft) star('draft'); }
    r.dolphin = d > SEA[0] && d < SEA[1] && !r.stars.has('dolphin') && w.dolphins.some(({ k: i }) => leap(i) > 0.12 && leap(i) < 0.9) ? 1 : 0; if (r.dolphin && !r.called) { r.called = 1; sfx('dolphin'); pop('돌고래다!'); }
    return r.d >= R.len;
  }
  const leap = (i) => ((r.ph * 0.42 + i * 0.27) % 1) / 0.72;
  function hurry() { r.n.sprint++; if (r.n.sprint >= R.need.sprint) star('sprint'); }
  function act() {
    if (r?.phase === 'award') { r.fast = true; return true; } if (!r || r.phase !== 'run') return false; if (r.dolphin === 1) { $('act').hidden = true; play.photo(); star('dolphin'); feed(0.3); return true; }
    if (r.d > SPRINT) hurry();
    if (r.wind >= 1) { r.wind = 0; r.boost = R.wind[1]; pop('신바람 질주!'); sfx('whoosh'); S.world.race.toss(place(r.d + 2, r.off, 0.8), 40, 4, 2.4); return true; }
    if (r.cool <= 0) { r.kick = Math.min(R.push * 1.8, r.kick + R.push); r.cool = 0.28; feed(R.gain.push); sfx('drum'); } return true;
  }
  /** 함께 달리는 사람과 돌고래의 자리 */
  function others(dt) {
    if (r.aw) { gather(dt); return; }
    const w = S.world.race, d = r.d, go = r.phase !== 'wait', k = slow(), t = S.t, step = (o, D, off, v, ph, wheel, turn = 0) => { const p = place(D, off); o.visible = o.userData.shown = Math.abs(D - d) < 85 && !(r.phase === 'run' && D - d < -2.4 && D - d > -8 && Math.abs(off - r.off * 0.8) < 1.5); // 카메라와 주인공 사이는 비운다
      o.position.set(p.x, p.y, p.z); if (wheel) { o.rotation.set(p.slope, p.yaw + turn, 0); o.userData.animate(dt, v, 0, p.slope); } else { o.rotation.y = p.yaw + Math.PI + turn; v > 0.4 ? o.userData.run(ph) : (o.userData.idle || o.userData.run)(o.userData.idle ? t : 0); } };
    w.mates.forEach((m, i) => { if (go) { const gap = m.d - d, hill = m.d > HEAD[0] && m.d < HEAD[1] ? R.mates.hill : 1, own = (R.mates.speed[i] + Math.sin(t * 0.4 + i * 1.9) * 0.4) * k * Math.sqrt(gear.feel.speed) * hill; m.v = damp(m.v || 0, r.phase === 'run' ? (gap > R.mates.ahead + i * 1.6 ? Math.min(own, r.v) : gap < -R.mates.behind ? Math.max(own, r.v) : own) : Math.min(r.v + 1, 5 * k), dt * 1.5); /* 저마다 제 빠르기로 달리되 너무 멀어지지는 않는다 */ m.d += m.v * dt; m.ph += dt * (2 + m.v * 0.95); } const side = m.off >= 0 ? 1 : -1, close = Math.abs(m.d - d) < 4.2 && Math.abs(m.off - r.off) < 1.3, goal = close ? clamp(r.off + (Math.sign(m.off - r.off) || side) * 1.5, -3.4, 3.4) : m.off; m.o2 = damp(m.o2 ?? m.off, goal, dt * (close ? 3.6 : 2.4)); step(m.o, m.d, m.o2, m.v || 0, m.ph, m.wheel); });
    const P = false, join = d > TOGETHER[0] - 26; r.pd ??= TOGETHER[0] + 3; if (join && d < TOGETHER[1] + 4 && r.pd - d < 3) r.pd = Math.max(r.pd, damp(r.pd, d + 0.5, dt * 1.6)) + 0; if (d >= r.pd - 0.4 && d < TOGETHER[1]) r.pd = d + 0.4; else if (d >= TOGETHER[1]) r.pd += r.v * 0.8 * dt; r.po = 1.7 + Math.sin(t * 0.35) * 0.7; const pr = r.pd < d + 40 && go; step(w.pair, P ? d + 0.35 : r.pd, P ? -1.75 : r.po, pr && !P ? 5 : 0, r.ph * 8.4, 0, P ? -0.2 : 0);
    r.cd ??= HEAD[0] + 6; if (d >= HEAD[1]) r.cd += Math.max(r.v * 1.12, 4) * dt; else if (d > HEAD[0] - 1) { r.cd = Math.max(r.cd, damp(r.cd, d + 3.4, dt * 5)); if (r.cd < d + 2.6 && d < HEAD[1]) r.cd = d + 2.6; } r.co = Math.sin((d - HEAD[0]) * 0.065) * 1.7; step(w.pacers, r.cd, r.co, d > HEAD[0] - 20 ? 5 : 0, r.ph * 8, 0);
    // 돌이: 앞서거니 뒤서거니 하다가 결승선에서는 늘 나란히
    if (go && r.phase !== 'wait') { const lead = d > SPRINT ? clamp(3.8 - r.n.sprint * 0.36, 0.9, 3.8) * clamp((R.len - d) / 14, 0, 1) : Math.sin(r.ph * 0.21) * 5.5 + 8; r.rd = P ? d + 0.3 : damp(r.rd, d + lead, dt * 1.1); const cross = Math.abs(r.rd - d) < 2.4; r.ro = P ? 1.75 : damp(r.ro, cross ? (r.off > 0 ? -1 : 1) * Math.max(1.5, 1.7 - Math.abs(r.off) + 1.2) + (r.off > 0 ? 0.2 : -0.2) : 2.2, dt * 2); } step(w.rival, r.phase === 'wait' ? 3.4 : r.rd, r.phase === 'wait' ? -0.2 : clamp(r.ro, -3.6, 3.6), go && !P ? 5 : 0, r.ph * 8.8, 0, P ? 0.2 : 0); if (P) w.rival.userData.run(t * 3);
    const on = d > SEA[0] - 30 && d < SEA[1] + 20; w.dolphins.forEach(({ o, k: i }) => { const u = leap(i), p = place(d + (r.tall ? 48 : 13) + i * 2.6 + u * 4.5, -20.5 - (i % 2) * 4); o.visible = on && u < 1; if (!on) return; o.scale.setScalar((1.5 + (i % 2) * 0.2) * (r.tall ? 1.7 : 1)); o.position.set(p.x, -1.9 + Math.sin(u * Math.PI) * (3 + (i % 2) * 0.8) * (r.tall ? 1.4 : 1), p.z); o.rotation.set(-Math.cos(u * Math.PI) * 0.95, p.yaw + Math.PI, 0, 'YXZ'); if (u < 1 && !options.calm && ((u < 0.08) || (u > 0.86 && u < 0.97)) && r.ph - r.jump > 0.03) { r.jump = r.ph; w.toss({ x: p.x, y: -0.9, z: p.z }, 2, 3, 0.9); } });
    for (const f of w.fruits) if (f.o) { const s = f.o.userData.spin; if (!options.calm) { s.rotation.y = t * 1.8 + f.d; s.position.y = 0.72 + Math.sin(t * 2.4 + f.d) * 0.06; } f.o.visible = f.d - d < 70 && f.d - d > -8 && !(f.got > 0.4); if (f.got) { f.got += dt; f.o.position.y += dt * 4; f.o.scale.setScalar(Math.max(0.01, 1 - f.got / 0.4)); } }
    if (r.clap) { r.clap[1] -= dt; if (r.clap[1] <= 0) r.clap = null; } me.userData.five?.(r.clap?.[0] || 0);
  }
  // 스페이스·E나 노란 단추를 누르고 있는 동안
  addEventListener('keydown', (e) => { if (r && (e.code === 'Space' || e.code === 'KeyE') && !e.target.closest?.('dialog')) held = 1; }); addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'KeyE') held = 0; }); addEventListener('blur', () => { held = 0; });
  let finger = null; $('act').addEventListener('pointerdown', (e) => { if (r) { held = 1; finger = e.pointerId; } }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (e.pointerId === finger) { held = 0; finger = null; } }); // 방향 단추에서 뗀 손가락은 상관하지 않는다 $('act').addEventListener('contextmenu', (e) => e.preventDefault());
  return {
    begin, reset, act, get state() { return r && { d: r.d, off: r.off, v: r.v, wind: r.wind, boost: r.boost, push: r.push, stars: [...r.stars], ...r.n, phase: r.phase, rank: r.rank, now: r.phase === 'run' ? rank() : 0, look: r.aw?.look, dolphin: r.dolphin, po: r.po, pd: r.pd, co: r.co, view: r.view }; }, get on() { return !!r; },
    update(dt) { if (!r) return; if (task) { const q = task; q.t += dt; if (q.fn(dt, q.t)) { if (task === q) task = null; q.ok(); } } if (!r) return; S.world.race.d = r.d; if (r.view === 'run') sit(); else S.slopeTo = 0; others(dt); if (r.phase === 'run') hud(); },
    /** 달리는 동안에는 길을 따라 뒤에서, 사진은 앞에서 */
    camera(to, look, tall) {
      if (!r) return false; const wide = tall <= 1; r.tall = !wide; if (r.aw) { const a = r.aw, q = a.look === 'me' ? SPOT[a.mine] : a.look ? SPOT[a.look] : null, p = q ? a.at(q[0] - 1.0, q[1] + 1.45, q[2] - (wide ? 3.5 : 4.4)) : a.at(-0.5, 1.75, wide ? -8.3 : -12.5), l = q ? a.at(q[0] + (wide ? 0.25 : 0), q[1] + (wide ? 0.95 : 0.7), q[2]) : a.at(0, wide ? 1.25 : 0.6, 0); to.set(p.x, p.y, p.z); look.set(l.x, l.y, l.z); return true; } if (r.view === 'cheer') { const p = place(r.d + 4.2, 1.4, 1.7), q = place(r.d, 2.2, 1); to.set(p.x, p.y, p.z); look.set(q.x, q.y, q.z); return true; }
      const p = place(r.d - 5.3 * tall, r.off * 0.72, 2.45 * tall), q = place(r.d + 6, r.off * 0.6, 0.85); r.lx = damp(r.lx ?? 0, r.dolphin || (r.d > SEA[0] && r.d < SEA[1] && !r.stars.has('dolphin')) ? 1 : 0, 0.03); to.set(p.x + r.lx * 1.2, p.y + r.lx * 0.35, p.z); look.set(q.x - r.lx * (wide ? 3.4 : 2.4), q.y + (wide ? 0 : 1.5), q.z); return true;
    },
    /** 빨라질수록 화면이 넓어진다 */
    get zoom() { return !r || options.calm || r.phase !== 'run' ? 0 : r.boost > 0 || r.pad > 0 ? 13 : 9 * r.push; },
  };
}
