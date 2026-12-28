/* sound.js - silent until somebody presses Listen. Sea, rain, wind, thunder, stove, cat and match are shaped noise worked out here; the bell, the clock, the far fog horn, the gulls and the clockwork
   that turns the lamp are made from recordings (CC0, see fonts-and-sounds.txt). Nothing hums: a sea is heard when a sea breaks, the bell when the water tips it, the clockwork when the lamp turns, gulls when there are gulls. Inside a room everything outside is muffled by two metres of stone. */
(() => {
  'use strict';
  const MAP = { bell: [[0.25, 2.3], [2.8, 2.3], [5.35, 2.3]], tick: [[7.9, 0.16], [8.31, 0.16], [8.72, 0.16]], horn: [[9.13, 4.1], [13.48, 4.4]], gull: [[18.13, 2.33], [20.71, 1.42], [22.38, 2.25], [24.88, 1.87]], cog: [[27.0, 0.13], [27.38, 0.13], [27.76, 0.13], [28.14, 0.13], [28.52, 0.13]] };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const graph = c => {
    const out = c.createGain(), comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; out.connect(comp).connect(c.destination); out.gain.value = .9;
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, B = (type, f, q, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };
    const wall = B('lowpass', 18000, .3, out), outside = G(1, wall), inside = G(0, out);
    // eleven seconds of soft noise, never the same twice in a row because each use starts somewhere else
    const n = c.sampleRate * 11, soft = c.createBuffer(2, n, c.sampleRate), hard = c.createBuffer(1, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = soft.getChannelData(k); let a = 0, b = 0, e = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = a * .9975 + w * .06; b = b * .963 + w * .16; e = e * .57 + w * .55; d[i] = (a + b + e * .6) * .22; } } { const d = hard.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } for (const b of [soft, hard]) for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k), m = c.sampleRate >> 1; for (let i = 0; i < m; i++) { const t = i / m; d[i] = d[i] * Math.sqrt(t) + d[n - m + i] * Math.sqrt(1 - t); } }
    const play = (buf, to, { at = 0, dur, rate = 1, loop } = {}) => { const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate; s.connect(to); const off = rnd(0, buf.duration - (dur || 1) * rate - .1); if (loop) { s.loop = true; s.loopEnd = buf.duration - .5; s.start(at, rnd(0, 4)); } else s.start(at, Math.max(0, off), dur * rate + .05); return s; };
    const bed = { swell: G(0, B('lowpass', 420, .4, outside)), wash: G(0, B('bandpass', 1300, .35, outside)), wind: G(0, B('bandpass', 480, .45, outside)), rain: G(0, B('highpass', 2600, .3, outside)), pane: G(0, B('bandpass', 1900, .5, inside)), stove: G(0, inside) };
    return { c, out, wall, outside, inside, soft, hard, G, B, play, bed };
  };
  const curve = (p, at, pts) => { p.setValueAtTime(Math.max(pts[0][1], 1e-4), at + pts[0][0]); for (const [t, v] of pts.slice(1)) p.linearRampToValueAtTime(Math.max(v, 1e-4), at + t); };
  // each effect: (graph, start time, how strong)
  const FX = {
    sea(g, at, s) { const { c, G, B, play, outside, soft, hard } = g, p = c.createStereoPanner(); p.pan.value = rnd(-.1, .5); p.connect(outside);
      const lo = G(0, p), lf = B('lowpass', rnd(120, 170), .5, lo); play(soft, lf, { at, dur: 3 }); curve(lo.gain, at, [[0, 0], [.03, 2.6 * s], [.22, 1.5 * s], [1.3, .25 * s], [2.9, 0]]);
      const mi = G(0, p), mf = B('lowpass', 700, .4, mi); play(soft, mf, { at, dur: 6 }); mf.frequency.setValueAtTime(500, at); mf.frequency.linearRampToValueAtTime(2300 + 900 * s, at + .5); mf.frequency.exponentialRampToValueAtTime(420, at + 5); curve(mi.gain, at, [[0, 0], [.12, .55 * s], [.6, .9 * s], [2, .4 * s], [5.8, 0]]);
      const hi = G(0, p), ht = B('lowpass', 5200, .3, hi), hf = B('highpass', 1700, .3, ht); play(hard, hf, { at: at + .15, dur: 5 }); curve(hi.gain, at + .15, [[0, 0], [.7, .045 * s], [1.6, .03 * s], [4.9, 0]]);
      for (let i = 0; i < 26 * s; i++) { const t = at + rnd(1.1, 3.6), q = G(0, p), f = B('bandpass', rnd(900, 3800), 1.2, q); play(hard, f, { at: t, dur: .05 }); curve(q.gain, t, [[0, 0], [.004, rnd(.02, .12) * s], [.045, 0]]); } },   // the water that falls back
    thunder(g, at, s) { const { G, B, play, outside, soft, hard } = g, m = G(0, outside), f = B('lowpass', 900, .3, m); play(soft, f, { at, dur: 8 }); f.frequency.setValueAtTime(1100 * s + 200, at); f.frequency.exponentialRampToValueAtTime(90, at + 6); const pts = [[0, 0]]; let t = .04; while (t < 6.6) { pts.push([t, rnd(.25, 1.5) * s * Math.exp(-t * .42)]); t += rnd(.09, .5); } pts.push([7.8, 0]); curve(m.gain, at, pts); if (s > .6) for (let i = 0; i < 9; i++) { const q = G(0, outside), b = B('highpass', 700, .4, q), z = at + rnd(0, .28); play(hard, b, { at: z, dur: .12 }); curve(q.gain, z, [[0, 0], [.003, rnd(.08, .3) * s], [.11, 0]]); } },
    match(g, at) { const { G, B, play, inside, hard } = g, m = G(0, inside), f = B('bandpass', 3000, .5, m); play(hard, f, { at, dur: .8 }); f.frequency.setValueAtTime(4200, at); f.frequency.exponentialRampToValueAtTime(1100, at + .5); curve(m.gain, at, [[0, 0], [.012, .22], [.05, .08], [.11, .20], [.3, .06], [.75, 0]]); },
    blow(g, at) { const { G, B, play, inside, soft } = g, m = G(0, inside), f = B('bandpass', 900, .5, m); play(soft, f, { at, dur: .5 }); curve(m.gain, at, [[0, 0], [.05, .8], [.16, .5], [.42, 0]]); },
    crackle(g, at, s) { const { G, B, play, inside, hard } = g; for (let i = 0; i < 1 + rnd(0, 4); i++) { const t = at + rnd(0, .35), q = G(0, inside), f = B('bandpass', rnd(700, 4200), rnd(.8, 2), q); play(hard, f, { at: t, dur: .04 }); curve(q.gain, t, [[0, 0], [.0015, rnd(.1, .5) * s], [rnd(.01, .035), 0]]); } },
    purr(g, at) { const { c, G, B, play, inside, soft } = g, m = G(0, inside), f = B('lowpass', 520, .5, m), h = B('highpass', 60, .4, f), z = G(0, h); play(soft, z, { at, dur: 5.6 }); let t = at; const p = []; while (t < at + 5.5) { const k = ((t - at) % 1.85) / 1.85, inn = k < .48; p.push([t - at, inn ? 1.5 : 1.0], [t - at + .012, .06]); t += inn ? rnd(.036, .040) : rnd(.042, .047); } curve(z.gain, at, [[0, 0], ...p.slice(1)]); curve(m.gain, at, [[0, 0], [.4, .55], [4.6, .5], [5.5, 0]]); },
    drops(g, at) { const { G, B, play, inside, hard } = g; for (let i = 0; i < 9; i++) { const t = at + rnd(0, .6), q = G(0, inside), f = B('bandpass', rnd(500, 1500), 1.6, q); play(hard, f, { at: t, dur: .06 }); curve(q.gain, t, [[0, 0], [.003, rnd(.1, .3)], [.05, 0]]); } },
    steam(g, at) { const { G, B, play, inside, hard } = g, m = G(0, inside), l = B('lowpass', 6500, .3, m), f = B('highpass', 2200, .3, l); play(hard, f, { at, dur: 2.6 }); curve(m.gain, at, [[0, 0], [.25, .07], [1.4, .09], [2.5, 0]]); }
  };
  let g = null, rec = null, on = false, last = {}, nextTick = 0, nextCrack = 0, nextGull = 0, nextHorn = 0, turned = 0, wasAz = null, lastCog = 0;
  const sample = (kind, at, vol, to, rate = 1, pan = 0) => { const L = MAP[kind]; if (!rec || !L) return; let i; do i = Math.floor(Math.random() * L.length); while (i === last[kind]); last[kind] = i; const s = g.c.createBufferSource(); s.buffer = rec; s.playbackRate.value = rate * rnd(.994, 1.006); const v = g.G(vol * rnd(.85, 1.1)); s.connect(v); if (pan) { const p = g.c.createStereoPanner(); p.pan.value = pan; v.connect(p).connect(to); } else v.connect(to); s.start(at, L[i][0] - .004, L[i][1]); };
  const go = (f, s = 1, wait = 0) => { if (g && on && g.c.state === 'running') FX[f](g, g.c.currentTime + .02 + wait, s); };
  window.Sound = {
    FX, graph, sample: (k, v) => g && on && sample(k, g.c.currentTime + .02, v, k === 'tick' ? g.inside : g.outside),
    get on() { return on; },
    async toggle(v) {
      on = v; if (v && !g) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = new C({ latencyHint: 'interactive' }); g = graph(c); for (const k of ['swell', 'wash', 'wind']) g.play(g.soft, g.bed[k], { loop: true }); g.play(g.hard, g.bed.rain, { loop: true }); g.play(g.hard, g.bed.pane, { loop: true, rate: .6 });
        fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a').then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).then(b => { rec = b; }).catch(() => { }); }
      if (!g) return; if (v) { await g.c.resume(); g.out.gain.setTargetAtTime(.9, g.c.currentTime, .3); } else { g.out.gain.setTargetAtTime(0, g.c.currentTime, .08); setTimeout(() => { if (!on) g.c.suspend(); }, 500); }
    },
    // every frame: w = { storm, height of the sea at the rock -1..1, gust 0..1, indoors 0..1, room, live 0..1 }
    hear(w) {
      if (!g || !on) return; const t = g.c.currentTime, S = (p, v, k = .25) => p.setTargetAtTime(v, t, k), s = w.storm, up = Math.max(0, w.height) ** 1.5, L = w.live;
      S(g.wall.frequency, 18000 * Math.pow(.026, w.indoors)); S(g.outside.gain, 1 - .45 * w.indoors); S(g.inside.gain, w.indoors);
      S(g.bed.swell.gain, L * (.05 + 1.1 * s) * (.25 + up)); S(g.bed.wash.gain, L * (.035 + .34 * s) * (.15 + 1.1 * up), .4); S(g.bed.wind.gain, L * s * s * (.10 + .55 * w.gust), .6); S(g.bed.rain.gain, L * Math.max(0, s - .45) * .11 * (.6 + .6 * w.gust), .5); S(g.bed.pane.gain, L * Math.max(0, s - .45) * .10 * (.3 + w.gust), .3);
      if (w.indoors > .7 && w.room === 2 && L > .5) { if (t > nextCrack) { FX.crackle(g, t + .02, .5); nextCrack = t + rnd(.3, 1.7); } if (t > nextTick) { sample('tick', t + .02, .16, g.inside); nextTick = t + 1; } }
      // quiet nights and mornings: gulls round the tower, and a fog horn a long way off, now and then
      if (!nextGull) { nextGull = t + rnd(3, 7); nextHorn = t + rnd(12, 22); }
      if (L > .5 && t > nextGull) { nextGull = t + rnd(8, 26) * (w.day > .5 ? .6 : 1); if (s < .5) sample('gull', t + .02, rnd(.10, .26), g.outside, rnd(.93, 1.07), rnd(-.7, .7)); }
      if (L > .5 && t > nextHorn) { nextHorn = t + rnd(48, 95); if (s < .42 && w.day < .5) sample('horn', t + .02, .16, g.outside, 1, .35); }
      // the clockwork under the lamp: one tooth for every six degrees, heard at the lamp and in the room below it
      if (wasAz !== null) turned += Math.abs(w.az - wasAz); wasAz = w.az; const near = Math.max(w.watch * .15, w.room === 0 ? w.indoors * .13 : 0);
      if (turned > .105) { turned = Math.min(turned - .105, .105); if (near > .02 && L > .3 && t - lastCog > .075) { lastCog = t; sample('cog', t + .01, near, g.out, rnd(.96, 1.05), .15); } }
    },
    sea: s => go('sea', s), thunder: (s, wait) => go('thunder', s, wait), bell: v => g && on && sample('bell', g.c.currentTime + .02, v, g.outside), horn: v => { if (g && on) { nextHorn = g.c.currentTime + rnd(50, 90); sample('horn', g.c.currentTime + .02, v, g.outside, 1, .2); } }, fx: (f, s) => go(f, s)
  };
  document.addEventListener('visibilitychange', () => { if (g && on) document.hidden ? g.c.suspend() : g.c.resume(); });
})();
