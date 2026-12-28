/* sound.js - silent until somebody asks. Silk is shaped noise worked out thread by thread; hooves and steps are hand drums (VCSL recordings, CC0) with a splash. */
(() => {
  'use strict';
  const MAP = {lift: [[0.08, 1.15], [1.31, 1.15], [2.54, 1.15]], land: [[3.77, 0.9], [4.75, 0.9], [5.73, 0.9]], rustle: [[6.71, 0.42], [7.21, 0.47], [7.76, 0.52], [8.36, 0.57], [9.01, 0.62]], hoof: [[9.71, 0.34], [10.13, 0.34], [10.55, 0.34], [10.97, 0.34], [11.39, 0.34], [11.81, 0.34]], step: [[12.23, 0.5], [12.81, 0.5], [13.39, 0.5], [13.97, 0.5], [14.55, 0.5]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Nobody.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  window.Sound = { play };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); play('rustle', .6); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
