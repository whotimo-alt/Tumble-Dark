// Weapon catalogue and drop rates. You start with the Peg Gun; the rest fall from killed chickens.
// Each list holds one value per level, 1 to 6. How they fire is in js/game/weapons.js.
(() => {
  TD.MAX_LEVEL = 6;
  TD.WEAPONS = {
    peg: { name: 'Peg Gun', cd: 0.15, n: [2, 3, 3, 4, 5, 5], dmg: [1.2, 1.2, 1.5, 1.5, 1.6, 1.9] },
    static: { name: 'Static Arc', cd: 0.3, n: [2, 3, 3, 4, 5, 6], dmg: [3.4, 3.8, 4.6, 5.2, 5.8, 6.8] },          // lightning that jumps
    suds: { name: 'Suds Blaster', cd: 0.42, n: [2, 3, 3, 4, 4, 5], dmg: [3.5, 3.8, 4.6, 5, 5.8, 6.2], blast: [54, 58, 64, 70, 76, 82] },   // bursting, slowing bubbles
    starch: { name: 'Starch Needles', cd: 0.38, n: [1, 1, 2, 2, 3, 3], dmg: [6.5, 8.5, 6, 7.5, 6.5, 8] },         // pierce everything in line
    beam: { name: 'Steam Beam', cd: 0.1, n: [9, 11, 13, 16, 19, 23], dmg: [2.2, 2.8, 3.5, 4.3, 5.4, 6.6] },         // constant beam; n is half its width
    spray: { name: 'Button Scatter', cd: 0.36, n: [5, 6, 7, 8, 9, 10], dmg: [1.9, 2, 2.3, 2.5, 2.8, 3.1] },     // wide, short range
    seek: { name: 'Stray Socks', cd: 0.42, n: [1, 2, 2, 3, 3, 4], dmg: [6, 4.2, 5.4, 4.8, 5.8, 5.6] },            // home in on chickens
    wave: { name: 'Softener Wave', cd: 0.4, n: [1, 1, 1, 1, 1, 1], dmg: [6.5, 8.5, 10.5, 12.5, 15.5, 19] },            // widens as it flies
  };
  TD.DROPS = Object.keys(TD.WEAPONS).filter((k) => k !== 'peg');
  // Kills between drops, picked at random inside each range. More players means they come sooner.
  TD.DROP_GAP = { weapon: [7, 13], power: [13, 19] };
  // These do 60% extra to that material.
  TD.WEAK = { knit: ['suds', 'spray'], metal: ['static', 'beam'], fluff: ['starch', 'wave'] };
})();
