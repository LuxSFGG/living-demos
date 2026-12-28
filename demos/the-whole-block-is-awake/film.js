/* film.js - the pictures the residents play. Drawn as flat grey shapes, one point of the picture = one window; grey = a lamp turned down.
   Units are metres on the wall, x from the middle of the block, y up from the lowest floor. */
(() => {
  'use strict';
  const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = t => (t = clamp(t), t * t * (3 - 2 * t)), PI2 = 6.2831853;
  function limb(c, pts, w) { c.beginPath(); for (let i = 0; i < pts.length; i++) { c.moveTo(pts[i][0] + w[i], pts[i][1]); c.arc(pts[i][0], pts[i][1], w[i], 0, 7); } c.fill(); for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], d = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, x = Math.cos(d), y = Math.sin(d); c.beginPath(); c.moveTo(a[0] + x * w[i], a[1] + y * w[i]); c.lineTo(b[0] + x * w[i + 1], b[1] + y * w[i + 1]); c.lineTo(b[0] - x * w[i + 1], b[1] - y * w[i + 1]); c.lineTo(a[0] - x * w[i], a[1] - y * w[i]); c.fill(); } }
  const G = v => { const n = Math.round(clamp(v) * 255); return `rgb(${n},${n},${n})`; };
  const knee = (a, b, l1, l2, s) => { const dx = b[0] - a[0], dy = b[1] - a[1]; let L = Math.hypot(dx, dy); const m = Math.min(L, (l1 + l2) * .998), k = (l1 * l1 - l2 * l2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), ux = dx / L, uy = dy / L; return [[a[0] + ux * k - uy * h * s, a[1] + uy * k + ux * h * s], [a[0] + ux * m, a[1] + uy * m]]; };

  /* a galloping horse, one unit = its height at the shoulder. p: where in the stride (0..1), it looks to the right */
  function horse(c, p, o = {}) {
    p = ((p % 1) + 1) % 1; const near = o.v == null ? 1 : o.v, far = near * .42, w = a => Math.sin(PI2 * (p - a)), pitch = .085 * Math.cos(PI2 * (p - .06)), bob = .045 * Math.sin(PI2 * (p - .52));
    const R = (x, y) => [x * Math.cos(pitch) - (y - .72) * Math.sin(pitch), .72 + x * Math.sin(pitch) + (y - .72) * Math.cos(pitch) + bob + .06], hip = R(-.31, .74), sho = R(.27, .70);
    // the path of a hoof: on the ground it is swept back, in the air folded and thrown forward
    const hoof = (ph, front) => { const q = ((p - ph) % 1 + 1) % 1, s = .27, a = front ? .47 : .40, b = front ? -.36 : -.52; if (q < s) return [mix(a, b, q / s), 0, 0]; const u = (q - s) / (1 - s), e = sm(u); return [mix(b, a, u * .35 + e * .65), (front ? .34 : .27) * Math.pow(Math.sin(Math.PI * Math.pow(u, .72)), 1.15), Math.sin(Math.PI * Math.pow(u, .6))]; };
    const leg = (root, ph, front, v) => { c.fillStyle = G(v); const h = hoof(ph, front), ft = [root[0] + h[0], h[1] + .045], fold = h[2]; if (front) { const el = [root[0] + .015 + h[0] * .12, root[1] - .15], pa = [ft[0] - .02 - fold * .05, ft[1] + .085 + fold * .015], [k, e] = knee(el, pa, .262, .242, 1); limb(c, [[root[0] - .02, root[1] + .02], el, k, e, ft], [.115, .074, .048, .041, .052]); } else { const st = [root[0] + .055 + h[0] * .20, root[1] - .20 + fold * .03], pa = [ft[0] - .03 - fold * .05, ft[1] + .085 + fold * .02], [k, e] = knee(st, pa, .272, .270, -1); limb(c, [[root[0] - .01, root[1] + .02], st, k, e, ft], [.150, .096, .052, .042, .054]); } };
    leg([sho[0] - .03, sho[1]], .33, 1, far); leg([hip[0] + .03, hip[1]], .0, 0, far);
    // tail, streaming
    c.fillStyle = G(near * .80); { const a = R(-.47, .84), P = [a]; for (let i = 1; i < 7; i++) P.push([a[0] - i * .085, a[1] + .035 * i * (1 - i * .19) + .04 * w(.1 + i * .1) * i * .5]); limb(c, P, [.045, .062, .072, .070, .058, .040, .016]); }
    c.fillStyle = G(near); // trunk
    { const top = [R(-.50, .80), R(-.43, .93), R(-.27, .955), R(-.05, .885), R(.14, .925), R(.27, .985)], bot = [R(.43, .72), R(.36, .55), R(.15, .53), R(-.10, .565), R(-.27, .635), R(-.45, .62)]; const all = [...top, ...bot]; c.beginPath(); for (let i = 0; i <= all.length; i++) { const a = all[i % all.length], b = all[(i + 1) % all.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i ? c.quadraticCurveTo(a[0], a[1], m[0], m[1]) : c.moveTo(m[0], m[1]); } c.fill(); }
    leg(hip, .10, 0, near); leg(sho, .46, 1, near);
    // neck and head reach forward and nod with the stride
    const nd = .045 * Math.sin(PI2 * (p - .30)), nk = R(.30, .84), po = [nk[0] + .345, nk[1] + .335 - nd], mu = [po[0] + .315, po[1] - .235 - nd * .5]; c.fillStyle = G(near); limb(c, [[nk[0] - .03, nk[1] - .06], [mix(nk[0], po[0], .55), mix(nk[1], po[1], .52)], po], [.190, .122, .088]); limb(c, [po, [mix(po[0], mu[0], .4), mix(po[1], mu[1], .36)], mu], [.098, .092, .055]);
    c.beginPath(); c.moveTo(po[0] - .045, po[1] + .05); c.lineTo(po[0] - .065, po[1] + .205); c.lineTo(po[0] + .045, po[1] + .07); c.fill();
    c.fillStyle = G(near * .36); { const P = [], W = []; for (let i = 0; i < 6; i++) { const u = i / 5; P.push([mix(nk[0] - .13, po[0] - .085, u) - .06 - .02 * w(.2 + u), mix(nk[1] + .10, po[1] + .065, u) + .02 * w(.3 + u * .5)]); W.push(mix(.045, .052, Math.sin(u * 3))); } limb(c, P, W); }
    if (o.eye) { c.fillStyle = G(0); c.beginPath(); c.arc(po[0] + .062, po[1] - .020, o.eye, 0, 7); c.fill(); }
  }
  function ground(c, E, sp, t, v = .5) { for (let i = 0; i < 14; i++) { const L = E.W + 60, x = (((i * 47.3 - t * sp) % L) + L) % L - L / 2; c.fillStyle = G(v * (.45 + .55 * ((i * .37) % 1))); c.fillRect(x, 0, 5 + (i * 7 % 9), 2.9); } }

  function catHead(c, E, t, u) {                                       // a cat puts its face up over the edge of the roof below
    const s = Math.min(E.W * .40, E.H * .40), y = mix(-s * 1.4, E.H * .40, u), x = E.look[0] * s * .10, bl = Math.max(0, 1 - Math.abs(((t + .4) % 3.1) - 1.5) * 7), tw = Math.sin(t * 13) * Math.max(0, Math.sin(t * 1.1) - .8) * .3; c.save(); c.translate(x, y);
    c.fillStyle = G(1); c.beginPath(); c.ellipse(0, 0, s, s * .84, 0, 0, 7); c.fill(); for (const e of [-1, 1]) { c.fillStyle = G(1); c.beginPath(); c.moveTo(e * s * .93, s * .28); c.lineTo(e * s * (.86 + (e > 0 ? tw : 0)), s * 1.34); c.lineTo(e * s * .20, s * .78); c.fill(); c.fillStyle = G(.38); c.beginPath(); c.moveTo(e * s * .80, s * .55); c.lineTo(e * s * .77, s * 1.10); c.lineTo(e * s * .42, s * .78); c.fill(); }
    c.fillStyle = G(.42); for (let i = -1; i < 2; i++) c.fillRect(i * s * .19 - s * .045, s * .52, s * .09, s * .30); // stripes
    for (const e of [-1, 1]) { c.fillStyle = G(0); c.beginPath(); c.ellipse(e * s * .42, s * .10, s * .255, s * .24 * (1 - bl) + s * .03, 0, 0, 7); c.fill(); if (bl < .6) { c.fillStyle = G(.95); c.beginPath(); c.ellipse(e * s * .42 + E.look[0] * s * .10, s * .10 + E.look[1] * s * .07, s * .085, s * .13 * (1 - bl), 0, 0, 7); c.fill(); } }
    c.fillStyle = G(0); c.beginPath(); c.moveTo(-s * .10, -s * .17); c.lineTo(s * .10, -s * .17); c.lineTo(0, -s * .29); c.fill(); c.lineWidth = s * .05; c.strokeStyle = G(.1); c.beginPath(); c.moveTo(0, -s * .28); c.quadraticCurveTo(-s * .04, -s * .46, -s * .24, -s * .42); c.moveTo(0, -s * .28); c.quadraticCurveTo(s * .04, -s * .46, s * .24, -s * .42); c.stroke();
    c.strokeStyle = G(.6); c.lineWidth = s * .035; for (const e of [-1, 1]) for (const k of [-1, 1]) { c.beginPath(); c.moveTo(e * s * .72, -s * .22 + k * s * .05); c.lineTo(e * s * 1.32, -s * .20 + k * s * .17 + Math.sin(t * 2) * s * .02); c.stroke(); } c.restore();
    for (const e of [-1, 1]) { const q = sm(u * 1.6 - .5); c.fillStyle = G(1); c.beginPath(); c.ellipse(e * E.W * .30, mix(-s * .5, s * .06, q), s * .30, s * .24, 0, 0, 7); c.fill(); c.fillStyle = G(.2); for (const k of [-1, 1]) c.fillRect(e * E.W * .30 + k * s * .10 - s * .02, mix(-s * .5, 0, q), s * .04, s * .18); }
  }
  function whale(c, E, t, x) {
    const s = Math.min(E.W * .34, E.H * .62), y = E.H * .47 + Math.sin(t * .9) * s * .07, sw = Math.sin(t * 2.1); c.save(); c.translate(x, y); c.rotate(Math.cos(t * .9) * .07); c.fillStyle = G(1); const T = i => Math.sin(t * 2.1 - i * .8) * .07 * i * s * .4;
    limb(c, [[s * .55, 0], [s * .1, s * .03], [-s * .35, s * .02 + T(1)], [-s * .75, s * .04 + T(2)], [-s * 1.02, s * .08 + T(3)]], [s * .34, s * .37, s * .26, s * .11, s * .05]); const q = [-s * 1.02, s * .08 + T(3)], a = sw * -.5; c.save(); c.translate(...q); c.rotate(a); for (const e of [-1, 1]) { c.beginPath(); c.moveTo(s * .06, 0); c.quadraticCurveTo(-s * .10, e * s * .16, -s * .34, e * s * .30); c.quadraticCurveTo(-s * .24, e * s * .06, -s * .10, 0); c.fill(); } c.restore();
    c.fillStyle = G(.38); c.beginPath(); c.moveTo(s * .88, -s * .06); c.quadraticCurveTo(s * .45, -s * .14, s * .05, -s * .33); c.quadraticCurveTo(s * .5, -s * .40, s * .80, -s * .22); c.fill(); c.fillStyle = G(.6); limb(c, [[s * .22, -s * .22], [s * .02, -s * .50 + sw * s * .06], [-s * .12, -s * .60 + sw * s * .10]], [s * .10, s * .09, s * .03]); c.fillStyle = G(0); c.beginPath(); c.arc(s * .56, s * .03, s * .048, 0, 7); c.fill();
    const f = (t % 3.6) / 1.9; if (f < 1) { c.fillStyle = G(.9 * (1 - f * f)); const h = s * .55 * Math.sin(Math.min(1, f * 1.5) * 1.57); limb(c, [[s * .42, s * .34], [s * .42, s * .34 + h * .7]], [s * .035, s * .045]); for (const e of [-1, 1]) limb(c, [[s * .42, s * .34 + h * .7], [s * .42 + e * s * .16, s * .34 + h], [s * .42 + e * s * .30, s * .34 + h * (1 - f * .6)]], [s * .045, s * .05, s * .035]); } c.restore();
    c.fillStyle = G(.30); for (let i = 0; i < 9; i++) { const X = (((i * 61 - t * 14) % (E.W + 60)) + E.W + 60) % (E.W + 60) - E.W / 2 - 30, Y = E.H * (.08 + (i * .37 % 1) * .86); c.fillRect(X, Y, 13, 2.9); }
  }
  /* a finger comes down from the roof and presses; every lamp in the block follows, from the finger outwards */
  function finger(c, E, t) {
    const s = E.H * .20, d = sm((t - .3) / 1.3) - sm((t - 5.6) / 1.2), pr = sm((t - 1.7) / .22) * (1 - sm((t - 2.3) / .4)) + sm((t - 4.5) / .22) * (1 - sm((t - 5.0) / .4)), y = mix(E.H * 1.45, E.H * .56, d) - pr * s * .22, r1 = Math.max(0, t - 1.85) * E.W * .62, r2 = Math.max(0, t - 4.65) * E.W * .62;
    if (r1 > 0) { const g = c.createRadialGradient(0, E.H * .4, Math.max(0, r1 - E.W * .16), 0, E.H * .4, r1); g.addColorStop(0, G(.92)); g.addColorStop(1, 'rgba(235,235,235,0)'); c.fillStyle = g; c.fillRect(-E.F, -40, E.F * 2, E.H + 80); } if (r2 > 0) { const g = c.createRadialGradient(0, E.H * .4, Math.max(0, r2 - E.W * .16), 0, E.H * .4, r2); g.addColorStop(0, G(0)); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-E.F, -40, E.F * 2, E.H + 80); }
    const on = r1 > 0 && !(r2 > s * 3), v = on ? 0 : 1; if (d > 0) { c.fillStyle = G(v); limb(c, [[s * .1, y + s * 2.6], [0, y + s * 1.1], [0, y + s * .28]], [s * .50, s * .44, s * .34]); limb(c, [[s * .95, y + s * 2.6], [s * .82, y + s * 1.75]], [s * .5, s * .42]); c.fillStyle = G(on ? .85 : .25); c.beginPath(); c.ellipse(0, y + s * .20, s * .19, s * .23, 0, 0, 7); c.fill(); c.fillStyle = G(on ? .1 : .55); c.fillRect(-s * .62, E.H * .56 - s * .62 - pr * s * .16, s * 1.24, s * .34); }
  }
  /* E: { W, H, F(half width of the whole picture), look } ; everything returns how much the other blocks take part (0..1) */
  const S = E => E.W < E.H * .9 ? E.W * .49 : Math.min(E.W * .43, E.H * .60), LIFT = E => E.W < E.H * .9 ? E.H * .53 - S(E) * .72 : 0;
  const ACTS = [
    { name: 'horse', len: 9.5, draw(c, E, t) { const s = S(E), x = mix(E.W * (E.W < E.H * .9 ? -.025 : -.07), E.W * .5 + s * 1.1, clamp((t - 3.5) / 5.7) ** 1.7) + (t - 3.5) * E.W * .012; const up = LIFT(E); c.save(); c.translate(0, up);  c.restore(); c.save(); c.translate(x, up + E.H * .045); c.scale(s, s); horse(c, t * 1.75 + .42, { eye: 4.0 / s }); c.restore(); return 0; } },
    { name: 'cat', len: 9, draw(c, E, t) { catHead(c, E, t, sm((t - .2) / 1.5) - sm((t - 7.4) / 1.2)); return 0; } },
    { name: 'herd', len: 15, draw(c, E, t) { const s = S(E) * .82, L = [[0, 1, 0, 1], [-1.55, .92, .37, .92], [1.45, .88, .68, .9], [-2.9, .78, .15, .85], [-4.1, .95, .5, .95], [-5.4, .84, .8, .9], [2.9, .8, .25, .85], [-6.6, .9, .1, .9]]; const x0 = mix(-E.F * .95 - s * 2.6, E.F + s * 6.8, t / 15); const up = LIFT(E); c.save(); c.translate(0, up);  c.restore(); L.slice().reverse().forEach(([dx, k, ph, v]) => { c.save(); c.translate(x0 + dx * s, up + s * (.06 + (1 - k) * .9)); c.scale(s * k, s * k); horse(c, t * 1.75 + .42 + ph, { v, eye: .024 }); c.restore(); }); return sm(t / 1.2) * (1 - sm((t - 13.6) / 1.3)); } },
    { name: 'whale', len: 12, draw(c, E, t) { whale(c, E, t, mix(-E.W * 1.0, E.W * 1.05, t / 12)); return 0; } },
    { name: 'finger', len: 7.4, draw(c, E, t) { finger(c, E, t); return 0; } }
  ];
  window.Film = { ACTS, LIFT, horse, ground, S, limb, G, mix, clamp, sm };
})();
