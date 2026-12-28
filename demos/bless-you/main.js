/* main.js - who does what when. One elephant with a cold, two animals with something to lose, and a sun that hangs too low. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), canvas = $('#stage'), hint = $('#hint'), { sin, cos, PI, abs, exp, max, min, hypot, atan2, acos, sqrt, pow } = Math, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, hand = /[?&]hand/.test(location.search);
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, bump = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));
  const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], len: a => hypot(a[0], a[1], a[2]), nor: a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
  const small = min(innerWidth, innerHeight) < 600 && !window.FILM, H = Scene(canvas, small); if (!H) { document.body.classList.add('still'); return; }
  const w = n => PI * 2 * n / 16;            // every slow swing goes round a whole number of times in 16 seconds
  const S = { t: 0, day: 1, glow: [0, 1, 0, 0], flash: 0, via: [], tip: [0, 1, 0], tipD: [1, 0, 0, 1], puff: [0, 0, 0, 0], wag: 0, coats: [[0, 0], [1, 0], [0, 1]], eyes: [], blush: [0, 0], fly: 0, sunD: [0, 0, -1], sunR: .056, sunAt: 0, stream: [0, 0, 0], sunCoat: [0, 0], blast: [0, 0, 9, 0], suck: [0, 0, 0, 0], puffAt: [0, 0, 0, -1], puffDir: [1, 0, 0, 0], blob: new Float32Array(12), w: 1, h: 1, cam: null, film: 0 };
  // where everybody stands: x, z, turned by; wide and narrow windows
  const PLACE = { wide: [[-2.65, -.35, -.30], [1.02, 1.15, -.34], [3.35, -1.35, PI + .42]], tall: [[-1.75, -.7, -.48], [.62, 2.1, -.42], [1.95, -1.8, PI + .55]] };
  const Q = () => ss(.62, 1.45, S.w / S.h), place = a => PLACE.tall[a].map((v, i) => mix(v, PLACE.wide[a][i], Q()));

  // ---- bones: every bone is a 3 x 4 table that carries a point from rest into the world
  const mm = (a, b) => { const o = new Array(12); for (let i = 0; i < 3; i++) { const r = i * 4, x = a[r], y = a[r + 1], z = a[r + 2]; for (let j = 0; j < 4; j++) o[r + j] = x * b[j] + y * b[4 + j] + z * b[8 + j] + (j === 3 ? a[r + 3] : 0); } return o; }, mp = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11]], md = (m, p) => [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[4] * p[0] + m[5] * p[1] + m[6] * p[2], m[8] * p[0] + m[9] * p[1] + m[10] * p[2]];
  const about = (p, yaw = 0, pit = 0, rol = 0, off = [0, 0, 0]) => { const a = cos(yaw), b = sin(yaw), c = cos(pit), d = sin(pit), e = cos(rol), f = sin(rol), m = [a * c, -a * d * e + b * f, a * d * f + b * e, 0, d, c * e, -c * f, 0, -b * c, b * d * e + a * f, -b * d * f + a * e, 0], q = md(m, p); m[3] = p[0] + off[0] - q[0]; m[7] = p[1] + off[1] - q[1]; m[11] = p[2] + off[2] - q[2]; return m; };
  const put = (a, i, m) => H.data.set(m, (a * H.DW + i * 3) * 4), rz = (from, to, t, z) => { const c = cos(t), s = sin(t); return [c, -s, 0, to[0] - c * from[0] + s * from[1], s, c, 0, to[1] - s * from[0] - c * from[1], 0, 0, 1, z]; };
  // feet stay where they are, whatever the body does
  const LEGS = { zebra: [[8, 9, 1, .035], [10, 11, 1, .035], [12, 13, 0, .035], [14, 15, 0, .035]], giraffe: [[8, 9, 1, .04], [10, 11, 1, .04], [12, 13, 0, .04], [15, 16, 0, .04]], elephant: [[8, 9, 1, .1], [10, 11, 1, .1], [12, 13, 0, .1], [14, 15, 0, .1]] }, FOOT = { zebra: [.46, .46, -.535, -.535], giraffe: [.50, .50, -.535, -.535], elephant: [.60, .60, -.94, -.94] };
  function pose(name, a, W, R, lift) {
    const G = H.A[name], B = G.bones, L = [], n = G.trunk ? G.trunk.first : B.length, legs = LEGS[name], isLeg = {}; legs.forEach(l => { isLeg[l[0]] = isLeg[l[1]] = 1; });
    const get = i => { if (L[i]) return L[i]; const b = B[i], r = R[b[0]] || [], m = about(b[2], r[0], r[1], r[2], r[3]); return L[i] = b[1] < 0 ? m : mm(get(b[1]), m); };
    for (let i = 0; i < n; i++) if (!isLeg[i]) get(i);
    legs.forEach((l, k) => {
      const h0 = B[l[0]][2], k0 = B[l[1]][2], f0 = [FOOT[name][k], l[3], h0[2]], P = L[l[2]], h = mp(P, h0), up = lift ? lift[k] : [0, 0], f = [f0[0] + up[0], f0[1] + up[1]], l1 = hypot(k0[0] - h0[0], k0[1] - h0[1]), l2 = hypot(f0[0] - k0[0], f0[1] - k0[1]), dx = f[0] - h[0], dy = f[1] - h[1], d = min(hypot(dx, dy), (l1 + l2) * .9995), sg = Math.sign((k0[0] - h0[0]) * (f0[1] - h0[1]) - (k0[1] - h0[1]) * (f0[0] - h0[0])) || 1, th = atan2(dy, dx), al = acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * -sg, kn = [h[0] + l1 * cos(th - al * 1), h[1] + l1 * sin(th - al * 1)];
      // (the knee keeps bending to the side it bends to at rest)
      const t1 = atan2(kn[1] - h[1], kn[0] - h[0]) - atan2(k0[1] - h0[1], k0[0] - h0[0]), t2 = atan2(f[1] - kn[1], f[0] - kn[0]) - atan2(f0[1] - k0[1], f0[0] - k0[0]); L[l[0]] = rz(h0, h, t1, h[2] - h0[2]); L[l[1]] = rz(k0, kn, t2, (h[2] - h0[2]) * .5);
    });
    for (let i = 0; i < n; i++) put(a, i, L[i] = mm(W, L[i])); return L;
  }
  const world = (x, z, yaw, y = 0) => { const c = cos(yaw), s = sin(yaw); return [c, 0, s, x, 0, 1, 0, y, -s, 0, c, z]; };

  // ---- the coats: 0 stripes, 1 patches. Each is somewhere: on somebody (0 elephant, 1 zebra, 2 giraffe), in the belly, in the air, or on the sun
  const names = ['elephant', 'zebra', 'giraffe'], own = [1, 2], where = [1, 2], fl = [];
  const E = { ph: 'idle', pt: 0, belly: [], sun: 0, sunT: 0, aim: null, tt: [0, .8, 1], td: [0, -1, 0], tv: [0, 0, 0], head: [0, 0], hv: [0, 0], puff: 0, ear: 0, ev: 0, lid: 1, low: 1, rear: 0, look: [6, 1.6, 3], bulge: 0, last: [0, 0], who: -1 }, Z = [0, 1, 2].map(() => ({ hop: 9, shock: 0, shake: 9, blush: 0, look: [0, 2, 6], lk: [0, 2, 6], neck: [0, 0], lean: 0, lv: 0, bare: 0 }));
  const piv = (a, p) => { const o = a * H.DW * 4 + p.b * 12, D = H.data, c = p.c; return [D[o] * c[0] + D[o + 1] * c[1] + D[o + 2] * c[2] + D[o + 3], D[o + 4] * c[0] + D[o + 5] * c[1] + D[o + 6] * c[2] + D[o + 7], D[o + 8] * c[0] + D[o + 9] * c[1] + D[o + 10] * c[2] + D[o + 11]]; };
  const row = (a, c) => (3 + a * 2 + c) * H.DW * 4;
  function fly(a, c, out, slow = 1, tip = null, gone = false) { const pc = H.A[names[a]].coats[c].pieces, T = tip || S.tip, d = pc.map(p => V.len(V.sub(piv(a, p), T))), lo = min(...d), hi = max(...d); S.via[a * 2 + c] = tip; fl.push({ a, c, out, tip, gone, t: 0, slow, pc, seed: pc.map(() => Math.random()), wait: d.map(v => out ? (tip ? slow : 0) + .02 + .26 * Math.random() + (v - lo) * .035 : (v - lo) / (hi - lo + .01) * .80 * slow + .05 * Math.random()), len: d.map(v => out ? .72 + .09 * v + .25 * Math.random() : (.50 + .10 * v) * slow) }); S.coats[a][c] = 2; }
  function flights(dt) {
    S.fly = 0; for (let q = fl.length; q--;) {
      const f = fl[q]; f.t += dt; let live = 0; const o = row(f.a, f.c), D = H.data; f.pc.forEach((p, i) => { let k = clamp((f.t - f.wait[i]) / f.len[i]); if (k < 1) live = 1; if (f.out) k = 1 - k; const c = piv(f.a, p), j = o + i * 8; D[j] = c[0]; D[j + 1] = c[1]; D[j + 2] = c[2]; D[j + 3] = k; D[j + 4] = f.out ? 1 : 0; D[j + 5] = f.seed[i]; D[j + 6] = p.r; D[j + 7] = 0; });
      S.fly = 1; if (live) continue; fl.splice(q, 1); if (f.out) { S.coats[f.a][f.c] = 1; where[f.c] = f.a; Z[f.a].shake = 0; Sound.play('land', .5); } else if (f.gone) S.coats[f.a][f.c] = 0; else { S.coats[f.a][f.c] = 0; E.belly.push(f.c); E.last[f.c] = f.a; where[f.c] = 'belly'; if (!where.includes(f.a)) Z[f.a].bare = 0; }
      for (let i = 0; i < f.pc.length; i++) D[o + i * 8 + 3] = 0;
    }
  }
  const busy = () => fl.some(f => !f.out && !f.gone) || E.sun === 1, heart = a => a === 'sun' ? sunAt() : piv(a, { b: a === 0 ? 0 : 1, c: [[-.5, 1.9, .9], [.0, 1.05, .33], [.2, 2.0, .36]][a] });
  const sunAt = () => { const c = cam(); return V.add(c.eye, V.mul(S.sunD, 22)); };
  // what he can be told to do
  function inhale(a) {
    if (E.ph === 'ah' || E.ph === 'choo' || busy()) return false;
    if (a === 'sun') { if (E.sun) return false; E.sun = 1; E.sunT = 0; E.ph = 'in'; E.pt = 0; E.who = 'sun'; Sound.play('sun', .9); return true; }
    const c = [0, 1].filter(i => S.coats[a][i] === 1); if (!c.length) return false; E.ph = 'in'; E.pt = 0; E.who = a; E.start = c; Z[a].shock = 1; Z[a].hop = -.22; Sound.play('in', .8); return true;
  }
  function sneeze(to = -1, home = false) { if (E.ph === 'ah' || E.ph === 'choo' || busy()) return false; E.ph = 'ah'; E.pt = 0; E.to = to; E.home = home; Sound.play('ah', .7); return true; }
  function choo() {
    const T = S.tip, d = S.tipD; S.blast = [T[0], T[2], 0, 1.7]; S.puffAt = [...T, 0]; S.puffDir = [d[0], d[1], d[2], 0]; Sound.play('choo', 1); S.jolt = 1; const free = [0, 1, 2], plan = E.plan; E.plan = null; let k = 0; if (E.home) for (let a = 0; a < 3; a++) for (const c of [0, 1]) if (S.coats[a][c] === 1 && own[c] !== a) { where[c] = 'air'; const m = [mix(place(1)[0], place(2)[0], .5) - .3 + c * .7, 3.0 + c * .5, 1.0 - c * .6]; fly(a, c, false, .55, m, true); fly(own[c], c, true, .32, m); }
    for (const c of E.belly) { let a; if (E.home) a = own[c]; else if (plan) a = plan[c]; else if (E.to === 'sun' && k === 0) { S.sunCoat = [.001, c]; where[c] = 'sun'; k++; continue; } else if (E.to >= 0 && k === 0) a = E.to; else { const o = free.filter(i => i !== E.last[c] && i !== own[c] && !S.coats[i][c] && i !== E.to), o2 = free.filter(i => i !== E.last[c]); a = (o.length ? o : o2)[Math.random() * (o.length || o2.length) | 0]; } fly(a, c, true); where[c] = 'air'; k++; free.splice(free.indexOf(a), free.length > 1 && free.includes(a) ? 1 : 0); }
    E.belly = []; if (E.sun === 2) { if (S.sunCoat[0]) { const c = S.sunCoat[1], a = E.home ? own[c] : [1, 2, 0][Math.random() * 3 | 0]; S.sunCoat = [0, 0]; fly(a, c, true); where[c] = 'air'; } E.sun = 3; E.sunT = 0; } for (const z of [1, 2]) { Z[z].lv += 3.2; Z[z].shock = 1; }
  }
  // ---- one step of time
  const spring = (o, p, v, to, k, c, dt) => { o[v] += ((to - o[p]) * k - o[v] * c) * dt; o[p] += o[v] * dt; }, J = [0, 0, 0];
  function tick(dt) {
    S.t += dt; S.dt = dt; const t = S.t; let ph = E.ph; E.pt += dt; let pt = E.pt; const full = E.belly.length + (E.sun === 2 ? 2 : 0); S.blast[2] += dt; if (S.puffAt[3] >= 0) S.puffAt[3] += dt;
    if (ph === 'in' && E.start && pt > .20) { E.start.forEach(c => fly(E.who, c, false, E.slow || 1)); E.start = null; }
    if (ph === 'in' && !E.start && !busy() && pt > .3) { E.ph = 'idle'; E.pt = 0; E.who = -1; Sound.play('gulp', .7); }
    if (ph === 'ah' && pt > (E.long || 1.15)) { E.ph = 'choo'; E.pt = 0; } if (ph === 'choo' && !E.done && pt > .07) { E.done = 1; choo(); } if (ph === 'choo' && pt > 1.0) { E.ph = 'idle'; E.pt = 0; E.done = 0; }
    ph = E.ph; pt = E.pt;
    // the sun: pulled out of the sky, swallowed, blown back
    if (E.sun) { E.sunT += dt; const u = E.sunT; if (E.sun === 1) { const k = ss(.25, 1.65, u); S.sunR = .056 * sqrt(max(0, 1 - k)); S.stream = [.034 * bump(u, .15, .5, 1.8, 2.1), ss(1.2, 2.0, u) * 1.1 - .25, ss(.1, .75, u) * 1.15]; S.day = 1 - ss(.8, 1.95, u); E.glowT = ss(1.3, 2.4, u); if (u > 2.1) { E.sun = 2; E.sunT = 0; S.stream = [0, 0, 0]; } } else if (E.sun === 2) { S.sunR = 0; S.day = 0; E.glowT = 1; } else { const k = ss(0, .85, u); S.sunAt = 1 - k; S.sunR = .056 * mix(.35, 1, k) * (1 + .22 * sin(PI * clamp((u - .8) / .5)) * (1 - ss(.8, 1.4, u))); S.day = ss(.02, .55, u); E.glowT = 1 - ss(0, .12, u); if (u > 1.5) { E.sun = 0; S.sunAt = 0; S.sunR = .056; S.day = 1; E.glowT = 0; } } } else E.glowT = 0;
    if (S.sunCoat[0]) S.sunCoat[0] = min(1, S.sunCoat[0] + dt * 1.6);
    // --- the elephant
    const [ex, ez, ey] = place(0), breath = sin(t * w(4)), ah = ph === 'ah' ? pt / (E.long || 1.15) : 0, st = ah ? ss(.0, .22, ah) * .38 + ss(.34, .52, ah) * .32 + ss(.62, .80, ah) * .30 : 0, ch = ph === 'choo' ? (1 - ss(.25, 1.0, pt)) : 0;
    const swallow = ph === 'in' ? 1 : 0; E.puff += ((full * .34 + swallow * .25 + st * 1.0) * (ph === 'choo' ? -.1 : 1) - E.puff) * (1 - exp(-dt * (ph === 'choo' ? 22 : 5))); E.bulge = swallow && !E.start ? 1 : 0;
    const G = E.who === 'sun' || ph === 'in' && E.who === 'sun' ? sunAt() : null, base = mp(E.M || world(ex, ez, ey), [1.78, 2.05, 0]); let aim = null, dir = null;
    if (ph === 'in') { const g = G || heart(E.who), to = V.nor(V.sub(g, base)), far = V.len(V.sub(g, base)), R = min(max(far - .62, .7), G ? 1.95 : 2.35); aim = V.add(base, V.mul(to, R)); if (!G) aim = V.add(aim, [.05 * sin(t * w(40)), .07 * sin(t * w(32)), 0]); dir = to; }
    else if (ph === 'ah') { const f = md(E.M, [1, 0, 0]); aim = V.add(base, V.add(V.mul(f, .62 - .12 * st), [0, .30 + 1.0 * st + .05 * sin(t * w(96)) * st, 0])); dir = V.nor(V.add(V.mul(f, -.75), [0, .5, 0])); }
    else if (ph === 'choo') { const g = E.to === 'sun' || E.sun >= 2 ? V.add(base, [2.0, 1.75, .6]) : E.to > 0 ? heart(E.to) : V.add(base, [3, .35, 1.0]); const to = V.nor(V.sub(g, base)); aim = V.add(base, V.mul(to, 2.15 - .5 * ss(.3, .9, pt))); dir = to; }
    else if (E.aim) { const to = V.nor(V.sub(E.aim, base)), far = V.len(V.sub(E.aim, base)); aim = V.add(base, V.mul(to, clamp(far - .4, .8, 2.2))); dir = to; }
    else { const sw = sin(t * w(3)), f = md(E.M || world(ex, ez, ey), [1, 0, 0]), sd = md(E.M || world(ex, ez, ey), [0, 0, 1]); aim = V.add(base, V.add(V.add(V.mul(f, .62 + .10 * sw), V.mul(sd, .22 * sin(t * w(2) + 1))), [0, -1.42 + .05 * sin(t * w(5)), 0])); dir = V.nor(V.add(V.mul(f, .85 + .3 * sw), [0, -.35, 0])); }
    const kk = ph === 'choo' ? 900 : ph === 'in' ? 95 : ph === 'ah' ? 110 : 45, cc = ph === 'choo' ? 46 : 2 * sqrt(kk) * .82; for (let i = 0; i < 3; i++) { E.tv[i] += ((aim[i] - E.tt[i]) * kk - E.tv[i] * cc) * dt; E.tt[i] += E.tv[i] * dt; } E.td = V.nor(V.mix(E.td, dir, 1 - exp(-dt * (ph === 'choo' ? 30 : 8))));
    const up = clamp((E.tt[1] - base[1]) * .16, -.12, .26), hp = up + .32 * st - .30 * ch + .015 * breath, hy = clamp((atan2(-(E.tt[2] - base[2]), E.tt[0] - base[0]) - ey) * .28, -.35, .35);
    E.hv[0] += ((hp - E.head[0]) * (ch ? 420 : 60) - E.hv[0] * (ch ? 26 : 13)) * dt; E.head[0] += E.hv[0] * dt; E.head[1] += (hy - E.head[1]) * (1 - exp(-dt * 5));
    spring(E, 'ear', 'ev', ph === 'ah' ? -.55 * st : ph === 'choo' && pt < .35 ? 1.0 : .10 + .10 * sin(t * w(6)) + .16 * pow(max(0, sin(t * w(2) + .6)), 8) * sin(t * w(24)), ch ? 300 : 90, ch ? 16 : 11, dt); E.rear += ((.085 * st - .10 * ch) - E.rear) * (1 - exp(-dt * (ch ? 25 : 7)));
    const jv = S.jolt || 0; S.jolt = max(0, jv - dt * 2.2);
    const W0 = world(ex, ez, ey), Re = { root: [0, E.rear, 0, [-.10 * st + .16 * ch, .012 * breath + .05 * st - .06 * ch, 0]], chest: [0, .012 * breath + .03 * st], neckA: [E.head[1] * .4, E.head[0] * .4], head: [E.head[1] * .6, E.head[0] * .6, .03 * sin(t * w(2))], jaw: [0, -.10 - .16 * st - .25 * ch + (ph === 'in' ? -.08 : 0)], earL: [-E.ear, 0, 0], earR: [E.ear, 0, 0], tail: [.35 * sin(t * w(5)), .10 * sin(t * w(3)), 0] }, Le = pose('elephant', 0, W0, Re); E.M = Le[4];
    trunk(Le[4]);
    S.puff = [clamp(E.puff, -.2, 1.6) * .15, 1.05 - ((S.t * 2.1) % 1.15), E.bulge, 0]; S.wag = ch * 1.3 + st * .35;
    const g0 = mp(Le[0], [-.05, 1.72, .15]), g1 = E.sun === 1 ? V.mix(S.tip, mp(Le[4], [1.6, 2.1, 0]), ss(1.2, 1.75, E.sunT)) : g0, gp = E.sun === 1 ? V.mix(g1, g0, ss(1.7, 2.35, E.sunT)) : g0, fl0 = 1 + .10 * sin(t * w(34)) * sin(t * w(11)); S.glow = [...(E.sun === 3 ? S.tip : gp), E.glowT * fl0 * (1 + .5 * st)];
    // --- the other two
    const look = (z, to, k) => { z.lk = V.mix(z.lk, to, 1 - exp(-dt * k)); };
    for (const a of [1, 2]) {
      const z = Z[a], nm = names[a], [x, zz, yw] = place(a), M = z.M || world(x, zz, yw), hd = mp(M, a === 1 ? [1.1, 1.7, 0] : [1.4, 4.1, 0]); z.hop += dt; z.shake += dt; z.bare += dt; const plain = !S.coats[a][0] && !S.coats[a][1], leaving = fl.some(f => f.a === a && !f.out); z.shock = max(0, z.shock - dt * (leaving ? .1 : .75)); z.blush += ((plain && z.bare > .5 ? 1 : 0) - z.blush) * (1 - exp(-dt * 3));
      const wrong = S.coats[a][1 - own.indexOf(a)] === 1, to = z.see ? z.see : leaving || ph === 'in' && E.who === a ? S.tip : ph === 'ah' || ph === 'choo' ? mp(E.M, [1.6, 2.2, 0]) : E.sun === 1 || E.sun === 3 ? sunAt() : E.sun === 2 ? S.glow : wrong && z.shake < 2.3 || plain && z.bare < 2.4 ? mp(M, a === 1 ? [-.2, 1.2, 1.0] : [.2, 2.2, 1.2]) : E.aim && !S.film ? E.aim : sin(t * w(2) + a * 2) > .35 ? [0, 2, 12] : S.tip; look(z, to, 6);
      // the head turns to what the eyes want
      const inv = (() => { const c = cos(yw), s = sin(yw), d = V.sub(z.lk, hd); return [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c]; })(), yaw = clamp(-atan2(inv[2], inv[0]), -2.3, 2.3), pit = clamp(atan2(inv[1], hypot(inv[0], inv[2])), -.9, .8), ky = 1 - exp(-dt * 6); z.neck[0] += (clamp(yaw * .82, -1.45, 1.45) - z.neck[0]) * ky; z.neck[1] += (pit - z.neck[1]) * ky; spring(z, 'lean', 'lv', 0, 70, 7, dt);
      const h = z.hop, hu = h > 0 && h < .46 ? sin(PI * h / .46) : 0, cr = h < 0 ? ss(-.22, 0, h) * (1 - ss(-.05, 0, h)) : bump(h, .44, .52, .56, .8), shk = z.shake < .8 ? sin(z.shake * 46) * (1 - z.shake / .8) : 0, y = hu * (a === 1 ? .26 : .20), Y = z.neck[0], P = z.neck[1], ln = z.lean, br = sin(t * w(5) + a);
      const pullv = leaving ? .05 : 0, off = [pullv * (a === 1 ? -1 : 1) + (a === 1 ? 1 : -1) * ln * .10, y - .07 * cr + .006 * br, 0], R = a === 1 ? { root: [0, (a === 1 ? -1 : 1) * .0 + .03 * ln, .10 * shk, off], chest: [0, .02 * br * .3, .05 * shk], neckA: [Y * .34, .10 + P * .15 - .12 * ln, 0], neckB: [Y * .33, P * .15 - .08 * ln, .10 * shk], head: [Y * .33, -.08 + P * .55 + .05 * br * .4, .14 * shk + .10 * sin(t * w(2) + 2)], earL: [.2 * z.shock, 0, -.25 * sin(t * w(3)) * .5 - .3 * ln * .5], earR: [-.2 * z.shock, 0, .25 * sin(t * w(4)) * .5 + .3 * ln * .5], tail: [.5 * sin(t * w(7)) + .8 * shk, -.25 * z.shock - .1, 0] }
        : { root: [0, -.02 * ln, .06 * shk, off], chest: [0, 0, .04 * shk], neckA: [Y * .20, -.10 + P * .12 + .14 * ln, 0], neckB: [Y * .22, -.10 + P * .16 + .14 * ln, .05 * shk], neckC: [Y * .25, -.06 + P * .16 + .12 * ln + .02 * br, .06 * shk], head: [Y * .33, -.10 + P * .55, .12 * shk + .08 * sin(t * w(1) + 1)], earL: [0, 0, -.3 * z.shock + .16 * sin(t * w(6))], earR: [0, 0, .3 * z.shock - .16 * sin(t * w(5))], tail: [.5 * sin(t * w(6)), -.1, 0] };
      const lf = hu * (a === 1 ? .20 : .16), stp = a === 1 ? .05 * pow(max(0, sin(t * w(3) + 2)), 12) : 0, L = pose(nm, a, world(x, zz, yw), R, [[.05 * hu, lf + stp], [-.03 * hu, lf * .8], [.03 * hu, lf * .9], [-.05 * hu, lf]]); z.M = L[4]; z.L = L; S.blob.set([L[0][3] + mp([L[0][0], L[0][1], L[0][2], 0, L[0][4], L[0][5], L[0][6], 0, L[0][8], L[0][9], L[0][10], 0], [0, 1, 0])[0], zz, a === 1 ? .85 : .95, a === 1 ? .42 : .5], a * 4); S.blob[a * 4] = x; S.blush[a - 1] = z.blush;
    }
    S.blob.set([ex - .15, ez, 1.75, .95], 0);
    flights(dt); eyes(dt);
    { const b = E.sun === 1 ? 0 : fl.some(f => !f.out) ? 1 : 0; S.suck = [S.tip[0], S.tip[2], 0, S.suck[3] + (b * .8 - S.suck[3]) * (1 - exp(-dt * 6))]; }
    S.flash = 0; Sound.tick(S, E, dt); return director(dt);
  }
  // the trunk: a bent line from the head to where the tip wants to be, ten bones along it
  function trunk(M) {
    const T = H.A.elephant.trunk, n = T.n, b = mp(M, T.at), f = V.nor(md(M, [1, -.16, 0])), tip = E.tt, D = V.len(V.sub(tip, b)), P1 = V.add(b, V.mul(f, .30 + .30 * D * .6)), P2 = V.sub(tip, V.mul(E.td, .25 + .26 * D)), at = u => { const v = 1 - u; return [0, 1, 2].map(i => v * v * v * b[i] + 3 * v * v * u * P1[i] + 3 * v * u * u * P2[i] + u * u * u * tip[i]); };
    const N = 48, pts = [b], len = [0]; for (let i = 1; i <= N; i++) { const p = at(i / N); len.push(len[i - 1] + V.len(V.sub(p, pts[i - 1]))); pts.push(p); } const L = len[N], C = []; let j = 0; for (let i = 0; i <= n; i++) { const s = L * i / n; while (j < N - 1 && len[j + 1] < s) j++; C.push(V.mix(pts[j], pts[j + 1], clamp((s - len[j]) / (len[j + 1] - len[j] || 1)))); }
    let y = V.nor(md(M, [0, 1, 0])), l = T.len / n; for (let i = 0; i < n; i++) { const d = V.sub(C[i + 1], C[i]), sL = V.len(d), t = V.mul(d, 1 / (sL || 1)); y = V.nor(V.sub(y, V.mul(t, V.dot(y, t)))); const z = V.cross(t, y), k = sL / l, x0 = T.at[0] + l * i, y0 = T.at[1], r = []; for (let q = 0; q < 3; q++) r.push(t[q] * k, y[q], z[q], C[i][q] - t[q] * k * x0 - y[q] * y0); put(0, T.first + i, r); if (i === n - 1) { S.tip = V.add(C[n], V.mul(t, .06)); S.tipD = [...t, 1.35]; } }
  }
  function eyes(dt) {
    const L = [E.M, Z[1].M, Z[2].M], ah = E.ph === 'ah' ? ss(.25, .75, E.pt / (E.long || 1.15)) : 0, ch = E.ph === 'choo' ? 1 - ss(.35, .7, E.pt) : 0; S.eyes = [];
    E.look = V.mix(E.look, E.ph === 'in' || E.ph === 'ah' && ah < .4 ? S.tip : E.aim && !S.film ? E.aim : E.sun === 2 ? S.tip : sin(S.t * w(1) + 1) > 0 ? [2, 1.4, 6] : heart(1), 1 - exp(-dt * 7));
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
      const M = L[a], [c, r, o] = H.A[names[a]].eyes, p = mp(M, [c[0], c[1], c[2] * s]), ax = V.nor(md(M, [o[0], o[1], o[2] * s])), to = V.nor(V.sub(a ? Z[a].lk : E.look, p)), k = V.dot(ax, to), lim = .80; let g = to; if (k < lim) { const pr = V.nor(V.sub(to, V.mul(ax, k))); g = V.nor(V.add(V.mul(ax, lim), V.mul(pr, .6))); }
      const u = (S.t + a * 2.1) % 5.3333, bl = 1 - bump(u, 4.0, 4.07, 4.10, 4.2), z = Z[a]; let open = a ? .74 + .26 * z.shock : mix(.62, .0, max(ah, ch)), low = a ? 1 : mix(1, .05, max(ah, ch)); if (a === 0 && E.ph === 'in') open = .95; if (a && z.blush > .3 && z.shock < .1) open = .66; if (a && E.sun === 3) { open = .35; } if (!(a && z.shock > .3)) open *= bl; const key = 'o' + a + s; J[key] = J[key] === undefined ? open : J[key] + (open - J[key]) * (1 - exp(-dt * 24));
      S.eyes.push({ c: [...p, r * (1 + (a ? .12 * z.shock : 0))], g, u: V.nor(md(M, [0, 1, .15 * s * (a ? 1 : 1.6)])), open: J[key], low, pup: a ? mix(.46, .24, z.shock) : .40, lid: [[.30, .31, .36], [.84, .80, .74], [.84, .60, .30]][a], iris: [[.20, .085, .02], [.10, .045, .02], [.14, .06, .02]][a] });
    }
  }
  // ---- left alone he does it by himself
  const PLAY = [[1.0, () => inhale(1)], [3.2, () => inhale(2)], [5.6, () => sneeze(-1)], [10.5, () => inhale('sun')], [15.5, () => { for (const c of [0, 1]) if (typeof where[c] === 'number' && where[c] !== own[c]) return; }], [15.6, () => sneeze(-1, true)], [20, () => { for (let a = 0; a < 3; a++) for (let c = 0; c < 2; c++) if (S.coats[a][c] === 1 && own[c] !== a) return inhale(a); }], [22.4, () => { for (let a = 0; a < 3; a++) for (let c = 0; c < 2; c++) if (S.coats[a][c] === 1 && own[c] !== a) return inhale(a); }], [24.8, () => E.belly.length && sneeze(-1, true)], [30, null]];
  const D = { auto: !hand && !calm, idle: 0, show: 0, at: 0, i: 0, rounds: 0, hold: 0 };
  function director(dt) {
    if (S.film) return true; D.idle += dt; const calmNow = E.ph === 'idle' && !fl.length && (E.sun === 0 || E.sun === 2);
    if (D.show) { D.at += dt; if (D.i < PLAY.length && D.at > PLAY[D.i][0] && calmNow) { const f = PLAY[D.i++][1]; if (f) f(); else { D.i = 0; D.at = 0; if (++D.rounds >= 2) D.show = 0; } } }
    else if (calmNow && !D.down && (E.belly.length || E.sun === 2)) { D.hold += dt; if (D.hold > (E.sun === 2 ? 4.5 : 3.2)) { D.hold = 0; sneeze(-1); } } else D.hold = 0;
    if (D.auto && !D.show && D.idle > (D.touched ? 12 : 2.2) && D.rounds < 2) { D.show = 1; D.at = D.i = 0; }
    words(); return D.idle < 14 || D.show || !calmNow || E.belly.length || E.sun || D.down;
  }
  let said = '', sayT = 0; const say = s => { if (s === said || S.film) return; said = s; hint.classList.add('gone'); clearTimeout(sayT); sayT = setTimeout(() => { hint.textContent = s; hint.classList.toggle('gone', !s); }, 260); };
  function words() {
    if (E.sun === 1) say('Oh no.'); else if (E.sun === 2) say(E.ph === 'ah' ? 'Ah... ah...' : 'Who turned off the light?'); else if (E.ph === 'ah') say('Ah... ah...'); else if (E.ph === 'choo') say('Bless you.'); else if (E.ph === 'in') say(''); else if (E.belly.length) say(D.show ? '' : 'He is holding it. Tap who should have it.'); else if (S.sunCoat[0]) say('It suits the sun.');
    else if (S.coats[0][0] || S.coats[0][1]) say('He always wanted to be somebody.'); else if (S.coats[1][1] || S.coats[2][0]) say('Nearly right.'); else if (S.t > .8) say('He has a cold. Tap somebody.');
  }
  // ---- eye
  function camera() { const q = Q(), a = S.w / S.h, hh = max(mix(3.55, 2.72, q), 4.72 / a * mix(.52, 1, q)); return { eye: [mix(.15, .15, q), 1.95, 14.5], at: [mix(.15, .15, q), mix(1.0, 2.18, q) + (hh - 2.72) * mix(.55, .30, q), 0], h: hh / 14.5, sun: mix(.10, .165, q) }; }
  const cam = () => S.cam ? S.cam() : camera();
  function draw() { const dk = S.day < .45; if (dk !== S.dk) { S.dk = dk; document.body.classList.toggle('dark', dk); } const c = cam(), sx = c.sunX === undefined ? mix(.0, .055, Q()) : c.sunX, sy = c.sunY === undefined ? mix(.235, .135, Q()) : c.sunY; S.sunD = V.nor([sx, sy, -1]); const j = S.jolt > 0 ? S.jolt * S.jolt * .035 : 0; if (j && !calm) { c.eye = V.add(c.eye, [0, j * sin(S.t * 71), 0]); c.at = V.add(c.at, [j * sin(S.t * 57), j * sin(S.t * 64), 0]); } H.draw(c, S); }
  let shown = 0; const live = Live({ canvas, maxDpr: 2, maxPixels: window.FILM || (small ? 1.05e6 : 1.9e6), resize(x, y) { S.w = x; S.h = y; H.size(canvas.width, canvas.height); if (H.ready && E.M) draw(); }, frame(dt) { if (!H.ready) return false; const m = tick(dt); draw(); if (!shown) { shown = 1; document.body.classList.add('on'); } return m; }, busy: () => S.t < 2, lost() { document.body.classList.add('still'); } });
  // ---- hands: which of them is under the finger, and where in the world does it point
  const spots = () => [[0, mp(Z0(), [-.4, 1.7, 0]), 1.0], [0, mp(Z0(), [.7, 1.9, 0]), .8], [0, mp(E.M, [1.3, 2.2, 0]), .6], [1, mp(Z[1].L[0], [-.35, 1.05, 0]), .5], [1, mp(Z[1].L[0], [.3, 1.0, 0]), .5], [1, mp(Z[1].M, [1.1, 1.65, 0]), .42], [2, mp(Z[2].L[0], [0, 1.95, 0]), .62], [2, mp(Z[2].L[2], [.75, 2.9, 0]), .42], [2, mp(Z[2].M, [1.3, 4.1, 0]), .5], [2, mp(Z[2].L[0], [0, .9, 0]), .5]], Z0 = () => world(...((p) => [p[0], p[1], p[2]])(place(0)));
  function pick(px, py) { const nx = 2 * px / S.w - 1, ny = 1 - 2 * py / S.h, a = S.w / S.h, c = cam(); let b = -1, bd = 1; for (const [who, p, r] of spots()) { const q = H.project(H.cm, p), R = max(r / (q[2] * c.h), 24 * 2 / S.h), d = hypot((q[0] - nx) * a, q[1] - ny) / R - (who === 1 ? .15 : 0); if (d < bd) { bd = d; b = who; } } if (b < 0 && !E.sun) { const s = H.sunNdc; if (hypot((s[0] - nx) * a, s[1] - ny) < max(s[2] * 1.25, 50 / S.h)) b = 'sun'; } return b; }
  function point(px, py) { const nx = 2 * px / S.w - 1, ny = 1 - 2 * py / S.h, V0 = H.cm.V, c = cam(), a = S.w / S.h, d = [0, 1, 2].map(i => V0.x[i] * nx * c.h * a + V0.y[i] * ny * c.h - V0.z[i]), k = (c.eye[2] - 1.0) / -d[2], p = V.add(c.eye, V.mul(d, k)); p[1] = max(p[1], .15); return p; }
  function act(a) { if (a === -1) { sneeze(-1); return; } if (E.belly.length || E.sun === 2) { if (!sneeze(a)) return; } else if (a === 'sun') inhale('sun'); else if (!inhale(a)) { if (a === 0) sneeze(-1); else if (E.ph === 'idle') { Z[a].hop = -.22; Z[a].shock = 1; } } }
  const awake = () => { D.idle = 0; D.touched = 1; D.show = 0; D.rounds = 0; live.wake(); };
  canvas.addEventListener('pointermove', e => { if (!H.cm || e.pointerType !== 'mouse' && !D.down) return; E.aim = point(e.clientX, e.clientY); const d = D.down; if (d && hypot(e.clientX - d.x, e.clientY - d.y) > 12) d.moved = 1; if (d && d.moved) { const a = pick(e.clientX, e.clientY); if (a !== -1 && a !== 0 && !(d.took || []).includes(a) && inhale(a)) (d.took = d.took || []).push(a); } if (D.idle > .25 || d) awake(); });
  canvas.addEventListener('pointerdown', e => { if (e.button || !H.cm) return; try { canvas.setPointerCapture(e.pointerId); } catch (_) { } E.aim = point(e.clientX, e.clientY); D.down = { x: e.clientX, y: e.clientY }; awake(); });
  const up = e => { const d = D.down; if (!d) return; D.down = null; awake(); const a = pick(e.clientX, e.clientY); if (!d.moved) act(a); else if (d.took) { D.hold = 2.2; const go = () => { if (busy() || E.ph === 'in') { setTimeout(go, 120); return; } if (E.belly.length || E.sun === 2) sneeze(d.took.includes(a) && a === d.took[0] ? -1 : a); }; go(); } if (e.pointerType !== 'mouse') E.aim = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { D.down = null; E.aim = null; }); canvas.addEventListener('pointerleave', () => { if (!D.down) E.aim = null; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
  let sel = 1; const RING = [0, 1, 2, 'sun']; canvas.addEventListener('keydown', e => { const k = e.key; if (!H.cm) return; if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') { sel = k === 'ArrowUp' ? 3 : k === 'ArrowDown' ? 1 : (min(sel, 2) + (k === 'ArrowRight' ? 1 : 2)) % 3; E.aim = heart(RING[sel]); if (!sel) E.aim = null; } else if (k === ' ' || k === 'Enter') { if (!e.repeat) act(RING[sel]); } else return; e.preventDefault(); awake(); });
  window.Bless = { S, E, Z, D, H, V, live, tick, draw, inhale, sneeze, camera, act, pick, where, own, fl, fly, w, place, ready: false };
  H.load(growAnimals()).then(async () => { S.tip = [0, 1, 1]; { const [x, z, y] = place(0); E.tt = V.add([x, 0, z], [1.9, .7, .9]); } for (let i = 0; i < 30; i++) tick(1 / 60); S.t = 0; D.idle = 0;
    // everything is drawn once behind the still picture, a bit at a time, so that nothing has to be prepared in the middle of a sneeze
    const cs = S.coats, z = () => new Promise(r => setTimeout(r, 8)); for (let a = 0; a < 3; a++) for (let c = 0; c < 2; c++) { S.coats = [[0, 0], [0, 0], [0, 0]]; S.coats[a][c] = 2; S.fly = 1; draw(); await z(); } S.puffAt = [0, 1, 0, .1]; draw(); S.puffAt = [0, 0, 0, -1]; S.coats = cs; S.fly = 0; await z(); window.Bless.ready = true; draw(); live.wake(); }).catch(e => { console.error(e); document.body.classList.add('still'); });
})();
