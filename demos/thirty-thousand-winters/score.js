/* score.js - what the music of the cave does. fire: how high it burns, 0..1. run: how fast the painted herd goes, 0..1. peak: how long it has blazed. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  return { L: 32.4, beat: .675, trim: .88, layers: ['embers', 'song', 'fire', 'herd', 'dance'], mono: ['herd'], touch: {"voice":[[0.05,1.9,62.0],[2.0,1.9,67.0],[3.95,1.9,69.0],[5.9,1.9,72.0],[7.85,1.9,74.0],[9.8,1.9,76.0]],"drum":[[11.75,0.9,0],[12.7,0.9,0],[13.65,0.9,0]],"thumb":[[14.6,1.2,69.0],[15.85,1.2,72.0],[17.1,1.2,76.0],[18.35,1.2,79.0]]},
 chords: [[0,4,9],[0,4,9],[2,7,11],[2,6,9],[0,4,9],[0,4,7],[2,7,11],[4,7,11],[0,4,9],[2,6,9],[2,7,11],[0,4,9]],
    // the thumb piano and the humming are there from the first second; your breath brings in the rest
    mix({ fire = 0, run = 0, peak = 0 }) { const f = sm(.18, .7, fire), h = sm(.15, .8, run), d = sm(.5, 2.4, peak); return { embers: 1 - .2 * f - .3 * d, song: .85 - .1 * f - .3 * d, fire: .85 * f * (1 - .25 * d), herd: .8 * h * (1 - .1 * d), dance: .9 * d }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
