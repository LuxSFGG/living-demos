/* field.js - one sunflower as a handful of triangles, in three finenesses, and where some thousands of them stand.
   Every corner carries: place (x, y, z), part (0 stem, 1 leaf, 2 petal, 3 disc, 4 back of the head, 5 root), a direction, and two numbers for the pattern on it. */
(() => {
  'use strict';
  const { sin, cos, PI, max, min, hypot, sqrt, abs, pow } = Math, TAU = PI * 2, ss = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // the valley: flat in front, a slope that looks at us behind, a ridge
  const ground = (x, z) => { const d = -z; return 8.6 * pow(ss(6, 104, d), 1.15) + .0016 * x * x * ss(0, 60, d) + (.35 * sin(x * .11 + 1.3) * cos(z * .09) + .22 * sin(x * .23 - z * .17)) * ss(-14, 20, d) * (1 - .4 * ss(60, 100, d)) - 7 * ss(108, 150, d); };
  function mesh(q) {
    const v = [], ix = [], P = (x, y, z, k, nx, ny, nz, u, w) => { v.push(x, y, z, k, nx, ny, nz, u, w); return v.length / 9 - 1; }, T = (a, b, c) => ix.push(a, b, c), Q = (a, b, c, d) => { T(a, b, c); T(a, c, d); };
    // stem: x, y = round it, z = how far up
    const sn = [8, 4, 3][q], sm = [9, 4, 1][q]; for (let j = 0; j <= sm; j++) for (let i = 0; i < sn; i++) { const a = i / sn * TAU; P(cos(a), sin(a), j / sm, 0, cos(a), sin(a), 0, i / sn, j / sm); } for (let j = 0; j < sm; j++) for (let i = 0; i < sn; i++) { const o = j * sn, k = (i + 1) % sn; Q(o + i, o + k, o + sn + k, o + sn + i); }
    // leaves: x = along, y = across, z = side; direction x = 1 for the lower pair
    const ln = [8, 4, 2][q], wide = u => .62 * pow(max(0, sin(PI * pow(u, .62))), .8) * (1 - .25 * u); for (const low of q > 1 ? [0] : [0, 1]) for (const s of [-1, 1]) { const o = v.length / 9; for (let j = 0; j <= ln; j++) for (const c of [-1, 0, 1]) { const u = j / ln; P(u, c * (q > 1 && j === 1 ? .52 : wide(u) + (j === 0 ? .05 : 0)), s, 1, low, abs(c), 0, u, c); } for (let j = 0; j < ln; j++) for (let c = 0; c < 2; c++) { const a = o + j * 3 + c; Q(a, a + 1, a + 4, a + 3); } }
    // petals, in head size 1: outer ring, inner ring
    const rings = [[[21, 1.0, .0, 0], [19, .86, .09, .5]], [[17, 1.0, .0, 0]], [[11, 1.0, .0, 0]]][q], pn = [7, 3, 1][q];
    for (const [n, R, lift, sh] of rings) for (let i = 0; i < n; i++) { const a = (i + sh) / n * TAU + .13 * sin(i * 7.3), L = R * (1 + .10 * sin(i * 4.1 + 1)), ca = cos(a), sa = sin(a), W = [.135, .185, .30][q], r0 = .40, tw = .35 * sin(i * 5.7), o = v.length / 9;
      for (let j = 0; j <= pn; j++) { const u = pn > 1 ? j / pn : j, r = r0 + (L - r0) * u, w = pn > 1 ? W * pow(sin(PI * min(1, .16 + .84 * pow(u, .85))), .75) * (u > .99 ? .12 : 1) : j ? W * .28 : W * .62, z = .05 + lift + .16 * sin(u * 2.5) - .10 * u * u + .05 * sin(i * 3.3) * u; for (const c of q > 1 ? [-1, 1] : [-1, 0, 1]) { const y = c * w, zz = z + (abs(c) ? .035 : 0) * sin(PI * u) + tw * y * u, k = -.32 * cos(u * 2.5) + .25 * u; let nx = ca * k - sa * (-c * .35 - tw * u), ny = sa * k + ca * (-c * .35 - tw * u), nz = 1; const m = hypot(nx, ny, nz); P(ca * r - sa * y, sa * r + ca * y, zz, 2, nx / m, ny / m, nz / m, u, c + i * 4); } }
      const c = q > 1 ? 2 : 3; for (let j = 0; j < pn; j++) for (let k = 0; k < c - 1; k++) { const p = o + j * c + k; Q(p, p + 1, p + 1 + c, p + c); } }
    // the disc, a low dome; the green back
    const dn = [28, 14, 8][q], dm = [5, 2, 1][q]; let o = P(0, 0, .20, 3, 0, 0, 1, 0, 0); for (let j = 1; j <= dm; j++) for (let i = 0; i < dn; i++) { const a = i / dn * TAU, r = .50 * j / dm, t = r / .5, z = .20 - .13 * t * t * t; const nr = .75 * t * t, m = hypot(nr, 1); P(cos(a) * r, sin(a) * r, z, 3, cos(a) * nr / m, sin(a) * nr / m, 1 / m, cos(a) * t, sin(a) * t); } for (let i = 0; i < dn; i++) { const k = (i + 1) % dn; T(o, o + 1 + i, o + 1 + k); for (let j = 0; j < dm - 1; j++) Q(o + 1 + j * dn + i, o + 1 + j * dn + dn + i, o + 1 + j * dn + dn + k, o + 1 + j * dn + k); }
    const bn = [18, 12, 7][q]; o = P(0, 0, -.24, 4, 0, 0, -1, -1, 0); for (let i = 0; i < bn; i++) { const a = i / bn * TAU, s = q && i % 2 ? .82 : 1.08; P(cos(a) * .34, sin(a) * .34, -.16, 4, cos(a) * .6, sin(a) * .6, -.8, -.6, 0); P(cos(a) * (q ? .60 * s : .46), sin(a) * (q ? .60 * s : .46), .0, 4, cos(a) * .85, sin(a) * .85, -.5, q ? .8 : -.2, 0); } for (let i = 0; i < bn; i++) { const k = (i + 1) % bn; T(o, o + 1 + k * 2, o + 1 + i * 2); Q(o + 1 + i * 2, o + 1 + k * 2, o + 2 + k * 2, o + 2 + i * 2); }
    if (!q) for (const [m, r0, L, z0, sh, W] of [[15, .30, .50, -.17, 0, .115], [13, .20, .42, -.225, .5, .11]]) for (let i = 0; i < m; i++) { const a = (i + sh) / m * TAU + .16 * sin(i * 5.3 + m), ca = cos(a), sa = sin(a), l = L * (1 + .16 * sin(i * 3.7 + m)), cu = .10 + .13 * sin(i * 2.9 + m), o = v.length / 9; for (let j = 0; j <= 4; j++) { const u = j / 4, r = r0 + l * u, w = W * pow(1 - u, .62) * (.72 + 1.1 * u) + .003, z = z0 + .13 * u - cu * u * u * u * 1.6; for (const c of [-1, 0, 1]) { const y = c * w, n = hypot(.32, 1); P(ca * r - sa * y, sa * r + ca * y, z + (c ? .022 * (1 - u) : -.012), 4, (ca * .28 - sa * c * .5) / n, (sa * .28 + ca * c * .5) / n, -.95 / n, u, c); } } for (let j = 0; j < 4; j++) for (let c = 0; c < 2; c++) { const p = o + j * 3 + c; Q(p, p + 1, p + 4, p + 3); } }
    // roots, only the fine one has them; they are seen when somebody leaves the ground
    if (!q) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, o = v.length / 9; for (let j = 0; j <= 4; j++) { const u = j / 4, r = .04 + .24 * u, y = -.05 - .20 * u + .12 * sin(u * 5 + i * 2) * u, w = .035 * (1 - u * .85); for (const c of [-1, 0, 1]) P(cos(a) * r - sin(a) * c * w, y + (c ? 0 : w), sin(a) * r + cos(a) * c * w, 5, 0, 1, 0, u, c); } for (let j = 0; j < 4; j++) for (let c = 0; c < 2; c++) { const p = o + j * 3 + c; Q(p, p + 1, p + 4, p + 3); } }
    return { v: new Float32Array(v), ix: new Uint16Array(ix) };
  }
  // who stands where. home = the small one's molehill, eye = where the camera usually is
  function plant(tan, home, eye) {
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, out = [[], [], []]; let row = 0;
    for (let d = 3.4; d < 122; d += .84 + d * .0078, row++) { const step = .96 + d * .0086, W = d * tan + 3.2, z = eye[2] - d; for (let x = -W + (row % 2) * step * .5; x < W; x += step) { const px = x + (rnd() - .5) * step * .62, pz = z + (rnd() - .5) * .62, dh = hypot(px - home[0], (pz - home[2])), ahead = pz > home[2] - .4 && abs(px - home[0] * (d / (eye[2] - home[2])) * 1) < .95 + .055 * d + .5 * rnd(); const r = rnd(), r2 = rnd(), r3 = rnd(); if (dh < 1.75 || ahead) continue; const fine = d < 9.5 || dh < 5.2 ? 0 : d < 31 ? 1 : 2; out[fine].push([px, ground(px, pz), pz, 1.72 + .55 * r + .12 * sin(px * .5) - (dh < 4 ? .25 : 0), .46 + .13 * r2 + d * .0016, r3, rnd() * TAU, d]); } }
    // a few loners in the clearing, off to the sides
    const all = [].concat(...out), n = all.length; return { n, counts: out.map(o => o.length), all };
  }
  window.Field = { ground, mesh, plant, ss };
})();
