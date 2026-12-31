// Shared namespace, constants and maths. Loaded first.
window.TD = {};
(() => {
  TD.W = 1280;            // logical canvas size
  TD.H = 720;
  TD.FLOOR = 656;         // the arena ends here; the HUD strip is below
  TD.TAU = Math.PI * 2;

  TD.COL = {
    bgTop: '#0f2531', bgBottom: '#1a3d4a', star: '#47707c', weave: 'rgba(255,255,255,.022)',
    ink: '#0b1a22', label: '#f4ecd8', labelInk: '#22313a',
    danger: '#ff3f34', warn: '#ffb01f', pickup: '#5ff0ad',
    players: ['#74dcff', '#cdb0ff', '#f1f6f8', '#7f9fff'],
    knit: '#a4567c', metal: '#8d9bb0', fluff: '#cbbba2', cream: '#f0e2c6',
  };

  TD.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  TD.lerp = (a, b, t) => a + (b - a) * t;
  TD.rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  TD.pick = (arr) => arr[(Math.random() * arr.length) | 0];
  TD.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  TD.angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  TD.shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  // Remove dead items in place.
  TD.sweep = (arr) => {
    let n = 0;
    for (const o of arr) if (!o.dead) arr[n++] = o;
    arr.length = n;
  };
  // Distance from a point to a segment, for beams and lanes.
  TD.segDist = (p, x1, y1, x2, y2) => {
    const dx = x2 - x1, dy = y2 - y1;
    const t = TD.clamp(((p.x - x1) * dx + (p.y - y1) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(p.x - x1 - dx * t, p.y - y1 - dy * t);
  };

  // Saved data is a convenience only; the game runs without it.
  const KEY = 'tumble-dark-v1';
  TD.save = { cleared: false, best: {}, muted: false, speed: 100, drag: false };          // speed: the player's own setting, in percent
  try { Object.assign(TD.save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* unavailable */ }
  TD.speed = () => TD.clamp(+TD.save.speed || 100, 70, 200) / 100;
  TD.dragMode = () => TD.save.drag === true;       // touch control: false is the joystick, true is dragging
  TD.persist = () => { try { localStorage.setItem(KEY, JSON.stringify(TD.save)); } catch (e) { /* unavailable */ } };
})();
