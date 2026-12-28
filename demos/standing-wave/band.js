/* The house band. The tunes are worked out here, bar by bar, while they play; every note is a recording of a real instrument (reel.js, sounds.js): a grand piano, a vibraphone, an electric piano, a double bass, violas, a small drum kit, and a wine glass under the finger. */
(() => {
  'use strict';
  const reel = Reel(window.SCORE); delete window.SCORE;      // Score, below, is the page's own word for a record's tune
  // bass note, then the chord above it; [steps] are eighth notes
  const SIDES = {
    green: { bpm: 104, beats: 4, swing: .06, scale: [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79], chords: [[38, 57, 60, 64, 65], [43, 53, 59, 64, 69], [36, 55, 59, 62, 64], [45, 55, 61, 65, 70]], root: 74 },
    red: { bpm: 116, beats: 4, swing: 0, scale: [64, 66, 67, 69, 71, 74, 76, 78, 79], chords: [[40, 55, 59, 62, 66], [40, 55, 59, 62, 66], [36, 55, 59, 64, 66], [45, 55, 59, 60, 64]], root: 76 },
    amber: { bpm: 88, beats: 3, swing: .10, scale: [65, 67, 69, 70, 72, 74, 76, 77, 79, 81], chords: [[41, 57, 60, 64, 67], [38, 53, 57, 60, 64], [43, 53, 58, 62, 69], [36, 52, 58, 62, 69]], root: 72 },
    blue: { bpm: 63, beats: 4, swing: 0, scale: [67, 70, 72, 75, 77, 79, 82, 84], chords: [[44, 60, 63, 67, 70], [41, 56, 60, 63, 67], [37, 56, 60, 63, 65], [39, 55, 60, 65, 67]], root: 75 } };

  // ---------- the score of one record, bar by bar. I is whoever plays it: the band, or the picture on its own (silently) ----------
  // letters: a name; its letters become the tune (two bars a line, the same name is always the same tune)
  const line = (S, w) => { const n = S.beats * 4, out = [], gap = w.length > 7 ? 1 : 2; [...w].slice(0, Math.floor(n / gap)).forEach((c, i) => { out[Math.min(n - 1, i * gap)] = (c.codePointAt(0) * 7 + 3) % S.scale.length; }); return out; };
  window.Score = function Score(name, letters) {
    const side = SIDES[name]; let step = 0, motif = [], walk = 4, seed = name.length * 7919 + 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const words = (letters || '').toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(Boolean).slice(0, 3), own = words.length ? words.map(w => line(side, w)) : null;
  // ---------- playing: each bar is written just before it is heard ----------
  function phrase(S) {                                   // a two-bar tune; it comes back changed, never quite the same
    const n = S.beats * 4, out = []; for (let i = 0; i < n; i++) { const strong = i % 2 === 0, p = name === 'blue' ? .16 : name === 'red' ? .34 : strong ? .44 : .24; if (rnd() < p) { walk = Math.max(0, Math.min(S.scale.length - 1, walk + Math.round((rnd() - .5) * 4.4))); out[i] = walk; } } return out;
  }
  function play(t, I, eighth) {
    const S = side;
    const n = S.beats * 2, i = step % n, bar = Math.floor(step / n), C = S.chords[(name === 'red' ? bar >> 1 : bar) % 4], late = i % 2 ? S.swing * eighth * 2 : 0, h = () => (rnd() - .5) * .012; t += late;
    const q = step % (n * 2); if (q === 0 && (bar % 8 === 0 || rnd() < .22)) motif = phrase(S); if (own && q === 0) motif = own[(bar >> 1) % own.length]; const rest = !own && bar % 16 >= 14, tune = motif[q];
    if (name === 'green') {
      if ([0, 3, 6, 10, 13].includes(q)) for (const m of C.slice(1)) I.piano(t + Math.abs(h()), m, .55, .62);
      if (i === 0 || i === 4) I.bass(t, C[0], .9, .95); if (i === 3 || i === 7) I.bass(t, C[0] + 7, .4, .7);
      I.hush(t, 'hat', i % 2 ? .4 : .62); if ([0, 3, 6, 10, 13].includes(q)) I.hush(t, 'cross', .5); if (i === 2 || i === 6) I.hush(t, 'brush', .55); if (i === 0) I.kick(t, .45); if (tune != null && !rest) I.vibe(t + Math.abs(h()), S.scale[tune], .8);
    } else if (name === 'red') {
      I.bass(t, C[0] + (i === 7 ? 12 : i === 5 ? 7 : 0), .24, i % 2 ? .75 : .95); if (i % 2 === 0) I.kick(t, .8); I.hush(t, 'hat', i % 2 ? .85 : .5); if (i === 2 || i === 6) I.hush(t, 'snare', .7);
      if ([1, 4, 11].includes(q)) for (const m of C.slice(1)) I.piano(t, m, .22, .55); if (i === 0 && bar % 2 === 0) for (const m of C.slice(2)) I.pad(t, m, eighth * 16, .7); if (tune != null && !rest) { I.piano(t, S.scale[tune] + 12, .5, .55); I.piano(t + eighth * 1.5, S.scale[tune] + 12, .4, .25); }
    } else if (name === 'amber') {
      if (i === 0) { I.bass(t, C[0], 1.3, 1); I.kick(t, .3); } if (i === 5 && bar % 2) I.bass(t, C[0] + 7, .4, .6);
      if (i === 2 || i === 4) { C.slice(1).forEach((m, k) => I.piano(t + k * .012, m, .9, .5)); I.hush(t, 'foot', .5); I.hush(t, 'brush', .4); } if (i === 0) I.hush(t, 'ride', .42); if (tune != null && !rest) I.piano(t + Math.abs(h()) * 2, S.scale[tune], 1.5, .85);
    } else {
      if (i === 0) { I.bass(t, C[0], 3.2, .85); for (const m of C.slice(1)) I.pad(t, m, eighth * 8, 1.25); } if (i === 0 || i === 4) I.hush(t, 'ride', i ? .16 : .24); if (i === 2 || i === 6) I.hush(t, 'foot', .22); if (i === 4 && rnd() < .5) I.bass(t, C[0] + 7, 1.6, .5);
      if (tune != null) { I.vibe(t + Math.abs(h()) * 3, S.scale[tune], .62); if (rnd() < .5) I.vibe(t + eighth * .75, S.scale[tune] + 12, .16); }
    }
  }
    return { side, eighth: 30 / side.bpm, next(t, I) { play(t, I, 30 / side.bpm); step++; } };
  };

  window.Band = function Band(context) {
    const ctx = context || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const master = ctx.createGain(), squash = ctx.createDynamicsCompressor(), ear = ctx.createAnalyser(), dry = ctx.createGain(), wet = ctx.createGain(), hall = ctx.createConvolver();
    squash.threshold.value = -16; squash.ratio.value = 3; squash.attack.value = .01; squash.release.value = .2; ear.fftSize = 4096; ear.smoothingTimeConstant = .55; ear.minDecibels = -78; ear.maxDecibels = -18;
    master.gain.value = 0; dry.connect(master); wet.connect(hall); hall.connect(master); const tape = ctx.createDelay(3); let late = 0; tape.delayTime.value = 0; master.connect(tape); tape.connect(squash); const lid = ctx.createDynamicsCompressor(), post = ctx.createGain(); lid.threshold.value = -8; lid.knee.value = 3; lid.ratio.value = 20; lid.attack.value = .001; lid.release.value = .12; post.gain.value = .56; squash.connect(lid); lid.connect(post); post.connect(ear); ear.connect(ctx.destination);
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, any = (a, b) => a + (b - a) * Math.random();
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = rnd() * 2 - 1;
    { const n = Math.floor(ctx.sampleRate * 1.4), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const k = i / n, cut = .55 * (1 - k) + .06; y += ((rnd() * 2 - 1) - y) * cut; d[i] = y * Math.exp(-5.2 * k) * (i < 200 ? i / 200 : 1); } } hall.buffer = b; }
    // everybody has a place in the room: how much of them the room hears
    const seat = (send, soft) => { const g = ctx.createGain(); let x = g; if (soft) { x = ctx.createBiquadFilter(); x.frequency.value = soft; x.Q.value = .4; g.connect(x); } x.connect(dry); if (send) { const w = ctx.createGain(); w.gain.value = send; x.connect(w); w.connect(wet); } return g; };
    const at = { piano: seat(.30), vibe: seat(.45), bass: seat(.06, 2600), bow: seat(.6, 2400), kit: seat(.16) }, KIT = { hat: [.16, .3], foot: [.20, .3], ride: [.30, .35], cross: [.34, -.25], snare: [.30, -.12], brush: [.34, -.12] };
    const I = {
      piano(t, m, len, v) { reel.play(ctx, at.piano, side === SIDES.amber ? 'epiano' : 'piano', { t: t + any(0, .008), note: m, v: .62 * v, len: len * 1.1, fade: .12, soft: 1400 + 6500 * v, pan: (m - 64) / 60 }); },
      vibe(t, m, v) { reel.play(ctx, at.vibe, 'vibe', { t, note: m, v: .80 * v, pan: .22 }); },
      bass(t, m, len, v) { reel.play(ctx, at.bass, 'bass', { t, note: m, v: 1.05 * v, len: Math.max(.2, len * 1.1), fade: .06, pan: -.06 }); },
      hush(t, kind, v) { const [k, p] = KIT[kind]; reel.play(ctx, at.kit, kind, { t: t + any(0, .006), v: k * v, pan: p }); },
      kick(t, v) { reel.play(ctx, at.kit, 'kick', { t, v: .75 * v }); },
      pad(t, m, len, v) { reel.play(ctx, at.bow, 'bow', { t: t + any(0, .03), note: m, v: .20 * v, len: len * .96, fade: .28, in: Math.min(.5, len * .2), pan: (m - 60) / 26 }); } };

    let score = null, side = null, next = 0, timer = 0, on = false, level = 1;
    function ahead(until) { if (!score || !reel.ready) return; while (next < until) { score.next(next, I); next += score.eighth; } }

    const volume = slow => { const g = master.gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(.98 * level * (side === SIDES.blue ? 1.6 : 1), ctx.currentTime, slow); };
    const tick = (t, v, f) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .002); g.gain.setTargetAtTime(0, t + .002, .004); s.connect(b); b.connect(g); g.connect(dry); s.start(t, rnd() * .7); s.stop(t + .05); };
    function crackle(t) { for (let i = 0; i < 9; i++) tick(t + rnd() * .5, .05 + rnd() * .07, 2600 + rnd() * 3000); }      // the needle finds the groove

    // a wet finger on the rim, and a tap on the glass
    let rim = 0; const rimGain = ctx.createGain(); rimGain.gain.value = 0; rimGain.connect(dry); { const s = ctx.createGain(); s.gain.value = .9; rimGain.connect(s); s.connect(wet); }
    return {
      ctx, ear, ahead, SIDES, get on() { return on; },
      start(k, letters) {
        score = Score(k, letters); side = score.side; const first = !on; on = true; if (first && ctx.state !== 'running' && ctx.resume) ctx.resume();
        const go = () => { next = ctx.currentTime + .16; crackle(ctx.currentTime + .02); volume(.05); clearInterval(timer); if (!context) { ahead(ctx.currentTime + .5); timer = setInterval(() => ahead(ctx.currentTime + .5), 150); } }, mine = score;
        if (reel.ready) go(); else reel.load(ctx).then(() => { if (on && score === mine) go(); }).catch(e => console.error('the records did not load', e)); },
      stop() { on = false; score = null; clearInterval(timer); master.gain.setTargetAtTime(0, ctx.currentTime, .09); setTimeout(() => { if (!on) ctx.suspend(); }, 700); },
      hush(k) { if (level === k) return; level = k; if (on) volume(.5); },
      // The hand on the record. Everything goes through a tape loop: let the loop grow and the music slows down, let it shrink and it hurries to catch up.
      warp(rate, dt) { late = Math.max(0, Math.min(2.9, late + (1 - rate) * dt)); tape.delayTime.linearRampToValueAtTime(late, ctx.currentTime + dt * 1.5); return late; }, get late() { return late; },
      thump(v) { if (on) I.kick(ctx.currentTime + .005, v); },
      rub(speed) { if (!on || !reel.ready) return; const t = ctx.currentTime; if (t > rim) { rim = t + 2.6; reel.play(ctx, rimGain, 'glass', { note: side.root, v: 1, in: .5, len: 3.0, fade: .35 }); } rimGain.gain.setTargetAtTime(Math.min(.42, speed * .2), t, .12); },
      lift() { rim = 0; rimGain.gain.setTargetAtTime(0, ctx.currentTime, .22); },
      ping(k) { if (!on) return; const e = 15 / side.bpm, t = Math.max(ctx.currentTime + .005, next - Math.ceil((next - ctx.currentTime) / e) * e + e), s = side.scale; if (reel.ready) I.vibe(t, s[Math.min(s.length - 1, Math.floor(k * s.length))], .7); }
    };
  };
})();
