/* sound.js - silent until somebody asks. The tune is our own, played by the synth Walzer with its own voices and with recorded violin, oboe, bassoon, harpsichord, lute, harp, kettledrums and drums (VCSL and VSCO 2 CE, CC0). Wood on wood is recorded. */
(() => {
  'use strict';
  const MAP = {music: [[0.06, 16.0]], hoof: [[16.12, 0.2], [16.38, 0.2], [16.64, 0.2], [16.9, 0.2], [17.16, 0.2], [17.42, 0.2]], neigh: [[17.68, 0.9], [18.64, 0.9]], hit: [[19.6, 0.45], [20.11, 0.45], [20.62, 0.45]], knock: [[21.13, 0.25], [21.44, 0.25], [21.75, 0.25]], fall: [[22.06, 0.75], [22.87, 0.75], [23.68, 0.75], [24.49, 0.75]], wing: [[25.3, 0.5], [25.86, 0.5], [26.42, 0.5]], roar: [[26.98, 1.1], [28.14, 1.1]], grow: [[29.3, 1.3]], snap: [[30.66, 0.22], [30.94, 0.22]], thud: [[31.22, 0.8], [32.08, 0.8]], sniff: [[32.94, 0.55]], flick: [[33.55, 0.38], [33.99, 0.38]], clack: [[34.43, 0.2], [34.69, 0.2], [34.95, 0.2], [35.21, 0.2]], step: [[35.47, 0.18], [35.71, 0.18]], slide: [[35.95, 0.9]], rise: [[36.91, 2.2]]};
  let c = null, out, rec = null, on = false, tune = null, tg = null; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .04 } = {}) {
    const L = MAP[k]; if (!L) return; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.96, 1.04);
    if (window.__heard) window.__heard.push([Shade.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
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
    if (on) { await c.resume(); Shade.wake(); music(true); } else { music(false); setTimeout(() => { if (!on) c.suspend(); }, 1400); }
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
