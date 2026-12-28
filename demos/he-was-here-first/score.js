/* score.js - what the music of the titan does. rage: how hurt and angry he is. on: you are striking. near: his hand on its way to the rider. held: the fist is closed. calm: he is a mountain. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  return { L: 30, beat: .5, trim: .92, layers: ['stone', 'him', 'storm', 'bolt', 'morning'], mono: ['stone'], touch: {"string":[[0.05,1.5,60.0],[1.6,1.5,63.0],[3.15,1.5,67.0],[4.7,1.5,70.0],[6.25,1.5,72.0],[7.8,1.5,75.0],[9.35,1.5,79.0]],"spark":[[10.9,1.1,72.0],[12.05,1.1,75.0],[13.2,1.1,79.0],[14.35,1.1,84.0]],"low":[[15.5,1.1,36.0],[16.65,1.1,39.0],[17.8,1.1,43.0],[18.95,1.1,48.0],[20.1,1.1,55.0]]},
 chords: [[0,3,7],[0,3,7],[0,3,8],[2,5,10],[0,3,7],[0,5,8],[0,3,8],[2,7,10],[0,3,7],[0,5,8],[0,3,8],[2,7,10]],
    // his step never stops while he lives. The tune is his; the running high voices are yours, and only sound while you strike
    mix({ rage = 0, on = 0, near = 0, held = 0, caught = 0, calm = 0 }) { const alive = 1 - sm(.1, .7, calm), dark = 1 - .28 * held, storm = sm(.30, .75, rage);
      return { stone: alive * dark * (1 - .15 * storm), him: alive * (.7 + .3 * Math.max(near, storm)) * (1 - .35 * held), storm: alive * storm * dark * .85, bolt: alive * (caught ? .5 : on ? 1 : 0) * (1 - .15 * storm), morning: sm(.25, .9, calm) }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
