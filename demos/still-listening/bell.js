/* The name of the piece is in index.html. A bell, a rope, a sea of cloud, and people lost in it who can only come while they hear you.
   Everything follows from one number, the angle of the bell. */
(() => {
  'use strict';
  const canvas = document.getElementById('stage'), hint = document.getElementById('hint'), $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let V = null; try { V = View(canvas); } catch (e) { console.error(e); } if (!V) { canvas.hidden = true; hint.hidden = true; document.body.classList.add('still'); $('sound').hidden = true; return; }
  const { sin, cos, PI, abs, min, max, hypot, atan2, floor, exp, random, sqrt, pow, sign } = Math, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, now = () => performance.now(), NS = V.NS;
  const b = { a: 0, v: 0, c: 0, cv: 0, amp: 0, lastV: 0, since: 9 }, sm = { t: 30, last: 0, strikes: 0, clear: 0, warm: 0, walk: 0, p: -.02, come: 0, hum: 0, answer: 0, far: 0, farT: 0, peal: 0, lamp: 0, quiet: 0, first: false }, music = Music(SCORE), sound = Sound(music);
  let W = 1, H = 1, L = {}, Mt = new Float32Array(V.RX * NS), slices = []; const pulses = Array.from({ length: V.NP }, () => [9, 0, 0, 0]); let pi = 0;
  const F = { id: null, x: 0, y: 0, y0: 0 }, rope = { x: 0, vx: 0, grip: 0, off: 0 }, birds = [], PEOPLE = 9;
  const hash = n => { const s = sin(n * 127.1) * 43758.5453; return s - floor(s); }, n1 = x => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(hash(i), hash(i + 1), u); }, fbm = (x, o = 5) => { let a = .5, s = 0; for (; o--; a *= .5, x = x * 2.03 + 7.1) s += a * n1(x); return s; };
  const LEG = [2, 4, 6, 8]; let far = [.8, .5];

  function layout(w, h) {
    W = w; H = h; const tall = w < h * .85, hb = tall ? min(w * .335, h * .20) : min(h * .232, w * .2), cx = tall ? w * .475 : w * .5, py = tall ? h * .125 : h * .125, R = hb * 1.34, uh = tall ? .60 : .47; const hw = tall ? w * .468 : min(h * .56, w * .40), sp = tall ? hw + 8 : h * .5, rem = w / 2 - hw;
    L = { tall, hb, cx, py, R, uh, S: hb * 3, hw, arch: [w / 2, sp, hw, tall ? 1 : hw / (h * .5 - 6)], sides: rem > 130 ? [rem * .43, h * .47, rem * .31, 1] : [0, 0, 0, 0], sill: h * (tall ? .935 : .925), rx: cx + R * .955, sy: h * (tall ? .56 : .52), sl: h * .155, sun: [cx / w, 1 - (py + hb * 1.24) / h], asp: w / h };
    slices = []; for (let i = 0; i < NS; i++) { const t = i / (NS - 1), per = .30 + .80 * pow(t, 1.15), lvl = uh - (uh - .13) * pow(t, 1.25), S = { i, per, lvl0: lvl, lvl, vis: 0, max: 0, sp: [0, 0], gw: [0, 0] }; const leg = LEG.indexOf(i) >= 0;
      for (let x = 0; x < V.RX; x++) { const u = x / (V.RX - 1), q = (u - .5) * L.asp, side = abs(u - L.sun[0]) / .5; let m; const rid = 1 - abs(2 * fbm(q * 2.2 / per + i * 17.3, 5) - 1);
          if (i < 2) m = lvl - .06 + (tall ? .20 : .23) * pow(side, 1.1) * pow(rid, 1.6) * (i ? 1 : 1.25) + .02; else if (leg) m = lvl + .018 * per + .030 * per * sin(q * (3.1 + i * .7) + i) + .05 * per * (fbm(q * 3 / per + i * 9, 4) - .5) + .02 * per * side; else m = lvl - .10 * per + .20 * per * pow(side, 2.2) * rid + .03 * per * (fbm(q * 5 + i, 3) - .5);
          if (i === 2) { const d = (u - far[0]) * L.asp; m = max(m, lvl + .135 - pow(abs(d) * 2.6, .85) * .22 + .012 * (fbm(q * 20, 3) - .5)); } if (i === 9 || i === 10) m = lvl - .16 * per + .34 * per * pow(max(0, side - .42) / .58, 1.4) * (.6 + .6 * rid); Mt[i * V.RX + x] = m; S.max = max(S.max, m); } slices.push(S); }
    V.ridges(Mt); V.size(canvas.width, canvas.height); far[1] = ridge(2, far[0]); if (!birds.length) perch();
  }
  const ridge = (i, u) => Mt[i * V.RX + Math.round(cl(u) * (V.RX - 1))];

  /* ---- birds asleep on the beam until the first stroke ---- */
  function perch() { for (let i = 0; i < 30; i++) birds.push({ f: cl((i + .15 + .7 * hash(i + 3)) / 30), s: hash(i * 3.3 + 1), on: true, x: 0, y: 0, z: 1, vx: 0, vy: 0, ph: random() * 6, wait: random() * .5 }); }
  function flush() { for (const q of birds) if (q.on) { q.on = false; const [x, y] = seat(q); q.x = x; q.y = y; q.z = 1; q.vx = (q.f - .5) * W * 1.5; q.vy = -H * (.05 + .25 * q.s); q.age = -q.wait; } }
  const CROW = [[-1.9, .55], [-1.0, -.30], [-.45, -.85], [.0, -1.12], [.18, -1.48], [.46, -1.66], [.74, -1.55], [1.22, -1.30], [.74, -1.24], [.62, -.80], [.44, -.22], [.10, .0], [-.35, .06], [-1.7, .72]];
  const seat = q => { const side = q.f < .5 ? -1 : 1, k = (q.f * 2) % 1; return [L.cx + side * (L.hb * .62 + (L.hw - L.hb * .55) * k), L.py - L.hb * .115]; };

  /* ---- a stroke ---- */
  function strike(s) { sm.strikes++; b.since = 0; sm.hum = min(1, .3 + s); pulses[pi] = [0, .45 + s * 1.0, (L.cx / W - .5) * L.asp, 0]; pi = (pi + 1) % V.NP; sm.clear = min(1, sm.clear + .05 + .11 * s); sm.walk = min(3.4, sm.walk + .55 + 1.1 * s); sound.toll(s, sign(b.a)); if (sm.strikes === 1) flush(); said(); if (sm.strikes % 3 === 0 || sm.peal > 0) sm.farT = 1.15; if (navigator.vibrate && F.id !== null) try { navigator.vibrate(8 + 22 * s); } catch (_) { } sm.quiet = 0; }
  function answer(k) { sm.far = 1; pulses[pi] = [0, .55 * k, (far[0] - .5) * L.asp, .8]; pi = (pi + 1) % V.NP; sound.far(k); if (sm.clear > .15) sm.walk = min(3.4, sm.walk + .3); }

  function step(dt) {
    sm.t += dt; sm.quiet += dt; b.since += dt; rope.off = L.R * b.a; let tq = 0;
    if (F.id !== null) { const pull = (F.y - F.y0 - rope.off) / L.R; rope.pull = pull; tq = cl(pull, 0, 1.15) * (b.v < 0 ? 5 : 17); if (pull < -.3) F.y0 = F.y - rope.off - .0; rope.x += (cl(F.x - L.rx, -W * .3, W * .14) - rope.x) * (1 - exp(-dt * 14)); rope.vx = 0; } else { rope.vx += (-rope.x * 60 - rope.vx * 3.2) * dt; rope.x += rope.vx * dt; }
    if (sm.peal > 0) { sm.peal -= dt; if (b.v * b.a >= 0 || abs(b.a) < .1) tq += sign(b.v || 1) * 5.2 * (abs(b.a) < 1.9 ? 1 : 0); }
    const was = b.v; const N = 4; for (let k = 0; k < N; k++) { const d = dt / N; b.v += (-6.6 * sin(b.a) + tq - b.v * (.085 + (abs(b.a) > 2.1 ? 1.8 : 0))) * d; b.a += b.v * d; if (b.a > 2.7) { b.a = 2.7; b.v = min(0, b.v); } if (b.a < -2.7) { b.a = -2.7; b.v = max(0, b.v); } }
    if (was * b.v < 0 || was !== 0 && b.v === 0) { b.amp = abs(b.a); if (b.amp > .24 && b.since > .45) strike(cl((b.amp - .16) / 1.7, .10, 1)); }
    // the clapper hangs behind and swings over
    const ct = cl(b.a * .35 - b.v * .09, b.a - .33, b.a + .33); b.c += (ct - b.c) * (1 - exp(-dt * 13)); b.c = cl(b.c, b.a - .34, b.a + .34);
    for (const p of pulses) { p[0] += dt * 1.75; p[1] *= exp(-dt * .52); } sm.hum *= exp(-dt * 1.7); sm.clear *= exp(-dt * (sm.peal > 0 ? 0 : .075)); sm.far *= exp(-dt * 2.6); if (sm.peal > 0) sm.clear = min(1, sm.clear + dt * .2);
    if (sm.farT > 0 && (sm.farT -= dt) <= 0) answer(.5 + .5 * b.amp);
    if (sm.strikes > 2 && sm.quiet > 8 && sm.quiet < 26 && abs(b.a) < .22 && (sm.call = (sm.call || 0) - dt) < 0) { sm.call = 3.4; answer(.55); }   // you stopped. The other one has not
    // the lost: they walk while they hear you
    if (sm.walk > 0) { sm.walk -= dt; const v = .205 * (.45 + .55 * ss(.05, .4, sm.clear)); sm.p += dt * v * ss(0, .5, sm.walk); } const come = cl(floor((sm.p - 4.0) / .05) + 1, 0, PEOPLE); if (come > sm.come) { sm.come = come; sound.lamp(come); if (come === PEOPLE) { sm.peal = 15; sm.done = true; } }
    if (sm.done && sm.peal <= 0 && sm.quiet > 7) { sm.done = false; sm.p = -.02; sm.come = 0; sm.keep = PEOPLE; }
    const lit = max(sm.come, sm.keep || 0) / PEOPLE; sm.lamp += (lit - sm.lamp) * (1 - exp(-dt * 1.2)); sm.warm += ((sm.done ? 1 : lit * .55) - sm.warm) * (1 - exp(-dt * .35));
    for (const q of birds) if (!q.on) { q.age += dt; if (q.age < 0) continue; const A = sm.t * (.35 + .3 * q.s) + q.ph, tx = L.sun[0] * W + cos(A) * W * (.16 + .30 * q.f), ty = (1 - (L.sunNow || L.sun)[1]) * H + sin(A * 1.3) * H * (.05 + .10 * q.s) - H * .02, k = ss(.4, 3.2, q.age); q.z = mix(1, .20 + .10 * q.s, ss(0, 2.8, q.age)); q.vx += ((tx - q.x) * 1.3 * k - q.vx * (.5 + k)) * dt; q.vy += ((ty - q.y) * 1.3 * k - q.vy * (.5 + k)) * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (sm.quiet > 24) q.on = true; }
    for (const S of slices) { const t = S.i / (NS - 1); S.lvl = S.lvl0 - sm.clear * .150 * S.per * ss(-.05, .3, t); S.vis = .25 + .75 * sm.clear; } sound.set(sm, b, rope, F.id !== null);
  }

  /* ---- small things in the distance ---- */
  function writeFar() {
    const sp = V.sp, gw = V.gw; sp.n = 0; gw.n = 0; const A = L.asp, tri = (x0, y0, x1, y1, x2, y2, c, a = 1) => { const B = sp.b; let o = sp.n * 6; for (const [x, y] of [[x0, y0], [x1, y1], [x2, y2]]) { B[o++] = x; B[o++] = y; B[o++] = c[0]; B[o++] = c[1]; B[o++] = c[2]; B[o++] = a; } sp.n += 3; }, box = (x, y, w, h, c, a) => { tri(x, y, x + w, y, x, y + h, c, a); tri(x + w, y, x + w, y + h, x, y + h, c, a); }, glow = (x, y, r, v) => { const B = gw.b; let o = gw.n * 6; for (const [a, d] of [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]]) { B[o++] = x + a * r / A; B[o++] = y + d * r; B[o++] = a; B[o++] = d; B[o++] = v; B[o++] = 0; } gw.n += 6; };
    const DK = [.010, .012, .018], HZ = [.075, .080, .095];
    for (const S of slices) { const i = S.i; S.sp[0] = sp.n; S.gw[0] = gw.n;
      if (i === 2) { const [x, y] = far, w = .0075 / A, h = .034; box(x - w, y - .012, w * 2, h, HZ); tri(x - w * 1.5, y + h - .012, x + w * 1.5, y + h - .012, x, y + h + .020, HZ); if (sm.far > .02 || sm.strikes > 2) glow(x, y + h - .021, .022 + .20 * sm.far, .30 + 2.6 * sm.far); }
      if (i === 5) { for (let k = 0; k < 17; k++) { const x = L.sun[0] + (hash(k + 40) - .5) * .62, w = (.013 + .012 * hash(k + 9)) / A, h = .014 + .014 * hash(k + 21), y = ridge(5, x) - .008; box(x - w, y, w * 2, h, DK); tri(x - w * 1.25, y + h, x + w * 1.25, y + h, x, y + h + w * A * .85, DK); if (hash(k + 77) < .15 + sm.warm * .85) { box(x - w * .4, y + h * .4, w * .35, h * .3, [1.6, .8, .25]); box(x + w * .15, y + h * .4, w * .35, h * .3, [1.6, .8, .25]); } } const x = L.sun[0] - .13, y = ridge(5, x) - .01; box(x - .009 / A, y, .018 / A, .060, DK); tri(x - .013 / A, y + .06, x + .013 / A, y + .06, x, y + .125, DK); }
      if (i === 1 || i === 3 || i === 7) for (let k = 0; k < (i === 7 ? 26 : 0); k++) { const x = hash(k * 3.1 + i) < .5 ? hash(k + i * 5) * .30 : 1 - hash(k + i * 5) * .30, h = (.030 + .035 * hash(k * 7.7)) * S.per * 1.3, y = ridge(i, x) - .006; for (let j = 0; j < 3; j++) tri(x - h * (.24 - j * .05) / A, y + h * j * .27, x + h * (.24 - j * .05) / A, y + h * j * .27, x, y + h * (.46 + j * .27), DK); }
      const lg = LEG.indexOf(i); if (lg >= 0 && !(sm.done && sm.peal <= 0)) for (let j = 0; j < PEOPLE; j++) { const q = sm.p - (j + .55 * hash(j + 60)) * .05; if (q < lg || q >= lg + 1) continue;
        const f = q - lg, dir = lg % 2 ? -1 : 1, u = dir > 0 ? mix(.02, .98, f) : mix(.98, .02, f), kid = j === 4, h = [.019, .030, .048, .072][lg] * (L.tall ? .86 : 1) * (kid ? .62 : .88 + .24 * hash(j + 5)), y = ridge(i, u) - h * .05, w = h / A * dir, go = sm.walk > .05, ph = sm.t * (kid ? 9 : 6.2) + j * 2, st = go ? sin(ph) : .25, bob = go ? abs(cos(ph)) * h * .03 : 0, ln = go ? .10 : .03, P = (a, v) => [u + w * (a + ln * v), y + h * v + bob * v], T3 = (a, c, d) => tri(...a, ...c, ...d, DK), hood = hash(j + 31), fl = .10 + .06 * sin(sm.t * 3 + j);
        T3(P(-.02, .42), P(.05, .42), [u + w * st * .17, y]); T3(P(-.05, .42), P(.02, .42), [u - w * st * .17, y]); // legs
        T3(P(-.17 - fl, .16), P(.13, .14), P(-.10, .80)); T3(P(.13, .14), P(.11, .78), P(-.10, .80)); T3(P(-.10, .80), P(.11, .78), P(.03, .90)); // cloak
        const hx = u + w * (.045 + ln * .9), hy = y + h * .905 + bob, r = h * .082; for (let k = 0; k < 7; k++) { const a = k / 7 * 2 * PI, d = (k + 1) / 7 * 2 * PI; tri(hx, hy, hx + cos(a) * r / A, hy + sin(a) * r * 1.12, hx + cos(d) * r / A, hy + sin(d) * r * 1.12, DK); }
        if (hood > .6) T3(P(-.10, .84), P(.06, .92), P(-.03, 1.03)); else if (hood > .3) T3(P(-.09, .955), P(.17, .955), P(.03, 1.04)); if (hood < .25) { T3(P(-.20, .45), P(-.10, .45), P(-.12, .80)); T3(P(-.24, .5), P(-.20, .78), P(-.10, .80)); }
        if (j % 3 === 1) { T3(P(-.20, .03), P(-.175, .03), P(-.20, 1.15)); T3(P(-.12, .62), P(-.12, .57), P(-.19, .60)); }
        const lx = u + w * (.27 + ln * .5), ly = y + h * .50 + bob + (go ? sin(ph + 1) * h * .012 : 0); T3(P(.05, .70), P(.06, .64), [lx, ly + h * .07]); glow(lx, ly, h * (lg === 3 ? .42 : .62) * (1 + .25 * ss(0, .4, sm.walk)), .45 + .55 * ss(0, .6, sm.walk) + .10 * sin(sm.t * 9 + j)); }
      S.sp[1] = sp.n; S.gw[1] = gw.n; }
  }

  /* ---- the tower ---- */
  const near = [0, 0];
  function writeNear() {
    const gw = V.gw; near[0] = gw.n; const glow2 = (x, y, r, v) => { const B = gw.b; let o = gw.n * 6; for (const [a, d] of [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]]) { B[o++] = (x + a * r) / W; B[o++] = 1 - (y + d * r) / H; B[o++] = a; B[o++] = d; B[o++] = v; B[o++] = 0; } gw.n += 6; };
    const g = V.fg; g.n = 0; const B = g.b, vert = (x, y, u, v, m, a, c, d) => { const o = g.n * 8; B[o] = x; B[o + 1] = y; B[o + 2] = u; B[o + 3] = v; B[o + 4] = m; B[o + 5] = a; B[o + 6] = c; B[o + 7] = d; g.n++; }, quad = (m, p, q, a = 0, c = 0, d = 0) => { for (const i of [0, 1, 2, 1, 3, 2]) vert(p[i][0], p[i][1], q[i][0], q[i][1], m, a, c, d); };
    const { cx, py, hb, R } = L, T = (a, x, y) => [cx + cos(a) * x - sin(a) * y, py + sin(a) * x + cos(a) * y], rect = (m, a, x, y, w, h, c = 0, d = 0) => quad(m, [T(a, x - w, y - h), T(a, x + w, y - h), T(a, x - w, y + h), T(a, x + w, y + h)], [[-1, -1], [1, -1], [-1, 1], [1, 1]], a, c, d);
    // birds outside
    for (const q of birds) if (!q.on) { const z = hb * .135 * q.z, f = sin(sm.t * (9 + 5 * q.s) * (q.z > .5 ? 1.3 : .8) + q.ph) * .8, a = atan2(q.vy, q.vx) * .0, x = q.age < 0 ? seat(q)[0] : q.x, y = q.age < 0 ? seat(q)[1] : q.y, P = (u, v) => [x + u * z, y + v * z], t = (p0, p1, p2) => { for (const p of [p0, p1, p2]) vert(p[0], p[1], 0, 0, 6, 0, 0, 0); }; t(P(-.35, 0), P(.35, -.06), P(.05, .12)); t(P(-.12, 0), P(-1.0, -.7 * f - .1), P(.18, .06)); t(P(-1.0, -.7 * f - .1), P(-1.5, -.35 * f + .1), P(-.3, .05)); t(P(-.12, 0), P(1.0, -.7 * f - .1), P(.18, .06)); t(P(1.0, -.7 * f - .1), P(1.5, -.35 * f + .1), P(.3, .05)); }
    const wq = R * 1.02; quad(1, [T(b.a, -wq, -wq), T(b.a, wq, -wq), T(b.a, -wq, wq), T(b.a, wq, wq)], [[-1.02, -1.02], [1.02, -1.02], [-1.02, 1.02], [1.02, 1.02]], b.a);
    // clapper: a rod and a ball that shows under the lip
    { const l = hb * 1.70, x = -sin(b.c) * l, y = cos(b.c) * l; rect(4, b.c, 0, l * .5, hb * .028, l * .5); const r = hb * .125, p = [cx + x, py + y]; quad(5, [[p[0] - r, p[1] - r], [p[0] + r, p[1] - r], [p[0] - r, p[1] + r], [p[0] + r, p[1] + r]], [[-1, -1], [1, -1], [-1, 1], [1, 1]]); rect(4, b.c, 0, l + hb * .19, hb * .035, hb * .10); }
    for (const x of [-.29, -.11, .11, .29]) rect(4, b.a, x * hb, hb * .20, hb * .040, hb * .19);
    const top = hb * .24, hh = hb * 1.50; quad(0, [T(b.a, -hb * 1.04, top), T(b.a, hb * 1.04, top), T(b.a, -hb * 1.04, top + hh * 1.05), T(b.a, hb * 1.04, top + hh * 1.05)], [[-1.04, 0], [1.04, 0], [-1.04, 1.05], [1.04, 1.05]], b.a);
    rect(4, b.a, 0, -hb * .02, hb * .56, hb * .135, 1, .3); rect(4, b.a, -hb * .36, 0, hb * .030, hb * .155); rect(4, b.a, hb * .36, 0, hb * .030, hb * .155);
    // the frame it hangs in
    for (const s of [-1, 1]) { const x0 = hb * .58, x1 = L.tall ? W : L.hw + 40; rect(4, 0, s * (x0 + x1) / 2, hb * .015, (x1 - x0) / 2, hb * .125, 1, .7); rect(4, 0, s * hb * .60, 0, hb * .055, hb * .175); }
    // the travellers' lanterns, hung on strings from the arch
    for (const [x, y, a] of lamps()) { const z = hb * .055, sw = sin(sm.t * 1.1 + x) * z * .5, r = (m, x0, y0, w, h) => quad(m, [[x0 - w, y0 - h], [x0 + w, y0 - h], [x0 - w, y0 + h], [x0 + w, y0 + h]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], 0, 0, 0); quad(4, [[x - .8, 0], [x + .8, 0], [x + sw - .8, y], [x + sw + .8, y]], [[-1, -1], [1, -1], [-1, 1], [1, 1]]); r(4, x + sw, y - z * 1.25, z * .75, z * .16); r(4, x + sw, y + z * 1.05, z * .8, z * .16); r(4, x + sw - z * .62, y, z * .07, z * 1.1); r(4, x + sw + z * .62, y, z * .07, z * 1.1); glow2(x + sw, y, z * 4.2, a * (.95 + .10 * sin(sm.t * 10 + x))); }
    // rope: up to the wheel, through the hand, down through the floor
    { const x = L.rx, off = rope.off, r = max(2.6, hb * .026), gy = L.sy + off + L.sl * .5, gx = x + rope.x, p = []; const y0 = py - 2, y1 = H + 30, n = 26; for (let i = 0; i <= n; i++) { const y = mix(y0, y1, i / n), k = y < gy ? pow(cl((y - y0) / (gy - y0)), 1.15) : pow(cl((y1 - y) / max(40, y1 - gy)), 1.3), wob = sin(y * .012 - sm.t * 9) * rope.vx * .004; p.push([x + rope.x * k + wob * sin(PI * i / n), y]); }
      const strip = (ya, yb, w, sal) => { const m = 20; let o = null; for (let i = 0; i <= m; i++) { const y = mix(ya, yb, i / m), j = cl((y - y0) / (y1 - y0) * n, 0, n - .001), q = floor(j), xx = mix(p[q][0], p[q + 1][0], j - q), ww = sal ? w * pow(sin(PI * cl(i / m, .04, .96)), .28) : w, c = [xx, y, ww]; if (o) quad(3, [[o[0] - o[2], o[1]], [o[0] + o[2], o[1]], [c[0] - c[2], c[1]], [c[0] + c[2], c[1]]], [[-1, o[1] - off], [1, o[1] - off], [-1, c[1] - off], [1, c[1] - off]], 0, sal, sm.invite || 0); o = c; } }; strip(y0, y1, r, 0); strip(L.sy + off, L.sy + off + L.sl, r * 3.1, 1); L.g = [gx, gy]; }
    quad(2, [[0, 0], [W, 0], [0, H], [W, H]], [[0, 0], [1, 0], [0, 1], [1, 1]]);
    for (const [k, q] of birds.entries()) if (k % 2 && (q.on || q.age < 0)) { const [x, y] = seat(q), z = hb * (.050 + .016 * q.s), s = q.s < .5 ? -1 : 1, hn = q.s * 7 % 1, nod = sin(sm.t * .7 + q.ph) > .93 ? .25 : 0, C = CROW.map(([u, v]) => [x + (u + (v < -.9 ? .22 * hn + nod : 0)) * z * s, y + (v < -.9 ? v * (1 - .22 * hn) + nod : v) * z]); for (let i = 0; i < C.length; i++) { const A = C[i], D = C[(i + 1) % C.length]; vert(x - .1 * z * s, y - .45 * z, 0, 0, 6, 0, 1, 0); vert(A[0], A[1], 0, 0, 6, 0, 1, 0); vert(D[0], D[1], 0, 0, 6, 0, 1, 0); } }
  }
  // lanterns the travellers hang up when they get here
  const lamps = () => { const n = sm.lamp * PEOPLE, o = []; for (let j = 0; j < PEOPLE; j++) { const a = cl(n - j); if (a <= .01) continue; const f = (j * .382 + .11) % 1, s = j % 2 ? 1 : -1, x = W / 2 + s * L.hw * (.84 - .62 * f), y = L.tall ? H * (.70 + .19 * hash(j + 2)) : H * (.58 + .29 * hash(j + 2)); o.push([x, y, a, j]); } return o; };

  let live = null; const wake = () => { sm.last = now(); live && live.wake(); }, said = () => hint.classList.add('gone'), first = () => { }, at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; if (F.id !== null) return; const [x, y] = at(e); F.id = e.pointerId; try { canvas.setPointerCapture(F.id); } catch (_) { } F.x = x; F.y = y; F.y0 = y - rope.off; if (e.pointerType === 'mouse') first(); sound.creak(); wake(); });
  canvas.addEventListener('pointermove', e => { if (e.pointerId !== F.id) return; const [x, y] = at(e); F.x = x; F.y = y; wake(); }); const up = e => { if (e.pointerId !== F.id) return; F.id = null; if (e.type === 'pointerup') first(); wake(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let key = false; addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || /^(A|BUTTON)$/.test(e.target.tagName) && /^(Enter| )$/.test(e.key)) return; const k = e.key.toLowerCase(); if (k === ' ' || k === 'arrowdown' || k === 'enter') { e.preventDefault(); if (!key && F.id === null) { key = true; F.id = 'key'; F.x = L.rx; F.y0 = -rope.off; F.y = L.R * .9; first(); } wake(); } else if (k === 'm') $('sound').click(); });
  addEventListener('keyup', () => { if (key) { key = false; F.id = null; wake(); } }); addEventListener('blur', () => { key = false; F.id = null; });
  music.button($('sound')); $('sound').addEventListener('click', () => wake());

  function paint() {
    L.sunNow = [L.sun[0], mix(L.sun[1], L.uh + .035, ss(.35, 1, sm.warm))]; sm.invite = sm.strikes < 2 ? .5 + .5 * sin(sm.t * 2.6) : 0; writeFar(); writeNear(); const ps = new Float32Array(V.NP * 4); pulses.forEach((p, i) => ps.set(p, i * 4)); const fl = 1 + .06 * sin(sm.t * 11) * sin(sm.t * 7.3);
    V.draw({ W: [W, H], S: L.S, t: sm.t, asp: L.asp, sun: L.sunNow, warm: sm.warm, slices, pulse: ps, arch: L.arch, sides: L.sides, sill: L.sill, lampAt: [L.cx - L.hw * .55, L.sill - L.hb * .2, 0, sm.lamp * .55 * fl], hum: sm.hum, veil: .06, near: [near[0], V.gw.n] });
  }
  live = Live({ canvas, maxDpr: 2, maxPixels: 1.6e6, resize: layout, pace() { return F.id === null && abs(b.v) < .05 && abs(b.a) < .05 && b.since > 6 ? 42 : 0; },
    frame(dt) { if (still) { step(1 / 60); paint(); return now() - sm.last < 6000 || abs(b.v) > .12; } step(dt); paint(); const go = now() - sm.last < 30000 || sm.peal > 0; if (!go) sound.rest(true); return go; } });
  sm.last = now(); live.wake(); addEventListener('pageshow', wake); addEventListener('focus', wake); document.addEventListener('visibilitychange', () => sound.rest(document.hidden));
  window.__demo = { music, V, b, sm, engine: { live }, sound, rope: () => L.g, L: () => L, ring(n) { for (let i = 0; i < n * 60; i++) { if (abs(b.a) < 1.7) b.v += sign(b.v || 1) * .03; step(1 / 60); } wake(); }, step(s) { for (let i = 0; i < s * 60; i++) step(1 / 60); wake(); } };
})();
