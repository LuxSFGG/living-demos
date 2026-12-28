/* place.js - paints what stands round the water, all 360 degrees of it, once. Red = how pale it is, green = lit windows and lamps, blue = how far away.
   The half circle over the water gets most of the picture's width; what is behind you is seen out of focus anyway. */
(() => {
  'use strict';
  let W = 4096; const H = 384, TOP = .24, FRONT = 80, SHARE = .7;     // height shown (tangent), half angle of the sharp part, its share of the width
  const X = a => { a = ((a + 540) % 360) - 180; const s = Math.sign(a), b = Math.abs(a); return W * (.5 + s * .5 * (b < FRONT ? b / FRONT * SHARE : SHARE + (b - FRONT) / (180 - FRONT) * (1 - SHARE))); };
  const SC = a => { a = Math.abs(((a + 540) % 360) - 180); return W * .5 * (a < FRONT ? SHARE / FRONT : (1 - SHARE) / (180 - FRONT)); };
  const Y = e => H * (1 - e / TOP), D = 57.3;                       // one degree is 1/57.3 of tangent
  let seed = 1; const R = () => { seed = (seed * 16807) % 2147483647; return (seed & 0xfffff) / 0xfffff; }, r = (a, b) => a + (b - a) * R();
  const nz = (x, s) => { let v = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { const q = x * f + s * 17.3 + i * 9.1, k = Math.floor(q), t = q - k, u = t * t * (3 - 2 * t), h = n => { const z = Math.sin(n * 127.1) * 43758.5; return z - Math.floor(z); }; v += a * (h(k) * (1 - u) + h(k + 1) * u); a *= .5; f *= 2.1; } return v; };
  const col = (p, l, d) => `rgb(${p * 255 | 0},${l * 255 | 0},${d * 255 | 0})`;
  let g;
  function ridge(from, to, hgt, pale, far, trees) {
    g.fillStyle = col(pale, 0, far); g.beginPath(); g.moveTo(X(from), H + 2);
    for (let a = from; a <= to; a += .12) g.lineTo(X(a), Y(Math.max(0, hgt(a) + (trees ? trees * nz(a * 5, 3) : 0)))); g.lineTo(X(to), Y(Math.max(0, hgt(to)))); g.lineTo(X(to), H + 2); g.fill();
  }
  function windows(x, y, w, h, on, big) {
    const nx = Math.max(1, Math.round(w / big)), ny = Math.max(1, Math.round(h / (big * 1.25)));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const l = R() < on ? r(.45, 1) : 0; g.fillStyle = l ? col(.5, l, 0) : col(.05, 0, .1); const s = big * .36; g.fillRect(x + (i + .5) * w / nx - s / 2, y + (j + .5) * h / ny - s * .62, s, s * 1.25); }
  }
  /* a house: width and wall height in metres, seen from dist metres away, its foot at height e */
  function house(a, e, w, h, dist, on, o = {}) {
    const m = SC(a) * D / dist, my = H / TOP / dist, x = X(a), y = Y(e), ww = w * m, hh = h * my, rf = (o.roof || r(2.4, 3.6)) * my, pale = o.pale || r(.42, .95), far = o.far || 0, gable = R() < .35;
    g.fillStyle = col(.13 + far * .1, 0, far); if (gable) { g.beginPath(); g.moveTo(x - ww * .54, y - hh); g.lineTo(x, y - hh - rf * 1.25); g.lineTo(x + ww * .54, y - hh); g.fill(); }
    else { g.beginPath(); g.moveTo(x - ww * .53, y - hh); g.lineTo(x - ww * .42, y - hh - rf); g.lineTo(x + ww * .42, y - hh - rf); g.lineTo(x + ww * .53, y - hh); g.fill(); }
    if (gable) { g.fillStyle = col(pale, 0, far); g.beginPath(); g.moveTo(x - ww * .46, y - hh + .5); g.lineTo(x, y - hh - rf * 1.05); g.lineTo(x + ww * .46, y - hh + .5); g.fill(); }
    g.fillStyle = col(.2, 0, far); for (const c of [-.36, .34]) if (R() < .7) g.fillRect(x + ww * c - m * .45, y - hh - rf - my * 1.3, m * .9, my * 2.4);
    g.fillStyle = col(pale, 0, far); g.fillRect(x - ww / 2, y - hh, ww, hh + 6);
    windows(x - ww * .46, y - hh * .96, ww * .92, hh * .92, on, 2.7 * my);
  }
  const lamp = (a, e, s) => { const x = X(a), y = Y(e), q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, 'rgba(120,255,0,1)'); q.addColorStop(.25, 'rgba(120,255,0,.75)'); q.addColorStop(1, 'rgba(120,255,0,0)'); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); };
  const bump = (a, c, w) => Math.exp(-(((a - c) / w) ** 2));

  const P = {
    harbour() {
      const hill = a => .012 + .135 * bump(a, 44, 26) + .1 * bump(a, 78, 26) + .03 * nz(a * .06, 1) * bump(a, 50, 40);
      ridge(-110, -9, a => .058 * bump(a, -52, 22) + .02 * bump(a, -22, 9) * nz(a * .2, 2) + .006, .16, .85, .004);
      ridge(-110, -18, a => .095 * bump(a, -72, 22) + .03 * bump(a, -34, 9) + .004, .12, .55, .006);
      ridge(4, 125, hill, .13, .4, .008);
      // the village, back rows first
      for (let row = 7; row >= 0; row--) for (let a = 7 + r(0, 1.4) + row * 1.8; a < 104 - row * 5; a += r(.95, 1.75)) {
        const e = hill(a) * (row / 8.6); if (row && (hill(a) < .045 || R() < .16)) continue; const d = 330 + row * 34;
        if (row > 1 && R() < .3) { const m = SC(a) * D / d; g.fillStyle = col(.09, 0, .3); g.beginPath(); g.ellipse(X(a + .8), Y(e + .014), m * r(3, 5), m * r(5, 8), 0, 0, 7); g.fill(); }
        house(a, e, r(6, 10), row ? r(5, 7.5) : r(7, 11), d, a > 77 ? 0 : .34, { far: row * .045 });
      }
      { const a = 39, e = hill(39) * .74, m = SC(a) * D / 520, my = H / TOP / 520, x = X(a), y = Y(e);         // the church
        g.fillStyle = col(.7, 0, .25); g.fillRect(x - 4 * m, y - 24 * my, 8 * m, 30 * my); g.fillRect(x, y - 11 * my, 24 * m, 15 * my); g.fillStyle = col(.15, 0, .25); g.beginPath(); g.moveTo(x - 4.6 * m, y - 24 * my); g.lineTo(x, y - 41 * my); g.lineTo(x + 4.6 * m, y - 24 * my); g.fill();
        g.beginPath(); g.moveTo(x + 3 * m, y - 11 * my); g.lineTo(x + 5 * m, y - 18 * my); g.lineTo(x + 23 * m, y - 18 * my); g.lineTo(x + 25 * m, y - 11 * my); g.fill(); g.fillStyle = col(.5, .85, 0); g.beginPath(); g.arc(x, y - 19 * my, 1.7 * m, 0, 7); g.fill();
        for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + (7 + i * 4.6) * m, y - 5 * my, 1 * m, 3 * my, 0, 0, 7); g.fill(); } }
      for (let a = 7; a < 79; a += 2.15) lamp(a, .0105, 5);                                                   // lamps along the far quay
      g.fillStyle = col(.34, 0, .1); g.beginPath(); g.moveTo(X(-3.6), H + 2); g.lineTo(X(-3.4), Y(.009)); g.lineTo(X(12), Y(.0095)); g.lineTo(X(100), Y(.007)); g.lineTo(X(100), H + 2); g.fill();     // the wall
      { const x = X(-3), m = SC(0) * D / 300; g.fillStyle = col(.75, 0, 0); g.fillRect(x - 1.1 * m, Y(.031), 2.2 * m, Y(.008) - Y(.031)); g.fillStyle = col(.2, 0, 0); g.fillRect(x - 1.6 * m, Y(.0335), 3.2 * m, .8 * m); lamp(-3, .036, 11); }
      for (let i = 0; i < 20; i++) { const a = 10 + i * 2.3 + r(-.7, .7), h = r(.022, .044), x = X(a); g.strokeStyle = col(.32, 0, .05); g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, H); g.lineTo(x, Y(h)); g.stroke(); g.lineWidth = .7; g.beginPath(); g.moveTo(X(a - .62), Y(.006)); g.lineTo(x, Y(h * .94)); g.lineTo(X(a + .7), Y(.006)); g.stroke(); g.fillStyle = col(r(.4, .9), 0, .05); g.beginPath(); g.moveTo(X(a - .7), Y(.0075)); g.lineTo(X(a + .8), Y(.009)); g.lineTo(X(a + .6), H + 1); g.lineTo(X(a - .55), H + 1); g.fill(); }
      back(true);
    },
    wedding() {
      ridge(-125, 125, a => .05 + .05 * nz(a * .035, 4) + .035 * bump(a, -48, 26), .12, .85, .01);
      ridge(-125, 125, a => .028 + .035 * nz(a * .06, 8) + .03 * bump(a, 58, 24), .1, .55, .02);
      const lawn = a => .012 + .012 * bump(a, 22, 40);
      ridge(-125, 125, lawn, .3, .2, .001);
      { const a = 27, m = SC(a) * D / 300, my = H / TOP / 300, x = X(a), y = Y(.02);                             // the house
        g.fillStyle = col(.8, 0, .15); g.fillRect(x - 25 * m, y - 12 * my, 50 * m, 16 * my); g.fillRect(x - 7 * m, y - 15 * my, 14 * m, 15 * my); g.fillStyle = col(.18, 0, .15); g.beginPath(); g.moveTo(x - 26 * m, y - 12 * my); g.lineTo(x - 22 * m, y - 17 * my); g.lineTo(x + 22 * m, y - 17 * my); g.lineTo(x + 26 * m, y - 12 * my); g.fill();
        g.fillStyle = col(.8, 0, .15); g.beginPath(); g.moveTo(x - 8 * m, y - 15 * my); g.lineTo(x, y - 20 * my); g.lineTo(x + 8 * m, y - 15 * my); g.fill(); g.fillStyle = col(.25, 0, .15); for (const c of [-20, -11, 11, 20]) g.fillRect(x + c * m - m, y - 21 * my, 2.4 * m, 6 * my);
        for (let i = -6; i <= 6; i++) for (let j = 0; j < 2; j++) { g.fillStyle = R() < .62 ? col(.5, r(.6, 1), 0) : col(.1, 0, .1); g.fillRect(x + i * 3.7 * m - .8 * m, y - (4.6 + j * 5.2) * my, 1.6 * m, 3.1 * my); } }
      { const a = 6, m = SC(a) * D / 250, my = H / TOP / 250, x = X(a), y = Y(.011);                              // the marquee, lit from inside
        const q = g.createLinearGradient(0, y - 11 * my, 0, y); q.addColorStop(0, col(.95, .14, 0)); q.addColorStop(1, col(.95, .62, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(x - 17 * m, y); g.lineTo(x - 17 * m, y - 3.6 * my);
        for (const p of [-11, 0, 11]) { g.quadraticCurveTo(x + (p - 2.4) * m, y - 4.6 * my, x + p * m, y - 10 * my); g.quadraticCurveTo(x + (p + 2.4) * m, y - 4.6 * my, x + (p + 5.6) * m, y - 3.7 * my); } g.lineTo(x + 17 * m, y); g.fill();
        g.strokeStyle = col(.3, .2, 0); g.lineWidth = 1; for (let i = -17; i <= 17; i += 3.4) { g.beginPath(); g.moveTo(x + i * m, y); g.lineTo(x + i * m, y - 3.6 * my); g.stroke(); } }
      for (let i = 0; i < 34; i++) { const t = i / 33, a = 12 + t * 34; lamp(a, .0235 + .008 * Math.abs(Math.sin(t * 15.7)), 4); }  // lights on strings
      for (let i = 0; i < 60; i++) { const a = r(-90, 92), d = r(200, 320), m = SC(a) * D / d; if (a > -4 && a < 40) continue; g.fillStyle = col(r(.07, .14), 0, .2); const x = X(a), y = Y(lawn(a)), h = r(8, 17) * m; g.fillRect(x - .4 * m, y - h * .5, .8 * m, h * .5); for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(x + r(-.3, .3) * h, y - h * r(.45, .95), h * r(.16, .3), 0, 7); g.fill(); } }
      { const x = X(-9), m = SC(0) * D / 210; g.fillStyle = col(.5, 0, .05); g.fillRect(x - 14 * m, Y(.0075), 14 * m, 1.4 * m); for (let i = 0; i < 5; i++) g.fillRect(x - (13.5 - i * 3) * m, Y(.0075), .5 * m, 9); lamp(-9.1, .016, 7); }      // jetty
      back(false);
    },
    village() {
      ridge(-125, 125, a => .035 + .05 * nz(a * .03, 6) + .03 * bump(a, 40, 30), .11, .85, .012);
      ridge(-125, 125, a => .016 + .01 * nz(a * .1, 7), .14, .4, .012);
      for (let row = 2; row >= 0; row--) for (let a = -44 + r(0, 3); a < 70; a += r(2.2, 5.4)) { if (R() < .2) continue; house(a, .011 + row * .008, r(8, 13), r(4.5, 6), 230 + row * 50, .5, { far: row * .1, roof: r(3.4, 4.6) }); if (R() < .55) { const m = SC(a) * D / 240; g.fillStyle = col(.08, 0, .15); for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(X(a + 1.7) + r(-3, 3) * m, Y(.03) + r(-5, 4) * m, r(2.4, 4.2) * m, 0, 7); g.fill(); } } }
      { const a = 20, m = SC(a) * D / 240, my = H / TOP / 240, x = X(a), y = Y(.013); g.fillStyle = col(.75, 0, .1); g.fillRect(x - 4 * m, y - 19 * my, 8 * m, 23 * my); g.fillRect(x, y - 9 * my, 24 * m, 12 * my); for (let i = 0; i < 4; i++) g.fillRect(x + (-4 + i * 2.2) * m, y - 20.6 * my, 1.4 * m, 2 * my); g.fillStyle = col(.15, 0, .1); g.beginPath(); g.moveTo(x + 3 * m, y - 9 * my); g.lineTo(x + 6 * m, y - 16 * my); g.lineTo(x + 22 * m, y - 16 * my); g.lineTo(x + 25 * m, y - 9 * my); g.fill(); g.fillStyle = col(.5, .9, 0); g.beginPath(); g.arc(x, y - 14 * my, 1.5 * m, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + (7 + i * 4.6) * m, y - 4.4 * my, .9 * m, 2.6 * my, 0, 0, 7); g.fill(); } }
      ridge(-125, 125, a => .011 + .002 * nz(a * .5, 9), .32, .05, .0015);
      { const x = X(-10), m = SC(0) * D / 170, y = Y(.0115); g.fillStyle = col(.1, .1, 0); g.beginPath(); g.moveTo(x - 4 * m, y); g.lineTo(x, y - 5.5 * m); g.lineTo(x + 4 * m, y); g.fill(); for (let i = 0; i < 40; i++) { const t = R(); g.fillStyle = `rgba(150,255,0,${.7 - t * .5})`; g.beginPath(); g.ellipse(x + r(-3, 3) * m * (1 - t * .7), y - t * 9.5 * m, r(.4, 1.1) * m, r(1, 2.4) * m, 0, 0, 7); g.fill(); } lamp(-10, .034, 46); }     // the bonfire
      for (let i = 0; i < 26; i++) { const a = -26 + i * 1.7 + r(-.5, .5), m = SC(a) * D / 160; g.fillStyle = col(.2, 0, 0); g.beginPath(); g.ellipse(X(a), Y(.0165), .33 * m, .95 * m, 0, 0, 7); g.arc(X(a), Y(.0235), .26 * m, 0, 7); g.fill(); }
      back(false);
    },
  };
  function back(town) {                                              // behind you: only seen soft
    if (town) {                                                      // the shore we came along: low, wooded, a few farms with somebody still up
      const f = a => .011 + .05 * bump(a, 172, 34) + .02 * bump(a, 226, 20) + .016 * nz(a * .09, 11), A = a => a > 180 ? a - 360 : a, land = (p, d, k, t) => { ridge(112, 179.9999, a => f(a) * k, p, d, t); ridge(-180, -104, a => f(a + 360) * k, p, d, t); };
      land(.15, .75, 1.5, .007); land(.12, .45, 1, .011);
      for (let a = 106 + r(0, 2); a < 250; a += r(1.6, a > 150 && a < 200 ? 3 : 7)) { if (Math.abs(a - 180) < 2) continue; const e = R() < .5 ? 0 : f(a) * r(.2, .7); house(A(a), e, r(8, 13), r(4.5, 7), r(330, 430), .4, { far: .15 }); }
      for (let a = 108; a < 200; a += r(3, 6)) if (Math.abs(a - 180) > 1.5) lamp(A(a), .0105, 4);
      land(.2, .1, .16, .0015); }
    else { { const f = a => .06 + .08 * nz(a * .1, 11); ridge(100, 179.9, f, .09, .1, .03); ridge(-180, -98, f, .09, .1, .03); } }
  }
  window.Place = { W, H, TOP, FRONT, SHARE, paint(name) { W = Place.W; const c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); seed = 77; P[name](); g = null; return c; } };
})();
