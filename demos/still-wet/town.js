/* town.js - the harbour as flat shapes: the hill, its houses, quay, lighthouse, boats and the people who matter.
   Houses keep a cool front and a warm side, because the sun is low on the right. */
(() => {
  'use strict';
  const { sin, cos, PI, min, max, floor, pow } = Math, TAU = PI * 2;
  function Shapes(cap) {
    const buf = new ArrayBuffer(cap * 16), f = new Float32Array(buf), b = new Uint8ClampedArray(buf); let n = 0;
    const v = (x, y, c, s, a, d, h, g) => { if (n >= cap) return; const o = n * 16; f[n * 4] = x; f[n * 4 + 1] = y; b[o + 8] = c[0]; b[o + 9] = c[1]; b[o + 10] = c[2]; b[o + 11] = h * 255; b[o + 12] = s * 127.5; b[o + 13] = (((a / TAU) % 1) + 1) % 1 * 255; b[o + 14] = d * 255; b[o + 15] = g * 255; n++; };
    const me = { buf, get n() { return n; }, set n(q) { n = q; }, reset() { n = 0; },
      // fan of a convex outline. o: side 0 shade 1 sun 2 light, a brush angle, d detail, h haze, g glow
      poly(P, c, o = {}) { const { s = 0, a = 0, d = .85, h = 0, g = 0 } = o; for (let i = 2; i < P.length / 2; i++) for (const j of [0, i - 1, i]) v(P[2 * j], P[2 * j + 1], c, s, a, d, h, g); },
      strip(A, B, c, o = {}) { const { s = 0, a = 0, d = .85, h = 0, g = 0 } = o; for (let i = 0; i < A.length / 2 - 1; i++) { const q = [[A, i], [A, i + 1], [B, i], [A, i + 1], [B, i + 1], [B, i]]; for (const [L, j] of q) v(L[2 * j], L[2 * j + 1], typeof c === 'function' ? c(j / (A.length / 2 - 1)) : c, s, a, d, h, g); } },
      line(x0, y0, x1, y1, w, c, o = {}) { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2; me.poly([x0 + nx, y0 + ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny], c, { a: Math.atan2(y1 - y0, x1 - x0), d: 1, ...o }); },
      disc(x, y, r, c, o = {}, k = 12, q = 1) { const P = []; for (let i = 0; i < k; i++) P.push(x + r * cos(TAU * i / k), y + r * q * sin(TAU * i / k)); me.poly(P, c, o); } };
    return me;
  }
  const mul = (c, k) => typeof k === 'number' ? [c[0] * k, c[1] * k, c[2] * k] : [c[0] * k[0], c[1] * k[1], c[2] * k[2]], ss = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

  function build(V) { // V: vw vh hor quay end tall
    let sd = V.tall ? 23 : 7; const R = (a = 0, b = 1) => a + (b - a) * ((sd = (sd * 48271) % 2147483647) / 2147483647), pick = a => a[floor(R(0, a.length - .001))];
    const S = Shapes(30000), { hor, quay, end, vw } = V, houses = [], up = PI / 2, sc = V.tall ? .98 : 1;
    // far headland, right
    const hx = V.tall ? vw * .90 : vw * .86; let A = [], B = []; for (let i = 0; i <= 40; i++) { const x = mix(end * .9, vw + 20, i / 40), e = ss((x - hx + vw * .10) / (vw * .22)), y = hor - e * ((V.tall ? 74 : 96) + 14 * sin(x / 37) + 9 * sin(x / 13)) ; A.push(x, min(hor, y)); B.push(x, hor + 3); } S.strip(A, B, [150, 118, 150], { s: 0, a: .35, d: .5, h: .75 });
    // the hill
    const top = V.tall ? hor - 455 : hor - 440, hill = x => top + (hor - top) * ss((x + 60) / (end + 90)) + 16 * sin(x / 88) + 8 * sin(x / 39);
    A = []; B = []; for (let i = 0; i <= 70; i++) { const x = mix(-20, end - 14, i / 70); A.push(x, min(quay - 40, hill(x) - 12 + R(-9, 9))); B.push(x, quay); } S.strip(A, B, [100, 116, 104], { a: .5, d: .5, h: .2 });
    for (let i = 0; i < 520; i++) { const x = R(-20, end - 50), y = R(hill(x) - 14, quay - 30), q = R(8, 22), P = [], c = R() < .16 ? 1 : 0; for (let k = 0; k < 7; k++) P.push(x + q * cos(k * .9) * R(.7, 1.2), y + q * .8 * sin(k * .9) * R(.7, 1.2)); S.poly(P, c ? [128, 124, 82] : mul([92, 122, 96], R(.7, 1.1)), { s: c * .8, a: R(-1, 1), d: .6, h: .2 }); }
    const WALL = [[196, 170, 150], [178, 120, 96], [205, 186, 160], [150, 150, 160], [190, 140, 92], [142, 98, 92], [170, 176, 172]];
    function house(x, y, w, h, near) {
      const base = mul(pick(WALL), R(.85, 1.05)), hz = 1 - near, sw = w * R(.28, .5), sk = sw * .16, rh = w * R(.22, .36), roof = mul([150, 74, 54], R(.75, 1.15)), o = w * .06, H = { x: x + w / 2, y: y - h / 2, w: w + sw, h: h + rh, lit: 0, goal: 0, wins: [], from: 0, box: [x, y - h, x + w + sw, y, y - h - rh], top: y - h - rh, ch: null, pulse: 0 };
      S.poly([x, y, x + w, y, x + w, y - h, x, y - h], base, { a: up, h: hz }); S.poly([x + w, y, x + w + sw, y - sk, x + w + sw, y - h - sk, x + w, y - h], base, { s: 1, a: up, h: hz });
      if (R() < .5) { // gable towards us
        S.poly([x, y - h, x + w, y - h, x + w / 2, y - h - rh], mul(base, .96), { a: up, h: hz }); S.poly([x + w / 2, y - h - rh - o * .5, x + w + o, y - h + o * .6, x + w + sw + o, y - h - sk + o * .6, x + w / 2 + sw, y - h - rh - sk], mul(roof, 1.5), { s: 1, a: .6, h: hz }); S.line(x - o, y - h + o * .6, x + w / 2, y - h - rh - o * .4, max(2.5, w * .06), roof, { h: hz });
      } else { S.poly([x - o, y - h + o * .4, x + w + o * .4, y - h + o * .4, x + w * .98 + sw / 2, y - h - rh - sk / 2, x + w * .10 + sw / 2, y - h - rh - sk / 2], mul(roof, 1.15), { a: 1.2, h: hz }); S.poly([x + w, y - h, x + w + sw, y - h - sk, x + w * .98 + sw / 2, y - h - rh - sk / 2], base, { s: 1, a: up, h: hz }); }
      if (R() < .6) { const cx = x + w * R(.25, .7), cw = w * .10, t = y - h - rh * 1.25; S.poly([cx, t, cx + cw, t, cx + cw, y - h - rh * .3, cx, y - h - rh * .3], mul(base, .8), { a: up, h: hz }); S.poly([cx + cw, t, cx + cw * 1.6, t, cx + cw * 1.6, y - h - rh * .3, cx + cw, y - h - rh * .3], base, { s: 1, a: up, h: hz }); H.ch = [cx + cw * .8, t]; }
      const nc = max(1, floor(w / 30)), nr = max(1, floor(h / 40)), ww = w / nc * .38, wh = h / nr * .47; for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) { const X = x + w * (i + .5) / nc - ww / 2, Y = y - h + h * (j + .24) / nr; S.poly([X - 2, Y - 2, X + ww + 2, Y - 2, X + ww + 2, Y + wh + 2, X - 2, Y + wh + 2], mul(base, .62), { a: up, h: hz, d: .95 }); H.wins.push({ x: X, y: Y, w: ww, h: wh, on: R() < .80, d: R(0, .8), c: pick([[255, 196, 92], [250, 160, 62], [255, 224, 150], [226, 138, 58], [255, 206, 110]]), b: mul(base, .32) }); }
      if (!H.wins.some(q => q.on)) H.wins[0].on = true; H.sheet = houses.length; H.end = S.n; houses.push(H); return H;
    }
    function tower(x, y, w, h) {
      const b = [214, 196, 178], H = { x: x + w * .75, y: y - h * .8, w: w * 1.6, h: h * .5, lit: 0, goal: 0, wins: [], tower: true, top: y - h - w * 1.6, pulse: 0 };
      S.poly([x, y, x + w, y, x + w, y - h, x, y - h], b, { a: up, h: .3 }); S.poly([x + w, y, x + w * 1.5, y, x + w * 1.5, y - h, x + w, y - h], b, { s: 1, a: up, h: .2 }); for (const k of [0, .3]) { const Y = y - h * (1 - k); S.poly([x - 4, Y, x + w * 1.5 + 4, Y, x + w * 1.5 + 4, Y - 7, x - 4, Y - 7], [240, 170, 130], { s: .6, h: .2 }); }
      const mid = x + w * .75, r = w * .74, D = [], L = [mid, y - h - 7]; for (let i = 0; i <= 16; i++) { const t = PI * i / 16; D.push(mid + r * cos(t), y - h - 7 - r * 1.05 * sin(t)); if (i <= 8) L.push(D[2 * i], D[2 * i + 1]); } S.poly(D, [140, 176, 170], { a: 1, h: .2 }); S.poly(L, [200, 206, 180], { s: 1, a: 1.3, h: .15 });
      S.poly([mid - 7, y - h - r, mid + 7, y - h - r, mid, y - h - r - 74], [214, 176, 150], { s: .7, a: up }); const wy = y - h * .74, W = w * .42; S.poly([x + w / 2 - W / 2 - 3, wy + 2, x + w / 2 + W / 2 + 3, wy + 2, x + w / 2 + W / 2 + 3, wy - h * .14, x + w / 2, wy - h * .21, x + w / 2 - W / 2 - 3, wy - h * .14], mul(b, .5), { a: up, d: .95 });
      H.wins.push({ x: x + w / 2 - W / 2, y: wy - h * .13, w: W, h: h * .13, on: true, d: 0, c: [255, 206, 110], b: mul(b, .26), arch: h * .06 }); houses.push(H);
    }
    const rows = V.tall ? 9 : 8, TX = V.tall ? end * .30 : end * .35;
    for (let j = 0; j < rows; j++) {
      const f = j / (rows - 1), size = (50 + 58 * pow(f, 1.15)) * sc; let x = -60 + R(0, 60); if (j === 2) tower(TX, hill(TX) + 92, 62 * sc, 250 * sc);
      while (x < end - 90 - 15 * (rows - 1 - j)) { let y = hill(x + size / 2) + 34; y += (quay - 26 - y) * f; const w = size * R(.8, 1.45), h = size * R(.85, 1.5); if (j < rows - 1) y += R(-14, 14); if (y <= quay - 20 && x + w * 1.5 < end - 40 && R() < .92) house(x, y, w, h, .35 + .65 * f); x += w * R(1.16, 1.7); }
    }
    // quay, lamps
    S.poly([-20, quay, end, quay, end, quay - 26, -20, quay - 26], [190, 160, 146], { d: .7 }); S.poly([-20, quay - 26, end, quay - 26, end - 12, quay - 35, -20, quay - 35], [214, 170, 140], { s: .9, d: .8 }); S.poly([end, quay, end + 24, quay - 4, end + 24, quay - 32, end, quay - 26], [226, 190, 170], { s: 1, a: up });
    const lamps = []; for (let x = V.tall ? 44 : 70; x < end - 130; x += V.tall ? 142 : 212) { S.line(x, quay - 34, x, quay - 116, 5, [96, 90, 96]); S.line(x - 13, quay - 112, x + 13, quay - 112, 3.5, [96, 90, 96]); lamps.push([x - 13, quay - 104], [x + 13, quay - 104]); }
    // lighthouse on the end of the quay
    const lx = end - 26, lh = { x: lx, y: quay - 196, lit: 0, goal: 0 }; { const w = (t, k) => [lx - k, quay - 32 - 150 * t], b = [214, 206, 206], Q = (t0, t1, c, s) => { const r = t => 27 - 10 * t; S.poly([lx - r(t0), quay - 32 - 142 * t0, lx + r(t0), quay - 32 - 142 * t0, lx + r(t1), quay - 32 - 142 * t1, lx - r(t1), quay - 32 - 142 * t1], c, { a: up }); S.poly([lx + r(t0) * .2, quay - 32 - 142 * t0, lx + r(t0), quay - 32 - 142 * t0, lx + r(t1), quay - 32 - 142 * t1, lx + r(t1) * .2, quay - 32 - 142 * t1], c, { s: 1, a: up }); }; Q(0, 1, b); Q(.36, .62, [212, 70, 54]); S.poly([lx - 21, quay - 176, lx + 21, quay - 176, lx + 21, quay - 170, lx - 21, quay - 170], [110, 100, 110], { d: 1 }); S.poly([lx - 20, quay - 204, lx + 20, quay - 204, lx, quay - 228], [196, 74, 58], { s: .5 }); }
    // a low jetty past the lighthouse, and somebody at the end of it
    const J = { x0: end + 10, x1: end + (V.tall ? 118 : 190), y: quay - 8 }; S.poly([J.x0, quay + 4, J.x1, quay + 2, J.x1, J.y, J.x0, J.y], [120, 104, 112], { d: .9 }); S.poly([J.x0, J.y, J.x1, J.y, J.x1 - 3, J.y - 6, J.x0, J.y - 6], [220, 176, 148], { s: 1, d: .9 }); for (let x = J.x0 + 20; x < J.x1; x += 34) S.line(x, quay, x, quay + 16, 7, [96, 84, 96]);
    // a window behind another house must not shine through it
    houses.forEach((h, i) => h.wins.forEach(w => { const X = w.x + w.w / 2, Y = w.y + w.h / 2; w.hide = houses.some((o, j) => j > i && o.box && X > o.box[0] - 3 && X < o.box[2] + 3 && Y < o.box[3] && (Y > o.box[1] || Y > o.box[4] && Math.abs(X - o.x) < o.w * .34)); })); houses.forEach(h => { h.wins = h.wins.filter(w => !w.hide); if (h.wins.length && !h.wins.some(w => w.on)) h.wins[0].on = true; });
    return { S, houses: houses.filter(h => h.wins.length), lamps, lh, hill, J, base: S.n };
  }

  // a fishing boat. flip: which way the bow points. lamp 0..1. who: someone aboard
  function boat(S, x, y, s, hull, flip, lamp, t, who, night, tilt = 0) {
    const ct = cos(tilt), st = sin(tilt), pt = (u, v) => { const X = flip * u * s, Y = v * s; return [x + X * ct - Y * st, y + X * st + Y * ct]; }, q = L => { const o = []; for (let i = 0; i < L.length; i += 2) o.push(...pt(L[i], L[i + 1])); return o; }, d = { d: .9 }, W = { a: PI / 2, d: .95 };
    const sheer = [], foot = []; for (let i = 0; i <= 20; i++) { const u = mix(-150, 165, i / 20), v = -38 - 26 * ((u + 10) / 150) ** 2 - (u > 60 ? 14 * ((u - 60) / 90) ** 2 : 0); sheer.push(u, v); foot.push(mix(-128, 138, i / 20), 0); }
    const band = (a, b) => { const o = []; for (let i = 0; i < sheer.length; i += 2) o.push(mix(sheer[i], foot[i], a), mix(sheer[i + 1], foot[i + 1], a) + b); return o; };
    const part = (k0, k1, c, sun) => { const A = q(band(k0, 0)), B = q(band(k1, 0)); for (let i = 0; i < 20; i++) { const f = flip > 0 ? i / 19 : 1 - i / 19; S.poly([A[2 * i], A[2 * i + 1], A[2 * i + 2], A[2 * i + 3], B[2 * i + 2], B[2 * i + 3], B[2 * i], B[2 * i + 1]], c, { s: sun * ss((f - .45) / .55), a: .05 + tilt, d: .9 }); } };
    // reflection first: the same boat, upside down and broken
    { const A = [], B = []; for (let i = 0; i <= 20; i++) { const [a] = pt(sheer[2 * i] * .97, 0), w = 9 * s * sin(i * .9 + t * 1.6); A.push(a, y - 2); B.push(a + w, y + (50 + 7 * sin(i * 1.1 + t)) * s); } S.strip(A, B, mul(hull, .95), { a: .02, d: .5, h: .6 }); S.strip(A, B.map((v, i) => i % 2 ? mix(y, v, .16) : v), mul(hull, .5), { a: .02, d: .6, s: .35 }); if (lamp > .05) for (let i = 0; i < 6; i++) { const yy = y + (34 + i * 24) * s, w = (24 - i * 2.6 + 9 * sin(t * 2 + i * 2.2)) * s, X = pt(-52, 0)[0] + 10 * s * sin(i * 1.9 + t * 1.3); S.poly([X - w, yy, X, yy - 4 * s, X + w, yy, X, yy + 4 * s], [255, 190, 96], { s: 2, d: .85, g: .35 * lamp }); } }
    S.poly(q([-92, -44, -18, -40, -18, -104, -86, -104]), [212, 200, 196], W); S.poly(q([-18, -40, 4, -40, 4, -104, -18, -104]), [226, 206, 196], { ...W, s: flip > 0 ? 1 : .2 }); S.poly(q([-98, -104, 13, -104, 6, -114, -92, -114]), [140, 100, 96], d);
    for (const u of [-80, -52]) S.poly(q([u, -94, u + 20, -94, u + 20, -70, u, -70]), lamp > .3 ? [255, 204, 112] : [90, 92, 108], { ...W, s: lamp > .3 ? 2 : 0, g: lamp * .8 });
    S.line(...pt(36, -40), ...pt(36, -262), 7 * s + 1.5, [150, 112, 106], { a: PI / 2 + tilt, s: .35 }); S.line(...pt(36, -120), ...pt(128, -196), 4 * s, [150, 116, 104]); for (const [u, v] of [[158, -72], [-146, -58], [128, -196]]) S.line(...pt(36, -258), ...pt(u, v), 1.4 * s + 1.8, [190, 150, 130], { s: .5 });
    if (who) { // hauling in a line, clear of the cabin and larger than life
      const h = 7 * sin(t * 1.5), g = 1.34, m = L => q(L.map((v, i) => i % 2 ? -36 + (v + 36) * g : 78 + (v - 78) * g)), p2 = (u, v) => pt(78 + (u - 78) * g, -36 + (v + 36) * g);
      S.poly(m([64, -36, 92, -38, 96, -84, 85 + h * .4, -98, 69 + h * .4, -96, 61, -80]), [128, 116, 150], W); S.poly(m(flip > 0 ? [81, -37, 92, -38, 96, -84, 85 + h * .4, -98, 80, -96] : [64, -36, 73, -37, 72, -95, 61, -80]), [236, 206, 184], { ...W, s: 1 }); const [a, b] = p2(78 + h * .5, -106); S.disc(a, b, 13 * s, [222, 182, 158], { s: .8, d: 1 }); S.poly(m([65 + h * .5, -108, 92 + h * .5, -108, 88 + h * .5, -121, 69 + h * .5, -121]), [226, 62, 46], { s: .9, d: 1 }); S.line(...p2(86, -86), ...p2(116 + h, -68 + h), 9 * s, [222, 182, 158], { s: .95 }); S.line(...p2(116 + h, -68 + h), ...pt(172, -4), 2.4 * s + 1, [214, 190, 176], { s: .7 });
    }
    part(0, 1, hull, 1); part(0, .20, [mix(hull[0], 255, .55), mix(hull[1], 230, .5), mix(hull[2], 210, .45)], 1); part(.36, .42, mul(hull, .55), .6); part(.64, .69, mul(hull, .55), .6); part(.9, 1.04, mul(hull, .36), 0);
    if (lamp > .05) { const [a, b] = pt(36, -238); S.disc(a, b, 8 * s, [255, 232, 170], { s: 2, d: 1, g: lamp }); }
  }
  window.Town = { Shapes, build, boat, mul };
})();
