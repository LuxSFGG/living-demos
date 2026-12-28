/* cave.js - breath, fire, herd and hands. The wall is 1000 units high; its width follows the window. */
(() => {
  'use strict';
  const mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sst = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, hyp = Math.hypot;
  let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, rr = (a, b) => a + (b - a) * rnd();
  const wob = (t, s) => Math.sin(t * 11.3 + s) * .35 + Math.sin(t * 17.9 + s * 2.1) * .28 + Math.sin(t * 5.3 + s * 3.7) * .37;
  const KEY = 'thirty-thousand-winters';

  // the dancer: a man in a stag's head, never seen, only the shadow he throws. Local units: hips at 0,0, about 200 tall, up is negative.
  const dancer = (out, x, y, z, t, up) => { const b = Math.sin(t * 3.1), c2 = Math.cos(t * 3.1), lean = .10 * Math.sin(t * 1.55), ca = Math.cos(lean), sa = Math.sin(lean), hop = -Math.abs(b) * 9, P = (u, v) => [x + (u * ca - v * sa) * z, y + (u * sa + v * ca + hop) * z];
    const L = (...q) => { for (let i = 0; i + 5 < q.length; i += 3) { const a = P(q[i], q[i + 1]), e = P(q[i + 3], q[i + 4]); out(a[0], a[1], e[0], e[1], q[i + 2] * z, q[i + 5] * z, 0, 1); } };
    L(0, 4, 17, 2, -26, 15, 0, -58, 21, 0, -70, 15, 0, -82, 8); L(-17, -64, 8, 17, -64, 8); L(-12, 0, 13, 0, 14, 14, 12, 0, 13);                                                             // trunk, shoulders, hide round the hips
    L(-7, 2, 11, -17 - 5 * b, 40 + 6 * c2, 8, -10 - 8 * b, 82, 6, -20 - 8 * b, 86, 4); L(8, 2, 11, 21 + 6 * b, 38 - 6 * c2, 8, 15 - 5 * b, 82, 6, 26 - 5 * b, 86, 4);                             // legs
    const lift = 34 * up; L(-18, -64, 7, -42, -50 - lift * .9, 5.4, -52 + 4 * b, -78 - lift * 1.5, 4.2, -55 + 5 * b, -92 - lift * 1.6, 3.2); L(18, -64, 7, 42, -52 - lift * .8, 5.4, 55 + 4 * b, -76 - lift * 1.6, 4.2, 60 + 5 * b, -90 - lift * 1.7, 3.2); // arms
    for (const [hx, hy, k] of [[-55 + 5 * b, -92 - lift * 1.6, -1], [60 + 5 * b, -90 - lift * 1.7, 1]]) for (const a of [-.9, -.35, .15, .65]) L(hx, hy, 2.2, hx + Math.sin(a) * 13, hy - Math.cos(a) * 13, 1.2);
    const n = .05 * c2, hx = 2 - 60 * n; L(0, -80, 9, hx - 2, -96, 10.5, hx - 11, -90, 7.5, hx - 20, -83, 5, hx - 24, -80, 4); L(hx + 5, -102, 4, hx + 17, -110, 3.4, hx + 25, -108, 1); L(hx - 6, -104, 3, hx - 13, -112, 1);                          // stag's head, ears
    for (const k of [-1, 1]) { const o = hx + 1 + k * 4; L(o, -103, 4.4, o + k * 17, -121, 4, o + k * 38, -140, 3.6, o + k * 47, -166, 3, o + k * 40, -196, 1.2); L(o + k * 9, -114, 3.2, o + k * 1, -136, 1.2); L(o + k * 27, -131, 3.2, o + k * 50, -134, 2.6, o + k * 62, -148, 1); L(o + k * 44, -154, 3, o + k * 62, -164, 2.2, o + k * 68, -182, 1); L(o + k * 46, -170, 2.6, o + k * 27, -184, 1.8, o + k * 22, -200, .9); }
    L(3, 6, 5, 16 + 10 * b, 26, 3.6, 24 + 16 * b, 44, 2.6, 22 + 20 * b, 60, 1); };                                                                                                          // the tail he wears

  window.Cave = (wall, sound) => {
    const s = { t: 0, F: new Float32Array(12), Fc: new Float32Array(9), fire: .5, ember: .8, breath: 0, at: [0, 0], hearth: 1, flameW: 400, flameH: 560, sparks: new Float32Array(8 * 400), nBack: 0, palms: [], tall: true, expo: 1, sing: new Float32Array(8), singAt: new Float32Array(32) };
    const M = new Float32Array(wall.NM * 8); let nM = 0, nD = 0; const D = new Float32Array(160 * 8); const out = (a, b, c, d, w0, w1, k, q) => { if (nM < wall.NM) { M.set([a, b, c, d, w0, w1, k, q], nM * 8); nM++; } };
    const g = { fire: .46, run: 0, glory: 0, dance: 0, lamp: 0, travel: 0, breath: 0, src: 0, idle: 0, shown: false, stamp: 0, peak: 0, gift: null, sung: 0, moved: 0 };
    let W = 1000, herd = [], hands = [], mine = [], palm = null, drawT = 0, dirtyHands = true, spk = [], fw = 0; const singers = [];
    try { mine = JSON.parse(localStorage.getItem(KEY) || '[]').slice(-14); } catch (e) { mine = []; }

    const layout = (w, h) => {
      const a = w / h; W = 1000 * a; s.tall = a < .85; let Wd = W, Hd = 1000; s.world = [Wd, Hd];
      if (s.tall) { const c = Math.min(1.2, W / 462); s.at = [W * .5, 868]; s.hearth = 1; s.flameW = 440; s.flameH = 620;
        herd = [ ['bull', .50, 338, 152 * c, 1, .22, 0], ['mammoth', 1.36, 330, 142 * c, 1, .22, .3], ['horse', .20, 482, 126 * c, 1, 1, .1], ['horse', .62, 492, 134 * c, 1, 1, .45], ['horse', 1.04, 480, 126 * c, 1, 1, .7], ['stag', 1.46, 486, 104 * c, 1, 1, .2], ['bison', .24, 616, 122 * c, 1, .62, .5], ['lion', .70, 604, 124 * c, 1, .62, 0], ['lion', 1.12, 612, 118 * c, 1, .62, .4], ['bison', 1.5, 616, 122 * c, 1, .62, .8] ].map(b => ({ n: b[0], x: b[1] * W, y: b[2], size: b[3], v: b[5], ph: b[6], span: W * 1.72 }));
        hands = [[.13, 716, .56, -.15, 1], [.33, 668, .50, .1, -1], [.87, 700, .58, .18, 1], [.70, 652, .46, -.08, -1, [1, 1, .5, .45]], [.93, 604, .28, .2, 1]];
      } else { s.at = [W * (h < 480 ? .62 : .5), 896]; s.hearth = 1.12; s.flameW = 520; s.flameH = 700; const c = Math.min(1.25, Math.max(.8, W / 1600));
        herd = [ ['bull', .29, 408, 212 * c, 1, .22, 0], ['mammoth', .80, 396, 196 * c, 1, .22, .3], ['stag', .545, 372, 138 * c, 1, .22, .2], ['stag', 1.06, 380, 144 * c, 1, .22, .5], ['horse', .22, 556, 148 * c, 1, 1, .1], ['horse', .38, 570, 158 * c, 1, 1, .45], ['horse', .54, 552, 150 * c, 1, 1, .7], ['horse', .70, 566, 152 * c, 1, 1, .25], ['bison', .14, 712, 142 * c, 1, .62, .5], ['lion', .30, 694, 140 * c, 1, .62, 0], ['bison', .78, 716, 142 * c, 1, .62, .8], ['lion', .94, 700, 136 * c, 1, .62, .4] ].map(b => ({ n: b[0], x: b[1] * W, y: b[2], size: b[3], v: b[5], ph: b[6], span: W * 1.22 }));
        hands = [[.30, 772, .70, -.2, 1], [.375, 742, .62, .1, -1], [.665, 760, .72, .16, 1], [.72, 716, .58, -.1, -1, [1, 1, .5, .45]], [.615, 700, .36, .1, 1], [.225, 790, .60, -.1, 1]];
      }
      hands = hands.map(([x, y, z, r, f, fg], i) => ({ x: x * W, y, s: z, rot: r, flip: f, f: fg, prog: 1, seed: i * 3.1 + 1, ink: i === 3 ? 1 : 0, old: 1 })).concat(mine.map(m => ({ x: m.x * W, y: m.y, s: m.s, rot: m.r, flip: m.f, prog: 1, seed: m.d, ink: 0, mine: 1 })));
      dirtyHands = true; paintHerd(true);
    };
    const paintHerd = force => { nM = 0; const r = g.run, st = Math.floor(s.t * (r > .05 ? 12 : 3)); for (const b of herd) { let x = b.x - g.travel * b.v; x = ((x + b.span * .16) % b.span + b.span) % b.span - b.span * .16; const big = b.v < .3, run = big ? r * .75 : r; const ph = b.ph + g.travel * b.v / (b.size * (big ? 1.5 : 1.25)) * 1.0; Beast(out, b.n, { x, y: b.y, size: b.size, phase: ph, run: sst(.02, .6, run), nod: (big ? -.05 : 0) + Math.sin(s.t * .9 + b.ph * 9) * .02 * (1 + r * 3) + (big ? .16 * sst(.8, 1, g.fire) * Math.sin(s.t * 1.7) : 0), shiver: (st % 5 + 1) * .013 }); } wall.drawMarks(M, nM, force ? 0 : r > .05 ? .60 : 0); };
    const spark = (x, y, vx, vy, life, z, c = 0) => { if (spk.length < 300) spk.push({ x, y, vx, vy, l: life, L: life, z, c }); };
    const save = () => { mine = hands.filter(h => h.mine && h.prog >= 1).slice(-14).map(h => ({ x: +(h.x / W).toFixed(4), y: Math.round(h.y), s: +h.s.toFixed(3), r: +h.rot.toFixed(3), f: h.flip, d: h.seed })); try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) {} };

    const step = dt => {
      s.t += dt; g.idle += dt; const br = g.breath += (g.src - g.breath) * Math.min(1, dt * (g.src > g.breath ? 9 : 4)); if (g.src > .08) g.idle = 0;
      // the fire: breath feeds it, time eats it
      const feed = palm ? 0 : br; g.fire += dt * (feed * .62 * (1.08 - g.fire) - mix(.018, .062, g.fire) * (1 - .8 * feed)); g.fire = cl(g.fire, 0, 1); s.fire = g.fire; s.breath = feed; s.ember += (cl(.30 + g.fire * .7 + feed * .5) - s.ember) * Math.min(1, dt * .8);
      const f = g.fire, fl = 1 + (.10 + .16 * f) * wob(s.t, 0) + feed * .22 * wob(s.t * 1.6, 5), [x, y] = s.at, up = mix(16, s.tall ? 170 : 200, f), pow = sst(0, .1, f);
      const set = (i, X, Y, Z, R, c, k) => { s.F.set([X, Y, Z, R], i * 4); s.Fc.set(c.map(v => v * k), i * 3); };
      set(0, x + 15 * wob(s.t * .8, 2) * (1 + f), y - up * (1 + .12 * wob(s.t, 7)), mix(40, 80, f) + 95 * g.glory, (mix(84, s.tall ? 600 : 660, Math.pow(f, 1.2)) + 95 * g.glory) * fl, [3.0, .98, .20], (.16 + .66 * Math.pow(f, .8)) * fl * pow);
      set(1, x + mix(8, 52, f) * wob(s.t * 1.1, 9), y - up * .45, mix(30, 60, f), mix(70, 330, f), [2.3, .62, .10], (.12 + .5 * f) * (1 + .3 * wob(s.t * 1.3, 3)) * pow);
      set(2, x, y - 16, 46, 74 + 62 * s.ember, [2.0, .30, .035], s.ember * .50 + feed * .6);
      // a hand on the wall brings its own small tallow lamp, so the darkest corner can be painted
      g.lamp += ((palm && !palm.out ? 1 : 0) - g.lamp) * Math.min(1, dt * (palm ? 5 : 1.1)); if (palm) g.lampAt = [palm.h.x + palm.h.flip * -46, palm.h.y + 34]; if (g.kid) { g.kid.t += dt; const q = g.kid.k; g.lampAt = [q.x + 30, q.y + 20]; g.lamp = Math.max(g.lamp, sst(0, 1.4, g.kid.t) * .8); g.idle = Math.min(g.idle, 20); if (g.kid.t > 5 || palm) g.kid = null; }
      if (g.lamp > .02 && g.lampAt) { const k = g.lamp * (1 + .14 * wob(s.t * 1.7, 3)); set(2, g.lampAt[0] + 3 * wob(s.t, 1), g.lampAt[1], 60, 74 + 60 * s.ember * (1 - g.lamp) + 34 * g.lamp, [2.3, .92, .26], .85 * k); }
      wall.burn(Math.min(dt, 1 / 40), s.t, cl(sst(.02, .14, f) * (.22 + .85 * f)), feed, wob(s.t * .35, 4) * .6);
      if (rnd() < dt * (4 + f * 26 + feed * 90)) spark(x + rr(-34, 34) * (1 + f), y - rr(16, 46), rr(-30, 30), -rr(90, 210) - f * 160 - feed * 130, rr(.7, 2.2) + f, rr(.7, 1.6)); if (g.src > .5 && g.puff !== 1) { g.puff = 1; for (let i = 0; i < 26; i++) spark(x + rr(-40, 40), y - rr(10, 40), rr(-120, 120), -rr(160, 420), rr(.6, 1.7), rr(.8, 1.9)); } if (g.src < .2) g.puff = 0;
      let n = 0; for (let i = spk.length; i--;) { const p = spk[i]; p.l -= dt; if (p.l <= 0 || n >= 390) { spk.splice(i, 1); continue; } if (p.c) { p.vx *= Math.exp(-dt * 3); p.vy *= Math.exp(-dt * 3); } else { p.vx += (40 * Math.sin(p.y * .021 + s.t * 2.2 + p.z * 9) - p.vx * .7) * dt * 3; p.vy += (-60 - 120 * f - p.vy) * dt * .8; } p.x += p.vx * dt; p.y += p.vy * dt; const q = p.l / p.L; s.sparks.set([p.x, p.y, Math.atan2(p.vy, p.vx), hyp(p.vx, p.vy) * .014, p.z, (p.c ? q : Math.min(1, q * 1.6) * (.6 + .4 * Math.sin(s.t * 23 + p.z * 40))), p.c, 0], n * 8); n++; } s.nBack = n;
      // the herd wakes when the light is high enough to move over them
      const want = api.calm ? 0 : sst(.52, .84, f); g.run += (want - g.run) * Math.min(1, dt * (want > g.run ? 1.1 : .8)); if (g.run < .004) g.run = 0; g.travel += g.run * dt * (s.tall ? 175 : 260); g.peak = f > .86 ? g.peak + dt : 0; g.glory += ((f > .90 ? 1 : 0) - g.glory) * Math.min(1, dt * (f > .90 ? .9 : .6));
      // and at the height of the blaze somebody is dancing between you and the fire
      { const on = g.peak > 1.6 && !palm && !api.calm; g.dance += ((on ? 1 : 0) - g.dance) * Math.min(1, dt * (on ? 1.3 : 2.2)); s.dance = g.dance < .02 ? 0 : cl(g.dance * (1 + .10 * wob(s.t * 1.4, 11))); if (on && !g.met) { g.met = 1; sound.drum && sound.drum(); } if (f < .5) g.met = 0;
        if (s.dance) { nD = 0; const z = (s.tall ? W / 462 * 2.15 : 2.75) * (1 + .05 * wob(s.t * .9, 4)) * mix(.8, 1, g.dance); dancer((a, b, c, d, w0, w1, k, q) => { D.set([a, b, c, d, w0, w1, k, q], nD++ * 8); }, (s.tall ? W * .5 : W * .5 + (s.at[0] > W * .55 ? -1 : 1) * W * .20) + 10 * wob(s.t * .8, 6), s.tall ? 560 : 610, z, s.t, sst(3, 5, g.peak)); wall.drawShade(D, nD); } }
      drawT -= dt; if (drawT <= 0) { drawT = g.run > .05 ? 1 / 12 : 1 / 3; paintHerd(); g.run > .1 && sound.hooves(g.run); }
      // your hand on the rock: colour is blown over it, and it stays when you take it away
      if (palm) { palm.a = Math.min(1, palm.a + dt * 7); palm.held += dt; const h = palm.h, k = (palm.held > .28 ? 1 : 0) * (br > .1 ? 1.5 : palm.mic ? 0 : .75); h.prog = Math.min(1, h.prog + dt * k * .8); if (k && h.prog < 1) { dirtyHands = true; s.spray = 1; for (let i = 0; i < 3; i++) { const a = rr(0, 6.28), v = rr(120, 320); spark(h.x + rr(-14, 14), h.y + rr(-20, 10), Math.cos(a) * v, Math.sin(a) * v, rr(.25, .6), rr(1.2, 2.6), 1); } } else s.spray = 0; if (h.prog >= 1 && !palm.done) { palm.done = true; h.mine = 1; save(); g.gift = { h, t: 0 }; sound.sing(h, 1); singers.push({ h, v: 1 }); } if (h.prog >= 1) palm.out = true; } else s.spray = 0;
      s.palms = palms.filter(p => { if (p !== palm || p.out) { p.a -= dt * 2.4; p.lift += dt * .22; } return p.a > 0; }).map(p => ({ ...p.h, a: cl(p.a), lift: p.lift })); for (let i = palms.length; i--;) if (palms[i].a <= 0) palms.splice(i, 1);
      // when the light has sunk again, somebody small has been there too
      if (g.gift) { g.gift.t += dt; if (g.gift.t > 2.5 && f < .22 && !palm) { const h = g.gift.h, side = h.x > W * .5 ? -1 : 1, k = { x: cl(h.x + side * 62 * (h.s / .55), 36, W - 36), y: h.y + 14, s: h.s * .52, rot: h.rot * .5 + side * .12, flip: -h.flip, prog: 1, seed: rnd() * 50, ink: 0, mine: 1, child: 1 }; hands.push(k); g.gift = null; g.kid = { k, t: 0 }; sound.sing(k, .9); dirtyHands = true; save(); } }
      if (dirtyHands) { dirtyHands = false; wall.drawHands(hands); }
      s.sing.fill(0); for (let i = singers.length; i--;) { const q = singers[i]; q.v *= Math.exp(-dt * .9); if (q.v < .02) { singers.splice(i, 1); continue; } if (i < 8) { s.sing[i] = q.v; s.singAt.set([q.h.x, q.h.y, 74 * q.h.s / .55, 0], i * 4); } }
      s.expo = 1; sound.set({ fire: f, breath: feed, run: g.run, spray: s.spray, peak: g.peak });
    };
    const palms = [];
    const api = { s, g, step, palms, calm: false, layout, get hands() { return hands; }, get W() { return W; }, get palm() { return palm; },
      near: (x, y) => hyp((x - s.at[0]) * .75, y - s.at[1] + 40) < (s.tall ? 150 : 190), blow: v => { g.src = v; },
      touchHand: (x, y) => { const h = hands.find(h => hyp(x - h.x, y - h.y) < 44 * h.s / .55 && h !== (palm && palm.h)); if (h) { singers.unshift({ h, v: 1 }); if (singers.length > 8) singers.pop(); sound.sing(h, .8); g.idle = 0; } return !!h; },
      press: (x, y, mic) => { const size = s.tall ? W / 462 * .60 : .78, h = { x: cl(x, 30, W - 30), y: cl(y, 60, 850) + 6, s: size, rot: (x / W - .5) * .5 + rr(-.08, .08), flip: x > W / 2 ? 1 : -1, prog: 0, seed: rnd() * 60, ink: 0 }; hands.push(h); palm = { h, a: 0, held: 0, lift: 1, mic }; palms.push(palm); g.idle = 0; },
      move: (x, y) => { if (palm && palm.h.prog < .04) { palm.h.x = x; palm.h.y = y + 6; } }, lift: () => { if (palm) { if (palm.h.prog < .35) { hands = hands.filter(h => h !== palm.h); dirtyHands = true; } else if (!palm.done) { palm.h.prog = Math.max(palm.h.prog, .8); palm.h.mine = 1; g.gift = { h: palm.h, t: 0 }; palm.h.prog = 1; dirtyHands = true; save(); } palm.out = true; palm = null; } },
      forget: () => { mine = []; hands = hands.filter(h => h.old); dirtyHands = true; save(); },
      resting: () => g.idle > 30 && g.fire < .05 };
    return api;
  };
})();
