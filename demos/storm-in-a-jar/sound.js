/* sound.js - silent until somebody asks. Rain and glass are designed in the synth Walzer; cork, wood and hooves are recorded hand drums, claves and wood (VCSL, CC0); lightning and thunder are worked out by our own code. */
(() => {
  'use strict';
  const MAP = {crack: [[0.06, 0.95], [1.07, 0.95], [2.08, 0.95], [3.09, 0.95], [4.1, 0.95]], thunder: [[5.11, 2.6], [7.77, 2.6], [10.43, 2.6]], tick: [[13.09, 0.2], [13.35, 0.2], [13.61, 0.2], [13.87, 0.2]], knock: [[14.13, 0.32], [14.51, 0.32], [14.89, 0.32]], pop: [[15.27, 0.55]], wood: [[15.88, 0.42], [16.36, 0.42]], step: [[16.84, 0.32], [17.22, 0.32], [17.6, 0.32]], rain: [[17.98, 4.4]], plug: [[22.44, 0.45]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Jar.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  window.Sound = { play };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); play('crack', .7); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
