import { options } from './ui.js';
import { sfx } from './sfx.js';

// 핸드컨트롤 연습. 시간을 재지 않는다. 당기기 두 번, 밀기 한 번이면 끝나고, 다음에 누를 단추를 늘 짚어 준다.
const STEPS = [
  { key: 'pull', say: '초록 <b>당기기</b>를 눌러 출발해 보세요.', speed: 15, lean: -14, ok: '차가 천천히 움직여요.' },
  { key: 'pull', say: '<b>당기기</b>를 한 번 더 눌러 속도를 내 보세요.', speed: 30, lean: -26, ok: '시속 30km, 알맞은 속도예요.' },
  { key: 'push', say: '앞에 사람이 건너요. 빨간 <b>밀기</b>를 눌러 멈춰 보세요.', speed: 0, lean: 24, ok: '부드럽게 멈췄어요!' },
];
const WRONG = { pull: '밀기는 멈출 때 써요. 지금은 초록 당기기를 눌러 보세요.', push: '당기면 더 빨라져요. 지금은 빨간 밀기를 눌러 보세요.' };
const palm = (x) => `<g transform="translate(${x} 0)"><path d="M0 128q4-34 0-62" stroke="#7a5a3a" stroke-width="6" fill="none"/><path d="M0 66q-20-14-32 4q18-6 32-4q-8-22-26-20q18 4 26 20q8-22 26-20q-18 4-26 20q20-14 32 4q-18-6-32-4" fill="#3f7a46"/></g>`;
const PICTURE = `<svg class="drive" viewBox="0 0 560 200" aria-hidden="true">
  <rect width="190" height="200" rx="14" fill="#e6dcc8"/>
  <text x="10" y="30" class="t">몸 쪽</text><text x="180" y="30" class="t" text-anchor="end">앞쪽</text>
  <path class="arrow pull" d="M84 56H40m0 0l14-12m-14 12l14 12"/><path class="arrow push" d="M106 56h44m0 0l-14-12m14 12l-14 12"/>
  <path d="M58 200v-22a14 14 0 0 1 14-14h46a14 14 0 0 1 14 14v22z" fill="#3a464a"/>
  <g class="lever"><path d="M95 168V88" stroke="#7d888b" stroke-width="11" stroke-linecap="round"/><circle cx="95" cy="82" r="17" fill="#d9342b" stroke="#20282b" stroke-width="3"/></g>
  <svg x="202" width="358" height="200" viewBox="0 0 358 200"><rect width="358" height="200" rx="14" fill="#bfe0e6"/><path d="M0 128V104q70-46 150-18q70-34 208 14v28z" fill="#8fb39a"/>
    <g class="trees">${[0, 1, 2, 3, 4].map((i) => palm(i * 120)).join('')}</g><rect y="128" width="358" height="72" fill="#59646a"/><g class="dash">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<rect x="${i * 60}" y="178" width="32" height="5" fill="#f2efe4"/>`).join('')}</g>
    <g class="cross">${[0, 1, 2, 3, 4].map((i) => `<rect x="0" y="${133 + i * 13}" width="46" height="7" fill="#fff"/>`).join('')}<circle cx="23" cy="88" r="9" fill="#e9b48c"/><path d="M14 126v-18a9 9 0 0 1 18 0v18z" fill="#2b6f77"/><path d="M18 124l-3 24M28 124l3 24" stroke="#20282b" stroke-width="6" stroke-linecap="round"/></g>
    <g transform="translate(38 0)"><path d="M4 152v-20q0-7 8-8l18-4 18-20q4-4 10-4h36q7 0 12 5l17 20 20 5q8 2 8 10v16z" fill="#d8552f" stroke="#20282b" stroke-width="3"/><path d="M42 119l13-14h18v14zM80 119v-14h15l13 14z" fill="#dff1f4"/>${[36, 118].map((x) => `<g transform="translate(${x} 153)"><g class="wheel"><circle r="14" fill="#20282b"/><path d="M-8 0h16M0-8v16" stroke="#cfd6d8" stroke-width="4"/></g></g>`).join('')}</g>
    <rect x="12" y="10" width="150" height="44" rx="10" fill="#20282b"/><text class="speed" x="87" y="41" text-anchor="middle">시속 0km</text></svg></svg>`;

export function drivePractice(body, done, tell) {
  body.innerHTML = `<p class="step" role="status" aria-live="polite"></p>${PICTURE}<div class="pair"><button type="button" class="big pull" data-k="pull"><span>← 당기기</span><small>달려요</small></button><button type="button" class="big push" data-k="push"><span>밀기 →</span><small>멈춰요</small></button></div>`;
  const q = (s) => body.querySelector(s), pair = [...body.querySelectorAll('.pair button')], stop = document.getElementById('miniStop'), box = document.getElementById('mini');
  let n = 0, v = 0, far = 0, cx = 420, live = true, last = performance.now(), quiet = last + 350;
  function show() {
    const s = STEPS[n]; q('.step').innerHTML = `<em>${n + 1}/3</em> ${s.say}`; body.dataset.want = s.key;
    pair.forEach((b) => b.classList.toggle('now', b.dataset.k === s.key)); pair.find((b) => b.dataset.k === s.key).focus();
  }
  function press(k) {
    const now = performance.now(); if (!live || n >= 3 || now < quiet) return; const s = STEPS[n];
    if (k !== s.key) { sfx('again'); tell(WRONG[s.key]); q('.now').focus(); return; }
    quiet = now + 400; q('.lever').style.transform = `rotate(${s.lean}deg)`; sfx('ok'); if (n < 2) tell(s.ok); n++;
    if (n < 3) return show();
    q('.step').innerHTML = '<em>완료</em> 부드럽게 멈췄어요! 손잡이 하나로 달리고 멈췄습니다.'; tell(''); body.dataset.want = ''; stop.hidden = true;
    q('.pair').innerHTML = '<button type="button" class="primary big">좋아요, 여행 계속하기</button>'; const b = q('.pair button'); b.onclick = () => { if (performance.now() > quiet) done(true); }; b.focus();
  }
  pair.forEach((b) => { b.onclick = () => press(b.dataset.k); });
  const key = (e) => { const k = { 1: 'pull', 2: 'push', ArrowLeft: 'pull', ArrowRight: 'push' }[e.key]; if (k && !e.repeat) { e.preventDefault(); press(k); } }; box.addEventListener('keydown', key);
  const run = (now) => {
    if (!live) return; const dt = Math.min(0.05, (now - last) / 1000), want = n ? STEPS[n - 1].speed : 0; last = now; v += (want - v) * Math.min(1, dt * 2.6); if (Math.abs(want - v) < 0.4) v = want;
    q('.speed').textContent = `시속 ${Math.round(v)}km`; const goal = n < 2 ? 420 : n === 2 ? 292 : 236; cx = options.calm ? goal : cx + (goal - cx) * Math.min(1, dt * 1.8); q('.cross').setAttribute('transform', `translate(${cx} 0)`);
    if (!options.calm) { far += v * dt * 4.2; q('.trees').setAttribute('transform', `translate(${-(far * 0.5 % 120)} 0)`); q('.dash').setAttribute('transform', `translate(${-(far % 60)} 0)`); body.querySelectorAll('.wheel').forEach((w) => w.setAttribute('transform', `rotate(${far * 4 % 360})`)); }
    requestAnimationFrame(run);
  };
  requestAnimationFrame(run); show();
  return { focus: body.querySelector('.now'), won: () => n >= 3, stop: () => { live = false; delete body.dataset.want; box.removeEventListener('keydown', key); } };
}
