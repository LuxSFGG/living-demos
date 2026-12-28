/* score.js - what the music of the paper boat does. w: the weather, 0 sun, 1 storm. lamp: is it lit. calls: how many answered. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  return { L: 33.6, beat: .35, trim: .78, layers: ['lamp', 'sun', 'sing', 'swell', 'storm', 'fleet'], touch: {"string":[[0.05,0.9,62.0],[1.0,0.9,66.0],[1.95,0.9,69.0],[2.9,0.9,74.0],[3.85,0.9,78.0],[4.8,0.9,81.0]],"line":[[5.75,1.4,62.0],[7.2,1.4,66.0],[8.65,1.4,69.0],[10.1,1.4,74.0],[11.55,1.4,76.0]],"gong":[[13.0,0.7,81.0],[13.75,0.7,86.0]]},
 chords: [[2,6,9],[2,6,9],[2,7,11],[1,4,9],[2,6,11],[2,7,11],[4,7,11],[1,4,9],[2,6,9],[1,6,9],[2,7,11],[2,6,9],[4,7,11],[2,6,11],[2,7,11],[1,4,9]],
    // the lamp is a music box that plays through any weather, until a wave puts it out. Everybody who called adds to the last layer
    mix({ w, lamp = 1, calls = 0, up = 0 }) { const storm = sm(.52, .84, w), hush = 1 - .45 * up; return { lamp: cl(lamp) * (.80 + .35 * storm), sun: sm(.58, .32, w), sing: sm(.40, .18, w), swell: sm(.24, .46, w) * (1 - .25 * storm) * hush, storm: storm * hush, fleet: Math.sqrt(cl(calls / 6)) * (.72 + .28 * sm(.5, .2, w)) }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
