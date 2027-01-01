import { MAIN } from './scenes/index.js';

// 장면 고르기: 여행의 열한 장면 가운데 원하는 곳으로 바로 간다. 첫 화면과 뒤로 가기 창에서 연다.
const $ = (id) => document.getElementById(id);
export function createPick({ S, chapters, back, place, kept }) {
  const d = $('pick'), list = chapters.slice(0, MAIN);
  function open() {
    const first = S.mode === 'title'; if (first) back.arm();
    $('pickText').textContent = first && !kept() ? '보고 싶은 장면을 누르면 바로 가요. 어디서 시작해도 점수가 깎이지 않아요.' : '보고 싶은 장면을 누르면 바로 가요. 모은 감귤과 도장, 기록은 그대로 남아요.';
    $('pickList').innerHTML = list.map((c, i) => { const here = !first && S.mode !== 'end' && S.i === i; return `<button type="button" data-i="${i}"${here ? ' aria-current="true"' : ''}><i>${i + 1}</i><b>${c.title}</b><span>${here ? '지금 여기예요 · 처음부터' : c.place}</span></button>`; }).join('');
    d.showModal(); d.scrollTop = 0; ($('pickList').querySelector('[aria-current]') || $('pickList').firstChild).focus({ preventScroll: first });
  }
  $('pickList').onclick = (e) => { const i = e.target.closest('[data-i]')?.dataset.i; if (i === undefined) return; d.returnValue = 'go'; d.close('go'); place(+i); };
  d.addEventListener('click', (e) => { if (e.target === d) d.close(''); }); $('pickClose').onclick = () => d.close('');
  // 첫 화면에서 고르지 않고 닫으면, 폰의 뒤로 가기가 전처럼 움직이게 돌려놓는다
  d.addEventListener('close', () => { if (S.mode === 'title' && d.returnValue !== 'go') { back.disarm(); $('btnPick').focus(); } d.returnValue = ''; });
  $('btnPick').onclick = open; return { open };
}
