// The ship: movement, dash, hull, rinse, co-op tangle and rescue. Also pickups.
(() => {
  const C = TD.COL;
  const HIT_R = 6;

  TD.newPlayer = (g, i) => {
    const ship = TD.SHIPS.peg;
    const hull = g.mode.hull || ship.hull;
    return {
      i, ship, x: g.coop ? (i ? 960 : 320) : 640, y: 570, vx: 0, vy: 0, lean: 0,
      hull, maxHull: hull, inv: 1.5, dashT: 0, dashCd: 0, rinse: 0, up: TD.newUp(), cd: {}, down: false, rescue: 0, fits: 0,
    };
  };
  TD.alive = (g) => g.players.filter((p) => !p.down);
  // Nearest living player, or a neutral point so enemies always have something to look at.
  TD.targetFor = (g, f) => {
    let best = null, bd = 1e9;
    for (const p of g.players) if (!p.down && TD.dist(p, f) < bd) { bd = TD.dist(p, f); best = p; }
    return best || { x: TD.W / 2, y: 570 };
  };
  const dashCooldown = (p) => p.ship.dash * [1, 0.72, 0.52][p.up.softener];
  TD.dashReady = (p) => 1 - TD.clamp(p.dashCd / dashCooldown(p), 0, 1);

  TD.hurtPlayer = (g, p) => {
    if (p.down || p.inv > 0 || p.dashT > 0 || g.god || g.over) return false;
    p.hull--; p.inv = 1.9; g.bundle = 0; g.hits++;
    TD.sfx('hurt'); TD.fx.shake(g, 10); g.hitstop = 0.07;
    TD.fx.burst(g, p.x, p.y, C.players[p.i], 16, 300, 6);
    TD.fx.ring(g, p.x, p.y, 150, '#fff', 0.35);
    for (const b of g.bullets) if (TD.dist(b, p) < 150) b.dead = true;   // breathing room
    if (p.hull <= 0) {
      p.down = true; p.rescue = 0; TD.sfx('boom');
      if (g.coop && TD.alive(g).length) TD.fx.text(g, p.x, p.y - 40, 'Tangled! Hover close to unpick', '#fff', 19);
    }
    return true;
  };
  TD.revive = (g, p, hull) => {
    p.down = false; p.hull = Math.min(p.maxHull, hull); p.inv = 2.2; p.rescue = 0;
    TD.sfx('heal'); TD.fx.ring(g, p.x, p.y, 90, C.players[p.i], 0.4);
  };

  TD.updatePlayer = (g, p, it, dt) => {
    p.inv = Math.max(0, p.inv - dt);
    if (p.down) {
      p.y = Math.min(TD.FLOOR - 60, p.y + 30 * dt);
      const near = g.players.some((q) => !q.down && TD.dist(p, q) < 85);
      p.rescue = Math.max(0, p.rescue + (near ? dt : -dt * 0.5));
      if (p.rescue >= 1.6) TD.revive(g, p, 2);
      return;
    }
    let mx = it.mx, my = it.my;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    if (it.target) {
      const dx = it.target.x - p.x, dy = it.target.y - p.y, d = Math.hypot(dx, dy);
      const v = Math.min(1, d / 55); mx = d > 2 ? dx / d * v : 0; my = d > 2 ? dy / d * v : 0;
    }
    if (p.dashCd > 0) { p.dashCd -= dt; if (p.dashCd <= 0) TD.sfx('ui'); }
    if (it.dash && p.dashCd <= 0) {
      const m = Math.hypot(mx, my);
      p.dx = m > 0.15 ? mx / m : 0; p.dy = m > 0.15 ? my / m : -1;
      p.dashT = 0.17; p.dashCd = dashCooldown(p);
      TD.sfx('dash'); TD.fx.ring(g, p.x, p.y, 50, C.players[p.i], 0.25);
    }
    const ox = p.x;
    if (p.dashT > 0) {
      p.dashT -= dt; p.x += p.dx * 1150 * dt; p.y += p.dy * 1150 * dt;
      if (p.dashT <= 0) p.inv = Math.max(p.inv, 0.12);
      TD.fx.burst(g, p.x, p.y, C.players[p.i], 1, 40, 6);
      if (p.up.softener) for (const b of g.bullets) if (!b.dead && TD.dist(b, p) < 72) { b.dead = true; TD.addScore(g, 10); }
    } else {
      const k = 1 - Math.exp(-dt * 18);
      p.vx += (mx * p.ship.speed - p.vx) * k; p.vy += (my * p.ship.speed - p.vy) * k;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (it.drag) { p.x += TD.clamp(it.drag.x, -18, 18); p.y += TD.clamp(it.drag.y, -18, 18); }
      if (g.wind) p.x += g.wind.force * dt;
      if (g.pull) { const a = TD.angle(p, g.pull); p.x += Math.cos(a) * g.pull.force * dt; p.y += Math.sin(a) * g.pull.force * dt; }
    }
    p.x = TD.clamp(p.x, 26, TD.W - 26); p.y = TD.clamp(p.y, 70, TD.FLOOR - 28);
    p.lean = TD.lerp(p.lean, TD.clamp((p.x - ox) / dt / 440, -1, 1), 0.2);

    if (it.rinse && p.rinse >= 100) {
      p.rinse = 0; p.inv = Math.max(p.inv, 0.8);
      g.rinses.push({ x: p.x, y: p.y, r: 10, by: p.i, hit: new Set() });
      TD.sfx('rinse'); TD.fx.shake(g, 9);
    }
    if (g.firing) TD.fireGuns(g, p, dt);

    for (const b of g.bullets) if (!b.dead && Math.hypot(b.x - p.x, b.y - p.y) < HIT_R + b.r * 0.7) { if (TD.hurtPlayer(g, p)) { b.dead = true; break; } }
    for (const f of g.foes) if (!f.dead && !f.harmless && TD.touching(f, p.x, p.y, HIT_R - 3)) { if (TD.hurtPlayer(g, p) && !f.def.boss) TD.hurtFoe(g, f, 6, { by: p.i }); break; }
    for (const z of g.zones) if (z.live && !z.dead && p.x > z.x - 3 && p.x < z.x + z.w + 3 && p.y > z.y && p.y < z.y + z.h) TD.hurtPlayer(g, p);
  };

  // ---- Pickups ------------------------------------------------------------
  TD.drop = (g, kind, x, y) => {
    g.pickups.push({ kind, x: TD.clamp(x, 40, TD.W - 40), y, vx: TD.rand(-70, 70), vy: TD.rand(-130, -40), t: TD.rand(6) });
  };
  TD.updatePickups = (g, dt) => {
    for (const k of g.pickups) {
      k.t += dt;
      k.vx *= 1 - 1.5 * dt; k.vy = Math.min(105, k.vy + 170 * dt);
      for (const p of g.players) {
        if (p.down) continue;
        const d = TD.dist(k, p), reach = (p.up.trap ? 330 : 135) * (g.firing ? 1 : 9);
        if (d < reach) { const a = TD.angle(k, p); k.x += Math.cos(a) * 460 * dt; k.y += Math.sin(a) * 460 * dt; }
        if (d < 30) {
          k.dead = true;
          if (k.kind === 'button') {
            if (p.hull < p.maxHull) p.hull++; else TD.addScore(g, 300);
            TD.sfx('heal'); TD.fx.ring(g, p.x, p.y, 60, C.pickup, 0.3);
          } else {
            TD.sfx('pick'); TD.addScore(g, 20);
            for (const q of g.players) {                       // shared: no stealing
              const was = q.rinse; q.rinse = Math.min(100, q.rinse + (q.up.trap ? 8 : 5));
              if (was < 100 && q.rinse >= 100) { TD.sfx('ready'); TD.fx.text(g, q.x, q.y - 44, 'Rinse ready', C.players[q.i], 20); }
            }
          }
          break;
        }
      }
      k.x += k.vx * dt; k.y += k.vy * dt;
      if (k.y > TD.FLOOR + 20) k.dead = true;
    }
    TD.sweep(g.pickups);
  };
})();
