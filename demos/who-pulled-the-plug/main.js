/* main.js - the director: the plug, how far the sea has sunk, ship and duck, the camera, the finger, sleep. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), canvas = $('#stage'), hint = $('#hint'), who = $('#who'), Q = new URLSearchParams(location.search), hand = Q.has('hand');
  const calmer = matchMedia('(prefers-reduced-motion:reduce)'), { ground, clamp, mix, ease, step, DRAIN, WHALE, TOWN } = Things, { sin, cos, min, max, abs, exp, hypot, PI, pow, log, atan2, sqrt } = Math;
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  const still = () => document.body.classList.add('still'); if (!gl) return still();
  const small = !Q.has('fine') && (min(screen.width, screen.height) < 600 || matchMedia('(pointer:coarse)').matches);
  let sea; try { sea = Sea(gl, { small }); } catch (e) { console.error(e.message.slice(0, 1500)); return still(); }
  const M = { sea: sea.mesh(Things.seaGrid(...(small ? [210, 256] : [320, 512])), 'sea'), bed: sea.mesh(Things.bed(...(small ? [170, 256] : [250, 420])), 'bed') }; for (const k of ['plug', 'drain', 'ship', 'town', 'whale', 'wreck', 'duck']) M[k] = sea.mesh(Things[k]());

  const REST = DRAIN - 4, LOW = -207, HANG = 122, snd = (...a) => window.Sound && Sound.play(...a);
  const S = { t: 40, idle: 0, slow: 1, plug: HANG, vp: 0, mode: 'out', L: -3, W: 1, cx: 0, cz: 0, tx: 0, tz: 0, Rf: 0, F: 0, slamT: 99, slam: 0, chop: 0, wake: 1, burstT: 99, burstY: 0, wet: .5, k: 0, yaw: 0, yawT: 0, hold: 0, low: 0, calm: 0, lampT: 1, spoutT: 99, gz: 0, tug: 0, pan: 0 };
  const ship = { a: 1.85, r: 246, y: 0, up: [0, 1, 0], h: 0, x: 0, z: 0, v: 1 }, duck = { mode: 'bed', x: 122, z: -58, y: 0, a: 2.4, r: 150, up: [0, 1, 0], h: 3.6 };

  // the same sum as MACRO in sea.js
  const fun = (r, D) => D / (1 + pow(r / mix(40, 140, clamp(D / 200, 0, 1)), 3));
  const front = (r, q) => S.F ? step(-70, 70, r - S.Rf + 14 * sin(q * 3 + 1) + 8 * sin(q * 7 + S.t * .6)) : 0;
  function macro(x, z) { const r0 = hypot(x, z), r = hypot(x - S.cx, z - S.cz), D = max(S.L + 214, 0), f = front(r0, atan2(z, x)); let h = mix(S.L, 0, f) - S.W * fun(r, D) * (1 - f) + S.F * step(-90, 0, S.Rf) * 20 * exp(-pow((r0 - S.Rf - 66) / 42, 2)); const T = S.slamT * 150; h += S.slam * (34 * exp(-pow((r0 - T) / 52, 2)) / (1 + r0 / 420) - 15 * exp(-pow((r0 - T + 95) / 70, 2)) / (1 + r0 / 300)) + jet() * exp(-r0 * r0 / 1100); return h; }
  const omega = r => S.W / (1 + pow(r / 92, 1.7)), jet = () => S.slamT < 5 ? S.slam * 78 * exp(-S.slamT * .9) * sin(min(PI * 3, S.slamT * 2.7 + .35)) : 0;
  function tilt(x, z, e) { const a = macro(x + e, z) - macro(x - e, z), b = macro(x, z + e) - macro(x, z - e), l = hypot(a, 2 * e, b); return [-a / l, 2 * e / l, -b / l]; }
  function frame(up, h, x, y, z, s = 1) { let f = [cos(h), 0, -sin(h)]; const d = f[0] * up[0] + f[2] * up[2]; f = [f[0] - d * up[0], -d * up[1], f[2] - d * up[2]]; const l = hypot(...f); f = f.map(v => v / l); const r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; return new Float32Array([f[0] * s, f[1] * s, f[2] * s, 0, up[0] * s, up[1] * s, up[2] * s, 0, r[0] * s, r[1] * s, r[2] * s, 0, x, y, z, 1]); }
  const toward = (a, b, k) => { const v = a.map((q, i) => mix(q, b[i], k)), l = hypot(...v); return v.map(q => q / l); };

  // ---- what can happen ----
  const isOut = () => S.mode === 'out' || S.mode === 'pull';
  function pull() { if (S.mode !== 'in' || S.F) return; S.mode = 'pull'; S.vp = 0; S.wet = 1; S.calm = 0; snd('chain', .8); }
  function drop() { if (S.mode !== 'out') return; S.mode = 'drop'; S.vp = 0; S.low = 0; S.tx = S.tz = 0; snd('chain', .5); }
  function toggle() { isOut() ? drop() : pull(); }
  function splash(y, big) { S.burstT = 0; S.burstY = y; S.big = big; snd('splash', big ? .9 : .6); }
  function slam() { S.slamT = 0; S.slam = 0; snd('slam', 1); }

  function tick(dt) {
    const quiet = calmer.matches; S.idle += dt; const asleep = S.idle > (quiet ? 9 : 100) && (S.mode === 'in' || quiet && S.mode === 'out') && !S.F; S.slow += ((asleep ? 0 : 1) - S.slow) * (1 - exp(-dt * (asleep ? 1 : 6))); const d = dt * S.slow; S.t += d;
    // the plug
    const over = S.cx * .8, overz = S.cz * .8, top = HANG + S.L * .84 + S.tug;
    if (S.mode === 'pull') { S.vp = min(330, S.vp + dt * 420); const a = S.plug; S.plug += S.vp * dt; const y = macro(0, 0); if (a - 20 < y && S.plug - 20 >= y || !S.burst && S.plug > -20) { if (!S.burst) { S.burst = 1; splash(max(y, -20), 1); } } if (S.plug > top - 40) { S.mode = 'out'; S.burst = 0; } }
    else if (S.mode === 'out') { S.vp += ((top - S.plug) * 22 - S.vp * 4.2) * dt; S.plug += S.vp * dt; }
    else if (S.mode === 'drop') { S.vp -= dt * 460; const a = S.plug, y = S.L; S.plug += S.vp * dt; if (a - 26 > y && S.plug - 26 <= y && S.L > -150) splash(S.L, .7); if (S.plug <= REST) { S.plug = REST; S.vp = 0; S.mode = 'in'; snd('clonk', .9); if (S.L < -45) { S.F = 1; S.Rf = 2700; S.ft = 0; snd('wall', 1); } else { slam(); } } }
    else S.plug += (REST + S.tug * .1 - S.plug) * (1 - exp(-dt * 9));
    S.wet = max(S.mode === 'out' ? .12 : 0, S.wet * exp(-dt * .33)); if (!S.G) S.tug *= exp(-dt * 7);
    // the hole and the level
    const pulled = S.mode === 'out' || S.mode === 'pull' && S.plug > -150; S.W += ((pulled ? 1 : 0) - S.W) * (1 - exp(-d * (pulled ? 1.5 : 4.5))); if (S.W < .002 && !pulled) S.W = 0;
    if (S.mode === 'out' && !(hand && !S.rate) && !(quiet && !S.hold)) { const v = (S.rate || (S.hold > .25 ? 34 : 7.4)) * (S.L < -178 ? .55 : 1); S.L = max(LOW, S.L - v * d * S.W); if (S.L <= LOW + .1) S.low += dt; }
    if (S.W > .5 && S.L > -178 && (S.rushT = (S.rushT || 0) - d) <= 0) { S.rushT = 3.6 + Math.random(); snd('rush', .5 * S.W); } if (S.L < -194 && !S.gulped) { S.gulped = 1; snd('gulp', .8); } if (S.L > -100) S.gulped = 0;
    if (S.F) { S.ft += dt; const u = S.ft / 3.9; S.Rf = 2700 * pow(1 - min(1, u), 1.55) - 90 * u; if (u >= 1) { S.F = 0; S.L = 0; slam(); } } else if (S.mode === 'in') { S.L += (0 - S.L) * (1 - exp(-dt * 2.2)); S.calm += dt; }
    S.slamT += d; S.burstT += d; S.spoutT += d; S.slam = S.slamT < 14 ? exp(-S.slamT * .34) * step(0, .32, S.slamT) * step(14, 11, S.slamT) : 0; S.chop += (S.slam - S.chop) * (1 - exp(-d * 3)); S.wake += ((ship.dry || S.F ? 0 : 1) - S.wake) * (1 - exp(-d * 2.5));
    const lim = 150 * clamp((S.L + 214) / 200, 0, 1), tl = hypot(S.tx, S.tz), tk = tl > lim ? lim / tl : 1; S.cx += (S.tx * tk - S.cx) * (1 - exp(-d * 1.9)); S.cz += (S.tz * tk - S.cz) * (1 - exp(-d * 1.9));
    if (!hand && !quiet && !S.G) { if (S.low > 13 && S.idle > 6) drop(); if (S.mode === 'in' && !S.F && S.calm > 7 && S.idle > 5 && S.idle < 60) pull(); }
    // ship
    { const s = ship, w = (s.r += (mix(246, 183, ease((-S.L - 60) / 110)) - 48 * ease((-S.L - 90) / 60) * exp(-pow(Math.sin((s.a - .34) / 2) / .24, 2)) - s.r) * (1 - exp(-d * 2)), omega(s.r) * 1.05 + .035 * (1 - S.W)); s.a += w * d * s.v; s.x = S.cx + cos(s.a) * s.r; s.z = S.cz + sin(s.a) * s.r; const g = ground(s.x, s.z) + 4.2, m = macro(s.x, s.z) + .9 * sin(S.t * .9) * (S.L > -150 ? 1 : 0), aground = step(9, 1, m - g + 0); s.v += (1 - aground - s.v) * (1 - exp(-d * 4)); s.y = max(m, g); s.dry = m < g + 1; const lean = .30, h = atan2(-cos(s.a), -sin(s.a)); s.h = h; const T = tilt(s.x, s.z, 22), n = [sin(h) * lean, 1, cos(h) * lean]; T[0] += .028 * sin(S.t * 1.1); T[2] += .028 * sin(S.t * .83 + 1); s.up = toward(s.up, s.dry ? toward(n, n, 0) : T, 1 - exp(-d * 2.6)); }
    // duck: found on the bottom, floats up with the sea, and goes down the hole again
    { const k = duck; if (k.mode === 'bed') { const g = ground(k.x, k.z) + 7, m = S.F ? macro(k.x, k.z) : S.L; k.y = g; k.up = toward([.22, .95, .20], [.22, .95, .20], 0); if (S.F && m > g + 14 || S.mode === 'in' && !S.F) { k.mode = 'float'; k.r = hypot(k.x, k.z); k.a = atan2(k.z, k.x); k.pop = 1; k.y = g; } }
      else if (k.mode === 'float') { const w = omega(k.r); if (S.W > .2) { k.r = max(0, k.r - d * (16 + 60 * exp(-k.r / 90)) * S.W); k.a += w * 1.25 * d; } else { k.r += (165 - k.r) * (1 - exp(-d * .5)); k.a += .03 * d; } k.x = cos(k.a) * k.r + S.cx * step(0, 60, k.r); k.z = sin(k.a) * k.r + S.cz * step(0, 60, k.r); const m = macro(k.x, k.z) - 1; if (k.pop) { k.vy = (k.vy || 0) + ((m - k.y) * 9 - (k.vy || 0) * 2.2) * d; k.y += k.vy * d; if (abs(m - k.y) < .4 && abs(k.vy) < 1 || S.W > .3) { k.pop = 0; k.vy = 0; } } else k.y = m; const T = tilt(k.x, k.z, 20); T[0] += .06 * sin(S.t * 1.3); T[2] += .06 * sin(S.t * 1.05); k.up = toward(k.up, T, 1 - exp(-d * 3)); k.h += (S.W > .2 ? -w * 1.6 : .05) * d; if (k.r < 9 && S.W > .5) { k.mode = 'gone'; snd('gulp', .8); } }
      if (k.mode === 'gone' && S.L < -90 || k.mode === 'gone' && S.mode === 'in') Object.assign(k, { mode: 'bed', x: 122, z: -58, h: 3.6 }); }
    // the camera sinks with the sea, and is up again before the water comes
    const goal = S.F || S.mode === 'in' ? 0 : ease((-S.L - 12) / 185); S.k += (goal - S.k) * (1 - exp(-dt * (goal < S.k ? 1.9 : 2.2))); S.yaw += ((quiet ? 0 : .07 * sin(S.t * .16)) + S.yawT - S.yaw) * (1 - exp(-dt * 2.4));
    return S.slow > .03 || !asleep || !!S.G;
  }

  let cw = 1, ch = 1, bw = 1, bh = 1;
  function camera() {
    const a = bw / bh, n = clamp((1.5 - a) / 1.05, 0, 1), k = S.k, f = 1 + .34 * n, y = S.yaw; let e = [mix(0, 26, k) * f, mix(250, -66 + 26 * n, k) * mix(f, 1, k), mix(600, 450, k) * f], to = [mix(0, -8 - 34 * n, k), mix(22 - 60 * n, -124, k), mix(-20, -120, k)];
    if (S.shot) { const q = S.shot, z = q.k; e = e.map((v, i) => mix(v, q.e[i], z)); to = to.map((v, i) => mix(v, q.to[i], z)); }
    const c = cos(y), s = sin(y); e = [e[0] * c + e[2] * s, e[1], -e[0] * s + e[2] * c]; e[1] += S.shake ? 0 : 0; sea.view(e, to, .86 + (.20 + .10 * k) * n, bw, bh);
  }
  const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const HW = .30, whaleM = frame([.0, .99, .12], PI + HW, WHALE[0], ground(WHALE[0], WHALE[1]) + .5, WHALE[1], 1.3), drainM = T(0, DRAIN, 0);
  function plugM() { const s = .022 * sin(S.t * .8) * (S.mode === 'out' ? 1 : .0) + S.cx * -.00035, q = .018 * sin(S.t * .63 + 1) * (S.mode === 'out' ? 1 : 0), x = S.mode === 'in' ? 0 : S.cx * .85, z = S.mode === 'in' ? 0 : S.cz * .85; S.px = x; S.pz = z; return frame(toward([s, 1, q], [s, 1, q], 0), S.t * .05, x, S.plug, z); }
  function draw() {
    camera(); const deep = S.L < -8 || S.F, Pm = plugM(), solids = [[M.plug, Pm], [M.ship, frame(ship.up, ship.h, ship.x, ship.y, ship.z)]]; if (duck.mode !== 'gone' && (duck.mode === 'float' || deep)) solids.push([M.duck, frame(duck.up, duck.h, duck.x, duck.y, duck.z)]); if (deep) solids.push([M.town], [M.wreck], [M.whale, whaleM], [M.drain, drainM]);
    const D = max(S.L + 214, 0), P = [], e = sea.cam.e, hd = [cos(ship.h), -sin(ship.h)]; if (S.W > .05 && D > 12) P.push({ k: 0, n: small ? 22 : 34, a: .08 * S.W * min(1, D / 90), o: [S.cx, S.L, S.cz, mix(40, 140, D / 214) * .9] });
    const smoke = [ship.x - hd[0] * 5 + ship.up[0] * 24, ship.y + 23, ship.z - hd[1] * 5 + ship.up[2] * 24, 0]; P.push({ k: 4, n: 14, a: .42, o: smoke, b: [-hd[0] * .8 + .5, -hd[1] * .8 + .2, 0, 0] });
    if (S.F && S.Rf < 1500) P.push({ k: 3, n: small ? 130 : 240, a: .30 * step(1500, 900, S.Rf) * step(10, 260, S.Rf), o: [0, 0, 0, max(S.Rf, 0)] }); if (S.slamT < 6) P.push({ k: 2, n: small ? 190 : 480, a: S.slamT, seed: 5, o: [0, 4, 0, 34], b: [46, 178, 35, 45] }); if (S.burstT < 6) P.push({ k: 2, n: small ? 170 : 420, a: S.burstT, seed: 2, o: [0, S.burstY, 0, 34], b: [34 * S.big, 132 * S.big, 26 * S.big, 45] });
    if (S.wet > .02 && S.mode !== 'in') P.push({ k: 1, n: small ? 90 : 170, a: min(1, S.wet), o: [S.px, S.plug - 20, S.pz, 45] }); if (S.spoutT < 5) P.push({ k: 2, n: 46, a: S.spoutT, seed: 5, o: [WHALE[0] + 22, ground(WHALE[0], WHALE[1]) + 28, WHALE[1] + 18, 2], b: [9, 46, 8, 12] });
    // the whale looks at you, or at your finger
    const g = [e[0] - WHALE[0], e[1] - (-150) + 20, e[2] - WHALE[1]], gl_ = hypot(...g), gz = g.map(v => v / gl_);
    sea.draw({ t: S.t, W: [S.cx, S.cz, S.W, S.L], F: [S.Rf, S.F ? 1 : 0, 0, 0], S: [S.slamT, S.slam, jet()], rough: 1 + .5 * S.chop + .15 * S.W, ship: [ship.x, ship.z, ship.h, S.wake * (.35 + .65 * S.W)], gaze: gz, lamp: S.lampT * (.94 + .06 * sin(S.t * 9)), deep, solids, bed: M.bed, sea: M.sea, puffs: P });
  }

  // ---- finger, mouse, keys ----
  const say = () => { if (!S.told) { S.told = 1; hint.classList.add('gone'); } };
  const onSea = (x, y) => { const r = sea.ray(x, y), e = sea.cam.e; if (r[1] > -.02) return null; const k = (S.L - e[1]) / r[1]; return [e[0] + r[0] * k, e[2] + r[2] * k]; };
  function hit(x, y) {                                                              // the plug or its chain, with room for a thumb
    const a = bw / bh, p = sea.toScreen([S.px || 0, max(S.plug, S.mode === 'in' ? 0 : -999), S.pz || 0]), q = sea.toScreen([S.px || 0, S.plug + 700, S.pz || 0]), R = 60 / p[2] / (sea.cam.a / sea.cam.f) * a, m = max(.055, 44 / cw); if (S.mode !== 'in' && hypot((x - p[0]) * a, (y - p[1])) < R + .02) return 'plug'; if (y > p[1] - .04 && abs(x - mix(p[0], q[0], clamp((y - p[1]) / (q[1] - p[1] || 1), 0, 1))) < m) return 'plug';
    if (S.L < -120 && !S.F) { const near = (P, r) => { const s = sea.toScreen(P); return s[2] > 0 && hypot((x - s[0]) * a, y - s[1]) < max(r / s[2] / sea.cam.a * sea.cam.f * a, .06); }; if (near([WHALE[0], -148, WHALE[1]], 55)) return 'whale'; if (near([TOWN[0], -88, TOWN[1]], 70)) return 'town'; if (near([duck.x, duck.y + 14, duck.z], 26)) return 'duck'; } return null;
  }
  function down(x, y) { camera(); S.G = { x, y, x0: x, y0: y, t: performance.now(), on: hit(x, y), yaw: S.yawT, go: 0 }; const g = S.G; if (!g.on && S.mode === 'out' && S.L > -178) { g.on = 'hole'; move(x, y); } }
  function move(x, y) {
    const g = S.G; if (!g) return; g.x = x; g.y = y; g.go = max(g.go, hypot((x - g.x0) * bw / bh, y - g.y0));
    if (g.on === 'plug') { S.tug = clamp((y - g.y0) * 150, -90, 60); if (S.mode === 'in' && y - g.y0 > .16) { say(); pull(); g.on = 'done'; } else if (S.mode === 'out' && y - g.y0 < -.22) { say(); drop(); g.on = 'done'; } }
    else if (g.on === 'hole') { const p = onSea(x, y); if (p) { S.tx = p[0]; S.tz = p[1]; } } else if (g.on !== 'done') S.yawT = clamp(g.yaw - (x - g.x0) * .55, -.75, .75);
  }
  function up() {
    const g = S.G; if (!g) return; S.G = null; S.hold = 0; S.tx = S.tz = 0; if (g.go > .05 || performance.now() - g.t > 450) return;
    if (g.on === 'plug') { say(); toggle(); } else if (g.on === 'whale') { say(); S.spoutT = 0; snd('blow', .7); } else if (g.on === 'town') { say(); S.dark = 1; snd('bell', .7); S.lampT = .15; setTimeout(() => { S.lampT = 1; }, 420); } else if (g.on === 'duck') { say(); duck.h += .5; snd('gulp', .4); } else if (S.mode === 'in') { say(); pull(); }
  }
  const nd = e => [e.clientX / cw * 2 - 1, 1 - e.clientY / ch * 2], wake = () => { S.idle = 0; live.wake(); };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); canvas.focus({ preventScroll: true }); try { canvas.setPointerCapture(e.pointerId); } catch (_) { } down(...nd(e)); wake(); });
  canvas.addEventListener('pointermove', e => { if (S.G) move(...nd(e)); wake(); });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { up(); wake(); });
  const keys = {}; addEventListener('keydown', e => { if (e.target !== canvas && e.target !== document.body) return; const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (a) { if (S.mode === 'out' && S.L > -178) { S.tx = clamp(S.tx + a[0] * 50, -150, 150); S.tz = clamp(S.tz + a[1] * 50, -150, 150); keys.h = 1; } else S.yawT = clamp(S.yawT + a[0] * .12, -.75, .75); e.preventDefault(); } else if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) { say(); toggle(); } e.preventDefault(); } else return; wake(); });
  addEventListener('keyup', () => { if (keys.h) { keys.h = 0; S.tx = S.tz = 0; } });

  let told = ''; function words() { const w = S.F ? 'Here it comes' : S.mode === 'in' || S.mode === 'pull' ? 'Pull the chain' : S.L < -196 ? 'Empty. Now put the plug back' : S.L < -20 ? Math.round(-S.L) + ' metres down' : 'Going down'; if (w !== told) { told = w; who.textContent = w; } }
  const live = Live({ canvas, maxDpr: 2, maxPixels: window.FILM || (small ? 1.0e6 : 2.1e6), busy: () => S.t < 41, resize(w, h) { cw = w; ch = h; bw = canvas.width; bh = canvas.height; sea.resize(bw, bh); }, frame(dt) { if (S.G) S.hold += dt; const go = tick(dt); draw(); words(); document.body.classList.add('on'); return go; }, lost: still });
  window.Plug = { S, M, sea, ship, duck, live, tick, draw, pull, drop, toggle, slam, macro, down, move, up, hit, camera };
  if (hand) live.hold(true); else live.wake();
})();
