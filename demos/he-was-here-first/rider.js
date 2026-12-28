/* rider.js - a man on a horse, a hundred units tall, drawn fresh on a little canvas every frame. Facing left, ground at y = 0.
   The colours are instructions, not paint: red = red cloth, green = how far in front the part is, blue = burning. paint.js adds the light. */
(() => {
  'use strict';
  const mix = (a, b, t) => a + (b - a) * t, X0 = -72, Y0 = -146, U = 158;
  window.Rider = size => {
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'); let wind = 0;
    const col = (z, r = 0, b = 0) => { g.fillStyle = `rgb(${r * 255 | 0},${z},${b * 255 | 0})`; };
    const poly = P => { g.beginPath(); for (const p of P) g.lineTo(p[0], p[1]); g.closePath(); g.fill(); };
    const curve = P => poly(Shapes.curve(P, 5));
    const limb = (P, k = 4) => {                                                    // [x, y, half-width] ...
      const n = P.length; let a = null;
      for (let i = 0; i < n - 1; i++) {
        const p = P[Math.max(i - 1, 0)], q = P[i], r = P[i + 1], s = P[Math.min(i + 2, n - 1)];
        for (let j = i ? 1 : 0; j <= k; j++) {
          const t = j / k, c = [0, 1, 2].map(m => .5 * (2 * q[m] + (r[m] - p[m]) * t + (2 * p[m] - 5 * q[m] + 4 * r[m] - s[m]) * t * t + (3 * q[m] - p[m] - 3 * r[m] + s[m]) * t * t * t)); c[2] = Math.max(.12, c[2]);
          g.beginPath(); g.arc(c[0], c[1], c[2], 0, 6.3); g.fill();
          if (a) { const L = Math.hypot(c[0] - a[0], c[1] - a[1]) + 1e-6, x = -(c[1] - a[1]) / L, y = (c[0] - a[0]) / L; poly([[a[0] + x * a[2], a[1] + y * a[2]], [c[0] + x * c[2], c[1] + y * c[2]], [c[0] - x * c[2], c[1] - y * c[2]], [a[0] - x * a[2], a[1] - y * a[2]]]); }
          a = c;
        }
      }
    };
    const turn = (cx, cy, a, dx = 0, dy = 0) => { const c = Math.cos(a), s = Math.sin(a); return ([x, y, ...w]) => [cx + dx + (x - cx) * c - (y - cy) * s, cy + dy + (x - cx) * s + (y - cy) * c, ...w]; };
    const lerpP = (A, B, t) => A.map((p, i) => p.map((v, j) => mix(v, B[i][j], t)));
    const hair = (p, L, a, w, ph, t, wave) => { const q = []; for (let i = 0; i <= 5; i++) { const k = i / 5, s = wave * k * Math.sin(ph + k * 4.4 - t * 7); q.push([p[0] + L * k * Math.cos(a) - Math.sin(a) * s, p[1] + L * k * Math.sin(a) + Math.cos(a) * s, w * (1 - k) ** .8 + .1]); } limb(q, 2); };
    const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

    /* rear 0..1, aim = angle of the raised arm, gust = extra wind (0 calm .. 2 blast), hat = tipped 0..1 */
    const draw = ({ rear, aim, up, t, gust, head = 0, hat = 0 }) => {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, size, size); const k = size / U; g.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
      const s = 1 - rear, th = -.70 * s, lift = -7 * s, B = turn(28, -38, th, -2 * s, lift), seat = B([15, -60]), T0 = turn(15, -60, th * .22), R = p => { const q = T0(p); return [q[0] + seat[0] - 15, q[1] + seat[1] + 60, ...p.slice(2)]; };
      const nb = B([-1, -62]), N0 = turn(-1, -62, th * .30 + head * .12 + Math.sin(t * 1.3) * .015), N = p => { const q = N0(p); return [q[0] + nb[0] + 1, q[1] + nb[1] + 62, ...p.slice(2)]; };
      const poll = N([-14, -87]), H0 = turn(-14, -87, th * .05 + head * .3), HD = p => { const q = H0(p); return [q[0] + poll[0] + 14, q[1] + poll[1] + 87, ...p.slice(2)]; };
      const paw = i => rear * Math.sin(t * 5.2 + i * 2.1) * 3.2, wl = 1 + gust * .35, wa = -.12 * gust, wv = 2.2 + gust * 1.3;
      // far legs
      col(40); limb(lerpP([[28, -34, 8], [25, -23, 6.2], [36, -14, 3.1], [38, -11, 2.7], [34.5, -3.6, 2], [32.5, -1.2, 2.7]], [[30, -44, 8], [25, -31, 6], [36, -20, 3.2], [36.5, -16, 2.6], [34.5, -4.6, 2], [33.5, -1.2, 2.6]], s)); poly([[27.5 + 2 * s, .6], [30 + 1.5 * s, -3], [35.5, -3.4], [37.4, .6]]);
      { const r = [[-3, -60, 6], [-18, -69 + paw(0), 3.6], [-20, -69 + paw(0), 3.1], [-29, -62 + paw(.6) * 1.6, 1.9], [-34, -60.5 + paw(.8) * 2, 1.6]].map(B), q = [[-14, -47, 6], [-19, -26, 3.6], [-19.4, -24, 3], [-18.6, -8, 1.9], [-19.5, -3, 1.8]], L = lerpP(r, q, s); limb(L); const e = L[4], a = mix(Math.PI * .93, Math.PI * .56, s), c = Math.cos(a), z = Math.sin(a); poly([[-1, -2.2], [4.4, -2.7], [4.6, 2.9], [-1, 2.1]].map(([x, y]) => [e[0] + x * c - y * z, e[1] + x * z + y * c])); }
      // tail
      col(52); const tb = B([33, -43]); for (let i = 0; i < 16; i++) hair(tb, (24 + 18 * rnd(i)) * wl, mix(.95, .1, Math.min(1, .35 + gust * .5)) + (rnd(i + 40) - .5) * 1.15 + wa, 2.2, rnd(i + 80) * 6, t, wv * 1.5);
      col(62); for (let i = 0; i < 24; i++) { const q = i / 23, p = N([-14 + 17 * q, -88 + 24 * q]); hair(p, (12 + 8 * rnd(i + 7)) * (1 - .3 * q) * wl, -.62 + (rnd(i + 20) - .5) * .5 + s * .5 + wa, 2.2, rnd(i + 60) * 6, t, wv * .7); }
      // the coat, blown out behind him
      col(74); { const f = (x, y, a, b) => { const p = R([x, y]); return [p[0] + a * wl + Math.sin(t * 5 + x * .13) * b * wv * .5, p[1] + a * wa * .7 + 6 * s * a / 40 * (1 - gust * .5) + Math.sin(t * 6.1 - x * .11) * b * wv * .7]; };
        curve([[...f(12, -80, 0, 0), 1], f(20, -74, 0, .1), f(28, -73, 3, .3), f(38, -79, 6, .6), f(50, -77, 8, 1), [...f(63, -84, 10, 1.6), 1], f(57, -73, 9, 1.4), [...f(65, -68, 9, 1.8), 1], f(53, -63, 7, 1.2), [...f(58, -54, 7, 1.7), 1], f(44, -56, 5, 1), f(35, -51, 3, .7), [...f(28, -44, 2, .7), 1], f(22, -50, 1, .3), f(12, -58, 0, 0)]); }
      // horse
      col(100); limb([[24, -37, 12.5], [17, -43, 12.3], [9, -51, 12], [2, -59, 11.6], [-2, -65, 10]].map(B)); limb([B([2, -60, 12]), N([-5, -71, 10.2]), N([-9.5, -80.5, 7.6]), N([-13.5, -87, 5.8])]);
      limb(lerpP([[23, -36, 10.5], [14.5, -27, 7.4], [16.5, -20, 5], [24.6, -13.8, 3.2], [25, -11, 2.8], [20, -4.2, 2], [17.5, -1.5, 2.8]], [[25, -45, 11], [17, -33, 7.2], [20, -25, 5], [26.4, -19, 3.3], [26.4, -15, 2.8], [23.6, -4.6, 2], [22, -1.5, 2.7]], s)); poly([[12 + 5 * s, .6], [13.8 + 5 * s, -3], [19.6 + 4.5 * s, -3.6], [21.6 + 4.5 * s, .6]]);
      col(112); poly([[-16.5, -91], [-12.8 - head * 2, -100.5], [-10, -90]].map(HD)); poly([[-19, -91], [-17.4 - head * 2, -99], [-14.2, -91]].map(HD));
      curve([[-10, -91], [-15.5, -93], [-20.5, -91.4], [-26, -85.6], [-31.8, -78.6], [-35.4, -73.6], [-35.4, -70.4], [-33, -69.4], [-30.6, -71.4, 1], [-31.6, -68], [-30.2, -65.8], [-27.6, -66.4], [-24.6, -70], [-21, -71.4], [-15.6, -71.2], [-10.4, -74.6], [-7, -82]].map(HD));
      col(112, 0, 1); { const e = HD([-22.6, -85.6]); g.beginPath(); g.arc(e[0], e[1], .95, 0, 6.3); g.fill(); }
      col(126); { const r = [[-1, -56, 7], [-13, -58.5 + paw(1) * .7, 4.2], [-20, -60 + paw(1), 3.4], [-22, -58.5 + paw(1), 3], [-24.5 + paw(1.5), -49 + paw(1), 1.9], [-23.5 + paw(1.7) * 1.7, -44.5 + paw(1), 1.6]].map(B), q = [[-9, -47, 7], [-11, -33, 4.4], [-11.5, -25, 3.4], [-11.5, -23, 3], [-10.6, -8, 1.9], [-11.4, -3, 1.8]], L = lerpP(r, q, s); limb(L); const e = L[5], c = Math.cos(mix(-.1, .1, s)), z = Math.sin(mix(-.1, .1, s)); poly([[-2.4, -1], [2, -1], [3.6, 4], [-3.2, 4]].map(([x, y]) => [e[0] + x * c - y * z, e[1] + x * z + y * c])); }
      // rider
      col(146); curve([[6, -80, 1], [16, -80], [20, -70], [24, -60], [31, -52], [36, -43, 1], [28, -45], [23, -38, 1], [16, -46], [9, -58]].map(R));
      col(158); limb([[15, -60, 6], [12.5, -69, 5.8], [10.5, -77, 6.4]].map(R)); limb([[15, -60, 5.2], [8, -56, 4.4], [3.5, -52.5, 3.6], [5.5, -46, 2.8], [8.5, -38.5, 2.3]].map(R)); poly([[6.5, -39], [10.5, -39], [11, -35], [2, -34], [1.5, -36]].map(R));
      const tip = [0, 0]; col(166); { const sh = R([13, -79]), a = mix(-1.12, aim, up), el = [sh[0] + Math.cos(a + .35) * 14, sh[1] + Math.sin(a + .35) * 14], c = Math.cos(a), z = Math.sin(a), hd = [el[0] + c * 15, el[1] + z * 15]; if (up < .6) { const l = 1 - up / .6; hd[0] = mix(hd[0], R([-1, -70])[0], l); hd[1] = mix(hd[1], R([-1, -70])[1], l); el[0] = mix(el[0], R([17, -69])[0], l); el[1] = mix(el[1], R([17, -69])[1], l); }
        limb([[...sh, 3.6], [...el, 2.8], [...hd, 1.9]]); const q = (x, y) => [hd[0] + x * c - y * z, hd[1] + x * z + y * c]; if (up > .3) poly([q(-1, -1.8), q(17, -1.4), q(17, .6), q(5.6, 1.3), q(4.6, 3.1), q(-1.6, 4.2)]); tip[0] = q(18, -.4)[0]; tip[1] = q(18, -.4)[1]; }
      col(172); { const hand = N([-6, -73]); limb([R([8.5, -78, 3.5]), R([2.5, -71.5, 2.8]), [mix(R([-3.5, -72.5])[0], hand[0] + 4, .6), mix(R([-3.5, -72.5])[1], hand[1] + 2, .6), 2]]); }
      col(184, 1); { const f = (x, y, a, b) => { const p = R([x, y]); return [p[0] + a * wl + Math.sin(t * 6.3 + x * .2) * b * wv * .4, p[1] + a * wa * .9 + 5 * s * a / 30 * (1 - gust * .5) + Math.sin(t * 7.3 - x * .17) * b * wv]; };
        curve([f(5, -83, 0, 0), f(12, -84.5, 0, 0), f(18, -83, 0, .1), f(25, -86, 3, .5), f(34, -85, 6, 1), [...f(46, -91, 9, 1.7), 1], f(40, -84, 8, 1.4), [...f(48, -81, 9, 1.8), 1], f(34, -79.5, 6, 1), f(24, -80.5, 3, .5), f(15, -78.5, 0, 0), f(6, -79.5, 0, 0)]); }
      col(192); limb([[7.3, -87.5, 3.8], [6.4, -85, 3.2]].map(R)); poly([[3.8, -89], [1.8, -85.9], [4, -85.6]].map(R)); col(192, 1, 1); poly([[2.2, -88.4], [7.6, -88.3], [7.2, -86.3], [4.6, -85.8], [2.5, -86.6]].map(R));
      col(222); { const h = turn(8, -90, -.16 * hat), z = p => R(h([8 + (p[0] - 8) * 1.24, -90 + (p[1] + 90) * 1.24, ...p.slice(2)])); curve([[-5.6, -91.6, 1], [0, -91.4], [8, -91.4], [15, -92.2], [21.5, -95.4, 1], [19, -90.6], [11, -88.7], [2, -88.9]].map(z)); col(228); curve([[2.2, -90.6], [3.2, -97.3], [5.4, -99.2], [8, -98], [10.8, -99.4], [12.8, -97.2], [13.8, -90.6]].map(z)); }
      return tip;
    };
    return { canvas: cv, draw, box: (x, y, u) => [x + X0 * u, y + Y0 * u, U * u, U * u] };
  };
})();
