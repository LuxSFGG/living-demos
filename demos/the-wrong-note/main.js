/* main.js - six cats, one tune, and somebody in the water who has been listening. While the song runs, everything follows SONG: the mouths are the loudness of the very recordings. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), canvas = $('#stage'), Q = new URLSearchParams(location.search), HAND = Q.has('hand'), go = $('#go'), ear = $('#sound');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, still = () => document.body.classList.add('still');
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); if (!gl) { still(); return; }
  const mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  let sd = 5; const rnd = () => (sd = sd * 48271 % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
  const song = window.SONG, B = song.beats, LEN = song.len, LAND = song.rise, NK = song.newkey, CALL = song.call, SINK = NK + 1.75;
  const at = (b, q = 0) => { const x = b * 3 + q, i = Math.floor(x); return i < B.length ? mix(B[i], i + 1 < B.length ? B[i + 1] : song.end, x - i) : song.end; };
  const barAt = t => { if (t < song.bars[0]) return (t - song.bars[0]); let i = 0; while (i < 23 && song.bars[i + 1] <= t) i++; const a = song.bars[i], b = song.bars[i + 1] || a + 1; return i + (t - a) / (b - a); };
  let D, live, since = 0, asp = 1, tall = false, fx = 1, fs = 1, ready = false; const WL = .205, JY = .257;

  // the choir. wx, size: in the wide picture; tx, back: in the tall one (thirds of the width, back row or front row)
  const C = [
    { id: 'bass', wx: -.675, size: .186, tx: -1, back: 1, fat: .62, hs: .96, c0: [.36, .34, .36], c1: [.20, .19, .22], c2: [.78, .74, .68], marks: 1, iris0: [1, .72, .16], iris1: [.80, .42, .06], nose: [.55, .30, .30] },
    { id: 'kit1', wx: -.390, size: .118, tx: -1, back: 0, fat: .10, hs: 1.24, c0: [.78, .74, .70], c1: [.30, .22, .20], c2: [.95, .55, .22], marks: .3, iris0: [.45, .85, 1], iris1: [.16, .45, .85], nose: [.95, .55, .55] },
    { id: 'black', wx: -.135, size: .170, tx: 0, back: 1, fat: 0, hs: 1, c0: [.050, .050, .066], c1: [.05, .05, .07], c2: [.05, .05, .07], marks: 0, iris0: [1, .86, .20], iris1: [.62, .80, .14], nose: [.20, .15, .17] },
    { id: 'white', wx: .165, size: .170, tx: 0, back: 0, fat: .08, hs: 1.02, c0: [.93, .90, .85], c1: [1, 1, 1], c2: [1, 1, 1], marks: 0, iris0: [.55, .90, 1], iris1: [.15, .50, .80], nose: [1, .58, .58] },
    { id: 'kit2', wx: .430, size: .112, tx: 1, back: 0, fat: .12, hs: 1.26, c0: [.60, .60, .64], c1: [.34, .34, .40], c2: [.92, .92, .92], marks: 1, iris0: [.80, 1, .40], iris1: [.30, .65, .20], nose: [.85, .50, .52] },
    { id: 'wrong', wx: .700, size: .160, tx: 1, back: 1, fat: .22, hs: 1.05, c0: [.95, .50, .14], c1: [.66, .26, .05], c2: [.98, .90, .80], marks: 1, iris0: [.95, .95, .35], iris1: [.55, .70, .15], nose: [.95, .50, .45], cross: .85 }];
  const FISH = { id: 'fish', giant: true, marks: 2, fat: .10, hs: 1.10, c0: [.16, .40, .62], c1: [.07, .17, .36], c2: [1, .78, .69], iris0: [1, .92, .35], iris1: [.95, .52, .12], nose: [1, .55, .55], lidc: [.16, .40, .62] };
  for (const c of [...C, FISH]) { c.ev = song.events.filter(e => e[0] === c.id); c.h = [0, 0, 0]; c.g = [0, 0]; c.o = 1; c.n = 0; }
  const by = id => C.find(c => c.id === id) || FISH;

  const S = { now: 0, st: -9, show: false, sung: false, live: [], calls: [], since: 0, wet: 0, cam: 0, look: null, muted: false, taps: 0, blinkAt: 2, hop: 0, cover: 0 }, ptr = { on: false, x: 0, y: 0 };
  const FC = [[[1, .52, .12], [1, .86, .55]], [[.20, .72, .95], [.85, .95, 1]], [[.98, .30, .38], [1, .80, .70]], [[.55, .85, .30], [.95, 1, .70]], [[.95, .78, .20], [1, .95, .7]]], BC = [[1, .72, .28], [1, .35, .45], [.40, .85, 1], [.75, 1, .45], [1, .60, .95]];
  // fish of the song: [when, x, direction, behind the cats?]. They come on the kittens' "mew mew", and all together on the great notes
  const FI = []; let fk = 0; const fish = (t, x, d, b) => FI.push([t, x, d, b, b ? rr(.40, .54) : rr(.25, .32), rr(.046, .060), FC[fk++ % 5]]);
  for (const e of by('kit1').ev) if (e[2] < .3) { fish(e[1] - .10, rr(-.75, -.05), 1, fk % 2); fish(e[1] - .06, rr(.05, .75), -1, fk % 2); }
  for (const t0 of [at(19), NK]) for (let i = 0; i < 11; i++) fish(t0 - .24 + i * .03, -.82 + i * .164, i % 2 ? 1 : -1, i % 3 ? 1 : 0);
  for (let b = 16; b < 23; b++) for (const q of [1, 2]) fish(at(b, q) - .30, q === 1 ? rr(-.78, -.12) : rr(.10, .70), q === 1 ? 1 : -1, (b + q) % 2);
  const BUR = [[at(19), -.18, .82, 0, 1], [at(19, 1.4), .62, .86, 1, .8], [at(20, .4), -.72, .84, 2, .9], [at(20, 2), .15, .90, 3, .8], [at(21, .8), .66, .74, 4, .7], [at(22), -.35, .88, 0, .8], [at(23), -.62, .82, 1, 1], [at(23) + .12, .06, .88, 0, 1.15], [at(23) + .30, .66, .82, 2, 1], [NK, -.55, .84, 0, 1.1], [NK + .16, -.16, .90, 1, 1], [NK + .36, .78, .84, 2, 1], [NK + .85, -.74, .76, 3, .9], [NK + 1.2, -.30, .86, 0, 1.0]];
  const SP = Array.from({ length: 150 }, () => { const a = rnd() * 6.283, z = rnd() * 2 - 1, r = Math.sqrt(1 - z * z), s = rr(.86, 1.05); return [Math.cos(a) * r * s, Math.sin(a) * r * s, rnd()]; });
  const DR = Array.from({ length: 1100 }, () => [rr(-1, 1), rnd() ** 1.5, rr(-1.0, 1.0), rr(.35, 1.45), rr(.003, .011), rnd()]), SPR = Array.from({ length: 16 }, () => [rr(-1, 1), rr(.5, 1), rr(.003, .007)]);
  const dynF = [], dynB = [];

  function layout() {
    tall = asp < 1.2; const U = tall ? Math.min(.118, asp * .212) : 0; fx = tall ? asp / 1.75 : cl(asp / 1.74, .68, 1.22); fs = tall ? U / .170 : Math.min(1.06, fx);
    S.wall = tall ? JY + U * 1.72 : 0; for (const c of C) { c.s = c.size * fs; c.x = tall ? c.tx * Math.min(asp * .318, .30) : c.wx * fx; c.y = (tall && c.back ? S.wall - .004 : JY); }
    FISH.s = tall ? Math.min(.355, asp * .78) : .36 * fs; FISH.x = tall ? asp * (asp > .7 ? .13 : .02) : .292 * fx; FISH.top = tall ? .965 : .945; FISH.y = FISH.top - 2.30 * FISH.s; D.room(FISH.s);
    S.moon = tall ? [asp * .24, .82, .125] : [.405 * fx, .745, .19]; S.wheel = tall ? [-asp * .20, .74, .15] : [-.56 * fx, .655, .235]; S.zs = tall ? .66 : 1; S.hh = tall ? [S.wall + .02, S.wall - .10] : [.37, .215];
    S.boats = tall ? [[-asp * .26, .128, .054, .2], [asp * .25, .138, .050, .8]] : [[-.56 * fx, .082, .098, .2], [.55 * fx, .070, .106, .8]];
  }
  // whose mouth is open, how far, and for which note: [0..1, seconds since it began, how long, how high]
  function voice(c) {
    let best = null, m = 0; const see = (a, d, h, A) => { if (a < 0 || a >= d) return; const f = a * 60, i = Math.floor(f), v = mix(A[i] || 0, A[i + 1] || 0, f - i); if (!best || v >= m) { m = v; best = [cl(v), a, d, h]; } };
    if (S.show) for (const e of c.ev) { if (e[1] > S.st) break; see(S.st - e[1], e[2], e[3], e[5]); } for (const l of S.live) if (l.c === c) see(S.now - l.t, l.n[3], l.n[0], l.n[4]); return best || [0, 0, 0, 60];
  }
  function tick(dt) {
    S.now += dt; S.since += dt;
    if (S.show) { if (S.sung && Sound.playing) { const d = Sound.time - S.st - dt; S.st += dt + (Math.abs(d) > .09 ? d : d * .12); } else S.st += dt; if (S.st >= LEN) over(); }
    for (let i = S.live.length; i--;) if (S.now - S.live[i].t > S.live[i].n[2]) S.live.splice(i, 1); while (dynF.length && S.now - dynF[0][0] > 1.4) dynF.shift(); while (dynB.length && S.now - dynB[0][0] > 2.2) dynB.shift();
    if (S.riseAt && S.now > S.riseAt) { S.riseAt = 0; S.calls.length = 0; begin(LAND - .02, Sound.loaded && !S.muted); }
    const wet = S.show ? ss(LAND + .35, LAND + .8, S.st) * (1 - ss(NK + 1.3, LEN, S.st)) : 0; S.wet = S.show ? wet : ease(S.wet, 0, 1.2, dt); S.cam = ease(S.cam, calm ? 0 : (ptr.on && S.since < 6 ? -ptr.x / asp * .035 : 0) + Math.sin(S.now * .23) * .010, 1.6, dt);
    pose(dt);
  }
  function pose(dt) {
    const t = S.st, k = r => 1 - Math.pow(1 - r, dt * 30), risen = S.show && t > LAND, done = S.show && t > song.end, stare = done && t > CALL + .22 && t < LAND, last = S.calls[S.calls.length - 1], freeStare = !S.show && last !== undefined && S.now - last > .25 && S.now - last < 1.9; S.bar = S.show ? barAt(Math.min(t, song.end)) : S.now * .55;
    S.swing = S.show ? (done ? Math.max(0, 1 - (t - song.end) * 2) + ss(NK - .1, NK + .2, t) * (1 - ss(SINK, LEN, t)) : 1) : .35; const wr = by('wrong'), nowBar = S.show && t > song.end ? S.now * .8 : S.bar;
    C.forEach((c, i) => {
      const v = c.v = voice(c), m = v[0], long = v[2] > .85, hi = cl((v[3] - 60) / 24), other = c === wr, ph = Math.sin(Math.PI * nowBar + (other ? 2.4 : 0)); let lx = Math.sin(S.now * .7 + i * 2) * .25, ly = .08 + .1 * Math.sin(S.now * .43 + i);
      if (S.show) { for (const f of FI) { const a = t - f[0]; if (a > .05 && a < .8 && Math.abs(f[1] * fx - c.x) < .5 * fx && !m) { lx = cl((f[1] * fx - c.x) * 2.5 / fx, -1, 1); ly = f[3] ? .5 : -.4; } } if (risen) { lx = cl((FISH.x + .12 * fx - c.x) * 2.2 / fx, -1, 1); ly = .8; } }
      else if (S.look) { lx = S.look[0]; ly = S.look[1]; } else if (ptr.on && S.since < 6) { lx = cl((ptr.x - c.x) * 2 / Math.max(.5, fx), -1, 1); ly = cl((ptr.y - c.y - c.s * 1.7) * 2.4, -.8, 1); }
      if ((stare || freeStare) && !other) { const q = Math.sign(wr.x - c.x) || .4; lx = tall && c.tx === 1 ? .1 : cl((wr.x - c.x) * 3 / fx, .55 * q, 1); ly = tall && !c.back ? .5 : 0; } if (other && done && !risen) { lx = -.15; ly = -.75; } if (other && risen) { lx = -.9; ly = .75; }
      const big = m * (.5 + .5 * hi), turn = stare || freeStare || risen; c.g[0] = mix(c.g[0], lx, k(.3)); c.g[1] = mix(c.g[1], ly, k(.3)); c.h[0] = mix(c.h[0], -ly * .14 - big * (long ? .46 : .26), k(.3)); c.h[1] = mix(c.h[1], lx * (turn ? .75 : .36), k(.18)); c.h[2] = mix(c.h[2], ph * .12 * S.swing + (other && m ? .16 : 0), k(.25));
      const shut = long && !(risen && t < NK) ? ss(.10, .4, v[1]) : ((S.now * .37 + i * .29) % 1 < .035 && !m) ? 1 : 0; c.o = mix(c.o, (stare || freeStare) && !other ? .62 : 1 - shut, k(.4)); c.ph = ph; c.big = big; c.long = long; c.shut = shut;
      const a = S.show ? t - LAND - Math.abs(c.x - FISH.x) / fx * .20 : -1, J = .46; c.jump = a > 0 && a < J ? Math.sin(a / J * Math.PI) * .115 * fs * (1.2 - Math.abs(c.x - FISH.x) / fx * .5) : 0; c.fright = risen && t < NK - .25 ? Math.min(1, Math.max(0, a * 9)) * (1 - ss(.7, 1.1, a)) : 0; c.sq = a > J && a < J + .3 ? Math.sin((a - J) / .3 * Math.PI) * 1.2 : 0;
    });
    const f = FISH, v = f.v = voice(f), a = t - LAND; f.up = S.show && a > 0 ? (1 - Math.exp(-a * 5.5) * Math.cos(a * 7)) * (1 - ss(SINK, LEN - .1, t) * 1.15) : 0;
    f.h[0] = mix(f.h[0], -v[0] * .22 + .05, k(.3)); f.h[1] = mix(f.h[1], t < NK - .2 ? (tall ? .35 : .52) : .05 + Math.sin(S.now * 1.6) * .12, k(.16)); f.h[2] = mix(f.h[2], Math.sin(S.now * 2.1) * .07 + (t < NK ? .10 : 0), k(.2)); f.g[0] = mix(f.g[0], t < NK - .2 ? .7 : 0, k(.3)); f.g[1] = mix(f.g[1], t < NK - .2 ? -.5 : -.2, k(.3)); f.o = mix(f.o, t > NK + .3 && t < SINK - .1 ? .25 : 1, k(.2));
    S.cover = mix(S.cover, (wr.v[0] > .1 && !risen && (S.show ? true : true)) ? 1 : 0, k(.35)); S.duck = risen && t < NK - .1 ? 1 : 0; S.hop = mix(S.hop, S.duck, k(.35)); S.cheer = risen && t > NK ? 1 : 0;
  }
  const CA = new Float32Array(18), T = new Float32Array(12), hit = new Float32Array(8), black = [0, 0, 0];
  function drawCat(c, i, fl) {
    const w1 = Math.sin(S.now * 1.9 + i), ph = c.ph; T.set([.24, .16, -.36, .90, .02, -.30, 1.16 + .16 * ph, .34, -.05, .84 + .26 * ph, .86 + .05 * w1, .05]); const beat = S.show && S.st < song.end ? S.bar % 1 : .5, bounce = S.show && S.st < song.end ? Math.exp(-beat * 7) * Math.sin(Math.min(1, beat * 9) * 3.14) * 1.3 : 0;
    D.cat({ T, head: c.h, breath: Math.sin(S.now * 2 + i) * .5 + c.v[0] * 1.2, lean: ph * .20 * S.swing, roll: ph * .050 * S.swing, squash: bounce + c.sq - c.big * .6 - (c.jump ? .8 : 0), ears: cl(c.big * .5 + S.wet * .5 + c.fright), mouth: Math.max(c.v[0], c.fright * .45), fat: c.fat, hs: c.hs, c0: c.c0.map(v => v * (1 - .28 * S.wet)), c1: c.c1, c2: c.c2, marks: c.marks, flash: fl, wet: S.wet, time: S.now, open: Math.max(c.o, c.fright), smile: c.long ? 1 : 0, dil: S.show && S.st > LAND ? .98 : .55, gaze: c.g, cross: c.cross && !c.shut ? c.cross * (S.show && S.st > LAND ? .35 : 1) : 0, iris0: c.iris0, iris1: c.iris1, lidc: c.c0, nosec: c.nose, x: c.x + S.cam, y: c.y + c.jump, size: c.s });
  }
  function draw() {
    if (!ready) return; const t = S.show ? S.st : -9, now = S.now, cam = S.cam, bar = S.bar, b1 = bar - Math.floor(bar), beat = S.show && t < song.end ? Math.exp(-b1 * 5) : 0, X = x => x * fx;
    hit.fill(0); const lamp = (a, h, w) => { if (a >= 0 && a < 1.2) { const i = (Math.round(h) * 5 + w) % 8; hit[i] = Math.max(hit[i], Math.exp(-a * 3.2)); } }; if (S.show) for (const e of song.events) { if (e[1] > t) break; if (e[0] !== 'bass') lamp(t - e[1], e[3], e[0] === 'white' ? 1 : 3); } for (const l of S.live) lamp(now - l.t, l.n[0], 2);
    const bur = []; if (S.show) for (const [t0, x, y, c, s] of BUR) if (t - t0 > -.55 && t - t0 < 2.1) bur.push([t - t0, X(x), y, BC[c], s * (tall ? .62 : 1)]); for (const q of dynB) bur.push([now - q[0], q[1], q[2], BC[q[3]], q[4]]);
    let bright = 0; const fl = [0, 0, 0]; for (const [a, , , c, s] of bur) if (a >= 0) { const k = Math.exp(-a * 2.6) * s * Math.min(1, a * 14); bright += k; for (const i of [0, 1, 2]) fl[i] += c[i] * k * .42; } bright = Math.min(1.5, bright); for (const i of [0, 1, 2]) fl[i] = Math.min(.9, fl[i]);
    const a0 = t - LAND, wave = calm ? 0 : a0 > 0 ? Math.exp(-a0 * 1.6) * Math.min(1, a0 * 6) : 0;
    C.forEach((c, i) => CA.set([c.x + cam, c.y, c.s * (c.jump > .01 ? .8 : 1)], i * 3)); D.begin({ t: now, bar, beat, wl: WL, hit, bright, wall: S.wall, zs: S.zs, cam, moon: S.moon, wheel: S.wheel, hh: S.hh, cats: CA });
    // fireworks
    let dots = []; for (const [a, x0, y, c, s] of bur) { const x = x0 + cam * .3; if (a < 0) { const r = a + .55; for (let i = 0; i < 9; i++) { const u = cl(r / .55 - i * .035); dots.push(x, mix(.30, y, 1 - (1 - u) ** 2), .006, 0, 1, .8, .5, .5); } continue; } const f = Math.max(0, 1 - a / 2.1); if (a < .25) dots.push(x, y, .42 * s, 0, c[0], c[1], c[2], .38 * Math.sin(a / .25 * 3.14)); const w = Math.min(1, a * 3), r = mix(1, c[0], w), g = mix(1, c[1], w), b = mix(.9, c[2], w); for (const p of SP) { const tw = f < .5 ? .6 + .4 * Math.sin(a * 11 + p[2] * 60) : 1; for (let j = 0; j < 4; j++) { const ag = a - j * .035; if (ag < 0) continue; const r2 = .29 * s * (1 - Math.exp(-ag * 3.4)); dots.push(x + p[0] * r2, y + p[1] * r2 - .08 * ag * ag, .0085 * (1 - j * .16), 0, r, g, b, f * tw * (.9 - j * .2)); } } } D.dots(dots);
    // fish: some behind the choir, some in front
    const act = []; if (S.show) for (const f of FI) { const a = t - f[0]; if (a > 0 && a < 1.3) act.push([a, X(f[1]), ...f.slice(2)]); } for (const f of dynF) act.push([now - f[0], ...f.slice(1)]); const sf = tall ? .72 : fs, hop = f => { const a = f[0] / .82; if (a >= 1) return; const y0 = f[3] ? (S.wall || JY) - .06 : WL - .11, h = f[4] * (tall && !f[3] ? .85 : 1), w = .15 * sf; D.fish({ at: [f[1] + cam + f[2] * w * a, y0 + h * 4 * a * (1 - a), f[5] * sf * (f[3] ? .92 : 1)], ang: f[2] * Math.atan2(h * 4 * (1 - 2 * a), w * 4), flip: 1, t: now, cat: 0, mouth: 0, col: f[6][0], col2: f[6][1], dir: f[2], clip: f[3] ? S.wall || JY : 0 }, !f[3]); };
    for (const f of act) if (f[3]) hop(f);
    // the great catfish, with fins
    const F = FISH; if (F.up > .01) { const y = mix(F.y - F.s * 2.3, F.y, F.up), x = F.x + cam * .8, u = F.s, sw = Math.sin(now * 2.2), c = { clip: S.wall || JY, t: now, flash: fl, col: [.10, .27, .50], col2: [.35, .80, .88] };
      D.fin({ ...c, at: [x - u * .40, y + u * 1.52, u * .66], mid: 2.80 + .12 * sw, span: .50, rays: 5 }); D.fin({ ...c, at: [x + u * .40, y + u * 1.52, u * .66], mid: .34 - .12 * sw, span: .50, rays: 5 }); D.fin({ ...c, at: [x - u * .02, y + u * 1.62, u * .98], mid: 1.57 + .05 * sw - F.h[1] * .12, span: .50, rays: 7, col: [.13, .33, .58] });
      T.set([.24, .1, -.4, .5, 0, -.6, .6, 0, -.6, .7, .0, -.7]); D.cat({ ...F, T, head: F.h, breath: Math.sin(now * 2) + F.v[0] * 1.5, lean: Math.sin(now * 1.5) * .10, roll: Math.sin(now * 1.5) * .03, squash: -F.v[0] * .5, ears: 0, mouth: F.v[0], flash: fl, wet: .0, time: now, open: F.o, smile: 1, dil: .9, gaze: F.g, cross: 0, iris0: F.iris0, iris1: F.iris1, nosec: F.nose, x, y, size: F.s, floor: S.wall || JY });
      const w = []; for (let i = 0; i < 90; i++) { const s = (i * .618) % 1, z = (i * .37) % 1, a = ((a0) * 1.1 + z) % 1; if (a > a0 * 1.5) continue; w.push(x + (s - .5) * u * 1.1, y + u * (1.9 - s * .5) - a * a * .8, .004 + .006 * z, 0, .75, .9, 1, .8 * (1 - a)); } D.dots(w); }
    C.forEach((c, i) => { if (!tall || c.back) drawCat(c, i, fl); }); if (tall) C.forEach((c, i) => { if (!c.back) drawCat(c, i, fl); });
    D.water({ t: now, wl: WL, beat, wave, bar, wx: FISH.x, mx: S.moon[0] + cam * .08, shake: calm ? 0 : wave > .3 ? (wave - .3) * 1.3 : 0 });
    for (const f of act) if (!f[3]) { hop(f); for (const [y, x] of [[f[0] - .82, f[1] + f[2] * .15 * sf], [f[0], f[1]]]) if (y > 0 && y < .45) { const w = []; for (const p of SPR) w.push(x + cam + p[0] * .16 * y, WL - .075 + p[1] * .55 * y - 1.5 * y * y, p[2], 0, .85, .95, 1, 1); D.dots(w, true); } }
    // two eyes in the water: they open at every wrong note, a little nearer each time
    { let n = -1, a = 9, k = 0; if (S.show) { const q = by('wrong').ev; for (const e of q) if (e[1] < LAND && e[1] <= t) { n++; a = t - e[1]; } k = t < LAND ? (n >= 0 && by('wrong').ev[n][1] >= CALL - .01 ? ss(.75, .45, a) : ss(2.4, 1.6, a)) : 0; } else if (S.calls.length) { n = S.calls.length + 2; a = now - S.calls[S.calls.length - 1]; k = S.riseAt ? ss(.95, .6, a) : ss(2.6, 1.8, a); }
      if (n >= 0 && k > 0) { k *= Math.min(1, a * 3); const e = tall ? .6 : 1, x = X(-.36 + n * .13 + a * .03) + cam * 1.3, y = .128 + .008 * Math.sin(now * 3), bl = (now * .6) % 1 < .06 ? .1 : 1, w = []; for (const s of [-1, 1]) w.push(x + s * .040 * e, y, .078 * e, 0, .5, .9, .2, .32 * k * bl, x + s * .040 * e, y, .040 * e, 0, .85, 1, .35, k * bl, x + s * .040 * e, y, .015 * e, 0, 0, .05, .05, -k * bl); for (let i = 0; i < 8; i++) { const z = (now * .9 + i * .37) % 1; w.push(x + .11 * e * Math.sin(i * 4), y - .03 + z * .09, .008, 0, .7, .9, 1, .6 * k * (1 - z)); } D.dots(w, true); } }
    // the audience
    S.boats.forEach(([x, y, s, seed], j) => { const e = q => { const r = (q * .37 + j * .21) % 1, sway = Math.abs(Math.sin(Math.PI * bar + r * 1.5)) * .10 * S.swing; return S.cheer ? Math.abs(Math.sin(now * 8 + r * 6)) * .55 : mix(sway, -.95, S.hop); }; D.boat({ at: [x + cam * 1.6, y + Math.sin(now * 1.3 + j * 2) * .005 + wave * .05 * Math.sin(now * 9 + j), s], ang: Math.sin(now * 1.1 + j * 2) * .035 + wave * .22 * Math.sin(now * 8 + j), t: now, cover: Math.max(S.cover * (1 - S.hop), S.cheer * .9), seed, hop: [e(0), e(1), e(2), e(3)], flash: fl }); });
    // the splash
    if (a0 > 0 && a0 < 2.1) { const w = []; for (const p of DR) { const b = a0 - p[1] * .42; if (b < 0 || b > 1.7) continue; const y = WL - .03 + (p[3] * b - 1.15 * b * b) * (tall ? .85 : 1); if (y < 0) continue; const big = p[5] > .93; w.push(FISH.x + cam + p[0] * .30 * fs + p[2] * b * .8 * fx, y, p[4] * (big ? 2.6 : 1), 0, .62 + .3 * p[5], .82, 1, (big ? .35 : .9) * Math.min(1, b * 9)); } D.dots(w, true); }
    if (S.show && t > SINK + .5) { const a = t - SINK - .5, w = []; for (const p of DR.slice(0, 160)) { const y = JY + p[3] * .34 * a - 1.1 * a * a; if (y > JY - .02) w.push(FISH.x + cam + p[0] * .22 * fs + p[2] * a * .2, y, p[4] * .8, 0, .7, .88, 1, .9); } D.dots(w, true); }
    if (S.wet > .4) { const w = []; C.forEach((c, i) => { for (let k = 0; k < 7; k++) { const a = (now * 1.7 + k * .37 + i * .21) % 1; w.push(c.x + cam + Math.sin(k * 5 + i) * c.s * .55, c.y + c.s * (.6 + .7 * ((k * .618) % 1)) - a * a * .16, .006 * fs, 0, .8, .92, 1, .8 * (1 - a) * S.wet); } }); D.dots(w, true); }
    D.end(now);
  }

  // ---- the song, and playing by hand
  const say = s => { const h = $('#hint'); if (h.textContent === s && h.classList.contains('gone') === !s) return; h.classList.add('gone'); if (s) setTimeout(() => { h.textContent = s; h.classList.remove('gone'); }, 350); };
  const face = () => { go.classList.toggle('sung', S.show && S.sung); go.querySelector('span').textContent = S.show && S.sung ? 'Hush' : S.heard ? 'Once more' : 'Let them sing'; ear.setAttribute('aria-pressed', Sound.on); };
  function begin(from, sung) { S.show = true; S.sung = !!sung; S.st = from; S.live.length = 0; S.riseAt = 0; if (sung) { S.heard = true; Sound.song(from, LEN); } say(''); face(); live && live.wake(); }
  function over() { S.show = false; S.st = -9; if (S.sung) Sound.stop(); S.sung = false; S.since = 0; S.bar = 0; face(); talk(); }
  const talk = () => { if (!HAND) say(S.taps < 1 ? 'Now touch a cat' : S.taps > 3 && !S.found ? 'And the orange one? He insists.' : ''); };
  async function start() { if (S.show && S.sung) { over(); return; } S.muted = false; S.since = 0; S.show = false; S.st = -9; const ok = Sound.ready(); Sound.set(true); face(); const good = await ok; begin(0, good); }
  function sing(i, up) {
    const c = C[i], N = song.notes[c.id], k = c.id === 'wrong' ? c.n % N.length : cl(Math.floor(up * N.length), 0, N.length - 1), n = N[k]; if (S.show && S.sung) return; if (S.show) { S.show = false; S.st = -9; face(); } if (S.riseAt) return;
    const first = !Sound.loaded, r = Sound.ready(); if (!S.muted) Sound.set(true); c.n++; S.taps++; const hear = () => { S.live.push({ c, n, t: S.now }); Sound.note(n, c.x / Math.max(1, asp) * 1.4); if (c.id[0] === 'k') splash(c.x + rr(-.2, .2) * fx, rnd() < .5); if (c.id === 'white' && k === N.length - 1) burst(c.x + rr(-.25, .1) * fx, rr(.78, .9)); if (c.id === 'wrong') { S.calls = S.calls.filter(t => S.now - t < 9); S.calls.push(S.now); if (S.calls.length >= 3) { S.riseAt = S.now + 1.05; S.found = true; } } live.wake(); };
    if (first) r.then(hear); else hear(); S.since = 0; face(); talk();
  }
  const splash = (x, back) => { dynF.push([S.now, cl(x, -asp / 2 + .05, asp / 2 - .05), rnd() < .5 ? 1 : -1, back ? 1 : 0, back ? rr(.40, .52) : rr(.25, .32), rr(.046, .060), FC[fk++ % 5]]); }, burst = (x, y) => { if (dynB.length && S.now - dynB[dynB.length - 1][0] < .35) return; dynB.push([S.now, x, y, fk++ % 5, tall ? .6 : .85]); };
  const where = e => { const r = canvas.getBoundingClientRect(); ptr.x = (e.clientX - r.left - r.width / 2) / r.height; ptr.y = 1 - (e.clientY - r.top) / r.height; ptr.on = true; };
  const cat = () => { const L = C.map((c, i) => [c, i]).sort((a, b) => (tall ? a[0].back - b[0].back : 0) || a[0].s - b[0].s); for (const [c, i] of L) { const x = (ptr.x - c.x - S.cam) / c.s, y = (ptr.y - c.y) / c.s; if (Math.abs(x) < .62 && y > -.1 && y < 2.35) return [i, cl(y / 2.2)]; } return null; };
  const touched = () => { S.since = 0; live && live.wake(); };
  canvas.addEventListener('pointerdown', e => { where(e); touched(); if (!ready) return; const h = cat(); if (h) sing(h[0], h[1]); else if (ptr.y < WL) splash(ptr.x, false); else burst(ptr.x, Math.max(.5, ptr.y)); });
  canvas.addEventListener('pointermove', e => { where(e); if (e.pointerType === 'mouse') { Sound.fetch(); canvas.classList.toggle('over', !!cat()); } touched(); }); canvas.addEventListener('pointerleave', () => ptr.on = false);
  go.addEventListener('click', start); ear.addEventListener('click', () => { S.muted = Sound.on; Sound.set(!Sound.on); if (Sound.on) Sound.ready(); face(); });
  let high = .5; addEventListener('keydown', e => { if (!ready || (e.target.closest && e.target.closest('button,a'))) return; const k = e.key; if (k >= '1' && k <= '6') { if (!e.repeat) sing(+k - 1, high); } else if (k === 'ArrowUp' || k === 'ArrowDown') high = cl(high + (k === 'ArrowUp' ? .2 : -.2), .05, .95); else if (k === ' ') { if (!e.repeat) start(); } else return; e.preventDefault(); touched(); });

  try {
    D = Draw(gl);
    live = Live({ canvas, maxDpr: 2, maxPixels: 2.1e6, lost: still, busy: () => !ready || performance.now() - since < 1800, resize(w, h) { asp = canvas.width / canvas.height; D.size(canvas.width, canvas.height); layout(); },
      frame(dt) { if (!ready) return true; D.quality = live.stats.quality < .8 ? .6 : 1; tick(dt); draw(); return S.show || S.live.length > 0 || dynF.length > 0 || dynB.length > 0 || !!S.riseAt || S.since < (calm ? 1.5 : 30); } });
  } catch (e) { console.error(e); still(); return; }
  const sky = D.bake(), grow = growCat(+Q.get('hairs') || (matchMedia('(pointer:coarse)').matches ? 20000 : 42000));
  (function step() { const t0 = performance.now(); let r; do r = sky.next(); while (!r.done && (HAND || performance.now() - t0 < 12)); if (r.done) do r = grow.next(); while (!r.done && (HAND || performance.now() - t0 < 28)); if (!r.done) return void setTimeout(step, 0); D.grown(r.value); ready = true; S.bar = 0;
    S.show = true; S.st = NK + .4; for (let i = 0; i < 4; i++) pose(1 / 30); draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); S.wet = 0;                      // the great entrance once behind the curtain, so that it does not stumble later
    if (!HAND && !calm) { S.show = true; S.st = at(15, 2); } else { S.show = true; S.st = at(19) + .28; for (let i = 0; i < 30; i++) pose(1 / 60); }
    tick(1 / 60); draw(); if (calm && !HAND) { S.show = false; S.since = 9; } document.body.classList.add('on'); go.hidden = false; since = performance.now(); face(); live.wake(); window.Choir = { S, C, FISH, tick, draw, live, D, begin, over, sing, start, layout, at, LEN, LAND, NK, ptr, get asp() { return asp; }, get tall() { return tall; } }; })();
})();
