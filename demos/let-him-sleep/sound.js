/* sound.js - a fingernail on lacquer, and everything else on real instruments, in the key of the music: his voice is a double bass, the chips are wood, the village drum is a drum, and you beat it. */
window.Sound = music => {
  'use strict'; const S = Fx(music, SCORE), me = {}; let nail = null, nail2 = null, sc = 0, resting = false, dug = 0;
  const down = (list, v, step = .16) => { const t = S.now(); list.forEach((f, i) => S.note(f < 180 ? 'low' : 'string', f, v, t + i * step, 0)); }, chips = (n, v, d) => { const t = S.now(); for (let i = 0; i < n; i++) S.hit('wood', v * S.rnd(.4, 1), t + d * Math.random() ** 1.5, S.rnd(-.7, .7), 0, S.rnd(-3, 5)); };
  me.rest = r => { if (r === resting) return; resting = r; S.rest(r); };
  me.scrape = d => { sc = Math.min(1, sc + d * .018); dug = Math.min(1, dug + d / 2600); };
  me.wake = () => { if (S.live()) { down([147, 110, 87], .7, .22); chips(9, .16, 1.4); } };
  me.roar = () => { if (S.live()) { const b = music.beat(.5); [87, 73, 87, 110].forEach((f, i) => S.note('low', f, .8, b + i * .5 * music.pulse, 0)); S.hit('drum', .55, b); chips(16, .2, 1.8); } };
  me.growl = () => { if (S.live()) down([110, 87, 73], .7, .2); };
  me.gulp = () => { if (S.live()) down([880, 698, 587, 440, 349, 147, 110, 73], .42, .11); };
  me.drum = k => { if (!S.live()) return; const t = S.now(); S.hit('drum', .95, t, 0); const b = music.beat(.5); [0, .5, .75].forEach((q, i) => S.hit('drum', [.32, .22, .28][i], b + (b - t < .12 ? .375 : 0) + q * music.pulse, [-.6, .6, -.3][i], 0, 3)); if (k > 1) S.hit('wood', .2, b, .5); };      // yours at once; the village answers on the beat
  me.spit = () => { if (S.live()) { down([73, 87, 110, 147], .7, .2); } }; me.free = () => { if (S.live()) S.run('string', [349, 440, 523, 587, 698, 880], .42, .25); }; me.lull = () => {};
  me.set = (s, D, size) => {
    if (s.mood !== 'sleep') dug = 0; else dug *= .9994; music.set({ mood: s.mood, stir: dug * 1.6, beats: s.beats }); if (!S.live()) return; if (resting && !document.hidden) me.rest(false);
    if (!nail) { nail = S.stream('bandpass', 2600, 1.1); nail2 = S.stream('bandpass', 760, 2.4, false, .4); } sc *= .80; S.to(nail.level, .16 * sc, .015); S.to(nail2.level, .12 * sc, .015); S.to(nail.tone, 1900 + 2300 * sc, .03);
  };
  return me;
};
