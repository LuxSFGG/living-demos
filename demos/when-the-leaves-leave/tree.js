/* tree.js - every shape in numbers: the tree (it grows towards the light, branch by branch), its roots, the perches, one bird, the giant bird made of all of them, the girl on the swing, the land. */
(() => {
  'use strict';
  const { sin, cos, PI, abs, sqrt, exp, max, min, hypot, pow, floor, atan2 } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a), G = () => (R() + R() + R() - 1.5) / 1.5;
  const norm = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const C = [0, 8.5, 0], RX = 6.7, RY = 4.5, RZ = 5.9;                                  // the crown
  // a net: position, normal, colour and part (part: what the vertex may do by itself)
  class Net { constructor() { this.v = []; this.i = []; } get n() { return this.v.length / 10; } put(p, n, c, k = 0) { this.v.push(...p, ...n, ...c, k); return this.n - 1; } tri(a, b, c) { this.i.push(a, b, c); }
    done() { return { v: new Float32Array(this.v), i: new Uint32Array(this.i) }; } }

  function grow() {
    seed = 11; const P = [], up = [], node = (p, par) => { P.push({ p, par, kids: 0, r: 0 }); if (par >= 0) P[par].kids++; return P.length - 1; };
    // trunk, with a slow bend
    let a = node([0, -.5, 0], -1); for (let i = 1; i <= 10; i++) { const y = -.5 + i * .42; a = node([.30 * sin(y * .9), y, .16 * sin(y * 1.3)], a); } const top = a;
    // the limb the swing hangs from
    let l = top - 1; for (let i = 1; i <= 12; i++) { const k = i / 12, x = 5.3 * k; l = node([P[top - 1].p[0] + x * .84, P[top - 1].p[1] + 1.25 * sin(k * 1.9) + .10 * sin(k * 9), x * .54], l); } const limb = l, dead = new Set(); for (let i = limb - 11; i < limb - 1; i++) dead.add(i);
    // three more big ones, so that it stands in balance
    const lead = (an, len, rise, n, wob) => { let b = top - (n % 2), q = P[b].p; for (let i = 1; i <= n; i++) { const k = i / n, s = len / n; q = [q[0] + cos(an + wob * sin(k * 5)) * s * (1 - k * .35), q[1] + rise / n * (.55 + .75 * k), q[2] + sin(an + wob * sin(k * 5)) * s * (1 - k * .35)]; b = node(q, b); if (i < n * .45) dead.add(b); } }; lead(3.25, 4.6, 3.0, 11, .5); lead(-.9, 3.0, 4.2, 10, .6); lead(2.1, 3.4, 3.6, 10, -.5); lead(-2.2, 2.2, 4.8, 11, .7);
    const A = []; while (A.length < 1500) { const v = [rr(-1, 1), rr(-1, 1), rr(-1, 1)], d = hypot(...v); if (d > 1 || R() > .22 + .9 * d * d) continue; const y = v[1] < 0 ? v[1] * .78 : v[1]; const lob = 1 + .10 * sin(v[0] * 5 + 1) * cos(v[2] * 4) + .06 * sin(v[1] * 9 + v[0] * 7); A.push({ p: [C[0] + v[0] * RX * lob, C[1] + y * RY * lob, C[2] + v[2] * RZ * lob], n: 0, d: 1e9 }); }
    const near = (from) => { for (const q of A) if (q) for (let i = from; i < P.length; i++) { const e = P[i].p, d = (e[0] - q.p[0]) ** 2 + (e[1] - q.p[1]) ** 2 + (e[2] - q.p[2]) ** 2; if (d < q.d && i > 9 && !dead.has(i)) { q.d = d; q.n = i; } } };
    let from = 0; const live = new Set(A); const D = .40;
    for (let it = 0; it < 60 && live.size; it++) { near(from); from = P.length; const pull = new Map(); for (const q of live) { if (q.d < .55 * .55) { live.delete(q); continue; } const e = P[q.n].p, v = norm([q.p[0] - e[0], q.p[1] - e[1], q.p[2] - e[2]]), o = pull.get(q.n) || [0, 0, 0]; pull.set(q.n, add(o, v)); } A.length = 0; A.push(...live); if (!pull.size) break;
      for (const [n, v] of pull) { if (P[n].kids > 3) { live.forEach(q => { if (q.n === n) live.delete(q); }); continue; } const o = P[P[n].par].p, e = P[n].p, k = norm([e[0] - o[0], e[1] - o[1], e[2] - o[2]]), w = norm(v), d = norm([w[0] + k[0] * .7 + G() * .55, w[1] + k[1] * .55 + .06 + G() * .45, w[2] + k[2] * .7 + G() * .55]); node(add(e, d, D), n); } }
    const crown = P.length, tips = []; for (let i = top + 1; i < crown; i++) if (P[i].p[1] > 4.9 && (!P[i].kids || (i % 3 === 0 && hypot((P[i].p[0] - C[0]) / RX, (P[i].p[1] - C[1]) / RY, (P[i].p[2] - C[2]) / RZ) > .62))) tips.push(P[i].p);
    for (let i = 0; i < 13; i++) { let b = 0, an = i / 13 * 2 * PI + R() * .4, y = 0, q = [0, -.5, 0]; const n = 9 + floor(R() * 7); for (let j = 1; j <= n; j++) { an += G() * .45; const s = .36 * (1 - j / n * .4); q = [q[0] + cos(an) * s * (j < 5 ? 1.0 : .45), q[1] - s * (j < 4 ? .35 : .95), q[2] + sin(an) * s * (j < 5 ? 1.0 : .45)]; b = node(q.slice(), b); P[b].root = 1; if (j > 3 && R() < .4) { let c = b, z = q.slice(); for (let m = 0; m < 4; m++) { z = add(z, [G() * .3, -.2 - R() * .14, G() * .3]); c = node(z.slice(), c); P[c].root = 1; } } } }
    for (let i = P.length - 1; i > 0; i--) { const q = P[i]; if (!q.kids) q.s = q.root ? .00006 : .000055; q.r = pow(q.s, 1 / 2.45); q.r *= 1 + 1.05 * ss(.05, .26, q.r); P[q.par].s = (P[q.par].s || 0) + q.s; } P[0].r = P[1].r;
    // rings and tubes
    const N = new Net(), dir = P.map((q, i) => q.par < 0 ? [0, 1, 0] : norm(add(q.p, P[q.par].p, -1))), bark = [.235, .165, .125], bark2 = [.33, .245, .19];
    const ring = (q, d, r, m, y0) => { const u = norm(cross(d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), w = cross(d, u), f = N.n; for (let j = 0; j < m; j++) { const an = j / m * 2 * PI, big = r > .12, fl = q[1] < 1.4 && q[1] > -1 && r > .2 ? 1 + .95 * exp(-max(q[1] + .1, 0) * 2.1) * (.75 + .45 * cos(an * 5 + 1)) : 1, bump = big ? 1 + .055 * sin(an * 7 + q[1] * 2.6) : 1, n = [u[0] * cos(an) + w[0] * sin(an), u[1] * cos(an) + w[1] * sin(an), u[2] * cos(an) + w[2] * sin(an)], g = big ? .5 + .5 * sin(an * 7 + q[1] * 2.6) : .4; N.put(add(q, n, r * fl * bump), n, bark.map((v, i) => mix(v, bark2[i], g)), 0); } return f; };
    P.forEach((q, i) => { if (i && (P[q.par].main === undefined || P[P[q.par].main].r < q.r)) P[q.par].main = i; }); const nd = P.map((q, i) => q.main === undefined ? dir[i] : norm(add(dir[i], dir[q.main])));
    for (let i = 1; i < P.length; i++) { const q = P[i], o = P[q.par], mn = o.main === i, r1 = q.r, r0 = mn && o.r < r1 * 1.8 ? o.r : min(o.r, r1 * 1.7 + .012), m = r1 > .12 ? 14 : r1 > .035 ? 6 : 4, a = ring(o.p, mn ? nd[q.par] : norm(add(dir[q.par], dir[i])), r0, m), b = ring(q.p, nd[i], r1, m); for (let j = 0; j < m; j++) { const k = (j + 1) % m; N.tri(a + j, b + j, b + k); N.tri(a + j, b + k, a + k); } }
    // the lump of earth that comes out with it, grass still on top
    const ra = 20, rb = 40, f = N.n; for (let i = 0; i <= ra; i++) for (let j = 0; j <= rb; j++) { const t = i / ra * PI, an = (j % rb) / rb * 2 * PI, k = 1 + .14 * sin(an * 3 + t * 4) + .08 * sin(an * 7 - t * 6) + .06 * sin(an * 13 + t * 9) + .04 * sin(an * 21 - t * 14), y = cos(t), x = sin(t) * cos(an), z = sin(t) * sin(an); N.put([x * 1.95 * k, y > 0 ? y * .30 - .36 : y * 1.5 * k - .36, z * 1.95 * k], norm([x, y * 1.2, z]), y > .02 ? [-1, 0, 0] : [.17 + .05 * sin(an * 9 + t * 11), .105 + .03 * sin(an * 9 + t * 11), .065], 0); }
    for (let i = 0; i < ra; i++) for (let j = 0; j < rb; j++) { const a = f + i * (rb + 1) + j; N.tri(a, a + rb + 1, a + 1); N.tri(a + 1, a + rb + 1, a + rb + 2); }
    return { net: N.done(), tips, pivot: P[limb - 3].p, nodes: P.length };
  }
  // where everybody sits: clouds of leaves round every twig
  function perches(tips, n) { seed = 77; const o = []; while (o.length < n) { const t = tips[o.length % tips.length], out = norm([(t[0] - C[0]) / RX, (t[1] - C[1]) / RY + .25, (t[2] - C[2]) / RZ]), r = .74, v = [t[0] + out[0] * .16 + G() * r, t[1] + out[1] * .16 + G() * r * .8, t[2] + out[2] * .16 + G() * r]; o.push(v); } return o; }
  // the bird all of them make together. x across, y up, z forward; w: 0 body, 1 dark wing ends, 2 eye, 3 beak, 4 pale
  function giant(n) {
    seed = 5; const o = [], put = (x, y, z, c = 0) => o.push([x, y, z, c]);
    while (o.length < n) { const u = o.length / n, q = R();
      if (q < .66) { const s = R() < .5 ? -1 : 1, k = pow(R(), .86), x = .9 + 13.3 * k, le = 2.5 + 2.1 * sin(min(1, k * 2.1) * PI * .5) - 5.0 * pow(max(0, k - .42) / .58, 1.7), ch = k < .62 ? 4.7 - 1.1 * k : (4.0 - 1.3 * (k - .62) / .38), v = R(); let z = le - ch * v, xx = x;
        if (k > .60) { const g = floor(v * 6), w = v * 6 - g; if (abs(w - .5) > .33) continue; const e = (k - .60) / .40; z = le - ch * (g + .5 + (w - .5) * .8) / 6 * (1 + e * .35) - e * e * g * .30; xx = x - e * g * .55; }
        put(s * xx, .18 * G() + .45 * sin(k * PI) - .25 * v, z, k > .66 ? 1 : v > .72 ? 1 : v < .2 ? 4 : 0); }
      else if (q < .86) { const t = R(), a = R() * 2 * PI, z = 4.6 - 9.4 * t, r = 1.55 * pow(sin(PI * clamp(t * .93 + .05, 0, 1)), .8) * (t < .22 ? .74 : 1), y = sin(a); put(cos(a) * r, y * r * .92, z, y < -.25 ? 4 : 0); }
      else if (q < .925) { const y = rr(-1, 1), a = R() * 2 * PI, r = sqrt(1 - y * y), x = r * cos(a), z = r * sin(a), e = abs(x) > .60 && y > -.02 && y < .56 && z > .10 && z < .66; put(x * 1.12, .55 + y * 1.0, 5.3 + z * 1.35, e ? 2 : 4); }
      else if (q < .94) { const t = R(), a = R() * 2 * PI, r = .42 * (1 - t); put(cos(a) * r, .42 + sin(a) * r - t * t * .5, 6.4 + t * 1.75, 3); }
      else { const a = rr(-.55, .55), r = 1 + 5.0 * R(); put(sin(a) * r, .1 * G(), -3.9 - cos(a) * r * .9, r > 4.2 ? 1 : 0); } }
    return o;
  }
  // one bird: nose, back, tail, two wings of three triangles. part: 0 body, 1 tail, 2 wing (x = how far out)
  function bird() {
    const N = new Net(), w = [1, 1, 1], T = (a, b, c, k, n) => { const f = N.n; for (const p of [a, b, c]) N.put(p, n || norm(add(p, [0, 0, .06], -1)), w, k); N.tri(f, f + 1, f + 2); };
    const no = [0, .015, .50], ta = [0, .02, -.36], bk = [0, .095, .12], be = [0, -.095, .10], L = [-.085, 0, .10], Q = [.085, 0, .10]; for (const [a, b] of [[bk, Q], [Q, be], [be, L], [L, bk]]) { T(no, a, b, 0); T(ta, b, a, 0); }
    T([0, .02, -.26], [-.13, .02, -.66], [.13, .02, -.66], 1, [0, 1, 0]);
    for (const s of [-1, 1]) { const a = [.05 * s, .035, .24], b = [.05 * s, .03, -.17], c = [.48 * s, .035, .27], d = [.46 * s, .025, -.13], e = [1.0 * s, .03, -.10]; T(a, c, b, 2, [0, 1, 0]); T(b, c, d, 2, [0, 1, 0]); T(c, e, d, 2, [0, 1, 0]); }
    return N.done();
  }
  // the girl and her swing, hanging from (0,0,0); x along the seat, z is where she looks. part: 1 legs below the knee, 2 hair, 3 skirt
  function girl(len) {
    const N = new Net(), Y = -len, skin = [.80, .52, .38], dress = [.98, .74, .16], hair = [.14, .075, .05], wood = [.34, .20, .11], boot = [.62, .08, .07], rope = [.70, .58, .40];
    const ball = (c, r, col, k = 0, n = 10) => { const f = N.n, m = n + 4; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n * PI, a = j / m * 2 * PI, v = [sin(t) * cos(a), cos(t), sin(t) * sin(a)]; N.put([c[0] + v[0] * r[0], c[1] + v[1] * r[1], c[2] + v[2] * r[2]], norm([v[0] / r[0], v[1] / r[1], v[2] / r[2]]), col, k); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = f + i * (m + 1) + j; N.tri(a, a + 1, a + m + 1); N.tri(a + 1, a + m + 2, a + m + 1); } };
    const limb = (a, b, r0, r1, col, k = 0, m = 8) => { const d = norm(add(b, a, -1)), u = norm(cross(d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), w = cross(d, u), f = N.n; for (const [p, r] of [[a, r0], [b, r1]]) for (let j = 0; j < m; j++) { const t = j / m * 2 * PI, n = add([u[0] * cos(t), u[1] * cos(t), u[2] * cos(t)], w, sin(t)); N.put(add(p, n, r), n, col, k); } for (let j = 0; j < m; j++) { const q = (j + 1) % m; N.tri(f + j, f + q, f + m + j); N.tri(f + q, f + m + q, f + m + j); } if (r1 > .02) ball(b, [r1, r1, r1], col, k, 6); };
    for (const s of [-1, 1]) { limb([.36 * s, .1, 0], [.36 * s, Y, 0], .018, .018, rope); limb([.10 * s, Y + .13, .08], [.12 * s, Y + .12, .50], .085, .07, skin); limb([.12 * s, Y + .12, .50], [.12 * s, Y - .28, .54], .068, .055, skin, 1); limb([.12 * s, Y - .22, .54], [.12 * s, Y - .42, .55], .075, .075, boot, 1); ball([.12 * s, Y - .45, .62], [.072, .062, .14], boot, 1, 7);
      limb([.17 * s, Y + .62, .0], [.30 * s, Y + .52, .10], .062, .05, dress); limb([.30 * s, Y + .52, .10], [.35 * s, Y + .74, .02], .045, .04, skin); ball([.355 * s, Y + .76, .01], [.05, .055, .05], skin, 0, 6); limb([.15 * s, Y + .92, -.05], [.24 * s, Y + .62, -.16], .075, .03, hair, 2); ball([.16 * s, Y + .90, -.06], [.05, .05, .05], boot, 2, 6); ball([.075 * s, Y + .955, .165], [.021, .027, .015], [.04, .02, .02], 0, 6); }
    { const f = N.n, p = [[-.44, Y, -.13], [.44, Y, -.13], [.44, Y, .17], [-.44, Y, .17]]; for (const dy of [.04, 0]) for (const q of p) N.put([q[0], q[1] + dy, q[2]], [0, dy ? 1 : -1, 0], wood); N.tri(f, f + 2, f + 1); N.tri(f, f + 3, f + 2); N.tri(f + 4, f + 5, f + 6); N.tri(f + 4, f + 6, f + 7); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; N.tri(f + i, f + j, f + 4 + i); N.tri(f + j, f + 4 + j, f + 4 + i); } }
    // dress: a lathe that spreads over the knees
    { const pr = [[.72, .085, 0], [.66, .15, 0], [.50, .155, 0], [.40, .14, 0], [.28, .23, .07], [.14, .33, .16], [.06, .37, .20]], m = 16, f = N.n; pr.forEach(([y, r, z], i) => { for (let j = 0; j <= m; j++) { const a = j / m * 2 * PI, k = i > 4 ? 1 + .07 * cos(a * 8) : 1; N.put([cos(a) * r * k * (i > 4 ? .82 : 1), Y + y, z + sin(a) * r * k * (i > 4 ? 1.05 : .8)], norm([cos(a), i > 3 ? .5 : .1, sin(a)]), i === 6 ? [1, .92, .72] : dress, i > 4 ? 3 : 0); } }); for (let i = 0; i < pr.length - 1; i++) for (let j = 0; j < m; j++) { const a = f + i * (m + 1) + j; N.tri(a, a + 1, a + m + 1); N.tri(a + 1, a + m + 2, a + m + 1); } }
    limb([0, Y + .70, 0], [0, Y + .80, .01], .055, .055, skin); ball([0, Y + .93, .03], [.155, .165, .15], skin, 0, 12); ball([0, Y + .965, -.012], [.172, .168, .158], hair, 0, 12); ball([0, Y + .93, .185], [.022, .02, .02], [.86, .50, .38], 0, 6);
    return N.done();
  }
  // the land: a round hill, a valley with a river, mountains all round
  const hs = (x, y) => { const s = sin(x * 127.1 + y * 311.7) * 43758.5453; return s - floor(s); }, vn = (x, y) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return mix(mix(hs(i, j), hs(i + 1, j), u), mix(hs(i, j + 1), hs(i + 1, j + 1), u), v); };
  const fbm = (x, y, o) => { let a = .5, s = 0; for (; o--;) { s += a * vn(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= .5; } return s; };
  function height(x, z) { const r = hypot(x, z), hill = 27 * (exp(-r * r / 2300) - 1), far = ss(34, 110, r), m = ss(190, 430, r), ri = 1 - abs(2 * fbm(x * .0085 + 5, z * .0085 + 9, 5) - 1); return hill + far * (fbm(x * .018, z * .018, 3) - .45) * 15 + m * (4 + 46 * ri * ri) + .16 * (vn(x * .5, z * .5) - .5) * (1 - far); }
  async function land(big, breath) { const A = big ? 300 : 190, B = big ? 156 : 112, st = 120 / B, v = new Float32Array(A * (B + 1) * 6), I = []; let k = 0; for (let i = 0; i <= B; i++) { if (i % 26 === 25) await breath(); const g = i * st, r = i === 0 ? 0 : .32 * g + 1.0 * (exp(g * .0515) - 1); for (let j = 0; j < A; j++) { const a = (j + (i % 2) * .5) / A * 2 * PI, x = cos(a) * r, z = sin(a) * r, e = .25 + r * .012, h = height(x, z), n = norm([h - height(x + e, z), e, h - height(x, z + e)]); v.set([x, h, z, ...n], k); k += 6; } }
    for (let i = 0; i < B; i++) for (let j = 0; j < A; j++) { const a = i * A + j, b = i * A + (j + 1) % A, c = a + A, d = b + A; I.push(a, b, c, b, d, c); } return { v, i: new Uint32Array(I) }; }
  function grass(n) { seed = 31; const o = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const r = 25 * sqrt(R()) * (.35 + .65 * R()), a = R() < .75 ? PI * R() : PI + PI * R(), x = cos(a) * r, z = sin(a) * r; o.set([x, height(x, z), z, rr(.6, 1.25), R() * 6.28, R()], i * 6); } return o; }
  window.Shapes = { grow, perches, giant, bird, girl, land, grass, height, C, RX, RY, RZ, mix, clamp, ss, norm, cross, add };
})();
