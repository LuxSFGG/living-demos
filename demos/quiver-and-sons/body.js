/* body.js - the solid things: the wobbling cage inside a jelly, the moulds, and everything turned on a lathe (plates, cups, candles). */
(() => {
  'use strict';
  // Outline from the plate up and over: [distance from the middle, height]. lobes: flutes round the side. extra: carving on top.
  const bump = (d, w) => Math.exp(-(d * d) / (w * w)), PI = Math.PI;
  const turn = (a, b) => { let d = a - b; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; };
  const pow4 = v => v * v * v * v;
  const MOULDS = {
    duchess: { name: 'Duchess', line: [[1.02, 0], [1.03, .20], [1.0, .34], [.90, .44], [.79, .49], [.745, .56], [.73, .72], [.69, .86], [.58, .945], [.47, .985], [.425, 1.05], [.40, 1.16], [.34, 1.29], [.20, 1.385], [0, 1.41]], lobes: 12, deep: .15, soft: .03, round: 2 },
    ring: { name: 'Ring', line: [[1.08, 0], [1.08, .30], [.97, .60], [.74, .75], [.52, .66], [.38, .38], [.33, 0]], lobes: 10, deep: .15, soft: .05, twist: .85, round: 3 },
    tower: { name: 'Tower', line: [[.94, 0], [.94, .34], [.91, .40], [.75, .43], [.70, .48], [.70, .76], [.67, .82], [.53, .85], [.48, .90], [.48, 1.22], [.45, 1.29], [.24, 1.31], [0, 1.31]], lobes: 0, square: 1, round: 2 },
    pudding: { name: 'Pudding', line: [[1.0, 0], [.96, .45], [.87, .86], [.72, 1.08], [.45, 1.17], [0, 1.18]], lobes: 9, deep: .07, soft: .06, round: 3 },
    // the boss: shoulders, neck, head. The face looks towards +z.
    boss: { name: 'Your boss', line: [[1.04, 0], [1.02, .16], [.92, .30], [.66, .39], [.42, .44], [.36, .50], [.40, .56], [.50, .63], [.575, .76], [.60, .92], [.595, 1.08], [.55, 1.24], [.43, 1.37], [.22, 1.44], [0, 1.46]], lobes: 0, round: 2, face: 1,
      extra(a, y) {
        const f = turn(a, PI / 2), s = Math.abs(f), side = Math.abs(Math.abs(turn(a, 0)) - PI / 2);
        let r = 0; if (y < .46) { r -= .20 * bump(s, .85) * bump(y - .16, .24) * .35; r += .085 * bump(f, .085 + .05 * Math.max(0, .34 - y)) * (y > .04 ? 1 : y / .04); r -= .10 * (1 - side / (PI / 2)) * 0; return r; }
        r += .165 * bump(f, .15) * bump(y - .90, .085) + .06 * bump(f, .11) * bump(y - 1.0, .10) + .05 * bump(f, .20) * bump(y - .875, .05);      // nose
        r -= .085 * (bump(f - .40, .20) + bump(f + .40, .20)) * bump(y - 1.03, .075);                   // eye sockets
        r += .105 * bump(s - .38, .26) * bump(y - 1.165 + .10 * (.55 - s), .042);                                          // brows
        r += .055 * bump(s - .75, .28) * bump(y - .86, .13);                                            // cheeks
        r += .100 * bump(s - .17, .20) * bump(y - .795 + .22 * s, .036) - .060 * bump(f, .34) * bump(y - .725 + .10 * s, .020) + .045 * bump(f, .22) * bump(y - .685, .03);   // moustache, mouth, lip
        r += .075 * bump(f, .30) * bump(y - .60, .055);                                                 // chin
        const ear = Math.min(Math.abs(turn(a, 0)), Math.abs(turn(a, PI)));
        r += .13 / (1 + pow4(ear / .17) + pow4((y - .95) / .125));
        r += .045 * bump(turn(a, PI / 2 - .3), .9) * bump(y - 1.33, .07);                               // a hopeful quiff
        return r;
      } } };

  // ---------- the wobble: a 4 x 5 x 4 cage of weights ----------
  const NX = 4, NY = 5, NZ = 4, N = NX * NY * NZ, BX = 1.2, BY = 1.5;
  const REST = new Float32Array(N * 3); { let q = 0; for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++, q += 3) { REST[q] = (i / (NX - 1) * 2 - 1) * BX; REST[q + 1] = j / (NY - 1) * BY; REST[q + 2] = (k / (NZ - 1) * 2 - 1) * BX; } }
  const BIN = [[1, 3, 3, 1], [1, 4, 6, 4, 1]], pow = Math.pow;
  function weights(x, y, z) {                                // how much each weight owns of a point inside the jelly
    const c = (t, n) => BIN[n - 3].map((b, i) => b * pow(t, i) * pow(1 - t, n - i));
    const u = c((x / BX + 1) / 2, 3), w = c(y / BY, 4), s = c((z / BX + 1) / 2, 3), o = new Float32Array(N); let q = 0;
    for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) o[q++] = u[i] * w[j] * s[k]; return o;
  }
  const low = a => ((a / NX | 0) % NY) === 0;
  function Cage() {
    const rest = REST, p = new Float32Array(rest), v = new Float32Array(N * 3), f = new Float32Array(N * 3), pairs = [];
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
      const d = [0, 1, 2].map(c => rest[a * 3 + c] - rest[b * 3 + c]), i = a % NX - b % NX, j = (a / NX | 0) % NY - (b / NX | 0) % NY, k = (a / (NX * NY) | 0) - (b / (NX * NY) | 0);
      if (Math.abs(i) < 2 && Math.abs(j) < 2 && Math.abs(k) < 2) { const l = Math.hypot(...d); pairs.push(a * 3, b * 3, l, .55 / l); }
    }
    const P = new Float64Array(pairs);                       // the bottom layer stays on the plate
    const where = w => { let x = 0, y = 0, z = 0; for (let a = 0; a < N; a++) { const k = w[a], i = a * 3; x += k * p[i]; y += k * p[i + 1]; z += k * p[i + 2]; } return [x, y, z]; };
    function step(h, stiff, damp, gx, gy, gz, hold) {
      f.fill(0);
      for (let i = 0; i < P.length; i += 4) {
        const a = P[i], b = P[i + 1], x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6;
        const rv = ((v[b] - v[a]) * x + (v[b + 1] - v[a + 1]) * y + (v[b + 2] - v[a + 2]) * z) / l, k = ((l - P[i + 2]) * P[i + 3] * stiff + rv * damp) / l;
        f[a] += k * x; f[a + 1] += k * y; f[a + 2] += k * z; f[b] -= k * x; f[b + 1] -= k * y; f[b + 2] -= k * z;
      }
      if (hold) { const now = where(hold.w); for (let c = 0; c < 3; c++) { const pull = Math.max(-hold.max, Math.min(hold.max, (hold.to[c] - now[c]) * hold.k)); for (let a = 0; a < N; a++) f[a * 3 + c] += pull * hold.w[a] * hold.n; } }
      let e = 0; const m = stiff * .035, drag = 1 - .35 * h;
      for (let a = 0; a < N; a++) {
        const i = a * 3; if (low(a)) { v[i] = v[i + 1] = v[i + 2] = 0; continue; }
        v[i] = (v[i] + (f[i] + gx - (p[i] - rest[i]) * m) * h) * drag; v[i + 1] = (v[i + 1] + (f[i + 1] + gy - (p[i + 1] - rest[i + 1]) * m) * h) * drag; v[i + 2] = (v[i + 2] + (f[i + 2] + gz - (p[i + 2] - rest[i + 2]) * m) * h) * drag;
        p[i] += v[i] * h; p[i + 1] += v[i + 1] * h; p[i + 2] += v[i + 2] * h;
        const least = rest[i + 1] * .52; if (p[i + 1] < least) { p[i + 1] = least; if (v[i + 1] < 0) v[i + 1] *= v[i + 1] < -.6 ? -.25 : 0; }
        e += v[i] ** 2 + v[i + 1] ** 2 + v[i + 2] ** 2;
      }
      return e / N;
    }
    return { p, v, where, step };
  }
  // The cage, turned into a small 3D table of how far each place has moved (and how the space there is stretched). The graphics chip
  // reads four entries a point instead of adding up 80 weights.
  const LX = 9, LY = 11, BASIS = (n, m) => { const v = [], d = []; for (let q = 0; q < m; q++) { const t = q / (m - 1), B = k => i => i < 0 || i > k ? 0 : (k === n ? BIN[n - 3][i] : (k === 2 ? [1, 2, 1] : [1, 3, 3, 1])[i]) * pow(t, i) * pow(1 - t, k - i), lo = B(n - 1); for (let i = 0; i <= n; i++) { v.push(B(n)(i)); d.push(n * (lo(i - 1) - lo(i))); } } return [v, d]; };
  const [B3, D3] = BASIS(3, LX), [B4, D4] = BASIS(4, LY), t1 = new Float32Array(LX * 5 * 4), t2 = new Float32Array(LX * LY * 4);
  function lattice(c, out, slot, slots) {                     // out: RGBA, (LX * slots) wide, LY high, LX * 4 deep
    for (let what = 0; what < 4; what++) { const bx = what === 1 ? D3 : B3, by = what === 2 ? D4 : B4, bz = what === 3 ? D3 : B3, k = what === 1 || what === 3 ? 1 / (2 * BX) : what === 2 ? 1 / BY : 1;
      for (let ch = 0; ch < 3; ch++) {
        for (let z = 0; z < 4; z++) for (let y = 0; y < 5; y++) { const s = ((z * 5 + y) * 4) * 3 + ch, a = c[s], b = c[s + 3], d = c[s + 6], e = c[s + 9]; for (let x = 0; x < LX; x++) t1[(z * 5 + y) * LX + x] = a * bx[x * 4] + b * bx[x * 4 + 1] + d * bx[x * 4 + 2] + e * bx[x * 4 + 3]; }
        for (let z = 0; z < 4; z++) for (let y = 0; y < LY; y++) for (let x = 0; x < LX; x++) { let v = 0; for (let j = 0; j < 5; j++) v += t1[(z * 5 + j) * LX + x] * by[y * 5 + j]; t2[(z * LY + y) * LX + x] = v; }
        for (let z = 0; z < LX; z++) for (let y = 0; y < LY; y++) for (let x = 0; x < LX; x++) { let v = 0; for (let j = 0; j < 4; j++) v += t2[(j * LY + y) * LX + x] * bz[z * 4 + j]; v *= k; if (!what) v -= ch === 0 ? (x / (LX - 1) * 2 - 1) * BX : ch === 1 ? y / (LY - 1) * BY : (z / (LX - 1) * 2 - 1) * BX; out[(((what * LX + z) * LY + y) * LX * slots + slot * LX + x) * 4 + ch] = v; } } } }

  function soften(line, times) { for (let r = 0; r < times; r++) { const o = [line[0]]; for (let i = 0; i < line.length - 1; i++) { const a = line[i], b = line[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(line[line.length - 1]); line = o; } return line; }
  function skin(shape, U, V) {                               // any (round, along) shape as a mesh with true normals
    const data = new Float32Array((U + 1) * (V + 1) * 6), idx = new Uint16Array(U * V * 6); let q = 0;
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const u = i / U, v = Math.max(.0004, Math.min(j / V, .9995)), a = shape(u, j ? v : 0), e = .0022, b = shape(u + e, v), c = shape(u - e, v), d = shape(u, v + e * 2), g = shape(u, v - e * 2);
      const t = [b[0] - c[0], b[1] - c[1], b[2] - c[2]], w = [d[0] - g[0], d[1] - g[1], d[2] - g[2]];
      let x = t[2] * w[1] - t[1] * w[2], y = t[0] * w[2] - t[2] * w[0], z = t[1] * w[0] - t[0] * w[1]; const l = Math.hypot(x, y, z);
      if (l > 1e-10) { x /= l; y /= l; z /= l; } else { x = 0; y = 1; z = 0; } data[q++] = a[0]; data[q++] = a[1]; data[q++] = a[2]; data[q++] = x; data[q++] = y; data[q++] = z;
    }
    q = 0; for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + U + 1; idx[q++] = a; idx[q++] = b; idx[q++] = a + 1; idx[q++] = a + 1; idx[q++] = b; idx[q++] = b + 1; }
    return { data, idx };
  }
  const along = line => {                                    // walk along an outline at even speed
    const len = [0]; for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    return v => { const s = Math.max(0, Math.min(1, v)) * len[len.length - 1]; let i = 1; while (i < line.length - 1 && len[i] < s) i++; const k = (s - len[i - 1]) / ((len[i] - len[i - 1]) || 1); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * k, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * k]; };
  };
  // square moulds: how far the corner stretches the radius
  const squareness = (c, s) => pow(pow(Math.abs(c), 7) + pow(Math.abs(s), 7), -1 / 7) * .93;

  function pour(name, U, V) {
    const M = MOULDS[name], line = soften(M.line, M.round), at = along(line), top = Math.max(...line.map(l => l[1])), hole = line[line.length - 1][0] > .1;
    const flute = (a, y, r) => { let m = 1; if (M.lobes) { const q = Math.cos((a + (M.twist || 0) * y) * M.lobes / 2), c = Math.sqrt(q * q + M.soft); m += M.deep * (c - .64) * Math.min(1, r * 3); } if (M.square) m = squareness(Math.cos(a), Math.sin(a)); return m; };
    const shape = (u, v) => { const [r, y] = at(v), a = u * 2 * PI; let k = r * flute(a, y, r); if (M.extra) k += M.extra(a, y) * Math.min(1, r * 4); return [Math.cos(a) * k, y, Math.sin(a) * k]; };
    const nu = U || (M.face ? 168 : 132), nv = V || (M.face ? 84 : 68), m = skin(shape, nu, nv);
    { // the underside, so that light leaving through the plate is measured too
      const n0 = m.data.length / 6, ring = nu + 1, d = new Float32Array(m.data.length + ring * 12), x = new Uint16Array(m.idx.length + nu * 6); d.set(m.data); x.set(m.idx); let o = m.data.length, q = m.idx.length;
      for (const inner of [0, 1]) for (let i = 0; i < ring; i++) { const s = (inner ? nv * ring + i : i) * 6; d.set(inner && !hole ? [0, 0, 0] : [m.data[s], 0, m.data[s + 2]], o); d.set([0, -1, 0], o + 3); o += 6; }
      for (let i = 0; i < nu; i++) { const a = n0 + i, c = n0 + ring + i; x[q++] = a; x[q++] = a + 1; x[q++] = c; x[q++] = c; x[q++] = a + 1; x[q++] = c + 1; } m.data = d; m.idx = x; }
    // widest and narrowest radius at each height, for fingers, spoons and shadows
    const R = 48, wide = new Float32Array(R), thin = new Float32Array(R); for (let i = 0; i < R; i++) { const y = (i + .5) / R * BY, rs = []; for (let k = 1; k < line.length; k++) { const a = line[k - 1], b = line[k]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) rs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); } wide[i] = rs.length ? Math.max(...rs) : 0; thin[i] = hole && rs.length ? Math.min(...rs) : -1; }
    const inside = (x, y, z) => { if (y < 0 || y >= BY) return false; const i = Math.min(R - 1, y / BY * R | 0), r = Math.hypot(x, z), a = Math.atan2(z, x); return r < wide[i] * flute(a, y, wide[i]) + (M.extra ? M.extra(a, y) : 0) && r > thin[i]; };
    const radius = y => wide[Math.max(0, Math.min(R - 1, y / BY * R | 0))];
    return { ...m, inside, radius, wide, thin, top, hole, lobes: M.lobes || 0, deep: M.deep || 0, soft: M.soft || 0, twist: M.twist || 0, square: M.square || 0, face: !!M.face };
  }
  const lathe = (line, U = 48, V = 40, round = 0, wave) => { const at = along(soften(line, round)); return skin((u, v) => { let [r, y] = at(v); const a = u * 2 * PI; if (wave) r *= 1 + wave(a, y); return [Math.cos(a) * r, y, Math.sin(a) * r]; }, U, V); };
  // a spoon lying along -x to +x: the bowl at the origin, the handle away to the right
  const spoon = () => skin((u, v) => {
    const s = v * 2.75 - .34, a = u * 2 * PI, bowl = Math.max(0, 1 - (s / .34) ** 2), neck = 1 / (1 + Math.exp(-(s - .33) * 26));
    const w = Math.sqrt(bowl) * .235 * (1 - neck) + neck * (.030 + .035 * Math.max(0, s - .4) / 2) * Math.min(1, Math.sqrt(Math.max(0, 2.42 - s) * 9)), dip = -.13 * bowl * (1 - neck), th = .016 + .012 * neck;
    const c = Math.cos(a), h = Math.sin(a); return [s, dip * (1 - c * c) + h * th + neck * (.10 * Math.sin(Math.min(1, (s - .3) / 2.1) * 2.4)), -c * w];
  }, 26, 84);

  window.Body = { MOULDS, Cage, lattice, LX, LY, weights, low, pour, lathe, spoon, REST, N, BX, BY };
})();
