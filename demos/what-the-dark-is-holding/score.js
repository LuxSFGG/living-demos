/* score.js - what the music of the star sand does. since: seconds since the sand let go. off: how far it is from upright. up: it has been knocked awake. fig: who is standing there. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  // who plays the tune for whom: a cliff asleep, an old elephant, a stag in the ice, a tree in flower, somebody with a bowl
  const WHO = [[1, .25], [1, 0], [.3, 1], [.85, .7], [.7, 1]];
  return { L: 36, beat: .75, trim: .86, layers: ['night', 'fall', 'shape', 'ice', 'awake'], touch: {"grain":[[0.05,1.5,76.0],[1.6,1.5,79.0],[3.15,1.5,83.0],[4.7,1.5,86.0],[6.25,1.5,90.0]],"string":[[7.8,1.4,59.0],[9.25,1.4,64.0],[10.7,1.4,67.0],[12.15,1.4,71.0]],"knock":[[13.6,0.3,0],[13.95,0.3,0],[14.3,0.3,0],[14.65,0.3,0]]},
 chords: [[4,7,11],[0,4,7,11],[0,4,7,9],[2,6,9,11],[4,7,11],[0,4,7,11],[2,6,9],[2,7,11],[0,4,7,9],[4,7,11],[0,4,7],[2,6,9]],
    // while it is being turned the music holds its breath; then the runs pour down with the sand, and as they thin out the tune is standing there
    mix({ since, off = 0, up = 0, fig = 0 }) { const turning = sm(.15, .7, off), pour = Math.exp(-Math.max(0, since - 2.5) / 3.2), here = sm(2.2, 6.5, since) * (1 - turning), [a, b] = WHO[fig % 5];
      return { night: 1 - .35 * turning, fall: (1 - .8 * turning) * (.22 + .78 * pour), shape: here * a * (up ? .62 : 1), ice: here * b * (up ? .62 : 1), awake: up ? 1 - turning : 0 }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
