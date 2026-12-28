/* sound.js - the small sounds of the deep, on real instruments and in the key of the music: sparks of life are single plucked strings, the great one's voice is a bassoon, and water only moves when the lamp does. */
window.Sound = music => {
  'use strict'; const S = Fx(music, SCORE), cl = v => Math.min(1, Math.max(0, v)); let rush = null, tick = 0, fled = 0; const N = [554, 698, 831, 1047, 1109], C = [139, 175, 208, 233, 277];
  return {
    set(s) { const t = music.ctx ? music.ctx.currentTime : 0; music.set({ still: s.still, speed: s.speed, near: s.near, trust: s.trust, dark: s.dark, fled: t < fled ? 1 : 0 }); if (!S.live()) return; if (!rush) rush = S.stream('bandpass', 420, .7, true, 1.9); S.to(rush.level, cl(s.speed * .9) * .10, .08); S.to(rush.tone, 260 + 700 * cl(s.speed), .1);
      if (t > tick) { const life = s.dread ? .02 : .12 + .6 * s.still * (1 - s.near); tick = t + S.rnd(.25, 1.2) / life; S.note('string', N[S.rnd(5) | 0], S.rnd(.05, .13) * (.5 + s.still), music.beat(.5), S.rnd(-.8, .8)); } },
    creak() {}, come() { if (!S.live()) return; const b = music.beat(1); [139, 208].forEach((f, i) => S.note('voice', f, .26, b + i * 2 * music.pulse, .4 - .4 * i)); },
    open() { if (S.live()) S.run('string', [277, 349, 415, 554, 698], .24, .5); },
    voice(v = 1, short) { if (!S.live()) return; const t = short ? S.now() : music.beat(1); S.note('voice', short ? 208 : C[S.rnd(5) | 0], (short ? .34 : .30) * v, t, S.rnd(-.3, .3)); },
    tap() { if (S.live()) S.note('string', 698, .32, S.now(), 0); },
    flee() { if (!S.live()) return; fled = S.ctx().currentTime + 3.5; const t = S.now(); [698, 554, 415, 349, 277].forEach((f, i) => S.note('string', f, .42, t + i * .09, -.4 + i * .2)); S.note('voice', 139, .4, t + .1, 0); },
    many() { if (!S.live()) return; const b = music.beat(3); [139, 208, 175, 277, 233].forEach((f, i) => S.note('voice', f, .30, b + i * 2 * music.pulse, [-.7, .6, -.3, .8, 0][i])); },
    rest() { S.rest(true); }, wake() { S.rest(false); }
  };
};
