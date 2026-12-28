/* main.js - the director: how he runs, breaks, hangs in the air, comes home with gold, and what happens to the shop. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q), canvas = $('#stage'), Q = new URLSearchParams(location.search), hand = Q.has('hand'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) < 600;
  const fail = () => { document.body.classList.add('still'); window.Bull = null; }; let D; try { D = Draw(canvas, { ink: small ? 1024 : 2048, shadow: small ? 1024 : 1536, aa: small ? 2 : 4 }); } catch (e) { console.error(e); } if (!D) return fail();
  const sin = Math.sin, cos = Math.cos, PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, hs = n => { const s = sin(n * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
  const HOME = -2.5, HIT = .75;
  // ---- the skeleton: joint, parent
  const J = [[0, 1.0, 0, -1], [0, 1.1, .25, 0], [0, 1.1, -.35, 0], [0, 1.22, .74, 1], [0, 1.28, 1.14, 3], [.23, .98, .55, 1], [.22, .52, .565, 5], [.22, .165, .56, 6], [-.23, .98, .55, 1], [-.22, .52, .565, 8], [-.22, .165, .56, 9], [.215, 1.0, -.60, 2], [.215, .53, -.79, 22], [.215, .165, -.73, 12], [-.215, 1.0, -.60, 2], [-.215, .53, -.79, 23], [-.215, .165, -.73, 15], [0, 1.36, -.92, 2], [0, .95, -1.10, 17], [0, .60, -1.09, 18], [.17, 1.33, 1.10, 4], [-.17, 1.33, 1.10, 4], [.225, .76, -.56, 11], [-.225, .76, -.56, 14]], ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 22, 12, 13, 14, 23, 15, 16, 17, 18, 19, 20, 21];
  const M = J.map(() => new Float64Array(12)), bones = new Float32Array(288), ang = J.map(() => [0, 0, 0]);
  function solve(root) {
    for (const b of ORDER) {
      const [ax, ay, az] = ang[b], [px, py, pz, pa] = J[b], cx = cos(ax), sx = sin(ax), cy = cos(ay), sy = sin(ay), cz = cos(az), sz = sin(az);
      const r = [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx, cx * sz, cx * cz, -sx, -sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx], t = [px - r[0] * px - r[1] * py - r[2] * pz, py - r[3] * px - r[4] * py - r[5] * pz, pz - r[6] * px - r[7] * py - r[8] * pz], m = M[b];
      if (pa < 0) { const k = root.s; for (let i = 0; i < 3; i++) { m[i * 4] = r[i * 3] * k; m[i * 4 + 1] = r[i * 3 + 1] * k; m[i * 4 + 2] = r[i * 3 + 2] * k; m[i * 4 + 3] = t[i] * k + [root.x, root.y, root.z][i]; } }
      else { const p = M[pa]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) m[i * 4 + j] = p[i * 4] * r[j] + p[i * 4 + 1] * r[3 + j] + p[i * 4 + 2] * r[6 + j]; m[i * 4 + 3] = p[i * 4] * t[0] + p[i * 4 + 1] * t[1] + p[i * 4 + 2] * t[2] + p[i * 4 + 3]; } }
    }
    for (let b = 0; b < 24; b++) bones.set(M[b], b * 12);
  }
  const S = { mode: 'idle', t: 0, mt: 0, n: 0, ph: 0, run: 0, z: HOME, x: 0, yaw: .62, v: 0, fly: false, ft: 0, rate: 1, home: 0, bones, gold: new Float32Array(4), eye: [0, 1, 4], vp: new Float32Array(16), focus: [0, .9, 0], span: 2.6, foot: [0, 0, 1, 0], dim: 1, vig: 1, show: true, shop: 0, shopRate: 0, cup: new Float32Array(4), cupT: -1, az: 0, el: 0, azT: 0, elT: 0, shake: 0, idle: 0, look: 0, lookT: 0, nod: 0, paw: 0, hold: false, seed: 0, cam: null };
  function pose() {
    const g = S.run, f = S.ph * 2 * PI, t = S.t, pr = S.n * .05, br = sin(t * 1.9) * .5 + .5; for (const a of ang) a[0] = a[1] = a[2] = 0;
    ang[0] = [g * .10 * sin(f + .9) - pr * .12, S.yaw, 0]; ang[1][0] = g * .10 * sin(f + 2.2) - .008 * br - pr * .5; ang[2][0] = -g * .20 * sin(f + 2.0);
    const lk = S.look; ang[3] = [mix(.03 - pr * 1.5 - .02 * br, .13 + .10 * sin(f + 2.6), g) + S.nod * .5 + S.paw * .22, lk * .45, 0]; ang[4] = [mix(-.04 + pr * 1.0, .24 - .10 * sin(f + 2.6), g) + S.nod * .4 + S.paw * .15, lk * .55, lk * .12 + .02 * sin(t * .7)];
    const front = (b, o) => { const a = -cos(f + o), k = Math.max(0, -sin(f + o - .35)); ang[b][0] = g * (.78 * a - .12); ang[b + 1][0] = g * (1.55 * k + .05); ang[b + 2][0] = g * (.9 * k - .25 * Math.max(0, a * -1)); ang[b][2] = 0; };
    const back = (b, st, o) => { const a = -cos(f + o), k = Math.max(0, -sin(f + o - .3)); ang[b][0] = g * (.72 * a - .05); ang[st][0] = g * (1.05 * k); ang[b + 1][0] = g * (-.75 * k + .22 * a); ang[b + 2][0] = g * (.8 * k); };
    front(5, 0); front(8, .55); back(11, 22, PI + .1); back(14, 23, PI + .6);
    if (S.paw > 0) { const q = S.paw, p = S.t * 7.5, k = Math.max(0, sin(p)); ang[8][0] = q * (-.50 * k + .30 * Math.max(0, -sin(p))); ang[9][0] = q * (1.15 * k); ang[10][0] = q * .7 * k; }
    ang[17] = [mix(.05 + .04 * sin(t * 1.3), -1.0 + .25 * sin(f), g), .10 * sin(t * 1.1), .16 * sin(t * 1.45)]; ang[18] = [mix(0, .35 + .3 * sin(f - .8), g), 0, .22 * sin(t * 1.45 - .7)]; ang[19] = [mix(0, .3 * sin(f - 1.6), g), 0, .28 * sin(t * 1.45 - 1.5)];
    const e = .25 * Math.max(0, sin(t * 2.3) * sin(t * .61)); ang[20] = [0, .10 + e + g * .5, .05 * sin(t * 3)]; ang[21] = [0, -.10 - .3 * Math.max(0, sin(t * 1.7 + 2) * sin(t * .53)) - g * .5, 0];
    solve({ x: S.x, y: g * (.06 + .075 * sin(f + 3.6)), z: S.z, s: 1 + S.n * .012 });
  }
  // ---- the pieces
  let B = null; const PW = D.PW, fly = new Float32Array(PW * 12);
  const skinAt = (s, o, k) => { const c = B.cen, w = B.sb, x = c[s * 4], y = c[s * 4 + 1], z = c[s * 4 + 2]; let a = 0, b = 0, d = 0; for (let j = 0; j < 4; j++) { const q = w[s * 8 + 4 + j]; if (!q) continue; const m = M[w[s * 8 + j]]; a += q * (m[0] * x + m[1] * y + m[2] * z + m[3]); b += q * (m[4] * x + m[5] * y + m[6] * z + m[7]); d += q * (m[8] * x + m[9] * y + m[10] * z + m[11]); } o[k] = a; o[k + 1] = b; o[k + 2] = d; };
  const G = 9.8, FLOOR = .016; let T0, V0, AX, SEG, PS, QS, HM, last = 0;
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, r = [0, 1, 2, 3].map(i => a[i] * (1 - t) + b[i] * t * s), l = Math.hypot(...r) || 1; return r.map(v => v / l); };
  const qrot = (q, v) => { const [x, y, z, w] = q, a = y * v[2] - z * v[1] + w * v[0], b = z * v[0] - x * v[2] + w * v[1], c = x * v[1] - y * v[0] + w * v[2]; return [v[0] + 2 * (y * c - z * b), v[1] + 2 * (z * a - x * c), v[2] + 2 * (x * b - y * a)]; };
  function shatter(force = 1) {
    const n = B.n; T0 = new Float32Array(n * 3); SEG = []; AX = []; const cz = S.z + .15, glass = S.z + 2.35, seed = S.n * 71 + 3;
    for (let s = 0; s < n; s++) {
      skinAt(s, T0, s * 3); const p = [T0[s * 3], T0[s * 3 + 1], T0[s * 3 + 2]], r = k => hs(s * 1.37 + k * 17.3 + seed), dx = p[0] - S.x, dy = p[1] - 1.0, dz = p[2] - cz, l = Math.hypot(dx, dy, dz) || 1, sm = clamp(1.6 - B.cen[s * 4 + 3] * 16, .6, 1.5), k = (.62 + .85 * r(1) * r(2)) * sm * force;
      let v = [dx * 2.6 * k + dx / l * .5 * k + (r(3) - .5) * .8, dy * 1.35 * k + dy / l * .4 * k + .6 + (r(4) - .5) * .8, dz * 1.25 * k + dz / l * .4 * k + .5 + (r(5) - .5) * .8], t = 0, P = p.slice(); const L = []; let hits = 0;
      for (let q = 0; q < 6; q++) {
        L.push([t, ...P, ...v]); if (hits > 2) { L[L.length - 1].splice(4, 3, 0, 1e-9, 0); break; } const y = Math.max(0, P[1] - FLOOR), tf = (v[1] + Math.sqrt(v[1] * v[1] + 2 * G * y)) / G, tg = v[2] > 0 && P[2] < glass ? (glass - P[2]) / v[2] : 99, h = Math.min(tf, tg);
        P = [P[0] + v[0] * h, P[1] + v[1] * h - .5 * G * h * h, P[2] + v[2] * h]; t += h; if (tg < tf) v = [v[0] * .8 + (r(6) - .5), v[1] - G * h, -v[2] * .22]; else { hits++; P[1] = FLOOR; v = [v[0] * .55, (hits < 3 ? .8 : 0) * (.7 + r(6 + q) * 1.1) / hits, v[2] * .55]; }
      }
      const a = [r(7) - .5, r(8) - .5, r(9) - .5], m = Math.hypot(...a) || 1, w = (1.0 + 4.0 * r(10) * r(10)) * (r(11) > .5 ? 1 : -1), tr = L[L.length - 1][0], h = w * tr * .5, q = [a[0] / m * sin(h), a[1] / m * sin(h), a[2] / m * sin(h), cos(h)], nn = qrot(q, [B.nor[s * 3], B.nor[s * 3 + 1], B.nor[s * 3 + 2]]), up = nn[1] >= 0 ? 1 : -1, f = [-nn[2] * up, 0, nn[0] * up, 1 + nn[1] * up], fl = Math.hypot(...f) || 1;
      SEG.push(L); AX.push([a[0] / m, a[1] / m, a[2] / m, w, tr, qmul(f.map(v => v / fl), q)]); fly.set([T0[s * 3], T0[s * 3 + 1], T0[s * 3 + 2], 0], (PW * 2 + s) * 4);
    }
    S.fly = true; S.ft = 0; S.home = 0;
  }
  function pieces() {
    const t = S.ft; for (let s = 0; s < B.n; s++) {
      const L = SEG[s]; let i = L.length - 1; while (i > 0 && L[i][0] > t) i--; const g = L[i], u = t - g[0], end = i === L.length - 1 && g[5] < 1e-6, a = AX[s], h = a[3] * Math.min(t, a[4]) * .5; let q = [a[0] * sin(h), a[1] * sin(h), a[2] * sin(h), cos(h)]; const k = ss(a[4] - .34, a[4], t); if (k > 0) q = nlerp(q, a[5], k);
      const o = s * 4; fly[o] = g[1] + g[4] * u; fly[o + 1] = end ? FLOOR : g[2] + g[5] * u - .5 * G * u * u; fly[o + 2] = g[3] + g[6] * u; fly[o + 3] = 0; fly.set(q, PW * 4 + o); fly[PW * 8 + o + 3] = 0;
    }
  }
  function gather() { PS = fly.slice(0, B.n * 4); QS = fly.slice(PW * 4, (PW + B.n) * 4); S.home = 1e-6; const n = S.n + 1, W = [0, 1, 1.35, 1.1], H = [0, .045, .42, 1.01]; S.gold.set([W[S.n], W[n], H[S.n], H[n]]); HM = new Float32Array(B.n); let best = -9; for (let s = 0; s < B.n; s++) { const c = B.cen; HM[s] = .10 + (c[s * 4 + 1] / 1.7) * .62 + hs(s * 3.3 + S.n) * .26; const q = c[s * 4 + 1] + (c[s * 4] > 0 ? .5 : 0) + c[s * 4 + 2] * .5; if (q > best) { best = q; last = s; } } HM[last] = 1.18; S.land = 0; }
  const DUR = .72, LEN = 1.95;
  function homing(dt) {
    S.home += dt; const t = S.home, tmp = [0, 0, 0]; let done = true; for (let s = 0; s < B.n; s++) {
      skinAt(s, tmp, 0); const o = s * 4, u = clamp((t - HM[s]) / DUR), e = u * u * (3 - 2 * u) * mix(.75, 1, u), a = hs(s * 5.1) * 2 * PI, w = sin(PI * u) * (1 - u) * .85, q0 = [QS[o], QS[o + 1], QS[o + 2], QS[o + 3]];
      const lift = Math.min(1, t * 1.6) * .10 * (u <= 0 ? sin(t * 9 + s) * .15 + 1 : 0) * hs(s * 9.1); fly[o] = mix(PS[o], tmp[0], e) + cos(a) * w; fly[o + 1] = Math.max(FLOOR, mix(PS[o + 1] + lift * (1 - u), tmp[1], e) + Math.abs(sin(a)) * w * .8); fly[o + 2] = mix(PS[o + 2], tmp[2], e) + sin(a * 1.7) * w; const spin = (1 - e) * (1 - e) * u * 5; let q = nlerp(q0, [0, 0, 0, 1], e); q = nlerp(qmul([sin(spin * .5) * cos(a), sin(spin * .5) * sin(a), 0, cos(spin * .5)], q), [0, 0, 0, 1], u * u * u); fly.set(q, PW * 4 + o);
      const tl = t - HM[s] - DUR; fly[o + 3] = tl > -.02 ? 1 : 0; fly[PW * 8 + o + 3] = tl > 0 ? Math.exp(-tl * 4.2) : 0; fly.set(tmp, PW * 8 + o); if (tl < .45) done = false;
    }
    if (done) whole();
  }
  function whole() { S.fly = false; S.home = 0; S.n++; S.gold[0] = S.gold[1]; S.gold[2] = S.gold[3]; go('idle'); }
  // ---- the shelves
  const CUP = [ROOM.x - .16, ROOM.y0 + ROOM.row * 2 + .022, -.55]; const IT = [[], [], [], [], [], []];
  (() => {
    let k = 1; const r = () => hs(k++ * 1.931), put = (y, x, py, z, ry, sc, tb) => IT[y].push(x, py, z, ry, sc, Math.floor(r() * 997) + .5, y, tb);
    const cell = (x, y, z, ry, i, rw, wd) => {
      const f = [sin(ry), cos(ry)], g = [cos(ry), -sin(ry)], back = -ROOM.deep * .52, tb = Math.hypot(x, z - 2.2) * .13 + r() * .18, at = (a, b) => [x + f[0] * (back + b) + g[0] * a, z + f[1] * (back + b) + g[1] * a]; const c = r();
      if (c < .30) { const [a, b] = at(0, -.05); put(5, a, y, b, ry, 1.05 + .12 * r(), tb); if (r() > .5) { const [a, b] = at(.20 * (r() > .5 ? 1 : -1), .13); put(4, a, y, b, ry, 1.05, tb + .05); } }
      else if (c < .52) { const [a, b] = at(0, 0); put(0, a, y, b, ry + r() * 6, 1.0 + .18 * r(), tb); } else if (c < .70) { const [a, b] = at(0, 0); put(1, a, y, b, ry + r() * 6, .98 + .2 * r(), tb); }
      else if (c < .84) { for (const q of [-.17, .17]) { const [a, b] = at(q, (r() - .5) * .08); put(r() > .4 ? 3 : 0, a, y, b, r() * 6, .92 + .2 * r(), tb + r() * .1); } }
      else { for (let j = 0; j < 3; j++) { const [a, b] = at(0, 0); put(2, a, y + j * .052, b, r() * 6, .9, tb + j * .04); } }
    };
    const T = .022; for (let rw = 0; rw < 5; rw++) { const y = ROOM.y0 + ROOM.row * rw + T; for (let i = 0; i < 16; i++) { const z = ROOM.z0 + (i + .5) * ROOM.cs; if (Math.abs(z - CUP[2]) > ROOM.cs * .5 || rw !== 2) cell(ROOM.x, y, z, -PI / 2, i, rw); else { put(4, ROOM.x + .16, y, z, -PI / 2, 1.9, 999); CUP[2] = z; } cell(-ROOM.x, y, z, PI / 2, i, rw); } for (let i = 0; i < 12; i++) cell(-ROOM.x + (i + .5) * ROOM.cb, y, ROOM.z0, 0, i, rw); }
  })();
  // ---- the play
  const CAM = { charge: 0 }, snd = (...a) => window.Sound && Sound.play(...a);
  function go(m) { S.mode = m; S.mt = 0; }
  function charge() { if (S.mode === 'idle') { go('charge'); S.v = 0; S.lookT = 0; return true; } return false; }
  function wreck() { S.shopRate = 1; S.shop = 1e-4; }
  function tick(dt) {
    S.t += dt; S.mt += dt; S.seed = (S.seed + 1) % 97; const m = S.mode;
    if (m === 'idle') { S.run = Math.max(0, S.run - dt * 4); S.z = mix(S.z, HOME, 1 - Math.exp(-dt * 6)); S.yaw = mix(S.yaw, .62, 1 - Math.exp(-dt * 2.2)); S.paw = 0; }
    if (m === 'charge') {
      const t = S.mt; S.paw = ss(0, .15, t) * (1 - ss(.62, .78, t)); S.yaw = mix(S.yaw, 0, 1 - Math.exp(-dt * 7)); if (t > .72) { S.run = Math.min(1, S.run + dt * 5); S.v = Math.min(6.2, S.v + dt * 15); }
      S.z += S.v * dt; const p0 = S.ph; S.ph += dt * (S.run > 0 ? 2.5 : 0); for (const q of [.12, .30, .62, .80]) if (Math.floor(S.ph - q) > Math.floor(p0 - q)) snd('hoof', .35 + .45 * ss(-3, 1, S.z)); if (S.z >= HIT) hit();
    }
    if (m === 'hang') { const k = S.hold ? 0 : S.mt; S.rate = S.free ? mix(S.rate, 1, 1 - Math.exp(-dt * 5)) : S.ft < .115 ? 1 : mix(S.rate, S.hold ? .010 : .022, 1 - Math.exp(-dt * 16)); if (!S.auto0 && !S.free && !S.hold && S.mt > 2.6) S.free = true; S.ft += dt * S.rate; pieces(); if (S.free && S.ft > 1.75) { if (S.pause === undefined) S.pause = 0; S.pause += dt; if (S.pause > .45) { S.pause = undefined; mend(); } } }
    if (m === 'home') { S.run = 0; S.yaw = .62; S.z = HOME; S.nod = Math.max(0, S.nod); }
    if (m === 'proud') { const t = S.mt; S.run = Math.max(0, S.run - dt * 7); S.v *= Math.exp(-dt * 9); S.z += S.v * dt; S.nod = -.10 * ss(.35, .8, t) * (1 - ss(2.2, 3, t)); if (t > 2.6 && S.cupT < 0) { S.lookT = 1; if (t > 3.3) S.cupT = 0; } }
    if (S.cupT >= 0) { const t = S.cupT += dt, a = clamp(t / 1.25), f = Math.max(0, t - 1.25), H = CUP[1] - .05, tf = Math.sqrt(2 * H / G); S.cup[3] = .02 + .30 * a * a * .9 + f * .35; S.cup[2] = .12 * sin(t * 13) * ss(0, .3, t) * (1 - a) + a * a * a * 1.1 + f * 4; S.cup[1] = f < tf ? .5 * G * f * f : H; S.cup[0] = Math.max(0, f - tf); if (f > tf && !S.cupDone) { S.cupDone = true; snd('cup', .7, { pan: .5 }); } if (f > tf + 1.1 && S.lookT === 1) S.lookT = 0; if (f > tf + 3.0 && S.mode === 'proud' && !hand) renew(); }
    if (m === 'renew') { const t = S.mt, k = ss(0, 1.5, t); S.gold[1] = S.gold[0] = 1.1 * (1 - k); S.gold[3] = S.gold[2] = 1.01 * (1 - k); S.shop = Math.max(0, S.shopEnd * (1 - ss(.1, 1.9, t))); S.run = 0; S.z = mix(S.z, HOME, 1 - Math.exp(-dt * 2.5)); S.yaw = mix(S.yaw, .62, 1 - Math.exp(-dt * 2)); if (t > 2.1) { S.shop = 0; S.n = 0; S.cupT = -1; S.cupDone = false; S.cup.fill(0); go('idle'); } }
    if (S.shopRate && S.shop > 0) S.shop += dt * S.shopRate; S.look += (S.lookT - S.look) * (1 - Math.exp(-dt * 5)); if (m !== 'proud') S.nod *= Math.exp(-dt * 5);
    S.shake *= Math.exp(-dt * 7); pose(); if (S.home > 0) homing(dt); if (S.fly) D.fly(fly, PW); camera(dt);
  }
  function hit() { S.z = HIT; S.run = 1; pose(); if (S.n < 3) { go('hang'); S.free = false; S.rate = 1; S.shake = .5; shatter(); pieces(); snd('smash', .9); } else { go('proud'); S.shake = 1.2; wreck(); snd('bong', .8); snd('shop', .9, { wait: .12 }); } }
  function mend() { S.mode = 'home'; S.mt = 0; S.run = 0; S.yaw = .62; S.z = HOME; S.x = 0; pose(); gather(); snd('home', .7); }
  function renew() { S.shopEnd = Math.min(S.shop, 3); S.shopRate = 0; S.lookT = 0; go('renew'); }
  // ---- the eye behind the glass
  const C = { p: [0, 1, 4.6], a: [0, .95, -1], f: .62 };
  function look(p, a, fov, roll = 0) {
    const w = canvas.width || 1, h = canvas.height || 1, f = 1 / Math.tan(fov / 2), n = .06, fr = 40; let zx = p[0] - a[0], zy = p[1] - a[1], zz = p[2] - a[2]; const l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l; let ux = sin(roll), uy = cos(roll), uz = 0, xx = uy * zz - uz * zy, xy = uz * zx - ux * zz, xz = ux * zy - uy * zx; const m = Math.hypot(xx, xy, xz); xx /= m; xy /= m; xz /= m; const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx, A = f * h / w, c = (fr + n) / (n - fr), d = 2 * fr * n / (n - fr), lens = S.lens || [0, 0, 1], j = [(S.jit ? S.jit[0] : 0) + A * lens[0] / lens[2], (S.jit ? S.jit[1] : 0) + f * lens[1] / lens[2]];
    const tx = -(xx * p[0] + xy * p[1] + xz * p[2]) - lens[0], ty = -(yx * p[0] + yy * p[1] + yz * p[2]) - lens[1], tz = -(zx * p[0] + zy * p[1] + zz * p[2]); S.vp.set([A * xx - j[0] * zx, f * yx - j[1] * zx, c * zx, -zx, A * xy - j[0] * zy, f * yy - j[1] * zy, c * zy, -zy, A * xz - j[0] * zz, f * yz - j[1] * zz, c * zz, -zz, A * tx - j[0] * tz, f * ty - j[1] * tz, c * tz + d, -tz]); S.eye[0] = p[0]; S.eye[1] = p[1]; S.eye[2] = p[2]; S.right = [xx, xy, xz]; S.up = [yx, yy, yz];
  }
  function camera(dt) {
    const ar = canvas.width / canvas.height, tall = clamp((1.25 - ar) / .75), m = S.mode; let T;
    if (S.cam) T = S.cam(S, tall); else {
      const near = m === 'charge' ? ss(.6, 1.35, S.mt) : m === 'hang' || m === 'proud' ? 1 : 0, look_ = m === 'proud' ? ss(2.3, 3.1, S.mt) * (1 - ss(6.2, 7.4, S.mt)) : 0, cz = mix(-2.2, .7, near), r = mix(mix(5.4, 6.4, tall), mix(3.9, 4.5, tall), near); let az = S.az + (m === 'hang' && !S.hold ? .16 * sin(S.mt * .7) : 0);
      T = { p: [clamp(r * sin(az), -4.0, 4.0), mix(1.12, .92, near) + .25 * tall + S.el, clamp(cz + r * cos(az), -6.0, 5.35)], a: [0, mix(mix(.92, .74, tall), mix(.98, .88, tall), near) + (m === 'proud' ? .14 : 0), cz + near * .1], f: mix(.60, .80, tall) + .12 * near };
      if (look_ > 0) { const L = [[mix(.6, .2, tall), 1.32, 5.3], [1.75, 1.26, mix(.95, 1.07, tall)]]; for (let i = 0; i < 3; i++) { T.p[i] = mix(T.p[i], L[0][i], look_); T.a[i] = mix(T.a[i], L[1][i], look_); } T.f = mix(T.f, mix(.64, 1.02, tall), look_); }
    }
    const k = S.cam ? 1 : 1 - Math.exp(-dt * 5); for (let i = 0; i < 3; i++) { C.p[i] += (T.p[i] - C.p[i]) * k; C.a[i] += (T.a[i] - C.a[i]) * k; } C.f += (T.f - C.f) * k;
    const q = calm ? 0 : S.shake * .022, t = S.t * 47; look([C.p[0] + q * sin(t), C.p[1] + q * sin(t * 1.3 + 1), C.p[2]], [C.a[0] + q * sin(t * .9 + 2), C.a[1] + q * sin(t * 1.1), C.a[2]], C.f, q * .25 * sin(t * .7));
    S.focus = [S.x, .8, S.fly && !S.home ? S.z + .3 : S.fly ? mix(HIT, HOME, ss(0, 1.4, S.home)) : S.z]; S.span = S.fly ? 3.2 : 2.0; S.foot[0] = S.x; S.foot[1] = S.z; S.foot[2] = S.fly ? (S.home ? ss(.8, 1.6, S.home) : 0) : 1;
  }
  // ---- the visitor
  const hint = $('#hint'), who = $('#who'), WORDS = ['', 'Mended once', 'Mended twice', 'All gold']; let said = '', word = null, down = null, touched = 0, plays = 0;
  const say = t => { if (t === said) return; said = t; if (t) hint.textContent = t; hint.classList.toggle('gone', !t); };
  function direct(dt) {
    S.idle += dt; const m = S.mode; if (!down) { const k = m === 'hang' ? 0 : 1 - Math.exp(-dt * 1.1); S.azT -= S.azT * k; S.elT -= S.elT * k; } const k = 1 - Math.exp(-dt * 9); S.az += (S.azT - S.az) * k; S.el += (S.elT - S.el) * k;
    if (m === 'idle' && !calm) { const wait = plays ? 5.5 : .15; if (S.mt > wait && S.idle < 58 && !down) { plays++; charge(); } }
    say(m === 'idle' ? (S.mt > .5 && (plays || calm) ? 'Tap the bull' : '') : m === 'hang' && !S.free && !S.hold && S.mt > .5 && touched < 3 ? 'Hold to stop time, and drag' : m === 'proud' && S.cup[0] > .8 ? 'Tap to put the shop back' : '');
    const w = WORDS[S.n]; if (w !== word) who.textContent = word = w;
  }
  const poke = () => { S.idle = 0; LIVE.wake(); }, act = () => { if (S.mode === 'idle') { plays++; charge(); } else if (S.mode === 'hang' && !S.free) S.free = true; else if (S.mode === 'proud' && S.cup[0] > .3) renew(); };
  canvas.addEventListener('pointerdown', e => { if (e.button || down) return; poke(); down = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, az: S.azT, el: S.elT, m: S.mode }; try { canvas.setPointerCapture(e.pointerId); } catch (_) { } if (S.mode === 'hang' && !S.free) { S.hold = true; touched++; snd('tick', .3); } });
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !down) { if (S.idle > 2) poke(); return; } if (!down || e.pointerId !== down.id) return; poke(); const dx = e.clientX - down.x, dy = e.clientY - down.y; down.d = Math.max(down.d, Math.hypot(dx, dy)); if (down.d > 8) { S.azT = down.az - dx / Math.max(320, Math.min(innerWidth, 900)) * 4.2; S.elT = clamp(down.el + dy / innerHeight * 2.4, -.75, 1.7); } });
  const up = e => { if (!down || e.pointerId !== down.id) return; const d = down; down = null; poke(); if (S.hold) { S.hold = false; S.free = true; } else if (d.d < 9 && e.type === 'pointerup' && d.m === S.mode) act(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('keydown', e => { const k = e.key; if (k === ' ' || k === 'Enter') { e.preventDefault(); if (!e.repeat) { poke(); act(); } } else if (k.startsWith('Arrow')) { e.preventDefault(); poke(); if (S.mode === 'hang' && !S.free) S.mt = Math.min(S.mt, 1); if (k === 'ArrowLeft') S.azT -= .3; if (k === 'ArrowRight') S.azT += .3; if (k === 'ArrowUp') S.elT = Math.min(1.7, S.elT + .25); if (k === 'ArrowDown') S.elT = Math.max(-.75, S.elT - .25); } });
  // he breathes while somebody is there; left alone he stands still, and nothing is drawn any more
  const asleep = () => !hand && S.mode === 'idle' && !down && S.mt > 1.5 && S.idle > (calm ? 3 : 60);
  let shown = false; const LIVE = Live({ canvas, maxDpr: 2, maxPixels: small ? 1.35e6 : 2.1e6, resize() { D.size(canvas.width, canvas.height); }, busy: () => !B, lost: fail, frame(dt) { if (!B) return false; if (!hand) direct(dt); tick(dt); D.frame(S); if (!shown) { shown = true; document.body.classList.add('on'); } return !asleep(); } });
  const wk = new Worker(URL.createObjectURL(new Blob(['(' + window.MAKER + ')()'], { type: 'text/javascript' }))); let got = 0;
  wk.onmessage = e => { const { k, m, ms } = e.data; if (k < 0) { D.setBull(m); B = { n: m.n, cen: m.cen, nor: m.nor, sb: m.sb }; } else D.setItem(k, m, new Float32Array(IT[k])); if (++got === 7) { wk.terminate(); window.Bull = { S, C, D, live: LIVE, tick, whole, draw: t => D.frame(S, t), charge, mend, renew, hit, go, look, B, ms, HOME, HIT }; LIVE.wake(); } }; wk.onerror = e => { console.error(e.message); fail(); }; wk.postMessage(small ? { h: .025, nu: 20, nv: 12 } : { h: .020, nu: 28, nv: 16 });
  S.live = LIVE;
})();
