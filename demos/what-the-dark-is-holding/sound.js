/* sound.js - a hiss of grains while they fall, and in it, now and then, one that rings: a plucked psaltery in the chord the music is playing. A knock is a knock on wood. Recordings of real instruments; the hiss is shaped noise and stops with the sand. */
window.Sound = function Sound(sm, music) {
  'use strict'; const S = Fx(music, SCORE), { abs, min, max, random, exp, sin } = Math; let n = null, resting = false, owe = 0, grit = 0; const E = [659, 784, 988, 1175, 1319, 1480];
  return {
    start() {}, rest(r) { if (r === resting) return; resting = r; S.rest(r); },      // only these small sounds rest; the music goes on for whoever is listening
    // half way round: everything lets go at once
    turn() { if (S.live()) S.run('grain', [1318.5, 987.8, 784, 659.3, 493.9, 392], .26, .25); },
    knock() { if (!S.live()) return; const t = S.now(); S.hit('knock', .5, t); for (let i = 0; i < 12; i++) S.puff('bandpass', S.rnd(2500, 6500), 1, .04 * random(), .05, t + .08 + .8 * random() * random(), S.rnd(-.4, .4)); },
    // it looks back: the chord opens from the bottom up
    reveal() { if (!S.live()) return; S.run('string', [246.9, 329.6, 392, 493.9], .36, .25); const b = music.beat(.25) + music.pulse; [659.3, 784, 987.8].forEach((f, i) => S.note('grain', f, .30, b + i * .25 * music.pulse, .3 * i)); },
    set(s) { music.set({ since: s.since, off: s.off || 0, up: s.up ? 1 : 0, fig: s.fig }); if (!S.live()) return; if (!n) n = [S.stream('bandpass', 3600, .7, false, .93), S.stream('lowpass', 90, .8, true, .5)]; if (resting && !document.hidden) this.rest(false); const w = min(1, abs(s.v) * .16), pour = min(1, s.since < .4 ? .35 + w : 1) * exp(-max(0, s.since - 1) / 3.4), h = pour > .02 ? pour * .075 + w * .012 : w * .012;
      grit += (random() - grit) * .3; S.to(n[0].level, h * (.75 + .5 * grit), .07); S.to(n[0].tone, 2500 + 2600 * pour + 500 * sin(s.t * .8), .12); S.to(n[1].level, w * .06, .1); S.to(n[1].tone, 70 + 130 * w, .1);
      owe += (pour * .10 + .003) * (.5 + random()); while (owe > 1) { owe -= 1; S.note('grain', E[random() * 6 | 0], .05 + .12 * random() * random() + .03 * pour, S.now() + .1 * random(), S.rnd(-.8, .8)); } }
  };
};
