/* sound.js - silent until asked. A small gallop tune on lute, harp and balafon, hooves that fall with the horse, light switches, knuckles on glass.
   Near a window the tune comes through the walls, from somebody upstairs. */
(() => {
  'use strict';
  const MAP = { music: [[0, 18.2857]], click: [[18.4357, .1], [18.5957, .1], [18.7557, .1], [18.9157, .1], [19.0757, .1]], hoof: [[19.2357, .22], [19.5157, .22], [19.7957, .22], [20.0757, .22]], knock: [[20.3557, .16], [20.5757, .16], [20.7957, .16]] };
  let ctx = null, on = false, buf = null, bus, mus = null, mg, lp, last = {}, prev = null, lc = 0, asked = false, off = 0;
  const pick = k => { let i; do i = Math.random() * MAP[k].length | 0; while (i === last[k]); last[k] = i; return MAP[k][i]; };
  function play(k, g, pan = 0, i, rate) { if (!buf || !on) return; const [a, d] = i == null ? pick(k) : MAP[k][i], s = ctx.createBufferSource(), v = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; s.buffer = buf; s.playbackRate.value = rate || .93 + Math.random() * .14; v.gain.value = g * (.85 + Math.random() * .3); s.connect(v); if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); v.connect(p); p.connect(bus); } else v.connect(bus); s.onended = () => { v.disconnect(); if (p) p.disconnect(); }; s.start(0, a, d); }
  function tune() { if (mus || !buf) return; mus = ctx.createBufferSource(); mus.buffer = buf; mus.loop = true; mus.loopStart = .02; mus.loopEnd = .02 + 18.2857; mus.connect(lp); mg.gain.value = 0; mus.start(0, .02); }
  async function start() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A || asked) return; asked = true; ctx = new A(); bus = ctx.createGain(); bus.connect(ctx.destination); lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000; mg = ctx.createGain(); lp.connect(mg); mg.connect(bus);
    for (const f of ['snd.webm', 'snd.m4a']) try { const r = await fetch(f); buf = await ctx.decodeAudioData(await r.arrayBuffer()); break; } catch (_) { } if (buf) tune(); }
  window.Snd = {
    power(v) { on = v; if (v) start(); if (ctx) { clearTimeout(off); if (v) ctx.resume(); else ctx.suspend(); } },
    knock() { play('knock', .8, 0); setTimeout(() => play('knock', .65, 0), 170); if (Math.random() < .5) setTimeout(() => play('knock', .75, 0), 330); },
    follow(S) {
      if (!ctx || !on || !buf) return; if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); clearTimeout(off); off = setTimeout(() => ctx.suspend(), 1500);      // no pictures, no sound
      const T = ctx.currentTime, k = S.k, act = S.act; lp.frequency.setTargetAtTime(k > .5 ? 620 : 9000, T, .5); mg.gain.setTargetAtTime(S.night ? (k > .5 ? .40 : .62) : 0, T, S.night ? .8 : .4);
      if (S.clicks > 0) { const now = performance.now(), gap = k > .5 ? 60 : 48; if (now - lc > gap) { lc = now; play('click', k > .5 ? .30 : Math.min(.26, .06 + S.clicks * .009), S.clickAt * .7); } }
      if (act === 0 || act === 2) { const p = S.at * 1.75 + .42; if (prev !== null && p > prev && p - prev < .5) [0, .10, .33, .46].forEach((f, i) => { if (Math.floor(p - f) > Math.floor(prev - f)) play('hoof', (act ? .5 : .42) * [.8, 1, .75, 1][i] * (1 - .75 * k), (i % 2 ? .12 : -.12), i); }); prev = p; } else prev = null;
    } };
  document.addEventListener('visibilitychange', () => { if (ctx && on && document.hidden) ctx.suspend(); });
})();
