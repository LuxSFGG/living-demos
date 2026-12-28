/* sound.js - silent until somebody asks. The knife in the fruit is worked out by our own code; sea, juice and bubbles are designed in the synth Walzer; the table is wood and hand drums (VCSL, CC0) played by it. */
(() => {
  'use strict';
  const MAP = {chop: [[0.06, 0.4], [0.52, 0.4], [0.98, 0.4], [1.44, 0.4]], thud: [[1.9, 0.5], [2.46, 0.5], [3.02, 0.5], [3.58, 0.5], [4.14, 0.5]], sea: [[4.7, 2.7], [7.46, 2.7], [10.22, 2.7]], water: [[12.98, 0.95], [13.99, 0.95], [15.0, 0.95], [16.01, 0.95]], cut: [[17.02, 0.55], [17.63, 0.55], [18.24, 0.55], [18.85, 0.55], [19.46, 0.55]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Cut.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  window.Sound = { play };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); play('chop', .6); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
