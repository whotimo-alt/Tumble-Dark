// Keyboard, mouse, touch and gamepads, reduced to one intent per player:
// { mx, my, target, dash, rinse }. Game code never sees raw keys.
(() => {
  const down = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, active: false, dash: false, rinse: false };
  const touch = { id: null, x: 0, y: 0, dx: 0, dy: 0, dash: false, rinse: false };
  let padPrev = [];

  const SCHEMES = {
    solo: {
      left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
      dash: ['ShiftLeft', 'ShiftRight', 'Space'], rinse: ['KeyE', 'Enter'],
    },
    p1: { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], dash: ['ShiftLeft', 'Space'], rinse: ['KeyE'] },
    p2: { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], dash: ['ShiftRight', 'Slash'], rinse: ['Enter', 'NumpadEnter'] },
  };
  const GAME_KEYS = new Set([...Object.values(SCHEMES.solo).flat(), 'Slash', 'NumpadEnter']);

  const I = TD.input = { onKey: null, canvas: null, playing: false };

  I.init = (canvas, host) => {   // host: the element that catches pointers, so touch can start outside the canvas
    I.canvas = canvas;
    const toGame = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * TD.W, y: (e.clientY - r.top) / r.height * TD.H };
    };
    addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;                       // typing a room code
      if (I.playing && GAME_KEYS.has(e.code)) { e.preventDefault(); mouse.active = false; }
      if (!e.repeat) { down.add(e.code); pressed.add(e.code); if (I.onKey) I.onKey(e.code); }
    });
    addEventListener('keyup', (e) => down.delete(e.code));
    addEventListener('blur', () => { down.clear(); touch.id = null; });
    host.addEventListener('contextmenu', (e) => e.preventDefault());
    host.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      const p = toGame(e);
      if (e.pointerType === 'mouse') {
        Object.assign(mouse, p);
        if (mouse.active) { if (e.button === 2) mouse.dash = true; else mouse.rinse = true; }
        mouse.active = true;
        return;
      }
      if (touch.id === null) Object.assign(touch, { id: e.pointerId, x: p.x, y: p.y });
      else touch.dash = true;
    });
    addEventListener('pointermove', (e) => {
      const p = toGame(e);
      if (e.pointerType === 'mouse') {
        if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) mouse.active = true;
        mouse.x = p.x; mouse.y = p.y;
      } else if (e.pointerId === touch.id) {
        touch.dx += p.x - touch.x; touch.dy += p.y - touch.y;
        touch.x = p.x; touch.y = p.y;
      }
    });
    const end = (e) => { if (e.pointerId === touch.id) touch.id = null; };
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  };
  I.touchRinse = () => { touch.rinse = true; };

  const any = (set, keys) => keys.some((k) => set.has(k));

  const readPad = (pad) => {
    if (!pad) return null;
    const b = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed);
    const prev = padPrev[pad.index] || {};
    const now = { dash: b(0) || b(5), rinse: b(1) || b(2), start: b(9) };
    padPrev[pad.index] = now;
    let mx = pad.axes[0] || 0, my = pad.axes[1] || 0;
    if (Math.hypot(mx, my) < 0.2) { mx = 0; my = 0; }
    if (b(14)) mx = -1; if (b(15)) mx = 1; if (b(12)) my = -1; if (b(13)) my = 1;
    if (now.start && !prev.start && I.onKey) I.onKey('KeyP');
    return { mx, my, dash: now.dash && !prev.dash, rinse: now.rinse && !prev.rinse };
  };

  // Call exactly once per simulation step.
  I.read = (coop) => {
    const pads = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((p) => p && p.connected).map(readPad);
    // One pad in co-op goes to player 2, so player 1 keeps the keyboard to themself.
    const padFor = coop ? (pads.length > 1 ? [pads[0], pads[1]] : [null, pads[0]]) : [pads[0]];
    const out = (coop ? ['p1', 'p2'] : ['solo']).map((name, i) => {
      const s = SCHEMES[name];
      const it = {
        mx: any(down, s.right) - any(down, s.left),
        my: any(down, s.down) - any(down, s.up),
        dash: any(pressed, s.dash), rinse: any(pressed, s.rinse), target: null, drag: null,
      };
      const pad = padFor[i];
      if (pad) {
        if (pad.mx || pad.my) { it.mx = pad.mx; it.my = pad.my; mouse.active = false; }
        it.dash = it.dash || pad.dash; it.rinse = it.rinse || pad.rinse;
      }
      if (i === 0) {
        if (!coop && mouse.active && !it.mx && !it.my) it.target = { x: mouse.x, y: mouse.y };
        if (!coop) { it.dash = it.dash || mouse.dash; it.rinse = it.rinse || mouse.rinse; }
        if (touch.dx || touch.dy) it.drag = { x: touch.dx * 1.6 * TD.speed(), y: touch.dy * 1.6 * TD.speed() };
        it.dash = it.dash || touch.dash; it.rinse = it.rinse || touch.rinse;
      }
      return it;
    });
    I.flush();
    return out;
  };
  I.flush = () => {
    pressed.clear();
    mouse.dash = mouse.rinse = touch.dash = touch.rinse = false;
    touch.dx = touch.dy = 0;
  };
  I.reset = () => { I.flush(); mouse.active = false; };
})();
