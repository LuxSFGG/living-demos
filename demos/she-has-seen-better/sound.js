/* sound.js - silent until somebody asks. The habanera is our own, played by the synth Walzer with its own strings and bass and with recorded psaltery, harp, clarinet, violin, bells, claves and drums (VCSL, CC0). Feathers and water are designed in the same synth. */
(() => {
  'use strict';
  const MAP = {music: [[0.06, 16.5]], open: [[16.62, 1.0], [17.68, 1.0], [18.74, 1.0]], close: [[19.8, 0.75], [20.61, 0.75]], hers: [[21.42, 2.2]], lamps: [[23.68, 1.3], [25.04, 1.3], [26.4, 1.3]], all: [[27.76, 1.6]], ripple: [[29.42, 0.8], [30.28, 0.8], [31.14, 0.8]], peck: [[32.0, 0.26], [32.32, 0.26], [32.64, 0.26], [32.96, 0.26]], step: [[33.28, 0.28], [33.62, 0.28], [33.96, 0.28]], plop: [[34.3, 0.5], [34.86, 0.5]]};
  let c = null, out, rec = null, on = false; const last = {}, when = {}, rnd = (a, b) => a + Math.random() * (b - a);
  function play(k, vol, { pan = 0, rate = 1, wait = 0, gap = .03 } = {}) {
    const L = MAP[k]; let i; do i = Math.random() * L.length | 0; while (L.length > 1 && i === last[k]); last[k] = i; const v = vol * rnd(.88, 1.08), r = rate * rnd(.985, 1.015);
    if (window.__heard) window.__heard.push([Show.S.t + wait, k, i, v, pan, r]);                      // a recording writes down what sounds, and when
    if (!on || !rec || c.state !== 'running') return; const t = c.currentTime + .005 + wait; if (t - (when[k] || -9) < gap) return; when[k] = t;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = rec; s.playbackRate.value = r; g.gain.value = v; p.pan.value = pan; s.connect(g).connect(p).connect(out); s.start(t, L[i][0], L[i][1]);
  }
  // the tune is as long as his evening: it is started where the evening stands, and set right when the two drift apart
  let tune = null, tg = null, t0 = 0, lv = -1; const M = MAP.music[0], LEN = 16.5;
  function start(T) { if (tune) { try { tune.stop(c.currentTime + .05); } catch (e) { } tg.gain.setTargetAtTime(0, c.currentTime, .02); } tune = c.createBufferSource(); tune.buffer = rec; tune.loop = true; tune.loopStart = M[0]; tune.loopEnd = M[0] + LEN; tg = c.createGain(); tg.gain.value = 0; lv = -1; tune.connect(tg).connect(out); tune.start(0, M[0] + T); t0 = c.currentTime - T; }
  function music(T, vol, sync) { if (!on || !rec || c.state !== 'running') return; if (!tune) start(T); if (sync) { let d = (c.currentTime - t0 - T) % LEN; if (d > LEN / 2) d -= LEN; if (d < -LEN / 2) d += LEN; if (Math.abs(d) > .12) start(T); } if (Math.abs(vol - lv) > .01) { lv = vol; tg.gain.setTargetAtTime(vol, c.currentTime, .15); } }
  window.Sound = { play, music };
  const ear = document.getElementById('sound');
  ear.addEventListener('click', async () => {
    on = !on; ear.setAttribute('aria-pressed', on); const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -14; m.ratio.value = 4; out = c.createGain(); out.connect(m).connect(c.destination); try { rec = await c.decodeAudioData(await (await fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a')).arrayBuffer()); } catch (e) { } }
    if (on) { await c.resume(); Show.S.idle = 0; Show.live.wake(); } else c.suspend();
  });
  document.addEventListener('visibilitychange', () => { if (c && on) document.hidden ? c.suspend() : c.resume(); });
})();
