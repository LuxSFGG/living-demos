/* solids.js - turns the chessmen. Everything is made here from a few numbers: a turned profile for most, a carved head for the knight.
   One vertex = place, normal, how deep it sits in a groove (7 numbers). */
window.Solids = (() => {
  'use strict';
  const TAU = Math.PI * 2, { sin, cos, abs, min, max, hypot, sqrt } = Math;
  // a profile: [radius, height, 1 = sharp edge here]
  function curve(P) {
    const R = [], runs = []; let a = 0; for (let i = 1; i < P.length; i++) if (P[i][2] || i === P.length - 1) { runs.push(P.slice(a, i + 1)); a = i; }
    for (const Q of runs) {
      const n = Q.length - 1, k = n === 1 ? 1 : 5, o = [], at = i => i < 0 ? [2 * Q[0][0] - Q[1][0], 2 * Q[0][1] - Q[1][1]] : i > n ? [2 * Q[n][0] - Q[n - 1][0], 2 * Q[n][1] - Q[n - 1][1]] : Q[i];
      for (let i = 0; i < n; i++) for (let j = i ? 1 : 0; j <= k; j++) { const t = j / k, p = [0, 1].map(c => { const w = at(i - 1)[c], x = at(i)[c], y = at(i + 1)[c], z = at(i + 2)[c]; return n === 1 ? x + (y - x) * t : .5 * (2 * x + (y - w) * t + (2 * w - 5 * x + 4 * y - z) * t * t + (3 * x - w - 3 * y + z) * t * t * t); }); o.push([max(0, p[0]), p[1]]); }
      o.forEach((p, i) => { const b = o[max(0, i - 1)], c = o[min(o.length - 1, i + 1)], l = hypot(c[0] - b[0], c[1] - b[1]) || 1; R.push([p[0], p[1], (c[1] - b[1]) / l, -(c[0] - b[0]) / l, i === 0]); });
    }
    for (const p of R) { let o = 0; for (const q of R) if (abs(q[1] - p[1]) < .2) o = max(o, (q[0] - p[0] - .01) / (abs(q[1] - p[1]) + .05)); p.push(1 - .62 * min(1, o * .75)); }
    return R;
  }
  const mesh = () => ({ v: [], i: [], n: 0 });
  function lathe(m, P, N = 38, wave) {
    const R = curve(P), b = m.n;
    for (const [r, y, nr, ny, , ao] of R) for (let k = 0; k <= N; k++) { const a = k / N * TAU, w = wave ? wave(a, y) : 0; m.v.push(r * cos(a), y + w, r * sin(a), nr * cos(a), ny, nr * sin(a), ao); m.n++; }
    for (let j = 1; j < R.length; j++) if (!R[j][4]) for (let k = 0; k < N; k++) { const p = b + (j - 1) * (N + 1) + k, q = p + N + 1; m.i.push(p, q, p + 1, p + 1, q, q + 1); }
    return m;
  }
  function quad(m, a, b, c, d, ao = 1) { // flat, normal from its own corners
    const u = [0, 1, 2].map(k => b[k] - a[k]), v = [0, 1, 2].map(k => d[k] - a[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(...n) || 1, s = m.n;
    for (const p of [a, b, c, d]) { m.v.push(...p, n[0] / l, n[1] / l, n[2] / l, ao); m.n++; } m.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  function bar(m, Q, z, bev = .012) { // a flat shape (four corners, anticlockwise) with thickness
    const c = [0, 1].map(k => Q.reduce((a, q) => a + q[k], 0) / 4), I = Q.map(q => [q[0] + (c[0] > q[0] ? bev : -bev), q[1] + (c[1] > q[1] ? bev : -bev)]);
    for (const s of [1, -1]) { quad(m, ...(s > 0 ? I : [...I].reverse()).map(q => [q[0], q[1], s * z])); for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, a = [...I[k], s * z], b = [...I[j], s * z], d = [...Q[k], s * (z - bev)], e = [...Q[j], s * (z - bev)]; s > 0 ? quad(m, d, e, b, a) : quad(m, a, b, e, d); } }
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, t = z - bev; quad(m, [...Q[k], -t], [...Q[j], -t], [...Q[j], t], [...Q[k], t]); }
  }
  const foot = (r, h) => [[0, 0], [r * .97, 0, 1], [r, .025], [r, .085], [r * .97, .11, 1], [r * .90, .12, 1], [r * .93, .15], [r * .90, .185], [r * .82, .20, 1], [r * .80, .205, 1], [r * .70, .245], [r * .55, .32]].map(p => [p[0], p[1] * h, p[2]]);
  const M = {};
  M.pawn = lathe(mesh(), [...foot(.33, 1), [.125, .44], [.105, .54], [.12, .60, 1], [.20, .605, 1], [.215, .625], [.19, .65], [.12, .665, 1], [.165, .71], [.192, .79], [.175, .885], [.10, .955], [0, .975]]);
  M.rook = lathe(mesh(), [...foot(.38, 1.05), [.20, .50], [.185, .68], [.205, .78, 1], [.27, .79, 1], [.285, .815], [.27, .84, 1], [.25, .85, 1], [.275, .90], [.30, 1.0, 1], [.30, 1.06, 1], [.205, 1.06, 1], [.205, .98, 1], [0, .98]]);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, w = .32, n = 5, e = (r, y, t) => [r * cos(t), y, r * sin(t)]; for (let j = 0; j < n; j++) { const p = a - w + 2 * w * j / n, q = a - w + 2 * w * (j + 1) / n; quad(M.rook, e(.30, 1.06, q), e(.30, 1.06, p), e(.30, 1.17, p), e(.30, 1.17, q)); quad(M.rook, e(.205, 1.06, p), e(.205, 1.06, q), e(.205, 1.17, q), e(.205, 1.17, p), .7); quad(M.rook, e(.30, 1.17, q), e(.30, 1.17, p), e(.205, 1.17, p), e(.205, 1.17, q)); } for (const s of [-1, 1]) { const t = a + s * w, L = [e(.205, 1.06, t), e(.30, 1.06, t), e(.30, 1.17, t), e(.205, 1.17, t)]; quad(M.rook, ...(s < 0 ? L.reverse() : L)); } }
  M.bishop = lathe(mesh(), [...foot(.36, 1.05), [.15, .50], [.115, .72], [.13, .84, 1], [.215, .85, 1], [.23, .87], [.20, .90, 1], [.14, .905, 1], [.16, .925], [.13, .95, 1], [.17, 1.03], [.175, 1.12], [.12, 1.27], [.045, 1.36, 1], [.06, 1.385], [.055, 1.425], [0, 1.45]]);
  M.queen = lathe(mesh(), [...foot(.40, 1.1), [.17, .56], [.13, .85], [.145, 1.02, 1], [.235, 1.03, 1], [.25, 1.055], [.22, 1.085, 1], [.155, 1.09, 1], [.175, 1.11], [.14, 1.14, 1], [.15, 1.22], [.20, 1.38], [.265, 1.52, 1], [.235, 1.525, 1], [.18, 1.47, 1], [.14, 1.55], [.06, 1.60, 1], [.07, 1.62], [.065, 1.67], [0, 1.695]], 56, (a, y) => y > 1.36 && y < 1.53 ? .035 * cos(a * 8) * min(1, (y - 1.36) / .15) : 0);
  M.king = lathe(mesh(), [...foot(.42, 1.12), [.18, .58], [.14, .92], [.155, 1.10, 1], [.25, 1.11, 1], [.265, 1.135], [.235, 1.165, 1], [.165, 1.17, 1], [.185, 1.19], [.15, 1.22, 1], [.165, 1.30], [.215, 1.46], [.255, 1.56, 1], [.25, 1.585, 1], [.17, 1.625], [.06, 1.655, 1], [.05, 1.675], [0, 1.68]]);
  bar(M.king, [[-.034, 1.66], [.034, 1.66], [.046, 1.94], [-.046, 1.94]], .034); bar(M.king, [[-.115, 1.765], [.115, 1.765], [.115, 1.85], [-.115, 1.85]], .035);
  // the knight's head: an outline, thickened like something carved, with cheek, eye, nostril and mane; then a skin is stretched over it
  M.knight = lathe(mesh(), [...foot(.38, 1.05).slice(0, 10), [.31, .235], [.30, .262, 1], [0, .27]]);
  {
    let P = [[.235, .25], [.275, .38], [.262, .52], [.19, .645], [.125, .735], [.15, .805], [.235, .795], [.335, .735], [.425, .705], [.475, .745], [.505, .82], [.49, .895], [.42, .975], [.325, 1.075], [.25, 1.165], [.20, 1.235], [.185, 1.30], [.165, 1.42], [.085, 1.325], [-.03, 1.29], [-.16, 1.20], [-.265, 1.04], [-.32, .85], [-.33, .64], [-.30, .45], [-.28, .32], [-.275, .25]];
    for (let r = 0; r < 2; r++) P = P.flatMap((p, i) => { const q = P[(i + 1) % P.length]; return [[p[0] * .8 + q[0] * .2, p[1] * .8 + q[1] * .2], [p[0] * .2 + q[0] * .8, p[1] * .2 + q[1] * .8]]; });
    const g = .0215, X = 44, Y = 58, Z = 27, x0 = -.40, y0 = .215, H = new Float32Array(X * Y), G = (x, y, a, b, r) => Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r));
    for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
      const x = x0 + i * g, y = y0 + j * g; let d = 9, ins = false;
      for (let k = 0, q = P.length - 1; k < P.length; q = k++) { const [ax, ay] = P[q], [bx, by] = P[k], ex = bx - ax, ey = by - ay, t = max(0, min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))); d = min(d, hypot(x - ax - ex * t, y - ay - ey * t)); if ((ay > y) !== (by > y) && x < ex * (y - ay) / ey + ax) ins = !ins; }
      const w = max(.095, .245 - .16 * max(0, y - .35) - .26 * max(0, x - .16)), back = max(0, 1 - max(0, x + .33 - .32 * max(0, y - .85)) / .17);
      let h = w * sqrt(max(0, 1 - (1 - min(1, d / .13)) ** 2)); h += .034 * G(x, y, .15, .93, .10) + .026 * G(x, y, .262, 1.07, .035) - .022 * G(x, y, .30, 1.03, .03) - .03 * G(x, y, .458, .86, .024) - .02 * G(x, y, .43, .775, .03) - .03 * G(x, y, .10, .80, .05);
      h += back * .012 * sin(y * 36 + x * 26) * min(1, d / .03) - .02 * G(back, 0, .22, 0, .12); H[j * X + i] = ins ? max(.004, h) : -d * 1.4;
    }
    const F = (i, j, k) => abs(k - 13) * g - H[j * X + i], id = new Int32Array(X * Y * Z).fill(-1), V = [], s = M.knight;
    for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
      let a = 0, sx = 0, sy = 0, sz = 0; const c = []; for (let q = 0; q < 8; q++) c.push(F(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)));
      for (let p = 0; p < 8; p++) for (const b of [1, 2, 4]) if (!(p & b) && c[p] < 0 !== c[p | b] < 0) { const t = c[p] / (c[p] - c[p | b]); sx += (p & 1) + (b === 1 ? t : 0); sy += (p >> 1 & 1) + (b === 2 ? t : 0); sz += (p >> 2) + (b === 4 ? t : 0); a++; }
      if (a) { id[(k * Y + j) * X + i] = V.length; V.push([x0 + (i + sx / a) * g, y0 + (j + sy / a) * g, (k + sz / a - 13) * g, 0, 0, 0]); }
    }
    const I = []; for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const f = F(i, j, k) < 0, at = (a, b, c) => id[((k - c) * Y + j - b) * X + i - a]; for (const [n, q] of [[F(i + 1, j, k), [at(0, 0, 0), at(0, 1, 0), at(0, 1, 1), at(0, 0, 1)]], [F(i, j + 1, k), [at(0, 0, 0), at(0, 0, 1), at(1, 0, 1), at(1, 0, 0)]], [F(i, j, k + 1), [at(0, 0, 0), at(1, 0, 0), at(1, 1, 0), at(0, 1, 0)]]]) if (f !== n < 0 && min(...q) >= 0) { const r = f ? q : [...q].reverse(); I.push(r[0], r[1], r[2], r[0], r[2], r[3]); } }
    for (let r = 0; r < 2; r++) { const A = V.map(() => [0, 0, 0, 0]); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = A[I[t + k]], b = V[I[t + (k + 1) % 3]]; a[0] += b[0]; a[1] += b[1]; a[2] += b[2]; a[3]++; } V.forEach((v, i) => { const a = A[i]; if (a[3]) for (let k = 0; k < 3; k++) v[k] += (a[k] / a[3] - v[k]) * .4; }); }
    for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [V[I[t]], V[I[t + 1]], V[I[t + 2]]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const p of [a, b, c]) { p[3] += n[0]; p[4] += n[1]; p[5] += n[2]; } }
    let out = 0; V.forEach(v => { out += v[3] * v[0] + v[5] * v[2]; }); const sg = out < 0 ? -1 : 1, b0 = s.n;
    V.forEach(v => { const l = sg * (hypot(v[3], v[4], v[5]) || 1), bk = max(0, 1 - abs(max(0, v[0] + .33 - .32 * max(0, v[1] - .85)) / .17 - .8) * 5); s.v.push(v[0], v[1], v[2], v[3] / l, v[4] / l, v[5] / l, (1 - .4 * bk) * (v[1] < .33 ? .6 + (v[1] - .25) * 5 : 1) * (1 - .5 * G(v[0], v[1], .30, 1.03, .03) - .6 * G(v[0], v[1], .458, .86, .02))); s.n++; }); for (const i of I) s.i.push(b0 + i);
  }
  return M;
})();
