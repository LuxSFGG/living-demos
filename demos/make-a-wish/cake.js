/* cake.js - the pastry cook. Everything on the table as one mesh, worked out here. y = 0 is the chocolate on top.
   A corner: position, normal, colour, shade (how open the place is), stuff, candle number. */
(() => {
  'use strict';
  const jobs = [], TAU = Math.PI * 2; let n = 0, m = 0, F, B, X; const N = 9, RING = .90, STUFF = { cream: 0, choc: 1, cherry: 2, wax: 3, wick: 4, plate: 5, side: 6 };
  const nrm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, sub = (a, b) => a.map((x, i) => x - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // a sheet of nu x nv corners given by f(u,v) -> [x,y,z]; look(u,v) -> [r,g,b,shade]
  function sheet(nu, nv, f, look, stuff, id = 0, flip = 1) {
    const b = n, x0 = m, e = 1e-3; n += (nu + 1) * (nv + 1); m += nu * nv * 6;
    for (let j = 0; j <= nv; j++) jobs.push(() => { for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v), du = sub(f(u + e, v), f(u - e, v)), dv = sub(f(u, Math.min(1, v + e)), f(u, Math.max(0, v - e))); let q = cross(dv, du); q = Math.hypot(...q) < 1e-12 ? [0, 1, 0] : nrm(q); const k = b + j * (nu + 1) + i, L = look(u, v, p); for (let c = 0; c < 3; c++) { F[k * 8 + c] = p[c]; F[k * 8 + 3 + c] = q[c] * flip; } for (let c = 0; c < 4; c++) B[k * 32 + 24 + c] = Math.round(255 * Math.min(1, Math.max(0, L[c] ** (c < 3 ? .5 : 1)))); B[k * 32 + 28] = stuff; B[k * 32 + 29] = id; }
      if (j < nv) for (let i = 0, o = x0 + j * nu * 6; i < nu; i++) { const a = b + j * (nu + 1) + i, c = a + nu + 1; X[o++] = a; X[o++] = a + 1; X[o++] = c; X[o++] = a + 1; X[o++] = c + 1; X[o++] = c; } });
  }
  const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(77), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const lathe = (nu, prof, look, stuff, wob) => sheet(nu, prof.length * 6, (u, v) => { const t = Math.min(prof.length - 1.0001, v * (prof.length - 1)), i = t | 0, f = t - i, P = k => prof[Math.max(0, Math.min(prof.length - 1, k))], cr = (a, b, c, d, x) => b + .5 * x * (c - a + x * (2 * a - 5 * b + 4 * c - d + x * (3 * (b - c) + d - a))), r = Math.max(0, cr(P(i - 1)[0], P(i)[0], P(i + 1)[0], P(i + 2)[0], f)), y = cr(P(i - 1)[1], P(i)[1], P(i + 1)[1], P(i + 2)[1], f), w = wob ? wob(u, y, r) : 0; return [(r + w) * Math.cos(u * TAU), y, (r + w) * Math.sin(u * TAU)]; }, look, stuff, 0, -1);
  const R = 1.22, H = .74, WHITE = [.93, .87, .78], ROSE = [.90, .55, .56];
  // the side: cream drawn round with a comb
  lathe(120, [[R - .05, -.05], [R, -.08], [R, -.25], [R, -.5], [R, -H + .04], [R - .01, -H]], (u, v, p) => [...ROSE, .55 + .45 * ss(-H, -H + .3, p[1])], STUFF.side, (u, y) => .006 * Math.sin(y * 95 + .6 * Math.sin(u * TAU * 3)));
  // the glaze: flat on top, running down in tongues
  const drip = Array.from({ length: 30 }, (_, i) => .10 + .30 * rnd() ** 1.6 * (i % 2 ? 1 : .55)), dl = u => { const x = u * 30, i = Math.floor(x), f = x - i, w = Math.cos((f - .5) * TAU) * .5 + .5; return .045 + (drip[(i % 30 + 30) % 30] - .045) * Math.pow(w, .75); };
  sheet(240, 40, (u, v) => {
    const L = dl(u); let r, y; if (v < .3) { r = (R - .075) * v / .3; y = 0; } else if (v < .5) { const a = (v - .3) / .2 * Math.PI / 2; r = R - .075 + .10 * Math.sin(a); y = -.075 + .075 * Math.cos(a); } else { const t = (v - .5) / .5; y = -.075 - t * L; r = R + .025 + .016 * Math.sin(Math.min(1, t * 1.02) ** 3 * Math.PI) * ss(.08, .2, L) - .032 * ss(.86, 1, t); }
    return [r * Math.cos(u * TAU), y, r * Math.sin(u * TAU)];
  }, () => [.050, .020, .012, 1], STUFF.choc, 0, -1);
  // piped cream: a star-shaped rope wound up to a point
  function swirl(x, z, y0, R0, h, turns, tube, col, nu, nv, face = 0) {
    const c = v => { const a = v * turns * TAU + face, r = R0 * (1 - v) ** .85; return [x + r * Math.cos(a), y0 + tube * .75 + h * v ** 1.1, z + r * Math.sin(a)]; };
    sheet(nu, nv, (u, v) => { const p = c(v), q = sub(c(Math.min(1, v + .004)), c(Math.max(0, v - .004))), t = nrm(q), up = [0, 1, 0], s = nrm(cross(t, up)), w = cross(s, t), a = u * TAU + v * 9, rr = tube * (1 - .72 * v ** 1.6) * (.86 + .20 * Math.abs(Math.cos(a * 3))) * (v > .985 ? Math.max(.02, (1 - v) / .015) : 1) * Math.min(1, Math.sqrt(v / .03 + .0004)); return p.map((k, i) => k + rr * (s[i] * Math.cos(a) + w[i] * Math.sin(a))); },
      (u, v, p) => [...col, Math.min(1, .38 + .62 * ss(0, h * .95, p[1] - y0) + .25 * ss(.7, 1, Math.abs(Math.cos((u * TAU + v * 9) * 3))))], STUFF.cream);
  }
  const C = [{ x: 0, z: 0, y0: .10, h: .56, r: .034 }]; for (let i = 0; i < N; i++) { const a = i / N * TAU + TAU / 4 - .09; C.push({ x: RING * Math.cos(a), z: RING * Math.sin(a), y0: .11, h: .33, r: .028 }); }
  swirl(0, 0, 0, .165, .10, 2.3, .062, WHITE, 24, 150);
  for (let i = 1; i <= N; i++) swirl(C[i].x, C[i].z, 0, .118, .105, 2.2, .052, WHITE, 20, 96, i * 2.4);
  for (let i = 0; i < 38; i++) { const a = i / 38 * TAU; swirl((R + .02) * Math.cos(a), (R + .02) * Math.sin(a), -H - .01, .055, .075, 1.7, .046, WHITE, 14, 36, i); }
  // a cherry between every two candles, on its own dab of cream
  for (let i = 0; i < N; i++) {
    const a = (i + .5) / N * TAU + TAU / 4 - .09, x = RING * Math.cos(a), z = RING * Math.sin(a), y = .118, r = .083, b = rnd() * 6;
    swirl(x, z, 0, .055, .03, 1.5, .045, WHITE, 14, 34, i);
    sheet(28, 18, (u, v) => { const t = v * Math.PI, s = Math.sin(t), q = r * (1 - .20 * Math.exp(-t * t * 7)); return [x + q * s * Math.cos(-u * TAU) * 1.02, y + q * Math.cos(t) * .95, z + q * s * Math.sin(-u * TAU)]; }, (u, v) => [.62, .018, .03, .45 + .55 * ss(1, .45, v)], STUFF.cherry);
    sheet(6, 14, (u, v) => { const t = v * .21, q = .0055 * (1 + .5 * ss(.8, 1, v)); return [x + Math.cos(b) * t * t * 2.2 + q * Math.cos(u * TAU), y + r * .72 + t, z + Math.sin(b) * t * t * 2.2 + q * Math.sin(u * TAU)]; }, () => [.16, .20, .05, 1], STUFF.cream);
  }
  // candles with a barber's stripe, a hollow of melted wax, a wick
  const WAX = [[.95, .93, .88], [.94, .45, .52], [.42, .72, .86], [.96, .74, .34], [.50, .78, .58]];
  C.forEach((c, id) => {
    const top = c.y0 + c.h, col = WAX[id ? 1 + (id - 1) % 4 : 0]; c.top = top; c.tip = top + .045;
    sheet(28, 40, (u, v) => { const run = id ? .012 : .016, dr = run * Math.max(0, Math.sin(u * TAU * 2 + id * 1.7)) ** 6 * ss(.35 + .2 * Math.sin(id * 3 + Math.floor(u * 2) * 2), .62, v) * (1 - ss(.88, .93, v)); let r = c.r + dr, y = c.y0 - .06 + (c.h + .06) * Math.min(1, v / .9); if (v > .9) { const t = (v - .9) / .1; r = c.r * Math.cos(t * Math.PI / 2) ** .6; y = top + .006 * Math.sin(t * Math.PI) - .010 * t; } return [c.x + r * Math.cos(-u * TAU), y, c.z + r * Math.sin(-u * TAU)]; },
      (u, v, p) => { const s = ss(-.15, .15, Math.sin(u * TAU * 2 + p[1] * (id ? 34 : 26))); return [...WAX[0].map((w, i) => w * (1 - s) + (id ? col[i] : [.93, .70, .30][i]) * s), .5 + .5 * ss(.05, .2, p[1] - .02)]; }, STUFF.wax, id, -1);
    sheet(6, 8, (u, v) => { const q = .0062 * (1 - .35 * v); return [c.x + .010 * Math.sin(v * 2) + q * Math.cos(-u * TAU), top - .01 + v * .055, c.z + q * Math.sin(-u * TAU)]; }, (u, v) => [.03, .025, .02, v], STUFF.wick, id, -1);
    c.tipx = c.x + .009;
  });
  // the plate, with a gold rim
  lathe(110, [[0, -H - .012], [1.2, -H - .012], [1.45, -H - .010], [1.62, -H + .035], [1.70, -H + .062], [1.715, -H + .058], [1.62, -H + .012], [1.40, -H - .05], [1.0, -H - .06]], (u, v, p) => { const g = Math.hypot(p[0], p[2]) > 1.665; return g ? [.85, .58, .22, 1] : [.74, .74, .76, .35 + .65 * ss(1.24, 1.5, Math.hypot(p[0], p[2]))]; }, STUFF.plate);
  const buf = new ArrayBuffer(n * 32); F = new Float32Array(buf); B = new Uint8Array(buf); X = new Uint32Array(m); let at = 0;
  // some rings of dough at a time, so that the page never stands still: true when the cake is done
  const bake = ms => { const t = performance.now(); while (at < jobs.length && performance.now() - t < ms) { jobs[at] (); jobs[at++] = null; } return at >= jobs.length; };
  window.Cake = { buf, idx: X, bake, C, N, RING, R, H, floor: -H - .062, tris: m / 3 };
})();
