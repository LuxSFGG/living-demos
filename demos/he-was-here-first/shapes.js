/* shapes.js - the titan's outlines. Flat shapes only: every form here is a list of points.
   A sprite is a stack of parts painted back to front. R is how far the roundness reaches in from the edge,
   rough how craggy the skin is. paint.js turns these outlines into something light can fall on. */
(() => {
  'use strict';
  // Smooth line through the points. A point given as [x, y, 1] stays a sharp corner.
  const curve = (P, k = 10) => {
    const n = P.length, out = [], g = j => P[((j % n) + n) % n];
    for (let i = 0; i < n; i++) {
      let a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); if (b[2]) a = b; if (c[2]) d = c;
      for (let q = 0; q < k; q++) { const t = q / k; out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
    }
    return out;
  };
  const oval = (x, y, rx, ry, n = 20) => Array.from({ length: n }, (_, i) => [x + rx * Math.cos(i / n * 6.2832), y + ry * Math.sin(i / n * 6.2832)]);
  // A limb: smooth path of [x, y, half-width] as overlapping polygons.
  const tube = (P, k = 8) => {
    const Q = [], n = P.length, out = [];
    for (let i = 0; i < n - 1; i++) {
      const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, n - 1)];
      for (let q = 0; q < k; q++) { const t = q / k; Q.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
    }
    Q.push(P[n - 1]);
    for (const [x, y, r] of Q) out.push(oval(x, y, Math.max(r, .05), Math.max(r, .05)));
    for (let i = 0; i + 1 < Q.length; i++) {
      const a = Q[i], b = Q[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) + 1e-6, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, ra = Math.max(a[2], .05), rb = Math.max(b[2], .05);
      out.push([[a[0] + nx * ra, a[1] + ny * ra], [b[0] + nx * rb, b[1] + ny * rb], [b[0] - nx * rb, b[1] - ny * rb], [a[0] - nx * ra, a[1] - ny * ra]]);
    }
    return out;
  };
  const flip = P => P.map(p => p.map(([x, y]) => [-x, y]));
  const sprites = {};
  const sprite = (name, f) => {
    const parts = [], add = (polys, R, rough = 0, o = {}) => parts.push({ polys, R, rough, ...o });
    add.both = (polys, R, rough, o) => { add(polys, R, rough, o); add(flip(polys), R, rough, o); };
    f(add); sprites[name] = parts;
  };
  const spike = (x, y, deg, L, w) => { const a = deg * Math.PI / 180, c = Math.cos(a), q = Math.sin(a); return [[x - q * w, y + c * w], [x + c * L * .5 - q * w * .62, y + q * L * .5 + c * w * .62], [x + c * L, y + q * L], [x + c * L * .45 + q * w * .5, y + q * L * .45 - c * w * .5], [x + q * w, y - c * w]]; };

  sprite('body', add => {
    // spine and shoulder spikes, behind everything
    for (const [x, y, a, L, w] of [[100, 118, -82, 90, 22], [165, 150, -71, 170, 34], [250, 172, -59, 235, 42], [338, 205, -47, 225, 46], [412, 262, -30, 170, 42], [448, 340, -10, 110, 34]]) add.both([spike(x, y, a, L, w)], 20, 9);
    add([curve([[0, 30], [70, 44], [170, 98], [300, 138], [404, 190], [456, 270], [450, 370], [446, 470], [470, 560], [480, 640], [0, 655], [-480, 640], [-470, 560], [-446, 470], [-450, 370], [-456, 270], [-404, 190], [-300, 138], [-170, 98], [-70, 44]])], 95, 24);
    add.both([curve([[14, 60], [90, 72], [190, 116], [250, 150], [160, 176], [60, 196], [20, 150]])], 34, 18);           // the yoke of the neck
    add.both([curve([[22, 226, 1], [90, 176], [210, 172], [306, 214], [336, 300], [268, 380], [140, 404], [40, 372, 1]])], 50, 22);
    add(flip(tube([[395, 240, 98], [500, 370, 86], [590, 520, 72], [640, 620, 80]])), 66, 20);           // his far arm, planted behind the mountains
    // shoulders: slabs of rock lying on one another
    add.both([curve([[286, 150], [400, 150], [492, 236], [506, 352], [430, 418], [330, 336]])], 60, 20);
    add.both([curve([[330, 214, 1], [404, 212], [470, 252], [512, 330, 1], [450, 330], [380, 280]])], 24, 15);
    add.both([curve([[300, 142, 1], [392, 140], [470, 196], [506, 262, 1], [420, 250], [344, 206]])], 24, 14);
    add.both([curve([[276, 126, 1], [350, 112], [412, 138], [446, 184, 1], [370, 180], [306, 166]])], 18, 11);
  });

  // The great horns are pieces of their own, because they can be broken off. Drawn for the right side, mirrored for the left.
  // Ringed like a ram's: short overlapping sleeves, root last.
  const horn = [[40, -44, 31], [112, -74, 30], [184, -132, 25], [222, -214, 17.5], [208, -290, 10], [164, -348, .6]];
  const along = (P, u) => { const n = P.length - 1, q = Math.min(n - 1e-6, u * n), i = Math.floor(q), t = q - i, g = j => P[Math.min(Math.max(j, 0), n)], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return [0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)); };
  const sleeves = (add, P, u0, u1, n, R, rough) => { for (let i = n; i--;) { const f = k => u0 + (u1 - u0) * (1 - (1 - k) ** 1.0), a = f(i / n), b = f(Math.min(1, (i + 1.35) / n)), pts = [0, .33, .66, 1].map(t => { const p = along(P, a + (b - a) * t); return [p[0], p[1], p[2] * (1.07 - .16 * t)]; }); add(tube(pts, 3), R * Math.max(.3, 1 - a), rough); } };
  sprite('horn', add => { add(tube(horn, 14), 25, 4); sleeves(add, horn, 0, .74, 11, 22, 5); });
  sprite('stump', add => { add([[[84, -96], [122, -108], [114, -90], [140, -80], [118, -66], [128, -44], [104, -46], [92, -34]]], 12, 14); sleeves(add, horn, 0, .22, 3, 22, 6); });
  sprite('skull', add => {
    for (const q of [1, -1]) { const P = [[q * 56, -8, 20], [q * 108, -2, 17], [q * 142, 40, 13], [q * 134, 94, 8], [q * 100, 122, .5]]; add(tube(P), 15, 3); sleeves(add, P, 0, .7, 6, 15, 4); }
    const h = [[0, -112, 1], [14, -92], [30, -100, 1], [54, -84], [72, -56], [80, -22], [80, 10], [74, 44], [62, 74], [48, 94], [30, 100]];
    add([curve([...h, ...h.slice(1).reverse().map(([x, y, c]) => c ? [-x, y, 1] : [-x, y])])], 46, 10);
  });

  sprite('jaw', add => {
    for (const [x, y, a, L, w] of [[0, 140, 90, 104, 13], [17, 136, 82, 80, 11], [-17, 136, 98, 80, 11], [35, 124, 74, 66, 11], [-35, 124, 106, 66, 11], [51, 104, 62, 52, 10], [-51, 104, 118, 52, 10], [62, 80, 48, 38, 9], [-62, 80, 132, 38, 9]]) add([spike(x, y, a, L, w)], 9, 6, { dim: .55 });
    add([[...curve([[-66, 40, 1], [-70, 78], [-58, 116], [-36, 146], [-12, 164], [0, 172, 1], [12, 164], [36, 146], [58, 116], [70, 78], [66, 40, 1], [50, 76], [40, 104], [22, 122], [0, 126], [-22, 122], [-40, 104], [-50, 76]])]], 20, 9, { dim: .6 });
    add.both([[[6, 168], [4, 134], [22, 124], [40, 108], [50, 116], [30, 146]]], 9, 7, { dim: .6 });
  });
  sprite('lowteeth', add => {
    for (const [x, w, L, q] of [[-37, 6.5, 44, 6], [37, 6.5, 44, -6], [-24, 5, 22, 2], [24, 5, 25, -1], [-12, 4.6, 29, 1], [12, 4.6, 26, -2], [0, 4, 17, 1]]) { const y = 128 - Math.abs(x) * .2; add([[[x - w, y], [x - w * .6 + q * .3, y - L * .5], [x + q, y - L], [x + w * .65 + q * .3, y - L * .5], [x + w, y]]], 5, 1.5, { dim: .5 }); }
    add([[[-58, 100], [-46, 110], [-38, 106], [-30, 116], [-20, 113], [-12, 121], [0, 117], [12, 121], [20, 113], [30, 116], [38, 106], [46, 110], [58, 100], [54, 122], [30, 140], [0, 146], [-30, 140], [-54, 122]]], 9, 9, { dim: .45 });
  });

  sprite('face', add => {
    add.both([curve([[7, 16], [28, -12], [62, -34], [88, -36], [80, 0], [58, 26], [26, 36], [10, 30]])], 10, 0, { hole: 1 });        // sockets
    for (const [x, w, L, q] of [[-41, 8, 56, 7], [41, 8, 56, -7], [-28, 5.4, 30, 1], [28, 5.4, 33, 0], [-16, 5.6, 38, 2], [16, 5.6, 35, -2], [-5, 4.6, 24, 0], [5, 4.6, 27, 0]]) add([[[x - w, 66], [x - w * .7 + q * .3, 66 + L * .5], [x + q, 66 + L], [x + w * .6 + q * .3, 66 + L * .5], [x + w, 66]]], 5, 1.5, { dim: .55 });
    add([[[-60, 52], [-34, 42], [-12, 50], [0, 44], [12, 50], [34, 42], [60, 52], [58, 84], [50, 94], [46, 82], [35, 78], [30, 86], [22, 74], [10, 78], [0, 72], [-10, 78], [-22, 74], [-30, 86], [-35, 78], [-46, 82], [-50, 94], [-58, 84]]], 12, 11, { dim: .42 });   // upper jaw, torn edge
    add([curve([[0, 30, 1], [9, 44], [13, 60], [0, 54, 1], [-13, 60], [-9, 44]])], 5, 0, { hole: 1 });                                  // nose, burnt away
    add.both([[[20, 44], [38, 40], [66, 22], [94, 2], [122, -4], [100, 28], [86, 50], [66, 62], [48, 64], [30, 58]]], 12, 9, { dim: .6 });            // cheeks: blades swept back
    add([curve([[0, -100, 1], [10, -66], [7, -24], [12, 8], [7, 30], [0, 40, 1], [-7, 30], [-12, 8], [-7, -24], [-10, -66]])], 9, 5, { dim: .5 });   // ridge from crown to nose
    add.both([[[13, -86], [34, -88], [58, -66], [68, -44], [42, -40], [18, -46]]], 12, 9, { dim: .4 });                                             // plates of the forehead
    add.both([[[2, 18], [8, -4], [30, -26], [58, -46], [84, -58], [112, -78], [100, -44], [86, -26], [62, -14], [40, -2], [20, 12]]], 13, 9); // the brow: heavy, down-turned
  });

  // The reaching arm. Each piece lies along +x from its joint, 300 long (bones 100), so it can be stretched between two points.
  sprite('upper', add => { add(tube([[0, 0, 88], [130, -6, 86], [300, 0, 62]]), 62, 20); add([curve([[-40, -78, 1], [70, -98], [180, -84], [250, -40, 1], [120, -34], [10, -30]])], 26, 15); add([curve([[10, 20, 1], [120, 28], [250, 20, 1], [170, 66], [60, 78]])], 22, 14); });
  sprite('fore', add => {
    for (const [x, y, a, L, w] of [[-8, -30, -160, 120, 30], [70, -66, -132, 96, 24], [138, -58, -126, 84, 19], [200, -46, -120, 62, 15], [70, 62, 128, 66, 18]]) add([spike(x, y, a, L, w)], 14, 8);
    add(tube([[0, 0, 66], [60, -3, 74], [170, 0, 60], [300, 0, 46]]), 52, 18);
    add([curve([[-30, -50, 1], [80, -78], [190, -56], [296, -30, 1], [200, -16], [80, -16], [0, -14]])], 22, 13); add([curve([[20, 10, 1], [110, 14], [250, 10, 1], [180, 42], [80, 62], [16, 48]])], 20, 13);
  });
  sprite('palm', add => {                                                                                                                // fingers towards -y, wrist at (0, 74)
    add([curve([[-60, -44], [-40, -74], [-4, -84], [36, -74], [66, -42], [62, 6], [48, 48], [40, 94], [-40, 94], [-48, 46], [-68, 12]])], 34, 14);
    add([curve([[-56, 40, 1], [-70, 0], [-58, -36], [-32, -26], [-20, 14], [-32, 52]])], 15, 9);                                       // ball of the thumb
    for (const [x, y, X, Y] of [[-33, -54, -17, 40], [-4, -62, -3, 46], [28, -52, 14, 42], [44, -30, 26, 30]]) add([[[x - 8, y], [x + 8, y - 2], [(x + X) / 2 + 5, (y + Y) / 2], [X + 1, Y], [(x + X) / 2 - 5, (y + Y) / 2]]], 7, 7);
  });
  sprite('bone', add => { add(tube([[0, 0, 21.5], [14, 0, 20.5], [50, 1, 15.5], [84, 0, 17.5], [100, 0, 19]]), 16, 9); add([[[-16, -11], [2, -23], [28, -18], [44, -9], [16, -2], [-4, 2]]], 8, 7); });
  sprite('claw', add => { add(tube([[0, 0, 17], [28, -9, 15.5], [66, -11, 9.5], [100, 9, .4]]), 13, 3); add(tube([[-4, 0, 18.5], [10, -3, 17.5], [22, -6, 15]]), 10, 8); });

  window.Shapes = { sprites, curve, oval, tube };
})();
