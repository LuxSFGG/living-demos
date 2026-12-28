/* animals.js - three animals as formulas. Everything in here runs in a worker: it grows the bodies out of
   soft lumps, finds out which bone moves which point, and cuts the two coats (stripes, patches) to fit every wearer. */
window.ANIMALS = function () {
  'use strict';
  const { min, max, abs, sqrt, exp, floor, sin, cos, PI, round } = Math, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), f = (a, b, c) => h3(i + a, j + b, k + c); return mix(mix(mix(f(0, 0, 0), f(1, 0, 0), u), mix(f(0, 1, 0), f(1, 1, 0), u), v), mix(mix(f(0, 0, 1), f(1, 0, 1), u), mix(f(0, 1, 1), f(1, 1, 1), u), v), w) * 2 - 1; };
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // C = a lump from a to b, radius ra to rb. o: b bones at both ends, k softness, z flattening, m second colour, v stripe numbers at both ends, r region, s patch size
  const C = (a, b, ra, rb, o = {}) => ({ t: 0, a, b, ra, rb, k: .1, z: 1, m: 0, v: [0, 0], r: 0, s: .2, bo: [0, 0], th: 0, tr: null, ...o });
  // O = an egg: centre, radii, turned by yaw then pitch
  const O = (c, r, o = {}) => ({ t: 1, a: c, b: c, R: r, yaw: 0, pit: 0, rol: 0, k: .1, m: 0, v: [0, 0], r: 0, s: .2, bo: [0, 0], th: 0, tr: null, ...o });
  const two = f => [...f(1), ...f(-1)];

  function zebra() {
    const B = [['root', -1, [-.2, 1.02, 0]], ['chest', 0, [.2, 1.0, 0]], ['neckA', 1, [.5, 1.14, 0]], ['neckB', 2, [.72, 1.42, 0]], ['head', 3, [.90, 1.70, 0]], ['earL', 4, [.86, 1.83, .09]], ['earR', 4, [.86, 1.83, -.09]], ['tail', 0, [-.78, 1.16, 0]],
      ['FLu', 1, [.42, .92, .16]], ['FLl', 8, [.45, .47, .16]], ['FRu', 1, [.42, .92, -.16]], ['FRl', 10, [.45, .47, -.16]], ['BLu', 0, [-.50, .96, .16]], ['BLl', 12, [-.60, .52, .16]], ['BRu', 0, [-.50, .96, -.16]], ['BRl', 14, [-.60, .52, -.16]]];
    const P = [
      C([-.50, 1.06, 0], [.0, 1.0, 0], .315, .335, { bo: [0, 0], v: [1.2, 5.6], k: .12 }), C([.0, 1.0, 0], [.42, 1.04, 0], .335, .30, { bo: [0, 1], v: [5.6, 9.2], k: .12 }),
      C([.46, 1.12, 0], [.72, 1.46, 0], .225, .165, { bo: [1, 3], v: [9.6, 13.2], k: .14 }), C([.72, 1.46, 0], [.89, 1.72, 0], .165, .15, { bo: [3, 4], v: [13.2, 16], k: .08 }),
      O([.94, 1.73, 0], [.19, .18, .155], { bo: [4, 4], v: [16.6, 16.6], k: .06 }), C([1.0, 1.70, 0], [1.30, 1.47, 0], .145, .10, { bo: [4, 4], v: [17, 20.6], k: .07 }), O([1.33, 1.44, 0], [.125, .115, .118], { bo: [4, 4], m: 1, k: .04, v: [21, 21] }),
      C([.42, 1.40, 0], [.70, 1.72, 0], .10, .115, { z: .34, bo: [2, 3], v: [9.8, 13.4], k: .03 }), C([.70, 1.72, 0], [.93, 1.97, 0], .115, .075, { z: .34, bo: [3, 4], v: [13.4, 16.4], k: .03 }),
      ...two(s => { const e = s > 0 ? 5 : 6; return [C([.86, 1.84, .09 * s], [.84, 2.03, .135 * s], .062, .055, { bo: [e, e], v: [16, 17.2], k: .04, r: 7 }), C([.84, 2.03, .135 * s], [.84, 2.11, .15 * s], .05, .018, { bo: [e, e], m: .8, k: .02 }),
        O([1.42, 1.465, .055 * s], [.028, .022, .020], { cut: 1, k: .02, bo: [4, 4] })]; }),
      ...two(s => { const f = s > 0 ? 8 : 10, b = s > 0 ? 12 : 14, z = .16 * s, r = s > 0 ? 2 : 3; return [
        C([.42, .98, z * .8], [.45, .47, z], .165, .078, { bo: [f, f], v: [8.6, 4.2], k: .09, r, s: .13 }), C([.45, .47, z], [.435, .13, z], .078, .056, { bo: [f + 1, f + 1], v: [4.2, .2], k: .04, r, s: .11 }), C([.435, .13, z], [.46, .035, z], .066, .088, { bo: [f + 1, f + 1], m: 1, k: .02, r }),
        C([-.47, 1.05, z * .85], [-.52, .74, z], .245, .155, { bo: [b, b], v: [1.6, -1.8], k: .10, r: r + 2, s: .16 }), C([-.52, .74, z], [-.62, .50, z], .15, .078, { bo: [b, b + 1], v: [-1.8, -4], k: .05, r: r + 2, s: .12 }), C([-.62, .50, z], [-.56, .13, z], .078, .058, { bo: [b + 1, b + 1], v: [-4, -8], k: .04, r: r + 2, s: .11 }), C([-.56, .13, z], [-.535, .035, z], .066, .088, { bo: [b + 1, b + 1], m: 1, k: .02, r: r + 2 })]; }),
      C([-.76, 1.18, 0], [-.93, .92, 0], .04, .034, { bo: [7, 7], v: [-20, -17], k: .03, r: 6 }), C([-.93, .92, 0], [-.97, .60, 0], .05, .075, { bo: [7, 7], m: 1, k: .03, r: 6 }),
      O([1.40, 1.375, 0], [.09, .012, .11], { cut: 1, k: .02, bo: [4, 4] })];
    return { name: 'zebra', B, P, cell: .0215, lo: [-1.12, -.03, -.46], hi: [1.52, 2.18, .46], bw: .035, vw: .055, gap: .012, eyes: [[1.075, 1.755, .126], .062, [.62, .16, .86]] };
  }
  function giraffe() {
    const B = [['root', -1, [-.2, 2.0, 0]], ['chest', 0, [.2, 2.05, 0]], ['neckA', 1, [.5, 2.3, 0]], ['neckB', 2, [.82, 3.0, 0]], ['head', 14, [1.24, 4.18, 0]], ['earL', 4, [1.16, 4.26, .11]], ['earR', 4, [1.16, 4.26, -.11]], ['tail', 0, [-.74, 2.05, 0]],
      ['FLu', 1, [.45, 1.75, .18]], ['FLl', 8, [.49, .88, .18]], ['FRu', 1, [.45, 1.75, -.18]], ['FRl', 10, [.49, .88, -.18]], ['BLu', 0, [-.48, 1.72, .18]], ['BLl', 12, [-.60, .92, .18]], ['neckC', 3, [1.03, 3.55, 0]], ['BRu', 0, [-.48, 1.72, -.18]], ['BRl', 15, [-.60, .92, -.18]]];
    const P = [
      C([-.48, 1.93, 0], [.0, 1.95, 0], .33, .38, { bo: [0, 0], v: [1, 3.9], k: .12, s: .25 }), C([.0, 1.95, 0], [.45, 2.08, 0], .38, .36, { bo: [0, 1], v: [3.9, 6.4], k: .12, s: .25 }),
      C([.48, 2.22, 0], [.82, 3.0, 0], .29, .185, { bo: [1, 3], v: [6.8, 11.2], k: .2, s: .21 }), C([.82, 3.0, 0], [1.03, 3.55, 0], .185, .155, { bo: [3, 14], v: [11.2, 14.4], k: .08, s: .18 }), C([1.03, 3.55, 0], [1.21, 4.14, 0], .155, .135, { bo: [14, 4], v: [14.4, 17.8], k: .08, s: .16 }),
      O([1.25, 4.18, 0], [.19, .165, .15], { bo: [4, 4], v: [18.4, 18.4], k: .06, s: .12 }), C([1.30, 4.15, 0], [1.60, 3.97, 0], .14, .088, { bo: [4, 4], v: [18.8, 22], k: .07, s: .10 }), O([1.65, 3.95, 0], [.125, .092, .112], { bo: [4, 4], k: .05, m: .3, v: [22, 22], s: 0 }),
      C([.40, 2.46, 0], [.70, 3.05, 0], .08, .085, { z: .34, bo: [2, 3], m: 1, k: .02 }), C([.70, 3.05, 0], [.91, 3.60, 0], .085, .08, { z: .34, bo: [3, 14], m: 1, k: .02 }), C([.91, 3.60, 0], [1.10, 4.20, 0], .08, .07, { z: .34, bo: [14, 4], m: 1, k: .02 }),
      ...two(s => { const e = s > 0 ? 5 : 6; return [C([1.16, 4.25, .12 * s], [1.10, 4.29, .32 * s], .058, .05, { bo: [e, e], k: .03, s: 0, v: [18, 20], r: 7 }), C([1.10, 4.29, .32 * s], [1.08, 4.31, .40 * s], .046, .016, { bo: [e, e], k: .02, s: 0 }),
        C([1.22, 4.30, .072 * s], [1.17, 4.50, .085 * s], .042, .032, { bo: [4, 4], k: .03, s: 0, v: [18.4, 18.4] }), O([1.165, 4.53, .087 * s], [.052, .052, .052], { bo: [4, 4], m: 1, k: .015 }), O([1.745, 3.985, .05 * s], [.022, .018, .018], { cut: 1, k: .02, bo: [4, 4] })]; }),
      ...two(s => { const f = s > 0 ? 8 : 10, b = s > 0 ? 12 : 15, z = .18 * s, r = s > 0 ? 2 : 3; return [
        C([.45, 1.85, z * .8], [.49, .88, z], .19, .088, { bo: [f, f], v: [6, .6], k: .10, r, s: .17 }), C([.49, .88, z], [.475, .15, z], .088, .062, { bo: [f + 1, f + 1], v: [.6, -4.4], k: .04, r, s: .0 }), C([.475, .15, z], [.50, .04, z], .074, .10, { bo: [f + 1, f + 1], m: 1, k: .02, r }),
        C([-.44, 1.88, z * .85], [-.50, 1.40, z], .26, .155, { bo: [b, b], v: [1.2, -1.8], k: .10, r: r + 2, s: .19 }), C([-.50, 1.40, z], [-.61, .90, z], .155, .085, { bo: [b, b + 1], v: [-1.8, -5], k: .06, r: r + 2, s: .15 }), C([-.61, .90, z], [-.56, .15, z], .085, .062, { bo: [b + 1, b + 1], v: [-5, -10], k: .04, r: r + 2, s: 0 }), C([-.56, .15, z], [-.535, .04, z], .074, .10, { bo: [b + 1, b + 1], m: 1, k: .02, r: r + 2 })]; }),
      C([-.76, 2.08, 0], [-.90, 1.62, 0], .038, .03, { bo: [7, 7], k: .03, r: 6, s: 0, v: [-20, -17] }), C([-.90, 1.62, 0], [-.93, 1.28, 0], .045, .07, { bo: [7, 7], m: 1, k: .03, r: 6 }),
      O([1.74, 3.895, 0], [.10, .010, .105], { cut: 1, k: .02, bo: [4, 4] })];
    return { name: 'giraffe', B, P, cell: .027, lo: [-1.06, -.03, -.50], hi: [1.84, 4.66, .50], bw: .04, vw: .07, gap: .016, eyes: [[1.375, 4.215, .122], .062, [.60, .14, .86]] };
  }
  function elephant() {
    const T = 10, B = [['root', -1, [-.4, 1.75, 0]], ['chest', 0, [.4, 1.75, 0]], ['neckA', 1, [.85, 2.0, 0]], ['jaw', 4, [1.45, 1.80, 0]], ['head', 2, [1.10, 2.15, 0]], ['earL', 4, [1.12, 2.45, .46]], ['earR', 4, [1.12, 2.45, -.46]], ['tail', 0, [-1.62, 2.1, 0]],
      ['FLu', 1, [.55, 1.35, .44]], ['FLl', 8, [.60, .70, .44]], ['FRu', 1, [.55, 1.35, -.44]], ['FRl', 10, [.60, .70, -.44]], ['BLu', 0, [-.95, 1.35, .44]], ['BLl', 12, [-.92, .68, .44]], ['BRu', 0, [-.95, 1.35, -.44]], ['BRl', 14, [-.92, .68, -.44]]];
    const T0 = [1.78, 2.05], TL = 1.95, n0 = B.length; for (let i = 0; i < T; i++) B.push(['t' + i, 4, [T0[0] + TL * i / T, T0[1], 0]]);
    const P = [
      C([-.90, 1.82, 0], [-.15, 1.72, 0], .78, .90, { bo: [0, 0], v: [1, 4.2], k: .3, s: .40 }), C([-.15, 1.72, 0], [.52, 1.84, 0], .90, .76, { bo: [0, 1], v: [4.2, 7], k: .3, s: .40 }),
      C([.70, 1.98, 0], [1.15, 2.16, 0], .62, .50, { bo: [1, 4], v: [7.4, 9.2], k: .2, s: .32 }),
      O([1.30, 2.32, .15], [.44, .47, .36], { bo: [4, 4], v: [10, 10], k: .14, s: .26 }), O([1.30, 2.32, -.15], [.44, .47, .36], { bo: [4, 4], v: [10, 10], k: .14, s: .26 }),
      C([1.38, 2.20, 0], [1.80, 2.05, 0], .43, .275, { bo: [4, 4], v: [10.4, 12.4], k: .16, s: .24, tr: [0, 0] }),
      C([1.32, 1.86, 0], [1.72, 1.70, 0], .27, .10, { bo: [4, 3], v: [10.4, 12], k: .09, s: .2 }),
      ...Array.from({ length: T }, (_, i) => C([T0[0] + TL * i / T, T0[1], 0], [T0[0] + TL * (i + 1) / T, T0[1], 0], mix(.27, .085, (i / T) ** .8), mix(.27, .085, ((i + 1) / T) ** .8), { bo: [n0 + max(0, i - .5 | 0), n0 + i], bt: 1, v: [12.6 + i * 1.12, 13.72 + i * 1.12], k: .05, s: mix(.2, .11, i / T), tr: [i / T, (i + 1) / T] })),
      C([T0[0] + TL, T0[1] + .03, 0], [T0[0] + TL + .045, T0[1] + .055, 0], .055, .03, { bo: [n0 + T - 1, n0 + T - 1], tr: [1, 1], k: .04, s: 0, v: [23.8, 23.8] }),
      ...two(s => [O([T0[0] + TL + .07, T0[1] - .005, .034 * s], [.075, .038, .024], { cut: 1, k: .015, bo: [n0 + T - 1, n0 + T - 1] })]),
      ...two(s => { const e = s > 0 ? 5 : 6; return [
        O([.80, 2.24, .80 * s], [.56, .60, .070], { yaw: .62 * s, rol: 0, bo: [e, e], k: .05, r: 7 + (s < 0), v: [1, 1], ear: 1, s: .27, th: 1 }), O([.92, 1.86, .74 * s], [.30, .46, .062], { yaw: .62 * s, bo: [e, e], k: .10, r: 7 + (s < 0), v: [1, 1], ear: 1, s: .24, th: 1 }),
        C([1.56, 1.88, .235 * s], [1.80, 1.66, .30 * s], .092, .082, { bo: [4, 4], k: .05, m: .0, v: [12, 12], s: 0 }), C([1.80, 1.66, .30 * s], [2.12, 1.50, .33 * s], .070, .054, { bo: [4, 4], k: .015, m: 1 }), C([2.12, 1.50, .33 * s], [2.40, 1.58, .30 * s], .054, .016, { bo: [4, 4], k: .015, m: 1 })]; }),
      ...two(s => { const f = s > 0 ? 8 : 10, b = s > 0 ? 12 : 14, z = .44 * s, r = s > 0 ? 2 : 3, nail = (x, w, bo) => [-.62, 0, .62].map(a => O([x + .285 * cos(a), .075, z + .285 * sin(a)], [.035, .062, .062], { yaw: -a, m: 1, k: .012, bo: [bo, bo], r: w })); return [
        C([.55, 1.55, z * .85], [.60, .70, z], .44, .265, { bo: [f, f], v: [6.6, 2.8], k: .16, r, s: .29 }), C([.60, .70, z], [.60, .10, z], .262, .295, { bo: [f + 1, f + 1], v: [2.8, .2], k: .08, r, s: .23 }), ...nail(.60, r, f + 1),
        C([-.90, 1.60, z * .85], [-.90, .68, z], .52, .26, { bo: [b, b], v: [1.4, -2.6], k: .16, r: r + 2, s: .30 }), C([-.90, .68, z], [-.94, .10, z], .26, .29, { bo: [b + 1, b + 1], v: [-2.6, -5.2], k: .08, r: r + 2, s: .23 }), ...nail(-.94, r + 2, b + 1)]; }),
      C([-1.60, 2.12, 0], [-1.86, 1.35, 0], .06, .038, { bo: [7, 7], k: .06, r: 6, s: 0, v: [-20, -16] }), C([-1.86, 1.35, 0], [-1.89, 1.06, 0], .045, .065, { bo: [7, 7], k: .03, r: 6, s: 0 }),
      O([1.72, 1.80, 0], [.20, .028, .20], { cut: 1, k: .04, bo: [4, 4] })];
    return { name: 'elephant', B, P, cell: .042, lo: [-2.02, -.05, -1.36], hi: [3.92, 2.92, 1.36], bw: .07, vw: .13, gap: .024, trunk: { n: T, first: n0, at: [T0[0], T0[1], 0], len: TL }, eyes: [[1.585, 2.335, .366], .102, [.60, .10, .80]] };
  }
  // the flat-topped tree far away
  function acacia() {
    const P = [C([0, 0, 0], [.12, 1.5, .05], .17, .11, { k: .1, m: 1 }), C([.12, 1.5, .05], [-.7, 2.7, .1], .10, .05, { k: .06, m: 1 }), C([.12, 1.5, .05], [.9, 2.75, -.1], .10, .05, { k: .06, m: 1 }), C([.12, 1.5, .05], [.15, 2.8, .4], .08, .04, { k: .06, m: 1 })];
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = sqrt(i / 26) * 1.75; P.push(O([r * cos(a) * 1.15 + .1, 3.0 - r * r * .10 + .16 * rnd(), r * sin(a) * .9], [.52 + .2 * rnd(), .17 + .09 * rnd(), .5], { k: .09 })); }
    return { name: 'tree', B: [['root', -1, [0, 0, 0]]], P, cell: .085, lo: [-2.9, -.1, -2.5], hi: [3.1, 3.7, 2.5], bw: .1, vw: .1, rough: .09 };
  }

  function grow(A, coats) {
    const P = A.P.map(p => ({ ...p })), N = P.length; for (const p of P) if (p.t) { p.cy = cos(p.yaw); p.sy = sin(p.yaw); }
    const D = new Float32Array(N), TT = new Float32Array(N);
    const one = (p, i, x, y, z) => {
      if (p.t) { let a = x - p.a[0], b = y - p.a[1], c = z - p.a[2]; if (p.yaw) { const q = a * p.cy - c * p.sy; c = a * p.sy + c * p.cy; a = q; } const R = p.R, k0 = sqrt((a / R[0]) ** 2 + (b / R[1]) ** 2 + (c / R[2]) ** 2), k1 = sqrt((a / R[0] ** 2) ** 2 + (b / R[1] ** 2) ** 2 + (c / R[2] ** 2) ** 2); TT[i] = p.ear ? a / R[0] * .5 + .5 : .5; if (p.ear) { const t = R[2], A = R[0] - t, B = R[1] - t, k = sqrt((a / A) ** 2 + (b / B) ** 2), g = sqrt((a / A ** 2) ** 2 + (b / B ** 2) ** 2), e = g < 1e-6 ? -A : k * (k - 1) / g, w = c + .10 * (1 - k * k) * (p.yaw > 0 ? 1 : -1) * .6; return e > 0 ? sqrt(e * e + w * w) - t : max(abs(w), 0) - t; } return k1 < 1e-6 ? -min(R[0], R[1], R[2]) : k0 * (k0 - 1) / k1; }
      const A = p.a, Q = p.b, ux = Q[0] - A[0], uy = Q[1] - A[1], uz = Q[2] - A[2], t = cl(((x - A[0]) * ux + (y - A[1]) * uy + (z - A[2]) * uz) / (ux * ux + uy * uy + uz * uz)); TT[i] = t; const a = x - A[0] - ux * t, b = y - A[1] - uy * t, c = (z - A[2] - uz * t) / p.z, l = sqrt(a * a + b * b + c * c) - mix(p.ra, p.rb, t); return p.z < 1 ? l * (l < 0 ? p.z : mix(p.z, 1, cl(abs(c) < 1e-6 ? 1 : sqrt(a * a + b * b) / (abs(c) + sqrt(a * a + b * b))))) : l;
    };
    let act = P.map((_, i) => i), all = act; const near = (x, y, z, R) => { let m = 1e9; for (const i of all) { const e = D[i] = one(P[i], i, x, y, z); if (!P[i].cut) m = min(m, e); } act = all.filter(i => D[i] < max(m, 0) + R * 2.4 + P[i].k); D.fill(9); };
    const sd = (x, y, z) => { let d = 1e3; for (let j = 0; j < act.length; j++) { const i = act[j], p = P[i]; if (p.cut) continue; const e = D[i] = one(p, i, x, y, z), k = p.k, h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * .25; } for (let j = 0; j < act.length; j++) { const i = act[j], p = P[i]; if (!p.cut) continue; const e = -one(p, i, x, y, z), k = p.k, h = max(k - abs(d - e), 0) / k; D[i] = 9; d = max(d, e) + h * h * k * .25; } if (A.rough) d += A.rough * noise(x * 3.4, y * 5, z * 3.4) * (y > 2.4 ? 1 : .2); return max(d, -y); };
    const c = A.cell, lo = A.lo, nx = floor((A.hi[0] - lo[0]) / c) + 2, ny = floor((A.hi[1] - lo[1]) / c) + 2, nz = floor((A.hi[2] - lo[2]) / c) + 2, V = new Float32Array(nx * ny * nz), S = 5, far = c * S * .87 * 1.35;
    for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) {
      act = all; const mx = lo[0] + (i + S / 2 - .5) * c, my = lo[1] + (j + S / 2 - .5) * c, mz = lo[2] + (k + S / 2 - .5) * c, d = sd(mx, my, mz), out = abs(d) > far + (A.rough || 0); if (!out) near(mx, my, mz, c * S * .87);
      for (let w = k; w < min(nz, k + S); w++) for (let v = j; v < min(ny, j + S); v++) for (let u = i; u < min(nx, i + S); u++) V[u + nx * (v + ny * w)] = out ? d : sd(lo[0] + u * c, lo[1] + v * c, lo[2] + w * c);
    }
    // surface nets: one point per crossed cell, then pulled onto the true surface
    const M = new Int32Array(nx * ny * nz).fill(-1), X = [], I = [], bl = new Map(), Bq = 6, co = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = i + nx * (j + ny * k); let s = 0; for (let e = 0; e < 8; e++) if (V[q + co[e]] < 0) s++; if (!s || s === 8) continue; let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of ED) { const va = V[q + co[a]], vb = V[q + co[b]]; if (va < 0 === vb < 0) continue; const t = va / (va - vb); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); n++; } const bk = floor(i / Bq) + 256 * (floor(j / Bq) + 256 * floor(k / Bq)); let bz = bl.get(bk); if (!bz) bl.set(bk, bz = []); bz.push(X.length / 3); M[q] = X.length / 3; X.push(lo[0] + (i + x / n) * c, lo[1] + (j + y / n) * c, lo[2] + (k + z / n) * c); }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); }, nxy = nx * ny;
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = i + nx * (j + ny * k), s = V[q] < 0; if (s !== V[q + 1] < 0) quad(M[q - nx - nxy], M[q - nxy], M[q], M[q - nx], s); if (s !== V[q + nx] < 0) quad(M[q - 1 - nxy], M[q - 1], M[q], M[q - nxy], s); if (s !== V[q + nxy] < 0) quad(M[q - 1 - nx], M[q - nx], M[q], M[q - 1], s); }
    const n = X.length / 3, buf = new ArrayBuffer(n * 28), F = new Float32Array(buf), U = new Uint8Array(buf), J = new Int8Array(buf), val = new Float32Array(n), reg = new Uint8Array(n), siz = new Float32Array(n), two_ = new Float32Array(n), e = c * .35, nb = A.B.length, wb = new Float32Array(nb), wr = new Float32Array(12);
    for (const [bk, bz] of bl) { const R = c * Bq * .87; act = all; near(lo[0] + (bk % 256 + .5) * Bq * c, lo[1] + (floor(bk / 256) % 256 + .5) * Bq * c, lo[2] + (floor(bk / 65536) + .5) * Bq * c, R * 1.5); for (const i of bz) {
      let x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2], gx, gy, gz;
      for (let s = 0; s < 2; s++) { gx = sd(x + e, y, z) - sd(x - e, y, z); gy = sd(x, y + e, z) - sd(x, y - e, z); gz = sd(x, y, z + e) - sd(x, y, z - e); const l = sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= l; gy /= l; gz /= l; if (s) break; const d = cl(sd(x, y, z), -c * .6, c * .6); x -= gx * d; y -= gy * d; z -= gz * d; }
      let ao = 0, sc = 1, sum = 0; const u = c * 2.2; for (let s = 1; s < 5; s++) { ao += max(0, 1 - max(0, sd(x + gx * u * s, y + gy * u * s, z + gz * u * s)) / (u * s)) * sc; sum += sc; sc *= .75; } ao = cl(1 - ao / sum);
      X[i * 3] = F[i * 7] = x; X[i * 3 + 1] = F[i * 7 + 1] = y; X[i * 3 + 2] = F[i * 7 + 2] = z; J[i * 28 + 12] = gx * 127; J[i * 28 + 13] = gy * 127; J[i * 28 + 14] = gz * 127; J[i * 28 + 15] = ao * 127;
      sd(x, y, z); wb.fill(0); wr.fill(0); let m = 0, mw = 1e-9, v = 0, vw = 1e-9, tr = 0, th = 0, sz = 0;
      for (let j = 0; j < act.length; j++) { const q = act[j], p = P[q]; if (p.cut) continue; const d = max(0, D[q]), t = TT[q], a = exp(-d / A.bw), g = exp(-d / A.vw), h = exp(-d / (c * .55)); wb[p.bo[0]] += a * (1 - t); wb[p.bo[1]] += a * t; m += h * p.m; mw += h; v += g * (p.ear ? 1 + t * 5 : mix(p.v[0], p.v[1], t)); vw += g; sz += g * p.s; wr[p.r] += h; if (p.tr) tr = max(tr, mix(p.tr[0], p.tr[1], t) * (d < c ? 1 : 0)); th += h * p.th; }
      let b4 = [], ws = 0; for (let s = 0; s < 4; s++) { let bi = 0, bv = 0; for (let q = 0; q < nb; q++) if (wb[q] > bv) { bv = wb[q]; bi = q; } b4.push([bi, bv]); ws += bv; wb[bi] = 0; } ws = ws || 1; let left = 255; for (let s = 3; s >= 0; s--) { const w = s ? round(b4[s][1] / ws * 255) : left; left -= w; U[i * 28 + 16 + s] = b4[s][0]; U[i * 28 + 20 + s] = w; }
      U[i * 28 + 24] = cl(m / mw) * 255; U[i * 28 + 25] = tr * 255; U[i * 28 + 26] = cl(th / mw) * 255; U[i * 28 + 27] = cl(A.trunk && tr < .01 ? 1 - cl((x - .9) / .7) : 0) * 255; val[i] = v / vw; siz[i] = sz / vw; two_[i] = m / mw; let r = 0; for (let q = 1; q < 12; q++) if (wr[q] > wr[r]) r = q; reg[i] = r;
    } }
    const out = { name: A.name, bones: A.B, trunk: A.trunk, eyes: A.eyes, buf, idx: new Uint32Array(I), n, coats: [] };
    if (!coats) return out;
    const cut = (idOf, fOf) => {
      const ids = new Map(), key = new Map(), vs = [], ix = [], num = r => { let k = ids.get(r); if (k === undefined) ids.set(r, k = ids.size); return k; };
      const own = new Int32Array(n); for (let i = 0; i < n; i++) own[i] = idOf(i);
      const put = (v, id) => { const k = v * 4096 + id + 2048; let q = key.get(k); if (q === undefined) { q = vs.length; vs.push([v, id, fOf(v, id)]); key.set(k, q); } return q; };
      for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], s = new Set([own[a], own[b], own[c]]); for (const id of s) { if (id <= -2000) continue; const A = put(a, id), B = put(b, id), C = put(c, id); if (vs[A][2] > 0 || vs[B][2] > 0 || vs[C][2] > 0) ix.push(A, B, C); } }
      const use = new Int32Array(vs.length).fill(-1), L = []; for (let i = 0; i < ix.length; i++) { const q = ix[i]; if (use[q] < 0) { use[q] = L.length; L.push(vs[q]); } ix[i] = use[q]; }
      const sb = new ArrayBuffer(L.length * 36), sf = new Float32Array(sb), su = new Uint8Array(sb), pc = []; L.forEach(([v, id, f], i) => { su.set(U.subarray(v * 28, v * 28 + 28), i * 36); sf[i * 9 + 7] = f; const k = num(id); sf[i * 9 + 8] = k; const p = pc[k] || (pc[k] = { c: [0, 0, 0], n: 0, r: 0, b: {} }); if (f > 0) { p.n++; for (let a = 0; a < 3; a++) p.c[a] += X[v * 3 + a]; const bn = U[v * 28 + 16]; p.b[bn] = (p.b[bn] || 0) + 1; } });
      for (const p of pc) { const m = p.n || 1; p.c = p.c.map(a => a / m); let b = 0, bv = -1; for (const q in p.b) if (p.b[q] > bv) { bv = p.b[q]; b = +q; } p.b = b; } L.forEach(([v, id, f], i) => { if (f > 0) { const p = pc[ids.get(id)]; p.r = max(p.r, sqrt((X[v * 3] - p.c[0]) ** 2 + (X[v * 3 + 1] - p.c[1]) ** 2 + (X[v * 3 + 2] - p.c[2]) ** 2)); } });
      return { buf: sb, idx: new Uint32Array(ix), n: L.length, pieces: pc };
    };
    // stripes: a number runs along every limb, each whole number is one stripe
    const wq = i => { const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2], q = A.name === 'elephant' ? 1.6 : A.name === 'giraffe' ? 2.4 : 3.4; return val[i] + .30 * noise(x * q, y * q, z * q + 7) + .10 * noise(x * q * 3, y * q * 3, z * q * 3); };
    out.coats.push(cut(i => two_[i] > .5 || val[i] < -11 ? -3000 : round(wq(i)) + 64 * [0, 0, 1, 2, 3, 4, 5, 6, 7][reg[i]], (i, id) => { let k = id % 64; if (k > 40) k -= 64; if (k < -24) k += 64; const ny = J[i * 28 + 13] / 127; return .285 + .07 * noise(X[i * 3] * 5, X[i * 3 + 1] * 5, 3) - abs(wq(i) - k) - max(0, -ny - .35) * .32 - max(0, two_[i] - .25); }));
    // patches: seeds spread over the skin, smaller where the limb is thin; every cell is one patch
    const Sd = [], dist = new Float32Array(n).fill(1e9), nr = new Int32Array(n).fill(-3000); let cur = 0; for (let i = 0; i < n; i++) if (siz[i] > siz[cur]) cur = i;
    for (let s = 0; s < 240; s++) { const sx = X[cur * 3], sy = X[cur * 3 + 1], sz = X[cur * 3 + 2], w = siz[cur]; Sd.push([sx, sy, sz, w]); let far = -1, fd = 1.08; for (let i = 0; i < n; i++) { if (siz[i] < .055) continue; const wob = 1 + .22 * noise(X[i * 3] * 4 / (w * 5), X[i * 3 + 1] * 4 / (w * 5), X[i * 3 + 2] * 4 / (w * 5) + s), d = sqrt((X[i * 3] - sx) ** 2 + (X[i * 3 + 1] - sy) ** 2 + (X[i * 3 + 2] - sz) ** 2) / w; if (d < dist[i]) { dist[i] = d; nr[i] = s; } if (dist[i] > fd * wob && dist[i] * (.8 + .4 * h3(i, s, 1)) > (far < 0 ? 0 : dist[far])) far = i; } if (far < 0) break; cur = far; }
    out.coats.push(cut(i => siz[i] < .055 || two_[i] > .5 ? -3000 : nr[i], (i, id) => { const s = Sd[id], x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2], w = s[3], nq = 1.6 / w, a = x + .16 * w * noise(x * nq, y * nq, z * nq), b = y + .16 * w * noise(x * nq + 9, y * nq, z * nq), c = z + .16 * w * noise(x * nq, y * nq + 9, z * nq), da = sqrt((a - s[0]) ** 2 + (b - s[1]) ** 2 + (c - s[2]) ** 2); let f = w * .92 - da; for (let q = 0; q < Sd.length; q++) { if (q === id) continue; const o = Sd[q], d = sqrt((a - o[0]) ** 2 + (b - o[1]) ** 2 + (c - o[2]) ** 2) * s[3] / o[3]; if (d - da < f * 2) f = (d - da) * .5; } return (f - A.gap - w * .035 - (siz[i] < .10 ? (.10 - siz[i]) * 1.2 : 0) - max(0, two_[i] - .2) * .3) / w; }));
    return out;
  }
  return { list: { elephant, zebra, giraffe, acacia }, grow };
};
// each animal grows in a worker, so that the page never stands still; without workers it is done here, one after the other
window.growAnimals = async () => {
  const names = ['elephant', 'zebra', 'giraffe', 'acacia'], src = `const K=(${window.ANIMALS})();onmessage=e=>{const o=K.grow(K.list[e.data](),e.data!=='acacia');postMessage(o,[o.buf,o.idx.buffer,...o.coats.flatMap(c=>[c.buf,c.idx.buffer])])}`;
  try {
    const u = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), n = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)), out = {}, todo = names.slice();
    await Promise.all(Array.from({ length: Math.min(n, names.length) }, () => new Promise((ok, no) => { const w = new Worker(u), next = () => { const k = todo.shift(); if (!k) { w.terminate(); ok(); return; } w.onmessage = e => { out[k] = e.data; next(); }; w.onerror = e => { w.terminate(); no(e); }; w.postMessage(k); }; next(); })));
    URL.revokeObjectURL(u); return out;
  } catch (e) { const K = window.ANIMALS(), out = {}; for (const k of names) { out[k] = K.grow(K.list[k](), k !== 'acacia'); await new Promise(r => setTimeout(r)); } return out; }
};
