import * as THREE from 'three';
import { sfx } from './sfx.js';
import { options } from './ui.js';
import { MAIN } from './scenes/index.js';

// 관광지 둘러보기: 지도에서 골라 가고, 길이 끊긴 자리에서 불편을 몸으로 느껴 본 다음, 이어진 길로 그곳의 가장 좋은 것을 만난다.
// 장면 파일의 trial(느껴 보기)과 reward(이어진 다음의 즐거움)는 여기서 만든 도구 T만 쓴다. 언제든 그만둘 수 있고 점수에는 영향이 없다.
const $ = (id) => document.getElementById(id), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), damp = (a, b, k) => a + (b - a) * Math.min(1, k), V = THREE.Vector3;
/** 지도 위의 자리(0~100) */
const PINS = [[88, 38], [52, 88], [73, 27], [34, 33], [20, 70], [66, 80], [45, 21], [61, 19]];
export function createTour({ S, C, ui, me, play, keys, chapters, go }) {
  const Q = C.tour, touch = matchMedia('(pointer:coarse)').matches; let task = null, cam = null, tapped = 0, held = 0, up = 0, out = false, on = false, resume = 'rental'; const seen = new Set(), felt = new Map(), eye = new V(), at = new V();
  const slow = () => (options.slow ? C.player.slowFactor : 1);
  /** 매 순간 fn(dt, 지난 시간)을 부르고 참이면 다음으로 간다. 그만두면 남은 일을 모두 건너뛴다 */
  const run = (fn) => (out ? Promise.resolve() : new Promise((ok) => { task = { fn, ok, t: 0 }; }));
  const pop = (text) => { const p = $('racePop'); p.textContent = text; p.hidden = false; p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); clearTimeout(pop.t); pop.t = setTimeout(() => { p.hidden = true; }, 950); };
  const words = (s) => (touch ? s.replaceAll('↑를', '‘앞으로’를').replaceAll('↑로', '‘앞으로’로').replaceAll('↑', '앞으로') : s); // 폰에는 ↑ 단추 대신 ‘앞으로’가 있다
  const T = {
    S, C: Q, me, keys, options, play, sfx, pop, run, damp, clamp, touch, GO: touch ? '노란 단추' : '스페이스',
    rest: (s) => run((dt, t) => t > s * (options.slow ? 1.5 : 1)), get k() { return slow(); }, get out() { return out; }, get tall() { return innerHeight > innerWidth * 1.25; },
    goal(text) { text = words(text); if ($('seaGoal').textContent !== text) $('seaGoal').textContent = text; }, count(text) { if ($('seaCount').textContent !== text) $('seaCount').textContent = text; }, keysText(text) { $('seaKeys').textContent = text; },
    bar(v) { $('seaBar').hidden = v === null; if (v !== null) $('seaBar').firstElementChild.style.width = `${clamp(v, 0, 1) * 100}%`; },
    /** 노란 단추. 글이 없으면 감춘다 */
    btn(label) { $('act').hidden = !label; if (label && $('actLabel').textContent !== label) $('actLabel').textContent = label; },
    /** 단추를 방금 눌렀나 */ tap() { const n = tapped; tapped = 0; return n > 0; }, get held() { return !!(held || keys.up); }, get side() { return keys.right - keys.left; },
    /** 카메라 자리와 보는 곳. 세로 화면에서는 back배만큼 물러난다 */
    cam(e, l, { rate = 4, back = 1.3, snap = false } = {}) { cam = { e, l, rate, back, snap: snap || !cam }; }, free() { cam = null; },
    say: (t) => ui.say(t), time: (j) => go.time(j), ask: async (text, items) => { if (out) return items.at(-1)[0]; S.mode = 'tour'; const a = await ui.ask(text, items); S.mode = 'tour'; return a; }, photo: () => play.photo(), get camAt() { return cam; },
    /** 화면을 잠깐 어둡게 하고 그 사이에 바꾼다 */
    async cut(fn) { if (!out) await run((dt) => { S.fade = Math.min(1.15, S.fade + dt * 3.9); return S.fade >= 1.1; }); fn(); if (cam) cam.snap = true; },
    /** 눈에 보이는 모습을 바꾼다(흐리게, 어둡게) */ see(filter) { $('stage').style.filter = filter || ''; },
    glide,
  };
  /** 길(곡선)을 따라 미끄러진다: 청룡열차, 물길, 하늘. 저절로 가고 ← →로 기울여 감귤을 줍는다 */
  async function glide({ points, speed = 12, min = 5, max = 24, pull = 5, lane = 1.1, side = 3, fruits = [], ride, seat = 0, back = 5.2, high = 2.1, ahead = 7, body = 1, goal, tick }) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new V(...p)), false, 'centripetal'); curve.arcLengthDivisions = 600; const len = curve.getLength(), p = new V(), q = new V(), r = new V(), a = new V(), b = new V(); let d = 0.5, v = speed, off = 0, bank = 0, got = 0;
    const where = (dd, o, to, h = 0) => { const u = clamp(dd / len, 0, 1); curve.getPointAt(u, to); curve.getTangentAt(u, q); r.set(-q.z, 0, q.x).normalize(); return to.addScaledVector(r, o).setY(to.y + h); };
    const list = fruits.map(([u, o]) => { const w = where(u * len, o, a); return { d: u * len, o, g: play.scatter([{ x: w.x, y: w.y + seat - 0.05, z: w.z }], S.world.root)[0] }; }); T.goal(goal || '← →로 기울여 감귤을 주워요.');
    await run((dt, t) => {
      where(d, off * body, p, seat); const drop = q.y; v = clamp(v + (-drop * pull * 2.4 + (speed - v) * 0.35) * dt, min, max); d += v * slow() * dt; bank = damp(bank, T.side, dt * 4); off = clamp(off + bank * side * slow() * dt, -lane, lane);
      Object.assign(S, { x: p.x, y: p.y, z: p.z, speed: 0, side: bank }); S.yaw = S.yawTo = Math.atan2(-q.x, -q.z); S.slopeTo = q.y; S.slope = damp(S.slope, q.y, dt * 6);
      if (ride) { ride.position.copy(p).setY(p.y - seat); ride.rotation.set(q.y, S.yaw, options.calm ? 0 : -bank * 0.16, 'YXZ'); } tick?.(dt, t, d / len, v);
      for (const f of list) { const s = f.g.userData.spin; if (!options.calm) s.rotation.y = t * 2 + f.d; if (!f.hit && Math.abs(f.d - d) < 1.1 && Math.abs(f.o - off) < 0.85) { f.hit = 1; got++; f.g.visible = false; play.earn(1); sfx('pick', got); } }
      T.count(`시속 ${Math.round(v * 3.6)}km`); T.bar(d / len); where(d - back, off * 0.6 * body, a, seat + high + Math.max(0, drop) * 1.6); where(d + ahead, off * 0.4 * body, b, seat + 0.9); T.cam(a.toArray(), b.toArray(), { rate: 7, back: 1.18 }); return d >= len - 1.5;
    });
    return got;
  }
  const panel = (title, quit) => { on = true; out = false; tapped = held = 0; cam = null; for (const k in keys) keys[k] = 0; $('sea').hidden = false; $('sea').classList.remove('show'); $('seaTitle').textContent = title; $('seaList').innerHTML = ''; $('seaQuit').hidden = false; $('seaQuit').textContent = quit; T.goal(''); T.count(''); T.keysText(''); T.bar(null); T.btn(''); S.mode = 'tour'; };
  function clear() { T.see(''); T.btn(''); T.bar(null); $('sea').hidden = $('racePop').hidden = true; $('seaQuit').textContent = '그만하기'; $('snap').classList.remove('big'); cam = null; on = false; }
  /** 앞 장면에서 하던 것을 모두 치운다 */
  function reset() { task = null; if (on) clear(); out = false; S.felt = S.rewarded = false; if ($('map').open) $('map').close(); }

  /** 장벽 앞에서 느껴 보기 */
  async function trial() {
    const q = S.world.trial, id = S.i; S.felt = true; S.speed = 0; ui.say(''); ui.hint(''); S.mode = 'tour';
    if (!(await play.card({ title: q.title, text: `${q.text} 언제든 그만둘 수 있고 점수에는 영향이 없어요.`, how: q.how.map((h) => h.map(words)), ok: '느껴 보기', close: '건너뛰고 길 고르기' }))) return;
    const home = { x: S.x, y: S.y, z: S.z, yaw: 0, yawTo: 0, slope: 0 }; panel('잠깐 느껴 보기', '그만 느껴 보기'); await q.run(T); if (!out) felt.set(id, q.felt); out = false; T.btn('');
    await T.cut(() => { q.end?.(T); T.see(''); Object.assign(S, home); for (const k of ['pose', 'vest', 'beach', 'seat', 'grab', 'water', 'pushed']) if (me.userData[k]) me.userData[k](false); }); clear(); S.fade = 1; S.zoom = 1;
  }
  /** 길이 이어진 다음 만나는 것 */
  async function reward() {
    const q = S.world.reward, id = S.i, ch = chapters[id]; S.rewarded = true; S.speed = 0; ui.say(''); ui.hint(''); S.mode = 'tour'; if (id >= MAIN) seen.add(id);
    if (await play.card({ title: q.title, text: q.text, how: q.how.map((h) => h.map(words)), ok: q.ok || '시작하기', close: '이번에는 지나가기' })) {
      let more = true; while (more) { panel(q.name || ch.title, q.quit || '그만하기'); await q.run(T); const whole = !out; out = false; T.btn(''); if (whole) { play.stamp(); play.earn(Q.gift); }
        S.mode = 'tour'; T.goal(''); const f = felt.get(id), a = await ui.ask(`${f ? `아까는 ${f[0]}. 길이 이어지니 ${f[1]}. 몸은 그대로인데 길이 달라졌어요.` : q.after || ch.after}${whole ? ` 감귤 ${Q.gift}개도 받았어요.` : ''}`, [['on', ch.next || '관광지 지도로 가기'], ['more', q.again || '한 번 더 하기']]); more = a === 'more'; q.end?.(T); clear(); if (more) S.mode = 'tour'; }
    }
    S.mode = 'arrive'; go.done();
  }
  /** 지도 열기. from: rental 렌트카 다음, title 첫 화면, end 여행을 마친 뒤, 없으면 처음 연 곳 */
  function open(from) {
    if (from) resume = from; reset(); const d = $('map'), list = chapters.slice(MAIN); S.mode = 'map'; S.speed = 0; ui.say(''); ui.hint(''); ui.hud(false);
    $('mapText').textContent = seen.size ? `${seen.size}곳을 다녀왔어요. 더 들러도 되고, 여행을 이어 가도 돼요.` : '렌트카가 있으니 어디든 갈 수 있어요. 가고 싶은 곳을 골라 보세요. 안 들러도 괜찮아요.';
    $('mapPins').innerHTML = list.map((c, i) => `<g class="${seen.has(MAIN + i) ? 'on' : ''}" data-i="${i}"><circle cx="${PINS[i][0]}" cy="${PINS[i][1] * 0.6}" r="4.1"/><text x="${PINS[i][0]}" y="${PINS[i][1] * 0.6 + 1.75}">${seen.has(MAIN + i) ? '✓' : i + 1}</text></g>`).join('');
    $('mapList').innerHTML = list.map((c, i) => `<button type="button" data-i="${i}"><i>${i + 1}</i><b>${c.title}</b><span>${seen.has(MAIN + i) ? '다녀왔어요 · 다시 가기' : c.tease}</span></button>`).join('');
    const pick = (e) => { const i = e.target.closest('[data-i]')?.dataset.i; if (i === undefined) return; d.close(); go.place(MAIN + +i); }; $('mapList').onclick = $('mapPins').onclick = pick;
    $('mapOn').textContent = { rental: '여행 계속하기 (박물관으로)', title: '공항부터 여행하기', end: '여행 마치기' }[resume]; $('mapOn').onclick = () => { d.close(); go.on(resume); };
    d.oncancel = (e) => { e.preventDefault(); d.close(); go.off(resume); }; if (!d.open) d.showModal(); $('mapList').querySelector('button').focus(); d.scrollTop = 0;
  }
  addEventListener('keydown', (e) => { if (S.mode === 'tour' && (e.code === 'Space' || e.code === 'KeyE') && !e.target.closest?.('dialog,button')) { held = 1; } }); addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'KeyE') held = 0; }); addEventListener('blur', () => { held = 0; });
  $('act').addEventListener('pointerdown', () => { if (S.mode === 'tour') held = 1; }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { held = 0; });
  return {
    trial, reward, open, reset, T, seen, felt, get resume() { return resume; }, get busy() { return !!task; }, forget() { seen.clear(); felt.clear(); },
    act() { tapped++; return true; }, quit() { out = true; },
    update(dt) { if (keys.up && !up) tapped++; up = keys.up; if (!task) return; const q = task; q.t += dt; if (out || q.fn(dt, q.t)) { if (task === q) task = null; q.ok(); } },
    camera(to, look, tall) { if (!cam) return false; const k = tall > 1 ? cam.back : 1; look.set(...cam.l); to.set(...cam.e); if (k !== 1) to.sub(look).multiplyScalar(k).add(look); return true; },
    get rate() { return cam?.rate || 4; }, get snap() { const v = !!cam?.snap; if (cam) cam.snap = false; return v; }, get zoom() { return 0; },
  };
}
