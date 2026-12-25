// audio.js — small WebAudio chimes, wind and hammer knocks. No files.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function tone(freq, dur = 0.18, type = 'sine', gain = 0.06, slide = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  hammer: () => { tone(180, 0.09, 'square', 0.05, -80); tone(90, 0.12, 'triangle', 0.07, -30); },
  span: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.07), i * 110)); },
  gather: () => tone(660, 0.12, 'triangle', 0.05, 220),
  task: () => { tone(784, 0.2, 'sine', 0.07); setTimeout(() => tone(1175, 0.3, 'sine', 0.07), 120); },
  fail: () => tone(220, 0.3, 'sawtooth', 0.04, -90),
  fall: () => tone(700, 0.6, 'sine', 0.05, -520),
  board: () => tone(440, 0.15, 'triangle', 0.06, 180),
};
