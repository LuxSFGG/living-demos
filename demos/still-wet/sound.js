/* sound.js - a town that plays along with the band. Every house owns a note: how far along the quay it stands is WHEN it plays,
   how high on the hill is how HIGH it sounds. Light a window and it joins the tune, on the beat and in the chord of the moment. */
window.Sound = music => {
  'use strict'; const S = Fx(music, SCORE), STEPS = 32, me = {}; let brush = null, brushV = 0, next = 0, stepI = 0, resting = false;
  const SCALE = [196, 220, 246.94, 293.66, 329.63, 392, 440, 493.88, 587.33, 659.26, 783.99, 880, 987.77];
  const pitch = (h, V) => SCALE[Math.round(Math.max(0, Math.min(1, (V.quay - h.y) / (V.quay - V.hor * .5))) * (SCALE.length - 1))], place = (h, V) => h.x / V.end * 1.5 - .85;
  me.rest = r => { if (r === resting) return; resting = r; S.rest(r); if (!r) next = 0; };
  me.note = (h, V, v) => { if (S.live()) S.note('house', pitch(h, V) * 1.5, .34 * v, S.now(), place(h, V)); };
  me.set = (s, town, V) => {
    const N = town.houses.length; music.set({ T: s.T, lit: Math.max(0, s.lit - s.first) / Math.max(1, N * .86 - s.first), home: s.together, dawn: s.dawn }); if (!S.live()) return; if (resting && !document.hidden) me.rest(false);
    if (!brush) brush = S.stream('bandpass', 1500, .8); const t = S.now(); brushV *= .86; S.to(brush.level, Math.min(.022, brushV * .0007), .03); S.to(brush.tone, 900 + Math.min(1600, brushV * 22), .05);
    const step = music.pulse / 2; if (next < t - .2) { next = music.beat(.5); stepI = Math.round((music.where() + next - S.ctx().currentTime) / step); }     // the breeze runs along the quay on the music's own quavers
    while (next < t + .12) { const i = ((stepI % STEPS) + STEPS) % STEPS, L = town.houses.filter(h => h.lit > .5 && !h.tower && Math.floor(Math.max(0, Math.min(.999, h.x / V.end)) * STEPS) === i); if (L.length) { const h = L[Math.floor(stepI / STEPS) % L.length]; S.note('house', pitch(h, V) * 1.5, i % 4 ? .10 : .16, next, place(h, V)); h.pulse = 1; } next += step; stepI++; }
  };
  me.smear = d => { brushV = Math.min(90, brushV + d * .5); };
  me.dip = () => { if (S.live()) [587, 880, 1175].forEach((f, i) => S.note('string', f / 1.5, .26, S.now() + i * .06, .4)); };
  me.star = (x, y) => { if (S.live()) [1, 1.5].forEach((k, i) => S.note('string', SCALE[5 + Math.round(y * 6)] * 1.3 * k, .24 / (i + 1), S.now() + i * .09, x * 1.6 - .8)); };
  me.bell = () => { if (S.live()) { const b = music.beat(1); [0, 2, 4].forEach(i => S.note('bell', 330, .20, b + i * music.pulse, -.4)); } };
  me.horn = () => { if (S.live()) { const b = music.beat(1); [98, 147, 196].forEach((f, i) => S.note('low', f, .55, b + i * .5 * music.pulse, .5)); } };      // the red boat: three low strings, not a horn
  me.joy = () => { if (S.live()) S.run('string', [330, 392, 494, 587, 659, 784, 988], .30, .5); };
  me.dawn = () => { if (S.live()) S.run('house', [784, 659, 587, 494, 392, 330], .22, .5); };
  return me;
};
