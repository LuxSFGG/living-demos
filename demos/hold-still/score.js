/* score.js - what the music of the deep does. still: how long the lamp has been held still, 0..1. speed: how roughly it is moved. near: how close it has come. trust: whether it stays. dark: the lamp is out and there are many. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  return { L: 30, beat: 5 / 6, trim: .86, layers: ['water', 'lamp', 'life', 'near', 'trust'], mono: ['near'], touch: {"voice":[[0.05,2.1,49.0],[2.2,2.1,53.0],[4.35,2.1,56.0],[6.5,2.1,58.0],[8.65,2.1,61.0]],"string":[[10.8,1.2,61.0],[12.05,1.2,65.0],[13.3,1.2,68.0],[14.55,1.2,72.0],[15.8,1.2,73.0],[17.05,1.2,77.0],[18.3,1.2,80.0]]},
 chords: [[1,5,8],[1,3,7,10],[1,5,8],[1,5,10],[1,6,10],[1,5,8],[3,6,10],[0,3,8],[1,5,8],[0,5,8],[1,6,10],[0,3,8]],
    // the water never stops; the flute is your lamp and thins out when you are rough with it; what comes, comes when you are still
    mix({ still = 0, speed = 0, near = 0, trust = 0, dark = 0, fled = 0 }) { const s = sm(.05, .8, still), n = Math.max(sm(.15, .9, near), .8 * dark), t = Math.max(sm(.35, .95, trust) * n, .7 * dark), r = cl(speed);
      return { water: (1 - .15 * n) * (1 - .25 * t), lamp: (1 - .5 * r) * (1 - .3 * t) * (fled ? .3 : 1), life: s * (1 - .6 * n) + .3 * t, near: n * (1 - .25 * t), trust: .92 * t }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
