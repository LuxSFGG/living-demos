/* main.js - the director: where the light goes, who is looking, when it blinks, and the way in through the pupil. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), canvas = $('#stage'), A = window.ANIMALS, N = A.length, Q = new URLSearchParams(location.search);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, still = () => document.body.classList.add('still');
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) { still(); return; }
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  let sd = 12345; const rnd = () => (sd = (sd * 48271) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
  const FLY = [1.0, .74, .30], SMALL = 256, FAR = 15, NEAR = .35;

  let bake, hero, many, post, bright, blur, vao, inst, W = 0, H = 0, view = [1.6, 1.2], dom = [2, 1.5], unit = 1, live;
  let T = { A: null, B: null }, smallA, smallB, iris, env, rt = [], loaded = -1, ready = [];
  // hero textures: two animals of two layers each (now / next), at the size of the window
  const slot = [-1, -1]; let front = 0, skinW = 0, skinH = 0;

  const S = { t: 0, sp: 0, next: 1, mode: 'hero', open: 0, sq: 0, wave: 0, blink: null, dil: .4, gx: 0, gy: 0, tx: 0, ty: 0, day: .78, glow: 0, hue: .12, hueT: .12, dive: 0, staring: 0, seen: 1, black: 0, sleepy: 0, sinceTouch: 0, idle: 3, cam: { x: 0, y: 0, z: 0 }, target: null, crowdT: 0, sac: 0, lampOn: 1, falls: 0, aim: null, blinks: 0, waved: false, panK: 1, w: [.7, .9, 3.1, 4.3, 2.3] };
  const fly = { x: -.9, y: .7, vx: 0, vy: 0, tx: -.9, ty: .7, lamp: 1, z: .95 }, ptr = { on: false, down: false, x: 0, y: 0, t0: 0, last: -99 };
  const say = $('#who'), hint = $('#hint');
  const Sound = window.Sound, after = sp => sp >= N - 2 ? 0 : sp + 1, SKIN_PX = Q.has('fine') ? 9e6 : 1.5e6;

  // ---------------------------------------------------------------- textures
  function target(w, h) { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); half ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  const drop = r => { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); };
  // work that takes more than a frame is done in small steps; `now` finishes it at once
  let work = null, lastStep = 0; const step1 = () => { lastStep = performance.now(); if (work && work.it.next().done) work = null; }, finish = () => { while (work) step1(); };
  function* skinWork(i, sp) { slot[i] = -1; yield* bake.grow(sp, dom, A[sp].hole, A[sp].tilt, skinW, skinH, T.A, T.B, i * 2); bake.mips(T.A); yield; bake.mips(T.B); yield; bake.iris(sp, iris.w, iris.h, iris.t, i); bake.env(sp, 512, 512, env.t, i); bake.mips(iris.t, env.t); slot[i] = sp; bake.free(); }
  function skinSlot(i, sp) { if (work && work.i === i && work.sp === sp) return finish(); finish(); if (slot[i] === sp || !T.A) return; work = { it: skinWork(i, sp), i, sp }; finish(); }
  function resize(cssW, cssH) {
    W = canvas.width; H = canvas.height; const asp = W / H; view = asp > 1 ? [1.26 * asp, 1.26] : [1.16, 1.16 / asp]; if (view[1] > 2.3) { view = [2.3 * asp, 2.3]; }
    unit = H / 2 / view[1]; rt.forEach(drop); const w4 = Math.max(2, W >> 2), h4 = Math.max(2, H >> 2); rt = [target(W, H), target(w4, h4), target(w4, h4)];
    const nd = [view[0] * 1.13, view[1] * 1.13], big = Math.min(1, 2048 / Math.max(W, H), Math.sqrt(SKIN_PX / (W * H))), sw = Math.round(W * big), sh = Math.round(H * big);
    if (!T.A || Math.abs(nd[0] / dom[0] - 1) > .02 || Math.abs(nd[1] / dom[1] - 1) > .02 || sw > skinW * 1.3) { if (T.A) { gl.deleteTexture(T.A); gl.deleteTexture(T.B); } dom = nd; skinW = sw; skinH = sh; T.A = bake.array(sw, sh, 4); T.B = bake.array(sw, sh, 4); slot[0] = slot[1] = -1; skinSlot(front, S.sp); }
  }
  // the small ones, for the dark: one skin per idle moment
  function* smallWork(i) { yield* bake.grow(i, [1.95, 1.95], A[i].hole, A[i].tilt, SMALL, SMALL, smallA, smallB, i * 2); bake.iris(i, 512, 64, iris.s, i); bake.env(i, 128, 128, env.s, i); ready.push(i); bake.free(); if (ready.length === N) bake.mips(smallA, smallB, iris.s, env.s); }
  function smallNext(now) { if (ready.length >= N) return false; if (!work) work = { it: smallWork(ready.length), i: -1, sp: -1 }; if (now) finish(); return true; }
  // the next animal is made while this one looks at you, so that a blink never has to wait
  function getReady() { if (S.mode !== 'hero' || S.blink || S.dive || !bake.has(after(S.sp))) return false; if (slot[1 - front] === after(S.sp)) return true; if (work) return setTimeout(getReady, 120); work = { it: skinWork(1 - front, after(S.sp)), i: 1 - front, sp: after(S.sp) }; return true; }

  // ---------------------------------------------------------------- the eyes in the dark
  let crowd = []; const IN = new Float32Array(260 * 16);
  function people(first) {                                       // `first`: who will be found at the end of the way
    crowd = []; sd = 4177 + S.seen * 31; const n = 170; let guard = 0;
    while (crowd.length < n && guard++ < 9000) {
      const z = 2.4 + Math.pow(rnd(), .70) * (FAR - 2.4), x = rr(-1, 1) * view[0] * (.75 + z * .92), y = rr(-1, 1) * view[1] * (.75 + z * .92), s = (.20 + .56 * Math.pow(rnd(), 1.5)) * (1 + .05 * z);
      if (z < 5.5 && Math.hypot(x, y) < .9 + s * 2) continue;
      if (crowd.some(c => Math.hypot(c.x - x, c.y - y) < (c.s + s) * 1.45 && Math.abs(c.z - z) < 1.4)) continue;
      const sp = Math.floor(rnd() * (N - 1)), pair = rnd() < .62; const one = (dx, m) => crowd.push({ x: x + dx, y: y + (m < 0 ? rr(-.02, .02) : 0), z, s, sp, m, at: 0, open: 0, o: 0, sh: 0, blinkT: -1, nextBlink: rr(4, 12), dil: .5, seed: rnd(), to: sp, twin: null, gx: 0, gy: 0, sx: 0, sy: 0, st: 0 });
      if (pair) { one(-s * 1.32, 1); one(s * 1.32, -1); const L = crowd.length; crowd[L - 2].twin = crowd[L - 1]; crowd[L - 1].twin = crowd[L - 2]; } else one(0, rnd() < .5 ? 1 : -1);
    }
    crowd.sort((p, q) => q.z - p.z); crowd.forEach(c => { c.at = Math.pow(rnd(), .8) * 2.9 * (c.z / FAR * .5 + .6); if (c.twin && c.twin.at) c.at = c.twin.at + rr(0, .06); });
    let best = null, bd = 1e9; for (const c of crowd) { const d = Math.abs(c.z - 7.5) + Math.hypot(c.x, c.y) * 1.2; if (d < bd) { bd = d; best = c; } } best.sp = best.to = first; best.m = 1; best.s = .46; if (best.twin) { best.twin.gone = true; } crowd = crowd.filter(c => !c.gone); best.twin = null; best.dil = .5; S.target = best;
  }
  const FOC = 1.15; const place = c => { const dz = c.z - S.cam.z; const k = FOC / Math.max(dz, .02); return [(c.x - S.cam.x) * k, (c.y - S.cam.y) * k, c.s * k, dz]; };

  // ---------------------------------------------------------------- blinking
  const CLOSE = calm ? .45 : .085, SHUT = calm ? .25 : .075, OPEN = calm ? .6 : .20;
  function blink(to) { if (S.blink || S.mode !== 'hero') return; const next = to == null ? after(S.sp) : to; S.next = next; S.blink = { t: 0, from: S.open }; prepare(next); if (Q.has('hand')) finish(); Sound.blink(S.sp, next, CLOSE); S.sleepy = 0; }
  function prepare(sp) { const i = 1 - front; if (slot[i] === sp || slot[front] === sp || (work && work.i === i && work.sp === sp)) return; finish(); work = { it: skinWork(i, sp), i, sp }; }
  function label() { say.textContent = S.mode === 'hero' ? A[S.sp].name : ''; }
  function tell(t) { if (tell.now === t) return; tell.now = t; hint.classList.toggle('gone', !t); if (t) hint.textContent = t; }
  function tick(dt) {
    S.t += dt; S.sinceTouch += dt; const auto = S.t - ptr.last > 2.5 && !Q.has('hand');
    // the firefly: goes to the finger, or its own way
    if (auto && S.mode !== 'fall') { S.idle -= dt; if (S.idle < 0) { S.idle = rr(.9, 2.4); const a = rr(0, 6.283), r = rr(.75, 1.25); fly.tx = Math.cos(a) * r * Math.min(view[0] * .8, 1.5); fly.ty = Math.sin(a) * r * Math.min(view[1] * .75, 1.4); } }
    else if (ptr.on) { fly.tx = ptr.x; fly.ty = ptr.y; }
    const st = auto ? 14 : 90, dm = auto ? 5.2 : 15; fly.vx += ((fly.tx + .05 * Math.sin(S.t * S.w[2]) - fly.x) * st - fly.vx * dm) * dt; fly.vy += ((fly.ty + .05 * Math.sin(S.t * S.w[3] + 1) - fly.y) * st - fly.vy * dm) * dt; fly.x += fly.vx * dt; fly.y += fly.vy * dt;
    fly.lamp += (S.lampOn * (.86 + .14 * Math.sin(S.t * S.w[4])) - fly.lamp) * Math.min(1, dt * 7);
    if (S.mode === 'hero') heroTick(dt); else crowdTick(dt);
    // left alone it falls asleep, and then nothing is drawn any more
    if (!Q.has('hand') && S.mode === 'hero' && !S.blink && S.dive === 0 && S.sinceTouch > (calm ? 6 : 70)) { if (calm) return false; S.sleepy += dt / 2.6; S.lampOn = S.sleepy < .8 ? 1 : .35; tell('Asleep. Touch to wake it'); if (S.sleepy > 1.6) return false; } else if (S.sleepy) S.sleepy = 0;
    if (S.mode === 'hero' && !S.sleepy) tell(S.dive ? '' : S.blinks < 2 ? 'Make it blink' : S.falls ? '' : ready.length === N ? 'Hold, and fall in' : ''); else if (S.mode === 'dark') tell(S.crowdT > CROWD.lit + 1 && S.crowdT < CROWD.go && !S.waved ? 'Touch the dark' : '');
    return true;
  }
  function look(dt) {                                            // eyes jump, then hold; they glide only behind something that moves
    const wx = clamp(fly.x * .20, -.30, .30), wy = clamp(fly.y * .20, -.27, .27), er = Math.hypot(wx - S.tx, wy - S.ty); S.sac -= dt;
    if ((er > .055 && S.sac < 0) || er > .16) { S.tx = wx + rr(-.015, .015); S.ty = wy + rr(-.015, .015); S.sac = rr(.12, .34); } else { S.tx += (wx - S.tx) * Math.min(1, dt * 4); S.ty += (wy - S.ty) * Math.min(1, dt * 4); }
    const k = 1 - Math.exp(-dt * 42); S.gx += (S.tx - S.gx) * k; S.gy += (S.ty - S.gy) * k;
  }
  function heroTick(dt) {
    S.panK += ((S.dive ? 0 : 1) - S.panK) * (1 - Math.exp(-dt * 3.2));
    look(dt); S.staring += dt; const near = Math.hypot(fly.x, fly.y), light = fly.lamp * clamp(1.25 - near * .62) * .75 + S.day * .28;
    let want = clamp(1 - light * 1.05, .04, 1); if (S.dive > 0) want = 1.15; S.dil += (want - S.dil) * (1 - Math.exp(-dt * (want < S.dil ? 6.5 : 1.7))); S.dil += Math.sin(S.t * 5.1) * Math.sin(S.t * 1.7) * .0016;
    S.hue += (S.hueT - S.hue) * Math.min(1, dt * 3.5); S.hueT += (.10 - S.hueT) * Math.min(1, dt * .8);
    const b = S.blink; let o = 1, sq = 0;
    if (b) {
      b.t += dt; if (b.t > CLOSE && !b.go) { if (slot[1 - front] !== S.next) b.t = CLOSE; else b.go = true; } const t = b.t;      // the lids stay shut until the next one is there
      if (t < CLOSE) { const u = t / CLOSE; o = b.from * (1 - u * u); sq = u; } else if (t < CLOSE + SHUT) { o = 0; sq = 1; } else { const u = clamp((t - CLOSE - SHUT) / OPEN); o = 1 - Math.pow(1 - u, 2.4); o *= 1 + .07 * Math.sin(u * Math.PI); sq = 1 - u; if (u >= 1) { S.blink = null; } }
      const wv = clamp((t - CLOSE) / (SHUT + OPEN * .55)); S.wave = b.done ? 0 : wv;
      
      if (t >= CLOSE + SHUT * .9 && !b.named) { b.named = true; S.dil = .55; }
      if (wv >= 1 && !b.done) { b.done = true; front = 1 - front; S.sp = S.next; S.wave = 0; S.seen++; S.blinks++; label(); if (!Q.has('hand')) setTimeout(getReady, 260); }
    } else { o = S.open; o += (1 - o) * (1 - Math.exp(-dt * 8)); const breathe = .012 * Math.sin(S.t * 1.3); o = Math.min(o, 1.0) + breathe * dt; const flinch = clamp((.50 - near) * 1.6) * .28; sq = S.sq + (flinch - S.sq) * Math.min(1, dt * 9); if (S.sleepy > 0) o = Math.min(o, 1 - ss(0, 1, S.sleepy)); }
    S.open = o; S.sq = sq;
    if (S.dive > 0) { S.dive += dt; const u = S.dive; if (u > 1.1 && u - dt <= 1.1 || u > 2.1 && u - dt <= 2.1 || u > 3.15 && u - dt <= 3.15) Sound.heart(.55 + .1 * u); S.day = mix(S.day, .0, 1 - Math.exp(-dt * 1.5)); S.lampOn = u > .7 ? 0 : 1; if (u > .2 && !crowd.length) people(S.aim != null ? S.aim : S.falls++ ? (S.sp + 1 + Math.floor(rnd() * (N - 1))) % N : N - 1); S.crowdT = u - DIVE * .52; S.glow = 1; if (crowd.length) eyes(dt); if (u >= DIVE) { S.mode = 'dark'; prepare(S.target.sp); if (Q.has('hand')) finish(); S.dive = 0; label(); } }
    else { S.day += (DAY - S.day) * Math.min(1, dt * 1.2); S.lampOn = 1; }
    if (!Q.has('hand')) { if (!S.blink && S.dive === 0 && ptr.down && S.t - ptr.t0 > .65 && ready.length === N) fall(); if (!calm && !S.sleepy && auto() && !S.blink && S.dive === 0) { S.nextAuto -= dt; if (S.nextAuto < 0) { if (S.staring > 24 && ready.length === N ) fall(); else { S.nextAuto = rr(2.8, 4.2); blink(); } } } }
  }
  let DIVE = 3.4; const DAY = .78, auto = () => S.t - ptr.last > 2.5; S.nextAuto = 3.2;
  function fall() { if (S.dive > 0 || S.mode !== 'hero') return; S.dive = 1e-3; crowd = []; S.cam = { x: 0, y: 0, z: -2.2 }; tell(''); }
  function crowdTick(dt) {
    const t = S.crowdT += dt, c = S.cam; const reveal = ss(CROWD.lit, CROWD.lit + 1.2, t); S.lampOn = t > CROWD.lit ? 1 : 0; S.day = .60 * reveal; S.glow = 1 - ss(CROWD.lit, CROWD.lit + .55, t);
    const g = S.target, go = ss(CROWD.go, CROWD.go + 3.2, t); if (t > CROWD.go) { const k = 1 - Math.exp(-dt * (1.2 + 5 * go)); c.x += (g.x - c.x) * k; c.y += (g.y - c.y) * k; const goal = g.z - FOC * g.s; c.z += (goal - c.z) * (1 - Math.exp(-dt * (.35 + 3.4 * go * go))); S.day = mix(S.day, DAY, go * go); if (goal - c.z < .003 * g.s && go > .98) arrive(); } else { c.z += dt * .34; c.x += (fly.x * .10 - c.x) * dt * .8; c.y += (fly.y * .10 - c.y) * dt * .8; }
    eyes(dt);
  }
  function eyes(dt) {                                            // each of them opens in its own time, blinks, and looks at the light
    const t = S.crowdT, g = S.target; for (const e of crowd) { const old = e.o; if (t > e.at) e.o += (1 - e.o) * (1 - Math.exp(-dt * 13)); if (old < .5 && e.o >= .5) { const p = place(e); Sound.crowd(clamp(p[0] / view[0], -1, 1), e.z, e.s); }
      e.nextBlink -= dt; if (e.nextBlink < 0 && e.blinkT < 0 && e !== g) { e.nextBlink = rr(3, 11); e.blinkT = 0; if (e.twin) { e.twin.blinkT = 0; e.twin.nextBlink = e.nextBlink; } }
      if (e.blinkT >= 0) { const was = e.blinkT; e.blinkT += dt; if (was < .12 && e.blinkT >= .12) e.sp = e.to; if (e.blinkT > .42) e.blinkT = -1; }
      const p = place(e), dx = (fly.x - p[0]) / p[2] * e.m, dy = (fly.y - p[1]) / p[2], l = Math.hypot(dx, dy), m = Math.min(.42, l * .30) / (l + 1e-4); e.st -= dt; const wx = dx * m, wy = dy * m; if (e.st < 0 && Math.hypot(wx - e.sx, wy - e.sy) > .05) { e.sx = wx; e.sy = wy; e.st = .1 + e.seed * .35; } e.gx += (e.sx - e.gx) * (1 - Math.exp(-dt * 34)); e.gy += (e.sy - e.gy) * (1 - Math.exp(-dt * 34)); const wd = clamp(1 - fly.lamp * clamp(1.3 - l * .16) - S.day * .3, .1, 1); e.dil += (wd - e.dil) * dt * 4; }
  }
  const CROWD = { lit: 4.2, go: 11 };
  function ripple(x, y) {                                          // a blink runs outwards from the finger, and everybody opens as somebody else
    S.waved = true; for (const e of crowd) { if (e === S.target && S.crowdT > CROWD.go - .5) continue; const p = place(e); e.nextBlink = Math.hypot(p[0] - x, p[1] - y) * .42; e.to = e.twin && crowd.indexOf(e.twin) < crowd.indexOf(e) ? e.twin.to : Math.floor(rnd() * (N - 1)); }
    crowd.slice().sort((a, b) => a.nextBlink - b.nextBlink).forEach((e, i) => { if (i % 5 === 0) Sound.crowd(clamp(place(e)[0] / view[0], -1, 1), e.z, e.s, e.nextBlink + .1); });
  }
  function arrive() { const g = S.target; S.mode = 'hero'; S.panK = 0; front = slot[0] === g.sp ? 0 : slot[1] === g.sp ? 1 : front; skinSlot(front, g.sp); S.sp = g.sp; if (!Q.has('hand')) setTimeout(getReady, 400); S.open = 1; S.sq = 0; S.wave = 0; S.dil = g.dil; S.gx = S.tx = g.gx; S.gy = S.ty = g.gy; S.glow = 0; S.staring = 0; S.nextAuto = 3; S.seen++; crowd = []; label(); Sound.open(S.sp); }

  // ---------------------------------------------------------------- drawing
  const bindTex = (u, t, kind, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(kind, t); gl.uniform1i(u, n); };
  function common(p, big) { gl.useProgram(p.p); const a2 = gl.TEXTURE_2D_ARRAY; bindTex(p.u.tA, big ? T.A : smallA, a2, 0); bindTex(p.u.tB, big ? T.B : smallB, a2, 1); bindTex(p.u.tI, big ? iris.t : iris.s, a2, 2); bindTex(p.u.tE, big ? env.t : env.s, a2, 3); gl.uniform1f(p.u.time, S.t % 1000); gl.uniform1f(p.u.day, !big && S.dive > 0 ? 0 : S.day); gl.uniform1f(p.u.glowAll, big ? 0 : S.glow); const k = fly.lamp * (S.mode === 'hero' ? 1.15 : 3.4 * ss(.25, .9, 1 - S.day) + 1.15); gl.uniform3f(p.u.flyCol, FLY[0] * k, FLY[1] * k, FLY[2] * k); }
  function draw() {
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt[0].f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); const dive = S.mode === 'hero' && S.dive > 0 ? S.dive / DIVE : 0;
    if ((S.mode !== 'hero' || dive > .15) && crowd.length && ready.length === N) {
      let n = 0; for (const c of crowd) { const [x, y, s, dz] = place(c); if (dz < NEAR || s < .004) continue; const fog = ss(NEAR, NEAR + .9, dz - (c === S.target ? -9 : 0)) * mix(1.15, .34, clamp(dz / FAR)); if (Math.abs(x) - s * 2 > view[0] || Math.abs(y) - s * 2 > view[1] || n >= 260) continue;
        let o = c.o; if (c.blinkT >= 0) { const b = c.blinkT; o *= b < .1 ? 1 - b / .1 : b < .17 ? 0 : ss(.17, .40, b); }
        IN.set([x, y, s, c.m, c.sp, c.gx, c.gy, clamp(mix(c.dil, .42 + .25 * c.seed, S.glow)), o, 1 - o, .12 + .08 * Math.sin(S.t + c.seed * 9), fog * (o < .02 && S.glow > .5 ? 0.6 : 1), (fly.x - x) / s * c.m, (fly.y - y) / s, clamp(1.0 + (c.z - S.cam.z - 4) * .10, .9, 2.2), c.seed], n++ * 16); }
      common(many, false); gl.uniform2fv(many.u.view, view); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(inst.v); gl.bindBuffer(gl.ARRAY_BUFFER, inst.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, IN, 0, n * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); S.shown = n;
    }
    const u = hero.u, eye = (vx, vy, px, py, gx, gy, dil, open, sq, lx, ly, wave, hollow, fade, mask, at) => {
      common(hero, true); gl.uniform2f(u.view, vx, vy); gl.uniform2fv(u.dom, dom); gl.uniform2f(u.pan, px, py); gl.uniform4f(u.gaze, gx, gy, clamp(dil, 0, 1.3), 0); gl.uniform4f(u.lid, open, open, sq, 0); gl.uniform3f(u.fly, lx, ly, fly.z);
      gl.uniform1i(u.spA, at === front ? S.sp : S.target.sp); gl.uniform1i(u.spB, S.next); gl.uniform1f(u.baseA, at * 2); gl.uniform1f(u.baseB, (1 - at) * 2); gl.uniform1f(u.wave, wave); gl.uniform1f(u.hue, S.hue); gl.uniform1f(u.open, hollow); gl.uniform1f(u.fade, fade); gl.uniform1f(u.mask, mask);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    };
    if (S.mode === 'hero') {
      const z = dive ? Math.exp(-3.6 * Math.pow(dive, 2.2)) : 1, k = S.panK, gz = dive ? 1 - ss(0, .5, dive) : 1;
      eye(view[0] * z, view[1] * z, k * (.018 * Math.sin(S.t * S.w[0]) + fly.x * -.014), k * (.014 * Math.sin(S.t * S.w[1] + 1) + fly.y * -.012), S.gx * gz, S.gy * gz, S.dil, S.open, S.sq, fly.x * z, fly.y * z, S.wave, dive ? ss(.10, .26, dive) : 0, 1, 9, front);
    } else {                                                     // the one we are going to: from here on with its whole skin
      const g = S.target, [x, y, r, dz] = place(g), at = slot[0] === g.sp ? 0 : slot[1] === g.sp ? 1 : -1; if (at >= 0 && r > .22 && dz > 0) eye(view[0] / r, view[1] / r, -x / r, -y / r, g.gx, g.gy, g.dil, g.o, 0, (fly.x - x) / r, (fly.y - y) / r, 0, 0, ss(.22, .42, r), mix(.86, 1.5, ss(.72, .97, r)), at);
    }
    gl.bindVertexArray(vao); gl.viewport(0, 0, rt[1].w, rt[1].h); gl.useProgram(bright.p); gl.bindFramebuffer(gl.FRAMEBUFFER, rt[1].f); bindTex(bright.u.src, rt[0].t, gl.TEXTURE_2D, 0); gl.uniform2f(bright.u.px, 1.4 / W, 1.4 / H); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(blur.p); for (let i = 0; i < 4; i++) { const s = rt[1 + i % 2], d = rt[2 - i % 2], w = i < 2 ? 1 : 2.6; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); bindTex(blur.u.src, s.t, gl.TEXTURE_2D, 0); gl.uniform2f(blur.u.px, i % 2 ? 0 : w / s.w, i % 2 ? w / s.h : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(post.p); bindTex(post.u.src, rt[0].t, gl.TEXTURE_2D, 0); bindTex(post.u.glow, rt[1].t, gl.TEXTURE_2D, 1); gl.uniform2fv(post.u.view, view); gl.uniform4f(post.u.fly, fly.x, fly.y, fly.lamp, .032); gl.uniform3fv(post.u.flyCol, FLY); gl.uniform1f(post.u.time, S.t % 100); gl.uniform1f(post.u.exposure, 1.0); gl.uniform1f(post.u.black, S.black); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ---------------------------------------------------------------- hands
  const at = e => { const r = canvas.getBoundingClientRect(); ptr.x = ((e.clientX - r.left) / r.width * 2 - 1) * view[0]; ptr.y = -((e.clientY - r.top) / r.height * 2 - 1) * view[1]; ptr.on = true; ptr.last = S.t; S.sinceTouch = 0; S.sleepy = 0; if (live) live.wake(); };
  canvas.addEventListener('pointermove', at);
  canvas.addEventListener('pointerdown', e => { at(e); ptr.down = true; ptr.t0 = S.t; canvas.setPointerCapture(e.pointerId); S.hueT = 1; if (S.mode === 'dark') ripple(ptr.x, ptr.y); });
  const up = () => { if (ptr.down && S.mode === 'hero' && S.dive === 0 && S.t - ptr.t0 < .65) { blink(); S.nextAuto = 4; } ptr.down = false; ptr.last = S.t; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { ptr.down = false; });
  addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (e.target.closest && e.target.closest('button')) return; if (!d && e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!ptr.on) { ptr.x = fly.x; ptr.y = fly.y; } ptr.on = true; ptr.last = S.t; S.sinceTouch = 0; S.sleepy = 0; live.wake();
    if (d) { ptr.x = clamp(ptr.x + d[0] * .14, -view[0], view[0]); ptr.y = clamp(ptr.y + d[1] * .14, -view[1], view[1]); } else if (S.mode === 'dark') ripple(ptr.x, ptr.y); else if (e.key === 'Enter' && ready.length === N) fall(); else blink(); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // ---------------------------------------------------------------- start
  try {
    const E = window.EYE; bake = window.Bake(gl); const P = bake.compile; vao = gl.createVertexArray(); const jobs = [[E.HERO_V, E.HERO_F], [E.HERO_V, E.POST], [E.HERO_V, E.BRIGHT], [E.HERO_V, E.BLUR]].map(a => P(...a)); bake.warm(S.sp); bake.warm(-1);
    [hero, post, bright, blur] = jobs.map(j => j.get());
    iris = { w: 2048, h: 256, t: bake.array(2048, 256, 2, true), s: bake.array(512, 64, N, true) }; env = { t: bake.array(512, 512, 2), s: bake.array(128, 128, N) }; smallA = bake.array(SMALL, SMALL, N * 2); smallB = bake.array(SMALL, SMALL, N * 2);
    inst = { v: gl.createVertexArray(), b: gl.createBuffer() }; gl.bindVertexArray(inst.v); gl.bindBuffer(gl.ARRAY_BUFFER, inst.b); gl.bufferData(gl.ARRAY_BUFFER, IN.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    if (Q.has('sp')) S.sp = +Q.get('sp');
    live = window.Live({ canvas, maxDpr: 2, maxPixels: 2.6e6, resize, busy: () => performance.now() - lastStep < 400, frame(dt) { if (work) step1(); if (work && S.blink) step1(); const more = tick(dt); draw(); return more; }, lost: still });
    // everything else is compiled by the browser beside the picture, one thing after another, and fetched when it is done
    let crowdJob = null, step = 0; const order = [1, 2, 3, 4, 5, 6, 0, 7];
    const load = () => {
      if (step < order.length) { const k = order[step]; bake.warm(k); if (bake.has(k)) { step++; if (k === 1) getReady(); } return setTimeout(load, 70); }
      if (!many) { crowdJob = crowdJob || P(E.MANY_V, E.MANY_F); if (crowdJob.done()) { many = crowdJob.get(); common(many, false); lastStep = performance.now(); gl.bindFramebuffer(gl.FRAMEBUFFER, rt[0].f); gl.enable(gl.BLEND); gl.bindVertexArray(inst.v); gl.uniform2f(many.u.view, 1, 1); gl.viewport(0, 0, 2, 2); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1); gl.disable(gl.BLEND); } return setTimeout(load, 70); }
      if (!S.blink && !document.hidden) { if (!smallNext()) return; } setTimeout(load, 90);
    }; if (!Q.has('hand')) setTimeout(load, 250);
    label(); live.wake(); requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('on')));
    window.Stare = { S, fly, ptr, live, blink, fall, ripple, tick, draw, CROWD, set diveLen(v) { DIVE = v; }, get crowd() { return crowd; }, prepare() { if (!many) many = P(E.MANY_V, E.MANY_F).get(); while (smallNext(true)); }, view: () => view };
  } catch (e) { console.error(e); still(); }
})();
