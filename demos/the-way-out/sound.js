/* sound.js - the thread is a string: every bit you draw is plucked on the beat, in the chord of the moment. He is a bassoon and a frame drum, and he only sounds large. */
window.Sound = music => {
  'use strict'; const S = Fx(music, SCORE), dark = SCORE.chords; let last = -1; const N = [185, 220, 247, 294, 330, 370, 440, 494, 587, 659, 740, 880], low = (list, step, v = .6) => { const t = S.now(); list.forEach((f, i) => S.note('low', f, v, t + i * step)); };
  return {
    set(s) { const out = s.mode === 'out' && s.sun > .2 || s.mode === 'over'; SCORE.chords = out ? SCORE.bright : dark; music.set({ mode: s.mode, dist: s.dist, walk: s.walk, sun: s.sun }); },
    pluck(len, x) { if (!S.live()) return; const t = music.beat(.25); if (t - last < .1) return; last = t; const k = Math.round(5.5 + 3.8 * Math.sin(len * .55) + 1.7 * Math.sin(len * .23 + 1)); S.note('thread', N[Math.max(0, Math.min(11, k))], .30, t, x * .8); },
    foot() {}, hoof(v, x, run) { if (S.live() && v > .15) S.hit('hoof', (run ? .30 : .16) * v, S.now(), x, 900); },
    growl() { if (S.live()) { S.note('voice', 185, .5, S.now()); S.note('voice', 147, .5, S.now() + .5); } }, charge() { if (S.live()) low([92, 110, 92, 139, 92, 110], .16, .7); },
    out() { if (S.live()) low([92], .1, .7); }, relight() { if (S.live()) S.run('thread', [370, 440, 554], .34, .5); },
    gate() { if (S.live()) S.run('thread', [294, 370, 440, 587, 740], .40, .5); }, sunrise() { if (S.live()) S.run('thread', [294, 370, 440, 587, 740, 880, 740, 880], .34, .5); },
    rest() { S.rest(true); }, wake() { S.rest(false); }
  };
};
