/* main.js - who does what when. The wheel leads (S.X, S.v); everybody else tries to keep up. k is the road to the horizon: 0 here, 1 out there, where the wheel is the sun. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), canvas = $('#stage'), F = Fair, { ss, mix, clamp, rnd, R } = F, { sin, cos, PI, abs, exp, max, min, hypot, atan2, pow, floor } = Math, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, hand = /[?&]hand/.test(location.search);
  let scene = null; try { scene = Scene(canvas); } catch (e) { console.error(e); } if (!scene) { document.body.classList.add('still'); return; } F.wheel(scene);
  const CRUISE = 9.5, S = { t: 0, X: 0, v: CRUISE, y: 0, vy: 0, roll: 0, sw: 0, swv: 0, cx: 0, cv: 0, pan: 0, k: 0, kT: 0, day: 0, idle: 0, frz: 0, hold: 0, lum: 1, pat: [0, 0, 1], patT: 0, taps: 0, w: 1, h: 1, auto: !hand && !calm, round: 0, seen: 0, turn: 0, beat: 0, beatP: 0, up: 0, blink: 1, blT: 3, cam: null, live: 1, dawnT: 0, man: { x: -20, ph: 0, up: 1, sc: 0 } };
  const OFF = [15, 3, -7, -31, -40, -54, -68], NH = 7, horses = Array.from({ length: NH }, (_, i) => ({ off: OFF[i], z: [28, 18, 32, 21, 30, 19, 26][i], x: OFF[i], ph: i * 1.7, yaw: 0, y: 1.3, rear: 0, v: CRUISE })), co = { x: -30, v: CRUISE, walk: 0, look: 0 }, sg = { x: -24, y: 27, v: CRUISE, lean: 0 }, mg = { x: -47, v: CRUISE, turn: 0, hop: 0 };
  // drops of sea: thrown up, fall down
  const ND = 620, D = Array.from({ length: ND }, () => ({ l: 0 })); let di = 0; const drop = (x, y, z, vx, vy, vz, s, l) => { const d = D[di = (di + 1) % ND]; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.s = s; d.l = d.m = l; }, rd = (a, b) => a + Math.random() * (b - a);
  const burst = (x, z, n, p, vx = 0, w = .6) => { for (let i = 0; i < n; i++) { const a = rd(0, 6.28), q = p * rd(.35, 1); drop(x + cos(a) * w, .05, z + sin(a) * w, vx + cos(a) * q * .55, q * rd(.6, 1.15), sin(a) * q * .55, rd(.03, .10) * (.7 + p * .05), rd(.5, 1.1)); } };
  const DUSK = [[.005, .013, .060], [.024, .028, .125], [.225, .056, .076], [.90, .24, .044], .0013], DAWN = [[.030, .085, .26], [.150, .125, .28], [.47, .175, .125], [.80, .26, .060], .0010];
  const PC = [[1, .56, .22], [.62, .55, .66], [.75, .42, .62], [.72, .40, .58]];
  // the road to the horizon, seen from the camera: it shrinks evenly, first off to the right, then back under the middle of the sky
  const FAR = 330, road = k => { const e = ss(0, 1, k), z = 62 - 62 * pow((FAR + 62) / 62, e); return [130 * sin(PI * pow(e, 1.25)) * e + S.end * e, z]; }; S.end = 40;
  function yawAt(k) { if (k <= 0) return 0; const a = road(max(0, k - .01)), b = road(min(1, k + .01)), dx = (b[0] - a[0]) / .02 * .2 + 9 + 260 * ss(.80, 1, k), dz = (b[1] - a[1]) / .02 * .2; return clamp(atan2(-dz, dx), 0, 1.22); }
  function tick(dt) {
    S.t += dt; S.idle += dt; const L = q => 1 - exp(-dt * q), t = S.t, go = S.film ? 1 : (1 - S.frz) * (1 - ss(.35, 1, S.k)) * (calm ? clamp(abs(S.v) / CRUISE, 0, 1) : 1);
    S.frz += ((S.hold && !S.film ? 1 : 0) - S.frz) * L(S.hold ? 7 : 3);
    const want = (S.vWant ?? (calm ? 0 : CRUISE)) * go; if (!S.drag) S.v += (want - S.v) * L(S.frz > .1 ? 6 : .9); const a0 = S.v; S.X += S.v * dt;
    // hop
    S.vy -= 30 * dt; S.y += S.vy * dt; if (S.y <= 0) { if (S.vy < -6) { burst(S.X, 0, 46, 11, S.v * .4, 2.4); S.thud = 1; Sound.play('land', .9); S.swv += .9; } S.y = 0; S.vy = S.vy < -9 ? -S.vy * .22 : 0; } S.thud = (S.thud || 0) * exp(-dt * 5);
    const kv = S.kv || 0; S.roll -= (S.v + abs(kv) * 14) * dt / R; const acc = (S.v - (S.pv ?? S.v)) / max(dt, 1e-3); S.pv = S.v; S.swv += (-S.sw * 5.2 - S.swv * .55 - clamp(acc, -40, 40) * .055) * dt; S.sw = clamp(S.sw + S.swv * dt, -1.1, 1.1);
    // the others
    co.v += ((S.X - (S.coOff ?? 27) - co.x) * .9 + S.v - co.v) * L(1.6); co.v = clamp(co.v, -14, 26); co.x += co.v * dt; co.walk += co.v * dt; co.train = 44 + 34 * sin(S.trT = (S.trT || 0) + dt * .3696 * (.12 + .88 * go) * 1); S.blT -= dt; if (S.blT < 0) { S.blT = 2.6 + 3 * rnd(floor(t)); S.bk = .22; } S.bk = max(0, (S.bk || 0) - dt); S.blink = S.bk > 0 ? .02 : 1; co.look += ((S.look || 0) - co.look) * L(2);
    sg.v += ((S.X - (S.sgOff ?? 34) - sg.x) * .7 + S.v - sg.v) * L(1.3); sg.x += sg.v * dt; S.beatP += dt * (2.2176 + S.up * 3) * (.0 + go); S.beat = sin(S.beatP) * go; S.up = max(0, S.up - dt * .55); const fl = 30 + 1.7 * sin(S.beatP - 1.2) + 6 * ss(0, .5, S.up); sg.y += (mix(fl, 8.35, S.film ? 0 : S.day) - sg.y) * L(1.8); sg.lean += (clamp(sg.v * .016, -.3, .3) * go - sg.lean) * L(2); S.turn += dt * (1.1088 * go + S.up); S.fling = mix(.10, .80, S.flg = (S.flg ?? 1) + ((go > .5 ? 1 : 0) - (S.flg ?? 1)) * L(.8)) + .25 * S.up;
    mg.v += ((S.X - (S.mgOff ?? 45) - mg.x) * .7 + S.v - mg.v) * L(1.5); mg.x += mg.v * dt; mg.turn += dt * 2.2176 * go; mg.live = (mg.live ?? 1) + (go - (mg.live ?? 1)) * L(2); mg.hop += dt * 4.4352 * go; if (floor(mg.hop / PI) !== mg.hf) { mg.hf = floor(mg.hop / PI); if (go > .4) burst(mg.x, -9, 12, 4.5, mg.v * .3, .5); }
    horses.forEach((h, i) => { const tx = S.X + h.off + 3.2 * sin(t * .3696 + i * 2.3); h.v += ((tx - h.x) * .8 + S.v - h.v) * L(1.8); h.x += h.v * dt; const sp = clamp(abs(h.v) / CRUISE, 0, 1.7); h.ph += S.film ? dt * 2 * PI * (13 + i % 2) / 17 : dt * (4.6 + .35 * sin(i * 5)) * (.12 * (1 - S.day) + .95 * sp) * (sp < .05 ? 0 : 1); h.yaw += ((h.v < -1.5 ? PI : 0) - h.yaw) * L(3); const c = floor(h.ph / (2 * PI)); if (c !== h.c) { h.c = c; if (sp > .35) { burst(h.x + .9, h.z, 11, 4.2, h.v * .55, .35); Sound.play('hoof', .30, { pan: clamp((h.x - S.cx) / 40, -1, 1) }); } } h.rear = max(0, h.rear - dt * .8); h.sp = sp; h.y = 1.22 + max(0, .62 * sp * (.5 - .5 * cos(h.ph))) + .9 * sin(PI * min(1, h.rear)) * .6; h.pitch = sp * .20 * sin(h.ph + .5) + .85 * sin(PI * min(1, h.rear)); });
    { const m = S.man, tx = S.X - 20.5 - 3.5 * sin(t * .3696), run = S.day > .4 && !S.film ? 0 : 1, mv = clamp((tx - m.x) * 1.1 + S.v, -4, 13) * (S.k > .5 && !S.film ? 0 : 1); m.v = (m.v || 0) + (mv - (m.v || 0)) * L(3); m.x += m.v * dt; m.r = clamp(abs(m.v) / 7, 0, 1); m.ph += S.film ? dt * 2 * PI * 40 / 17 : dt * (3 + 1.15 * abs(m.v)) * (m.r > .04 ? 1 : 0); m.up += ((m.r > .4 ? 1 : 0) - m.up) * L(4); m.sc = m.r < .15; }
    // spray where the wheel meets the sand
    if (S.y < .1 && S.k < .3 && abs(S.v) > 1) { S.sp = (S.sp || 0) + dt * abs(S.v) * 9; while (S.sp > 1) { S.sp--; const d = Math.sign(S.v), z = (Math.random() < .5 ? 1.72 : -1.72) + rd(-.3, .3), f = Math.random() < .35; drop(S.X + (f ? 1.4 : -1.2) * d + rd(-.6, .6), .08, z, f ? S.v * rd(.9, 1.5) : S.v * rd(-.1, .7), rd(1.2, 5.5) * (.4 + abs(S.v) / 16), rd(-1.6, 2.2), rd(.03, .085), rd(.35, .9)); } }
    for (const d of D) if (d.l > 0) { d.l -= dt; d.vy -= 13 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < 0) d.l = 0; }
    // the lamps change their minds now and then
    S.patT += dt * (1 - S.frz); if (S.patT > 9 && !S.film) { S.patT = 0; next(); } S.pat[2] = min(1.6, S.pat[2] + dt * .9);
    // night, horizon, morning
    if (S.auto && S.k === 0 && S.kT === 0 && S.idle > (S.seen ? 34 : 30)) { S.kT = 1; say('And that is where the sun comes from'); }
    if (!S.film) { const p = S.k; S.kv = (S.kv || 0) + (Math.sign(S.kT - S.k) * .17 * (.15 + .85 * ss(0, .1, min(abs(S.kT - S.k) + .02, S.k + (S.kT > S.k ? .04 : .3)))) - (S.kv || 0)) * L(4); S.k = S.kT > p ? min(S.kT, p + max(0, S.kv) * dt) : S.kT < p ? max(S.kT, p + min(0, S.kv) * dt * 1.35) : p; if (S.k === S.kT) S.kv = 0; const dT = S.kT && S.k > .86 ? 1 : 0; S.day += clamp(dT - S.day, -dt * .55, dt * .24); }
    S.lum = (1 - ss(.35, .85, S.day)) * (1 + .25 * (S.thud || 0));
    if (Sound.speed) Sound.speed(clamp(.35 + .65 * abs(S.v) / CRUISE, .35, 1.7) * (1 - S.frz) * (1 - ss(.55, .98, S.k)) * ss(.05, .25, abs(S.v) / CRUISE + S.k));
    // the camera follows, a little late
    const pn = S.panF ?? (S.auto || !hand ? -6 * (1 - cos(t * .21)) * (S.idle > 4 ? 1 : .3) * (S.w > S.h ? 1 : .4) : 0); S.pan += (pn - S.pan) * L(.8); const ct = S.X + S.pan + S.v * .16; if (S.film) S.cx = ct + (S.camX || 0); else S.cx += (ct - S.cx) * L(4.5) + S.v * dt * 0;
    return calm ? S.idle < 6 || abs(S.v) > .02 || S.k !== S.kT : !(S.k === 1 && S.day >= 1 && S.idle > 6 && abs(S.v) < .01 && D.every(d => d.l <= 0));
  }
  const next = () => { S.pat = [S.pat[1], (S.pat[1] + 1) % 4, 0]; };
  const VW = { wide: [-11, 4.6, 63, -11, 18.6, .74], tall: [-3, 5.5, 88, -3, 23, .80] };
  let cam = null, pr = null;
  function view() { const a = S.w / S.h, q = clamp((a - .6) / 1.0, 0, 1), V = S.view || VW.wide.map((v, i) => mix(VW.tall[i], v, q)), sh = (S.thud || 0) * .25; const e = [V[0], V[1] + sh * sin(S.t * 47), V[2]], at = [V[3], V[4] + sh * sin(S.t * 41 + 1), 0]; return { eye: e, at, fov: V[5], roll: (S.rollC || 0) }; }
  function draw() {
    const o = S.cx, x = v => v - o, lu = S.lum, sc = scene, day = S.day; sc.begin(); cam = view(); const k = S.k, [rx, rz] = road(k), W = { x: x(S.X) + rx * (k > 0 ? 1 : 0), y: R + S.y - 13.5 * ss(.86, 1, k), z: rz * ss(0, .02, k), roll: S.roll, yaw: yawAt(k) * ss(0, .12, k), swing: S.sw, t: S.t, live: 1 - S.frz }; if (S.wx) W.x += S.wx; S.W = W;
    const gold = ss(.80, .95, k); F.cabins(sc, W, lu);
    const lumS = lu, cs = S.film ? 0 : max(S.frz, day), wd = clamp(S.w / S.h, .5, 1.8);
    co.o = { x: x(co.x), z: -31, walk: co.walk, t: S.t, calm: cs, lum: lumS, train: co.train, look: co.look, blink: S.blink * (1 - day), step: null }; F.coaster(sc, co.o);
    F.swing(sc, { x: x(sg.x), y: sg.y, z: -13, beat: S.beat, lean: sg.lean, turn: S.turn, fling: S.fling, t: S.t, lum: lumS });
    F.merry(sc, { x: x(mg.x), y: abs(sin(mg.hop)) * 1.1 * mg.live, z: -9, turn: mg.turn, tilt: .13 * mg.live, prec: mg.turn * .5, lean: .05 * mg.live, t: S.t, lum: lumS });
    horses.forEach((h, i) => F.horse(sc, i, { x: x(h.x), y: h.y * 1.13, z: h.z, yaw: h.yaw + .05 * sin(S.t * .7392 + i), pitch: h.pitch, lum: lumS }));
    const m = S.man; F.man(sc, { x: x(m.x), z: 6.5, ph: m.ph, run: m.r, up: m.up, scratch: m.sc, f: m.v < -1 ? -1 : 1, t: S.t, lamp: lu }); F.dog(sc, { x: x(m.x) + 4.2 + 1.6 * sin(S.t * .7392), z: 9, ph: m.ph * 1.1, run: m.r, f: m.v < -1 ? -1 : 1, t: S.t });
    // breakwaters: rows of old posts running out into the sea
    for (let g = floor((o - 345) / 43.2); g < (o + 345) / 43.2; g++) for (let i = 0; i < 13; i++) { const r = rnd(((g % 4) + 4) % 4 * 31 + i), z = -56 - i * 6.5, h = 2.3 + r * 1.3 - i * .10, px = g * 43.2 - o + r * .8; sc.tubes.add(px, -.2, z, .34, px + (r - .5) * .4, h, z, .27, 0x3b2c28, 0); }
    for (const d of D) if (d.l > 0) { const v = [d.vx - S.v * 0, d.vy], l = hypot(...v) || 1; sc.drops.add(x(d.x), d.y, d.z, d.s, v[0] / l, v[1] / l, min(1.6, l * .10), .75 * min(1, d.l / d.m * 2.2)); }
    // soft light in the damp air
    const pc = PC[S.pat[0]].map((v, i) => mix(mix(v, PC[S.pat[1]][i], min(1, S.pat[2])), [1.3, .62, .2][i], gold)), g = (X, Y, Z, s, c, a) => sc.soft.add(X, Y, Z, s / 7, c[0] * a, c[1] * a, c[2] * a); g(W.x, W.y, W.z - 3, 46, pc, .26 * lu); g(W.x, W.y, W.z + 1, 17, pc, .22 * lu); if (gold > 0) { g(W.x, W.y, W.z + 3, 62, [1.5, .50, .10], .42 * gold); }
    g(x(sg.x), sg.y, -14, 20, [1, .55, .25], .20 * lu); g(x(mg.x), 6, -10, 13, [1, .5, .22], .18 * lu); if (co.o.head) g(co.o.head[0] + 1, co.o.head[1] + .8, co.o.head[2] + 1, 7, [1, .85, .5], .4 * lu * S.blink);
    const P = co.o.P, wl = 1 - ss(.02, .25, k), lights = [[W.x, W.y, W.z + 7, 17, ...pc.map(v => v * 2.6 * lu)], [W.x, 4, W.z + 8, 8, ...pc.map(v => v * 2.4 * lu * wl)], [P[8][0], P[8][1], P[8][2] + 3, 9, 2.0 * lu, .72 * lu, .28 * lu], [P[30][0], P[30][1], P[30][2] + 3, 10, 2.0 * lu, .60 * lu, .25 * lu], [x(sg.x), sg.y - 3, -10, 10, 1.9 * lu, 1.0 * lu, .45 * lu], [x(mg.x), 4.5, -4, 8, 1.9 * lu, .95 * lu, .38 * lu], [cam.eye[0], 9, 48, 24, .40 * (1 - day), .30 * (1 - day), .34 * (1 - day)]];
    const dir = [W.x - cam.eye[0], W.y - cam.eye[1], W.z - cam.eye[2]], q = ss(.2, .62, k), l = hypot(...dir), sd = [mix(-.48, dir[0] / l, q), mix(.02, dir[1] / l, q), mix(-1, dir[2] / l, q)], sl = hypot(...sd), sky = DUSK.slice(0, 4).map((c, i) => [...c.map((v, j) => mix(v, DAWN[i][j], day)), 0]); sky[3][3] = R * .985 / l * gold; sky.push([0, 0, 0, mix(DUSK[4], DAWN[4], day)]);
    const trk = [x(S.X), 0, 150, 1 - ss(0, .03, k), 0, 0, 1, 0];
    sc.draw(cam, { t: S.t, sky, sun: [...sd.map(v => v / sl), gold * (.35 + .65 * day) * 1.5], pat: [S.pat[0], S.pat[1], min(1.6, S.pat[2]), gold], misc: [day, o, S.frz, max(lu * (1 - .7 * gold), gold * .28)], lights, tracks: new Float32Array(trk), wheel: F.wheelM(W), R });
  }
  const live = Live({ canvas, maxDpr: 2, maxPixels: window.FILM || 1.9e6, resize(w, h) { S.w = w; S.h = h; const q = clamp((w / h - .6) / 1.0, 0, 1); S.coOff = mix(14, 34, q); S.sgOff = mix(17, 36, q); S.mgOff = mix(20, 46, q); }, frame(dt) { const m = tick(dt); draw(); if (!S.on) { S.on = 1; document.body.classList.add('on'); } return m; }, lost() { document.body.classList.remove('on'); document.body.classList.add('still'); } });
  let hintT = 0; function say(s) { const h = $('#hint'); if (s === undefined) { h.classList.add('gone'); return; } h.textContent = s; h.classList.remove('gone'); clearTimeout(hintT); hintT = setTimeout(() => h.classList.add('gone'), 7000); }
  const home = () => { S.idle = 0; S.push = 1; if (S.kT) { S.kT = 0; S.seen++; } live.wake(); };
  function hop() { if (S.y > .2 || S.k > .02) return; S.vy = 15; next(); S.patT = 0; Sound.play('hop', .8); S.taps++; }
  function where(x, y, z) { const e = cam.eye, f = cam.at.map((v, i) => v - e[i]), l = hypot(...f), F_ = f.map(v => v / l), X = [-F_[2], 0, F_[0]], xl = hypot(...X), U = X.map(v => v / xl), Y = [U[1] * F_[2] - U[2] * F_[1], U[2] * F_[0] - U[0] * F_[2], U[0] * F_[1] - U[1] * F_[0]], d = [x - e[0], y - e[1], z - e[2]], q = d[0] * F_[0] + d[1] * F_[1] + d[2] * F_[2], s = S.h / 2 / Math.tan(cam.fov / 2) / q; return [S.w / 2 + (d[0] * U[0] + d[2] * U[2]) * s, S.h / 2 - (d[0] * Y[0] + d[1] * Y[1] + d[2] * Y[2]) * s, s]; }
  function tap(px, py) {
    if (!cam) return; const hit = (x, y, z, r) => { const q = where(x, y, z); return hypot(q[0] - px, q[1] - py) < max(30, r * q[2]); };
    for (const h of horses) if (hit(h.x - S.cx, h.y + .8, h.z, 1.8)) { h.rear = 1; burst(h.x, h.z, 16, 5, h.v * .4); Sound.play('hoof', .6); return; }
    if (hit(S.W.x, S.W.y, S.W.z, R * 1.02)) return hop(); if (hit(sg.x - S.cx, sg.y, -13, 8)) { S.up = 1; Sound.play('hop', .6); return; } if (hit(mg.x - S.cx, 4, -9, 6)) { mg.hop = floor(mg.hop / PI) * PI + .3; mg.turn += .4; burst(mg.x, -9, 24, 7, mg.v * .4); Sound.play('land', .5); return; } S.look = .9; S.bk = .25; setTimeout(() => { S.look = 0; }, 2600); hop(); }
  canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; const was = S.kT; home(); if (was) { S.p = null; return; } S.p = { x: e.clientX, y: e.clientY, lx: e.clientX, lt: e.timeStamp, t: S.t }; clearTimeout(S.hT); S.hT = setTimeout(() => { if (S.p && !S.drag) { S.hold = 1; say(); live.wake(); } }, 330); try { canvas.setPointerCapture(e.pointerId); } catch (_) { } });
  canvas.addEventListener('pointermove', e => { if (!e.isPrimary || !S.p) return; S.idle = 0; const p = S.p; if (!S.drag && !S.hold && hypot(e.clientX - p.x, e.clientY - p.y) > 9) { S.drag = 1; clearTimeout(S.hT); say(); } if (S.drag) { const dt = max(8, e.timeStamp - p.lt) / 1000, w = 2 * 63 * Math.tan(cam.fov / 2) / S.h, v = clamp((e.clientX - p.lx) * w / dt, -55, 55); S.v += (v - S.v) * .35; p.lx = e.clientX; p.lt = e.timeStamp; } live.wake(); });
  const up = e => { if (!S.p) return; clearTimeout(S.hT); const p = S.p, held = S.hold; S.p = null; S.hold = 0; if (S.drag) { S.drag = 0; Sound.play('hop', .5); } else if (!held && e.type === 'pointerup') tap(p.x, p.y); live.wake(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowRight') S.v = min(40, S.v + 9); else if (k === 'ArrowLeft') S.v = max(-40, S.v - 9); else if (k === ' ' || k === 'Enter' || k === 'ArrowUp') { if (!e.repeat && !S.kT) hop(); } else if (k === 'ArrowDown') S.hold = 1; else return; e.preventDefault(); home(); say(); });
  canvas.addEventListener('keyup', e => { if (e.key === 'ArrowDown') { S.hold = 0; live.wake(); } }); canvas.addEventListener('blur', () => { S.hold = 0; });
  window.Left = { S, live, tick, draw, scene, horses, co, sg, mg, D, burst, next, hop, tap, home, road, get cam() { return cam; }, ready: true };
  if (!hand) { say('Push the wheel'); setTimeout(() => { if (!S.taps && S.k === 0) say('Hold your finger still, and so do they'); }, 12000); } if (calm) { S.v = 0; S.pat = [0, 1, .5]; }
  // the clouds are worked out in small steps before the first picture
  { const jobs = scene.chores(); live.hold(true); if (hand) { while (!jobs.next().done); live.hold(false); live.wake(); } else (function step() { const t0 = performance.now(); let r; do r = jobs.next(); while (!r.done && performance.now() - t0 < 10); if (r.done) { live.hold(false); live.wake(); } else setTimeout(step, 0); })(); }
})();
