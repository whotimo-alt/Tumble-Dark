// HUD: a sewn strip under the arena, one corner per player, wave and score between them.
(() => {
  const C = TD.COL, S = TD.spr, TAU = TD.TAU;
  const font = (w, s, f = TD.FONT) => `${w} ${s}px ${f}`;

  const button = (c, x, y, full, col) => {
    c.fillStyle = full ? col : 'rgba(255,255,255,.1)'; c.beginPath(); c.arc(x, y, 10, 0, TAU); c.fill();
    c.strokeStyle = full ? '#fff' : 'rgba(255,255,255,.3)'; c.lineWidth = 1.5; c.stroke();
    if (full) { c.fillStyle = C.ink; for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { c.beginPath(); c.arc(x + a, y + b, 1.7, 0, TAU); c.fill(); } }
  };
  const corner = (c, p, right, g) => {
    const col = C.players[p.i], dir = right ? -1 : 1, x0 = right ? TD.W - 24 : 24, top = TD.FLOOR + 21;
    for (let i = 0; i < p.maxHull; i++) button(c, x0 + dir * (10 + i * 25), top, i < p.hull && !p.down, col);
    // Rinse meter and dash meter, aligned under the hull buttons.
    const w = 150, bx = right ? x0 - w : x0, full = p.rinse >= 100;
    c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.roundRect(bx, top + 17, w, 11, 5); c.fill();
    c.fillStyle = full && Math.floor(g.t * 5) % 2 ? '#fff' : col; c.beginPath(); c.roundRect(right ? bx + w * (1 - p.rinse / 100) : bx, top + 17, w * p.rinse / 100, 11, 5); c.fill();
    const dr = TD.dashReady(p);
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(bx, top + 32, w, 4); c.fillStyle = dr >= 1 ? '#fff' : 'rgba(255,255,255,.5)'; c.fillRect(right ? bx + w * (1 - dr) : bx, top + 32, w * dr, 4);
    c.font = font(600, 15); c.textAlign = right ? 'right' : 'left'; c.fillStyle = '#d9e8ea';
    c.fillText(full ? (g.coop ? (p.i ? 'Rinse: Enter' : 'Rinse: E') : 'Rinse: E or click') : 'Rinse', x0 + dir * (w + 9), top + 28);
    // Weapon in hand and its power
    const wx = x0 + dir * 312;
    TD.weaponIcon(c, p.weapon, wx, top + 9, 0.95, '#fff');
    c.font = font(700, 18); c.fillStyle = '#fff'; c.fillText(TD.WEAPONS[p.weapon].name, wx + dir * 24, top + 7);
    for (let i = 0; i < TD.MAX_LEVEL; i++) { c.fillStyle = i < p.level ? col : 'rgba(255,255,255,.16)'; c.fillRect(right ? wx - 24 - i * 17 - 14 : wx + 24 + i * 17, top + 15, 14, 7); }
  };

  // Online friends, small, along the right of the strip.
  const friends = (c, g) => {
    g.players.filter((p) => p.i !== g.me).forEach((p, k) => {
      const x = TD.W - 160 - k * 165, y = TD.FLOOR + 24, col = C.players[p.i];
      c.textAlign = 'left'; c.font = font(700, 17); c.fillStyle = col; c.globalAlpha = p.gone ? 0.4 : 1; c.fillText(`P${p.i + 1}`, x, y + 5);
      if (p.gone || p.down) { c.font = font(600, 15); c.fillStyle = '#fff'; c.fillText(p.gone ? 'Left' : 'Tangled', x + 30, y + 5); c.globalAlpha = 1; return; }
      for (let i = 0; i < p.maxHull; i++) { c.fillStyle = i < p.hull ? col : 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(x + 36 + i * 17, y, 6, 0, TAU); c.fill(); }
      TD.weaponIcon(c, p.weapon, x + 122, y + 1, 0.6, '#fff');
      c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x, y + 17, 130, 5); c.fillStyle = p.rinse >= 100 ? '#fff' : col; c.fillRect(x, y + 17, 1.3 * Math.min(100, p.rinse), 5);
    });
  };

  TD.drawHud = (c, g) => {
    const F = TD.FLOOR, step = g.stage.steps[g.step];
    c.fillStyle = '#0c2029'; c.fillRect(0, F, TD.W, TD.H - F);
    c.strokeStyle = '#5b8794'; c.lineWidth = 2; c.setLineDash([12, 7]); c.beginPath(); c.moveTo(0, F + 4); c.lineTo(TD.W, F + 4); c.stroke(); c.setLineDash([]);
    corner(c, g.players[g.me], false, g);
    if (g.net) friends(c, g); else if (g.players[1]) corner(c, g.players[1], true, g);
    const mid = g.coop || g.net, sx = mid ? 640 : TD.W - 24, m = TD.mult(g);
    c.textAlign = mid ? 'center' : 'right'; c.fillStyle = '#fff'; c.font = font(700, 30); c.fillText(g.score.toLocaleString('en-US'), sx, F + 34);
    c.font = font(600, 15); c.fillStyle = m > 1 ? '#fff' : '#9fb8bf'; c.fillText(`Bundle x${m}`, sx, F + 53);
    if (g.net && !g.over && TD.net.silence(g) > 2) { c.textAlign = 'center'; c.font = font(700, 28); c.fillStyle = '#fff'; c.fillText('Waiting for the host', 640, 330); }
    if (!step) return;

    // Stage progress: one stitch per wave.
    const waves = g.stage.steps;
    waves.forEach((w, i) => { c.fillStyle = i < g.step ? '#fff' : i === g.step ? C.pickup : 'rgba(255,255,255,.25)'; c.beginPath(); c.roundRect(TD.W / 2 - waves.length * 13 + i * 26 + 3, 12, w.boss ? 20 : 20, w.boss ? 9 : 4, 2); c.fill(); });

    // Boss bar, one block per phase.
    const boss = g.foes.find((f) => f.def.boss);
    if (boss) {
      const w = 620, x = 640 - w / 2, n = boss.type === 'tumbler' ? 3 : 1;
      c.fillStyle = C.ink; c.beginPath(); c.roundRect(x - 4, 26, w + 8, 17, 6); c.fill();
      c.fillStyle = boss.shield ? '#7d939b' : '#e6748a'; c.beginPath(); c.roundRect(x, 30, w * Math.max(0, boss.hp / boss.maxHp), 9, 4); c.fill();
      c.fillStyle = C.ink; for (let i = 1; i < n; i++) c.fillRect(x + w * i / n - 2, 28, 4, 13);
    } else if (g.objective) {
      c.font = font(700, 19); const s = g.objective.def.text(g.objective), w = c.measureText(s).width + 36;
      c.fillStyle = 'rgba(11,26,34,.85)'; c.beginPath(); c.roundRect(640 - w / 2, 27, w, 31, 15); c.fill();
      c.strokeStyle = C.pickup; c.lineWidth = 2; c.stroke(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(s, 640, 49);
    }

    if (g.banner > 0) {
      const k = Math.min(1, g.banner * 2, (2.4 - g.banner) * 5);
      c.globalAlpha = k; c.textAlign = 'center'; c.lineJoin = 'round';
      c.font = font(400, 46, TD.FONT_BIG); c.strokeStyle = C.ink; c.lineWidth = 10; c.strokeText(step.name, 640, 380); c.fillStyle = C.label; c.fillText(step.name, 640, 380);
      c.globalAlpha = 1;
    }
    if (g.waveOver && !step.boss) { c.textAlign = 'center'; c.font = font(700, 26); c.fillStyle = '#fff'; c.fillText('Wave clear', 640, 380); }

    // Controls reminder at the very start only.
    if (g.step === 0 && g.t < 9) {
      c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = font(700, 22); c.fillText('Catch the parcels chickens drop to change your weapon.', 640, 470);
      c.textAlign = 'center'; c.fillStyle = '#d9e8ea'; c.font = font(600, 20);
      const touch = matchMedia('(pointer: coarse)').matches;
      if (g.coop) { c.fillText('WASD, dash Space, rinse E', 320, 510); c.fillText('Arrows, dash right Shift, rinse Enter', 960, 510); }
      else c.fillText(touch ? `${TD.dragMode() ? 'Drag' : 'Hold your thumb down and push'} to fly. Tap a second finger to dash.` : 'Mouse or WASD to fly. Space or right click to dash. Your guns fire themselves.', 640, 502);
    }
  };
})();
