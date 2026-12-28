/* sound.js - silent until somebody asks. The waltz is our own, played by the synth Walzer with its own strings, bass and chimes and with recorded harp, flute, clarinet, violin, bells (VCSL, CC0) and plucked violas (VSCO 2 CE, CC0). Skin and water are designed in the same synth. */
(() => {
  'use strict';
  const MAP = {music: [[0.06, 28.0]], peel: [[28.12, 0.55], [28.73, 0.6], [29.39, 0.65], [30.1, 0.7], [30.86, 0.75]], open: [[31.67, 2.4]], lift: [[34.13, 1.3], [35.49, 1.3], [36.85, 1.3], [38.21, 1.3], [39.57, 1.3]], drop: [[40.93, 0.95], [41.94, 0.95], [42.95, 0.95]], drip: [[43.96, 0.36], [44.38, 0.36], [44.8, 0.36]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03, n = -1 } = {}) {
    const L = MAP[k]; let i; if (n >= 0) i = n % L.length; else do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Moon.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  let tune = null; const M = MAP.music[0];
  function music() { if (tune || !rec) return; tune = c.createBufferSource(); tune.buffer = rec; tune.loop = true; tune.loopStart = M[0]; tune.loopEnd = M[0] + M[1]; const g = c.createGain(); g.gain.value = .62; tune.connect(g).connect(out); tune.start(0, M[0]); }
  window.Sound = { play };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); music(); Moon.live.wake(); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
