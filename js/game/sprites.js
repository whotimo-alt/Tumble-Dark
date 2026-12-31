// Felt-applique drawing kit: cloth shapes, the shared chicken, the ship, bullets, backdrop.
(() => {
  const C = TD.COL, TAU = TD.TAU;
  TD.FONT = '"Barlow Semi Condensed", "Arial Narrow", sans-serif';
  TD.FONT_BIG = '"Alfa Slab One", Georgia, serif';
  const S = TD.spr = {};
  const ROSE = '#b9566b', BEAK = '#d8a650';

  // A cloth patch: drop shadow, fill, dark edge, running stitch just inside.
  S.felt = (c, path, fill, stitch = 'rgba(255,255,255,.5)', inset = 0.86) => {
    c.save(); c.translate(2, 5); c.beginPath(); path(c); c.fillStyle = 'rgba(4,14,20,.35)'; c.fill(); c.restore();
    c.beginPath(); path(c); c.fillStyle = fill; c.fill();
    c.strokeStyle = 'rgba(8,22,30,.55)'; c.lineWidth = 2; c.setLineDash([]); c.stroke();
    if (stitch) {
      c.save(); c.scale(inset, inset); c.beginPath(); path(c); c.restore();
      c.setLineDash([4, 4]); c.lineWidth = 1.5; c.strokeStyle = stitch; c.stroke(); c.setLineDash([]);
    }
  };
  S.circle = (r, x = 0, y = 0) => (c) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); };
  S.round = (x, y, w, h, r) => (c) => c.roundRect(x, y, w, h, r);

  S.eyes = (c, x, y, r, look = [0, 0.3], mood = 'open') => {
    for (const s of [-1, 1]) {
      if (mood === 'sleep') {
        c.strokeStyle = '#2a2024'; c.lineWidth = r * 0.35; c.beginPath(); c.arc(x + s * r * 1.15, y, r * 0.8, 0.2, Math.PI - 0.2); c.stroke();
        continue;
      }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x + s * r * 1.05, y, r, 0, TAU); c.fill();
      c.lineWidth = 1.2; c.strokeStyle = 'rgba(8,22,30,.6)'; c.stroke();
      c.fillStyle = '#16181d'; c.beginPath(); c.arc(x + s * r * 1.05 + look[0] * r * 0.45, y + look[1] * r * 0.45, r * 0.52, 0, TAU); c.fill();
      if (mood === 'angry') {
        c.strokeStyle = '#2a2024'; c.lineWidth = r * 0.5; c.beginPath();
        c.moveTo(x + s * r * 0.1, y - r * 0.55); c.lineTo(x + s * r * 2.1, y - r * 1.35); c.stroke();
      }
    }
  };
  S.comb = (c, x, y, s) => S.felt(c, (k) => {
    k.moveTo(x - 9 * s, y + 4 * s); k.quadraticCurveTo(x - 14 * s, y - 8 * s, x - 6 * s, y - 6 * s);
    k.quadraticCurveTo(x - 4 * s, y - 17 * s, x + 2 * s, y - 8 * s); k.quadraticCurveTo(x + 9 * s, y - 15 * s, x + 9 * s, y - 4 * s);
    k.quadraticCurveTo(x + 14 * s, y - 2 * s, x + 9 * s, y + 4 * s); k.closePath();
  }, ROSE, null);
  S.beak = (c, x, y, s, open = 0) => {
    c.fillStyle = '#7d2f3f'; if (open) { c.beginPath(); c.ellipse(x, y + 3 * s, 5 * s, (2 + open * 6) * s, 0, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(8,22,30,.55)'; c.lineWidth = 1.2; c.fillStyle = BEAK;
    c.beginPath(); c.moveTo(x - 6 * s, y); c.lineTo(x + 6 * s, y); c.lineTo(x, y + (7 - open * 5) * s); c.closePath(); c.fill(); c.stroke();
    if (open) { c.beginPath(); c.moveTo(x - 4.5 * s, y + (5 + open * 5) * s); c.lineTo(x + 4.5 * s, y + (5 + open * 5) * s); c.lineTo(x, y + (10 + open * 5) * s); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = ROSE; for (const q of [-1, 1]) { c.beginPath(); c.ellipse(x + q * 2.6 * s, y + (11 + open * 8) * s, 2.4 * s, 4 * s, 0, 0, TAU); c.fill(); }
  };

  // The shared chicken, facing the player. o: { s, body, wing, flap, open, look, mood, comb, tail, legs }
  S.chicken = (c, o) => {
    const s = o.s, flap = o.flap || 0, stitch = o.stitch || 'rgba(70,50,60,.38)';
    if (o.tail !== false) for (const q of [-1, 0, 1]) { c.save(); c.translate(0, -8 * s); c.rotate(q * 0.55); S.felt(c, (k) => k.ellipse(0, -14 * s, 5 * s, 12 * s, 0, 0, TAU), o.wing, null); c.restore(); }
    if (o.legs !== false) {
      c.strokeStyle = BEAK; c.lineWidth = 2.4 * s; c.lineCap = 'round';
      for (const q of [-1, 1]) {
        const kick = Math.sin((o.step || 0) + q) * 3 * s, x = q * 6 * s;
        c.beginPath(); c.moveTo(x, 13 * s); c.lineTo(x, 21 * s + kick);
        c.moveTo(x - 4 * s, 24 * s + kick); c.lineTo(x, 21 * s + kick); c.lineTo(x + 4 * s, 24 * s + kick); c.stroke();
      }
      c.lineCap = 'butt';
    }
    for (const q of [-1, 1]) {
      c.save(); c.translate(q * 14 * s, 2 * s); c.scale(q, 1); c.rotate(-0.25 - flap * 0.8);
      S.felt(c, (k) => { k.moveTo(-3 * s, -6 * s); k.quadraticCurveTo(12 * s, -9 * s, 16 * s, 1 * s); k.quadraticCurveTo(12 * s, 3 * s, 11 * s, 6 * s); k.quadraticCurveTo(7 * s, 6 * s, 5 * s, 9 * s); k.quadraticCurveTo(-3 * s, 9 * s, -3 * s, -6 * s); }, o.wing, stitch, 0.75);
      c.restore();
    }
    if (o.comb !== false) S.comb(c, 0, -17 * s, 0.85 * s);
    S.felt(c, (k) => { k.moveTo(0, -20 * s); k.bezierCurveTo(12 * s, -20 * s, 13 * s, -8 * s, 17 * s, 3 * s); k.bezierCurveTo(20 * s, 14 * s, 11 * s, 18 * s, 0, 18 * s); k.bezierCurveTo(-11 * s, 18 * s, -20 * s, 14 * s, -17 * s, 3 * s); k.bezierCurveTo(-13 * s, -8 * s, -12 * s, -20 * s, 0, -20 * s); }, o.body, stitch);
    if (o.clothes) o.clothes(c);
    S.eyes(c, 0, -9 * s, 4.6 * s, o.look, o.mood);
    S.beak(c, 0, -4 * s, 0.85 * s, o.open || 0);
  };

  // A soft white flash when hit, drawn as an overlay disc so shape stays readable.
  S.flash = (c, f) => {
    if (f.flash > 0) { c.globalAlpha = 0.32; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, f.r, 0, TAU); c.fill(); c.globalAlpha = 1; }
  };
  S.status = (c, f) => {
    if (f.soak > 0) {
      c.fillStyle = 'rgba(150,225,255,.8)';
      for (let i = 0; i < 3; i++) { const k = (f.t * 1.3 + i / 3) % 1; c.beginPath(); c.arc((i - 1) * f.r * 0.7, f.r * (0.3 + k), 3 * (1 - k) + 1, 0, TAU); c.fill(); }
    }
    if (f.stiff > 0) { c.fillStyle = 'rgba(222,246,255,.62)'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; c.lineTo(Math.cos(a) * f.r * 1.2, Math.sin(a) * f.r * 1.2); } c.closePath(); c.fill(); c.stroke(); }
    if (f.rod > 0) { c.fillStyle = '#fff'; c.fillRect(-1.5, -f.r - 14, 3, 26); }
  };

  S.player = (c, p, t) => {
    const col = C.players[p.i], dark = ['#2f7fa3', '#7a5bb5', '#7f95a0', '#3a55b0'][p.i];
    c.save(); c.translate(p.x, p.y);
    if (p.down) {
      c.rotate(Math.sin(t * 2) * 0.15);
      c.strokeStyle = col; c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(0, 0, 25, 11 + i, i * 0.55, 0, TAU); c.stroke(); }
      c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 38, -Math.PI / 2, -Math.PI / 2 + TAU * p.rescue / 1.6); c.stroke();
      c.restore(); return;
    }
    if (p.inv > 0 && p.dashT <= 0 && Math.floor(t * 14) % 2) c.globalAlpha = 0.4;
    c.rotate(p.lean * 0.22);
    const fl = 15 + Math.sin(t * 40) * 5;
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.moveTo(-6, 21); c.lineTo(6, 21); c.lineTo(0, 21 + fl); c.fill();
    c.fillStyle = col; c.globalAlpha *= 0.5; c.beginPath(); c.moveTo(-10, 21); c.lineTo(10, 21); c.lineTo(0, 28 + fl * 1.5); c.fill(); c.globalAlpha = c.globalAlpha > 0.4 ? 1 : 0.4;
    for (const q of [-1, 1]) {                                              // fins, then prongs
      S.felt(c, (k) => { k.moveTo(q * 8, 0); k.quadraticCurveTo(q * 27, 9, q * 25, 23); k.lineTo(q * 8, 17); k.closePath(); }, dark, null);
      S.felt(c, (k) => { k.moveTo(q * 3, -29); k.quadraticCurveTo(q * 11, -30, q * 12, -14); k.lineTo(q * 11, 21); k.lineTo(q * 2, 23); k.lineTo(q * 2, -8); k.quadraticCurveTo(q * 6, -16, q * 3, -29); }, col, null);
    }
    c.fillStyle = '#eef6f8'; c.strokeStyle = C.ink; c.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.roundRect(-14, -5 + i * 5, 28, 4, 2); c.fill(); c.stroke(); }
    c.fillStyle = C.ink; c.beginPath(); c.arc(0, 1, 8, 0, TAU); c.fill();   // true hitbox
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 1, 5, 0, TAU); c.fill();
    c.restore(); c.globalAlpha = 1;
  };

  // ---- Pre-rendered sprites ----------------------------------------------
  const canvas = (w, h, draw) => { const k = document.createElement('canvas'); k.width = w; k.height = h; draw(k.getContext('2d'), w, h); return k; };
  const bullet = canvas(48, 48, (c) => {
    for (const [r, f] of [[21, C.ink], [18, C.danger], [8, '#fff']]) { c.fillStyle = f; c.beginPath(); c.arc(24, 24, r, 0, TAU); c.fill(); }
  });
  S.bullet = (c, b) => { const d = b.r * 2.9; c.drawImage(bullet, b.x - d / 2, b.y - d / 2, d, d); };

  S.pickup = (c, k) => {
    const bob = Math.sin(k.t * 4) * 2.5;
    c.save(); c.translate(k.x, k.y + bob);
    c.fillStyle = C.ink; c.beginPath(); c.arc(0, 0, k.kind === 'button' ? 20 : 13, 0, TAU); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.fillStyle = C.pickup;
    if (k.kind === 'button') {
      c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.fill(); c.fillStyle = C.ink;
      for (const [x, y] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { c.beginPath(); c.arc(x, y, 2.3, 0, TAU); c.fill(); }
    } else { c.fillRect(-6, -8, 12, 3); c.fillRect(-6, 5, 12, 3); c.fillRect(-4, -4, 8, 2.4); c.fillRect(-4, -1, 8, 2.4); c.fillRect(-4, 2, 8, 2.4); }
    c.restore();
  };

  // Backdrop: night denim, embroidered stars, a button moon and a distant clothesline.
  const cross = (c, x, y, s) => { c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke(); };
  const base = canvas(TD.W, TD.H, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, C.bgTop); gr.addColorStop(1, C.bgBottom);
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(120,190,205,.07)'; c.lineWidth = 46;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(1010, 250, 190 + i * 150, 0, TAU); c.stroke(); }
    c.fillStyle = '#27505d'; c.beginPath(); c.arc(1010, 250, 128, 0, TAU); c.fill();
    c.fillStyle = '#2f5e6c'; c.beginPath(); c.arc(1003, 243, 98, 0, TAU); c.fill();
    c.fillStyle = '#1b404d'; for (const [x, y] of [[-30, -30], [30, -30], [-30, 30], [30, 30]]) { c.beginPath(); c.arc(1003 + x, 243 + y, 15, 0, TAU); c.fill(); }
    c.strokeStyle = '#2f5e6c'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 430); c.quadraticCurveTo(420, 560, 900, 420); c.stroke();
    c.fillStyle = '#23495640'; c.fillStyle = '#23495a';
    for (const [x, y, ww, hh, a] of [[130, 463, 80, 100, 0.12], [290, 488, 44, 70, 0.05], [430, 489, 110, 78, -0.03], [640, 474, 40, 84, -0.1]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.roundRect(0, 0, ww, hh, [2, 2, 14, 14]); c.fill(); c.restore(); }
    c.strokeStyle = C.weave; c.lineWidth = 1; c.beginPath();
    for (let x = -h; x < w; x += 5) { c.moveTo(x, h); c.lineTo(x + h, 0); } c.stroke();
  });
  const layer = (n, s, col) => canvas(TD.W, TD.H, (c, w, h) => { c.strokeStyle = col; c.lineWidth = 1.6; for (let i = 0; i < n; i++) cross(c, TD.rand(10, w - 10), TD.rand(8, h - 8), TD.rand(0.6, 1) * s); });
  const far = layer(70, 3, '#3d6876'), near = layer(24, 5.5, '#5b8794');
  S.backdrop = (c, t) => {
    c.drawImage(base, 0, 0);
    for (const [img, v] of [[far, 14], [near, 38]]) { const y = (t * v) % TD.H; c.drawImage(img, 0, y); c.drawImage(img, 0, y - TD.H); }
  };
})();
