// Particles and short-lived visuals. Purely cosmetic: nothing here affects play.
(() => {
  const MAX = 320;
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FX = TD.fx = {};
  const add = (g, p) => { p.max = p.life; if (g.fx.length >= MAX) g.fx.shift(); g.fx.push(p); };

  FX.burst = (g, x, y, col, n = 10, speed = 220, size = 5) => {
    for (let i = 0; i < n; i++) {
      const a = TD.rand(TD.TAU), s = TD.rand(0.3, 1) * speed;
      add(g, { kind: 'bit', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, a, spin: TD.rand(-8, 8), size: TD.rand(0.5, 1) * size, col, life: TD.rand(0.3, 0.7) });
    }
  };
  FX.ring = (g, x, y, r, col, life = 0.3) => add(g, { kind: 'ring', x, y, r, col, life });
  FX.spark = (g, x, y, strong) => add(g, { kind: 'spark', x, y, a: TD.rand(TD.TAU), size: strong ? 17 : 8, col: '#ffffff', life: strong ? 0.16 : 0.09 });
  FX.arc = (g, x1, y1, x2, y2, col) => {
    const pts = [[x1, y1]], n = Math.max(3, Math.hypot(x2 - x1, y2 - y1) / 24 | 0);
    for (let i = 1; i < n; i++) pts.push([TD.lerp(x1, x2, i / n) + TD.rand(-9, 9), TD.lerp(y1, y2, i / n) + TD.rand(-9, 9)]);
    pts.push([x2, y2]);
    add(g, { kind: 'arc', pts, col, life: 0.14 });
  };
  FX.text = (g, x, y, text, col = '#fff', size = 20) => add(g, { kind: 'text', x: TD.clamp(x, 90, TD.W - 90), y: Math.max(40, y), text, col, size, life: 1.1 });
  FX.shake = (g, amt) => { if (!reduced) g.shake = Math.min(14, Math.max(g.shake, amt)); };

  FX.update = (g, dt) => {
    for (const p of g.fx) {
      p.life -= dt;
      if (p.life <= 0) { p.dead = true; continue; }
      if (p.kind === 'bit') { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy = p.vy * 0.95 + 90 * dt; p.a += p.spin * dt; }
      if (p.kind === 'text') p.y -= 34 * dt;
    }
    TD.sweep(g.fx);
    g.shake = Math.max(0, g.shake - 34 * dt);
  };

  FX.draw = (c, g, texts) => {
    for (const p of g.fx) {
      if ((p.kind === 'text') !== texts) continue;
      const k = p.life / p.max;
      c.globalAlpha = Math.min(1, k * 1.6);
      if (p.kind === 'bit') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = p.col;
        c.fillRect(-p.size, -p.size * 0.3, p.size * 2, p.size * 0.6); c.restore();
      } else if (p.kind === 'ring') {
        c.globalAlpha = k * 0.7; c.strokeStyle = p.col; c.lineWidth = 2 + 4 * k;
        c.beginPath(); c.arc(p.x, p.y, p.r * (1.1 - k * 0.6), 0, TD.TAU); c.stroke();
      } else if (p.kind === 'spark') {
        c.strokeStyle = p.col; c.lineWidth = 3; c.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = p.a + i * TD.TAU / 4;
          c.moveTo(p.x + Math.cos(a) * 3, p.y + Math.sin(a) * 3); c.lineTo(p.x + Math.cos(a) * p.size, p.y + Math.sin(a) * p.size);
        }
        c.stroke();
      } else if (p.kind === 'arc') {
        c.beginPath(); p.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.strokeStyle = p.col; c.lineWidth = 6; c.globalAlpha = k * 0.45; c.stroke();
        c.strokeStyle = '#fff'; c.lineWidth = 2; c.globalAlpha = k; c.stroke();
      } else if (p.kind === 'text') {
        c.font = `700 ${p.size}px ${TD.FONT}`; c.textAlign = 'center';
        c.strokeStyle = TD.COL.ink; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeText(p.text, p.x, p.y);
        c.fillStyle = p.col; c.fillText(p.text, p.x, p.y);
      }
    }
    c.globalAlpha = 1;
  };
})();
