/* main.js - the show: the music's hits and notes drive the fluid, a camera cuts to them like a film, and your hand is a magnet in the middle of it. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q), body = document.body, canvas = $('#stage'), ear = $('#ear'), play = $('#play'), full = $('#full'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, slim = matchMedia('(pointer: coarse)').matches || innerWidth < 700, U = slim ? 72 : 96, V = slim ? 128 : 170;
  const { PI, sin, cos, exp, min, max, hypot, sqrt, abs, random } = Math, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const music = Music(SCORE), small = Small(music); let paint; try { paint = Fluid(canvas, U, V); } catch (e) { console.warn(e); } if (!paint) { body.classList.add('still'); ear.hidden = play.hidden = true; return; }
  const forms = Forms(U, V), hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), INK = ['#ffc91f', '#3fc7b4', '#ff4a3d', '#c9b8ff'], PAPER = INK.map(hex), ACCENT = ['#2b6bff', '#ff7a1f', '#ffc83c', '#ff4a3c'].map(hex), GLOW = ['#2b5cff', '#7a2bff', '#ff1238', '#c21fd0'].map(hex);
  const pos = new Float32Array(U * V * 4), nor = new Float32Array(U * V * 4), amp = new Float32Array(96 * 64), vel = new Float32Array(96 * 64), imp = new Float32Array(96 * 64), row = new Float32Array(64 * 4), swell = new Float32Array(V);
  const L = 32, FUR = [1.55, 2.3, 3.3, 1.9, 0], POOL = forms[4];
  let f = 0, next = -1, due = 0, F = forms[0], rise = 0, rate = 1.4, t = 0, clock = 3.3, T = 3.3, was = 3.3, bar = -1, spin = .35, beat = 0, slam = 0, hitS = 0, swing = 0, seq = 0, idle = 0, W = 1, H = 1, pull = 0, near = 0, ball = 0, level = .3, mound = 0, size = 1, str = 0, strV = 0, night = 0, lamp = 0, sweep = 0;
  let paper = PAPER[0].slice(), accent = ACCENT[0].slice(), glow = GLOW[0].slice(), pulses = [], waves = [], bass = null, live_ = false, hand = null, held = false, let_ = 9, keys = {}, string = '', pluckAt = 0;
  const mag = [0, 1.2, 1.4], aim = [0, 1.2, 1.4], vp = new Float32Array(16), mid = [.5, .5, 1];
  const lay = () => { row.fill(0); F.rows.forEach((r, j) => row.set([r.n, r.r, r.off, 0], j * 4)); paint.put.row(row); amp.fill(0); vel.fill(0); imp.fill(0); };

  /* ---- the camera. A shot is: turn, height angle, distance (1 = the whole sculpture), what it looks at, and how these move while it lasts ---- */
  const SHOTS = {
    hero: q => [0, .20, 1.0 - .05 * q, .98], drop: q => [.0, .13, .90 + .16 * sm(0, .35, q), 1.04], orbit: q => [-.9 + 1.5 * q, .24, .80, 1.0], low: q => [.5 - .3 * q, .03, .60 - .04 * q, .86], pool: q => T < 4 ? [-.5 + .5 * q, .34, .50 - .08 * q, .18] : [-.35 + .25 * q, .16, .36 + .05 * q, .30],
    top: q => [.3 + .7 * q, 1.12, .92 - .12 * q, .45], crest: q => [.7 - .5 * q, .10, .42, 1.55 - .1 * q], skin: q => [-.7 + .9 * q, .10, .60 - .10 * q, 1.10], under: q => [.2, .015, .78 - .06 * q, 1.02], hand: () => [0, .22, .93, .97] };
  const CUTS = ['top', 'pool', 'drop', 'orbit', 'low', 'pool', 'orbit', 'top', 'under', 'crest', 'skin', 'skin', 'drop', 'low', 'orbit', 'hero'], LONG = { 10: 2 };       // one for each bar; the breath is one long shot
  const cam = { yaw: 0, pitch: .3, dist: 1, ty: 1, sx: 0, sy: 0, k: 0 }; let top_ = .7, shot = '', E = [0, 1, 6], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], px = 1, py = 1, need = 6;
  const playing = () => music.on;
  function look(dt) {
    const wide = W / H > 1.05, fov = 28 * PI / 180 * (1 - .045 * beat - .05 * slam), tan = Math.tan(fov / 2), A = W / H, words = !playing(); need = max(2.62 / (2 * Math.tan(14 * PI / 180)), 2.62 / (2 * Math.tan(14 * PI / 180) * A));
    const b = Math.floor(T / 2) % 16, free = still || words || hand || let_ < 2.2, name = free ? 'hand' : f === 3 && b === 5 ? 'crest' : CUTS[b], q = (T % 2) / 2, from = b === 11 ? .5 : 0, s = SHOTS[name](b === 10 || b === 11 ? from + q / 2 : q), key = free ? 'hand' : name === 'skin' ? 'skin' : name + b, cut = key !== shot && !free && shot !== 'hand' || !cam.k; shot = key; cam.k = 1;
    const sx = words && wide ? min(.40, .42 * (A - 1.05)) : 0, sy = words && !wide ? .95 - top_ : 0, far = words ? (wide ? 1.10 : max(1.08, (1.07 * A + .02) / (top_ - .07))) : 1, e = cut ? 1 : 1 - exp(-dt * (free || name === 'hand' ? 3.4 : 14)); const goal = { yaw: s[0], pitch: s[1], dist: s[2] * far, ty: s[3], sx, sy }; for (const k in goal) cam[k] += (goal[k] - cam[k]) * e;
    const d = cam.dist * need * (cam.dist > .7 ? 1 : mix(1, min(1, 1.5 * min(1, 1.3 / max(A, .5)) + .1), .5)), shake = still ? 0 : slam * .035 + hitS * .006, ex = shake * sin(t * 61), ey = shake * sin(t * 47 + 1);
    const cp = cos(cam.pitch); E[0] = sin(cam.yaw) * cp * d + ex; E[1] = max(.10, cam.ty + sin(cam.pitch) * d + ey); E[2] = cos(cam.yaw) * cp * d; let zx = E[0], zy = E[1] - cam.ty, zz = E[2], n = hypot(zx, zy, zz); Z = [zx / n, zy / n, zz / n]; n = hypot(Z[0], Z[2]); X = [Z[2] / n, 0, -Z[0] / n]; Y = [Z[1] * X[2], Z[2] * X[0] - Z[0] * X[2], -Z[1] * X[0]];
    px = 1 / (tan * A); py = 1 / tan; const N = .08, R = 40, g = -(R + N) / (R - N), w = -2 * R * N / (R - N), dot = a => a[0] * E[0] + a[1] * E[1] + a[2] * E[2], x0 = dot(X), y0 = dot(Y), z0 = dot(Z);
    for (let i = 0; i < 3; i++) { vp[i * 4] = px * X[i] - cam.sx * Z[i]; vp[i * 4 + 1] = py * Y[i] - cam.sy * Z[i]; vp[i * 4 + 2] = g * Z[i]; vp[i * 4 + 3] = -Z[i]; } vp[12] = -px * x0 + cam.sx * z0; vp[13] = -py * y0 + cam.sy * z0; vp[14] = -g * z0 + w; vp[15] = z0;
    const c = 1.02, wc = vp[7] * c + vp[15]; mid[0] = .5 + .5 * (vp[4] * c + vp[12]) / wc; mid[1] = .5 + .5 * (vp[5] * c + vp[13]) / wc; mid[2] = py / wc * .5;
  }
  function reach(x, y) {                                        // from the screen to the place of the magnet: in front of the sculpture, never under the pool
    const a = (x / W * 2 - 1 - cam.sx) / px, b = (1 - y / H * 2 - cam.sy) / py, d = [0, 1, 2].map(i => X[i] * a + Y[i] * b - Z[i]), n = hypot(Z[0], Z[2]) || 1, hx = Z[0] / n, hz = Z[2] / n, m = d[0] * hx + d[2] * hz, s1 = m < -.05 ? (.66 - E[0] * hx - E[2] * hz) / m : 1e9, s2 = d[1] < 0 ? (.36 - E[1]) / d[1] : 1e9, s = min(s1, s2, 30); aim[0] = cl(E[0] + d[0] * s, -1.8, 1.8); aim[1] = cl(E[1] + d[1] * s, .34, 2.7); aim[2] = cl(E[2] + d[2] * s, -1.8, 1.8);
  }

  /* ---- normals of the bent skin ---- */
  var sgn = 0;
  function normals() {
    for (let j = 0, o = 0; j < V; j++) { const a = max(0, j - 1) * U * 4, b = min(V - 1, j + 1) * U * 4; for (let i = 0; i < U; i++, o += 4) {
      const l = (j * U + (i + U - 1) % U) * 4, r = (j * U + (i + 1) % U) * 4, p = a + i * 4, q = b + i * 4, ux = pos[r] - pos[l], uy = pos[r + 1] - pos[l + 1], uz = pos[r + 2] - pos[l + 2], vx = pos[q] - pos[p], vy = pos[q + 1] - pos[p + 1], vz = pos[q + 2] - pos[p + 2];
      let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const n = sqrt(x * x + y * y + z * z), m = sgn < 0 ? 1 : -1; if (n > 1e-9) { x /= n; y /= n; z /= n; } else { x = z = 0; y = 1; } nor[o] = x * m; nor[o + 1] = y * m; nor[o + 2] = z * m; } }
    if (sgn === 0) { const o = (4 * U) * 4; sgn = nor[o + 1] < 0 ? -1 : 1; if (sgn < 0) for (let i = 0; i < nor.length; i++) nor[i] = -nor[i]; }
  }

  /* ---- drops that are thrown off and drawn back in ---- */
  const DN = 56, drops = Array.from({ length: DN }, () => ({ on: 0, p: [0, 0, 0], v: [0, 0, 0], r: 0 })), dbuf = new Float32Array(DN * 8); let di = 0;
  function fling(n, y, r, up, out) { if (still) return; for (let i = 0; i < n; i++) { const a = random() * 2 * PI, d = drops[di = (di + 1) % DN], q = .6 + .6 * random(); d.on = 1; d.p = [cos(a) * r, y, sin(a) * r]; d.v = [cos(a) * out * q, up * (.55 + .6 * random()), sin(a) * out * q]; d.r = .016 + .040 * random() * random() + .008; } }
  function fly(dt) {
    let k = 0; for (const d of drops) { if (!d.on) continue; const m2 = near * near, dx = mag[0] - d.p[0], dy = mag[1] - d.p[1], dz = mag[2] - d.p[2], l2 = dx * dx + dy * dy + dz * dz, g = m2 * 9 / (l2 + .10), r = hypot(d.p[0], d.p[2]);
      d.v[0] += (dx * g - d.p[0] * 3.4 * max(0, r - .35)) * dt; d.v[1] += (dy * g - 7.6) * dt; d.v[2] += (dz * g - d.p[2] * 3.4 * max(0, r - .35)) * dt; if (m2 > .2 && l2 < .9) { const s = exp(-dt * 2.4); d.v[0] *= s; d.v[1] *= s; d.v[2] *= s; }
      for (let i = 0; i < 3; i++) d.p[i] += d.v[i] * dt; if (d.p[1] < .05) { d.on = 0; if (r < 1.15) waves.push({ t, a: .22, r }); continue; } const o = k++ * 8, s = hypot(...d.v); dbuf.set([d.p[0], d.p[1], d.p[2], d.r, d.v[0] / (s || 1), d.v[1] / (s || 1), d.v[2] / (s || 1), min(1.6, s * .22)], o); }
    if (waves.length > 14) waves.splice(0, waves.length - 14); return k;
  }

  /* ---- what each hit does ---- */
  const LIST = ['spire', 'crown', 'heart', 'dance'].map(k => { const n = NOTES[k], o = []; n.k.forEach(e => o.push([e[0], 'k', e[1]])); n.x.forEach(e => o.push([e[0], 'x', e[1]])); n.s.forEach(e => o.push([e[0], 's', e[1]])); n.h.forEach(e => o.push([e[0], 'h', e[1]])); n.b.forEach(e => o.push([e[0], 'b', e[3], e[1], e[2], e[4]])); n.n.forEach(e => o.push([e[0], 'n', 1, e[1], e[2]])); n.a.forEach(e => o.push([e[0], 'a', .5, e[1]])); n.r.forEach(e => { if (e[0] < 4 || e[0] >= 22 && e[0] < 24) o.push([e[0], 'r', e[1]]); }); return o.sort((a, b) => a[0] - b[0]); });
  const prick = (v, w, A, c = -1, s = 30) => F.rows.forEach((r, j) => { const d = (r.v - v) / w; if (d * d > 7) return; const g = exp(-d * d); for (let i = 0; i < r.n; i++) { let q = 1; if (c >= 0) { let a = abs(((i + r.off) / r.n - c) % 1); a = min(a, 1 - a); q = exp(-a * a * s); } const o = j * 96 + i; imp[o] = max(imp[o], A * g * q); } });
  const DO = {
    k(v) { beat = max(beat, v); pulses.push({ t, a: v }); if (pulses.length > 5) pulses.shift(); waves.push({ t, a: v, r: .30 }); strV -= .9 * v; v > .85 && rise > .8 && fling(3, .12, .75, 2.3, .5); },
    x(v) { slam = v; beat = 1; strV += 3.4 * v; waves.push({ t, a: 1.7 * v, r: .1 }, { t: t + .09, a: 1.2 * v, r: .1 }); pulses.push({ t, a: 1.6 * v }); fling(slim ? 26 : 40, .25, .42, 4.6, 1.5); if (rise < 1) rate = 3.4; },
    s(v) { hitS = v; swing = 1; if (F === POOL) return; const y = F.body + (1 - F.body) * (.35 + .55 * random()); prick(y, .10, .15 * v); fling(5, 1.5, .22, 2.0, 1.1); },
    h(v) { seq++; if (F !== POOL) prick(F.body + (1 - F.body) * ((seq * .618) % 1), .02, .045 * v, (seq * .381966) % 1, 60); },
    b(v, d, m, r) { bass = { t, v, d, m, r }; },
    n(v, m, d) { seq++; swing = max(swing, .7); if (F !== POOL) prick(mix(F.body + .04, .985, cl((m - 50) / 38)), .040, .135); },
    a(v, m) { seq++; if (F === POOL) prick(random() * .9, .05, .05 + .10 * T / 4, (seq * .381966) % 1, 24); else prick(mix(F.body + .03, .98, cl((m - 48) / 38)), .026, .060, (seq * .381966) % 1); },
    r(v) { seq++; for (let q = 0; q < 5; q++) prick(random() * (F === POOL ? .97 : F.body), .05, .26 * v * (.6 + .6 * random()), random(), 26); lamp = max(lamp, v * .5); if (F === POOL && v > .5) { waves.push({ t, a: v * .45, r: 0 }); if (v > .7) fling(1, .3, .4 * random(), 2.4, .4); } } };
  function listen(dt) {
    clock += dt; const on = music.on && music.ready, c = music.ctx; if (on) { T = music.where(c.currentTime - min(.25, c.outputLatency || c.baseLatency || 0) + .02); if (on !== went) first = !heard; heard = true; if (first && T > 16) T = 0; else first = false; clock = T; } else T = clock % L; if (on !== went) { went = on; if (on) { was = T; let_ = 9; if (T < 4 && F !== POOL) turn(next >= 0 ? next : f); } } if (T === was) return; const go = (a, b) => { for (const e of LIST[next >= 0 ? next : f]) if (e[0] >= a && e[0] < b && (e[1] === 'x' || rise > .5 || 'kr'.includes(e[1]))) DO[e[1]](e[2], e[3], e[4], e[5]); };
    const wrap = T < was - 16, d = T - was; if (wrap) { go(was, L); round++; if (next < 0) turn((f + 1) % 4); go(0, T); } else if (d > 0 && d < 1) go(was, T); was = T;
  }
  let round = 0, wake_ = false, went = false, heard = false, first = false;
  const show = i => [...$('#forms').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)), tint = i => { body.style.setProperty('--paper', INK[i]); $('meta[name=theme-color]').content = INK[i]; };
  // at the turn of the music the old sculpture sinks, and the new one waits in the pool for the drop. A press on a button does the same at once, and it comes with the next beat
  function turn(i, now) { next = i; due = now ? t + .34 + (.5 - (T + .34) % .5) % .5 : 1e9; show(i); tint(i); live.wake(); }

  /* ---- every spike is a small spring ---- */
  function spikes(dt) {
    const J = F.rows.length, fade = exp(-dt * 8), m2 = near * near, wide = 1.18, up = cl(rise * 1.6 - .6), G = FUR[f] * size; let op = 0, pn = 5; if (bass) { const e = t - bass.t; if (e > bass.d + .1) bass = null; else { op = bass.v * (bass.r ? Math.pow(.5 - .5 * cos(2 * PI * bass.r * e), 1.3) : exp(-e * 5)); pn = 4 + bass.m % 5; } }
    waves = waves.filter(w => t - w.t < .75); pulses = pulses.filter(p => t - p.t < .8);
    for (let j = 0; j < J; j++) {
      const r = F.rows[j], i0 = Math.round(r.v * (V - 1)) * U, on = r.v > F.body, q = (r.v - F.body) / (1 - F.body), lim = on ? min(.30, r.r * 1.35 + .035) : .44, edge = cl((wide - r.r) * 9 + .2) * (F === POOL ? 1 : cl(r.r * 6 - .4)); let k = level, ring = 0;
      if (on) { for (const p of pulses) { const e = t - p.t, x = q - e * 3.1; k += p.a * 1.15 * exp(-x * x * 10) * (1 - e / .8); } k += beat * .42 + slam * .8; } else { for (const w of waves) { const e = t - w.t; if (e < 0) continue; const x = r.r - (w.r + e * 2.1); ring += .27 * w.a * exp(-x * x * 60) * (1 - e / .75); } ring += (level * .05 + slam * .14 + (F === POOL && T < 3.72 ? .05 * (T / 3.7) ** 2 : 0)) * (.5 + .5 * sin(r.r * 19 - t * 7)); }
      const stand = op * .19 * Math.pow(sin(cl((r.r - .28) / .9) * PI * 1.0), 2);
      for (let i = 0; i < r.n; i++) {
        const o = j * 96 + i, a = ((i + r.off) / r.n) % 1, p = (i0 + (Math.round(a * U) % U)) * 4, dx = pos[p] - mag[0], dy = pos[p + 1] - mag[1], dz = pos[p + 2] - mag[2], d2 = dx * dx + dy * dy + dz * dz; let h = 0;
        if (still) h = on ? F.fur(r.y, a * 2 * PI, 1, r.r, r.v) * up * 1.1 : 0; else if (on) h = (F.fur(r.y, a * 2 * PI, t, r.r, r.v) * G + .035 * slam) * k * up; else h = (ring + stand * Math.pow(abs(cos(pn * a * PI + t * .8)), 3)) * edge;
        const b = m2 * .15 / (d2 + .055) - .115; if (b > 0) h += min(.36, .46 * sqrt(b) * (on ? .72 : 1) * (1 + .35 * beat) * (r.r < 1.12 ? 1 : .3)); h = min(lim, h + imp[o] * (on ? 1 : edge)); if (r.r > 1.17) h = 0; imp[o] *= fade;
        const n = dt > .02 ? 4 : 2, z = dt / n; let x = amp[o], v = vel[o]; for (let s = 0; s < n; s++) { v += ((h - x) * 1300 - v * 34) * z; x += v * z; } if (x < 0) { x = 0; v = max(0, v); } amp[o] = x; vel[o] = v;
      } }
  }
  /* ---- the whole body: thrown up at a drop, squeezed by each kick, a ring of fluid racing up it, and drawn towards the magnet ---- */
  function whole(dt) {
    const n = 3, z = dt / n; for (let i = 0; i < n; i++) { strV += (-str * 210 - strV * 11) * z; str += strV * z; } str = cl(str, -.22, .34);
    for (let j = 0; j < V; j++) { const v = j / (V - 1), q = (v - F.body) / (1 - F.body); let s = 0; if (F !== POOL && q > -.05) for (const p of pulses) { const e = t - p.t, x = q - e * 3.1; s += p.a * .13 * exp(-x * x * 55) * (1 - e / .8) * cl(q * 9 + .4) * cl((1.02 - q) * 7); } swell[j] = s; }
    const s = sin(spin), c = cos(spin), K = still ? 0 : 1; for (let j = 0, o = 0; j < V; j++) { const g = 1 + swell[j] * K; for (let i = 0; i < U; i++, o += 4) { const y = pos[o + 1], w = cl((y - .05) / .3), q = (1 + (size - 1) * w) * (1 - str * .42 * w * K) * g, x = pos[o] * q, zz = pos[o + 2] * q; pos[o] = x * c - zz * s; pos[o + 2] = x * s + zz * c; pos[o + 1] = y > .055 ? .055 + (y - .055) * (size + str * K) : y; } }
    if (near < .03) return; const k = near * .30; for (let o = U * 4 * 6; o < pos.length; o += 4) { const x = mag[0] - pos[o], y = mag[1] - pos[o + 1], z = mag[2] - pos[o + 2], d2 = x * x + y * y + z * z, g = k * exp(-d2 * 3.6); if (g < .002) continue; const l = sqrt(d2) + .02, e = min(g, l * .42) / l; pos[o] += x * e; pos[o + 1] += y * e; pos[o + 2] += z * e; }
  }
  function strings() {                                          // while the music holds its breath the magnet plays a string whenever it comes to another part of the sculpture
    if (near < .5 || !small.live() || T < 20 || T > 23.6) return; const a = Math.floor((Math.atan2(mag[2], mag[0]) - spin) * 3.2), y = Math.floor(mag[1] * 5.5), k = a + ' ' + y; if (k === string) return; string = k; if (t - pluckAt < .11) return; pluckAt = t; small.pluck(146.8 * Math.pow(2, cl(mag[1] / 2.1) * 2.3 + (abs(a) % 3) * .25), .2 + .06 * random(), small.now(), cl(mag[0] * .5, -.7, .7), 2400);
  }
  // how much of the light of day is left (0) and how much of the stage (1): the drums put the lights out, the drop throws them on
  const dusk = () => T < 3.75 ? sm(.4, 3.2, T) : T < 4 ? 1 : T < 12 ? 0 : T < 24 ? 1 : T < 28 ? 0 : 1;
  function frame(dt) {
    t += dt; idle += dt; let_ += dt; lying(); const show_ = !still; if (show_) listen(dt); else T = 14;
    const sink = next >= 0; if (sink) { rise = max(0, rise - dt * (due < 1e8 ? 4 : 1.05)); if (rise === 0 && (still || t >= due || T >= 4 && T < 20 && due > 1e8 || due > 1e8 && T < 4)) { F = POOL; lay(); f = next; next = -1; if (f === 2) spin = PI + .1; rate = still ? 9 : .001; wake_ = due < 1e8 || still || T >= 4; } }
    else if (F === POOL) { if (T >= 4 || wake_) { F = forms[f]; lay(); rate = still ? 9 : 3.4; if (wake_ && !still) DO.x(.85); wake_ = false; } } else if (rise < 1) rise = min(1, rise + dt * rate);
    const c = next >= 0 ? next : f; for (let i = 0; i < 3; i++) { const k = 1 - exp(-dt * 6); paper[i] += (PAPER[c][i] - paper[i]) * k; accent[i] += (ACCENT[c][i] - accent[i]) * k; glow[i] += (GLOW[c][i] - glow[i]) * k; }
    if (keys.x || keys.y) { const h = (keys.x || 0) * dt * 1.8; aim[0] = cl(aim[0] + X[0] * h, -1.6, 1.6); aim[2] = cl(aim[2] + X[2] * h, .5, 1.6); aim[1] = cl(aim[1] + (keys.y || 0) * dt * 1.8, .34, 2.4); idle = 0; let_ = 0; }
    const want = hand || keys.on ? (held ? 1.35 : 1) : 0; pull += (want - pull) * (1 - exp(-dt * (want ? 9 : 6))); near = pull; ball += ((want ? 1 : 0) - ball) * (1 - exp(-dt * 10)); const e = 1 - exp(-dt * 13); for (let i = 0; i < 3; i++) mag[i] += (aim[i] - mag[i]) * e; if (want) let_ = 0;
    beat *= exp(-dt * 6.5); slam *= exp(-dt * 2.6); hitS *= exp(-dt * 7); swing *= exp(-dt * 2.6); const calm = T < 4 ? .12 : T >= 20 && T < 24 ? (T > 22 && T < 23.75 ? .30 * (T - 22) / 1.75 : .02) : T >= 24 ? .46 : .32; mound += ((F === POOL && !still && T < 3.72 ? .10 + .50 * (T / 3.7) ** 2 : 0) - mound) * (1 - exp(-dt * 12)); level += ((still ? 1 : calm) - level) * (1 - exp(-dt * 9)); size += ((T >= 24 && show_ ? 1.10 : 1) - size) * (1 - exp(-dt * 7));
    const dk = show_ ? dusk() : 0; night = T >= 4 && T < 4.2 || T >= 24 && T < 24.2 ? 0 : night + (dk - night) * (1 - exp(-dt * (T < 4 ? 5 : 40))); lamp = max(lamp * exp(-dt * 6), beat * .8, slam); if (show_) sweep += dt * (.25 + .9 * night) + beat * dt * 1.6; body.classList.toggle('night', night > .5);
    if (show_) spin = f === 2 ? spin + (PI + .10 + .62 * sin(t * .55) - spin) * (1 - exp(-dt * 3)) : spin + dt * (f === 3 ? .75 : .28) * (1 + 1.4 * beat);
    F.lay(pos, still ? 1 : t, { rise: F === POOL ? 1 : rise, beat: beat * 2.0, swing: swing * 1.5, mound }); whole(dt); normals(); spikes(dt); const nd = fly(dt); look(dt); strings(); music.set({ form: c, pull: cl(pull) });
    paint.put.pos(pos); paint.put.nor(nor); paint.put.cell(amp); paint.draw({ paper, accent, glow, eye: E, mag, vp, mid, asp: W / H, rows: F.J, gap: F.D, ball, night, lamp, sweep, drops: dbuf, nd });
    if (still) return rise < 1 || next >= 0 || pull > .01 || !!hand || hot(); return music.on || !!hand || idle < 128 || T < 21 || T > 22.5;      // left alone without music it plays once through all four and rests in a breath
  }
  const hot = () => { for (let i = 0; i < vel.length; i++) if (abs(vel[i]) > .002) return true; return false; };
  const live = Live({ canvas, maxDpr: 2, maxPixels: 2.4e6, frame, resize(w, h) { W = w; H = h; if (!playing()) top_ = cl($('.words').getBoundingClientRect().top / H, .45, .85); cam.k = 0; look(0); paint.size(canvas.width, canvas.height); if (!live_) lay(); live_ = true; }, lost() { body.classList.add('still'); ear.hidden = play.hidden = true; music.stop(); } });

  /* ---- hands ---- */
  let hush = 0; const seen = () => { body.classList.remove('quiet'); clearTimeout(hush); hush = setTimeout(() => music.on && !$('.words').contains(document.activeElement) && body.classList.add('quiet'), 2600); };
  const at = e => { idle = 0; body.classList.add('touched'); hand = e.pointerType; reach(e.clientX, e.clientY - (e.pointerType === 'touch' ? 34 : 0)); live.wake(); seen(); }, off = () => { if (hand && pull > .6 && !still) { waves.push({ t, a: .7, r: .2 }); strV += .8; fling(6, mag[1], hypot(mag[0], mag[2]) * .7, 1.6, .5); } hand = null; held = false; idle = 0; let_ = 0; };
  // a press is a blow: the spikes jump at the magnet, and drops fly
  const blow = () => { if (still) return; pulses.push({ t, a: .8 }); waves.push({ t, a: .9, r: .15 }); beat = max(beat, .8); fling(9, max(.2, mag[1] - .2), hypot(mag[0], mag[2]) * .55, 2.4, .9); };
  canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; if (!hand && e.pointerType === 'touch') { at(e); mag[0] = aim[0]; mag[1] = aim[1]; mag[2] = aim[2]; } at(e); held = true; blow(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { } });
  canvas.addEventListener('pointermove', e => { if (e.isPrimary && (e.pointerType === 'mouse' || held)) at(e); }); canvas.addEventListener('pointerup', e => { held = false; if (e.pointerType !== 'mouse') off(); }); canvas.addEventListener('pointercancel', off); canvas.addEventListener('pointerleave', e => { if (!held) off(); });
  let lastXY = null; canvas.addEventListener('pointermove', e => { lastXY = [e.clientX, e.clientY]; }); const lying = () => { if (hand === 'mouse' && !held && idle > 2.4 && music.on) { hand = null; let_ = 1; } };       // a mouse that lies still lets the film go on
  $('#forms').addEventListener('click', e => { const i = [...$('#forms').children].indexOf(e.target.closest('button')); if (i >= 0) { idle = 0; seen(); if (i !== (next >= 0 ? next : f)) turn(i, true); } });
  const K = { ArrowLeft: ['x', -1], ArrowRight: ['x', 1], ArrowUp: ['y', 1], ArrowDown: ['y', -1] }; canvas.addEventListener('keydown', e => { const k = K[e.key]; if (k) { e.preventDefault(); keys[k[0]] = k[1]; keys.on = true; body.classList.add('touched'); live.wake(); } else if (e.key === ' ' && !e.repeat) { e.preventDefault(); keys.on = true; blow(); live.wake(); } }); canvas.addEventListener('keyup', e => { const k = K[e.key]; if (k) keys[k[0]] = 0; }); canvas.addEventListener('blur', () => { keys = {}; });
  music.button(ear, ['Play the music', 'Stop the music']); const sync = () => { body.classList.toggle('playing', music.on); body.classList.toggle('wait', music.on && !music.ready && !music.failed); if (music.on) seen(); else body.classList.remove('quiet'); };
  ear.addEventListener('click', () => { idle = 0; live.wake(); sync(); if (music.loading) music.loading.then(sync); }); play.addEventListener('click', () => { ear.click(); canvas.focus({ preventScroll: true }); });
  addEventListener('pointermove', () => music.on && seen(), { passive: true }); addEventListener('focusin', () => music.on && seen());
  if (document.documentElement.requestFullscreen && document.fullscreenEnabled) { full.hidden = false; full.addEventListener('click', () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); }); document.addEventListener('fullscreenchange', () => { const o = !!document.fullscreenElement; full.setAttribute('aria-pressed', o); full.setAttribute('aria-label', o ? 'Leave full screen' : 'Full screen'); }); }
  tint(0); if (document.fonts) document.fonts.ready.then(() => { top_ = cl($('.words').getBoundingClientRect().top / H, .45, .85); });
  window.__art = { live, music, forms, turn, DO, get s() { return { f, next, rise, t, T, pull, mag, mid, near, amp, idle, night, beat, slam, shot, size, str, drops: drops.filter(d => d.on).length }; },
    // for tests and pictures: put it at a second of the music (at), with one sculpture (f)
    set(o) { if ('f' in o) { f = o.f; F = forms[f]; next = -1; rise = 1; rate = 3; lay(); paper = PAPER[f].slice(); accent = ACCENT[f].slice(); glow = GLOW[f].slice(); show(f); tint(f); } if ('spin' in o) spin = o.spin; if ('at' in o) { clock = T = was = o.at; bass = null; pulses = []; waves = []; cam.k = 0; if (o.at < 4) { rise = 0; F = POOL; lay(); } night = dusk(); } if ('idle' in o) idle = o.idle; live.wake(); }, step(s) { live.hold(true); for (let k = 0; k < s * 60; k++) frame(1 / 60); } };
})();
