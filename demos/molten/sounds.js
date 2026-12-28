/* sounds.js - where each recorded sound of this page lies on music/touch.webm: [start, length in seconds, note]. */
window.SCORE = (() => {
  return { L: 1, trim: 1, layers: [], mono: [],
 touch: {"kick":[[0.05,0.55,0],[0.65,0.55,0],[1.25,0.55,0]],"rim":[[1.85,0.35,0],[2.25,0.35,0],[2.65,0.35,0]],"hat":[[3.05,0.16,0],[3.26,0.16,0],[3.47,0.16,0],[3.68,0.16,0]],"bass":[[3.89,0.9,29.0],[4.84,0.9,33.0],[5.79,0.9,36.0],[6.74,0.9,40.0],[7.69,0.9,43.0]],"string":[[8.64,1.6,65.0],[10.29,1.6,69.0],[11.94,1.6,72.0],[13.59,1.6,76.0],[15.24,1.6,79.0],[16.89,1.6,83.0]]},
 chords: [],
    mix() { return {}; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
