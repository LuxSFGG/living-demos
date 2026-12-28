/* score.js - what the music of the window does. open: how much of the cage is broken, 0..1. mode: held, strain, free, gone, mend. tm: seconds in that mode. bright: the chords once she is out. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  return { L: 30, beat: .625, trim: .95, layers: ['held', 'fire', 'organ', 'free', 'after'], mono: ['organ'],
 touch: {"pane":[[0.05,1.4,67.0],[1.5,1.4,69.0],[2.95,1.4,70.0],[4.4,1.4,74.0],[5.85,1.4,77.0],[7.3,1.4,79.0],[8.75,1.4,81.0]],"string":[[10.2,1.3,67.0],[11.55,1.3,70.0],[12.9,1.3,74.0],[14.25,1.3,79.0],[15.6,1.3,81.0]],"shard":[[16.95,0.45,0],[17.45,0.45,0],[17.95,0.45,0],[18.45,0.45,0]],"heart":[[18.95,0.5,0],[19.5,0.5,0]]},
 chords: [[2,7,10],[2,5,9],[3,7,10],[2,6,9],[2,7,10],[0,3,7],[2,6,9],[2,7,10],[3,7,10],[2,5,10],[0,3,7],[2,7,10],[3,7,10],[0,3,7],[2,6,9],[2,6,9]],
    bright: [[2,7,11],[2,6,9],[0,4,7],[2,6,9],[2,7,11],[0,4,7],[2,6,9],[2,7,11],[4,7,11],[2,6,11],[0,4,7],[2,7,11],[0,4,7],[0,4,9],[2,6,9],[2,6,9]],
    // every pane that goes lets a little more of the music out
    mix({ open = 0, mode = 'held', tm = 0 }) { if (mode === 'free' || mode === 'gone') { const g = mode === 'gone' ? sm(0, 5, tm) : 0; return { held: 0, fire: 0, organ: 0, free: 1 - g, after: g }; }
      if (mode === 'mend') return { held: 1, fire: 0, organ: 0, free: 0, after: 0 }; const f = sm(.02, .28, open), o = sm(.18, .5, open); return { held: 1 - .25 * o, fire: .9 * f, organ: .9 * o, free: 0, after: 0 }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
