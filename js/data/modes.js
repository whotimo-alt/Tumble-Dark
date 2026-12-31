// Ships and challenge modes. Add an entry here and it appears in the game.
(() => {
  TD.SHIPS = {
    peg: { name: 'Peg', hull: 4, speed: 440, dash: 1.35, draw: 'peg' },
  };
  // bullet: enemy bullet speed. haste: how fast enemies act. hull: fixed hull (0 = ship default).
  TD.MODES = {
    normal: { name: 'Normal load', text: 'The full stage, fairly dosed.', bullet: 1, haste: 1, hull: 0, score: 1 },
    delicates: { name: 'Delicates', text: 'One button of hull. No repairs.', bullet: 1, haste: 1, hull: 1, score: 2, locked: true },
    hotwash: { name: 'Hot wash', text: 'Everything is faster and angrier.', bullet: 1.25, haste: 1.35, hull: 0, score: 1.5, locked: true },
  };
})();
