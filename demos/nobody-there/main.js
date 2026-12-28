/* main.js - the director: who stands under the silk, the finger, the wind, sleep. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), canvas = $('#stage'), hint = $('#hint'), who = $('#who'), Q = new URLSearchParams(location.search), hand = Q.has('hand');
  const calmer = matchMedia('(prefers-reduced-motion:reduce)'), { ease } = Rig, { sin, cos, min, max, abs, exp, hypot, PI } = Math, random = () => Math.random(), clamp = (v, a, b) => min(b, max(a, v));
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, powerPreference: 'high-performance' });
  const still = () => document.body.classList.add('still'); if (!gl) return still();
  const small = min(screen.width, screen.height) < 600 || matchMedia('(pointer:coarse)').matches, N = +Q.get('n') || (small ? 192 : 256), SUBS = +Q.get('subs') || (N > 200 ? 5 : 4);
  let silk; try { silk = Silk(gl, N, small ? 1024 : 2048, small ? 6 : 12); } catch (e) { console.error(e.message.slice(0, 1500)); return still(); }

  const C = { col: [.52, .006, .014], glow: [1.35, .12, .05], sheen: [1., .20, .17], rings: new Float32Array(48), t: 0, run: 0 };
  // who stands there, how closely the silk holds on, the wind, and how the sheet is turned when it comes down
  const CAST = [
    { k: 'elephant', name: 'An elephant', cling: 50, wind: [-2.2, 0, .5], yaw: .2, fric: .09, off: -.15, pan: .34 },
    { k: 'horse', name: 'A horse', cling: 60, wind: [-2.2, 0, .5], yaw: .12, fric: .09, off: -.62, pan: .42 },
    { k: 'dancer', name: 'A dancer', cling: 14, wind: [-.9, 0, -.3], yaw: .1, fric: .34, off: 0 },
    { k: 'hand', name: 'Somebody’s hand', cling: 50, wind: [-1, 0, -.8], yaw: .4, fric: .12, off: 0, rise: 1 },
    { k: 'horse', name: 'The horse again', cling: 58, wind: [-2.6, .3, .5], yaw: .08, fric: .12, off: -.35, pan: .85, run: 1 }];
  const S = { t: 0, who: clamp(+Q.get('sp') || 0, 0, 4), mode: 'fall', tm: 0, on: 0, look: 0, lookT: 0, idle: 0, there: 1, spin: 0, run: 0, runX: 0, rear: 0, rearT: 0, rise: 1, curl: 0, flinch: 0, slow: 1, gait: 0, played: 0, touched: 0 };
  const F = { t: 0, lift: 0, cling: 9, reach: .5, fric: .35, floor: .5, calm: 1, off: 0, legs: 0, belt: 0, flat: 0, wind: [0, 0, 0], ray: [0, 0, -1], gust: [0, 0, 0], grab: [0, 0, 0, 0], to: [0, 0, 0, 0], sheet: [3.02, .2, .96, 1], poke: [0, 0, 0, 0] };
  const NONE = { n: 0, A: new Float32Array(Rig.MAX * 4), B: new Float32Array(Rig.MAX * 4) }, RG = [], steps = [];
  let bw = 1, bh = 1, cw = 1, ch = 1; const snd = (...a) => window.Sound && Sound.play(...a);

  const ring = (x, z, a) => { RG.push([x, z, 0, a]); if (RG.length > 12) RG.shift(); };
  const POSE = {
    horse: () => ({ rear: S.rear, look: S.look, run: S.run, paw: 1 - S.look * .7 + S.flinch }),
    elephant: () => ({ look: S.look * .55, trunk: .85 + .15 * sin(S.t * .7) - .15 * S.look + S.flinch * .3, flap: 1 + S.flinch }),
    dancer: () => ({ spin: S.spin, arms: 1.1 + .1 * sin(S.t * .8), leg: .7 + .3 * sin(S.t * .9), bow: S.look * .2 }),
    hand: () => ({ curl: S.curl, wave: S.look, rise: S.rise }) };

  function enter(i) { const c = CAST[S.who = (i + CAST.length) % CAST.length]; Object.assign(S, { mode: 'fall', tm: 0, on: 0, look: 0, lookT: 0, flinch: 0, spin: 0, curl: 0, there: c.rise ? 0 : 1, rise: c.rise ? 0 : 1, rear: 0, rearT: 0, run: 0, runT: 0 }); if (c.run) steps.length = 0; }
  // the silk goes up; what stood there walks away, and only the water knows
  function lift(next = S.who + 1) {
    if (S.mode === 'lift') return; S.next = next % CAST.length; S.mode = 'lift'; S.tm = 0; S.there = 0; S.lookT = 0; { const n = CAST[S.next]; F.sheet[1] = n.yaw; F.off = n.off; } F.sheet[3] = random() < .5 ? 1 : -1; S.runT = 0; S.run *= .3; snd('lift', .9);
    ring(-.45, .1, 1); ring(.3, 0, .8); const d = random() < .5 ? -1 : 1; for (let i = 0; i < 7; i++) steps.push([.25 + i * .27, d * (.5 + i * .5), .5 + (i & 1) * .28 + i * .06, .8]);
  }
  function begin(i, h = 3.5) { F.lift = 0; steps.length = RG.length = 0; enter(i); silk.reset(h, CAST[S.who].yaw, CAST[S.who].off); }

  function tick(dt) {
    const quiet = calmer.matches; S.idle += dt; const asleep = S.idle > (quiet ? 7 : 95) && S.mode === 'on'; S.slow += ((asleep ? 0 : 1) - S.slow) * (1 - exp(-dt * (asleep ? 1.1 : 6))); const d = dt * (.15 + .85 * S.slow) * (quiet ? .8 : 1);
    S.t += d * S.slow; S.tm += dt; const c = CAST[S.who];
    if (S.mode === 'lift') { F.lift = min(2.6, S.tm * 2.5); if (S.tm > 1.08) enter(S.next); }
    else {
      F.lift = max(0, min(F.lift, 1) - dt * 9); if (S.mode === 'fall' && S.tm > (c.rise ? 3.6 : 1.5)) { S.mode = 'on'; S.on = 0; }
      if (c.rise && S.tm > 1.75 && !S.there) { S.there = 1; ring(0, .2, 1.2); snd('step', .8, { rate: .7 }); } if (S.there && c.rise) S.rise = ease((S.tm - 1.75) / 1.5);
      if (!c.rise && S.tm > .55 && S.tm - dt <= .55) snd('land', .7);
    }
    if (S.mode === 'on') {
      S.on += dt; if (!hand) { if (S.on > 3.2 && !c.run) S.lookT = 1; if (S.on > 13 && !G && !quiet && S.idle > 9 && S.idle < 85) lift(); }
      if (c.k === 'horse' && !c.run && !hand) S.rearT = S.on > 4.6 && S.on < 7.6 || S.flinch > .25 ? 1 : 0;
      if (c.run && !hand) S.runT = S.on > 1 ? 1 : 0;
      if (c.k === 'hand' && !hand) { const t = S.on; S.curl = ease((t - 6.5) / .8) * (1 - ease((t - 9.5) / .8)); }
    }
    S.px = (S.px || 0) + ((S.mode === 'lift' ? CAST[S.next].pan || 0 : c.pan || 0) - (S.px || 0)) * (1 - exp(-dt * 2.4)); S.look += (S.lookT - S.look) * (1 - exp(-d * 2.6)); S.flinch *= exp(-dt * 1.8); S.runX += S.run * d * 7;
    S.run += (S.runT - S.run) * (1 - exp(-d * 1.8)); S.rear += (S.rearT - S.rear) * (1 - exp(-d * 3.4));
    if (c.k === 'dancer') S.spin = .75 * sin(max(0, S.t - (S.t0 ?? (S.t0 = S.t)) - 1.3) * 1.5) * (1 - S.look * .8); else S.t0 = undefined;
    if (S.run > .3 && S.there) { const g = S.t * 2.1; for (const o of [0, .11, .42, .52]) if (Math.floor(g + o) !== Math.floor(S.gait + o)) { const f = o > .3 ? .55 : -.75; ring(f + random() * .2, .12 * (o % .2 > .1 ? 1 : -1), .75); if (S.tm > .5) snd('hoof', .55, { pan: f * .4 }); } S.gait = g; }
    const w = c.wind, br = .75 + .25 * sin(S.t * .9) + .15 * sin(S.t * 2.3); F.wind = S.there ? [w[0] * br * (S.mode === 'fall' ? .3 + .7 * ease((S.tm - .7) / .8) : 1) * (.2 + .8 * S.slow) - S.run * 2.6, w[1] + S.run * .7, w[2]] : c.rise ? [0, 0, 0] : [0, .5, 0];
    F.calm = .25 + .75 * S.slow; F.cling = S.there ? c.cling * ease((S.tm - (c.rise ? 1.9 : .3) + (S.mode === 'on' ? 9 : 0)) / .6) : 0; F.fric = c.fric + .15 * S.run; F.legs = S.run * .7; F.belt = S.run * 5; F.flat = c.rise && S.mode === 'fall' && S.tm < 1.6 ? .06 * (1 - ease(S.tm - .6)) : 0; F.t = S.t;
    for (let i = steps.length; i--;) { const s = steps[i]; if ((s[0] -= dt) <= 0) { ring(s[1], s[2], s[3]); snd('step', .35, { pan: clamp(s[1] / 3, -1, 1) }); steps.splice(i, 1); } }
    for (const r of RG) { r[2] += dt; r[0] -= S.run * d * 7; } while (RG.length && RG[0][2] > 4) RG.shift(); C.rings.fill(0); RG.forEach((r, i) => C.rings.set(r, i * 4)); C.t = S.t; C.run = S.runX;
    for (let i = 0; i < 3; i++) F.gust[i] *= exp(-dt * 5);
    F.poke[3] *= exp(-dt * 9); if (F.poke[3] < .02) F.poke[3] = 0;
    silk.step(d, S.there ? Rig.pose(c.k, S.t, POSE[c.k]()) : NONE, S.there ? S.who : -1, F, SUBS);
    return S.slow > .03 || !asleep || RG.length > 0;
  }
  function camera() {
    const a = bw / bh, k = clamp((1 - a) / .55, 0, 1), m = silk.cam, x = (S.px || 0) * clamp((1.6 - a) / .5, 0, 1); m.fov = .50 + .12 * k;            // narrow screens: stand further back, and go along with whoever is there
    m.eye = [(S.cam ?? .25 * sin(S.t * .23)) + x, .92, a > 1.6 ? 7.4 : 7.4 + 1.0 * clamp((1.6 - a) / .6, 0, 1) + 3.1 * k + 9 * max(0, .52 - a)]; m.to = [x, 1.42 - .14 * k, 0];
  }
  function draw() { camera(); silk.draw(bw, bh, C); }

  // ---- finger, mouse, keys ----
  let G = null, lx = 0, ly = 0, lt = 0; const nd = e => [e.clientX / cw * 2 - 1, 1 - e.clientY / ch * 2];
  const wake = () => { S.idle = 0; live.wake(); };
  function say() { if (!S.touched) { S.touched = 1; hint.classList.add('gone'); } }
  function blow(x, y, vx, vy) { silk.view(bw, bh); F.ray = silk.ray(x, y); const k = 1.6 * bw / bh; F.gust = [clamp(F.gust[0] * .6 + vx * k, -16, 16), clamp(F.gust[1] * .6 + vy * 1.6, -9, 12), clamp(-hypot(vx, vy) * .8, -7, 0)]; }
  function down(x, y) { camera(); silk.view(bw, bh); const h = S.mode === 'lift' ? null : silk.pick(x, y); G = { x, y, x0: x, y0: y, t: performance.now(), h, go: 0 }; if (h) { const e = silk.cam.eye, r = silk.ray(x, y); G.d = (h.x - e[0]) * r[0] + (h.y - e[1]) * r[1] + (h.z - e[2]) * r[2]; F.grab = [h.u, h.v, .045, 1]; F.to = [h.x, h.y, h.z, 0]; } }
  function drag(x, y) { if (!G) return; G.x = x; G.y = y; const m = hypot((x - G.x0) * bw / bh, y - G.y0); G.go = max(G.go, m); if (G.h && m > .02) { const e = silk.cam.eye, r = silk.ray(x, y), d = max(3, G.d - min(.7, m * .6)); F.to = [e[0] + r[0] * d, max(.04, e[1] + r[1] * d), e[2] + r[2] * d, 1]; if (!G.r) { G.r = 1; snd('rustle', .6); } } }
  function up() {
    if (!G) return; const g = G; G = null; F.grab = [0, 0, 0, 0]; F.to = [0, 0, 0, 0]; const quick = performance.now() - g.t < 400;
    if (g.h && g.go > .42) { say(); lift(); } else if (g.go < .05 && quick) { say(); if (g.h) { S.flinch = 1; S.lookT = S.lookT ? 0 : 1; F.poke = [g.h.x, g.h.y, g.h.z + .1, 9]; snd('rustle', .7); S.on = min(S.on, 3); } else lift(); }
  }
  canvas.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); canvas.focus({ preventScroll: true }); try { canvas.setPointerCapture(e.pointerId); } catch (_) { } down(...nd(e)); lx = G.x; ly = G.y; lt = e.timeStamp; wake(); });
  canvas.addEventListener('pointermove', e => { const [x, y] = nd(e), dt = clamp((e.timeStamp - lt) / 1000, .004, .2); if (G) drag(x, y); if (!G || !G.h) { blow(x, y, (x - lx) / dt, (y - ly) / dt); if (hypot(x - lx, y - ly) / dt > 3 && random() < .08) snd('rustle', .3); } lx = x; ly = y; lt = e.timeStamp; wake(); });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { up(); wake(); });
  addEventListener('keydown', e => { if (e.target !== canvas && e.target !== document.body) return; const a = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (a) { blow(-a[0] * .1, .15, a[0] * 5, a[1] * 6); e.preventDefault(); } else if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) { say(); lift(); } e.preventDefault(); } else return; wake(); });

  let told = -1;
  function words() { const w = S.mode === 'lift' || !S.there ? -1 : S.mode === 'on' ? S.who : told; if (w !== told) { told = w; who.textContent = w < 0 ? 'Nobody' : CAST[w].name; } }
  if (!hand) begin(S.who, 3.1);
  const live = Live({ canvas, maxDpr: 2, maxPixels: window.FILM || (small ? 1.2e6 : 2.1e6), busy: () => S.tm < .3, resize(w, h) { cw = w; ch = h; bw = canvas.width; bh = canvas.height; }, frame(dt) { const go = tick(dt); draw(); words(); document.body.classList.add('on'); return go; }, lost: still });
  window.Nobody = { S, F, C, silk, live, tick, draw, lift, ring, CAST, begin, enter, down, drag, up, blow, steps };
  camera(); silk.view(bw, bh); silk.pick(0, 0);                     // prepared now, so that the first touch does not have to wait
  if (hand) { live.hold(true); begin(S.who); } else live.wake();
})();
