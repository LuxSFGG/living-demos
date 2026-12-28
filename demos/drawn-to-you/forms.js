/* forms.js - what the fluid becomes. Every form is one skin, pulled in from the edge of the pool and up over the sculpture: a line drawn from the rim to the top (v, 0 to 1), carried round (a, 0 to 1), and then bent.
   Forms(U, V) -> list of { S, body, rows, lay(out, t, k) }. Sizes in units of about 10 cm. */
window.Forms = (U, V) => {
  'use strict';
  const { PI, sin, cos, abs, min, max, sqrt, exp, hypot, pow } = Math, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const POOL = .055;
  /* a smooth line through the points, cut into V equal steps */
  function trace(pts) {
    const q = [], n = pts.length, P = i => pts[cl(i, 0, n - 1)];
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 40; k++) { const t = k / 40, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); q.push([max(0, f(0)), f(1)]); }
    q.push(pts[n - 1]); const s = [0]; for (let i = 1; i < q.length; i++) s.push(s[i - 1] + hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const S = s[s.length - 1], r = new Float32Array(V), y = new Float32Array(V); let j = 0; for (let i = 0; i < V; i++) { const w = i / (V - 1) * S; while (j < s.length - 2 && s[j + 1] < w) j++; const t = (w - s[j]) / (s[j + 1] - s[j] || 1); r[i] = q[j][0] + (q[j + 1][0] - q[j][0]) * t; y[i] = q[j][1] + (q[j + 1][1] - q[j][1]) * t; } r[V - 1] = 0; return { S, r, y };
  }
  // sines and cosines of every column, and of three, seven and three and a half times round: worked out once. A wave that travels is then two multiplications for a point
  const wheel = m => { const c = new Float64Array(U + 1), s = new Float64Array(U + 1); for (let i = 0; i <= U; i++) { c[i] = cos(m * i / U * 2 * PI); s[i] = sin(m * i / U * 2 * PI); } return [c, s]; }, [CA, SA] = wheel(1), [C3, S3] = wheel(3), [C35, S35] = wheel(3.5), [C7, S7] = wheel(7);
  const rim = R => [[R, 0], [R - .012, .028], [R - .05, POOL]], ball = (cy, R, a0, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (PI / 2 - a0) * i / n; return [R * cos(a), cy + R * sin(a)]; });
  const LIST = [
    { name: 'spire', R: 1.2, pts: [[.95, POOL], [.62, .07], [.47, .15], [.385, .34], [.40, .55], [.33, .76], [.335, .95], [.25, 1.16], [.25, 1.34], [.165, 1.54], [.15, 1.70], [.075, 1.92], [.03, 2.08], [0, 2.14]],
      row(y, r, t) { const w = sm(.08, .3, y) * (1 - .5 * sm(1.6, 2.1, y)), q = t * .55 - y * 6.2, c = .17 * w * cos(q), s = .17 * w * sin(q); return (p, u) => { const f = 1 + C3[u] * c - S3[u] * s; p[0] = CA[u] * r * f; p[1] = y; p[2] = SA[u] * r * f; }; },
      fur(y, a, t, r) { const w = sm(.10, .26, y), h = .5 + .5 * cos(3 * a - y * 6.2 + t * .55); return w * (.012 + .115 * h * h * h * (1 - .45 * sm(1.3, 2, y))); } },
    { name: 'crown', R: 1.2, pts: [[.95, POOL], [.60, .07], [.36, .13], [.235, .30], [.26, .50], [.42, .72], [.57, .95], [.64, 1.18], [.665, 1.36], [.61, 1.40], [.55, 1.22], [.45, 1.0], [.25, .86], [0, .82]],
      row(y, r, t, v) { const E = exp(-pow((v - this.top) / .062, 2)), m = .03 * sm(.5, 1.2, y), c = m * cos(t * .8), s = m * sin(t * .8), cg = cos(t * .10), sg = sin(t * .10); return (p, u) => { const h = abs(C35[u] * cg - S35[u] * sg), g = h * h * h * h * h * E, f = 1 + g * .20; p[0] = CA[u] * r * f; p[1] = y + g * .56 + S3[u] * c + C3[u] * s; p[2] = SA[u] * r * f; }; },
      fur(y, a, t, r, v) { const g = pow(abs(cos(a * 3.5 + t * .10)), 3.); return v < this.top ? sm(.2, .5, y) * (.028 + .085 * g * sm(.6, 1.3, y)) * (1 - .75 * sm(this.top - .035, this.top, v)) : .012; } },
    { name: 'heart', R: 1.18, pts: [[.95, POOL], [.55, .07], [.25, .14], [.115, .34], [.105, .47], ...ball(1.2, .66, -1.36, 13)],
      row(y, r, t, v, k) { const h = sm(.42, .62, y), b = 1 + .075 * k.beat, Y = (y - 1.2) / .66; return (p, u) => { const x = CA[u] * r, z = SA[u] * r, X = x / .66, l = sqrt(X * X + .012), hy = Y * 1.05 - .12 + l * .74 * (1 - .22 * l) + .06 * z; p[0] = x + (x * 1.04 * b - x) * h; p[1] = y + (1.13 + hy * .66 * b - y) * h; p[2] = z + (z * .68 * b - z) * h; }; },
      fur(y, a, t) { return .006 + .030 * sm(.5, .8, y); } },
    { name: 'dancer', R: 1.2, pts: [[.95, POOL], [.5, .065], [.22, .10], [.125, .22], [.13, .34], [.34, .40], [.66, .405], [.735, .45], [.62, .56], [.40, .74], [.235, .93], [.135, 1.10], [.125, 1.17], [.175, 1.30], [.205, 1.42], [.20, 1.50], [.13, 1.56], [.062, 1.60], [.058, 1.66], [.10, 1.715], [.128, 1.79], [.118, 1.87], [.085, 1.925], [.06, 1.95], [.062, 1.985], [0, 2.03]],
      row(y, r, t, v, k) {
        const sk = sm(.98, .5, y) * sm(.33, .40, y), q7 = y * 5 - t * 2.4, c7 = cos(q7) * .13, s7 = sin(q7) * .13, q3 = 1 - t * 1.7, c3 = cos(q3) * .07, s3 = sin(q3) * .07, cu = .075 * cos(t * 2.1), su = .075 * sin(t * 2.1), body = sm(1.0, 1.15, y), flat = 1 - .30 * body * sm(1.62, 1.52, y);
        const sway = sin(t * 1.5) * .085 * sm(.2, 1.1, y) - sin(t * 1.5) * .05 * sm(1.2, 1.9, y), turn = cos(t * 1.1) * .03 * sm(.3, 1.2, y), row = exp(-pow((v - this.sh) / .021, 2));
        return (p, u) => { const fold = C7[u] * c7 - S7[u] * s7 + C3[u] * c3 - S3[u] * s3, f = 1 + sk * fold + sk * .10 * k.swing, up = sk * (C3[u] * cu + S3[u] * su + .05 * k.swing), x = CA[u] * r * f, z = SA[u] * r * f * flat, a = u / U * 2 * PI;
        // two arms are drawn out of the shoulders and up over the head
        let ax = 0, ay = 0, az = 0; if (row > .01) for (const s of [0, PI]) { const d = abs(((a - s) % (2 * PI) + 3 * PI) % (2 * PI) - PI), w = row * exp(-pow(d / .30, 2)); if (w > .01) { const e = s ? -1 : 1, q = w * PI * .80; ax += e * .40 * sin(q); ay += .62 * w * w + .10 * sin(q); az += .10 * sin(q) * (s ? 1 : -1); } }
        p[0] = x + ax + sway; p[1] = y + up + ay; p[2] = z + az + turn; }; },
      fur(y, a, t, r) { return r > .28 && y > .37 ? .018 + .075 * sm(.75, .42, y) * (.6 + .4 * cos(7 * a + y * 5 - t * 2.4)) : y > 1.9 ? .012 : .0; } },
    // the pool itself, while the drums gather: it heaves up in the middle, and lies down again for the breath before the drop
    { name: 'pool', R: 1.2, pts: [[.95, POOL], [.7, .06], [.45, .064], [.2, .067], [0, .068]],
      row(y, r, t, v, k) { const m = k.mound || 0, e = exp(-r * r * 9), q = r * (1 - .25 * m * e), c = .10 * cos(t * 9), s = .10 * sin(t * 9); return (p, u) => { p[0] = CA[u] * q; p[1] = y + m * e * (1 + S3[u] * c + C3[u] * s); p[2] = SA[u] * q; }; }, fur() { return 0; } }
  ];
  const flat = trace([...rim(1.42), [1.1, POOL], [.7, POOL], [.35, POOL], [0, POOL]]);
  const p = [0, 0, 0];
  return LIST.map(F => {
    const T = trace([...rim(F.R), ...F.pts]); let b = 0; while (b < V && T.y[b] < .16) b++; F.body = b / (V - 1); F.S = T.S;
    let m = 0; for (let i = 0; i < V; i++) if (T.y[i] > T.y[m]) m = i; F.top = m / (V - 1); m = 0; for (let i = 0; i < V; i++) if (abs(T.y[i] - 1.475) < abs(T.y[m] - 1.475)) m = i; F.sh = m / (V - 1); F.r = T.r; F.y = T.y;
    /* rows of spikes: as many round each row as fit, every other row set off by half */
    const D = .098, J = min(63, Math.round(T.S / D)), rows = []; for (let j = 0; j < J; j++) { const i = Math.round((j + .5) / J * (V - 1)), r = T.r[i]; rows.push({ v: (j + .5) / J, r: max(r, .012), y: T.y[i], n: max(1, min(95, Math.round(2 * PI * r / D))), off: j % 2 ? .5 : 0 }); } F.J = J; F.D = T.S / J; F.rows = rows;
    /* the skin at this moment. rise: 0 a still pool, 1 standing; the top is pulled up first, so that it climbs like something drawn up by a magnet */
    F.lay = (out, t, k) => {
      const lift = k.rise; let o = 0;
      for (let i = 0; i < V; i++) {
        const v = i / (V - 1), late = cl((v - F.body) / (1 - F.body)), e = lift >= 1 ? 1 : sm(0, 1, cl(lift * 1.55 - .55 * (1 - late * late))), over = lift < 1 ? sin(cl(lift) * PI) * .16 * late : 0, r = T.r[i], y = T.y[i], fr = flat.r[i], fy = flat.y[i], bend = e > 0 ? F.row(y, r, t, v, k) : null; p[0] = p[1] = p[2] = 0;
        for (let u = 0; u < U; u++, o += 4) { if (bend) bend(p, u); const c = fr * CA[u], s = fr * SA[u]; out[o] = c + (p[0] - c) * e; out[o + 1] = fy + (p[1] * (1 + over) - fy) * e; out[o + 2] = s + (p[2] - s) * e; }
      }
    }; return F;
  });
};
