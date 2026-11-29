/* Sketch · A sculpture, off its pedestal — sound.
   Everything is synthesized in the browser; nothing is recorded or downloaded. Off until the visitor turns it on.
   A room tone that follows the world (plaster room, wind on the land, the hum of orbit, the network, water),
   a struck note on arriving at each stop, a knock when a piece is set down, the burr of the toolpath. */

export function createSound() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const master = ctx.createGain(); master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  master.connect(comp).connect(ctx.destination);
  const meter = ctx.createAnalyser(); meter.fftSize = 2048; comp.connect(meter); const buf = new Float32Array(2048);
  const level = () => { meter.getFloatTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v)); return m; }; // the peak now, for checking

  // a little room: a short convolution tail made from decaying noise
  const verb = ctx.createConvolver();
  { const len = ctx.sampleRate * 2.4, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    verb.buffer = b; }
  const wet = ctx.createGain(); wet.gain.value = .35; verb.connect(wet).connect(master);
  const send = (node, amt = .5) => { const g = ctx.createGain(); g.gain.value = amt; node.connect(g).connect(verb); };

  // brown noise, looped
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  { const d = noiseBuf.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; } }
  const whiteBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  { const d = whiteBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const loop = buf => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };

  // beds: each a source through a filter into its own gain, faded by the world's weights
  const bed = (src, type, f, q) => { const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; src.connect(fl).connect(g).connect(master); send(g, .3); return { fl, g }; };
  const room = bed(loop(noiseBuf), 'lowpass', 320, .5);
  const wind = bed(loop(noiseBuf), 'bandpass', 600, .8);
  const water = bed(loop(noiseBuf), 'lowpass', 180, 2);
  const hum = (() => { const g = ctx.createGain(); g.gain.value = 0; [55, 82.4, 110.3].forEach((f, i) => { const o = ctx.createOscillator(); o.frequency.value = f; const og = ctx.createGain(); og.gain.value = [.5, .3, .15][i]; o.connect(og).connect(g); o.start(); }); g.connect(master); send(g, .6); return { g }; })();
  const net = (() => { const g = ctx.createGain(); g.gain.value = 0; [1318.5, 1975.5].forEach((f, i) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f; const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .13 + i * .07; lg.gain.value = 3; lfo.connect(lg).connect(o.frequency); lfo.start(); const og = ctx.createGain(); og.gain.value = .5; o.connect(og).connect(g); o.start(); }); g.connect(master); send(g, .9); return { g }; })();
  const burr = bed(loop(whiteBuf), 'bandpass', 2400, 6);

  const set = (param, v, tc = .8) => param.setTargetAtTime(v, ctx.currentTime, tc);
  let t0 = -1;
  function mood(m) {
    const now = ctx.currentTime; if (now - t0 < .1) return; t0 = now;
    const free = 1 - (m.cen || 0) * .6;
    set(room.g.gain, .22 * m.room * free);
    set(wind.g.gain, .3 * m.land * (1 - m.reef) * free);
    set(wind.fl.frequency, 420 + 380 * (.5 + .5 * Math.sin(now * .21)) + 200 * Math.sin(now * .07), .6);
    set(water.g.gain, .5 * m.reef);
    set(hum.g.gain, .05 * m.space * (1 - m.net));
    set(net.g.gain, .012 * m.net + .008 * (m.cen || 0));
    set(wet.gain, .3 + .4 * Math.max(m.space, m.cen || 0));
  }

  // a struck stone: a few inharmonic partials, pitched by the stop on a pentatonic ladder
  const LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36, 38, 40, 43];
  function strike(freq, amp = .2, decay = 2.4) {
    const now = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(amp, now + .006); g.gain.exponentialRampToValueAtTime(.0001, now + decay);
    g.connect(master); send(g, .7);
    [[1, 1], [2.76, .35], [5.4, .12], [8.93, .05]].forEach(([r, a]) => { const o = ctx.createOscillator(); o.frequency.value = freq * r; const og = ctx.createGain(); og.gain.value = a; o.connect(og).connect(g); o.start(now); o.stop(now + decay + .1); });
  }
  const arrive = i => strike(196 * Math.pow(2, LADDER[Math.max(0, Math.min(LADDER.length - 1, i))] / 12 / 2), .13, 3.2);
  const chime = () => strike(784 + Math.random() * 40, .06, 1.6);
  function knock() {
    const now = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = whiteBuf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 3;
    const g = ctx.createGain(); g.gain.setValueAtTime(.9, now); g.gain.exponentialRampToValueAtTime(.001, now + .12);
    s.connect(f).connect(g).connect(master); send(g, .4); s.start(now); s.stop(now + .15);
    strike(150, .4, .35);
  }
  const carve = on => set(burr.g.gain, on ? .05 : 0, .08);

  let isOn = false;
  async function enable(on) {
    isOn = on;
    if (on) { await ctx.resume(); set(master.gain, .9, .4); }
    else { set(master.gain, 0, .15); setTimeout(() => { if (!isOn) ctx.suspend(); }, 800); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else if (isOn) ctx.resume(); });
  return { enable, mood, arrive, chime, knock, carve, level };
}
