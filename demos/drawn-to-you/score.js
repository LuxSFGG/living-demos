/* score.js - what the music does. form: which sculpture stands there (0 spire, 1 crown, 2 heart, 3 dancer). pull: how strongly the magnet is felt, 0..1. */
window.SCORE = (() => {
  'use strict'; const F = ['spire', 'crown', 'heart', 'dance'];
  return { L: 32, beat: .5, trim: 1, layers: F.flatMap(k => [k, k + '2']), mono: [],
 chords: [[2,7,10],[1,4,9],[2,5,9],[2,5,9],[2,5,10],[0,4,7],[2,5,9],[0,5,9],[2,7,10],[1,4,9],[2,5,10],[1,4,9],[2,5,9],[0,5,9],[2,5,10],[0,4,7]],
    mix({ form = 0, pull = 0 }) { const o = {}; F.forEach((k, i) => { o[k] = i === form ? .95 : 0; o[k + '2'] = i === form ? .72 + .28 * pull : 0; }); return o; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
