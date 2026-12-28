/* sound.js - silent until somebody asks. A small lounge tune of our own, played by the synth Walzer with its own bass and pad and with recorded electric piano, flute, vibraphone, bells and drums (VCSL, CC0); cloth, clockwork and latches are designed in the same synth. */
(() => {
  'use strict';
  const MAP = {tune: [[0.06, 16.0]], roar: [[16.12, 1.0], [17.18, 1.0], [18.24, 1.0]], cat: [[19.3, 0.75], [20.11, 0.75]], whale: [[20.92, 2.9], [23.88, 2.9]], cloth: [[26.84, 0.55], [27.45, 0.55], [28.06, 0.55]], wood: [[28.67, 0.7], [29.43, 0.7], [30.19, 0.7]], case: [[30.95, 0.8], [31.81, 0.8]], clock: [[32.67, 1.35], [34.08, 1.35]], hum: [[35.49, 2.6]]};
  let c = null, out, rec = null, on = false, tune = null; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .05 } = {}) {
    const L = MAP[k]; if (!L) return; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Nothing.S.T + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  // the tune goes on for as long as somebody is there, and dims while everything is X-rayed
  function band(want, dim) {
    if (!on || !rec) return; if (want && !tune) { const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), [a, d] = MAP.tune[0]; f.type = 'lowpass'; f.frequency.value = 9000; s.buffer = rec; s.loop = true; s.loopStart = a; s.loopEnd = a + d; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, a); g.gain.setTargetAtTime(.55, c.currentTime, .4); tune = { s, g, f }; }
    else if (!want && tune) { const q = tune; tune = null; q.g.gain.setTargetAtTime(0, c.currentTime, .5); q.s.stop(c.currentTime + 3); }
    if (tune) tune.f.frequency.setTargetAtTime(dim ? 700 : 9000, c.currentTime, .25);
  }
  let nap = 0; window.Sound = { play, tick(S) { band(true, S.full > .3); clearTimeout(nap); nap = setTimeout(() => band(false), 700); } };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); Nothing.S.idle = 0; Nothing.S.bed = 0; Nothing.live.wake(); } else { tune = null; c.suspend(); c.close(); c = null; }
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
