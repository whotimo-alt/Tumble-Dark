// Player guns, their projectiles, and the damage rules. Numbers are in js/data/weapons.js.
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

  // o: { by, x, y, mult, gun }
  TD.hurtFoe = (g, f, dmg, o) => {
    if (f.dead || f.shield) return;
    const weak = !!f.def.mat && TD.WEAK[f.def.mat].includes(o.gun);
    if (weak) dmg *= 1.6; else if (f.def.padded) dmg *= 0.6;
    if (f.soak > 0) dmg *= 1.15;
    dmg *= o.mult === undefined ? 1 : o.mult;
    f.hp -= dmg; f.flash = 0.07;
    if (o.x !== undefined) TD.fx.spark(g, o.x, o.y, weak);
    TD.sfx('hit');
    if (f.hp <= 0) TD.killFoe(g, f);
  };

  TD.killFoe = (g, f) => {
    if (f.dead) return;
    if (f.def.onLethal && f.def.onLethal(f, g)) return;     // bosses may refuse to die yet
    f.dead = true;
    if (!f.quiet) {
      g.bundle = Math.min(40, g.bundle + 1); g.bundleT = 2.6;
      TD.addScore(g, f.def.score);
      g.kills++;
      const n = f.def.thread || (Math.random() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) TD.drop(g, 'thread', f.x, f.y);
      TD.rollDrops(g, f);
    }
    TD.fx.burst(g, f.x, f.y, f.def.bits || C[f.def.mat] || C.cream, f.def.boss ? 60 : 12, f.def.boss ? 520 : 230, f.def.boss ? 9 : 5);
    TD.fx.ring(g, f.x, f.y, f.r * 1.7, '#fff', 0.22);
    TD.sfx(f.r > 34 ? 'boom' : 'pop');
    if (f.r > 34) TD.fx.shake(g, f.def.boss ? 14 : 6);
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
  // Where a beam from this ship stops: the top of the screen, or a sheet on the line.
  const beamTop = (g, p) => { for (let y = p.y - 30; y > 0; y -= 20) if (TD.sheetAt(g, p.x, y)) return y; return 0; };

  // w: catalogue entry, l: level counted from 0. Return false if there was nothing to shoot at.
  const spread = (n, fn) => { for (let i = 0; i < n; i++) fn(i - (n - 1) / 2); };
  const GUNS = {
    peg: (g, p, w, l) => {
      spread(w.n[l], (k) => shot(g, { kind: 'peg', gun: 'peg', x: p.x + k * 13, y: p.y - 24, vx: k * 26, vy: -980, r: 6, dmg: w.dmg[l], by: p.i, life: 1 }));
      TD.sfx('peg');
    },
    static: (g, p, w, l) => {
      let x = p.x, y = p.y - 26, first = null; const skip = new Set();
      for (let i = 0; i < w.n[l]; i++) {
        const f = nearestFoe(g, x, y, i ? 180 : 460, skip);
        if (!f) {                                          // no more neighbours: the rest goes into the first target
          if (first) TD.hurtFoe(g, first.f, w.dmg[l] * 0.35 * (w.n[l] - i), { gun: 'static', by: p.i, mult: first.q.mult });
          break;
        }
        const q = nearestPart(f, x, y);
        TD.fx.arc(g, x, y, q.x, q.y, C.players[p.i]);
        skip.add(f); first = first || { f, q };
        TD.hurtFoe(g, f, w.dmg[l], { gun: 'static', by: p.i, x: q.x, y: q.y, mult: q.mult });
        x = q.x; y = q.y;
      }
      if (!first) return false;
      TD.sfx('zap');
    },
    suds: (g, p, w, l) => {
      spread(w.n[l], (k) => shot(g, { kind: 'bubble', gun: 'suds', x: p.x + k * 12, y: p.y - 24, vx: k * 95, vy: -780, r: 14, dmg: w.dmg[l], blast: w.blast[l], by: p.i, life: 1.15, ph: TD.rand(6) }));
      TD.sfx('bubble');
    },
    starch: (g, p, w, l) => {
      spread(w.n[l], (k) => shot(g, { kind: 'lance', gun: 'starch', x: p.x + k * 27, y: p.y - 40, vx: 0, vy: -1500, r: 9, dmg: w.dmg[l], pierce: true, by: p.i, life: 0.6 }));
      TD.sfx('lance');
    },
    beam: (g, p, w, l) => {
      const top = beamTop(g, p);
      for (const f of g.foes) {
        if (!visible(f)) continue;
        let best = null;
        for (const q of TD.partsOf(f)) if (Math.abs(q.x - p.x) < q.r + w.n[l] && q.y < p.y && q.y + q.r > top && (!best || q.mult > best.mult)) best = q;
        if (best) TD.hurtFoe(g, f, w.dmg[l], { gun: 'beam', by: p.i, x: TD.clamp(p.x, best.x - best.r, best.x + best.r), y: best.y + best.r * 0.6, mult: best.mult });
      }
      TD.sfx('beam');
    },
    spray: (g, p, w, l) => {
      spread(w.n[l], (k) => {
        const a = -Math.PI / 2 + k / (w.n[l] - 1) * 0.95;
        shot(g, { kind: 'button', gun: 'spray', x: p.x, y: p.y - 22, vx: Math.cos(a) * 860, vy: Math.sin(a) * 860, r: 8, dmg: w.dmg[l], by: p.i, life: 0.55 });
      });
      TD.sfx('scatter');
    },
    seek: (g, p, w, l) => {
      spread(w.n[l], (k) => {
        const a = -Math.PI / 2 + k * 0.45;
        shot(g, { kind: 'sock', gun: 'seek', x: p.x + k * 14, y: p.y - 18, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, r: 9, dmg: w.dmg[l], by: p.i, life: 1.7 });
      });
      TD.sfx('sock');
    },
    wave: (g, p, w, l) => {
      shot(g, { kind: 'wave', gun: 'wave', x: p.x, y: p.y - 30, vx: 0, vy: -640, r: 14, w: 24 + l * 4, dmg: w.dmg[l], pierce: true, by: p.i, life: 1.2 });
      TD.sfx('ripple');
    },
  };
  TD.fireGuns = (g, p, dt) => {
    p.cd -= dt;
    if (p.cd > 0) return;
    const w = TD.WEAPONS[p.weapon];
    p.cd = GUNS[p.weapon](g, p, w, p.level - 1) === false ? 0.08 : w.cd;
  };

  const popBubble = (g, s) => {
    s.dead = true;
    TD.fx.ring(g, s.x, s.y, s.blast, C.players[s.by], 0.25);
    TD.sfx('burst');
    for (const f of g.foes) {
      const p = !f.dead && TD.touching(f, s.x, s.y, s.blast);
      if (!p) continue;
      f.soak = 3.5;
      TD.hurtFoe(g, f, s.dmg, { gun: 'suds', by: s.by, mult: p.mult, x: p.x, y: p.y });
    }
  };

  // How a shot flies. Online guests run this too, so it must not deal damage.
  TD.moveShot = (g, s, dt) => {
    if (s.kind === 'sock') {
      const f = nearestFoe(g, s.x, s.y, 900);
      if (f) {
        const now = Math.atan2(s.vy, s.vx), want = TD.angle(s, nearestPart(f, s.x, s.y)) - now;
        const a = now + TD.clamp(Math.atan2(Math.sin(want), Math.cos(want)), -7 * dt, 7 * dt);
        s.vx = Math.cos(a) * 560; s.vy = Math.sin(a) * 560;
      }
    }
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (s.kind === 'bubble') s.vy *= 1 - 1.5 * dt;
    if (s.kind === 'wave') s.w += 105 * dt;
  };
  const touch = (f, s) => {
    if (s.kind !== 'wave') return TD.touching(f, s.x, s.y, s.r);
    let best = null;
    for (const k of [-1, -0.5, 0, 0.5, 1]) { const p = TD.touching(f, s.x + k * s.w, s.y + Math.abs(k) * 12, s.r); if (p && (!best || p.mult > best.mult)) best = p; }
    return best;
  };

  TD.updateShots = (g, dt) => {
    for (const s of g.shots) {
      TD.moveShot(g, s, dt);
      if (s.life <= 0) { if (s.kind === 'bubble') popBubble(g, s); s.dead = true; continue; }
      if (s.y < -50 || s.x < -50 || s.x > TD.W + 50 || s.y > TD.FLOOR + 20) { s.dead = true; continue; }
      const sheet = TD.sheetAt(g, s.x, s.y);
      if (sheet) { sheet.hit = 0.1; if (s.kind === 'bubble') popBubble(g, s); s.dead = true; continue; }
      for (const f of g.foes) {
        if (f.dead || s.hit.has(f)) continue;
        const p = touch(f, s);
        if (!p) continue;
        if (f.shield) { s.dead = true; TD.fx.spark(g, s.x, s.y, false); break; }
        if (s.kind === 'bubble') { popBubble(g, s); break; }
        s.hit.add(f);
        TD.hurtFoe(g, f, s.dmg, { gun: s.gun, by: s.by, mult: p.mult, x: s.kind === 'wave' ? p.x : s.x, y: s.y });
        if (!s.pierce) { s.dead = true; break; }
      }
    }
    TD.sweep(g.shots);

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
    for (const p of g.players) {
      if (p.weapon !== 'beam' || !g.firing || p.down || p.gone) continue;
      const w = TD.WEAPONS.beam.n[p.level - 1] * (1 + Math.sin(g.t * 45) * 0.1), top = beamTop(g, p), h = p.y - 28 - top;
      c.fillStyle = C.players[p.i]; c.globalAlpha = 0.3; c.fillRect(p.x - w, top, w * 2, h); c.globalAlpha = 0.6; c.fillRect(p.x - w * 0.6, top, w * 1.2, h);
      c.fillStyle = '#fff'; c.globalAlpha = 0.85; c.fillRect(p.x - w * 0.25, top, w * 0.5, h);
    }
    for (const s of g.shots) {
      const col = C.players[s.by];
      c.globalAlpha = 0.85; c.fillStyle = col; c.strokeStyle = col;
      if (s.kind === 'peg') { c.fillRect(s.x - 2, s.y - 10, 4, 18); }
      else if (s.kind === 'lance') {
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(s.x, s.y - 34); c.lineTo(s.x + 4, s.y + 22); c.lineTo(s.x - 4, s.y + 22); c.fill();
        c.globalAlpha = 0.35; c.fillStyle = col; c.fillRect(s.x - 5, s.y + 16, 10, 46);
      } else if (s.kind === 'button') {
        c.beginPath(); c.arc(s.x, s.y, 7, 0, TD.TAU); c.fill(); c.fillStyle = C.ink;
        for (const k of [-2.3, 2.3]) { c.beginPath(); c.arc(s.x + k, s.y, 1.5, 0, TD.TAU); c.fill(); }
      } else if (s.kind === 'sock') {
        c.save(); c.translate(s.x, s.y); c.rotate(Math.atan2(s.vy, s.vx));
        c.globalAlpha = 0.3; c.fillRect(-34, -3, 24, 6); c.globalAlpha = 0.95;
        c.beginPath(); c.roundRect(-12, -5, 20, 10, 4); c.roundRect(2, -5, 10, 17, 5); c.fill(); c.fillStyle = '#fff'; c.fillRect(-12, -5, 5, 10); c.restore();
      } else if (s.kind === 'wave') {
        c.lineCap = 'round';
        for (const [w, a, k] of [[13, 0.3, 0], [5, 0.9, 0], [3, 0.4, 13]]) { c.lineWidth = w; c.globalAlpha = a; c.beginPath(); c.moveTo(s.x - s.w, s.y + 14 + k); c.quadraticCurveTo(s.x, s.y - 14 + k, s.x + s.w, s.y + 14 + k); c.stroke(); }
        c.lineCap = 'butt';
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
