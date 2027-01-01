import { sfx } from './sfx.js';
import { options } from './ui.js';

// 문화동의 밤 공연. 곡과 노랫말은 이 게임을 위해 새로 지은 것이다. 소리는 계산으로 만들고, 소리를 듣지 않아도 빛과 글로 박자를 알 수 있다.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), hz = (m) => 440 * 2 ** ((m - 69) / 12);
const CH = [[48, 64, 67, 72], [45, 64, 69, 72], [41, 65, 69, 72], [43, 62, 67, 71]];
const TUNE = [[[0, 76, 1], [1, 74, 0.5], [1.5, 72, 1.5], [3, 67, 1]], [[0, 69, 1.5], [1.5, 72, 0.5], [2, 74, 2]], [[0, 72, 1], [1, 69, 1], [2, 67, 1], [3, 69, 1]], [[0, 74, 3]],
  [[0, 76, 1], [1, 79, 1], [2, 76, 1], [3, 74, 1]], [[0, 72, 1.5], [1.5, 74, 0.5], [2, 76, 2]], [[0, 77, 1], [1, 76, 1], [2, 74, 1], [3, 72, 1]], [[0, 74, 1.5], [1.5, 71, 0.5], [2, 67, 2]],
  [[0, 79, 1.5], [1.5, 81, 0.5], [2, 79, 1], [3, 76, 1]], [[0, 76, 1], [1, 74, 1], [2, 72, 2]], [[0, 69, 1], [1, 72, 1], [2, 77, 1], [3, 76, 1]], [[0, 74, 3]],
  [[0, 79, 1], [1, 76, 1], [2, 79, 1], [3, 81, 1]], [[0, 84, 1.5], [1.5, 81, 0.5], [2, 79, 2]], [[0, 77, 1], [1, 76, 1], [2, 74, 1], [3, 71, 1]], [[0, 72, 4]]];
const CLAP = [[0, 2], [0, 2], [0, 2], [0, 2], [0, 2], [0, 2, 3], [0, 2], [0, 2, 3], [0, 1, 2], [0, 2], [0, 1, 2], [0, 2], [0, 1, 2, 3], [0, 2], [0, 1, 2, 3], [0]];
export const WORDS = ['느리게 가도 좋아, 바람이 먼저 와 있으니', '문턱 없는 이 밤에 창문마다 불이 켜지고', '너는 너대로 나는 나대로 둥글게 앉아', '우리 자리는 언제나 넉넉하니까'];
let view = null; const lane = () => { if (!view) { view = document.createElement('canvas'); view.id = 'beat'; view.width = 960; view.height = 124; view.setAttribute('role', 'img'); view.setAttribute('aria-label', '손뼉 박자: 귤이 동그라미에 닿을 때 눌러요'); document.body.append(view); } return view; };
export const hideLane = () => { if (view) view.hidden = true; };
/** 공연 한 곡. tick(dt, t, 박자, 흥 0~1, 방금 맞음)을 부를 때마다 무대를 움직인다 */
export async function concert(T, tick) {
  const B = options.slow ? 0.76 : 0.6, notes = [], claps = []; TUNE.forEach((bar, i) => { const c = CH[i % 4], at = i * 4; bar.forEach(([b, m, l]) => notes.push([at + b, { f: hz(m), len: l * B * 0.95 + 0.12, v: 0.055 }])); for (let b = 0; b < 4; b++) { notes.push([at + b, { f: hz(c[0] - (b % 2 ? 0 : 0)), len: 0.34, v: b % 2 ? 0.05 : 0.09, type: 'sine' }]); notes.push([at + b + 0.5, { hat: true, v: 0.022 }]); if (b % 2) for (const m of c.slice(1)) notes.push([at + b, { f: hz(m), len: 0.26, v: 0.018 }]); else notes.push([at + b, { f: 120, to: 52, len: 0.16, v: 0.12, type: 'sine' }]); } CLAP[i].forEach((b) => claps.push({ b: at + b, hit: 0 })); }); notes.sort((a, b) => a[0] - b[0]);
  const LEAD = 4, END = 66; let p = 0, joy = 0, good = 0, hit = 0, run = 0; T.btn('손뼉!'); T.bar(0); T.tap(); await T.run((dt, t) => {
    const b = t / B - LEAD; while (p < notes.length && notes[p][0] * B < (b + 0.25) * B) { sfx('at', { ...notes[p][1], at: Math.max(0, (notes[p][0] - b) * B) }); p++; } hit = Math.max(0, hit - dt * 3);
    if (T.tap()) { let best = null; for (const c of claps) if (!c.hit && Math.abs(c.b - b) < 0.62 && (!best || Math.abs(c.b - b) < Math.abs(best.b - b))) best = c; sfx('clap'); if (best) { const e = Math.abs(best.b - b) * B; best.hit = e < 0.15 ? 2 : 1; good++; run++; joy = clamp(joy + (best.hit > 1 ? 0.045 : 0.032)); hit = 1; if (best.hit > 1 && run % 4 === 0) T.pop(['좋아!', '신난다!', '딱 맞아!', '얼쑤!'][(run / 4 | 0) % 4]); } }
    for (const c of claps) if (!c.hit && b > c.b + 0.62) { c.hit = -1; run = 0; joy = clamp(joy + 0.008); } // 놓쳐도 줄지 않는다
    const c = lane(), g = c.getContext('2d'), W = 960, X = 130; c.hidden = false; g.clearRect(0, 0, W, 124); g.fillStyle = 'rgba(20,24,28,.8)'; g.beginPath(); g.roundRect(4, 12, W - 8, 100, 50); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 4; g.beginPath(); g.moveTo(X, 62); g.lineTo(W - 40, 62); g.stroke(); const near = claps.some((q) => !q.hit && Math.abs(q.b - b) < 0.22); g.strokeStyle = near || hit > 0.3 ? '#ffd23f' : '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(X, 62, 38 + (options.calm ? 0 : hit * 7), 0, 7); g.stroke();
    for (const q of claps) { const x = X + (q.b - b) * 165; if (x < X - 90 || x > W - 30 || q.hit > 0) continue; g.globalAlpha = q.hit < 0 ? 0.3 : 1; g.fillStyle = '#ff9a2e'; g.beginPath(); g.ellipse(x, 62, 27, 24, 0, 0, 7); g.fill(); g.fillStyle = '#5fa23f'; g.beginPath(); g.ellipse(x + 7, 39, 11, 5, -0.5, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(x - 8, 54, 7, 5, -0.5, 0, 7); g.fill(); } g.globalAlpha = 1;
    T.bar(joy); T.count(`손뼉 ${good}번`); T.goal(b < 0 ? `귤이 동그라미에 닿을 때 ${T.GO}를 눌러요. 놓쳐도 괜찮아요. ${Math.ceil(-b)}…` : b < 64 ? `♪ ${WORDS[Math.min(3, (b / 16) | 0)]}` : '마지막 화음이 울려요.'); tick(dt, t, b, joy, hit); return b > END; }); hideLane(); T.btn(''); return { good, all: claps.length, joy };
}
