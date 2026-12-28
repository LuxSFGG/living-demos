/* sound.js - silent until somebody asks. The tune is our own, played by the synth Walzer with its own voices and with recorded clarinet, flute, bassoon, balafon, marimba, thumb piano and drums (VCSL and VSCO 2 CE, CC0); breath and cloth are shaped noise. */
(() => {
  'use strict';
  const MAP = {tune: [[0.06, 16.0]], in: [[16.12, 1.7], [17.88, 1.7]], ah: [[19.64, 1.4], [21.1, 1.4]], choo: [[22.56, 1.7], [24.32, 1.7], [26.08, 1.7]], land: [[27.84, 0.72], [28.62, 0.72], [29.4, 0.72]], sun: [[30.18, 2.9]], gulp: [[33.14, 0.45], [33.65, 0.45]]};
  let c = null, out, rec = null, on = false, tune = null; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .05 } = {}) {
    const L = MAP[k]; if (!L) return; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Bless.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  // the tune goes on for as long as somebody is there, and goes behind a door while it is dark
  function band(want, dim) {
    if (!on || !rec) return; if (want && !tune) { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), [a, d] = MAP.tune[0]; f.type = 'lowpass'; f.frequency.value = 9000; s.buffer = rec; s.loop = true; s.loopStart = a; s.loopEnd = a + d; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, a); g.gain.setTargetAtTime(.55, c.currentTime, .4); tune = { s, g, f }; }
    else if (!want && tune) { const q = tune; tune = null; q.g.gain.setTargetAtTime(0, c.currentTime, .5); q.s.stop(c.currentTime + 3); }
    if (tune) tune.f.frequency.setTargetAtTime(dim ? 700 : 9000, c.currentTime, .25);
  }
  let nap = 0; window.Sound = { play, tick(S) { if (window.Clip) return; band(true, S.day < .6); clearTimeout(nap); nap = setTimeout(() => band(false), 700); } };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); Bless.D.idle = 0; Bless.live.wake(); } else { tune = null; c.suspend(); c.close(); c = null; }
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
