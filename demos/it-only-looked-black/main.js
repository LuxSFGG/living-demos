/* main.js - the round: a drawing leaps, a black fish blooms, it is three, they whirl, they are black, the pen drinks them and draws them again */
(() => {
  'use strict';
  const { Fish, line, STROKES, mix, clamp, ss } = InkFish, { sin, cos, PI, min, max, abs, hypot, atan2, exp } = Math, $ = q => document.querySelector(q), canvas = $('#stage'), hand = /[?&]hand/.test(location.search), calm = matchMedia('(prefers-reduced-motion:reduce)').matches && !hand;
  let W, F; try { W = Water(canvas); } catch (e) { console.error(e); } if (!W) { document.body.classList.add('still'); return; }
  const R = 1.3, WL = 1.08, L = [-.56, .45, -.70], snd = (k, v, o) => window.Sound && Sound.play(k, v, o), rd = (a, b) => a + Math.random() * (b - a);
  const TAU = [[2.35, .44, .10], [.15, 1.92, .66], [.03, .30, 2.10]], BLACK = [2.53, 2.66, 2.86];
  const fish = TAU.map((c, i) => Object.assign(Fish(0), { tau: c, i })); for (const f of fish) { f.g = 0; f.noeye = 0; }
  // K = lengths of the parts of a round
  const K = { leap: .84, black: 2.2, split: 5.0, whirl: 1.7, drink: 1.55, fetch: .62, draw: 2.0, lift: .45, alive: .95 }, NEXT = { leap: 'black', black: 'split', split: 'whirl', whirl: 'drink', drink: 'fetch', fetch: 'draw', draw: 'lift', lift: 'alive', alive: 'leap' };
  const S = { t: 0, ph: 'alive', pt: 0, auto: hand ? 0 : 1, rounds: 0, idle: 0, tgt: null, down: 0, turn: 0, w: 1, h: 1, asp: 1, pen: { tip: [1.6, 3.6, .6], ax: [.3, .9, .2], level: 0, wet: 0 }, pd: null, fade: 1, drops: [], nib: [0, 1.0, 0], swirl: 0, blink: 0, hold: 0 };
  let live, cam = null, art = null, ink = 0;

  // ---- the drawing. pts: x, y on its own small sheet (nose to the right), C = where that sheet lies on the paper
  const PC = [.05, 0, 2.02], SC = 1.12, plain = () => ({ pts: line(STROKES), c: PC.slice(), sc: SC, from: [-.47, .47] }); art = plain();
  const bez = (s, c) => { const a = [c[0] - .25, .02, c[2]], b = [c[0] - 1.15, 2.05, 1.75], d = [-.22, 3.0, .30], e = [-.14, .72, 0], q = 1 - s, o = []; for (let k = 0; k < 3; k++) o.push(q * q * q * a[k] + 3 * q * q * s * b[k] + 3 * q * s * s * d[k] + s * s * s * e[k]); return o; };
  function lay() {                                               // every point of the line, where it is now
    const A = art, out = [], P = S.ph; if (!A || (P === 'black' && S.pt > .4) || P === 'split' || P === 'whirl' || P === 'drink' || P === 'fetch') return S.mine ? S.mine.pts3 : out;
    const wt = P === 'alive' ? S.pt : K.alive + S.pt + (P === 'black' ? K.leap : 0), all = A.pts, far = P === 'draw' ? ink * all.len : 1e9, le = P === 'leap' ? S.pt : P === 'black' ? K.leap + S.pt : -1, wig = P === 'alive' ? ss(.25, .55, S.pt) : P === 'leap' || P === 'black' ? 1 : 0, eye = cam.eye;
    for (const p of all) {
      if (p.l > far) break; let y = p.y, x = p.x; const tail = clamp(.5 - x, 0, 1); y += wig * sin(wt * 17 + x * 7) * .055 * tail * tail * 2; if (p.w > 1.5 && P === 'alive') { const b = 1 - .9 * exp(-Math.pow((S.pt - .22) / .05, 2)); y = .031 + (y - .031) * b; }
      let q = [A.c[0] + x * A.sc, .003, A.c[2] - y * A.sc], flat = 1, w = p.w * .0115 * A.sc;
      if (le >= 0) {
        const lag = (.5 - x) * .23, s = clamp((le + .10 - lag) / .84, 0, 1.25), k = ss(.0, .20, s); if (k > 0) {
          const c = bez(s, A.c), n = bez(s + .012, A.c), t = [n[0] - c[0], n[1] - c[1], n[2] - c[2]], v = [eye[0] - c[0], eye[1] - c[1], eye[2] - c[2]]; let u = [v[1] * t[2] - v[2] * t[1], v[2] * t[0] - v[0] * t[2], v[0] * t[1] - v[1] * t[0]]; const l = hypot(...u); u = u.map(z => z / l * y * A.sc * .92);
          for (let i = 0; i < 3; i++) q[i] = mix(q[i], c[i] + u[i], k); flat = 1 - k;
        }
      }
      out.push({ p: q, w, a: 1, flat, e: p.e || 0 });
    }
    if (P === 'draw' && out.length) out[out.length - 1].e = 1; return out;
  }

  // ---- the round
  function go(ph) {
    S.ph = ph; S.pt = 0; const P = S.pen;
    if (ph === 'leap') { snd('peel', .5); S.wet = 0; }
    if (ph === 'black') { for (const f of fish) { f.t = f.ph = 0; f.w = 0; f.place(-.12, .72, 0, .12); f.g = .04; f.noeye = 0; } }
    if (ph === 'split') { W.rings.push([fish[0].p[0], 0, S.t, .10]); snd('split', .7); S.sa = atan2(fish[0].p[2] * 1.4, fish[0].p[0]); }
    if (ph === 'whirl') { S.a0 = fish.map(f => atan2(f.p[2] / .7, f.p[0])); S.r0 = fish.map(f => clamp(hypot(f.p[0], f.p[2]), .3, .8)); S.y0 = fish.map(f => f.p[1]); snd('whirl', .7); }
    if (ph === 'drink') snd('drink', .8);
    if (ph === 'fetch') { S.p0 = P.tip.slice(); art = plain(); ink = 0; }
    if (ph === 'draw') snd('pen', .55);
    if (ph === 'lift') { S.p0 = P.tip.slice(); S.rounds++; }
    if (ph === 'alive') snd('tick', .35);
  }
  function splash(x, z, k) {
    W.rings.push([x, z, S.t, .30 * k]); snd('splash', .75 * k); for (let i = 0; i < 46 * k; i++) { const a = rd(0, 6.283), u = Math.random(), up = rd(1.2, 3.9) * (.5 + .5 * u) * Math.sqrt(k); S.drops.push({ p: [x + cos(a) * .05, WL + .02, z + sin(a) * .05], v: [cos(a) * rd(.15, .95), up, sin(a) * rd(.15, .8)], r: rd(.007, .024), c: i % 3 ? [.10, .09, .15] : [.62, .72, .78] }); }
    for (let i = 0; i < 5; i++) W.blobs.push([x + rd(-.10, .10), WL - .05 - i * .04, rd(.035, .075), .55, BLACK]); S.jet = .55; S.jx = x;
  }
  const lead = (t) => {                                          // where the black fish goes
    return [-.12 + .36 * ss(0, 2.3, t), .72 - .14 * ss(0, .7, t) + .05 * ss(.9, 2.2, t), .06 * sin(t * 1.6)]; };
  function tick(dt) {
    S.t += dt; S.pt += dt; S.idle += dt; W.clear = S.ph === 'drink' || S.ph === 'fetch' ? 1.9 : .95; const P = S.pen, ph = S.ph, k = K[ph]; W.sink = [0, 0, 0];
    // the fish
    const pt = S.tgt && S.tgt[1] < 1.15 ? S.tgt : null;
    if (ph === 'black') { const g = ss(0, .85, S.pt); for (const f of fish) { f.g = mix(.04, 1, g); f.flare = mix(.55, 1.05, ss(.1, .8, S.pt)); f.shed = .8 + 1.2 * (1 - g); f.amt = .60; const to = lead(S.pt); f.step(dt, pt && S.pt > .8 ? [clamp(pt[0], -.8, .8), clamp(pt[1], .3, .85), .1] : to, pt && S.pt > .8 ? { pull: 12, damp: 5 } : { pull: 14, damp: 6, firm: 1 - ss(.35, 1.15, S.pt), yaw: .22 * sin(S.pt * 1.5), pit: .10 - .16 * ss(.2, 1.4, S.pt) }); } }
    else if (ph === 'split') {
      const e = ss(0, 1.1, S.pt); S.sa += dt * mix(.35, 1.0, ss(0, .9, S.pt)) * (S.spin || 1);
      fish.forEach((f, i) => { const a = S.sa + i * 2.0944 * e, o = pt && S.pt > .5 ? .55 : 1, cx = pt && S.pt > .5 ? clamp(pt[0], -.62, .62) : .05 * sin(S.t * .7), cy = pt && S.pt > .5 ? clamp(pt[1], .36, .80) : .60; f.g = 1 - .10 * e; f.amt = .60 + .40 * e; f.shed = 1; f.flare = .72 + .28 * sin(S.t * 1.3 + i * 2) + (S.dart > 0 ? .3 : 0); f.step(dt, [cx + cos(a) * .70 * o * e + (1 - e) * f.p[0], cy + sin(a * 2 + i * .8) * .15 * e + sin(a) * .07, sin(a) * .27 * o * e + (1 - e) * f.p[2]], { pull: S.dart > 0 ? 26 : 10, damp: 4.6 }); }); S.dart = max(0, (S.dart || 0) - dt);
    } else if (ph === 'whirl' || ph === 'drink') {
      const q = ph === 'whirl' ? S.pt / K.whirl : 1, d = ph === 'drink' ? S.pt / K.drink : 0; S.wa = ph === 'whirl' ? 2.2 * S.pt + 3.4 * S.pt * S.pt / K.whirl : S.wa + dt * mix(9, 13, d);
      fish.forEach((f, i) => { const u = clamp((d - .02 - i * .13) / .66, 0, 1), r = mix(S.r0[i], .34, ss(0, .9, q)) * mix(1, .05, ss(.0, 1, u)), base = S.a0[i], a = -(S.wa) + base, y = mix(mix(S.y0[i], .56 + .10 * (i - 1), ss(0, .8, q)), .94, ss(0, .75, u)); f.g = mix(mix(f.g, .80, .05), .02, ss(.62, 1, u)); f.noeye = u > .75; f.flare = mix(f.flare, .1, dt * 3); f.shed = 1.6; f.amt = 1; f.step(dt, [S.nib[0] * ss(.2, 1, q) + cos(a) * r, y, sin(a) * r * .85], { pull: mix(10, 160, ss(0, .55, q)), damp: mix(4.6, 20, ss(0, .55, q)), long: 1 + .25 * u }); });
      if (d > 0) { W.sink = [S.nib[0], .96, 7 * ss(0, .2, d) * (1 - ss(.92, 1, d))]; P.level = max(P.level, ss(.12, .95, d) * .82); } for (const s of [1, -1]) W.splats.push([S.nib[0] + s * .45 * cos(S.wa * .7), .55, 0, s * .5, .22]);
    } else for (const f of fish) f.g = 0;
    if (fish[0].g > .02) for (const f of fish) { W.splats.push([f.p[0], f.p[1], f.v[0] * .9, f.v[1] * .9, .10 * f.g + .02]); const m = 8 * 4; W.splats.push([f.D[m], f.D[m + 1], f.v[0] * .6, f.v[1] * .6, .13 * f.g + .02]); }
    if (S.jet > 0) { W.splats.push([S.jx, .85 - (.55 - S.jet) * .8, 0, -1.7 * S.jet, .10]); S.jet -= dt; } if (S.stir) { W.splats.push([...S.stir, .16]); S.stir = null; }
    // the line goes in
    if (ph === 'leap' && !S.wet && S.pt > .60) { S.wet = 1; splash(-.17, .05, 1); }
    if (ph === 'leap' && S.pt > .60 && Math.random() < .5) W.blobs.push([-.15 + rd(-.04, .04), .95, .05, .35, BLACK]);
    if (S.mine) mineStep(dt);
    pen(dt); const D = S.drops; for (let i = D.length; i--;) { const d = D[i]; d.v[1] -= 6.6 * dt; for (let j = 0; j < 3; j++) d.p[j] += d.v[j] * dt; const r = hypot(d.p[0], d.p[2]); if (d.p[1] < 0 || (d.p[1] < WL && r < R)) { if (r < R - .05 && Math.random() < .25) W.rings.push([d.p[0], d.p[2], S.t, .035]); D.splice(i, 1); } }
    W.step(dt, S.t, fish); if (S.pt >= k && !(ph === 'alive' && S.pd && S.pd.paper)) { if (ph === 'split' && (S.down || calm || (S.touched && S.idle < 4))) S.pt = k - .02; else if (ph === 'black' && S.stay) S.pt = k - .02; else go(NEXT[ph]); }
  }
  function pen(dt) {
    const P = S.pen, ph = S.ph, t = S.pt, away = [1.55 * S.pw, 4.4, 1.0]; let tip = away, ax = [.30, .92, .16], q = 1 - exp(-dt * 7);
    if (ph === 'whirl') { const u = ss(.35, 1, t / K.whirl); tip = [mix(away[0], S.nib[0], u), mix(away[1], 1.02, u), mix(1.0, .02, u)]; ax = [mix(.42, .16, u), .97, .10]; q = 1; }
    else if (ph === 'drink') { const s = sin(t * 23) * .004 * (1 - t / K.drink); tip = [S.nib[0] + s, 1.0 + .02 * sin(t * 5), .02]; ax = [.16 + .03 * sin(t * 3), .97, .10]; q = 1; P.wet = 1; }
    else if (ph === 'fetch') { const u = ss(0, 1, t / K.fetch), p = at(0), a = S.p0; tip = [mix(a[0], p[0], u), mix(a[1], p[1], ss(.35, 1, u)) + sin(u * PI) * .75, mix(a[2], p[2], ss(.2, 1, u))]; ax = [mix(.16, .42, u), mix(.97, .80, u), mix(.10, .42, u)]; q = 1; }
    else if (ph === 'draw') { const u = t / K.draw; ink = clamp(mix(u, ss(0, 1, u), .35), 0, 1); const p = at(ink * art.pts.len); tip = p; ax = [.42 + p[0] * .05, .80, .42 + (p[2] - PC[2]) * .08]; q = 1; P.level = .82 * (1 - .93 * ink); }
    else if (ph === 'lift') { ink = 1; const u = ss(0, 1, t / .9), a = S.p0; tip = [mix(a[0], away[0], u), a[1] + u * 3.6, mix(a[2], away[2], u)]; ax = [.40, .82, .40]; q = 1; } else P.wet *= .98;
    for (let i = 0; i < 3; i++) { P.tip[i] += (tip[i] - P.tip[i]) * q; P.ax[i] += (ax[i] - P.ax[i]) * (ph === 'draw' ? .2 : q > .9 ? .25 : q); }
  }
  const at = l => { const A = art, a = A.pts; let lo = 0, hi = a.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m].l < l) lo = m + 1; else hi = m; } const p = a[lo], b = a[max(0, lo - 1)], gap = b.e && p.l > l ? 1 - (p.l - l) / .30 : 1, x = b.e ? mix(b.x, p.x, gap) : p.x, y = b.e ? mix(b.y, p.y, gap) : p.y; return [A.c[0] + x * A.sc, .004 + (b.e ? sin(gap * PI) * .10 : 0), A.c[2] - y * A.sc]; };

  // ---- what a visitor draws on the paper: the line gets up as it is and goes in
  function mineStep(dt) {
    const M = S.mine; M.t += dt; if (!M.go) { M.pts3 = M.p.map((q, i) => ({ p: [q[0], .003, q[1]], w: .013 * (.7 + .3 * sin(i * .3)), a: 1, flat: 1, e: q[2] || (i === M.p.length - 1 ? 1 : 0) })); if (M.done && M.t > .55) { M.go = 1; M.t = 0; snd('peel', .5); const xs = M.p.map(q => q[0]), x0 = min(...xs), x1 = max(...xs), zs = M.p.map(q => q[1]); M.c = [(x0 + x1) / 2, 0, (min(...zs) + max(...zs)) / 2]; M.r = max(.12, (x1 - x0) / 2); } return; }
    const e = cam.eye; let hi = 0; M.pts3 = M.p.map((q, i) => { const x = q[0] - M.c[0], y = M.c[2] - q[1], s = clamp((M.t + .1 - (M.r - x) * .23) / .84, 0, 1.25), k = ss(0, .2, s), c = bez(s, M.c), n = bez(s + .012, M.c), t = n.map((z, j) => z - c[j]), v = c.map((z, j) => e[j] - z); let u = [v[1] * t[2] - v[2] * t[1], v[2] * t[0] - v[0] * t[2], v[0] * t[1] - v[1] * t[0]]; const l = hypot(...u); hi = max(hi, s); return { p: [mix(q[0], c[0] + u[0] / l * y, k), mix(.003, c[1] + u[1] / l * y, k), mix(q[1], c[2] + u[2] / l * y, k)], w: .012, a: 1, flat: 1 - k, e: q[2] || (i === M.p.length - 1 ? 1 : 0) }; });
    if (!M.wet && M.t > .60) { M.wet = 1; splash(-.17, .05, 1); } if (M.wet && M.t < 1.2 && Math.random() < .5) W.blobs.push([-.15 + rd(-.04, .04), .95, .05, .5, BLACK]); if (M.t > .95) { S.mine = art = null; go('black'); }
  }

  // ---- the eye
  function view() {
    const a = S.asp, c = S.cam ? S.cam() : null; let eye, look, ty; if (c) { eye = c.slice(0, 3); look = c.slice(3, 6); ty = c[6]; } else {
      const low = S.ph === 'fetch' || S.ph === 'draw' || S.ph === 'lift' || S.ph === 'alive' || S.ph === 'leap' ? 1 : 0; S.lk = (S.lk ?? low) + (low - (S.lk ?? low)) * (S.snap ? 1 : 1 - exp(-(S.dt || .016) * 2.6)); const k = ss(0, 1, S.lk), sw = sin(S.t * .16) * .25;
      if (a > 1.2) { eye = [sw, mix(1.95, 3.3, k), 6.4]; look = [0, mix(.62, .56, k), mix(0, .86, k)]; ty = mix(.146, .200, k) * max(1, 1.62 / a); } else { const f = 1.50 / a / 6.6; eye = [sw, mix(2.5, 3.0, k), 6.4]; look = [0, mix(.62, .56, k), .30]; ty = max(f, .2); }
    }
    let z = eye.map((v, i) => v - look[i]), l = hypot(...z); z = z.map(v => v / l); let x = [z[2], 0, -z[0]]; l = hypot(...x); x = x.map(v => v / l); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; cam = { eye, M: new Float32Array([...x, ...y, ...z]), x, y, z, ty, tx: ty * a };
  }
  function ray(px, py) { const u = (px / S.w * 2 - 1) * cam.tx, v = (1 - py / S.h * 2) * cam.ty, d = [0, 1, 2].map(i => cam.x[i] * u + cam.y[i] * v - cam.z[i]); return d; }
  const inGlass = (x, y) => { const d = ray(x, y), k = -cam.eye[2] / d[2]; return [(cam.eye[0] + d[0] * k) * .90, cam.eye[1] + d[1] * k]; }, onPaper = (x, y) => { const d = ray(x, y); if (d[1] > -.01) return null; const k = -cam.eye[1] / d[1], p = [cam.eye[0] + d[0] * k, cam.eye[2] + d[2] * k]; return hypot(...p) > R + .04 && p[1] > .3 ? p : null; };
  function draw() {
    view(); const P = S.pen, l = hypot(...P.ax), y = P.ax.map(v => v / l); let x = [y[1], -y[0], 0]; x = [y[1] * cam.z[2] - y[2] * cam.z[1], y[2] * cam.z[0] - y[0] * cam.z[2], y[0] * cam.z[1] - y[1] * cam.z[0]]; const m = hypot(...x); x = x.map(v => v / m); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], B = P.tip.map((v, i) => v + y[i] * 2.6), h = canvas.height, pts = lay(); let air = [0, 0, 0, 0];
    if (pts.length > 1 && pts[0].flat < 1) { const q = pts[pts.length >> 1 | 0].p; air = [q[0], max(q[1], 0), q[2], .30 * ss(.05, .4, q[1]) * (q[1] > WL || hypot(q[0], q[2]) > R ? 1 : 0)]; }
    W.draw(S.t, cam, fish, { penA: P.tip, penB: B, air, fade: S.fade }); F.line(pts, cam, h); if (S.mine && S.mine.pts3 && pts !== S.mine.pts3) F.line(S.mine.pts3, cam, h); F.drops(S.drops, cam, h); if (P.tip[1] < 4.2) F.pen({ tip: P.tip, F: new Float32Array([...x, ...y, ...z]), level: P.level, wet: P.wet }, cam, S.t);
  }

  // ---- hands
  const hint = $('#hint'), say = s => { hint.textContent = s; hint.classList.remove('gone'); clearTimeout(say.t); say.t = setTimeout(() => hint.classList.add('gone'), 5200); };
  const wake = () => { S.idle = 0; S.rounds = 0; S.asleep = 0; live && live.wake(); };
  const next = () => { const p = S.ph; if (p === 'black' && S.pt > .5) go('split'); else if (p === 'split') { S.nib[0] = 0; go('whirl'); } else if (p === 'alive') go('leap'); };
  canvas.addEventListener('pointerdown', e => {
    if (!cam) return; wake(); S.touched = 1; try { canvas.setPointerCapture(e.pointerId); } catch (_) { } const g = onPaper(e.clientX, e.clientY), w = inGlass(e.clientX, e.clientY); S.pd = { x: e.clientX, y: e.clientY, t: S.t, far: 0, a: null, turn: 0, w, paper: g && w[1] < .06 };
    if (S.pd.paper) { if ((S.ph === 'black' || S.ph === 'split') && !(S.mine && S.mine.go)) { if (S.mine) { S.mine.p[S.mine.p.length - 1][2] = 1; S.mine.done = 0; } else S.mine = { p: [], t: 0 }; S.mine.p.push([...g, 0]); S.stay = 1; } else if (S.ph === 'alive') go('leap'); return; }
    S.down = 1; S.tgt = w; if (w[1] < 1.2) { W.rings.push([clamp(w[0], -1, 1), 0, S.t, .16]); snd('plop', .5); }
  });
  canvas.addEventListener('pointermove', e => {
    const d = S.pd; if (!d) return; if (live) live.wake(); S.idle = 0;
    if (d.paper) { if (S.mine && !S.mine.go) { const g = onPaper(e.clientX, e.clientY), l = S.mine.p[S.mine.p.length - 1]; if (g && hypot(g[0] - l[0], g[1] - l[1]) > .012 && S.mine.p.length < 700) { const n = min(6, Math.ceil(hypot(g[0] - l[0], g[1] - l[1]) / .03)); for (let i = 1; i <= n; i++) S.mine.p.push([mix(l[0], g[0], i / n), mix(l[1], g[1], i / n), 0]); S.mine.t = 0; if (Math.random() < .10) snd('scratch', .35); } } return; }
    const w = inGlass(e.clientX, e.clientY), v = [(w[0] - d.w[0]) * 60, (w[1] - d.w[1]) * 60]; d.far += hypot(e.clientX - d.x, e.clientY - d.y); S.stir = [w[0], w[1], clamp(v[0], -2.5, 2.5), clamp(v[1], -2.5, 2.5)]; d.x = e.clientX; d.y = e.clientY; d.w = w; S.tgt = w; const a = atan2(v[1], v[0]); if (d.a !== null && hypot(...v) > .3) { let q = a - d.a; q = ((q + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; d.turn += q; } d.a = a;
    if (abs(d.turn) > 11 && S.ph === 'split') { S.nib[0] = 0; S.down = 0; go('whirl'); d.turn = 0; }
  });
  const up = () => { const d = S.pd; S.pd = null; S.down = 0; if (!d) return; if (d.paper) { S.stay = 0; if (S.mine && !S.mine.go) { S.mine.done = 1; S.mine.t = 0; if (S.mine.p.length < 6) S.mine = null; } return; } const quick = S.t - d.t < .35 && d.far < 14; if (quick) { if (S.ph === 'black' && S.pt > .4) go('split'); else if (S.ph === 'split' && S.pt > .8) { S.dart = .7; S.spin = -(S.spin || 1); W.splats.push([d.w[0], d.w[1], 0, -1.2, .2]); } } setTimeout(() => { if (!S.pd) S.tgt = null; }, quick ? 700 : 60); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('keydown', e => { const k = e.key; if (k === ' ' || k === 'Enter') { e.preventDefault(); wake(); next(); } else if (/^Arrow/.test(k)) { e.preventDefault(); wake(); const q = S.tgt || [0, .6]; S.tgt = [clamp(q[0] + (k === 'ArrowRight' ? .22 : k === 'ArrowLeft' ? -.22 : 0), -.8, .8), clamp(q[1] + (k === 'ArrowUp' ? .14 : k === 'ArrowDown' ? -.14 : 0), .3, .9)]; clearTimeout(S.kt); S.kt = setTimeout(() => { S.tgt = null; }, 2600); } });

  // ---- starting: one program at a time, so that the page never stands still for long
  let acc = 0; const START = () => { live = new Live({
    canvas, maxDpr: 2, maxPixels: window.FILM || 1.9e6, resize(w, h) { S.w = w; S.h = h; S.asp = w / h; S.pw = clamp(S.asp, .5, 1.3); view(); if (Ink.ready) { live && live.wake(); if (S.asleep) draw(); } },
    frame(dt) {
      S.dt = dt; acc += dt; let n = 0; while (acc >= 1 / 60 - 1e-4 && n++ < 3) { acc -= 1 / 60; tick(1 / 60); } if (n > 3) acc = 0; draw();
      const d = S.pd; if (d && !d.paper && !d.done && S.t - d.t > .65 && d.far < 16 && S.ph === 'split' && S.pt > .6) { d.done = 1; S.down = 0; S.nib[0] = clamp(d.w[0], -.5, .5); go('whirl'); }
      tips(); if (S.ph === 'split' && !S.down && !S.mine && (calm ? S.pt > 1.6 && S.idle > 3 : S.rounds >= 3 && S.pt > 3 && S.idle > 6)) { S.asleep = 1; return false; } return true;
    } }); Ink.live = live; };
  let told = 0; const tips = () => { if (hand || S.idle > 60) return; const p = S.ph; if (p === 'black' && told === 0 && S.pt > .8) { told = 1; say('Black ink. Tap it.'); } else if (p === 'split' && told === 1 && S.pt > 1.0) { told = 2; say('It was three fish all along.'); } else if (p === 'split' && told === 2 && S.rounds >= 1 && S.pt > .8 && !S.mine) { told = 3; say('Draw something on the paper.'); } else if (p === 'split' && told === 3 && S.rounds >= 2) { told = 4; say('Stir them until they are black again.'); } };
  window.Ink = { S, W, F, K, fish, go, tick, draw, wake, splash, ready: false, get live() { return live; }, set live(v) { }, get art() { return art; }, get cam() { return cam; } }; delete Ink.live; Object.defineProperty(Ink, 'live', { get: () => live, set() { } });
  let todo; const steps0 = () => { F = Front(W); Ink.F = F; todo = [W.programs, F.programs].flatMap(([src, out]) => Object.keys(src).map(k => ({ k, src: src[k], out }))); }; let at0 = 0, warm = 0;
  const steps = [steps0, () => { if (at0 < todo.length) { const t = performance.now(); while (at0 < todo.length && performance.now() - t < 8) { const j = todo[at0++]; j.p = W.begin(j.src); } return true; } }, () => W.more(), () => { const j = todo.find(j => j.p && W.built(j.p)); if (j) { j.out[j.k] = W.finish(j.p); j.p = null; } return todo.some(j => j.p); },
    () => { S.w = canvas.clientWidth; S.h = canvas.clientHeight; START(); view(); go('alive'); S.pen.tip = [1.9, 4.4, 1]; if (calm) { go('black'); S.pt = .4; S.asleep = 1; } }, () => { for (let i = calm ? 6 : 1; i--;) tick(1 / 60); return calm ? ++warm < 38 : false; },
    () => { const P = S.pen, y = P.tip[1], g = fish.map(f => f.g); fish.forEach(f => { f.g = .5; }); P.tip[1] = 2; S.drops.push({ p: [0, 2, 0], v: [0, 0, 0], r: .01, c: [0, 0, 0] }); W.blobs.push([0, .5, .05, 0, BLACK]); W.step(1 / 60, S.t, fish); draw(); S.drops.length = 0; P.tip[1] = y; fish.forEach((f, i) => { f.g = g[i]; }); }, () => { draw(); },
    () => { Ink.ready = true; document.body.classList.add('on'); if (!calm) live.wake(); }];
  (function one() { try { if (!steps[0]()) steps.shift(); } catch (e) { console.error(e); document.body.classList.add('still'); return; } if (steps.length) setTimeout(one, 4); })();
})();
