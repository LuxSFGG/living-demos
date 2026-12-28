/* main.js - the story: a dark tree, and you carry the light. When every candle burns, the light flies to the top, the village wakes, the sky opens and the words are written.
   Nobody there? Then the light finds its own way, and the story tells itself. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q), body = document.body, canvas = $('#stage'), ear = $('#ear'), again = $('#again'), hint = $('#hint'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, few = matchMedia('(pointer: coarse)').matches || innerWidth < 700;
  const { PI, sin, cos, exp, min, max, hypot, sqrt, random, floor } = Math, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
  const music = Music(SCORE), fx = Fx(music, SCORE); let S; try { S = Scene(canvas, few); } catch (e) { console.warn(e); } if (!S) { body.classList.add('still'); ear.hidden = true; return; }
  const s = S.state, cand = S.tree.cand, balls = S.tree.balls, N = cand.length, TOP = [0, 6.02, .05];
  var live_ = false; let W = 1, H = 1, t = 0, d = 15, px = 1, py = 1, tall = false, hand = null, pressed = false, idle = 0, count = 0, phase = 'dark', at = 0, auto = 0, turnA = 0, dirty = false, mx = 0, my = 0, burst = 0, rang = 0, near = 0, speed = 0, shown = 0;
  const L = [-3.4, 1.2, 2.6], aim = [-3.4, 1.2, 2.6], was = [0, 0, 0], motes = [];
  const say = x => { if (hint.textContent !== x) hint.textContent = x; };

  /* ---- where things stand on this screen ---- */
  function layout() {
    const A = W / H; tall = A < 1.2; py = 1 / Math.tan(14 * PI / 180); px = py / A; const w = S.words, wide = max(w.Merry.x1, w.Christmas.x1) - min(w.Merry.x0, w.Christmas.x0);
    if (tall) { d = max(2.5 * px, 6.7 * py / 1.28); s.lens[0] = 0; s.lens[1] = -.80 + py * 1.7 / d; const top = 1 - 60 * 2 / H, treeTop = s.lens[1] + py * (6.5 - 1.7) / d, room = top - treeTop, z = min(1.78 * A / wide, room / 6.1); s.at = { Merry: [-(wide * .5 - .35) * z / A, top - 2.55 * z, z, 0], Christmas: [-(wide * .5 + .05) * z / A, top - 5.65 * z, z, 0] }; s.moon = [.70, treeTop - .22, .055, 0]; }
    else { d = 15.8; const half = 2.35 * px / d, cx = min(.52, 1 - half - .06), left = -1 + max(.05, 40 / W), room = cx - half * .52 - left; s.lens[0] = cx; s.lens[1] = -.44; const z = min(room * A / (wide + .3), .150), y = min(.36, 1 - 116 / H - 2.62 * z); s.at = { Merry: [left + .75 * z / A, y, z, 0], Christmas: [left + .55 * z / A, y - 3.05 * z, z, 0] }; s.moon = [min(.90, cx + half + .16), .66, .068, 0]; }
    s.lens[2] = px; s.lens[3] = py; s.asp = A; s.wide = [A / py * 1.1, -s.lens[0] / px * d * .5, 0, 0]; s.deep = d - 1.3;
  }
  function see(dt) {                                             // the eye sways a little; the tree stays where it is on the screen
    const k = 1 - exp(-dt * 1.6); turnA = still ? 0 : sin(t * .11) * .5; s.eye[0] += (mx * .9 + turnA - s.eye[0]) * k; s.eye[1] += (1.7 + my * .22 - s.eye[1]) * k; s.eye[2] = d + (still ? 0 : .35 * cos(t * .13)) - .9 * sm(0, 14, shown); const e = s.eye, sx = s.lens[0] + px * e[0] / e[2], sy = s.lens[1] + py * (e[1] - 1.7) / e[2] * .8, n = .4, f = 90, v = s.vp;
    v.fill(0); v[0] = px; v[5] = py; v[8] = -sx; v[9] = -sy; v[10] = -(f + n) / (f - n); v[11] = -1; v[12] = -px * e[0] + sx * e[2]; v[13] = -py * e[1] + sy * e[2]; v[14] = (f + n) / (f - n) * e[2] - 2 * f * n / (f - n); v[15] = e[2]; s.px = S.gl.drawingBufferHeight * py * .5; s.view = [sx, sy];
  }
  const ray = (x, y, z) => { const [sx, sy] = s.view, k = s.eye[2] - z; return [s.eye[0] + (x - sx) / px * k, s.eye[1] + (y - sy) / py * k, z]; }, ndc = p => { const k = s.eye[2] - p[2]; return [(p[0] - s.eye[0]) * px / k + s.view[0], (p[1] - s.eye[1]) * py / k + s.view[1]]; };
  function reach(x, y) { const u = x / W * 2 - 1, v = 1 - y / H * 2; let z = .5, p; for (let i = 0; i < 3; i++) { p = ray(u, v, z); const g = World.girth(p[1]) + .32; z = Math.abs(p[0]) < g ? mix(z, sqrt(g * g - p[0] * p[0]), .8) : mix(z, .5, .5); } p[1] = max(.16, p[1]); aim[0] = p[0]; aim[1] = p[1]; aim[2] = p[2]; }

  /* ---- motes: sparks that fall from the light, powder that falls from the twigs ---- */
  function mote(p, v, life, size, c, k = 2, g = .55) { if (motes.length > (few ? 300 : 520)) motes.shift(); motes.push({ p: p.slice(), v, t: 0, life: life * (.6 + .8 * random()), size: size * (.6 + .8 * random()), c, k, g, h: random() * 6 }); }
  const ball3 = r => { const a = random() * 2 * PI, u = random() * 2 - 1, q = sqrt(1 - u * u) * r; return [cos(a) * q, u * r, sin(a) * q]; }, GOLD = [1, .62, .26], PALE = [1, .86, .62], SNOW = [.42, .50, .66];
  function shed(p, n, r = .06, v = .35) { for (let i = 0; i < n; i++) { const o = ball3(r); mote([p[0] + o[0], p[1] + o[1], p[2] + o[2]], ball3(v), 1.5, .085, random() < .3 ? PALE : GOLD); } }
  function powder(p, n) { for (let i = 0; i < n; i++) { const o = ball3(.16); mote([p[0] + o[0], p[1] + o[1], p[2] + o[2] + .1], [o[0] * .5, -.15 - .2 * random(), o[2] * .5], 1.7, .10, SNOW, 3, 1.1); } }

  /* ---- candles ---- */
  function light(c, delay = 0) { if (c.want) return; c.want = 1; c.t0 = t + delay; count++; }
  const ring = (c, loud = 1) => { if (t - rang < .10 || !fx.live()) return; rang = t; fx.note(random() < .72 ? 'candle' : 'glass', 392 * Math.pow(2, cl(c.p[1] / 5.4) * 2 + random() * .3), .17 * loud, fx.now(), cl(c.p[0] * .35, -.7, .7)); };
  function touch(dt) {
    speed = hypot(L[0] - was[0], L[1] - was[1], L[2] - was[2]) / max(dt, .001); was[0] = L[0]; was[1] = L[1]; was[2] = L[2]; const r = hand ? .56 : .50; near = 0;
    for (const c of cand) { const x = c.p[0] - L[0], y = c.p[1] - L[1], q = x * x + y * y; if (q < r * r && L[2] > -.4) { near = 1; if (!c.want) { light(c, sqrt(q) * .35 + random() * .1); ring(c); } else if (phase === 'free' && hand && (!c.hit || t - c.hit > 1.1)) { c.hit = t; ring(c, .8); shed(c.p, 3); } } }
    if (near && speed > 1.2 && random() < dt * min(26, speed * 7)) powder([L[0] + (random() - .5) * .5, L[1] + (random() - .3) * .4, L[2] - .25], 3);
  }
  function burn(dt) {
    let sum = 0; for (const c of cand) { if (c.want && t >= c.t0 && c.on < 1) { const o = c.on; c.on = min(1, c.on + dt * 2.6); S.give(c.p, c.c, (c.on - o) * .60); dirty = true; if (o === 0) { shed(c.p, 2, .03, .25); } } sum += c.on;
      // one candle lights the next, slowly: so the far side is never forgotten
      if (c.on >= 1 && phase === 'dark' && !c.gave && t - c.t0 > 1.5) { c.gave = 1; let b = null, m = .62; for (const e of cand) if (!e.want) { const q = hypot(e.p[0] - c.p[0], e.p[1] - c.p[1], e.p[2] - c.p[2]); if (q < m) { m = q; b = e; } } if (b && random() < .75) light(b, random() * .5); } }
    s.lit = sum / N; for (const b of balls) { if (!b.on) { let w = 0; for (const c of cand) if (c.on > .8 && hypot(c.p[0] - b.p[0], c.p[1] - b.p[1], c.p[2] - b.p[2]) < .62) { w = 1; break; } if (w) b.on = 1; } else if (b.s < .999 || Math.abs(b.v) > .001) { b.v += ((1 - b.s) * 60 - b.v * 7) * dt; b.s += b.v * dt; } }
    if (dirty) { S.pour(); dirty = false; }
  }

  /* ---- the way of the light when nobody leads it: up and round the tree ---- */
  function wander(dt) {
    if (phase === 'dark') { auto = min(1.02, auto + dt / 25); const left = cand.filter(c => !c.want); if (auto > 1 && left.length) { const c = left[floor(random() * left.length)]; if (!wander.c || wander.c.want) wander.c = c; for (let i = 0; i < 3; i++) aim[i] = wander.c.p[i]; aim[2] = max(.4, aim[2]) + .3; return; } const q = sm(-.12, 1.05, auto) * 1.0, y = mix(.55, 5.35, q), a = -2.4 + auto * 27, g = World.girth(y) + .30; aim[0] = cos(a) * g; aim[1] = y + .14 * sin(t * 2.1); aim[2] = sin(a) * g; }
    else if (phase === 'free') { const a = t * .33; aim[0] = -2.9 + 1.1 * sin(a * 1.7); aim[1] = 1.5 + .7 * sin(a * 2.3 + 1); aim[2] = 2.2 + .7 * cos(a); }
  }
  /* ---- the end of the story ---- */
  const W1 = S.words.Merry, W2 = S.words.Christmas, PEN = 14.5, T1 = W1.len / PEN, T2 = W2.len / PEN, START = 4.4, tip = (w, k, len) => { const P = w.pts; let a = 0, b = P.length - 1; while (a < b) { const m = (a + b) >> 1; P[m][3] < len ? a = m + 1 : b = m; } const p = P[a], q = s.at[k]; return ray(q[0] + p[0] * q[2] / s.asp, q[1] + p[1] * q[2], 3.2); };
  function finale(dt) {
    const f = t - at, b = f - dt, when = x => b < x && f >= x; shown = f;
    if (f < 2.6) { const q = sm(.5, 2.55, f), a = finale.a + q * 9.5, y = mix(finale.y, 6.02, q * q), g = (World.girth(y) + .4) * (1 - sm(.80, 1, q)); if (f > .5) { aim[0] = cos(a) * g; aim[1] = y; aim[2] = sin(a) * g + .05; } }
    if (when(2.6)) { burst = t; L[0] = TOP[0]; L[1] = TOP[1]; L[2] = TOP[2]; shed(TOP, few ? 90 : 160, .1, 2.6); if (fx.live()) { fx.note('toll', 392, .5); fx.run('string', [392, 494, 587, 784], .3, .5); } }
    if (f >= 2.6) { s.top = sm(2.6, 3.0, f) * (1 + 1.6 * exp(-(f - 2.6) * 1.7)); s.wave = f < 12 ? (f - 2.6) * 6.2 : 0; s.aur = sm(3.2, 9, f); s.homes.forEach((h, i) => { h[2] = sm(0, .7, f - 3.4 - i * .27); }); }
    if (f >= START && f < START + T1 + T2 + .5) { const a = (f - START) * PEN, k = a < W1.len; s.write.Merry = min(W1.len + 1, a); if (a > W1.len) s.write.Christmas = min(W2.len, max(.01, a - W1.len - .3 * PEN)); const q = k ? tip(W1, 'Merry', a) : tip(W2, 'Christmas', max(0, a - W1.len - .3 * PEN)); finale.pen = q; for (let i = 0; i < 2; i++) mote(q, ball3(.35), 1.6, .10, random() < .4 ? PALE : GOLD, 2, .45); if (when(START) && fx.live()) fx.run('candle', [587, 784, 988], .22, .5); }
    else if (f >= START) { s.write.Merry = W1.len + 40; s.write.Christmas = W2.len + 40; finale.pen = null; }
    const G = START + T1 + T2 + 1.2, g = (f - G) / 11; if (g > 0 && g < 1) { const x = mix(-1.35, 1.45, g), y = tall ? s.at.Christmas[1] - .10 + .10 * sin(g * PI) + .03 * sin(g * 17) : .78 + .10 * sin(g * PI) + .015 * sin(g * 17), w = tall ? .34 : .62; s.sleigh = { at: [x, y, w * (tall ? 1.1 : 1), w * (tall ? 1.1 : 1) * 200 / 1024], tilt: .10 * cos(g * PI) + .05 * cos(g * 17), dim: sm(0, .06, g) * sm(1, .94, g) * .75 }; if (random() < dt * 60) { const q = ray(x - w * (.10 + .42 * random()) / s.asp, y - w * (.03 + .08 * random()), 2.5); mote(q, [-.5 * random(), .12 - .3 * random(), 0], 2.6, .085, random() < .5 ? PALE : GOLD, 2, .16); } } else s.sleigh = null;
    if (phase === 'end' && f > START + T1 + T2 + .8) { phase = 'free'; again.hidden = false; say('The tree still likes to be touched.'); body.classList.add('done'); }
  }
  function begin() { phase = 'end'; at = t; const a = Math.atan2(L[2], L[0]); finale.a = a; finale.y = L[1]; cand.forEach(c => light(c, cl(c.p[1] / 5.6) * 1.1 + random() * .25)); say(''); if (fx.live()) fx.run('candle', [392, 494, 587, 784, 988, 1175], .2, .25); }
  function restart() { phase = 'dark'; auto = 0; count = 0; shown = 0; for (const c of cand) { c.want = c.on = 0; c.gave = 0; c.hit = 0; } for (const b of balls) { b.on = b.s = b.v = 0; } S.field.fill(0); dirty = true; s.top = s.wave = s.aur = s.lit = 0; s.homes.forEach(h => { h[2] = 0; }); s.write = {}; s.sleigh = null; wander.c = null; again.hidden = true; body.classList.remove('done'); say(HINT); hand = null; L[0] = aim[0] = -3.4; L[1] = aim[1] = 1.2; L[2] = aim[2] = 2.6; s.star = L.slice(); idle = 1; live.wake(); }

  function sparks(dt) {
    const o = S.sparks; let n = 0; const put = (p, size, c, m, k) => { if (n >= S.MAX) return; o.set([p[0], p[1], p[2], size, c[0] * m, c[1] * m, c[2] * m, k], n++ * 8); };
    for (const c of cand) if (c.on > 0) { const hit = c.hit ? exp(-(t - c.hit) * 2.4) : 0, fl = still ? 1 : .86 + .10 * sin(t * 5.2 + c.ph) + .06 * sin(t * 11.3 + c.ph * 3), z = c.p[2] > -.2 ? .06 : 0; put([c.p[0], c.p[1], c.p[2] + z], .62 * (1 + .5 * hit), c.c, c.on * fl * (.95 + 1.8 * hit) * (1 + 1.4 * exp(-max(0, t - c.t0) * 2.2)), 0); }
    for (let i = motes.length; i--;) { const m = motes[i]; m.t += dt; if (m.t > m.life) { motes.splice(i, 1); continue; } m.v[1] -= m.g * dt; const q = exp(-dt * 1.3); for (let j = 0; j < 3; j++) { m.v[j] *= q; m.p[j] += m.v[j] * dt; } m.p[0] += sin(t * 2.3 + m.h) * .10 * dt; if (m.p[1] < .05) { m.p[1] = .05; m.v = [0, 0, 0]; } const e = 1 - m.t / m.life; put(m.p, m.size * (m.k === 3 ? 1.3 - .3 * e : 1), m.c, m.k === 3 ? e * .22 * (.5 + 1.2 * s.lit) : e * (1.0 + .8 * sin(t * 17 + m.h * 5)) * 1.5, m.k); }
    if (s.top > .01) put([TOP[0], TOP[1] + .06, TOP[2] + .1], 3.7 * (.92 + .05 * (still ? 0 : sin(t * 1.7))), [1, .80, .50], min(2.4, s.top) * .80, 1);
    const pen = finale.pen, a = phase === 'dark' || phase === 'end' && t - at < 2.6 ? 1 : phase === 'free' && !still ? (hand ? 1 : .45) : 0; s.glow += (a - s.glow) * (1 - exp(-dt * 6)); if (pen && phase === 'end') put(pen, 1.5, GOLD, 1.3, 1); if (s.glow > .02) put(L, 1.9 * (hand && pressed ? 1.25 : 1), GOLD, s.glow * .95, 1); s.n = n;
  }
  const HINT = few ? 'You carry the light. Touch the tree.' : 'You carry the light. Take it to the tree.';
  function frame(dt) {
    t += dt; idle += dt; s.time = t; see(dt); if (!hand && idle > (phase === 'dark' ? 3.2 : 1.2)) wander(dt); else if (hand) reach(hand[0], hand[1]); const k = 1 - exp(-dt * (hand ? 11 : 6)); for (let i = 0; i < 3; i++) L[i] += (aim[i] - L[i]) * k;
    // the light must not cut through the tree
    if (phase !== 'end') { const g = World.girth(L[1]) + .12, r = hypot(L[0], L[2]); if (r < g && L[2] > -g) { const m = g / max(r, .01); L[0] *= m; L[2] *= m; } }
    if (phase !== 'end' || t - at < 2.6) { for (let i = 0; i < 3; i++) s.star[i] = L[i]; if (random() < dt * (18 + min(60, speed * 22)) && s.glow > .3) shed(L, 1, .05, .22); } if (phase !== 'end') touch(dt); burn(dt); if (phase === 'dark' && count >= N * .90) begin(); if (phase !== 'dark') finale(dt); sparks(dt); music.set({ lit: s.lit, star: phase === 'dark' ? 0 : sm(2.4, 4.5, t - at) }); S.draw();
    return music.on || !!hand || phase !== 'free' || idle < 150;
  }
  const live = Live({ canvas, maxDpr: 2, maxPixels: few ? 1.5e6 : 2.3e6, fps: () => phase === 'free' && idle > 40 && !music.on ? 30 : 60, frame: still ? () => false : frame, resize(w, h) { W = w; H = h; layout(); S.size(canvas.width, canvas.height); if (still) whole(); else if (live_) { see(0); sparks(0); S.draw(); } live_ = true; }, lost() { body.classList.add('still'); ear.hidden = true; music.stop(); } });

  /* everything at once: for people who want no movement, and for pictures */
  function whole() { for (const c of cand) if (!c.on) { c.want = 1; c.on = 1; c.t0 = -9; S.give(c.p, c.c, .60); } for (const b of balls) b.on = b.s = 1; S.pour(); count = N; s.lit = 1; s.top = 1; s.aur = 1; s.homes.forEach(h => { h[2] = 1; }); s.write = { Merry: 99, Christmas: 99 }; phase = 'free'; t = 60; at = 20; s.time = 60; s.glow = 0; shown = 14; s.eye[2] = d; s.eye[0] = 0; see(9); sparks(0); S.draw(); say(''); }

  /* ---- hands ---- */
  const go = e => { idle = 0; hand = [e.clientX, e.clientY - (e.pointerType === 'touch' ? 42 : 0)]; mx = e.clientX / W * 2 - 1; my = 1 - e.clientY / H * 2; body.classList.add('touched'); live.wake(); }, off = () => { hand = null; pressed = false; idle = 0; };
  if (!still) { canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; go(e); pressed = true; if (s.view) { reach(hand[0], hand[1]); } shed(L, 14, .08, 1.1); if (phase === 'free' && fx.live()) fx.note('string', 294 * (1 + random()), .3); try { canvas.setPointerCapture(e.pointerId); } catch (x) { } });
    canvas.addEventListener('pointermove', e => { if (e.isPrimary && (e.pointerType === 'mouse' || pressed)) go(e); }); canvas.addEventListener('pointerup', e => { pressed = false; if (e.pointerType !== 'mouse') off(); }); canvas.addEventListener('pointercancel', off); canvas.addEventListener('pointerleave', () => { if (!pressed) off(); });
    setInterval(() => { if (hand && !pressed && idle > 5) hand = null; }, 500);
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!k) return; e.preventDefault(); idle = 0; hand = null; aim[0] = cl(aim[0] + k[0] * .4, -3.6, 3.6); aim[1] = cl(aim[1] + k[1] * .4, .3, 5.9); const g = World.girth(aim[1]) + .3; aim[2] = Math.abs(aim[0]) < g ? sqrt(g * g - aim[0] * aim[0]) : .5; live.wake(); }); }
  again.addEventListener('click', () => { restart(); canvas.focus({ preventScroll: true }); }); music.button(ear, ['Turn the music on', 'Stop the music']); ear.addEventListener('click', () => { live.wake(); }); say(still ? '' : HINT); if (still) again.hidden = true;
  window.__art = { live, music, S, restart, whole, get s() { return { t, phase, count, N, lit: s.lit, glow: s.glow, L, n: s.n, at, idle, motes: motes.length, spot: ndc(TOP) }; }, step(x) { live.hold(true); for (let i = 0; i < x * 60; i++) { if (i < x * 60 - 1) { const q = S.draw; S.draw = () => { }; frame(1 / 60); S.draw = q; } else frame(1 / 60); } }, set(o) { if ('idle' in o) idle = o.idle; if ('hand' in o) hand = o.hand; if ('auto' in o) auto = o.auto; } };
})();
