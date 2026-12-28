/* score.js - Silent Night (Gruber, 1818), and how it grows. lit: how much of the tree shines, 0..1. star: the star is on the top. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  return { L: 32.4, beat: .45, trim: 1, layers: ['box', 'warm', 'sing', 'glory'], mono: [],
 touch: {"candle":[[0.05,1.5,74.0],[1.6,1.5,79.0],[3.15,1.5,83.0],[4.7,1.5,86.0],[6.25,1.5,90.0]],"glass":[[7.8,1.4,79.0],[9.25,1.4,83.0],[10.7,1.4,86.0],[12.15,1.4,88.0]],"string":[[13.6,1.5,55.0],[15.15,1.5,59.0],[16.7,1.5,62.0],[18.25,1.5,67.0]],"toll":[[19.8,3.2,67.0],[23.05,3.2,74.0]]},
 chords: [[2,7,11],[2,7,11],[2,7,11],[2,7,11],[0,2,6,9],[0,2,6,9],[2,7,11],[2,7,11],[0,4,7],[0,4,7],[2,7,11],[2,7,11],[0,4,7],[0,4,7],[2,7,11],[4,7,11],[0,2,6,9],[0,2,6,9],[2,7,11],[4,7,11],[2,7,11],[0,2,6,9],[2,7,11],[2,7,11]],
    mix({ lit = 0, star = 0 }) { return { box: 1 - .25 * star, warm: sm(.10, .5, lit) * .95, sing: sm(.45, .95, lit) * .86, glory: star * .84 }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
