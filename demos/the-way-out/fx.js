/* fx.js - a piece's own small sounds. They are recordings of real instruments (music/touch.webm, one small file, loaded with the music), never beeps. What has a pitch takes it from the chord of the moment;
   no recording is played twice running, and every touch is a little different. Water, rain, fire, sand and wind are shaped noise. */
window.Fx = (music, S) => {
  'use strict';
  let c = null, out, white, brown, reel = null; const me = {}, last = {}, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + (b - a) * Math.random(), oct = f => 69 + 12 * Math.log2(f / 440);
  const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, filt = (t, f, q, to) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, pan = (x, to) => { if (!c.createStereoPanner) return to; const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); p.connect(to); return p; };
  const noise = (sec, low) => { const n = c.sampleRate * sec | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), k = 3000; let z = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; z = (z + w * .03) / 1.02; d[i] = low ? z * 4 : w; } for (let i = 0; i < k; i++) d[i] = d[i] * i / k + d[n - k + i] * (1 - i / k); return b; };
  const start = () => { c = music.ctx; out = gain(1, music.fx); };
  // true when a sound may be made now
  me.live = () => { if (!music.on || !music.ctx || !music.ready) return false; if (!c) start(); reel = music.touch; return c.state === 'running'; };
  me.now = () => c.currentTime + .02; me.rnd = rnd; me.ctx = () => c; me.gain = gain; me.filt = filt; me.pan = pan; me.out = () => out; me.to = (p, v, t = .1) => p.setTargetAtTime(v, c.currentTime, t);
  // play one recording of the reel: k is its place in S.touch[name], semis how far it is moved
  const spin = (name, k, semis, v, t, x, soft) => { const [at, d] = S.touch[name][k], s = c.createBufferSource(), r = Math.pow(2, semis / 12), p = pan(x, out), g = gain(v, soft ? filt('lowpass', soft, .4, p) : p); s.buffer = reel; s.playbackRate.value = r; s.connect(g); s.start(Math.max(t, c.currentTime), at, d); last[name] = k; return s; };
  // a note on a real instrument, moved into the chord of the moment. f in Hz
  me.note = (name, f, v = .3, t = me.now(), x = 0, soft = 0, fit = true) => { if (!reel) return 0; if (fit) f = music.fit(f, t); const m = oct(f), L = S.touch[name].map((e, k) => [Math.abs(e[2] - m) + (k === last[name] ? 3 : 0) + rnd(.8), k]).sort((a, b) => a[0] - b[0]), k = L[0][1]; spin(name, k, m - S.touch[name][k][2], v * rnd(.85, 1.1), t, x, soft); return f; };
  // exactly this recording of the reel, for players that follow the visitor: place k, moved by semis, held for d seconds and let go
  me.play = (name, k, v, t = me.now(), x = 0, semis = 0, d = 0, soft = 0) => { if (!reel) return null; const [at, len] = S.touch[name][k], r = Math.pow(2, semis / 12), s = c.createBufferSource(), g = gain(v, pan(x, out)); t = Math.max(t, c.currentTime); s.buffer = reel; s.playbackRate.value = r; s.connect(soft ? filt('lowpass', soft, .4, g) : g); s.start(t, at, len); if (d) g.gain.setTargetAtTime(0, t + d, .16); return g; };
  // something struck that has no note of its own
  me.hit = (name, v = .3, t = me.now(), x = 0, soft = 0, shift = 0) => { if (!reel) return; const n = S.touch[name].length; let k = rnd(n) | 0; if (n > 1 && k === last[name]) k = (k + 1 + rnd(n - 1) | 0) % n; spin(name, k, shift + rnd(-.6, .6), v * rnd(.8, 1.1), t, x, soft); };
  // several notes in a row, on the music's own pulse: how a moment is marked
  me.run = (name, list, v = .3, step = .25) => { const b = music.beat(step); list.forEach((f, i) => me.note(name, f, v, b + i * step * music.pulse, (i / Math.max(1, list.length - 1) - .5) * .8)); };
  // a steady noise through a filter, silent until its level is set: water, rain, sand, fire
  me.stream = (type, f, q, low, rate = 1) => { white = white || noise(2); if (low) brown = brown || noise(3, true); const g = gain(0, out), x = filt(type, f, q, g), s = c.createBufferSource(); s.buffer = low ? brown : white; s.loop = true; s.playbackRate.value = rate; s.connect(x); s.start(0, rnd(1)); return { level: g.gain, tone: x.frequency }; };
  me.puff = (type, f, q, v, d, t = me.now(), x = 0) => { white = white || noise(2); const g = gain(0, pan(x, out)), s = c.createBufferSource(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0003, t + d); s.buffer = white; s.connect(filt(type, f, q, g)); s.start(t, rnd(1), d + .05); };
  // whatever fn plays goes through this filter instead of straight out: a voice on a telephone
  me.through = (node, fn) => { const o = out; out = node; try { fn(); } finally { out = o; } };
  me.rest = r => { if (c && out) me.to(out.gain, r ? 0 : 1, .3); };
  return me;
};
