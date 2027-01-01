// 폰 전용 화면. 컴퓨터 화면을 줄여 쓰지 않고, 게임이 보이도록 칸을 따로 배치한다(모양은 phone.css).
// 평소에는 장면 이름·사진·메뉴·한 줄 미션만 띄우고, 나머지는 메뉴 안에 모은다.
const $ = (id) => document.getElementById(id);

export function createPhone({ S, C, ui, options, play }) {
  const P = C.phone, body = document.body, menu = $('menu'), quest = $('quest'), more = $('questMore');
  let on = false, said = '', last = '', age = 0, chapter = -1, told = false, left = 0, moved = false;

  const fit = () => {
    on = matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < P.under;
    body.classList.toggle('phone', on); body.classList.toggle('land', on && innerWidth > innerHeight); if (!on) { body.classList.remove('hush'); open(false); if (menu.open) menu.close(); }
  };
  /** 미션 칸을 펼치거나 한 줄로 접는다 */
  const open = (v, sec = Infinity) => { quest.classList.toggle('open', v); more.setAttribute('aria-expanded', v); more.setAttribute('aria-label', v ? '미션 설명 접기' : '미션 설명 펼치기'); left = v ? sec : 0; };
  more.onclick = () => { told = true; open(!quest.classList.contains('open')); };

  $('btnMenu').onclick = () => {
    const drive = S.mode === 'drive', q = !quest.hidden, part = $('btnPart');
    $('menuMission').hidden = !q; if (q) $('menuMission').innerHTML = `<b></b><span></span>`, $('menuMission').firstChild.textContent = `미션 ${$('questTitle').textContent} ${$('questCount').textContent}`, $('menuMission').lastChild.textContent = $('questGoal').textContent;
    $('menuGot').textContent = `감귤 ${$('fruitCount').textContent}개 · 도장 ${$('stampCount').textContent}/${document.querySelector('.of').textContent}`;
    $('menuSaid').hidden = !last; $('menuSaid').lastElementChild.textContent = last;
    menu.querySelectorAll('[data-compare]').forEach((b) => { b.hidden = !drive; });
    const p = menu.querySelector('[data-tap=btnPart]'); p.hidden = part.hidden || !drive; p.textContent = `부품 달기 ${part.querySelector('b').textContent}`;
    menu.querySelector('[data-tap=btnCards]').textContent = `제안 기록 ${$('cardCount').textContent}`; menu.showModal();
  };
  // 메뉴의 단추는 메뉴를 닫고 원래 단추가 하던 일을 그대로 한다
  menu.querySelectorAll('[data-tap]').forEach((b) => b.addEventListener('click', () => { menu.close(); $(b.dataset.tap).click(); }));
  menu.querySelectorAll('[data-compare]').forEach((b) => b.addEventListener('click', () => menu.close()));
  menu.addEventListener('click', (e) => { if (e.target === menu) menu.close(); }); // 바깥을 눌러도 닫힌다
  addEventListener('resize', fit); fit();

  return {
    get on() { return on; },
    update(dt, keys) {
      if (!on) return; const slow = options.slow ? 1.7 : 1;
      if (S.i !== chapter) { chapter = S.i; told = false; open(false); }
      if (keys.up) moved = true; body.classList.toggle('first', !moved); // 처음에는 '앞으로' 단추에 꾹 누르라고 적어 둔다
      // 자막은 읽을 시간이 지나면 걷힌다. 마지막 자막은 메뉴에서 다시 볼 수 있다
      const text = ui.caption; if (text !== said) { said = text; age = 0; if (text) last = text; if (text && left !== Infinity) open(false); }
      age += dt; const gone = !!said && age > (P.read + said.length * P.readChar) * slow; body.classList.toggle('hush', gone);
      // 자막이 걷힌 다음에 미션을 한 번 펼쳐 알려 준다. 둘이 함께 화면을 가리지 않게 한다
      if (!told && S.mode === 'drive' && !ui.asking && (gone || !said || !options.captions || play.soon) && age > 0.6) { told = true; open(true, P.mission * slow); }
      if (left > 0 && left !== Infinity) { left -= dt; if (left <= 0 || !$('toast').hidden || !$('act').hidden) open(false); }
      if (S.mode !== 'drive' && quest.classList.contains('open')) open(false);
    },
  };
}
