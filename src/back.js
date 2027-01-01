import { MAIN } from './scenes/index.js';

// 뒤로 가기: 화면의 단추, B 키, 폰과 브라우저의 뒤로 가기가 모두 같은 일을 한다.
// 열린 창이 있으면 그 창만 닫고, 길 위에서는 어디로 갈지 묻는다. 묻는 동안 한 번 더 누르면 이전 장소로 간다. 첫 화면에서만 게임을 떠난다.
const $ = (id) => document.getElementById(id);
export function createBack({ S, ui, chapters, compare, sea, show, tour, enter, home, pick }) {
  const d = $('backTo'); let armed = false;
  /** 바로 앞의 장소 */
  const prev = () => (S.i >= MAIN ? ['관광지 지도로', () => { ui.drop(); tour.open(); }] : S.mode === 'end' ? [`${MAIN}. ${chapters[MAIN - 1].title}`, () => { ui.hideEnding(); enter(MAIN - 1); }] : S.i ? [`${S.i}. ${chapters[S.i - 1].title}`, () => enter(S.i - 1)] : null);
  const go = (f) => { d.close(); f(); };
  /** 브라우저가 한 칸 뒤로 가도 게임 안에 머물도록 자리를 하나 만들어 둔다 */
  const arm = () => { if (armed) return; try { history.pushState({ jeju: 1 }, ''); armed = true; } catch { /* 막힌 곳에서는 화면 단추만 쓴다 */ } };
  const disarm = () => { if (armed) { armed = false; history.back(); } }, leave = () => { home(); disarm(); };
  function ask() {
    const p = prev(), list = [...(p ? [['이전 장소로 가기', p[0], p[1]]] : []), ['이 장소 처음부터', S.mode === 'end' ? null : chapters[S.i].title, () => { ui.drop(); enter(S.i); }], ['장면 고르기', '다른 장면으로 바로 가요', () => pick()], ['첫 화면으로', '게임을 닫지 않으면 이어서 할 수 있어요', leave], ['계속하기', '가던 길로 돌아가요', () => {}]].filter((q) => q[1]);
    $('backList').innerHTML = list.map(([a, b], i) => `<button type="button" class="${i ? '' : 'primary'}"><b>${a}</b><span>${b}</span></button>`).join(''); [...$('backList').children].forEach((b, i) => { b.onclick = () => go(list[i][2]); }); d.showModal(); $('backList').firstChild.focus();
  }
  function press() {
    if (S.mode === 'title') { if ($('pick').open) $('pick').close(''); return; } if (S.mode === 'out') return; if (S.mode === 'view') { compare.close(); return; }
    if (d.open) { const p = prev(); go(p ? p[1] : leave); return; }
    const top = [...document.querySelectorAll('dialog[open]')].filter((q) => q.id !== 'choice').pop(); if (top) { if (top.dispatchEvent(new Event('cancel', { cancelable: true }))) top.close(); return; }
    if (!$('choice').open && ((S.mode === 'sea' && sea.leave()) || (S.mode === 'show' && show.leave()))) return; ask();
  }
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); $('btnBack').onclick = press;
  addEventListener('popstate', () => { if (!armed) return; armed = false; press(); if (S.mode !== 'title') arm(); });
  return { press, arm, disarm, get armed() { return armed; } };
}
