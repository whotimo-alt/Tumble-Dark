// Online play for up to four friends. One device hosts and runs the real game; the others connect
// straight to it (WebRTC, through the free PeerJS matching service) and join with a room code.
//
//   Host  -> guests: { k: 'start' } once per run, then { k: 's' } snapshots 20 times a second.
//   Guest -> host:   { k: 'i' } own position, dash, and running counts of hits and rinses.
//
// Each guest moves their own ship and judges their own hits, so lag never feels like an unfair death.
// The host decides everything else. Anything received is treated as untrusted numbers.
(() => {
  const LIB = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
  const PREFIX = 'tumble-dark-room-', LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', MAX = 4;
  const N = TD.net = {
    role: null, code: '', count: 1, inRun: false, MAX,
    onChange: () => {}, onStart: () => {}, onClosed: () => {},
  };
  let peer = null, hostConn = null, conns = [], timer = 0, ticks = 0;

  // ---- Connecting ---------------------------------------------------------
  const loadLib = () => new Promise((ok, no) => {
    if (window.Peer) return ok();
    const s = document.createElement('script');
    s.src = LIB; s.integrity = 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR'; s.crossOrigin = 'anonymous'; s.onload = ok;
    s.onerror = () => { s.remove(); no(new Error('Could not reach the matching service. Check your connection.')); };
    document.head.append(s);
  });
  const newCode = () => Array.from({ length: 5 }, () => TD.pick([...LETTERS])).join('');
  const explain = (e) => ({
    'peer-unavailable': 'No room with that code. Check it with your friend.',
    'browser-incompatible': 'This browser cannot play online.',
    network: 'Lost the matching service. Check your connection.',
  }[e && e.type] || 'Could not connect. Try again, or try another network.');
  const quit = (msg) => { N.leave(); N.onClosed(msg); };
  const tellCount = () => { N.count = 1 + conns.length; for (const c of conns) c.send({ k: 'lobby', n: N.count }); N.onChange(); };

  N.leave = () => {
    clearTimeout(timer);
    const p = peer; peer = null; hostConn = null; conns = [];
    N.role = null; N.code = ''; N.count = 1; N.inRun = false;
    if (p) p.destroy();
  };

  N.host = async () => {
    N.leave(); await loadLib();
    await new Promise((ok, no) => {
      const attempt = (left) => {
        const code = newCode(), p = new Peer(PREFIX + code);
        peer = p;
        p.on('open', () => { N.role = 'host'; N.code = code; ok(); N.onChange(); });
        p.on('connection', (c) => welcome(c));
        p.on('disconnected', () => { if (peer === p && !p.destroyed) p.reconnect(); });   // friends already here stay connected
        p.on('error', (e) => {
          if (e.type === 'unavailable-id' && left) { p.destroy(); attempt(left - 1); } else if (N.role !== 'host') { N.leave(); no(new Error(explain(e))); }
        });
      };
      attempt(3);
    });
  };
  const welcome = (c) => {
    c.on('open', () => {
      if (N.inRun || conns.length >= MAX - 1) { c.send({ k: 'no', why: N.inRun ? 'run' : 'full' }); setTimeout(() => c.close(), 500); return; }
      c.hits = c.rinses = 0; c.idx = -1; c.last = null;
      conns.push(c); TD.sfx('ready'); tellCount();
    });
    c.on('data', (m) => { if (m && m.k === 'i' && conns.includes(c)) c.last = m; });
    const gone = () => {
      if (!conns.includes(c)) return;
      conns = conns.filter((o) => o !== c);
      const g = N.world, p = g && N.inRun && g.players[c.idx];
      if (p) { p.gone = p.down = true; TD.fx.text(g, p.x, p.y - 40, `Player ${p.i + 1} left`, '#fff', 20); }
      tellCount();
    };
    c.on('close', gone); c.on('error', gone);
  };

  N.join = async (code) => {
    N.leave(); await loadLib();
    await new Promise((ok, no) => {
      const p = peer = new Peer();
      const fail = (msg) => { if (N.role === 'guest') return; N.leave(); no(new Error(msg)); };
      timer = setTimeout(() => fail('That took too long. Your network may block direct connections.'), 20000);
      p.on('error', (e) => fail(explain(e)));
      p.on('open', () => {
        const c = hostConn = p.connect(PREFIX + code, { reliable: true, serialization: 'json' });
        c.on('data', (m) => {
          if (!m || peer !== p) return;
          if (m.k === 'no') return fail(m.why === 'full' ? 'That room is full.' : 'They are in the middle of a run. Join when it ends.');
          if (m.k === 'lobby') {
            N.count = TD.clamp(+m.n || 1, 1, MAX); N.code = code;
            if (N.role !== 'guest') { clearTimeout(timer); N.role = 'guest'; ok(); }
            N.onChange();
          }
          if (m.k === 'start') {
            const n = TD.clamp(m.n | 0, 1, MAX);
            seq = { hits: 0, rinses: 0 };
            N.onStart({ net: 'guest', n, me: TD.clamp(m.me | 0, 0, n - 1), mode: Object.keys(TD.MODES).includes(m.mode) ? m.mode : 'normal' });
          }
          if (m.k === 's' && N.world) { try { apply(N.world, m); } catch (e) { console.warn('Skipped a bad update', e); } }
        });
        c.on('close', () => { if (peer === p && N.role === 'guest') quit('The host left the room.'); });
      });
    });
  };

  // ---- Host: collect guests' moves, send snapshots ------------------------
  let seen = {}, events = [], sounds = new Set();
  const num = (v, a, b) => (Number.isFinite(v) ? TD.clamp(v, a, b) : a);

  // Call before a run. Returns how many players it has.
  N.begin = (mode) => {
    N.inRun = true; ticks = 0; events = []; sounds.clear();
    seen = { b: new Map(), s: new Map(), u: new Map() };
    const n = 1 + conns.length;
    conns.forEach((c, i) => { c.idx = i + 1; c.last = null; c.hits = c.rinses = 0; c.send({ k: 'start', mode, n, me: i + 1 }); });
    return n;
  };
  N.hostIntents = (g, own) => {
    const out = g.players.map(() => ({ mx: 0, my: 0, dash: false, rinse: false }));
    out[0] = own;
    for (const c of conns) {
      const p = g.players[c.idx], m = c.last;
      if (!p || !m) continue;
      if (!p.down) {
        p.x = num(m.x, 26, TD.W - 26); p.y = num(m.y, 70, TD.FLOOR - 28); p.lean = num(m.l, -1, 1);
        const d = num(m.d, 0, 0.2);
        if (d > 0 && p.dashT <= 0) { TD.sfx('dash'); TD.fx.ring(g, p.x, p.y, 50, TD.COL.players[p.i], 0.25); }
        p.dashT = d; p.dashCd = num(m.c, 0, 2);
        if (m.h > c.hits) TD.hurtPlayer(g, p, true);
        out[c.idx].rinse = m.r > c.rinses;
      }
      c.hits = num(m.h, 0, 1e6); c.rinses = num(m.r, 0, 1e6);
    }
    return out;
  };

  // Record effects and sounds as they happen so guests see and hear them too.
  for (const name of ['burst', 'ring', 'arc', 'text', 'shake']) {
    const real = TD.fx[name];
    TD.fx[name] = (g, ...a) => {
      if (N.role === 'host' && g === N.world && events.length < 40) events.push([name, ...a.map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))]);
      real(g, ...a);
    };
  }
  const realSfx = TD.sfx;
  TD.sfx = (name) => { if (N.role === 'host' && N.inRun) sounds.add(name); realSfx(name); };

  const r1 = (v) => Math.round((v || 0) * 10) / 10, r2 = (v) => Math.round((v || 0) * 100) / 100, bit = (v) => (v ? 1 : 0);
  const TYPES = Object.keys(TD.FOES), UPS = Object.keys(TD.UPGRADES), OVER = [null, 'win', 'lose'];
  // What each chicken's drawing needs beyond the basics. Add a line here for a new enemy.
  const EXTRA = {
    sock: ['special', 'open', 'spat'], mitten: ['st'], snap: ['cd', 'spin'], iron: ['st'], lint: ['bit'], pillow: ['cd'],
    zip: ['hp', 'maxHp', 'st', 'curtain', 'odd', 'face'],
    tumbler: ['hp', 'maxHp', 'shield', 'phase', 'pt', 'door', 'glow', 'drum', 'suck'],
  };
  const TRAIL_STEP = 7;

  // Things that fly in straight lines are sent once when they appear and once when they go.
  let ids = 0;
  const delta = (key, list, pack) => {
    const known = seen[key], now = new Set(), add = [];
    for (const o of list) {
      if (o.dead) continue;
      if (!known.has(o)) { known.set(o, ++ids); add.push([ids, ...pack(o)]); }
      now.add(o);
    }
    const del = [];
    for (const [o, id] of known) if (!now.has(o)) { del.push(id); known.delete(o); }
    return add.length || del.length ? [add, del] : 0;
  };
  const KINDS = ['peg', 'bubble', 'lance', 'shard'];
  const OBJ = () => Object.keys(TD.OBJECTIVES);

  N.hostSend = (g) => {
    if (++ticks % 3 || !conns.length) return;
    const o = g.objective, F = g.fitting, w = g.wind;
    const m = {
      k: 's',
      w: [r2(g.t), g.step, g.score, g.bundle, r2(g.banner), bit(g.waveOver), OVER.indexOf(g.over), bit(g.firing), g.kills, g.hits, g.sides],
      p: g.players.map((p) => [r1(p.x), r1(p.y), r2(p.lean), p.hull, p.maxHull, r2(p.inv), r2(p.dashT), r2(p.dashCd), p.rinse, bit(p.down), r2(p.rescue), bit(p.gone), ...UPS.map((u) => p.up[u])]),
      f: g.foes.filter((f) => !f.dead).map((f) => {
        const a = [f.id, TYPES.indexOf(f.type), r1(f.x), r1(f.y), r1(f.r), r2(f.t), bit(f.flash > 0), bit(f.soak > 0), bit(f.stiff > 0), bit(f.rod > 0)];
        for (const k of EXTRA[f.type]) { const v = f[k]; a.push(typeof v === 'number' ? r2(v) : typeof v === 'string' ? v : bit(v)); }
        if (f.trail) a.push(f.trail.filter((_, i) => i % TRAIL_STEP === 0).flatMap((q) => [Math.round(q.x), Math.round(q.y)]));
        return a;
      }),
      b: delta('b', g.bullets, (b) => [r1(b.x), r1(b.y), r1(b.vx), r1(b.vy), b.r]),
      s: delta('s', g.shots, (s) => [KINDS.indexOf(s.kind), r1(s.x), r1(s.y), r1(s.vx), r1(s.vy), s.r, s.by, r2(s.life)]),
      u: delta('u', g.pickups, (u) => [bit(u.kind === 'button'), r1(u.x), r1(u.y), r1(u.vx), r1(u.vy)]),
      z: g.zones.map((z) => [r1(z.x), r1(z.y), r1(z.w), r1(z.h), r2(z.t), r2(z.warn), z.hot, bit(z.live), z.kind || '', z.side || 0]),
      h: g.sheets.map((s) => [r1(s.x), s.y, s.w, s.h, r1(s.v), r2(s.hit), s.ph, s.col]),
      d: w ? [w.dir, r2(w.t), w.dur] : 0,
      l: g.pull ? [r1(g.pull.x), r1(g.pull.y), g.pull.force] : 0,
      r: g.rinses.map((q) => [r1(q.x), r1(q.y), r1(q.r), q.by]),
      o: o ? [OBJ().indexOf(o.key), r1(o.x), r1(o.y), o.hp || 0, r2(o.flash), r2(o.left), bit(o.first)] : 0,
      g: F ? [r2(F.t), r2(F.end), F.sets.map((s) => [s.p.i, s.picked, r2(s.hold), s.on, s.opts.map((q) => UPS.indexOf(q.id))])] : 0,
      e: events, a: [...sounds],
    };
    events = []; sounds.clear();
    for (const c of conns) c.send(m);
  };

  // ---- Guest: apply snapshots, fly own ship, fill in the frames between ---
  let seq = { hits: 0, rinses: 0 };
  const n0 = (v) => (Number.isFinite(v) ? v : 0);

  const apply = (g, m) => {
    const [t, step, score, bundle, banner, waveOver, over, firing, kills, hits, sides] = m.w.map(n0);
    const gap = Math.max(0.017, t - (g.hostT === undefined ? t - 0.05 : g.hostT));
    if (Math.abs(g.t - t) > 0.4) g.t = t;
    Object.assign(g, { hostT: t, heard: performance.now(), step, score, bundle, banner, waveOver: !!waveOver, over: OVER[over] || null, firing: !!firing, kills, hits, sides });

    m.p.forEach((a, i) => {
      const p = g.players[i]; if (!p) return;
      const [x, y, lean, hull, maxHull, inv, dashT, dashCd, rinse, down, rescue, gone, ...up] = a.map(n0);
      const mine = i === g.me, was = p.down;
      Object.assign(p, { hull, maxHull, down: !!down, rescue, gone: !!gone, hx: x, hy: y });
      UPS.forEach((u, k) => { p.up[u] = up[k] | 0; });
      if (!mine || seq.rinseWait === undefined || performance.now() > seq.rinseWait) p.rinse = rinse;
      if (mine) {
        if (!p.placed || p.down) { p.x = x; p.y = y; p.placed = true; }
        if (was && !p.down) p.inv = 2.2;
      } else Object.assign(p, { lean, inv, dashT, dashCd });
    });

    const old = new Map(g.foes.map((f) => [f.id, f]));
    g.foes = m.f.map((a) => {
      const type = TYPES[a[1]], def = TD.FOES[type], [, , x, y, r, ft, flash, soak, stiff, rod] = a;
      let f = old.get(a[0]);
      const jump = !f || Math.hypot(x - f.tx, y - f.ty) > 260;
      if (!f) f = { id: a[0], type, def, ph: a[0], x, y, parts: null };
      f.nvx = jump ? 0 : (x - f.tx) / gap; f.nvy = jump ? 0 : (y - f.ty) / gap;
      if (jump) { f.x = x; f.y = y; }
      Object.assign(f, { tx: x, ty: y, r, t: ft, flash: flash ? 0.07 : 0, soak: soak ? 1 : 0, stiff: stiff ? 1 : 0, rod: rod ? 1 : 0 });
      EXTRA[type].forEach((k, i) => { f[k] = a[10 + i]; });
      if (type === 'zip') {
        const s = a[10 + EXTRA.zip.length], full = [];
        for (let i = 0; i < s.length / 2 - 1; i++) for (let k = 0; k < TRAIL_STEP; k++) full.push({ x: TD.lerp(s[i * 2], s[i * 2 + 2], k / TRAIL_STEP), y: TD.lerp(s[i * 2 + 1], s[i * 2 + 3], k / TRAIL_STEP) });
        full.push({ x: s[s.length - 2], y: s[s.length - 1] });
        f.goal = full; if (!f.trail || jump) f.trail = full.map((q) => ({ ...q }));
      }
      if (def.syncParts) def.syncParts(f);
      return f;
    });

    const patch = (list, d, make) => {
      if (!d) return list;
      const del = new Set(d[1]);
      return list.filter((o) => !del.has(o.id)).concat(d[0].map((a) => ({ id: a[0], ...make(a) })));
    };
    g.bullets = patch(g.bullets, m.b, ([, x, y, vx, vy, r]) => ({ x, y, vx, vy, r }));
    g.pickups = patch(g.pickups, m.u, ([, button, x, y, vx, vy]) => ({ kind: button ? 'button' : 'thread', x, y, vx, vy, t: 0 }));
    const me = g.players[g.me];
    g.shots = patch(g.shots, m.s, ([, kind, x, y, vx, vy, r, by, life]) => {
      const own = by === g.me && KINDS[kind] !== 'shard';             // draw own shots leaving the ship where it is now
      return { kind: KINDS[kind], x: own ? x + me.x - me.hx : x, y: own ? y + me.y - me.hy : y, vx, vy, r, by: TD.clamp(by | 0, 0, MAX - 1), life, ph: 0 };
    });
    g.zones = m.z.map(([x, y, w, h, zt, warn, hot, live, kind, side]) => ({ x, y, w, h, t: zt, warn, hot, live: !!live, kind, side }));
    g.sheets = m.h.map(([x, y, w, h, v, hit, ph, col]) => ({ x, y, w, h, v, hit, ph, col }));
    g.wind = m.d ? { dir: m.d[0], t: m.d[1], dur: m.d[2], force: g.wind ? g.wind.force : 0 } : null;
    g.hostPull = m.l ? { x: m.l[0], y: m.l[1], force: m.l[2] } : null;
    g.rinses = m.r.map(([x, y, r, by]) => ({ x, y, r, by: TD.clamp(by | 0, 0, MAX - 1) }));
    const key = m.o && OBJ()[m.o[0]];
    g.objective = key ? { key, def: TD.OBJECTIVES[key], x: m.o[1], y: m.o[2], hp: m.o[3], flash: m.o[4], left: n0(m.o[5]), first: m.o[6] } : null;
    g.fitting = m.g ? { t: m.g[0], end: m.g[1], sets: m.g[2].filter((s) => g.players[s[0]]).map(([i, picked, hold, on, opts]) => ({ p: g.players[i], picked, hold, on, opts: TD.labelSpots(g, i, opts.map((q) => UPS[q])) })) } : null;
    for (const [name, ...a] of m.e) if (['burst', 'ring', 'arc', 'text', 'shake'].includes(name)) TD.fx[name](g, ...a);
    for (const s of m.a) if (typeof s === 'string') TD.sfx(s);
  };

  N.guestStep = (g, dt, it) => {
    g.t += dt; g.banner -= dt; g.pull = g.hostPull || null;
    TD.updateHazards(g, dt); TD.updateBullets(g, dt);
    for (const f of g.foes) {
      f.t += dt; f.flash -= dt; if (f.cd !== undefined) f.cd -= dt; if (f.curtain !== undefined) f.curtain -= dt;
      f.tx += f.nvx * dt; f.ty += f.nvy * dt; f.x = TD.lerp(f.x, f.tx, 0.35); f.y = TD.lerp(f.y, f.ty, 0.35);
      if (f.goal) f.trail.forEach((q, i) => { q.x = TD.lerp(q.x, f.goal[i].x, 0.35); q.y = TD.lerp(q.y, f.goal[i].y, 0.35); });
      if (f.def.syncParts) f.def.syncParts(f);
    }
    for (const s of g.shots) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (s.kind === 'bubble') s.vy *= 1 - 1.5 * dt; if (s.life <= 0 || s.y < -50) s.dead = true; }
    TD.sweep(g.shots);
    for (const w of g.rinses) w.r += 1500 * dt;
    if (g.objective && g.objective.key === 'basket') g.objective.x += 78 * dt;
    if (g.fitting) g.fitting.t += dt;

    for (const p of g.players) {
      if (p.i !== g.me) { if (p.hx !== undefined) { p.x = TD.lerp(p.x, p.hx, 0.3); p.y = TD.lerp(p.y, p.hy, 0.3); } p.inv = Math.max(0, p.inv - dt); continue; }
      p.inv = Math.max(0, p.inv - dt);
      if (p.down || !p.placed) continue;
      TD.movePlayer(g, p, it, dt);
      if (it.rinse && p.rinse >= 100) { seq.rinses++; p.rinse = 0; p.inv = Math.max(p.inv, 0.8); seq.rinseWait = performance.now() + 600; }
      if (p.inv <= 0 && p.dashT <= 0 && !g.over) {
        const h = TD.findHit(g, p);
        if (h) { seq.hits++; p.inv = 1.9; if (h.b) h.b.dead = true; TD.sfx('hurt'); TD.fx.shake(g, 10); }
      }
    }
    TD.updatePickups(g, dt); TD.fx.update(g, dt);
    if (++ticks % 2 === 0 && hostConn && hostConn.open) {
      const p = g.players[g.me];
      hostConn.send({ k: 'i', x: r1(p.x), y: r1(p.y), l: r2(p.lean), d: r2(Math.max(0, p.dashT)), c: r2(Math.max(0, p.dashCd)), h: seq.hits, r: seq.rinses });
    }
  };
  // Seconds since the host was last heard from.
  N.silence = (g) => (g.net === 'guest' && g.heard ? (performance.now() - g.heard) / 1000 : 0);
})();
