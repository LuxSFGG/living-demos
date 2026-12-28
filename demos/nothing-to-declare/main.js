/* main.js - who does what when. The pane follows a finger; left alone it goes and looks for itself, and in the end it sees everything at once. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), canvas = $('#stage'), hint = $('#hint'), { sin, cos, PI, abs, exp, max, min, hypot, floor } = Math, TAU = PI * 2, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, hand = /[?&]hand/.test(location.search);
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const small = min(innerWidth, innerHeight) < 600 && !window.FILM, H = Hall(canvas, small); if (!H) { document.body.classList.add('still'); return; } const C = Cast(H), V = 11.6 / 16;
  const S = { t: 0, belt: 0, auto: !hand && !calm, idle: 0, live: 1, poke: [0, 0, 0, 0, 0, 0, 0, 0], snap: 0, snapT: 2.2, lookT: [0, 0], eyes: [0, 0], catTurn: [0, .5, -.4], duck: 0, wh: 1, halt: 0, gear: 0, cx: 2.55, bx: 1.55, pl: [-4, 1.4, 0], flap: 0, flp: 0, pn: { x: 0, y: 1.0, vx: 0, vy: 0, tx: 0, ty: 1.0, w: .8, h: 1.05 }, full: 0, fullT: 0, on: 1, ping: 0, act: 0, actT: 0, seen: new Set(), follow: 0, film: 0, w: 1, h: 1, cam: null, fly: 0, turns: 0 };
  S.blink = i => { const u = (S.t + i * 1.37) % 4, d = abs(u - 3.6 - (i % 3) * .1); return d < .1 ? 1 - d / .1 : 0; };
  // ---- the board: destinations, flap by flap
  const bd = document.createElement('canvas'); bd.width = 1024; bd.height = 336; const bx = bd.getContext('2d'), ROW = [['18:40', 'HOME', 'ON TIME'], ['18:55', 'SOMEWHERE WARM', 'BOARDING'], ['19:10', 'THE MOON', 'DELAYED'], ['19:25', 'LAST SUMMER', 'CANCELLED'], ['19:40', 'ELSEWHERE', 'GO TO GATE']];
  function board() { const N = 25, cw = 1000 / N; bx.fillStyle = '#0b0b0d'; bx.fillRect(0, 0, 1024, 336); bx.font = '600 45px Afacad,sans-serif'; bx.textAlign = 'center'; bx.textBaseline = 'middle'; ROW.forEach((r, j) => { const s = (r[0] + ' ' + r[1].padEnd(15) + r[2]).padEnd(N).slice(0, 32), n = 32, w = 1004 / n; for (let i = 0; i < n; i++) { const x = 10 + i * w, y = 12 + j * 64; bx.fillStyle = '#1c1b1f'; bx.fillRect(x + 1.5, y, w - 3, 57); bx.fillStyle = i < 5 ? '#ffd27a' : i > 20 ? (j === 3 ? '#ff7a5a' : '#8fe6c8') : '#fff1d8'; bx.fillText(s[i] || ' ', x + w / 2, y + 31); bx.fillStyle = '#000a'; bx.fillRect(x + 1.5, y + 27.5, w - 3, 2); } }); H.board(bd); }
  // ---- camera and pane
  function camera() { const a = S.w / S.h, hh = max(1.80, min(2.75, 1.32 / a)); return { eye: [0, 1.62, 11], at: [0, mix(1.42, 1.72, ss(1.80, 2.7, hh)), 0], h: hh / 11 }; }
  const cam = () => S.cam ? S.cam() : camera(), sizeP = () => { const a = S.w / S.h, k = clamp((a - .5) / .9); return [mix(.70, .86, k), mix(1.02, 1.10, k)]; };
  function toWorld(px, py) { const c = cam(), y = (1 - 2 * py / S.h) * c.h * 11, x = (2 * px / S.w - 1) * c.h * 11 * S.w / S.h; return [x + c.eye[0], y + c.at[1]]; }
  const NAMES = ['Red trunk. Soft toys, she says.', 'One adult. Likes fish.', 'Handbag. Mints, keys, whale.', 'Nobody. Travels light.', 'Cello. Do not feed.', 'One pilot. And the co-pilots.', 'Three cases. One owner.', 'Customs. Wound up on Mondays.'];
  let last = ''; const say = t => { if (t === last || S.film) return; last = t; hint.classList.add('gone'); setTimeout(() => { hint.textContent = t; hint.classList.remove('gone'); }, 260); };
  const near = (px = S.pn.x) => { let b = -1, d = 1.05; for (let i = 0; i < 7; i++) { const e = abs(C.where(i, S) + 0 - px); if (e < d) { d = e; b = i; } } if (abs(S.cx - px) < .4 && S.pn.y > 1.3 && d > .3) b = 7; return b; };
  function poke(i) { if (i < 0) return; S.poke[i] = 1; S.ping = 1; if (i === 0) S.snap = 1; if (i === 4) S.duckT = 1; Sound.play(['roar', 'cat', 'whale', 'cloth', 'wood', 'cloth', 'case', 'clock'][i], .8); }
  const mood = { t: 0, x: 0, y: 0 };
  function tick(dt) {
    S.t += dt; S.belt += dt * V * S.live; const p = S.pn;
    for (let i = 0; i < 8; i++) S.poke[i] = max(0, S.poke[i] - dt * .8); S.ping = max(0, S.ping - dt * 2.5); S.snap = max(0, S.snap - dt * 2.4); S.snapT -= dt; if (S.snapT < 0 && !S.film) { S.snap = 1; S.snapT = 3 + 3 * Math.random(); } S.duck += ((S.poke[4] > .35 ? 1 : 0) - S.duck) * min(1, dt * 6);
    S.gear += dt * (S.poke[7] > .3 && !S.film ? 7 : TAU * 3 / 16); S.halt += ((sin(S.t * TAU / 8) > .2 ? 1 : 0) - S.halt) * min(1, dt * 3);
    const Z = S.want || sizeP(), qz = 1 - exp(-dt * 7); p.w += (Z[0] - p.w) * qz; p.h += (Z[1] - p.h) * qz;
    // left alone it goes from one to the next
    if (!S.film) {
      S.idle += dt;
      if (S.auto && S.idle > 6 && !S.down) { if (!S.follow) { S.follow = 1; S.act = 0; S.actT = 9; S.who = near(); } S.actT += dt; if (S.act < 7 && S.actT > 3.6) { S.actT = 0; S.act++; let b = -1, d = 9; for (let i = 0; i < 8; i++) { if (S.seen.has(i)) continue; const x = i === 7 ? S.cx : C.where(i, S); const e = abs(x + 1.2 - p.x * .3); if (abs(x) < S.w / S.h * 1.72 + .8 && e < d) { d = e; b = i; } } if (b < 0) { S.seen.clear(); b = near(); } S.who = b; S.seen.add(b); } if (S.act >= 7) { if (S.actT > 4 && S.actT < 10.5) { S.fullT = 1; } else if (S.actT >= 10.5) { S.fullT = 0; S.act = 0; S.actT = 0; S.turns++; if (S.turns >= 3) S.bed = 1; } } const x = S.who === 7 ? S.cx : S.who >= 0 ? C.where(S.who, S) + (S.who === 2 ? .5 : 0) : 0; const lim = max(0, cam().h * 11 * S.w / S.h - .9); p.tx = clamp(x, -lim, lim); p.ty = S.who === 2 ? 1.75 : S.who === 0 ? .95 : 1.22; { const q = sizeP(), a = S.w / S.h > 1; S.want = a ? [[.90, .78], [.62, 1.12], [1.5, 1.32], [.60, 1.10], [.62, 1.10], [.60, 1.10], [.66, 1.0], [.60, 1.0]][S.who] || q : [q[0], S.who === 0 ? .80 : q[1]]; } if (S.who >= 0 && S.actT > 1.5 && S.actT - dt <= 1.5) poke(S.who); }
    }
    const k = 60, c = 13; for (const [a, v, g] of [['x', 'vx', 'tx'], ['y', 'vy', 'ty']]) { p[v] += ((p[g] - p[a]) * k - p[v] * c) * dt; p[a] += p[v] * dt; }
    const f0 = S.full; S.full += (S.fullT - S.full) * (1 - exp(-dt * (S.fullT ? 2.6 : 3.6))); if (S.fullT < .5 && S.full < .002) S.full = 0;
    // the evening flight: it waits, and only the rays see it get impatient
    if (!S.film) { if (S.full > .6) S.fly += dt; else if (S.fly > 0) S.fly += dt; if (S.fly > 14) { S.fly = 0; S.flp = 0; } const u = S.fly; S.flap = ss(.6, 1.6, u); S.flp += dt * 5.2 * S.flap; const r = max(0, u - 1.6); S.pl = u ? [-4 + r * r * .55, 1.4 + r * r * .28 + .25 * S.flap * sin(S.flp + 2), -.10 * ss(0, 2, r)] : [mix(-34, -4, ss(0, 7, S.t)), 1.4, 0]; }
    const n = near(); if (!S.film) { if (S.full > .7) say('Nothing to declare.'); else if (n >= 0 && S.t > 1.4) say(NAMES[n]); }
    S.lookT[0] += ((S.look ? S.look[0] : .5 * sin(S.t * TAU / 8)) - S.lookT[0]) * min(1, dt * 5); S.lookT[1] += ((S.look ? S.look[1] : .3 * sin(S.t * TAU / 4 + 1)) - S.lookT[1]) * min(1, dt * 5); S.eyes[0] += (.45 * sin(S.t * TAU / 8 + .5) - S.eyes[0]) * min(1, dt * 6); S.eyes[1] = .05; for (let i = 0; i < 3; i++) S.catTurn[i] = [.15, .7, -.6][i] * sin(S.t * TAU / 8 + i * 1.6);
    Sound.tick(S, dt);
    const go = S.auto || S.film || S.down || S.idle < 9 || S.full > .001 && S.fullT < .5; return !(S.bed && S.idle > 30 && S.full < .002) && go;
  }
  function draw() { const lit = S.full > .45; if (lit !== S.lit) { S.lit = lit; document.body.classList.toggle('lit', lit); }
    const c = cam(), p = S.pn, W = canvas.width, Hh = canvas.height, u = Hh / (2 * c.h * 11), cx = W / 2 + (p.x - c.eye[0]) * u, cy = Hh / 2 + (p.y - c.at[1]) * u, f = S.full, g = f * f * (3 - 2 * f), unit = S.unit = max(.55, min(1.15, u / 330)) * (Hh / S.h > 0 ? 1 : 1);
    const pn = [mix(cx, W / 2, g), mix(cy, Hh / 2, g), mix(p.w * u, W / 2 + 40 * unit, g), mix(p.h * u, Hh / 2 + 40 * unit, g)]; C.build(S, c.eye[0], c.h * 11 * S.w / S.h); H.draw(c, { T: S.t, pn, rad: 34 * unit * (1 - g), unit, on: S.on, full: ss(.985, 1, f), f, glow: S.on * (.8 + .5 * f), px: p.x, py: p.y, real: f < .9995, ping: S.ping * .6 });
  }
  let shown = 0; const live = Live({ canvas, maxDpr: 2, maxPixels: window.FILM || (small ? 1.05e6 : 1.7e6), resize(w, h) { S.w = w; S.h = h; S.wh = mix(.70, 1, clamp((w / h - .5) / .8)); H.size(canvas.width, canvas.height); if (H.ready) draw(); }, frame(dt) { if (!H.ready) return false; const m = tick(dt); draw(); if (!shown) { shown = 1; document.body.classList.add('on'); } return m; }, busy: () => S.t < 2, lost() { document.body.classList.add('still'); } });
  // ---- hands
  let D = null; const awake = () => { S.idle = 0; S.follow = 0; if (!S.film) S.want = null; S.bed = 0; S.turns = 0; live.wake(); }, aim = e => { const q = toWorld(e.clientX, e.clientY), t = e.pointerType !== 'mouse' && S.w < S.h; S.pn.tx = q[0]; S.pn.ty = clamp(q[1] + (t ? .25 : 0), .7, 2.6); S.look = [clamp((q[0] - S.pn.x) * 1.5, -1, 1), clamp((q[1] - 1.2) * .8, -1, 1)]; };
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !D) return; aim(e); if (D && hypot(e.clientX - D.x, e.clientY - D.y) > 14) { D.moved = 1; clearTimeout(D.h); } awake(); });
  canvas.addEventListener('pointerdown', e => { if (e.button) return; try { canvas.setPointerCapture(e.pointerId); } catch (_) { } aim(e); D = S.down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 }; D.h = setTimeout(() => { if (D && !D.moved) { D.held = 1; S.fullT = 1; Sound.play('hum', .7); } }, 380); awake(); });
  const up = () => { if (!D) return; clearTimeout(D.h); if (!D.moved && !D.held) { const q = toWorld(D.x, D.y); poke(near(S.pn.tx)); } S.fullT = 0; D = S.down = null; awake(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', e => e.preventDefault());
  let kf = 0; canvas.addEventListener('keydown', e => { const k = e.key, m = { ArrowLeft: [-.5, 0], ArrowRight: [.5, 0], ArrowUp: [0, .3], ArrowDown: [0, -.3] }[k]; if (m) { const l = cam().h * 11 * S.w / S.h; S.pn.tx = clamp(S.pn.tx + m[0], -l, l); S.pn.ty = clamp(S.pn.ty + m[1], .7, 2.6); } else if (k === ' ') { if (!e.repeat) poke(near()); } else if (k === 'Enter') { if (!e.repeat) { kf = !kf; S.fullT = kf ? 1 : 0; } } else return; e.preventDefault(); awake(); });
  window.Nothing = { S, H, C, live, tick, draw, poke, camera, sizeP, ready: false };
  if (!window.Sound) window.Sound = { play() { }, tick() { } };
  Promise.all([H.load(min(S.w, S.h) * min(2, devicePixelRatio) < 1000 && !window.FILM ? 1.3 : 1), document.fonts.load('600 45px Afacad').catch(() => 0)]).then(() => { board(); window.Nothing.ready = true; if (!hand) say('Drag the X-ray over them. Tap to give them a nudge, hold to see everything.'); if (calm) { S.auto = 0; } live.wake(); }).catch(e => { console.error(e); document.body.classList.add('still'); });
})();
