/* words.js - "Merry Christmas" in a hand of our own: the path of a pen, letter by letter, so that a light can truly write it. x-height 1, baseline 0; the pen leans and presses on the way down.
   Words() -> { lines: [{ pts: [x, y, width, length so far] ..., w, len }] } ; a gap in the line is a lifted pen (width -1). */
window.Words = () => {
  'use strict';
  // each letter: how wide it is, the pen's path (a point given twice is a sharp turn), and what is added when the word is done
  const A = {
    M: [2.02, [[-.62, 1.55], [-.80, 1.95], [-.42, 2.30], [-.02, 1.95], [-.02, 1.1], [-.12, .3], [-.42, -.04], [-.66, .22], [-.40, .42], [-.02, .62], [.36, 1.5], [.62, 2.34], [.62, 2.34], [.66, 1.4], [.66, .06], [.66, .06], [.92, 1.0], [1.24, 1.86], [1.46, 2.30], [1.46, 2.30], [1.48, 1.3], [1.50, .40], [1.68, .0], [2.02, .24]]],
    C: [1.62, [[1.02, 1.62], [.82, 1.86], [1.02, 2.20], [1.34, 2.02], [1.20, 2.36], [.70, 2.34], [.18, 1.80], [.0, 1.0], [.20, .22], [.72, -.04], [1.24, .10], [1.62, .24]]],
    e: [.78, [[0, .24], [.30, .42], [.55, .74], [.42, 1.0], [.18, .80], [.12, .36], [.36, .0], [.78, .24]]],
    r: [.98, [[0, .24], [.24, .74], [.34, 1.14], [.40, .96], [.60, .94], [.66, .74], [.60, .28], [.72, .0], [.98, .24]]],
    y: [1.0, [[0, .24], [.20, .78], [.30, 1.0], [.27, .5], [.38, .05], [.60, .12], [.80, .55], [.90, 1.0], [.90, 1.0], [.86, .3], [.76, -.6]]],
    h: [1.12, [[0, .24], [.34, .84], [.64, 1.80], [.58, 2.32], [.38, 2.12], [.26, 1.2], [.20, .0], [.20, .0], [.30, .58], [.54, .98], [.74, .80], [.70, .30], [.84, .0], [1.12, .24]]],
    i: [.68, [[0, .24], [.20, .66], [.30, 1.0], [.26, .42], [.38, .0], [.68, .24]], [[[.40, 1.46], [.43, 1.40]]]],
    s: [.86, [[0, .24], [.26, .66], [.42, 1.14], [.44, .84], [.60, .46], [.50, .06], [.22, .02], [.14, .16], [.14, .16], [.46, .02], [.86, .24]]],
    t: [.80, [[0, .24], [.24, .92], [.42, 1.78], [.42, 1.78], [.34, .9], [.32, .30], [.46, .0], [.80, .24]], [[[-.02, 1.22], [.36, 1.30], [.82, 1.24]]]],
    m: [1.60, [[0, .24], [.18, .80], [.32, .98], [.36, .60], [.30, .0], [.30, .0], [.40, .58], [.62, .98], [.76, .74], [.70, .0], [.70, .0], [.80, .58], [1.02, .98], [1.18, .74], [1.13, .28], [1.28, .0], [1.60, .24]]],
    a: [1.10, [[0, .24], [.34, .74], [.68, .96], [.68, .96], [.38, 1.0], [.13, .52], [.26, .02], [.54, .30], [.72, .98], [.72, .98], [.70, .40], [.82, .0], [1.10, .24]]] };
  const END = { Merry: [[.50, -1.24], [.14, -1.10], [.30, -.66], [1.1, -.30], [2.6, -.42], [4.2, -.02]].map((p, i) => p), Christmas: [[1.1, .52], [2.0, .62], [2.9, .12]] };
  const LEAN = .36, spline = p => { const o = [], n = p.length; for (let i = 0; i < n - 1; i++) { const b = p[i], c = p[i + 1]; if (b[0] === c[0] && b[1] === c[1]) continue; const same = (q, r) => q && r && q[0] === r[0] && q[1] === r[1]; const a = !i || same(p[i - 1], b) ? [2 * b[0] - c[0], 2 * b[1] - c[1]] : p[i - 1], d = i + 2 >= n || same(p[i + 2], c) ? [2 * c[0] - b[0], 2 * c[1] - b[1]] : p[i + 2];
    // centripetal: no overshoot in tight turns
    const T = (u, v) => Math.sqrt(Math.hypot(u[0] - v[0], u[1] - v[1])) || 1e-3, t1 = T(a, b), t2 = t1 + T(b, c), t3 = t2 + T(c, d), L = (u, v, x, y, t) => [0, 1].map(k => u[k] * (y - t) / (y - x) + v[k] * (t - x) / (y - x)); for (let k = 0; k < 14; k++) { const t = t1 + (t2 - t1) * k / 14, q = L(a, b, 0, t1, t), r = L(b, c, t1, t2, t), s = L(c, d, t2, t3, t), e = L(q, r, 0, t2, t), f = L(r, s, t1, t3, t); o.push(L(e, f, t1, t2, t)); } } o.push(p[n - 1]); return o; };
  const write = word => {
    let x = 0; const main = [], later = []; for (const ch of word) { const [w, p, add] = A[ch], last = main[main.length - 1]; p.forEach((q, i) => { const z = [q[0] + x, q[1]]; if (!i && last && Math.hypot(last[0] - z[0], last[1] - z[1]) < .02) return; main.push(z); }); if (add) for (const s of add) later.push(s.map(q => [q[0] + x, q[1]])); x += w; }
    // the last letter runs out into a flourish
    const e = END[word], back = word === 'Merry' ? x - 1.0 : x - .86; if (word === 'Merry') for (const q of e) main.push([q[0] + back, q[1]]); else for (const q of e) main.push([q[0] + back, q[1]]);
    const out = []; let len = 0, was = null; for (const s of [main, ...later]) { const q = spline(s).map(p => [p[0] + LEAN * p[1], p[1]]); if (was) { len += .5; } q.forEach((p, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, down = Math.max(0, -(dy - .0 * dx) / l); if (i) len += Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]); const ends = Math.min(1, (i + 1) / 5, (q.length - i) / 7); out.push([p[0], p[1], (.017 + .062 * Math.pow(down, 1.6)) * (.35 + .65 * ends), len, dx / l, dy / l, i === 0 ? 1 : 0]); }); was = s; }
    // the pressure changes slowly, like a hand
    for (let k = 0; k < 3; k++) for (let i = 1; i < out.length - 1; i++) if (!out[i][6] && !out[i + 1][6]) out[i][2] = (out[i - 1][2] + 2 * out[i][2] + out[i + 1][2]) / 4;
    const X = out.map(p => p[0]); return { pts: out, len, x0: Math.min(...X), x1: Math.max(...X) };
  };
  return { Merry: write('Merry'), Christmas: write('Christmas') };
};
