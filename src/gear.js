import { options } from './ui.js';
import { sfx } from './sfx.js';

// 보조기기 고르기와 귤로 바꾸는 업그레이드. 어떤 것을 타도 점수와 기록은 같고, 어느 것도 처음 기기보다 불편하지 않다.
// speed·side·ride: 빠르기, 옆으로 움직임, 덜컹임에 곱하는 값 / push: 마라톤에서 바퀴를 미는지 전동으로 가는지
// 종류는 휠셰어, 제주특별자치도 보조기기센터, 제주장애인보조공학서비스지원센터 누리집에 올라 있는 갈래를 따랐다. 모양은 상표 없이 새로 만들었다.
export const GEARS = {
  manual: { name: '내 수동휠체어', feel: '손끝으로 길을 느끼며 가요.', speed: 1, side: 1, ride: 1, push: true },
  tail: { name: '꼬리형 전동키트', feel: '내 휠체어 뒤에 붙이면 오르막도 가볍게 밀어 줘요.', speed: 1.14, side: 1, ride: 1, push: true },
  hub: { name: '조이스틱형 전동키트', feel: '내 휠체어 바퀴에 모터를 달고 조이스틱으로 가요.', speed: 1.1, side: 1.05, ride: 0.9 },
  fold: { name: '가벼운 접이식 전동휠체어', feel: '접어서 차에 싣기 좋고 조이스틱으로 움직여요.', speed: 1.12, side: 1.05, ride: 0.9 },
  scooter: { name: '접이식 전동스쿠터', feel: '손잡이를 잡고 바람을 가르며 가요.', speed: 1.25, side: 1, ride: 0.8, cost: 8, where: 'at' },
  front: { name: '앞에 끼우는 보조동력', feel: '내 휠체어 앞에 전동 바퀴를 끼워 멀리 가요.', speed: 1.3, side: 1, ride: 0.6, cost: 12, where: 'tech' },
  sport: { name: '스포츠형 휠체어', feel: '벌어진 바퀴 덕분에 빠르고 날렵하게 돌아요.', speed: 1.2, side: 1.4, ride: 1, push: true, cost: 14, where: 'tech' },
  trike: { name: '지렛대로 젓는 산길용 휠체어', feel: '두 손으로 저으면 자갈길도 편안해요.', speed: 1.15, side: 1.05, ride: 0.25, push: true, cost: 14, where: 'tech' },
};
export const EXTRAS = {
  cushion: { name: '폭신한 방석', feel: '울퉁불퉁한 길의 덜컹임이 절반으로 줄어요.', cost: 4, ride: 0.5 },
  tune: { name: '바퀴 손질', feel: '공기를 넣고 기름칠해 한결 잘 굴러가요.', cost: 5, speed: 1.1 },
  light: { name: '귤빛 바퀴 조명', feel: '바퀴가 귤빛으로 반짝여요.', cost: 3 },
  flag: { name: '동백꽃 깃발', feel: '멀리서도 눈에 띄어요.', cost: 3 },
};
const SHOPS = {
  share: { title: '휠셰어', text: '네 가지 중에서 골라 보세요. 모두 무료예요.', list: ['manual', 'tail', 'hub', 'fold'], ok: '이걸로 여행하기' },
  at: { title: '제주 보조기기센터', text: '모은 감귤로 보조기기를 바꾸거나 꾸며 보세요.', list: ['scooter'], extras: true, ok: '다 골랐어요' },
  tech: { title: '제주 보조공학센터', text: '모은 감귤로 보조기기를 바꾸거나 꾸며 보세요.', list: ['front', 'sport', 'trike'], extras: true, ok: '다 골랐어요' },
  tent: { title: '출발 전 점검 천막', text: '마라톤을 함께 달릴 보조기기를 고르고 손질해요.', list: Object.keys(GEARS).filter((k) => GEARS[k].cost), extras: true, ok: '출발 준비 끝' },
};
const $ = (id) => document.getElementById(id);
export function createGear({ S, me, play }) {
  let own = new Set(['manual']), extra = new Set(), now = 'manual', spin = 0, back = 'drive';
  const wearNow = (id) => { me.userData.gear(id); me.userData.deco([...extra]); };
  const api = {
    get now() { return now; }, get info() { return GEARS[now]; }, get extras() { return [...extra]; }, get owned() { return [...own].filter((k) => GEARS[k]); },
    /** 빠르기, 옆 움직임, 덜컹임 배율 */
    get feel() { const g = GEARS[now], p = play.parts.feel; return { speed: g.speed * (extra.has('tune') ? EXTRAS.tune.speed : 1) * p.speed, side: g.side * p.side, ride: g.ride * (extra.has('cushion') ? EXTRAS.cushion.ride : 1) * p.ride, push: !!g.push }; },
    reset() { own = new Set(['manual']); extra = new Set(); now = 'manual'; wearNow(now); },
    set(id) { own.add(id); now = id; wearNow(id); },
    camera(to, look, tall) {
      const a = S.yaw + Math.PI + 0.62 + (options.calm ? 0 : Math.sin(spin * 0.35) * 0.5), wide = tall <= 1, d = wide ? 3.1 : 3.7; to.set(S.x + Math.sin(a) * d, S.y + 1.25, S.z + Math.cos(a) * d); look.set(S.x, S.y + (wide ? 0.72 : $('gear').dataset.kind === 'share' ? -0.12 : 0.22), S.z); if (wide) { look.x += Math.cos(a) * 0.72; look.z -= Math.sin(a) * 0.72; }
    },
    update(dt) { spin += dt; S.speed *= 1 - Math.min(1, dt * 6); },
    /** 고르는 창을 연다. 목록에서 고르면 바로 갈아탄 모습이 보인다 */
    open(kind) {
      const shop = SHOPS[kind], d = $('gear'), ids = [...new Set([...(kind === 'share' ? [] : own), ...shop.list])].filter((k) => GEARS[k]); if (kind === 'share') shop.list.forEach((k) => own.add(k)); back = S.mode === 'dialog' ? 'drive' : S.mode; S.mode = 'fit'; S.speed = 0; spin = 0; S.fitCut = true; let seen = now;
      $('gearTitle').textContent = shop.title; $('gearText').textContent = shop.text; $('gearOk').textContent = shop.ok; d.dataset.kind = kind; $('gearSay').textContent = kind === 'share' ? GEARS[now].feel : '';
      const row = (id, q, type, on) => `<button type="button" data-${type}="${id}" aria-pressed="${on}"><b>${q.name}</b><span>${q.feel}</span>${type === 'gear' ? `<em class="${own.has(id) ? 'have' : ''}">${own.has(id) ? (kind === 'share' ? '무료' : '내 것') : `감귤 ${q.cost}개`}</em>` : `<em class="${extra.has(id) ? 'have' : ''}">${extra.has(id) ? '달았어요' : `감귤 ${q.cost}개`}</em>`}</button>`;
      const draw = (focus) => {
        $('gearWallet').hidden = kind === 'share'; $('gearWallet').textContent = `가진 감귤 ${play.fruit}개`;
        $('gearList').innerHTML = ids.map((k) => row(k, GEARS[k], 'gear', k === seen)).join('') + (shop.extras ? `<h3>손질하고 꾸미기</h3>${Object.keys(EXTRAS).map((k) => row(k, EXTRAS[k], 'extra', extra.has(k))).join('')}` : ''); if (focus) $('gearList').querySelector(focus)?.focus();
        const g = GEARS[seen], buy = $('gearBuy'), need = !own.has(seen); buy.hidden = !need; buy.textContent = need ? (play.fruit >= g.cost ? `감귤 ${g.cost}개로 바꾸기` : `감귤이 ${g.cost - play.fruit}개 더 필요해요`) : ''; buy.disabled = need && play.fruit < g.cost;
      };
      draw(); wearNow(seen);
      return new Promise((ok) => {
        $('gearList').onclick = (e) => {
          const b = e.target.closest('button'); if (!b) return; const { gear, extra: x } = b.dataset;
          if (gear) { seen = gear; wearNow(seen); if (own.has(gear)) now = gear; sfx('ok'); draw(`[data-gear=${gear}]`); $('gearSay').textContent = kind === 'share' ? GEARS[gear].feel : own.has(gear) ? `${GEARS[gear].name}, 이렇게 달라져요.` : '어떤지 먼저 앉아 볼게요.'; return; }
          if (extra.has(x)) { extra.delete(x); own.add('x:' + x); wearNow(seen); draw(`[data-extra=${x}]`); $('gearSay').textContent = `${EXTRAS[x].name}, 잠시 떼어 두었어요.`; return; }
          if (!own.has('x:' + x) && !play.pay(EXTRAS[x].cost)) { sfx('again'); $('gearSay').textContent = `감귤이 ${EXTRAS[x].cost - play.fruit}개 더 필요해요. 길 위에서 더 모아 볼까요?`; return; } extra.add(x); own.add('x:' + x); sfx('stamp'); wearNow(seen); draw(`[data-extra=${x}]`); $('gearSay').textContent = `${EXTRAS[x].name}! ${EXTRAS[x].feel}`;
        };
        $('gearBuy').onclick = () => { if (own.has(seen) || !play.pay(GEARS[seen].cost)) return; own.add(seen); now = seen; sfx('stamp'); draw(`[data-gear=${seen}]`); $('gearSay').textContent = `${GEARS[seen].name}, 이제 내 것이에요!`; };
        const end = () => { d.oncancel = null; d.close(); if (own.has(seen)) now = seen; wearNow(now); S.mode = back; ok(now); }; $('gearOk').onclick = end; d.oncancel = (e) => { e.preventDefault(); end(); };
        d.showModal(); ($('gearList').querySelector('[aria-pressed=true]') || $('gearOk')).focus();
      });
    },
  };
  return api;
}
