// 유튜브 공식 재생기. 공연 소리를 파일로 옮겨 담지 않고, 올린 사람의 영상을 그 자리에서 그대로 튼다.
// 공연을 보겠다고 고른 뒤에만 유튜브에 연결한다. 연결되지 않으면 onFail을 부르고 게임은 노랫말만으로 이어진다.
let api = null;
const load = () => (api ??= new Promise((ok, no) => {
  if (window.YT?.Player) { ok(window.YT); return; }
  const s = document.createElement('script'), late = setTimeout(() => no(new Error('late')), 12000); window.onYouTubeIframeAPIReady = () => { clearTimeout(late); ok(window.YT); };
  s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { clearTimeout(late); no(new Error('offline')); }; document.head.append(s);
}).catch((e) => { api = null; throw e; }));
export function openTube(box, { id, from, to, title }, onFail) {
  let p = null, ready = false, want = false, dead = false, hover = false; const hold = document.createElement('div'); box.replaceChildren(hold);
  const back = () => setTimeout(() => { if (hover && document.activeElement?.tagName === 'IFRAME') document.getElementById('seaQuit').focus({ preventScroll: true }); }, 350); // 영상을 마우스로 누른 뒤에도 게임 자판이 듣게 한다
  const enter = () => { hover = true; }, leave = () => { hover = false; }; box.addEventListener('pointerenter', enter); box.addEventListener('pointerleave', leave); addEventListener('blur', back);
  load().then((YT) => { if (dead) return; p = new YT.Player(hold, { host: 'https://www.youtube-nocookie.com', videoId: id, width: '100%', height: '100%', playerVars: { start: from, end: to, rel: 0, playsinline: 1, hl: 'ko', origin: location.origin }, events: { onReady: () => { if (dead) return; ready = true; p.getIframe().title = title; if (want) p.playVideo(); }, onError: () => onFail() } }); }).catch(() => { if (!dead) onFail(); });
  return {
    get ready() { return ready; }, get playing() { return ready && p.getPlayerState?.() === 1; }, get ended() { return ready && p.getPlayerState?.() === 0; }, get paused() { return ready && p.getPlayerState?.() === 2; },
    /** 영상 안의 초. 광고가 나오는 동안에는 움직이지 않는다 */
    get time() { return ready ? p.getCurrentTime?.() || 0 : 0; },
    play() { want = true; if (ready) p.playVideo(); }, seek(sec) { if (ready) p.seekTo(sec, true); }, sound(on, vol) { if (!ready) return; if (on === p.isMuted()) on ? p.unMute() : p.mute(); if (on) p.setVolume(vol * 100); },
    close() { dead = true; removeEventListener('blur', back); box.removeEventListener('pointerenter', enter); box.removeEventListener('pointerleave', leave); try { p?.destroy?.(); } catch { /* 이미 사라진 재생기 */ } box.replaceChildren(); },
  };
}
