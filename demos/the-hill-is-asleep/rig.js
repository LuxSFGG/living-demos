/* rig.js - bones, legs that find the ground, and the skin that follows them. Dog space: x forward, y up, z to its right. */
(() => {
  'use strict';
  const D = window.DOG, bin = Uint8Array.from(atob(D.raw), c => c.charCodeAt(0)).buffer, n = D.n; D.raw = ''; let o = 0;
  const take = (T, k) => { const a = new T(bin.slice(o, o + k * T.BYTES_PER_ELEMENT)); o += k * T.BYTES_PER_ELEMENT; return a; };
  const qp = take(Uint16Array, n * 3), tri = take(Uint16Array, D.t * 3), bi = take(Uint8Array, n * 4), bw = take(Uint8Array, n * 4), fl = take(Int8Array, n * 3), pr = take(Uint8Array, n * 4);
  const bind = new Float32Array(n * 3), W = 128, H = Math.ceil(n / W), pos = new Float32Array(W * H * 4), nrm = new Float32Array(W * H * 4), stroke = new Float32Array(W * H * 4), bnrm = new Float32Array(n * 3), wt = new Float32Array(n * 4);
  for (let i = 0; i < n * 3; i++) bind[i] = D.lo[i % 3] + qp[i] / 65535 * (D.hi[i % 3] - D.lo[i % 3]); for (let i = 0; i < n * 4; i++) wt[i] = bw[i] / 255;
  const B = D.bones, NB = B.length, ix = {}; B.forEach((b, i) => ix[b[0]] = i); const J = B.map(b => [b[2], b[3], b[4]]);
  // small matrices, 9 numbers, row by row
  const mul = (a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; };
  const app = (a, v) => [a[0] * v[0] + a[1] * v[1] + a[2] * v[2], a[3] * v[0] + a[4] * v[1] + a[5] * v[2], a[6] * v[0] + a[7] * v[1] + a[8] * v[2]];
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const frame = (d, side) => { d = unit(d); const s = unit(add(side, d, -dot(side, d))), u = cross(s, d); return [d[0], u[0], s[0], d[1], u[1], s[1], d[2], u[2], s[2]]; };
  const tr = a => [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]];
  const R = new Array(NB), P = new Array(NB), M = new Float32Array(NB * 12), up = [0, 1, 0];
  const LEG = {}; for (const s of ['L', 'R']) { const g = (a, b) => { const v = sub(J[ix[b + s]], J[ix[a + s]]); return { l: len(v), Ft: tr(frame(v, [0, 0, 1])) }; }; LEG[s] = { fa: g('fa', 'fb'), fb: g('fb', 'fc'), ha: g('ha', 'hb'), hb: g('hb', 'hc'), hc: g('hc', 'hd') }; }
  function two(A, T, l1, l2, pole) {                          // knee or elbow: where it must be so that both bones fit
    let d = sub(T, A), L = len(d); const mx = (l1 + l2) * .998; if (L > mx) { T = add(A, d, mx / L); d = sub(T, A); L = mx; } if (L < Math.abs(l1 - l2) + .05) L = Math.abs(l1 - l2) + .05; const u = unit(d), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), p = unit(add(pole, u, -dot(pole, u)));
    return [add(add(A, u, a), p, h), T];
  }
  function pose(q) {                                           // q: see main.js, POSES
    const put = (nm, Rl) => { const i = ix[nm], p = B[i][1], r = mul(R[p], Rl); R[i] = r; P[i] = add(P[p], app(R[p], sub(J[i], J[p]))); return r; };
    const Y = ry(q.yaw), Rb = mul(mul(Y, rz(q.pit)), rx(q.rol)), O = [q.x, q.y, q.z]; R[0] = Rb; P[0] = add(app(Y, [J[0][0], J[0][1], 0]), O);
    const S = mul(ry(q.spy), rz(q.sp)); put('sp1', S); put('sp2', S); put('chest', S);
    put('nk1', mul(ry(q.nY * .42), rz(q.nP * .5))); put('nk2', mul(ry(q.nY * .38), rz(q.nP * .5))); put('head', mul(mul(ry(q.nY * .20 + q.hY), rz(q.hP)), rx(q.hT))); put('jaw', rz(-q.jaw));
    for (const [s, z] of [['L', -1], ['R', 1]]) { const e = s === 'L' ? q.eL : q.eR; put('ear' + s, mul(rx(z * (-.05 - e * .9 - q.eS)), rz(q.eF))); put('eat' + s, mul(rx(z * (e * .5 - q.eS * .8)), rz(q.eF * .8))); }
    for (let i = 0; i < 6; i++) put('tl' + i, mul(ry(q.tY * (.5 + i * .16) + q.wag * (.4 + i * .1)), rz(-q.tP * (i ? .55 : 1) * (1 - i * .12))));
    for (const [s, z] of [['L', -1], ['R', 1]]) {
      const G = LEG[s], ch = R[ix.chest], f = q['f' + s], h = q['h' + s], C = ix.chest, side = v => app(mul(Y, rx(0)), v); let i, K, T;
      i = ix['fa' + s]; P[i] = add(P[C], app(ch, sub(J[i], J[C]))); let ft = add(app(Y, [f[0], f[1], f[2]]), O); ft[1] = f[1]; let Rf = mul(Y, rz(f[3])); let wr = add(ft, app(Rf, [0, .85, 0]));
      [K, T] = two(P[i], wr, G.fa.l, G.fb.l, app(Y, [-1, -.25, z * .12])); const sd = app(Rb, [0, 0, 1]); R[i] = mul(frame(sub(K, P[i]), sd), G.fa.Ft); P[ix['fb' + s]] = K; R[ix['fb' + s]] = mul(frame(sub(T, K), sd), G.fb.Ft); P[ix['fc' + s]] = T; R[ix['fc' + s]] = Rf;
      i = ix['ha' + s]; P[i] = add(P[0], app(Rb, sub(J[i], J[0]))); ft = add(app(Y, [h[0], h[1] + .5, h[2]]), O); ft[1] = h[1] + .5; Rf = mul(Y, rz(h[3])); const hk = add(ft, app(mul(Y, rz(h[4])), [-.30, 1.25, 0]));
      [K, T] = two(P[i], hk, G.ha.l, G.hb.l, app(Y, [1, .25, z * (h[5] || .15)])); R[i] = mul(frame(sub(K, P[i]), sd), G.ha.Ft); P[ix['hb' + s]] = K; R[ix['hb' + s]] = mul(frame(sub(T, K), sd), G.hb.Ft); P[ix['hc' + s]] = T; const f2 = add(T, app(mul(Y, rz(h[4])), [.30, -1.25, 0])); R[ix['hc' + s]] = mul(frame(sub(f2, T), sd), G.hc.Ft); P[ix['hd' + s]] = f2; R[ix['hd' + s]] = Rf;
    }
    for (let i = 0; i < NB; i++) { const r = R[i], t = sub(P[i], app(r, J[i])); M.set([r[0], r[1], r[2], t[0], r[3], r[4], r[5], t[1], r[6], r[7], r[8], t[2]], i * 12); }
  }
  function normals(src, st, dst, sd) {
    for (let i = 0; i < n * sd; i += sd) dst[i] = dst[i + 1] = dst[i + 2] = 0;
    for (let k = 0; k < tri.length; k += 3) { const a = tri[k], b = tri[k + 1], c = tri[k + 2], A = a * st, Bq = b * st, C = c * st, ux = src[Bq] - src[A], uy = src[Bq + 1] - src[A + 1], uz = src[Bq + 2] - src[A + 2], vx = src[C] - src[A], vy = src[C + 1] - src[A + 1], vz = src[C + 2] - src[A + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const i of [a, b, c]) { const q = i * sd; dst[q] += x; dst[q + 1] += y; dst[q + 2] += z; } }
    for (let i = 0; i < n * sd; i += sd) { const l = 1 / (Math.hypot(dst[i], dst[i + 1], dst[i + 2]) || 1); dst[i] *= l; dst[i + 1] *= l; dst[i + 2] *= l; }
  }
  normals(bind, 3, bnrm, 3); for (let i = 0; i < n; i++) nrm[i * 4 + 3] = pr[i * 4 + 2] / 255;
  function skin(br) {
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, i4 = i * 4, g = br * pr[i4 + 3] / 255, X = bind[i3] + bnrm[i3] * g, Y = bind[i3 + 1] + bnrm[i3 + 1] * g, Z = bind[i3 + 2] + bnrm[i3 + 2] * g; let x = 0, y = 0, z = 0;
      for (let k = 0; k < 4; k++) { const w = wt[i4 + k]; if (w < .004) break; const m = bi[i4 + k] * 12; x += w * (M[m] * X + M[m + 1] * Y + M[m + 2] * Z + M[m + 3]); y += w * (M[m + 4] * X + M[m + 5] * Y + M[m + 6] * Z + M[m + 7]); z += w * (M[m + 8] * X + M[m + 9] * Y + M[m + 10] * Z + M[m + 11]); }
      pos[i4] = x; pos[i4 + 1] = y; pos[i4 + 2] = z;
    }
    normals(pos, 4, nrm, 4);
  }
  // a place on the animal that things can stand on: weights of the skin round it
  function anchor(x, z) {
    let top = -9, s = 0; const a = { w: new Float32Array(NB), b: 0, p: [x, 0, z] }; for (let i = 0; i < n; i++) { const i3 = i * 3; if (bnrm[i3 + 1] > .2 && bind[i3 + 1] > top && Math.abs(bind[i3] - x) < .25 && Math.abs(bind[i3 + 2] - z) < .25) top = bind[i3 + 1]; }
    let y = 0; for (let i = 0; i < n; i++) { const i3 = i * 3, d = (bind[i3] - x) ** 2 + (bind[i3 + 2] - z) ** 2; if (d > .2 || bind[i3 + 1] < top - .5 || bnrm[i3 + 1] < .1) continue; const w = (.2 - d) ** 2; s += w; y += w * (bind[i3 + 1] - (bnrm[i3] * (x - bind[i3]) + bnrm[i3 + 2] * (z - bind[i3 + 2])) / Math.max(.5, bnrm[i3 + 1])); a.b += w * pr[i * 4 + 3] / 255; for (let k = 0; k < 4; k++) a.w[bi[i * 4 + k]] += w * wt[i * 4 + k]; }
    if (s) { a.p[1] = y / s; a.b /= s; for (let i = 0; i < NB; i++) a.w[i] /= s; } return a;
  }
  function stand(a, br, out) {                                 // -> 4x4 for the graphics card: things keep their own shape, they only ride along
    const m = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let b = 0; b < NB; b++) { const w = a.w[b]; if (w > .002) for (let i = 0; i < 12; i++) m[i] += w * M[b * 12 + i]; }
    const p = [a.p[0], a.p[1] + br * a.b, a.p[2]], f = unit([m[0], m[4], m[8]]); let u = [m[1], m[5], m[9]]; u = unit(add(u, f, -dot(u, f))); const s = cross(f, u); out = out || new Float32Array(16);
    out.set([f[0], f[1], f[2], 0, u[0], u[1], u[2], 0, s[0], s[1], s[2], 0, m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3], m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7], m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11], 1]); return out;
  }
  const at = (bone, p) => { const m = ix[bone] * 12; return [0, 4, 8].map(k => M[m + k] * p[0] + M[m + k + 1] * p[1] + M[m + k + 2] * p[2] + M[m + k + 3]); };
  const boneM = (bone, p, out) => { const m = ix[bone] * 12, q = at(bone, p); (out = out || new Float32Array(16)).set([M[m], M[m + 4], M[m + 8], 0, M[m + 1], M[m + 5], M[m + 9], 0, M[m + 2], M[m + 6], M[m + 10], 0, q[0], q[1], q[2], 1]); return out; };
  function hit(o, d) {                                         // where a line from the eye meets the skin
    let best = 1e9, bk = -1; for (let k = 0; k < tri.length; k += 3) { const A = tri[k] * 4, Bq = tri[k + 1] * 4, C = tri[k + 2] * 4, ax = pos[A], ay = pos[A + 1], az = pos[A + 2], e1x = pos[Bq] - ax, e1y = pos[Bq + 1] - ay, e1z = pos[Bq + 2] - az, e2x = pos[C] - ax, e2y = pos[C + 1] - ay, e2z = pos[C + 2] - az, px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (det < 1e-9) continue; const tx = o[0] - ax, ty = o[1] - ay, tz = o[2] - az, u = tx * px + ty * py + tz * pz; if (u < 0 || u > det) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = d[0] * qx + d[1] * qy + d[2] * qz; if (v < 0 || u + v > det) continue; const t = (e2x * qx + e2y * qy + e2z * qz) / det; if (t > 0 && t < best) { best = t; bk = k; } }
    return bk < 0 ? null : { t: best, p: add(o, d, best), v: tri[bk], x: bind[tri[bk] * 3], y: bind[tri[bk] * 3 + 1] };
  }
  // grass blades: thrown evenly over the skin, always the same ones
  function blades(N, seed = 5) {
    const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, cum = new Float32Array(D.t); let s = 0; const E = [4.98, 8.02, .56];
    for (let k = 0; k < D.t; k++) { const a = tri[k * 3] * 3, b = tri[k * 3 + 1] * 3, c = tri[k * 3 + 2] * 3, u = [0, 1, 2].map(i => bind[b + i] - bind[a + i]), v = [0, 1, 2].map(i => bind[c + i] - bind[a + i]); let ar = len(cross(u, v)); const x = (bind[a] + bind[b] + bind[c]) / 3; if (x > 3.4) ar *= 1.7; if (Math.abs(bind[a + 2]) > .55 && bind[a + 1] < 3.2) ar *= 1.25; s += ar; cum[k] = s; }
    const buf = new ArrayBuffer(N * 20), u16 = new Uint16Array(buf), i16 = new Int16Array(buf), u8 = new Uint8Array(buf);
    for (let i = 0; i < N; i++) {
      const r = rnd() * s; let lo = 0, hi = D.t - 1; while (lo < hi) { const m = lo + hi >> 1; cum[m] < r ? lo = m + 1 : hi = m; } const t = lo * 3, a = tri[t], b = tri[t + 1], c = tri[t + 2]; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, mix = (A, st, k) => A[a * st + k] * w + A[b * st + k] * u + A[c * st + k] * v;
      const e1 = [0, 1, 2].map(q => bind[b * 3 + q] - bind[a * 3 + q]), e2 = [0, 1, 2].map(q => bind[c * 3 + q] - bind[a * 3 + q]), f = [0, 1, 2].map(q => mix(fl, 3, q) / 127), d11 = dot(e1, e1), d12 = dot(e1, e2), d22 = dot(e2, e2), g1 = dot(f, e1), g2 = dot(f, e2), dt = d11 * d22 - d12 * d12 || 1e-9, A = (g1 * d22 - g2 * d12) / dt, Bc = (g2 * d11 - g1 * d12) / dt;
      const p = [0, 1, 2].map(q => mix(bind, 3, q)); let L = mix(pr, 4, 0); const ey = Math.hypot(p[0] - E[0], p[1] - E[1], Math.abs(p[2]) - E[2]); if (ey < .62) L *= Math.max(.25, (ey - .15) / .47); const nz = Math.hypot(p[0] - 6.4, p[1] - 7.5, p[2]); if (nz < .27) L = 0; else if (nz < .6) L *= .55; const hx = p[0] + 1.2, hz = p[2] + .1; if (p[1] > 5) { const dh = Math.max(Math.abs(hx) / .95, Math.abs(hz + (hz < 0 ? .25 : 0)) / .80); L *= Math.min(1, .34 + Math.max(0, dh - .95) * 1.3); if (p[0] > -1.4 && p[0] < .7 && p[2] < -.35 && p[2] > -.72) L *= .38; } if (mix(pr, 4, 2) > 90) L = 0;
      u16[i * 10] = a; u16[i * 10 + 1] = b; u16[i * 10 + 2] = c; u16[i * 10 + 3] = rnd() * 65535; i16[i * 10 + 4] = Math.max(-32000, Math.min(32000, A * 2000)); i16[i * 10 + 5] = Math.max(-32000, Math.min(32000, Bc * 2000)); const j = i * 20 + 12; u8[j] = u * 255; u8[j + 1] = v * 255; u8[j + 2] = rnd() * 255; u8[j + 3] = rnd() * 255; u8[j + 4] = L; u8[j + 5] = mix(pr, 4, 1); u8[j + 6] = rnd() * 255; u8[j + 7] = p[0] < 2.9 && p[1] > 4.9 && L > 30 && rnd() < .011 ? 255 : Math.max(0, Math.min(1, (p[1] - 4.1 - Math.max(0, p[0] - 1.7) * 2.2 - Math.max(0, -3.4 - p[0]) * 1.2) / 1.5)) * 200;
    }
    return buf;
  }
  window.Rig = { n, tri, bind, bnrm, pos, nrm, stroke, pr, W, H, pose, skin, anchor, stand, at, boneM, hit, blades, ix, v: { sub, add, dot, cross, len, unit } };
})();
