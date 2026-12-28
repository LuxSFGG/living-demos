/* sound.js - silent until somebody asks. Wings, leaves and earth are designed in the synth Walzer; harp, psaltery, wood and drums are recordings (VCSL, CC0) played by it. */
(() => {
  'use strict';
  const MAP = {burst: [[0.06, 1.9], [2.02, 1.9]], beat: [[3.98, 0.62], [4.66, 0.62], [5.34, 0.62], [6.02, 0.62]], settle: [[6.7, 1.7], [8.46, 1.7]], flit: [[10.22, 0.5], [10.78, 0.5], [11.34, 0.5]], root: [[11.9, 1.35]], thud: [[13.31, 1.3]], n0: [[14.67, 1.4]], n1: [[16.13, 1.4]], n2: [[17.59, 1.4]], n3: [[19.05, 1.4]], n4: [[20.51, 1.4]], n5: [[21.97, 1.4]], n6: [[23.43, 1.4]], n7: [[24.89, 1.4]], n8: [[26.35, 1.4]], n9: [[27.81, 1.4]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Leaves.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  window.Sound = { play };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); Leaves.live.wake(); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
