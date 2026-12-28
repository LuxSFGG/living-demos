/* sound.js - silent until somebody asks. The motel's tune is our own, played by the synth Walzer with its own bass and strings and with recorded clarinet, vibraphone, piano, flute, bells and drums (VCSL, CC0); water, rope and relays are designed in the same synth. */
(() => {
  'use strict';
  const MAP = {music: [[0.06, 16.0]], splash: [[16.12, 1.35], [17.53, 1.35], [18.94, 1.35]], big: [[20.35, 1.95], [22.36, 1.95]], plop: [[24.37, 0.45], [24.88, 0.45], [25.39, 0.45], [25.9, 0.45]], board: [[26.41, 0.9], [27.37, 0.9]], hop: [[28.33, 0.4], [28.79, 0.4], [29.25, 0.4]], rope: [[29.71, 0.5], [30.27, 0.5]], click: [[30.83, 0.4], [31.29, 0.4], [31.75, 0.4]]};
  let c = null, out, rec = null, on = false, tune = null, tg = null; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .04 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.96, 1.04);
    if (window.__heard) window.__heard.push([Neon.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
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
    if (on) { await c.resume(); Neon.wake(); music(true); } else { music(false); setTimeout(() => { if (!on) c.suspend(); }, 1400); }
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
