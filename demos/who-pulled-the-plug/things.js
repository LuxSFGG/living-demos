/* things.js - everything solid, built from formulas: the sea bed, the town, the whale, the wreck, the ship, the duck, the plug and its chain. */
(() => {
  'use strict';
  const { sin, cos, min, max, abs, exp, hypot, PI, sqrt, pow, floor, atan2 } = Math, TAU = PI * 2, clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, step = (a, b, v) => ease((v - a) / (b - a));
  let seed = 11; const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---- the ground: one height for every place ----
  const H = new Float32Array(65536); { let s = 77; for (let i = 0; i < 65536; i++) H[i] = (s = (s * 48271) % 2147483647) / 2147483647; }
  function noise(x, y) { const i = floor(x), j = floor(y), u = ease(x - i), v = ease(y - j), a = (j & 255) << 8, b = (j + 1 & 255) << 8, c = i & 255, d = i + 1 & 255; return mix(mix(H[a | c], H[a | d], u), mix(H[b | c], H[b | d], u), v); }
  function fbm(x, y, n) { let s = 0, a = .5; while (n--) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 5.7; a *= .5; } return s; }
  const TOWN = [-222, -232], WHALE = [236, 84], WRECK = [262, -262], DRAIN = -200;
  function ground(x, z) {
    const r = hypot(x, z), far = step(260, 1500, r); let y = DRAIN - 1.5 + 52 * step(58, 330, r);
    const g = abs(noise(x * .011 + 40, z * .011 + 3) - .5) * 2, a = atan2(z, x), arm = abs(noise(cos(a) * 3.2 + r * .0035 + 9, sin(a) * 3.2 + 9) - .5) * 2;
    y += (g * 13 - 7 + (min(1, arm * 3.5) - 1) * 9) * step(75, 170, r) + fbm(x * .04, z * .04, 3) * 4 * step(65, 120, r);
    const ridge = 1 - abs(fbm(x * .0011 + 3.3, z * .0011 + 8.1, 5) * 2 - 1); y += far * (pow(ridge, 3) * 118 - 38) + step(250, 500, r) * (fbm(x * .006, z * .006, 4) - .45) * 44;
    const t = hypot(x - TOWN[0], (z - TOWN[1]) * 1.1); y = mix(y, -132 + 9 * cos(min(PI, t / 48)) - max(0, z - TOWN[1]) * .10, 1 - step(105, 215, t));
    const w = hypot(x - WHALE[0], z - WHALE[1]); y = mix(y, -166, .85 * (1 - step(40, 130, w))); const k = hypot(x - WRECK[0], z - WRECK[1]); y = mix(y, -140, .8 * (1 - step(40, 130, k)));
    return min(y, -26);
  }

  // ---- a small workshop for shapes ----
  function Shape() {
    const P = [], C = [], I = []; let col = [1, 1, 1, 0];
    const v = (p, c = col) => (P.push(p[0], p[1], p[2]), C.push(c[0] * 255, c[1] * 255, c[2] * 255, c[3]), P.length / 3 - 1);
    const o = {
      paint(r, g, b, m = 0) { col = [r, g, b, m]; return o; },
      quad(a, b, c, d) { const i = v(a); v(b); v(c); v(d); I.push(i, i + 1, i + 2, i, i + 2, i + 3); return o; },
      tri(a, b, c) { const i = v(a); v(b); v(c); I.push(i, i + 1, i + 2); return o; },
      // rings of points, joined; paint may depend on the place
      loft(R, shut, f) { const n = R[0].length, b = P.length / 3; R.forEach((r, i) => r.forEach((p, j) => v(p, f ? f(i / (R.length - 1), j / n, p) : col))); for (let i = 0; i < R.length - 1; i++)for (let j = 0; j < (shut ? n : n - 1); j++) { const q = (j + 1) % n, a = b + i * n + j, c = b + i * n + q, d = a + n, e = c + n; I.push(a, d, c, c, d, e); } return o; },
      box(x, y, z, w, h, d, a = 0) { const c = cos(a), s = sin(a), p = (i, j, k) => [x + (i * w * c + k * d * s) / 2, y + j * h, z + (-i * w * s + k * d * c) / 2]; o.quad(p(-1, 0, 1), p(1, 0, 1), p(1, 1, 1), p(-1, 1, 1)); o.quad(p(1, 0, -1), p(-1, 0, -1), p(-1, 1, -1), p(1, 1, -1)); o.quad(p(1, 0, 1), p(1, 0, -1), p(1, 1, -1), p(1, 1, 1)); o.quad(p(-1, 0, -1), p(-1, 0, 1), p(-1, 1, 1), p(-1, 1, -1)); o.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)); return o; },
      lathe(L, n = 24, x = 0, y = 0, z = 0) { return o.loft(L.map(([r, h]) => Array.from({ length: n }, (_, j) => [x + r * cos(-j / n * TAU), y + h, z + r * sin(-j / n * TAU)])), true); },
      ball(x, y, z, r, n = 12, m = 8, sy = 1, sz = 1) { return o.loft(Array.from({ length: m + 1 }, (_, i) => { const a = -PI / 2 + PI * i / m, q = max(.001, cos(a)) * r, h = sin(a) * r * sy; return Array.from({ length: n }, (_, j) => [x + q * cos(-j / n * TAU), y + h, z + q * sz * sin(-j / n * TAU)]); }), true); },
      tube(Q, rad, n = 7) { return o.loft(Q.map((p, i) => { const a = Q[max(0, i - 1)], b = Q[min(Q.length - 1, i + 1)]; let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...t); t = t.map(e => e / l); let u = abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]; l = hypot(...s); s = s.map(e => e / l); u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]]; const r = typeof rad === 'function' ? rad(i / (Q.length - 1)) : rad; return Array.from({ length: n }, (_, j) => { const w = j / n * TAU; return [0, 1, 2].map(e => p[e] + r * (cos(w) * s[e] + sin(w) * u[e])); }); }), true); },
      done() {
        const n = P.length / 3, N = new Float32Array(n * 3), B = new ArrayBuffer(n * 20), F = new Float32Array(B), Y = new Int8Array(B), K = new Uint8Array(B);
        for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], X = P[c] - P[a], Q = P[c + 1] - P[a + 1], Z = P[c + 2] - P[a + 2], nx = y * Z - z * Q, ny = z * X - x * Z, nz = x * Q - y * X; for (const k of [a, b, c]) { N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; } }
        for (let i = 0; i < n; i++) { const l = hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { F[i * 5 + k] = P[i * 3 + k]; Y[i * 20 + 12 + k] = N[i * 3 + k] / l * 127; } for (let k = 0; k < 4; k++)K[i * 20 + 16 + k] = clamp(C[i * 4 + k], 0, 255); }
        return { data: B, index: n > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
      }
    }; return o;
  }
  // materials: 0 stone and wood from the sea, 1 rubber, 2 chrome, 3 a lit window, 4 wet skin, 5 paint, 6 the eye

  function plug() {
    const s = Shape(); s.paint(.030, .028, .030, 1).lathe([[.01, -26], [40, -26], [43.5, -24.5], [45, -21], [48, 4], [49, 7], [56, 8.5], [58.5, 11], [58.5, 15], [56, 17.5], [50, 18.5], [20, 19.5], [13, 23], [10, 26], [.01, 26.5]], 56);
    s.paint(.80, .80, .82, 2).lathe([[.01, 24], [6, 24], [7, 26], [6, 29], [.01, 29.5]], 20); const R = []; for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU; R.push([sin(a) * 11, 39.5 - cos(a) * 12, 0]); } s.tube(R, 2.0, 9);
    for (let i = 0; i < 78; i++)s.ball(0, 57 + i * 13.2, 0, 5.6, i < 26 ? 14 : 8, i < 26 ? 9 : 5); s.tube([[0, 50, 0], [0, 1090, 0]], 1.3, 5); return s.done();
  }
  function drain() {
    const s = Shape(); s.paint(.78, .78, .80, 2).lathe([[47, -34], [47, -4], [48.5, 0], [52, 2.4], [60, 3.6], [68, 3.2], [72, 1.6], [73.5, -1.2], [73.5, -6]], 72);
    for (const a of [0, 1, 2]) { const c = cos(a * PI / 3 + .3), q = sin(a * PI / 3 + .3); s.tube([[-48 * c, -9, -48 * q], [-24 * c, -8.2, -24 * q], [0, -8, 0], [24 * c, -8.2, 24 * q], [48 * c, -9, 48 * q]], 3.1, 10); } s.lathe([[.01, -12], [9, -12], [11, -9], [10, -5.5], [.01, -4]], 24);
    s.paint(.004, .005, .007, 1).lathe([[47, -34], [.01, -34]].reverse(), 40); return s.done();
  }
  function ship() {
    const s = Shape(), L = 40, sec = (u, f) => { const x = u * L, bow = pow(max(0, u), 2.6), st = pow(max(0, -u), 7), w = 7.2 * (1 - bow * .98) * (1 - st * .55), top = 5.6 + 3.6 * bow + 1.4 * max(0, -u) ** 3; return f.map(([a, h]) => [x + bow * 4 * h, mix(-5, top, h), a * w]); };
    const U = Array.from({ length: 25 }, (_, i) => -1 + i / 12); const half = [[.02, 0], [.62, .04], [.88, .2], [.96, .42], [1, .7], [1.02, 1]], f = [...half.map(([a, h]) => [-a, h]).reverse(), ...half];
    s.loft(U.map(u => sec(u, f)), false, (u, v, p) => p[1] < -.6 ? [.34, .035, .022, 5] : p[1] > 4.6 ? [.75, .73, .68, 5] : [.022, .026, .034, 5]); s.paint(.022, .026, .034, 5).loft([sec(-1, f), sec(-1, f).map(p => [p[0] - .3, p[1], p[2] * .02])], false);
    s.paint(.30, .20, .12, 5).loft(U.map(u => { const q = sec(u, [[-1, .9], [1, .9]]); return q; }), false, () => [.27, .18, .11, 5]);
    const W = (x, y, z, w, h, d) => s.paint(.82, .79, .72, 5).box(x, y, z, w, h, d); W(-4, 5, 0, 42, 4.2, 11); W(-2, 9.2, 0, 32, 3.6, 9.4); W(9, 12.8, 0, 9, 4, 8.6); s.paint(.25, .06, .03, 5).box(9, 16.8, 0, 10, .6, 9.4);
    for (const x of [-9, -1]) { s.paint(.62, .055, .02, 5).lathe([[2.7, 0], [2.6, 8.4]], 16, x, 12.6, 0); s.paint(.02, .02, .022, 5).lathe([[2.75, 0], [2.7, 2.6], [2.1, 2.7], [.1, 1.5]], 16, x, 21, 0); }
    s.paint(1, .62, .24, 3); for (const z of [-1, 1]) { for (let i = 0; i < 13; i++)s.box(-22.5 + i * 3.1, 6.6, z * 5.55, 1.7, 1.4, .15); for (let i = 0; i < 9; i++)s.box(-15.5 + i * 3.2, 10.4, z * 4.75, 1.8, 1.3, .15); for (let i = 0; i < 17; i++)s.box(-26 + i * 3.1, 2.1, z * 7.05, .9, .9, .5); } for (let i = -1; i < 2; i++)s.box(13.6, 14.3, i * 2.6, .15, 1.7, 2);
    s.paint(.5, .38, .2, 5).tube([[24, 5, 0], [23, 27, 0]], .5, 6); s.tube([[-28, 5, 0], [-29, 23, 0]], .45, 6); s.tube([[43, 9, 0], [23.2, 26, 0]], .12, 4); s.tube([[23.2, 26, 0], [-28.8, 22.5, 0]], .12, 4); s.paint(1, .9, .7, 3).ball(23, 27.6, 0, .9, 8, 5); return s.done();
  }
  function town() {
    const s = Shape(), [X, Z] = TOWN, face = .42; const at = (a, b) => [X + a * cos(face) + b * sin(face), Z - a * sin(face) + b * cos(face)];
    // a house: walls, gable roof, chimney, windows with somebody at home
    function house(x, z, w, d, h, a, roof, lit = .7) {
      const y = ground(x, z) - 3, c = cos(a), q = sin(a), p = (i, j, k) => [x + i * c + k * q, y + j, z - i * q + k * c], t = rnd(.8, 1.15); s.paint(.42 * t, .37 * t, .29 * t).box(x, y, z, w, h + 3, d, a); const e = 1.1, H = h + 3, R = H + d * roof;
      s.quad(p(w / 2, H, d / 2), p(w / 2, H, -d / 2), p(w / 2, R, 0), p(w / 2, R, 0)); s.quad(p(-w / 2, H, -d / 2), p(-w / 2, H, d / 2), p(-w / 2, R, 0), p(-w / 2, R, 0)); const u = rnd(.75, 1.2); s.paint(.17 * u, .115 * u, .10 * u); const W = w / 2 + e, D = d / 2 + e, l = H - roof * 1.6;
      s.quad(p(-W, l, D), p(W, l, D), p(W, R + .3, 0), p(-W, R + .3, 0)); s.quad(p(W, l, -D), p(-W, l, -D), p(-W, R + .3, 0), p(W, R + .3, 0)); if (rnd() < .8) s.paint(.20, .14, .12).box(...p(w * .3 * (rnd() < .5 ? 1 : -1), R - 3, 0), 2, 5.5, 2, a);
      const n = max(1, floor(w / 6)), fl = h > 13.5 ? 2 : 1; for (let f = 0; f < fl; f++)for (const k of [-1, 1])for (let i = 0; i < n; i++) { const on = rnd() < lit; s.paint(...(on ? [1, rnd(.46, .62), rnd(.14, .26), 3] : [.03, .035, .04, 5])); const m = (i + .5) / n * w - w / 2, b = 6 + f * 7.5, o = k * (d / 2 + .12); const Q = [p(m - 1.5, b, o), p(m + 1.5, b, o), p(m + 1.5, b + 4, o), p(m - 1.5, b + 4, o)]; k > 0 ? s.quad(...Q) : s.quad(Q[1], Q[0], Q[3], Q[2]); }
    }
    const used = [[0, 0, 34], [0, 30, 24]]; let n = 0; for (let i = 0; i < 900 && n < 74; i++) { const a = rnd(-128, 128), b = rnd(-74, 96), r = 11.5 + rnd(0, 3); if (hypot(a / 128, b / 96) > 1 || used.some(u => hypot(u[0] - a, u[1] - b) < u[2] * .5 + r + 1.5)) continue; used.push([a, b, r * 2]); const [x, z] = at(a, b); house(x, z, rnd(16, 25), rnd(12, 15), rnd(10, 19), face + (rnd() < .3 ? PI / 2 : 0) + rnd(-.16, .16), rnd(.55, .8)); n++; }
    // the church
    { const [x, z] = at(0, 0), y = ground(x, z) - 4, f = face, c = cos(f), q = sin(f), p = (i, j, k) => [x + i * c + k * q, y + j, z - i * q + k * c]; s.paint(.44, .40, .33); s.box(...p(0, 0, 12), 15, 52, 15, f); s.paint(.50, .46, .38).box(...p(0, 50, 12), 17, 2.4, 17, f); s.box(...p(0, 26, 12), 16, 1.4, 16, f);
      const T = 52.4, A = [p(-8, T, 4), p(8, T, 4), p(8, T, 20), p(-8, T, 20)], K = p(0, 98, 12); s.paint(.115, .15, .14); for (let i = 0; i < 4; i++)s.tri(A[(i + 1) % 4], A[i], K); s.paint(.44, .40, .33); s.box(...p(0, 0, -18), 22, 24, 46, f);
      s.quad(p(-11, 24, -41), p(-11, 24, -41), p(0, 40, -41), p(11, 24, -41)); s.paint(.15, .11, .10); s.quad(p(12, 23, 5), p(12, 23, -42), p(0, 41, -42), p(0, 41, 5)); s.quad(p(-12, 23, -42), p(-12, 23, 5), p(0, 41, 5), p(0, 41, -42)); s.paint(.9, .62, .2, 2).tube([p(0, 97, 12), p(0, 106, 12)], .55, 6); s.tube([p(-3, 102.5, 12), p(3, 102.5, 12)], .5, 6);
      const win = (P0, w, h, k) => { const g = (i, j) => k ? [P0[0] + i * -q * k, P0[1] + j, P0[2] - i * c * k] : [P0[0] + i * c, P0[1] + j, P0[2] - i * q]; s.quad(g(-w, 0), g(w, 0), g(w, h), g(-w, h)); s.tri(g(-w, h), g(w, h), g(0, h + w * 1.8)); }; s.paint(1, .56, .20, 3); win(p(0, 34, 19.65), 2, 10); win(p(0, 9, 19.65), 2.6, 9); for (let i = 0; i < 5; i++) { win(p(11.15, 8, -2 - i * 8), 1.5, 8, 1); win(p(-11.15, 8, -2 - i * 8), 1.5, 8, -1); } win(p(7.65, 34, 12), 2, 10, 1); win(p(-7.65, 34, 12), 2, 10, -1);
      s.paint(1, .86, .6, 3); const m = p(0, 28.8, 19.7); s.loft([[...Array(16)].map((_, j) => { const a = j / 16 * TAU; return [m[0] + cos(a) * 3 * c, m[1] + sin(a) * 3 - .6, m[2] - cos(a) * 3 * q]; }), Array(16).fill(0).map(() => [m[0], m[1] - .6, m[2]])], true); }
    // a wall along the harbour that nobody needs
    return s.done();
  }
  function whale() {                                    // lies on its belly, head towards +x; own coordinates, 118 long
    const s = Shape(), n = 40, prof = [[-59, .6, 1.6], [-54, 2.2, 2.6], [-46, 3.4, 4.4], [-34, 6, 7.6], [-20, 10.4, 11.4], [-4, 14.6, 14.2], [10, 16.4, 15.2], [24, 16.2, 14.6], [36, 14.4, 12.6], [45, 11.6, 10], [52, 8, 7.2], [56.5, 4.6, 4.4], [58.4, 1.8, 2], [58.8, .05, .05]], y0 = x => 12 + (x < -20 ? pow((-20 - x) / 39, 1.6) * -8 : 0);
    s.loft(prof.map(([x, w, h]) => Array.from({ length: n }, (_, j) => { const a = -j / n * TAU, c = cos(a), q = sin(a), b = q < 0 ? .80 : 1; return [x, y0(x) + q * h * b, c * w * (q < 0 ? 1.06 : 1)]; })).reverse(), true, (u, v, p) => { const k = (p[1] - y0(p[0])) / 14; return k < -.12 && p[0] > -14 ? [.62, .60, .55, 4] : [.115, .145, .185, 4]; });
    for (const z of [-1, 1]) {
      s.paint(.105, .132, .168, 4); const T = [[-56, 4.6, 0], [-62, 6, z * 7], [-70, 8.5, z * 15], [-77, 10, z * 21]]; s.loft(T.map(([x, y, w], i) => { const c = [9, 8, 5.4, .6][i], t = [1.4, 1.1, .7, .2][i]; return Array.from({ length: 10 }, (_, j) => { const a = j / 10 * TAU * z; return [x + cos(a) * c, y + sin(a) * t, w]; }); }), true);
      const F = [[24, 5, z * 14], [18, 2.4, z * 24], [8, 1.6, z * 34], [-2, 1.4, z * 41]]; s.loft(F.map(([x, y, w], i) => { const c = [6.5, 5.6, 4, .5][i], t = [2, 1.4, .9, .2][i]; return Array.from({ length: 10 }, (_, j) => { const a = j / 10 * TAU * z; return [x + cos(a) * c, y + sin(a) * t, w]; }); }), true, (u, v) => v > .5 ? [.40, .40, .38, 4] : [.105, .132, .168, 4]);
      s.paint(.018, .02, .024, 4).tube([[57.5, 10.2, z * 1.6], [52, 10.6, z * 7.7], [45, 9.6, z * 11.9], [38, 7.4, z * 14.4], [33, 4.6, z * 15.9]], .55, 6);                         // a mouth with the corners down
      s.paint(.105, .132, .168, 4).ball(33.4, 13.2, z * 12.6, 5.2, 16, 10, .9, .8); s.paint(1, 1, 1, 6).ball(33.8, 12.6, z * 16.5, 4.1, 18, 12, 1, .8); s.paint(.07, .09, .115, 4).tube([[27.6, 19.6, z * 15.2], [31.4, 19.0, z * 18.0], [35.8, 17.0, z * 18.6], [39.8, 14.2, z * 16.4]], 1.15, 8);
    }
    s.paint(.105, .132, .168, 4).loft([[-24, 21.4, 0], [-29, 25, 0], [-32, 27, 0]].map(([x, y], i) => Array.from({ length: 8 }, (_, j) => { const a = -j / 8 * TAU; return [x + cos(a) * [6, 3.2, .3][i], y, sin(a) * [1.4, .8, .1][i]]; })), true); return s.done();
  }
  function wreck() {
    const s = Shape(), [X, Z] = WRECK, y = ground(X, Z) - 2, a = -.55, roll = .30, p = (i, j, k) => { const J = j * cos(roll) - k * sin(roll), K = j * sin(roll) + k * cos(roll); return [X + i * cos(a) + K * sin(a), y + J, Z - i * sin(a) + K * cos(a)]; }; s.paint(.13, .10, .075);
    s.tube([-66, -40, 0, 40, 62, 74, 80].map((x, i) => p(x, [6, 0, 0, 0, 5, 18, 34][i], 0)), 2.1, 7); for (let i = 0; i < 17; i++) { const x = -60 + i * 7.6, w = 19 * pow(1 - pow(abs(x + 2) / 78, 2.6), .7), t = 27 + 8 * pow(abs(x) / 62, 2); for (const k of [-1, 1]) { const c = rnd() < .28 ? rnd(.4, .75) : 1, Q = []; for (let j = 0; j <= 9; j++) { const u = j / 9 * c; Q.push(p(x, 1 + t * pow(u, 1.5), k * w * pow(sin(min(1, u * 1.25) * PI / 2), .8) * (1 - max(0, u - .75) * .4))); } s.tube(Q, .95, 5); } }
    for (const k of [-1, 1])for (let j = 0; j < 5; j++) { const Q = [], h = [4, 9, 15, 21, 27][j]; for (let i = 0; i <= 12; i++) { const x = -60 + i * 10, w = 19 * pow(max(0, 1 - pow(abs(x + 2) / 78, 2.6)), .7), u = pow(h / 29, 1 / 1.5); Q.push(p(x, h, k * w * pow(sin(min(1, u * 1.25) * PI / 2), .8))); } s.tube(k < 0 && j > 2 ? Q.slice(0, 7) : Q, 1.05, 4); }
    s.tube([p(-26, 2, 0), p(-28, 74, 2)], 1.6, 7); s.tube([p(14, 2, 0), p(15, 92, -1)], 1.8, 7); s.tube([p(46, 2, 0), p(52, 48, 3)], 1.4, 7); s.tube([p(-4, 66, -20), p(33, 70, 19)], .9, 5); s.tube([p(-2, 44, 22), p(30, 40, -24)], 1, 5); s.tube([p(-46, 46, -14), p(-10, 52, 16)], .8, 5); s.tube([p(78, 34, 0), p(108, 52, 0)], 1.2, 6); s.tube([p(15, 90, -1), p(106, 51, 0)], .22, 4); s.tube([p(15, 90, -1), p(-28, 72, 2)], .22, 4); return s.done();
  }
  function duck() {                                     // looks along +x, stands 46 high, floats at 0
    const s = Shape(), Y = [.95, .60, .022, 5]; const body = [[-29, 9, .3, .5], [-26, 8.5, 4.5, 4.4], [-20, 5, 11, 9.5], [-11, 2.5, 17, 13.5], [0, 2, 19.5, 15], [10, 2.4, 17.6, 14.6], [18, 3, 12.5, 11.4], [22.5, 3.4, 6.5, 6.4], [24.2, 3.6, .2, .2]];
    s.loft(body.map(([x, y, w, h]) => Array.from({ length: 28 }, (_, j) => { const a = -j / 28 * TAU; return [x, y + sin(a) * h, cos(a) * w]; })).reverse(), true, () => Y); s.paint(...Y).ball(11, 27, 0, 13.4, 26, 18, .96, .95); s.paint(.92, .20, .015, 5); for (const [o, h, l] of [[25.6, 2.3, 9.5], [22.6, 1.6, 8]]) s.ball(22.5 + l * .25, o, 0, l, 16, 9, h / l, .74);
    for (const z of [-1, 1]) { s.paint(...Y).ball(-5, 8, z * 16.4, 11, 16, 10, .62, .34); s.paint(.93, .92, .88, 5).ball(19.0, 31.6, z * 7.4, 2.9, 14, 9, 1.15, .8); s.paint(.008, .008, .01, 5).ball(20.7, 31.8, z * 7.9, 1.75, 12, 8, 1.15, .8); } return s.done();
  }
  // round grids: fine near the middle, wide out at sea
  function radii(n, near, far) { const k = floor(n * .74), R = [0]; for (let i = 1; i <= k; i++)R.push(near * pow(i / k, 1.22)); let r = near; const q = pow(far / near, 1 / (n - k)); for (let i = k + 1; i <= n; i++)R.push(r *= q); return R; }
  function rings(R, m) { const n = R.length, I = new Uint32Array((n - 1) * m * 6); let k = 0; for (let i = 0; i < n - 1; i++)for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; I.set([a, b, c, b, d, c], k); k += 6; } return I; }
  function seaGrid(n, m) { const R = radii(n, 760, 26000), P = new Float32Array(R.length * m * 2); let k = 0; for (const r of R)for (let j = 0; j < m; j++) { const a = j / m * TAU; P[k++] = r * cos(a); P[k++] = r * sin(a); } return { data: P, index: rings(R, m) }; }
  function bed(n, m) {
    const R = radii(n, 900, 9000), N = R.length, B = new ArrayBuffer(N * m * 16), F = new Float32Array(B), Y = new Int8Array(B), h = new Float32Array(N * m); R.forEach((r, i) => { for (let j = 0; j < m; j++) { const a = j / m * TAU, x = r * cos(a), z = r * sin(a), q = i * m + j; F[q * 4] = x; F[q * 4 + 1] = h[q] = r < 60 ? DRAIN - 4 - (60 - r) * .9 : ground(x, z); F[q * 4 + 2] = z; } });
    for (let i = 0; i < N; i++)for (let j = 0; j < m; j++) { const a = j / m * TAU, i0 = max(0, i - 1), i1 = min(N - 1, i + 1), dr = (h[i1 * m + j] - h[i0 * m + j]) / (R[i1] - R[i0]), da = (h[i * m + (j + 1) % m] - h[i * m + (j + m - 1) % m]) / max(1, 2 * TAU / m * R[i]), x = -(dr * cos(a) - da * sin(a)), z = -(dr * sin(a) + da * cos(a)), l = hypot(x, 1, z), q = (i * m + j) * 16 + 12; Y[q] = x / l * 127; Y[q + 1] = 127 / l; Y[q + 2] = z / l * 127; }
    return { data: B, index: rings(R, m) };
  }
  window.Things = { ground, plug, drain, ship, town, whale, wreck, duck, seaGrid, bed, TOWN, WHALE, WRECK, DRAIN, clamp, mix, ease, step };
})();
