/* small.js - the kit for a piece's own small sounds: strings, glass, water, wood. Made live, light, under the music. Whatever has a pitch takes it from the chord of the moment. */
window.Small = music => {
  'use strict';
  let c = null, out, wet, white, brown; const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + (b - a) * Math.random(), me = {}, strings = {};
  const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (t, f, q, to) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, pan = (x, to) => { if (!c.createStereoPanner) return to; const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); p.connect(to); return p; };
  const noise = (sec, low) => { const n = c.sampleRate * sec | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), k = 3000; let z = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; z = (z + w * .03) / 1.02; d[i] = low ? z * 4 : w; } for (let i = 0; i < k; i++) d[i] = d[i] * i / k + d[n - k + i] * (1 - i / k); return b; };
  const start = () => { c = music.ctx; out = gain(1, music.fx); white = noise(2); brown = noise(3, true);
    // a room for the price of four echoes
    wet = gain(.5, c.createGain()); const sum = gain(.42, out); [[.0797, -.6], [.1013, .6], [.1327, -.3], [.1571, .3]].forEach(([t, p]) => { const d = c.createDelay(.3), f = filt('lowpass', 2600, .3, d), g = gain(.72, f); d.delayTime.value = t; wet.connect(d); d.connect(g); d.connect(pan(p, sum)); }); };
  // true when a sound may be made now
  me.live = () => { if (!music.on || !music.ctx) return false; if (!c) start(); return c.state === 'running'; };
  me.now = () => c.currentTime + .02; me.rnd = rnd; me.gain = gain; me.filt = filt; me.pan = pan; me.ctx = () => c; me.out = () => out; me.wet = () => wet;
  me.to = (p, v, t = .1) => p.setTargetAtTime(v, c.currentTime, t);
  // a steady noise through a filter, silent until its level is set: wind, water, sand, fire
  me.stream = (type, f, q, low, rate = 1) => { const g = gain(0, out), x = filt(type, f, q, g), s = c.createBufferSource(); s.buffer = low ? brown : white; s.loop = true; s.playbackRate.value = rate; s.connect(x); s.start(0, rnd(1)); return { level: g.gain, tone: x.frequency }; };
  me.puff = (type, f, q, v, d, t = me.now(), low = false, x = 0) => { const g = gain(0, pan(x, out)), s = c.createBufferSource(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0003, t + d); s.buffer = low ? brown : white; s.connect(filt(type, f, q, g)); s.start(t, rnd(1), d + .05); };
  // struck glass or metal: a tone and a few overtones
  me.ping = (f, v, d, t = me.now(), x = 0, tones = [[1, 1, 1], [2.76, .3, .45]], fit = true) => { if (fit) f = music.fit(f, t); const p = pan(x, out), w = gain(.6, wet); for (const [r, a, k] of tones) { const o = c.createOscillator(), g = gain(0, p); g.connect(w); o.frequency.value = f * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .003); g.gain.exponentialRampToValueAtTime(.0002, t + d * k); o.connect(g); o.start(t); o.stop(t + d * k + .02); } return f; };
  // a plucked string, worked out once per note and played at the speed that puts it exactly in tune
  me.pluck = (f, v, t = me.now(), x = 0, soft = 2200, fit = true) => { if (fit) f = music.fit(f, t); const k = Math.round(12 * Math.log2(f / 440)), q = 440 * Math.pow(2, k / 12), N = Math.round(c.sampleRate / q); if (!strings[k]) { const L = c.sampleRate * 1.6 | 0, b = c.createBuffer(1, L, c.sampleRate), d = b.getChannelData(0); let z = 0; for (let i = 0; i < N; i++) { z += ((Math.random() * 2 - 1) - z) * .6; d[i] = z; } for (let i = N; i < L; i++) d[i] = (d[i - N] + (i > N ? d[i - N - 1] : 0)) * .4986; strings[k] = b; } const s = c.createBufferSource(), g = gain(v, pan(x, out)); g.connect(gain(.5, wet)); s.buffer = strings[k]; s.playbackRate.value = f * (N + .5) / c.sampleRate; s.connect(filt('lowpass', soft, .3, g)); s.start(t); };
  // several notes in a row, on the music's own pulse: how a moment is marked
  me.run = (list, v = .2, step = .25, how = 'pluck', d = 2) => { const b = music.beat(step); list.forEach((f, i) => { const t = b + i * step * music.pulse, x = (i / Math.max(1, list.length - 1) - .5) * .8; how === 'pluck' ? me.pluck(f, v, t, x) : me.ping(f, v, d, t, x); }); };
  me.rest = r => { if (c && out) me.to(out.gain, r ? 0 : 1, .3); };
  return me;
};
