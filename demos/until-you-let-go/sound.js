/* sound.js - the small sounds of the shield itself: the pin it turns on, bronze struck by bronze, a lyre at either end of the story. Recordings of real instruments, in the chord of the moment; the turning and the fires are shaped noise and only there while they are seen. */
window.Sound = music => {
  'use strict'; const S = Fx(music, SCORE), cl = v => Math.min(1, Math.max(0, v)), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }; let roll = null, fire, lastT = -1, lastB = 0;
  return {
    get on() { return music.on; }, start() {},
    set(s) { music.set(s); if (!S.live()) return; if (!roll) { roll = S.stream('bandpass', 140, 1, true, .9); fire = S.stream('lowpass', 900, .4, false, .6); } const mv = cl(Math.abs(s.w) / 2.5); S.to(roll.level, mv < .01 ? 0 : .13 * Math.pow(mv, .7), .06); S.to(roll.tone, 90 + 190 * mv, .08); S.to(fire.level, .014 * sm(.50, .62, s.T) * sm(1.02, .84, s.T), .3); },
    // every few degrees something on the ring passes: a tick of the pin, and in the war a blow
    tick(v, T) { if (!S.live()) return; const t = S.now(); if (t - lastT < .055) return; lastT = t; S.puff('bandpass', S.rnd(850, 1100), 2.5, .05 + .05 * cl(v / 4), .025, t); if (Math.random() < sm(.34, .46, T) * sm(.96, .80, T) * .30) { const b = music.beat(.25); if (b - lastB > .1) { lastB = b; S.hit('blow', S.rnd(.05, .11), b, S.rnd(-.7, .7)); S.note('bronze', S.rnd(300, 600), S.rnd(.04, .08), b, S.rnd(-.7, .7)); } } },
    dir: 1, stop(T, v) { if (!S.live()) return; S.run('lyre', T === 0 ? [147, 220, 294, 440] : [294, 220, 147, 110], .34, .25); S.note('bronze', T === 0 ? 440 : 294, .10 + .08 * v, S.now()); },
    keep() { if (!S.live()) return; S.run('lyre', [147, 220, 294, 349, 440, 587, 698, 880], .36, .25); S.note('bronze', 294, .16, music.beat(.25)); },
    rest() { S.rest(true); }, wake() { S.rest(false); }      // only these small sounds rest; the music goes on for whoever is listening
  };
};
