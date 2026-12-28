/* main.js - the evening: one dancer, then eleven, a breath, smoke, and trick candles. */
(() => {
  'use strict';
  const { K, POSE, blend, build, mix, cl, ss, add, sub } = Ballet, TAU = Math.PI * 2, $ = q => document.querySelector(q), canvas = $('#stage'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, hand = /[?&]hand/.test(location.search);
  const G = Scene(canvas); if (!G) { document.body.classList.add('still'); return; }
  const C = Cake.C, N = Cake.N, SC = .56, S0 = .66, tip = i => [C[i].tipx, C[i].tip - .035, C[i].z], play = (...a) => window.Sound && Sound.play(...a);
  const S = { t: 0, mode: 'solo', mt: 0, wind: 0, side: 1, gust: 0, auto: !hand, idle: 0, rounds: 0, giant: 0, hold: 0, moon: 0, ex: 1.5, wantAz: 0, az: 0, say: 0, seed: 1 };
  let rs = 9; const rnd = () => (rs = rs * 16807 % 2147483647) / 2147483647;
  const D = Array.from({ length: N + 1 }, (_, i) => ({ i, O: tip(i), v: [0, 0, 0], drift: [0, 0, 0], s: i ? SC : S0, fire: i ? 0 : 1, smoke: 0, seed: i * .377 + .1, ember: i ? 0 : 1, act: null, at: 0, tb: .3, P: POSE.up.slice(), Q: POSE.up.slice(), P0: POSE.up.slice(), b: null, flare: 0, lift: -.09, turn: 0, ly: 0, lv: 0, vy: 0, cool: 1.5, on: !i, delay: 0, y0: 0, inj: 1, air: [0, 0, 0], ot: [0, 0] }));
  const A = D[0];
  // ---------- steps: each fills Q for the time t since it began
  const q1 = POSE.up.slice(), keys = (Q, t, L) => { let i = 0; while (i < L.length - 2 && t >= L[i + 1][0]) i++; const a = L[i], b = L[i + 1], k = ss(a[0], b[0] - (b[3] || 0), t); blend(Q, POSE[a[1]], POSE[b[1]], k); Q[K.yaw] = mix(a[2], b[2], b[4] ? 1 - (1 - cl((t - a[0]) / (b[0] - a[0]))) ** b[4] : k); };
  const SOLO = [[0, 'passeUp', 0], [2.1, 'passeUp', 3 * TAU, 0, 1.7], [2.75, 'arab', 3 * TAU + 1.35], [4.3, 'arab', 3 * TAU + 1.75], [5.1, 'sideUp', 4 * TAU + .1], [6.0, 'sideUp', 4 * TAU - .15], [6.6, 'attitude', 4 * TAU + .5], [8.4, 'attitude', 6 * TAU + .9, 0, 1.3], [9.2, 'open', 6 * TAU + .1], [10.0, 'passeUp', 7 * TAU]];
  const CORPS = [[0, 'round', 0], [.7, 'up', 0], [1.4, 'side', .05], [2.1, 'sideUp', 0], [2.8, 'round', 0], [3.1, 'passe', .3], [4.5, 'passeUp', 2 * TAU, 0, 1.6], [5.1, 'arab', 2 * TAU + 1.3], [6.0, 'arab', 2 * TAU + 1.5], [6.7, 'round', 2 * TAU]];
  const BIG = [[0, 'crouch', 0], [.55, 'open', 0], [.95, 'passe', TAU, 0, 1], [1.25, 'side', 1.25 * TAU, 0, 1], [1.65, 'passe', 2 * TAU, 0, 1], [1.95, 'side', 2.25 * TAU, 0, 1], [2.35, 'passe', 3 * TAU, 0, 1], [2.9, 'arab', 3 * TAU + 1.35], [3.9, 'arab', 3 * TAU + 1.6], [4.6, 'sideUp', 4 * TAU], [5.6, 'open', 4 * TAU], [6.2, 'passeUp', 5 * TAU]];
  const ACT = {
    solo: (d, t, Q) => { keys(Q, t % 10, SOLO); },
    corps: (d, t, Q) => { keys(Q, Math.max(0, t) % 6.7, CORPS); },
    born: (d, t, Q) => { blend(Q, POSE.crouch, POSE.up, ss(0, .4, t)); Q[K.yaw] = S.az; if (t > .55) go(d, 'wave', .3); },
    wave: (d, t, Q) => { blend(Q, POSE.up, POSE.open, .5 - .5 * Math.cos(t * 2.6 + d.i)); Q[K.yaw] = S.az + .3 * Math.sin(t * 1.3 + d.i); },
    big: (d, t, Q) => { if (t < 6.2) keys(Q, t, BIG); else { Q.set(POSE.passeUp); Q[K.yaw] = 5 * TAU + (t - 6.2) * 9; } Q[K.yaw] += S.pull || 0; },
    whirl: (d, t, Q) => { Q.set(POSE.passeUp); Q[K.yaw] = d.y0 + t * 9.5; },
    leap: (d, t, Q) => { const u = t / d.dur, k = ss(0, .3, u) * (1 - ss(.72, 1, u)); blend(Q, u < .5 ? POSE.stand : POSE.up, POSE.jete, k); Q[K.yaw] = d.head; const p = d.from, z = d.to; d.O = [0, 1, 2].map(i => mix(p[i], z[i], ss(-.12, 1.12, u))); d.O[1] += d.high * 4 * u * (1 - u); if (u >= 1) { d.O = z.slice(); const f = d.then; d.then = null; d.act = 'wave'; f && f(); } },
    // the breath: lean, grab the wick, stream from it
    hang: (d, t, Q) => {
      const w = S.side, f = [G.cam.R[0] * w, G.cam.R[2] * w], a = ss(0, .28, t), g = ss(.26, .46, t), c = ss(.46, .78, t), y = Math.atan2(f[0], f[1]);
      blend(q1, POSE.open, POSE.grab, g); blend(Q, q1, POSE.cling, c); const tl = a * .55 * (1 - ss(.3, .5, t)) - c * (1.42 + .10 * Math.sin(t * 9 + d.i * 2)); Q[K.tx] = f[0] * tl; Q[K.tz] = f[1] * tl; Q[K.yaw] = y + Math.PI + (1 - g) * .8 + c * .5 * Math.sin(t * 3.1 + d.i);
      const fl = c * .16; Q[K.tR + 2] += fl * Math.sin(t * 21 + d.i); Q[K.tL + 2] += fl * Math.sin(t * 21 + 2.4 + d.i); Q[K.tL + 1] += c * .08 * Math.sin(t * 17 + d.i); Q[K.sp] += c * .22 * Math.sin(t * 13 + d.i * 3);
    },
    lean: (d, t, Q) => { const w = cl(S.wind / 2.6, -1, 1), f = [G.cam.R[0] * w, G.cam.R[2] * w]; blend(Q, POSE.open, POSE.attitude, .3 + .2 * Math.sin(t * 3 + d.i)); Q[K.yaw] = S.az + w * .5; Q[K.tx] = f[0] * .6; Q[K.tz] = f[1] * .6; if (Math.abs(S.wind) < .25 && t > .5) back(d); },
    drift: (d, t, Q) => { blend(Q, POSE.drift, POSE.attitude, .5 - .5 * Math.cos(t * 1.1 + d.i)); Q[K.yaw] = d.y0 + t * (1.6 + .2 * (d.i % 3)); d.O[1] += d.dt * .20 * ss(0, .7, t); },
    cross: (d, t, Q) => { const b = Math.max(0, Math.sin(t * 15 + (d.i % 2) * .6)) ** .7; blend(Q, POSE.cross, POSE.stamp, t < 1.7 ? b * ss(.2, .3, t) : 0); Q[K.yaw] = S.az + .15 * Math.sin(d.i * 2.1); Q[K.hy] = .55 * Math.sin(t * 7.5) * ss(.1, .4, t) * (1 - ss(1.3, 1.7, t)); }
  };
  function go(d, act, tb = .3, at = 0) { d.P0.set(d.P); d.act = act; d.at = at; d.tb = tb; ACT[act](d, Math.max(0, at), d.Q); const y = d.Q[K.yaw]; d.P0[K.yaw] = y + Math.atan2(Math.sin(d.P0[K.yaw] - y), Math.cos(d.P0[K.yaw] - y)); }
  const back = d => { if (S.mode === 'corps') go(d, 'corps', .5, (S.mt - d.delay) % 6.7); else go(d, d.i ? 'wave' : 'solo', .5); };
  function leap(d, to, dur, high, then) { const f = d.O.slice(), t = to; d.from = f; d.to = t; d.dur = dur; d.high = high; d.then = then; d.head = Math.atan2(t[0] - f[0], t[2] - f[2]); go(d, 'leap', .09); play('leap', .5, { pan: pan(d) }); }
  const pan = d => cl(G.project(d.O)[0] * 2 - 1, -1, 1) * .7;
  function light(i) { const d = D[i]; if (!i || d.on) return; Object.assign(d, { on: true, fire: 0, smoke: 0, O: tip(i), s: SC, ember: 1, grow: 0 }); d.P.set(POSE.crouch); go(d, 'born', .05); play('lit', .5, { pan: pan(d), rate: 1 }); }
  const mode = (m, t = 0) => { S.mode = m; S.mt = t; S.k = 0; S.beat = -1; if (window.Clip) (Clip.log = Clip.log || []).push([+S.t.toFixed(3), m]); }, lit = () => D.filter(d => d.i && d.on).length;
  // ---------- the evening
  function next() { let b = 0, bd = 9; for (let i = 1; i <= N; i++) if (!D[i].on) { const e = Math.hypot(C[i].x - A.O[0], C[i].z - A.O[2]); if (e < bd - .001) { bd = e; b = i; } } return b; }
  function hop(i) {                                               // she jumps to candle i and leaves somebody there
    if (A.act === 'leap') { S.want = i; return; } S.idle = 0; if (S.mode === 'solo') mode('light');
    const h = i ? C[i] : C[0], a = A.at0 === undefined ? 0 : A.at0, e = Math.hypot(h.x - A.O[0], h.z - A.O[2]), near = e < .7, to = tip(i); to[1] += i ? .02 : 0; A.at0 = i;
    leap(A, to, near ? S.fast || .34 : S.film ? .45 : .55, near ? .10 : .15, () => { if (i) light(i); const w = S.want; S.want = undefined; if (w !== undefined) return hop(w); if (S.mode === 'light' && !S.stay) { const n = next(); if (n) hop(n); else if (i) hop(0); else dance(); } else go(A, 'solo', .3, .2); });
  }
  const hush = d => window.Sound && Sound.hush && Sound.hush(d), tune = (k, v) => { if (!S.film) play(k, v); };
  function dance() { mode('corps'); tune('waltz', .8); D.forEach(d => { if (d.on) { d.delay = d.i ? .055 * d.i : 0; go(d, 'corps', .4, -d.delay); } }); }
  function blow(side = 1) { if (S.mode === 'blow' || S.mode === 'smoke' || S.mode === 'giant' || S.mode === 'gather') return; S.side = side; mode('blow'); S.idle = 0; play('breath', .8); hush(.25); if (A.act === 'leap') A.O = tip(0), A.at0 = 0; if (A.at0) { A.at0 = 0; A.O = tip(0); }
    D.forEach(d => { if (!d.on) return; const x = G.project(d.O)[0] * side; d.off = 1.25 + .35 * (x - (side > 0 ? 0 : -1)) + .35 * rnd(); d.lag = .10 * (x + (side < 0 ? 1 : 0)) + .06 * rnd(); }); S.last = Math.max(...D.filter(d => d.on).map(d => d.off)); }
  function out(d) { d.fire = 0; d.dead = .22; d.on = false; d.was = true; d.smoke = 1; d.y0 = d.P[K.yaw]; d.O = tip(d.i); go(d, 'drift', .5); play('out', .35, { pan: pan(d) }); }
  function pop(d) { Object.assign(d, { on: true, was: false, fire: 1.35, smoke: 0, O: tip(d.i), ember: 1, pop: 0, dead: 0 }); d.P.set(POSE.up); go(d, 'cross', .22); play('pop', .6, { pan: pan(d) }); }
  function gather() { hush(.1); hint.classList.add('gone'); mode('gather'); S.idle = 0; D.forEach(d => { if (d.i && d.on) { d.wait = .035 * d.i; } }); A.at0 = 0; if (A.act !== 'leap') A.O = tip(0); else { A.O = tip(0); } A.y0 = A.P[K.yaw]; go(A, 'whirl', .3); }
  function big() { mode('giant'); tune('finale', .9); go(A, 'big', .25); S.pull = 0; play('big', .8); }
  function shrink() { if (S.mt < 5) hush(.3); mode('shrink'); A.y0 = A.P[K.yaw]; go(A, 'whirl', .3); }
  function direct(dt) {
    const t = S.mt += dt, au = S.auto && !S.down; S.idle += dt;
    if (S.mode === 'solo') { if (au && t > (S.rounds ? 7 : 5.2)) { S.stay = 0; hop(next()); } }
    else if (S.mode === 'light') { if (au && S.stay && S.idle > 5) { S.stay = 0; hop(next() || 0); } if (S.stay && !next() && A.act !== 'leap') hop(0), S.stay = 0; }
    else if (S.mode === 'corps') { const b = Math.floor(t / .7); if (au && t > 8.45) blow(1); }
    else if (S.mode === 'blow') { for (const d of D) { if (d.on && d.act !== 'hang' && t > d.lag) go(d, 'hang', .16); if (d.on && t > d.off) out(d); } if (t > S.last + .1) mode('smoke'); }
    else if (S.mode === 'smoke') { if (t > (S.film ? 1.15 : 2.3)) { mode('pop'); S.q = D.filter(d => d.was).map(d => d.i).sort((a, b) => (a * 7 % 10) - (b * 7 % 10)); S.pn = 0; } }
    else if (S.mode === 'pop') { while (S.q.length && t > S.pn) { pop(D[S.q.shift()]); S.pn += S.pn < .3 ? .28 : .075; } if (!S.q.length && t > S.pn + (S.film ? 1.2 : 1.9)) { if (lit() > 3) gather(); else { mode(lit() ? 'light' : 'solo'); S.stay = 1; D.forEach(d => d.on && back(d)); } } }
    else if (S.mode === 'gather') { let left = 0; for (const d of D) if (d.i && d.on) { left++; if (d.wait >= 0 && t > d.wait) { d.wait = -1; const e = tip(0); e[1] += .35; leap(d, e, .48, .30, () => { d.on = false; d.fire = 0; d.ember = .5; S.fed = 1; }); } } if (!left && t > .15) big(); }
    else if (S.mode === 'giant') { S.pull = (S.pull || 0) + S.wind * dt * 1.4; if (!S.down && t > (S.film ? 3.0 : 6.4)) shrink(); }
    else if (S.mode === 'shrink') { if (t > 1.0) { S.rounds++; mode('solo'); go(A, 'solo', .3, 0); } }
  }
  // ---------- every picture
  const Lr = new Float32Array(4 * N + 4), ember = new Float32Array(N + 1), E = { L: Lr, ember, amb: [0, 0, 0], t: 0, ex: 1, glow: 0 }, cam = { y: .97, w: 1.25, h: .92, el: .1, az: 0, k: 0 };
  const VIEW = { solo: [.99, 1.15, .74, .10], light: [.46, 2.9, 1.72, .32], corps: [.48, 2.9, 1.62, .32], blow: [.46, 3.1, 1.6, .27], smoke: [.56, 3.1, 2.0, .24], pop: [.50, 2.9, 1.6, .27], gather: [.8, 3.4, 2.6, .20], giant: [2.06, 3.7, 4.95, .10], shrink: [.99, 1.15, .74, .10] };
  let W = 1, H = 1;
  function camera(dt) {
    const v = VIEW[S.mode], slow = S.mode === 'light' ? 2.4 : S.mode === 'giant' || S.mode === 'gather' ? 3.2 : S.mode === 'shrink' ? 1 + 6 * ss(.25, .7, S.mt) : 2.2, k = S.cut ? 1 : 1 - Math.exp(-dt * slow); S.cut = 0; cam.y = mix(cam.y, v[0], k); cam.w = mix(cam.w, v[1] * (W / H < .8 ? (v[1] < 2 ? .76 : .88) : 1), k); cam.h = mix(cam.h, v[2], k); cam.el = mix(cam.el, v[3], k); cam.az += (S.wantAz + .10 * Math.sin(S.t * .21) - cam.az) * (1 - Math.exp(-dt * 2)); S.az = cam.az;
    const asp = W / H, fv = asp < 1 ? .62 : .50, th = Math.tan(fv / 2), dist = Math.max(cam.h / (2 * th), cam.w / (2 * th * asp)) + .55, ce = Math.cos(cam.el), y = cam.y + (asp < 1 && S.mode !== 'giant' ? .0 : 0);
    G.look([Math.sin(cam.az) * ce * dist, y + Math.sin(cam.el) * dist, Math.cos(cam.az) * ce * dist], [0, y, 0], fv, asp, 0, asp < 1 ? .06 : 0);
  }
  function step(dt) {
    S.t += dt; S.wind *= Math.exp(-dt * 2.4); if (Math.abs(S.wind) < .01) S.wind = 0; direct(dt); camera(dt);
    const bw = S.mode === 'blow' ? ss(0, .5, S.mt) * 4.2 * S.side : S.wind, R = G.cam.R; let total = 0;
    for (const d of D) {
      d.dt = dt; if (!d.on && !d.was) { d.fire = d.dead = 0; d.ember *= Math.exp(-dt * 1.6); d.smoke = 0; }
      const o = d.O.slice(); if (d.on || d.was) {
        d.at += dt; if (d.on && S.mode !== 'blow' && Math.abs(S.wind) > .5 && !['leap', 'lean', 'hang', 'big', 'whirl', 'born'].includes(d.act)) go(d, 'lean', .25);
        ACT[d.act](d, d.at, d.Q); blend(d.P, d.P0, d.Q, d.tb > 0 ? ss(0, d.tb, d.at) : 1);
      }
      if (d.on) { d.fire += ((d.grow !== undefined && d.at < .3 && d.act === 'born' ? ss(0, .3, d.at) : 1) - d.fire) * (1 - Math.exp(-dt * 9)); d.ember = 1; }
      if (d.was) { d.smoke = 1 - ss(.9, 2.1, d.at); d.ember = Math.max(.0, d.ember - dt * .45) + (S.mode === 'pop' ? dt * 2 : 0); }
      if (!d.i) { const g = S.mode === 'giant' ? 1 : 0, w = g ? ss(0, .75, S.mt) : 0, sh = S.mode === 'shrink' ? 1 - ss(0, .95, S.mt) : 0; d.s = mix(S0, 3.55, Math.max(w ** .8 * (1 + .10 * Math.sin(w * Math.PI)), sh)); } else if (d.pop !== undefined && d.act === 'cross') d.s = SC * (1 + .22 * Math.exp(-d.at * 7) * Math.cos(d.at * 22)); else d.s = SC;
      d.v = [0, 1, 2].map(i => (d.O[i] - o[i]) / dt / d.s); if (Math.hypot(...d.v) > 14) d.v = [0, 0, 0];
      const jitter = .15 * Math.sin(S.t * 3 + d.i * 2); d.drift = [(bw + jitter) * R[0] - d.v[0], -d.v[1] * .8, (bw + jitter) * R[2] - d.v[2]]; d.cool = d.i ? 2.7 : S.mode === 'giant' || S.mode === 'shrink' ? 1.55 : 2.1;
      d.cool += 2.6 * cl(Math.abs(bw) / 4); for (let i = 0; i < 3; i++) d.air[i] = d.on || d.was ? d.air[i] + d.drift[i] * dt : 0;
      const tv = Math.hypot(d.P[K.tx] - d.ot[0], d.P[K.tz] - d.ot[1]) / dt; d.ot = [d.P[K.tx], d.P[K.tz]]; d.inj = d.was ? .40 + .60 * ss(.15, .5, d.at) : 1 - .55 * ss(3, 11, tv);
      if (d.on || d.was || !d.b) d.b = build(d.P); const vy = (d.P[K.yaw] - d.ly) / dt; d.ly = d.P[K.yaw]; d.vy += (cl(Math.abs(vy) / 9, 0, 1.3) - d.vy) * (1 - Math.exp(-dt * 6)); d.flare = d.vy; d.wide = d.i ? 0 : .62 * ss(S0, 3.4, d.s); const lt = -.075 + .07 * d.vy - cl(d.v[1] * .05, -.12, .16) + .012 * Math.sin(S.t * 5 + d.i); d.lv += ((lt - d.lift) * 160 - d.lv * 13) * dt; d.lift += d.lv * dt; d.turn = d.P[K.yaw] * .35;
      const f = d.fire * (.92 + .10 * Math.sin(S.t * 13 + d.i * 5) * Math.sin(S.t * 7.3 + d.i)), c = add(d.O, d.b.chest, d.s), I = f * (d.i ? .115 : .15) * (d.s / S0) ** 1.95; Lr.set([c[0], Math.max(c[1], .25), c[2], I], d.i * 4); ember[d.i] = d.ember; total += f * (d.i ? 1 : (d.s / S0) ** 1.6);
    }
    const dark = 1 - cl(total / .8); S.moon = mix(S.moon, dark, 1 - Math.exp(-dt * 3)); E.t = S.t; E.glow = mix(E.glow, total, 1 - Math.exp(-dt * 7)); const m = .010 + .085 * S.moon; E.amb = [m * .42, m * .62, m * 1.15];
    S.ex = mix(S.ex, dark > .5 ? 1.5 : 1.55 / (1 + .046 * Math.min(total, 14)), 1 - Math.exp(-dt * 3.5)); E.ex = S.ex; G.step(E, D, dt);
  }
  const draw = () => G.draw(E, D);
  // ---------- hand, breath, keys
  let px = 0, py = 0, sx = 0, sy = 0, pt = 0, moved = false; const hint = $('#hint'); let told = 0;
  const tell = s => { hint.textContent = s; hint.classList.remove('gone'); clearTimeout(tell.t); tell.t = setTimeout(() => hint.classList.add('gone'), 5200); };
  const user = () => { S.idle = 0; S.rounds = 0; S.fast = 0; live.wake(); };
  function pick(x, y) { let b = -1, bd = Math.max(44, Math.min(W, H) * .09); for (let i = 0; i <= N; i++) { const p = G.project(add(tip(i), [0, .15, 0])), e = Math.hypot((p[0] * W - x), (p[1] * H - y) * .55); if (e < bd) { bd = e; b = i; } } return b; }
  canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); px = sx = e.clientX; py = sy = e.clientY; pt = performance.now(); moved = false; S.down = 1; S.held = 0; user(); });
  canvas.addEventListener('pointermove', e => { if (!S.down || !e.isPrimary) return; const dx = e.clientX - px; px = e.clientX; py = e.clientY; if (Math.hypot(px - sx, py - sy) > 9) moved = true; if (moved) { puff(dx / Math.min(W, 700) * 9); } live.wake(); });
  const up = e => { if (!S.down) return; S.down = 0; if (!moved && performance.now() - pt < 420) tap(sx, sy); user(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { S.down = 0; });
  function puff(f) { S.wind = cl(S.wind + f, -4, 4); if (Math.abs(S.wind) > 2.7 && ['solo', 'light', 'corps', 'pop'].includes(S.mode) && D.some(d => d.on) && !(S.mode === 'pop' && S.q.length)) { blow(Math.sign(S.wind)); S.wind = 0; } }
  function tap(x, y) { if (S.mode === 'giant') return S.mt > 1 && shrink(); if (S.mode === 'solo' || S.mode === 'light') { const i = pick(x, y); S.stay = 1; if (i >= 0 && i !== (A.at0 || 0)) hop(i); else { S.stay = 0; const n = next(); hop(n || 0); } } else if (S.mode === 'corps') { const i = pick(x, y); if (i >= 0) { const d = D[i]; go(d, 'wave', .2, 0); play('leap', .4, { pan: pan(d) }); setTimeout(() => { if (d.on && S.mode === 'corps') back(d); }, 1400); } } else if (S.mode === 'smoke') S.mt = 9; }
  canvas.addEventListener('keydown', e => { const k = e.key; if (![' ', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(k)) return; e.preventDefault(); if (e.repeat) return; user(); if (k === ' ') { if (S.mode === 'corps') gather(); else tap(-999, -999); } else if (k === 'Enter' || k === 'ArrowUp') { if (['solo', 'light', 'corps'].includes(S.mode)) gather(); } else puff(k === 'ArrowLeft' ? -3 : 3); });
  // a real breath, only if somebody asks for it: nothing is kept or sent, the page only measures how loud the rush is
  const mic = $('#mic'); let ear = null; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) mic.hidden = true;
  mic.addEventListener('click', async () => {
    if (ear) { ear.s.getTracks().forEach(t => t.stop()); ear.c.close(); ear = null; mic.setAttribute('aria-pressed', false); return; }
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), c = new (window.AudioContext || window.webkitAudioContext)(), a = c.createAnalyser(); a.fftSize = 1024; a.smoothingTimeConstant = .4; c.createMediaStreamSource(s).connect(a); ear = { s, c, a, b: new Uint8Array(a.frequencyBinCount), base: 60, n: 0 }; mic.setAttribute('aria-pressed', true); tell('Now blow on your screen'); user(); } catch (e) { tell('No microphone. Swipe to blow'); }
  });
  function listen() { if (!ear) return; ear.a.getByteFrequencyData(ear.b); let v = 0; for (let i = 1; i < 14; i++) v += ear.b[i]; v /= 13; S.breath = v; if (v > ear.base + 70) ear.n++; else { ear.n = 0; ear.base = mix(ear.base, v, .01); } if (ear.n > 5) { S.idle = 0; puff(.45); } }
  // ---------- running
  let acc = 0, first = 0;
  const live = Live({
    canvas, maxDpr: 2, maxPixels: window.FILM || 1.5e6, resize(w, h, d) { W = w; H = h; G.size(canvas.width, canvas.height); },
    frame(dt) {
      if (!Demo.ready) { if (!G.make()) return true; if (!first) S.cut = 1; if (first++ < 8) { for (let i = 0; i < 3; i++) step(1 / 60); return true; } draw(); Demo.ready = true; document.body.classList.add('on'); if (calm) return false; setTimeout(() => tell('Tap a candle'), 1200); return true; }
      listen(); if (S.down && !moved && !S.held && performance.now() - pt > 480) { S.held = 1; if (['solo', 'light', 'corps'].includes(S.mode)) gather(); }
      acc = Math.min(acc + dt, 1 / 18); let n = 0; while (acc > 1 / 120 && n < 2) { step(1 / 60); acc -= 1 / 60; n++; } draw();
      if (S.mode === 'corps' && told < 1 && S.mt > 1.5) { told = 1; tell(ear ? 'Make a wish, and blow' : 'Swipe to blow them out'); } if (S.mode === 'pop' && told < 2 && S.mt > .8) { told = 2; tell('Trick candles'); }
      if (calm) return S.idle < 9 && S.mode !== 'solo' || S.idle < 1.5;
      return !(S.rounds >= 2 && S.mode === 'solo' && S.mt > 2.9 && S.idle > 20 && !ear);
    }, busy: () => S.mode === 'shrink' && S.mt < .1, lost: () => document.body.classList.add('still')
  });
  window.Demo = { S, D, A, G, E, live, step, draw, hop, dance, blow, gather, big, shrink, light, go, mode, pop, tip, cam, puff, K, POSE, ready: false, tick: step };
  if (matchMedia('(hover:hover)').matches) canvas.addEventListener('pointermove', e => { if (!S.down) { S.wantAz = (e.clientX / W - .5) * .5; } });
  go(A, 'solo', 0); live.wake();
})();
