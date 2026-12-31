// Upgrade catalogue and the rules for which three to offer.
// Effects live in weapons.js and player.js, which read levels from player.up.
(() => {
  TD.UPGRADES = {
    // Threads: weapon paths
    static: { kind: 'thread', name: 'Static', max: 3, vs: 'Metal', text: ['Arcs that jump between 2 targets', 'Jumps to 3 targets, hits harder', 'Jumps to 5, hits harder still'] },
    suds: { kind: 'thread', name: 'Suds', max: 3, vs: 'Knit', text: ['Bursting bubbles soak and slow', 'Three bubbles, bigger bursts', 'Four bubbles that swallow bullets'] },
    starch: { kind: 'thread', name: 'Starch', max: 3, vs: 'Fluff', text: ['Needles pierce a whole line', 'Heavier needles', 'Twin needles'] },
    // Blends: need both parents
    livewash: { kind: 'blend', name: 'Live Wash', max: 1, needs: ['static', 'suds'], text: ['Bursting bubbles throw arcs'] },
    stiffrinse: { kind: 'blend', name: 'Stiff Rinse', max: 1, needs: ['suds', 'starch'], text: ['Needles freeze soaked targets, which then shatter'] },
    rod: { kind: 'blend', name: 'Lightning Rod', max: 1, needs: ['static', 'starch'], text: ['Needles stick and zap neighbours'] },
    // Trims: support
    spool: { kind: 'trim', name: 'Quick Spool', max: 2, text: ['All guns fire 18% faster', 'Another 18% faster'] },
    button: { kind: 'trim', name: 'Spare Button', max: 2, text: ['One more hull, fully repaired', 'And one more'] },
    softener: { kind: 'trim', name: 'Fabric Softener', max: 2, text: ['Faster dash that wipes bullets nearby', 'Faster still'] },
    trap: { kind: 'trim', name: 'Lint Trap', max: 1, text: ['Pull thread from afar, fill Rinse faster'] },
  };
  TD.WEAK = { knit: 'suds', metal: 'static', fluff: 'starch' };
  TD.newUp = () => Object.fromEntries(Object.keys(TD.UPGRADES).map((k) => [k, 0]));

  const byKind = (kind) => Object.keys(TD.UPGRADES).filter((k) => TD.UPGRADES[k].kind === kind);

  // Always one step deeper, one step sideways, one support. A blend takes a slot as soon as it is legal.
  TD.offer = (up, first) => {
    const threads = TD.shuffle(byKind('thread'));
    if (first) return ['static', 'suds', 'starch'];
    const open = threads.filter((k) => up[k] < 3);
    const owned = open.filter((k) => up[k] > 0), fresh = open.filter((k) => !up[k]);
    const blends = TD.shuffle(byKind('blend').filter((k) => !up[k] && TD.UPGRADES[k].needs.every((n) => up[n])));
    const trims = TD.shuffle(byKind('trim').filter((k) => up[k] < TD.UPGRADES[k].max));
    const order = [blends[0], owned[0], fresh[0], trims[0], owned[1], blends[1], trims[1], fresh[1], trims[2]];
    const out = [];
    for (const k of order) if (k && !out.includes(k) && out.length < 3) out.push(k);
    if (!out.some((k) => TD.UPGRADES[k].kind === 'trim') && trims[0]) out[2] = trims[0];
    return out;
  };
})();
