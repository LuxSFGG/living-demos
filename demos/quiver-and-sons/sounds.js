/* sounds.js - where each recorded sound of this page lies on music/touch.webm: [start, length in seconds, note]. */
window.SCORE = (() => {
  return { L: 1, trim: 1, layers: [], mono: [],
 touch: {"low":[[0.05,1.3,41.0],[1.4,1.3,45.0],[2.75,1.3,48.0]],"mid":[[4.1,1.1,52.0],[5.25,1.1,55.0],[6.4,1.1,60.0]],"string":[[7.55,0.8,60.0],[8.4,0.8,64.0],[9.25,0.8,67.0],[10.1,0.8,72.0],[10.95,0.8,76.0],[11.8,0.8,81.0],[12.65,0.8,86.0]],"wet":[[13.5,0.45,0],[14.0,0.45,0],[14.5,0.45,0],[15.0,0.45,0]],"copper":[[15.5,0.7,0],[16.25,0.7,0],[17.0,0.7,0]]},
 chords: [],
    mix() { return {}; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
