/* sound.js - silent until somebody asks. Grass, sneeze and the thumping leg are designed in the synth Walzer with recorded hand drums; breath and earth are shaped noise, the door a pair of claves (VCSL, CC0). */
(() => {
  'use strict';
  const MAP = {brush: [[0.06, 0.4], [0.52, 0.45], [1.03, 0.5], [1.59, 0.55], [2.2, 0.6]], grass: [[2.86, 1.1], [4.02, 1.1]], stand: [[5.18, 1.6], [6.84, 1.6]], lie: [[8.5, 1.4], [9.96, 1.4]], thump: [[11.42, 0.42], [11.9, 0.42], [12.38, 0.42], [12.86, 0.42]], sneeze: [[13.34, 1.35], [14.75, 1.35]], door: [[16.16, 0.58], [16.8, 0.58]], breath: [[17.44, 1.75], [19.25, 1.75], [21.06, 1.75]], wings: [[22.87, 0.75], [23.68, 0.75], [24.49, 0.75]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Hill.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  window.Sound = { play };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); play('brush', .7); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
