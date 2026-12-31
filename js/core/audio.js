// All sound is synthesised: no files to load. TD.sfx(name) and a small step sequencer.
(() => {
  let ac = null, master, musicBus, noiseBuf;
  const last = {};
  const A = TD.audio = { intensity: 0, playing: false };

  A.unlock = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const comp = ac.createDynamicsCompressor();
      master = ac.createGain(); master.gain.value = TD.save.muted ? 0 : 0.5;
      master.connect(comp); comp.connect(ac.destination);
      musicBus = ac.createGain(); musicBus.gain.value = 0.32; musicBus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; }
  };
  A.toggleMute = () => {
    TD.save.muted = !TD.save.muted; TD.persist();
    if (ac) master.gain.value = TD.save.muted ? 0 : 0.5;
    return TD.save.muted;
  };

  const tone = (type, f0, f1, dur, vol, when = 0, bus = master) => {
    const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  };
  const noise = (freq, q, dur, vol, when = 0, type = 'bandpass', bus = master) => {
    const t = ac.currentTime + when, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5, dur + 0.02);
  };

  // name: [minimum gap in seconds, player]
  const SFX = {
    peg: [0.09, () => tone('triangle', 520, 260, 0.05, 0.05)],
    zap: [0.12, () => { noise(3800, 2, 0.09, 0.12); tone('sawtooth', 1500, 300, 0.07, 0.05); }],
    bubble: [0.1, () => tone('sine', 300, 760, 0.1, 0.12)],
    burst: [0.06, () => { tone('sine', 900, 240, 0.09, 0.13); noise(1800, 1, 0.07, 0.08); }],
    lance: [0.1, () => { tone('square', 900, 140, 0.1, 0.06); noise(5200, 1, 0.06, 0.08); }],
    beam: [0.14, () => tone('sawtooth', 190, 170, 0.15, 0.035)],
    scatter: [0.12, () => { noise(2200, 1, 0.08, 0.13); tone('triangle', 300, 120, 0.08, 0.1); }],
    sock: [0.12, () => tone('triangle', 240, 560, 0.12, 0.09)],
    ripple: [0.12, () => tone('sine', 620, 210, 0.2, 0.12)],
    hit: [0.05, () => noise(900, 1.5, 0.04, 0.09)],
    pop: [0.04, () => { tone('triangle', 420 + Math.random() * 160, 110, 0.14, 0.22); noise(700, 0.8, 0.1, 0.16); }],
    boom: [0.1, () => { tone('sine', 170, 34, 0.55, 0.5); noise(320, 0.6, 0.45, 0.45, 0, 'lowpass'); }],
    enemy: [0.08, () => tone('square', 240, 170, 0.06, 0.035)],
    warn: [0.2, () => { tone('square', 660, 660, 0.07, 0.07); tone('square', 660, 660, 0.07, 0.07, 0.13); }],
    steam: [0.15, () => noise(2600, 0.5, 0.7, 0.2)],
    punch: [0.1, () => { tone('sawtooth', 130, 420, 0.22, 0.1); noise(600, 0.8, 0.2, 0.14); }],
    hurt: [0.2, () => { tone('sawtooth', 320, 60, 0.35, 0.26); noise(500, 0.7, 0.25, 0.3); }],
    dash: [0.1, () => { noise(1500, 0.8, 0.16, 0.2); tone('sine', 260, 720, 0.13, 0.1); }],
    pick: [0.03, () => tone('sine', 880 + Math.random() * 220, 1500, 0.07, 0.08)],
    heal: [0.1, () => [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.16, 0.16, i * 0.07))],
    sew: [0.1, () => [392, 523, 659, 1046].forEach((f, i) => tone('triangle', f, f, 0.2, 0.18, i * 0.055))],
    ready: [0.3, () => [784, 1175].forEach((f, i) => tone('sine', f, f, 0.2, 0.15, i * 0.09))],
    rinse: [0.3, () => { noise(700, 0.4, 0.9, 0.5); tone('sine', 120, 900, 0.7, 0.25); }],
    fail: [0.3, () => tone('triangle', 330, 165, 0.4, 0.15)],
    win: [1, () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone('triangle', f, f, 0.3, 0.2, i * 0.12))],
    ui: [0.03, () => tone('triangle', 440, 620, 0.05, 0.1)],
  };
  TD.sfx = (name) => {
    if (!ac || TD.save.muted) return;
    if (!Object.keys(SFX).includes(name)) return;
    const [gap, play] = SFX[name];
    if (ac.currentTime - (last[name] || -9) < gap) return;
    last[name] = ac.currentTime;
    play();
  };

  // Music: a washing-machine groove. Layers join as intensity rises from 0 to 2.
  const BASS = [0, null, 0, 12, null, 0, 10, null, 3, null, 3, 15, null, 5, 7, null];
  const LEAD = [24, 27, null, 31, null, 34, 31, null, 27, null, 29, 31, null, 27, 24, null];
  const ROOTS = [0, 0, -4, -2];
  const hz = (n) => 55 * Math.pow(2, n / 12);
  let step = 0, nextT = 0;
  A.tick = () => {
    if (!ac || !A.playing || TD.save.muted) { nextT = 0; return; }
    if (!nextT || nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.05;
    const len = 60 / (108 + A.intensity * 9) / 4;
    while (nextT < ac.currentTime + 0.12) {
      const s = step % 16, root = ROOTS[((step / 32) | 0) % 4], w = nextT - ac.currentTime;
      if (BASS[s] !== null) tone('triangle', hz(BASS[s] + root), hz(BASS[s] + root), 0.17, 0.5, w, musicBus);
      if (s % 8 === 0) tone('sine', 130, 42, 0.16, 0.8, w, musicBus);
      if (s % 8 === 4) noise(1700, 0.7, 0.1, 0.32, w, 'bandpass', musicBus);
      if (s % 2 === 0) noise(7500, 1, 0.03, 0.13, w, 'highpass', musicBus);
      if (A.intensity >= 1 && LEAD[(s + ((step / 16) | 0) * 3) % 16] !== null) {
        const f = hz(LEAD[(s + ((step / 16) | 0) * 3) % 16] + root);
        tone('square', f, f, 0.1, 0.09, w, musicBus);
      }
      if (A.intensity >= 2 && s % 4 === 2) tone('sawtooth', hz(12 + root), hz(12 + root), 0.1, 0.17, w, musicBus);
      nextT += len; step++;
    }
  };
})();
