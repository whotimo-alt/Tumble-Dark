// What killed chickens leave behind: thread, repair buttons, power-ups and weapon parcels.
(() => {
  const C = TD.COL, TAU = TD.TAU;

  TD.drop = (g, kind, x, y, weapon) => {
    const slow = kind === 'weapon';
    g.pickups.push({ kind, weapon, x: TD.clamp(x, 50, TD.W - 50), y: Math.max(20, y), vx: slow ? 0 : TD.rand(-70, 70), vy: slow ? -60 : TD.rand(-130, -40), t: TD.rand(6) });
  };

  const gap = (kind) => TD.rand(...TD.DROP_GAP[kind]);
  // Random, but never a long dry spell: each kind counts down kills to its next drop.
  TD.rollDrops = (g, f) => {
    if (f.bit) return;
    if (!g.due) g.due = { weapon: 3, power: gap('power') };          // the first parcel comes early
    if (f.def.boss) { TD.dropWeapon(g, f.x, f.y); TD.drop(g, 'power', f.x, f.y); return; }
    const step = 1 + (TD.crew(g) - 1) * 0.6;
    for (const kind of ['weapon', 'power']) {
      g.due[kind] -= step;
      if (g.due[kind] > 0) continue;
      g.due[kind] = gap(kind);
      if (kind === 'weapon') TD.dropWeapon(g, f.x, f.y); else TD.drop(g, 'power', f.x, f.y);
    }
  };
  TD.dropWeapon = (g, x, y) => {
    const w = TD.pick(TD.DROPS.filter((k) => k !== g.lastDrop));      // never the same parcel twice running
    g.lastDrop = w; TD.drop(g, 'weapon', x, y, w);
  };

  const levelUp = (p) => { const up = p.level < TD.MAX_LEVEL; if (up) p.level++; return up; };
  const TAKE = {
    button: (g, p) => {
      if (p.hull < p.maxHull) p.hull++; else TD.addScore(g, 300);
      TD.sfx('heal'); TD.fx.ring(g, p.x, p.y, 60, C.pickup, 0.3);
    },
    // Thread and power are shared by everyone: no stealing.
    thread: (g) => {
      TD.sfx('pick'); TD.addScore(g, 20);
      for (const q of g.players) {
        const was = q.rinse; q.rinse = Math.min(100, q.rinse + 5);
        if (was < 100 && q.rinse >= 100 && !q.gone) { TD.sfx('ready'); TD.fx.text(g, q.x, q.y - 44, 'Rinse ready', C.players[q.i], 20); }
      }
    },
    power: (g) => {
      TD.sfx('sew');
      for (const q of g.players) if (!q.gone) TD.fx.text(g, q.x, q.y - 44, levelUp(q) ? `Power ${q.level}` : 'Full power', C.players[q.i], 24);
    },
    // A new weapon keeps your power. The one you already hold gives one more.
    weapon: (g, p, k) => {
      const same = p.weapon === k.weapon, up = same && levelUp(p);
      p.weapon = k.weapon; p.cd = 0;
      TD.sfx('sew'); TD.fx.ring(g, p.x, p.y, 80, C.players[p.i], 0.35);
      TD.fx.text(g, p.x, p.y - 44, `${TD.WEAPONS[k.weapon].name}${up ? `, power ${p.level}` : ''}`, C.players[p.i], 24);
    },
  };

  TD.updatePickups = (g, dt) => {
    for (const k of g.pickups) {
      const parcel = k.kind === 'weapon';
      k.t += dt;
      k.vx *= 1 - 1.5 * dt; k.vy = Math.min(parcel ? 88 : 105, k.vy + 170 * dt);
      for (const p of g.players) {
        if (p.down) continue;
        const d = TD.dist(k, p);
        // Parcels never fly to you, so you can always leave one alone.
        if (!parcel && d < (g.firing ? 135 : 1200)) { const a = TD.angle(k, p); k.x += Math.cos(a) * 460 * dt; k.y += Math.sin(a) * 460 * dt; }
        if (d < (parcel ? 40 : 30)) { k.dead = true; if (g.net !== 'guest') TAKE[k.kind](g, p, k); break; }   // online, the host hands out rewards
      }
      k.x += k.vx * dt; k.y += k.vy * dt;
      if (k.y > TD.FLOOR + 30) k.dead = true;
    }
    TD.sweep(g.pickups);
  };

  // ---- Drawing ------------------------------------------------------------
  // Icons are shared by parcels and the HUD. Drawn about 30 units tall, centred.
  TD.weaponIcon = (c, id, x, y, s, col) => {
    c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = c.fillStyle = col; c.lineWidth = 3; c.lineJoin = c.lineCap = 'round';
    const L = (...p) => { c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); };
    const O = (a, b, r, fill) => { c.beginPath(); c.arc(a, b, r, 0, TAU); fill ? c.fill() : c.stroke(); };
    ({
      peg: () => { L([-6, 13], [-4, -13]); L([6, 13], [4, -13]); L([-8, 2], [8, 2]); },
      static: () => L([4, -15], [-6, 1], [5, 0], [-4, 15]),
      suds: () => { O(-4, 4, 9); O(8, -7, 5); O(9, 9, 2.5); },
      starch: () => { for (const a of [-6, 6]) { L([a, -14], [a, 14]); L([a - 4, -7], [a, -14], [a + 4, -7]); } },
      beam: () => { c.lineWidth = 8; L([0, -12], [0, 12]); c.lineWidth = 2.5; L([-10, -12], [-10, 12]); L([10, -12], [10, 12]); },
      spray: () => { for (const [a, b] of [[-12, -5], [0, -11], [12, -5]]) { O(a, b, 3.5, true); L([a * 0.6, b * 0.3 + 3], [0, 13]); } },
      seek: () => { L([-4, -14], [-4, 3], [8, 3], [12, 9], [6, 13], [-10, 13], [-12, 6], [-12, -14], [-4, -14]); L([-12, -8], [-4, -8]); },
      wave: () => { for (const q of [-9, 0, 9]) { c.beginPath(); c.moveTo(-13, q + 4); c.quadraticCurveTo(0, q - 7, 13, q + 4); c.stroke(); } },
    })[id]();
    c.restore();
  };
  TD.drawParcel = (c, k, t) => {
    c.save(); c.translate(k.x, k.y); c.rotate(Math.sin(k.t * 2.5) * 0.1);
    c.fillStyle = C.ink; c.beginPath(); c.roundRect(-27, -27, 54, 54, 12); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = C.pickup; c.beginPath(); c.roundRect(-21, -21, 42, 42, 8); c.fill();
    TD.weaponIcon(c, k.weapon, 0, 0, 1, C.ink); c.restore();
    c.font = `700 16px ${TD.FONT}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = C.ink; c.lineWidth = 4;
    c.strokeText(TD.WEAPONS[k.weapon].name, k.x, k.y + 46); c.fillStyle = '#fff'; c.fillText(TD.WEAPONS[k.weapon].name, k.x, k.y + 46);
  };
})();
