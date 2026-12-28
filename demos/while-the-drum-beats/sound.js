/* sound.js - you are the drum. The blow sounds at once, and everything the crew does hangs on it: oars, hull, the song, step by step, in your tempo. The better you keep time, the more of them play. All real recordings; the oars' water is shaped noise. */
window.Sound = music => {
  'use strict'; const S = Fx(music, SCORE), cl = v => Math.min(1, Math.max(0, v));
  const N = { C: 60, 'C#': 61, D: 62, E: 64, F: 65, 'F#': 66, G: 67, A: 69, Bb: 70, B: 71 }, notes = s => s.split('|').map(w => w.trim().split(' ').map(n => N[n.slice(0, -1)] + 12 * (n.slice(-1) - 4)));
  const ROOT = ['D D F F C C D D Bb Bb F F G A D D', 'D D Bb Bb F F C C D D Bb Bb C C D D', 'D D G G D D A A G G A A D A D D'].map(s => s.split(' '));
  const TUNE = ['D4|D4 F4|A4|G4 F4|E4|C4 E4|F4|D4|D4|F4 G4|A4|C5|Bb4 G4|A4 E4|D4|D4', 'A4|A4 C5|D5|D5 C5|A4|F4 A4|G4|E4|F4|F4 A4|D5|F5|E5|C5 G4|D5|D5', 'F#4|F#4 A4|D5|B4|A4|F#4 A4|E4|E4|B4|B4 D5|C#5|E5|F#5|E5 C#5|D5|D5'].map(notes);
  const THIRD = { D: [62, 65, 69], F: [60, 65, 69], C: [60, 64, 67], Bb: [62, 65, 70], G: [62, 67, 70], A: [62, 64, 69] }, MAJ = { D: [62, 66, 69], G: [62, 67, 71], A: [61, 64, 69] };
  let k = -1, last = -99, T = .9, open = [], old = [], drumN = 0, dawn = 0;
  const near = (name, m) => { let j = 0; SCORE.touch[name].forEach((e, i) => { if (Math.abs(e[2] - m) < Math.abs(SCORE.touch[name][j][2] - m)) j = i; }); return [j, m - SCORE.touch[name][j][2]]; };
  const put = (name, m, v, t, x, d, soft) => { const [j, s] = near(name, m), g = S.play(name, j, v * S.rnd(.92, 1.05), t, x, s, d, soft); if (g) open.push([g, t]); };
  const beating = t => t - last < Math.max(2.6, 2.4 * T);
  return {
    set(s) { dawn = s.dawn; const t = music.ctx ? music.ctx.currentTime : 0; music.set({ beat: beating(t) ? 1 : 0, dawn: s.dawn }); },
    hit({ T: beat, groove, home }) {
      if (!S.live()) return; const c = S.ctx(), t = c.currentTime + .004; T = Math.min(1.6, Math.max(.35, beat)); if (!beating(t)) k = Math.floor(music.where() / music.pulse) % 32; else k = (k + 1) % 32; last = t;
      for (const [g, at] of open) if (at > t) { g.gain.cancelScheduledValues(0); g.gain.value = 0; } else g.gain.setTargetAtTime(0, t + .03, .09); open = [];
      drumN = (drumN + 1 + (Math.random() * 2 | 0)) % 4; S.play('drum', drumN, .62 + .22 * groove, t, 0, S.rnd(-.4, .4));                        // yours, always first and always loudest
      const maj = home || dawn > .5, v = maj ? 2 : k >> 4, i = k % 16, r = ROOT[v][i], root = N[r] - 24, tri = (maj ? MAJ : THIRD)[r];
      put('bass', root > 45 ? root - 12 : root, .34, t, .3, 0); if (groove < .08) return;
      S.puff('bandpass', S.rnd(900, 1500), .8, .035 + .03 * groove, Math.min(.5, T * .5), t + .06, S.rnd(-.5, .5)); if (groove > .2) S.hit('soft', .22, t + T / 2, -.2);
      const g = cl((groove - .2) / .6); if (groove >= .2) put('hull', root > 44 ? root - 12 : root, .20 + .18 * g, t, .1, T * .96);
      const w = TUNE[v][i], len = T / w.length; w.forEach((m, j) => { const at = t + j * len, d = len * .94; if (groove >= .15) put('crew', m, .30 + .20 * g, at, -.1, d); if (groove > .55) put('high', m + 12, .10 + .20 * cl((groove - .55) / .4), at, -.35, d); });
      if (groove > .4) tri.forEach((m, j) => put('harp', m, .26 * g, t + (j + 1) * T / 4, .4 - .2 * j, 0));
      if (groove > .7) [.25, .5, .75].forEach((q, j) => S.hit('hand', [.13, .19, .15][j], t + q * T, [.5, -.5, .3][j])); },
    wakes() { if (S.live()) { const t = S.now(); [50, 53, 57].forEach((m, i) => put('bass', m - 12, .5, t + i * T / 2, 0, 0)); } }, dives() { if (S.live()) { const t = S.now(); [57, 53, 50, 45].forEach((m, i) => put('bass', m - 12, .5, t + i * .18, 0, 0)); } },
    dawns() { if (S.live()) { const t = S.now(); [62, 66, 69, 74, 78, 81].forEach((m, i) => put('harp', m, .42, t + i * T / 4, -.4 + .16 * i, 0)); } },
    rest() { S.rest(true); }, wake() { S.rest(false); }
  };
};
