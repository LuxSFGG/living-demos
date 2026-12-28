/* sound.js - silent, and nothing is loaded, until somebody presses "Play sound". Then one small file (sndmap.js says what is where in it).
   Bangs are worked-out blast waves; every relative also plays an instrument in the village band, recorded for real (VSCO 2 CE and VCSL, public domain).
   Every bang arrives late, at the real speed of sound, and comes back from the hill. Higher in the sky is a higher note, always in one key, so any show drawn is a tune. */
(() => {
  'use strict';
  let C = null, out, wet, buf = null, on = false; const M = window.SNDMAP, last = {}, SCALE = [-12, -10, -7, -5, -3, 0, 2, 5, 7, 9, 12, 14, 17], F = 174.61;     // F major, five notes to the octave
  const BAND = { gran: ['horn', .30, 0], nell: ['trumpet', .17, 12], twins: ['vibes', .30, 0], cousins: ['harp', .34, 12], father: ['tuba', .5, -12], fitz: ['pizz', .34, 0] };
  function build() {
    C = new (window.AudioContext || window.webkitAudioContext)(); const n = C.sampleRate, press = C.createDynamicsCompressor(); press.threshold.value = -14; press.ratio.value = 4; press.attack.value = .004; press.release.value = .3; out = C.createGain(); out.gain.value = .8; out.connect(press); press.connect(C.destination);
    const ir = C.createBuffer(2, n * 3, n); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let l = 0; for (let i = 0; i < q.length; i++) { const t = i / n, a = .09 * Math.exp(-t * 2.6) + (t > .62 + c * .05 ? .2 * Math.exp(-(t - .62 - c * .05) * 6) : 0) + (t > 1.33 ? .07 * Math.exp(-(t - 1.33) * 4) : 0), k = .12 + .5 * Math.exp(-t * 2.2); l += ((Math.random() * 2 - 1) * a - l) * k; q[i] = l; } }      // the harbour: the open air, then the hill
    wet = C.createConvolver(); wet.buffer = ir; const g = C.createGain(); g.gain.value = .9; wet.connect(g); g.connect(out);
    const ogg = document.createElement('audio').canPlayType('audio/webm; codecs="opus"'); const get = f => fetch(f).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => C.decodeAudioData(b, ok, no)));
    get(ogg ? 'snd.webm' : 'snd.m4a').catch(() => get('snd.m4a')).then(b => { buf = b; }).catch(() => { api.failed = true; });
  }
  // Another tab in front: the last bang may fade, then the sound engine sleeps too. It wakes when the visitor comes back.
  let nap = 0; document.addEventListener('visibilitychange', () => { clearTimeout(nap); if (!C || !on) return; if (!document.hidden) C.resume(); else nap = setTimeout(() => { if (document.hidden) C.suspend(); }, 8000); });
  const ok = () => on && buf && C.state === 'running' && !document.hidden;
  /* never the same one twice in a row, and never quite the same */
  function pick(k) { const L = M[k]; let i = Math.random() * L.length | 0; if (L.length > 1 && i === last[k]) i = (i + 1) % L.length; last[k] = i; return L[i]; }
  function one(k, t, vol, rate, to, item) { const p = item || pick(k), s = C.createBufferSource(), g = C.createGain(); s.buffer = buf; s.playbackRate.value = rate * (item ? 1 : .95 + Math.random() * .1); g.gain.value = vol * (.88 + Math.random() * .24); s.connect(g); g.connect(to); s.start(Math.max(t, C.currentTime), p[0], p[1]); }
  function side(x, w) { const g = C.createGain(), d = C.createGain(); d.gain.value = 1 - w * .5; let p = g; if (C.createStereoPanner) { p = C.createStereoPanner(); p.pan.value = Math.max(-.7, Math.min(.7, x / 170)); g.connect(p); } p.connect(d); d.connect(out); const r = C.createGain(); r.gain.value = w; p.connect(r); r.connect(wet); return g; }
  function note(s, t, vol, step) { const b = BAND[s.kin.id]; if (!b) return; const i = Math.max(0, Math.min(SCALE.length - 1, Math.round((s.y - 45) / 15) + (step || 0))), hz = F * Math.pow(2, (SCALE[i] + b[2]) / 12), L = M[b[0]]; let q = L[0]; for (const c of L) if (Math.abs(Math.log(c[2] / hz)) < Math.abs(Math.log(q[2] / hz))) q = c; let r = hz / q[2]; while (r > 1.7) r /= 2; while (r < .6) r *= 2; one(b[0], t, b[1] * vol, r, side(s.x * .5, .8), q); }
  const api = window.Sound = {
    get on() { return on; },
    toggle() { if (!C) try { build(); } catch (e) { return false; } on = !on; if (on) C.resume(); const t = C.currentTime; out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(on ? .8 : 0, t, .05); if (!on) setTimeout(() => { if (!on) C.suspend(); }, 400); return on; },
    launch(x, z) { if (ok()) one('lift', C.currentTime + .1, .34 * z, 1.05 - .12 * z, side(x || 0, .5)); },
    burst(s, dist) {
      if (!ok()) return; const k = s.kin, z = s.size, t = C.currentTime + dist / 343, p = side(s.x, .55);
      if (k.id === 'baby') { for (let i = 0; i < 8; i++) one('pop', t + i * .21 + Math.random() * .1, .16 + .2 * (i === 0), 1, p); return; }
      const big = k.id === 'father' || z > 1.25; one(big ? 'boom' : 'bang', t, Math.min(1, .25 + .6 * z) * (.7 + .3 * k.light), (1.32 - .3 * Math.min(1.5, z)) * (.8 + .2 * k.boom), p);
      if (k.id === 'cousins') for (let i = 0; i < 16; i++) one('pop', t + k.split + Math.random() * .2, .34, .8, p);
      if (k.crackle) for (let i = 0; i < 70; i++) { const q = Math.random(); one('pop', t + k.life * .8 + q * q * 2.3, .1 + .3 * Math.random() * Math.random(), .85 + .5 * Math.random(), p); }
      if (k.id === 'gran') one('sizzle', t + .4, .1, .9, p); note(s, t + .03, Math.min(1, z + .15)); if (k.id === 'twins') note(s, t + .16, .8, 2); if (k.id === 'cousins') for (let i = 1; i < 4; i++) note(s, t + k.split + i * .09, .6, i);
    },
    fizz() { if (ok()) one('fizz', C.currentTime, .3, 1, side(0, .2)); },
    name() { if (ok()) { const t = C.currentTime + .15; one('fizz', t - .1, .2, 1.05, side(0, .3)); for (let i = 0; i < 6; i++) note({ kin: { id: 'cousins' }, x: -60 + i * 24, y: 75 + i * 17 }, t + i * .27, .62 + i * .04); } },      // the name catches fire: the harp goes up with the letters
    lance() { if (ok()) one('fizz', C.currentTime, .06, 1.15, side(0, .3)); },
    lap() { if (ok()) one('lap', C.currentTime + .1, .3, 1, side((Math.random() - .5) * 200, .2)); },
  };
})();
