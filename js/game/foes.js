// The flock. Each entry: stats, init, update, draw. What a chicken wears is what it does.
// To add one: add an entry to TD.FOES and use its key in a stage file.
(() => {
  const C = TD.COL, S = TD.spr, TAU = TD.TAU;
  const FOES = TD.FOES = {};

  TD.spawn = (g, type, props = {}) => {
    const def = FOES[type];
    const f = { type, def, x: 640, y: -60, r: def.r, t: 0, flash: 0, soak: 0, stiff: 0, rod: 0, ph: TD.rand(TAU), ...props };
    f.id = g.ids = (g.ids || 0) + 1;
    f.hp = f.maxHp = def.hp * (1 + (TD.crew(g) - 1) * (def.boss ? 0.8 : 0.35));
    if (def.init) def.init(f, g);
    g.foes.push(f);
    return f;
  };
  // Players in the run. Each extra one brings tougher bosses, tougher chickens and more of them.
  TD.crew = (g) => Math.max(1, g.players.filter((p) => !p.gone).length);
  TD.crowd = (events, crew) => {
    if (crew < 2) return events;
    const out = events.slice(); let due = 0;
    for (const e of events) {
      if (!e.foe || TD.FOES[e.foe].boss || e.foe === 'pillow') continue;
      due += 0.25 * (crew - 1);
      if (due < 1) continue;
      due -= 1;
      const extra = { ...e, t: e.t + 1.1 };
      if (e.dir) extra.dir = -e.dir;
      if (e.x !== undefined) extra.x = TD.W - e.x;
      if (e.R) { extra.t = e.t; extra.R = e.R + 52; extra.i = (e.i || 0) + 2; }     // snaps form an outer ring
      out.push(extra);
    }
    return out;
  };
  TD.fire = (g, x, y, a, speed, r = 7) => {
    if (g.bullets.length > 62 + 13 * TD.crew(g)) return;                 // more friends must not mean an unreadable screen
    const v = speed * g.mode.bullet;
    g.bullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r });
  };
  // Rectangular danger zone: amber while arming, then live. Dies with its owner.
  TD.zone = (g, z) => { const o = { t: 0, live: false, hot: 0, ...z }; g.zones.push(o); TD.sfx('warn'); return o; };

  TD.updateFoes = (g, dt) => {
    for (const f of g.foes) {
      if (f.dead) continue;
      f.flash -= dt; f.soak -= dt;
      if (f.stiff > 0) { f.stiff -= dt; continue; }
      const k = dt * (f.soak > 0 && !f.def.boss ? 0.6 : 1) * (f.def.boss ? 1 + (g.mode.haste - 1) * 0.4 : g.mode.haste);
      f.t += k;
      f.def.update(f, g, k);
    }
    TD.sweep(g.foes);
  };
  TD.updateBullets = (g, dt) => {
    for (const b of g.bullets) {
      if (b.dead) continue;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < -20 || b.x > TD.W + 20 || b.y < -40 || b.y > TD.FLOOR + 14) b.dead = true;
      const sh = TD.sheetAt(g, b.x, b.y);
      if (sh) { b.dead = true; sh.hit = 0.1; }
    }
    TD.sweep(g.bullets);
    for (const z of g.zones) {
      z.t += dt;
      if (z.owner && z.owner.dead) z.dead = true;
      if (!z.live && z.t >= z.warn) { if (z.hot > 0) { z.live = true; TD.sfx('steam'); } else z.dead = true; }
      if (z.live && z.t >= z.warn + z.hot) z.dead = true;
    }
    TD.sweep(g.zones);
  };
  TD.drawFoes = (c, g) => {
    for (const f of g.foes) {
      c.save(); c.translate(f.x, f.y);
      if (f.stiff <= 0 && !f.def.boss) c.rotate(Math.sin(f.t * 5 + f.ph) * 0.06);
      f.def.draw(c, f, g); if (!f.def.boss) S.flash(c, f); S.status(c, f); c.restore();
    }
  };
  // Eyes follow the nearest player.
  TD.lookAt = (g, f) => { const a = TD.angle(f, TD.targetFor(g, f)); return [Math.cos(a), Math.sin(a)]; };
  const enter = (f, x, y, dur) => { const k = TD.clamp(f.t / dur, 0, 1), e = k * k * (3 - 2 * k); f.x = TD.lerp(f.x0, x, e); f.y = TD.lerp(f.y0, y, e); };

  // ---- Knit ---------------------------------------------------------------
  // Sock Hen: struts in a conga line, opens its beak, spits one aimed shot.
  FOES.sock = {
    name: 'Sock Hen', hp: 6, r: 21, mat: 'knit', score: 100,
    init: (f, g) => { f.dir = f.dir || 1; f.x0 = 640 - f.dir * 760; f.y0 = 90; f.x = f.x0; f.y = f.y0; f.cd = 1.6 + TD.rand(2.6); f.open = 0; if (f.special) f.maxHp = f.hp = f.hp * 2.5; if (f.spat) { f.t = 9; } },
    update: (f, g, dt) => {
      if (f.spat) {                                    // thrown out of the boss: an arc, then a fall
        f.vy += 150 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
        if (f.x < 30 || f.x > TD.W - 30) f.vx *= -1;
        if (f.y > TD.FLOOR + 40) { f.dead = true; }
        return;
      }
      const u = f.t * 0.75;
      const [x, y] = f.path === 'zig'
        ? [640 - f.dir * 570 * Math.cos(f.t * 0.95), 110 + 130 * (1 - Math.cos(f.t * 0.23))]
        : [640 - f.dir * 560 * Math.cos(u), 195 + 105 * Math.sin(2 * u)];
      enter(f, x, y, 1.1);
      f.cd -= dt;
      if (f.cd < 0.5) f.open = 1 - f.cd / 0.5;
      if (f.cd <= 0) {
        f.cd = TD.rand(2.8, 4.8); f.open = 0;
        if (g.players.length) { TD.fire(g, f.x, f.y + 8, TD.angle(f, TD.targetFor(g, f)), 235); TD.sfx('enemy'); }
      }
    },
    draw: (c, f, g) => {
      if (f.special) { c.strokeStyle = C.pickup; c.lineWidth = 3; c.setLineDash([7, 5]); c.lineDashOffset = -g.t * 30; c.beginPath(); c.arc(0, 0, 31, 0, TAU); c.stroke(); c.setLineDash([]); }
      S.chicken(c, {
        s: 0.95, body: '#efe4d2', wing: '#d9c6b4', flap: Math.sin(f.t * 11), step: f.t * 9, open: f.open, look: TD.lookAt(g, f), comb: false,
        clothes: (k) => {                              // a sock for a hat, one for a jumper
          const col = f.special ? '#4d8f7b' : C.knit;
          S.felt(k, (q) => { q.moveTo(-14, 4); q.quadraticCurveTo(0, 10, 14, 4); q.quadraticCurveTo(19, 17, 0, 17); q.quadraticCurveTo(-19, 17, -14, 4); }, col, null);
          S.felt(k, (q) => { q.moveTo(-10, -14); q.lineTo(10, -14); q.lineTo(10, -25); q.quadraticCurveTo(11, -31, 19, -29); q.quadraticCurveTo(26, -35, 18, -39); q.quadraticCurveTo(-9, -43, -10, -24); q.closePath(); }, col, null);
          k.fillStyle = C.cream; k.fillRect(-11, -18, 22, 5); k.fillRect(-9, -28, 17, 3); k.fillRect(-13, 9, 26, 3);
        },
      });
    },
  };

  // Mitten Rooster: tracks you, marks a lane, punches straight down it.
  FOES.mitten = {
    name: 'Mitten Rooster', hp: 16, r: 25, mat: 'knit', score: 250,
    init: (f) => { f.y = -50; f.vx = 0; f.st = 'hover'; f.cd = 1.8 + TD.rand(0.8); },
    update: (f, g, dt) => {
      const tg = TD.targetFor(g, f); f.cd -= dt;
      if (f.st === 'hover') {
        f.y = TD.lerp(f.y, 100 + Math.sin(f.t * 3) * 10, 1 - Math.exp(-dt * 3));
        f.vx = TD.clamp(f.vx + TD.clamp(tg.x - f.x, -1, 1) * 620 * dt, -270, 270); f.vx *= 1 - 1.6 * dt; f.x = TD.clamp(f.x + f.vx * dt, 40, TD.W - 40);
        if (f.cd <= 0) { f.st = 'aim'; f.cd = 0.7; TD.zone(g, { x: f.x - 34, y: f.y + 20, w: 68, h: TD.FLOOR - f.y - 20, warn: 0.7 / g.mode.haste, owner: f }); }
      } else if (f.st === 'aim') {
        f.y -= 26 * dt; if (f.cd <= 0) { f.st = 'punch'; TD.sfx('punch'); }
      } else {
        f.y += 1080 * dt;
        if (f.y > TD.FLOOR + 60) { f.y = -70; f.vx = 0; f.st = 'hover'; f.cd = TD.rand(2, 3.2); }
      }
    },
    draw: (c, f, g) => {
      const aim = f.st === 'aim', punch = f.st === 'punch';
      if (aim) c.translate(TD.rand(-2, 2), 0);
      S.chicken(c, { s: 1.12, body: '#e3cdbb', wing: '#8a6a63', flap: punch ? -1.2 : 0.2, step: f.t * 6, look: TD.lookAt(g, f), mood: 'angry', open: aim ? 0.6 : 0 });
      for (const q of [-1, 1]) {
        const x = q * (punch ? 11 : 28), y = punch ? 32 : aim ? -14 : 10 + Math.sin(f.t * 8 + q) * 4;
        S.felt(c, (k) => { k.roundRect(x - 11, y - 14, 22, 27, 11); k.ellipse(x - q * 11, y, 5, 8, 0, 0, TAU); }, C.knit, null);
        c.fillStyle = C.cream; c.fillRect(x - 11, y - 14, 22, 5);
      }
    },
  };

  // ---- Metal --------------------------------------------------------------
  // Button Pullet: hides behind a snap button, orbits with friends, fires a rotating plus.
  FOES.snap = {
    name: 'Button Pullet', hp: 10, r: 22, mat: 'metal', score: 150,
    init: (f) => { f.cd = 2.4 + (f.i || 0) * 0.65; f.y = -200; },
    update: (f, g, dt) => {
      const a = f.a0 + f.t * 0.95, k = 1 - Math.exp(-f.t * 1.8);
      const cx = f.cx + f.sway * Math.sin(f.t * 0.5);
      f.x = cx + Math.cos(a) * f.R; f.y = TD.lerp(-140, f.cy, k) + Math.sin(a) * f.R;
      f.spin = f.t * 0.8; f.cd -= dt;
      if (f.cd <= 0) { f.cd = 3.9; for (let i = 0; i < 4; i++) TD.fire(g, f.x, f.y, f.spin + i * TAU / 4, 175); TD.sfx('enemy'); }
    },
    draw: (c, f, g) => {
      S.chicken(c, { s: 0.9, body: '#cfd3da', wing: '#a9b2c1', flap: Math.sin(f.t * 8) * 0.6, look: TD.lookAt(g, f), legs: false });
      const hot = f.cd < 0.6;
      c.save(); c.translate(0, 13); c.rotate(f.spin);
      S.felt(c, S.circle(14), C.metal, 'rgba(255,255,255,.55)', 0.8);
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4; c.fillStyle = hot ? C.warn : '#3a4354'; c.beginPath(); c.arc(Math.cos(a) * 6, Math.sin(a) * 6, hot ? 3.8 : 2.8, 0, TAU); c.fill(); }
      c.restore();
    },
  };

  // Press Hen: broods on a hot iron, parks above you, vents a column of steam.
  FOES.iron = {
    name: 'Press Hen', hp: 40, r: 34, mat: 'metal', score: 500, thread: 2,
    init: (f) => { f.y = -60; f.st = 'move'; f.cd = 1.4; f.tx = f.x; },
    update: (f, g, dt) => {
      f.cd -= dt; f.y = TD.lerp(f.y, 105, 1 - Math.exp(-dt * 2.5));
      if (f.st === 'move') {
        f.x += TD.clamp(f.tx - f.x, -210 * dt, 210 * dt);
        if (f.cd <= 0 && g.foes.some((o) => o !== f && o.type === 'iron' && !o.dead && o.st === 'press')) f.cd = 0.5;   // take turns, so there is always an opening
        else if (f.cd <= 0) { f.st = 'press'; f.cd = 2.3; TD.zone(g, { x: f.x - 58, y: f.y + 30, w: 116, h: TD.FLOOR - f.y - 30, warn: 1.0 / g.mode.haste, hot: 0.95, kind: 'steam', owner: f }); }
      } else if (f.cd <= 0) {
        f.st = 'move'; f.n = (f.n || 0) + 1; f.cd = f.n % 3 ? 2 : 4.5;       // every third press it has to reheat
        let tx = TD.clamp(TD.targetFor(g, f).x + TD.rand(-70, 70), 80, TD.W - 80);
        for (const o of g.foes) if (o !== f && o.type === 'iron' && Math.abs(o.tx - tx) < 190) tx = o.tx + (tx < o.tx ? -200 : 200);   // never stack lanes
        f.tx = TD.clamp(tx, 80, TD.W - 80);
      }
    },
    draw: (c, f, g) => {
      const press = f.st === 'press';
      if (press) c.translate(TD.rand(-1.5, 1.5), 0);
      c.save(); c.translate(0, -16); S.chicken(c, { s: 1.15, body: '#c3c9d3', wing: '#8793a8', flap: press ? 0.9 : 0.1, look: TD.lookAt(g, f), legs: false, mood: press ? 'angry' : 'open' }); c.restore();
      S.felt(c, (k) => { k.moveTo(-37, 2); k.lineTo(37, 2); k.quadraticCurveTo(36, 24, 0, 38); k.quadraticCurveTo(-36, 24, -37, 2); }, C.metal, 'rgba(255,255,255,.55)', 0.85);
      for (const [x, y] of [[-17, 13], [0, 13], [17, 13], [-8, 23], [8, 23]]) { c.fillStyle = press ? C.warn : '#3a4354'; c.beginPath(); c.arc(x, y, 3.2, 0, TAU); c.fill(); }
    },
  };

  // ---- Fluff --------------------------------------------------------------
  // Lint Chick: drifts, homes gently, bursts into three smaller chicks.
  FOES.lint = {
    name: 'Lint Chick', hp: 7, r: 20, mat: 'fluff', score: 100,
    init: (f) => { f.vx = f.vx || 0; f.vy = f.vy || 70; if (f.bit) { f.r = 11; f.hp = f.maxHp = f.hp * 0.3; } },
    update: (f, g, dt) => {
      const tg = f.basket && g.objective ? g.objective : TD.targetFor(g, f);
      const a = TD.angle(f, tg), v = f.bit ? 125 : f.basket ? 95 : 78, k = 1 - Math.exp(-dt * (f.bit ? 1.6 : 1.1));
      const near = f.y > tg.y - 30 && !f.basket;                       // once past you, just keep falling
      f.vx += ((near ? 0 : Math.cos(a) * v) + Math.sin(f.t * 2.2 + f.ph) * 45 - f.vx) * k;
      f.vy += ((near ? v : Math.max(0.35, Math.sin(a)) * v) - f.vy) * k;
      f.x = TD.clamp(f.x + (f.vx + (g.wind ? g.wind.force * 0.7 : 0)) * dt, 14, TD.W - 14); f.y += f.vy * dt;
      if (f.y > TD.FLOOR + 30) { if (f.bit) { f.dead = true; } else f.y = -30; }
    },
    onDeath: (f, g) => {
      if (f.bit) return;
      for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 1.2; TD.spawn(g, 'lint', { bit: true, basket: f.basket, x: f.x, y: f.y, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190 }); }
    },
    draw: (c, f, g) => {
      const r = f.r;
      S.felt(c, (k) => { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, q = r * (i % 2 ? 1.12 : 0.88) * (1 + Math.sin(f.t * 6 + i * 2) * 0.05); k.lineTo(Math.cos(a) * q, Math.sin(a) * q); } k.closePath(); }, f.bit ? '#dccfb4' : C.fluff, f.bit ? null : 'rgba(90,70,50,.4)', 0.72);
      c.strokeStyle = '#8f7c60'; c.lineWidth = 2; c.beginPath(); c.moveTo(-3, -r); c.lineTo(-6, -r - 8); c.moveTo(0, -r); c.lineTo(1, -r - 10); c.moveTo(3, -r); c.lineTo(8, -r - 7); c.stroke();
      S.eyes(c, 0, -r * 0.18, r * 0.27, TD.lookAt(g, f));
      c.fillStyle = '#d8a650'; c.beginPath(); c.moveTo(-r * 0.24, r * 0.14); c.lineTo(r * 0.24, r * 0.14); c.lineTo(0, r * 0.5); c.fill();
    },
  };

  // Pillow Hen: fast asleep, soaks up shots for the rest, sighs out a ring.
  FOES.pillow = {
    name: 'Pillow Hen', hp: 74, r: 54, mat: 'fluff', padded: true, score: 600, thread: 3,
    init: (f) => { f.hx = f.x; f.hy = f.y; f.y = -80; f.cd = 3.4; },
    update: (f, g, dt) => {
      f.y = TD.lerp(f.y, f.hy + Math.sin(f.t) * 8, 1 - Math.exp(-dt * 2)); f.x = f.hx + Math.sin(f.t * 0.45) * 130;
      f.cd -= dt;
      if (f.cd <= 0) { f.cd = 3.7; const o = TD.rand(TAU); for (let i = 0; i < 11; i++) TD.fire(g, f.x, f.y, o + i / 11 * TAU, 135); TD.sfx('enemy'); TD.fx.ring(g, f.x, f.y, 80, '#fff', 0.3); }
    },
    draw: (c, f) => {
      const puff = f.cd < 0.7 ? 1 + (0.7 - f.cd) * 0.24 : 1 + Math.sin(f.t * 1.8) * 0.02;
      c.scale(puff, puff);
      const w = 56, h = 44;
      S.felt(c, (k) => { k.moveTo(-w, -h + 8); k.quadraticCurveTo(0, -h + 15, w, -h + 8); k.quadraticCurveTo(w - 9, 4, w, h); k.quadraticCurveTo(0, h - 9, -w, h); k.quadraticCurveTo(-w + 9, 4, -w, -h + 8); }, '#8d7f9b', 'rgba(255,255,255,.55)', 0.88);
      c.save(); c.translate(0, -6);
      S.chicken(c, { s: 1.75, body: '#e2d5bd', wing: C.fluff, flap: -0.5, mood: 'sleep', legs: false, tail: false, open: f.cd < 0.7 ? 1 : 0 }); c.restore();
      if (f.cd < 0.7) { c.strokeStyle = C.warn; c.lineWidth = 4; c.setLineDash([8, 6]); c.beginPath(); c.arc(0, 0, 63, 0, TAU); c.stroke(); c.setLineDash([]); }
      else { c.fillStyle = '#fff'; c.font = `700 17px ${TD.FONT}`; c.textAlign = 'left'; c.fillText('z', 28 + Math.sin(f.t) * 3, -42); c.fillText('Z', 40 + Math.sin(f.t + 1) * 3, -56); }
    },
  };
})();
