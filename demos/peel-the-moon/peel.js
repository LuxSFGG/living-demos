/* peel.js - the skin as one long ribbon: three rows of points that keep their distances (so it stays a piece of ball and curls by itself), pull, fall, and sink into the sea. */
window.Peel = (() => {
  'use strict';
  const TURNS = 4.4, K = 210, TAU = Math.PI * 2, FULL = TAU * (TURNS + 1.12), DF = FULL / (K - 1), n3 = K * 3, { sin, cos, PI, sqrt, max, min, abs, exp } = Math;
  const wob = a => .075 * sin(3 * a + .4) + .04 * sin(7 * a + 1.9), theta = (ph, w) => PI * min(1, max(0, (ph / TAU + w + wob(ph) - 1) / TURNS));
  const rest = new Float32Array(n3 * 3), p = new Float32Array(n3 * 3), o = new Float32Array(n3 * 3), tex = new Float32Array(K * 3 * 4), free = new Uint8Array(K);
  for (let i = 0; i < K; i++) for (let j = 0; j < 3; j++) { const ph = i * DF, t = theta(ph, j / 2), k = (i * 3 + j) * 3; rest[k] = sin(t) * cos(ph); rest[k + 1] = cos(t); rest[k + 2] = sin(t) * sin(ph); }
  const start = new Int32Array(K), C = []; // [a, b, length, stiffness], in the order from the moon outwards
  const link = (a, b, s, q = 1) => { const x = a * 3, y = b * 3, l = Math.hypot(rest[x] - rest[y], rest[x + 1] - rest[y + 1], rest[x + 2] - rest[y + 2]); C.push([a, b, l * q, s, l]); };
  for (let i = K - 2; i >= 0; i--) { start[i] = C.length; const a = i * 3, b = a + 3; for (let j = 0; j < 3; j++) link(b + j, a + j, 1); link(a, a + 1, 1); link(a + 1, a + 2, 1); link(a, a + 2, .5); link(b, a + 1, .7); link(b + 1, a, .7); link(b + 1, a + 2, .7); link(b + 2, a + 1, .7); if (i + 3 < K) for (let j = 0; j < 3; j++) link(b + j + 6, a + j, .30, .94); if (i + 7 < K) for (const j of [0, 2]) link(b + j + 18, a + j, .11, .80); }
  const A = new Int16Array(C.length), B = new Int16Array(C.length), L = new Float32Array(C.length), S = new Float32Array(C.length); C.forEach((c, i) => { A[i] = c[0]; B[i] = c[1]; L[i] = c[2]; S[i] = c[4] < 1e-4 ? .5 : c[3]; });
  let F = 0, M = null, c0 = [0, 1.5, 0]; const st = { grab: -1, gx: 0, gy: 0, gz: 0, loose: false, wet: [], wind: .0, sink: 1 };
  const put = (k, d) => { const x = rest[k], y = rest[k + 1], z = rest[k + 2]; d[k] = c0[0] + M[0] * x + M[3] * y + M[6] * z; d[k + 1] = c0[1] + M[1] * x + M[4] * y + M[7] * z; d[k + 2] = c0[2] + M[2] * x + M[5] * y + M[8] * z; };
  function reset(m, c) { M = m; c0 = c; F = 0; free.fill(0); st.loose = false; st.grab = -1; for (let k = 0; k < n3; k++) { put(k * 3, p); put(k * 3, o); } }
  function step(dt, front, m, c, t) {
    M = m; c0 = c; F = front; const nf = st.loose ? K : min(K, Math.ceil(F / DF)); st.wet.length = 0;
    // still on the ball: goes where the ball goes
    for (let i = nf; i < K; i++) for (let j = 0; j < 3; j++) { const k = (i * 3 + j) * 3; o[k] = p[k]; o[k + 1] = p[k + 1]; o[k + 2] = p[k + 2]; put(k, p); }
    const sub = 3, h = dt / sub, dr = exp(-h * 1.7);
    for (let s = 0; s < sub; s++) {
      for (let k = 0; k < nf * 3; k++) {
        const q = k * 3, y = p[q + 1], wet = y < 0; let vx = (p[q] - o[q]) * dr, vy = (p[q + 1] - o[q + 1]) * dr, vz = (p[q + 2] - o[q + 2]) * dr; if (wet) { const d = exp(-h * 7); vx *= d; vy *= d; vz *= d; }
        const i = k / 3 | 0, ed = min(1, (nf - i) / 14), wx = st.wind * (1 + .5 * sin(t * 1.963 + i * .07)) * ed; o[q] = p[q]; o[q + 1] = p[q + 1]; o[q + 2] = p[q + 2];
        p[q] += vx + wx * h * h; p[q + 1] += vy + (wet ? -.55 * st.sink : -5.4) * h * h; p[q + 2] += vz + .55 * wx * h * h - max(0, p[q + 2] - (st.front ?? 1.25)) * 26 * h * h;
        if (y >= 0 && p[q + 1] < 0 && k % 3 === 1) st.wet.push(p[q], p[q + 2], abs(vy) / h);
      }
      const from_ = st.loose ? 0 : start[min(K - 2, nf + 7)];
      for (let it = 0; it < 7; it++) {
        if (st.grab >= 0) { const g = st.grab * 3 + 3; for (const [q, w] of [[g, .55], [g - 3, .3], [g + 3, .3]]) { p[q] += (st.gx - p[q]) * w; p[q + 1] += (st.gy - p[q + 1]) * w; p[q + 2] += (st.gz - p[q + 2]) * w; } }
        for (let i = from_; i < A.length; i++) {
          const a = A[i], b = B[i], fa = a < nf * 3, fb = b < nf * 3; if (!fb && !fa) continue; const x = a * 3, y = b * 3; let dx = p[y] - p[x], dy = p[y + 1] - p[x + 1], dz = p[y + 2] - p[x + 2]; const l = sqrt(dx * dx + dy * dy + dz * dz) + 1e-7, e = (l - L[i]) / l * S[i] * (fa && fb ? .5 : 1); dx *= e; dy *= e; dz *= e;
          if (fa) { const w = fb ? 1 : 1; p[x] += dx * w; p[x + 1] += dy * w; p[x + 2] += dz * w; } if (fb) { p[y] -= dx; p[y + 1] -= dy; p[y + 2] -= dz; }
        }
      }
      // it cannot go through the moon
      if (st.solid !== 0) for (let k = 0; k < nf * 3; k++) { const q = k * 3, dx = p[q] - c0[0], dy = p[q + 1] - c0[1], dz = p[q + 2] - c0[2], l = sqrt(dx * dx + dy * dy + dz * dz), i = k / 3 | 0, r = st.solid * (1 + .10 * min(1, (nf - i) / 16)); if (l < r && l > 1e-4) { const e = (r - l) / l * .6; p[q] += dx * e; p[q + 1] += dy * e; p[q + 2] += dz * e; } }
    }
    for (let i = 0; i < K; i++) for (let j = 0; j < 3; j++) { const a = (i * 3 + j) * 3, b = (j * K + i) * 4; tex[b] = p[a]; tex[b + 1] = p[a + 1]; tex[b + 2] = p[a + 2]; }
  }
  return { TURNS, K, FULL, DF, st, p, tex, reset, step, theta, gone: () => { for (let k = 1; k < n3; k += 3) if (p[k * 3 + 1] > -.12) return false; return true; } };
})();
