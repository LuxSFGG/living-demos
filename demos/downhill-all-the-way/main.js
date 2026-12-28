/* main.js - the director: marbles, the turning of the building, the keeper, finger, keys, sleep. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), canvas = $('#stage'), hint = $('#hint'), who = $('#who'), Q = new URLSearchParams(location.search), hand = Q.has('hand'), calmer = matchMedia('(prefers-reduced-motion:reduce)');
  const { sin, cos, min, max, abs, exp, hypot, PI, sqrt, floor } = Math, random = () => Math.random(), rr = (a, b) => a + random() * (b - a), clamp = (v, a, b) => min(b, max(a, v)), ease = x => (x = clamp(x, 0, 1), x * x * (3 - 2 * x)), snd = (...a) => window.Sound && Sound.play(...a);
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance' }), still = () => document.body.classList.add('still'); if (!gl) return still();
  const small = min(screen.width, screen.height) < 600 || matchMedia('(pointer:coarse)').matches, { PATH, N, D, FALL, ELEV, STEP, WIDE, PLAN, ROUND, M } = House, HOME = PI / 4;
  let B, scene; try { B = House.build(); scene = Scene(gl, B, small); } catch (e) { console.error(e.message.slice(0, 1500)); return still(); }
  const cam = scene.cam, CAP = 64, SUNK = 170, G1 = 34, G2 = 7.5;
  const S = { t: 0, slow: 1, idle: 0, auto: 1, lost: 0, told: '', az: 0, el: 0, vaz: 0, vel: 0, hold: 0, home: 1, was: 1, empty: 0, show: 0, showT: 0, round: 0, touched: 0 }, balls = [], sunk = [], drops = [], rings = new Float32Array(64), later = []; let ringI = 0, keeper = null;

  // ---- the ground under everything ----
  const fr = v => v - floor(v), h2 = (x, y) => { x = fr(x * .1031); y = fr(y * .1030); const d = x * (y + 33.33) + y * (x + 33.33); x += d; y += d; return fr((x + y) * x); }, n2 = (x, y) => { const i = floor(x), j = floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };
  const dist = (x, z) => { let m = 10; for (const r of PLAN) { const a = max(r[0] - x, x - r[2]), b = max(r[1] - z, z - r[3]); m = min(m, a > 0 && b > 0 ? hypot(a, b) : max(a, b)); } for (const r of ROUND) m = min(m, hypot(x - r[0], z - r[1]) - r[2]); return max(0, m); };
  const bed = (x, z) => { const d = dist(x, z), s = ease((d - .5) / 9.5), q = ease((d - 1) / 6); return -(1.35 + 7.5 * s + 3.2 * (n2(x * .2 + 3, z * .2 + 3) - .4) * q + .22 * n2(x * 1.1, z * 1.1)); };

  // ---- marbles ----
  const true_ = () => abs(S.az) < .021 && abs(S.el) < .021;                       // the picture is right: then the picture counts
  const spot = (i, lane, along = 0) => { const p = PATH[i], k = lane * (WIDE / 2 - .42); return p.land ? [p.x + lane * .3, p.y + .02, p.z + lane * .3] : [p.x + (p.dz ? k : 0) + p.dx * along, p.y + .02, p.z + (p.dx ? k : 0) + p.dz * along]; };
  function add(i, lane, from) { if (balls.length >= CAP) return null; const r = balls.length < 6 ? .3 : rr(.235, .3), b = { st: 'hop', i, lane, r, p: [0, 0, 0], v: [0, 0, 0], q: [0, 0, 0, 1], w: [0, 0, 0], g: G1, pace: rr(.95, 1.07), age: 0 }, to = spot(i, lane); to[1] += r; const f = from || [to[0], to[1] + 3.2, to[2]]; aim(b, f, to, from ? .28 : sqrt(2 * 3.2 / G1)); if (!from) b.v[1] = 0; const a = random() * 6; b.q = [sin(a) * .7, 0, cos(a) * .7, .714]; const l = hypot(...b.q); b.q = b.q.map(v => v / l); balls.push(b); return b; }
  function aim(b, f, to, T) { b.p = f.slice(); b.v = [(to[0] - f[0]) / T, (to[1] - f[1]) / T + b.g * T / 2, (to[2] - f[2]) / T]; b.T = T; b.k = 0; b.to = to; const h = hypot(b.v[0], b.v[2]) || 1, s = min(9, h / b.r * .55 + 1); b.w = [b.v[2] / h * s, 0, -b.v[0] / h * s]; }
  function next(b) {                                                              // it stands on step b.i and wants to go on
    const last = b.i === N - 1, j = last ? 0 : b.i + 1; let best = b.lane, far = -1; const T = (PATH[b.i].land || PATH[j].land ? .285 : .245) * (balls.length > 3 ? b.pace : 1);
    if (balls.length > 1) for (let k = 0; k < 8; k++) { const c = k ? clamp(b.lane + rr(-1, 1) * .9, -1, 1) : clamp(b.lane * .9, -1, 1), al = rr(-.2, .2), q = spot(j, c, al); let m = 9; for (const o of balls) if (o !== b && o.st === 'hop' && (o.i === j || o.i === (j + 1) % N || o.i === b.i)) { const dt = o.i === j ? o.T - o.k - T : 0; if (abs(dt) < .2) m = min(m, hypot(o.to[0] - q[0], o.to[2] - q[2])); } if (m > far) { far = m; best = c; b.al = al; } } else { best = clamp(b.lane * .8 + rr(-.18, .18), -.6, .6); b.al = 0; }
    b.lane = best; const to = spot(j, best, b.al || 0); to[1] += b.r; const f = b.p.slice(); if (last) { to[0] -= D; to[1] -= FALL; to[2] -= D; } aim(b, f, to, T); b.i = j; b.over = last; if (last) b.v[1] += .2;
  }
  function twin(b) { if (!S.auto || balls.length >= CAP) return; later.push([rr(.09, .2), () => { const c = add(b.i, clamp(b.lane + (b.lane > 0 ? -.8 : .8), -1, 1), [b.p0[0], b.p0[1], b.p0[2]]); if (c) c.q = b.q.map((v, i) => i % 2 ? v : -v); }]); }
  const ring = (x, z, a) => { rings.set([x, z, 0, a], ringI * 4); ringI = (ringI + 1) % 16; };
  function splash(b) { const [x, , z] = b.p; ring(x, z, 1); const n = balls.length > 24 ? 15 : 30; for (let i = 0; i < n && drops.length < 400; i++) { const a = random() * 2 * PI, k = random(), s = rr(.3, 1.7) * (1.2 - k * .8), up = 2 + 6 * k * k + rr(0, 1); drops.push({ p: [x + cos(a) * .15, .05, z + sin(a) * .15], v: [cos(a) * s, up, sin(a) * s], r: rr(.035, .13) * (1.15 - k * .5), a: 1 }); } snd('splash', balls.length > 24 ? .35 : .8, { pan: clamp((x - z) / 20, -1, 1) }); }
  function caught(b) {                                                            // the lie holds again: is there a step under it in the picture?
    const sc = p => [p[0] * cam.R[0] + p[1] * cam.R[1] + p[2] * cam.R[2], p[0] * cam.U[0] + p[1] * cam.U[1] + p[2] * cam.U[2]], a = sc(b.p); let best = null, m = 5.5;
    for (let i = 0; i < N; i++) { const q = spot(i, b.lane * .5); q[1] += b.r; const c = sc(q), dy = a[1] - c[1], dx = abs(a[0] - c[0]); if (dy < -1.3) continue; const s = dx * 2.2 + abs(dy); if (s < m) { m = s; best = [i, q]; } }
    if (!best) return false; const [i, q] = best, V = cam.V, k = (q[0] - b.p[0]) * V[0] + (q[1] - b.p[1]) * V[1] + (q[2] - b.p[2]) * V[2] + .5; b.p = b.p.map((v, j) => v + V[j] * k); b.g = G1; b.st = 'hop'; b.i = i; b.over = false; aim(b, b.p, q, .26); return true;
  }
  function roll(b, dt) { const [x, y, z, w] = b.q, [a, c, d] = b.w, h = dt / 2; const q = [x + h * (a * w + c * z - d * y), y + h * (c * w + d * x - a * z), z + h * (d * w + a * y - c * x), w - h * (a * x + c * y + d * z)], l = hypot(...q); b.q = q.map(v => v / l); }
  // elbow room: two that would touch each move the place where they will come down, or, falling, simply give way
  function apart(dt) {
    for (let i = 1; i < balls.length; i++) { const a = balls[i]; for (let j = 0; j < i; j++) { const b = balls[j], y = a.p[1] - b.p[1], R = a.r + b.r + .02; if (y > R || y < -R) continue; let x = a.p[0] - b.p[0], z = a.p[2] - b.p[2], d = x * x + y * y + z * z; if (d > R * R) continue; d = sqrt(d); let h = hypot(x, z); if (h < .02) { x = .02 * (i & 1 ? 1 : -1); z = .014; h = .025; } const k = (R - d) * .5 * min(1, dt * 26) / h; push(a, x * k, z * k); push(b, -x * k, -z * k); } }
  }
  function push(b, x, z) {
    if (b.st === 'fall') { b.p[0] += x; b.p[2] += z; b.v[0] += x * 5; b.v[2] += z * 5; return; }
    const p = PATH[b.i], o = b.over ? D : 0, hx = (p.dx && !p.land ? .5 : .8) - b.r * .75, hz = (p.dz && !p.land ? .5 : .8) - b.r * .75, left = b.T - b.k; b.p[0] += x; b.p[2] += z; b.to[0] = clamp(b.to[0] + x * 1.6, p.x - o - hx, p.x - o + hx); b.to[2] = clamp(b.to[2] + z * 1.6, p.z - o - hz, p.z - o + hz); if (left > .02) { b.v[0] = (b.to[0] - b.p[0]) / left; b.v[2] = (b.to[2] - b.p[2]) / left; }
  }
  function step(dt, right) {
    for (let i = later.length; i--;) if ((later[i][0] -= dt) <= 0) later.splice(i, 1)[0][1]();
    for (let i = balls.length; i--;) { const b = balls[i]; roll(b, dt); b.age += dt;
      if (b.st === 'hop') { b.k += dt; const k = min(dt, dt); b.p[0] += b.v[0] * k; b.p[2] += b.v[2] * k; b.p[1] += b.v[1] * k - b.g * k * k / 2; b.v[1] -= b.g * k;
        if (b.over && b.k > b.T * .3) { if (right) { b.p[0] += D; b.p[1] += FALL; b.p[2] += D; b.to = [b.to[0] + D, b.to[1] + FALL, b.to[2] + D]; b.over = false; b.p0 = b.p.slice(); twin(b); S.round++; } else { b.st = 'fall'; b.g = G2; b.v = [b.v[0] * .33, 1.5, b.v[2] * .33]; snd('off', .5); } }
        if (b.st === 'hop' && b.k >= b.T - 1e-4) { b.p[1] = b.to[1]; b.v[1] = 0; if (b.over) { b.over = false; } snd('step', balls.length > 12 ? .28 : .62, { rate: 1 + (N / 2 - b.i) * .006, pan: clamp((b.p[0] - b.p[2] + 2.7) / 9, -1, 1) }); next(b); } }
      else if (b.st === 'fall') { if (right && !S.was && !S.noCatch && caught(b)) { snd('step', .7); continue; } b.v[1] -= b.g * dt; for (let k = 0; k < 3; k++) b.p[k] += b.v[k] * dt; if (b.p[1] < .1) { splash(b); balls.splice(i, 1); b.st = 'sink'; b.v = [b.v[0] * .4 + rr(-.5, .5), -3.6, b.v[2] * .4 + rr(-.3, .7)]; sunk.push(b); if (sunk.length > SUNK) sunk.shift(); S.lost++; } } }
    apart(dt);
    for (const b of sunk) if (b.st === 'sink') { roll(b, dt * .4); const e = exp(-dt * 1.7); b.v[0] *= e; b.v[2] *= e; b.v[1] += (-1.5 - b.v[1]) * (1 - e); for (let k = 0; k < 3; k++) b.p[k] += b.v[k] * dt; let g = bed(b.p[0], b.p[2]) + b.r * .8; for (const o of sunk) if (o.st === 'rest') { const x = b.p[0] - o.p[0], z = b.p[2] - o.p[2], d = hypot(x, z); if (d < .58 && b.p[1] < o.p[1] + .55 && b.p[1] > o.p[1] - .2) { const k = (.58 - d) * 6 * dt / (d + .05); b.p[0] += x * k; b.p[2] += z * k; if (d < .3) g = max(g, o.p[1] + .45); } } if (b.p[1] < g) { b.p[1] = g; b.n = (b.n || 0) + dt; if (b.n > .5) b.st = 'rest'; } }
    for (let i = drops.length; i--;) { const d = drops[i]; d.v[1] -= 13 * dt; for (let k = 0; k < 3; k++) d.p[k] += d.v[k] * dt; if (d.p[1] < 0) drops.splice(i, 1); }
    for (let i = 0; i < 16; i++) if (rings[i * 4 + 3] > 0) { rings[i * 4 + 2] += dt; if (rings[i * 4 + 2] > 4) rings[i * 4 + 3] = 0; }
  }

  // ---- the keeper: for him the wall is the floor. He brings one marble and puts it on step 6 ----
  const HATCH = [-4.55, 9.42], EDGE = [-4.3, 11.0];
  function keep(dt) {
    const K = keeper; if (!K) return; K.t += dt; const t = K.t, a = ease(t / .7), w = clamp((t - .8) / 1.5, 0, 1), give = ease((t - 2.35) / .35), back = clamp((t - 3.5) / 1.4, 0, 1), down = ease((t - 4.95) / .6), k = w * (1 - back);
    const x = HATCH[0] + (EDGE[0] - HATCH[0]) * k, y = HATCH[1] + (EDGE[1] - HATCH[1]) * k, lift = -2.3 * (1 - a) - 1.7 * down, walking = (w > 0 && w < 1) || (back > 0 && back < 1), f = t * 9.5, bob = walking ? abs(sin(f)) * .025 : 0, wave = t > 2.95 && t < 3.5 ? 1 : 0;
    // his up is away from the wall, he looks up along it; on the way back he turns round
    const turn = PI * ease((t - 3.45) / .25) * (1), dx = (EDGE[0] - HATCH[0]), dy = (EDGE[1] - HATCH[1]), l = hypot(dx, dy); let F = [dx / l, dy / l]; F = [F[0] * cos(turn) - F[1] * sin(turn), F[0] * sin(turn) + F[1] * cos(turn)]; const R = [F[1], -F[0]], s = 1.5;   // F: ahead on the wall, R = up x F
    K.m = new Float32Array([-R[0] * s, -R[1] * s, 0, 0, 0, 0, s, 0, F[0] * s, F[1] * s, 0, 0, x, y, 3.1 + lift + bob, 1]); K.step = walking ? sin(f) * .6 : 0; K.bend = .75 * give * (1 - ease((t - 2.95) / .3)); const hold = t < 2.72 ? -2.95 + 1.75 * give : 0; K.arm = [hold || (walking ? sin(f) * .5 : -.1), hold || (wave ? -2.7 + .35 * sin(t * 16) : walking ? -sin(f) * .5 : -.1)];
    const r = .3; K.ball = t < 2.72 ? (() => { const fw = (.06 + .46 * give) * s, up = (1.24 - .84 * give) * s; return [x + F[0] * fw, y + F[1] * fw + .02, 3.1 + lift + bob + up]; })() : null;
    if (!K.ball && !K.gave) { K.gave = 1; const p = K.last; add(6, .1, p); S.empty = 0; snd('step', .7); } else if (K.ball) K.last = K.ball.slice(); if (walking && floor(f / PI) !== K.f) { K.f = floor(f / PI); snd('foot', .35); }
    if (t > 5.6) keeper = null;
  }

  // ---- turning the building; left alone it always turns back to where the picture is right ----
  function turn(dt) {
    if (G && G.turn) { const k = 1 - exp(-dt * 22); let a = G.az, e = G.el; if (hypot(a, e) < .045) a = e = 0; S.az += (a - S.az) * k; S.el += (e - S.el) * k; S.vaz = S.vel = 0; S.hold = 0; }
    else if (S.show) { S.showT += dt; const t = S.showT, a = ease(t / 1.1) * (1 - ease((t - 6.3) / 1.3)); S.az = .95 * a; S.el = .16 * a; if (t > 7.7) { S.show = 0; S.az = S.el = 0; } }
    else if (!S.free) { S.hold += dt; const near = hypot(S.az, S.el) < .16; if (near || S.hold > 1.5) { const w = near ? 13 : 5.2; for (let n = 0; n < 2; n++) { S.vaz += (-S.az * w * w - 2 * w * S.vaz) * dt / 2; S.az += S.vaz * dt / 2; S.vel += (-S.el * w * w - 2 * w * S.vel) * dt / 2; S.el += S.vel * dt / 2; } if (hypot(S.az, S.el) < .0015) S.az = S.el = S.vaz = S.vel = 0; } }
    if (S.az > PI) S.az -= 2 * PI; if (S.az < -PI) S.az += 2 * PI; cam.az = HOME + S.az; cam.el = clamp(ELEV + S.el, .45, 1.45); scene.view(); return true_();
  }
  function tick(dt) {
    const quiet = calmer.matches; S.idle += dt; const asleep = S.idle > (quiet ? 7 : 100) && !S.show && !keeper; S.slow += ((asleep ? 0 : 1) - S.slow) * (1 - exp(-dt * (asleep ? 1.6 : 7))); const d = dt * S.slow; S.t += d;
    const right = turn(dt); step(d, right); S.was = right; keep(d);
    if (!balls.length && !keeper && !later.length) { S.empty += d; if (S.empty > 1.1 && !S.noKeeper) keeper = { t: 0, f: -1 }; }
    if (S.auto && !hand && !quiet && !G && !S.show && balls.length >= 48 && S.idle > 9) { S.manyT = (S.manyT || 0) + d; if (S.manyT > 5) { S.manyT = 0; S.show = 1; S.showT = 0; } }
    if (G && !G.turn && performance.now() - G.t0 > 330 && !hand) pour(d, G.x, G.y);
    return S.slow > .02 || !asleep;
  }
  // marbles from the finger: they fall on the step nearest to it
  let pourT = 0; function under(x, y) { const X = x * cam.hw + cam.cx, Y = y * cam.hh + cam.cy; let m = 1e9, b = 0; for (let i = 0; i < N; i++) { const p = PATH[i], q = [p.x - cam.P[0], p.y - cam.P[1], p.z - cam.P[2]], a = q[0] * cam.R[0] + q[2] * cam.R[2], c = q[0] * cam.U[0] + q[1] * cam.U[1] + q[2] * cam.U[2], d = hypot(a - X, c - Y); if (d < m) { m = d; b = i; } } return b; }
  function pour(dt, x, y, rate = 26) { pourT += dt * rate; while (pourT > 1) { pourT--; add((under(x, y) + floor(rr(-2, 3)) + N) % N, rr(-1, 1)); } }
  let bw = 1, bh = 1, cw = 1, ch = 1;
  function frame() { const a = bw / bh; if (S.frame) return S.frame(a); const w = a > 1.25 ? 0 : 1; cam.hh = max(6.5, 5.9 / a); cam.hw = cam.hh * a; cam.cx = -.8 - .6 * w; cam.cy = .55 - (cam.hh - 6.5) * .42; }
  const LB = [], LL = [], LD = [], DR = { balls: LB, blobs: LL, drops: LD, ring: rings };
  function draw() {
    frame(); LB.length = LL.length = LD.length = 0; const one = (b, dark) => { LB.push(b.p[0], b.p[1], b.p[2], b.r, b.q[0], b.q[1], b.q[2], b.q[3]); if (dark !== undefined) { const gap = max(0, b.p[1] - b.r - dark); LL.push(b.p[0], dark + .012, b.p[2], b.r * (1.05 + gap * .8), .85 * exp(-gap * 5.5), (b.r + gap) / (b.r * (1.05 + gap * .8)), exp(-gap * 2.6), 0); } };
    for (const b of balls) { let g; if (b.st === 'hop') { const f = b.i ? b.i - 1 : 0, y0 = b.over ? PATH[N - 1].y : PATH[b.i].y + (b.k < b.T * .48 && b.i ? STEP : 0); g = y0 + .02; if (b.p[1] - b.r < g - .1) g = undefined; } one(b, g); } for (const b of sunk) one(b); if (keeper && keeper.ball) LB.push(...keeper.ball, .3, 0, 0, .38, .925);
    for (const d of drops) LD.push(d.p[0], d.p[1], d.p[2], d.r, .85, 0, 0, 0); DR.t = S.t; DR.keeper = keeper && keeper.m ? keeper : null; scene.draw(bw, bh, DR);
  }

  // ---- finger, mouse, keys ----
  let G = null; const nd = e => [e.clientX / cw * 2 - 1, 1 - e.clientY / ch * 2], wake = () => { S.idle = 0; live.wake(); }, say = () => { if (!S.touched) { S.touched = 1; hint.classList.add('gone'); } };
  canvas.addEventListener('pointerdown', e => { if (e.button || G) return; e.preventDefault(); canvas.focus({ preventScroll: true }); try { canvas.setPointerCapture(e.pointerId); } catch (_) { } const [x, y] = nd(e); S.show = 0; G = { id: e.pointerId, x, y, sx: e.clientX, sy: e.clientY, a0: S.az, e0: S.el, az: S.az, el: S.el, t0: performance.now(), turn: 0 }; pourT = 0; wake(); });
  canvas.addEventListener('pointermove', e => { if (!G || e.pointerId !== G.id) return; const dx = e.clientX - G.sx, dy = e.clientY - G.sy;[G.x, G.y] = nd(e); if (!G.turn && hypot(dx, dy) > 7) { G.turn = 1; say(); } if (G.turn) { G.az = G.a0 - dx / min(cw, 900) * 3.4; G.el = clamp(G.e0 + dy / ch * 1.6, -.36, .55); } wake(); });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, e => { if (!G || e.pointerId !== G.id) return; const g = G; G = null; if (!g.turn && k === 'pointerup' && performance.now() - g.t0 < 330) { say(); add(under(g.x, g.y), rr(-.6, .6)); } wake(); });
  addEventListener('keydown', e => { if (e.target !== canvas && e.target !== document.body) return; const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (a) { S.show = 0; S.hold = 0; S.vaz = S.vel = 0; S.az += a[0] * .16; S.el = clamp(S.el + a[1] * .08, -.36, .55); if (hypot(S.az, S.el) > .2) S.hold = 0; } else if (e.key === ' ' || e.key === 'Enter') { add(e.repeat ? floor(random() * N) : 3, rr(-.6, .6)); } else return; e.preventDefault(); say(); wake(); });

  function words() { const n = balls.length, w = keeper ? 'He has found you another one' : n && !S.lost ? (n === 1 ? 'One marble' : n + ' marbles') : `You have lost ${S.lost === 1 ? 'a marble' : S.lost + ' marbles'}`; if (w !== S.told) who.textContent = S.told = w; }
  if (!hand) add(2, 0);
  const live = Live({ canvas, maxDpr: 2, maxPixels: window.FILM || (small ? 1.15e6 : 2.2e6), busy: () => S.t < .6, resize(w, h) { cw = w; ch = h; bw = canvas.width; bh = canvas.height; }, frame(dt) { if (!S.ready) return false; const go = tick(dt); draw(); words(); document.body.classList.add('on'); return go; }, lost: still });
  window.Marble = { S, cam, balls, sunk, drops, live, tick, draw, add, pour, under, true_, spot, rings, later, get keeper() { return keeper; }, set keeper(v) { keeper = v; }, set G(v) { G = v; } };
  if (hand) live.hold(true);
  const img = async f => { const i = new Image(); i.src = f; await i.decode(); return i; };
  Promise.all([img('light.webp'), img('dots.webp')]).then(([a, b]) => { scene.light(a, b); S.ready = 1; B.V = B.I = B.charts = B.dots = null; Marble.ready = 1; live.wake(); }).catch(e => { console.error(e); still(); });
})();
