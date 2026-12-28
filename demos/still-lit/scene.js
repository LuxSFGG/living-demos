/* Still Lit - a paper boat you take from sunset to storm and back.
   world units: origin on the horizon in the middle of the screen, x right, y down. w = the weather, 0 sun .. 1 storm. */
(() => {
  'use strict';
  const canvas = document.getElementById('stage'), hint = document.getElementById('hint'), $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { Batch, Stage, ears, curve } = Paper;
  let stage = null; try { stage = Stage(canvas); } catch (e) { console.error(e); }
  if (!stage) { canvas.hidden = true; hint.hidden = true; document.body.classList.add('still'); $('sound').hidden = true; return; }

  /* ---- little helpers ---- */
  let sd = 11; const R = (a = 0, b = 1) => a + (b - a) * ((sd = (sd * 48271) % 2147483647) / 2147483647);
  const { sin, cos, PI, abs, min, max, hypot, floor, exp } = Math, TAU = PI * 2;
  const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const mixc = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  // colours at four moments: afternoon sun, sun on the water, just after, storm
  const KEY = [0, .36, .58, 1], pal = (P, w) => { let i = 0; while (i < 2 && w > KEY[i + 1]) i++; return mixc(P[i], P[i + 1], ss(KEY[i], KEY[i + 1], w)); };
  const C = {
    light: [[255, 222, 140], [255, 158, 72], [126, 104, 136], [206, 214, 186]],
    sky: [[[250, 178, 96], [242, 100, 48], [96, 70, 112], [150, 168, 164]], [[240, 132, 84], [200, 58, 50], [74, 56, 100], [104, 126, 136]], [[212, 92, 92], [138, 36, 66], [54, 46, 88], [74, 90, 112]],
      [[146, 68, 108], [84, 28, 74], [40, 38, 76], [52, 62, 90]], [[84, 54, 112], [48, 24, 68], [28, 31, 64], [36, 42, 70]], [[30, 36, 78], [20, 18, 50], [16, 20, 48], [24, 28, 54]]],
    sea: [[[120, 96, 150], [104, 50, 92], [50, 46, 86], [58, 70, 92]], [[82, 106, 160], [70, 52, 108], [40, 48, 88], [40, 66, 84]], [[52, 132, 164], [44, 72, 116], [28, 60, 92], [30, 84, 96]], [[34, 104, 146], [28, 62, 104], [20, 54, 84], [26, 76, 90]],
      [[24, 122, 140], [18, 80, 104], [14, 64, 82], [22, 98, 108]], [[20, 86, 118], [14, 56, 88], [12, 44, 70], [18, 72, 92]], [[22, 52, 92], [14, 32, 66], [10, 26, 52], [18, 40, 64]]],
    deep: [[[90, 80, 140], [70, 34, 78], [34, 32, 66], [42, 54, 78]], [[60, 80, 140], [46, 36, 84], [26, 32, 66], [28, 48, 68]], [[38, 92, 134], [26, 46, 84], [16, 36, 62], [14, 46, 62]], [[26, 72, 120], [16, 38, 74], [10, 30, 54], [12, 42, 58]],
      [[18, 82, 112], [10, 46, 72], [8, 34, 52], [12, 56, 74]], [[16, 58, 92], [8, 32, 60], [6, 24, 44], [10, 40, 60]], [[18, 34, 70], [8, 18, 44], [6, 14, 34], [10, 22, 44]]],
    cream: [[248, 236, 208], [255, 206, 158], [168, 168, 186], [230, 232, 218]], foam: [[120, 204, 200], [120, 124, 158], [74, 108, 136], [116, 166, 164]], foam2: [[56, 150, 168], [62, 78, 124], [38, 78, 104], [56, 122, 130]],
    fair: [[[226, 140, 136], [150, 52, 78], [58, 46, 84], [58, 64, 94]], [[236, 158, 132], [176, 66, 74], [64, 50, 88], [70, 78, 108]], [[150, 92, 134], [84, 34, 82], [44, 40, 78], [44, 50, 80]], [[120, 80, 130], [64, 28, 76], [38, 36, 74], [38, 42, 72]]],
    bank: [[[84, 92, 124], [84, 60, 96], [66, 66, 100], [74, 84, 114]], [[60, 66, 100], [58, 42, 80], [46, 48, 82], [54, 62, 92]], [[44, 48, 84], [40, 28, 64], [32, 34, 66], [40, 46, 76]]]
  };
  const PAPER = [250, 240, 214], SHADE = [222, 204, 176], RED = [216, 52, 44], RED2 = [236, 76, 58], WOOD = [92, 58, 52], GOLD = [255, 206, 110];

  /* ---- the view ---- */
  let cssW = 1, cssH = 1, vw = 720, vh = 1560, hor = 860, x0 = 0, tall = true, depth = 1; const K = { sun: [0, 0], r: 92 };
  function layout(w, h) {
    cssW = w; cssH = h; const a = w / h; vh = h < 520 ? 800 : max(940, 720 / a); vw = vh * a; tall = a < .85; hor = vh * (tall ? .545 : .57); x0 = -vw / 2; depth = (vh - hor) / 508;
    K.sun = tall ? [26, -min(320, hor * .36)] : [vw * .075, -hor * .46]; K.r = tall ? 92 : 84; K.home = tall ? -4 : -vw * .085; K.bs = tall ? 1 : 1.04;
    seas();
  }

  /* ---- sky: windows cut one inside another ---- */
  const NR = 6, NT = 200, ring = [7, 8, 9, 8, 9, 9].map((k, i) => ({ k, ph: [R(0, 6), R(0, 6), R(0, 6)], rough: Float32Array.from({ length: NT + 1 }, () => R(-1, 1)) }));
  ring.forEach(r => { r.rough[NT] = r.rough[0]; });
  const stars = Array.from({ length: 90 }, (_, i) => ({ a: R(0, TAU), d: R(1.02, 1.9), s: i % 3 ? R(1.7, 3.2) : R(5, 12), five: i % 3 === 0, p: R(0, 6) }));
  let cx = 0, cy = 0, rsc = 1; const wide = [];
  function sky(B, w, t) {
    const S = K.sun, set = [S[0], mix(S[1], K.r * 1.5, ss(0, .5, w))], gap = [-vw * (tall ? .13 : .2), -hor * .5], g = ss(.54, .9, w); cx = mix(set[0], gap[0], g); cy = mix(set[1], gap[1], g);
    const pinch = ss(.1, .5, w) * (1 - g), rx = tall ? .60 * vw : .66 * vw, ry = (hor + S[1]) * (tall ? .98 : 1.35), storm = ss(.55, .95, w);
    const inner = tall ? 186 : 158, line = [];
    B.sheet(2, .1); const L = pal(C.light, w); B.fan([x0 - 9, -hor - 9, -x0 + 9, -hor - 9, -x0 + 9, 60, x0 - 9, 60], L);
    // rays, unequal, turning slowly; they fold away as the sun goes down
    const ray = 1 - ss(.1, .46, w); if (ray > .01) { B.sheet(5, .4); const c = mixc(L, [246, 150, 66], .92); for (let i = 0; i < 30; i++) { const a = TAU * i / 30 + t * .02, r0 = K.r * 1.2, r1 = r0 + (38 + 38 * (i % 2) + 9 * sin(i * 7.3 + t * .7)) * ray * K.r / 92, q = .031; B.fan([cx + r0 * cos(a - q), cy + r0 * sin(a - q), cx + r1 * cos(a), cy + r1 * sin(a), cx + r0 * cos(a + q), cy + r0 * sin(a + q)], c); } }
    if (w < .62) { B.sheet(10, .2, .62); const P = [], n = 56; for (let i = 0; i < n; i++) P.push(S[0] + K.r * cos(TAU * i / n), set[1] + K.r * sin(TAU * i / n)); B.fan(P, mixc([250, 226, 172], [255, 190, 92], ss(.12, .4, w)), P, .95); }
    for (let i = 0; i < NR; i++) {
      const q = ring[i], f = i / (NR - 1), f2 = f ** .92, h = 13 + i * 11.5;
      const shut = 1 - .70 * ss(.40, .54, w), ax = mix(mix(inner * 1.04, rx, f2) * (1 - pinch * .34) * shut, mix(vw * (tall ? .24 : .14), rx * 1.02, f2), g), ay = mix(mix(inner, ry, f2) * (1 - pinch * (.20 + .25 * f)) * shut, mix(hor * .17, ry * .92, f2), g);
      const amp = mix(.055, .10, storm), P = [], O = [], Q = [], c = pal(C.sky[i], w);
      for (let j = 0; j <= NT; j++) {
        const a = TAU * j / NT, b = t * .05 * (i % 2 ? 1 : -1); let r = 1 + amp * (sin(q.k * a + q.ph[0] + b) * .6 + sin((q.k + 2) * a + q.ph[1] - b) * .3 + sin(2 * a + q.ph[2] + b * .6) * .35);
        const n = (q.rough[j] * 2.4 + q.rough[(j * 7) % NT] * 1.6) * storm, lip = storm * (.25 + 1.1 * abs(q.rough[(j >> 1) * 5 % NT]) + .5 * sin(j * .21 + i) ** 2), X = cx + (ax * r + n) * cos(a), Y = cy + (ay * r + n) * sin(a); P.push(X, Y); O.push(cx + 2600 * cos(a), cy + 2600 * sin(a)); if (storm > .02) Q.push(X - cos(a) * 3.4 * lip, Y - (sin(a) * 1.8 + 1.8) * lip);
        if (i === 4) line[j] = r;
      }
      // torn paper shows its pale core along the lip
      if (storm > .02) { B.sheet(h - 1.5, q.ph[0]); const cc = mixc(c, [214, 214, 204], [.6, .5, .4, .30, .24, .2][i]); B.band(Q, P, cc); }
      B.sheet(h, q.ph[1] / 6, .5); B.band(P, O, c);
      if (i === 5) wide.length = 0, wide.push(ax, ay);
    }
    // stars are holes: the light behind the backdrop shows through
    const on = 1 - ss(.72, .92, w), sc = mixc([255, 226, 150], [230, 236, 230], w); if (on > .02) for (const s of stars) {
      const X = cx + wide[0] * s.d * cos(s.a) * 1.02, Y = cy + wide[1] * s.d * sin(s.a) * 1.02; if (Y > -40 || Y < -hor - 14 || abs(X) > vw / 2 + 14) continue;
      const r = s.s * on, tw = .55 + .45 * sin(t * 1.3 + s.p); B.sheet(38, s.p / 6); const P = []; if (s.five) for (let i = 0; i < 10; i++) { const a = -PI / 2 + PI * i / 5, q = i % 2 ? r * .42 : r; P.push(X + q * cos(a), Y + q * sin(a)); } else for (let i = 0; i < 8; i++) P.push(X + r * cos(TAU * i / 8), Y + r * sin(TAU * i / 8));
      const a = B.v(X, Y, X, Y, sc[0], sc[1], sc[2], .35 + .6 * tw * (s.five ? 1 : .8)); let q0 = -1, p = -1; for (let i = 0; i < P.length; i += 2) { const v = B.v(P[i], P[i + 1], P[i], P[i + 1], sc[0], sc[1], sc[2], .35 + .6 * tw); if (p < 0) q0 = v; else B.t(a, p, v); p = v; } B.t(a, p, q0);
    }
  }

  /* ---- clouds hang on threads ---- */
  const lobes = (L, a0, a1, n) => { const P = []; for (const [a, b, r] of L) for (let i = 0; i < n; i++) { const t = mix(a0, a1, i / (n - 1)); P.push(a + r * cos(t), b + r * sin(t)); } return P; };
  const FAIR = [0, .16, -1.85, .16, ...lobes([[-1.5, 0, .30], [-1, -.18, .42], [-.35, -.42, .55], [.35, -.3, .48], [.95, -.12, .4], [1.45, .02, .26]], -2.45, -.7, 11), 1.8, .16];
  const ANV = [0, -1.6, -2.3, -6, -2.1, -.5, ...lobes([[-1.7, .05, .34], [-1.15, .24, .46], [-.45, .40, .60], [.35, .34, .54], [1, .20, .44], [1.6, .04, .32]], 2.45, .7, 11), 2.1, -.5, 2.3, -6];
  const clouds = [[-.64, .235, .19, 0, 0], [.70, .30, .165, 0, 1], [-.36, .53, .135, 0, 2], [.62, .66, .115, 0, 3], [-.05, .76, .23, 1, 0], [-.86, .80, .22, 1, 0], [.80, .74, .24, 1, 1], [.38, .87, .25, 1, 1], [-.42, .92, .26, 1, 2], [.98, .95, .25, 1, 2]].map(([x, y, s, storm, c], i) => ({ x, y, s, storm, c, i, dx: 0, vx: 0, dy: 0, vy: 0, p: R(0, 6) }));
  function cloudAt(c) { const s = c.s * (tall ? vw : min(vw * .62, 900)) * (c.storm ? .92 : tall ? .55 : .50), drop = c.storm ? ss(.42 + c.i * .02, .84 + c.i * .012, sm.w) : 1, lift = c.storm ? 0 : ss(.4, .8, sm.w); return { s, x: c.x * vw / 2 + c.dx, y: -hor * c.y + c.dy - (c.storm ? (1 - drop) * (hor * (1 - c.y) + s * 1.7) : lift * hor), a: c.vx * -.0009 + sin(sm.t * .5 + c.p) * .012 }; }
  function drawClouds(B, w, t, storm) {
    for (const c of clouds) {
      if (c.storm !== storm) continue; const q = cloudAt(c), h = storm ? 84 + c.c * 9 : 60 + (c.i % 3) * 8; if (q.y < -hor - q.s * 1.3) continue;
      const co = cos(q.a), si = sin(q.a), src = storm ? ANV : FAIR, P = [], U = [], top = -hor - 20;
      for (let i = 0; i < src.length; i += 2) { const a = src[i] * q.s, b = src[i + 1] * q.s; P.push(q.x + a * co - b * si, q.y + a * si + b * co); U.push(a + c.i * 90, b); }
      const col = pal(storm ? C.bank[c.c] : C.fair[c.c], w), lo = mul(col, storm ? .70 : .86);
      if (!storm) { B.sheet(h - 2, 0); for (const k of [-.9, .8]) { const X = q.x + k * q.s, Y = q.y - .1 * q.s; B.fan([X - .5, top, X + .5, top, X + .5, Y, X - .5, Y], mixc(col, [120, 70, 90], .4)); } }
      const lay = (dx, dy, cc, dd) => { const a = B.verts; for (let i = 0; i < P.length; i += 2) { const v = cl((src[i + 1] + (storm ? .5 : .97)) / (storm ? 1.5 : 1.13)), m = mixc(cc, dd, v); B.v(P[i] + dx, P[i + 1] + dy, U[i], U[i + 1], m[0], m[1], m[2]); } const n = P.length / 2; for (let i = 2; i < n; i++) B.t(a, a + i - 1, a + i); };
      if (storm) { B.sheet(h - 1.5, c.p / 6); const e = mixc(col, [214, 214, 204], .5); lay(1, 3, e, e); }
      B.sheet(h, c.p / 7, .4); lay(0, 0, col, lo);
    }
  }

  /* ---- the sea ---- */
  // one curling wave, as control points in four poses: a swell, a wall, the curl, the fall. u along the wave, v up.
  const HOOK = [-1.75, 0, -1.15, .14, -.62, .50, -.20, .86, .26, 1.03, .64, .92, .80, .66, .72, .46, .55, .42, .57, .58, .43, .71, .20, .65, .06, .41, .14, .17, .44, .03, .95, 0];
  const POSE = [
    [-1.75, 0, -1.30, .05, -.90, .15, -.50, .29, -.12, .38, .14, .37, .30, .30, .40, .25, .47, .215, .52, .19, .58, .16, .64, .12, .70, .09, .77, .06, .85, .03, .95, 0],
    [-1.75, 0, -1.20, .11, -.74, .38, -.36, .70, .02, .90, .26, .90, .38, .78, .40, .66, .36, .56, .33, .48, .30, .40, .28, .31, .29, .22, .35, .12, .52, .04, .95, 0],
    HOOK,
    [-1.75, 0, -1.10, .12, -.52, .40, -.04, .68, .44, .80, .84, .66, 1.02, .36, .98, .12, .84, .04, .82, .20, .68, .38, .46, .42, .30, .30, .32, .13, .54, .02, .98, 0]];
  const SK = 6, hookTri = ears(curve(HOOK, SK).concat([.95, -.7, -1.75, -.7]).map((v, i) => i % 2 ? -v : v));
  const hookPose = c => { const i = min(2, floor(c)), t = c - i, P = []; for (let j = 0; j < HOOK.length; j++) P.push(mix(POSE[i][j], POSE[i + 1][j], t)); return curve(P, SK); };
  const NC = 97, SEA = []; let giant = null;
  const base = [0, 30, 84, 146, 212, 340, 452];
  function seas() {
    const wideSea = vw > 1050, m = vw / 2, keep = SEA.length;
    // side of the picture, direction, size, seconds, phase
    const W = [[], [], [[-.50, 1, 92, 17, .52], [.62, 1, 104, 19, .46]], [[tall ? .84 : .74, -1, 150, 21, .50]], [[tall ? -.98 : -.80, 1, 190, 20, .50]], [[tall ? .66 : .56, -1, 206, 23, .47]], [[tall ? -.36 : -.44, 1, 128, 18, .54]]];
    if (wideSea) { W[2].push([.12, 1, 84, 18, .2]); W[3].push([-.86, 1, 130, 22, .3]); W[5].push([.10, -1, 130, 25, .85]); W[6].push([.86, 1, 140, 21, .1]); W[4].push([.98, -1, 170, 22, .8]); }
    for (let i = 0; i < 7; i++) {
      const o = keep ? SEA[i] : { i, h: new Float32Array(NC), v: new Float32Array(NC), y: new Float32Array(NC), ph: [R(0, 6), R(0, 6), R(0, 6)] };
      o.base = base[i] * depth; o.z = [96, 104, 113, 122, 158, 174, 190][i]; o.w = W[i].map(([x, dr, s, per, ph], j) => ({ x: x * m, dr, s: s * (tall ? 1 : 1.05), per, ph: keep && SEA[i].w[j] ? SEA[i].w[j].ph : ph, a: 0, c: 0, sheet: i, hit: 0 })); SEA[i] = o;
    }
    giant = SEA[3].w[0]; giant.big = true;
  }
  const colX = j => x0 - 60 + (vw + 120) * j / (NC - 1), at = (o, x) => { const f = cl((x - x0 + 60) / (vw + 120) * (NC - 1), 0, NC - 1.001), i = floor(f); return mix(o.y[i], o.y[i + 1], f - i); };
  function moveSea(dt, t, w) {
    const st = ss(.45, 1, w);
    for (const o of SEA) {
      const n = o.i, k = 1 + n * .16, A = mix(4 + n * 1.7, 9 + n * 3.6, st), sp = mix(.45, 1.15, st), dir = n % 2 ? -1 : 1, H = o.h, V = o.v, sub = Math.ceil(dt / .011), d = dt / sub, fade = exp(-d * 1.25);
      for (let q = 0; q < sub; q++) {                              // small fixed steps: a slow phone must not make the water explode
        for (let j = 0; j < NC; j++) { const l = H[max(0, j - 1)], r = H[min(NC - 1, j + 1)]; V[j] = (V[j] + ((l + r - 2 * H[j]) * 380 - H[j] * 5.5) * d) * fade; }
        for (let j = 0; j < NC; j++) H[j] = cl(H[j] + V[j] * d * 9, -120, 190);
      }
      for (let j = 0; j < NC; j++) { const x = colX(j), z = t * sp * dir; o.y[j] = o.base - H[j] - A * (sin(x * .0135 / k + z + o.ph[0]) * .62 + sin(x * .0062 / k - z * .7 + o.ph[1]) * 1.25 + sin(x * .031 / k + z * 1.9 + o.ph[2]) * .22) - (n < 2 ? (n ? 11 : 8) * sin(x * .052 + z * .6) : 0); }
      for (const b of o.w) {
        const per = b.per * mix(1, b.big ? .66 : .40, st), was = b.ph; b.ph = (b.ph + dt / per) % 1; const f = b.ph;
        b.a = ss(0, .30, f) * (1 - ss(.80, 1, f)); b.c = f < .30 ? ss(.04, .30, f) : f < .46 ? 1 + ss(.30, .46, f) : f < .70 ? 2 + .10 * sin((f - .46) / .24 * PI) : 2 + ss(.70, .86, f);
        if (b.big && was > f) b.rogue = sm.calls > 0 && st > .8 && !b.rogue;          // now and then one that means it
        b.S = b.s * mix(1, b.big ? (tall ? 2.35 : 2.8) * (b.rogue ? 1.34 : 1) : 1.22, st) * (tall ? mix(1, .92, st) : 1); b.X = b.x + b.dr * (f - .5) * mix(70, 190, st) + (b.big ? st * (tall ? 26 : -60) : 0); if (n > 3) { const tip = b.X + b.dr * b.S * .5, d = abs(tip - phoneAt[0]); if (b.dr > 0 && b.x < 0) b.X = min(b.X, phoneAt[0] - 70 - b.S * .86); else b.a *= ss(70, 210, d); } b.Y = at(o, b.X) + b.S * .05;
        if (was < .76 && f >= .76) crash(b, st);
      }
    }
  }
  function crash(b, st) {
    const tipX = b.X + b.dr * b.S * .85, y = b.Y - b.S * .2, n = floor(mix(3, b.big ? 26 : 12, st) * (tall ? 1 : 1.2)), o = SEA[min(6, b.sheet + (b.big ? 1 : 0))]; shove(o, tipX, mix(4, b.big ? 60 : 16, st), 70);
    for (let i = 0; i < n; i++) spray(tipX + R(-40, 40), y + R(-20, 10), b.dr * R(20, 200) * (.4 + st), -R(120, 420) * (.5 + st * .6), b.sheet + 1);
    sound.splash(cl(b.S / 400) * mix(.35, 1, st)); if (b.big) sm.kick = max(sm.kick, st * .7);
    if (b.big && st > .8 && b.a * (1 - cl(-SEA[3].h[floor(NC * .8)] / 60)) > .4) { boat.vx -= 170; boat.va -= .9; if (b.rogue && sm.lampOn && !sm.phone.talk) douse(); }
  }
  const shove = (o, x, amt, wid) => { for (let j = 0; j < NC; j++) { const d = (colX(j) - x) / wid; o.v[j] += amt * exp(-d * d); } };
  function drawSea(B, o, w) {
    const n = o.i, c = pal(C.sea[n], w), d = pal(C.deep[n], w), top = o.base - 30, bot = vh - hor + 80, span = 260 + n * 20, tint = y => cl((y - top) / span), s1 = [], s2 = []; let y0 = 1e9;
    B.sheet(o.z, n * .13 + .05, .25); const a = B.verts, yb = [bot];
    const put = (x, y) => { const m = mixc(c, d, tint(y)); return B.v(x, y, x + n * 57, y - o.base, m[0], m[1], m[2]); };
    for (let j = 0; j < NC; j++) { const x = colX(j), y = o.y[j]; put(x, y); put(x, top + span); put(x, bot); if (j) { const q = a + j * 3; B.t(q - 3, q - 2, q); B.t(q - 2, q + 1, q); B.t(q - 2, q - 1, q + 1); B.t(q - 1, q + 2, q + 1); } }
    for (const b of o.w) {
      if (b.a < .02) continue; const H = hookPose(b.c), P = [], U = [], Sx = b.S * (.62 + .38 * b.a), Sy = b.S * b.a, dr = b.dr; H.push(.95, -.7, -1.75, -.7);
      const v0 = B.verts; for (let i = 0; i < H.length; i += 2) { const x = b.X + dr * H[i] * Sx, y = foot(o, b, x, H[i + 1], Sy); H[i] = x; H[i + 1] = y; put(x, y); }
      for (let i = 0; i < hookTri.length; i += 3) B.t(v0 + hookTri[i], v0 + hookTri[i + 1], v0 + hookTri[i + 2]);
    }
    // foam: strips cut to follow the same curl
    for (const b of o.w) { const f = ss(.35, 1.5, b.c) * b.a; if (f < .03) continue; const H = hookPose(b.c), st = [[.075, .105, C.cream, 1, 8], [.235, .085, C.foam, 1, 7], [.375, .062, C.foam2, 2, 6]], s = n < 3 ? [[.10, .10, C.foam, 1, 8]] : n === 6 ? [[.09, .11, C.foam, 1, 8]] : st; s.forEach(([k, wd, cc, i0, i1], q) => { B.sheet(o.z + 3 + q, .3 + q * .2); foam(B, H, b, k, wd * f, pal(cc, w), i0 * SK, (i1 - 1) * SK); }); }
  }
  // the curl grows out of its own sheet: low points follow the water, high points follow the curl
  const foot = (o, b, x, v, Sy) => v < -.5 ? at(o, x) + b.S * .7 : mix(at(o, x), b.Y, ss(0, .42, v)) - v * Sy;
  function foam(B, H, b, k, wd, c, i0, i1) {
    const A = [], D = [], Sx = b.S * (.62 + .38 * b.a), Sy = b.S * b.a, n = i1 - i0 + 1;
    for (let i = i0; i <= i1; i++) { const u = H[2 * i], v = H[2 * i + 1], a = max(0, i - 1), z = i + 1; let nx = H[2 * z + 1] - H[2 * a + 1], ny = -(H[2 * z] - H[2 * a]); const l = hypot(nx, ny) + 1e-6; nx /= l; ny /= l; const e1 = (i - i0) / (n - 1), t = wd * min(1, e1 * 3.4) ** .8 * min(1, (1 - e1) * 2.2) ** 1.15; for (const [L, e] of [[A, k], [D, k + t]]) { const X = b.X + b.dr * (u + nx * e) * Sx; L.push(X, foot(SEA[b.sheet], b, X, max(0, v + ny * e), Sy)); } }
    B.band(A, D, c);
  }

  /* ---- spray and torn paper ---- */
  const bits = []; function spray(x, y, vx, vy, layer, c) { if (bits.length > 150) bits.shift(); bits.push({ x, y, vx, vy, layer, r: R(2.4, 8), a: R(0, 6), va: R(-9, 9), life: 0, c: c || [[240, 240, 228], [204, 216, 212], [150, 186, 188]][floor(R(0, 2.99))], n: R(.5, 1) }); }
  function moveBits(dt, wind) { for (let i = bits.length; i--;) { const b = bits[i]; b.life += dt; b.vy += 620 * dt; b.vx += (wind * -180 - b.vx) * dt * .8; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; const o = SEA[min(6, max(2, b.layer))]; if (b.y > at(o, b.x) + 14 && b.vy > 0 || b.life > 4) bits.splice(i, 1); } }
  function drawBits(B, l, w) { for (const b of bits) if (b.layer === l) { B.sheet(SEA[min(6, l)].z + 9, b.a % 1); const P = [], k = abs(cos(b.a * 1.7)) * .7 + .3; for (let i = 0; i < 6; i++) { const t = b.a + i * TAU / 6, r = b.r * (i % 2 ? b.n : 1); P.push(b.x + r * cos(t), b.y + r * sin(t) * k); } B.fan(P, w > .3 && !b.gold ? mixc(b.c, [150, 160, 180], ss(.3, .5, w) * (1 - ss(.6, .9, w)) * .6) : b.c); } }

  /* ---- the boat, folded from a page of code ---- */
  const boat = { x: 0, y: 0, vx: 0, vy: 0, a: -.12, va: 0, held: null, air: 0, wet: 0, la: 0, lv: 0, hx: 0, hy: 0, hop: 0 };
  const SAIL = [[-92, -52, 0, -214, 6, -40], [0, -214, 96, -52, 4, -40]], HULL = [[-206, -78, 0, -26, 0, 54, -118, 54], [206, -78, 0, -26, 0, 54, 118, 54], [-118, 54, 0, -26, 118, 54]];
  const inside = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > y !== P[j + 1] > y && x < (P[j] - P[i]) * (y - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) r = !r; return r; };
  // lines printed on the page before it was folded
  const code = (area, X, Y, rows, lead, tilt = 0) => { const o = [], c = [[52, 86, 140], [200, 78, 60], [70, 130, 110], [90, 80, 100], [212, 140, 50]]; for (let i = 0; i < rows; i++) { let x = X + [0, 14, 28, 28, 14][i % 5]; while (x < X + 300 && R() > .025) { const l = R(8, 34), k = c[floor(R(0, 4.99))]; let a = null, b = 0; for (let q = 0; q <= 16; q++) { const X1 = x + l * q / 16; if (inside(area, X1, Y + i * lead + (X1 - X) * tilt)) { if (a === null) a = X1; b = X1; } } if (a !== null && b - a > 3) o.push([a, Y + i * lead + (a - X) * tilt, b - a, k, tilt]); x += l + 6; } } return o; };
  const PRINT = { sail: code([-84, -54, -2, -202, 2, -44], -84, -186, 14, 10), left: code([-198, -72, -8, -25, -8, 30, -96, 48, -114, 48], -182, -62, 12, 10, .1), right: code([198, -72, 8, -25, 8, 24, 98, 48, 112, 48], 14, -46, 12, 10, -.12) };
  const HAND = curve([-44, -20, -40, -32, 0, -38, 40, -32, 44, -20, 28, -18, 20, -26, 0, -28, -20, -26, -28, -18], 5, true), handTri = ears(HAND);
  const POLE = curve([176, -70, 184, -150, 196, -198, 222, -210, 238, -192], 6);
  const place = (x, y, a, s) => { const c = cos(a) * s, d = sin(a) * s; return P => { const o = new Array(P.length); for (let i = 0; i < P.length; i += 2) { o[i] = x + P[i] * c - P[i + 1] * d; o[i + 1] = y + P[i] * d + P[i + 1] * c; } return o; }; };
  const oval = (x, y, r, n = 18) => { const P = []; for (let i = 0; i < n; i++) P.push(x + r * cos(TAU * i / n), y + r * sin(TAU * i / n)); return P; };
  const lampAt = [0, 0], phoneAt = [0, 0];
  function drawBoat(B, w, t) {
    const s = K.bs, M = place(boat.x, boat.y, boat.a, s), z = 134, wet = boat.wet, soak = c => mixc(c, [c[0] * .58, c[1] * .62, c[2] * .70], wet);
    const face = (P, c, h, tr, seed) => { B.sheet(z + h, seed, tr); const Q = M(P), a = B.verts; for (let i = 0; i < P.length; i += 2) { const m = mixc(c, soak(c), cl((P[i + 1] + 60) / 90)); B.v(Q[i], Q[i + 1], P[i], P[i + 1], m[0], m[1], m[2]); } for (let i = 2; i < P.length / 2; i++) B.t(a, a + i - 1, a + i); };
    const print = (L, h) => { B.sheet(z + h, 0, .2); for (const [x, y, l, c, k] of L) B.fan(M([x, y - 1.15, x + l, y + l * k - 1.15, x + l, y + l * k + 1.15, x, y + 1.15]), mixc(PAPER, soak(c), .74)); };
    face(SAIL[0], PAPER, 0, .75, .1); print(PRINT.sail, .3); face(SAIL[1], SHADE, 3, .55, .5);
    // lantern pole
    const tube = (P, wd, c, h) => { const A = [], D = []; for (let i = 0; i < P.length; i += 2) { const a = max(0, i - 2), b = min(P.length - 2, i + 2), l = hypot(P[b] - P[a], P[b + 1] - P[a + 1]) || 1, nx = -(P[b + 1] - P[a + 1]) / l * wd, ny = (P[b] - P[a]) / l * wd; A.push(P[i] + nx, P[i + 1] + ny); D.push(P[i] - nx, P[i + 1] - ny); } B.sheet(h, .2); B.band(A, D, c); };
    drawPhone(B, M, z, s, t, tube);
    tube(M(POLE), 2.9 * s, WOOD, z + 5);
    face(HULL[0], PAPER, 11, .10, .3); face(HULL[1], [238, 224, 194], 13, .10, .7); print(PRINT.left, 13.4); print(PRINT.right, 13.4); face(HULL[2], SHADE, 17, .05, .9);
    // lantern, swinging from the end of the pole
    const top = M([238, -192]), L = place(top[0], top[1], boat.a * .15 + boat.la, s), f = sm.lamp, fl = f * (1 + .05 * sin(t * 11) + .04 * sin(t * 17.3)); const c = L([0, 34]); lampAt[0] = c[0]; lampAt[1] = c[1];
    const dim = mix(.30, 1, cl(f));
    B.sheet(z + 24, .3, .9); B.fan(L([-15, 12, 15, 12, 20, 52, -20, 52]), mul([250, 164, 56], dim), undefined, cl(fl * .75)); B.sheet(z + 26, .5, 1); B.fan(L([-8, 20, 8, 20, 11, 45, -11, 45]), mul([255, 246, 204], mix(.34, 1, cl(f))), undefined, cl(fl));
    if (f < .3) { const e = .5 + .5 * sin(t * 4); B.sheet(z + 27); B.fan(L(oval(0, 38, 2.4 + e, 8)), [255, 120, 50], undefined, .6 + .4 * e); }
    B.sheet(z + 28, .1); B.fan(L([-17, 6, 17, 6, 17, 12, -17, 12]), WOOD); B.fan(L([-22, 52, 22, 52, 22, 58, -22, 58]), WOOD); B.fan(L([-1.6, -2, 1.6, -2, 1.6, 7, -1.6, 7]), WOOD);
  }
  function drawPhone(B, M, z, s, t, tube) {
    const p = sm.phone, ring = p.ring ? sin(t * 70) * p.shake : 0, up = p.up, wind = ss(.8, 1, sm.w) * (1 - up) * .0;
    const F = P => { const o = []; for (let i = 0; i < P.length; i += 2) o.push(-124 + P[i] + ring * 1.6, -78 + P[i + 1]); return M(o); }; const c = F([0, 0]); phoneAt[0] = c[0]; phoneAt[1] = c[1];
    B.sheet(z + 5, .2, .3); B.fan(F([-24, -14, 24, -14, 36, 28, -36, 28]), RED);
    B.sheet(z + 7, .2); B.fan(F(oval(0, 6, 14)), PAPER); B.sheet(z + 6.5, .2); for (let i = 0; i < 9; i++) { const a = i * .62 + .5; B.fan(F(oval(9.4 * cos(a), 6 + 9.4 * sin(a), 1.7, 7)), [120, 90, 96]); } B.sheet(z + 8, .2); B.fan(F(oval(0, 6, 4.4, 12)), RED);
    // the receiver: jumps while it rings, hangs in the air while someone is talking
    const a = up * -.62 + ring * .09, hx = up * 16, hy = -up * 74 - abs(ring) * 5 * (1 - up) + up * sin(t * 2.1) * 4, ca = cos(a), sa = sin(a), H = []; for (let i = 0; i < HAND.length; i += 2) { const x = HAND[i], y = HAND[i + 1] + 28; H.push(hx + x * ca - y * sa, hy - 28 + x * sa + y * ca); }
    if (up > .04) { const P = [], n = 46, ex = hx - 36 * ca, ey = hy - 28 - 36 * sa + 12; for (let i = 0; i <= n; i++) { const k = i / n, sag = sin(k * PI) * 26; P.push(mix(-26, ex, k) - sag + 4.4 * cos(i * 1.35), mix(16, ey, k) + sag * .5 + 4.4 * sin(i * 1.35)); } tube(F(P), 1.5 * s, [176, 36, 40], z + 7.5); }
    B.sheet(z + 10, .6, .3); B.mesh(F(H), handTri, RED2, HAND);
    // the bell can be seen: arcs jump out while it rings
    if (p.ring && p.shake > .5) for (const k of [0, 1]) { const q = (t * 3.2 + k * .5) % 1, A = [], D = [], r = 44 + q * 34; for (let i = 0; i <= 8; i++) for (const [o, d] of [[A, 0], [D, 3.2 * (1 - q)]]) { const g = -PI * .78 + PI * .56 * i / 8; o.push((r + d) * cos(g), -26 + (r + d) * sin(g)); } B.sheet(z + 9, .1); B.band(F(A), F(D), [255, 214, 140], .85); }
  }

  /* ---- the others: every call you answer lights one ---- */
  const fleet = [[-.40, 0, .21], [.34, 0, .17], [-.84, 1, .25], [.66, 1, .23], [.06, 0, .13], [.93, 2, .30]].map(([x, l, s], i) => ({ x, l, s, i, lit: 0, on: false, blink: 0, there: 0, y: 0, a: 0, c: [[250, 240, 214], [246, 214, 170], [226, 232, 222], [250, 222, 200], [240, 236, 214], [232, 220, 236]][i] }));
  const far = [];
  function drawFleet(B, l, t, w) {
    for (const f of fleet) {
      if (f.l !== l) continue; f.there = f.on ? 1 : ss(.66, .9, w); if (f.there < .02) continue;
      const o = SEA[l + 1], drift = f.on ? 0 : sin(t * .1 + f.i) * 20, X = f.x * vw / 2 + drift, s = f.s * (tall ? 1.12 : 1.05), sl = (at(o, X + 40) - at(o, X - 40)) / 80, y = at(o, X) - 26 * s - 6 * s + (1 - f.there) * 60; f.y = y; f.X = X; f.a = mix(f.a, sl * .8 + sin(t * 1.1 + f.i) * .05, .1);
      const M = place(X, y, f.a, s * (f.i % 2 ? 1 : 1)), flip = f.i % 2 ? 1 : -1, q = P => { const o = []; for (let i = 0; i < P.length; i += 2) o.push(P[i] * flip, P[i + 1]); return M(o); }, z = SEA[l].z + 5, dark = f.on ? 1 : .24, c = mul(f.c, dark);
      B.sheet(z, .3, .8); B.fan(q(SAIL[0]), c); B.sheet(z + .8, .3, .6); B.fan(q(SAIL[1]), mul(c, .86)); B.sheet(z + 1.6, .1, .3); B.fan(q(HULL[0]), c); B.fan(q(HULL[1]), mul(c, .94)); B.sheet(z + 2.4, .1, .3); B.fan(q(HULL[2]), mul(c, .84)); B.sheet(z + 1, .1); B.fan(q([-150, -112, -98, -112, -88, -52, -160, -52]), mul(RED, f.on ? 1 : .4));
      const p = []; for (let i = 0; i < POLE.length; i += 2) p.push(POLE[i] - 4, POLE[i + 1]); const p2 = []; for (let i = 0; i < POLE.length; i += 2) p2.push(POLE[i] + 4, POLE[i + 1]); B.sheet(z + 1.2, .1); B.band(q(p), q(p2), WOOD);
      const g = f.lit * (f.blink > 0 ? (sin(t * 13) > -.2 ? 1 : .15) : 1), night = ss(.2, .5, w); B.sheet(z + 3, .3, .8); B.fan(q([214, -190, 262, -190, 272, -120, 204, -120]), mixc([90, 70, 60], [255, 190, 84], g), undefined, g * (.4 + .6 * night)); B.sheet(z + 3.4, .1); B.fan(q([206, -204, 270, -204, 270, -188, 206, -188]), WOOD);
      const L = q([238, -156]); if (g > .01) far.push([L[0], L[1], 190 * (.6 + s * 2.4), 170 * (.6 + s * 2.4), g * night * .42], [L[0], L[1], 34 + s * 90, 34 + s * 90, g * night * .95], [L[0], L[1] + 60 * s + 44, 16 + 70 * s, 74, g * night * .6]);
    }
  }

  /* ---- messages: paper gulls ---- */
  const gulls = [[-.62, .72, 50, [250, 240, 214], [214, 196, 172]], [-.30, .74, 42, [246, 196, 92], [206, 146, 66]], [-.52, .41, 38, [120, 200, 196], [70, 146, 156]], [.36, .55, 32, [250, 240, 214], [214, 196, 172]], [.10, .62, 44, [226, 58, 46], [166, 34, 40]]].map(([x, y, s, c, d], i) => ({ x, y, s, c, d, i, red: i === 4, dx: 0, dy: 0, vx: 0, vy: 0, f: R(0, 6), beat: 0, p: R(0, 6) }));
  function moveGulls(dt, t, w) {
    for (const g of gulls) {
      const st = ss(.42, .75, w), ax = g.red ? sin(t * .7) * 40 - 60 * st : -st * vw * (.9 + g.i * .1), ay = g.red ? sin(t * 1.3) * 26 : -st * 160; g.vx += ((ax - g.dx) * .5 - g.vx * .9) * dt * (g.red ? 2 : 1.1); g.vy += ((ay - g.dy) * .5 - g.vy * .9) * dt * 1.4;
      g.dx += g.vx * dt; g.dy += g.vy * dt; g.beat = mix(g.beat, cl(hypot(g.vx, g.vy) / 130 + (g.red ? st : 0), 0, 1), dt * 3); g.f += dt * (1.6 + g.beat * 13); g.X = g.x * vw / 2 + g.dx + sin(t * .23 + g.p) * 26; g.Y = -hor * g.y * (tall ? .92 : 1) + g.dy + sin(t * .41 + g.p) * 12;
    }
  }
  function drawGulls(B, w) {
    for (const g of gulls) {
      if (abs(g.X) > vw / 2 + 80) continue; const fl = mix(.92 + .08 * sin(g.f), sin(g.f) * .9 + .12, cl(.15 + g.beat)), M = place(g.X, g.Y, .22 + cl(g.vy * .002, -.4, .4) - g.beat * .15, g.s), z = 104 + g.i * 2, k = 1 - ss(.3, .55, w) * .3 * (g.red ? 0 : 1);
      B.sheet(z - 3, .1, .6); B.fan(M([-.1, 0, -.95, -.80 * fl, -.20, -.34 * fl, .22, -.02]), mul(g.d, k)); B.sheet(z, .4, .5); B.fan(M([-.85, .14, .05, -.10, 1, .10, .10, .22]), mul(g.c, k)); B.sheet(z + 4, .7, .6); B.fan(M([-.05, .02, .55, -.98 * fl, .52, -.30 * fl, .34, .06]), mul(g.c, k)); B.sheet(z + 1, .1); B.fan(M([1, .10, .66, .03, .70, .14]), [238, 138, 60]);
    }
  }

  /* ---- rain: cut strips, in squalls ---- */
  const LEAN = -.42, rain = Array.from({ length: 210 }, (_, i) => { return { x: R(), y: R(), l: R(34, 78), near: i % 5 < 2, v: R(.85, 1.15), k: floor(i / 6) }; }); { let gx = 0, gy = 0; rain.forEach((r, i) => { if (i % 6 === 0) { gx = R(); gy = R(); } r.x = gx + R(-.11, .11); r.y = gy + R(-.10, .10); }); }
  function drawRain(B, near, w, t) {
    const n = ss(.62, .95, w) * 1.35; if (n < .02) return; const L = [[128, 146, 164], [98, 116, 142], [172, 188, 196]], span = vh + 160, wx = vw + 200; B.sheet(near ? 214 : 116, .3);
    rain.forEach((r, i) => {
      if (r.near !== near || (i * .618) % 1 > n * (tall ? .62 : .95)) return; const l = r.l * (near ? 1.55 : .8), wd = near ? 1.5 : .9, sp = (near ? 1500 : 1050) * r.v, y = ((r.y * span + t * sp) % span + span) % span - hor - 80, x = (((r.x * wx + (y + hor) * LEAN) % wx) + wx) % wx - wx / 2;
      const d = hypot(x - lampAt[0], y - lampAt[1]), g = sm.lamp * exp(-d * d / 26000); if (!near && y > SEA[3].base) return;
      const c = mixc(L[i % 3], [255, 214, 120], cl(g * 1.3)); B.fan([x, y, x + wd, y + 1, x + LEAN * l + wd * .3, y + l, x + LEAN * l, y + l - 1], c, undefined, g * .7);
    });
  }

  /* ---- lightning: one long rip of white paper ---- */
  let bolt = null;
  function strike(x, y) {
    const sx = x + R(-90, 130), sy = -hor * R(.72, .84), jag = (P, k, amp) => { while (k--) { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = hypot(c - a, d - b), t = R(.35, .65), q = (R() + R() - 1) * amp * l; o.push([a + (c - a) * t - (d - b) / l * q, b + (d - b) * t + (c - a) / l * q * .25], P[i]); } P = o; } return P; };
    const main = jag([[sx, sy], [mix(sx, x, .4) + R(-40, 40), mix(sy, y, .45)], [x, y]], 4, .30), arms = []; for (const k of [.35, .5, .68]) { const [a, b] = main[floor(main.length * k)], s = R() < .5 ? -1 : 1, l = (y - sy) * (1 - k) * .62; arms.push(jag([[a, b], [a + s * l * .5, b + l * .45], [a + s * l * .8, b + l]], 3, .3)); }
    bolt = { main, arms, x: mix(sx, x, .5), y: mix(sy, y, .5), t: 0, sea: y > -30 }; sm.flash = 1; sm.kick = 1; const pan = x / vw; sound.thunder(cl(.4 + (y - sy) / hor * .6), pan);
    if (y > -60) { const o = SEA[2]; shove(o, x, 30, 60); for (let i = 0; i < 14; i++) spray(x + R(-14, 14), y, R(-160, 160), -R(100, 380), 3); }
    for (const c of clouds) c.vx += cl(400 / ((c.x * vw / 2 - x) || 1), -1, 1) * 60;
  }
  function drawBolt(B) {
    if (!bolt || bolt.mute) return; const life = 1 - ss(.16, .5, bolt.t), one = (P, wd) => { const n = P.length, grow = cl(bolt.t / .05); for (const [e, c, h, g] of [[wd * .55 + 1, [140, 166, 200], 98, .5], [0, [255, 254, 244], 103, 1]]) { const A = [], D = []; for (let i = 0; i < n; i++) { const [a, b] = P[max(0, i - 1)], [q, d] = P[min(n - 1, i + 1)], l = hypot(q - a, d - b) || 1, k = i / (n - 1) <= grow ? (wd * (1 - i / (n - 1)) ** .7 + .7 + e) * life : 0; A.push(P[i][0] - (d - b) / l * k, P[i][1] + (q - a) / l * k); D.push(P[i][0] + (d - b) / l * k, P[i][1] - (q - a) / l * k); } B.sheet(h, .1, g > .9 ? 1 : 0); B.band(A, D, c, g); } };
    for (const a of bolt.arms) one(a, 3); one(bolt.main, 10);
  }

  /* ---- state ---- */
  const sm = { w: .1, goal: .1, vw: 0, t: 40, lamp: .55, lampOn: true, hits: 0, calls: 0, flash: 0, kick: 0, nextBolt: 5, wind: 0, dawn: 0, phone: { ring: false, up: 0, talk: 0, wait: 0, shake: 0, seen: 0 }, last: -1e9, touched: false };
  const music = Music(SCORE), sound = Sound(sm, music);
  function douse() { if (!sm.lampOn) return; sm.lampOn = false; sm.darkFor = 0; sound.douse(); for (let i = 0; i < 16; i++) spray(lampAt[0] + R(-20, 20), lampAt[1] + R(-10, 20), R(-240, 60), -R(20, 260), 4); $('lamp').hidden = false; }
  function relight() { if (sm.lampOn) return; sm.lampOn = true; sm.lamp = 1.7; $('lamp').hidden = true; sound.match(); }
  function answer() { const p = sm.phone; if (!p.ring) return; p.ring = false; p.talk = 6.4; p.f = fleet[sm.calls]; sm.calls++; $('phone').hidden = true; sound.ring(false); sound.hum(sm.calls); }
  function phone(dt, w) {
    const p = sm.phone, ready = w > .8 && sm.lampOn && sm.calls < fleet.length && p.talk <= 0;
    if (ready && !p.ring) { p.wait += dt; if (p.wait > (sm.calls ? 7 : 3.2)) { p.ring = true; p.wait = 0; p.rt = 0; $('phone').hidden = false; sound.ring(true); } }
    if (p.ring) { p.rt += dt; const q = p.rt % 3; p.shake = q < .75 || q > .95 && q < 1.7 ? 1 : 0; if (w < .62 || !sm.lampOn) { p.ring = false; $('phone').hidden = true; sound.ring(false); } } else p.shake = 0;
    if (p.talk > 0) { const was = p.talk; p.talk -= dt; const f = p.f; if (p.talk < 4.9) { if (was >= 4.9) give(sm.calls, f); f.on = true; f.lit = min(1, f.lit + dt * 3); f.blink = p.talk > 2.4 ? 1 : 0; } if (was > 0 && p.talk <= 0 && sm.calls >= fleet.length) sm.dawn = 1; }
    p.up = mix(p.up, p.talk > .5 ? 1 : 0, 1 - exp(-dt * 7));
  }
  /* ---- what each caller sends back ---- */
  // 1 a path of light across the water, 2 a flare, 3 their gulls, 4 something very large that was underneath all along, 5 lanterns let go into the sky, 6 morning
  const gift = { beam: 0, flare: null, flock: [], whale: -1, lamps: [] };
  function give(k, f) {
    gift.beam = 1; gift.to = f;
    if (k === 2) gift.flare = { x: f.X, y: f.y - 30, vx: -f.X * .16, vy: -hor * .62, t: 0, sparks: null };
    if (k === 3) for (let i = 0; i < 16; i++) gift.flock.push({ x: -vw * .62 - R(0, 420), y: -hor * R(.22, .62), v: R(150, 215), s: R(20, 34), f: R(0, 6), p: R(0, 6) });
    if (k === 4) gift.whale = 0;
    if (k === 5) for (let i = 0; i < 9; i++) { const q = fleet[i % 5]; gift.lamps.push({ x: q.X + R(-20, 20), y: q.y - 20, v: R(34, 58), t: -i * .55, s: R(9, 17), p: R(0, 6) }); }
  }
  function moveGifts(dt, t) {
    gift.beam = max(0, gift.beam - dt / 7);
    const F = gift.flare; if (F) { F.t += dt; if (!F.sparks) { F.vy += hor * .30 * dt; F.x += F.vx * dt; F.y += F.vy * dt; if (F.t > 1.7) { F.sparks = Array.from({ length: 44 }, (_, i) => { const a = i * 2.39996, r = 60 + 190 * Math.sqrt((i + 1) / 44); return [F.x, F.y, r * cos(a), r * sin(a)]; }); sm.flash = .55; bolt = bolt || { main: [[0, 0], [0, 0]], arms: [], x: F.x, y: F.y, t: 0, mute: true }; sound.thunder(.35, F.x / vw); } } else { for (const s of F.sparks) { s[2] *= exp(-dt * 1.3); s[3] = s[3] * exp(-dt * 1.3) + 62 * dt; s[0] += s[2] * dt; s[1] += s[3] * dt; } if (F.t > 6) gift.flare = null; } }
    for (let i = gift.flock.length; i--;) { const g = gift.flock[i]; g.x += g.v * dt; g.y += sin(t * 1.7 + g.p) * 16 * dt; g.f += dt * 11; if (g.x > vw * .7) gift.flock.splice(i, 1); }
    for (let i = gift.lamps.length; i--;) { const l = gift.lamps[i]; l.t += dt; if (l.t > 0) { l.y -= l.v * dt; l.x += (sin(t * .6 + l.p) * 14 - 10 * sm.w) * dt; if (l.y < -hor - 40) gift.lamps.splice(i, 1); } }
    if (gift.whale >= 0) { const a = gift.whale; gift.whale += dt; if (a < 5.2 && gift.whale >= 5.2) { shove(SEA[2], WX(), 90, 120); shove(SEA[3], WX(), 80, 130); shove(SEA[4], WX(), 34, 150); sm.kick = 1.4; sound.splash(1.6); sound.thunder(.5, .3); for (let i = 0; i < 46; i++) spray(WX() + R(-120, 120), 90, R(-260, 260), -R(200, 700), 3); } if (gift.whale > 8) gift.whale = -1; }
  }
  const WX = () => vw * (tall ? -.17 : -.33);
  const BACK = curve([-1.5, .3, -1.1, -.12, -.5, -.42, .1, -.46, .62, -.26, 1.05, .06, 1.4, .34], 7), backTri = ears(BACK), FLUKE = curve([-.30, 2.5, -.17, .95, -.13, .16, -.40, .0, -.86, -.12, -1.06, -.40, -.70, -.36, -.30, -.30, 0, -.10, .30, -.30, .70, -.36, 1.06, -.40, .86, -.12, .40, .0, .13, .16, .17, .95, .30, 2.5], 5), flukeTri = ears(FLUKE);
  function drawWhale(B, w) { // first the long back slides past, then the tail stands up as high as the sail and comes down
    if (gift.whale < 0) return; const t = gift.whale, s = tall ? 215 : 235, X = WX(), base = SEA[3].base - 10, c = mixc([24, 32, 52], [13, 20, 36], w), z = 117;
    if (t < 3.4) { const k = t / 3.4, up = sin(PI * k), M = place(X + (k - .5) * -260, base + 40 + (1 - up) * 150, .10 - k * .24, s); B.sheet(z, .5); B.mesh(M(BACK), backTri, c, BACK.map(v => v * s)); }
    if (t > 2.7) { const r = t < 4.5 ? ss(2.7, 4.3, t) : 1 - ss(4.75, 5.35, t), lean = t < 4.5 ? .10 * sin(t * 1.6) : ss(4.6, 5.3, t) * .75, Y = base + 190 - (tall ? 470 : 430) * r, M = place(X, Y, lean, s * .8), sq = t > 4.6 ? 1 - .5 * ss(4.6, 5.3, t) : 1, P = FLUKE.map((v, i) => i % 2 && v < .2 ? v * sq : v); if (r > .02) { B.sheet(z + 2, .2); B.mesh(M(P), flukeTri, c, FLUKE.map(v => v * s)); const e = M, pale = mixc(c, [120, 140, 160], .35); B.sheet(z + 4, .2); for (const f of [-1, 1]) B.fan(e([.10 * f, .02, .34 * f, -.17 * sq, .82 * f, -.31 * sq, .44 * f, -.09 * sq]), pale); } }
  }
  function drawGifts(B, w, t) {
    const F = gift.flare; if (F) { B.sheet(108, .2, .9); if (!F.sparks) { const l = hypot(F.vx, F.vy) || 1, ux = F.vx / l, uy = F.vy / l; B.fan([F.x - uy * 3, F.y + ux * 3, F.x + uy * 3, F.y - ux * 3, F.x - ux * 90, F.y - uy * 90], [255, 200, 110], undefined, 1); far.push([F.x, F.y, 90, 90, .7]); } else { const k = 1 - ss(3.4, 6, F.t); for (const s of F.sparks) { const r = 6.5 * k, a = s[0] * .1 + t * 5; B.fan([s[0] + r * cos(a), s[1] + r * sin(a), s[0] - r * .5 * sin(a), s[1] + r * .5 * cos(a), s[0] - r * cos(a), s[1] - r * sin(a), s[0] + r * .5 * sin(a), s[1] - r * .5 * cos(a)], [255, 206, 112], undefined, k); } far.push([F.x, F.y + 30, 330, 300, .55 * k]); } }
    for (const l of gift.lamps) if (l.t > 0) { const k = min(1, l.t), s = l.s * k, a = .12 * sin(t * 1.1 + l.p), M = place(l.x, l.y, a, s); B.sheet(107, .3, .7); B.fan(M([-.8, -1, .8, -1, 1, .1, .55, 1, -.55, 1, -1, .1]), [255, 176, 78], undefined, .85); B.sheet(107.5, .3, .9); B.fan(M([-.3, .1, .3, .1, .36, .9, -.36, .9]), [255, 232, 170], undefined, 1); far.push([l.x, l.y, s * 6, s * 6, .5 * k]); }
    for (const g of gift.flock) { const fl = sin(g.f), M = place(g.x, g.y, -.05, g.s); B.sheet(102, .1, .5); B.fan(M([-.1, 0, -.95, -.8 * fl, -.2, -.34 * fl, .22, -.02]), [206, 190, 170]); B.sheet(105, .4, .5); B.fan(M([-.85, .14, .05, -.1, 1, .1, .1, .22]), PAPER); B.fan(M([-.05, .02, .55, -.98 * fl, .52, -.3 * fl, .34, .06]), PAPER); }
  }
  // light comes across the water towards you, one scrap of gold after another
  function drawBeam(B, l, w) {
    const f = gift.to; if (!f || gift.beam <= 0) return; const run = (1 - gift.beam) * 7, x1 = boat.x + 150, y1 = SEA[4].base - 24, n = 12;
    for (let i = 0; i < n; i++) { const k = (i + 1) / (n + 1), y = mix(f.y + 26, y1, k ** 1.25); let on = 0; for (let j = 0; j < 4; j++) if (y > at(SEA[j], f.X) + 5) on = j; if (on !== l) continue; const g = ss(i * .10, i * .10 + .25, run) * (1 - ss(4.6 + i * .09, 5.6 + i * .09, run)); if (g < .02) continue; const x = mix(f.X, x1, k) + 30 * sin(i * 2.6 + sm.t * .9) * k, L = mix(9, 25, k) * g, h = mix(1.6, 5, k); B.sheet(SEA[l].z + 4, .2); B.fan([x - L, y, x - L * .4, y - h, x + L * .4, y - h, x + L, y, x + L * .4, y + h, x - L * .4, y + h], [255, 204, 104], undefined, .95 * g); far.push([x, y, L * 2.4, h * 7, .30 * g]); }
  }
  function moveBoat(dt, t, w) {
    const b = boat, o = SEA[4], st = ss(.45, 1, w), s = K.bs, yl = at(o, b.x - 100 * s), ym = at(o, b.x), yr = at(o, b.x + 100 * s), rest = (yl + ym * 1.4 + yr) / 3.4 - 26 * s, slope = (yr - yl) / (200 * s);
    if (b.held) { const h = b.held, ax = (h.x - h.ox - b.x) * 130 - b.vx * 15, ay = (h.y - h.oy - b.y) * 130 - b.vy * 15; b.vx += ax * dt; b.vy += ay * dt; b.va += ((b.vx * .0011 - b.a) * 50 - b.va * 6) * dt; b.air = max(b.air, rest - b.y); }
    else {
      const under = b.y - rest; b.vy += (under > -4 ? -under * 34 - b.vy * 4.2 : 900) * dt; b.vx += ((K.home + sin(t * .21) * vw * .03 - b.x) * 1.5 - b.vx * 1.1 + slope * 260) * dt; b.va += ((slope * 1.05 - mix(.10, .20, st) - b.a) * 26 - b.va * 3.4) * dt;
      if (under > 0 && b.air > 30) { const p = cl(b.vy / 700); for (const j of [3, 4, 5]) shove(SEA[j], b.x, -34 * p - 6, 90); for (let i = 0; i < 8 + 20 * p; i++) spray(b.x + R(-150, 150), rest + 40, R(-190, 190), -R(90, 440) * (.4 + p), 4); sound.splash(.3 + p * .6); b.air = 0; b.wet = min(1, b.wet + .3); }
    }
    b.x = cl(b.x + b.vx * dt, -vw * .45, vw * .45); b.y = cl(b.y + b.vy * dt, -hor + 120, vh - hor); b.a = cl(b.a + b.va * dt, -.75, .75); b.wet = cl(b.wet + (st > .5 ? .05 : -.07) * dt);
    // the lantern is a pendulum hung from the bow
    const ax = (b.vx - b.hx) / dt; b.hx = b.vx; b.lv += (-b.la * 38 - b.lv * 1.7 - cl(ax, -4000, 4000) * .012 - b.va * 1.4 + sin(t * 2.3) * st * 5 - st * 3) * dt; b.la = cl(b.la + b.lv * dt, -1.1, 1.1);
  }

  /* ---- light ---- */
  const env = { key: [-.6, -.8, 1], keyCol: [1, 1, 1], lamp: [0, 0, 0, 0], lampCol: [1.25, .66, .22], sun: [0, 0, 1, 0], sunCol: [1, 1, 1], flashCol: [1.5, 1.7, 2.1], haze: [0, 0, 0], ambient: .3, vignette: .3, flash: 0, bolt: [0, 0], rake: 0, far, time: 0 };
  function lights(w, t) {
    const day = 1 - ss(.10, .42, w), dusk = ss(.10, .34, w) * (1 - ss(.42, .56, w)), st = ss(.58, .92, w), night = ss(.40, .56, w);
    let k = mixc(mixc([1.04, 1, .93], [.31, .215, .29], ss(.1, .36, w)), [.26, .30, .46], night); k = mixc(k, [.115, .15, .235], st); env.keyCol = k;
    env.ambient = mix(.34, .42, night); const f = sm.flash; env.flash = f * .9; const gloom = mix(1, .30 + .70 * cl(sm.lamp), night); env.keyCol = mul(k, gloom); env.key = bolt && f > .05 ? [bolt.x - boat.x, bolt.y - boat.y, .62] : [-.6, -.8, mix(1, .8, night)];
    if (bolt) env.bolt = [bolt.x, bolt.y]; const sunny = w < .53; env.sun = sunny ? [K.sun[0], mix(K.sun[1], K.r * 1.5, ss(0, .5, w)), mix(330, 250, dusk), (day * .40 + dusk * 1.5) * (1 - ss(.40, .53, w))] : [cx, cy, tall ? 230 : 300, .92 * st * mix(.45, 1, cl(sm.lamp))]; env.sunCol = sunny ? mixc([1.3, 1.02, .55], [1.7, .60, .20], ss(.05, .36, w)) : [.60, .70, .66]; env.haze[1] = sunny ? .4 + dusk * 1.6 : .5;
    const L = sm.lamp * mix(.22, 2.75, night) * (1 + .035 * sin(t * 11) + .03 * sin(t * 17.3) + .05 * sin(t * 5.1)); env.lamp = [lampAt[0], lampAt[1], 178, L]; env.haze[0] = mix(.08, 1, night); env.rake = mix(.4, 1.6, night); env.vignette = mix(.28, .5, night); env.time = t;
  }

  /* ---- each frame ---- */
  const B = Batch(); let hidden = false;
  function step(dt) {
    sm.t += dt; const t = sm.t;
    if (sm.dawn > 0) { sm.goal = max(0, sm.goal - dt * .10); if (sm.goal <= .02) sm.dawn = 0; }
    const pw = sm.w; sm.w = mix(sm.w, sm.goal, 1 - exp(-dt * 5)); sm.vw = (sm.w - pw) / dt; const w = sm.w;
    sm.lamp = mix(sm.lamp, sm.lampOn ? 1 : 0, 1 - exp(-dt * (sm.lampOn ? 3 : 14))); if (!sm.lampOn) { sm.darkFor += dt; if (sm.darkFor > 11 || w < .3) relight(); }
    for (const c of clouds) { c.vx += (-c.dx * 3.2 - c.vx * 1.1) * dt; c.dx += c.vx * dt; c.vy += (-c.dy * 22 - c.vy * 3.2) * dt; c.dy += c.vy * dt; }
    moveSea(dt, t, w); moveBoat(dt, t, w); moveBits(dt, ss(.5, 1, w)); moveGulls(dt, t, w); phone(dt, w); moveGifts(dt, t);
    sm.flash = sm.flash > .01 ? sm.flash * exp(-dt * 5.2) : 0; if (bolt) { bolt.t += dt; if (bolt.t > .12 && bolt.t - dt <= .12) sm.flash = max(sm.flash, .75); if (bolt.t > .55) bolt = null; }
    sm.kick = sm.kick > .01 ? sm.kick * exp(-dt * 6) : 0;
    if (w > .84) { sm.nextBolt -= dt; if (sm.nextBolt < 0) { sm.nextBolt = R(6, 13); strike(vw * R(-.42, .42), -hor * R(.02, .3)); } }
    sound.set(w, sm);
  }
  function paint() {
    const w = sm.w, t = sm.t; B.reset(); far.length = 0;
    sky(B, w, t); drawClouds(B, w, t, 0); drawBolt(B); drawClouds(B, w, t, 1); drawRain(B, false, w, t); drawGulls(B, w); drawGifts(B, w, t);
    for (let i = 0; i < 4; i++) { if (i === 3) drawWhale(B, w); drawSea(B, SEA[i], w); drawFleet(B, i, t, w); drawBeam(B, i, w); drawBits(B, i, w); }
    drawBoat(B, w, t); drawBits(B, 4, w);
    drawSea(B, SEA[4], w); flecks(B, w, t); drawBits(B, 5, w); drawSea(B, SEA[5], w); drawBits(B, 6, w); drawSea(B, SEA[6], w); drawBits(B, 7, w); drawRain(B, true, w, t);
    lights(w, t); const k = still ? 0 : sm.kick; stage.draw(B, { x0: x0 + k * 7 * sin(t * 31), y0: -hor + k * 9 * sin(t * 37 + 1), w: vw, h: vh, cssW }, env);
  }
  function flecks(B, w, t) { // light on the water, cut from gold paper
    const X = w < .5 ? mix(K.sun[0], lampAt[0], ss(.34, .5, w)) : lampAt[0], k = cl(w < .5 ? 1 : sm.lamp), o = SEA[4]; for (let i = 0; i < 6; i++) { const y = o.base + 28 + i * 19 * min(1.3, depth), l = (44 - i * 3 + 13 * sin(i * 2.4)) * (.72 + .28 * sin(t * 1.1 + i * 1.9)) * k, x = X + 24 * sin(i * 2.1 + t * .25) - 10, q = (o.y[48] - o.base) * .5; if (l < 3) continue; B.sheet(o.z + 2, .2, .2); B.fan([x - l, y + q, x - l * .5, y - 4 + q, x, y - 5.5 + q, x + l * .5, y - 4 + q, x + l, y + q, x + l * .5, y + 3.6 + q, x, y + 5 + q, x - l * .5, y + 3.6 + q], mixc(GOLD, [255, 196, 96], w), undefined, w > .45 ? .55 * k : .12); }
  }

  /* ---- hands ---- */
  let live = null; const now = () => performance.now(), P = { id: null, mode: '', x: 0, y: 0, sx: 0, sy: 0, moved: 0 }, wake = () => { sm.last = now(); live && live.wake(); };
  const world = e => { const r = canvas.getBoundingClientRect(); return [x0 + (e.clientX - r.left) / r.width * vw, -hor + (e.clientY - r.top) / r.height * vh]; };
  const first = () => { if (!sm.touched) { sm.touched = true; } };
  const said = () => hint.classList.add('gone');
  function sheetAt(x, y) { for (let i = 6; i >= 0; i--) if (y > at(SEA[i], x) - (i === 6 ? 0 : 8)) return SEA[i]; return null; }
  const onBoat = (x, y) => { const c = cos(-boat.a) / K.bs, s = sin(-boat.a) / K.bs, u = (x - boat.x) * c - (y - boat.y) * s, v = (x - boat.x) * s + (y - boat.y) * c; return v < 58 && v > -225 && abs(u) < 210 && (v > -92 || abs(u) < 105 * (1 + v / 232) || u > 160 && v > -230); };
  const near = (p, x, y, r) => hypot(p[0] - x, p[1] - y) < r;
  canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return;
    if (P.id !== null) return; const [x, y] = world(e); P.id = e.pointerId; try { canvas.setPointerCapture(P.id); } catch (_) { } P.x = P.sx = x; P.y = P.sy = y; P.moved = 0; P.g0 = sm.goal; P.v = 0; if (e.pointerType === 'mouse') first(); wake();
    if (sm.phone.ring && near([phoneAt[0], phoneAt[1] - 14], x, y, max(78, 44 * vw / cssW))) { answer(); P.mode = ''; return; }
    if (!sm.lampOn && (onBoat(x, y) || near(lampAt, x, y, 90))) { relight(); P.mode = ''; return; }
    if (near(lampAt, x, y, 44)) { boat.lv += x < lampAt[0] ? -7 : 7; P.mode = ''; return; }
    if (onBoat(x, y)) { P.mode = 'boat'; boat.held = { x, y, ox: x - boat.x, oy: y - boat.y }; boat.air = 0; return; }
    const o = sheetAt(x, y); if (o) { P.mode = 'sea'; P.o = o; shove(o, x, -9, 60); return; }
    P.mode = 'sky';
  });
  canvas.addEventListener('pointermove', e => {
    const [x, y] = world(e); if (P.id === null) { if (e.pointerType === 'mouse') { sm.last = now(); live && live.wake(); brush(x, y, x - P.x, y - P.y, .4); P.x = x; P.y = y; } return; }
    if (e.pointerId !== P.id) return; const dx = x - P.x, dy = y - P.y; P.x = x; P.y = y; P.moved += abs(dx) + abs(dy); wake();
    if (P.mode === 'boat') { boat.held.x = x; boat.held.y = y; }
    else if (P.mode === 'sea') { pull(P.o, x, y, dx, dy); }
    else if (P.mode === 'sky') { sm.dawn = 0; sm.goal = cl(sm.goal + dy / (hor * .95)); brush(x, y, dx, dy, 1); if (sm.goal > .3) said(); }
  });
  function brush(x, y, dx, dy, k) { for (const c of clouds) { const q = cloudAt(c), d = hypot((q.x - x) / 1.6, q.y - y); if (d < q.s * 1.2) { c.vx += dx * 3 * k; c.vy += dy * 1.4 * k; } } for (const g of gulls) if (near([g.X, g.Y], x, y, 90)) { g.vx += (g.X - x) * 2.4 * k + dx * 3; g.vy += -90 * k + dy; g.beat = 1; } }
  // take hold of the edge of a wave and lift it
  function pull(o, x, y, dx, dy) { for (let j = 0; j < NC; j++) { const d = (colX(j) - x) / 78, g = exp(-d * d); o.h[j] = cl(o.h[j] - dy * g * .95, -110, 180); o.v[j] = o.v[j] * (1 - g * .7) - dy * g * .8 + dx * g * d * -.5; } if (abs(dx) + abs(dy) > 22 && R() < .3) spray(x, y, dx * 9, dy * 6 - 90, o.i + 1); }
  const up = e => {
    if (e.pointerId !== P.id) return; P.id = null; if (e.type === 'pointerup') first(); wake();   // phones only allow sound once a finger lifts if (P.mode === 'boat') boat.held = null;
    if (P.mode === 'sky' && P.moved < 14) { if (sm.w > .48) strike(P.x, max(P.y, -hor * .6)); else { for (const g of gulls) { g.vx += (g.X - P.x) * .9; g.vy -= 60; g.beat = 1; } for (const c of clouds) { const q = cloudAt(c), d = q.x - P.x; c.vx += 26000 * Math.sign(d) / (d * d / 60 + 260); } } }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  addEventListener('wheel', e => { first(); wake(); sm.dawn = 0; sm.goal = cl(sm.goal + e.deltaY * .0006); if (sm.goal > .3) said(); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || /^(A|BUTTON)$/.test(e.target.tagName) && /^(Enter| )$/.test(e.key)) return; const k = e.key.toLowerCase(); let ok = true;
    if (k === 'arrowdown') { sm.goal = cl(sm.goal + .05); sm.dawn = 0; } else if (k === 'arrowup') { sm.goal = cl(sm.goal - .05); sm.dawn = 0; } else if (k === 'arrowleft' || k === 'arrowright') { const d = k === 'arrowleft' ? -1 : 1; for (const j of [3, 4, 5]) shove(SEA[j], boat.x - d * 150, 26, 70); boat.vx += d * 90; }
    else if (k === ' ' || k === 'enter') { if (sm.w > .48) strike(vw * R(-.4, .4), -hor * R(.03, .4)); else boat.vy -= 260, boat.air = 60; } else if (k === 'p') answer(); else if (k === 'l') relight(); else if (k === 'm') $('sound').click(); else ok = false;
    if (ok) { e.preventDefault(); first(); wake(); if (sm.goal > .3) said(); }
  });
  $('phone').onclick = () => { first(); answer(); wake(); }; $('lamp').onclick = () => { relight(); wake(); };
  music.button($('sound')); $('sound').addEventListener('click', () => { if (music.on) sound.start(); wake(); });

  /* ---- run ---- */
  live = Live({
    canvas, maxDpr: 2, maxPixels: 1.9e6,
    resize(w, h) { const old = vw; layout(w, h); stage.size(canvas.width, canvas.height); boat.x = old > 1 && sm.t > 41 ? boat.x * vw / old : K.home; if (sm.t <= 41) { for (let i = 0; i < 60; i++) step(1 / 60); } if (still) paint(); },
    pace() { return !P.id && now() - sm.last > 5000 ? 33 : 0; },
    frame(dt) {
      if (still) { const d = sm.goal - sm.w; for (let i = 0; i < 6 && (abs(d) > .002 || now() - sm.last < 900); i++) step(1 / 60); paint(); return abs(d) > .002 || now() - sm.last < 900; }
      step(dt); paint(); const go = now() - sm.last < 30000 || sm.phone.talk > 0 || sm.dawn > 0; if (!go) sound.rest(true); return go;
    }
  });
  sm.last = now(); live.wake();
  addEventListener('pageshow', wake); addEventListener('focus', wake);
  document.addEventListener('visibilitychange', () => sound.rest(document.hidden));
  window.__demo = { phoneXY: () => [(phoneAt[0] - x0) / vw * cssW, (phoneAt[1] - 10 + hor) / vh * cssH], music, sound, gift, give, engine: { live }, sm, boat, SEA, fleet, set(w) { said(); sm.goal = sm.w = w; for (let i = 0; i < 240; i++) step(1 / 60); wake(); }, strike, answer, douse, step, paint };
})();
