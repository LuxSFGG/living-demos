/* sound.js - silent until somebody asks. Rubber squeaks slip by slip, worked out by our own code; the feet are hand drums (VCSL, CC0). */
(() => {
  'use strict';
  const MAP = {squeak: [[0.06, 0.3], [0.42, 0.24], [0.72, 0.34], [1.12, 0.22], [1.4, 0.28]], stretch: [[1.74, 1.05]], bang: [[2.85, 1.0], [3.91, 1.0]], pop: [[4.97, 0.34], [5.37, 0.34], [5.77, 0.34], [6.17, 0.34]], fly: [[6.57, 2.15]], flop: [[8.78, 0.42]], blow: [[9.26, 0.5], [9.82, 0.5], [10.38, 0.5]], grow: [[10.94, 0.38], [11.38, 0.41], [11.85, 0.44], [12.35, 0.47]], hop: [[12.88, 0.27], [13.21, 0.27], [13.54, 0.27], [13.8699, 0.27]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; if (!L) return; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Dog.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  window.Sound = { play };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); Dog.live.wake(); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
