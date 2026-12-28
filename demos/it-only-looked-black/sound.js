/* sound.js - silent until somebody asks. The tune is our own, played by the synth Walzer with its own voices and with recorded flute, harp, clarinet, violin and glockenspiel (VCSL and VSCO 2 CE, CC0). Water, paper and nib are designed in the same synth. */
(() => {
  'use strict';
  const MAP = {music: [[0.06, 16.0]], splash: [[16.12, 1.1], [17.28, 1.1], [18.44, 1.1]], plop: [[19.6, 0.42], [20.08, 0.42], [20.56, 0.42], [21.04, 0.42]], peel: [[21.52, 0.6], [22.18, 0.6]], pen: [[22.84, 2.05]], scratch: [[24.95, 0.2], [25.21, 0.2], [25.47, 0.2], [25.73, 0.2]], tick: [[25.99, 0.2], [26.25, 0.2]], whirl: [[26.51, 1.75]], drink: [[28.32, 1.5]], split: [[29.88, 1.9]]};
  let c = null, out, rec = null, on = false, tune = null, tg = null; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .04 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.96, 1.04);
    if (window.__heard) window.__heard.push([Ink.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  // the tune plays while the street is awake and goes quiet when it sleeps
  function music(yes) {
    if (yes && on && rec && !tune) { const [a, d] = MAP.music[0]; tune = c.createBufferSource(); tg = c.createGain(); tune.buffer = rec; tune.loop = true; tune.loopStart = a; tune.loopEnd = a + d; tg.gain.setValueAtTime(0, c.currentTime); tg.gain.linearRampToValueAtTime(.34, c.currentTime + .4); tune.connect(tg).connect(out); tune.start(0, a); }
    else if (!yes && tune) { const t = tune, n = c.currentTime; tg.gain.setValueAtTime(tg.gain.value, n); tg.gain.linearRampToValueAtTime(0, n + 1.2); t.stop(n + 1.3); tune = null; }
  }
  window.Sound = { play, music };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); Ink.wake(); music(true); } else { music(false); setTimeout(() => { if (!on) c.suspend(); }, 1400); }
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
