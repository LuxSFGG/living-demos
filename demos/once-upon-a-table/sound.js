/* sound.js - silent until somebody asks. All of it is played by the synth Walzer: thumb piano, harp, glockenspiel, bell, drum and wood are recordings (VCSL, CC0) inside it, paper and water are designed in it. */
(() => {
  'use strict';
  const MAP = {page: [[0.06, 1.45], [1.57, 1.45], [3.08, 1.45]], squeeze: [[4.59, 1.2], [5.85, 1.2]], lamps: [[7.11, 0.9], [8.07, 0.9]], bell: [[9.03, 2.6]], n0: [[11.69, 1.55]], n1: [[13.3, 1.55]], n2: [[14.91, 1.55]], n3: [[16.52, 1.55]], n4: [[18.13, 1.55]], n5: [[19.74, 1.55]], n6: [[21.35, 1.55]], n7: [[22.96, 1.55]], n8: [[24.57, 1.55]], n9: [[26.18, 1.55]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Pop.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  // a few notes for every page; they climb with the town and sink into the book
  const TUNE = { 1: [[0, 0], [.42, 3], [.84, 2], [1.26, 5], [1.89, 4], [2.31, 3]], 2: [[0, 3], [.21, 4], [.42, 5], [.63, 7], [.84, 8], [1.26, 9], [1.68, 8], [2.1, 5]], 3: [[0, 5], [.42, 7], [.84, 4], [1.47, 3]], 0: [[0, 9], [.34, 8], [.70, 7], [1.10, 5], [1.55, 3], [2.05, 1], [2.60, 0]] };
  const tune = (p, wait = 0) => { for (const [t, n] of TUNE[p]) play('n' + n, .5, { wait: wait + t }); if (p === 2) play('bell', .32, { wait: wait + 1.05 }); };
  window.Sound = { play, tune };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); play('page', .6); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
