/* boat.js - a small rowing boat, somebody in it with a lantern, looking up. Made of turned shapes; ten numbers a point: place, direction, colour, glow. */
window.Boat = scene => {
  'use strict';
  const v = [], ix = [], { sin, cos, PI, abs, pow, hypot } = Math;
  const patch = (nu, nv, f, col, glow = 0) => { const b = v.length / 10, e = 1e-3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, w = j / nv, p = f(u, w), q = f(Math.min(1, u + e), w), q0 = f(Math.max(0, u - e), w), r = f(u, Math.min(1, w + e)), r0 = f(u, Math.max(0, w - e)), a = q.map((x, k) => x - q0[k]), c = r.map((x, k) => x - r0[k]); let n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]]; const l = hypot(...n) || 1; const k = typeof col === 'function' ? col(u, w) : col; v.push(...p, ...n.map(x => x / l), ...k, glow); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + nu + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); } };
  const lathe = (a, b, R, col, glow, n = 12) => { const d = b.map((x, i) => x - a[i]), l = hypot(...d), y = d.map(x => x / l), t = abs(y[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let x = [y[1] * t[2] - y[2] * t[1], y[2] * t[0] - y[0] * t[2], y[0] * t[1] - y[1] * t[0]]; const m = hypot(...x); x = x.map(q => q / m); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; patch(n, (R.length - 1) * 3, (u, w) => { const s = w * (R.length - 1), i = Math.min(R.length - 2, s | 0), f = s - i, k = f * f * (3 - 2 * f), r = R[i] + (R[i + 1] - R[i]) * k, c = cos(u * 2 * PI) * r, q = sin(u * 2 * PI) * r; return a.map((o, j) => o + d[j] * w + x[j] * c + z[j] * q); }, col, glow); };
  const blob = (c, r, col, glow, s = [1, 1, 1]) => patch(14, 10, (u, w) => [c[0] + r * s[0] * sin(w * PI) * cos(u * 2 * PI), c[1] + r * s[1] * cos(w * PI), c[2] + r * s[2] * sin(w * PI) * sin(u * 2 * PI)], col, glow);
  // hull: one unit long, along x
  const hull = (k, y0) => (u, w) => { const x = u * 2 - 1, a = (w - .5) * PI, wd = .19 * pow(1 - pow(abs(x), 2.6), .8) * k, sh = .10 + .09 * x * x; return [x * (.52 - .03 * (1 - cos(a))) * (.98 + .02 * k), sh - (sh + .075 - y0) * pow(cos(a), .62), sin(a) * wd]; };
  patch(28, 14, hull(1, 0), (u, w) => (abs(w - .5) > .40 ? [.85, .80, .70] : [.42, .10, .07])); patch(28, 14, hull(.90, .02), [.36, .24, .14]);
  for (const x of [-.22, .16]) patch(1, 1, (u, w) => [x + (u - .5) * .09, .075, (w - .5) * .33], [.50, .34, .20]);
  // oars, resting
  for (const s of [-1, 1]) { lathe([.02, .11, s * .10], [-.20, .015, s * .46], [.008, .008, .009], [.62, .44, .26], 0, 7); lathe([-.20, .015, s * .46], [-.25, -.005, s * .54], [.010, .028, .020], [.62, .44, .26], 0, 7); }
  // somebody: yellow coat, hat pushed back, one arm up with the lantern
  const Y = [.95, .62, .10], S = [.86, .56, .40]; lathe([-.02, .07, 0], [.0, .285, 0], [.062, .066, .050, .030], Y, 0, 14); lathe([-.02, .10, .03], [.09, .085, .04], [.03, .028, .024], [.10, .13, .22], 0); lathe([-.02, .10, -.03], [.09, .085, -.04], [.03, .028, .024], [.10, .13, .22], 0);
  blob([.010, .325, 0], .040, S, 0); lathe([-.006, .335, 0], [-.030, .385, 0], [.060, .040, .032, .004], Y, 0, 14);
  lathe([.01, .262, .035], [.075, .335, .055], [.020, .017, .014], Y, 0); lathe([.075, .335, .055], [.10, .375, .055], [.012, .010], S, 0); lathe([0, .262, -.035], [.05, .19, -.07], [.020, .017, .013], Y, 0);
  lathe([.10, .365, .055], [.10, .345, .055], [.010, .016], [.15, .12, .1], 0, 8); lathe([.10, .345, .055], [.10, .305, .055], [.014, .017, .014], [1, .62, .22], 1, 8); lathe([.10, .305, .055], [.10, .296, .055], [.018, .018], [.15, .12, .1], 0, 8);
  return { id: scene.solid(v, ix), lamp: [.10, .325, .055] };
};
