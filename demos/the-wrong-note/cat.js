/* cat.js - one cat, made of arithmetic: a body from soft formulas, a skin laid over it, and some forty thousand hairs combed on.
   It is drawn ONCE per picture. Every cat you see is that same drawing, point for point. */
(() => {
  'use strict';
  const H = Math.hypot, ell = (x, y, z, a, b, c) => { const k = H(x / a, y / b, z / c), l = H(x / a / a, y / b / b, z / c / c); return l < 1e-6 ? -Math.min(a, b, c) : k * (k - 1) / l; };
  const cap = (x, y, z, ax, ay, az, ra, bx, by, bz, rb) => { const dx = bx - ax, dy = by - ay, dz = bz - az; let t = ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz); t = t < 0 ? 0 : t > 1 ? 1 : t; return H(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - ra - (rb - ra) * t; };
  const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
  function ear(x, y, z) {                                   // a thin leaning cone, hollow in front
    const z2 = (z - .2) * 1.9, d = cap(x, y, z2, .232, 1.86, 0, .205, .325, 2.19, -.03, .026) * .62, h = cap(x, y, z2, .245, 1.90, .22, .145, .320, 2.14, .14, .010) * .62;
    return smax(d, -h, .03);
  }
  function map(X, y, z) {
    const x = Math.abs(X); let d;
    if (y < 1.75) {
      d = ell(X, y - .50, z + .12, .47, .50, .50);
      d = smin(d, cap(X, y, z, 0, .62, -.08, .42, 0, 1.12, .08, .335), .16); d = smin(d, cap(X, y, z, 0, 1.12, .08, .31, 0, 1.5, .16, .275), .12);
      d = smin(d, ell(X, y - 1.02, z - .25, .25, .34, .20), .12); d = smin(d, ell(x - .35, y - .38, z - .02, .255, .37, .42), .07);
      d = smin(d, cap(x, y, z, .15, .92, .27, .125, .145, .12, .40, .093), .05); d = smin(d, ell(x - .148, y - .08, z - .47, .115, .09, .16), .04);
      d = smin(d, ell(x - .41, y - .08, z - .34, .12, .09, .21), .04);
    } else d = 9;
    if (y > 1.05) {
      d = smin(d, ell(X, y - 1.72, z - .26, .375, .345, .31), .08); d = smin(d, ell(x - .19, y - 1.60, z - .35, .165, .145, .17), .07);
      d = smin(d, ell(x - .068, y - 1.585, z - .55, .088, .070, .085), .045); d = smin(d, ell(X, y - 1.525, z - .50, .075, .05, .075), .04);
      d = smin(d, cap(X, y, z, 0, 1.80, .50, .06, 0, 1.65, .605, .035), .07); d = smin(d, ear(x, y, z), .05);
      d = smax(d, -ell(x - .158, y - 1.72, z - .60, .098, .088, .07), .04);                      // a hollow for each eye
    }
    return d;
  }
  const grad = (x, y, z, e = .006) => { const a = map(x + e, y, z) - map(x - e, y, z), b = map(x, y + e, z) - map(x, y - e, z), c = map(x, y, z + e) - map(x, y, z - e), l = H(a, b, c) || 1; return [a / l, b / l, c / l]; };
  const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const headW = (y) => ss(1.24, 1.52, y);
  let sd = 77; const rnd = () => (sd = (sd * 48271) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);

  // Made in small steps (a generator), so that the page never stands still while the cat is being made.
  window.growCat = function* (hairs) {
    const S = .036, x0 = -.80, y0 = -.05, z0 = -.70, nx = 45, ny = 67, nz = 43, F = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id(i, j, k)] = map(x0 + i * S, y0 + j * S, z0 + k * S); yield; }
    const V = [], I = [], at = new Int32Array(nx * ny * nz).fill(-1);
    for (let k = 0; k < nz - 1; k++) { for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0, c = [0, 0, 0], n = 0; const f = [];
      for (let q = 0; q < 8; q++) { f[q] = F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (f[q] < 0) m |= 1 << q; }
      if (!m || m === 255) continue;
      for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const r = q | b; if ((f[q] < 0) !== (f[r] < 0)) { const t = f[q] / (f[q] - f[r]); c[0] += (q & 1) + (b === 1 ? t : 0); c[1] += (q >> 1 & 1) + (b === 2 ? t : 0); c[2] += (q >> 2) + (b === 4 ? t : 0); n++; } }
      at[id(i, j, k)] = V.length / 3; V.push(x0 + (i + c[0] / n) * S, y0 + (j + c[1] / n) * S, z0 + (k + c[2] / n) * S);
    } yield; }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const a = F[id(i, j, k)] < 0, quad = (p, q, r, s, flip) => { p = at[p]; q = at[q]; r = at[r]; s = at[s]; flip ? I.push(p, q, r, p, r, s) : I.push(p, r, q, p, s, r); };
      if (a !== F[id(i + 1, j, k)] < 0) quad(id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k), a);
      if (a !== F[id(i, j + 1, k)] < 0) quad(id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1), a);
      if (a !== F[id(i, j, k + 1)] < 0) quad(id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k), a);
    }
    yield;
    // how dark a place is because the body itself is in the way
    const shade = (p, n) => { let o = 0; for (const h of [.06, .14, .27]) o += Math.max(0, h - map(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h)) / h * .42; return Math.max(.30, 1 - o); };
    const skin = new Float32Array(V.length / 3 * 8);
    for (let i = 0, o = 0; i < V.length; i += 3, o += 8) {
      const p = [V[i], V[i + 1], V[i + 2]], n = grad(...p), a = shade(p, n), deep = p[1] > 1.45 ? .012 : .022; skin.set([p[0] - n[0] * deep, p[1] - n[1] * deep, p[2] - n[2] * deep, n[0], n[1], n[2], a, headW(p[1])], o); if (i % 1200 === 0) yield;
    }
    // hairs: thrown evenly over the skin, the side nobody sees left bald
    const area = [0]; for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], vx = V[c] - V[a], vy = V[c + 1] - V[a + 1], vz = V[c + 2] - V[a + 2]; const nzz = ux * vy - uy * vx, A = H(uy * vz - uz * vy, uz * vx - ux * vz, nzz), hd = (V[a + 1] > 1.42 ? 2.6 : V[a + 1] < .25 ? 1.3 : 1); area.push(area[area.length - 1] + (nzz / (A || 1) < -.38 ? 0 : A * hd)); }
    yield; const tail = Math.round(hairs * .13), out = new Float32Array((hairs + 40) * 14), tot = area[area.length - 1]; let o = 0;
    const put = (p, d, n, len, tone, ran, hw, kind) => { out.set([p[0], p[1], p[2], d[0], d[1], d[2], n[0], n[1], n[2], len, tone, ran, hw, kind], o); o += 14; };
    for (let i = 0; i < hairs - tail; i++) {
      const r = (i + rnd()) / (hairs - tail) * tot; let lo = 0, hi = area.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; area[m] <= r ? lo = m : hi = m; }
      const a = I[lo * 3] * 3, b = I[lo * 3 + 1] * 3, c = I[lo * 3 + 2] * 3; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const p = [0, 1, 2].map(q => V[a + q] + (V[b + q] - V[a + q]) * u + (V[c + q] - V[a + q]) * v), n = grad(...p), e = map(...p); for (let q = 0; q < 3; q++) p[q] -= n[q] * e;
      const ax = Math.abs(p[0]), sx = Math.sign(p[0]) || 1, y = p[1], z = p[2], hw = headW(y); if (i % 260 === 0) yield;
      const ex = (ax - .158) / .112, ey = (y - 1.72 - (ax - .158) * .16) / .090; if (z > .4 && ex * ex + ey * ey < .97) continue;                       // no hair on the eyes
      const nq = H(ax / .042, (y - 1.655) / .028); if (z > .56 && nq < 1) continue;                                                                          // nor on the nose
      let f, len, tone = 1, lift = .34; const inEar = y > 1.95 && ear(ax, y, z) > -.03 && n[2] > .25 && H(ax - .27, (y - 2.07) * .6) < .10, onEar = y > 1.98;
      if (hw > .5) {
        f = [p[0] * 1.15, y - 1.655, z - .72]; const far = H(p[0], y - 1.655, (z - .6) * .8); len = .032 + .075 * ss(.12, .46, far); lift = .26 + .2 * ss(.2, .5, far);
        if (y < 1.66 && ax > .22) { len += .035 * ss(.22, .36, ax); f[1] -= .12; }                                                                            // whiskery cheeks
        if (onEar) { f = [sx * .22, 1, -.1]; len = .030; lift = .14; if (inEar) { tone = .52; f = [-sx * .25, 1, .1]; len = rr(.03, .075); lift = .25; } }
        const mx = Math.abs(H(ax - .052, y - 1.598) - .052); if (z > .45 && ax < .15 && y > 1.50 && y < 1.66) len = .020; if (z > .5 && y < 1.592 && ax < .098 && mx < .0065) { tone = .36; len = .012; } if (z > .52 && ax < .005 && y > 1.59 && y < 1.64) { tone = .4; len = .012; }                    // the mouth
        const rim = H(ex, ey); if (z > .4 && rim < 1.10) { tone = .5; len *= .45; }
      } else {
        f = [p[0] * .35, -1, -.10]; len = .10; if (z > .1 && ax < .27 && y > .78) { len = .10 + .07 * ss(.75, 1.15, y); f = [p[0] * .8, -1, .12]; lift = .42; }
        if (y < .72 && ax < .27 && z > .22) len = .05; if (y < .2) { len = .034; f = [p[0] * .2, -.5, .8]; const tx = Math.abs(Math.abs(ax - (ax < .28 ? .148 : .41)) - .036); if (z > .42 && y < .125 && tx < .008) tone = .42; } if (ax > .3 && y > .18) len = .10;
      }
      const g = f[0] * n[0] + f[1] * n[1] + f[2] * n[2], t = [f[0] - n[0] * g + rr(-.16, .16) * H(...f), f[1] - n[1] * g + rr(-.16, .16) * H(...f), f[2] - n[2] * g], l = H(...t) || 1, cl = Math.cos(lift), sl = Math.sin(lift);
      put(p, [t[0] / l * cl + n[0] * sl, t[1] / l * cl + n[1] * sl, t[2] / l * cl + n[2] * sl], n, len * rr(.7, 1.18), tone * shade(p, n), rnd(), hw, 0);
    }
    for (let i = 0; i < tail; i++) { const t = (i + rnd()) / tail; put([t, rr(-1.75, 1.75), 0], [0, 0, 1], [0, 0, 1], (.105 + .035 * Math.sin(t * 3.1)) * rr(.7, 1.15), 1, rnd(), 0, 1); }
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = i / 7, p = [s * rr(.075, .115), 1.565 + .045 * rnd(), .60]; put(p, [s * .93, -.20 + .42 * a, .26], [s * .5, .1, .8], rr(.42, .62), 1.15, rnd(), 1, 2); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put([s * (.10 + .03 * i), 1.835, .53], [s * .45, .9, .28], [0, .5, .8], rr(.17, .26), 1.1, rnd(), 1, 2);
    return { skin, tris: V.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I), hair: out.subarray(0, o), n: o / 14 };
  };
})();
