// Load 1: Cold Wash. A stage is a list of steps: fittings and waves.
// A wave is a list of timed events: { t, foe, ...props } | { t, hazard, ... } | { t, objective }.
(() => {
  const line = (t, n, gap, foe, props = {}) =>
    Array.from({ length: n }, (_, i) => ({ t: t + i * gap, foe, ...props, i }));
  const ring = (t, n, props) =>
    Array.from({ length: n }, (_, i) => ({ t, foe: 'snap', a0: i / n * TD.TAU, i, ...props }));
  const lint = (t, n, gap, x0 = 160, x1 = 1120) =>
    Array.from({ length: n }, (_, i) => ({ t: t + i * gap, foe: 'lint', x: TD.lerp(x0, x1, (i * 0.618) % 1), y: -40 }));

  TD.STAGES = [{
    name: 'Cold Wash',
    steps: [
      { type: 'fit', first: true },
      { type: 'wave', name: 'Sock hop', music: 0, events: [
        ...line(0.4, 8, 0.3, 'sock', { path: 'conga', dir: 1 }),
        ...line(6, 8, 0.3, 'sock', { path: 'conga', dir: -1 }),
        ...line(12, 6, 0.35, 'sock', { path: 'zig', dir: 1 }),
      ] },
      { type: 'wave', name: 'Button up', music: 0, events: [
        ...ring(0.4, 5, { cx: 380, cy: 210, R: 85, sway: 120 }),
        ...ring(3.5, 5, { cx: 900, cy: 210, R: 85, sway: -120 }),
        { t: 7, objective: 'pair' },
        ...lint(9, 5, 0.9),
      ] },
      { type: 'fit' },
      { type: 'wave', name: 'Lint chicks', music: 1, events: [
        { t: 0.2, hazard: 'clothesline', n: 3 },
        ...lint(0.8, 8, 0.8),
        ...line(3, 7, 0.32, 'sock', { path: 'zig', dir: -1 }),
        ...ring(9, 4, { cx: 640, cy: 190, R: 75, sway: 260 }),
        ...lint(11, 5, 0.8),
      ] },
      { type: 'wave', name: 'Press hens', music: 1, events: [
        { t: 0.4, foe: 'iron', x: 320 },
        { t: 3, foe: 'mitten', x: 900 },
        { t: 5.5, foe: 'iron', x: 960 },
        { t: 7, foe: 'mitten', x: 200 }, { t: 8, foe: 'mitten', x: 1080 },
        ...line(11, 7, 0.3, 'sock', { path: 'conga', dir: 1 }),
      ] },
      { type: 'fit' },
      { type: 'wave', name: 'Old Zip', boss: true, music: 2, events: [{ t: 0.6, foe: 'zip' }] },
      { type: 'fit' },
      { type: 'wave', name: 'Pillow fort, do not wake', music: 1, events: [
        { t: 0.4, foe: 'pillow', x: 440, y: 270 }, { t: 0.4, foe: 'pillow', x: 840, y: 270 },
        ...ring(1.5, 5, { cx: 640, cy: 140, R: 70, sway: 200 }),
        { t: 4, objective: 'basket' },
        ...lint(6, 4, 1.2),
        ...line(11, 6, 0.32, 'sock', { path: 'conga', dir: -1 }),
      ] },
      { type: 'wave', name: 'Draughty', music: 1, events: [
        { t: 0.6, hazard: 'draught', dir: 1, dur: 7 },
        ...lint(1, 7, 0.8),
        { t: 3, foe: 'mitten', x: 300 }, { t: 4, foe: 'mitten', x: 980 },
        { t: 9.5, hazard: 'draught', dir: -1, dur: 7 },
        ...line(9, 8, 0.3, 'sock', { path: 'zig', dir: 1 }),
        { t: 12, foe: 'mitten', x: 640 },
      ] },
      { type: 'fit' },
      { type: 'wave', name: 'Pecking order', music: 2, events: [
        { t: 0.4, foe: 'pillow', x: 640, y: 260 },
        { t: 1.4, foe: 'iron', x: 240 }, { t: 3, foe: 'iron', x: 1040 },
        ...ring(4, 6, { cx: 640, cy: 180, R: 130, sway: 120 }),
        { t: 8, objective: 'pair' },
        ...lint(10, 6, 0.7),
        { t: 14, foe: 'mitten', x: 200 }, { t: 14.6, foe: 'mitten', x: 1080 },
        ...line(16, 8, 0.28, 'sock', { path: 'conga', dir: 1 }),
      ] },
      { type: 'fit' },
      { type: 'wave', name: 'The Grand Tumbler', boss: true, music: 2, events: [{ t: 0.8, foe: 'tumbler' }] },
    ],
  }];
})();
