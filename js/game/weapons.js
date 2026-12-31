// Player guns, their projectiles, blends, and the damage rules.
(() => {
  const C = TD.COL;

  // ---- Damage -------------------------------------------------------------
  TD.partsOf = (f) => f.parts || [{ x: f.x, y: f.y, r: f.r, mult: 1 }];
  // The best-multiplier part touched by a circle, or null.
  TD.touching = (f, x, y, r) => {
    let best = null;
    for (const p of TD.partsOf(f)) {
      const d = r + p.r;
      if ((p.x - x) ** 2 + (p.y - y) ** 2 < d * d && (!best || p.mult > best.mult)) best = p;
    }
    return best;
  };
  const nearestPart = (f, x, y) => {
    let best = null, bd = 1e9;
    for (const p of TD.partsOf(f)) {
      const d = Math.hypot(p.x - x, p.y - y) - p.r - (p.mult >= 1 ? 60 : 0);
      if (d < bd) { bd = d; best = p; }
    }
    return best;
  };

  TD.hurtFoe = (g, f, dmg, o) => {
    if (f.dead || f.shield) return;
    const weak = TD.WEAK[f.def.mat] === o.thread;
    if (weak) dmg *= 1.6;
    else if (f.def.padded && o.thread !== 'starch') dmg *= 0.6;
    if (f.soak > 0 && o.thread === 'static') dmg *= 1.5;
    if (f.stiff > 0 || (f.def.boss && f.soak > 0 && o.stiffen)) dmg *= 1.5;
    dmg *= o.mult === undefined ? 1 : o.mult;
    f.hp -= dmg; f.flash = 0.07;
    if (o.x !== undefined) TD.fx.spark(g, o.x, o.y, weak || o.mult > 1);
    TD.sfx('hit');
    if (f.hp <= 0) TD.killFoe(g, f, o);
  };

  TD.killFoe = (g, f, o = {}) => {
    if (f.dead) return;
    if (f.def.onLethal && f.def.onLethal(f, g)) return;     // bosses may refuse to die yet
    f.dead = true;
    if (!f.quiet) {
      g.bundle = Math.min(40, g.bundle + 1); g.bundleT = 2.6;
      TD.addScore(g, f.def.score);
      g.kills++;
      const n = f.def.thread || (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) TD.drop(g, 'thread', f.x, f.y);
    }
    TD.fx.burst(g, f.x, f.y, f.def.bits || C[f.def.mat] || C.cream, f.def.boss ? 60 : 12, f.def.boss ? 520 : 230, f.def.boss ? 9 : 5);
    TD.fx.ring(g, f.x, f.y, f.r * 1.7, '#fff', 0.22);
    TD.sfx(f.r > 34 ? 'boom' : 'pop');
    if (f.r > 34) TD.fx.shake(g, f.def.boss ? 14 : 6);
    if (f.stiff > 0 && !f.def.boss) {
      TD.fx.ring(g, f.x, f.y, 60, '#dff6ff', 0.3);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TD.TAU + 0.3;
        shot(g, { kind: 'shard', x: f.x, y: f.y, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, r: 7, dmg: 3, thread: 'starch', by: o.by || 0, life: 0.4 });
      }
    }
    if (f.def.onDeath) f.def.onDeath(f, g);
    if (g.objective && g.objective.def.onKill) g.objective.def.onKill(g.objective, g, f);
  };

  TD.addScore = (g, n) => { g.score += Math.round(n * TD.mult(g) * g.mode.score / 10) * 10; };
  TD.mult = (g) => 1 + Math.min(4, Math.floor(g.bundle / 8));

  // ---- Guns ---------------------------------------------------------------
  const shot = (g, s) => { s.hit = new Set(); g.shots.push(s); };
  const visible = (f) => !f.dead && !f.shield && f.y > -20 && f.x > -30 && f.x < TD.W + 30;
  const nearestFoe = (g, x, y, range, skip) => {
    let best = null, bd = range;
    for (const f of g.foes) {
      if (!visible(f) || (skip && skip.has(f))) continue;
      const p = nearestPart(f, x, y), d = Math.hypot(p.x - x, p.y - y) - p.r;
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  };
  const chain = (g, x, y, range, jumps, dmg, by, skip = new Set()) => {
    for (let i = 0; i < jumps; i++) {
      const f = nearestFoe(g, x, y, i ? 180 : range, skip);
      if (!f) return i > 0;
      const p = nearestPart(f, x, y);
      TD.fx.arc(g, x, y, p.x, p.y, C.players[by]);
      skip.add(f);
      TD.hurtFoe(g, f, dmg, { thread: 'static', by, x: p.x, y: p.y, mult: p.mult });
      x = p.x; y = p.y;
    }
    return true;
  };

  const GUNS = {
    peg: (g, p) => {
      for (const s of [-1, 1]) shot(g, { kind: 'peg', x: p.x + s * 9, y: p.y - 24, vx: 0, vy: -980, r: 6, dmg: 1 + 0.1 * p.fits, by: p.i, life: 1 });
      TD.sfx('peg'); return 0.15;
    },
    static: (g, p, l) => {
      if (!chain(g, p.x, p.y - 26, 440, [2, 3, 5][l - 1], [2.8, 3.1, 3.8][l - 1], p.i)) return 0.08;
      TD.sfx('zap'); return [0.5, 0.46, 0.4][l - 1];
    },
    suds: (g, p, l) => {
      const n = l + 1;
      for (let i = 0; i < n; i++) {
        const k = i - (n - 1) / 2;
        shot(g, { kind: 'bubble', x: p.x + k * 12, y: p.y - 24, vx: k * 105, vy: -780, r: 14, dmg: [3, 3.6, 4.4][l - 1], blast: [54, 64, 74][l - 1], eats: l === 3, thread: 'suds', by: p.i, life: 1.15, ph: TD.rand(6) });
      }
      TD.sfx('bubble'); return 0.62;
    },
    starch: (g, p, l) => {
      for (const s of l === 3 ? [-16, 16] : [0]) shot(g, { kind: 'lance', x: p.x + s, y: p.y - 40, vx: 0, vy: -1500, r: 9, dmg: [5, 8.5, 6.5][l - 1], pierce: true, thread: 'starch', by: p.i, life: 0.6 });
      TD.sfx('lance'); return 0.6;
    },
  };
  TD.fireGuns = (g, p, dt) => {
    const rate = 1 + 0.18 * p.up.spool;
    for (const k in GUNS) {
      const lvl = k === 'peg' ? 1 : p.up[k];
      if (!lvl) continue;
      p.cd[k] = (p.cd[k] || 0) - dt * rate;
      if (p.cd[k] <= 0) p.cd[k] = GUNS[k](g, p, lvl);
    }
  };

  const popBubble = (g, s) => {
    s.dead = true;
    TD.fx.ring(g, s.x, s.y, s.blast, C.players[s.by], 0.25);
    TD.sfx('burst');
    for (const f of g.foes) {
      if (f.dead) continue;
      const p = TD.touching(f, s.x, s.y, s.blast);
      if (!p) continue;
      f.soak = 3.5;
      TD.hurtFoe(g, f, s.dmg, { thread: 'suds', by: s.by, mult: p.mult, x: p.x, y: p.y });
    }
    if (g.players[s.by] && g.players[s.by].up.livewash && chain(g, s.x, s.y, 150, 3, 2.2, s.by)) TD.sfx('zap');
  };

  TD.updateShots = (g, dt) => {
    for (const s of g.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.kind === 'bubble') {
        s.vy *= 1 - 1.5 * dt;
        if (s.eats) for (const b of g.bullets) if (!b.dead && Math.hypot(b.x - s.x, b.y - s.y) < s.r + b.r) { b.dead = true; popBubble(g, s); break; }
        if (s.dead) continue;
      }
      if (s.life <= 0) { if (s.kind === 'bubble') popBubble(g, s); s.dead = true; continue; }
      if (s.y < -50 || s.x < -50 || s.x > TD.W + 50 || s.y > TD.FLOOR + 20) { s.dead = true; continue; }
      const sheet = TD.sheetAt(g, s.x, s.y);
      if (sheet) { sheet.hit = 0.1; if (s.kind === 'bubble') popBubble(g, s); s.dead = true; continue; }
      for (const f of g.foes) {
        if (f.dead || s.hit.has(f)) continue;
        const p = TD.touching(f, s.x, s.y, s.r);
        if (!p) continue;
        if (f.shield) { s.dead = true; TD.fx.spark(g, s.x, s.y, false); break; }
        if (s.kind === 'bubble') { popBubble(g, s); break; }
        s.hit.add(f);
        const up = g.players[s.by] ? g.players[s.by].up : {};
        const stiffen = s.kind === 'lance' && up.stiffrinse;
        if (stiffen && f.soak > 0 && !f.def.boss) f.stiff = 1.3;
        if (s.kind === 'lance' && up.rod) { f.rod = 1.5; f.rodCd = 0; f.rodBy = s.by; }
        TD.hurtFoe(g, f, s.dmg, { thread: s.thread, by: s.by, mult: p.mult, x: s.x, y: s.y, stiffen });
        if (!s.pierce) { s.dead = true; break; }
      }
    }
    TD.sweep(g.shots);

    // Lightning Rod: needles left in a target keep zapping its neighbours, or a lone boss itself.
    for (const f of g.foes) {
      if (f.dead || !(f.rod > 0)) continue;
      f.rod -= dt; f.rodCd -= dt;
      if (f.rodCd > 0) continue;
      f.rodCd = 0.32;
      if (!chain(g, f.x, f.y, 190, 2, 2, f.rodBy, new Set([f])) && f.def.boss) TD.hurtFoe(g, f, 2, { thread: 'static', by: f.rodBy, mult: 0.8 });
    }

    // Full Rinse: an expanding wave.
    for (const w of g.rinses) {
      w.r += 1500 * dt;
      for (const b of g.bullets) if (!b.dead && Math.hypot(b.x - w.x, b.y - w.y) < w.r) { b.dead = true; TD.fx.burst(g, b.x, b.y, C.players[w.by], 2, 80, 3); }
      for (const f of g.foes) {
        if (f.dead || w.hit.has(f) || Math.hypot(f.x - w.x, f.y - w.y) > w.r) continue;
        w.hit.add(f); f.soak = 5;
        TD.hurtFoe(g, f, f.def.boss ? 60 : 24, { by: w.by, x: f.x, y: f.y });
      }
      if (w.r > 1500) w.dead = true;
    }
    TD.sweep(g.rinses);
  };

  // ---- Drawing: cool and translucent, always beneath enemy bullets --------
  TD.drawShots = (c, g) => {
    for (const s of g.shots) {
      const col = C.players[s.by];
      c.globalAlpha = 0.85; c.fillStyle = col; c.strokeStyle = col;
      if (s.kind === 'peg') { c.fillRect(s.x - 2, s.y - 10, 4, 18); }
      else if (s.kind === 'lance') {
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(s.x, s.y - 34); c.lineTo(s.x + 4, s.y + 22); c.lineTo(s.x - 4, s.y + 22); c.fill();
        c.globalAlpha = 0.35; c.fillStyle = col; c.fillRect(s.x - 5, s.y + 16, 10, 46);
      } else if (s.kind === 'shard') {
        const a = Math.atan2(s.vy, s.vx); c.save(); c.translate(s.x, s.y); c.rotate(a);
        c.fillStyle = '#e6f8ff'; c.beginPath(); c.moveTo(12, 0); c.lineTo(-8, 5); c.lineTo(-8, -5); c.fill(); c.restore();
      } else {
        const wob = 1 + Math.sin(g.t * 9 + s.ph) * 0.07;
        c.globalAlpha = 0.22; c.beginPath(); c.ellipse(s.x, s.y, s.r * wob, s.r / wob, 0, 0, TD.TAU); c.fill();
        c.globalAlpha = 0.9; c.lineWidth = 2; c.stroke();
        c.strokeStyle = '#fff'; c.beginPath(); c.arc(s.x, s.y, s.r * 0.62, 3.5, 4.7); c.stroke();
      }
    }
    for (const w of g.rinses) {
      c.globalAlpha = TD.clamp(1 - w.r / 1500, 0, 1) * 0.8; c.strokeStyle = C.players[w.by]; c.lineWidth = 26;
      c.beginPath(); c.arc(w.x, w.y, w.r, 0, TD.TAU); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 5; c.stroke();
    }
    c.globalAlpha = 1;
  };
})();
