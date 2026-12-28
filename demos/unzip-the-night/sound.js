/* sound.js - silent until somebody asks. Zip, cloth, wings, leaves, snow and water are designed in the synth Walzer; harp and psaltery are recordings (VCSL, CC0) played by it. */
(() => {
  'use strict';
  const MAP = {down: [[0.06, 1.0], [1.12, 1.05], [2.23, 1.1]], up: [[3.39, 1.44], [4.89, 1.49]], tick: [[6.44, 0.12], [6.62, 0.12], [6.8, 0.12], [6.98, 0.12], [7.16, 0.12]], snap: [[7.34, 0.45], [7.85, 0.45]], wings: [[8.36, 1.45], [9.87, 1.45]], leaves: [[11.38, 1.45]], snow: [[12.89, 1.45]], sea: [[14.4, 1.7]], splash: [[16.16, 0.8]], paw: [[17.02, 0.45], [17.53, 0.45]], coat: [[18.04, 0.95], [19.05, 0.95]], n0: [[20.06, 1.45]], n1: [[21.57, 1.45]], n2: [[23.08, 1.45]], n3: [[24.59, 1.45]], n4: [[26.1, 1.45]], n5: [[27.61, 1.45]], n6: [[29.12, 1.45]], n7: [[30.63, 1.45]], n8: [[32.14, 1.45]], n9: [[33.65, 1.45]], n10: [[35.16, 1.45]], n11: [[36.67, 1.45]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Night.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  // a finger on the slider: teeth as they pass
  let gone = 0; const tick = (a, b) => { gone += Math.abs(a - b); if (gone > .085) { gone = 0; play('tick', .55, { gap: .02 }); } };
  // each world opens on its own chord of the harp
  const TUNE = { 1: [2, 4, 5, 7, 9, 10], 2: [1, 3, 6, 7, 8], 3: [3, 5, 6, 8, 10, 11], 4: [0, 2, 3, 5, 6, 8], 5: [0], 0: [11, 9, 7, 5, 4, 2, 0] };
  const THING = { 1: 'wings', 2: 'leaves', 3: 'snow', 4: 'sea' };
  const world = w => { TUNE[w].forEach((n, i) => play('n' + n, .42, { wait: .12 + i * .085, pan: (i % 2 ? .3 : -.3) })); if (THING[w]) play(THING[w], .8, { wait: .1 }); if (w && w < 6) play('coat', .7, { wait: .35 }); };
  window.Sound = { play, tick, world };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); play('tick', .8); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
