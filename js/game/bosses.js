// Old Zip (mini-boss) and The Grand Tumbler (boss). Same interface as foes, plus multi-part bodies.
(() => {
  const C = TD.COL, S = TD.spr, TAU = TD.TAU;

  // ---- Old Zip: a rooster with a very long zipper for a neck ---------------
  const SEG = 13, GAP = 7, STEP = 5;                   // segments, trail points apart, pixels per trail point
  TD.FOES.zip = {
    name: 'Old Zip', hp: 480, r: 34, mat: 'metal', boss: true, score: 5000, thread: 10, bits: C.metal,
    init: (f) => { f.x = -80; f.y = 160; f.trail = Array.from({ length: SEG * GAP + 1 }, () => ({ x: f.x, y: f.y })); f.st = 'weave'; f.cd = 6.5; f.curtain = 2.6; f.odd = 0; f.face = 0; f.pt = 0; f.parts = []; },
    update: (f, g, dt) => {
      const px = f.x, py = f.y; f.cd -= dt;
      const go = (x, y, v) => { const d = Math.hypot(x - f.x, y - f.y), m = Math.min(d, v * dt); if (d > 0.01) { f.x += (x - f.x) / d * m; f.y += (y - f.y) / d * m; } return d <= v * dt + 1; };
      if (f.st === 'weave') {
        f.pt += dt; go(640 + 500 * Math.sin(f.pt * 0.8), 225 + 125 * Math.sin(f.pt * 1.7), 470);
        f.curtain -= dt;
        if (f.curtain <= 0) {
          f.curtain = 2.7; f.odd ^= 1;
          for (let i = f.odd; i < SEG; i += 2) {
            const a = f.trail[(i + 1) * GAP], b = f.trail[i * GAP], n = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
            if (a.x > 0 && a.x < TD.W) { TD.fire(g, a.x, a.y, n, 165); TD.fire(g, a.x, a.y, n + Math.PI, 165); }
          }
          TD.sfx('enemy');
        }
        if (f.cd <= 0) { f.st = 'leave'; f.side = f.x < 640 ? -1 : 1; f.warned = false; }
      } else if (f.st === 'leave') {
        if (go(640 + f.side * 860, f.y, 620)) {
          f.st = 'aim'; f.cd = 1.15; f.y = TD.clamp(TD.targetFor(g, f).y, 330, TD.FLOOR - 60);
          for (const p of f.trail) { p.x = f.x; p.y = f.y; }
          TD.zone(g, { x: 0, y: f.y - 44, w: TD.W, h: 88, warn: 1.15 / (1 + (g.mode.haste - 1) * 0.4), owner: f, side: f.side });
          f.pushed = true;
        }
      } else if (f.st === 'aim') { if (f.cd <= 0) { f.st = 'rail'; TD.sfx('punch'); } }
      else if (go(640 - f.side * 1100, f.y, 1250)) {
        f.runs = (f.runs || 0) + 1;
        if (f.hp < f.maxHp * 0.5 && f.runs % 2) { f.side *= -1; f.st = 'leave'; }     // hurt Zip rips back again
        else { f.st = 'weave'; f.cd = 6.5; f.curtain = 1.8; f.pt = f.x < 640 ? -Math.PI / 1.6 : Math.PI / 1.6; }
      }
      // Lay trail points at even spacing so the neck keeps its shape at any speed.
      if (f.pushed) f.pushed = false;
      else {
        const d = Math.hypot(f.x - px, f.y - py); f.acc = (f.acc || 0) + d;
        while (f.acc >= STEP) { f.acc -= STEP; const k = 1 - f.acc / (d || 1); f.trail.unshift({ x: TD.lerp(px, f.x, k), y: TD.lerp(py, f.y, k) }); f.trail.pop(); }
        if (d > 0.5) f.face = TD.lerp(f.face, TD.clamp((f.x - px) / dt / 500, -1, 1), 0.12);
      }
      TD.FOES.zip.syncParts(f);
    },
    syncParts: (f) => {
      f.parts = [{ x: f.x, y: f.y, r: 34, mult: 1 }];
      for (let i = 0; i < SEG; i++) { const p = f.trail[(i + 1) * GAP]; f.parts.push({ x: p.x, y: p.y, r: 17, mult: 0.5 }); }
    },
    draw: (c, f, g) => {
      const hot = f.st === 'weave' && f.curtain < 0.65;
      for (let i = SEG - 1; i >= 0; i--) {
        const p = f.trail[(i + 1) * GAP], q = f.trail[i * GAP], a = Math.atan2(q.y - p.y, q.x - p.x);
        c.save(); c.translate(p.x - f.x, p.y - f.y); c.rotate(a);
        S.felt(c, S.round(-19, -17, 38, 34, 7), i % 2 ? '#5d6a80' : '#6d7a91', null);
        const lit = hot && i % 2 === (f.odd ^ 1);
        c.fillStyle = lit ? C.warn : '#dbe2ec';
        for (const y of [-11, 4]) for (const x of [-11, 3]) c.fillRect(x + (y > 0 ? 5 : 0), y, 7, 8);
        c.restore();
      }
      const tail = f.trail[SEG * GAP], tq = f.trail[SEG * GAP - 6];
      c.save(); c.translate(tail.x - f.x, tail.y - f.y); c.rotate(Math.atan2(tq.y - tail.y, tq.x - tail.x));
      for (const k of [-0.5, 0, 0.5]) { c.save(); c.rotate(k); S.felt(c, (q) => q.ellipse(-32, 0, 24, 8, 0, 0, TAU), k ? '#7f5a80' : '#4d8093', null); c.restore(); }
      c.restore();
      c.rotate(f.face * 0.25);
      S.chicken(c, { s: 1.6, body: '#d7dbe2', wing: '#8d9bb0', legs: false, tail: false, mood: 'angry', look: TD.lookAt(g, f), open: hot ? 0.8 : 0, flap: Math.sin(f.t * 9) * 0.5 });
      S.felt(c, S.round(-7, 25, 14, 25, 5), '#c9d2de', null);     // the pull tab
      c.fillStyle = '#3a4354'; c.beginPath(); c.arc(0, 42, 3.5, 0, TAU); c.fill();
      S.flash(c, f);
    },
  };

  // ---- The Grand Tumbler: a colossal hen wearing a washing machine ---------
  const CYCLES = ['Wash', 'Rinse', 'Spin'];
  const DOOR_Y = 34, DOOR_R = 72;
  TD.FOES.tumbler = {
    name: 'The Grand Tumbler', hp: 2100, r: 150, mat: null, boss: true, score: 20000, thread: 20, bits: '#efe4d2',
    init: (f) => { f.x = 640; f.y = -260; f.phase = 0; f.pt = -2.4; f.door = 0; f.shield = true; f.a = 0; f.n = 0; f.fan = 0; f.safe = 3; f.parts = []; },
    syncParts: (f) => this_parts(f),
    onLethal: (f) => { if (f.phase < 2) { f.hp = Math.max(1, f.hp); return true; } return false; },
    update: (f, g, dt) => {
      f.y = TD.lerp(f.y, 232, 1 - Math.exp(-dt * 1.7));
      const before = f.pt; f.pt += dt;
      if (f.pt < 0) { f.door = 0; f.shield = true; this_parts(f); return; }
      f.shield = false;
      const at = (t) => before < t && f.pt >= t;       // fires once when the phase clock passes t
      const every = (n) => { f.n += dt; if (f.n >= n) { f.n -= n; return true; } return false; };
      const mouth = { x: f.x, y: f.y + DOOR_Y };
      const fan = (n, spread, v) => { const a = TD.angle(mouth, TD.targetFor(g, mouth)); for (let i = 0; i < n; i++) TD.fire(g, mouth.x, mouth.y, a + (i - (n - 1) / 2) * spread, v); TD.sfx('enemy'); };
      let open = false; f.glow = 0; f.spin = 1;

      if (f.phase === 0) {
        // Wash: two spiral arms with the door shut, then it opens to throw hens and fans.
        f.spin = f.pt < 4.6 ? 4 : 1; open = f.pt > 5.2;
        if (f.pt < 4.6 && every(0.15)) { f.a += 0.2; for (const o of [0, Math.PI]) TD.fire(g, mouth.x, mouth.y, f.a + o, 165); }
        if (at(5.8)) for (const s of [-1.6, -0.6, 0.6, 1.6]) TD.spawn(g, 'sock', { spat: true, x: mouth.x, y: mouth.y, vx: s * 150, vy: -150 });
        for (const t of [6.9, 8.1, 9.3]) { if (f.pt > t - 0.45 && f.pt < t) f.glow = 1; if (at(t)) fan(5, 0.2, 215); }
        if (f.pt > 10.4) f.pt = 0.001;
      } else if (f.phase === 1) {
        // Rinse: water columns with two safe lanes, then open with gapped rings.
        f.spin = 2; open = f.pt > 5.6;
        for (const t of [0.4, 3]) if (at(t)) {
          const lanes = 7, w = TD.W / lanes;
          f.safe = TD.clamp(f.safe + TD.pick([-2, -1, 1, 2]), 0, lanes - 2);
          for (let i = 0; i < lanes; i++) if (i !== f.safe && i !== f.safe + 1) TD.zone(g, { x: i * w, y: 0, w, h: TD.FLOOR, warn: 1.35, hot: 0.85, kind: 'water', owner: f });
        }
        for (const t of [6.6, 7.9, 9.2]) {
          if (f.pt > t - 0.45 && f.pt < t) f.glow = 1;
          if (at(t)) { const o = TD.rand(TAU); for (let i = 0; i < 20; i++) if (i % 10 > 1) TD.fire(g, mouth.x, mouth.y, o + i / 20 * TAU, 160); TD.sfx('enemy'); }
        }
        if (f.pt > 10.4) f.pt = 0.001;
      } else {
        // Spin: the door is stuck open. Suction, then three fast arms that change direction.
        open = true; f.spin = 9; f.x = 640 + Math.sin(f.t * 0.7) * 170;
        const c = f.pt % 9; f.suck = c > 1 && c < 5;
        if (f.suck) g.pull = { x: mouth.x, y: mouth.y, force: 125 };
        if (c < 5.4 && every(0.19)) { f.a += (Math.floor(f.pt / 9) % 2 ? -1 : 1) * 0.17; for (let i = 0; i < 3; i++) TD.fire(g, mouth.x, mouth.y, f.a + i * TAU / 3, 175); }
        const pc = before % 9, cross = (t) => pc < t && c >= t;
        for (const t of [6.5, 7.5]) { if (c > t - 0.45 && c < t) f.glow = 1; if (cross(t)) fan(7, 0.17, 225); }
        if (cross(5.8)) for (const s of [-1, 1]) TD.spawn(g, 'lint', { x: f.x + s * 190, y: 160 });
      }
      f.door = TD.clamp(f.door + (open ? 2.2 : -3) * dt, 0, 1);
      f.drum = (f.drum || 0) + f.spin * dt;
      this_parts(f);

      const floor = f.maxHp * (2 - f.phase) / 3;       // each cycle owns a third of the bar
      if (f.phase < 2 && f.hp <= Math.max(1, floor)) {
        f.hp = floor; f.phase++; f.pt = -2.2; f.n = 0; f.x = 640;
        for (const b of g.bullets) b.dead = true;
        for (const z of g.zones) z.dead = true;
        for (let i = 0; i < 6; i++) TD.drop(g, 'thread', f.x + TD.rand(-120, 120), f.y);
        if (g.mode.hull !== 1) TD.drop(g, 'button', f.x, f.y + 60);
        TD.fx.shake(g, 12); TD.sfx('boom'); TD.sfx('ready'); TD.fx.burst(g, f.x, f.y, '#efe4d2', 40, 480, 8);
        TD.fx.text(g, 640, 390, `Cycle: ${CYCLES[f.phase]}`, C.label, 38);
      }
    },
    onDeath: (f, g) => { for (const o of g.foes) if (o !== f && !o.dead) { o.quiet = true; TD.killFoe(g, o); } for (const b of g.bullets) { b.dead = true; TD.fx.burst(g, b.x, b.y, C.pickup, 2, 90, 4); } g.hitstop = 0.35; },
    draw: (c, f, g) => {
      const shaky = f.pt < 0 || f.phase === 2 ? 2.5 : 0;
      c.translate(TD.rand(-shaky, shaky), TD.rand(-shaky, shaky));
      const flap = Math.sin(f.t * 5);
      for (const q of [-1, 1]) {                                                         // legs and wings
        c.fillStyle = '#d8a650'; c.fillRect(q * 75 - 6, 118, 12, 34);
        S.felt(c, (k) => { const x = q * 75; k.moveTo(x - 30, 160); k.lineTo(x - 7, 142); k.lineTo(x + 7, 142); k.lineTo(x + 30, 160); k.lineTo(x + 9, 156); k.lineTo(x, 166); k.lineTo(x - 9, 156); k.closePath(); }, '#d8a650', null);
        c.save(); c.translate(q * 140, 0); c.scale(q, 1); c.rotate(-0.15 - flap * 0.16);
        S.felt(c, (k) => { k.moveTo(-10, -48); k.quadraticCurveTo(66, -52, 84, 8); k.quadraticCurveTo(66, 12, 62, 30); k.quadraticCurveTo(44, 30, 38, 52); k.quadraticCurveTo(2, 58, -10, 38); k.closePath(); }, '#e2d5bd', 'rgba(70,50,60,.4)'); c.restore();
      }
      // Head pokes out of the lid.
      c.save(); c.translate(0, -118 + Math.sin(f.t * 2.4) * 4);
      S.comb(c, 0, -46, 2.7);
      S.felt(c, (k) => { k.moveTo(-52, 40); k.bezierCurveTo(-60, -60, 60, -60, 52, 40); k.closePath(); }, '#efe4d2', 'rgba(70,50,60,.4)');
      S.eyes(c, 0, -14, 14, TD.lookAt(g, f), f.pt < 0 ? 'open' : 'angry'); S.beak(c, 0, 0, 2, f.glow || f.pt < 0 ? 0.8 : 0); c.restore();
      // The machine.
      S.felt(c, S.round(-150, -84, 300, 212, 24), '#dfe5e6', 'rgba(60,85,95,.45)', 0.95);
      c.fillStyle = '#9fb3ba'; c.beginPath(); c.roundRect(-138, -74, 276, 30, 9); c.fill();
      CYCLES.forEach((n, i) => {
        c.fillStyle = i === f.phase ? C.ink : '#c4d0d3'; c.beginPath(); c.roundRect(-132 + i * 62, -70, 58, 22, 6); c.fill();
        c.fillStyle = i === f.phase ? '#fff' : '#61777f'; c.font = `700 15px ${TD.FONT}`; c.textAlign = 'center'; c.fillText(n, -103 + i * 62, -54);
      });
      c.save(); c.translate(105, -59); c.rotate(-0.9 + f.phase * 0.9); c.fillStyle = '#f7f3e8'; c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill(); c.fillStyle = C.ink; c.fillRect(-2, -12, 4, 12); c.restore();
      // Door: closed glass, or an open nest that is the weak spot.
      c.translate(0, DOOR_Y);
      c.fillStyle = '#7d939b'; c.beginPath(); c.arc(0, 0, DOOR_R + 9, 0, TAU); c.fill();
      c.fillStyle = '#102a35'; c.beginPath(); c.arc(0, 0, DOOR_R, 0, TAU); c.fill();
      for (let i = 0; i < 6; i++) { const a = f.drum + i / 6 * TAU; c.save(); c.rotate(a); c.fillStyle = [C.knit, '#4d8f7b', C.metal, C.fluff, '#7f5a80', '#4d8093'][i]; c.beginPath(); c.roundRect(28, -9, 32, 18, 8); c.fill(); c.restore(); }
      if (f.door > 0.05) {
        const pulse = 25 + Math.sin(f.t * 8) * 3;
        c.globalAlpha = f.door; c.fillStyle = f.glow ? C.warn : '#fff'; c.beginPath(); c.arc(0, 0, pulse, 0, TAU); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 4; c.setLineDash([12, 8]); c.lineDashOffset = g.t * 30; c.beginPath(); c.arc(0, 0, DOOR_R - 8, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      }
      if (f.door < 0.95) { c.globalAlpha = 1 - f.door; c.fillStyle = 'rgba(130,190,205,.62)'; c.beginPath(); c.arc(0, 0, DOOR_R, 0, TAU); c.fill(); c.strokeStyle = '#eefafc'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, DOOR_R - 16, 3.5, 4.5); c.stroke(); c.globalAlpha = 1; }
      if (f.suck) { c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { const r = 420 * (1 - ((f.t * 0.9 + i / 4) % 1)) + 60; c.beginPath(); c.arc(0, 0, r, 0.35, Math.PI - 0.35); c.stroke(); } }
      if (f.flash > 0) { c.globalAlpha = 0.35; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, DOOR_R, 0, TAU); c.fill(); c.globalAlpha = 1; }
    },
  };
  function this_parts(f) {
    const p = (x, y, r, mult) => ({ x: f.x + x, y: f.y + y, r, mult });
    f.parts = [p(0, DOOR_Y, DOOR_R, f.door > 0.5 ? 1 : 0.4), p(-112, 50, 58, 0.4), p(112, 50, 58, 0.4), p(-100, -35, 55, 0.4), p(100, -35, 55, 0.4), p(0, -110, 60, 0.4)];
  }
})();
