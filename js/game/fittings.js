// Fittings: upgrades chosen in flight by hovering on a hanging care label.
(() => {
  const C = TD.COL, S = TD.spr, TAU = TD.TAU;
  const W = 190, H = 206, DWELL = 0.65;

  // On one screen each player gets half of it. Online, everyone has the middle of their own screen.
  TD.labelSpots = (g, i, picks) => {
    const mid = g.coop ? (i ? 960 : 320) : 640, gap = g.coop ? 203 : 250;
    return picks.map((id, k) => ({ id, x: mid + (k - 1) * gap, y: 300 }));
  };
  const LIMIT = 25;                                      // online only: nobody can hold up the others for ever
  TD.startFitting = (g, first) => {
    g.fitting = { t: 0, end: 0, sets: g.players.filter((p) => !p.gone).map((p) => ({ p, picked: -1, hold: 0, on: -1, opts: TD.labelSpots(g, p.i, TD.offer(p.up, first)) })) };
  };
  TD.applyUpgrade = (p, id) => {
    p.up[id]++; p.fits++;                                      // every fitting also firms up the base gun
    if (id === 'button') { p.maxHull++; p.hull = p.maxHull; }
  };
  // Returns true once everyone has chosen and the labels are gone.
  TD.updateFitting = (g, dt) => {
    const F = g.fitting; F.t += dt;
    if (F.t < 0.7) return false;
    let all = true;
    for (const s of F.sets) {
      if (s.picked >= 0 || s.p.gone) continue;
      all = false;
      const late = g.net && F.t > LIMIT;
      const on = late ? 0 : s.opts.findIndex((o) => Math.abs(s.p.x - o.x) < W / 2 && Math.abs(s.p.y - o.y) < H / 2 + 8);
      if (on !== s.on) { s.on = on; s.hold = 0; if (on >= 0) TD.sfx('ui'); }
      if (on >= 0 && ((s.hold += dt) >= DWELL || late)) {
        const o = s.opts[on]; s.picked = on; TD.applyUpgrade(s.p, o.id);
        TD.sfx('sew'); TD.fx.burst(g, o.x, o.y, C.players[s.p.i], 26, 330, 6); TD.fx.ring(g, o.x, o.y, 130, C.players[s.p.i], 0.4);
        TD.fx.text(g, s.p.x, s.p.y - 50, `${TD.UPGRADES[o.id].name} sewn on`, C.players[s.p.i], 24);
      }
    }
    if (all) F.end += dt;
    return F.end > 0.8;
  };

  // Icons are reused by the HUD.
  TD.upgradeIcon = (c, id, x, y, s, col) => {
    c.save(); c.translate(x, y); c.scale(s, s); c.strokeStyle = c.fillStyle = col; c.lineWidth = 3; c.lineJoin = c.lineCap = 'round';
    const L = (...p) => { c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); };
    const O = (a, b, r, fill) => { c.beginPath(); c.arc(a, b, r, 0, TAU); fill ? c.fill() : c.stroke(); };
    const bolt = () => L([4, -15], [-6, 1], [5, 0], [-4, 15]);
    const needle = (a = 0) => { L([a, -15], [a, 15]); L([a - 4, -8], [a, -15], [a + 4, -8]); };
    ({
      static: bolt, suds: () => { O(-4, 4, 9); O(8, -7, 5); O(9, 9, 2.5); }, starch: () => { needle(-6); needle(6); },
      livewash: () => { O(0, 0, 15); c.scale(0.62, 0.62); bolt(); }, rod: () => { needle(-7); c.translate(7, 2); c.scale(0.75, 0.75); bolt(); },
      stiffrinse: () => { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + Math.PI / 2; L([Math.cos(a) * 15, Math.sin(a) * 15], [-Math.cos(a) * 15, -Math.sin(a) * 15]); } O(0, 0, 6); },
      spool: () => { L([-10, -13], [10, -13]); L([-10, 13], [10, 13]); for (const q of [-6, 0, 6]) L([-7, q], [7, q - 3]); },
      button: () => { O(0, 0, 14); for (const [a, b] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) O(a, b, 2, true); },
      softener: () => { L([-14, -7], [2, -7]); L([-10, 0], [6, 0]); L([-14, 7], [2, 7]); L([6, -9], [14, 0], [6, 9]); },
      trap: () => { c.beginPath(); c.arc(0, -2, 11, 0, Math.PI); c.stroke(); L([-11, -2], [-11, -12]); L([11, -2], [11, -12]); },
    })[id]();
    c.restore();
  };
  const wrap = (c, text, x, y, w, lh) => {
    let line = '';
    for (const word of text.split(' ')) { if (c.measureText(line + word).width > w) { c.fillText(line.trim(), x, y); y += lh; line = ''; } line += word + ' '; }
    c.fillText(line.trim(), x, y);
  };

  TD.drawFitting = (c, g) => {
    const F = g.fitting; if (!F) return;
    const e = 1 - Math.pow(1 - TD.clamp(F.t / 0.7, 0, 1), 3);
    const mine = g.net ? F.sets.filter((s) => s.p.i === g.me) : F.sets;
    for (const s of mine) {
      const col = C.players[s.p.i];
      s.opts.forEach((o, k) => {
        const u = TD.UPGRADES[o.id], lvl = s.p.up[o.id], on = s.on === k && s.picked < 0;
        if (s.picked >= 0 && s.picked !== k) return;
        const y = TD.lerp(-140, o.y, e) - (s.picked === k ? F.end * 600 : 0);
        c.save(); c.translate(o.x, y); c.rotate(Math.sin(g.t * 1.8 + k) * 0.015); if (on) c.scale(1.04, 1.04);
        c.strokeStyle = 'rgba(244,236,216,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -H / 2); c.lineTo(0, -800); c.stroke();
        S.felt(c, S.round(-W / 2, -H / 2, W, H, 10), C.label, 'rgba(34,49,58,.35)', 0.94);
        c.fillStyle = u.kind === 'blend' ? '#7f4a86' : u.kind === 'thread' ? '#1d5b70' : '#5b6a70';
        c.beginPath(); c.arc(0, -62, 27, 0, TAU); c.fill(); TD.upgradeIcon(c, o.id, 0, -62, 1, '#fff');
        c.textAlign = 'center'; c.fillStyle = C.labelInk; c.font = `700 25px ${TD.FONT}`; c.fillText(u.name, 0, -10);
        const shown = s.picked === k ? lvl - 1 : lvl;
        c.font = `600 16px ${TD.FONT}`; c.fillStyle = '#4c5b62';
        c.fillText(u.kind === 'blend' ? 'Blend' : u.max > 1 ? `Level ${shown + 1} of ${u.max}` : 'Trim', 0, 11);
        c.font = `500 17px ${TD.FONT}`; c.fillStyle = C.labelInk; wrap(c, u.text[Math.min(shown, u.text.length - 1)], 0, 36, W - 26, 19);
        if (u.vs) { c.font = `700 16px ${TD.FONT}`; c.fillStyle = '#1d5b70'; c.fillText(`Strong against ${u.vs.toLowerCase()}`, 0, 88); }
        if (on) { c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.roundRect(-W / 2 - 6, -H / 2 - 6, W + 12, H + 12, 14); c.setLineDash([(2 * (W + H)) * s.hold / DWELL, 2000]); c.stroke(); c.setLineDash([]); }
        c.restore();
      });
    }
    const choosing = mine.some((s) => s.picked < 0);
    if (choosing || F.sets.some((s) => s.picked < 0 && !s.p.gone)) {
      c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = `700 25px ${TD.FONT}`; c.globalAlpha = e;
      c.fillText(!choosing ? 'Waiting for your friends to choose' : `Fly into a label and hold to sew it on${g.net && F.t > LIMIT - 10 ? ` (${Math.max(0, Math.ceil(LIMIT - F.t))})` : ''}`, 640, 470); c.globalAlpha = 1;
    }
  };
})();
