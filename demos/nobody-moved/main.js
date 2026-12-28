/* main.js - the director. The chessmen (men) stand still; whoever they really are (who) acts in their shadows.
   What happens to a shadow happens to its piece. One evening = 16 s, written down in SCORE. */
(() => {
  'use strict';
  const { sin, cos, tan, PI, min, max, hypot, atan2, abs, exp, random } = Math, { clamp, mix, ss } = Folk, $ = q => document.querySelector(q), canvas = $('#stage'), hint = $('#hint'), body = document.body;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), film = !!window.FILM, hand = /[?&]hand\b/.test(location.search), LEN = 16;
  const S = { t: 0, T: 0, mode: 'show', auto: hand ? 0 : 1, shows: 0, idle: 0, rest: 99, ready: false, sun: { az: .42, el: .60, warm: 0, on: 1 }, drag: [0, 0], dragTo: [0, 0], shake: 0, cam: null, holdT: 0, dust: 260 };
  const HOME = { az: .42, el: .60 };
  // ------------------------------------------------------------------ who is who
  const M = {}, L = []; const add = (k, kind, black, x, z, who, s, h, r) => { const a = { k, kind, black, x, z, hx: x, hz: z, who, size: s, h, r, seed: L.length * 1.37 + .3, yaw: (black ? PI : 0) + sin(L.length * 7.3) * .16, fall: null, up: null, f: null }; M[k] = a; L.push(a); reset(a); };
  function reset(a) { a.fall = a.up = null; a.f = { x: a.hx, z: a.hz, y: 0, s: a.size, flip: a.black ? -1 : 1, turn: 0, on: 1, away: 0, run: 0, rear: 0, ph: a.seed, lance: 1.28, nod: 0, duck: 0, shiver: 0, panic: 0, flag: 0, fan: 1, open: 0, flap: 0, beat: 0, air: 0, jaw: 0, hx: 1.45, hy: 2.15, ha: -.25, drag: 0, pitch: 0, walk: 0, lean: 0, hand: 0, px: .4, py: .3, fear: 0, neigh: 0, spear: 0, tip: 0, claw: 0, fa: 0, finger: 0, shake: 0 }; }
  add('N', 'knight', 0, -2.5, 2.5, 'rider', 1.62, 1.42, .36); add('hero', 'pawn', 0, -3.5, 3.5, 'boy', 1.15, .97, .32); add('K', 'king', 0, -3.5, -.5, 'king', 1.3, 1.94, .40); add('R', 'rook', 0, -3.5, -2.5, 'tower', 1.1, 1.17, .36); add('B', 'bishop', 0, -1.5, -3.5, 'bishop', 1.3, 1.45, .34); add('p', 'pawn', 0, -3.5, 1.5, 'boy', 1.15, .97, .32);
  add('q1', 'pawn', 1, 1.5, 2.5, 'boy', 1.25, .97, .32); add('q2', 'pawn', 1, 2.5, 1.5, 'boy', 1.25, .97, .32); add('q3', 'pawn', 1, 3.5, 2.5, 'boy', 1.25, .97, .32); add('Q', 'queen', 1, 1.5, -1.5, 'queen', 1.45, 1.7, .38); add('k', 'king', 1, 3.5, -.5, 'king', 1.2, 1.94, .40); add('r', 'rook', 1, 3.5, -3.5, 'tower', 1.0, 1.17, .36);
  const cat = { on: 0, x: 0, ph: 0, walk: 1 };

  // ------------------------------------------------------------------ small tools: tweens and fallings
  let TW = []; const E = { io: x => x * x * (3 - 2 * x), in: x => x * x, out: x => 1 - (1 - x) * (1 - x), li: x => x, back: x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2 };
  const to = (o, v, d, e = 'io', wait = 0) => { for (const k in v) { TW = TW.filter(w => !(w.o === o && w.k === k && !w.wait && !wait)); TW.push({ o, k, b: v[k], d: max(.001, d), e: E[e], t: 0, wait, a: null }); } };
  function tweens(dt) { TW = TW.filter(w => { if (w.wait > 0) { w.wait -= dt; return true; } if (w.a === null) w.a = w.o[w.k]; w.t += dt; const x = min(1, w.t / w.d); w.o[w.k] = w.a + (w.b - w.a) * w.e(x); return x < 1; }); }
  const snd = (k, v, x = 0, o = {}) => window.Sound && Sound.play(k, v, { pan: clamp(x / 6, -.8, .8), ...o });
  function topple(a, dir, push = .25) { if (a.fall) return; a.up = null; a.fall = { t: 0, dir, push, hit: 0, roll: (random() - .5) * 1.5 }; snd('knock', .55, a.x); }
  function raise(a) { if (!a.fall) return; a.up = { t: 0, from: pose(a).th, f: a.fall }; a.fall = null; }
  const LIE = a => PI / 2 + Math.atan((a.r - (a.kind === 'rook' ? .30 : a.kind === 'knight' ? .15 : a.kind === 'pawn' ? .19 : .14)) / a.h);
  function pose(a) { // how the piece itself stands or lies: tilt th towards dir, pivot on the edge of its foot
    const f = a.fall; if (f) { const T = .42, x = f.t / T, m = LIE(a); let th = x < 1 ? m * (.12 * x + .88 * x ** 2.6) : m - .20 * abs(sin((f.t - T) * 13)) * exp(-(f.t - T) * 6.5); const k = 1 - exp(-f.t * 4), r = f.t > T ? f.roll * (1 - exp(-(f.t - T) * 2.1)) : 0; return { th, dir: f.dir + r, x: a.hx + cos(f.dir) * f.push * k, z: a.hz + sin(f.dir) * f.push * k, y: x < 1 ? .10 * sin(PI * x) * f.push * 4 * .35 : 0, spin: r * 1.5 }; }
    const u = a.up; if (u) { const x = clamp(u.t / .55), e = 1 - E.io(x); return { th: u.from * e + .05 * sin(u.t * 26) * exp(-max(0, u.t - .5) * 9) * (u.t > .5 ? 1 : 0), dir: u.f.dir, x: mix(a.hx, a.hx + cos(u.f.dir) * u.f.push, e), z: mix(a.hz, a.hz + sin(u.f.dir) * u.f.push, e), y: .25 * sin(PI * x), spin: 0 }; }
    return { th: 0, dir: 0, x: a.hx, z: a.hz, y: S.shake * .16 * abs(sin(S.t * 31 + a.seed * 9)), spin: 0 };
  }
  function place(a) { // 3 rows of 4: turning, then moving
    const p = pose(a), c = cos(p.th), s = sin(p.th), ax = cos(p.dir), az = sin(p.dir), yw = a.yaw + p.spin, cy = cos(yw), sy = sin(yw), r = a.r * (p.th > .001 ? 1 : 0);
    const R = [[ax * ax * c + az * az, ax * s, ax * az * (c - 1)], [-ax * s, c, -az * s], [ax * az * (c - 1), az * s, az * az * c + ax * ax]], Q = R.map(w => [w[0] * cy - w[2] * sy, w[1], w[0] * sy + w[2] * cy]), o = [p.x + ax * r, p.y, p.z + az * r], v = [-ax * r, 0, -az * r];
    const m = []; for (let i = 0; i < 3; i++) m.push(Q[i][0], Q[i][1], Q[i][2], o[i] + R[i][0] * v[0] + R[i][2] * v[2]); const t = clamp(p.th / 1.3), q = [p.x + ax * r * t, p.z + az * r * t];
    return { m, foot: [q[0], q[1], q[0] + ax * a.h * s, q[1] + az * a.h * s], r: [a.r * mix(.92, .55, t), mix(a.r * .92, .12, t), .78 - p.y] };
  }

  // ------------------------------------------------------------------ the acts
  const DIRX = () => [sin(S.sun.az), -cos(S.sun.az)];       // where the shadows point
  function thrown(a, sx = 1) { // a shadow is hit: it flies, and its piece goes over
    const f = a.f; if (a.fall || !f.on) return; f.away = 1; to(f, { x: f.x + 1.9 * sx, y: 1.35 }, .42, 'out'); to(f, { turn: -5.2 * sx }, .85, 'li'); to(f, { y: .1 }, .42, 'in', .42); to(f, { on: 0 }, .22, 'in', .62); topple(a, sx > 0 ? -.35 : PI + .35, .32); snd('hit', .8, a.hx);
  }
  const home = (a, d = .3) => { const f = a.f; f.on = 0; Object.assign(f, { x: a.hx, z: a.hz, y: 0, turn: 0, away: 0, s: a.size, rear: 0, run: 0, drag: 0, flip: a.black ? -1 : 1, lance: 1.28, pitch: 0, air: 0, open: 0 }); to(f, { on: 1 }, d, 'back'); };
  function toDragon(d = 1.1) { const f = M.Q.f; f.away = 1; f.fan = 0; to(f, { drag: 1 }, d, 'io'); to(f, { open: 1 }, d * .9, 'back', d * .35); snd('grow', .8, 3); }
  const D = () => M.Q.f, wing = (n = 1) => { for (let i = 0; i < n; i++) snd('wing', .6, D().x, { wait: i * .42 }); };
  const SCORE = [
    [0, () => { const f = M.N.f; f.away = 1; to(f, { x: 1.2, z: 2.6 }, 2.5, 'out'); }], [.1, () => { for (const a of [M.q1, M.q2, M.q3]) to(a.f, { shiver: 1, duck: .5 }, .2); }], [1.0, () => to(S.sun, { el: .47 }, 3, 'io')],
    [.5, () => thrown(M.q1)], [1.0, () => thrown(M.q2)], [1.6, () => thrown(M.q3)], [2.05, () => { const f = M.N.f; to(f, { run: 0 }, .5); to(f, { lance: 1.0 }, .5); }],
    [2.6, () => { to(M.Q.f, { fan: 0 }, .12); snd('snap', .6, 3); }], [3.0, () => { to(M.Q.f, { lean: .16 }, .3); }], [3.35, () => toDragon(1.1)], [3.75, () => { to(D(), { x: 1.9, z: -3.6, y: 1.0, air: 1 }, 1.0); to(D(), { beat: 1 }, .4); wing(5); }],
    [4.55, () => { to(D(), { jaw: 1, hx: 1.8, hy: 2.0, ha: -.35 }, .16); snd('roar', 1, 2); to(M.N.f, { rear: .75 }, .25); S.shake = .5; }], [4.6, () => { for (const a of L) if (!a.fall && a.k !== 'N' && a.k !== 'Q' && a.k !== 'k') to(a.f, { duck: .7, shiver: 1, fear: 1, shake: .6 }, .2); to(M.K.f, { panic: 1 }, .2); }], [5.25, () => { to(D(), { jaw: .15 }, .2); }],
    [5.2, () => { const f = M.N.f; to(f, { rear: 0 }, .22, 'in'); to(f, { lance: 1.0 }, .2); }], [5.4, () => { const f = M.N.f; f.flip = -1; to(f, { run: 1, lean: .1 }, .2); to(f, { x: -2.6, z: 2.3 }, 2.0, 'io'); }],
    [5.5, () => { to(D(), { x: -.6, y: 1.0 }, 1.15, 'io'); wing(3); }], [6.0, () => { thrown(M.B, -1); }], [6.42, () => { thrown(M.R, -1); }], [6.62, () => { to(D(), { x: -.3, z: 1.8, y: .35, pitch: -.12, hx: 1.75, hy: 1.35, ha: -.6 }, .75, 'in'); to(D(), { jaw: .9 }, .3); }],
    [7.32, () => { const f = M.N.f; snd('roar', .7, -2); snd('hit', .9, -2); to(D(), { jaw: 0 }, .08); to(f, { y: 2.2, x: f.x - 1.5 }, .5, 'out'); to(f, { turn: 5.5, run: .6 }, .9, 'li'); to(f, { on: 0 }, .3, 'in', .55); topple(M.N, PI - .5, .3); S.shake = .7; }], [7.42, () => topple(M.p, PI + .3, .3)], [7.4, () => { M.p.f.away = 1; to(M.p.f, { on: 0 }, .15); }],
    [7.55, () => { to(D(), { x: .5, z: 3.9, y: 0, pitch: 0 }, .95, 'io'); to(D(), { air: 0, beat: 0 }, .8, 'io', .25); to(D(), { open: .92, hx: 1.6, hy: 2.1, ha: -.3 }, .7); }], [8.45, () => { S.shake = .8; snd('thud', .9, 1); }], [7.9, () => { to(M.K.f, { flag: 1 }, .3); }],
    [8.75, () => { to(D(), { hx: 1.95, hy: .62, ha: -.10, open: .75 }, .8, 'io'); to(D(), { jaw: .35 }, .4, 'io', .5); }], [8.6, () => { to(M.hero.f, { duck: 1, shiver: 1.6, tip: .15 }, .3); }], [9.45, () => { to(D(), { jaw: .12 }, .3); snd('sniff', .5, 0); }],
    [9.75, () => { to(M.hero.f, { duck: 0, shiver: 0, tip: 0 }, .5, 'back'); }], [9.95, () => { to(S.sun, { el: .262, az: .40, warm: 1 }, 2.1, 'io'); to(M.hero.f, { s: 7.0 }, 2.1, 'io'); snd('rise', .9, 0); }],
    [10.7, () => { to(D(), { hx: 1.35, hy: 2.7, ha: .45, open: .45 }, 1.1, 'io'); to(D(), { jaw: .5 }, .5, 'io', .8); }], [12.05, () => { to(M.hero.f, { lean: .30, nod: 1 }, .55, 'io'); to(M.hero.f, { hand: 1, finger: 1, px: .50, py: .30, fa: 1.3 }, .5, 'io'); to(D(), { x: 1.3, open: .3, hx: 1.15, hy: 3.05, ha: .35, jaw: .15 }, .6, 'io'); }],
    [12.72, () => { to(M.hero.f, { fa: 0, px: .58 }, .07, 'out'); snd('flick', 1, 1); snd('hit', .8, 2); }], [12.77, () => { S.shake = 1; to(D(), { x: 2.7, z: -.6, y: 2.5, s: .95 }, .55, 'out'); to(D(), { turn: 9.4, jaw: 1, open: .9 }, 1.1, 'li'); to(D(), { x: 1.6, z: -1.5, y: 0, s: .16 }, .55, 'in', .55); to(D(), { on: 0 }, .15, 'in', 1.05); topple(M.k, -.2, .3); }], [13.0, () => { if (!M.r.fall) { M.r.f.away = 1; to(M.r.f, { on: 0 }, .1); topple(M.r, -.6, .3); } }], [13.72, () => topple(M.Q, .5, .3)],
    [13.1, () => { to(M.hero.f, { lean: 0, nod: 0, hand: 0, finger: 0 }, .45, 'io'); to(M.K.f, { flag: 0, panic: .9 }, .3); to(M.hero.f, { tip: -.35 }, .3, 'io', .45); }], [13.85, () => { to(S.sun, { on: 0 }, .75, 'io'); }],
    [14.62, () => { TW = TW.filter(w => w.o === S.sun); for (const a of L) { const f = a.fall; if (f) raise(a); const u = a.up; reset(a); a.up = u; a.f.on = a.k === 'N' ? 1 : 0; } S.sun.el = HOME.el - .10; S.sun.az = HOME.az; S.sun.warm = 0; for (let i = 0; i < 6; i++) snd('clack', .4, (i % 3 - 1) * 3, { wait: .30 + i * .075, gap: 0 }); }],
    [14.95, () => { to(S.sun, { on: 1 }, .85, 'io'); to(S.sun, { el: HOME.el }, 1.0, 'out'); for (const a of L) if (a.k !== 'N') to(a.f, { on: 1 }, .4, 'back', .1 + random() * .3); }], [14.95, () => { const f = M.N.f; to(f, { rear: 1, neigh: 1 }, .35, 'out'); snd('neigh', .7, -2); }], [15.42, () => { const f = M.N.f; to(f, { rear: 0, neigh: 0 }, .26, 'in'); to(f, { lance: .02 }, .4); to(f, { run: 1 }, .3, 'io', .12); f.away = 1; to(f, { x: -2.05 }, .42, 'in', .16); }],
  ].sort((a, b) => a[0] - b[0]); let next = 0;
  function begin(at = 0) { TW = []; for (const a of L) reset(a); Object.assign(S.sun, { az: HOME.az, el: HOME.el, warm: 0, on: 1 }); Object.assign(M.N.f, { x: -2.05, away: 1, run: 1, lance: .02, ph: M.N.seed }); S.T = at; next = 0; while (next < SCORE.length && SCORE[next][0] < at) next++; S.mode = 'show'; }
  // free play: everybody stands up again and goes back to their own piece
  function free() { if (S.mode === 'free') return; S.mode = 'free'; TW = []; to(S.sun, { az: HOME.az, el: HOME.el, warm: 0, on: 1 }, .6); for (const a of L) { if (a.fall) raise(a); const u = a.up, f = { ...a.f }; reset(a); a.up = u; if (f.away || !f.on || u) home(a, .5); else { const g = a.f; for (const k of ['duck', 'shiver', 'panic', 'fear', 'rear', 'lean']) { g[k] = f[k]; to(g, { [k]: 0 }, .5); } if (a.k === 'hero') { g.s = f.s; to(g, { s: a.size }, .5); } } } }
  function act(a) { // somebody taps a piece
    const f = a.f, busy = a.until > S.t; if (a.fall) { raise(a); home(a, .5); snd('clack', .6, a.x, { wait: .45 }); return; } if (busy) return;
    if (a.k === 'N') return ride(3.2, 2.2, true);
    if (a.k === 'Q') { a.until = S.t + 7; toDragon(1); to(f, { x: 1.2, z: -4.3, y: .85, air: 1, beat: 1 }, 1, 'io', .4); wing(8); to(f, { jaw: 1 }, .15, 'io', 1.5); to(f, { jaw: 0 }, .3, 'io', 2.3); later(1.5, () => { snd('roar', 1, 1); S.shake = .5; fright(); }); to(f, { x: -.9 }, 1.5, 'io', 2.4); later(3.9, () => { f.flip = 1; }); to(f, { x: 1.5, z: -1.5, y: 0 }, 1.8, 'io', 3.9); to(f, { drag: 0, open: 0, air: 0, beat: 0 }, .8, 'io', 5.6); later(6.5, () => home(a, .3)); return; }
    if (a.who === 'boy') { a.until = S.t + 4.4; to(f, { s: 4.6 }, .9, 'back'); to(S.sun, { el: .33, warm: .6 }, .9); later(1.2, () => { to(f, { lean: .3, nod: 1, hand: 1, finger: 1, fa: 1.2 }, .4); }); later(1.8, () => { to(f, { fa: 0 }, .07); snd('flick', 1, a.hx); S.shake = .8; const o = near(a.hx + (a.black ? -2 : 2.4), a.hz - 1, a); if (o) knock(o, a.black ? -1 : 1); }); later(2.6, () => { to(f, { s: a.size, lean: 0, nod: 0, hand: 0, finger: 0 }, .8); to(S.sun, { el: HOME.el, warm: 0 }, 1); }); snd('rise', .7, a.hx); return; }
    if (a.who === 'king') { a.until = S.t + 3; to(f, { panic: 1, flag: 1 }, .2); f.away = 1; const x = a.hx; to(f, { x: x + (a.black ? -1.6 : 1.6), walk: 1, ph: f.ph + 4 }, 1.1, 'io'); later(1.2, () => { f.flip *= -1; to(f, { x, ph: f.ph + 4 }, 1.1, 'io'); }); later(2.4, () => { f.flip *= -1; f.away = 0; to(f, { walk: 0, panic: 0, flag: 0 }, .4); }); for (let i = 0; i < 8; i++) snd('step', .35, x, { wait: i * .28 }); return; }
    if (a.who === 'bishop') { a.until = S.t + 3; f.away = 1; to(f, { x: a.hx + 2, z: a.hz + 2 }, .9, 'io'); to(f, { lean: .22 }, .2); to(f, { lean: 0 }, .3, 'io', .8); to(f, { x: a.hx, z: a.hz }, .9, 'io', 1.6); later(2.6, () => { f.away = 0; }); snd('slide', .5, a.hx); snd('slide', .5, a.hx, { wait: 1.6 }); return; }
    if (a.who === 'tower') { a.until = S.t + 2.4; f.away = 1; const d = a.black ? 3 : 3; to(f, { x: a.hx + d, shake: 1 }, .7, 'io'); later(.72, () => { S.shake = .7; snd('thud', .7, a.hx + d); }); to(f, { x: a.hx }, .8, 'io', 1.2); to(f, { shake: 0 }, .3, 'io', 2); later(2.2, () => { f.away = 0; }); snd('slide', .5, a.hx); }
  }
  const LT = []; const later = (d, fn) => LT.push([S.t + d, fn]);
  const fright = () => { for (const a of L) if (a.k !== 'Q' && !a.fall) { to(a.f, { duck: .7, shiver: 1, fear: 1, panic: 1 }, .15); to(a.f, { duck: 0, shiver: 0, fear: 0, panic: 0 }, .6, 'io', 1.6); } };
  const near = (x, z, not) => { let b = null, d = 1.7; for (const a of L) if (a !== not && !a.fall) { const e = hypot(a.hx - x, a.hz - z); if (e < d) { d = e; b = a; } } return b; };
  const knock = (o, s) => { if (o.k === 'Q' && o.f.drag > .1) return; thrown(o, s); o.back = S.t + 4.5; };
  function ride(x, z, back) { const a = M.N, f = a.f; if (a.fall) { raise(a); home(a, .4); } a.until = S.t + 4; f.away = 1; const dx = x - f.x, d = hypot(dx, z - f.z), T = clamp(d / 2.9, .5, 2.2); f.flip = dx < 0 ? -1 : 1; to(f, { rear: 0, run: 1, lance: .03 }, .25); to(f, { x, z }, T, 'io', .12); a.ride = S.t + T; later(T + .05, () => { if (S.t < a.ride) return; to(f, { run: 0, lance: 1.1 }, .3); to(f, { rear: 1, neigh: 1 }, .35, 'io', .1); to(f, { rear: 0, neigh: 0 }, .35, 'in', 1); snd('neigh', .6, x); if (back) later(1.7, () => { if (S.mode === 'free' && S.t > a.ride + 1.5) { f.flip = a.hx < f.x ? -1 : 1; to(f, { run: 1 }, .2); to(f, { x: a.hx, z: a.hz }, 1.5, 'io'); later(1.5, () => { to(f, { run: 0 }, .2); f.flip = 1; f.away = 0; }); } }); }); }

  // ------------------------------------------------------------------ one step in time
  let gal = 0;
  function tick(dt) {
    S.t += dt; S.rest += dt; if (S.mode === 'show' && (S.auto || film)) { S.T += dt; while (next < SCORE.length && S.T >= SCORE[next][0] - 1e-6) SCORE[next++][1](); if (S.T >= LEN - 1e-6 && next >= SCORE.length) { S.T -= LEN; next = 0; S.shows++; } }
    for (let i = LT.length; i--;) if (S.t >= LT[i][0]) { const f = LT.splice(i, 1)[0][1]; if (S.mode === 'free') f(); }
    const N = M.N.f, ox = N.x, oz = N.z; tweens(dt); const sp = hypot(N.x - ox, N.z - oz) / max(dt, 1e-4); if (N.run > .05) { const p0 = N.ph; N.ph += dt * max(.8 * N.run, sp / 2.35); for (const u of [.0, .12, .5, .62]) if (Math.floor(N.ph + u) !== Math.floor(p0 + u) && N.y < .3 && N.on > .5) snd('hoof', .42, N.x, { gap: .03 }); }
    if (S.mode === 'free' && N.run > .6 && sp > .8) for (const a of L) if (a !== M.N && !a.fall && a.f.on > .8 && hypot(a.hx - N.x - N.flip * 1.5, a.hz - N.z) < .75) knock(a, N.flip);
    const q = D(); if (q.beat > .01) { q.flap += dt * 1.9 * (.5 + .5 * q.beat); }
    for (const a of L) { if (a.fall) { const f = a.fall; f.t += dt; if (!f.hit && f.t > .42) { f.hit = 1; snd('fall', .8, a.hx); } if (a.back && S.t > a.back && S.mode === 'free') { a.back = 0; raise(a); home(a, .5); snd('clack', .5, a.hx, { wait: .45 }); } } if (a.up) { a.up.t += dt; if (a.up.t > 1.1) a.up = null; } }
    S.shake *= exp(-dt * 7); if (S.shake < .004) S.shake = 0;
    for (const i of [0, 1]) S.drag[i] += (S.dragTo[i] - S.drag[i]) * (1 - exp(-dt * 9)); if (!P.down && S.rest > 3.5) for (const i of [0, 1]) S.dragTo[i] *= exp(-dt * 1.1);
    // a cat goes along the window sill, once in every evening
const c = S.mode === 'show' ? S.T : 0, q0 = c - 12.76; cat.on = c > 10.1 && c < 14.6 && !S.nocat ? 1 : 0; cat.flip = q0 > 0 ? 1 : -1; cat.walk = q0 > .3 || c < 11.4 ? 1 : 0; cat.x = q0 < 0 ? 5.6 - 1.9 * E.out(clamp((c - 10.1) / 1.3)) : 3.7 + max(0, q0 - .15) * 2.6; cat.ph = c * (q0 > 0 ? 3.4 : 1.7); cat.y = q0 > 0 && q0 < .42 ? sin(q0 / .42 * PI) * .75 : 0;
    if (P.down && !P.moved && S.t - P.t > .55 && !P.held) { P.held = 1; free(); S.dragTo = [0, 0]; to(M.hero.f, { s: 7.0 }, 1.9, 'io'); to(S.sun, { el: .262, az: .40, warm: 1 }, 1.9, 'io'); snd('rise', .8, 0); later(1.2, () => { if (P.held) fright(); }); }
    S.idle += dt; if (!film && S.auto && S.mode === 'free' && S.idle > 8) { S.idle = 0; begin(calm.matches ? 0 : 0); S.shows = max(0, S.shows - 1); }
  }

  // ------------------------------------------------------------------ the camera
  const KEY = [[0, [-.8, 7.2, 8.0, .05, .1, -.35]], [1.2, [-.5, 7.1, 8.1, .3, .1, -.4]], [2.7, [.0, 6.7, 8.5, .75, .25, -.8]], [4.5, [-.9, 5.4, 10.6, .6, 1.5, -2.0]], [6.4, [-1.0, 5.2, 10.8, -.1, 1.5, -2.0]], [8.3, [-1.9, 6.0, 9.2, -.3, .4, -.7]], [9.8, [-2.5, 5.9, 8.8, -.6, .3, -.6]], [12.0, [-1.6, 5.2, 11.6, .5, 1.9, -2.2]], [13.6, [-1.5, 5.3, 11.6, .5, 1.8, -2.1]], [LEN, null]]; KEY[KEY.length - 1][1] = KEY[0][1];
  function camera(t) {
    t = ((t % LEN) + LEN) % LEN; let i = 0; while (i < KEY.length - 2 && t >= KEY[i + 1][0]) i++; const n = KEY.length - 1, g = j => { j = ((j % n) + n) % n; const a = KEY[(j + n - 1) % n], b = KEY[j + 1], ta = j ? a[0] : a[0] - LEN; return KEY[j][1].map((_, k) => (b[1][k] - a[1][k]) / (b[0] - ta) * .8); }, [t0, p] = KEY[i], [t1, r] = KEY[i + 1], d = t1 - t0, x = (t - t0) / d, a = g(i), b = g(i + 1), x2 = x * x, x3 = x2 * x;
    return p.map((v, k) => (2 * x3 - 3 * x2 + 1) * v + (x3 - 2 * x2 + x) * d * a[k] + (3 * x2 - 2 * x3) * r[k] + (x3 - x2) * d * b[k]);
  }
  const FREE = [-1.2, 6.6, 10.4, .1, .9, -1.1]; let blend = 0, asp = 1.6;
  function view(dt) {
    blend += ((S.mode === 'free' ? 1 : 0) - blend) * (dt ? 1 - exp(-dt * 2.2) : 1); const c = camera(S.T), b = E.io(clamp(blend)), q = c.map((v, k) => mix(v, FREE[k], b)); let eye = q.slice(0, 3), at = q.slice(3); let fov = .70;
    if (asp < 1.5) { const k = clamp((1.5 - asp) / .95); fov = mix(.70, .92, k); const need = 1.16 * mix(1, 1.0, k), have = tan(fov / 2) * asp / (tan(.35) * 1.5), z = max(1, need / 1.16 / have * mix(1, .80, k)); at = [mix(at[0], at[0] * .55 + .2, k), at[1] + 1.25 * k, at[2]]; eye = eye.map((v, i) => at[i] + (v - at[i]) * z); eye[1] += 1.6 * k; }
    const s = S.shake * .02; eye[0] += sin(S.t * 47) * s; eye[1] += sin(S.t * 53) * s; S.cam = { eye, at, fov };
  }

  // ------------------------------------------------------------------ shadows and light into the pictures
  function folk() {
    const F = Folk, t = S.t; F.begin();
    for (const a of L) {
      const f = a.f, on = clamp(f.on, 0, 1.15); if (on < .02) continue; const s = f.s * on, w = a.who;
      if (w === 'queen') { if (f.drag < .98) { F.stand(f.x, f.z, f.y, s * (1 - f.drag * .75), f.flip, 0, 0, 0, 1); if (f.drag < .5) F.queen({ t: t + a.seed, fan: f.fan, lean: f.lean }); } if (f.drag > .05) { F.stand(f.x, f.z, f.y, s * mix(.22, 1.0, f.drag), f.flip, f.turn, 0, 1.4); F.dragon({ t, open: f.open, flap: f.flap, air: f.air, jaw: f.jaw, head: [f.hx, f.hy + .04 * sin(t * 1.7)], ha: f.ha, pitch: f.pitch }); } continue; }
      F.stand(f.x, f.z, f.y, s, f.flip, f.turn, 0, w === 'rider' ? .9 : .5); const o = { t: t + a.seed, ...f };
      if (w === 'boy') F.boy({ ...o, hand: f.hand > .02 ? [mix(.15, f.px, f.hand), mix(.05, f.py, f.hand)] : null, finger: f.finger > .4, empty: f.hand > .02 || f.s > 2.2, bend: -1, walk: f.walk || (S.mode === 'show' && S.T < 1.6 && a.black ? .8 : 0), ph: t * 1.6, spear: f.duck * .25 });
      else F[w](o);
    }
    if (cat.on) { const { az, el } = light(); F.stand(cat.x, -4.7, (5.38 - sin(el) * (sin(az) * cat.x + cos(az) * 4.7)) / cos(el) + cat.y, 1.5, cat.flip); F.cat({ t, walk: cat.walk, ph: cat.ph }); } // it walks on the shadow of the sash bar
    F.end();
  }
  function light() { const s = S.sun, w = s.warm, o = s.on, el = clamp(s.el - S.drag[1], .20, .95), az = clamp(s.az + S.drag[0], -.9, 1.15), low = clamp((.45 - el) / .19), k = max(w, low * .8);
    return { az, el, c: [mix(3.5, 4.1, k) * mix(.0, 1, o), mix(2.55, 1.85, k) * mix(.0, 1, o ** 1.15), mix(1.42, .62, k) * mix(.0, 1, o ** 1.3)], sky: [mix(.060, .046, k) * mix(.62, 1, o), mix(.082, .054, k) * mix(.72, 1, o), mix(.150, .125, k) * mix(1.0, 1, o)] }; }
  let R; function draw() { folk(); view(0.0001); R.draw({ sun: light(), cam: S.cam, t: S.t, leaf: 1, dust: S.dust, men: L.map(a => ({ kind: a.kind, black: a.black, seed: a.seed, real: a.fall || a.up ? 1 : a.f.away ? 0 : clamp(1 - a.f.on * 1.6), ...place(a) })) }); }

  // ------------------------------------------------------------------ finger, mouse, keys
  const P = { down: 0, moved: 0, held: 0, t: 0, x: 0, y: 0, a: [0, 0] };
  function ground(px, py) { const c = S.cam, r = canvas.getBoundingClientRect(), nx = (px - r.left) / r.width * 2 - 1, ny = 1 - (py - r.top) / r.height * 2, z = [0, 1, 2].map(i => c.at[i] - c.eye[i]), l = hypot(...z), f = z.map(v => v / l), x = [-f[2], 0, f[0]], k = hypot(...x); x[0] /= k; x[2] /= k; const y = [x[1] * f[2] - x[2] * f[1], x[2] * f[0] - x[0] * f[2], x[0] * f[1] - x[1] * f[0]], h = tan(c.fov / 2), d = [0, 1, 2].map(i => f[i] + x[i] * nx * h * asp + y[i] * ny * h); return { e: c.eye, d }; }
  function pick(px, py) { const { e, d } = ground(px, py); let b = null, bd = .42; for (const a of L) for (const u of [.25, .55, .85]) { const p = [a.hx - e[0], a.h * u - e[1], a.hz - e[2]], dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / dd, q = hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t); if (q < bd) { bd = q; b = a; } } if (b) return { a: b }; const t = -e[1] / d[1]; if (d[1] < 0 && t > 0) { const x = e[0] + d[0] * t, z = e[2] + d[2] * t; if (abs(x) < 6 && z > -6.5 && z < 6) return { x: clamp(x, -4.2, 4.2), z: clamp(z, -3.8, 4) }; } return { wall: 1 }; }
  function tap(px, py) { S.idle = 0; free(); const k = pick(px, py); if (k.a) act(k.a); else if (k.wall) act(M.Q); else ride(k.x, k.z, true); gone(); live.wake(); }
  const gone = () => { hint.classList.add('gone'); };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; Object.assign(P, { down: 1, moved: 0, held: 0, t: S.t, x: e.clientX, y: e.clientY, a: [...S.dragTo], id: e.pointerId }); try { canvas.setPointerCapture(e.pointerId); } catch (q) { } S.idle = 0; live.wake(); });
  canvas.addEventListener('pointermove', e => { if (!P.down || e.pointerId !== P.id) return; const dx = e.clientX - P.x, dy = e.clientY - P.y; if (!P.moved && hypot(dx, dy) > 9 && !P.held) P.moved = 1; if (P.moved) { const w = min(innerWidth, 900); S.dragTo = [clamp(P.a[0] + dx / w * 1.5, -1.35, .62), clamp(P.a[1] + dy / w * 1.0, -.42, .26)]; S.rest = 0; S.idle = 0; gone(); live.wake(); } });
  const up = e => { if (!P.down || (e.pointerId !== undefined && e.pointerId !== P.id)) return; P.down = 0; S.idle = 0; if (P.held) { P.held = 0; to(M.hero.f, { s: M.hero.size }, .9, 'io'); to(S.sun, { ...HOME, warm: 0 }, 1.1, 'io'); gone(); } else if (!P.moved && e.type === 'pointerup') tap(e.clientX, e.clientY); live.wake(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let turn = 0; const TURN = ['Q', 'N', 'hero', 'B', 'K', 'R', 'k', 'q2'];
  canvas.addEventListener('keydown', e => { const k = e.key, ar = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, -.07], ArrowDown: [0, .07] }[k]; if (ar) { S.dragTo = [clamp(S.dragTo[0] + ar[0], -1.35, .62), clamp(S.dragTo[1] + ar[1], -.42, .26)]; S.rest = 0; } else if (k === ' ') { free(); act(M[TURN[turn++ % TURN.length]]); } else if (k === 'Enter') { begin(0); S.shows = 0; } else return; e.preventDefault(); S.idle = 0; gone(); live.wake(); });

  // ------------------------------------------------------------------ on stage
  const moving = () => TW.length || LT.length || S.shake || P.down || L.some(a => a.up || (a.fall && a.fall.t < 3)) || abs(S.drag[0] - S.dragTo[0]) + abs(S.drag[1] - S.dragTo[1]) + abs(S.dragTo[0]) * .1 > .002 || (S.mode === 'free' && M.N.f.run > .02);
  function frame(dt) {
    tick(dt); view(dt); draw(); if (!S.ready) { S.ready = true; body.classList.add('on'); }
    if (film || hand) return true; if (calm.matches) return !!moving() || S.idle < .5;
    if (S.mode === 'show' && S.shows >= 2) { if (window.Sound) Sound.music(false); begin(0); S.shows = 0; draw(); S.asleep = 1; return false; } return true;
  }
  try { R = window.Room(canvas); } catch (e) { console.error(e); R = null; }
  if (!R) { body.classList.add('still'); return; }
  const phone = min(screen.width, screen.height) < 600; R.shadowSize(film ? 2048 : phone ? 1536 : 2048);
  begin(0); if (calm.matches) S.auto = 0;
  const live = Live({ canvas, maxDpr: 2, maxPixels: window.FILM || 2.3e6, resize(w, h) { asp = w / h; }, frame, lost() { body.classList.remove('on'); body.classList.add('still'); } });
  const wake = () => { if (S.asleep) { S.asleep = 0; if (window.Sound) Sound.music(true); } live.wake(); }; addEventListener('pointermove', () => { if (S.asleep) wake(); }, { passive: true }); addEventListener('pointerdown', () => { if (S.asleep) wake(); }, { passive: true });
  hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Tap a chess piece. Drag the sun.' : 'Click a chess piece. Drag the sun.'; setTimeout(gone, 9000);
  window.Shade = { S, M, L, P, tick, draw, view, begin, free, act, ride, tap, topple, live, wake, R, get ready() { return S.ready; } };
})();
