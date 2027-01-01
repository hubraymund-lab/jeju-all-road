const $ = (id) => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저에서도 그대로 진행 */ } } };

export const options = { slow: false, contrast: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, captions: true, sound: true, ...store.get('jeju-options', {}) };

import { MAIN } from './scenes/index.js';
export const noteHTML = ({ card: c }) => `<dl><dt>어디서</dt><dd>${c.where}</dd><dt>무엇이 막았나</dt><dd>${c.what}</dd><dt>무엇이 있으면 이어지나</dt><dd>${c.need}</dd><dt>누구에게 닿나</dt><dd>${c.who}</dd></dl>`;
export function cardHTML(ch) {
  return `<article class="card"><h3>${ch.title}</h3>${noteHTML(ch)}</article>`;
}

export function createUI({ chapters, onStart, onAgain, onOptions, onCompare }) {
  const caption = $('caption'), choice = $('choice'); let captionText = '', pick = null;
  $('route').innerHTML = chapters.slice(0, MAIN).map((c) => `<li><span hidden>${c.title}</span></li>`).join('');

  const applyOptions = () => { document.body.classList.toggle('calm', options.calm);
    document.body.classList.toggle('contrast', options.contrast);
    document.querySelectorAll('[data-opt]').forEach((i) => { i.checked = options[i.dataset.opt]; });
    caption.hidden = !captionText || !options.captions; store.set('jeju-options', options); onOptions?.(options);
  };
  document.querySelectorAll('[data-opt]').forEach((i) => i.addEventListener('change', () => { options[i.dataset.opt] = i.checked; applyOptions(); }));
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
  $('btnOptions').onclick = $('btnTitleOptions').onclick = () => $('options').showModal();
  $('btnStart').onclick = () => onStart(); $('btnAgain').onclick = () => onAgain(); $('btnPrint').onclick = () => print();
  document.querySelectorAll('[data-compare]').forEach((b) => b.addEventListener('click', () => onCompare(b.dataset.compare)));
  // '앞으로'를 누르고 있는 사이에 창이 뜨면, 손가락을 떼는 것이 창의 단추를 누른 것으로 이어지지 않게 한다
  let pressed = null; addEventListener('pointerdown', (e) => { pressed = e.target; }, true);
  addEventListener('click', (e) => { const d = e.target.closest?.('dialog'); if (d && e.detail && !d.contains(pressed)) { e.stopPropagation(); e.preventDefault(); } }, true);
  let bar = '';
  choice.addEventListener('cancel', (e) => e.preventDefault());
  choice.addEventListener('keydown', (e) => {
    const b = [...choice.querySelectorAll('button')], n = +e.key;
    if (n >= 1 && n <= b.length) { e.preventDefault(); b[n - 1].click(); }
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && e.repeat) e.preventDefault(); /* 앞으로를 누른 채 창이 떠도 고르는 칸이 저절로 움직이지 않게 */ else if (d) { e.preventDefault(); b[(b.indexOf(document.activeElement) + d + b.length) % b.length].focus(); }
  });

  let play = null;
  const ui = {
    set play(p) { play = p; },
    get paused() { return $('backTo').open || $('options').open || $('cards').open || $('menu').open; },
    title(on) { $('title').hidden = !on; $('hud').hidden = $('pad').hidden = on; },
    chapter(i) {
      $('chapterTitle').textContent = i < MAIN ? `${i + 1}. ${chapters[i].title}` : chapters[i].title; $('chapterPlace').textContent = chapters[i].place;
      const here = i < MAIN ? i : 3; [...$('route').children].forEach((li, k) => { const i = here; li.className = k < i ? 'done' : k === i ? 'now' : ''; li.toggleAttribute('aria-current', k === i); });
    },
    say(text, cls = '') { captionText = text; caption.textContent = text; caption.className = cls; caption.hidden = !text || (!options.captions && cls !== 'finale'); }, get caption() { return captionText; },
    /** 화면 아래 [지금의 길 | 이어진 길] 버튼. 길을 가는 동안에는 작게, 비교해 볼 때는 넓게 */
    compare({ view, drive, on, gallery }) {
      const key = `${view}${drive}${on}${gallery}`; if (key === bar) return; bar = key; const c = $('compare'); c.hidden = !view && !drive; c.classList.toggle('view', !!view); if (view) $('pad').hidden = true; else if (drive) $('pad').hidden = false;
      c.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', !!view && (b.dataset.compare === 'then') === !!on));
      c.querySelectorAll('[data-compare=prev],[data-compare=next]').forEach((b) => { b.hidden = !view || !gallery; }); const x = c.querySelector('[data-compare=close]'); x.hidden = !view; x.textContent = gallery ? '비교 마치기' : '여행 계속하기';
    },
    showEnding(v) { $('ending').hidden = !v; $('hud').hidden = v; },
    hint(text) { $('hint').textContent = text; $('hint').hidden = !text; },
    ask(text, items) {
      ui.items = items.map(([k]) => k);
      $('choiceText').textContent = text; $('choiceList').innerHTML = items.map(([, label], i) => `<button type="button"><i>${i + 1}</i>${label}</button>`).join('');
      const born = performance.now(); return new Promise((done) => { pick = (key) => { choice.close(); pick = null; done(key); }; [...$('choiceList').children].forEach((b, i) => { b.onpointerdown = () => { b.dataset.down = 1; }; b.onclick = (e) => { if (e.detail && (!b.dataset.down || performance.now() - born < 300)) return; pick?.(items[i][0]); }; }); /* 앞으로 단추를 누르던 손가락을 떼는 것이 선택으로 이어지지 않게 */ choice.showModal(); $('choiceList').firstChild.focus(); });
    },
    /** 답을 기다리지 않고 묻는 창을 치운다(다른 곳으로 떠날 때) */
    drop() { pick = null; if (choice.open) choice.close(); }, hud(on) { $('hud').hidden = !on; if (!on) $('pad').hidden = true; bar = ''; },
    pick(key) { pick?.(key); }, get asking() { return !!pick; },
    fade(v) { $('fade').style.opacity = v; },
    cards(list) {
      $('cardCount').textContent = list.length;
      $('btnCards').onclick = () => { $('cardList').innerHTML = list.length ? list.map(cardHTML).join('') : '<p>아직 기록이 없습니다. 길이 끊긴 곳에서 "개선 제안으로 기록하기"를 골라 보세요.</p>'; $('cards').showModal(); $('cards').scrollTop = 0; };
    },
    ending(list, score, tours = 0) {
      $('hud').hidden = $('pad').hidden = true; ui.say(''); ui.hint(''); $('ending').hidden = false; $('ending').scrollTop = 0; ui.compare({});
      $('endScore').textContent = `${['', '', '', '', '', '', '', '', '', '아홉', '열', '열한'][MAIN]} 곳${tours ? `과 관광지 ${tours}곳` : ''}을 모두 지났습니다. 오늘 이어진 길 ${score}%, 다음 사람을 위한 기록 ${list.length}장.`;
      $('endCards').innerHTML = list.length ? list.map(cardHTML).join('') : '<p>이번 여행에는 기록을 남기지 않았어요. 다시 여행하며 제안을 모아 볼 수 있습니다.</p>';
      play?.ending(list.length); $('ending').querySelector('h1').focus({ preventScroll: true });
    },
    hideEnding() { $('ending').hidden = true; },
  };
  applyOptions(); return ui;
}
