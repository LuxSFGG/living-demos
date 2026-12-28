/* sound.js - the song and the single notes are one file, fetched when somebody first reaches for the page, heard only after a touch. The picture follows this clock. */
(() => {
  'use strict';
  let c = null, out, buf = null, bytes = null, load = null, on = false, src = null, t0 = 0, playing = false;
  const fetch_ = () => bytes = bytes || fetch(new Audio().canPlayType('audio/webm; codecs=opus') ? 'snd.webm' : 'snd.m4a').then(r => r.arrayBuffer()).catch(() => null);
  function ready() {                                                                       // must be called from a touch or a key
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return Promise.resolve(false);
    if (!c) { c = new C({ latencyHint: 'interactive' }); const m = c.createDynamicsCompressor(); m.threshold.value = -9; m.ratio.value = 5; out = c.createGain(); out.gain.value = on ? 1 : 0; out.connect(m).connect(c.destination); }
    c.resume(); return load = load || fetch_().then(b => b && c.decodeAudioData(b)).then(b => !!(buf = b)).catch(() => false);
  }
  const set = v => { on = v; if (out) out.gain.setTargetAtTime(v ? 1 : 0, c.currentTime, .03); };
  function stop() { if (src) { const s = src, g = s.g; g.gain.setTargetAtTime(0, c.currentTime, .05); s.stop(c.currentTime + .4); src = null; } playing = false; }
  window.Sound = {
    fetch: fetch_, ready, set, stop, get on() { return on; }, get loaded() { return !!buf; }, get playing() { return playing; },
    song(from, len) { stop(); const s = c.createBufferSource(), g = s.g = c.createGain(); s.buffer = buf; s.connect(g).connect(out); t0 = c.currentTime + .06; s.start(t0, from, len - from); t0 -= from; src = s; playing = true; },
    get time() { return c.currentTime - t0 - Math.min(.25, c.outputLatency || c.baseLatency || 0); },
    note(n, pan) { if (!buf || c.state === 'closed') return; const s = c.createBufferSource(), p = c.createStereoPanner(); s.buffer = buf; p.pan.value = Math.max(-1, Math.min(1, pan)); s.playbackRate.value = 1; s.connect(p).connect(out); s.start(c.currentTime + .004, n[1], n[2]); }
  };
  document.addEventListener('visibilitychange', () => { if (c) document.hidden ? c.suspend() : c.resume(); });
})();
