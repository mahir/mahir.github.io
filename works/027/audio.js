// audio.js — Subtle Web Audio cues for star plucks, comet impacts, and healing shockwaves.

let ctx = null;
let enabled = false;

function ensure() {
  if (!ctx && typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function setAudioEnabled(on) {
  enabled = !!on;
  if (enabled) ensure();
}

export function isAudioEnabled() {
  return enabled;
}

function tone(freq, dur = 0.14, gainVal = 0.04, type = 'sine', delay = 0, slideTo = null) {
  if (!enabled) return;
  const ac = ensure();
  if (!ac) return;
  const now = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

const FREQS = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33];

export function playClick(idx = 0) {
  tone(FREQS[idx % FREQS.length], 0.15, 0.038, 'triangle', 0);
}

export function playComet() {
  // Soft descending whoosh -> resonant impact
  tone(780, 0.42, 0.026, 'sine', 0, 220);
  tone(165, 0.36, 0.055, 'triangle', 0.44, 110);
  tone(330, 0.28, 0.028, 'sine', 0.45);
}

export function playHeal() {
  // Ascending harmonic chime
  tone(392.0, 0.22, 0.035, 'sine', 0);
  tone(493.88, 0.24, 0.035, 'sine', 0.07);
  tone(587.33, 0.32, 0.038, 'sine', 0.14);
}

export function playTick() {
  tone(640, 0.04, 0.018, 'sine', 0);
}
