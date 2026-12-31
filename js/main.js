// Boot, fixed-step loop, screens. Game rules live in js/game, tuning in js/data.
(() => {
  const $ = (id) => document.getElementById(id);
  const canvas = $('game'), c = canvas.getContext('2d'), stage = $('stage');
  const DT = 1 / 60;
  let g = null, screen = 'menu', coop = false, last = 0, acc = 0, endT = 0, startOpts = {};

  // Developer shortcuts, for example index.html?step=6&god=1&coop=1
  const q = new URLSearchParams(location.search);

  // ---- Screens ------------------------------------------------------------
  const show = (name) => {
    screen = name;
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== name;
    stage.dataset.screen = name;
    TD.input.playing = name === 'play'; TD.audio.playing = name === 'play' || name === 'menu';
    const b = document.querySelector(`#${name} [data-focus]`); if (b) b.focus({ preventScroll: true });
  };
  const menuWorld = () => {
    const w = TD.newWorld({ demo: true });
    for (let i = 0; i < 9; i++) TD.spawn(w, 'sock', { path: 'conga', dir: 1, t: 3 - i * 0.3, cd: 1e9 });
    return w;
  };
  const drawModes = () => {
    $('modes').innerHTML = Object.entries(TD.MODES).map(([k, m]) => {
      const lock = m.locked && !TD.save.cleared, best = TD.save.best[k];
      return `<button id="mode-${k}" data-mode="${k}" ${lock ? 'disabled' : ''} ${k === 'normal' ? 'data-focus' : ''}><b>${m.name}</b><span>${lock ? 'Clear the stage once to open' : m.text}</span>${best ? `<i>Best ${best.toLocaleString('en-US')}</i>` : ''}</button>`;
    }).join('');
  };
  const toMenu = () => { g = menuWorld(); TD.audio.intensity = 0; drawModes(); setCoop(coop); show('menu'); };
  const setCoop = (v) => { coop = v; $('solo').setAttribute('aria-pressed', !v); $('coop').setAttribute('aria-pressed', v); $('keys-solo').hidden = v; $('keys-coop').hidden = !v; };
  const start = (opts) => { TD.audio.unlock(); startOpts = opts; g = TD.newWorld(opts); TD.input.reset(); acc = 0; endT = 0; show('play'); };
  const pause = () => { if (screen === 'play' && !g.over) show('pause'); else if (screen === 'pause') { TD.input.reset(); show('play'); } };
  const mute = () => { const m = TD.audio.toggleMute(); for (const b of document.querySelectorAll('.mute')) b.textContent = m ? 'Sound off' : 'Sound on'; };

  const finish = () => {
    const win = g.over === 'win';
    const mins = `${Math.floor(g.t / 60)}:${String(Math.floor(g.t % 60)).padStart(2, '0')}`;
    let note = '';
    if (win) {
      TD.sfx('win');
      if (!TD.save.cleared) { TD.save.cleared = true; note = 'Unlocked: Delicates and Hot wash.'; }
      if (g.score > (TD.save.best[g.modeKey] || 0)) { TD.save.best[g.modeKey] = g.score; note += ' New best score.'; }
      TD.persist();
    } else note = 'Retry keeps your build. Only the score starts over.';
    const step = g.stage.steps[Math.min(g.step, g.stage.steps.length - 1)];
    $('end-title').textContent = win ? 'Load complete' : 'Hung out to dry';
    $('end-sub').textContent = win ? 'The flock has given back the laundry. Most of it.' : `The chickens kept everything. You reached “${step.name}”.`;
    $('end-stats').innerHTML = [['Score', g.score.toLocaleString('en-US')], ['Chickens popped', g.kills], ['Hits taken', g.hits], ['Side jobs', g.sides], ['Time', mins]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    $('end-note').textContent = note.trim();
    $('retry').textContent = win ? 'Play again' : 'Retry this wave';
    show('end');
  };

  $('modes').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b && !b.disabled) start({ coop, mode: b.dataset.mode }); });
  $('solo').onclick = () => { TD.audio.unlock(); setCoop(false); TD.sfx('ui'); };
  $('coop').onclick = () => { TD.audio.unlock(); setCoop(true); TD.sfx('ui'); };
  $('resume').onclick = pause;
  $('restart').onclick = () => start({ coop: g.coop, mode: g.modeKey });
  $('quit').onclick = $('end-menu').onclick = toMenu;
  $('retry').onclick = () => start(g.over === 'win' || !g.snapshot ? { coop: g.coop, mode: g.modeKey } : { coop: g.coop, mode: g.modeKey, step: g.snapshot.step, snapshot: g.snapshot.players });
  $('touch-rinse').onclick = () => TD.input.touchRinse();
  $('touch-pause').onclick = pause;
  for (const b of document.querySelectorAll('.mute')) { b.onclick = mute; b.textContent = TD.save.muted ? 'Sound off' : 'Sound on'; }
  TD.input.onKey = (code) => { TD.audio.unlock(); if (code === 'KeyP' || code === 'Escape') pause(); if (code === 'KeyM') mute(); };
  addEventListener('blur', () => { if (screen === 'play' && !q.has('god')) pause(); });

  // ---- Phones and full screen ----------------------------------------------
  const UPRIGHT = matchMedia('(pointer: coarse) and (orientation: portrait) and (max-width: 600px)');
  const waitForTurn = () => { if (UPRIGHT.matches && screen === 'play') pause(); };
  UPRIGHT.addEventListener('change', waitForTurn);
  const root = document.documentElement;
  const canFull = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  const isFull = () => document.fullscreenElement || document.webkitFullscreenElement;
  const toggleFull = async () => {
    try {
      if (isFull()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else {
        await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
        if (window.screen.orientation && window.screen.orientation.lock) await window.screen.orientation.lock('landscape');   // refused on iOS and desktop
      }
    } catch (e) { /* the browser said no: the game still fits the window */ }
  };
  const labelFull = () => { for (const b of document.querySelectorAll('.full')) b.textContent = isFull() ? 'Leave full screen' : 'Full screen'; };
  for (const b of document.querySelectorAll('.full')) { b.hidden = !canFull; b.onclick = toggleFull; }
  document.addEventListener('fullscreenchange', labelFull);
  document.addEventListener('webkitfullscreenchange', labelFull);
  // iPhones have no full screen for pages, but a Home Screen copy opens without Safari's bars.
  $('home-tip').hidden = !/iPhone|iPod/.test(navigator.userAgent) || navigator.standalone === true;

  // ---- Canvas and loop ----------------------------------------------------
  const resize = () => {
    const k = Math.min(2, canvas.clientWidth / TD.W * (window.devicePixelRatio || 1)) || 1;
    canvas.width = Math.round(TD.W * k); canvas.height = Math.round(TD.H * k);
  };
  const sizeWatch = new ResizeObserver(resize); sizeWatch.observe(canvas);

  const tick = () => {
    if (screen === 'play') {
      waitForTurn(); if (screen !== 'play') return;
      TD.stepWorld(g, DT, TD.input.read(g.coop));
      if (g.over && screen === 'play') { endT += DT; if (endT > 1.1) finish(); }
    } else if (screen === 'menu') TD.stepWorld(g, DT, []);
  };
  const frame = (now) => {
    acc += Math.min(0.1, (now - last) / 1000 || 0); last = now;
    while (acc >= DT) { acc -= DT; tick(); }
    TD.audio.tick();
    c.setTransform(canvas.width / TD.W, 0, 0, canvas.height / TD.H, 0, 0);
    TD.drawWorld(c, g);
    if (screen === 'menu') {                                   // the poster hen
      c.save(); c.translate(330, 265 + Math.sin(g.t * 2) * 8); c.scale(4.6, 4.6);
      TD.FOES.sock.draw(c, { t: g.t * 0.45, open: Math.max(0, Math.sin(g.t * 1.3)) ** 6, x: 330, y: 265 }, g); c.restore();
    }
    $('touch-rinse').classList.toggle('ready', !!(g.players[0] && g.players[0].rinse >= 100));
    requestAnimationFrame(frame);
  };

  TD.input.init(canvas, stage);
  resize();
  if (document.fonts) { document.fonts.load('700 20px "Barlow Semi Condensed"').catch(() => {}); document.fonts.load('400 40px "Alfa Slab One"').catch(() => {}); }
  toMenu();
  if (q.has('step')) start({ coop: q.has('coop'), mode: q.get('mode') || 'normal', step: +q.get('step'), god: q.has('god') });
  TD.debug = { get world() { return g; }, start, tick };
  requestAnimationFrame(frame);
})();
