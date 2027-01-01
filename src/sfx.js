import { options } from './ui.js';
// 짧은 효과음. 소리 파일 없이 그 자리에서 만든다. 모든 소리는 글과 그림으로도 함께 알린다.
let ctx = null;
function tone(f, at, len, vol, type = 'sine', to) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05); }
/** 잡음을 걸러 만드는 소리: 물, 지글거림, 긁기 */
function hiss(len, vol, f0, f1, type = 'bandpass', q = 0.8, at = 0) { const n = Math.ceil(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.min(1, i / 400) * (1 - i / n); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.value = vol; s.buffer = b; s.connect(f).connect(g).connect(ctx.destination); s.start(); }
const PLAY = {
  scrape: () => hiss(0.13, 0.08, 3200, 5200), slice: () => hiss(0.3, 0.06, 2600, 5200), chop: () => { tone(190, 0, 0.09, 0.16, 'sine', 90); hiss(0.05, 0.1, 2400, 1200); }, sizzle: () => hiss(0.6, 0.045, 5200, 4200, 'highpass'), pour: () => hiss(0.5, 0.05, 900, 1500), sprinkle: () => hiss(0.16, 0.035, 6800, 8200), breeze: () => hiss(0.9, 0.06, 420, 900), bubble: (h = 0.5) => { for (let i = 0; i < 2; i++) tone(180 + Math.random() * 220 + h * 120, i * 0.09, 0.09, 0.03 + h * 0.03, 'sine', 420 + h * 200); }, /** 악보대로 미리 맞춰 둔 소리 */ at: (o) => (o.hat ? hiss(0.05, o.v, 6200, 5200, 'highpass', 0.8, o.at) : tone(o.f, o.at, o.len, o.v, o.type || 'triangle', o.to)), note: (f = 440) => tone(f, 0, 0.42, 0.05, 'triangle'), reel: () => tone(1900, 0, 0.025, 0.03, 'square', 1400), toast: () => { tone(2100, 0, 0.7, 0.05, 'sine'); tone(2800, 0.02, 0.6, 0.035, 'sine'); tone(3400, 0.04, 0.4, 0.02, 'sine'); },
  pick: (n = 0) => { const f = [523, 587, 659, 784, 880][n % 5]; tone(f, 0, 0.22, 0.07, 'triangle'); tone(f * 1.5, 0.06, 0.26, 0.045); },
  ok: () => { tone(659, 0, 0.18, 0.06, 'triangle'); tone(880, 0.09, 0.28, 0.06, 'triangle'); },
  stamp: () => { tone(150, 0, 0.16, 0.16, 'sine', 62); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16 + i * 0.09, 0.4, 0.05, 'triangle')); },
  again: () => tone(392, 0, 0.2, 0.045, 'sine', 349),
  shutter: () => { tone(1500, 0, 0.03, 0.04, 'square'); tone(900, 0.07, 0.04, 0.035, 'square'); },
  splash: () => { const n = ctx.sampleRate * 0.7, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(1800, ctx.currentTime); f.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.7); g.gain.value = 0.12; s.buffer = b; s.connect(f).connect(g).connect(ctx.destination); s.start(); },
  clap: () => { tone(1100, 0, 0.05, 0.07, 'square', 500); tone(880, 0.05, 0.16, 0.05, 'triangle'); },
  whoosh: () => { tone(220, 0, 0.6, 0.06, 'sawtooth', 720); [523, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.4, 0.05, 'triangle')); },
  count: (n) => tone(n ? 440 : 880, 0, n ? 0.18 : 0.5, 0.08, 'triangle'),
  dolphin: () => { tone(1500, 0, 0.18, 0.035, 'sine', 2600); tone(2400, 0.2, 0.2, 0.03, 'sine', 1700); },
  drum: () => tone(140, 0, 0.3, 0.2, 'sine', 58),
};
export function sfx(name, arg) {
  if (!options.sound) return;
  try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') { if (!navigator.userActivation?.hasBeenActive) return; ctx.resume(); } PLAY[name](arg); } catch { /* 소리를 낼 수 없는 기기에서는 글과 그림으로만 알린다 */ }
}

/** 전기차가 달리는 소리. 달리는 동안 계속 불러 주면 이어지고, 부르지 않으면 저절로 잦아든다 */
let hum = null;
export function engine(v, push) {
  if (!options.sound || !ctx || ctx.state !== 'running') return; const t = ctx.currentTime;
  if (!hum) { const a = ctx.createOscillator(), b = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); a.type = 'sawtooth'; b.type = 'triangle'; f.type = 'lowpass'; g.gain.value = 0; a.connect(f); b.connect(f); f.connect(g).connect(ctx.destination); a.start(); b.start(); hum = { a, b, f, g }; }
  hum.a.frequency.setTargetAtTime(46 + v * 3.1, t, 0.08); hum.b.frequency.setTargetAtTime(92 + v * 9, t, 0.08); hum.f.frequency.setTargetAtTime(240 + v * 22, t, 0.1); const g = hum.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0.018 + push * 0.016, t, 0.08); g.setTargetAtTime(0, t + 0.25, 0.1);
}
