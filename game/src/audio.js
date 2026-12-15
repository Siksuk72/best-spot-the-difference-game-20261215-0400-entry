// audio.js — tiny WebAudio chimes, synthesized live. No audio files.
let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type, gainPeak, slideTo) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }
export function unlockAudio() { ensureContext(); }

// A bright two-note chime; pitch climbs with the streak.
export function playFind(streak) {
  const base = 660 * Math.pow(1.059, Math.min(streak, 9));
  tone(base, 0, 0.22, 'sine', 0.16);
  tone(base * 1.5, 0.07, 0.3, 'sine', 0.14);
  tone(base * 2, 0.14, 0.34, 'triangle', 0.07);
}
export function playMiss() {
  tone(196, 0, 0.24, 'triangle', 0.13, 147);
  tone(98, 0.02, 0.26, 'sine', 0.1);
}
export function playHint() {
  tone(880, 0, 0.16, 'sine', 0.1);
  tone(1174, 0.1, 0.16, 'sine', 0.1);
  tone(1568, 0.2, 0.3, 'sine', 0.09);
}
export function playClick() { tone(520, 0, 0.07, 'triangle', 0.06); }
export function playClear() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.42, 'sine', 0.14));
  tone(1318, 0.46, 0.6, 'triangle', 0.1);
}
export function playWin() {
  [523, 659, 784, 1046, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, i * 0.13, 0.5, 'sine', 0.14));
  tone(2093, 1.05, 0.9, 'triangle', 0.09);
}
export function playTimeout() {
  [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.17, 0.4, 'triangle', 0.12));
}
