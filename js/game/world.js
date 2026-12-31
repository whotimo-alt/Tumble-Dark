// One run of the game: state, the stage director, the step order and the draw order.
(() => {
  const S = TD.spr;

  // opts: { coop, mode, step, snapshot, net, n, me }. net is 'host' or 'guest' in an online run.
  TD.newWorld = (opts) => {
    const g = {
      t: 0, coop: !!opts.coop, net: opts.net || null, me: opts.me || 0, n: opts.n || (opts.coop ? 2 : 1), modeKey: opts.mode || 'normal', mode: TD.MODES[opts.mode || 'normal'], stage: TD.STAGES[0],
      players: [], shots: [], foes: [], bullets: [], zones: [], pickups: [], sheets: [], rinses: [], fx: [],
      wind: null, pull: null, objective: null, fitting: null, firing: false,
      score: 0, bundle: 0, bundleT: 0, kills: 0, hits: 0, sides: 0, shake: 0, hitstop: 0,
      step: -1, st: 0, queue: [], waveOver: false, banner: 0, over: null, god: !!opts.god, snapshot: null,
    };
    if (!opts.demo) {
      g.players = Array.from({ length: g.n }, (_, i) => TD.newPlayer(g, i));
      if (g.net === 'guest') return g;                    // the host sends everything else
      if (g.net) for (const p of g.players) p.remote = p.i > 0;
      if (opts.snapshot) opts.snapshot.slice(0, g.n).forEach((s, i) => { const p = g.players[i]; p.up = { ...s.up }; p.fits = s.fits; p.maxHull = p.hull = s.maxHull; p.rinse = Math.max(50, s.rinse); });
      enterStep(g, opts.step || 0);
    }
    return g;
  };

  // ---- Director -----------------------------------------------------------
  function enterStep(g, n) {
    const step = g.stage.steps[n];
    g.step = n; g.st = 0; g.waveOver = false; g.objective = null;
    if (!step) { g.over = 'win'; return; }
    for (const p of g.players) if (p.down) TD.revive(g, p, 2);
    if (step.type === 'fit') { g.firing = false; TD.startFitting(g, step.first); return; }
    g.snapshot = { step: n, players: g.players.map((p) => ({ up: { ...p.up }, fits: p.fits, maxHull: p.maxHull, rinse: p.rinse })) };
    g.queue = TD.crowd(step.events, TD.crew(g)).slice().sort((a, b) => a.t - b.t);
    g.firing = true; g.banner = 2.4; TD.audio.intensity = step.music;
    if (step.boss) TD.sfx('warn');
  }
  const trigger = (g, e) => {
    if (e.foe) { const { t, foe, ...props } = e; TD.spawn(g, foe, props); }
    else if (e.hazard) TD.HAZARDS[e.hazard](g, e);
    else if (e.objective) TD.startObjective(g, e.objective);
  };
  const direct = (g, dt) => {
    const step = g.stage.steps[g.step]; if (!step) return;
    g.st += dt;
    if (step.type === 'fit') { if (TD.updateFitting(g, dt)) { g.fitting = null; enterStep(g, g.step + 1); } return; }
    while (g.queue.length && g.queue[0].t <= g.st) trigger(g, g.queue.shift());
    // Good players are never left waiting: an empty arena pulls the next group forward.
    if (g.queue.length && !g.foes.length && g.queue[0].t - g.st > 0.8) g.st = g.queue[0].t - 0.8;
    if (!g.waveOver && !g.queue.length && !g.foes.length && !g.objective) {
      g.waveOver = true; g.clearT = step.boss ? 2.6 : 1.3; g.firing = false;
      for (const b of g.bullets) b.dead = true;
      TD.addScore(g, 500);
    }
    if (g.waveOver && (g.clearT -= dt) <= 0) enterStep(g, g.step + 1);
  };

  // ---- Step ---------------------------------------------------------------
  TD.stepWorld = (g, dt, intents) => {
    if (g.hitstop > 0) { g.hitstop -= dt; TD.fx.update(g, dt * 0.3); return; }
    g.t += dt; g.pull = null; g.banner -= dt;
    if (g.bundle && (g.bundleT -= dt) <= 0) { g.bundle = Math.max(0, g.bundle - 8); g.bundleT = 1.2; }
    direct(g, dt);
    TD.updateHazards(g, dt);
    TD.updateFoes(g, dt);
    TD.updateBullets(g, dt);
    if (g.objective) { g.objective.def.update(g.objective, g, dt); if (g.objective.dead) g.objective = null; }
    g.players.forEach((p, i) => TD.updatePlayer(g, p, intents[i], dt));
    TD.updateShots(g, dt);
    TD.updatePickups(g, dt);
    TD.fx.update(g, dt);
    if (g.players.length && !TD.alive(g).length && !g.over) g.over = 'lose';
  };

  // ---- Draw: order is a readability rule. Danger is always on top. --------
  TD.drawWorld = (c, g) => {
    S.backdrop(c, g.t);
    c.save();
    if (g.shake > 0.3) c.translate(TD.rand(-g.shake, g.shake) * 0.6, TD.rand(-g.shake, g.shake) * 0.6);
    TD.drawZones(c, g);
    TD.drawShots(c, g);
    TD.drawHazards(c, g);
    TD.drawFoes(c, g);
    if (g.objective) g.objective.def.draw(c, g.objective, g);
    TD.fx.draw(c, g, false);
    TD.drawFitting(c, g);
    for (const k of g.pickups) S.pickup(c, k);
    for (const p of g.players) if (!p.gone) S.player(c, p, g.t);
    if (g.net) for (const p of g.players) if (!p.gone) {
      c.font = `700 15px ${TD.FONT}`; c.textAlign = 'center'; c.globalAlpha = 0.8; c.fillStyle = TD.COL.players[p.i];
      c.fillText(p.i === g.me ? 'You' : `P${p.i + 1}`, p.x, p.y + 52); c.globalAlpha = 1;
    }
    for (const b of g.bullets) S.bullet(c, b);
    TD.fx.draw(c, g, true);
    c.restore();
    if (g.players.length) TD.drawHud(c, g);
  };
})();
