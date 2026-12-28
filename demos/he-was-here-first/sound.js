/* sound.js - the small sounds of the fight, all real strings, in the key of the music: your lightning is psaltery and lute, his anger is low cellos. */
window.Sound = music => {
  'use strict'; const S = Fx(music, SCORE); let last = 0;
  const soon = gap => { const t = S.now(); if (t - last < gap) return 0; last = t; return t; };
  return {
    strike() { if (!S.live()) return; const t = S.now(); [523, 784, 1047].forEach((f, i) => S.note('spark', f, .22, t + i * .055, -.3 + i * .3)); },                          // you
    crack(p) { if (!S.live()) return; const t = soon(.14); if (!t) return; S.note('spark', 1047, .20 * p, t, .25); S.note('string', 523, .24 * p, t + .05, -.2); },
    roar(p) { if (!S.live()) return; const b = music.beat(.5); [196, 156, 131].forEach((f, i) => S.note('low', f, .55 * Math.min(1, p), b + i * .5 * music.pulse, .1 * i)); },          // he answers on the beat
    grab(deep) { if (!S.live()) return; const t = S.now(); (deep ? [392, 311, 262, 196, 131] : [392, 262, 196]).forEach((f, i) => S.note(f > 200 ? 'string' : 'low', f, .42, t + i * .1, 0)); },
    thud() { if (S.live()) S.note('low', 98, .5, S.now(), .2); }, far() {},
    peace() { if (S.live()) S.run('string', [262, 311, 392, 466, 523, 622, 784], .42, .5); },
    set(s) { music.set(s); }, rest() { S.rest(true); }, wake() { S.rest(false); },
  };
};
