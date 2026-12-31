import { options } from './ui.js';
import { sfx } from './sfx.js';

// 느영나영 공연. 소리는 제주학 아카이브에 공개된 고순금 님의 녹음(2014, 공공누리 출처표시)이고 반주 없이 혼자 부른 노래다. 끝까지 들어도 되고 언제든 나와도 된다.
// 소리를 끄거나 파일이 열리지 않아도 노랫말과 장단이 눈에 보인다. 무대 위의 사람들은 지어낸 인물이다.
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const SOUND = 'assets/song/neuyeong-nayeong.mp3', TOTAL = 206.6;
// 녹음을 재서 얻은 자리(초). 한 대목은 앞줄과 뒷줄로 나뉘고, 한 줄은 여섯 박이다. PART 대목의 첫소리, HALF 뒷줄의 첫소리
const PART = [0.2, 14, 27.74, 41.32, 54.82, 68.34, 81.8, 95.32, 109.1, 122.84, 136.36, 149.98, 164.04, 177.84, 191.92, 205.5], HALF = [7.26, 20.96, 34.44, 48.12, 61.44, 75.08, 88.44, 102.26, 115.88, 129.64, 143.1, 157.14, 170.9, 184.74, 198.9], INTRO = PART[0], OUTRO = PART[PART.length - 1];
// 노랫말은 아카이브에 함께 실린 것을 따랐다. 쉬운 말 풀이는 직접 붙였다
const REF = ['후렴', ['느영나영 두리둥실 놀구요', '너하고 나하고 두리둥실 놀고요'], ['낮에 낮에나 밤에 밤에나 참사랑이로구나', '낮이나 밤이나 참사랑이로구나']];
const VERSE = [
  [['아침에 우는 새는 배가 고파 울고요', '아침에 우는 새는 배가 고파서 울고요'], ['저녁에 우는 새는 임 그리워 운다', '저녁에 우는 새는 임이 그리워 운다']],
  [['하모니카 불거든 임 온 줄 알구요', '하모니카 소리가 나면 임이 온 줄 알고요'], ['종달새 울거든 봄 온 줄 알더라', '종달새가 울면 봄이 온 줄 알더라']],
  [['한라산 올라갈 때 누이동생 하더니', '한라산에 올라갈 때는 누이동생이라더니'], ['백록담 내려올 땐 신랑각씨가 뒛네', '백록담에서 내려올 때는 신랑 각시가 됐네']],
  [['열두 시에 오라고 팔시계를 주엇더니', '열두 시에 오라고 손목시계를 주었더니'], ['일이삼사 몰라서 새로 한 시에 왓네', '숫자를 몰라서 한 시에 왔네']],
  [['간다 못 간다 얼마나 울엇나', '간다 못 간다 하며 얼마나 울었나'], ['정거장 마당에 한강수가 뒌다', '정거장 마당이 눈물로 한강이 된다']],
  [['우리 집 서방님은 명태잡이를 갔는데', '우리 집 남편은 명태를 잡으러 갔는데'], ['바람이 불어라 석 달 열흘만 불어라', '바람아 불어라, 석 달 열흘만 불어라']],
  [['일락서산에 해는 뚝 떨어지고요', '서쪽 산으로 해는 뚝 떨어지고요'], ['월출동령에 달 솟아온다', '동쪽 고개 위로 달이 솟아온다']],
];
const SONG = PART.slice(0, -1).map((_, i) => (i % 2 ? [`${(i + 1) / 2}절`, ...VERSE[(i - 1) / 2]] : REF));
const HELLO = [['혼저 옵서예! 먼 길 오젠 폭삭 속앗수다.', '어서 오세요! 먼 길 오시느라 정말 수고하셨습니다.'], ['오널은 느영나영을 들엄시민 좋으쿠다.', '오늘은 느영나영을 들으시면 좋겠습니다. 느영나영은 ‘너하고 나하고’라는 뜻이에요.']];
const BYE = [['폭삭 속앗수다! 하영 고맙수다.', '정말 수고하셨습니다! 많이 고맙습니다.'], ['느영 나영 혼디 놀당 갑서예!', '너하고 나하고 함께 놀다 가세요!']];
/** 노래의 u초가 몇 번째 대목의 몇 번째 박인가 */
const place = (u) => { let i = 0; while (i < SONG.length - 1 && u >= PART[i + 1]) i++; const back = u >= HALF[i], a = back ? HALF[i] : PART[i], b = back ? PART[i + 1] : HALF[i], v = (u - a) / (b - a); return { i, half: back ? 1 : 0, beat: (v + (back ? 1 : 0)) * 6, v }; };

export function createShow({ S, C, ui, me, play }) {
  let audio = null, quiet = false, barred = false, stuck = 0, clock = 0, step = '', n = 0, t = 0, end = null, claps = 0, buzz = false, last = -1, was = null, W = null, cam = 0, full = false, live = false; const D = C.show;
  const line = (a, b, who, u = 1) => { const L = $('lyric'); L.hidden = !a; if (!a) return; if (L.dataset.k !== a + who) { L.dataset.k = a + who; $('lyWho').textContent = who; $('lySong').textContent = a; $('lySong').dataset.t = a; $('lyMean').textContent = b; } $('lySong').style.setProperty('--u', `${(clamp(u, 0, 1) * 100).toFixed(1)}%`); W.caption(a, b); };
  // 녹음이 흐르면 녹음의 시각을, 녹음이 없으면 게임의 시계를 따른다. 느린 인터넷에서 끊기면 노랫말도 기다린다
  const now = (dt) => { if (quiet) { clock += dt; return true; } const x = audio.currentTime; if (audio.ended) { clock = TOTAL; return true; } if (!audio.paused && x > 0 && audio.readyState > 2) { const f = clock + dt; clock = Math.abs(x - f) > 0.12 ? x : f; stuck = 0; return true; } stuck += dt; return false; };
  const hush = () => { const a = audio; audio = null; if (a) { a.onerror = null; a.pause(); a.removeAttribute('src'); a.load(); } };
  const alone = () => { if (quiet || !step) return; quiet = true; barred = false; hush(); play.toast('노래를 열지 못해 노랫말과 장단으로 보여 드려요.'); };
  const roll = () => { const a = audio; if (!a) return; a.muted = !options.sound; a.play().then(() => { barred = false; if (a !== audio) a.pause(); }).catch((e) => { if (a === audio && e.name === 'NotAllowedError') barred = true; }); };
  function stop(done) {
    if (!step) return; step = ''; full = done; hush(); $('songBy').hidden = $('lyric').hidden = $('act').hidden = $('sea').hidden = true; $('sea').classList.remove('show'); W.caption('해녀 삼춘덜의 소리 마당', '또 만나요'); S.x = was.x; S.z = was.z; S.y = was.y; S.mode = 'drive'; end?.(done);
  }
  const api = {
    get on() { return !!step; }, get step() { return step; }, get time() { return clock; }, get claps() { return claps; }, get quiet() { return quiet; }, total: TOTAL, alone,
    /** 끝까지 들으면 true */
    async open() {
      const go = await play.card({ title: '느영나영 공연', text: '제주에서 녹음한 고순금 님의 노래를 들려 드려요. 반주 없이 부른 소리예요. 3분 27초쯤이고, 끝까지 들어도 되고 중간에 나가도 괜찮아요.', how: [['보기', '노랫말 아래에 뜻풀이가 함께 나와요. 부르는 만큼 글자에 색이 차올라요.'], ['E', '둥근 북이 커질 때 단추를 누르면 함께 손뼉을 쳐요. 안 눌러도, 박자가 달라도 괜찮아요.'], ['떨림', '폰에서는 장단에 맞춰 살짝 떨려요. 소리를 듣기 어려워도 장단을 느낄 수 있어요.'], ['Esc', '‘그만 듣고 나가기’를 누르면 언제든 나갈 수 있어요.']], ok: '앞자리에서 듣기', close: '다음에 듣기' }); if (!go) return false;
      W = S.world.stage.userData; was = { x: S.x, z: S.z, y: S.y }; S.x = 0; S.z = D.seat; S.speed = 0; S.yawTo = 0; S.mode = 'show'; step = 'hello'; n = 0; t = 0; clock = 0; claps = 0; last = -1; cam = 0; ui.say(''); ui.hint(''); buzz = !options.calm && matchMedia('(pointer:coarse)').matches && !!navigator.vibrate;
      quiet = barred = false; stuck = 0; audio = new Audio(SOUND); audio.preload = 'auto'; audio.muted = true; audio.onerror = alone; { const a = audio; a.play().then(() => { if (step === 'hello' && a === audio) { a.pause(); a.currentTime = 0; } }).catch(() => {}); } /* 폰은 단추를 누른 바로 그때 한 번 틀어 두어야 나중에 소리가 난다 */ const p = $('sea'); p.classList.add('show'); p.hidden = false; $('seaTitle').textContent = '느영나영'; $('songBy').hidden = false; $('seaList').innerHTML = '<li class="on">문자 통역</li><li class="on">수어 통역</li><li class="on">진동 방석</li>'; $('seaKeys').textContent = 'E 손뼉 치기 · Esc 나가기'; $('seaQuit').textContent = '그만 듣고 나가기'; $('actLabel').textContent = '손뼉 치기'; $('act').hidden = true;
      return new Promise((ok) => { end = (v) => { $('seaQuit').textContent = '그만하기'; ok(v); }; });
    },
    act() { if (step === 'song' && barred) { roll(); return; } if (step === 'song' && !quiet && stuck > 9) { alone(); return; } if (step === 'song' || step === 'bye') { claps++; sfx('drum'); $('lyBeat').classList.remove('hit'); void $('lyBeat').offsetWidth; $('lyBeat').classList.add('hit'); } },
    leave() { if (step) stop(step === 'bye'); return true; }, reset() { if (step) stop(false); },
    /** 점검용: 노래의 sec초로 건너뛴다 */
    seek(sec) { clock = sec; if (audio) audio.currentTime = sec; },
    update(dt) {
      if (!step) return; t += dt; S.speed = 0; const q = options.slow ? 1.5 : 1;
      if (step === 'hello') { const [a, b] = HELLO[n]; line(a, b, '진행자'); $('seaGoal').textContent = '진행자가 인사해요.'; $('seaCount').textContent = ''; if (t > D.talk * q) { t = 0; n++; if (n >= HELLO.length) { step = 'song'; clock = 0; $('act').hidden = false; roll(); } } }
      else if (step === 'song') {
        const run = now(dt); if (audio) { audio.volume = D.volume; audio.muted = !options.sound; } const { i, half, beat: q0, v } = place(clock), k = Math.floor(q0) + i * 12; live = run;
        const wait = !run && stuck > 1.2, want = barred ? '노래 틀기' : wait && stuck > 9 ? '노래 없이 이어 가기' : '손뼉 치기'; if ($('actLabel').textContent !== want) $('actLabel').textContent = want;
        if ((wait || barred) && clock < 0.5) line('♪', barred ? '아래 단추를 누르면 노래가 시작돼요' : '곧 노래가 시작돼요', '잠깐만요', 1);
        else if (clock < OUTRO) { const [who, ...L] = SONG[i]; line(...L[half], who, v / 0.93); } else line('♪', '노래를 맺어요', '끝', 1);
        const b = ((q0 % 1) + 1) % 1; $('lyBeat').style.setProperty('--b', options.calm || !run ? 1 : (1.28 - 0.28 * Math.min(1, b * 2.2)).toFixed(3)); if (k !== last) { last = k; if (buzz && run) navigator.vibrate(k % 2 ? 22 : 45); }
        const s = Math.max(0, Math.ceil(TOTAL - clock)); $('seaCount').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} 남음`; $('seaGoal').textContent = claps ? `함께 친 손뼉 ${claps}번` : '둥근 북이 커질 때 손뼉을 쳐 보세요.'; if (clock >= TOTAL) { hush(); step = 'bye'; t = 0; n = 0; sfx('clap'); }
      } else { const [a, b] = BYE[n]; line(a, b, '진행자'); $('seaCount').textContent = '끝까지 들었어요'; $('seaGoal').textContent = '객석에서 큰 박수가 터져요.'; if (t > D.talk * q) { t = 0; n++; if (n >= BYE.length) stop(true); } }
    },
    /** 무대와 객석을 움직인다. 공연을 보지 않을 때는 가볍게 장단만 맞춘다 */
    pose(st, crowd, time) { const song = step === 'song', { i, beat: q0 } = place(clock), beat = song ? q0 * 6 : time / 1.13 * 6, on = song && live; st.userData.update(time, { live: on && clock < OUTRO, beat, talk: step === 'hello' || step === 'bye', chorus: on && clock >= INTRO && i % 2 === 0, calm: options.calm }); crowd.userData.update(time, { live: on, beat, clap: step === 'bye' }); },
    camera(to, look, tall) {
      if (!step) return false; const w = D.cams, u = place(clock), i = step === 'hello' ? 0 : step === 'bye' ? 1 : (u.i * 2 + u.half) % w.length, [a, b, l0, l1] = w[i], k = options.calm ? 0.5 : step === 'song' ? clamp(u.v, 0, 1) : Math.min(1, (n * D.talk + t) / (D.talk * 3)), m = (p, q) => p + (q - p) * k; api.cutTo = cam !== i; cam = i;
      to.set(m(a[0], b[0]), m(a[1], b[1]), m(a[2], b[2])); look.set(m(l0[0], l1[0]), m(l0[1], l1[1]), m(l0[2], l1[2])); if (tall > 1) { to.z += (to.z - look.z) * 0.55; to.x = look.x + (to.x - look.x) * 1.2; } return true;
    },
  };
  return api;
}
