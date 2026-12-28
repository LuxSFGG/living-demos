/* score.js - what the music of the labyrinth does. mode: in, see, charge, dark, kneel, home, out, over. dist: how far away he is. walk: how far the small one has come. sun: 0..1. bright: the chords outside. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  return { L: 30, beat: .625, trim: .95, layers: ['walk', 'follow', 'beast', 'home', 'sun'], mono: ['beast'],
 touch: {"thread":[[0.05,1.2,66.0],[1.3,1.2,69.0],[2.55,1.2,71.0],[3.8,1.2,74.0],[5.05,1.2,76.0],[6.3,1.2,78.0],[7.55,1.2,81.0]],"low":[[8.8,1.1,42.0],[9.95,1.1,45.0],[11.1,1.1,50.0]],"voice":[[12.25,1.4,54.0],[13.7,1.4,57.0],[15.15,1.4,50.0]],"hoof":[[16.6,0.4,0],[17.05,0.4,0],[17.5,0.4,0]]},
 chords: [[1,6,9],[2,7,11],[1,6,9],[4,7,11],[1,6,9],[2,6,9],[2,7,11],[1,6,9],[2,6,11],[2,7,11],[4,7,11],[1,6,9]],
    bright: [[2,6,9],[2,7,11],[1,4,7,9],[2,6,11],[2,7,11],[2,6,9],[4,7,11],[1,4,9],[2,6,9],[2,7,11],[1,4,7,9],[2,6,9]],
    mix({ mode = 'in', dist = 9, walk = 0, sun = 0 }) { const out = mode === 'out' || mode === 'over', s = out ? sm(.05, .5, Math.max(sun, mode === 'over' ? 1 : 0)) : 0;
      if (out) return { walk: .8 * (1 - s), follow: 0, beast: 0, home: .9 * (1 - s), sun: s };
      if (mode === 'dark') return { walk: .3, follow: 0, beast: 0, home: 0, sun: 0 };
      if (mode === 'kneel' || mode === 'home') return { walk: .6, follow: mode === 'home' ? .55 : 0, beast: 0, home: 1, sun: 0 };
      const near = mode === 'in' ? sm(6, 1.6, dist) * sm(3, 9, walk) : 1; return { walk: 1 - .3 * near, follow: sm(2, 10, walk) * (1 - .45 * near), beast: .9 * near, home: 0, sun: 0 }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
