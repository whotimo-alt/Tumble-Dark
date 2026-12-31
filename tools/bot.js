// Balance check: a simple dodging bot plays whole stages with no rendering.
// Not loaded by the game. In the browser console, with the game open over http:
//   s = document.createElement('script'); s.src = 'tools/bot.js'; document.head.append(s)
//   TD.simulate({ mode: 'normal' }, 0)     // second argument: which label it always picks (0 to 2)
(() => {
  TD.bot = (g, p) => {
    if (g.fitting) {
      const o = g.fitting.sets.find((s) => s.p === p).opts[p.botPick % 3];
      return { mx: 0, my: 0, target: { x: o.x, y: o.y + 60 }, dash: false, rinse: false };
    }
    const foes = g.foes.filter((f) => !f.dead), low = foes.slice().sort((a, b) => b.y - a.y)[0];
    let best = null, bs = 1e9;
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI / 4, m = i < 8 ? 1 : 0; let s = 0;
      for (const T of [0.1, 0.22, 0.4, 0.6]) {
        const x = TD.clamp(p.x + Math.cos(a) * m * 440 * T, 26, 1254), y = TD.clamp(p.y + Math.sin(a) * m * 440 * T, 70, 628);
        for (const b of g.bullets) { const d = Math.hypot(b.x + b.vx * T - x, b.y + b.vy * T - y); if (d < 46) s += (46 - d) * (1.2 - T) * 3; }
        for (const f of foes) for (const q of TD.partsOf(f)) { const d = Math.hypot(q.x - x, q.y - y) - q.r; if (d < 60) s += (60 - d) * 4; }
        for (const z of g.zones) if (x > z.x - 20 && x < z.x + z.w + 20 && y > z.y - 20 && y < z.y + z.h + 20) s += 60;
        s += Math.abs(y - 560) * 0.03 + (low ? Math.abs(low.x - x) * 0.02 : 0) + (x < 80 || x > 1200 ? 4 : 0);
      }
      if (s < bs) { bs = s; best = { mx: Math.cos(a) * m, my: Math.sin(a) * m }; }
    }
    return { ...best, target: null, dash: bs > 420, rinse: p.hull <= 2 || foes.some((f) => f.def.boss) };
  };

  // On death the bot is revived with one hull and the death is logged, so every step gets measured.
  TD.simulate = (opts, pick, maxT = 900) => {
    const g = TD.newWorld(opts), log = [];
    g.players.forEach((p, i) => { p.botPick = pick + i; });
    let step = -1, t0 = 0, h0 = 0, bullets = 0, deaths = 0;
    for (let k = 0; g.over !== 'win' && g.t < maxT && k < 60 * maxT * 1.3; k++) {
      TD.stepWorld(g, 1 / 60, g.players.map((p) => TD.bot(g, p)));
      bullets = Math.max(bullets, g.bullets.length);
      if (g.over === 'lose') { deaths++; log.push(`died@${g.step}`); g.over = null; g.players.forEach((p) => TD.revive(g, p, 9)); }
      if (g.step !== step) { if (step >= 0) log.push(`${step}: ${Math.round(g.t - t0)}s ${g.hits - h0}hit`); step = g.step; t0 = g.t; h0 = g.hits; }
    }
    return { result: g.over || 'stuck', time: Math.round(g.t), hits: g.hits, deaths, kills: g.kills, sides: g.sides, score: g.score, bullets, up: JSON.stringify(g.players.map((p) => p.up)), log: log.join(' | '), left: g.over ? '' : g.foes.map((f) => `${f.type}@${f.x | 0},${f.y | 0}`).join(' ') };
  };
})();
