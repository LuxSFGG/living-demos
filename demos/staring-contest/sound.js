/* sound.js - silent until somebody asks. A blink is one struck instrument, its own for every animal, with the small wet click of the lid (VCSL recordings, CC0);
   the eyes in the dark open with wood clicks; the heart is a soft bass drum and stops with the light. */
(() => {
  'use strict';
  const MAP = {b0: [[0.1, 0.95], [1.15, 0.95]], b1: [[2.2, 0.95], [3.25, 0.95]], b2: [[4.3, 0.95], [5.35, 0.95]], b3: [[6.4, 0.95], [7.45, 0.95]], b4: [[8.5, 0.95], [9.55, 0.95]], b5: [[10.6, 0.95], [11.65, 0.95]], b6: [[12.7, 0.95], [13.75, 0.95]], b7: [[14.8, 1.35], [16.25, 1.35]], tick: [[17.7, 0.17], [17.97, 0.17], [18.24, 0.17], [18.51, 0.17], [18.78, 0.17], [19.05, 0.17], [19.32, 0.17], [19.59, 0.17], [19.86, 0.17], [20.13, 0.17]], heart: [[20.4, 0.95], [21.45, 0.95]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Stare.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  window.Sound = {
    blink(from, to, wait) { play('b' + to, .8, { wait }); }, open(sp) { play('b' + sp, .7); },
    crowd(pan, z, s, wait) { play('tick', Math.min(.5, .75 * s / Math.sqrt(z) + .07), { pan: pan * .85, rate: 1.35 - Math.min(.65, s * 1.3), gap: .035, wait }); },
    heart(v) { play('heart', v); }
  };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); play('b' + (window.Stare ? Stare.S.sp : 0), .6); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
