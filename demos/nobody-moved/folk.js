/* folk.js - who the shadows really are. Every figure is flat, made of tapered sticks (caps), filled shapes (fan) and holes, in its own small world:
   x to the right, y up, feet at 0. The light throws them over the board; nobody ever sees them themselves. */
window.Folk = (() => {
  'use strict';
  const { sin, cos, PI, abs, min, max, hypot, atan2, acos, sqrt } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, fr = x => x - Math.floor(x);
  const C = new Float32Array(8 * 1500), T = new Float32Array(4 * 6000), out = { C, T, c: 0, t: 0, h: 0 }, holes = [];
  let wx = 0, wz = 0, m = [1, 0, 0, 1, 0, 0], ms = 1; const stack = [];
  const begin = () => { out.c = out.t = out.h = 0; holes.length = 0; };
  const end = () => { out.h = out.c; for (const h of holes) { C.set(h, out.c * 8); out.c++; } };
  // where the card stands on the board, how big, which way it looks, and turned about its own point (px, py)
  function stand(x, z, y, s, flip, turn = 0, px = 0, py = 0, sy = 1) { wx = x; wz = z; const c = cos(turn), n = sin(turn); m = [flip * s * c, s * n * sy, -flip * s * n, s * c * sy, 0, 0]; m[4] = flip * s * px - (m[0] * px + m[2] * py); m[5] = y + s * py * sy - (m[1] * px + m[3] * py); ms = s; stack.length = 0; }
  const X = (x, y) => m[0] * x + m[2] * y + m[4], Y = (x, y) => m[1] * x + m[3] * y + m[5];
  function push(x, y, turn, s = 1) { stack.push([m, ms]); const c = cos(turn) * s, n = sin(turn) * s, o = m; m = [o[0] * c + o[2] * n, o[1] * c + o[3] * n, -o[0] * n + o[2] * c, -o[1] * n + o[3] * c, X(x, y), Y(x, y)]; ms *= s; }
  const pop = () => { [m, ms] = stack.pop(); };
  const cap = (ax, ay, bx, by, ra, rb = ra) => { if (out.c < 1440) C.set([wx, wz, X(ax, ay), Y(ax, ay), X(bx, by), Y(bx, by), ra * ms, rb * ms], out.c++ * 8); };
  const hole = (ax, ay, bx, by, ra, rb = ra) => { if (holes.length < 40) holes.push([wx, wz, X(ax, ay), Y(ax, ay), X(bx, by), Y(bx, by), ra * ms, rb * ms]); };
  const tri = (a, b, c) => { if (out.t < 5990) for (const p of [a, b, c]) T.set([wx, wz, X(p[0], p[1]), Y(p[0], p[1])], out.t++ * 4); };
  const fan = (c, P, close = true) => { for (let i = 0; i < P.length - (close ? 0 : 1); i++) tri(c, P[i], P[(i + 1) % P.length]); };
  const blob = P => fan([P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length], P);
  const chain = (P, r0, r1) => { for (let i = 1; i < P.length; i++) cap(...P[i - 1], ...P[i], mix(r0, r1, (i - 1) / (P.length - 1)), mix(r0, r1, i / (P.length - 1))); };
  const soft = (P, n = 5) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([f(0), f(1)]); } } o.push(P[P.length - 1]); return o; };
  function knee(ax, ay, bx, by, l1, l2, side) { const dx = bx - ax, dy = by - ay, d = clamp(hypot(dx, dy), .02, (l1 + l2) * .999), a = atan2(dy, dx) + side * acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)); return [ax + cos(a) * l1, ay + sin(a) * l1]; }
  const limb = (a, b, l1, l2, side, r0, r1, r2) => { const k = knee(a[0], a[1], b[0], b[1], l1, l2, side); cap(...a, ...k, r0, r1); cap(...k, ...b, r1, r2); return k; };

  // ------------------------------------------------------------------ the horseman. run 0..1, ph = strides, rear 0..1, lance: its slope
  function rider(p) {
    const t = p.t, run = p.run || 0, rear = p.rear || 0, ph = p.ph || 0, w = ph * TAU, b = run * (.055 * sin(w + 1)), th = rear * .70 + run * .085 * sin(w + 2.4) + (p.duck || 0) * -.12, hy = .82 - rear * .10 + b, c = cos(th), s = sin(th);
    const F = (x, y) => [-.40 + (x + .40) * c - (y - .82) * s + rear * .16, hy + (x + .40) * s + (y - .82) * c], cp = (a, d, r0, r1) => cap(...F(...a), ...F(...d), r0, r1);
    const gait = (u, a, l) => { u = fr(u); if (u < .36) return [a * (1 - u / .18), .05]; const v = (u - .36) / .64, e = v * v * (3 - 2 * v); return [-a + 2 * a * e, .05 + l * sin(PI * v) ** .8]; };
    for (const [far, x0, u] of [[1, -.50, .12], [0, -.36, 0]]) { // hind legs
      const g = gait(ph + u, .52, .26), f = [mix(x0 + (rear ? .10 * rear : 0), -.40 + g[0], run), mix(.05, g[1], run)], sw = run * clamp((-.40 - f[0]) * 1.1, -.5, .75), hock = [f[0] - .10 - .20 * sw, f[1] + .29 - .10 * abs(sw)], h = F(-.42 + far * .03, .74);
      const k = limb(h, hock, .33, .33, 1, .165, .085, .048); cap(...h, ...k, .19, .10); cap(...hock, f[0] - .02, f[1] + .05, .046, .034); cap(f[0] - .02, f[1] + .04, f[0] + .045, f[1] - .01, .04, .044);
    }
    for (const [far, x0, u] of [[1, .30, .62], [0, .43, .50]]) {   // forelegs; in the air they paw
      const g = gait(ph + u, .55, .30), paw = sin(t * 7 + far * 2.2), q = F(.93 + .05 * paw - far * .10, .40 + .13 * paw + far * .22), f = [mix(mix(x0, .36 + g[0], run), q[0], rear), mix(mix(.05, g[1], run), q[1], rear)], sh = F(.36, .66), k = limb(sh, [f[0] - .02, f[1] + .10], .33, .33, 1, .115, .058, .036);
      const a = mix(0, .9, rear); cap(f[0] - .02, f[1] + .10, f[0] + .03 * (1 - a) - .02 * a, f[1] + .01, .034, .042);
    }
    cp([.36, .80], [.02, .78], .215, .20); cp([.02, .78], [-.42, .83], .20, .215); cp([.40, .72], [.30, .66], .16, .15);
    const nd = p.nod || 0, neck = [.80 + rear * .03 + .02 * sin(w) * run - nd * .16, 1.27 + rear * .05 - nd * .22 + .03 * sin(w + 1) * run], hd = -.70 - nd * .5 - rear * .30, mz = [neck[0] + .33 * cos(hd), neck[1] + .33 * sin(hd)];
    cp([.42, .88], [.64, 1.10], .20, .135); cp([.64, 1.10], neck, .135, .095); cp(neck, mz, .098, .054); cp([neck[0] + .05, neck[1] - .06], [neck[0] + .14, neck[1] - .15], .088, .05); cp([neck[0] - .02, neck[1] + .07], [neck[0] + .005, neck[1] + .19], .034, .006); cp([neck[0] - .06, neck[1] + .06], [neck[0] - .06, neck[1] + .17], .03, .006);
    if (p.neigh) hole(...F(mz[0] + .03, mz[1] + .015), ...F(mz[0] - .06, mz[1] + .05), .016, .006);
    const wind = run * .9 + .25; for (let i = 0; i < 7; i++) { const u = i / 6, a = [mix(neck[0] - .03, .42, u), mix(neck[1] + .07, 1.02, u)], f = sin(t * 9 + i * 1.3) * .05; cp(a, [a[0] - .13 - .13 * wind, a[1] + .05 - .10 * (1 - run) + f], .055, .008); }
    { const q = [[-.60, .92]]; for (let i = 1; i < 7; i++) q.push([-.60 - i * mix(.045, .125, run) - rear * i * .03, .92 + .06 * i * run - i * i * mix(.019, .012, run) + sin(t * 8 - i * .8) * .025 * i * (.3 + run)]); const S = soft(q, 3).map(a => F(...a)); chain(S.slice(0, 9), .045, .085); chain(S.slice(8), .085, .008); }
    if (p.bare) return;
    // the man: he stands up in the stirrups and leans against the horse
    const ln = rear * -.42 + run * .20 + (p.lean || 0), o = F(-.04, 1.04), P = (x, y) => { const a = ln + th * .75; return [o[0] + x * cos(a) - y * sin(a), o[1] + x * sin(a) + y * cos(a)]; };
    limb(o, F(.13, .52), .27, .30, 1, .085, .06, .042); cap(...F(.12, .52), ...F(.23, .50), .042, .034); cap(...o, ...P(0, .30), .095, .125); cap(...P(0, .30), ...P(.01, .36), .125, .10); const h = P(.03, .53); cap(...h, ...P(.035, .56), .088, .085); cap(...P(.10, .52), ...P(.13, .47), .05, .03);
    { const q = [P(.0, .63)]; for (let i = 1; i < 6; i++) q.push(P(-.075 * i, .72 - .012 * i * i + .03 * sin(t * 10 - i))); chain(q, .04, .065); cap(...q[5], q[5][0] - .05, q[5][1] - .05, .06, .01); } // plume
    { const a = P(-.04, .36), q = P(-.03, .06), L = [], M = []; for (let i = 0; i <= 5; i++) { const u = i / 5, f = sin(t * 9 - i * 1.1) * .07 * u; L.push([a[0] - u * mix(.16, .72, run) - rear * u * .22, a[1] - u * mix(.46, .10, run) + f]); M.push([q[0] - u * mix(.20, .60, run) - rear * u * .22, q[1] - u * mix(.42, .22, run) + f]); } for (let i = 0; i < 5; i++) { tri(L[i], L[i + 1], M[i]); tri(L[i + 1], M[i + 1], M[i]); } }
    const la = (p.lance ?? .9), g = P(.24, .17 + max(0, la) * .12), d = [cos(la), sin(la)]; limb(P(0, .32), g, .19, .19, -1, .055, .045, .042); cap(g[0] - d[0] * .55, g[1] - d[1] * .55, g[0] + d[0] * 1.45, g[1] + d[1] * 1.45, .022, .016); tri([g[0] + d[0] * 1.72, g[1] + d[1] * 1.72], [g[0] + d[0] * 1.42 - d[1] * .055, g[1] + d[1] * 1.42 + d[0] * .055], [g[0] + d[0] * 1.42 + d[1] * .055, g[1] + d[1] * 1.42 - d[0] * .055]);
    { const e = u => [g[0] + d[0] * u, g[1] + d[1] * u], n = [-d[1], d[0]], q = i => { const f = sin(t * 11 - i * 1.4) * .035 * i; return [-i * .085 * (run > .3 || la > .4 ? 1 : .6), -.02 * i + f]; }; let A = e(1.38), B = e(1.18); for (let i = 1; i < 5; i++) { const k = q(i), a = [e(1.38)[0] + k[0], e(1.38)[1] + k[1] - .02 * i], b2 = [e(1.18)[0] + k[0], e(1.18)[1] + k[1] + .012 * i]; tri(A, a, B); tri(a, b2, B); A = a; B = b2; } }
  }
  // ------------------------------------------------------------------ a pawn: a boy in a helmet that is too big for him. ph = steps, hand = where he reaches
  function boy(p) {
    const t = p.t, walk = p.walk || 0, ph = (p.ph || 0) * TAU, q = p.shiver ? sin(t * 41) * .012 * p.shiver : 0, sq = p.duck || 0, ln = (p.lean || 0), hp = [q, .40 - .16 * sq + walk * .02 * abs(sin(ph))];
    for (const s of [0, PI]) { const f = [walk * .20 * sin(ph + s) + (1 - walk) * (s ? -.10 : .10), .045 + walk * .09 * max(0, cos(ph + s))]; limb(hp, f, .20, .20, 1, .075, .06, .05); cap(f[0], f[1], f[0] + .09, f[1] - .005, .045, .036); }
    push(hp[0], hp[1], -ln); const n = p.nod || 0;
    cap(0, .02, 0, .28, .135, .12); tri([-.16, -.08], [.16, -.08], [0, .25]); // tunic
    const H = [.02 + n * .10 + q, .50 - n * .05]; cap(...H, H[0] + .01, H[1] + .03, .135, .13); push(H[0], H[1] + .06, -n * .5 + (p.tip || 0));
    fan([0, 0], [[.19, .0], [.18, .09], [.12, .17], [.0, .205], [-.12, .17], [-.18, .09], [-.19, 0]]); cap(-.25, .0, .25, .0, .026); cap(0, .19, 0, .27, .02, .006); pop();
    const B = p.hand, sp = p.spear ?? 0;
    if (B) { const e = limb([0, .27], B, .24, .24, p.bend || -1, .055, .045, .04); if (p.finger) { const a = atan2(B[1] - e[1], B[0] - e[0]) + (p.fa || 0); cap(...B, B[0] + .15 * cos(a), B[1] + .15 * sin(a), .032, .026); } } else limb([0, .27], [-.17 + .08 * walk * sin(ph), .06], .16, .16, 1, .05, .042, .042);
    if (!p.empty) { const g = [.23, .13], a = 1.5 + sp; limb([0, .27], g, .18, .18, -1, .05, .042, .042); const d = [cos(a), sin(a)]; cap(g[0] - d[0] * .5, g[1] - d[1] * .5, g[0] + d[0] * .72, g[1] + d[1] * .72, .019); tri([g[0] + d[0] * .95, g[1] + d[1] * .95], [g[0] + d[0] * .69 - .05 * d[1], g[1] + d[1] * .69 + .05 * d[0]], [g[0] + d[0] * .69 + .05 * d[1], g[1] + d[1] * .69 - .05 * d[0]]); }
    pop();
  }
  // ------------------------------------------------------------------ the king: round, with a cloak; panic lifts his arms, flag gives him a handkerchief
  function king(p) {
    const t = p.t, pn = p.panic || 0, w = p.walk || 0, ph = (p.ph || 0) * TAU, by = w * .03 * abs(sin(ph)), sw = .03 * sin(t * 1.7) + w * .06 * sin(ph); for (const s of [0, PI]) cap(.12 * (s ? -1 : 1) + w * .13 * sin(ph + s), .05, .20 * (s ? -.3 : 1) + w * .13 * sin(ph + s), .045, .05, .04);
    push(0, by, -sw - (p.lean || 0)); blob([[-.42, .02], [.27, .04], [.29, .35], [.20, .80], [.10, .98], [-.12, .98], [-.24, .75], [-.36, .35]]); cap(.10, .50, .08, .62, .25, .21); cap(-.02, .92, .03, .93, .15, .14);
    cap(.03, 1.15, .035, 1.18, .125, .12); fan([.10, 1.08], [[-.04, 1.10], [.16, 1.13], [.26, .98], [.19, .84], [.08, .86]]); cap(.14, 1.17, .175, 1.15, .035, .028); // beard, nose
    push(.03, 1.27, (p.crown || 0) - .04); fan([0, .05], [[.15, 0], [.21, .22], [.105, .11], [0, .26], [-.105, .11], [-.21, .22], [-.15, 0]]); for (const x of [-.21, 0, .21]) cap(x, x ? .235 : .275, x, x ? .24 : .28, .03); pop();
    const a = [mix(.40, .30 + .06 * sin(t * 19), pn), mix(.62, 1.52 + .05 * sin(t * 17), pn)]; limb([.10, .90], a, .30, .32, pn > .5 ? -1 : 1, .085, .065, .05); if (pn < .5) { cap(a[0], .15, a[0] + .02, 1.05, .02); cap(a[0] + .02, 1.10, a[0] + .02, 1.11, .055); }
    if (pn > .01) { const b = [-.36 - .05 * sin(t * 18), 1.45 + .06 * sin(t * 20)]; limb([-.08, .90], b, .30, .32, 1, .085, .065, .05); }
    if (p.flag) { cap(...a, a[0] + .10, a[1] + .55, .017); let A = [a[0] + .10, a[1] + .55], B = [a[0] + .06, a[1] + .27]; const f = p.flag; for (let i = 1; i < 6; i++) { const k = .10 * i * f, v = .035 * i * sin(t * 13 - i), u = [a[0] + .10 + k, a[1] + .55 + v - .01 * i], n = [a[0] + .06 + k, a[1] + .27 + v]; tri(A, u, B); tri(u, n, B); A = u; B = n; } }
    pop();
  }
  // ------------------------------------------------------------------ the queen: all gown and hair, and a fan that snaps
  function queen(p) {
    const t = p.t, s = .035 * sin(t * 1.4), o = p.fan ?? 1; push(0, 0, 0); const R = []; for (let i = 0; i <= 8; i++) { const u = i / 8, w = .055 + .46 * (1 - u) ** 1.7 + .10 * sin(PI * u) * (1 - u); R.push([w, u * .86]); }
    for (let i = 0; i < 8; i++) { const a = R[i], b = R[i + 1], x = s * a[1], y = s * b[1], q = .012 * sin(t * 2 + i); tri([x - a[0] * 1.25 + q, a[1]], [x + a[0], a[1]], [y - b[0] * 1.25, b[1]]); tri([x + a[0], a[1]], [y + b[0], b[1]], [y - b[0] * 1.25, b[1]]); }
    push(s * .86, .86, s * 1.5 - (p.lean || 0)); cap(0, 0, .02, .20, .062, .105); cap(.05, .20, .075, .19, .075, .06); cap(0, .28, .01, .42, .045, .035); cap(-.13, .30, .11, .30, .04, .035); // a proud neck
    cap(.02, .50, .04, .52, .088, .08); cap(.10, .50, .125, .485, .025, .014); cap(.05, .44, .085, .435, .04, .025); cap(-.04, .60, -.05, .74, .12, .09); cap(-.10, .52, -.12, .34, .06, .035); push(-.05, .80, .12); fan([0, .02], [[.085, 0], [.12, .17], [.06, .085], [0, .22], [-.06, .085], [-.12, .17], [-.085, 0]]); pop();
    const e = [.30, .22 + .03 * sin(t * 3)], f = .4 + .28 * sin(t * 6.5) * o; limb([.10, .27], e, .20, .20, -1, .045, .036, .03); for (let i = 0; i < 7; i++) { const g = k => { const a = f + (k / 7 - .35) * 2.3 * o + .2; return [e[0] + .30 * cos(a), e[1] + .30 * sin(a)]; }; tri(e, g(i), g(i + 1)); cap(...e, ...g(i), .006, .012); } limb([-.12, .27], [-.17, -.02], .19, .17, 1, .045, .036, .03); pop(); pop();
  }
  // ------------------------------------------------------------------ the bishop: a very tall hat and a crook
  function bishop(p) {
    const t = p.t, s = .03 * sin(t * 1.2 + 1), fl = p.fear || 0; push(0, 0, -s - (p.lean || 0)); blob([[-.32, 0], [.27, 0], [.21, .45], [.12, .86], [-.11, .86], [-.22, .45]]); cap(0, .82, .01, .84, .115); cap(.02, 1.0, .03, 1.02, .10, .095); cap(.11, .99, .15, .97, .026, .014);
    push(.01, 1.09, -.05 + .1 * sin(t * 15) * fl); fan([0, .15], [[.11, 0], [.165, .17], [.12, .34], [.01, .52], [-.10, .34], [-.145, .17], [-.10, 0]]); pop();
    const h = [.36, .66 + fl * .1]; limb([.08, .80], h, .22, .22, 1, .07, .055, .04); tri([.10, .82], [.33, .68], [.19, .50]); cap(.36, .03, .36, 1.36, .02); const q = []; for (let i = 0; i < 12; i++) { const a = PI - i * .46, r = .125 - i * .0075; q.push([.36 + .125 + r * cos(a), 1.37 + r * sin(a)]); } chain(q, .022, .014); pop();
  }
  // ------------------------------------------------------------------ the rook: a tower, a flag, and somebody who lives in it
  function tower(p) {
    const t = p.t, k = p.shake || 0, o = p.out ?? .5 + .5 * sin(t * .9); push(0, 0, .02 * sin(t * 31) * k); blob([[-.36, 0], [.36, 0], [.31, .14], [.29, .95], [-.29, .95], [-.31, .14]]); blob([[-.29, .92], [.29, .92], [.37, 1.03], [.37, 1.20], [-.37, 1.20], [-.37, 1.03]]); for (const x of [-.29, 0, .29]) blob([[x - .085, 1.18], [x + .085, 1.18], [x + .085, 1.36], [x - .085, 1.36]]);
    hole(0, .05, 0, .27, .10); hole(-.02, .72, -.02, .80, .085); const y = mix(.58, .74, ss(.3, .7, o)); if (y > .62) heads.push([wx, wz, X(-.02, y), Y(-.02, y), X(-.02, y + .02), Y(-.02, y + .02), .055 * ms, .05 * ms]);
    cap(.0, 1.3, .0, 2.0, .017); let A = [0, 1.98], B = [0, 1.72]; for (let i = 1; i < 7; i++) { const v = .03 * i * sin(t * 8 - i * .9), a = [.085 * i, 1.98 + v - .016 * i], b = [.085 * i, 1.72 + v + .014 * i]; tri(A, a, B); tri(a, b, B); A = a; B = b; } pop();
  }
  const heads = [];
  // ------------------------------------------------------------------ the dragon. open = wings 0..1, flap = beats, head = where he looks, jaw 0..1, air = 1 legs drawn up
  function dragon(p) {
    const t = p.t, op = p.open ?? 1, fl = (p.flap || 0) * TAU, air = p.air || 0, jw = p.jaw || 0, H = p.head || [1.45, 2.15], ha = p.ha ?? -.25, up = sin(fl), bb = -.10 * up * air; push(0, bb, p.pitch || 0);
    { const q = [[-.35, .95], [-.85, .78], [-1.35, .50 + air * .2], [-1.85, .34 + air * .35 + .10 * sin(t * 2.1)], [-2.35, .42 + air * .3 + .18 * sin(t * 2.1 - .8)], [-2.75, .72 + .24 * sin(t * 2.1 - 1.6)]], S = soft(q, 5); chain(S, .27, .03); const n = S.length - 1, a = atan2(S[n][1] - S[n - 1][1], S[n][0] - S[n - 1][0]); push(...S[n], a); fan([.1, 0], [[-.02, .05], [.05, .19], [.38, 0], [.05, -.19], [-.02, -.05]]); pop(); for (let i = 2; i < n - 2; i += 2) { const r = mix(.27, .03, i / n), d = [S[i + 1][0] - S[i - 1][0], S[i + 1][1] - S[i - 1][1]], l = hypot(...d), u = [d[1] / l, -d[0] / l]; tri([S[i][0] - .08, S[i][1] + r * .7], [S[i][0] + .09, S[i][1] + r * .7], [S[i][0] + u[0] * (r + .13) - .05, S[i][1] + u[1] * (r + .13)]); } }
    cap(-.42, .92, .28, 1.10, .31, .36); cap(.28, 1.10, .46, 1.25, .36, .28);
    { const q = [[.40, 1.22], [.86, 1.50 + (H[1] - 2.15) * .3], [mix(.80, H[0], .32), mix(1.7, H[1], .62)], [H[0] - .34 * cos(ha) - .06, H[1] - .34 * sin(ha) + .13], [H[0] - .10 * cos(ha), H[1] - .10 * sin(ha)]], S = soft(q, 5); chain(S, .275, .15); const n = S.length - 1; for (let i = 1; i < n; i += 2) { const r = mix(.275, .135, i / n), d = [S[i + 1][0] - S[i - 1][0], S[i + 1][1] - S[i - 1][1]], l = hypot(...d) || 1, u = [-d[1] / l, d[0] / l], v = [d[0] / l, d[1] / l]; const g = (a, b) => [S[i][0] + u[0] * a + v[0] * b, S[i][1] + u[1] * a + v[1] * b]; tri(g(r * .7, -.09), g(r * .7, .09), g(r + .16, -.10)); } }
    push(H[0], H[1], ha, 1.32); cap(0, 0, .22, .02, .165, .125); push(.05, .02, jw * .25); cap(.10, .02, .56, .015, .12, .062); cap(.52, .04, .56, .06, .05, .035); tri([.55, 0], [.62, -.10], [.48, -.02]); tri([.40, -.03], [.43, -.13], [.33, -.03]); pop(); push(.02, -.08, -jw * .75); cap(.02, 0, .44, -.01, .085, .04); tri([.40, 0], [.42, .10], [.34, .01]); cap(.05, -.05, -.02, -.20, .035, .006); pop();
    for (const [y, l] of [[.10, .52], [.02, .40]]) { const q = [[-.05, y], [-.24, y + .13], [-l * .9, y + .17], [-l - .12, y + .32]]; chain(soft(q, 3), .062, .008); } hole(.17, .075, .23, .055, .034, .022); pop();
    // legs
    for (const [x, f] of [[-.52, 0], [-.22, 1]]) { const F = [mix(x + .10, x - .40 - f * .1, air), mix(.05, .48 - f * .12, air)], hk = [F[0] - .16, F[1] + .26 - air * .10]; const k = limb([x + .06, .86], hk, .42, .36, 1, .25, .15, .07); cap(x + .06, .86, ...k, .27, .15); cap(...hk, ...F, .07, .06); for (const d of [-.02, .10, .20]) cap(...F, F[0] + d + .06, F[1] - .035 - air * .10, .045, .012); }
    for (const [x, f] of [[.40, 0], [.52, 1]]) { const q = p.claw ? [x + .62 + f * .10, .95 - f * .2 + .10 * sin(t * 6)] : [mix(x + .16, x + .34, air), mix(.05, .62, air) + f * .05], k = limb([x, 1.0], [q[0], q[1] + .08], .42, .42, -1, .15, .09, .055); for (const d of [0, .10, .19]) cap(q[0], q[1] + .08, q[0] + d, q[1] - .03, .04, .01); }
    // wings: an arm, four long fingers, skin between them
    for (const [far, sd, sc] of [[1, -1, .92], [0, -1, 1.04]]) {
      const o = op, u = up * (.42 * air + .06) + (far ? .05 : 0), tl = far ? .62 * o : 0, a0 = mix(.45, 1.10 + u * .9 + tl * .6, o), r = [(far ? .22 : -.02), 1.32], dir = a => [sd * cos(a), sin(a)], pt = (b, a, l) => { const d = dir(a); return [b[0] + d[0] * l * sc, b[1] + d[1] * l * sc]; };
      const e = pt(r, a0, .75 * mix(.5, 1, o)), w = pt(e, mix(1.9, .92 + u * .7 + tl, o), .95 * mix(.35, 1, o)), tips = [.88, .36, -.12, -.62].map((b, i) => pt(w, mix(-1.2 - i * .05, b + tl + u * (.9 - i * .1), o), [1.15, 1.75, 1.75, 1.35][i] * mix(.55, 1, o))), bt = [far ? .1 : -.45, .95];
      const S = [tips[0]]; for (let i = 0; i < 4; i++) { const a = tips[i], b = i < 3 ? tips[i + 1] : bt, c = [mix((a[0] + b[0]) / 2, i < 3 ? w[0] : e[0], .24), mix((a[1] + b[1]) / 2, i < 3 ? w[1] : e[1], .24)]; for (let k = 1; k < 6; k++) { const v = k / 6; S.push([(1 - v) ** 2 * a[0] + 2 * v * (1 - v) * c[0] + v * v * b[0], (1 - v) ** 2 * a[1] + 2 * v * (1 - v) * c[1] + v * v * b[1]]); } S.push(b); }
      fan(w, S, false); tri(w, bt, e); tri(e, bt, r); cap(...r, ...e, .12, .075); cap(...e, ...w, .07, .05); for (const q of tips) cap(...w, ...q, .034, .010); cap(...w, w[0] - sd * .02, w[1] + .20 * sc, .035, .006);
    } pop();
  }
  // a cat on the window sill, now and then
  function cat(p) { const t = p.t, w = p.walk || 0, ph = (p.ph || 0) * TAU; cap(-.26, .30, .20, .32, .125, .115); for (const [x, s] of [[-.28, 0], [-.22, PI], [.16, PI], [.22, 0]]) { const f = [x + w * .11 * sin(ph + s), .02 + w * .05 * max(0, cos(ph + s))]; limb([x, .26], f, .14, .14, x < 0 ? -1 : 1, .06, .04, .03); } cap(.20, .36, .33, .46, .09, .085); cap(.36, .48, .39, .47, .098, .08); tri([.28, .54], [.35, .57], [.29, .66]); tri([.36, .57], [.43, .54], [.43, .66]); const q = [[-.34, .34], [-.50, .40], [-.60, .56], [-.58, .74 + .03 * sin(t * 3)], [-.50 + .08 * sin(t * 2), .84]]; chain(soft(q, 4), .035, .025); }
  return { out, begin, end: () => { end(); for (const h of heads) { C.set(h, out.c * 8); out.c++; out.heads = heads.length; } out.heads = heads.length; heads.length = 0; }, stand, rider, boy, king, queen, bishop, tower, dragon, cat, clamp, mix, ss, fr };
})();
