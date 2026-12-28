/* score.js - what the music of the bell does. ring: the bell is being rung (then the live players in sound.js have the music). company: how many have come out of the cloud, 0..1. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v));
  return { L: 30, beat: 1.875, trim: 1, hint: 'interactive', layers: ['alone', 'company'], mono: [],
 touch: {"great":[[0.05,6.5,0],[6.6,6.5,0]],"far":[[13.15,4.0,66.0]],"chord":[[17.2,3.2,0],[20.45,3.2,0],[23.7,3.2,0],[26.95,3.2,0],[30.2,3.2,0]],"tune":[[33.45,2.5,66.0],[36.0,2.5,67.0],[38.55,2.5,71.0],[41.1,2.5,73.0],[43.65,2.5,74.0],[46.2,2.5,76.0],[48.75,2.5,78.0],[51.3,2.5,79.0]],"harp":[[53.85,1.7,50.0],[55.6,1.7,52.0],[57.35,1.7,54.0],[59.1,1.7,55.0],[60.85,1.7,59.0],[62.6,1.7,61.0],[64.35,1.7,62.0],[66.1,1.7,64.0],[67.85,1.7,66.0],[69.6,1.7,69.0],[71.35,1.7,71.0],[73.1,1.7,74.0]]},
 chords: [[2,6,11],[2,7,11],[4,7,11],[1,6,11],[2,7,11],[2,6,9],[4,7,11],[1,6,11],[2,6,11],[2,7,11],[4,7,11],[2,6,9],[2,7,11],[4,7,11],[1,6,11],[2,6,11]],
    mix({ ring = 0, company = 0 }) { return ring ? { alone: 0, company: 0 } : { alone: 1 - .35 * cl(company), company: .95 * cl(company) }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
