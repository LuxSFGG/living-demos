/* pose.js - the ballet mistress. A dancer is a skeleton of 21 tapered pieces, about one unit tall on her toes.
   A pose is a flat list of numbers, so any two poses can melt into each other. x = her left, y = up, z = where she faces. */
(() => {
  'use strict';
  const K = { hip: 0, yaw: 3, tx: 4, tz: 5, sp: 6, sr: 7, hp: 8, hy: 9, tR: 10, kR: 13, tL: 16, kL: 19, aR: 22, eR: 25, aL: 28, eL: 31, pin: 34, fl: 35, N: 36 };
  const base = { hip: [0, .562, 0], yaw: [0], tx: [0], tz: [0], sp: [0], sr: [0], hp: [0], hy: [0], tR: [0, -.562, 0], kR: [-.75, .1, .65], tL: [.012, -.560, .016], kL: [.75, .1, .65], aR: [-.20, -.20, .13], eR: [-.8, .1, -.6], aL: [.20, -.20, .13], eL: [.8, .1, -.6], pin: [0], fl: [0] };
  const mk = o => { const a = new Float32Array(K.N); for (const k in base) a.set(o[k] === undefined ? base[k] : typeof o[k] === 'number' ? [o[k]] : o[k], K[k]); return a; };
  // arms: first (a circle before her), second (open wide), fifth (a circle overhead)
  const first = { aR: [-.055, -.175, .20], eR: [-1, .1, -.1], aL: [.055, -.175, .20], eL: [1, .1, -.1] }, second = { aR: [-.325, -.03, .075], eR: [0, -.35, -1], aL: [.325, -.03, .075], eL: [0, -.35, -1] },
    fifth = { aR: [-.04, .285, .075], eR: [-1, 0, .15], aL: [.04, .285, .075], eL: [1, 0, .15] };
  const POSE = {
    up: mk({ ...fifth, hp: -.12 }), stand: mk({}), open: mk({ ...second, hp: -.05 }), round: mk(first),
    passe: mk({ ...first, tL: [.035, -.27, .035], kL: [1, .12, .25] }), passeUp: mk({ ...fifth, tL: [.035, -.27, .035], kL: [1, .12, .25], hp: -.08 }),
    side: mk({ ...second, tL: [.50, .10, .12], kL: [0, 1, .3], sr: -.10, hp: -.05 }), sideUp: mk({ ...fifth, tL: [.36, .39, .08], kL: [0, 1, .5], sr: -.20, hp: -.1 }),
    arab: mk({ hip: [0, .55, .035], sp: .20, tR: [0, -.55, -.035], tL: [.03, .15, -.52], kL: [.7, .7, 0], aR: [-.07, .125, .325], eR: [-1, -.4, 0], aL: [.315, .02, -.09], eL: [0, -.5, -1], hp: -.22 }),
    attitude: mk({ hip: [0, .55, .03], sp: .06, tR: [0, -.55, -.03], tL: [-.03, .10, -.34], kL: [1, .15, -.35], aR: [-.32, -.01, .07], eR: [0, -.35, -1], aL: [.03, .29, .07], eL: [1, 0, .2], hp: -.18, sr: -.08 }),
    jete: mk({ hip: [0, .60, 0], sp: .02, tR: [-.01, .05, -.55], kR: [-.6, .8, 0], tL: [.01, .10, .54], kL: [.3, 1, 0], aR: [-.18, .17, .27], eR: [-1, -.4, 0], aL: [.33, .06, -.05], eL: [0, -.4, -1], hp: -.2 }),
    crouch: mk({ hip: [0, .30, -.03], sp: .55, tR: [-.02, -.30, .03], tL: [.03, -.30, .06], aR: [-.10, -.22, .12], aL: [.10, -.22, .12], hp: .45 }),
    bow: mk({ hip: [0, .47, -.04], sp: .72, tR: [0, -.47, .04], tL: [.05, -.40, -.36], kL: [.6, 0, 1], aR: [-.29, .02, -.07], eR: [0, .4, -1], aL: [.29, .02, -.07], eL: [0, .4, -1], hp: .5 }),
    cross: mk({ hip: [.03, .53, 0], sr: -.09, tR: [-.05, -.53, 0], tL: [.13, -.525, .10], kL: [1, .2, .7], aR: [-.088, -.205, .035], eR: [-1, -.1, -.15], aL: [.088, -.205, .035], eL: [1, -.1, -.15], hp: .10 }),
    stamp: mk({ hip: [.03, .54, 0], sr: -.09, tR: [-.05, -.54, 0], tL: [.13, -.40, .17], kL: [.9, .2, .9], aR: [-.088, -.205, .035], eR: [-1, -.1, -.15], aL: [.088, -.205, .035], eL: [1, -.1, -.15], hp: .02 }),
    grab: mk({ hip: [0, .27, -.13], sp: 1.0, tR: [-.03, -.26, .12], tL: [.04, -.26, .14], aR: [-.02, -.24, .12], aL: [.02, -.24, .12], hp: .2 }),
    cling: mk({ aR: [-.02, .315, .02], eR: [-1, 0, 0], aL: [.02, .315, .02], eL: [1, 0, 0], tR: [-.03, -.54, -.02], kR: [-.4, 0, 1], tL: [.05, -.54, 0], kL: [.4, 0, 1], pin: 1, hp: -.35 }),
    drift: mk({ ...fifth, tL: [.05, -.44, -.16], kL: [.6, 0, 1], sp: -.10, hp: -.30 })
  };
  const mix = (a, b, k) => a + (b - a) * k, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const blend = (o, a, b, k) => { for (let i = 0; i < K.N; i++) o[i] = a[i] + (b[i] - a[i]) * k; return o; };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]) || 1e-6, nrm = a => { const l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; };
  function ik(A, T, l1, l2, pole) {                    // two bones: where is the knee, where does the end really get to
    let d = sub(T, A), L = len(d); const M = (l1 + l2) * .9985, D = nrm(d); if (L > M) L = M; if (L < Math.abs(l1 - l2) + .01) L = Math.abs(l1 - l2) + .01;
    const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let p = add(pole, D, -dot(pole, D)); p = nrm(p);
    return [add(add(A, D, x), p, h), add(A, D, L), p];
  }
  /* out: J = 21 pieces [group, a, ra, b, rb]; F = frame of the skirt */
  function build(P) {
    const v = k => [P[k], P[k + 1], P[k + 2]], hip = v(K.hip), sp = P[K.sp], sr = P[K.sr];
    const rot = (p, a, r) => { let [x, y, z] = p; const ca = Math.cos(a), sa = Math.sin(a), y1 = y * ca - z * sa, z1 = y * sa + z * ca, cr = Math.cos(r), s2 = Math.sin(r); return [x * cr - y1 * s2, x * s2 + y1 * cr, z1]; };
    const pel = p => add(hip, rot(p, sp * .45, sr * .3)), waist = pel([0, .105, -.004]), ch = p => add(waist, rot(p, sp, sr)), rib = ch([0, .095, .006]), nb = ch([0, .165, -.004]), sc = ch([0, .152, -.002]);
    const hR = rot([0, .055, .006], sp * .55 + P[K.hp] * .6, sr * .6), nt = add(nb, hR), hrot = p => { const y = P[K.hy], c = Math.cos(y), s = Math.sin(y); return rot([p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s], sp * .4 + P[K.hp], sr * .5); };
    const head = add(nt, hrot([0, .046, .004])), chin = add(nt, hrot([0, .016, .024])), bun = add(nt, hrot([0, .083, -.037])), J = [];
    const sR = ch([-.076, .146, 0]), sL = ch([.076, .146, 0]), hj = [pel([-.040, -.004, 0]), pel([.040, -.004, 0])];
    J.push([0, pel([0, .0, 0]), .051, waist, .0315], [0, waist, .0315, rib, .043], [0, rib, .043, nb, .024], [0, sR, .0205, sL, .0205], [0, nb, .0185, nt, .0165], [0, head, .039, chin, .021], [0, add(head, sub(bun, head), .45), .028, bun, .0215]);
    [[K.tR, K.kR], [K.tL, K.kL]].forEach(([t, k], i) => {
      const [kn, toe, p] = ik(hj[i], add(hip, v(t)), .245, .3168, v(k)), l = q => add(kn, sub(toe, kn), q), calf = add(l(.30), p, -.012), ank = add(l(.745), p, .003);
      J.push([1 + i, hj[i], .047, kn, .0265], [1 + i, kn, .0265, calf, .0305], [1 + i, calf, .0305, ank, .0145], [1 + i, ank, .0145, toe, .0075]);
    });
    [[K.aR, K.eR, sR, 3], [K.aL, K.eL, sL, 4]].forEach(([t, k, S, g]) => {
      const [el, ha] = ik(S, ch(add([0, .146, 0], v(t))), .150, .185, rot(v(k), sp, sr)), wr = add(el, sub(ha, el), .70); J.push([g, S, .0195, el, .0145], [g, el, .0145, wr, .0095], [g, wr, .0105, ha, .0045]);
    });
    // turn her, tip her over, and if she clings: hands to the wick
    const y = P[K.yaw], cy = Math.cos(y), sy = Math.sin(y), an = Math.hypot(P[K.tx], P[K.tz]), ax = an > 1e-4 ? [P[K.tz] / an, 0, -P[K.tx] / an] : [1, 0, 0], ca = Math.cos(an), sa = Math.sin(an);
    const W = p => { const q = [p[0] * cy + p[2] * sy, p[1], p[2] * cy - p[0] * sy]; if (an < 1e-4) return q; const d = dot(ax, q) * (1 - ca), c = [ax[1] * q[2] - ax[2] * q[1], ax[2] * q[0] - ax[0] * q[2], ax[0] * q[1] - ax[1] * q[0]]; return [q[0] * ca + c[0] * sa + ax[0] * d, q[1] * ca + c[1] * sa + ax[1] * d, q[2] * ca + c[2] * sa + ax[2] * d]; };
    for (const j of J) { j[1] = W(j[1]); j[3] = W(j[3]); }
    let off = [0, 0, 0]; if (P[K.pin] > .001) { const m = [0, 1, 2].map(i => -(J[17][3][i] + J[20][3][i]) / 2 * P[K.pin]); off = m; for (const j of J) { j[1] = add(j[1], m); j[3] = add(j[3], m); } }
    const F = { c: add(W(pel([0, .035, 0])), off), U: W(rot([1, 0, 0], sp * .45, sr * .3)), V: W(rot([0, 0, 1], sp * .45, sr * .3)), N: W(rot([0, 1, 0], sp * .45, sr * .3)) };
    return { J, F, chest: rib && add(W(rib), off) };
  }
  window.Ballet = { K, POSE, mk, blend, build, mix, cl, ss, add, sub, dot, len, nrm };
})();
