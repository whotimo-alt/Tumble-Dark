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
  const net = TD.net;
  let players = 'solo';                                  // solo, coop or online
  const setPlayers = (kind) => { players = kind; coop = kind === 'coop'; drawRoom(); };
  const toMenu = () => { net.leave(); net.world = null; g = menuWorld(); TD.audio.intensity = 0; drawModes(); say(''); drawRoom(); show('menu'); };

  // ---- Online room --------------------------------------------------------
  const say = (text) => { $('room-msg').textContent = text; };
  const drawRoom = () => {
    for (const id of ['solo', 'coop', 'online']) $(id).setAttribute('aria-pressed', id === players);
    const on = players === 'online';
    $('keys-solo').hidden = coop; $('keys-coop').hidden = !coop;
    $('room').hidden = !on; $('modes').hidden = on && net.role !== 'host';
    $('room-start').hidden = !!net.role; $('room-lobby').hidden = !net.role; $('room-show').textContent = net.code;
    if (net.role === 'host') say(net.count === 1 ? 'Send the code or link to your friends. Keep this page open.' : `${net.count} of ${net.MAX} players are here. Pick a mode to start.`);
    if (net.role === 'guest') say(`${net.count} of ${net.MAX} players are here. Waiting for the host to start.`);
  };
  const connect = async (what, busy) => {
    TD.audio.unlock(); say(busy); $('room-create').disabled = true;
    try { await what(); } catch (e) { say(e.message); }
    $('room-create').disabled = false;
    if (net.role) drawRoom();
  };
  net.onChange = drawRoom;
  net.onStart = (opts) => start(opts);
  net.onClosed = (msg) => { players = 'online'; coop = false; toMenu(); say(msg); };
  $('room-create').onclick = () => connect(net.host, 'Opening a room...');
  $('room-join').onsubmit = (e) => {
    e.preventDefault();
    const code = $('room-code').value.trim().toUpperCase(); $('room-code').blur();
    if (!/^[A-Z]{5}$/.test(code)) say('A room code is five letters.'); else connect(() => net.join(code), 'Joining...');
  };
  $('room-leave').onclick = () => { net.leave(); say(''); drawRoom(); };
  $('room-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(`${location.origin}${location.pathname}#${net.code}`); $('room-copy').textContent = 'Copied'; } catch (e) { $('room-copy').textContent = 'Copy failed: use the code'; }
    setTimeout(() => { $('room-copy').textContent = 'Copy invite link'; }, 2000);
  };

  // Starts a run, telling everyone in the room when there is one.
  const launch = (opts) => { if (net.role === 'host') { const n = net.begin(opts.mode); start({ ...opts, coop: false, net: 'host', n, me: 0 }); } else start(opts); };
  const start = (opts) => { TD.audio.unlock(); startOpts = opts; g = TD.newWorld(opts); net.world = g; TD.input.reset(); acc = 0; endT = 0; show('play'); };
  const pause = () => { if (screen === 'play' && !g.over) show('pause'); else if (screen === 'pause') { TD.input.reset(); show('play'); } drawPause(); };
  const drawPause = () => { $('pause-title').textContent = net.role ? 'Menu' : 'Paused'; $('pause-note').hidden = !net.role; $('restart').hidden = net.role === 'guest'; $('quit').textContent = net.role ? 'Leave room' : 'Main menu'; };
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
    } else note = 'Retry keeps your weapon. Only the score starts over.';
    const step = g.stage.steps[Math.min(g.step, g.stage.steps.length - 1)];
    $('end-title').textContent = win ? 'Load complete' : 'Hung out to dry';
    $('end-sub').textContent = win ? 'The flock has given back the laundry. Most of it.' : `The chickens kept everything. You reached “${step.name}”.`;
    $('end-stats').innerHTML = [['Score', g.score.toLocaleString('en-US')], ['Chickens popped', g.kills], ['Hits taken', g.hits], ['Side jobs', g.sides], ['Time', mins]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    $('end-note').textContent = note.trim();
    net.inRun = false;
    $('retry').hidden = net.role === 'guest'; $('end-menu').textContent = net.role ? 'Leave room' : 'Main menu';
    if (net.role === 'guest') $('end-note').textContent = `${note.replace('Retry keeps your weapon. Only the score starts over.', '').trim()} Waiting for the host to go again.`.trim();
    $('retry').textContent = win ? 'Play again' : 'Retry this wave';
    show('end');
  };

  $('modes').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b && !b.disabled) launch({ coop, mode: b.dataset.mode }); });
  $('solo').onclick = () => { TD.audio.unlock(); net.leave(); say(''); setPlayers('solo'); TD.sfx('ui'); };
  $('coop').onclick = () => { TD.audio.unlock(); net.leave(); say(''); setPlayers('coop'); TD.sfx('ui'); };
  $('online').onclick = () => { TD.audio.unlock(); setPlayers('online'); TD.sfx('ui'); };
  $('resume').onclick = pause;
  $('restart').onclick = () => launch({ coop: g.coop, mode: g.modeKey });
  $('quit').onclick = $('end-menu').onclick = toMenu;
  $('retry').onclick = () => launch(g.over === 'win' || !g.snapshot ? { coop: g.coop, mode: g.modeKey } : { coop: g.coop, mode: g.modeKey, step: g.snapshot.step, snapshot: g.snapshot.players.filter((_, i) => !g.players[i].gone) });
  $('touch-rinse').onclick = () => TD.input.touchRinse();
  $('touch-pause').onclick = pause;
  for (const b of document.querySelectorAll('.mute')) { b.onclick = mute; b.textContent = TD.save.muted ? 'Sound off' : 'Sound on'; }
  TD.input.onKey = (code) => { TD.audio.unlock(); if (code === 'KeyP' || code === 'Escape') pause(); if (code === 'KeyM') mute(); };
  addEventListener('blur', () => { if (screen === 'play' && !net.role && !q.has('god')) pause(); });

  // ---- Ship speed setting, shown in the menu and in the pause screen ------
  const sliders = document.querySelectorAll('.speed input');
  const drawSpeed = () => { for (const s of sliders) { s.value = TD.speed() * 100; s.nextElementSibling.textContent = `${Math.round(TD.speed() * 100)}%`; } };
  for (const s of sliders) s.oninput = () => { TD.save.speed = +s.value; TD.persist(); drawSpeed(); };
  drawSpeed();

  // ---- Touch control: joystick or drag, in the same two places -------------
  const moveButtons = document.querySelectorAll('.move-mode');
  const drawMove = () => {
    for (const b of moveButtons) b.textContent = `Touch control: ${TD.dragMode() ? 'Drag' : 'Joystick'}`;
    $('fly-tip').textContent = TD.dragMode() ? 'drag anywhere.' : 'put your thumb down anywhere and push.';
  };
  for (const b of moveButtons) b.onclick = () => { TD.save.drag = !TD.dragMode(); TD.persist(); drawMove(); };
  drawMove();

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
    if (screen === 'play' || (screen === 'pause' && net.role)) {    // an online run never stops for one player
      waitForTurn(); if (screen !== 'play' && !net.role) return;
      const keys = TD.input.read(g.coop);
      const own = screen === 'play' ? keys[0] : { mx: 0, my: 0, dash: false, rinse: false };
      if (net.role === 'guest') net.guestStep(g, DT, own);
      else { TD.stepWorld(g, DT, net.role === 'host' ? net.hostIntents(g, own) : keys); if (net.role === 'host') net.hostSend(g); }
      if (g.over) { endT += DT; if (endT > 1.1) finish(); }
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

  TD.input.init(canvas, stage, $('stick'));
  resize();
  if (document.fonts) { document.fonts.load('700 20px "Barlow Semi Condensed"').catch(() => {}); document.fonts.load('400 40px "Alfa Slab One"').catch(() => {}); }
  toMenu();
  const invite = /^#([A-Za-z]{5})$/.exec(location.hash);       // an invite link fills in the code
  if (invite) { setPlayers('online'); $('room-code').value = invite[1].toUpperCase(); say('You are invited. Tap Join.'); }
  if (q.has('step')) start({ coop: q.has('coop'), mode: q.get('mode') || 'normal', step: +q.get('step'), god: q.has('god') });
  TD.debug = { get world() { return g; }, start, tick };
  requestAnimationFrame(frame);
})();
