import { options } from './ui.js';
import { sfx } from './sfx.js';
import { openTube } from './tube.js';

// 느영나영 공연. 소리와 영상은 실제 공연을 유튜브 재생기로 그대로 튼다(tube.js). 끝까지 들어도 되고 언제든 나와도 된다.
// 소리를 끄거나 영상이 나오지 않아도 노랫말과 장단이 눈에 보인다. 무대 위의 3D 소리꾼들은 지어낸 사람이다.
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const VIDEO = { id: 'SK-WnHeAs2M', from: 1131, to: 1235, title: '느영나영 공연 영상, 성산한마음민속회' };
// 영상에서 대목이 바뀌는 자리(초). 한 대목은 열두 박이고 앞뒤 여섯 박씩 두 줄로 나뉜다
const PART = [1134.35, 1147.95, 1161.05, 1174.75, 1188.3, 1201.85, 1215.4, 1229].map((x) => x - VIDEO.from), INTRO = PART[0], OUTRO = PART[PART.length - 1], TOTAL = VIDEO.to - VIDEO.from;
const REF = ['다 함께', ['느영나영 두리둥실 놀고요', '너하고 나하고 두리둥실 놀고요'], ['낮에 낮에나 밤에 밤에나 참사랑이로구나', '낮이나 밤이나 참사랑이로구나']];
// 2절과 3절은 영상의 소리만으로 노랫말을 확인하지 못했다. 틀린 자막을 싣지 않고 부르고 있다는 것만 알린다
const LATER = (n) => [`${n}절`, [`♪ ${n}절을 부르고 있어요`, '이 대목의 노랫말은 확인한 뒤에 넣을게요']];
const SONG = [REF, ['1절', ['아침에 우는 새는 배가 고파 울고요', '아침에 우는 새는 배가 고파서 울고요'], ['저녁에 우는 새는 님 그리워 운다', '저녁에 우는 새는 임이 그리워 운다']], REF, LATER(2), REF, LATER(3), REF];
const HELLO = [['혼저 옵서예! 먼 길 오젠 폭삭 속앗수다.', '어서 오세요! 먼 길 오시느라 정말 수고하셨습니다.'], ['오널은 느영나영을 들엄시민 좋으쿠다.', '오늘은 느영나영을 들으시면 좋겠습니다. 느영나영은 ‘너하고 나하고’라는 뜻이에요.']];
const BYE = [['폭삭 속앗수다! 하영 고맙수다.', '정말 수고하셨습니다! 많이 고맙습니다.'], ['느영 나영 혼디 놀당 갑서예!', '너하고 나하고 함께 놀다 가세요!']];
/** 노래의 u초가 몇 번째 대목의 몇 번째 박인가 */
const place = (u) => { let i = 0; while (i < SONG.length - 1 && u >= PART[i + 1]) i++; const len = (PART[i + 1] - PART[i]) / 12; return { i, beat: (u - PART[i]) / len, len }; };

export function createShow({ S, C, ui, me, play }) {
  let tube = null, quiet = false, stuck = 0, clock = 0, step = '', n = 0, t = 0, end = null, claps = 0, buzz = false, last = -1, was = null, W = null, cam = 0, full = false, live = false; const D = C.show;
  const line = (a, b, who, u = 1) => { const L = $('lyric'); L.hidden = !a; if (!a) return; if (L.dataset.k !== a + who) { L.dataset.k = a + who; $('lyWho').textContent = who; $('lySong').textContent = a; $('lySong').dataset.t = a; $('lyMean').textContent = b; } $('lySong').style.setProperty('--u', `${(clamp(u, 0, 1) * 100).toFixed(1)}%`); W.caption(a, b); };
  // 영상이 흐르면 영상의 시각을, 영상이 없으면 게임의 시계를 따른다. 광고가 나오거나 멈춰 두면 노랫말도 기다린다
  const now = (dt) => { if (quiet) { clock += dt; return true; } const x = tube.time - VIDEO.from; if (tube.ended && clock > OUTRO - 4) clock = TOTAL; else if (tube.playing && x > -2 && x < TOTAL + 3) { const f = tube.playing && Math.abs(x - clock) < 0.6 ? clock + dt : x; clock = Math.max(0, Math.abs(x - f) > 0.12 ? x : f); stuck = 0; return true; } if (tube.paused && clock > 0) stuck = 0; else stuck += dt; return false; };
  const alone = () => { if (quiet || !step) return; quiet = true; tube?.close(); tube = null; $('tube').hidden = true; play.toast('영상을 열지 못해 노랫말과 장단으로 들려 드려요.'); };
  function stop(done) {
    if (!step) return; step = ''; full = done; tube?.close(); tube = null; $('tube').hidden = true; $('lyric').hidden = $('act').hidden = $('sea').hidden = true; $('sea').classList.remove('show'); W.caption('해녀 삼춘덜의 소리 마당', '또 만나요'); S.x = was.x; S.z = was.z; S.y = was.y; S.mode = 'drive'; end?.(done);
  }
  const api = {
    get on() { return !!step; }, get step() { return step; }, get time() { return clock; }, get claps() { return claps; }, get quiet() { return quiet; }, total: TOTAL, alone,
    /** 끝까지 들으면 true */
    async open() {
      const go = await play.card({ title: '느영나영 공연', text: '실제 공연 영상을 그대로 틀어 드려요. 노래는 1분 45초쯤이고, 끝까지 들어도 되고 중간에 나가도 괜찮아요. 시작하면 유튜브에 연결되고, 광고가 먼저 나올 수 있어요.', how: [['보기', '노랫말 아래에 뜻풀이가 함께 나와요. 부르는 만큼 글자에 색이 차올라요. 뒤쪽 두 절은 노랫말을 확인하고 있어요.'], ['E', '둥근 북이 커질 때 단추를 누르면 함께 손뼉을 쳐요. 안 눌러도, 박자가 달라도 괜찮아요.'], ['떨림', '폰에서는 장단에 맞춰 살짝 떨려요. 소리를 듣기 어려워도 장단을 느낄 수 있어요.'], ['Esc', '‘그만 듣고 나가기’를 누르면 언제든 나갈 수 있어요.']], ok: '앞자리에서 듣기', close: '다음에 듣기' }); if (!go) return false;
      W = S.world.stage.userData; was = { x: S.x, z: S.z, y: S.y }; S.x = 0; S.z = D.seat; S.speed = 0; S.yawTo = 0; S.mode = 'show'; step = 'hello'; n = 0; t = 0; clock = 0; claps = 0; last = -1; cam = 0; ui.say(''); ui.hint(''); buzz = !options.calm && matchMedia('(pointer:coarse)').matches && !!navigator.vibrate;
      quiet = false; stuck = 0; $('tube').hidden = false; tube = openTube($('tubeBox'), VIDEO, alone); const p = $('sea'); p.classList.add('show'); p.hidden = false; $('seaTitle').textContent = '느영나영'; $('seaList').innerHTML = '<li class="on">문자 통역</li><li class="on">수어 통역</li><li class="on">진동 방석</li>'; $('seaKeys').textContent = 'E 손뼉 치기 · Esc 나가기'; $('seaQuit').textContent = '그만 듣고 나가기'; $('actLabel').textContent = '손뼉 치기'; $('act').hidden = true;
      return new Promise((ok) => { end = (v) => { $('seaQuit').textContent = '그만하기'; ok(v); }; });
    },
    act() { if (step === 'song' && !quiet && stuck > 9) { alone(); return; } if (step === 'song' || step === 'bye') { claps++; sfx('drum'); $('lyBeat').classList.remove('hit'); void $('lyBeat').offsetWidth; $('lyBeat').classList.add('hit'); } },
    leave() { if (step) stop(step === 'bye'); return true; }, reset() { if (step) stop(false); },
    /** 점검용: 노래의 sec초로 건너뛴다 */
    seek(sec) { clock = sec; tube?.seek(sec + VIDEO.from); },
    update(dt) {
      if (!step) return; t += dt; S.speed = 0; const q = options.slow ? 1.5 : 1;
      if (step === 'hello') { const [a, b] = HELLO[n]; line(a, b, '진행자'); $('seaGoal').textContent = '진행자가 인사해요.'; $('seaCount').textContent = ''; if (t > D.talk * q) { t = 0; n++; if (n >= HELLO.length) { step = 'song'; clock = 0; $('act').hidden = false; tube?.play(); } } }
      else if (step === 'song') {
        const run = now(dt); tube?.sound(options.sound, D.volume); const { i, beat: q0, len } = place(clock), beat = q0 * 6, k = Math.floor(q0) + i * 12; live = run;
        const wait = !run && stuck > 1.2, want = wait && stuck > 9 ? '영상 없이 이어 가기' : '손뼉 치기'; if ($('actLabel').textContent !== want) $('actLabel').textContent = want;
        if (wait && clock < 0.5) line('♪', stuck > 5 ? '노래가 나오지 않으면 영상 가운데의 ▶를 눌러 주세요' : '곧 노래가 시작돼요', '잠깐만요', 1);
        else if (clock < INTRO) line('♪ 허벅 장단', '물허벅과 장구로 장단을 열어요', '전주', 1); else if (clock < OUTRO) { const [who, ...L] = SONG[i], half = L.length > 1 && q0 >= 6 ? 1 : 0; line(...L[half], who, L.length > 1 ? (q0 - half * 6) / 5.6 : 1); } else line('♪', '노래를 맺어요', '끝 장단', 1);
        const b = ((q0 % 1) + 1) % 1; $('lyBeat').style.setProperty('--b', options.calm || !run ? 1 : (1.28 - 0.28 * Math.min(1, b * 2.2)).toFixed(3)); if (k !== last) { last = k; if (buzz && run) navigator.vibrate(k % 2 ? 22 : 45); }
        const s = Math.max(0, Math.ceil(TOTAL - clock)); $('seaCount').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} 남음`; $('seaGoal').textContent = claps ? `함께 친 손뼉 ${claps}번` : '둥근 북이 커질 때 손뼉을 쳐 보세요.'; if (clock >= TOTAL) { tube?.close(); tube = null; $('tube').hidden = true; step = 'bye'; t = 0; n = 0; sfx('clap'); }
      } else { const [a, b] = BYE[n]; line(a, b, '진행자'); $('seaCount').textContent = '끝까지 들었어요'; $('seaGoal').textContent = '객석에서 큰 박수가 터져요.'; if (t > D.talk * q) { t = 0; n++; if (n >= BYE.length) stop(true); } }
    },
    /** 무대와 객석을 움직인다. 공연을 보지 않을 때는 가볍게 장단만 맞춘다 */
    pose(st, crowd, time) { const song = step === 'song', { i, beat: q0 } = place(clock), beat = song ? q0 * 6 : time / 1.13 * 6, on = song && live; st.userData.update(time, { live: on && clock < OUTRO + 1, beat, talk: step === 'hello' || step === 'bye', chorus: on && clock >= INTRO && i % 2 === 0, calm: options.calm }); crowd.userData.update(time, { live: on, beat, clap: step === 'bye' }); },
    camera(to, look, tall) {
      if (!step) return false; const w = D.cams, u = step === 'song' ? clock : 0, i = step === 'hello' ? 0 : step === 'bye' ? 1 : Math.floor(u / D.cut) % w.length, [a, b, l0, l1] = w[i], k = options.calm ? 0.5 : step === 'song' ? (u % D.cut) / D.cut : Math.min(1, (n * D.talk + t) / (D.talk * 3)), m = (p, q) => p + (q - p) * k; api.cutTo = cam !== i; cam = i;
      to.set(m(a[0], b[0]), m(a[1], b[1]), m(a[2], b[2])); look.set(m(l0[0], l1[0]), m(l0[1], l1[1]), m(l0[2], l1[2])); if (tall > 1) { to.z += (to.z - look.z) * 0.55; to.x = look.x + (to.x - look.x) * 1.2; } if (!$('tube').hidden) { const far = to.distanceTo(look); if (tall > 1) look.y -= far * 0.2; else look.x += far * 0.2; } return true; // 영상 자리를 비켜 무대를 담는다
    },
  };
  return api;
}
