// No. 028 · Eight ways to rank. Optional subtle synthesized audio feedback (off by default).
// Short, quiet mechanical ticks and harmonic pings when switching ways, reordering items,
// stepping through semantic IDs, or scrubbing through twenty years of papers.
(function (root) {
  let ctx = null, on = false, lastTick = 0;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, gain, type, delay) {
    if (!on) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + (delay || 0);
    const osc = c.createOscillator(), g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.04, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.09));
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + (dur || 0.09) + 0.02);
  }

  const api = {
    isOn: () => on,
    toggle() {
      on = !on;
      if (on) { ensure(); tone(520, 0.07, 0.035, 'triangle'); tone(780, 0.09, 0.025, 'sine', 0.04); }
      return on;
    },
    click() { tone(360, 0.04, 0.028, 'triangle'); },
    switchWay(idx) {
      const scale = [261.6, 293.7, 329.6, 369.9, 392.0, 440.0, 493.9, 523.3, 587.3];
      const f = scale[idx % scale.length];
      tone(f, 0.11, 0.032, 'sine');
      tone(f * 1.5, 0.08, 0.015, 'triangle', 0.02);
    },
    reorder(moved) {
      if (!moved) return;
      tone(440, 0.055, 0.022, 'sine');
      tone(554.4, 0.07, 0.02, 'sine', 0.045);
    },
    step(n) {
      const notes = [330, 440, 587.3, 659.3];
      tone(notes[n % notes.length], 0.09, 0.032, 'triangle');
    },
    scrub() {
      const now = performance.now();
      if (now - lastTick < 55) return;
      lastTick = now;
      tone(680, 0.022, 0.014, 'triangle');
    },
  };

  root.RankAudio = api;
})(typeof window !== 'undefined' ? window : globalThis);
