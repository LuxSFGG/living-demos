/* sound.js - silent until somebody asks. Stones are claves (VCSL recordings, CC0), pitched down and cut short, by the hundred; the shingle is an ocean drum. Breath, knocks, chair and tram bell are played by the synth Walzer. */
(() => {
  'use strict';
  const MAP = {blow: [[0.06, 1.5], [1.62, 1.5]], knock: [[3.18, 0.5], [3.74, 0.5], [4.3, 0.5]], chair: [[4.86, 0.3], [5.22, 0.3], [5.58, 0.3], [5.94, 0.3]], bell: [[6.3, 1.5], [7.86, 1.5]], stone: [[9.42, 0.26], [9.74, 0.26], [10.06, 0.26], [10.38, 0.26], [10.7, 0.26], [11.02, 0.26], [11.34, 0.26], [11.66, 0.26]], out: [[11.98, 1.9], [13.9399, 1.9]], in: [[15.8999, 2.7], [18.6599, 2.7]], wave: [[21.4199, 2.3], [23.7799, 2.3]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Square.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  window.Sound = { play };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); play('knock', .6); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
