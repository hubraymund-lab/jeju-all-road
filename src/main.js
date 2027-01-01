import * as THREE from 'three';
import { setAir } from './world/air.js';
import { dress, thinOut, WIND } from './world/scatter.js';
import { CONFIG as C } from './config.js';
import chapters, { MAIN } from './scenes/index.js';
import { rider } from './world/wheelchair.js';
import { reseed, loadSurfaces } from './world/materials.js';
import { loadPeople } from './world/cast.js';
import { createMirror } from './world/ground.js';
import { oreums } from './world/props.js';
import { createSky, preloadSky } from './world/sky.js';
import { createPost } from './world/post.js';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { createUI, options } from './ui.js';
import { createCompare } from './compare.js';
import { createPlay } from './play.js';
import { createSea } from './sea.js';
import { createGear } from './gear.js';
import { createShow } from './show.js';
import { createRace } from './race.js';
import { createRide } from './ride.js';
import { createPhone } from './phone.js';
import { createCrowd } from './crowd.js';
import { createTour } from './tour.js';
import { createBack } from './back.js';
import { createPick } from './pick.js';

await Promise.all([loadSurfaces(), loadPeople()]);
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const ratios = C.quality.ratios.filter((r) => r < devicePixelRatio); ratios.unshift(Math.min(devicePixelRatio, C.quality.ratios[0]));
renderer.setPixelRatio(ratios[0]);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = C.light.exposure;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xffffff, 30, 160);
const camera = new THREE.PerspectiveCamera(C.camera.fov, 1, 0.1, 900);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a7b62, 1.4), sun = new SunLight(0xffffff, 3);
// 그림자는 가까운 곳과 먼 곳 두 장으로 나눠 그린다. 발밑은 또렷하고 길 끝까지 끊기지 않는다.
sun.castShadow = true; sun.shadow.mapSize.setScalar(C.light.shadowSize); sun.shadow.camera.far = C.light.shadowFar; sun.shadow.bias = C.light.shadowBias; sun.shadow.normalBias = C.light.shadowNormalBias;
scene.add(hemi, sun);
const post = createPost(renderer, scene, camera, C.bloom), mirror = createMirror(renderer, scene, camera);
const sky = createSky(renderer, scene);
const me = rider(); scene.add(me);

const S = { mode: 'title', i: 0, clock: 0, x: 0, z: 0, y: 0, yaw: 0, camYaw: 0, slope: 0, speed: 0, t: 0, crossed: false, met: new Set(), get score() { return this.met.size * C.score.connectMe + this.cards.length * C.score.connectNext; }, cards: [], path: null, world: null, fade: 0, bump: 0, auto: null, indoor: false, dim: 0, sunColor: new THREE.Color(), sunPower: 0, wear: {}, slopeAt: 0 };
const keys = { up: 0, down: 0, left: 0, right: 0 };
const pos = new THREE.Vector3(), camPos = new THREE.Vector3(), look = new THREE.Vector3();

const ui = createUI({ chapters, onStart: () => (!playing ? start() : over ? anew() : resume()), onAgain: start, onOptions: () => {}, onCompare: (what) => { if (what === 'all') compare.open(true); else if (what === 'close') compare.close(); else if (what === 'prev' || what === 'next') compare.go(S.i + (what === 'next' ? 1 : -1)); else if (S.mode === 'view') compare.show(what === 'then'); else if (S.mode === 'drive') compare.open(false, what === 'then'); } });
const wear = (k, v) => { me.userData[k](v); S.wear[k] = v; };

function dispose(root) { root.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { if (m.map && !m.map.userData.shared) m.map.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); o.skeleton?.dispose(); }); scene.remove(root); }
// 시간대 i와 i+1 사이를 k만큼 섞는다. 해의 위치와 사진은 그대로 두고 색과 세기만 저문다.
const after = (i) => (i >= MAIN - 1 || C.time[i].hold ? i : i + 1); // 여행의 마지막 장면과 관광지는 다음 시간대로 넘어가지 않는다
const tA = new THREE.Color(), tB = new THREE.Color();
function timeAt(i, k) {
  const a = C.time[i], b = C.time[after(i)], n = (x, y) => x + (y - x) * k, v = (x, y) => x.map((q, j) => n(q, y[j]));
  return { ...a, exposure: n(a.exposure, b.exposure), sat: n(a.sat, b.sat), tintTop: v(a.tintTop, b.tintTop), tintLow: v(a.tintLow, b.tintLow), sun: tA.set(a.sun).lerp(tB.set(b.sun), k).getHex(), power: n(a.power, b.power), fogNear: n(a.fogNear, b.fogNear), fogFar: n(a.fogFar, b.fogFar) };
}
// 빛이 오는 방향. SunLight는 자기 위치에서 원점 쪽으로 비춘다.
function aim({ elev, azim }) { const e = THREE.MathUtils.degToRad(elev), a = THREE.MathUtils.degToRad(azim); sun.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); }
/** 실내에서는 해 대신 천장 조명이 그림자를 만든다. 문턱에서 잠깐 어두워지는 사이에 바꾼다. */
function keyLight(dt) {
  const w = S.world, L = C.light.indoor, want = (w.keyFrom !== undefined && S.z < w.keyFrom) || (w.keyUntil !== undefined && S.z > w.keyUntil);
  if (want !== S.indoor) { S.dim = Math.max(0, S.dim - dt * 2.5); if (S.dim === 0) { S.indoor = want; aim(want ? L : C.time[S.clock]); w.roof?.forEach((o) => { o.castShadow = !want; }); } } else S.dim = Math.min(1, S.dim + dt * 2.5);
  if (S.indoor) sun.color.set(L.color); else sun.color.copy(S.sunColor); sun.intensity = (S.indoor ? w.keyPower?.() ?? L.power : S.sunPower) * S.dim; sun.shadow.radius = S.indoor ? L.soft : C.light.shadowSoft;
}
function setTime(i) {
  const t = C.time[i]; aim(t);
  S.dusk = -1; post.grade(C.look[i]); post.set(C.bloom.strength * (t.bloom ?? 1)); hemi.color.set(0xffffff); scene.environmentIntensity = t.env; tint(0, false);
  preloadSky(C.time[i < MAIN - 1 ? i + 1 : i].file);
  return sky.use(timeAt(i, 0));
}
function tint(k, soft = true) {
  if (soft && Math.abs(k - S.dusk) < 0.004) return; S.dusk = k; const t = timeAt(S.clock, k);
  sky.apply(t, false); S.sunColor.set(t.sun); S.sunPower = t.power; hemi.groundColor.copy(sky.haze).multiplyScalar(0.5);
}
/** 공기: 해의 방향과 색, 땅에 깔린 안개. 실내에서는 걷힌다 */
const toSun = new THREE.Vector3();
function breathe(dt, inside) { const L = C.look[S.clock], T = C.time[S.clock], e = THREE.MathUtils.degToRad(T.elev), a = THREE.MathUtils.degToRad(T.azim); toSun.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); S.airy = (S.airy ?? 1) + ((inside ? 0 : 1) - (S.airy ?? 1)) * Math.min(1, dt * 2); setAir({ dir: toSun, color: S.sunColor, glow: L.glow * S.airy, mist: L.mist * S.airy, high: L.high }); }
/** 지붕 아래인가. pad만큼 더 들어가야 참 */
const indoors = (w, pad = 0) => !!w && ((w.indoorFrom !== undefined && S.z < w.indoorFrom - pad) || (w.indoorUntil !== undefined && S.z > w.indoorUntil + pad));
/** 물속 빛: 위에서 내려오는 푸른 빛과 가까운 안개 */
function under(on) { if (!!S.under === on) return; S.under = on; post.grade(on ? C.sea.under.look : C.look[S.clock]); if (on) aim({ elev: 72, azim: 20 }); else relight(); }
function dive() { const U = C.sea.under; setAir({ dir: toSun.set(0.12, 0.95, -0.28), color: S.sunColor.set(0x9ff0e0), glow: 0.35 }); scene.fog.color.set(U.fog); scene.fog.near = U.near; scene.fog.far = U.far; S.dusk = -1; sun.color.set(U.sun); sun.intensity = U.power; scene.environmentIntensity = U.env; hemi.color.set(0xbff4ee); hemi.groundColor.set(0x2c8f94); hemi.intensity = U.fill; }
/** keep이면 지금 장면을 지우지 않고 치워만 둔다(전후 비교를 보고 돌아올 때 쓴다) */
function load(i, keep, make = chapters[i].build) {
  if (S.world) { if (keep) scene.remove(S.world.root); else dispose(S.world.root); }
  reseed(1000 + i * 77); S.i = i; S.world = make === chapters[i].build ? chapters[i].build() : make(); const w = S.world; w.bits = dress(w, post.on ? (Math.min(innerWidth, innerHeight) < 560 ? C.scatter.small : C.scatter.full) : C.scatter.lite); if (!w.openSea && !w.noHills) w.root.add(oreums()); scene.add(w.root); mirror.set(w.wet); w.fixed.visible = w.help.visible = false; w.barrier.visible = true; S.solids = solids(w.root); w.casters = casters(w); thin(true); S.zoom = 1; S.kick = S.kickV = 0;
  Object.assign(S, { x: 0, z: 2, y: w.y0 || 0, yaw: 0, camYaw: 0, slope: 0, speed: 0, crossed: false, path: null, bump: 0 });
  me.visible = true; for (const k of ['headphones', 'beach', 'shades', 'pushed', 'carry', 'vest', 'pose', 'medal', 'bib', 'seat', 'grab', 'water']) wear(k, false); S.clock = i; S.skyReady = setTime(i); relight(); breathe(9, false); ui.chapter(i); updateCamera(1, true);
}
function relight() { hemi.color.set(0xffffff); aim(C.time[S.clock]); S.indoor = false; S.dim = 0; keyLight(0); S.dim = 1; keyLight(0); S.dusk = -1; }
const compare = createCompare({ S, C, scene, camera, me, ui, chapters, load, dispose, mirror, setTime, relight, wear });
const play = createPlay({ S, C, ui, me, chapters, wear, shoot: () => { draw(); return canvas; } }); ui.play = play;
const gear = createGear({ S, me, play });
const sea = createSea({ S, C, ui, me, play, wear, keys, light: under, finish });
const show = createShow({ S, C, ui, me, play });
const race = createRace({ S, C, ui, me, play, gear, wear, keys, camera, finish, mirror });
const ride = createRide({ S, C, ui, me, play, keys, camera, load, finish });
const tour = createTour({ S, C, ui, me, play, keys, chapters, go: { done: finish, /** 장면 안에서 시간을 옮긴다(노을, 밤, 비행기 안) */ time: (j) => { S.clock = j; S.skyReady = setTime(j); relight(); breathe(9, false); }, place: (i) => { fresh(); ui.hideEnding(); ui.title(false); enter(i); }, on: (from) => { if (from === 'end') theEnd(); else { fresh(); enter(from === 'title' ? 0 : 4); } }, off: (from) => { if (from === 'end') theEnd(); else if (from === 'title') home(); else enter(3); } } });
const crowd = createCrowd({ S, C, me });
const phone = createPhone({ S, C, ui, options, play });
let playing = false, left = 0, over = false; // 여행을 시작했나, 이어서 할 장면(관광지는 세지 않는다), 끝까지 마쳤나. 모은 것은 '처음부터 새로 하기'를 고를 때만 비운다
function begin() { S.rideWon = false; play.reset(); gear.reset(); S.met.clear(); S.cards = []; tour.forget(); ui.cards(S.cards); ui.hideEnding(); ui.title(false); back.arm(); playing = true; left = 0; over = false; }
function fresh() { if (!playing) begin(); }
function start() { begin(); enter(0); }
/** 모은 것을 비우기 전에는 늘 확인한다 */
async function anew() { if (await ui.ask('모은 감귤과 도장, 기록을 비우고 처음부터 새로 시작할까요?', [['no', '아니요, 그대로 둘게요'], ['yes', '네, 새로 시작할게요']]) === 'yes') start(); }
function resume() { back.arm(); ui.title(false); enter(left); }
function theEnd() { S.mode = 'end'; over = true; ui.ending(S.cards, Math.round(S.score / Math.max(1, S.met.size)), tour.seen.size); }
/** 첫 화면으로 */
function home() { if (S.mode !== 'title' && tour.resume === 'rental' && (S.i >= MAIN || S.mode === 'map')) left = 4; /* 렌트카 다음의 관광지에서 왔으면 박물관부터 */ quiet(); ui.drop(); ui.hideEnding(); load(0); S.mode = 'title'; const go = playing && !over; document.getElementById('btnStart').textContent = go ? `이어서 여행하기: ${left + 1}. ${chapters[left].title}` : over ? '새로 여행하기' : '여행 시작하기'; document.getElementById('btnFresh').hidden = !go; ui.say(''); ui.hint(''); ui.compare({}); ui.title(true); play.hide(); S.fade = 0.9; document.getElementById('btnStart').focus(); }
function quiet() { show.reset(); sea.reset(); race.reset(); ride.reset(); tour.reset(); }
function enter(i) { if (i < MAIN) { left = i; over = false; } quiet(); ui.drop(); ui.hud(true); load(i); if (S.world.startZ) { S.z = S.world.startZ; updateCamera(1, true); } S.near = 0; play.enter(i); S.mode = 'drive'; S.fade = 1; ui.say(chapters[i].intro); ui.hint(i === 0 ? '↑ 키를 누르고 있으면 앞으로 갑니다' : ''); }
function record() { const ch = chapters[S.i]; if (!S.cards.includes(ch)) { S.cards.push(ch); ui.cards(S.cards); } play.noted(ch, S.cards.indexOf(ch) + 1); }

async function meetBarrier() {
  if (S.world.trial && !S.felt) await tour.trial();
  S.mode = 'dialog'; S.speed = 0; ui.say(''); ui.hint(''); const b = chapters[S.i].barrier;
  const c = await ui.ask(b.text, [['detour', b.detour[0]], ['help', b.help[0]], ['record', b.record[0]]]);
  S.choice = c; const w = S.world; S.met.add(S.i); ui.say(b[c][1]);
  if (c === 'record') { record(); w.barrier.visible = false; w.fixed.visible = true; if (w.onRecord) play.toast('무장애 서비스센터가 생겼습니다!'); }
  if (c === 'help') { w.help.visible = true; if (w.onHelp) w.onHelp(); else if (!w.keepBarrier) w.barrier.visible = chapters[S.i].id === 'beach'; }
  w.onCross?.(c); if (w.headphonesOn?.includes(c)) wear('headphones', true);
  S.path = [...w.paths[c]]; S.wait = 0; S.mode = 'cross';
}
/** 가는 길에 들르는 보조기기 빌리는 곳 */
async function visit(q) { ui.say(''); ui.hint(''); S.yawTo = q.yaw; for (const n in keys) keys[n] = 0; await gear.open(q.shop); S.yawTo = 0; ui.say(q.say); ui.hint(S.i === 0 ? '↑ 키를 누르고 있으면 앞으로 갑니다' : ''); }
async function crossed() {
  const w = S.world, ch = chapters[S.i]; S.crossed = true; S.path = null; S.speed = 0; if (!w.endAfterCross && w.yAfter !== undefined) S.y = w.yAfter;
  if (S.choice !== 'record') { S.mode = 'dialog'; const a = await ui.ask('다음에 올 사람을 위해 이 길을 기록해 둘까요?', [['yes', '개선 제안으로 기록하기'], ['no', '그대로 여행하기']]); if (a === 'yes') { record(); if (w.onRecord) { w.onRecord(); play.toast('기록한 길이 이어졌어요. 무장애 서비스센터가 생겼습니다!'); } } }
  if (S.speed === 0) ui.say(ch.after); S.outT = 0; S.mode = w.endAfterCross ? 'arrive' : 'drive';
}
function finish() {
  if (S.mode === 'out' || S.mode === 'finale') return;
  if (S.world.ride && !S.rode) { ride.begin(); return; }
  if (S.world.reward && !S.rewarded) { tour.reward(); return; }
  if (S.i === MAIN - 1) { S.mode = 'finale'; S.outT = 0; ui.say(chapters[S.i].finale, 'finale'); } else { S.mode = 'out'; ui.say(''); }
}

function followPath(dt, k) {
  const p = S.path[0]; if (!p) { crossed(); return; }
  if (S.wait > 0) { S.wait -= dt; S.speed = 0; if (p.yaw !== undefined) S.yawTo = p.yaw; if (p.until && !p.until()) S.wait = Math.max(S.wait, 0.05); if (S.wait <= 0) S.path.shift(); return; }
  if (p.say) { ui.say(p.say); p.say = ''; }
  p.from ??= { x: S.x, z: S.z, y: S.y }; const f = p.from, ty = p.y ?? f.y, len = Math.hypot(p.x - f.x, p.z - f.z), lift = len < 0.05;
  const v = lift ? p.lift || 0.24 : p.v || C.player.crossSpeed; p.d = (p.d || 0) + dt * v * k; const total = lift ? Math.abs(ty - f.y) : len, u = total < 1e-4 ? 1 : Math.min(1, p.d / total);
  S.x = f.x + (p.x - f.x) * u; S.z = f.z + (p.z - f.z) * u; S.y = f.y + (ty - f.y) * u; S.speed = lift || u >= 1 ? 0 : v * k; S.slopeTo = lift || p.flat || !len ? 0 : (ty - f.y) / len;
  if (!lift && len && p.flat !== 2) S.yawTo = Math.atan2(-(p.x - f.x), -(p.z - f.z)); p.during?.(u, S.y);
  if (u >= 1) { p.call?.(me); if (p.swap) wear('beach', true); if (p.wait) S.wait = p.wait; else S.path.shift(); }
}
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

function step(dt) {
  crowd.lift(); S.t += dt; const z0 = S.z; const w = S.world, k = options.slow ? C.player.slowFactor : 1; S.side = 0; S.slopeTo = 0;
  if (S.auto) S.auto();
  if (S.mode === 'drive') {
    const P = C.player, F = gear.feel, side = keys.right - keys.left, fwd = keys.up - keys.down;
    const v = fwd > 0 ? P.speed * F.speed : fwd < 0 ? -P.backSpeed : 0; S.speed += (v * k - S.speed) * Math.min(1, dt * 3.2); if (Math.abs(S.speed) < 0.01) S.speed = 0;
    const roll = Math.min(1, Math.abs(S.speed) / 1.2 + (side ? 0.35 : 0)); S.x += side * P.sideSpeed * F.side * k * roll * dt; S.z -= S.speed * dt; S.side = side; crowd.steer(dt, z0);
    const [lo, hi] = w.bounds || [-P.halfWidth, P.halfWidth]; S.x = THREE.MathUtils.clamp(S.x, S.crossed && !w.bounds ? -P.halfWidth : lo, hi); S.z = Math.min(S.z, w.startZ ?? 4); if (w.stop && !w.stop.done && S.z <= w.stop.z) { w.stop.done = true; visit(w.stop); return; }
    S.yawTo = -side * 0.42 * Math.sign(S.speed || 1); if (S.speed > 0.5) ui.hint('');
    const gate = C.barrierZ + C.triggerDistance; if (!S.crossed && S.z <= gate) { S.z = gate; meetBarrier(); }
    if (S.crossed && w.race && !S.raced && S.z <= C.race.start) race.begin(); else if (S.crossed && w.sea && !S.swam && S.z <= C.sea.start) sea.shore(); else if (S.crossed && S.z <= (w.endZ || C.endZ)) finish();
  } else if (S.mode === 'cross') followPath(dt, k);
  else if (S.mode === 'arrive') { S.outT += dt; if (S.outT > 2.4) finish(); }
  else if (S.mode === 'finale') { S.outT += dt; S.speed *= 1 - Math.min(1, dt * 2); if (S.outT > 5.5) { theEnd(); } }
  else if (S.mode === 'sea') sea.update(dt);
  else if (S.mode === 'race') race.update(dt);
  else if (S.mode === 'ride') ride.update(dt);
  else if (S.mode === 'tour') tour.update(dt);
  else if (S.mode === 'fit') gear.update(dt);
  else if (S.mode === 'show') show.update(dt);
  else if (S.mode === 'view') S.slopeTo = S.slopeAt;
  else S.speed *= 1 - Math.min(1, dt * 5);
  ui.compare({ view: S.mode === 'view', drive: S.mode === 'drive', on: compare.on, gallery: compare.gallery });
  if (S.mode === 'out') { S.fade += dt * 1.6; if (S.fade >= 1) { if (S.i >= MAIN) tour.open(); else if (S.i === 3) tour.open('rental'); else enter(S.i + 1); } } else S.fade = Math.max(0, S.fade - dt * 1.3);
  ui.fade(Math.min(1, S.fade)); document.body.dataset.mode = S.mode; phone.update(dt, keys);

  S.yaw = turn(S.yaw, S.yawTo || 0, Math.min(1, dt * 5)); S.slope += (S.slopeTo - S.slope) * Math.min(1, dt * 7);
  bumps(dt, z0); me.position.set(S.x, S.y + Math.max(0, S.kick || 0) * 0.018, S.z); me.rotation.set(S.slope, S.yaw, 0, 'YXZ'); me.userData.animate(dt, S.speed, S.side, S.slope); pos.copy(me.position);
  S.world?.update?.(dt, S.t, pos, options, me); play.update(dt, S.t); crowd.settle(dt); updateCamera(dt); // 이 사이에 다음 장면으로 넘어갔을 수 있으니 w가 아니라 지금 장면을 움직인다
  if (!options.calm) WIND.value = S.t;
  if (S.under) { dive(); return; }
  if (S.mode !== 'title') tint(THREE.MathUtils.clamp((2 - (S.mode === 'view' ? C.barrierZ : S.z)) / 60, 0, 1) * C.drift);
  keyLight(dt); thin();
  breathe(dt, indoors(w)); const near = Math.min(1, dt * 2), inside = indoors(w), env = inside ? C.indoorEnv : C.time[S.clock].env; const E = w.air?.(S.z); scene.environmentIntensity += ((E ? E.env : env) - scene.environmentIntensity) * near; hemi.intensity += ((E ? E.bounce : inside ? C.indoorBounce : C.light.skyFill + (S.glow || 0) * C.sea.glow) - hemi.intensity) * near;
}
// 멀리 있는 작은 물건의 그림자는 보이지 않는데도 그리는 시간의 절반을 쓴다. 가까워지면 켠다.
const ball = new THREE.Sphere();
function casters(w) {
  const list = []; w.root.updateMatrixWorld(true);
  w.root.traverse((o) => { if (!o.isMesh || !o.castShadow || w.roof?.includes(o)) return; if (o.isInstancedMesh) { o.computeBoundingSphere(); ball.copy(o.boundingSphere); } else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); ball.copy(o.geometry.boundingSphere); } const r = ball.radius * o.matrixWorld.getMaxScaleOnAxis(); if (r < 9) list.push({ o, c: ball.center.clone(), r }); });
  return list;
}
let beat = 0;
function thin(now) {
  if (!now && beat++ % 12) return; const L = C.light, z0 = S.mode === 'view' ? C.barrierZ : S.z;
  for (const { o, c, r } of S.world.casters) { const d = z0 - ball.center.copy(c).applyMatrix4(o.matrixWorld).z, reach = L.shadowNear + r * L.shadowBySize; o.castShadow = d < reach && d > -14 - r * 3; }
}
// 카메라와 주인공 사이를 막는 큰 물체(벽, 지붕, 천막). 속이 보이는 차와 사람, 가는 기둥은 뺀다
const ray = new THREE.Raycaster(), eye = new THREE.Vector3(), way = new THREE.Vector3(), box = new THREE.Box3(), dims = new THREE.Vector3();
function solids(root) {
  const list = []; root.updateMatrixWorld(true);
  const visit = (o) => { if (o.userData.kit || o.userData.roll || o.userData.set) return; if (o.isMesh && !o.isInstancedMesh && !o.material.transparent && !o.material.alphaTest) { box.setFromObject(o).getSize(dims); if (Math.max(dims.x, dims.z) > 1 && Math.max(dims.x, dims.z) < 60 && box.max.y > 0.9 && dims.x * dims.y * dims.z < 6000) list.push(o); } o.children.forEach(visit); };
  visit(root); return list;
}
const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
/** 막는 것이 있으면 그 앞까지 당긴다. 당길 때는 빠르게, 물러날 때는 천천히 */
function clearView(to, dt, snap) {
  eye.set(S.x, S.y + 1.15, S.z); const far = way.copy(to).sub(eye).length(), sx = way.z / far * 0.55, sz = -way.x / far * 0.55; let d = far;
  // 화면 폭만큼 네 줄기로 잰다: 가운데, 위, 왼쪽, 오른쪽
  for (const [a, up] of [[0, 0], [0, 0.35], [1, 0], [-1, 0]]) { ray.set(eye, way.copy(to).sub(eye).add(dims.set(a * sx, up, a * sz)).normalize()); ray.far = far + C.camera.gap; const h = ray.intersectObjects(S.solids || [], false).find((q) => shown(q.object)); if (h) d = Math.min(d, Math.max(C.camera.near, h.distance - C.camera.gap)); }
  way.copy(to).sub(eye).normalize();
  const want = Math.min(1, d / far); S.zoom = snap ? want : S.zoom + (want - S.zoom) * Math.min(1, dt * (want < S.zoom ? 14 : 1.6)); if (S.zoom < 0.999) to.copy(eye).addScaledVector(way, far * S.zoom);
}
/** 지나온 이음매나 턱 */
function bumps(dt, before) {
  const hit = (S.world?.bumps || []).filter((z) => (before - z) * (S.z - z) < 0).length + (S.world?.seams || []).reduce((n, [a, b, gap]) => n + (S.z < a && S.z > b && Math.floor(before / gap) !== Math.floor(S.z / gap) ? 0.45 : 0), 0);
  if (hit && Math.abs(before - S.z) < 1) S.kickV = Math.min(1.4, (S.kickV || 0) + hit) ; S.kick = (S.kick || 0) + (S.kickV || 0) * dt * 16; S.kickV = (S.kickV || 0) - ((S.kick || 0) * 22 + (S.kickV || 0) * 9) * dt;
}
const heldLook = new THREE.Vector3(), fitLook = new THREE.Vector3(), raceLook = new THREE.Vector3();
function lens() { camera.fov = (camera.aspect < 0.8 ? C.camera.fov * 1.22 : C.camera.fov) + (S.wide || 0); camera.updateProjectionMatrix(); }
function updateCamera(dt, snap) {
  if (S.mode === 'view') { compare.camera(look); camera.lookAt(look); camPos.copy(camera.position); sky.dome.position.copy(camera.position); return; }
  if (S.mode === 'sea' && sea.camera(camera.position, look, camera.aspect < 0.8 ? 1.35 : 1)) { if (ui.asking) { if (camera.aspect > 1) look.x += 1; else look.y -= 1.1; } camera.lookAt(look); camPos.copy(camera.position); S.zoom = 1; sky.dome.position.copy(camera.position); return; }
  const fast = S.mode === 'race' ? race : S.mode === 'ride' ? ride : S.mode === 'tour' ? tour : (S.mode === 'cross' || S.mode === 'finale' || S.mode === 'end') && S.world?.shot ? { camera: S.world.shot, rate: 2.6, zoom: 0 } : S.world?.seat && ['cross', 'dialog', 'arrive', 'out'].includes(S.mode) ? { camera: S.world.seat, rate: 2.2, zoom: 0 } : null; if (fast && fast.camera(eye, way, camera.aspect < 0.8 ? 1.25 : 1)) { const cut = snap || fast.snap || camPos.distanceTo(eye) > 14, q = cut ? 1 : 1 - Math.exp(-dt * (fast.rate || 6)); camPos.lerp(eye, q); raceLook.lerp(way, q); camera.position.copy(camPos); look.copy(raceLook); if (ui.asking) { if (camera.aspect > 1) look.x += 1.4; else look.y -= 1.2; } camera.lookAt(look); const f = fast.zoom; S.wide = (S.wide || 0) + (f - (S.wide || 0)) * Math.min(1, dt * 4); lens(); S.zoom = 1; if (S.mode === 'cross') { S.easeLook = 1; heldLook.copy(raceLook); } sky.dome.position.copy(camera.position); return; } raceLook.set(S.x, S.y + 1, S.z - 6); if (S.wide) { S.wide = 0; lens(); }
  if (S.mode === 'show' && show.camera(eye, way, camera.aspect < 0.8 ? 1.35 : 1)) { const q = show.cutTo ? 1 : 1 - Math.exp(-dt * 4); camPos.lerp(eye, q); raceLook.lerp(way, q); camera.position.copy(camPos); camera.lookAt(look.copy(raceLook)); S.zoom = 1; sky.dome.position.copy(camera.position); return; }
  if (S.mode === 'fit') { gear.camera(eye, way, camera.aspect < 0.8 ? 1.25 : 1); const q = S.fitCut ? 1 : 1 - Math.exp(-dt * 3.5); S.fitCut = false; camPos.lerp(eye, q); look.copy(fitLook.lerp(way, q)); camera.position.copy(camPos); camera.lookAt(look); S.zoom = 1; sky.dome.position.copy(camera.position); return; } fitLook.set(S.x, S.y + 1, S.z);
  const c = C.camera, k = snap ? 1 : 1 - Math.exp(-dt * c.follow), moving = Math.abs(S.speed) / C.player.speed; S.camYaw = snap ? S.yaw : turn(S.camYaw, (S.mode === 'cross' ? S.yaw * 0.72 : S.yaw * 0.25) + (S.world?.camSide?.() || 0), 1 - Math.exp(-dt * 2.2));
  const portrait = camera.aspect < 0.8 ? 1.25 : 1; let back = c.back * portrait, hx = S.x + Math.sin(S.camYaw) * back, hz = S.z + Math.cos(S.camYaw) * back, hy = S.y + c.height * portrait;
  const inX = 4.7; if (S.world?.indoorFrom !== undefined && S.z < S.world.indoorFrom) hx = THREE.MathUtils.clamp(hx, -inX, inX);
  S.aside = THREE.MathUtils.lerp(S.aside || 0, ui.asking ? 1 : 0, k * 0.6); const wide = camera.aspect > 1;
  hy += S.aside * (wide ? 0.25 : 1.5);
  if ((S.mode === 'cross' || (S.crossed && S.world?.endAfterCross)) && S.world?.camMax) hy = Math.min(hy, S.y + S.world.camMax); // 정류장 지붕이 주인공을 가리지 않게
  if (S.mode === 'title') { hx = S.x + 2.4; hz = S.z + 4.1; hy = 1.75; }
  camPos.lerp(look.set(hx, hy, hz), k); if (snap) camPos.set(hx, hy, hz); camera.position.copy(camPos); if (S.mode !== 'title') clearView(camera.position, dt, snap);
  if (!options.calm && moving > 0.02) { const r = S.world?.rough?.(S.z) ?? 0.25, a = c.shake * moving * (0.5 + r * 2.2) * gear.feel.ride; camera.position.y += Math.sin(S.t * 23) * a; camera.position.x += Math.sin(S.t * 17.3) * a * 0.5; }
  if (!options.calm) camera.position.y += (S.kick || 0) * c.bump * gear.feel.ride;
  if (S.mode === 'title') look.set(S.x - (camera.aspect > 1.2 ? 3.9 : 2.6), 1.25, S.z - 3.5); else look.set(S.x - Math.sin(S.camYaw) * c.lookAhead, S.y + c.lookHeight, S.z - Math.cos(S.camYaw) * c.lookAhead);
  if (S.mode !== 'title') { if (wide) look.x += S.aside * 1.75; look.y -= S.aside * (wide ? 0.55 : 4.6); }
  if (S.easeLook > 0) { S.easeLook = snap ? 0 : S.easeLook - dt * 0.8; const e = Math.max(0, S.easeLook); look.lerp(heldLook, e * e * (3 - 2 * e)); } // 가까이 보던 눈길을 천천히 되돌린다
  camera.lookAt(look); if (!options.calm) camera.rotation.z += S.slope * c.tilt - (S.lean = (S.lean || 0) + ((S.side || 0) - (S.lean || 0)) * (snap ? 1 : Math.min(1, dt * 3))) * c.sway;
  sky.dome.position.copy(camera.position);
}

const map = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
addEventListener('keydown', (e) => {
  // 뒤로 가기는 창이 떠 있어도 듣는다
  if (e.code === 'KeyB' && !e.metaKey && !e.ctrlKey && !e.repeat && !e.altKey && S.mode !== 'title' && !e.target.closest?.('input,textarea')) { back.press(); e.preventDefault(); return; }
  if (document.querySelector('dialog[open]')) return;
  if (!e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && (S.mode === 'drive' || S.mode === 'sea' || S.mode === 'race' || S.mode === 'ride' || S.mode === 'tour' || S.mode === 'show')) { if (e.code === 'KeyE' || (e.code === 'Space' && !e.target.closest?.('button,input,a'))) { if (S.mode === 'sea') sea.act(); else if (S.mode === 'race') race.act(); else if (S.mode === 'ride') ride.act(); else if (S.mode === 'tour') tour.act(); else if (S.mode === 'show') show.act(); else play.act(); e.preventDefault(); } }
  if (e.code === 'Escape' && ((S.mode === 'sea' && sea.leave()) || (S.mode === 'show' && show.leave()))) return;
  if (e.code === 'KeyU' && !e.metaKey && !e.ctrlKey && !e.repeat && S.mode === 'drive') { play.parts.open(); e.preventDefault(); return; }
  if (e.code === 'KeyP' && !e.metaKey && !e.ctrlKey && !e.repeat) play.photo();
  if (e.code === 'KeyC' && !e.metaKey && !e.ctrlKey) compare.toggle();
  if (S.mode === 'view') { if (e.code === 'Escape') compare.close(); else if (compare.gallery && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) compare.go(S.i + (e.code === 'ArrowRight' ? 1 : -1)); return; }
  const k = map[e.code]; if (k && !document.querySelector('dialog[open]') && S.mode !== 'end' && S.mode !== 'title') { keys[k] = 1; e.preventDefault(); } });
addEventListener('keyup', (e) => { const k = map[e.code]; if (k) keys[k] = 0; });
const release = () => { for (const k in keys) keys[k] = 0; }; addEventListener('blur', release); document.addEventListener('visibilitychange', release);
document.querySelectorAll('#pad button').forEach((b) => { const k = b.dataset.key; b.addEventListener('pointerdown', (e) => { keys[k] = 1; b.setPointerCapture(e.pointerId); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => { keys[k] = 0; }); b.addEventListener('contextmenu', (e) => e.preventDefault()); });
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); post.size(w, h); mirror.size(w, h); camera.aspect = w / h; lens(); }
addEventListener('resize', resize); resize();

let slow = 0;
function tune(ms) {
  slow = ms > 250 ? slow : ms > C.quality.slowMs ? slow + 1 : Math.max(0, slow - 2);
  if (slow <= C.quality.frames) return;
  slow = 0;
  if (ratios.length > 1) { ratios.shift(); renderer.setPixelRatio(ratios[0]); resize(); }
  else if (post.on) { post.on = mirror.on = false; post.lite(); thinOut(S.world.bits, C.scatter.lite); sun.shadow.mapSize.setScalar(C.quality.liteShadow); sun.shadow.map?.dispose(); sun.shadow.map = null; }
}
// 고대비 모드에서는 글자와 경계가 흐려지지 않게 빛 번짐을 끈다
function draw() {
  const w = S.world, inside = indoors(w, 6); renderer.info.reset();
  if (!inside && !S.under) mirror.draw(w?.waterY?.(S.z) ?? 0, S.t, options.calm);
  post.draw(!options.contrast, S.under ? null : toSun, S.airy ?? 1);
}

// 점검용 통로: tools/check.mjs가 이 함수로 자동 플레이하고 화면을 찍는다.
const back = createBack({ S, ui, chapters, compare, sea, show, tour, enter, home, pick: () => pick.open() });
const pick = createPick({ S, chapters, back, kept: () => playing, place: (i) => { ui.drop(); fresh(); ui.hideEnding(); ui.title(false); enter(i); } });
window.__game = { MAIN, tour, back, home, ride, show, S, options, keys, ui, renderer, scene, camera, sun, me, chapters, start, enter, step, tune, draw, compare, play, sea, gear, race, post, mirror, hold: false };
load(0); ui.cards(S.cards);
const first = document.getElementById('btnStart'); first.disabled = document.getElementById('btnCompareAll').disabled = document.getElementById('btnTour').disabled = document.getElementById('btnPick').disabled = false; first.textContent = '여행 시작하기';
document.getElementById('btnFresh').onclick = anew; document.getElementById('btnTour').onclick = () => { ui.title(false); tour.open('title'); back.arm(); }; document.getElementById('btnTourEnd').onclick = () => { ui.hideEnding(); tour.open('end'); };
let last = performance.now();
renderer.setAnimationLoop((now) => { const ms = now - last, dt = Math.min(0.05, ms / 1000); last = now; if (window.__game.hold) return; tune(ms); if (!ui.paused) step(dt); draw(); });
