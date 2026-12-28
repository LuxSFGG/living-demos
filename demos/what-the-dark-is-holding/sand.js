/* What the Dark Is Holding - the night is full of loose stars. Turn it over and they fall, and where they land you see what was standing there all the time. */
(() => {
  'use strict';
  const canvas = document.getElementById('stage'), hint = document.getElementById('hint'), $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let V = null; try { V = Flow(canvas); } catch (e) { console.error(e); } if (!V) { canvas.hidden = true; hint.hidden = true; document.body.classList.add('still'); $('sound').hidden = true; return; }
  const { sin, cos, PI, abs, min, max, hypot, atan2, floor, exp, round, sign } = Math, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, now = () => performance.now();
  const sm = { t: 0, A: 0, v: 0, rest: 0, turns: 0, fig: 0, since: 0, vis: 1, solid: 1, tilt: 0, tiltTo: 0, last: 0, jr: 0, flash: 0, first: true, speed: 0, up: false, lamp: 1, goal: 0, from: 0 }, F = { id: null, x: 0, y: 0, moved: 0, t: 0 }, knock = [0, 0, 0, 0], music = Music(SCORE), sound = Sound(sm, music); let W = 1, H = 1, NX = 0, NY = 0, cell = 1, holes = [];
  function layout(w, h) {
    const same = w === W && h === H; W = w; H = h; V.size(canvas.width, canvas.height); if (same) return; cell = max(1.02, Math.sqrt(w * h / (w > h * .9 ? 400000 : 250000))); NX = round(w / cell); NY = round(h / cell); const tall = h > w; { const n = round(NX / 9); holes = []; for (let i = 0; i < n; i++) { const r = sin(i * 91.7) * 43758.5; holes.push((i + .5 + .55 * (r - floor(r) - .5)) / n); } }
    V.grid(NX, NY, tall ? .125 : .135); sm.A = sm.rest = sm.goal = 0; sm.v = 0; sm.turns = 0; kept = {}; hang(); if (still) settle();
  }
  // drawing a thing takes a moment, so the next two pictures are drawn ahead, one at a time, while nothing is happening
  let kept = {}, soon = 0; const key = (i, up) => `${i}${up ? 'u' : ''}`, get = (i, up) => kept[key(i, up)] || Figures.draw(i, NX, NY, holes, up), ahead = (ms = 400) => { clearTimeout(soon); soon = setTimeout(() => { const i = sm.fig, j = (i + 1) % Figures.count, w = [[i, true], [j, false]], keep = {}; let made = false; for (const [a, b] of w) { const q = key(a, b); if (kept[q]) keep[q] = kept[q]; else if (!made) { keep[q] = Figures.draw(a, NX, NY, holes, b); made = true; } } kept = keep; if (made) ahead(); }, ms); };
  const hang = () => { sm.up = false; V.things(get(sm.fig, false)); sm.since = 0; ahead(sm.turns ? 9000 : 400); };   // not while the sand is pouring: a slow phone would stutter
  const grav = () => { const a = -sm.A + sm.tilt; return [-sin(a), cos(a)]; };
  function settle() { const g = grav(); for (let i = 0; i < 30; i++) V.move(120, { g, jolt: [0, 0], jr: 0, flip: abs(sm.turns) % 2, solid: 1, leak: i < 14 ? .02 : 0, roof: i < 14 ? 1 : 0 }); sm.since = 20; }
  sm.pal = Figures.PAL[0].map(c => c.slice());
  function step(dt) {
    Figures.PAL[sm.fig].forEach((c, i) => c.forEach((v, j) => { sm.pal[i][j] += (v - sm.pal[i][j]) * (1 - exp(-dt * 1.4)); }));
    sm.t += dt; sm.since += dt; sm.flash *= exp(-dt * 3); sm.lamp = min(1, sm.lamp + dt * .8);
    if (F.id === null) { const to = sm.goal; sm.v += ((to - sm.A) * 14 - sm.v * 5.2) * dt; sm.A += sm.v * dt; if (abs(to - sm.A) < .002 && abs(sm.v) < .01) { sm.A = to; sm.v = 0; } }
    sm.tilt += (sm.tiltTo - sm.tilt) * (1 - exp(-dt * 5));
    // past the half way point the dark lets go of one thing and takes hold of the next
    const k = round(sm.A / PI), off = abs(sm.A - k * PI); if (k !== sm.turns) { sm.turns = k; sm.fig = (sm.fig + 1) % Figures.count; hang(); sound.turn(); said(); } sm.vis = 1 - ss(.35, .95, off); sm.solid = off < .60 ? 1 : 0; if (off > .5) sm.since = min(sm.since, .0);
    knock[2] += dt * 520; knock[3] *= exp(-dt * 2.6); const g = grav(), n = min(7, max(1, round(dt * 390))); const c = cos(sm.A), s = sin(sm.A), kx = (c * knock[0] + s * knock[1]) / cell + NX / 2, ky = (-s * knock[0] + c * knock[1]) / cell + NY / 2;
    // on its way round the sand clings to the floor it lay on, with only a trickle running off. Then the whole night lets go at once
    const held = off > (sm.since < .3 && sm.turns ? .30 : .55); sm.n = (sm.n || 0) + 1; if (!held || sm.n % 7 === 0) V.move(held ? 1 : n, { g, jolt: [kx, ky], jr: sm.jr > 0 ? 150 / cell : 0, flip: abs(sm.turns) % 2, solid: sm.solid, leak: .020 * (1 - ss(5.5, 9, sm.since)), roof: sm.since < 7.5 ? 1 : 0 }); if (sm.jr > 0) sm.jr -= dt; sm.off = off; sound.set(sm);
  }
  function paint() { V.draw({ g: grav(), W: [W, H], t: sm.t % 1000, A: sm.A, A2: sm.A - sm.turns * PI, cell, px: .55 * W / canvas.width / cell + .10, vis: sm.vis, show: ss(3, 9, sm.since), flash: sm.flash, lamp: ss(.15, 1, sm.lamp), knock, pal: sm.pal }); }

  let live = null; const wake = () => { sm.last = now(); live && live.wake(); }, said = () => hint.classList.add('gone'), first = () => { }, at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left - W / 2, e.clientY - r.top - H / 2]; };
  canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; if (F.id !== null) return; F.id = e.pointerId; try { canvas.setPointerCapture(F.id); } catch (_) { } [F.x, F.y] = at(e); F.moved = 0; F.t = now(); F.w = 0; F.x0 = F.x; F.y0 = F.y; F.free = false; F.u = null; sm.from = round(sm.A / PI) * PI; if (e.pointerType === 'mouse') first(); wake(); });
  canvas.addEventListener('pointermove', e => { if (e.pointerId !== F.id) return; const [x, y] = at(e), dx = x - F.x, dy = y - F.y, R = min(W, H) * .42, r = max(hypot(F.x, F.y), R); F.moved += hypot(dx, dy); if (!F.u && !F.free) { const ax = x - F.x0, ay = y - F.y0, q = hypot(ax, ay); if (q > 7) { const arm = (F.x0 * ay - F.y0 * ax) / q; if (abs(arm) > R * .45) F.free = true; else { const s = abs(arm) > R * .15 ? sign(arm) : abs(ax) > abs(ay) ? sign(ax) : sign(ay); F.u = [ax / q * s, ay / q * s]; } } }
    // a swipe through the middle has no side to push on, so it gets one: right or down turns it like a clock
    const d = F.u ? (dx * F.u[0] + dy * F.u[1]) / R * 1.5 : !F.free ? 0 : (F.x * dy - F.y * dx) / (r * r) * 1.7, tn = now(), dt = max(.004, (tn - F.t) / 1000); sm.A += d; F.w = mix(F.w || 0, d / dt, .4); F.t = tn; F.x = x; F.y = y; wake(); });
  // when let go, a third of the way is enough: the weight does the rest
  const up = e => { if (e.pointerId !== F.id) return; F.id = null; if (e.type === 'pointerup') first(); if (F.moved < 9) hit(F.x, F.y); else { sm.v = cl(now() - F.t > 90 ? 0 : F.w, -9, 9); const d = sm.A - sm.from; sm.goal = round((sm.A + sm.v * .28) / PI) * PI; if (sm.goal === sm.from && abs(d) > .5 && d * sm.v > -.5) sm.goal += sign(d) * PI; } wake(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  function hit(x, y) { knock[0] = x; knock[1] = y; knock[2] = 0; knock[3] = 1; sm.jr = .10; sound.knock(); if (!sm.up && sm.since > 6 && sm.vis > .9) { sm.up = true; sm.lamp = 0; V.things(get(sm.fig, true)); ahead(); said(); sound.reveal(); } wake(); }   // knock when it can be seen, and it looks back
  const turn = d => { sm.goal = (round(sm.A / PI) + d) * PI; sm.v = d * 5; wake(); };
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || /^(A|BUTTON)$/.test(e.target.tagName) && /^(Enter| )$/.test(e.key)) return; const k = e.key.toLowerCase(); let ok = true; if (k === 'arrowright' || k === 'arrowdown' || k === 'enter') turn(1); else if (k === 'arrowleft' || k === 'arrowup') turn(-1); else if (k === ' ') hit(0, H * .05); else if (k === 'm') $('sound').click(); else ok = false; if (ok) { e.preventDefault(); first(); } });
  music.button($('sound')); $('sound').addEventListener('click', () => { if (music.on) sound.start(); wake(); });
  addEventListener('deviceorientation', e => { if (e.gamma === null) return; const t = abs(e.beta) < 90 ? cl(e.gamma * PI / 180 * -.8, -.6, .6) : 0; if (abs(t - sm.tiltTo) > .06) { sm.tiltTo = t; } });

  live = Live({ canvas, maxDpr: 2, maxPixels: 1.5e6, resize: layout, pace() { return F.id === null && sm.since > 16 && sm.v === 0 && knock[3] < .05 ? 42 : 0; },
    frame(dt) { if (still) { step(1 / 60); if (sm.v === 0 && F.id === null && sm.since < 1) settle(); paint(); return F.id !== null || sm.v !== 0 || now() - sm.last < 400; } step(dt); paint(); const go = now() - sm.last < 30000; if (!go) sound.rest(true); return go; } });
  sm.last = now(); live.wake(); addEventListener('pageshow', wake); addEventListener('focus', wake); document.addEventListener('visibilitychange', () => sound.rest(document.hidden));
  window.__demo = { V, sm, engine: { live }, music, sound, turn, hit, step(s) { for (let i = 0; i < s * 60; i++) step(1 / 60); wake(); }, next() { sm.A = sm.goal = (sm.turns + 1) * PI; step(1 / 60); wake(); }, show(i) { sm.fig = i; hang(); wake(); } };
})();
