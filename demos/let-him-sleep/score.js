/* score.js - what the music of the lacquer panel does. mood: sleep, wake, hunt, bite, eaten, spit, home. stir: how much he has been scratched, 0..1. beats: how often the drum was struck. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v));
  return { L: 30, beat: .75, trim: 1, layers: ['sleep', 'stir', 'hunt', 'dark', 'home'], mono: ['dark'], touch: {"drum":[[0.05,1.3,0],[1.4,1.3,0],[2.75,1.3,0],[4.1,1.3,0],[5.45,1.3,0]],"low":[[6.8,1.1,38.0],[7.95,1.1,45.0],[9.1,1.1,41.0]],"string":[[10.25,1.4,65.0],[11.7,1.4,69.0],[13.15,1.4,72.0],[14.6,1.4,74.0],[16.05,1.4,77.0],[17.5,1.4,81.0]],"wood":[[18.95,0.22,0],[19.22,0.22,0],[19.49,0.22,0],[19.76,0.22,0]]},
 chords: [[2,5,9],[2,5,9],[2,5,10],[2,4,9],[2,5,9],[0,5,9],[2,7,10],[2,5,9],[2,5,10],[2,4,9]],
    // the lullaby goes on under everything. Drums chase it, the dark swallows it, and each stroke of your drum brings the others back a little
    mix({ mood = 'sleep', stir = 0, beats = 0 }) { const b = cl(beats / 7); return {
      sleep: { sleep: 1, wake: .9, hunt: .45, bite: .4, eaten: .28, spit: .6, home: .55 }[mood], stir: { sleep: .75 * cl(stir), wake: .8, hunt: 0, bite: .3, eaten: 0, spit: .3, home: .55 }[mood] || 0,
      hunt: { wake: .3, hunt: 1, bite: 1, eaten: .75 * b, spit: .5 }[mood] || 0, dark: { bite: .5, eaten: 1, spit: .3 }[mood] || 0, home: { spit: .4, home: 1 }[mood] || 0 }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
