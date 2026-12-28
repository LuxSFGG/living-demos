/* main.js - the reader. One number, `u`, is the whole story: 0 the book is shut, 1 the sea, 2 the town, 3 the room, 4 = 0 again, but in the book on the table in the room.
   It runs both ways and never ends. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), canvas = $('#stage'), B = Book, PI = Math.PI, { mix, ss, add } = B, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, hand = /[?&]hand/.test(location.search), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  let scene = null; try { scene = Scene(canvas); } catch (e) { console.error(e); } if (!scene) { document.body.classList.add('still'); return; }
  const mk = () => ({ t: 0, wob: 0, wv: 0, lit: 1, air: calm ? 0 : 1, look: [0, 0], fear: 0, blink: 0, angry: 0, poke: 0, grab: 0, rise: 0, clock: 0, catBlink: 0, th: 0, nar: 0 });
  const st = [mk(), mk(), mk()], still = Object.assign(mk(), { lit: 1 });
  const S = { u: 0, T: 0, v: 0, t: 0, idle: 0, auto: !hand && !calm, seen: 0, deep: 0, look: [0, 0], aim: [0, 0], drag: null, cb: 0, blinkT: 2.5, kb: 0, kT: 3, grab: 0, grabT: 0, light: 0, w: 1, h: 1, pop: 1, nar: 0, lev: 0, hues: !hand };
  const F1 = [B.AT[0], B.AT[1] + B.lift, B.AT[2]], RM = B.R;
  // how the reader sits: where to look (x, y, z), how much must fit (half width, half height), how steep, how far round
  const VIEW = { wide: [[.27, .34, -.05, 1.50, .90, .43, 0], [0, .53, -.10, 1.72, .98, .37, 0], [0, .66, -.10, 1.72, 1.10, .30, 0], [0, .42, -.12, 1.50, .82, .46, 0]], tall: [[.36, .50, 0, 1.0, 1.5, .52, 0], [0, .72, 0, 1.10, 1.5, .44, 0], [0, .82, -.05, 1.08, 1.5, .36, 0], [0, .62, -.05, 1.08, 1.4, .50, 0]] };
  const E = t => t * t * t * (t * (t * 6 - 15) + 10), mod4 = u => ((u % 4) + 4) % 4;
  let cam = null;
  function camera(u) {
    const a = canvas.width / canvas.height, k = clamp((a - .75) / .7, 0, 1), i = Math.floor(u), f = E(u - i), V = [0, 1, 2, 3, 4, 5, 6].map(j => { const at = q => mix(VIEW.tall[q % 4][j], VIEW.wide[q % 4][j], k); return mix(at(i), at(i + 1), f); }), fov = mix(.66, .56, k), ty = Math.tan(fov / 2), d = Math.max(V[3] / (ty * a), V[4] / ty) * (S.near || 1), dive = clamp(u - 3, 0, 1), s = Math.pow(RM, dive < .5 ? 2 * dive * dive : 1 - 2 * (1 - dive) * (1 - dive)), z = (1 - s) / (1 - RM), O = F1.map(x => x * z);
    const pt = V[5] - S.look[1] * .035 + (S.py || 0), yw = V[6] + S.look[0] * .055 + (S.ya || 0), e = [Math.sin(yw) * Math.cos(pt) * d, Math.sin(pt) * d, Math.cos(yw) * Math.cos(pt) * d], at = [V[0], V[1], V[2]];
    return { s, at: add(O, at, s), eye: add(O, add(at, e), s), fov, focus: add(O, [0, .35, 0], s) };
  }
  const N = scene.N, A = scene.panels, tmp = new Float32Array(N * 16);
  // move a range of sheets into its place: p -> s*p + o, turned into the frame X Y Z if there is one
  function place(from, to, set, s, o, fr) { const lev = S.hues ? ((S.lev + set) % 3 + 3) % 3 : 0, cat = B.spreads[2].cat, L = B.leafs; for (let p = from; p < to; p++) { const i = p * 16, j = (set * N + p) * 16; A[j + 12] = tmp[i + 12]; A[j + 13] = tmp[i + 13]; A[j + 15] = s; A[j + 14] = !lev ? 0 : p >= cat[0] && p < cat[1] ? lev : p === L.cover || p === L.under || p === L.spine ? lev + 2 : 0; const M = [[tmp[i], tmp[i + 1], tmp[i + 2]], [tmp[i + 4], tmp[i + 5], tmp[i + 6]], [tmp[i + 8], tmp[i + 9], tmp[i + 10]], [tmp[i + 3], tmp[i + 7], tmp[i + 11]]]; for (let c = 0; c < 4; c++) { let v = M[c]; if (fr) v = [0, 1, 2].map(k => fr[0][k] * v[0] + fr[1][k] * v[1] + fr[2][k] * v[2]); for (let k = 0; k < 3; k++) { const x = v[k] * s + (c === 3 ? o[k] : 0); if (c === 3) A[j + k * 4 + 3] = x; else A[j + c * 4 + k] = x; } } } }
  const own = {}; { let k = 0; for (const n of ['sea', 'town', 'room', 'book']) own[n] = [k, k = B.counts[n]]; }
  const LIFT = [0, B.lift, 0], ID = [0, 0, 0];
  function leaves(u) { return [PI * clamp(u, 0, 1), PI * clamp(u - 1, 0, 1), PI * clamp(u - 2, 0, 1), 0]; }
  function build(u) {
    B.target(tmp); still.lamp = st[2].lamp = .06 + .94 * ss(.25, .8, mood(u)); S.lev = Math.floor(S.u / 4 + 1e-6); st[2].nar = still.nar = S.nar; const L = [], a = leaves(u); B.book(a); place(...own.book, 0, 1, ID); L.push(['book', 0]);
    for (let i = 0; i < 2; i++) if (a[i] - a[i + 1] > .012) { B.spread(i, a[i], a[i + 1], st[i]); const n = B.spreads[i].name; place(...own[n], 0, 1, LIFT); L.push([n, 0, a[i] - a[i + 1] < 2.4 && B.pose(a[i], a[i + 1])]); }
    still.look = st[2].look; still.t = S.film ? S.stillT || 0 : st[2].t; still.catBlink = st[2].catBlink; still.air = st[2].air; still.grab = st[2].grab = a[0] - a[1] > 2.8 ? st[0].grab : 0; B.spread(2, PI, 0, still); place(...own.room, 0, 1 / RM, B.AT.map(x => -x / RM)); L.push(['room', 0]);
    if (a[2] > .012) { B.spread(2, a[2], 0, st[2]); place(...own.room, 1, 1, LIFT); const q = B.pose(a[2], 0); L.push(['room', 1, a[2] < 2.4 && q]); B.book([0, 0, 0, 0]); place(...own.book, 1, RM, add(add(add([0, 0, 0], q.b, B.AT[1]), [0, 0, 1], B.AT[2]), LIFT), [q.r, q.nr, [0, 0, 1]]); L.push(['book', 1]); }
    return L;
  }
  function glows(u) { const G = [], a = leaves(u), mo = mood(u), lamp = (s, o, k) => { const y = B.TABLE[1] + .135, lx = .200 - .062 * S.nar, lz = -.105 - .03 * S.nar; G.push([o[0] + lx * s, o[1] + y * s, o[2] + lz * s, .30 * s, 1, .62, .26, .55 * k * mo], [o[0] + lx * s, o[1] + y * s, o[2] + lz * s, .95 * s, 1, .5, .2, .13 * k * mo]); };
    lamp(1 / RM, B.AT.map(x => -x / RM), 1); if (a[2] > 1.6) lamp(1, LIFT, ss(1.6, PI, a[2])); const w = ss(2.2, PI, a[1] - a[2]); if (w > 0) { const k = w * st[1].lit; G.push([0, .16, -.12, .50, 1, .6, .25, .40 * k], [-.40, .74 - .42 * (1 - st[1].rise), -.6, .72, 1, .85, .55, .34 * w], [-.5, .32, -.3, .62, 1, .55, .2, .22 * k], [.5, .32, -.3, .62, 1, .55, .2, .22 * k], [0, .66 - .33 * (1 - st[1].rise), -.24, .30, 1, .8, .5, .30 * k]); } return G; }
  // where the two lamps stand (the big one, and the one in the book), and how strongly they shine into the round
  function lamps(u) { const a = leaves(u), y = B.TABLE[1] + .125, lx = .200 - .062 * S.nar, lz = -.105 - .03 * S.nar, s = 1 / RM; return [[(lx - B.AT[0]) * s, (y - B.AT[1]) * s, (lz - B.AT[2]) * s, 1], [lx, y + B.lift, lz, a[2] > 1.6 ? ss(1.6, PI, a[2]) : 0]]; }
  // the lamp goes down when the town opens, so that its windows can shine
  const MOOD = [.92, .95, .16, .80, .92], mood = u => { const i = Math.floor(u); return mix(MOOD[i], MOOD[i + 1], ss(.25, .9, u - i)); };
  function draw() { const u = mod4(S.u); cam = camera(u); const k = S.look; scene.draw(build(u), cam, [.56 + k[0] * .22 , .74, .40 - k[1] * .16], glows(u), 1, mood(u), lamps(u), st[2].t, calm ? 0 : 1 - Math.sin(PI * clamp(u - 3, 0, 1))); }

  function say() { const u = Math.round(S.T), p = ((u % 4) + 4) % 4, d = Math.floor(S.T / 4 + .001), n = Math.abs(d), W = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']; $('#who').textContent = n ? (d > 0 ? `You are ${W[n] || n} book${n > 1 ? 's' : ''} deep` : `You are ${W[n] || n} book${n > 1 ? 's' : ''} further out than you began`) : ''; $('#hint').textContent = p === 3 ? 'There is a book on the table' : 'Turn the page'; }
  const heard = () => { const p = mod4(Math.round(S.T)); if (p || S.back) Sound.play('page', .8); Sound.tune(p, p ? 1 : .2); };
  function go(d) { const n = Math.round(S.T) + d; if (Math.abs(n - S.u) > 1.9) return; S.T = n; S.idle = 0; S.start = 1; heard(); say(); live.wake(); }
  function tick(dt) {
    S.t += dt; S.idle += dt; const L = k => 1 - Math.exp(-dt * k);
    if (S.idle > 3 && !calm && !hand) S.aim = [.6 * Math.sin(S.t * .61), .3 * Math.sin(S.t * .43) - .15];
    S.look[0] += (S.aim[0] - S.look[0]) * L(6); S.look[1] += (S.aim[1] - S.look[1]) * L(6);
    if (S.drag) { S.v = (S.T - S.u) * 14; S.u += (S.T - S.u) * L(14); } else { const seg = mod4(Math.min(S.u, S.T) + .001), w = S.slow || (seg >= 3 ? 3.0 : 4.3); const n = Math.ceil(dt * 120); for (let i = 0; i < n; i++) { S.v += (w * w * (S.T - S.u) - 2 * w * S.v) * dt / n; S.u += S.v * dt / n; } if (Math.abs(S.T - S.u) < 2e-4 && Math.abs(S.v) < 2e-3) { S.u = S.T; S.v = 0; } }
    if (S.film) { S.u = S.T = S.force; S.v = 0; }
    const u = mod4(S.u), a = leaves(u), air = calm ? 0 : S.rest ? 0 : 1;
    S.blinkT -= dt; if (S.blinkT < 0) { S.cb = 1; S.blinkT = 2.4 + 3 * Math.abs(Math.sin(S.t * 7.3)); } S.cb = Math.max(0, S.cb - dt * 5.5); S.kT -= dt; if (S.kT < 0) { S.kb = 1; S.kT = 3 + 2.4 * Math.abs(Math.sin(S.t * 3.1)); } S.kb = Math.max(0, S.kb - dt * 4);
    S.grabT = Math.max(0, S.grabT - dt); S.gv = (S.gv || 0) + ((S.grabT > 0 ? 1 : 0) - S.grab) * (S.grabT > 0 ? 70 : 14) * dt; S.gv *= Math.exp(-dt * (S.grabT > 0 ? 9 : 6)); S.grab = Math.max(0, S.grab + S.gv * dt);
    st.forEach((s, i) => { const th = a[i] - (a[i + 1] || 0), rate = (th - s.th) / Math.max(dt, 1e-4); const jerk = rate - (s.rate || 0); s.rate = rate; s.th = th; s.wv += (-s.wob * 190 - s.wv * 7) * dt - jerk * .035; s.wob = clamp(s.wob + s.wv * dt, -.35, .35); s.air += (air - s.air) * L(1.5); s.t += dt * Math.max(s.air, .0); s.look = S.look; s.poke *= Math.exp(-dt * 2.2);
      const up = ss(PI * .62, PI * .97, th); s.fear = S.grab; s.angry = S.grab; s.grab = S.grab; s.blink = Math.sin(PI * S.kb); s.catBlink = Math.sin(PI * S.cb); if (i === 1) { const go = th > 2.5 ? 1 : 0; s.rv = (s.rv || 0) + ((go - s.rise) * 60 - (s.rv || 0) * 11) * dt; s.rise = clamp(s.rise + s.rv * dt, 0, 1.08); s.rise = Math.min(s.rise, up * 1.08); s.lit += (((go && !s.dark) ? 1 : 0) - s.lit) * L(go ? 1.5 : 6); s.clock += dt * (s.fast ? 1 + s.fast * 14 : 1) * .6; s.fast = Math.max(0, (s.fast || 0) - dt * .5); } });
    // a shut book does not stay shut: it opens, or, if the reader is on the way out, the room round it folds up
    if (mod4(S.T) === 0 && S.T === S.u && S.start && !S.drag && !hand) { const s = S.seen, b = S.back; go(b ? -1 : 1); S.seen = s; }
    else if (S.auto && !S.drag) { if (!S.start && S.t > .5) { S.T = 1; S.start = 1; heard(); say(); } else if (S.start && S.T === S.u && S.seen < 9) { if (S.idle > (S.seen ? 5.5 : 7)) { S.seen++; S.back = 0; const k = S.seen; go(1); S.seen = k; } if (mod4(S.T) === 1 && S.idle > 2.4 && !S.g1) { S.g1 = 1; S.grabT = 1.8; } if (mod4(S.T) !== 1) S.g1 = 0; } }
    // everything lies still: go to sleep
    const tired = calm ? S.idle > 1 : S.idle > 24; S.rest = tired; return !(tired && S.T === S.u && !S.drag && Math.max(...st.map(s => Math.abs(s.wob) + Math.abs(s.wv) * .02 + s.air * .4)) < .004 && S.grab < .01 && Math.abs(S.aim[0] - S.look[0]) < .002);
  }
  const live = Live({ canvas, maxDpr: 2, maxPixels: window.FILM || 1.7e6, resize(w, h) { S.w = w; S.h = h; S.nar = 1 - clamp((w / h - .7) / .6, 0, 1); }, frame(dt) { const m = tick(dt); draw(); if (!S.on) { S.on = 1; document.body.classList.add('on'); } return m; }, lost() { document.body.classList.remove('on'); document.body.classList.add('still'); } });
  const touched = () => { S.idle = 0; S.seen = 0; live.wake(); };
  function tap(x, y) { const p = mod4(Math.round(S.T)); S.back = 0; if (Math.abs(S.u - S.T) > .3) return; if (p === 1) { S.grabT = 1.7; st[0].poke = x; st[0].wv += .5; S.kT = .9; Sound.play('squeeze', .8); } else if (p === 2) { st[1].dark = !st[1].dark; st[1].fast = 2; st[1].poke = .8; st[1].wv += .4; Sound.play('lamps', .8); if (st[1].dark) setTimeout(() => { st[1].dark = 0; touched(); }, 1500); } else if (p === 3) go(1); else go(1); }
  const pos = e => { S.aim = [clamp(e.clientX / S.w * 2 - 1, -1, 1), clamp(1 - e.clientY / S.h * 2, -1, 1)]; };
  canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; pos(e); touched(); S.drag = { x: e.clientX, y: e.clientY, u: S.T, t: e.timeStamp, moved: 0, base: Math.abs(S.u - S.T) < .02 ? S.T : S.u }; try { canvas.setPointerCapture(e.pointerId); } catch (_) { } });
  canvas.addEventListener('pointermove', e => { if (!e.isPrimary) return; pos(e); touched(); const d = S.drag; if (!d) return; const dx = e.clientX - d.x; if (!d.moved && Math.hypot(dx, e.clientY - d.y) > 9) { d.moved = 1; d.x = e.clientX; $('#hint').classList.add('gone'); return; } if (d.moved) { const k = dx / Math.min(S.w * .62, S.h * 1.05); S.T = clamp(d.base - k * 1.15, Math.floor(d.base - .02), Math.ceil(d.base + .02)); const c = Math.round(S.T); if (d.c !== undefined && c !== d.c) Sound.play('page', .7); d.c = c; } });
  const up = e => { const d = S.drag; if (!d) return; S.drag = null; if (!d.moved) { S.T = Math.round(d.base); if (e.type === 'pointerup') tap(S.aim[0], S.aim[1]); return; } const f = S.T - d.base; S.back = f < 0; S.T = Math.abs(f) > .16 ? (f > 0 ? Math.ceil(S.T - 1e-6) : Math.floor(S.T + 1e-6)) : Math.round(d.base); S.start = 1; if (Math.round(S.T) !== Math.round(d.base)) Sound.tune(mod4(Math.round(S.T)), .5); say(); live.wake(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let wh = 0; canvas.addEventListener('wheel', e => { e.preventDefault(); touched(); const n = performance.now(); if (n - wh < 700 || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 8) return; wh = n; S.back = e.deltaY + e.deltaX < 0; go(S.back ? -1 : 1); }, { passive: false });
  canvas.addEventListener('keydown', e => { const k = e.key; if (['ArrowRight', 'ArrowDown', 'PageDown', 'Enter'].includes(k)) { touched(); S.back = 0; go(1); } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) { touched(); S.back = 1; go(-1); } else if (k === ' ') { touched(); tap(0, 0); } else return; e.preventDefault(); $('#hint').classList.add('gone'); });
  say(); window.Pop = { S, st, live, tick, draw, go, tap, scene, get cam() { return cam; }, camera, ready: true };
  if (calm) { S.u = S.T = 1; st[0].th = PI; S.start = 1; say(); } live.wake();
})();
