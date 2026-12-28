/* fish.js - a veil-tailed fish as a spine and sixty loose strands. The strands hang in the water, the skin between them is drawn in water.js.
   All numbers of one fish lie in one block of 64 rows with 16 points each: row 0 is the spine, the others are strands. */
(() => {
  'use strict';
  const { sin, cos, PI, min, max, hypot, atan2, exp, sqrt, abs } = Math, N = 16, ROWS = 64, mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const LEN = .50;                                               // body, nose to root of the tail
  const hgt = s => .086 * (s < .38 ? Math.pow(sin(PI / 2 * clamp(s / .38, 0, 1)), .74) : .25 + .75 * Math.pow(cos(PI / 2 * clamp((s - .38) / .62, 0, 1)), 1.7)) + .003, wid = s => hgt(s) * mix(.60, .34, s);
  // the fins: rows, where they grow on the body, which way, how long
  const FINS = [], S = [];
  const fin = (name, k, f) => { const a = S.length + 1; for (let i = 0; i < k; i++) S.push(Object.assign({ stiff: 1, name, k: i }, f(i / (k - 1), i))); FINS.push({ name, a, b: S.length }); };
  fin('tail', 22, q => ({ s: .965, h: (1 - 2 * q) * .95, a: mix(1.30, -1.42, q), len: .74 * (1 - .20 * Math.pow(abs(q - .5) * 2, 2)) * (1 + .20 * q), droop: .30 }));
  fin('back', 10, q => ({ s: mix(.44, .80, q), h: .92, a: mix(1.35, .62, q), len: mix(.25, .47, sin(q * 1.9)), droop: .10 }));
  fin('belly', 17, q => ({ s: mix(.36, .985, q), h: -.92, a: mix(-1.35, -.72, q), len: mix(.20, .56, Math.pow(q, .8)), droop: .26 }));
  for (const d of [1, -1]) fin('hand', 5, q => ({ s: .27, h: mix(.0, -.35, q), side: d, a: mix(.35, -1.0, q), len: .17 * (1 - .3 * abs(q - .4)), droop: 0, stiff: 5, flap: 1 }));
  for (const d of [1, -1]) fin('foot', 2, q => ({ s: .30 + .035 * q, h: -.95, side: d * .12, a: -1.12 + .10 * q, len: .40 - .05 * q, droop: .25, stiff: 1.6 }));

  function Fish(ph) {
    const D = new Float32Array(ROWS * N * 4), O = new Float32Array(ROWS * N * 4), F = { D, ph, p: [0, .6, 0], v: [0, 0, 0], yaw: 0, pit: 0, g: 1, flare: .75, t: ph, sp: 0, on: 1 };
    const T = [], U = [], V = []; for (let i = 0; i < N; i++) { T.push([1, 0, 0]); U.push([0, 1, 0]); V.push([0, 0, 1]); }
    const seg = () => LEN * F.g / (N - 1);
    function frames() {
      for (let i = 0; i < N; i++) {
        const a = max(0, i - 1) * 4, b = min(N - 1, i + 1) * 4, t = T[i]; let x = D[a] - D[b], y = D[a + 1] - D[b + 1], z = D[a + 2] - D[b + 2], l = hypot(x, y, z) || 1; t[0] = x / l; t[1] = y / l; t[2] = z / l;
        const u = U[i], v = V[i]; let k = t[1]; u[0] = -t[0] * k; u[1] = 1 - t[1] * k; u[2] = -t[2] * k; l = hypot(...u); if (l < .12) { u[0] = -t[0] * .9 - .1 * t[2]; u[1] = .1; u[2] = .2; l = hypot(...u); } u[0] /= l; u[1] /= l; u[2] /= l;
        v[0] = t[1] * u[2] - t[2] * u[1]; v[1] = t[2] * u[0] - t[0] * u[2]; v[2] = t[0] * u[1] - t[1] * u[0];
      }
    }
    const at = [0, 0, 0], dir = [0, 0, 0];
    function root(s) {                                           // where strand s begins and which way it wants to go
      const f = s.s * (N - 1), i = min(N - 2, f | 0), k = f - i, h = hgt(s.s) * F.g, w = wid(s.s) * F.g, sd = s.side || 0, t = T[i], u = U[i], v = V[i]; let a = s.a * (s.flap ? 1 : mix(.42, 1.06, F.flare)), out = sd * .75; if (s.flap) { const b = sin(F.t * 9 + s.k * .5); a += b * .45; out *= .7 + .5 * b; }
      const ca = cos(a), sa = sin(a); for (let c = 0; c < 3; c++) { at[c] = mix(D[i * 4 + c], D[i * 4 + 4 + c], k) + u[c] * h * s.h + v[c] * w * sd * .9; dir[c] = -t[c] * ca + u[c] * sa + v[c] * out; } const l = hypot(...dir); dir[0] /= l; dir[1] /= l; dir[2] /= l;
    }
    F.place = (x, y, z, yaw) => {                               // put it somewhere at rest
      F.p = [x, y, z]; F.v = [0, 0, 0]; F.yaw = yaw; F.pit = 0; const c = cos(yaw), q = sin(yaw); for (let i = 0; i < N; i++) { D[i * 4] = x - c * seg() * i; D[i * 4 + 1] = y; D[i * 4 + 2] = z + q * seg() * i; D[i * 4 + 3] = 1; } frames();
      S.forEach((s, r) => { root(s); const o = (r + 1) * N * 4; for (let j = 0; j < N; j++) for (let k = 0; k < 3; k++) O[o + j * 4 + k] = D[o + j * 4 + k] = at[k] + dir[k] * s.len * F.g * j / (N - 1); });
    };
    // one sixtieth of a second. to = where the head should be, dirv = heading (or none: from the way it moves), pull = how firmly
    F.step = (dt, to, o = {}) => {
      F.t += dt; const pull = o.pull || 9, p = F.p, v = F.v, e = exp(-dt * (o.damp || 4.2)); for (let k = 0; k < 3; k++) { v[k] = (v[k] + (to[k] - p[k]) * pull * dt) * e; p[k] += v[k] * dt; }
      const sp = hypot(...v); F.sp = sp; let yw = atan2(-v[2], v[0]), pt = atan2(v[1], hypot(v[0], v[2]) + .05); if (o.yaw !== undefined) yw = o.yaw; if (o.pit !== undefined) pt = o.pit; const w = o.yaw !== undefined ? 1 : clamp(sp * 5, 0, 1);
      let d = yw - F.yaw; d = ((d + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; F.yaw += clamp(d * 7 * w, -5.5, 5.5) * dt; F.pit += (clamp(pt, -1.2, 1.2) * w - F.pit) * (1 - exp(-dt * 6));
      const cp = cos(F.pit), hx = cos(F.yaw) * cp, hy = sin(F.pit), hz = -sin(F.yaw) * cp, L = seg(), beat = .055 + min(.13, sp * .16); F.w = (F.w || F.ph) + dt * (3.4 + min(9, sp * 11));
      D[0] = p[0]; D[1] = p[1]; D[2] = p[2]; D[3] = F.g; let ax = -hx, ay = -hy, az = -hz;
      for (let i = 1; i < N; i++) {                              // the body follows its own nose
        const a = i * 4, b = a - 4; let x = D[a] - D[b], y = D[a + 1] - D[b + 1], z = D[a + 2] - D[b + 2], l = hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const m = max(o.firm || 0, i < 4 ? .75 : .16), wv = beat * sin(F.w - i * .36) * (i / N) * .9;
        x = mix(x, ax, m) + -az * wv; y = mix(y, ay, m); z = mix(z, az, m) + ax * wv; l = hypot(x, y, z) || 1; x /= l; y /= l; z /= l; D[a] = D[b] + x * L; D[a + 1] = D[b + 1] + y * L; D[a + 2] = D[b + 2] + z * L; D[a + 3] = F.g; ax = x; ay = y; az = z;
      }
      frames(); const flow = o.flow;
      for (let r = 0; r < S.length; r++) {
        const s = S[r]; root(s); const b = (r + 1) * N * 4, L = s.len * F.g * (o.long || 1) / (N - 1); let q = 0;
        D[b] = at[0]; D[b + 1] = at[1]; D[b + 2] = at[2]; D[b + 3] = F.g; const V0 = V[min(N - 1, (s.s * (N - 1)) | 0)], T0 = T[min(N - 1, (s.s * (N - 1)) | 0)];
        for (let j = 1; j < N; j++) {
          const i = b + j * 4, k = j / (N - 1), wv = sin(F.t * 2.3 - k * 5.2 + s.k * .33 + s.a * 1.5) * .55 + sin(F.t * 1.37 - k * 3.1 + s.k * .71 + F.ph) * .45, st = min(.6, .020 * s.stiff + .55 * exp(-k * 10) + (o.firm || 0) * .45);
          for (let c = 0; c < 3; c++) {
            let vel = (D[i + c] - O[i + c]) * .915; O[i + c] = D[i + c]; const rest = at[c] + (dir[c] - T0[c] * k * .35) * s.len * F.g * k - (c === 1 ? s.droop * F.g * k * k * .42 : 0) + V0[c] * wv * .085 * F.g * k;
            D[i + c] += vel + (rest - D[i + c]) * st + (flow ? flow[c] * dt * k * .5 : 0);
          }
          const h = i - 4; let x = D[i] - D[h], y = D[i + 1] - D[h + 1], z = D[i + 2] - D[h + 2]; const l = hypot(x, y, z) || 1e-6, m = L / l; D[i] = D[h] + x * m; D[i + 1] = D[h + 1] + y * m; D[i + 2] = D[h + 2] + z * m; D[i + 3] = F.g;
        }
      }
    };
    F.eye = () => { const i = 1, f = .75, u = U[i], v = V[i], h = hgt(.115) * F.g, w = wid(.115) * F.g, sd = v[2] >= 0 ? 1 : -1; return [0, 1, 2].map(c => mix(D[i * 4 + c], D[i * 4 + 4 + c], f) + u[c] * h * .28 + v[c] * w * .95 * sd).concat(abs(v[2])); };
    F.ax = () => ({ T, U, V }); F.place(0, .6, 0, 0); return F;
  }

  // ---- a fish in one line of the pen: every stroke a list of points, nose to the right
  const STROKES = [
    [[.47, .005], [.40, .055], [.28, .095], [.14, .10], [.02, .07], [-.08, .03], [-.17, .035], [-.27, .13], [-.40, .235], [-.505, .24], [-.49, .15], [-.43, .07], [-.50, .02], [-.525, -.07], [-.46, -.09], [-.52, -.185], [-.47, -.255], [-.36, -.19], [-.25, -.07], [-.16, -.015], [-.06, -.05], [.08, -.095], [.24, -.095], [.37, -.055], [.465, -.012], [.42, -.018]],
    [[.13, .10], [.07, .20], [-.05, .265], [-.18, .25], [-.14, .19], [-.15, .13], [-.08, .085], [-.02, .058]],
    [[.12, -.10], [.04, -.21], [-.09, -.30], [-.20, -.285], [-.15, -.21], [-.17, -.14], [-.09, -.075], [-.04, -.055]],
    [[.262, .078], [.225, .03], [.228, -.03], [.262, -.075]],
    [[.19, .0], [.10, -.028], [.055, -.075], [.115, -.062], [.185, -.022]],
    [[.366, .031], [.356, .038], [.347, .030], [.355, .021], [.365, .027], [.357, .033]]
  ];
  function line(strokes, step = .0105) {                         // smooth points along all strokes: x, y, length so far, thickness
    const out = []; let far = 0;
    strokes.forEach((q, si) => { let last = null, tot = 0; const pts = []; for (let i = 0; i < q.length - 1; i++) { const a = q[max(0, i - 1)], b = q[i], c = q[i + 1], d = q[min(q.length - 1, i + 2)], n = max(2, Math.ceil(hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let j = 0; j < n + (i === q.length - 2 ? 1 : 0); j++) { const t = j / n, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t), p = [f(0), f(1)]; if (last) tot += hypot(p[0] - last[0], p[1] - last[1]); last = p; pts.push([p[0], p[1], tot]); } }
      const wd = si === strokes.length - 1 && strokes === STROKES ? 1.9 : 1; for (const p of pts) { const k = p[2] / (tot || 1); out.push({ x: p[0], y: p[1], l: far + p[2], w: wd * (.45 + .55 * sin(PI * clamp(k, .04, .96))) * (.80 + .28 * sin(k * 17 + si * 2)), s: si, e: 0 }); } far += tot + .30; out[out.length - 1].e = 1; });
    out.len = far; return out;
  }
  window.InkFish = { Fish, S, FINS, N, ROWS, LEN, hgt, wid, line, STROKES, mix, clamp, ss };
})();
