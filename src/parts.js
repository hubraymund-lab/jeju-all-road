import { options } from './ui.js';
import { sfx } from './sfx.js';

// 부품으로 장비 올리기. 미션 도장을 받거나 놀이를 처음 이기면 부품을 하나 얻는다. 어디서든 달 수 있고 떼거나 잃지 않는다.
export const PARTS = {
  wheel: { name: '잘 구르는 바퀴', text: '더 빠르게 달려요', icon: '<circle cx="32" cy="32" r="24" fill="none" stroke="#2f3437" stroke-width="8"/><circle cx="32" cy="32" r="5" fill="#f08a24"/><path d="M32 8v48M8 32h48M15 15l34 34M49 15L15 49" stroke="#8d989c" stroke-width="2.5"/>' },
  seat: { name: '푹신한 완충 장치', text: '울퉁불퉁한 길의 덜컹임이 줄어요', icon: '<path d="M12 18h40v12H12z" fill="#2f86a6"/><path d="M22 32l20 5-20 5 20 5-20 5" fill="none" stroke="#5f6a6c" stroke-width="5"/><path d="M14 56h36" stroke="#2f3437" stroke-width="6"/>' },
  grip: { name: '손에 착 감기는 손잡이', text: '옆으로 더 가볍게 움직여요', icon: '<path d="M10 40c10-20 34-20 44 0" fill="none" stroke="#8d989c" stroke-width="6"/><path d="M6 46l10-14M58 46L48 32" stroke="#d8485a" stroke-width="13" stroke-linecap="round"/>' },
  magnet: { name: '감귤 바구니', text: '멀리 있는 감귤도 쏙 들어와요', icon: '<g fill="#f08a24"><circle cx="22" cy="24" r="9"/><circle cx="38" cy="20" r="10"/><circle cx="48" cy="28" r="7"/></g><path d="M8 30h48l-7 26H15z" fill="#b5793f"/><path d="M10 38h44M13 47h38" stroke="#7d5027" stroke-width="3"/>' },
};
export function createParts({ C, play }) {
  const Q = C.games, lv = {}; let have = 0; const $ = (id) => document.getElementById(id);
  const draw = () => { const b = $('btnPart'); b.hidden = !have; b.querySelector('b').textContent = have; };
  const api = {
    get have() { return have; }, get levels() { return { ...lv }; }, reset() { have = 0; for (const k in PARTS) lv[k] = 0; draw(); },
    get feel() { return { speed: 1 + (lv.wheel || 0) * Q.parts.wheel, ride: 1 - (lv.seat || 0) * Q.parts.seat, side: 1 + (lv.grip || 0) * Q.parts.grip, reach: (lv.magnet || 0) * Q.parts.magnet }; },
    get full() { return Object.keys(PARTS).every((k) => (lv[k] || 0) >= Q.max); },
    gain() { have++; draw(); },
    async open() {
      if (!have) return false; return play.mini('내 휠체어에 부품 달기', '여행하며 받은 부품이에요. 마음에 드는 곳을 눌러 달아 주세요. 한 곳에 세 개까지 달 수 있어요.', (body, done, tell) => {
        const list = document.createElement('div'); list.className = 'parts'; body.append(list);
        const show = (f) => { list.innerHTML = Object.entries(PARTS).map(([k, p]) => `<button type="button" data-k="${k}" ${lv[k] >= Q.max ? 'disabled' : ''}><svg viewBox="0 0 64 64" aria-hidden="true">${p.icon}</svg><b>${p.name}</b><span>${p.text}</span><em aria-label="${lv[k]}개 달았어요">${'●'.repeat(lv[k])}${'○'.repeat(Q.max - lv[k])}</em></button>`).join(''); if (f) (list.querySelector(`[data-k=${f}]:not([disabled])`) || list.querySelector('button:not([disabled])'))?.focus(); };
        list.onclick = (e) => { const k = e.target.closest('button')?.dataset.k; if (!k || !have || lv[k] >= Q.max) return; lv[k]++; have--; draw(); sfx('stamp'); show(k); tell(`${PARTS[k].name}! ${PARTS[k].text}.${have ? ` 부품이 ${have}개 남았어요.` : ''}`); if (!have) setTimeout(() => done(true), options.slow ? 2200 : 1300); }; show(); tell(`부품 ${have}개가 있어요.`); return { focus: list.querySelector('button:not([disabled])') };
      }, '나중에 달기');
    },
  }; $('btnPart').onclick = () => api.open(); api.reset(); return api;
}
