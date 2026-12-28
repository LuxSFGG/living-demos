/* main.js - who does what when. Everybody has a home on a sign, a way down, a way of being in the water and a way back. */
(() => {
  'use strict';
  const T = Tubes, { C, RGB, mix, clamp, ss } = T, { sin, cos, PI, min, max, abs, hypot, atan2, exp, floor, sqrt } = Math, $ = q => document.querySelector(q), canvas = $('#stage'), hand = /[?&]hand/.test(location.search), calm = matchMedia('(prefers-reduced-motion:reduce)').matches && !hand;
  let sc; try { sc = Scene(canvas); } catch (e) { console.error(e); } if (!sc) { document.body.classList.add('still'); return; }
  const rd = (a, b) => a + Math.random() * (b - a), S = { t: 0, w: 1, h: 1, power: 1, pw: 1, idle: 0, auto: hand ? 0 : 1, shake: 0, acts: 0, live: 1, taps: 0, flash: [0, 0, 5, 0], fc: [1, 1, 1], tgt: null, cue: [], q: 1 }, SL = 1.28, SS = .78, SF = 1.0, SD = 1.0, SK = 1.22;
  let pl, stat, drops = [], rings = [], push = [], cam = null;
  const A = { lady: { k: 'lady', s: SL }, flam: { k: 'flam', s: SF }, dog: { k: 'dog', s: SD }, cow: { k: 'cow', s: SK }, shark: { k: 'shark', s: SS } }, all = Object.values(A);
  const snd = (k, v, o) => window.Sound && Sound.play(k, v, o), pan = x => clamp(x / 11, -.8, .8);

  function homes() { const { D, F, G, K, S: H } = pl; A.lady.home = [D[0] + 1.75, D[1] + 1.68 * SL, D[2]]; A.flam.home = F.slice(); A.dog.home = G.slice(); A.cow.home = [K[0], K[1] + .10, K[2]]; A.shark.home = H.slice(); for (const a of all) { if (a.st === undefined || a.st === 'home') rest(a); } }
  function rest(a) { a.st = 'home'; a.p = a.home.slice(); a.v = [0, 0, 0]; a.yaw = 0; a.roll = 0; a.t = 0; a.dir = 0; }
  for (const a of all) { a.st = undefined; a.ph = rd(0, 6); a.t = 0; a.g = 1; a.y = 0; }

  // ---- water: pushes for the wave sheet, beads of light, rings
  const hit = (x, z, r, p, wet = 0, hol = 1) => { if (push.length < sc.NS) push.push([x, z, r, p, wet, hol]); };
  function splash(x, z, n, cols, w = 1) {
    hit(x, z, .55 * w, -1.5 * w, 1.0 + .75 * w, .9); S.flash = [x, .9, z, 1.6 * w]; S.fc = RGB[cols[0]]; S.shake = max(S.shake, .35 * w);
    for (let i = 0; i < n && drops.length < 640; i++) { const a = rd(0, 6.283), u = Math.random(), up = rd(2.0, 10.5) * sqrt(w) * (.4 + .6 * u), o = rd(.5, 3.4) * sqrt(w) * (1.15 - u * .6); drops.push({ p: [x + cos(a) * .3 * w, .05, z + sin(a) * .3 * w], v: [cos(a) * o, up, sin(a) * o], c: cols[i % cols.length], r: rd(.014, .038), g: rd(.7, 1.2) }); }
    for (let i = 0; i < 2; i++) rings.push({ x, z, t: -i * .16, w, c: cols[i % cols.length] }); snd(w > 1.2 ? 'big' : w > .6 ? 'splash' : 'plop', clamp(.4 + w * .4, .2, 1), { pan: pan(x) });
  }
  const wav = (x, z) => .04 * sin(S.t * 2.1 + x * 1.3) + .03 * sin(S.t * 2.9 + z * 1.7);

  // ---- moving
  const leap = (a, to, T, h, st, next) => { a.J = { f: a.p.slice(), to, T, h, next }; a.st = st; a.t = 0; };
  const inWater = a => a.st === 'swim', span = () => S.q > .5 ? 8.3 : 4.0;
  function dive(a, x, z) { // off the sign, into the road
    if (a.st !== 'home') return; const sp = span(); x = clamp(x ?? a.home[0] * .5, -sp, sp); z = clamp(z ?? 5.4, 3.4, 7); S.taps++;
    if (a === A.lady) { a.st = 'crouch'; a.t = 0; a.to = [clamp(x, a.home[0] + 1.6, sp), 0, z]; } else if (a === A.cow) { a.st = 'throw'; a.t = 0; } else { leap(a, [x, a === A.flam ? -.55 : -.1, z], a === A.shark ? 1.05 : 1.0, a === A.shark ? 1.1 : 1.5, 'down'); snd('hop', .5, { pan: pan(a.p[0]) }); a.face = x >= a.p[0] ? 1 : -1; }
  }
  function goHome(a) {
    if (a.st === 'breach' || a.st === 'down' || a.st === 'air') { a.off = 1; return; }
    if (a.st !== 'swim' && a.st !== 'ride') return; if (a === A.lady) { a.st = 'toladder'; a.t = 0; return; }
    if (a === A.cow) { leap(a, a.home, 1.35, 2.6, 'fling'); if (A.shark.p[1] < .5) splash(a.p[0], a.p[2], 26, [C.red, C.blue], .5); snd('hop', .7); return; } const T = a === A.shark ? 1.25 : 1.15; splash(a.p[0], a.p[2], 60, a.cols, a === A.shark ? 1.2 : .6); leap(a, a.home, T, a === A.shark ? 2.2 : 1.6, 'up'); a.face = 1;
  }
  const sharkLeap = (to, T = 1.5, h = 4.6) => { const a = A.shark; if (a.st !== 'swim') return; splash(a.p[0], a.p[2], 120, a.cols, 1.5); a.face = to[0] >= a.p[0] ? 1 : -1; leap(a, [to[0], -.9, to[1]], T, h, 'breach'); };
  A.lady.cols = [C.skin, C.red, C.white, C.skin, C.yellow]; A.flam.cols = [C.pink, C.white]; A.dog.cols = [C.orange, C.red, C.yellow]; A.shark.cols = [C.cyan, C.blue, C.white]; A.cow.cols = [C.red, C.blue];

  function swimTo(a, dt, speed, depth, target) {
    const g = a.route && a.st === 'swim' ? a.route(S.t) : target || a.go || (a.go = [rd(-1, 1) * span(), rd(3.6, 6.6)]), dx = g[0] - a.p[0], dz = g[1] - a.p[2], d = hypot(dx, dz) + 1e-6; if (d < 1.0 && !target && !a.route) a.go = [clamp(-Math.sign(a.p[0] || 1) * rd(.3, 1) * span(), -span(), span()), rd(3.6, 6.6)];
    const s = speed * min(1, .25 + d * .5), k = 1 - exp(-dt * 2.6); a.v[0] += (dx / d * s - a.v[0]) * k; a.v[2] += (dz / d * s * .8 - a.v[2]) * k; a.v[1] += ((depth - a.p[1]) * 16 - a.v[1] * 5.5) * dt; for (let i = 0; i < 3; i++) a.p[i] += a.v[i] * dt; if (abs(a.v[0]) > .35) a.face = a.v[0] > 0 ? 1 : -1; a.dir = clamp(-a.v[2] / max(1, abs(a.v[0]) + 1.2), -.55, .55) * -1;
  }
  function tick(dt) {
    S.t += dt; S.idle += dt; const t = S.t, L = k => 1 - exp(-dt * k); push = []; S.shake *= exp(-dt * 5); S.flash[3] *= exp(-dt * 4.5); S.pw += (S.power - S.pw) * L(5); director(dt);
    for (const a of all) {
      a.t += dt; const J = a.J; if (a.face === undefined) a.face = 1; const want = a.face > 0 ? 0 : PI; a.yaw += (want + (a.st === 'home' ? 0 : a.dir * (a.face > 0 ? 1 : -1)) - a.yaw) * L(a.st === 'home' ? 9 : 7);
      if (a.st === 'crouch') { if (a.t > .42) { leap(a, [a.to[0], -.35, a.to[2]], 1.38, 1.75, 'air'); snd('board', .9, { pan: pan(a.p[0]) }); S.bd = 0; } }
      else if (J && /air|down|up|breach|pulled|fling/.test(a.st)) {
        const u = min(1, a.t / J.T), y0 = a.p.slice(); a.p = J.f.map((v, i) => mix(v, J.to[i], u)); a.p[1] += 4 * J.h * u * (1 - u); if (dt) a.v = a.p.map((v, i) => (v - y0[i]) / dt); const over = a.p[1] - (a === A.lady ? .9 : .2);
        if (!a.wet && over < 0 && a.v[1] < 0 && a.st !== 'up' && a.st !== 'fling' && a.st !== 'pulled') { a.wet = 1; const w = a === A.shark ? 1.7 : a === A.lady ? 1.15 : .75; splash(J.to[0], J.to[2], a === A.shark ? 280 : a === A.lady ? 260 : 90, a.cols, w); }
        if (u >= 1) { a.wet = 0; if (a.st === 'up' || a.st === 'fling') { rest(a); a.face = 1; a.clk = 1; snd('click', .6, { pan: pan(a.p[0]) }); } else if (a.st === 'pulled') { a.st = 'ride'; a.t = 0; } else { a.st = 'swim'; a.t = 0; a.v = [a.v[0] * .55, a.v[1] * .6, a.v[2] * .4]; a.go = null; } a.J = null; }
      } else if (a.st === 'swim') {
        const f = S.tgt; if (a === A.lady) { swimTo(a, dt, 2.9, -.80, f); if (abs(sin(t * 4)) > .9) hit(a.p[0] - a.face * 1.2, a.p[2], .35, .035, .9); a.ph += dt; }
        if (a === A.flam) { swimTo(a, dt, 1.25, -.62, f && [f[0] - 1.8, f[1] - .8]); a.ph += dt * hypot(a.v[0], a.v[2]) * 3.2; if (sin(a.ph) > .95) hit(a.p[0] + .2 * a.face, a.p[2], .22, -.05, .7); }
        if (a === A.dog) { swimTo(a, dt, 1.9, .16 + wav(a.p[0], a.p[2]), f && [f[0] + 1.2, f[1] + .8]); a.ph += dt * 13; hit(a.p[0] + a.face * .9, a.p[2], .30, .030, .85); if (Math.random() < dt * 9) drops.push({ p: [a.p[0] + rd(-.8, .8), .05, a.p[2]], v: [-a.face * rd(.5, 2), rd(1.5, 3), rd(-1, 1)], c: C.orange, r: .018, g: 1 }); }
        if (a === A.shark) { const tr = a.chase && a.chase.p ? [a.chase.p[0] - a.face * 1.6, a.chase.p[2]] : f; swimTo(a, dt, a.sp || 3.6, -.72, a.tgt || tr); a.ph += dt * 6.5; hit(a.p[0] + a.face * .5, a.p[2], .34, .055, .95); hit(a.p[0] - a.face * 1.6, a.p[2], .34, -.045, .95); }
      } else if (a.st === 'toladder') { const g = [pl.D[0] - 1.05, 2.6]; swimTo(a, dt, 5.2, -.7, g); a.ph += dt * 1.5; if (hypot(a.p[0] - g[0], a.p[2] - g[1]) < 1.2 || a.t > 4) { a.st = 'climb'; a.t = 0; a.f0 = a.p.slice(); splash(a.p[0], a.p[2], 50, a.cols, .6); } }
      else if (a.st === 'climb') { const H = a.home[1], T1 = a.fast || 1.9, u = min(1, a.t / T1), k = ss(0, .22, a.t), lx = pl.D[0] - 1.55; a.face = 1; a.p = [mix(a.f0[0], lx, k), mix(a.f0[1], 1.6, k) + (H - 1.6) * ss(0, 1, u * .98 + .02) * 1, mix(a.f0[2], pl.D[2] + .12, k)]; a.ph = a.p[1] * 1.9; if (Math.random() < dt * 24) drops.push({ p: [a.p[0] + rd(-.2, .3), a.p[1] - rd(.2, 1.6), a.p[2]], v: [rd(-.3, .3), 0, rd(0, .4)], c: C.skin, r: .016, g: .9 }); if (u >= 1) { a.st = 'walk'; a.t = 0; a.f0 = a.p.slice(); } }
      else if (a.st === 'walk') { const T1 = a.fast ? .8 : 1.3, u = min(1, a.t / T1); a.p = a.f0.map((v, i) => mix(v, a.home[i], u)); a.p[1] = a.home[1]; if (u >= 1) rest(a); }
      else if (a.st === 'throw') { if (a.t > .55 && !a.th) { a.th = 1; snd('rope', .8, { pan: pan(a.p[0]) }); } const b = A.shark; if (a.t > .95) { a.th = 0; if (b.st === 'home') { a.st = 'home'; } else { leap(a, [0, 0, 0], .75, 1.3, 'pulled'); snd('hop', .8); } } }
      else if (a.st === 'home') { if (a !== A.lady) a.p = a.home.slice(); a.ph += dt * (a === A.shark ? 1.6 : 1); }
      if (a.off && a.st === 'swim' && a.t > .5) { a.off = 0; goHome(a); }
      a.wake = a.st !== 'home' ? 1 : 0;
    }
    // the shark points where it flies; the rider sits where its back is
    { const a = A.shark, r = /breach|down|up/.test(a.st) ? clamp(atan2(a.v[1], max(2.6, abs(a.v[0]))), -1.25, 1.25) * (a.st === 'up' && a.J ? 1 - ss(.6, 1, a.t / a.J.T) : 1) : a.st === 'swim' ? clamp(a.v[1] * .06, -.4, .4) : 0; a.roll += (r - a.roll) * L(26); if (a.st === 'home') a.roll = 0; if (A.cow.st !== 'home') figure(a, 0); }
    const sh = A.shark, cw = A.cow; if (cw.st === 'pulled' && cw.J && sh.seat) cw.J.to = sh.seat.slice(); if (cw.st === 'ride') { if (sh.st === 'home') goHome(cw); else if (sh.seat) { cw.p = sh.seat.slice(); cw.face = sh.face; cw.yaw = sh.yaw; } }
    if (S.wade) for (const [x, z] of S.wade) hit(x, z, .5, .10, 1.2);
    for (let i = drops.length; i--;) { const d = drops[i]; d.v[1] -= 13 * dt; for (let k = 0; k < 3; k++) d.p[k] += d.v[k] * dt; if (d.p[1] < 0) { if (i % 5 === 0) hit(d.p[0], d.p[2], .16, -.10, 0); drops.splice(i, 1); } }
    for (let i = rings.length; i--;) { rings[i].t += dt; if (rings[i].t > 1.5) rings.splice(i, 1); }
    // it has only just stopped raining
    if ((S.dr = (S.dr || 0) - dt) < 0 && S.live) { S.dr = rd(.12, .5); hit(rd(-9, 9), rd(2.2, 11), .14, -.07, 0); }
    S.acc = (S.acc || 0) + dt; let first = 1; while (S.acc > 1 / 120) { S.acc -= 1 / 60; water(first ? push : [], 1 / 60); first = 0; }
    if (S.bed && window.Sound && Sound.music) Sound.music(false); if (S.bed) { S.live = max(0, S.live - dt * .5); return S.live > 0; } return calm ? S.idle < 5 || all.some(a => a.wake) : true;
  }
  const sS = new Float32Array(sc.NS * 4), sQ = new Float32Array(sc.NS * 4); function water(P, dt) { P.forEach((p, i) => { sS.set([p[0], p[1], p[2], p[3]], i * 4); sQ.set([p[4], p[5], 0, 0], i * 4); }); sc.sim(sS, sQ, P.length, dt, .22); }

  // ---- left alone it is a show. A cue is [seconds, what]
  const SHOW = [[1.4, () => dive(A.lady, 0, 5.4)], [5.0, () => dive(A.flam, S.q > .5 ? -5 : -2, 4.6)], [7.4, () => dive(A.dog, S.q > .5 ? 3.4 : 2, 5.2)], [11.6, () => { S.power = .13; }], [12.0, () => { A.shark.chase = A.dog; dive(A.shark, S.q > .5 ? 7 : 3, 5.6); }], [16.2, () => sharkLeap([-span() * .6, 5.4])], [17.8, () => { S.power = 1; A.shark.chase = null; dive(A.cow); }], [21.5, () => sharkLeap([(A.shark.p[0] > 0 ? -1 : 1) * span() * .6, 5.8], 1.6, 3.8)], [25.5, () => sharkLeap([(A.shark.p[0] > 0 ? -1 : 1) * span() * .6, 4.8], 1.6, 3.4)], [27.6, () => goHome(A.cow)], [28.6, () => goHome(A.dog)], [29.4, () => goHome(A.flam)], [30.2, () => goHome(A.shark)], [31, () => goHome(A.lady)]];
  function director(dt) {
    if (S.film || !S.auto) return;
    // the rodeo goes on by itself, also when a visitor started it
    if (A.cow.st === 'ride' && S.show === undefined) { if (A.cow.t > 2.2 && A.shark.st === 'swim' && A.shark.t > 1.6) sharkLeap([(A.shark.p[0] > 0 ? -1 : 1) * span() * .6, rd(4.6, 6)], 1.6, 3.6); if (A.cow.t > 9 && A.shark.st === 'breach' && A.shark.t > .6) goHome(A.cow); }
    if (A.shark.st === 'swim' && A.cow.st === 'home' && A.shark.t > 5 && S.show === undefined) { S.power = 1; dive(A.cow); }
    if (S.idle > 3 || S.show !== undefined && S.idle > 1.2 && !S.busy) { if (S.show === undefined) { if (S.acts >= 2 || calm) { if (all.every(a => a.st === 'home')) S.bed = calm ? 0 : 1; else if (S.idle > 12) { S.power = 1; all.forEach(goHome); } return; } if (!all.every(a => a.st === 'home')) { if (S.idle > 12) { S.power = 1; all.forEach(goHome); } return; } S.show = 0; S.ix = 0; S.acts++; } }
    if (S.show !== undefined) { S.show += dt; while (S.ix < SHOW.length && S.show >= SHOW[S.ix][0]) SHOW[S.ix++][1](); if (S.show > 38) S.show = undefined; }
  }

  // ---- drawing: everybody is bent out of glass again for every picture
  const SEG = 9000, FS = 11, seg = new Float32Array(SEG * FS); let ns = 0, ghosts = [];
  const line = (x0, y0, z0, x1, y1, z1, r, g, c, r2 = 1) => { if (ns >= SEG) return; const o = ns++ * FS; seg[o] = x0; seg[o + 1] = y0; seg[o + 2] = z0; seg[o + 3] = r; seg[o + 4] = x1; seg[o + 5] = y1; seg[o + 6] = z1; seg[o + 7] = g; const k = RGB[c]; seg[o + 8] = k[0]; seg[o + 9] = k[1]; seg[o + 10] = k[2]; };
  const penFor = (p, yaw, roll, s, g) => { const cy = cos(yaw), sy = -sin(yaw), cr = cos(roll), sr = sin(roll); return Object.assign((pts, col, w, closed, b = 1) => { const n = pts.length / 2, nn = typeof col === 'number', bb = typeof b === 'number'; let X, Y, Z; const at = i => { const x = pts[i * 2] * s, y = pts[i * 2 + 1] * s, u = x * cr - y * sr; X = p[0] + u * cy; Y = p[1] + x * sr + y * cr; Z = p[2] + u * sy; }; at(0); let ax = X, ay = Y, az = Z; for (let i = 1; i < (closed ? n + 1 : n); i++) { const j = i % n; at(j); const c = nn ? col : col[i - 1], c2 = nn ? c : col[j], e = (bb ? b : min(b[i - 1], b[j])) * g * (c === c2 ? 1 : .15); if (e > .01) line(ax, ay, az, X, Y, Z, w * s, e, c); ax = X; ay = Y; az = Z; } }, { to: (x, y) => { x *= s; y *= s; const u = x * cr - y * sr; return [p[0] + u * cy, p[1] + x * sr + y * cr, p[2] + u * sy]; } }); };
  const LADYAIR = [[0, 'ready'], [.24, 'swan'], [.60, 'swan'], [.80, 'pike'], [.97, 'entry'], [1.3, 'entry']], CYC = [[0, 'glide'], [.35, 'glide'], [.8, 'pull'], [1.1, 'kick'], [1.6, 'glide']];
  function figure(a, g = 1) {
    const t = S.t, hm = a.st === 'home', s = a.s; let pen;
    if (a === A.lady) {
      let P = T.POSE.stand, y = 0, roll = 0; const tm = a.t;
      if (hm) { const b = max(0, sin(t * 2.2)) * .05 * (S.film ? 0 : 1); P = T.blend(T.POSE.stand, T.POSE.ready, S.arms ?? (.5 + .5 * sin(t * .8)) * .12); y = b; }
      else if (a.st === 'crouch') P = tm < .24 ? T.blend(T.POSE.stand, T.POSE.crouch, ss(0, .22, tm)) : T.blend(T.POSE.crouch, T.POSE.ready, ss(.24, .42, tm)); else if (a.st === 'air') P = T.poses(LADYAIR, a.t / a.J.T);
      else if (a.st === 'swim' || a.st === 'toladder') { P = T.poses(CYC, a.ph % 1.6); if (a.st === 'swim' && tm < .7) P = T.blend(T.POSE.entry, P, ss(.0, .65, tm)); roll = clamp(a.v[1] * .10, -.5, .5) * ss(.3, .8, tm); }
      else if (a.st === 'climb') P = T.blend(T.POSE.climb1, T.POSE.climb2, .5 + .5 * sin(a.ph * PI)); else if (a.st === 'walk') { const k = sin(a.t * 9); P = { ...T.POSE.stand, l1: [.36 * k, .3 * max(0, k), 1.4], l2: [-.36 * k, .3 * max(0, -k), 1.4], a1: [2.9 + .3 * k, -.2], a2: [3.2 - .3 * k, -.2] }; }
      if (a.st === 'crouch') y = -.42 * ss(0, .22, tm) * (1 - ss(.26, .42, tm)) * s; pen = penFor([a.p[0], a.p[1] + y, a.p[2]], a.yaw, roll, s, g); T.lady(pen, { ...P });
    } else if (a === A.flam) { const fl = a.st === 'down' || a.st === 'up', w = a.st === 'swim'; pen = penFor(a.p, a.yaw, fl ? -.12 : 0, s, g); const look = hm ? S.fl || 0 : 0; T.flamingo(pen, { leg: hm ? 1 : 0, sway: hm ? .05 * sin(t * 1.1) : .06 * sin(a.ph * 2), wing: fl ? .75 + .35 * sin(a.t * 19) : 0, fly: fl ? 1 : 0, walk: a.ph, step: w ? 1 : 0, dip: hm ? look : w ? .5 + .5 * sin(t * .9) > .8 ? .4 : 0 : .1, bob: w ? .04 * sin(a.ph * 2) : 0 }); }
    else if (a === A.dog) { const fl = a.st === 'down' || a.st === 'up', w = a.st === 'swim'; pen = penFor(a.p, a.yaw, fl ? clamp(a.v[1] * .055, -.45, .45) * 1 : w ? .07 * sin(t * 3.1) : 0, s, g); T.dog(pen, { t: w ? a.ph : fl ? a.t * 16 : 0, run: w || fl ? 1 : 0, wag: sin(t * (w ? 15 : 8)), ear: fl ? clamp(.5 - a.v[1] * .13, 0, 1) : w ? .15 + .1 * sin(t * 6) : 0, nod: w ? .5 + .3 * sin(t * 3) : hm ? .25 * sin(t * 1.7) : 0, tongue: w, bend: fl ? .25 : 0 }); }
    else if (a === A.shark) { const br = a.st === 'breach'; pen = penFor(a.p, a.yaw, a.roll, s, g); const u = a.J ? a.t / a.J.T : 0, jw = br ? ss(.05, .3, u) * (1 - ss(.58, .72, u)) : a.st === 'down' ? .5 : A.cow.st === 'ride' ? .25 + .2 * sin(t * 5) : a.st === 'swim' ? .12 : 0, j = T.shark(pen, { swim: a.ph + (br ? a.t * 9 : 0), amp: hm ? .06 : .16, bend: br ? mix(.65, -.75, ss(.2, .8, u)) : 0, jaw: jw }); a.seat = pen.to(j.back[0], j.back[1] + .38 * SK / SS * .5); a.snout = pen.to(...j.nose); a.neck = pen.to(.95, .1); }
    else {
      const tm = a.t; let P = T.POSE.hero, roll = 0; if (hm) P = { ...T.POSE.hero, a1: [.30 + .12 * sin(t * 7), .12 + .15 * cos(t * 7)], lean: .03 + .03 * sin(t * 1.4) }; else if (a.st === 'throw') P = { ...T.blend(T.POSE.hero, T.POSE.pulled, ss(.4, .95, tm) * .5), a1: [mix(-.5, 1.35, ss(.2, .6, tm)), .1] }; else if (a.st === 'pulled') P = T.POSE.pulled; else if (a.st === 'ride') { P = { ...T.POSE.ride, a1: [-.35 + .35 * sin(t * 6), .35 + .25 * cos(t * 6)], lean: -.18 - clamp(A.shark.v[1] * .045, -.35, .35) }; roll = A.shark.roll * .75 * 1; } else if (a.st === 'fling') { const u = a.t / a.J.T; P = T.blend(T.POSE.fling, T.POSE.hero, ss(.72, .96, u)); roll = 2 * PI * ss(0, .92, u); }
      const hat = a.st === 'fling' ? null : null; pen = penFor(a.p, a.yaw, roll, s, g); const j = T.cowboy(pen, { ...P, hat }), h = pen.to(...j.A[0][2]), h2 = pen.to(...j.A[1][2]); a.hand = h; if (g > .5) rope(a, h, h2);
    }
  }
  function rope(a, h, h2) {
    const t = S.t, poly = (P, c = C.yellow, r = .026, g = 1) => { for (let i = 0; i < P.length - 1; i++) line(...P[i], ...P[i + 1], r, g, c); }, sh = A.shark;
    if (a.st === 'home' || a.st === 'throw' && a.t < .5) { const c = [h[0] + .12 * sin(t * 7), h[1] + .62, h[2] + .1], R = .92, P = []; for (let i = 0; i <= 30; i++) { const u = i / 30 * 2 * PI + t * 7; P.push([c[0] + cos(u) * R, c[1] + sin(u) * .24 + .05 * sin(2 * u - t * 5) + cos(u) * .10 * sin(t * 2.2), c[2] + sin(u) * R * .5]); } poly(P); poly([h, [mix(h[0], P[0][0], .5), mix(h[1], P[0][1], .55), h[2]], P[0]]); }
    else if (a.st === 'throw' || a.st === 'pulled') { const u = a.st === 'throw' ? ss(.5, .92, a.t) : 1, q = sh.neck || sh.p, e = h.map((v, i) => mix(v, q[i], u)), P = []; for (let i = 0; i <= 22; i++) { const k = i / 22; P.push([mix(h[0], e[0], k), mix(h[1], e[1], k) + sin(k * PI) * (1.0 * (1 - u) + .15) + .12 * sin(k * 14 - t * 20) * (1 - u), mix(h[2], e[2], k)]); } poly(P); const R = mix(.9, .62, u), O = []; for (let i = 0; i <= 24; i++) { const w = i / 24 * 2 * PI; O.push([e[0] + cos(w) * R * mix(1, .25, u), e[1] + sin(w) * mix(.25, .56, u), e[2] + sin(w) * R * .3]); } poly(O); }
    else if (a.st === 'ride' && sh.neck) { const P = []; for (let i = 0; i <= 10; i++) { const k = i / 10; P.push([mix(h2[0], sh.neck[0], k), mix(h2[1], sh.neck[1] + .3, k) - sin(k * PI) * .12, mix(h2[2], sh.neck[2], k) + .1]); } poly(P); }
  }
  function lay() { S.q = S.w / S.h > 1.25 ? 1 : 0; pl = Street.plan(S.q); const b = Street.build(pl); sc.boxes(b.boxes); stat = b.tubes; S.stat0 = stat.slice(); homes(); }

  const M4 = { mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }, inv(m) { const r = new Float32Array(16), a = Array.from({ length: 4 }, (_, i) => [m[i], m[4 + i], m[8 + i], m[12 + i], ...[0, 1, 2, 3].map(j => +(i === j))]); for (let i = 0; i < 4; i++) { let p = i; for (let k = i + 1; k < 4; k++) if (abs(a[k][i]) > abs(a[p][i])) p = k;[a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; for (let j = 0; j < 8; j++) a[i][j] /= d; for (let k = 0; k < 4; k++) if (k !== i) { const f = a[k][i]; for (let j = 0; j < 8; j++) a[k][j] -= f * a[i][j]; } } for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) r[j * 4 + i] = a[i][4 + j]; return r; } };
  function view() {
    const as = S.w / S.h, W = S.q > .5; let eye, at, fov;
    if (W) { fov = .97; const need = 13.2 / (Math.tan(fov / 2) * as), z = clamp(need + 1, 15.6, 22); eye = [0, 3.1, z]; at = [0, 2.85 + (z - 16) * .05, 0]; } else { fov = 1.02; const need = 5.3 / (Math.tan(fov / 2) * as); eye = [0, 4.1, clamp(need, 14.6, 25)]; at = [0, 4.6, 0]; }
    eye[0] += .35 * sin(S.t * .13) * S.live; const c = S.cam && S.cam({ eye, at, fov }); if (c) ({ eye, at, fov } = c); const k = S.shake * .06; eye = [eye[0] + k * sin(S.t * 47), eye[1] + k * sin(S.t * 39), eye[2]];
    const f = [at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]], l = hypot(...f); f.forEach((v, i) => f[i] = v / l); let x = [-f[2], 0, f[0]]; const xl = hypot(...x); x = x.map(v => v / xl); const y = [x[1] * f[2] - x[2] * f[1], x[2] * f[0] - x[0] * f[2], x[0] * f[1] - x[1] * f[0]], d = (a) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]), V = new Float32Array([x[0], y[0], -f[0], 0, x[1], y[1], -f[1], 0, x[2], y[2], -f[2], 0, d(x), d(y), -d(f), 1]), n = .3, F = 120, t = 1 / Math.tan(fov / 2), P = new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]), VP = M4.mul(P, V), Fl = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), MVP = M4.mul(VP, Fl), iVP = M4.inv(VP); cam = { eye, at, fov, VP, iVP, MVP, iMVP: M4.mul(Fl, iVP), meye: [eye[0], -eye[1], eye[2]] };
  }
  const Lp = new Float32Array(sc.NL * 4), Lc = new Float32Array(sc.NL * 3); let nl = 0; const lamp = (x, y, z, r, c, i) => { if (nl >= sc.NL) return; Lp.set([x, y, z, r], nl * 4); const k = typeof c === 'number' ? RGB[c] : c; Lc.set([k[0] * i, k[1] * i, k[2] * i], nl * 3); nl++; };
  function frame() {
    view(); ns = 0; nl = 0; const t = S.t, pw = S.pw, { D, F, G, K, S: H } = pl;
    // signs that stay: copied, dimmed by the state of the mains, the arrow counts down to the road
    const n = stat.length / FS; seg.set(stat); ns = n; const hum = .97 + .03 * sin(t * 9.1) * sin(t * 5.3); for (let i = 0; i < n; i++) seg[i * FS + 7] = S.stat0[i * FS + 7] * pw * hum; if (S.nowords) for (let i = pl.words[0]; i < pl.words[1]; i++) seg[i * FS + 7] = 0;
    pl.bulbs.forEach(([x, y, z], i) => { const on = .22 + .78 * ss(.2, .9, .5 + .5 * cos((floor(i / 2) - t * 5) * PI / 3)); line(x, y, z, x + .001, y, z, .042, on * pw, C.yellow); });
    for (const a of all) { if (a.st !== 'home') { for (let i = 0; i < a.ghost.length; i += FS) { if (ns >= SEG) break; seg.set(a.ghost.subarray(i, i + FS), ns * FS); ns++; } } }
    figure(A.shark, A.shark.st === 'home' ? pw : 1.12); for (const a of [A.cow, A.lady, A.flam, A.dog]) figure(a, a.st === 'home' ? pw : 1.08);
    for (const d of drops) { const k = .022; line(d.p[0], d.p[1], d.p[2], d.p[0] - d.v[0] * k, max(.001, d.p[1] - d.v[1] * k), d.p[2] - d.v[2] * k, d.r, d.g, d.c); }
    for (const r of rings) if (r.t > 0) { const R = (.3 + r.t * 3.6) * sqrt(r.w), g = (1 - r.t / 1.5) ** 1.6 * .9; for (let i = 0; i < 44; i++) { const a = i / 44 * 2 * PI, b = (i + 1) / 44 * 2 * PI, w = 1 + .03 * sin(a * 5 + r.x), w2 = 1 + .03 * sin(b * 5 + r.x); line(r.x + cos(a) * R * w, .03, r.z + sin(a) * R * w, r.x + cos(b) * R * w2, .03, r.z + sin(b) * R * w2, .022, g, r.c); } }
    const col = { lady: [1, .30, .20], flam: [1, .12, .42], dog: [1, .30, .06], cow: [.9, .22, .22], shark: [.06, .55, 1] }, pow = { lady: 4.4, flam: 3.6, dog: 3.6, cow: 3.4, shark: 6.5 };
    for (const a of all) { const hm = a.st === 'home', o = a === A.flam ? 1.6 : 0; lamp(a.p[0], max(a.p[1] + o, .35), a.p[2] + .1, hm ? .5 : .9, col[a.k], pow[a.k] * (hm ? pw : 1.25)); }
    lamp(D[0] - .16, D[1] - 2.3, D[2] + .1, .7, C.orange, 3.2 * pw); lamp(D[0] + 1.2, D[1] - 1.6, D[2] + .2, .6, C.yellow, 2.6 * pw); lamp(D[0] + .6, D[1] - .25, D[2] + .3, .8, C.cyan, 2.0 * pw); lamp(D[0] - .15, 1.28, D[2] + .2, .4, C.red, 1.5 * pw); lamp(F[0], F[1] + 1.7, F[2] + .0, 1.4, C.green, 2.2 * pw); lamp(H[0], H[1] - .4, H[2], 1.2, C.violet, 3.4 * pw); lamp(K[0], K[1] - 2.6, K[2] + .1, .8, C.orange, 3.0 * pw); lamp(G[0] - .4, 1.7, .9, .8, [1, .62, .32], 2.2); lamp(S.flash[0], S.flash[1], S.flash[2], .8, S.fc, 7 * S.flash[3]);
    if (S.F) lamp(S.F[0], .6, S.F[1], .6, C.white, 1.2);
  }
  // where the glass is when somebody is out: the same tubes, no current
  function ghost() { for (const a of all) { const st = a.st, p = a.p, y = a.yaw, r = a.roll, tt = a.t; a.st = 'home'; a.p = a.home.slice(); a.yaw = 0; a.roll = 0; ns = 0; const t = S.t; S.t = 0; figure(a, a === A.lady ? .026 : .042); S.t = t; a.ghost = seg.slice(0, ns * FS); for (let i = 0; i < ns; i++) { a.ghost[i * FS + 8] = .5; a.ghost[i * FS + 9] = .55; a.ghost[i * FS + 10] = .65; } a.st = st; a.p = p; a.yaw = y; a.roll = r; a.t = tt; } }
  const draw = () => { frame(); sc.draw({ ...cam, seg, ns, Lp, Lc, nl, t: S.t, glow: .20, dim: .35 + .65 * S.pw }); };

  const live = Live({ canvas, maxDpr: 2, maxPixels: window.FILM || 1.65e6, resize(w, h, d) { const o = S.w / S.h > 1.25, first = !pl; S.w = w; S.h = h; sc.resize(canvas.width, canvas.height); if (first || (w / h > 1.25) !== o) { for (const a of all) a.st = undefined; lay(); ghost(); } }, frame(dt) { if (!sc.ready()) return true; const m = tick(dt); draw(); if (!S.on) { S.on = 1; document.body.classList.add('on'); } return m; }, lost() { document.body.classList.remove('on'); document.body.classList.add('still'); } });
  let hintT = 0; function say(s) { const h = $('#hint'); if (s === undefined) { h.classList.add('gone'); return; } h.textContent = s; h.classList.remove('gone'); clearTimeout(hintT); hintT = setTimeout(() => h.classList.add('gone'), 7000); }
  const wake = () => { S.idle = 0; S.acts = 0; S.bed = 0; S.live = 1; if (window.Sound && Sound.music) Sound.music(true); if (S.show !== undefined) { S.show = undefined; S.power = 1; } live.wake(); };
  function ground(px, py) { const m = cam.iVP, x = px / S.w * 2 - 1, y = 1 - py / S.h * 2, g = w => { const v = [0, 1, 2, 3].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * w + m[12 + i]); return [v[0] / v[3], v[1] / v[3], v[2] / v[3]]; }, a = cam.eye, b = g(.5), k = (0 - a[1]) / (b[1] - a[1]); if (!(k > 0)) return null; const p = [a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k]; return p[1] < 1.4 ? null : [clamp(p[0], -15, 15), min(p[1], 11.5)]; }
  const onScreen = p => { const m = cam.VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(1 + (m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w) * S.w / 2, (1 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w) * S.h / 2]; };
  function who(x, y) { let b = null, bd = 1e9; const u = S.h / (2 * Math.tan(cam.fov / 2)) / cam.eye[2]; for (const a of all) { const p = a.p.slice(); if (a === A.flam) p[1] += 1.6; const s = onScreen(p), r = u * (a === A.shark || a === A.dog ? 2.0 : 1.7), d = hypot(x - s[0], y - s[1]) / max(r, 34); if (d < 1 && d < bd) { b = a; bd = d; } } return b; }
  const HINT = ['Tap the other signs too', 'Drag, and they swim after you', 'Somebody should let the shark out'];
  function tap(x, y) {
    const a = who(x, y), g = ground(x, y); if (a && a.st === 'home') { if (a === A.cow && A.shark.st === 'home') { S.arms = undefined; snd('hop', .5); dive(A.shark); setTimeout(() => dive(A.cow), 1900); } else { if (a === A.shark) { S.power = .13; setTimeout(() => { S.power = 1; }, 3200); } dive(a, g ? g[0] : undefined, g ? g[1] : undefined); } } else if (a && a === A.shark && a.st === 'swim') sharkLeap([(a.p[0] > 0 ? -1 : 1) * span() * .6, 5.4]); else if (a && a.st === 'swim' && a !== A.lady) goHome(a);
    else if (g) { hit(g[0], g[1], .5, -.9, 1.4); water(push, 1 / 60); push = []; for (let i = 0; i < 26; i++) { const q = rd(0, 6.28); drops.push({ p: [g[0], .05, g[1]], v: [cos(q) * rd(.4, 2), rd(1.5, 4.5), sin(q) * rd(.4, 2)], c: i % 2 ? C.cyan : C.white, r: rd(.012, .026), g: .9 }); } rings.push({ x: g[0], z: g[1], t: 0, w: .6, c: C.cyan }); snd('plop', .7, { pan: pan(g[0]) }); if (A.lady.st === 'home') dive(A.lady, g[0], g[1]); else for (const b of all) if (b.st === 'swim') b.go = [g[0], clamp(g[1], 3.4, 7)]; }
    else if (A.lady.st === 'home') dive(A.lady); if (S.said === undefined) S.said = 0; if (S.said < 3) { const h = HINT[S.said++]; setTimeout(() => say(h), 2600); }
  }
  canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; wake(); say(); S.p = { x: e.clientX, y: e.clientY }; S.busy = 1; try { canvas.setPointerCapture(e.pointerId); } catch (_) { } });
  canvas.addEventListener('pointermove', e => { if (!e.isPrimary) return; const g = ground(e.clientX, e.clientY); if (!S.p) return; S.idle = 0; if (!S.drag && hypot(e.clientX - S.p.x, e.clientY - S.p.y) > 9) S.drag = 1; if (S.drag && g) { const o = S.tgt; S.tgt = [clamp(g[0], -span() - 1, span() + 1), clamp(g[1], 3.0, 7.4)]; S.wade = [g]; if (o && hypot(o[0] - g[0], o[1] - g[1]) > .5 && S.t - (S.ws || 0) > .22) { S.ws = S.t; snd('plop', .3, { pan: pan(g[0]) }); } } live.wake(); });
  const up = e => { if (!S.p) return; const p = S.p; S.p = null; S.busy = 0; if (!S.drag && e.type === 'pointerup') tap(p.x, p.y); S.drag = 0; S.tgt = null; S.wade = null; S.idle = 0; live.wake(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('keydown', e => { const k = e.key, st = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (st) { const f = S.tgt || [A.lady.p[0], 6]; S.tgt = [clamp(f[0] + st[0] * 1.6, -span(), span()), clamp(f[1] + st[1] * 1.2, 3.2, 7)]; hit(...S.tgt, .4, -.3, 1); clearTimeout(S.kT); S.kT = setTimeout(() => { S.tgt = null; }, 1800); if (A.lady.st === 'home') dive(A.lady); } else if (k === ' ' || k === 'Enter') { if (!e.repeat) { const a = k === ' ' && all.find(a => a.st === 'home' && a !== A.cow) || (A.shark.st === 'swim' && A.cow.st === 'home' ? A.cow : null); if (a) dive(a); else all.forEach(goHome); } } else return; e.preventDefault(); wake(); say(); });
  window.Neon = { S, A, live, tick, draw, scene: sc, dive, goHome, sharkLeap, splash, hit, wake, leap, rest, span, get plan() { return pl; }, get cam() { return cam; }, get drops() { return drops; }, get ns() { return ns; }, get ready() { return sc.ready(); } };
  if (!hand) say('Tap the wet street'); live.wake();
})();
