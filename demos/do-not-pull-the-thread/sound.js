/* sound.js - silent until somebody asks. The tune hangs on the thread: every bit of wool that runs out plays its next note, pushed back it plays backwards. Harp, psaltery, strumstick, thumb piano, bassoon, clarinet and hand drums are recordings (VCSL and VSCO 2 CE, CC0), played and mixed by the synth Walzer. */
(() => {
  'use strict';
  const MAP = {note: [[0.06, 1.5], [1.62, 1.5], [3.18, 1.5], [4.74, 1.5], [6.3, 1.5], [7.86, 1.5], [9.42, 1.5], [10.98, 1.5], [12.54, 1.5], [14.1, 1.5]], rip: [[15.66, 0.17], [15.89, 0.17], [16.12, 0.17], [16.35, 0.17], [16.58, 0.17], [16.81, 0.17]], foot: [[17.04, 0.3], [17.4, 0.3], [17.76, 0.3], [18.12, 0.3]], toot: [[18.48, 0.85], [19.39, 0.77], [20.22, 0.95]], plop: [[21.23, 0.2], [21.49, 0.2]]};
  // 52 steps of a small walking tune (rows of the ten harp notes, - is a rest); the harp has its own low string on every fourth
  const TUNE = '4-65 4-2- 3-54 6--- 7-65 4-5- 3-24 4--- 6-78 7-6- 5-46 5--- 7-98 9---'.replace(/ /g, ''), BASS = '0212031202120302';
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03, step = -1 } = {}) {
    const L = MAP[k]; let i; if (step >= 0) { const s = step % 52, h = TUNE[s]; if (s % 4 === 0) one(k, +BASS[s / 4 | 0], vol * .7, -.15, 1, 0, 0); if (h === '-' || h === undefined) return; return one(k, +h, vol, .1, 1, 0, 0); }
    do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; one(k, i, vol * rnd(.85, 1.1), pan, rate * rnd(.97, 1.03), wait, gap);
  }
  function one(k, i, v, pan, r, wait, gap) {
    if (window.__heard) window.__heard.push([Thread.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t; const L = MAP[k][i];
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[0], L[1]);
  }
  window.Sound = { play };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); one('note', 4, .5, 0, 1, 0, 0); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
