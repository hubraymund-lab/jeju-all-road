import { options } from './ui.js';
// 짧은 효과음. 소리 파일 없이 그 자리에서 만든다. 모든 소리는 글과 그림으로도 함께 알린다.
let ctx = null;
function tone(f, at, len, vol, type = 'sine', to) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05); }
const PLAY = {
  pick: (n = 0) => { const f = [523, 587, 659, 784, 880][n % 5]; tone(f, 0, 0.22, 0.07, 'triangle'); tone(f * 1.5, 0.06, 0.26, 0.045); },
  ok: () => { tone(659, 0, 0.18, 0.06, 'triangle'); tone(880, 0.09, 0.28, 0.06, 'triangle'); },
  stamp: () => { tone(150, 0, 0.16, 0.16, 'sine', 62); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16 + i * 0.09, 0.4, 0.05, 'triangle')); },
  again: () => tone(392, 0, 0.2, 0.045, 'sine', 349),
  shutter: () => { tone(1500, 0, 0.03, 0.04, 'square'); tone(900, 0.07, 0.04, 0.035, 'square'); },
  splash: () => { const n = ctx.sampleRate * 0.7, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(1800, ctx.currentTime); f.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.7); g.gain.value = 0.12; s.buffer = b; s.connect(f).connect(g).connect(ctx.destination); s.start(); },
  drum: () => tone(140, 0, 0.3, 0.2, 'sine', 58),
};
export function sfx(name, arg) {
  if (!options.sound) return;
  try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') { if (!navigator.userActivation?.hasBeenActive) return; ctx.resume(); } PLAY[name](arg); } catch { /* 소리를 낼 수 없는 기기에서는 글과 그림으로만 알린다 */ }
}
