/* sound.js - silent until somebody asks. The waltz is our own, played by the synth Walzer with its own voices and with recorded organ, bells, clarinet, bassoon, harp and drums (VSCO 2 CE and VCSL, CC0). Water and hooves are designed in the same synth. */
(() => {
  'use strict';
  const MAP = {music: [[0.06, 17.0]], hoof: [[17.12, 0.32], [17.5, 0.32], [17.88, 0.32], [18.26, 0.32]], land: [[18.64, 1.0], [19.7, 1.0]], hop: [[20.76, 0.7], [21.52, 0.7]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Left.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  let tune = null, tg = null, want = 1; const M = MAP.music[0];
  function music() { if (tune || !rec) return; tune = c.createBufferSource(); tune.buffer = rec; tune.loop = true; tune.loopStart = M[0]; tune.loopEnd = M[0] + M[1]; tg = c.createGain(); tg.gain.value = .7; tune.connect(tg).connect(out); tune.start(0, M[0]); }
  function speed(r) { if (!tune || Math.abs(r - want) < .004) return; want = r; tune.playbackRate.setTargetAtTime(Math.max(.02, r), c.currentTime, .05); tg.gain.setTargetAtTime(r < .12 ? 0 : .7, c.currentTime, .12); }
  window.Sound = { play, speed };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); music(); Left.live.wake(); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
