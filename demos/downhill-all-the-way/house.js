/* house.js - the building, worked out in numbers. A real stair that goes down all the way: 22 steps, and its two ends are
   3 steps and 4.84 up apart. Seen from one direction only, one end stands exactly in front of the other. */
(() => {
  'use strict';
  const STEP = .22, WIDE = 1.6, TOP = 12.6, D = 3, N = 22, FALL = N * STEP, ELEV = Math.atan(FALL / (D * Math.SQRT2)), FOOT = -4.2;
  const M = { wall: 0, stone: 1, glass: 2, shutter: 3, wood: 4, leaf: 5, rock: 6, clay: 7, lemon: 8, bloom: 9, boat: 10, iron: 11, sand: 12, trim: 13 };
  // the way down: centre of each step, and which way it goes on
  const PATH = []; { let x = 0, z = 0; const go = (n, dx, dz) => { for (let i = 0; i < n; i++) { PATH.push({ x, z, dx, dz, w: 1 }); x += dx; z += dz; } };
    const land = (ax, az, bx, bz) => { x += ax * .3; z += az * .3; PATH.push({ x, z, dx: bx, dz: bz, w: WIDE, land: 1 }); x += bx * 1.3; z += bz * 1.3; };
    go(2, 0, 1); land(0, 1, -1, 0); go(6, -1, 0); land(-1, 0, 0, -1); go(6, 0, -1); land(0, -1, 1, 0); go(3, 1, 0); land(1, 0, 0, 1); go(1, 0, 1);
    PATH.forEach((p, i) => p.y = TOP - i * STEP); }

  function build() {
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
    const V = [], I = [], charts = [], dots = [], { sin, cos, min, max, PI, hypot, ceil, floor, sqrt } = Math; let R = 14;
    // vertex: place, normal, light (chart texel, or a dot of its own), material
    const vert = (p, n, u, v, dot, m) => { V.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, dot, m); return V.length / 10 - 1; };
    const at = (o, u, s, v, t) => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t], len = a => hypot(a[0], a[1], a[2]);
    const chart = (o, u, v, n, res = R) => { const c = { o, u, v, n, w: max(2, ceil(len(u) * res)), h: max(2, ceil(len(v) * res)), x: 0, y: 0, pts: [] }; charts.push(c); return c; };
    const cv = (c, s, t, m) => { const i = vert(at(c.o, c.u, s, c.v, t), c.n, s, t, -1, m); c.pts.push(i); return i; };
    const tri4 = (a, b, c, d) => I.push(a, b, c, a, c, d);
    const patch = (c, s0, s1, a0, a1, b0, b1, m) => tri4(cv(c, s0, a0, m), cv(c, s1, a1, m), cv(c, s1, b1, m), cv(c, s0, b0, m));       // a strip from s0 to s1 with slanting ends
    const quad = (o, u, v, n, m, res) => patch(chart(o, u, v, n, res), 0, 1, 0, 0, 1, 1, m);
    function box(x0, y0, z0, x1, y1, z1, m, skip = '', res) {
      const X = x1 - x0, Y = y1 - y0, Z = z1 - z0;
      if (!skip.includes('X')) quad([x1, y0, z0], [0, 0, Z], [0, Y, 0], [1, 0, 0], m, res); if (!skip.includes('x')) quad([x0, y0, z0], [0, 0, Z], [0, Y, 0], [-1, 0, 0], m, res);
      if (!skip.includes('Z')) quad([x0, y0, z1], [X, 0, 0], [0, Y, 0], [0, 0, 1], m, res); if (!skip.includes('z')) quad([x0, y0, z0], [X, 0, 0], [0, Y, 0], [0, 0, -1], m, res);
      if (!skip.includes('Y')) quad([x0, y1, z0], [X, 0, 0], [0, 0, Z], [0, 1, 0], m, res); if (!skip.includes('y')) quad([x0, y0, z0], [X, 0, 0], [0, 0, Z], [0, -1, 0], m, res);
    }
    /* A wall along the ground from (x,z) in direction d, facing n. prof: [from, to, height] pieces of its top. Openings are cut out and lined. */
    function wall(x, z, d, n, prof, foot, open = [], m = M.wall) {
      const U = prof[prof.length - 1][1], T = max(...prof.map(p => p[2])), H = T - foot, c = chart([x, foot, z], [d[0] * U, 0, d[1] * U], [0, H, 0], [n[0], 0, n[1]]), P = (u, y, k = 0) => [x + d[0] * u - n[0] * k, y, z + d[1] * u - n[1] * k];
      const cuts = new Set([0, U]); prof.forEach(p => { cuts.add(p[0]); cuts.add(p[1]); });
      for (const o of open) { o.u0 = o.u - o.w / 2; o.u1 = o.u + o.w / 2; const k = o.arch ? 12 : 1; for (let i = 0; i <= k; i++) cuts.add(o.arch ? o.u - cos(i / k * PI) * o.w / 2 : i ? o.u1 : o.u0); }
      const C = [...cuts].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 1e-6), roof = (o, u) => o.y + o.h + (o.arch ? sqrt(max(0, (o.w / 2) ** 2 - (u - o.u) ** 2)) : 0);
      for (let i = 0; i + 1 < C.length; i++) { const a = C[i], b = C[i + 1], q = (a + b) / 2, top = prof.find(p => q > p[0] && q < p[1])[2], f = y => (y - foot) / H; let ya = foot, yb = foot;
        for (const o of open.filter(o => q > o.u0 && q < o.u1).sort((p, r) => p.y - r.y)) { patch(c, a / U, b / U, f(ya), f(yb), f(o.y), f(o.y), m); ya = roof(o, a); yb = roof(o, b); }
        patch(c, a / U, b / U, f(ya), f(yb), f(top), f(top), m); }
      const nn = [n[0], 0, n[1]], dd = [d[0], 0, d[1]];
      for (const o of open) { const k = o.deep || .24, q = [-n[0] * k, 0, -n[1] * k], neg = dd.map(v => -v);
        quad(P(o.u0, o.y), q, [0, o.h, 0], dd, m, 18); quad(P(o.u1, o.y), q, [0, o.h, 0], neg, m, 18); quad(P(o.u0, o.y), [dd[0] * o.w, 0, dd[2] * o.w], q, [0, 1, 0], m, 18);
        if (o.arch) for (let i = 0; i < 12; i++) { const a = i / 12 * PI, b = (i + 1) / 12 * PI, r = o.w / 2, A = P(o.u - cos(a) * r, o.y + o.h + sin(a) * r), B = P(o.u - cos(b) * r, o.y + o.h + sin(b) * r), h = (a + b) / 2; quad(A, [B[0] - A[0], B[1] - A[1], B[2] - A[2]], q, [dd[0] * cos(h), -sin(h), dd[2] * cos(h)], m, 18); }
        else quad(P(o.u0, o.y + o.h), [dd[0] * o.w, 0, dd[2] * o.w], q, [0, -1, 0], m, 18);
        const hh = o.h + (o.arch ? o.w / 2 : 0), slab = (u0, u1, y0, y1, k0, k1, mm, res = 18) => { const a = P(u0, y0, k0), b = P(u1, y1, k1); box(min(a[0], b[0]), y0, min(a[2], b[2]), max(a[0], b[0]), y1, max(a[2], b[2]), mm, '', res); };
        const kind = o.kind || 'window'; quad(P(o.u0, o.y, k - .01), [dd[0] * o.w, 0, dd[2] * o.w], [0, hh, 0], nn, kind === 'window' ? M.glass : kind === 'door' ? M.shutter : M.wall, 18);
        if (kind === 'window') { const t = .035; slab(o.u - t / 2, o.u + t / 2, o.y, o.y + hh, k - .06, k - .012, M.trim); slab(o.u0, o.u1, o.y + hh * .55, o.y + hh * .55 + t, k - .06, k - .012, M.trim); slab(o.u0, o.u0 + .05, o.y, o.y + hh, k - .07, k - .012, M.trim); slab(o.u1 - .05, o.u1, o.y, o.y + hh, k - .07, k - .012, M.trim);
          slab(o.u0 - .09, o.u1 + .09, o.y - .07, o.y, -.09, .1, M.trim);
          if (o.shut !== 0) { const s = o.w / 2; slab(o.u0 - s - .02, o.u0 - .02, o.y, o.y + o.h, -.05, -.006, M.shutter); slab(o.u1 + .02, o.u1 + s + .02, o.y, o.y + o.h, -.05, -.006, M.shutter); } }
        if (kind === 'door') { slab(o.u - .012, o.u + .012, o.y, o.y + hh, k - .05, k - .012, M.trim); slab(o.u0 - .12, o.u1 + .12, o.y - .12, o.y, -.3, .05, M.trim); } }
    }
    // things that are round: each corner keeps a dot of light of its own
    const dot = (p, n) => { dots.push([p, n]); return dots.length - 1; };
    function lathe(x, y, z, prof, m, seg = 14) { const g = prof.map(([r, h], i) => { const a = prof[max(0, i - 1)], b = prof[min(prof.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nr = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, row = []; for (let k = 0; k < seg; k++) { const t = k / seg * 2 * PI, p = [x + cos(t) * r, y + h, z + sin(t) * r], n = [cos(t) * nr, ny, sin(t) * nr]; row.push(vert(p, n, 0, 0, dot(p, n), m)); } return row; });
      for (let i = 0; i + 1 < g.length; i++) for (let k = 0; k < seg; k++) tri4(g[i][k], g[i][(k + 1) % seg], g[i + 1][(k + 1) % seg], g[i + 1][k]); }
    const pot = (x, y, z, s) => lathe(x, y, z, [[.16 * s, 0], [.27 * s, .36 * s], [.3 * s, .37 * s], [.3 * s, .46 * s], [.25 * s, .46 * s], [.23 * s, .38 * s], [0, .38 * s]], M.clay);
    function leaves(cx, cy, cz, r, n, size, ry = 1, m = M.leaf) { for (let i = 0; i < n; i++) { const a = rnd() * 2 * PI, u = rr(-1, 1), q = sqrt(1 - u * u), d = [q * cos(a), u, q * sin(a)], k = r * (.55 + .5 * sqrt(rnd())), p = [cx + d[0] * k, cy + d[1] * k * ry, cz + d[2] * k];
        const n2 = [d[0] + rr(-.6, .6), d[1] + rr(-.2, .9), d[2] + rr(-.6, .6)], l = len(n2), nn = n2.map(v => v / l), s = size * rr(.7, 1.3), t = rnd() * 6.3, A = [cos(t), rr(-.3, .3), sin(t)], pr = A[0] * nn[0] + A[1] * nn[1] + A[2] * nn[2], e = A.map((v, j) => v - pr * nn[j]), le = len(e), f = e.map(v => v / le * s), g = [nn[1] * f[2] - nn[2] * f[1], nn[2] * f[0] - nn[0] * f[2], nn[0] * f[1] - nn[1] * f[0]].map(v => v * .42), dd = dot(p, nn), v4 = (a, b) => vert([p[0] + f[0] * a + g[0] * b, p[1] + f[1] * a + g[1] * b, p[2] + f[2] * a + g[2] * b], nn, 0, 0, dd, m); tri4(v4(-1, 0), v4(0, 1), v4(1, 0), v4(0, -1)); } }
    const ball = (x, y, z, r, m, seg = 8) => lathe(x, y, z, Array.from({ length: 6 }, (_, i) => [r * sin(PI * (1 - i / 5)) + 1e-4, r * -cos(i / 5 * PI)]), m, seg);
    function lemon(x, y, z, s) { pot(x, y, z, s * 1.25); lathe(x, y + .4 * s, z, [[.05 * s, 0], [.04 * s, .6 * s], [.035 * s, 1.0 * s]], M.wood, 6); leaves(x, y + 1.55 * s, z, .62 * s, 260, .13 * s, .95); leaves(x + .1, y + 1.45 * s, z + .1, .4 * s, 90, .13 * s, .9); for (let i = 0; i < 15; i++) { const a = rnd() * 6.28, u = rr(-.8, .7), q = sqrt(1 - u * u) * .62 * s; ball(x + cos(a) * q, y + 1.52 * s + u * .58 * s, z + sin(a) * q, .062 * s, M.lemon, 6); } }
    const hs = (a, b, c) => { const v = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - floor(v); }, vn = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), s = t => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k), L = (p, q, t) => p + (q - p) * t, f = (u, v) => L(hs(i, j + u, k + v), hs(i + 1, j + u, k + v), a); return L(L(f(0, 0), f(1, 0), b), L(f(0, 1), f(1, 1), b), c); };
    function rock(x, y, z, sx, sy, sz) { const Q = 20, off = rnd() * 99, cut = []; for (let i = 0; i < 17; i++) { const u = rr(-.75, 1), a = rnd() * 6.283, q = sqrt(1 - u * u); cut.push([q * cos(a), u, q * sin(a), rr(.74, 1.04)]); }
      const at3 = (a, b, c) => { const l = hypot(a, b, c); a /= l; b /= l; c /= l; let s = 0; for (const n of cut) { const d = (a * n[0] + b * n[1] + c * n[2]) / n[3]; if (d > 0) s += d ** 16; } let k = min(1.25, s ** (-1 / 16)); k *= .86 + .22 * vn(a * 1.7 + off, b * 1.7, c * 1.7) + .11 * vn(a * 4.3, b * 4.3 + off, c * 4.3) + .05 * vn(a * 9, b * 9, c * 9 + off);
        const Y = y + b * sy * k, w = Y * 3.1 + 1.6 * vn(a * 2 + off, b * 2, c * 2), t = w - floor(w); k *= 1 - .055 * (1 - b * b) * (t < .8 ? t / .8 : (1 - t) / .2); return [x + a * sx * k, y + b * sy * k, z + c * sz * k]; };
      for (const f of [[0, 1, 2], [0, -1, 2], [1, 1, 0], [2, 1, 0], [2, -1, 0]]) { const id = []; for (let j = 0; j <= Q; j++) for (let i = 0; i <= Q; i++) { const u = Math.tan((i / Q * 2 - 1) * PI / 4), v = Math.tan((j / Q * 2 - 1) * PI / 4), P = (u, v) => f[0] === 1 ? at3(u, 1, v) : f[0] === 0 ? at3(f[1], v, u) : at3(u, v, f[1]), e = .03, p = P(u, v), a = P(u + e, v), b = P(u, v + e), A = a.map((q, i) => q - p[i]), C = b.map((q, i) => q - p[i]); let n = [A[1] * C[2] - A[2] * C[1], A[2] * C[0] - A[0] * C[2], A[0] * C[1] - A[1] * C[0]]; const l = len(n) || 1, s = (p[0] - x) * n[0] + (p[1] - y) * n[1] + (p[2] - z) * n[2] < 0 ? -1 : 1; n = n.map(q => q / l * s); id.push(p[1] < -3.6 ? -1 : vert(p, n, 0, 0, dot(p, n), M.rock)); }
        for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const q = [id[j * (Q + 1) + i], id[j * (Q + 1) + i + 1], id[(j + 1) * (Q + 1) + i + 1], id[(j + 1) * (Q + 1) + i]]; if (min(...q) >= 0) tri4(...q); } } }

    // ---- the stair ----
    const Y = i => PATH[i].y;
    PATH.forEach((p, i) => { const a = p.dx ? p.w : WIDE, b = p.dz ? p.w : WIDE, x = p.x - a / 2, z = p.z - b / 2, y = p.y, e = .1; quad([x, y, z], [a, 0, 0], [0, 0, b], [0, 1, 0], M.trim, 20);
      quad([x + e, y + .006, z + e], [a - 2 * e, 0, 0], [0, 0, b - 2 * e], [0, 1, 0], M.stone, 20);
      if (i < N - 1) { const q = p.land ? WIDE / 2 : .5, X = p.x + p.dx * q, Z = p.z + p.dz * q; quad(p.dx ? [X, y - STEP, Z - .8] : [X - .8, y - STEP, Z], p.dx ? [0, 0, WIDE] : [WIDE, 0, 0], [0, STEP, 0], [p.dx, 0, p.dz], M.wall, 20); } });
    // ---- its walls, from the bed of the sea to the steps ----
    const steps = (i0, n, u) => Array.from({ length: n }, (_, k) => [u + k, u + k + 1, Y(i0 + k)]), W = (u, y, w = .62, h = .95, o) => ({ u, y, w, h, ...o });
    wall(.8, 3.1, [0, -1], [1, 0], [[0, 1.6, Y(2)], [1.6, 2.6, Y(1)], [2.6, 3.6, Y(0)]], FOOT, [W(.85, 9.55), W(2.55, 9.9, .5, .7), W(1.6, 7.0, .7, 1.05, { arch: 1 })]);
    wall(-.8, -.5, [0, 1], [-1, 0], [[0, 1, Y(0)], [1, 2, Y(1)]], FOOT, [W(1, 9.4, .55, .8)]);
    wall(.8, -.5, [-1, 0], [0, -1], [[0, 1.6, Y(0)]], FOOT, [W(.8, 9.6, .6, .9), W(.8, 6.6, .6, .9)]);
    wall(.8, 3.1, [-1, 0], [0, 1], [[0, 1.6, Y(2)], ...steps(3, 6, 1.6), [7.6, 9.2, Y(9)]], FOOT, [W(.8, 9.7), W(3.1, 9.35, .62, .95), W(5.35, 9.15, .5, .7), W(7.8, 8.4, .62, .95), W(.8, 6.6), W(3.1, 6.1, .85, 1.25, { arch: 1, kind: 'door' }), W(5.6, 6.15, .5, .7), W(7.7, 5.5, .62, .95), W(4.5, 3.4, .8, 1.35, { arch: 1, kind: 'door' }), W(7.2, 3.9, .55, .8), W(1.1, 3.2, .62, .95)]);
    wall(-.8, 1.5, [-1, 0], [0, -1], steps(3, 6, 0), FOOT, [W(1.5, 8.7), W(4.3, 8.2)]);
    wall(-8.4, 3.1, [0, -1], [-1, 0], [[0, 1.6, Y(9)], ...steps(10, 6, 1.6), [7.6, 9.2, Y(16)]], FOOT, [W(1.4, 7.8), W(4.2, 7.2), W(7.2, 6.4), W(2.6, 4.6), W(5.8, 4.0, .6, .9)]);
    wall(-6.8, 1.5, [0, -1], [1, 0], steps(10, 6, 0), FOOT, [W(1.2, 8.2, .55, .8), W(3.0, 7.75, .55, .8), W(4.8, 7.3, .55, .8), W(3.0, 5.2, .55, .8)]);
    wall(-8.4, -6.1, [1, 0], [0, -1], [[0, 1.6, Y(16)], ...steps(17, 3, 1.6), [4.6, 6.2, Y(20)]], FOOT, [W(1.2, 6.3), W(3.1, 5.9), W(5.0, 5.6), W(3.1, 3.0)]);
    wall(-6.8, -4.5, [1, 0], [0, 1], steps(17, 3, 0), FOOT, [W(1.5, 6.75, .62, .95)]);
    wall(-2.2, -6.1, [0, 1], [1, 0], [[0, 1.6, Y(20)], [1.6, 2.6, Y(21)]], FOOT, [W(.95, 5.75, .55, .85), W(.95, 3.2, .55, .85)]);
    wall(-3.8, -4.5, [0, 1], [-1, 0], [[0, 1, Y(21)]], FOOT);
    wall(-3.8, -3.5, [1, 0], [0, 1], [[0, 1.6, Y(21)]], FOOT, [W(.8, 5.2, .62, 1.2, { arch: 1, kind: 'door' }), W(.8, 2.4, .5, .7)]);
    // balcony under the arched door in the big wall
    { const x0 = -3.15, x1 = -1.45, y = 5.98; box(x0, y - .13, 3.1, x1, y, 3.95, M.trim, 'z'); for (const x of [x0 + .18, x1 - .3]) box(x, y - .42, 3.1, x + .12, y - .13, 3.6, M.wood, 'zY'); for (let i = 0; i <= 10; i++) { const x = x0 + .04 + (x1 - x0 - .08) * i / 10; box(x - .012, y, 3.89, x + .012, y + .62, 3.914, M.iron, 'y', 12); } for (let i = 1; i < 5; i++) for (const x of [x0 + .04, x1 - .04]) box(x - .012, y, 3.1 + i * .17, x + .012, y + .62, 3.124 + i * .17, M.iron, 'y', 12); box(x0 + .02, y + .62, 3.87, x1 - .02, y + .66, 3.93, M.iron); for (const x of [x0 + .02, x1 - .06]) box(x, y + .62, 3.1, x + .04, y + .66, 3.9, M.iron); pot(x0 + .3, y, 3.62, .6); leaves(x0 + .3, y + .42, 3.62, .24, 60, .1); }
    // ---- the low house on the right, close to you; the far wall seems to stand on its roof ----
    { const x1 = 4.0, z0 = -4.1, z1 = 3.1, y = 5.5, t = .22, p = .42; wall(x1, z1, [0, -1], [1, 0], [[0, 7.2, y + p]], FOOT, [W(1.2, 3.3), W(3.3, 3.3), W(5.8, 3.2, .8, 1.0, { arch: 1 }), W(1.3, .55, .8, 1.35, { arch: 1, kind: 'door' }), W(4.6, 1.0, .55, .8)]);
      wall(x1, z1, [-1, 0], [0, 1], [[0, 3.2, y + p]], FOOT, [W(1.6, 3.2, .8, 1.0, { arch: 1 }), W(1.6, .6, .9, 1.3, { arch: 1, kind: 'door' })]); wall(.8, z0, [0, 1], [-1, 0], [[0, 3.6, y]], FOOT, [W(1.8, 3.2)]); wall(.8, z0, [1, 0], [0, -1], [[0, 3.2, y + p]], FOOT, [W(1.6, 3.2)]);
      quad([.8, y, z0 + t], [x1 - t - .8, 0, 0], [0, 0, z1 - z0 - 2 * t], [0, 1, 0], M.stone); box(x1 - t, y - .01, z0 + t, x1, y + p, z1 - t, M.wall, 'Xyzz'); box(.8, y - .01, z0, x1, y + p, z0 + t, M.wall, 'yz'); box(.8, y - .01, z1 - t, x1, y + p, z1, M.wall, 'yZ'); box(x1 - t - .02, y + p, z0 - .02, x1 + .03, y + p + .05, z1 + .03, M.trim); box(.8, y + p, z1 - t - .02, x1 - t, y + p + .05, z1 + .03, M.trim);
      lemon(3.05, y, 2.1, 1.05); lemon(3.1, y, -2.9, .85); pot(2.15, y, 2.45, .8); leaves(2.15, y + .5, 2.45, .27, 70, .1); box(1.3, y, .9, 2.0, y + .42, 1.6, M.wood); }
    // ---- the terrace on the left, in the sun, under its slats ----
    { const x0 = -8.4, x1 = -2.4, z0 = 3.1, z1 = 6.7, y = 3.3, t = .22, p = .4; wall(x1, z1, [-1, 0], [0, 1], [[0, 6, y + p]], FOOT, [W(1.3, .9, 1.0, 1.0, { arch: 1, kind: 'door' }), W(3.4, 1.3), W(5.1, 1.3)]); wall(x1, z1, [0, -1], [1, 0], [[0, 3.6, y]], FOOT, [W(2.6, 1.2)]); wall(x0, z0, [0, 1], [-1, 0], [[0, 3.6, y + p]], FOOT, [W(1.8, 1.2)]);
      quad([x0 + t, y, z0], [x1 - x0 - t, 0, 0], [0, 0, z1 - z0 - t], [0, 1, 0], M.stone); box(x0, y - .01, z1 - t, x1, y + p, z1, M.wall, 'yZ'); box(x0, y - .01, z0, x0 + t, y + p, z1 - t, M.wall, 'xyzZ'); box(x0 - .03, y + p, z1 - t - .02, x1 + .02, y + p + .05, z1 + .03, M.trim);
      const py = y + 2.0; for (const x of [-8.0, -5.6]) for (const z of [6.1]) box(x - .07, y, z - .07, x + .07, py, z + .07, M.wood); for (const z of [3.35, 6.1]) box(-8.3, py, z - .06, -5.3, py + .13, z + .06, M.wood); for (let i = 0; i < 12; i++) { const x = -8.2 + i * .25; box(x - .035, py + .13, 3.12, x + .035, py + .2, 6.45, M.wood); } for (let i = 0; i < 7; i++) leaves(rr(-8.1, -6.2), py + .26, rr(3.4, 5.4), .42, 46, .12, .3);
      box(-7.3, y + .5, 4.3, -6.3, y + .56, 5.2, M.wood); box(-6.86, y, 4.7, -6.74, y + .5, 4.82, M.wood); for (const [x, z] of [[-7.65, 4.75], [-5.95, 4.75]]) { box(x - .17, y + .3, z - .17, x + .17, y + .34, z + .17, M.wood); box(x - .13, y, z - .13, x + .13, y + .3, z + .13, M.wood, 'yY'); } lemon(-3.3, y, 4.0, 1.0); pot(-4.6, y, 6.05, .9); leaves(-4.6, y + .55, 6.05, .32, 90, .11);
      // down to the landing stage
      for (let i = 0; i < 11; i++) { const X = x1 + i * .4, h = y - (i + 1) * .24; box(X, FOOT, 4.9, X + .4, h, 6.4, M.wall, 'yx', 10); quad([X, h + .24 - .24, 4.9], [0, 0, 1.5], [0, .24, 0], [1, 0, 0], M.wall); quad([X + .05, h + .012, 5.0], [.31, 0, 0], [0, 0, 1.3], [0, 1, 0], M.stone); }
      box(2.0, FOOT, 4.3, 4.9, .5, 6.9, M.wall, 'y', 10); quad([2.1, .512, 4.4], [2.7, 0, 0], [0, 0, 2.4], [0, 1, 0], M.stone); for (const [x, z] of [[4.6, 4.7], [4.6, 6.5]]) lathe(x, .5, z, [[.1, 0], [.09, .3], [.14, .34], [.14, .42], [0, .44]], M.iron, 10); }
    // ---- rocks it stands on ----
    for (const r of [[-9.6, -.6, 3.6, 2.0, 1.7, 1.6], [-10.2, -1.1, .4, 1.7, 1.6, 2.2], [-9.4, -.9, -4.6, 1.9, 2.0, 1.8], [-6.6, -1.0, 7.9, 1.8, 1.5, 1.2], [-9.4, -1.3, 7.2, 1.4, 1.5, 1.3], [-3.2, -1.7, 8.2, 1.1, 1.5, 1.0], [5.4, -1.0, -1.8, 1.7, 1.8, 2.1], [5.2, -1.4, 1.9, 1.3, 1.6, 1.3], [3.0, -1.0, -5.4, 2.0, 1.9, 1.5], [-5.4, -1.0, -7.4, 2.4, 1.9, 1.5], [6.9, -2.2, -3.9, 1.5, 1.7, 1.4], [-12.6, -2.4, 3.4, 1.5, 1.7, 1.3], [7.6, -2.7, 1.0, 1.1, 1.5, 1.0], [-1.0, -2.6, 9.2, 1.2, 1.5, 1.1]]) rock(...r);
    // ---- bougainvillea, over the slats and up the big wall, and some by the low house ----
    { const branch = (pts, r, n) => { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], k = ceil(hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / .17); for (let j = 0; j < k; j++) { const t = j / k, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t, q = r * rr(.7, 1.25); leaves(x + rr(-.1, .1), y + rr(-.1, .1), z, q, ceil(n * .34), .085, .9); leaves(x + rr(-.12, .12), y + rr(-.04, .16), z + .03, q * 1.1, n, .066, .9, M.bloom); } } };
      branch([[-8.15, 3.5, 3.34], [-8.1, 4.6, 3.32], [-7.7, 5.5, 3.32], [-6.9, 5.75, 3.34], [-5.9, 5.8, 3.32], [-5.1, 6.0, 3.28], [-4.5, 6.5, 3.24], [-4.15, 7.1, 3.2]], .27, 30); branch([[-7.4, 5.6, 3.6], [-7.2, 5.62, 4.4], [-7.5, 5.62, 5.2]], .26, 22); branch([[-6.2, 5.75, 3.5], [-6.0, 5.62, 4.2]], .24, 20);
      branch([[-2.55, 3.4, 3.3], [-2.7, 4.3, 3.28], [-3.4, 5.0, 3.26], [-3.9, 5.35, 3.24]], .2, 22);
      branch([[3.8, 5.95, -3.6], [3.85, 6.0, -2.6], [3.95, 5.75, -1.9], [4.1, 5.2, -1.7]], .23, 26); branch([[1.05, 5.55, 2.95], [1.5, 6.0, 3.0], [1.9, 5.8, 3.16], [2.0, 5.2, 3.22]], .19, 22); }
    const split = I.length;
    // ---- a small boat, a part of its own because it rocks ----
    { const g = [], n = 14, k = 7, L = 1.45, ox = 7.4, oz = 7.6; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, b = .62 * (1 - Math.abs(t) ** 2.6 * (t > 0 ? 1 : .55)), row = []; for (let j = 0; j <= k; j++) { const a = (j / k - .5) * PI, sheer = .34 + .16 * t * t, s = sin(a), c = cos(a); row.push([t * L, sheer - (sheer + .22) * c ** .8, b * Math.sign(s) * Math.abs(s) ** .75]); } g.push(row); }
      for (const [inn, m] of [[0, M.boat], [1, M.wood]]) { const id = g.map((row, i) => row.map((p, j) => { const a = g[min(n, i + 1)][j], b = g[max(0, i - 1)][j], c = row[min(k, j + 1)], d = row[max(0, j - 1)], u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]], q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = len(q) || 1, s = (q[1] * -1 > 0 || q[2] * p[2] > .02 * l ? 1 : -1) * (inn ? -1 : 1), nn = q.map(e => e / l * s), P = [ox + p[0] * (inn ? .965 : 1), p[1] + (inn ? .03 : 0), oz + p[2] * (inn ? .93 : 1)]; return vert(P, nn, 0, 0, dot(P, nn), m); })); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) tri4(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]); }
      for (const x of [-.6, .15, .8]) box(ox + x - .11, .2, oz - .5 + .1 * (x > .5), ox + x + .11, .24, oz + .5 - .1 * (x > .5), M.wood); box(ox - 1.1, .37, oz - .3, ox + 1.0, .4, oz - .25, M.wood); box(ox - 1.0, .37, oz + .22, ox + 1.1, .4, oz + .27, M.wood); }

    // ---- places for the light: charts packed in rows on one sheet, dots on another ----
    const S = 1024; let x = 0, y = 0, row = 0; for (const c of [...charts].sort((a, b) => b.h - a.h || b.w - a.w)) { if (x + c.w + 2 > S) { x = 0; y += row; row = 0; } c.x = x + 1; c.y = y + 1; x += c.w + 2; row = max(row, c.h + 2); }
    const SH = y + row, DW = 256, DH = ceil(dots.length / DW); for (const c of charts) for (const i of c.pts) { V[i * 10 + 6] = c.x + V[i * 10 + 6] * c.w; V[i * 10 + 7] = c.y + V[i * 10 + 7] * c.h; }
    return { V: new Float32Array(V), I: new Uint32Array(I), split, charts, dots, S, SH, DW, DH };
  }
  // where the walls stand on the bed (for foam and shallows): x0, z0, x1, z1
  const PLAN = [[-.8, -.5, .8, 3.1], [-8.4, 1.5, .8, 3.1], [-8.4, -6.1, -6.8, 3.1], [-8.4, -6.1, -2.2, -4.5], [-3.8, -6.1, -2.2, -3.5], [.8, -4.1, 4, 3.1], [-8.4, 3.1, -2.4, 6.7], [-2.4, 4.9, 2, 6.4], [2, 4.3, 4.9, 6.9]];
  const ROUND = [[-9.6, 3.6, 1.45], [-10.2, .4, 1.5], [-9.4, -4.6, 1.5], [-6.6, 7.9, 1.1], [-9.4, 7.2, .95], [5.4, -1.8, 1.5], [5.2, 1.9, .85], [3, -5.4, 1.4], [-5.4, -7.4, 1.6]];
  window.House = { STEP, WIDE, TOP, D, N, FALL, ELEV, FOOT, M, PATH, PLAN, ROUND, build, SUN: (() => { const s = [-.33, .76, .56], l = Math.hypot(...s); return s.map(v => v / l); })() };
})();
