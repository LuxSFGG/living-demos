/* sound.js - silent until somebody asks. The tune is our own, played by the synth Walzer with its own voices and with recorded clarinet, violin, flute, bassoon, strumstick, harp, bells and drums (VCSL and VSCO 2 CE, CC0). The leaves are designed in the same synth. */
(() => {
  'use strict';
  const MAP = {tune: [[0.06, 16.0]], catch: [[16.12, 0.65], [16.83, 0.65], [17.54, 0.65]], throw: [[18.25, 1.35], [19.66, 1.35], [21.07, 1.35]], fall: [[22.48, 1.6], [24.14, 1.6]], turn: [[25.8, 1.15], [27.01, 1.15]], hop: [[28.22, 0.5], [28.78, 0.5], [29.34, 0.5]], land: [[29.9, 0.32], [30.28, 0.32], [30.66, 0.32]], moon: [[31.04, 2.3]], ting: [[33.4, 1.5]], rumble: [[34.96, 0.72]], rise: [[35.74, 2.3]]};
  let c = null, out, rec = null, on = false, tune = null; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .05 } = {}) {
    const L = MAP[k]; if (!L) return; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Five.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  // the tune goes on for as long as somebody is there, and stops when it is dark
  function band(want, dim) {
    if (!on || !rec) return; if (want && !tune) { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), [a, d] = MAP.tune[0]; f.type = 'lowpass'; f.frequency.value = 9000; s.buffer = rec; s.loop = true; s.loopStart = a; s.loopEnd = a + d; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, a); tune = { s, g, f }; }
    else if (!want && tune) { const q = tune; tune = null; q.g.gain.setTargetAtTime(0, c.currentTime, .5); q.s.stop(c.currentTime + 3); }
    if (tune) tune.g.gain.setTargetAtTime(dim ? 0 : .5, c.currentTime, dim ? .03 : .12);
  }
  let nap = 0; window.Sound = { play, tick(dark) { if (window.Clip) return; band(true, dark); clearTimeout(nap); nap = setTimeout(() => band(false), 700); } };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); Five.D.idle = 0; Five.live.wake(); } else { tune = null; c.suspend(); c.close(); c = null; }
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
