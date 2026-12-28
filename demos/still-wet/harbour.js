/* Still Wet - a harbour in wet paint. Dip a finger in the sun, carry the gold into the town.
   T is the hour, 0 last sun .. 1 night. It follows how much of the town you have lit. */
(() => {
  'use strict';
  const canvas = document.getElementById('stage'), hint = document.getElementById('hint'), $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let P = null; try { P = Painter(canvas); } catch (e) { console.error(e); }
  if (!P) { canvas.hidden = true; hint.hidden = true; document.body.classList.add('still'); $('sound').hidden = true; return; }
  const { sin, cos, PI, abs, min, max, hypot, floor, exp, random } = Math, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], now = () => performance.now();
  let V = null, town = null, cssW = 1, cssH = 1, dpr = 1; const things = Town.Shapes(16000);
  const sm = { T: 0, goal: 0, t: 12, intro: 0, gold: 0, taken: 0, lit: 0, last: -1e9, touched: false, stars: [], dawn: 0, called: false, home: 0, beam: 0, wait: 0, spread: 3, moon: 0, together: 0, joy: 0 }, music = Music(SCORE), sound = Sound(music);
  const s = { moon: [0, 0, 0], X: [1, 1, 1, 1], sun: [0, 0, 0, 0], T: 0, E: 0, stars: new Float32Array(28 * 4), nq: 0, quay: [0, 0, 0, 0], beam: [0, 0], front: [0, 0, 0], side: [0, 0, 0], haze: [0, 0, 0], now: 1, SC: 1, eye: .055, light: [-.50, .62, .60], dpr: 1 };

  function layout(w, h) {
    cssW = w; cssH = h; const a = w / h, tall = a < .85, was = V && V.tall === tall && abs(V.a - a) < .02; const vh = tall ? 1950 : 1440, vw = vh * max(a, .42), hor = tall ? 900 : 790, quay = hor + (tall ? 128 : 138), end = vw * (tall ? .72 : a < 1.2 ? .66 : .705);
    V = { a, tall, vw, vh, hor, quay, end, sunx: vw * (tall ? .855 : .80), k: tall ? 1.05 : 1 }; s.X = [vw, vh, hor, V.k]; s.quay = [quay, end, end - 26, quay - 190]; s.SC = Math.sqrt(vw * vh) * (tall ? 1.12 : .98);
    if (was) return; const old = town; town = Town.build(V); if (old) old.houses.forEach((q, i) => { if (town.houses[i]) { town.houses[i].lit = q.lit; town.houses[i].goal = q.goal; } }); else { const H = town.houses; for (const i of [3, 8, 14, 19, 25, 30, 34, 38, 43, 47]) if (H[i] && !H[i].tower) H[i].goal = H[i].lit = 1; }
    boxes(); sm.dirty = true; sm.first = town.houses.filter(q => q.goal).length;
    boats[0].x = vw * (tall ? .40 : .31); boats[0].y = tall ? 1440 : 1195; boats[0].s = tall ? 1.32 : 1.5; boats[1].x = vw * (tall ? .24 : .545); boats[1].y = tall ? 1190 : 1010; boats[1].s = tall ? .66 : .62; boats.forEach(b => { b.hx = b.x; b.hy = b.y; }); red.far = [vw * (tall ? .90 : .905), hor + (tall ? 40 : 62)]; red.dock = [end + (tall ? 172 : 318), quay + (tall ? 96 : 74)]; const p = red.p; red.x = mix(red.far[0], red.dock[0], p); red.y = mix(red.far[1], red.dock[1], p);
  }
  // the parts of the picture that deserve the small brush: each boat, and the jetty
  function boxes() { const b = [boats[0], red, boats[0], boats[1], null].map(o => { const J = town.J; let x, y, w, h; if (!o) { x = (J.x0 + J.x1) / 2; y = J.y - 40; w = 150; h = 90; } else { const z = o === red ? (V.tall ? .30 : .36) + 1.45 * (red.y - V.hor) / (V.vh - V.hor) : o.s; x = o.x; y = o.y - 110 * z; w = 190 * z; h = 170 * z; } return [(x - w) / V.vw, 1 - (y + h) / V.vh, (x + w) / V.vw, 1 - (y - h) / V.vh].map(v => cl(v)); }); return b; }
  const boats = [{ x: 0, y: 0, s: 1, c: [52, 150, 170], flip: 1, lamp: 1, who: true, vx: 0, vy: 0, a: 0, va: 0 }, { x: 0, y: 0, s: 1, c: [92, 172, 176], flip: -1, lamp: 0, who: false, vx: 0, vy: 0, a: 0, va: 0 }], red = { x: 0, y: 0, p: 0, far: [0, 0], dock: [0, 0], c: [206, 66, 50], lamp: .9 };

  /* ---- the town's lights ---- */
  function light(h, how) { if (h.goal) return false; h.goal = 1; h.from = how; h.pulse = 1; sound.note(h, V, .9); if (h.tower) { sound.bell(); gulls.forEach(g => { g.up = 1; }); } return true; }
  function paintTown() {
    const S = town.S; S.n = town.base; for (const h of town.houses) for (const w of h.wins) { const on = w.on ? cl(h.lit * 1.8 - w.d) : 0, c = mix3(w.b, w.c, on), lit = on > .35, hot = on * (1 + .25 * h.pulse), o = { s: lit ? 2 : 0, a: PI / 2, d: 1, g: cl(hot * .72) }; const q = lit ? c : w.b.map(v => v * 1.6); if (w.arch) S.poly([w.x, w.y + w.h, w.x + w.w, w.y + w.h, w.x + w.w, w.y, w.x + w.w * .5, w.y - w.arch, w.x, w.y], q, o); else { S.poly([w.x, w.y, w.x + w.w, w.y, w.x + w.w, w.y + w.h, w.x, w.y + w.h], q, o); if (w.w > 11) S.line(w.x + w.w / 2, w.y, w.x + w.w / 2, w.y + w.h, 2, h.wins[0].b, { d: 1 }); } }
    const L = ss(.22, .42, sm.T); for (const [x, y] of town.lamps) S.disc(x, y, 6.5, L > .3 ? [255, 236, 178] : [170, 160, 150], { s: L > .3 ? 2 : .5, d: 1, g: L * .95 }, 10); const l = town.lh, on = l.lit; S.poly([l.x - 15, l.y - 8, l.x + 15, l.y - 8, l.x + 15, l.y + 20, l.x - 15, l.y + 20], on > .3 ? [255, 236, 170] : [120, 126, 140], { s: on > .3 ? 2 : 0, d: 1, g: on });
    P.setTown(S.buf, S.n);
  }

  /* ---- things that move ---- */
  const gulls = Array.from({ length: 7 }, (_, i) => ({ i, p: i * 1.9, r: .6 + (i * .37) % 1, up: 0 }));
  function drawThings() {
    const S = things, t = sm.t, T = sm.T; S.reset(); const night = ss(.2, .6, T);
    // whoever is waiting, at the very end of the jetty
    { const J = town.J, k = V.tall ? 1.75 : 1.95, y = J.y - 5, near = ss(.985, 1, red.p), hug = ss(0, 1, sm.together), x = J.x1 - 26 + hug * 4, sw = sin(t * .9) * 1.6, on = sm.wait, wind = 3 + 2 * sin(t * 1.3), fig = (X, L, c, o) => S.poly(L.map((v, i) => i % 2 ? y + v * k : X + v * k), c, { a: PI / 2, d: 1, ...o });
      fig(x, [-11, 0, 9, 0, 4 + sw * .3, -26, -4 + sw * .3, -26], [128, 58, 86]); fig(x, [-11, 0, -17 - wind, -3, -4, -20], [128, 58, 86]); fig(x, [3, 0, 9, 0, 4 + sw * .3, -26, 1, -26], [236, 150, 150], { s: 1 }); fig(x, [-5 + sw * .3, -25, 5 + sw * .3, -25, 4 + sw * .4, -37, -4 + sw * .4, -37], [150, 74, 98]); S.disc(x + sw * .5 * k, y - 42 * k, 5.8 * k, [222, 182, 158], { s: .85, d: 1 }, 10); fig(x, [-6 + sw * .5, -40, -5 + sw * .5, -48, 3 + sw * .5, -49, 1 + sw * .5, -43, -8 - wind * .7, -36], [70, 48, 60]);
      const ax = 15 - hug * 9, ay = -27 - 17 * on * (1 - hug * .3); S.line(x + 3 * k, y - 33 * k, x + ax * k, y + ay * k, 3.6 * k, [222, 182, 158], { s: .85 }); const pulse = on > .3 ? on : ss(.3, .6, T) * (.10 + .10 * sin(t * 2.4)); fig(x, [ax - 4, ay, ax + 4, ay, ax + 5, ay + 12, ax - 5, ay + 12], on > .3 ? [255, 228, 150] : [150 + pulse * 500, 118 + pulse * 300, 96], { s: on > .3 ? 2 : .7, g: max(on * .95, pulse) });
      if (sm.together > .01) { const X = x + (46 - 32 * hug) * k * .8, st = sin(t * 7) * 3 * (1 - hug); fig(X, [-8 + st, 0, 8 - st, 0, 7, -31, -7, -31], [112, 104, 142]); fig(X, [2, 0, 8 - st, 0, 7, -31, 1, -31], [226, 196, 178], { s: 1 }); S.disc(X - 1, y - 38 * k, 6.2 * k, [222, 182, 158], { s: .8, d: 1 }, 10); fig(X, [-8, -40, 6, -40, 4, -48, -6, -48], [226, 62, 46], { s: .9 }); if (hug > .7) S.line(X - 4 * k, y - 27 * k, x - 3 * k, y - 24 * k, 4 * k, [112, 104, 142], { s: .5 }); } }
    const swell = (x, y) => sin(t * 1.1 + x * .006) * .6 + sin(t * .7 + y * .01) * .5;
    { const k = (red.y - V.hor) / (V.vh - V.hor), z = (V.tall ? .30 : .36) + 1.45 * k; Town.boat(S, red.x, red.y + swell(red.x, 1) * 2, z, red.c, red.p > .02 ? -1 : 1, red.lamp, t + 3, sm.together < .02, night, swell(red.x, 3) * .012); }
    for (const b of [boats[1], boats[0]]) Town.boat(S, b.x, b.y + swell(b.x, b.y) * 4 * b.s, b.s, b.c, b.flip, b.lamp * ss(0, .1, .1 + T), t, b.who, night, b.a + swell(b.x + 40, b.y) * .014);
    for (const g of gulls) { const a = t * .16 * g.r + g.p, x = V.vw * (.52 + .40 * cos(a)), y = V.hor * (.56 + .16 * sin(a * 1.7) - .2 * g.up) + g.i * 9, z = 13 + 6 * g.r, f = sin(t * (3 + 4 * g.up) + g.p * 3) * .7, c = mix3([255, 236, 214], [120, 140, 180], night), o = { s: 2, d: 1 }; if (T > .72) continue; S.poly([x, y, x - z * 1.2, y - z * .6 * f - 2, x - z * .5, y - z * .5 * f + 3], c, o); S.poly([x, y, x + z * 1.2, y - z * .6 * f - 2, x + z * .5, y - z * .5 * f + 3], c, o); S.poly([x - 4, y + 1, x + 6, y - 1, x + 2, y + 4], c, o); }
    P.setThings(S.buf, S.n);
  }

  /* ---- time ---- */
  function step(dt) {
    sm.t += dt; sm.intro += dt; const H = town.houses, t = sm.t; let lit = 0, busy = false;
    for (const h of H) { if (h.goal) lit++; const q = h.goal; if (abs(h.lit - q) > .003) { h.lit = q > h.lit ? min(1, h.lit + dt * .9) : max(0, h.lit - dt * .8); busy = true; } if (h.pulse > .01) { h.pulse *= exp(-dt * 3); busy = true; } }
    sm.lit = lit; const f = cl((lit - sm.first) / (H.length * .86 - sm.first)); if (!sm.dawn) sm.goal = max(sm.goal, min(1, Math.pow(f, .82) + sm.taken * .02)); sm.T = mix(sm.T, sm.goal, 1 - exp(-dt * (sm.dawn ? .38 : .8)));
    // lit windows wake their neighbours, faster as it gets darker
    if (lit > sm.first && !sm.dawn && (sm.spread -= dt) < 0) { sm.spread = mix(3.4, .5, f); const L = H.filter(h => h.goal && h.lit > .9), a = L[floor(random() * L.length)]; if (a) { let b = null, d = 1e9; for (const h of H) if (!h.goal) { const q = hypot(h.x - a.x, h.y - a.y) * (.6 + random()); if (q < d) { d = q; b = h; } } if (b) light(b, 1); } }
    if (sm.dawn) { sm.dawn -= dt / 9; sm.goal = 0; for (const h of H) if (h.goal && random() < dt * .7) h.goal = 0; sm.stars.forEach(q => q[3] = max(0, q[3] - dt * .3)); if (sm.T < .06) { sm.dawn = 0; sm.goal = 0; sm.taken = 0; sm.stars = []; sm.called = false; town.lh.goal = 0; sm.wait = 0; sm.waiting = false; sm.together = 0; const q = H.filter(h => h.goal); q.slice(9).forEach(h => h.goal = 0); sm.first = min(9, q.length); } }
    if (sm.T > .93 && !sm.waiting && !sm.dawn && (sm.alone = (sm.alone || 0) + dt) > 22) { sm.alone = 0; meet(); }   // nobody waits for ever
    const l = town.lh; if (abs(l.lit - l.goal) > .003) { l.lit += (l.goal - l.lit) * min(1, dt * 1.6); busy = true; } sm.beam += dt * .62; sm.wait = mix(sm.wait, sm.waiting ? 1 : 0, min(1, dt * 2)); if (busy || abs(sm.T - (sm.pT || 0)) > .01 || sm.dirty) { sm.pT = sm.T; sm.dirty = false; paintTown(); }
    // the red boat turns for home once it can see a light to steer by
    const want = sm.called ? 1 : 0; if (red.p !== want) { red.p = cl(red.p + (want ? dt / 15 : -dt / 10)); const e = ss(0, 1, red.p); red.x = mix(red.far[0], red.dock[0], e) + sin(e * PI) * V.vw * .03; red.y = mix(red.far[1], red.dock[1], e) + sin(e * PI) * 26; if (red.p >= 1) sound.horn(); }
    // he steps ashore. Then the whole sky answers
    if (red.p >= 1 && sm.together < 1) { const was = sm.together; sm.together = min(1, was + dt / 3.4); if (sm.together >= 1) { sm.joy = 1; sound.joy(); } } if (red.p < 1) sm.together = max(0, sm.together - dt); if (sm.joy > 0 && sm.joy < 2) sm.joy = min(2, sm.joy + dt * .25); if (sm.dawn) sm.joy = 0;
    for (const b of boats) { if (b.held) { b.vx += ((b.held.x - b.ox - b.x) * 60 - b.vx * 9) * dt; b.vy += ((b.held.y - b.oy - b.y) * 60 - b.vy * 9) * dt; } else { b.vx += ((b.hx + sin(t * .13 + b.hy) * 24 - b.x) * .25 - b.vx * .9) * dt; b.vy += ((b.hy - b.y) * .5 - b.vy * 1.1) * dt; } b.x = cl(b.x + b.vx * dt, 60, V.vw - 60); b.y = cl(b.y + b.vy * dt, V.quay + 60 * b.s + 20, V.vh - 40); b.va += ((-b.vx * .0006 - b.a) * 20 - b.va * 3) * dt; b.a += b.va * dt; }
    for (const g of gulls) g.up = max(0, g.up - dt * .2);
    sm.moon = ss(.62, .92, sm.T); sound.set(sm, town, V);
  }
  const moonAt = () => [V.vw * (V.tall ? .60 : .52), V.hor * (V.tall ? .17 : .20)], NAT = [[.12, .10, 9], [.31, .24, 7], [.80, .12, 10], [.92, .33, 8], [.70, .42, 7], [.45, .40, 6], [.20, .36, 6]];
  function state() {
    const T = sm.T, sunk = ss(.02, .62, T), y = V.hor - 104 + 190 * sunk; s.sun = [V.sunx, y, (V.tall ? 58 : 62) * (1 - min(.35, sm.taken * .03)), 1 - ss(.40, .66, T)]; sm.sun = s.sun; s.T = T; s.E = sm.t; let n = 0; const J = ss(1, 2, sm.joy), put = (x, y, r, a) => { if (a > .01 && n < 28) s.stars.set([x, y, r, a], 4 * n++); };
    const m = moonAt(); if (sm.moon > .01) put(m[0], m[1], V.tall ? 44 : 48, sm.moon); NAT.forEach(([x, y, r], i) => put(x * V.vw, y * V.hor, r * 1.5 * (1 + J * (.9 + .25 * sin(sm.t * 1.7 + i))), max(J * ss(.1, .4, T), ss(.5 + i * .05, .7 + i * .05, T) * .9))); if (J > .01) for (let i = 0; i < 7; i++) put(V.vw * (.05 + .148 * i + .03 * sin(i * 5)), V.hor * (.27 + .20 * sin(i * 2.3 + 1)), 11 + 5 * sin(i * 3), J * ss(.1, .4, T)); for (const q of sm.stars) { q[4] = min(1, q[4] + .02); put(q[0], q[1], q[2], q[3] * q[4] * ss(.12, .4, T)); } s.nq = n;
    const g = ss(0, .5, T), v = ss(.45, .95, T); s.front = mix3(mix3([.36, .39, .54], [.24, .24, .40], g), [.13, .18, .33], v); s.moon = [m[0], m[1], sm.moon]; s.side = mix3(mix3([1.06, .68, .46], [.66, .33, .32], g), [.27, .36, .58], v); s.haze = mix3(mix3([.47, .41, .48], [.28, .22, .38], g), [.07, .12, .26], v); s.beam = [sm.beam, town.lh.lit * (.35 + .65 * ss(.15, .5, T))]; s.now = 1 + floor(sm.t * 4) % 254; s.dpr = dpr; sm.held = mix(sm.held || 0, F.id !== null ? sm.gold : 0, .2); s.finger = [F.x / V.vw, 1 - F.y / V.vh, sm.held];
  }

  /* ---- the finger ---- */
  let live = null; const F = { id: null, x: 0, y: 0, q: [], r: 40, seed: .3, moved: 0 }, wake = () => { sm.last = now(); live && live.wake(); }, GOLD = [1, .80, .40];
  const world = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * V.vw, (e.clientY - r.top) / r.height * V.vh]; }, first = () => { if (!sm.touched) sm.touched = true; };
  const inSky = (x, y) => y < V.hor - 20 && (x > V.end - 10 || y < town.hill(x) - 40);
  function source(x, y) { // is there light here to take?
    const S = sm.sun; if (S[3] > .1 && hypot(x - S[0], y - S[1]) < S[2] + F.r * .8) return 'sun'; if (S[3] > .1 && abs(x - S[0]) < 60 && y > V.hor && y < V.hor + 230) return 'sun'; const m = moonAt(); if (sm.moon > .5 && hypot(x - m[0], y - m[1]) < 70) return 'moon'; for (const q of sm.stars) if (sm.T > .3 && hypot(x - q[0], y - q[1]) < q[2] + 16) return 'star'; if (town.lh.lit > .5 && hypot(x - town.lh.x, y - town.lh.y) < 46) return 'lamp'; for (const h of town.houses) if (h.lit > .8 && abs(x - h.x) < h.w * .5 && abs(y - h.y) < h.h * .5) return 'house'; return ''; }
  function touch(x, y, d) {
    const src = source(x, y); if (src) { if (sm.gold < .6) { sound.dip(); if (src === 'sun') sm.taken = min(10, sm.taken + 1); } sm.gold = 1; sm.from = src; } else sm.gold *= exp(-d / (V.tall ? 1300 : 1700)); if (sm.gold < .12) return; const r = F.r * 1.05; let hit = 0;
    for (const h of town.houses) if (!h.goal && abs(x - h.x) < h.w * .5 + r * .7 && abs(y - h.y) < h.h * .5 + r * .5 && hit < 3 && light(h, 0)) hit++; const l = town.lh; if (!l.goal && abs(x - l.x) < 40 + r * .4 && y > l.y - 50 && y < V.quay) { l.goal = 1; sound.bell(); }
    if (!sm.waiting && hypot(x - town.J.x1 + 20, y - town.J.y + 50) < 52 + r * .4) meet();
    if (sm.lit > sm.first + 1) said(); if ((sm.from === 'moon' || sm.from === 'star') && sm.T > .8 && hypot(x - V.sunx, y - V.hor) < 90) { sm.dawn = 1; sm.gold = 0; sound.dawn(); }
  }
  // she has been standing there with a dark lamp the whole time
  function meet() { sm.waiting = true; sm.called = true; sound.note({ x: V.end, y: V.hor * .5 }, V, 1); setTimeout(() => sound.horn(), 900); }
  const said = () => hint.classList.add('gone');
  canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return;
    if (F.id !== null) return; const [x, y] = world(e); F.id = e.pointerId; try { canvas.setPointerCapture(F.id); } catch (_) { } F.x = x; F.y = y; F.moved = 0; F.seed = random(); F.r = (e.pointerType === 'mouse' ? 19 : 22) * V.vw / cssW * (cssW > 900 ? 1.25 : 1); sm.gold = 0; if (e.pointerType === 'mouse') first(); F.boat = null;
    for (const b of boats) if (abs(x - b.x) < 150 * b.s && y > b.y - 130 * b.s && y < b.y + 24) { F.boat = b; b.held = { x, y }; b.ox = x - b.x; b.oy = y - b.y; } touch(x, y, 0); if (!F.boat) F.q.push([x, y, x + .01, y]); wake();
  });
  canvas.addEventListener('pointermove', e => { if (e.pointerId !== F.id) return; const L = e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]; for (const q of L) { const [x, y] = world(q), d = hypot(x - F.x, y - F.y); if (d < 2) continue; F.moved += d; if (F.boat) F.boat.held = { x, y }; else F.q.push([F.x, F.y, x, y]); touch(x, y, d); F.x = x; F.y = y; sound.smear(d); } wake(); });
  const up = e => { if (e.pointerId !== F.id) return; F.id = null; if (e.type === 'pointerup') first(); if (F.boat) { F.boat.held = null; F.boat = null; } else if (sm.gold > .15 && inSky(F.x, F.y) && sm.from !== 'sunny' && (F.moved > 60 || sm.T > .3) && hypot(F.x - V.sunx, F.y - sm.sun[1]) > 200) star(F.x, F.y); else if (F.moved < 12 && sm.T > .3 && inSky(F.x, F.y)) star(F.x, F.y); sm.gold = 0; wake(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  function star(x, y) { if (sm.stars.length > 17) sm.stars.shift(); sm.stars.push([x, y, 13 + random() * 13, 1, 0]); if (sm.T < .34) sm.goal = max(sm.goal, .34); sound.star(x / V.vw, 1 - y / V.hor); }
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || /^(A|BUTTON)$/.test(e.target.tagName) && /^(Enter| )$/.test(e.key)) return; const k = e.key.toLowerCase(); let ok = true; if (k === 'arrowright' || k === 'arrowdown') { const h = town.houses.filter(q => !q.goal).sort((a, b) => a.x - b.x)[0]; if (h) light(h, 0); else if (!town.lh.goal) { town.lh.goal = 1; sound.bell(); } else if (!sm.waiting) meet(); said(); } else if (k === 'arrowleft' || k === 'arrowup') { if (sm.T > .2) { sm.dawn = 1; sound.dawn(); } } else if (k === ' ' || k === 'enter') { if (sm.T > .25) star(V.vw * (.1 + .8 * random()), V.hor * (.08 + .4 * random())); else light(town.houses[floor(random() * town.houses.length)], 0); } else if (k === 'b') { if (!sm.waiting) meet(); } else if (k === 'm') $('sound').click(); else ok = false; if (ok) { e.preventDefault(); first(); wake(); } });
  music.button($('sound')); $('sound').addEventListener('click', () => wake());
  addEventListener('deviceorientation', e => { if (e.gamma === null || e.beta === null) return; s.light = [cl(-.50 + e.gamma * .012, -.9, .5), cl(.62 - (e.beta - 45) * .008, .1, .95), .60]; });

  /* ---- each frame ---- */
  let odd = 0;
  function paint(dt) {
    state(); if (!(odd++ & 1) || sm.intro < 1) { drawThings(); P.look(s); } if (odd === 1) P.smear(s, 1, 1, 2, 1, 1, [0, 0, 0, 0], 0);   // wakes the finger's shader before a finger needs it
    // opening: the picture is painted in front of you, big brush first
    const i = sm.intro; if (i < 3.6) { const k = i / 3.6, c = min(4, k * 5.6); P.brush(s, 2600, max(0, c - 1.3), c, k < .8); if (k > .3) P.brush(s, 5000, 1, 4, false); } else P.brush(s, F.id !== null ? 5000 : 6400, .6, 4, false);
    if (i > 1.6) { const q = boxes(); P.brush(s, 1500, 3, 5, false, q[odd % q.length]); }          // extra care where people are
    let n = 0; while (F.q.length && n < 26) { const [a, b, c, d] = F.q.shift(), l = hypot(c - a, d - b), m = max(1, Math.ceil(l / (F.r * .55))); for (let j = 0; j < m; j++, n++) P.smear(s, mix(a, c, j / m), mix(b, d, j / m), mix(a, c, (j + 1) / m), mix(b, d, (j + 1) / m), F.r, [...GOLD, sm.gold > .1 ? .16 + .80 * sm.gold ** 1.6 : 0], F.seed); }
    P.hang(s);
  }
  live = Live({
    canvas, maxDpr: 2, maxPixels: 1.7e6,
    resize(w, h, d) { dpr = d; layout(w, h); P.size(canvas.width, canvas.height); if (still) { sm.intro = 4; sm.t = 20; finish(); } else if (sm.intro > 4) sm.intro = 2; },
    pace() { return F.id === null && sm.intro > 4 && now() - sm.last > 5000 ? 50 : 0; },
    frame(dt) { if (still) { const go = now() - sm.last < 1500 || abs(sm.T - sm.goal) > .01; for (let i = 0; i < 4; i++) step(1 / 40); paint(dt); return go; } step(dt); paint(dt); const go = now() - sm.last < 30000 || sm.dawn > 0; if (!go) sound.rest(true); return go; }
  });
  function finish() { step(.02); state(); drawThings(); P.look(s); for (const [a, b, n] of [[0, 0, 12], [0, 1, 14], [1, 2, 20], [2, 3, 24], [3, 4, 20]]) for (let i = 0; i < n; i++) P.brush(s, 5000, a, b, i < n / 2); P.hang(s); }
  sm.last = now(); live.wake(); addEventListener('pageshow', wake); addEventListener('focus', wake); document.addEventListener('visibilitychange', () => sound.rest(document.hidden));
  window.__demo = { music, P, engine: { live }, sm, sound, town: () => town, view: () => V, red, light, star, at: (x, y) => [x / V.vw * cssW, y / V.vh * cssH], set(n) { said(); town.houses.forEach((h, i) => { if (i / town.houses.length < n) h.goal = h.lit = 1; }); for (let i = 0; i < 300; i++) step(1 / 30); wake(); }, step };
})();
