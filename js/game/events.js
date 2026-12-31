// Things that share the arena with a wave: hazards, side objectives, danger-zone drawing.
(() => {
  const C = TD.COL, S = TD.spr, TAU = TD.TAU;

  // ---- Hazards ------------------------------------------------------------
  TD.HAZARDS = {
    clothesline: (g, e) => {
      for (let i = 0; i < e.n; i++) g.sheets.push({ x: -160 - i * 420, y: 345, w: 130, h: 92, v: 62, hit: 0, ph: i, col: ['#7f5a80', '#4d8093', '#8f7c60'][i % 3] });
    },
    draught: (g, e) => { g.wind = { dir: e.dir, t: -1.5, dur: e.dur, force: 0 }; TD.sfx('warn'); },
  };
  TD.sheetAt = (g, x, y) => g.sheets.find((s) => x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h);
  TD.updateHazards = (g, dt) => {
    for (const s of g.sheets) { s.x += s.v * dt; s.hit -= dt; if (s.x > TD.W + 60) { if (g.waveOver) s.dead = true; else s.x = -200; } if (g.waveOver) s.v += 500 * dt; }
    TD.sweep(g.sheets);
    if (g.wind) {
      g.wind.t += dt;
      g.wind.force = g.wind.t < 0 ? 0 : g.wind.dir * 165 * Math.min(1, g.wind.t * 2);
      if (g.wind.t > g.wind.dur || g.waveOver) g.wind = null;
    }
  };
  TD.drawHazards = (c, g) => {
    if (g.sheets.length) {
      c.strokeStyle = '#cfdcdc'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 343); c.lineTo(TD.W, 343); c.stroke();
      for (const s of g.sheets) {
        c.save(); c.translate(s.x + s.w / 2, s.y); c.rotate(Math.sin(g.t * 1.6 + s.ph) * 0.03);
        S.felt(c, (k) => { const w = s.w / 2, b = Math.sin(g.t * 2 + s.ph) * 5; k.moveTo(-w, 0); k.lineTo(w, 0); k.lineTo(w, s.h + b); k.quadraticCurveTo(w / 2, s.h - 9, 0, s.h); k.quadraticCurveTo(-w / 2, s.h + 9, -w, s.h - b); k.closePath(); }, s.hit > 0 ? '#c9d6d8' : s.col, 'rgba(255,255,255,.5)', 0.93);
        c.fillStyle = '#e8dcc0'; for (const x of [-s.w / 2 + 14, s.w / 2 - 20]) c.fillRect(x, -9, 6, 18);
        c.restore();
      }
    }
    if (g.wind) {
      const w = g.wind, on = w.t >= 0;
      c.strokeStyle = on ? 'rgba(255,255,255,.26)' : 'rgba(255,176,31,.8)'; c.lineWidth = 3;
      for (let i = 0; i < 16; i++) {
        const y = 60 + (i * 137) % 570, span = TD.W + 300, x = (((i * 211 + (on ? g.t * 900 * w.dir : 0)) % span) + span) % span - 150;
        if (on) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 45, y - 9, x + 95, y); c.stroke(); }
      }
      if (!on) {
        c.fillStyle = C.warn; c.globalAlpha = 0.5 + Math.sin(g.t * 14) * 0.35;
        for (let i = -1; i <= 1; i++) { const x = 640 + i * 70, d = w.dir; c.beginPath(); c.moveTo(x - 24 * d, 440); c.lineTo(x + 18 * d, 470); c.lineTo(x - 24 * d, 500); c.lineTo(x - 8 * d, 470); c.fill(); }
        c.globalAlpha = 1;
      }
    }
  };

  // Amber hatch while arming (a bar fills to show when), bright and solid when live.
  TD.drawZones = (c, g) => {
    for (const z of g.zones) {
      const k = TD.clamp(z.t / z.warn, 0, 1);
      c.save(); c.beginPath(); c.rect(z.x, z.y, z.w, z.h); c.clip();
      if (!z.live) {
        c.fillStyle = `rgba(255,176,31,${0.06 + k * 0.12})`; c.fillRect(z.x, z.y, z.w, z.h);
        c.strokeStyle = 'rgba(255,176,31,.3)'; c.lineWidth = 9; c.beginPath();
        for (let q = -z.h; q < z.w; q += 34) { c.moveTo(z.x + q, z.y + z.h); c.lineTo(z.x + q + z.h, z.y); } c.stroke();
        c.fillStyle = 'rgba(255,176,31,.55)';
        if (z.side) c.fillRect(z.side < 0 ? z.x : z.x + z.w * (1 - k), z.y + z.h - 7, z.w * k, 7);
        else { c.fillRect(z.x, z.y, 6, z.h * k); c.fillRect(z.x + z.w - 6, z.y, 6, z.h * k); }
      } else {
        c.fillStyle = z.kind === 'water' ? 'rgba(255,214,150,.4)' : 'rgba(255,232,205,.5)'; c.fillRect(z.x, z.y, z.w, z.h);
        c.fillStyle = 'rgba(255,255,255,.6)';
        for (let i = 0; i < 9; i++) { const y = z.y + ((i * 97 + z.t * 1500) % (z.h + 80)) - 40, x = z.x + ((i * 53) % z.w); c.beginPath(); c.ellipse(x, y, 13, 32, 0, 0, TAU); c.fill(); }
      }
      c.restore();
      c.strokeStyle = z.live ? C.danger : C.warn; c.lineWidth = z.live ? 5 : 3; if (!z.live) c.setLineDash([14, 9]);
      c.strokeRect(z.x + 2, z.y + 2, z.w - 4, z.h - 4); c.setLineDash([]);
    }
  };

  // ---- Side objectives ----------------------------------------------------
  const reward = (g, o, x, y) => {
    TD.addScore(g, 1500); g.sides++;
    if (g.mode.hull !== 1) TD.drop(g, 'button', x, y);
    for (let i = 0; i < 7; i++) TD.drop(g, 'thread', x, y);
    TD.fx.text(g, x, y - 24, o.def.win, C.pickup, 26); TD.sfx('sew'); o.dead = true;
  };
  const fail = (g, o, x, y) => { TD.fx.text(g, x, y, o.def.lose, '#c9d6d8', 20); TD.sfx('fail'); o.dead = true; };

  TD.OBJECTIVES = {
    pair: {
      name: 'Matched pair', win: 'Pair matched', lose: 'Odd one out',
      start: (o, g) => { o.foes = [1, -1].map((dir) => TD.spawn(g, 'sock', { path: 'zig', dir, special: true })); o.left = 0; },
      update: (o, g, dt) => { if (o.first) { o.left -= dt; if (o.left <= 0) { for (const f of o.foes) f.special = false; fail(g, o, 640, 120); } } },
      onKill: (o, g, f) => {
        if (!o.foes.includes(f) || o.dead) return;
        if (o.first) reward(g, o, f.x, f.y); else { o.first = f; o.left = 5; TD.sfx('ready'); }
      },
      text: (o) => (o.first ? `Now the other one: ${o.left.toFixed(1)}` : 'Pop both green-socked hens within 5 seconds'),
      draw: () => {},
    },
    basket: {
      name: 'Laundry basket', win: 'Basket delivered', lose: 'Basket spilled',
      start: (o, g) => { Object.assign(o, { x: -60, y: 455, hp: 5, flash: 0 }); o.next = 2; },
      update: (o, g, dt) => {
        o.x += 78 * dt; o.flash -= dt; o.next -= dt;
        if (o.next <= 0 && o.x < 1000) { o.next = 3.4; TD.spawn(g, 'lint', { basket: true, x: TD.clamp(o.x + TD.rand(100, 420), 60, TD.W - 60), y: -30 }); }
        const hurt = () => { o.hp--; o.flash = 0.15; TD.sfx('hit'); TD.fx.burst(g, o.x, o.y, C.pickup, 6); };
        for (const b of g.bullets) if (!b.dead && Math.abs(b.x - o.x) < 40 && Math.abs(b.y - o.y) < 28) { b.dead = true; hurt(); }
        for (const f of g.foes) if (!f.dead && f.type === 'lint' && Math.hypot(f.x - o.x, f.y - o.y) < f.r + 34) { f.quiet = true; f.bit = true; TD.killFoe(g, f); hurt(); }
        if (o.hp <= 0) fail(g, o, o.x, o.y); else if (o.x > TD.W - 70) reward(g, o, o.x, o.y);
      },
      text: (o) => `Keep bullets and chicks off the basket: ${o.hp} left`,
      draw: (c, o, g) => {
        c.save(); c.translate(o.x, o.y + Math.sin(g.t * 3) * 4);
        for (const [x, y, col] of [[-20, -20, C.knit], [2, -25, '#4d8093'], [22, -19, C.cream]]) S.felt(c, (k) => k.ellipse(x, y, 17, 12, 0, 0, TAU), col, null);
        S.felt(c, (k) => { k.moveTo(-42, -16); k.lineTo(42, -16); k.lineTo(32, 26); k.lineTo(-32, 26); k.closePath(); }, o.flash > 0 ? '#fff' : '#3fae80', '#e9fff5', 0.84);
        c.strokeStyle = C.pickup; c.lineWidth = 2.5; c.setLineDash([7, 6]); c.beginPath(); c.ellipse(0, 0, 58, 46, 0, 0, TAU); c.stroke(); c.setLineDash([]);
        for (let i = 0; i < 5; i++) { c.fillStyle = i < o.hp ? '#fff' : 'rgba(0,0,0,.35)'; c.beginPath(); c.arc((i - 2) * 11, 36, 4, 0, TAU); c.fill(); }
        c.restore();
      },
    },
  };
  TD.startObjective = (g, key) => { const o = { key, def: TD.OBJECTIVES[key], dead: false }; g.objective = o; o.def.start(o, g); TD.sfx('ready'); };
})();
