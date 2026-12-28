/* dog.js - one long balloon, twisted into a dog. A handful of angles in, a list of balloon pieces out (A, middle, B, thickness). */
(() => {
  'use strict';
  const { sin, cos, sqrt, max, min, hypot, PI } = Math;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)], clamp = (x, a, b) => min(b, max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // the pose: hips x y z, turn, rear up, legs (front near/far, back near/far), neck, head turn and nod, ears, tail, embrace
  const REST = { x: 0, y: .98, z: 0, yaw: 0, pitch: .02, fa: .05, fb: .05, ba: -.05, bb: -.05, nk: .42, hy: 0, hp: .04, ear: .30, sp: .30, tail: .50, wag: 0, hug: 0, len: 1.22, air: 1 };
  function pieces(P, cx = 1.5) {
    const cy = cos(P.yaw), sy = sin(P.yaw), f = [cy, 0, sy], s = [-sy, 0, cy], up = [0, 1, 0], b = add(mul(f, cos(P.pitch)), up, sin(P.pitch)), u = add(mul(f, -sin(P.pitch)), up, cos(P.pitch)), a = P.air, fat = .35 + .65 * Math.pow(max(a, 0), .8), ln = .55 + .45 * a;
    const H = [P.x, P.y, P.z], C = add(H, b, P.len * ln), out = [], seg = (A, B, L0, R, bend, side, o = {}) => { const L = hypot(...add(B, A, -1)); if (B[1] < .0) B = [B[0], 0, B[2]]; out.push({ A, B, M: add(mix3(A, B, .5), bend || [0, 0, 0]), R: R * fat * clamp(sqrt(L0 * ln / max(L, .2)), .8, 1.35), side: side || s, ...o }); return B; };
    for (const [k, an] of [[1, P.ba], [-1, P.bb]]) seg(add(H, s, k * .10), add(add(H, add(mul(up, -cos(an)), f, sin(an)), 1.0 * ln), s, k * .26), .98, .265, mul(s, k * .05));
    seg(H, C, 1.22, .335, mul(u, .05), s);
    for (const [k, an] of [[1, P.fa], [-1, P.fb]]) {
      const B0 = add(add(C, add(mul(u, -cos(an)), b, sin(an)), 1.0 * ln), s, k * .26), B1 = [cx + .30, C[1] - .34, P.z + k * .40], M1 = [0, -.05, k * .50]; let B = mix3(B0, B1, P.hug);
      seg(add(C, s, k * .10), B, .98, .255, mix3(mul(s, k * .05), M1, P.hug), P.hug > .5 ? up : s);
    }
    const nd = norm(add(add(mul(b, sin(P.nk)), u, cos(P.nk)), s, P.hug * .42)), N = add(C, nd, .74 * ln); seg(C, N, .74, .255, null, s);
    const hf = add(mul(f, cos(P.hy)), s, sin(P.hy)), hs = add(mul(f, -sin(P.hy)), s, cos(P.hy)), d = add(mul(hf, cos(P.hp)), up, sin(P.hp)), hu = add(mul(hf, -sin(P.hp)), up, cos(P.hp));
    const Q = add(N, d, .98 * ln); seg(N, Q, .98, .265, mul(hu, .035), hs); out.push({ A: add(Q, d, -.05), B: add(Q, d, .035), M: add(Q, d, -.008), R: .052, side: hs, small: 1 }, { A: add(Q, d, .02), B: add(Q, d, .085), M: add(Q, d, .06), R: .068, side: hs, small: 1 });
    for (const k of [1, -1]) { const e = P.ear + k * (.17 + (P.ed || 0)), ed = norm(add(add(mul(hu, cos(e)), d, -sin(e)), hs, k * P.sp)); seg(add(N, hs, k * .05), add(N, ed, .82 * ln), .82, .215, add(mul(hs, k * .05), d, -.04), hs); }
    const w = P.wag, td = norm(add(add(mul(u, cos(P.tail)), b, -sin(P.tail)), s, w)), T = add(H, td, .95 * ln); seg(H, T, .95, .165, add(mul(b, -.10), s, -w * .13), s); out.push({ A: add(T, td, -.05), B: add(add(T, td, .15), s, w * .06), M: add(T, td, .05), R: .045, side: s, small: 1 });
    out.nose = Q; out.nk = N; out.H = H; out.C = C; out.d = d; return out;
  }
  window.Balloon = { REST, pieces, add, mul, dot, cross, norm, mix, mix3, clamp, ss };
})();
