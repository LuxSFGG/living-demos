/* score.js - what the music of the harbour does. lit: how many windows are lit, 0..1. T: the hour, 0 last sun .. 1 night. home: the red boat is in. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  return { L: 30, beat: .625, trim: .88, layers: ['quay', 'song', 'town', 'night', 'home'], mono: ['quay'], touch: {"house":[[0.05,1.2,64.0],[1.3,1.2,67.0],[2.55,1.2,71.0],[3.8,1.2,76.0],[5.05,1.2,78.0],[6.3,1.2,79.0]],"string":[[7.55,1.3,64.0],[8.9,1.3,67.0],[10.25,1.3,71.0],[11.6,1.3,74.0],[12.95,1.3,76.0],[14.3,1.3,79.0]],"low":[[15.65,1.1,43.0],[16.8,1.1,50.0],[17.95,1.1,55.0]],"bell":[[19.1,3.2,64.0]]},
 chords: [[4,7,11],[4,7,11],[4,7,11],[4,7,11],[0,4,9],[0,4,9],[3,9,11],[3,6,11],[4,7,11],[4,7,11],[0,4,7],[0,4,7],[0,4,9],[2,6,9],[2,7,11],[2,7,11],[0,4,7],[0,4,7],[2,7,11],[2,7,11],[0,4,9],[3,6,11],[4,7,11],[4,7,11]],
    // someone at the piano from the first second; every window brings the band closer; at the end the violins take the tune
    mix({ T = 0, lit = 0, home = 0, dawn = 0 }) { const h = sm(.1, 1, home), w = sm(0, .7, lit), n = sm(.25, .85, T); return { quay: 1 - .22 * w - .06 * h, song: 1 - .16 * w - .3 * h, town: .8 * w * (1 - .3 * h), night: .85 * n * (1 - .3 * h), home: .92 * h }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
