/* sound.js - you ring the bell, and the music waits for you. Every stroke brings the next chord and the next bit of the tune, in the time you keep: a harp, violins, low strings, all real recordings.
   A second bell far away answers. When nobody rings, the loops in music.js remember the tune. */
window.Sound = music => {
  'use strict'; const S = Fx(music, SCORE), me = {}, CH = [0, 1, 2, 3, 1, 4, 2, 3, 0, 1, 2, 4, 1, 2, 3, 0];
  const HARP = SCORE.touch.harp.map(e => e[2]), V = [[47, 54, 59, 62], [43, 55, 59, 62], [52, 55, 59, 64], [54, 54, 59, 61], [50, 54, 57, 62]], P = [66, 67, 71, 73, 74, 76, 78, 79];       // the chords' own notes; the tune's eight notes
  // for each stroke: when in the stroke, which note, for how long
  const T = [[[0, 0, .5], [.5, 2, .5]], [[0, 4, .75], [.75, 3, .25]], [[0, 2, .5], [.5, 1, .5]], [[0, 3, 1]], [[0, 2, .5], [.5, 4, .5]], [[0, 6, .75], [.75, 5, .25]], [[0, 5, .5], [.5, 4, .5]], [[0, 3, .5], [.5, 2, .5]],
    [[0, 4, .5], [.5, 6, .5]], [[0, 7, .75], [.75, 6, .25]], [[0, 5, .5], [.5, 7, .5]], [[0, 6, 1]], [[0, 4, .5], [.5, 2, .5]], [[0, 5, .5], [.5, 4, .5]], [[0, 3, .5], [.5, 5, .5]], [[0, 2, 1]]];
  let k = -1, last = -99, d = 1.7, open = [], bed = null, company = 0, resting = false;
  const ringing = t => t - last < Math.max(4.5, 2.6 * d), put = (g, at) => { if (g) open.push([g, at]); return g; };
  me.rest = r => { if (r === resting) return; resting = r; S.rest(r); };
  me.toll = v => {
    if (!S.live()) return; if (resting && !document.hidden) me.rest(false); const t = S.now(), c = S.ctx(), gap = t - last;
    if (!ringing(t)) { k = Math.floor(music.where() / music.pulse) % 16; d = 1.5; } else { k = (k + 1) % 16; if (gap > .8) d = Math.min(2.3, Math.max(1.05, .25 * d + .75 * gap)); }
    for (const [g, at] of open) if (at > t) { g.gain.cancelScheduledValues(0); g.gain.value = 0; } open = []; last = t; const h = V[CH[k]], full = .55 + .45 * company;
    S.play('great', v > .55 ? 0 : 1, .55 + .45 * v, t);
    if (bed) bed.gain.setTargetAtTime(0, t + .1, .35); bed = S.play('chord', CH[k], .42 * full + .1, t);
    h.forEach((m, i) => { const at = t + i * d / 4; let j = 0; HARP.forEach((q, n) => { if (Math.abs(q - m) < Math.abs(HARP[j] - m)) j = n; }); put(S.play('harp', j, (i ? .36 : .42) * S.rnd(.85, 1.1), at, -.3 + .1 * i, m - HARP[j]), at); });
    for (const [f, n, len] of T[k]) { put(S.play('tune', n, .62 + .2 * company, t + f * d, -.15, 0, len * d * .98), t + f * d); if (company > .3) put(S.play('tune', n, .34 * company, t + f * d + .012, .35, -12, len * d * .98, 1800), t + f * d); }
  };
  me.far = q => { if (S.live()) S.note('far', 370, .30 * q, S.now(), .5, 2200); };
  me.lamp = n => { if (!S.live()) return; const t = S.now(); [294, 370, 494].forEach((f, i) => S.note('harp', f, .40, t + i * d / 8, .3 - .2 * i)); };           // somebody has found the way
  me.creak = () => {};
  me.set = (s, b) => { const t = music.ctx ? music.ctx.currentTime : 0; company += (s.lamp - company) * .02; music.set({ ring: ringing(t) ? 1 : 0, company: s.lamp }); if (S.live() && resting && !document.hidden) me.rest(false); };
  return me;
};
