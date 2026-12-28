/* score.js - what the music of the shield does. T: 0 he is still here, 1 it is over. w: how fast it is turning. stay, kept: holding on. */
window.SCORE = (() => {
  'use strict'; const cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  return { L: 30, beat: .625, trim: .97, layers: ['ash', 'war', 'cry', 'morning', 'song', 'hold'], touch: {"lyre":[[0.05,1.5,50.0],[1.6,1.5,57.0],[3.15,1.5,62.0],[4.7,1.5,65.0],[6.25,1.5,69.0],[7.8,1.5,74.0],[9.35,1.5,77.0],[10.9,1.5,81.0]],"bronze":[[12.45,2.0,62.0],[14.5,2.0,69.0],[16.55,2.0,74.0]],"blow":[[18.6,0.5,0],[19.15,0.5,0],[19.7,0.5,0],[20.25,0.5,0]]},
 chords: [[0,5,9],[0,5,9],[2,5,10],[0,5,9],[2,7,10],[0,5,9],[0,4,10],[0,5,9],[2,5,10],[0,4,7],[0,5,9],[2,5,10],[2,5,7,10],[0,4,7],[2,5,10],[0,4,9]],
    // the war is louder while it is being turned, and the shout in it only comes where the fighting is. At the beginning the lullaby; the longer you hold on, the more voices it has
    mix({ T, w, stay = 0, kept = 0 }) { const mv = cl(Math.abs(w) / 2), home = kept ? 1 : sm(.075, .02, T), ash = kept ? 0 : sm(.80, .93, T), war = kept ? 0 : sm(.11, .24, T) * sm(.95, .84, T), cry = kept ? 0 : sm(.30, .46, T) * sm(.90, .78, T);
      return { ash, war: war * (.72 + .28 * mv), cry: cry * (.70 + .30 * mv), morning: Math.max(home, kept ? 1 : sm(.32, .14, T)), song: home, hold: kept ? 1 : home * sm(.5, 12, stay) }; } };
})();
if (typeof module !== 'undefined') module.exports = window.SCORE;
