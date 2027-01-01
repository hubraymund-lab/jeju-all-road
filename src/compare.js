// 개선 전후 비교: 같은 자리에서 [지금의 길]과 [이어진 길]을 바로 바꿔 본다.
// cam·at 카메라 자리와 바라보는 곳 / now·then 주인공의 자리 [x, y, z, 방향, 경사] / wear 이어진 길에서 주인공이 쓰는 것
export const VIEWS = [
  { cam: [3.5, 1.85, -24.8], at: [-0.2, 0.5, -31.6], now: [0, 0, -28.7, 0], then: [0, 0.075, -30.95, 0, 0.08] },
  { cam: [-2.7, 1.95, -27.6], at: [2.2, 1, -33.2], now: [0.7, 0, -33, -1.57], then: [1.75, 0.09, -33, -1.57, 0.15] },
  { cam: [-0.7, 2, -24.2], at: [0.9, 0.75, -31.6], now: [-0.2, 0, -30.4, -0.35], then: [3.4, 0.08, -29, 0] },
  { cam: [-3.4, 2.3, -26.4], at: [1.2, 0.75, -33.2], now: [-0.4, 0, -31.4, -1.2], then: [0.1, 0, -32.9, -1.57] },
  { cam: [2.5, 1.9, -23.3], at: [-0.1, 0.85, -31], now: [0, 0, -28.4, 0], then: [0, 0.18, -29.25, 0, 0.08] },
  { cam: [-0.5, 2, -21.6], at: [0, 0.75, -32], now: [0.2, 0, -28.6, -0.25], then: [-1.9, 0, -30, 0.95], wear: ['headphones'] },
  { cam: [2.9, 1.9, -23.6], at: [-0.2, 0.45, -31.2], now: [-0.2, 0, -28.6, 0], then: [0, 0.02, -31, 0] },
  { cam: [2.7, 1.9, -24.4], at: [-0.2, 0.45, -31.4], now: [0, 0, -27.5, 0], then: [0, 0.035, -31, 0] },
  { cam: [3.1, 2.5, -24.6], at: [-0.4, 0, -36], now: [0, 0.04, -28.9, 0], then: [0, 0.03, -36, 0], tall: 1.05 },
];
const KEEP = ['i', 'world', 'x', 'y', 'z', 'yaw', 'yawTo', 'camYaw', 'slope', 'crossed', 'choice', 'path', 'solids', 'mode'];

const viewOf = (chapters, i) => chapters[i].view || VIEWS[i];
export function createCompare({ S, C, scene, camera, me, ui, chapters, load, dispose, mirror, setTime, relight, wear }) {
  let saved = null, gallery = false, on = false, people = [];
  const api = {
    get gallery() { return gallery; }, get on() { return on; },
    /** all이면 모든 장면을 넘겨 보고, 아니면 지금 장면만 본다 */
    open(all, connected = false) {
      saved = { clock: S.clock, caption: ui.caption, wear: { ...S.wear }, fields: Object.fromEntries(KEEP.map((k) => [k, S[k]])) }; gallery = all;
      if (saved.fields.mode === 'title') ui.title(false); if (saved.fields.mode === 'end') ui.showEnding(false);
      ui.hint(''); api.go(all ? 0 : S.i, connected);
    },
    go(i, connected = on) {
      const n = chapters.length; load((i + n) % n, S.world === saved.fields.world); S.mode = 'view'; S.fade = 0.9; people = []; S.world.root.traverse((o) => { if (o.userData.walk) people.push(o); }); api.show(connected);
    },
    show(connected) {
      on = connected; const w = S.world, ch = chapters[S.i], v = viewOf(chapters, S.i), [x, y, z, yaw, slope = 0] = connected ? v.then : v.now;
      w.barrier.visible = !connected; w.fixed.visible = connected; w.setFixed?.(connected);
      Object.assign(S, { x, y, z, yaw, yawTo: yaw, slope, slopeAt: slope, speed: 0, kick: 0, kickV: 0 }); wear('headphones', connected && !!v.wear);
      ui.say(connected ? `${ch.card.need}. ${ch.card.who}에게 닿습니다.` : ch.barrier.text, 'view'); ui.compare({ view: true, on, gallery });
    },
    toggle() { if (S.mode === 'view') api.show(!on); else if (S.mode === 'drive') api.open(false, true); },
    close() {
      if (!saved) return; const f = saved.fields; dispose(S.world.root); const moved = S.i !== f.i; Object.assign(S, f); scene.add(S.world.root); mirror.set(S.world.wet);
      for (const k in saved.wear) wear(k, saved.wear[k]); if (moved) { S.clock = saved.clock; setTime(S.clock); } relight(); S.speed = 0; S.fade = 0.9; ui.chapter(S.i); ui.say(saved.caption); saved = null;
      if (f.mode === 'title') ui.title(true); if (f.mode === 'end') ui.showEnding(true); ui.compare({ view: false, drive: f.mode === 'drive' });
    },
    /** 세로 화면에서는 조금 물러나 같은 폭을 담는다 */
    camera(look) {
      const v = viewOf(chapters, S.i), k = camera.aspect < 0.8 ? v.tall || 1.45 : camera.aspect < 1.2 ? 1.2 : 1; look.set(...v.at);
      camera.position.set(v.at[0] + (v.cam[0] - v.at[0]) * k, v.at[1] + (v.cam[1] - v.at[1]) * k, v.at[2] + (v.cam[2] - v.at[2]) * k);
      for (const o of people) if (o.position.distanceToSquared(camera.position) < 14 && o.parent !== S.world.help) o.visible = false; else if (!o.visible && o.position.distanceToSquared(camera.position) > 16 && o.userData.shown !== false) o.visible = true; // 카메라 바로 앞을 지나는 사람은 잠시 비켜 둔다
    },
  };
  return api;
}
