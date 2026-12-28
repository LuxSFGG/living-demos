/* sound.js - the small sounds of the cave: breath and fire (shaped noise), hands that answer on a reed pipe, each with its own note, and the dancer's drum. All in time and in key with the music. */
window.Sound = music => {
  'use strict'; const S = Fx(music, SCORE), cl = v => Math.min(1, Math.max(0, v)); let breath = null, spray = null, crack = 0;
  return {
    set(s) { music.set({ fire: s.fire, run: s.run, peak: s.peak }); if (!S.live()) return; const t = S.ctx().currentTime; if (!breath) { breath = S.stream('bandpass', 700, .8); spray = S.stream('bandpass', 2100, 1.1); }
      S.to(breath.level, .055 * s.breath, s.breath > .3 ? .07 : .12); S.to(breath.tone, 520 + 520 * s.breath, .09); S.to(spray.level, .035 * s.spray, .05);
      if (t > crack) { crack = t + S.rnd(.05, .6) / (.25 + 2 * s.fire + s.breath); S.puff('bandpass', S.rnd(900, 4200), S.rnd(1, 5), S.rnd(.02, .10) * (.2 + .8 * s.fire), S.rnd(.008, .035), t + .02, S.rnd(-.4, .4)); } },
    hooves() {},                                                                                                             // the herd runs in the music
    drum() { if (!S.live()) return; const b = music.beat(1); [0, 1, 2, 3].forEach(i => S.hit('drum', i % 2 ? .4 : .7, b + i * music.pulse)); },
    // the larger the hand the lower the voice; every hand keeps its own note of the chord
    sing(h, v = 1) { if (!S.live()) return; const N = [220, 262, 294, 330, 392, 440, 523, 587, 659], i = Math.round((1 - cl((h.s - .25) / .5)) * 5 + (h.x * .013 + h.seed) % 3.4), t = music.beat(1 / 3), f = N[Math.min(8, Math.max(0, i))]; S.note('voice', f * 1.0, .34 * v, t, .3 - .6 * Math.random()); S.note('thumb', f * 2, .30 * v, t, 0); },
    rest() { S.rest(true); }, wake() { S.rest(false); }
  };
};
