/* paper.js - scissors, glue and folds. Every sheet is an outline cut out of card: a printed front, a plain back and a white cut edge.
   A "panel" is one flat stiff piece with its own place in space; the fold sums that move the panels are in book.js. */
(() => {
  'use strict';
  const S = 1 / 255, hex = c => typeof c === 'number' ? [c >> 16 & 255, c >> 8 & 255, c & 255] : c;
  // a soft closed line through points; a point with a third number is a sharp corner
  function curve(P, step = 5, open) {
    const o = [], n = P.length, at = i => open ? P[Math.max(0, Math.min(n - 1, i))] : P[(i + n) % n];
    for (let i = 0; i < (open ? n - 1 : n); i++) {
      const b = at(i), c = at(i + 1), a = b[2] ? b : at(i - 1), d = c[2] ? c : at(i + 2);
      if (b[2] && c[2]) { o.push([b[0], b[1]]); continue; }
      for (let j = 0; j < step; j++) { const t = j / step, u = t * t, v = u * t; o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v))); }
    }
    if (open) o.push(P[n - 1].slice(0, 2)); return o;
  }
  const disc = (x, y, r, n = 20, ry = r, a0 = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(a0 + i / n * 6.28318), y + ry * Math.sin(a0 + i / n * 6.28318)]);
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  // an arched window
  const arch = (x, y, w, h, n = 7) => { const o = [[x, y], [x + w, y]]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; o.push([x + w / 2 + w / 2 * Math.cos(a), y + h - w / 2 + w / 2 * Math.sin(a)]); } return o; };
  const area = P => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += (P[j][0] - P[i][0]) * (P[j][1] + P[i][1]); return a / 2; };
  const clean = P => P.filter((p, i) => { const q = P[(i + 1) % P.length]; return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 1e-5; });
  // keep what lies on one side of the fold
  function half(P, side) {
    const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = a[0] * side, db = b[0] * side; if (da >= 0) o.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) o.push([0, a[1] + (b[1] - a[1]) * da / (da - db)]); }
    return clean(o);
  }
  function ears(P) {
    const n = P.length, id = P.map((_, i) => i), T = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let guard = n * n;
    let i = 0, miss = 0;
    while (id.length > 3 && guard--) {
      const m = id.length; i %= m; const a = P[id[(i + m - 1) % m]], b = P[id[i]], c = P[id[(i + 1) % m]]; let ok = cr(a, b, c) > (miss > m ? -1e-7 : 1e-9);
      if (ok && miss <= 2 * m) for (let k = 0; k < m; k++) { const p = P[id[k]]; if (p === a || p === b || p === c) continue; if (cr(a, b, p) >= -1e-10 && cr(b, c, p) >= -1e-10 && cr(c, a, p) >= -1e-10 && !((p[0] === a[0] && p[1] === a[1]) || (p[0] === c[0] && p[1] === c[1]) || (p[0] === b[0] && p[1] === b[1]))) { ok = false; break; } }
      if (ok) { T.push(id[(i + m - 1) % m], id[i], id[(i + 1) % m]); id.splice(i, 1); miss = 0; } else { i++; miss++; if (miss > 3 * m) break; }
    }
    if (id.length === 3) T.push(id[0], id[1], id[2]); return T;
  }
  // what a sheet is made of, known by its ink: 2 gold foil, 3 wood (grain along the longer side), 4 cloth, 5 the lampshade, 6 varnish, 7 wood with the grain upwards
  const OF = new Map(); [[2, [0xffd65a, 0xe9b44c, 0xffc24a, 0xe8b978, 0xffdfa2, 0xe2b566, 0xf0bf5a, 0xffd9a0, 0xb0762e]], [3, [0x7a4528, 0x6b3a21, 0x844c2c, 0x71402a, 0x6a3c28, 0x8a5230, 0xb07040, 0x3a1d16, 0x6b3a26, 0xb98148, 0x4a2314, 0x6b371e, 0x2a130d, 0x3b1a12]], [4, [0x7c1420, 0x5a0d16, 0x8c2230, 0x243a63, 0xa83238, 0xf0c987, 0x7c1a28, 0x8a3a1e, 0x9c4322, 0xf0a050]], [5, [0xffc062]], [6, [0xffd23f, 0xf08a1c, 0xb8e04a, 0x0a0810]]].forEach(([m, l]) => l.forEach(c => OF.set(c, m)));
  // 28 bytes a point: place (3 floats), normal (4 bytes), colour + glow (4), panel (float), thickness mark (float)
  function Mesh() {
    const F = [], N = [], C = [], K = [], I = []; let n = 0, panels = 0;
    const v = (x, y, z, nx, ny, nz, c, e, p, m) => { F.push(x, y, z); N.push(nx * 127, ny * 127, nz * 127, 0); C.push(c[0], c[1], c[2], e * 255); K.push(p, m || 0); return n++; };
    const mesh = {
      v, I, panel: () => panels++, get panels() { return panels; }, get count() { return I.length; },
      tri(a, b, c) { I.push(a, b, c); },
      // o: c colour, c2 colour at the top, z glued how far in front, t thickness (0 = printed on), back colour, e glow (0, or .1-1: when it lights), edge colour
      poly(p, P, o = {}) {
        P = clean(P); if (P.length < 3) return; if (area(P) < 0) P = P.slice().reverse(); const T = ears(P), z = o.z || 0, t = o.t === undefined ? .007 : o.t, c = hex(o.c), d = o.c2 === undefined ? c : hex(o.c2), e = o.e || 0;
        let y0 = 1e9, y1 = -1e9; for (const q of P) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } if (o.y0 !== undefined) y0 = o.y0; if (o.y1 !== undefined) y1 = o.y1;
        const col = y => { const k = Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1))); return [0, 1, 2].map(i => c[i] + (d[i] - c[i]) * k); }, b = n;
        let mt = o.m || OF.get(o.c) || 0; if (mt === 3 && o.c !== 0x6a3c28) { let x0 = 1e9, x1 = -1e9; for (const q of P) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); } if (x1 - x0 < y1 - y0) mt = 7; }
        for (const q of P) v(q[0], q[1], z + t, 0, 0, 1, col(q[1]), e, p, mt); for (let i = 0; i < T.length; i++) I.push(b + T[i]);
        if (!t) return; const bk = o.back === undefined ? null : hex(o.back), b2 = n;
        for (const q of P) v(q[0], q[1], z, 0, 0, -1, bk || col(q[1]).map(x => x * .55 + 95), 0, p); for (let i = 0; i < T.length; i += 3) I.push(b2 + T[i], b2 + T[i + 2], b2 + T[i + 1]);
        const w = hex(o.edge === undefined ? 0xf4ead6 : o.edge);
        for (let i = 0; i < P.length; i++) { const a = P[i], q = P[(i + 1) % P.length]; let x = q[1] - a[1], y = a[0] - q[0]; const l = Math.hypot(x, y) || 1; x /= l; y /= l; if (o.fold && Math.abs(a[0]) < 1e-6 && Math.abs(q[0]) < 1e-6) continue; const k = v(a[0], a[1], z, x, y, 0, w, 0, p, 1); v(q[0], q[1], z, x, y, 0, w, 0, p, 1); v(q[0], q[1], z + t, x, y, 0, w, 0, p, 1); v(a[0], a[1], z + t, x, y, 0, w, 0, p, 1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      },
      // an ink line with round-ish ends, printed on
      line(p, P, w, o) { P = clean(P); const L = [], R = []; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = o.taper ? Math.sin(Math.PI * Math.min(.97, Math.max(.03, i / (P.length - 1)))) : 1, x = -(b[1] - a[1]) / l * w / 2 * k, y = (b[0] - a[0]) / l * w / 2 * k; L.push([P[i][0] + x, P[i][1] + y]); R.push([P[i][0] - x, P[i][1] - y]); }
        const c = hex(o.c), z = (o.z || 0) + (o.t || 0) + .0012, b = n; for (let i = 0; i < L.length; i++) { v(R[i][0], R[i][1], z, 0, 0, 1, c, o.e || 0, p); v(L[i][0], L[i][1], z, 0, 0, 1, c, o.e || 0, p); } for (let i = 0; i < L.length - 1; i++) { const k = b + 2 * i; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } },
      // a sheet folded down its middle: `ps` = [left panel, right panel]
      fold(ps, P, o) { for (const s of [-1, 1]) { const h = half(P, s); if (h.length > 2 && Math.abs(area(h)) > 1e-6) mesh.poly(ps[s < 0 ? 0 : 1], h, Object.assign({ fold: 1 }, o)); } },
      fline(ps, P, w, o) { let run = [], s = 0; const out = () => { if (run.length > 1) mesh.line(ps[s < 0 ? 0 : 1], run, w, o); }; for (let i = 0; i < P.length; i++) { const q = P[i], t = q[0] < 0 ? -1 : 1; if (s && t !== s) { const a = P[i - 1], k = a[0] / (a[0] - q[0]), m = [0, a[1] + (q[1] - a[1]) * k]; run.push(m); out(); run = [m]; } s = t; run.push(q); } out(); },
      pack() { const b = new ArrayBuffer(n * 28), f = new Float32Array(b), i8 = new Int8Array(b), u8 = new Uint8Array(b); for (let i = 0; i < n; i++) { const j = i * 7, k = i * 28; f[j] = F[3 * i]; f[j + 1] = F[3 * i + 1]; f[j + 2] = F[3 * i + 2]; for (let q = 0; q < 4; q++) { i8[k + 12 + q] = N[4 * i + q]; u8[k + 16 + q] = Math.max(0, Math.min(255, C[4 * i + q])); } f[j + 5] = K[2 * i]; f[j + 6] = K[2 * i + 1]; } return { data: b, index: new Uint32Array(I), points: n, panels }; }
    };
    return mesh;
  }
  window.Paper = { curve, disc, rect, arch, half, area, Mesh, hex };
})();
