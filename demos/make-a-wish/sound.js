/* sound.js - silent until somebody asks. The birthday waltz (melody in the public domain) is played by the synth Walzer with its own voices and with recorded violin, clarinet, flute, harp, psaltery, bassoon, bells and drums (VCSL and VSCO 2 CE, CC0). Fire and breath are designed in the same synth. */
(() => {
  'use strict';
  const MAP = {waltz: [[0.06, 8.75]], finale: [[8.87, 6.6]], leap: [[15.53, 0.42], [16.01, 0.45], [16.52, 0.48], [17.06, 0.51]], lit: [[17.63, 1.0], [18.69, 1.0], [19.75, 1.0], [20.81, 1.0], [21.87, 1.0]], breath: [[22.93, 1.75]], out: [[24.74, 0.3], [25.1, 0.3], [25.46, 0.3]], pop: [[25.82, 0.33], [26.21, 0.33], [26.6, 0.33], [26.99, 0.33], [27.38, 0.33]], big: [[27.77, 1.9]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; if (!L) return; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Demo.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]); if (L[i][1] > 5) { long && long.g.gain.setTargetAtTime(0, t, .08); long = { s, g }; }
  }
  let long = null; const hush = (d = .15) => { if (long && c) { long.g.gain.setTargetAtTime(0, c.currentTime, d); long.s.stop(c.currentTime + 1.5); long = null; } };   // the breath takes the music away
  window.Sound = { play, hush };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); Demo.live.wake(); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
