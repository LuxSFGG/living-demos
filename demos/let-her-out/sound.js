/* sound.js - the small sounds of the church: a dry crack for every pane (shaped noise) and with it its own note on a harpsichord, low glass low and high glass high, so that breaking is also playing; splinters are a triangle, the bird is a psaltery. All in the key of the moment. */
window.Sound = music => {
  'use strict'; const S = Fx(music, SCORE), dark = SCORE.chords, N = [196, 233, 294, 349, 392, 466, 587, 698, 784, 880, 932]; let last = -1, chip = -1;
  const crack = (t, v, x) => { S.puff('highpass', 3200, .5, .11 * v, .09, t, x); for (let i = 0; i < 4; i++) S.puff('bandpass', S.rnd(2600, 7000), 3, .05 * v * Math.random(), S.rnd(.02, .07), t + .02 + .2 * Math.random(), x); };
  return {
    set(s) { SCORE.chords = s.mode === 'free' || s.mode === 'gone' ? SCORE.bright : dark; music.set({ open: s.open, mode: s.mode, tm: s.tm }); },
    smash(x, y, p, size) { if (!S.live()) return; const t = S.now(); if (t - last < .045 && Math.random() < .7) return; last = t; const v = Math.min(1, .45 + p * .35); crack(t, v, x); S.note('pane', N[Math.max(0, Math.min(10, Math.round((1 - y) * 8) + (size < 250 ? 2 : 0)))], .40 * v, t + .01, x * .7); if (Math.random() < .5) S.hit('shard', .10 * v, t + .05, x); },
    knock() { if (S.live()) S.hit('heart', .3); }, touch(id) { if (!S.live()) return; const t = S.now(), k = id % 7; [0, 2, 4].forEach((j, i) => S.note('string', N[k + j], .30, t + i * .08, -.3 + .3 * i)); },
    tinkle(k) { if (!S.live()) return; const t = S.now(); if (t - chip < .09) return; chip = t; S.hit('shard', .045 * Math.min(3, k), t, S.rnd(-.8, .8), 0, S.rnd(0, 6)); },
    heart(v) { if (!S.live()) return; const b = S.now(); S.hit('heart', .20 * v, b, 0, 700); S.hit('heart', .13 * v, b + .21, 0, 700); }, strain() { if (S.live()) S.run('pane', [294, 349, 392, 466, 587, 698, 784, 880], .34, .25); },
    free() { if (!S.live()) return; const t = S.now(); SCORE.chords = SCORE.bright; for (let i = 0; i < 4; i++) crack(t + i * .07, .8, S.rnd(-.8, .8)); [294, 392, 494, 587, 784, 880].forEach((f, i) => { S.note('pane', f, .42, t + .05 + i * .07, -.5 + .2 * i); S.note('string', f * 1.0, .30, t + .05 + i * .07, .5 - .2 * i); }); },
    wing(k) { if (S.live()) S.puff('bandpass', 420, .8, .035 + .04 * k, .30, S.now() + .03, S.rnd(-.2, .2)); }, gift() { if (S.live()) S.run('string', [392, 494, 587, 784, 988], .36, .5); },
    set1(x, y) { if (S.live() && Math.random() < .35) S.note('string', N[Math.min(10, Math.round((1 - y) * 8) + 2)], .10, S.now() + .05 * Math.random(), x); }, mend() {},
    rest() { S.rest(true); }, wake() { S.rest(false); }
  };
};
