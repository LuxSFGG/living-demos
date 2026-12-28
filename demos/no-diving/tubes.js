/* tubes.js - the glass blower. Every figure is a skeleton with some flesh on it (tapered rods that melt into each other); its outline is found afresh for every picture and bent out of one glass tube.
   A figure is handed a pen: pen(points, colour or colours, thickness, closed, brightness). Points are flat pairs x, y in the figure's own metres. */
const Tubes = (() => {
  'use strict';
  const { sin, cos, PI, min, max, abs, hypot, floor, sqrt, atan2 } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  // colours of gas
  const C = { off: 0, skin: 1, red: 2, yellow: 3, pink: 4, white: 5, cyan: 6, blue: 7, orange: 8, green: 9, violet: 10 };
  const RGB = [[.10, .11, .13], [1, .37, .20], [1, .045, .05], [1, .60, .06], [1, .10, .42], [.86, .93, 1], [.05, .78, 1], [.07, .22, 1], [1, .27, .025], [.08, 1, .33], [.50, .12, 1]];

  const dir = (a, l) => [sin(a) * l, cos(a) * l], at = (p, a, l) => [p[0] + sin(a) * l, p[1] + cos(a) * l];
  const rod = (a, b, ra, rb, c, k) => ({ a, b, ra, rb, c, k });
  const dRod = (q, x, y) => { const ex = q.b[0] - q.a[0], ey = q.b[1] - q.a[1], px = x - q.a[0], py = y - q.a[1], h = clamp((px * ex + py * ey) / (ex * ex + ey * ey + 1e-9), 0, 1); return hypot(px - ex * h, py - ey * h) - mix(q.ra, q.rb, h); };
  const inside = (R, x, y) => { let d = 9; for (const q of R) d = min(d, dRod(q, x, y)); return d; };

  /* the outline round a heap of rods: a small grid of distances, walked round once */
  let F = new Float32Array(9000), M = new Uint8Array(9000), N = new Int32Array(18000), X = new Float32Array(18000), Y = new Float32Array(18000);
  function outline(R, cell, melt = .07) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const mg = cell * 2.2 + .02;
    for (const q of R) { const r = max(q.ra, q.rb) + mg; x0 = min(x0, q.a[0] - r, q.b[0] - r); x1 = max(x1, q.a[0] + r, q.b[0] + r); y0 = min(y0, q.a[1] - r, q.b[1] - r); y1 = max(y1, q.a[1] + r, q.b[1] + r); }
    const W = floor((x1 - x0) / cell) + 2, H = floor((y1 - y0) / cell) + 2, n = W * H; if (F.length < n) { F = new Float32Array(n * 1.3 | 0); M = new Uint8Array(F.length); N = new Int32Array(F.length * 2); X = new Float32Array(F.length * 2); Y = new Float32Array(F.length * 2); }
    F.fill(1, 0, n); N.fill(-1, 0, n * 2);
    for (const q of R) {
      const r = max(q.ra, q.rb) + melt + mg, k = q.k ?? melt, i0 = max(0, floor((min(q.a[0], q.b[0]) - r - x0) / cell)), i1 = min(W - 1, floor((max(q.a[0], q.b[0]) + r - x0) / cell) + 1), j0 = max(0, floor((min(q.a[1], q.b[1]) - r - y0) / cell)), j1 = min(H - 1, floor((max(q.a[1], q.b[1]) + r - y0) / cell) + 1);
      const ex = q.b[0] - q.a[0], ey = q.b[1] - q.a[1], ee = 1 / (ex * ex + ey * ey + 1e-9), dr = q.rb - q.ra;
      for (let j = j0; j <= j1; j++) { const py = y0 + j * cell - q.a[1]; for (let i = i0; i <= i1; i++) { const px = x0 + i * cell - q.a[0]; let h = (px * ex + py * ey) * ee; h = h < 0 ? 0 : h > 1 ? 1 : h; const ax = px - ex * h, ay = py - ey * h, d = sqrt(ax * ax + ay * ay) - q.ra - dr * h, o = j * W + i, f = F[o]; if (d < f) M[o] = q.c; const m = k - abs(d - f); F[o] = (d < f ? d : f) - (m > 0 ? m * m / (4 * k) : 0); } }
    }
    // edges: 2*o = along x from o, 2*o+1 = along y from o; walk with the inside on the left
    const cut = (o, e) => { const p = o + (e ? W : 1), a = F[o], b = F[p], t = a / (a - b), id = o * 2 + e; X[id] = x0 + (o % W + (e ? 0 : t)) * cell; Y[id] = y0 + (floor(o / W) + (e ? t : 0)) * cell; return id; }, start = [];
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
      const o = j * W + i, k = (F[o] < 0 ? 1 : 0) | (F[o + 1] < 0 ? 2 : 0) | (F[o + W + 1] < 0 ? 4 : 0) | (F[o + W] < 0 ? 8 : 0); if (k === 0 || k === 15) continue;
      const b = 0, r = 1, t = 2, l = 3, E = q => q === b ? cut(o, 0) : q === r ? cut(o + 1, 1) : q === t ? cut(o + W, 0) : cut(o, 1), go = (p, q) => { const s = E(p); N[s] = E(q); start.push(s); };
      switch (k) { case 1: go(b, l); break; case 2: go(r, b); break; case 3: go(r, l); break; case 4: go(t, r); break; case 5: go(b, r); go(t, l); break; case 6: go(t, b); break; case 7: go(t, l); break; case 8: go(l, t); break; case 9: go(b, t); break; case 10: go(l, b); go(r, t); break; case 11: go(r, t); break; case 12: go(l, r); break; case 13: go(b, r); break; case 14: go(l, b); break; }
    }
    const out = [];
    for (const s of start) { if (N[s] < 0) continue; const p = []; let e = s, g = 0; while (e >= 0 && N[e] >= 0 && g++ < 5000) { p.push(X[e], Y[e]); const o = e >> 1, c = M[F[o] < 0 ? o : o + (e & 1 ? W : 1)], nx = N[e]; p.push(c); N[e] = -1; e = nx; } if (p.length > 36) out.push(even(p, cell * 1.25)); }
    return out;
  }
  // same distance between all points, corners taken off
  function even(p, d) {
    const n = p.length / 3; let L = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; L += hypot(p[j * 3] - p[i * 3], p[j * 3 + 1] - p[i * 3 + 1]); }
    const m = max(8, floor(L / d)), st = L / m, x = new Float32Array(m), y = new Float32Array(m), c = new Uint8Array(m); let i = 0, a = 0, j = 1 % n, l = hypot(p[3] - p[0], p[4] - p[1]);
    for (let k = 0; k < m; k++) { const s = k * st; while (a + l < s && i < n - 1) { a += l; i++; j = (i + 1) % n; l = hypot(p[j * 3] - p[i * 3], p[j * 3 + 1] - p[i * 3 + 1]); } const t = l > 0 ? clamp((s - a) / l, 0, 1) : 0; x[k] = mix(p[i * 3], p[j * 3], t); y[k] = mix(p[i * 3 + 1], p[j * 3 + 1], t); c[k] = p[i * 3 + 2]; }
    const o = new Float32Array(m * 2); for (let k = 0; k < m; k++) { const u = (k + m - 1) % m, v = (k + 1) % m; o[k * 2] = x[k] * .5 + (x[u] + x[v]) * .25; o[k * 2 + 1] = y[k] * .5 + (y[u] + y[v]) * .25; }
    return { p: o, c };
  }
  // a soft line through a few points
  const curve = (P, n = 14) => { const o = [], m = P.length - 1; for (let i = 0; i <= n; i++) { const u = i / n * m, k = min(m - 1, floor(u)), t = u - k, a = P[max(0, k - 1)], b = P[k], c = P[k + 1], d = P[min(m, k + 2)]; for (let q = 0; q < 2; q++) o.push(.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)); } return o; };
  const ring = (x, y, r, n = 18, ry = r) => { const o = []; for (let i = 0; i < n; i++) o.push(x + cos(i / n * 2 * PI) * r, y + sin(i / n * 2 * PI) * ry); return o; };
  const put = (pen, R, w, cell, melt, hide, bright = 1) => { for (const o of outline(R, cell, melt)) { let b = null; if (hide) { b = new Float32Array(o.c.length); for (let i = 0; i < b.length; i++) b[i] = hide(o.p[i * 2], o.p[i * 2 + 1]) ? 0 : bright; } pen(o.p, o.c, w, true, b || bright); } };

  /* ---- somebody with arms and legs. Angles: 0 up, 90 degrees = where they look. Arms 0 = above the head, legs 0 = straight on from the body, plus = forward, knees bend back */
  function person(pen, s, o) {
    const l = s.lean || 0, b = s.arch || 0, w = o.w, G = o.girl, hip = [0, 0], waist = at(hip, l, .36), chest = at(waist, l - b, .34), top = at(chest, l - b * 1.5, .20), hd = l - b * 1.5 + (s.nod || 0), head = at(top, hd, .30), f = hd + PI / 2, R = [], ft = l + PI / 2, fc = l - b + PI / 2;
    const limb = (p, a1, l1, a2, l2, a3, l3, r, c, cf) => { const q = at(p, a1, l1), e = at(q, a2, l2), t = at(e, a3, l3); R.push(rod(p, q, r[0], r[1], c), rod(q, e, r[1] * 1.04, r[2], c), rod(e, t, r[3], r[4], cf)); return [q, e, t]; };
    const L = [s.l1, s.l2].map(q => limb(at(hip, l + PI, .04), l + PI - q[0], .72, l + PI - q[0] + q[1], .70, l + PI - q[0] + q[1] - (q[2] ?? .35), G ? .24 : .27, G ? [.155, .092, .05, .048, .026] : [.15, .11, .088, .09, .06], o.legs, o.feet));
    if (G) R.push(rod(at(hip, ft, -.055), at(hip, ft, -.05), .185, .185, o.body), rod(hip, waist, .17, .125, o.body), rod(waist, chest, .125, .155, o.body), rod(at(chest, fc, .10), at(chest, fc, .115), .105, .10, o.body), rod(chest, top, .15, .085, o.arms, .05));
    else R.push(rod(hip, waist, .175, .175, o.belly), rod(waist, chest, .18, .225, o.body), rod(chest, top, .21, .13, o.body));
    R.push(rod(top, head, .066, .06, o.arms), rod(head, at(head, f, .035), .15, .135, o.arms), rod(at(head, f, .12), at(at(head, f, .18), hd, -.03), .035, .02, o.arms, .04), rod(at(at(head, f, .06), hd, -.10), at(at(head, f, .10), hd, -.115), .06, .045, o.arms, .04));
    const A = [s.a1, s.a2].map((q, i) => limb(at(chest, l - b, .10), l - b + q[0], .46, l - b + q[0] + q[1], .44, l - b + q[0] + q[1] + (q[2] || 0), .14, G ? [.062, .048, .036, .04, .02] : [.085, .07, .055, .06, .05], o.sleeve ?? o.arms, o.arms));
    if (o.cap) R.push(rod(at(at(head, f, -.045), hd, .035), at(at(head, f, -.02), hd, .055), .155, .15, o.cap, .02));
    put(pen, R, w, o.cell || .05, .06, s.hide);
    const across = (p, a, r0, r1, bow, c, bo) => pen(curve([at(p, a, r0), at(at(p, a, (r0 + r1) / 2), a - PI / 2, bow), at(p, a, r1)], 8), c, w * .9, false, bo || 1);
    if (G) { across(at(hip, l + PI, .10), ft + .35, -.20, .17, -.05, o.body); across(at(chest, l - b, .13), fc, -.11, .13, -.06, o.body); pen(curve([at(at(waist, ft, .085), l, -.30), at(at(waist, ft, .055), l, .0), at(at(chest, fc, .15), l, .02)], 8), o.body, w * .8, false, .9); pen(curve([at(at(hip, ft, -.12), l, -.04), at(at(waist, ft, -.05), l, 0), at(at(chest, fc, -.07), l, .06)], 8), o.body, w * .8, false, .9); across(at(head, hd, .02), hd + .5, -.13, .17, -.03, o.cap, .9); }
    // face: lips, an eye
    pen([...at(at(head, f, .10), hd, -.075), ...at(at(head, f, .145), hd, -.068)], C.red, w * .7, false, 1); if (s.wink) pen([...at(at(head, f, .06), hd, .03), ...at(at(head, f, .115), hd, .025)], o.arms, w * .6, false, 1); else pen(ring(...at(at(head, f, .09), hd, .03), .016, 6), C.white, w * .6, true, 1);
    return { head, hd, A, L, hip, waist, chest, top };
  }
  const LADY = { girl: 1, w: .034, body: C.red, belly: C.red, arms: C.skin, legs: C.skin, feet: C.skin, cap: C.yellow }, BOY = { w: .036, body: C.red, belly: C.blue, arms: C.skin, sleeve: C.red, legs: C.blue, feet: C.orange, cap: 0 };
  const POSE = {
    stand: { lean: .02, arch: .10, nod: -.02, a1: [1.12, -.06], a2: [1.02, -.02], l1: [.03, .02, 1.5], l2: [-.05, .03, 1.5] },
    ready: { lean: .06, arch: .12, nod: -.1, a1: [.08, -.05], a2: [-.12, .05], l1: [.02, .02, .7], l2: [-.04, .04, .7] },
    crouch: { lean: .42, arch: -.25, nod: -.35, a1: [3.5, -.1], a2: [3.75, -.1], l1: [1.0, 1.25, 1.3], l2: [.9, 1.2, 1.3] },
    swan: { lean: 1.36, arch: .50, nod: -.30, a1: [.50, -.10, -.1], a2: [-1.38, .10, .15], l1: [-.16, .04, .05], l2: [-.30, .10, .05] },
    pike: { lean: 2.55, arch: -.45, nod: .1, a1: [.10, .0], a2: [.0, .0], l1: [1.0, .02, .05], l2: [.92, .03, .05] },
    entry: { lean: 3.02, arch: .05, nod: .0, a1: [.05, .02], a2: [-.04, .0], l1: [.02, .02, .02], l2: [-.05, .04, .02] },
    glide: { lean: 1.62, arch: .16, nod: -.32, a1: [.06, .0], a2: [-.05, .02], l1: [.05, .05, .02], l2: [-.10, .10, .02] },
    pull: { lean: 1.54, arch: .10, nod: -.42, a1: [1.5, .5], a2: [1.9, .35], l1: [.42, .95, .1], l2: [.30, .85, .1] },
    kick: { lean: 1.60, arch: .20, nod: -.40, a1: [2.95, -.1], a2: [3.1, -.05], l1: [-.12, .06, .02], l2: [-.28, .12, .02] },
    climb1: { lean: .22, arch: .06, nod: -.25, a1: [.35, -.3], a2: [1.3, -.8], l1: [1.35, 1.7, 1.2], l2: [.1, .3, 1.0] }, climb2: { lean: .22, arch: .06, nod: -.25, a1: [1.3, -.8], a2: [.35, -.3], l1: [.1, .3, 1.0], l2: [1.35, 1.7, 1.2] },
    sit: { lean: -.12, arch: .05, nod: .05, a1: [1.75, -.5], a2: [2.9, -.5], l1: [1.45, 1.35, .9], l2: [1.2, 1.25, .9] },
    hero: { lean: .03, arch: .1, nod: .05, a1: [.30, .12], a2: [3.55, -.95], l1: [.22, .18, 1.5], l2: [-.28, .10, 1.5] },
    ride: { lean: -.18, arch: .12, nod: .10, a1: [-.35, .35], a2: [2.0, -.55], l1: [1.35, 1.55, 1.1], l2: [1.15, 1.4, 1.1] },
    fling: { lean: -1.1, arch: .5, nod: -.2, a1: [.5, .3], a2: [-.9, -.4], l1: [.9, .9, .4], l2: [-.3, .7, .3] },
    pulled: { lean: 1.05, arch: .1, nod: -.5, a1: [.12, .02], a2: [.05, .0], l1: [-.25, .35, .4], l2: [-.55, .6, .4] }
  };
  const mixA = (a, b, t) => a.map((v, i) => mix(v, b[i] ?? .35, t)), blend = (a, b, t) => t <= 0 ? a : t >= 1 ? b : { lean: mix(a.lean, b.lean, t), arch: mix(a.arch, b.arch, t), nod: mix(a.nod, b.nod, t), a1: mixA(three(a.a1, 0), three(b.a1, 0), t), a2: mixA(three(a.a2, 0), three(b.a2, 0), t), l1: mixA(three(a.l1, .35), three(b.l1, .35), t), l2: mixA(three(a.l2, .35), three(b.l2, .35), t) }, three = (q, d) => [q[0], q[1], q[2] ?? d];
  // poses in a row, each with its time
  const poses = (K, t) => { let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; return blend(POSE[K[i][1]], POSE[K[i + 1][1]], ss(K[i][0], K[i + 1][0], t)); };

  function lady(pen, s) { return person(pen, s, LADY); }
  function cowboy(pen, s) {
    // the hat goes over the head, so the head's own tube stops under it
    const l = s.lean, b = s.arch, chest = at(at([0, 0], l, .36), l - b, .34), top = at(chest, l - b * 1.5, .2), hd = l - b * 1.5 + (s.nod || 0), head = at(top, hd, .3), f = hd + PI / 2, hp = s.hat ? s.hat.p : at(head, hd, .09), hh = s.hat ? s.hat.a : hd - .06, hf = hh + PI / 2;
    const H = [rod(at(at(hp, hf, -.36), hh, .05), at(at(hp, hf, -.12), hh, -.015), .032, .04, C.orange), rod(at(at(hp, hf, -.12), hh, -.015), at(at(hp, hf, .16), hh, -.015), .04, .04, C.orange), rod(at(at(hp, hf, .16), hh, -.015), at(at(hp, hf, .40), hh, .045), .04, .03, C.orange), rod(at(at(hp, hf, -.10), hh, .06), at(at(hp, hf, -.07), hh, .22), .10, .085, C.orange), rod(at(at(hp, hf, .10), hh, .06), at(at(hp, hf, .08), hh, .22), .10, .085, C.orange)];
    s.hide = s.hat ? null : (x, y) => inside(H, x, y) < .0; const j = person(pen, s, BOY); put(pen, H, .036, .045, .05); pen(curve([at(at(hp, hf, -.165), hh, .075), at(at(hp, hf, 0), hh, .05), at(at(hp, hf, .185), hh, .075)], 6), C.red, .03, false, 1);
    pen(curve([at(at(top, f, -.09), hd, .05), at(at(top, f, .06), hd, -.02), at(at(top, f, .15), hd, .05), at(at(top, f, .10), hd, -.13), at(at(top, f, .06), hd, -.02)], 12), C.yellow, .03, false, 1);
    pen(curve([at(j.waist, l + PI / 2, -.16), at(at(j.waist, l + PI / 2, 0), l, -.03), at(j.waist, l + PI / 2, .16)], 6), C.yellow, .032, false, 1); return j;
  }

  /* ---- a flamingo. s: walk (phase), dip (0 looks out, 1 looks down), wing (0 folded, 1 up), leg (1 = one leg drawn up) */
  function flamingo(pen, s) {
    const w = .036, P = C.pink, d = s.dip || 0, g = s.wing || 0, q = s.bob || 0, bx = 0, by = 1.55 + q, sw = s.sway || 0;
    const N0 = [bx + .42, by + .12], K = [N0, [bx + .78, by + .30], [bx + .72 + .10 * d, by + .72 - .25 * d], [bx + .42 + .45 * d + sw * .5, by + 1.02 - .55 * d], [bx + .40 + .72 * d + sw, by + 1.36 - .95 * d], [bx + .60 + .66 * d + sw, by + 1.52 - 1.18 * d], [bx + .80 + .5 * d + sw, by + 1.44 - 1.32 * d]], c = curve(K, 13), R = [];
    R.push(rod([bx - .62, by + .02], [bx - .1, by + .10], .05, .30, P), rod([bx - .1, by + .10], [bx + .32, by + .08], .30, .22, P)); for (let i = 0; i < 13; i++) R.push(rod([c[i * 2], c[i * 2 + 1]], [c[i * 2 + 2], c[i * 2 + 3]], mix(.15, .062, min(1, i / 6)), mix(.15, .062, min(1, (i + 1) / 6)), P, .03));
    const h = [c[24], c[25]], a = -.25 - 1.0 * d, e = [h[0] + .02, h[1]], bk = (x, y) => [e[0] + x * cos(a) - y * sin(a), e[1] + x * sin(a) + y * cos(a)]; R.push(rod(e, bk(.06, 0), .115, .10, P, .04)); put(pen, R, w, .05, .08);
    pen(curve([bk(.15, .06), bk(.34, .03), bk(.42, -.10), bk(.36, -.25)], 9), C.white, w, false, 1); pen(curve([bk(.14, -.07), bk(.25, -.10), bk(.30, -.17), bk(.355, -.25)], 7), C.white, w, false, 1); pen(ring(...bk(.045, .03), .022, 7), C.yellow, w * .7, true, 1);
    // wing: three long feathers, up when it hops
    for (let i = 0; i < 4; i++) { const r = .16 + g * (1.35 + .13 * i), o = [bx + .20 - .05 * i, by + .22 - .02 * i], L = .62 - .06 * i + g * .35, A = PI - r; pen(curve([o, [o[0] + cos(A) * L * .55 - .02, o[1] + sin(A) * L * .55 + .10 - .07 * i * (1 - g)], [o[0] + cos(A + .12) * L - .03 * i * g, o[1] + sin(A + .12) * L - .13 * (1 - g) - .075 * i * (1 - g)]], 9), i % 2 ? C.pink : C.red, w * .9, false, 1); }
    // legs: one tube each
    const leg = (x, ph, up) => { const f = sin(ph) * .32 * (s.step || 0), lf = max(0, cos(ph)) * .30 * (s.step || 0) + up * .72, k = [x + f * .5 + up * .30, by - .78 + lf * .45 + (s.fly || 0) * .1], t = [x + f - (s.fly || 0) * .5 - up * .05, by - 1.52 + lf + (s.fly || 0) * .35]; pen(curve([[x, by - .16], [(x + k[0]) / 2, (by - .16 + k[1]) / 2], k, [(k[0] + t[0]) / 2 - .01, (k[1] + t[1]) / 2], t], 12), C.pink, w, false, 1); pen([t[0], t[1], t[0] + .22, t[1] + .0], C.pink, w, false, 1); };
    leg(bx + .02, s.walk || 0, 0); leg(bx - .12, (s.walk || 0) + PI, s.leg ?? 0);
  }

  /* ---- a sausage dog in his bun. s: t (paddling), wag, run, ear, look */
  function dog(pen, s) {
    const w = .036, r = s.run || 0, t = s.t || 0, b = (s.bend || 0), y = x => b * x * x * .25, R = [], hx = 1.22, hy = .34 + (s.nod || 0) * .12;
    const B = [rod([-1.0, -.17 + y(1)], [0, -.22], .25, .27, C.orange), rod([0, -.22], [1.0, -.17 + y(1)], .27, .25, C.orange)], U = [rod([-.98, .22 + y(1)], [0, .25], .22, .26, C.orange), rod([0, .25], [.92, .20 + y(1)], .26, .22, C.orange)];
    R.push(rod([-1.18, .06 + y(1.2)], [0, .04], .19, .20, C.red), rod([0, .04], [1.1, .08 + y(1.1)], .20, .21, C.red), rod([1.08, .10 + y(1)], [hx + .08, hy], .19, .17, C.red), rod([hx + .08, hy], [hx + .16, hy + .02], .185, .17, C.red), rod([hx + .22, hy - .02], [hx + .60, hy - .07], .105, .062, C.red, .09));
    const D = R.slice(), hideU = (x, z) => inside(D, x, z) < .01 || inside(B, x, z) < .01, hideD = (x, z) => inside(B, x, z) < -.005;
    put(pen, B, .042, .06, .1); put(pen, U, .042, .06, .1, hideU); put(pen, D, w, .05, .1, hideD);
    // mustard, all along his back
    const m = []; for (let i = 0; i <= 30; i++) { const x = -1.02 + i / 30 * 1.98; m.push(x, .13 + y(abs(x)) + sin(i * 1.12) * .062); } pen(m, C.yellow, .038, false, 1);
    const E = s.ear || 0; pen(curve([[hx + .06, hy + .13], [hx - .10 - E * .20, hy + .04 + E * .16], [hx - .12 - E * .34, hy - .22 + E * .36], [hx + .02 - E * .22, hy - .27 + E * .30], [hx + .10 - E * .05, hy - .05]], 14), C.red, w, false, 1);
    pen(ring(hx + .20, hy + .075, .024, 7), C.white, w * .8, true, 1); pen(ring(hx + .665, hy - .035, .035, 8), C.white, w, true, 1); if (s.tongue) pen(curve([[hx + .42, hy - .15], [hx + .40, hy - .25], [hx + .48, hy - .30], [hx + .50, hy - .16]], 8), C.pink, w * .8, false, 1);
    const wg = s.wag || 0; pen(curve([[-1.34, .10 + y(1.2)], [-1.55, .26 + y(1.2) + wg * .06], [-1.66 + abs(wg) * .05, .52 + wg * .16 + y(1.2)]], 8), C.red, w, false, 1);
    for (const [x, p] of [[-.92, 0], [-.70, PI], [.72, PI * .5], [.94, PI * 1.5]]) { const a = sin(t + p) * .55 * r + .02, k = [x + sin(a) * .20, -.40 + y(abs(x)) - cos(a) * .16], f = [k[0] + sin(a - .3 * r) * .16, k[1] - .15 + max(0, cos(t + p)) * .10 * r]; pen([x, -.38 + y(abs(x)), ...k, ...f, f[0] + .11, f[1]], C.red, w, false, 1); }
  }

  /* ---- a shark, six metres. s: swim (phase), bend (curve of the whole body), jaw 0..1 */
  function shark(pen, s) {
    const w = .05, ph = s.swim || 0, B = s.bend || 0, J = s.jaw || 0, P = [], A = []; let p = [1.7, .1], a = B * .55 + .02; const amp = s.amp ?? .12;
    for (let i = 0; i <= 12; i++) { P.push(p); A.push(a); a += -B * .115 * 1.0 + 0; const b = a + amp * sin(ph - i * .55) * (i / 12) * 1.6; p = [p[0] - cos(b) * .42, p[1] - sin(b) * .42]; A[i] = b; }
    const rr = [.52, .60, .64, .66, .65, .62, .56, .48, .39, .30, .22, .15, .10], R = [], side = (i, u, v) => { const c = cos(A[i]), n = sin(A[i]); return [P[i][0] + u * c - v * n, P[i][1] + u * n + v * c]; }; for (let i = 0; i < 12; i++) R.push(rod(P[i], P[i + 1], rr[i] * .92, rr[i + 1] * .92, i < 0 ? C.cyan : C.cyan, .1));
    const H = side(0, .1, .05), up = A[0] + J * .34, dn = A[0] - J * .62, u = (l, v, q = up) => [H[0] + l * cos(q) - v * sin(q), H[1] + l * sin(q) + v * cos(q)];
    R.push(rod(u(0, .14), u(1.0, .10), .42, .22, C.cyan, .12), rod(u(1.0, .10), u(1.42, .07), .22, .07, C.cyan, .1), rod(u(-.1, -.26, dn), u(.82, -.24, dn), .25, .085, C.cyan, .04));
    R.push(rod(side(4, .15, .5), side(5, -.45, 1.42), .24, .035, C.cyan, .16), rod(side(4, -.2, .5), side(5, -.45, 1.42), .2, .03, C.cyan, .1), rod(P[12], side(12, -.62, .92), .13, .03, C.cyan, .1), rod(P[12], side(12, -.42, -.66), .12, .03, C.cyan, .1), rod(side(9, 0, -.2), side(10, -.05, -.46), .10, .03, C.cyan, .1), rod(side(9, 0, .2), side(10, -.05, .42), .08, .03, C.cyan, .1)); put(pen, R, w, .085, .1);
    // the fin on this side, belly line, gills
    pen(curve([side(3, .15, -.12), side(3, -.10, -.62), side(4, -.30, -1.22), side(4, -.25, -.72), side(4, -.02, -.20)], 16), C.blue, w, false, 1); const bl = []; for (let i = 1; i < 12; i++) bl.push(side(i, 0, -rr[i] * .38)); pen(curve(bl, 26), C.blue, w * .8, false, .9); for (let i = 0; i < 3; i++) pen(curve([side(2, .1 - i * .19, .30), side(2, .0 - i * .19, .05), side(2, .1 - i * .19, -.17)], 6), C.blue, w * .8, false, 1);
    // teeth, eye, frown
    if (J > .03) { const z = [], y = []; for (let i = 0; i <= 14; i++) { z.push(...u(1.30 - i * .078, (i % 2 ? -.33 : -.15) + (i / 14) * -.05)); y.push(...u(.88 - i * .055, (i % 2 ? -.035 : -.185), dn)); } const g = min(1, J * 4); pen(z, C.white, w * .7, false, g); pen(y, C.white, w * .7, false, g); pen(curve([u(.30, -.24), u(.12, -.30, (up + dn) / 2), u(.24, -.12, dn)], 6), C.red, w * .8, false, g); }
    else { pen(curve([u(1.22, -.10), u(.8, -.15), u(.35, -.13), u(.18, -.02)], 10), C.white, w * .8, false, 1); }
    pen(ring(...u(.62, .15), .055, 9), C.white, w * .8, true, 1); pen([...u(.44, .30), ...u(.76, .21)], C.blue, w * .8, false, 1);
    return { back: side(3, -.05, .60), ang: A[3], P, A, nose: u(1.45, .07) };
  }
  return { C, RGB, sin, cos, mix, clamp, ss, lady, cowboy, flamingo, dog, shark, POSE, blend, poses, curve, ring, outline, rod, inside, at };
})();
if (typeof module !== 'undefined') module.exports = Tubes;
