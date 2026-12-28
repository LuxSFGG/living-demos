/* sound.js - the small sounds of the boat. Sea, rain, wind and paper are shaped noise and follow what is seen; the telephone is two struck bells, whoever is on the line plays a harmonica, and the rest are plucked violins: recordings of real instruments, in the chord of the moment. */
window.Sound = function Sound(sm, music) {
  'use strict'; const S = Fx(music, SCORE), ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, CHORD = [293.66, 369.99, 440, 587.33, 659.25, 440], TUNE = [[2, 3, 4, 3], [4, 3, 2, 1], [2, 4, 3, 4], [3, 2, 3, 4], [4, 3, 1, 2], [1, 2, 3, 4]]; let n = null, resting = false, shook = false, crk;
  const paper = () => { const c = S.ctx(), l = c.sampleRate * 2, b = c.createBuffer(1, l, c.sampleRate), d = b.getChannelData(0); let z = 0; for (let i = 0; i < l; i++) d[i] = z = Math.random() < .006 ? Math.random() * 2 - 1 : z * .82; return b; };
  const loop = (type, f, q, rate) => { const g = S.gain(0, S.out()), s = S.ctx().createBufferSource(); s.buffer = crk; s.loop = true; s.playbackRate.value = rate; s.connect(S.filt(type, f, q, g)); s.start(); return g.gain; };
  const make = () => { crk = paper(); n = { sea: S.stream('lowpass', 500, .4, true), wash: S.stream('bandpass', 900, .6, false, .8), wind: S.stream('bandpass', 420, .9, false, .7), rain: S.stream('highpass', 2600, .3), drum: loop('bandpass', 1500, .7, .7), tear: loop('highpass', 1200, .5, 1.6) }; };
  return {
    start() {}, ring() {},
    rest(r) { if (r === resting) return; resting = r; S.rest(r); },      // only these small sounds rest; the music goes on for whoever is listening
    set(w, s) { const p = s.phone; music.set({ w, lamp: s.lamp, calls: s.calls - (p.talk > 4.9 ? 1 : 0), up: p.up }); if (!S.live()) return; if (!n) make(); if (resting && !document.hidden) this.rest(false); const t = s.t, st = ss(.45, 1, w), hush = 1 - .6 * p.up, sin = Math.sin;
      S.to(n.sea.level, (.05 + .07 * st) * (.75 + .25 * sin(t * .5)) * hush); S.to(n.sea.tone, 420 + 500 * st); S.to(n.wash.level, (.007 + .013 * st) * (.5 + .5 * sin(t * .62) ** 2) * hush);
      const gust = .5 + .3 * sin(t * .37) + .2 * sin(t * .91); S.to(n.wind.level, st * .016 * gust * hush); S.to(n.wind.tone, 300 + 420 * gust); S.to(n.rain.level, ss(.62, .95, w) * .014 * hush); S.to(n.drum, ss(.62, .95, w) * .06 * hush); S.to(n.tear, Math.min(.14, Math.abs(s.vw) * .2) * (.3 + .7 * ss(.3, .6, w)), .04);
      // the bell: a clapper between two small gongs, twenty-two times a second for as long as it shakes
      const k = !!(p.ring && p.shake); if (k && !shook) for (let i = 0, b = S.now(); i < 16; i++) S.note('gong', i % 2 ? 880 : 1174.66, .10, b + i / 22, .1, 0, false); shook = k; },
    hum(k) { if (!S.live()) return; const b = music.beat(3), t = b + (b - S.now() < .5 ? 1.05 : 0), line = S.filt('highpass', 420, .7, S.filt('lowpass', 2600, .9, S.out())); S.through(line, () => TUNE[(k - 1) % 6].forEach((q, i) => S.note('line', CHORD[q], .55, t + i * 1.05, 0))); for (let i = 0; i < 9; i++) S.puff('bandpass', 1800, 1, .05, .03, t - .5 + 2 * Math.random()); },
    thunder(p, x) { if (!S.live()) return; const b = music.beat(.5); [1174.66, 880, 739.99, 587.33, 440, 293.66].forEach((f, i) => S.note('string', f, .30 * (.5 + .5 * p), b + i * .0875, .5 - .2 * i)); const t = S.now(); S.puff('highpass', 900, .3, .09 * p, .28, t, x); S.puff('lowpass', 260, .5, .30 * p, 1.6, t + .06, x); },
    splash(v) { if (!S.live() || v < .1) return; const t = S.now(); v = Math.min(1.4, v); S.puff('lowpass', 2400, .3, .06 * v, .45, t); S.puff('bandpass', 700, .5, .07 * v, 1.1, t + .05); },
    match() { if (!S.live()) return; const t = S.now(); S.puff('bandpass', 3400, .8, .11, .18, t); S.puff('bandpass', 2200, .6, .05, .9, t + .12); S.run('string', [440, 587.33, 880, 1174.66], .30, .25); },
    douse() { if (S.live()) S.puff('highpass', 3000, .5, .07, .7); }
  };
};
