/* shape.js - who is knitted, and from what. Everything here is a tube: eight points of a spine with a width and a height,
   knitted round and round in rows of stitches. "How far undone" is one number for the whole world; each part gets its share of it. */
(() => {
  'use strict';
  const { sin, cos, sqrt, min, max, abs, floor, round, hypot, PI, cbrt } = Math, TAU = 2 * PI, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => (t = clamp(t)) * t * (3 - 2 * t);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const RED = [.50, .035, .016], CREAM = [.74, .62, .44], SNOW = [.62, .68, .74], GREEN = [.018, .125, .075], GOLD = [.92, .56, .12], NIGHT = [.0085, .030, .110], FLOOR = -1.05;
  const parts = [], by = {};
  function part(k, o) { const p = Object.assign({ k, P: new Float32Array(32), Q: new Float32Array(8), up: [0, 1, 0], ca: .02, cb: .02, w: .062, h: .052, f0: 0, f1: TAU, col: RED, col2: RED, pat: 0, U: 0, act: 0, fv: 0, off: 0, glow: 0 }, o); parts.push(p); by[k] = p; return p; }
  part('tail', { up: [1, 0, 0], w: .045, h: .045, ca: .15 });
  part('body', { ca: .16, cb: .1 });
  for (const s of ['L', 'R']) part('ear' + s, { up: [1, 0, 0], ca: .3, cb: .1, w: .055, h: .048 });
  for (const s of ['L', 'R']) part('tusk' + s, { col: CREAM, col2: CREAM, ca: .1, w: .042, h: .042 });
  part('trunk', { up: [1, 0, 0], ca: .06, w: .05, h: .046 });
  part('head', { ca: .1, cb: .05 });
  for (const s of ['a', 'b', 'c', 'd']) part('leg' + s, { up: [1, 0, 0], cb: .09, w: .058, h: .05, pat: 2, col2: [.17, .012, .010] });
  const TREES = [[-.40, -2.05, 1.75], [-.17, -2.5, 1.4], [.11, -2.2, 1.95], [.36, -1.7, 1.45], [.55, -2.3, 1.7], [-.60, -1.6, 1.3], [.70, 1.05, .8]];
  TREES.forEach((_, i) => part('tree' + i, { ca: .02, cb: .03, w: .078, h: .07, col: GREEN, col2: SNOW, pat: 3 }));
  const HR = 6.2, HF = .67;
  part('hill', { ca: -1, cb: -1, w: .125, h: .105, f0: PI / 2 - HF, f1: PI / 2 + HF, cols: 68, col: SNOW, col2: [.30, .44, .60], pat: 4 });
  part('moon', { ca: .5, cb: .5, w: .15, h: .13, col: GOLD, col2: [.95, .72, .30], glow: 1 });
  part('core', { ca: .5, cb: .5, w: 0, col: RED });

  const put = (p, i, x, y, z, a, b) => { p.P[i * 4] = x; p.P[i * 4 + 1] = y; p.P[i * 4 + 2] = z; p.P[i * 4 + 3] = a; p.Q[i] = b; };
  // a point on a part: s along the spine, f round it (the same sum as in the shader)
  function surf(p, s, f, flare = 0) {
    const x = clamp(s) * 7, i = min(floor(x), 6), t = x - i, t2 = t * t, t3 = t2 * t, w = [-.5 * t + t2 - .5 * t3, 1 - 2.5 * t2 + 1.5 * t3, .5 * t + 2 * t2 - 1.5 * t3, .5 * t3 - .5 * t2], d = [-.5 + 2 * t - 1.5 * t2, -5 * t + 4.5 * t2, .5 + 4 * t - 4.5 * t2, 1.5 * t2 - t];
    const g = (A, n, k, j) => j < 0 ? 2 * A[k] - A[n + k] : j > 7 ? 2 * A[7 * n + k] - A[6 * n + k] : A[j * n + k], q = [0, 0, 0, 0, 0], T = [0, 0, 0];
    for (let m = 0; m < 4; m++) { const j = i - 1 + m; for (let k = 0; k < 4; k++) q[k] += w[m] * g(p.P, 4, k, j); q[4] += w[m] * g(p.Q, 1, 0, j); for (let k = 0; k < 3; k++) T[k] += d[m] * g(p.P, 4, k, j); }
    const t0 = unit(T), X = unit(cross(p.up, t0)), Y = cross(t0, X); let c = 1; if (s < p.ca) c = sqrt(max(0, 1 - (1 - s / p.ca) ** 2)); if (1 - s < p.cb) c = min(c, sqrt(max(0, 1 - (1 - (1 - s) / p.cb) ** 2)));
    const a = (q[3] + flare) * c * cos(f), b = (q[4] + flare) * c * sin(f); return [q[0] + X[0] * a + Y[0] * b, q[1] + X[1] * a + Y[1] * b, q[2] + X[2] * a + Y[2] * b];
  }

  // ---- how they stand and move. M: gait (turns), amp, yaw and pitch of the head, bob, t; at: size, turn, place ----
  const HZ = [2.45, 2.1, 1.5, .8, 0, -1.0, -2.1, -3.1], HD = [1.35, .8, .30, .06, 0, .04, .34, 1.15];
  const HILL = x => sqrt(max(0, HR * HR - x * x)) - HR;
  function mammoth(M, at) {
    const cy = cos(at.yaw), sy = sin(at.yaw), k = at.size, g = (x, y, z) => [at.x + k * (x * cy + z * sy), at.y + k * y, at.z + k * (z * cy - x * sy)], dir = v => unit([v[0] * cy + v[2] * sy, v[1], v[2] * cy - v[0] * sy]);
    const G = M.gait, A = M.amp, bob = A * .035 * cos(4 * PI * G) + M.breath * .008 - M.crouch * .10, roll = A * .03 * sin(TAU * G), sp = (p, i, q, a, b) => put(p, i, ...g(...q), a * k, b * k), B = by.body;
    const bx = [-1.03, -.95, -.72, -.40, -.06, .26, .50, .68], byy = [.98, .99, 1.02, 1.08, 1.18, 1.29, 1.35, 1.37], ru = [.30, .41, .49, .55, .61, .64, .53, .38], rs = [.30, .39, .46, .50, .50, .47, .40, .32];
    for (let i = 0; i < 8; i++) sp(B, i, [bx[i], byy[i] + bob * (1 + .3 * sin(i * .5)), roll * (i - 3.5) * .25], rs[i], ru[i]); B.up = [0, 1, 0];
    const T = by.tail, wag = sin(TAU * G * 2) * .10 * (A + .3) + M.wag; for (let i = 0; i < 8; i++) { const t = 1 - i / 7; sp(T, i, [-1.06 - .20 * sin(t * 2), 1.08 + bob - .52 * t * t - .02 * t, wag * t * t], .05 - .012 * t, .05 - .012 * t); } T.up = dir([1, 0, 0]);
    // legs: the foot pushes back along the ground, then swings forward
    M.feet = []; ['a', 'b', 'c', 'd'].forEach((n, j) => {
      const front = j > 1, side = j & 1 ? 1 : -1, ph = ((G + [0, .5, .52, .02][j]) % 1 + 1) % 1, st = .27 * A, L = by['leg' + n], hx = front ? .30 : -.66, hz = side * .27; let fx, up; if (ph < .5) { fx = mix(st, -st, ph * 2); up = 0; } else { const u = (ph - .5) * 2; fx = mix(-st, st, ease(u)); up = sin(PI * u); }
      const gy = at.flat ? 0 : HILL((hx + fx) * 1), fy = gy + up * .20 * A, hy = .98 + bob, kx = hx + fx * .45 + up * .13 * A + .03, ky = mix(fy, hy, .47), R = [.20, .205, .195, .175, .165, .165, .185, .20];
      for (let i = 0; i < 8; i++) { const t = i / 7, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t, ox = up * .06 * A * (i === 7 ? -1 : 0); sp(L, i, [a * hx + b * (kx * 2 - (hx + hx + fx) / 2) + c * (hx + fx) + ox + (i > 5 ? .02 * (i - 5) : 0), a * hy + b * (ky * 2 - (hy + fy) / 2) + c * fy, hz * (1 + .06 * t)], R[i], R[i]); }
      L.up = dir([1, 0, 0]); M.feet.push([...g(hx + fx, fy, hz), up]);
    });
    // the head turns round the neck and takes trunk, tusks, ears and eyes along
    const hy = M.yaw, hp = M.pitch + A * .05 * sin(4 * PI * G + .8), a = cos(hp), b = sin(hp), c = cos(hy), d = sin(hy), H = (x, y, z) => { const x1 = x * a - y * b, y1 = x * b + y * a; return g(.66 + x1 * c - z * d, 1.44 + bob * 1.2 + y1, x1 * d + z * c); }, HD = v => { const o = H(0, 0, 0), q = H(...v); return unit([q[0] - o[0], q[1] - o[1], q[2] - o[2]]); }, hs = (p, i, x, y, z, r1, r2) => put(p, i, ...H(x, y, z), r1 * k, r2 * k);
    const hx = [-.12, .02, .16, .30, .43, .54, .62, .67], hyy = [.02, .09, .15, .16, .10, -.01, -.14, -.27], h1 = [.26, .34, .39, .40, .36, .30, .23, .17], h2 = [.28, .40, .50, .50, .42, .33, .25, .18];
    for (let i = 0; i < 8; i++) hs(by.head, i, hx[i], hyy[i], 0, h1[i], h2[i]); by.head.up = HD([0, 1, 0]);
    const tx = [1.10, 1.02, .90, .82, .80, .79, .74, .62], ty = [-1.10, -1.19, -1.18, -1.04, -.84, -.62, -.40, -.18], tr = [.072, .078, .086, .098, .112, .128, .15, .175]; for (let i = 0; i < 8; i++) { const u = 1 - i / 7, q = u * u, l = M.lift, sw = (sin(TAU * G + u * 2.2) * .13 * (A + .25) + sin(M.t * .9 - u * 2) * .06) * q; hs(by.trunk, i, mix(tx[i] + sin(TAU * G * 2 - u * 2) * .05 * A * q, .62 + .95 * u - .1 * q, l), mix(ty[i], -.18 - .30 * u + 1.35 * u * u, l), sw, tr[i], tr[i]); } by.trunk.up = HD([1, 0, 0]);
    [-1, 1].forEach((s, j) => {
      const t = by[j ? 'tuskR' : 'tuskL'], X = [1.44, 1.55, 1.56, 1.42, 1.16, .88, .66, .50], Y = [.14, -.02, -.26, -.50, -.62, -.58, -.42, -.20], Z = [.10, .16, .26, .35, .40, .37, .29, .20], R = [.030, .042, .052, .061, .069, .076, .082, .086]; for (let i = 0; i < 8; i++) hs(t, i, X[i], Y[i], Z[i] * s, R[i], R[i]); t.up = HD([0, 0, 1]);
      const e = by[j ? 'earR' : 'earL'], fl = .16 * A * sin(4 * PI * G + 1) + M.flap; for (let i = 0; i < 8; i++) { const u = 1 - i / 7; hs(e, i, .12 - .17 * u, .22 - .34 * u * u, s * (.34 + (.30 + fl) * u - .08 * u * u), .20 * (1 - .15 * u), .042); } e.up = HD([1, .3, s * .75]);
    });
    M.eyes = [H(.50, .20, -.275), H(.50, .20, .275)]; M.face = HD([1, .1, 0]); M.side = HD([0, 0, 1]); M.rise = HD([0, 1, 0]); M.eyeR = .098 * k; M.flank = g(0, 1.12, .5);
  }
  const MOON = { x: .55, y: 1.75, z: -5.4, r: 1.95 };
  // how high the hill is at a place, so that the loose thread can lie on it
  const ground = (x, z) => { let i = 0; while (i < 6 && z < HZ[i + 1]) i++; const t = clamp((HZ[i] - z) / (HZ[i] - HZ[i + 1])), r = HR - mix(HD[i], HD[i + 1], t); return z > HZ[0] || z < HZ[7] || abs(x) > r ? -9 : sqrt(r * r - x * x) - HR; };
  function world(scroll, at) {
    const h = by.hill, z = HZ, r = HD, cy = cos(at.yaw), sy = sin(at.yaw), g = (x, y, zz) => [x * cy + zz * sy, y, zz * cy - x * sy];
    for (let i = 0; i < 8; i++) put(h, i, ...g(0, -HR, z[i]), HR - r[i], HR - r[i]); h.scroll = scroll / HR;
    TREES.forEach(([a, zz, H], i) => { const T = by['tree' + i], q = 1.5, th = ((a + scroll / HR + q / 2) % q + q) % q - q / 2, dr = -.05 - (zz > .5 ? .13 : zz < -2 ? .30 : .12), R = HR + dr, n = [sin(th), cos(th)], w = [.03, .22, .15, .36, .25, .48, .34, .50]; T.th = th; for (let j = 0; j < 8; j++) { const y = R + H * (1 - j / 7) - .02; put(T, j, ...g(n[0] * y, n[1] * y - HR, zz), w[j] * H * .52, w[j] * H * .52); } T.up = [0, 0, 1]; });
    const m = by.moon; for (let i = 0; i < 8; i++) put(m, i, MOON.x, MOON.y + MOON.r * (1 - i / 3.5), MOON.z, MOON.r, MOON.r); m.up = [0, 0, 1];
  }
  function ball(x, y, z, r) { const c = by.core; r *= .93; for (let i = 0; i < 8; i++) put(c, i, x, y + r * (1 - i / 3.5), z, r, r); c.up = [0, 0, 1]; }

  // ---- the one thread: in this order it runs out. [part, share] ----
  const legs = ['lega', 'legb', 'legc', 'legd'], ME = [['tail', .02], ['body', .30], ['earL', .015], ['earR', .015], ['tuskL', .025], ['tuskR', .025], ['trunk', .05], ['head', .10], ...legs.map(l => [l, .055])], sum = a => a.reduce((s, x) => s + x[1], 0);
  const REST = [...[6, 5, 0, 1, 2, 3, 4].map(i => ['tree' + i, .02]), ['hill', .14], ['moon', .08], ['sky', .16]], ALL = [...ME.map(x => [x[0], x[1] * .56 / sum(ME)]), ...REST.map(x => [x[0], x[1] * .44 / sum(REST)])], ALONE = ME.map(x => [x[0], x[1] / sum(ME)]);
  const span = L => { let a = 0; const m = {}; for (const [k, w] of L) { m[k] = [a, w]; a += w; } return m; }, SA = span(ALL), SM = span(ALONE);
  const COL = Object.fromEntries(parts.map(p => [p.k, p.col])); COL.sky = NIGHT;
  const at = (S, L, y) => { for (const [k] of L) if (y < S[k][0] + S[k][1]) return k; return L[L.length - 1][0]; };
  const BANDS = [[.13, RED], [.25, GREEN], [.42, SNOW], [.655, GOLD], [2, NIGHT]];        // the second one, knitted from what the ball gives back: last in, first out
  window.Shape = { parts, by, surf, mammoth, world, ball, ground, ALL, ALONE, SA, SM, COL, BANDS, MOON, FLOOR, TREES, HR, at, clamp, mix, ease, unit, cross, RED, CREAM, SNOW, GREEN, GOLD, NIGHT };

  // ---- counting stitches: rows of equal height along each part, as many stitches in a row as fit ----
  window.Shape.cast = coarse => {
    const M = { gait: .12, amp: 0, yaw: 0, pitch: 0, breath: 0, crouch: 0, wag: 0, flap: 0, lift: 0, t: 0 }; mammoth(M, { x: 0, y: 0, z: 0, yaw: 0, size: 1 }); world(0, { yaw: 0 }); ball(0, 0, 0, 1);
    const St = [], Li = [], Ix = [], rnd = (() => { let s = 77; return () => (s = s * 16807 % 2147483647) / 2147483647; })(); let base = 0;
    for (const p of parts) {
      const n = 240, len = [0], F = p.f1 - p.f0, full = F > 6, fs = [0, 1, 2, 3].map(i => p.f0 + (i + .5) * F / 4); let last = fs.map(f => surf(p, 0, f));
      for (let i = 1; i <= n; i++) { const q = fs.map(f => surf(p, i / n, f)); len.push(len[i - 1] + q.reduce((s, v, j) => s + hypot(v[0] - last[j][0], v[1] - last[j][1], v[2] - last[j][2]), 0) / 4); last = q; }
      const L = len[n], h = (p.h || .1) * coarse, w = p.w * coarse, rows = p.rows = max(3, round(L / h)), sAt = l => { let i = 1; while (i < n && len[i] < l) i++; return (i - 1 + (l - len[i - 1]) / max(1e-9, len[i] - len[i - 1])) / n; };
      p.i0 = St.length / 6; let cols = 0;
      if (w) for (let r = 0; r < rows; r++) {
        const s = sAt((r + .5) / rows * L), ds = sAt(min(L, (r + 1) / rows * L)) - sAt(r / rows * L); let c = 0; for (let j = 0; j < 24; j++) { const a = surf(p, s, p.f0 + j / 24 * F), b = surf(p, s, p.f0 + (j + 1) / 24 * F); c += hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
        const want = p.cols || max(5, round(c / w)); if (!cols || abs(want - cols) > cols * .10) cols = want;
        for (let j = 0; j < cols; j++) St.push(s, p.f0 + (j + .5) / cols * F, r, rnd(), ds, F / cols);
      }
      p.n = St.length / 6 - p.i0; p.dphi = F / (p.cols || 1);
      const seg = p.k === 'hill' ? 40 : p.k === 'moon' || p.k === 'core' ? 48 : 26, R = p.k === 'core' ? 24 : rows; p.j0 = Ix.length;
      for (let r = 0; r <= R; r++) { const s = clamp(sAt(r / R * L), 1e-4, 1 - 1e-4); for (let j = 0; j <= seg; j++) Li.push(s, p.f0 + j / seg * F, r / R * rows, 0); }
      for (let r = 0; r < R; r++) for (let j = 0; j < seg; j++) { const a = base + r * (seg + 1) + j, b = a + seg + 1; Ix.push(a, b, a + 1, a + 1, b, b + 1); }
      base += (R + 1) * (seg + 1); p.jn = Ix.length - p.j0;
    }
    // the shaggy coat: loose strands hanging from flanks, brow and tail. s, f, row, seed, length
    const H = [], hair = (k, s, f, l) => H.push(s, f, s * by[k].rows, rnd(), l, 0), tag = (k, fn) => { const p = by[k]; p.h0 = H.length / 6; fn(); p.hn = H.length / 6 - p.h0; }; for (const p of parts) p.h0 = p.hn = 0;
    tag('body', () => { for (let i = 0; i < 330; i++) { const s = .10 + .86 * rnd(), side = rnd() < .5 ? 0 : PI, u = rnd(), f = -(.02 + 1.0 * u * u); hair('body', s, side ? PI - f : f, (.22 + .16 * rnd()) * (.8 + .5 * sin(s * 3))); } });
    tag('head', () => { for (let i = 0; i < 110; i++) hair('head', .20 + .34 * rnd(), PI / 2 + (rnd() - .5) * 1.5, .20 + .14 * rnd()); for (let i = 0; i < 60; i++) hair('head', .45 + .4 * rnd(), -PI / 2 + (rnd() - .5) * 2, .16 + .14 * rnd()); });
    tag('tail', () => { for (let i = 0; i < 26; i++) hair('tail', .02 + .12 * rnd(), TAU * rnd(), .14 + .08 * rnd()); });
    return { st: new Float32Array(St), li: new Float32Array(Li), ix: new Uint32Array(Ix), hair: new Float32Array(H) };
  };
})();
