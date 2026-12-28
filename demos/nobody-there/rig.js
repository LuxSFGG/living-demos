/* rig.js - the ones who are not there. Nobody ever draws them: a body is a list of rounded cones
   that only the silk can feel. Each is a small skeleton, posed by formulas. x to the right, y up, z towards you. */
(() => {
  'use strict';
  const { sin, cos, PI, max, min, abs, sqrt } = Math, D = PI / 180;
  const mix = (a, b, t) => a + (b - a) * t, ease = t => (t = max(0, min(1, t)), t * t * (3 - 2 * t));
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const L = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const nrm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const MAX = 44; let out = [];
  const cone = (a, ra, b, rb) => { out.push(a, ra, b, rb); return b; };
  // turn everything round the upright axis, put the lowest foot on the ground, move and scale
  function place(yaw, x, z, s, ground, y = 0) {
    let lo = 0; if (ground) { lo = 9; for (let i = 0; i < out.length; i += 2) lo = min(lo, out[i][1] - out[i + 1]); }
    const c = cos(yaw), n = sin(yaw);
    for (let i = 0; i < out.length; i += 2) { const p = out[i]; out[i] = [(p[0] * c + p[2] * n) * s + x, (p[1] - lo) * s + y, (-p[0] * n + p[2] * c) * s + z]; out[i + 1] *= s; }
  }

  /* ---- the horse. rear 0..1, run 0..1 (gallop), look -1..1 (turns its head to you) ---- */
  function horse(t, o) {
    const rear = o.rear, run = o.run || 0, look = o.look || 0, g = t * 2 * PI * 2.1, br = sin(t * 1.9) * .012 * (o.life ?? 1), paw = sin(t * 5.2) * rear * (o.paw ?? 1);
    const th = (rear * 56 + 2 + paw * 2.2 + run * 9 * sin(g + .6)) * D, e = [cos(th), sin(th), 0], n = [-sin(th), cos(th), 0], C = [0, run * .10 * sin(g + 2.2), 0];
    const at = (a, b, z = 0) => [C[0] + e[0] * a + n[0] * b, C[1] + e[1] * a + n[1] * b, z];
    cone(at(0, 0), .265, at(.5, -.03), .285 + br); cone(at(.5, -.03), .285 + br, at(1, -.02), .285 + br); cone(at(.55, .12), .15, at(.98, .19), .13);
    // neck in two bends, head
    const al = mix(mix(66, 84, rear), 30 + 9 * sin(g + 1.4), run) * D + paw * .07, be = mix(mix(-34, -20, rear), -22 + 7 * sin(g + 1.8), run) * D + paw * .1, y1 = look * .42, y2 = look * 1.15;
    const dir = (a, y) => [cos(a) * cos(y), sin(a), cos(a) * sin(y)];
    const nb = at(1.10, .10), n1 = add(nb, dir(al + .02, y1), .40), n2 = add(n1, dir(al - .42, (y1 + y2) / 2), .42), hd = dir(be, y2), K = o.head ?? 1.38;
    cone(at(.92, .02), .25, nb, .21); cone(nb, .21, n1, .15); cone(n1, .15, n2, .115);
    const ck = add(n2, hd, .13 * K), up = nrm(crs(crs(hd, [0, 1, 0]), hd)), sd = nrm(crs(hd, up)), ck2 = add(ck, up, -.075 * K), ms = add(n2, hd, .56 * K);
    cone(n2, .125, ck2, .115 * K); cone(ck, .085 * K, add(ms, up, .01), .052 * K); cone(add(ms, up, -.03), .052 * K, add(add(ms, hd, .035), up, .012), .054 * K); cone(ck2, .085 * K, add(ms, up, -.06), .036 * K);
    for (const s of [-1, 1]) { const eb = add(add(n2, up, .09), sd, s * .08); cone(eb, .065, add(add(add(eb, up, .15), sd, s * .07), hd, .0), .034); }
    // mane: a crest along the neck
    const cr = (p, a, k) => add(p, [-sin(a), cos(a), 0], k); cone(cr(nb, al, .17), .05, cr(n1, al - .2, .14), .06); cone(cr(n1, al - .2, .14), .06, cr(n2, al - .5, .10), .05);
    // legs: angles from straight down, forward is positive
    const chain = (p, z, as, ls, rs) => { let q = p; for (let i = 0; i < ls.length; i++) { const a = as[i] * D, r = [q[0] + sin(a) * ls[i], q[1] - cos(a) * ls[i], z * (1 - .1 * i)]; cone(q, rs[i], r, rs[i + 1]); q = r; } };
    const F = [[50, 88, 6, -20], [26, 62, -40, -60]], S = [[34 + 6 * sin(t * 3.1), 70 + 9 * sin(t * 3.1), -34, -62], [-3, 0, 1, 20]], H = [[44, -34, 6, 34], [30, -42, 2, 30]], Hs = [[26, -28, 4, 28], [16, -34, 0, 26]];
    for (const k of [0, 1]) {
      const z = k ? .13 : -.13, u = g + (k ? .75 : 0), f = [0, 1, 2, 3].map(i => mix(mix(S[k][i], F[k][i] + paw * (k ? -16 : 14) * (i ? 1 : .5), rear), [38 * sin(u), 44 * sin(u) + 22 * max(0, cos(u)), 44 * sin(u) - 75 * max(0, cos(u)), 40 * sin(u) - 105 * max(0, cos(u))][i], run));
      chain(at(1.04, -.10), z, f, [.27, .43, .33, .14], [.15, .10, .066, .05, .064]);
      const v = g + 2.5 + (k ? .6 : 0), h = [0, 1, 2, 3].map(i => mix(mix(Hs[k][i], H[k][i], rear), [24 + 34 * sin(v), -28 + 36 * sin(v) + 14 * max(0, cos(v)), 34 * sin(v) - 48 * max(0, cos(v)), 40 * sin(v) - 60 * max(0, cos(v))][i], run));
      chain(at(.02, -.05), z * 1.05, h, [.40, .46, .40, .14], [.20, .125, .072, .052, .066]);
    }
    // tail
    let q = at(-.22, .12), a = mix(mix(-55, -20, rear), 12, run) * D; for (let i = 0; i < 3; i++) { const b = PI + a * -1 + sin(t * 2.2 - i * .9) * .12 + i * .38 * (1 - run); const r = [q[0] + cos(b) * .3, q[1] - abs(sin(b)) * .3 * (1 - run * .8), sin(t * 1.7 - i) * .04]; cone(q, [.055, .07, .06][i], r, [.07, .06, .02][i]); q = r; }
    place(o.yaw ?? -.28, o.x ?? -.40, o.z ?? 0, o.s ?? mix(1.12, .95, rear), 1, run * .12 * max(0, sin(g + 1)));
  }

  /* ---- a dancer. spin = angle, arms 0 down .. 1 out .. 2 up ---- */
  function dancer(t, o) {
    const br = sin(t * 1.7) * .006, arms = o.arms ?? 1, look = o.look || 0, bow = o.bow || 0, sw = sin(t * 1.1) * .03;
    const hip = [sw, 1.0, 0], wst = [sw * .6, 1.18, 0], ch = [0, 1.40 + br, .02 + bow * .05], nk = [0, 1.62 + br, .01 + bow * .1], hc = [sin(look) * .015, 1.80 + br - bow * .06, .035 + bow * .16];
    cone([sw - .075, .98, 0], .145, [sw + .075, .98, 0], .145); cone(hip, .14, wst, .112); cone(wst, .112, ch, .135); cone([-.09, 1.41 + br, .03], .11, [.09, 1.41 + br, .03], .11); cone([-.17, 1.53 + br, 0], .062, [.17, 1.53 + br, 0], .062); cone(ch, .1, nk, .055);
    const f = [sin(look) * cos(bow * .8), -.25 - bow * .7, cos(look) * cos(bow * .8)];
    cone(nk, .052, hc, .095); cone(hc, .108, add(hc, f, .035), .092); cone(add(hc, f, .1), .018, add(hc, f, .128), .017); cone(add(hc, [f[0] * -1, .55, f[2] * -1], .11), .06, add(hc, [f[0] * -1, .65, f[2] * -1], .15), .055);
    for (const s of [-1, 1]) {
      const wv = sin(t * 2.1 + (s > 0 ? 1.3 : 0)) * .12, a1 = (arms < 1 ? mix(-78, 6, arms) : mix(6, 62, arms - 1)) * D + wv * .5 + s * .12, a2 = a1 + (.34 + wv), a3 = a2 - .35 + wv * 1.4;
      const p = [s * .185, 1.52 + br, 0], q = [p[0] + s * cos(a1) * .31, p[1] + sin(a1) * .31, .02], r = [q[0] + s * cos(a2) * .30, q[1] + sin(a2) * .30, .06], w = [r[0] + s * cos(a3) * .17, r[1] + sin(a3) * .17, .08];
      cone(p, .066, q, .058); cone(q, .058, r, .052); cone(r, .054, w, .046);
      const kn = [s * .09 + (s > 0 ? (o.leg || 0) * .22 : 0), .53 + (s > 0 ? (o.leg || 0) * .25 : 0), .03 + (s > 0 ? (o.leg || 0) * .2 : 0)], an = [s * .07 + (s > 0 ? (o.leg || 0) * -.02 : 0), .09 + (s > 0 ? (o.leg || 0) * .4 : 0), 0];
      cone([s * .085, .95, 0], .092, kn, .062); cone(kn, .06, an, .036); cone(an, .04, add(an, [s * .03, -.05, .13]), .03);
    }
    place(o.spin || 0, 0, 0, o.s ?? 1.42, 1);
  }

  /* ---- a giant hand, palm to you. curl 0 open .. 1 fist ---- */
  function hand(t, o) {
    const c = o.curl || 0, rise = o.rise ?? 1, lean = sin(t * .9) * .05; const P = (x, y, z) => [x + y * lean * .3, y, z];
    cone(P(0, -.6, 0), .27, P(0, .35, 0), .25); cone(P(-.20, .55, .0), .19, P(-.27, 1.12, 0), .165); cone(P(0, .5, 0), .2, P(-.09, 1.17, -.01), .165); cone(P(.13, .5, 0), .2, P(.09, 1.16, -.01), .16); cone(P(.22, .55, .02), .18, P(.26, 1.06, .01), .145);
    const fg = [[-.29, 1.17, .60, -.17, .118], [-.10, 1.23, .70, -.04, .122], [.10, 1.21, .64, .08, .115], [.27, 1.10, .50, .22, .1]];
    fg.forEach(([x, y, l, sp, r], i) => {
      const w = sin(t * 1.6 - i * .55) * .10 * (1 - c), k = c + (o.wave ? .3 * o.wave * max(0, sin(t * 3.1 - i * .7)) : 0) * (1 - c); let a = k * 1.35 + .1 + w, p = P(x, y, 0); const s = sp * (1 - c);
      for (let j = 0; j < 3; j++) { const d = l * [.44, .32, .24][j], q = add(p, nrm([sin(s), cos(a), sin(a)]), d); cone(p, r * (1 - .09 * j), q, r * (1 - .09 * (j + 1))); p = q; a += k * 1.45 + .09; }
    });
    let p = P(.25, .55, .06), a = mix(.95, .35, c), q = add(p, [sin(a) * .42, cos(a) * .42, .10 + c * .2]); cone(p, .19, q, .135); a = mix(.62, -.55, c); p = add(q, nrm([sin(a), cos(a), c * .7]), .30); cone(q, .13, p, .112); a -= .1 + c * .5; cone(p, .112, add(p, nrm([sin(a), cos(a), c * .4]), .22), .09);
    place((o.yaw ?? -.25) + sin(t * .7) * .06, o.x ?? 0, 0, o.s ?? 1.32, 0, mix(-2.9, .05, rise));
  }

  /* ---- an elephant, trunk up ---- */
  function elephant(t, o) {
    const br = sin(t * 1.4) * .012, tr = o.trunk ?? 1, look = o.look || 0, fl = o.flap ?? 1;
    cone([-.62, 1.32, 0], .46, [.0, 1.42, 0], .54 + br); cone([0, 1.42, 0], .54 + br, [.52, 1.42, 0], .46); const H = [1.06, 1.70 + sin(t * 1.1) * .02, look * .25];
    cone([.6, 1.5, 0], .36, H, .33); cone(add(H, [-.02, .16, 0]), .24, add(H, [.12, .1, look * .06]), .25);
    for (const s of [-1, 1]) {
      const w = (.45 + .28 * sin(t * 2.6)) * fl, b = add(H, [-.10, .10, s * .27]), dz = s * cos(w * .9), dx = -sin(w * .9) - .1; for (const [u, v, r] of [[.42, .22, .07], [.55, -.08, .075], [.40, -.42, .065]]) cone(b, .09, add(b, [dx * u, v, dz * u]), r);
      cone(add(H, [.18, -.22, s * .15]), .065, add(H, [.62, -.30, s * .20]), .03);
      cone([.48, 1.15, s * .27], .22, [.50, .62, s * .27], .165); cone([.50, .62, s * .27], .165, [.50, .14, s * .27], .175); cone([-.68, 1.1, s * .27], .24, [-.60, .62, s * .27], .165); cone([-.60, .62, s * .27], .165, [-.68, .14, s * .27], .175);
    }
    let p = add(H, [.26, -.05, look * .08]), a = -.5; for (let i = 0; i < 6; i++) { const q = add(p, [cos(a) * .26, sin(a) * .26, look * .07 + sin(t * 1.3 + i * .5) * .012]); cone(p, .17 - i * .021, q, .15 - i * .021); p = q; a += (.62 * tr - .22 * (1 - tr)) + .06 * sin(t * 1.5 - i * .5); }
    cone([-1.02, 1.5, 0], .05, [-1.2, .95, .05 * sin(t * 2)], .035);
    place(o.yaw ?? -.55, o.x ?? -.18, 0, o.s ?? .98, 1);
  }

  const A = new Float32Array(MAX * 4), B = new Float32Array(MAX * 4);
  function pose(kind, t, o) {
    out = []; if (kind) BODIES[kind](t, o); const n = min(MAX, out.length / 4 | 0);
    for (let i = 0; i < n; i++) { const a = out[i * 4], b = out[i * 4 + 2]; A.set(a, i * 4); A[i * 4 + 3] = out[i * 4 + 1]; B.set(b, i * 4); B[i * 4 + 3] = out[i * 4 + 3]; }
    return { n, A, B };
  }
  const BODIES = { horse, dancer, hand, elephant };
  window.Rig = { pose, MAX, ease, mix };
})();
