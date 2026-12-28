/* main.js - the page: camera, lamps, fingers, who comes to the window, and what is played when. */
(() => {
  'use strict';
  const $ = i => document.getElementById(i), cv = $('c'), root = document.documentElement, Q = new URLSearchParams(location.search), HAND = Q.has('hand'), calm = matchMedia('(prefers-reduced-motion: reduce)'), { mix, clamp, sm, ACTS } = window.Film, { CW, CH, GH } = window.World.size;
  let gl = null; try { gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: HAND }); } catch (_) { }
  const PHONE = Q.has('phone') || (Math.min(innerWidth, innerHeight) < 600 && !Q.has('film')), asp0 = () => innerWidth / Math.max(1, innerHeight), kindOf = () => { const a = asp0(); return a > 1.2 ? 0 : a > .8 ? 1 : 2; };
  let shape = 0, cols, rows, wc, FW, X, TOP, WD = null, live = null, view = {}, cells, names = null;
  const S = { t: 0, act: 0, at: .25, k: 0, want: 0, fl: null, cell: [0, 0], at2: null, pan: [0, 0], herd: 0, idle: 0, turn: [0, 0], tw: [0, 0], woke: [], round: 0, tour: 0, asleep: false, night: 1, hi: 0, zoom: 1 };
  /* ---- who lives where ---- */
  let lv, tg, base, paint, tvs, bytes, film, off;
  function build() {
    shape = kindOf(); [cols, rows, wc] = [[48, 30, 24], [40, 36, 18], [30, 48, 12]][shape]; FW = cols + 2 * wc; X = cols * CW / 2; TOP = GH + rows * CH; lv = new Float32Array(FW * rows); tg = new Float32Array(FW * rows); paint = new Float32Array(FW * rows); tvs = new Float32Array(FW * rows); base = new Float32Array(FW * rows); bytes = new Uint8Array(FW * rows); cells = new Uint8Array(FW * rows * 4);
    off = document.createElement('canvas'); off.width = FW; off.height = rows; film = off.getContext('2d', { willReadFrequently: true }); let s = 5; const r = () => (s = s * 48271 % 2147483647) / 2147483647, n = names.length;
    for (let y = 0; y < rows; y++) for (let x = 0; x < FW; x++) { const i = y * FW + x; base[i] = r(); let id = 0, t = 0; for (; t < 40; t++) { id = 1 + Math.floor(r() * (n - 1)); let ok = true; for (let dy = -3; dy <= 0 && ok; dy++) for (let dx = -4; dx <= 4 && ok; dx++) { const X2 = x + dx, Y2 = y + dy; if (X2 < 0 || X2 >= FW || Y2 < 0 || (!dy && dx >= 0)) continue; const o = cells[(Y2 * FW + X2) * 4]; if (o === id || (Math.abs(dx) < 3 && dy > -2 && names[o].slice(0, -1) === names[id].slice(0, -1))) ok = false; } if (ok) break; } const q = r(), m = q < .30 ? 0 : q < .50 ? 1 : q < .76 ? 2 : 3; cells.set([id, m * 60, r() < .5 ? 255 : 0, Math.floor(r() * 255)], i * 4); }
    S.hero = [wc + Math.round(cols * .53), Math.round(rows * (shape === 2 ? .50 : .46))]; cells.set([0, 0, 255, 0], (S.hero[1] * FW + S.hero[0]) * 4); if (S.cell[0] + S.cell[1] === 0 || S.cell[0] >= FW || S.cell[1] >= rows) S.cell = S.hero.slice(); WD.build(cols, rows, wc, cells); fit();
  }
  const idAt = c => cells[(c[1] * FW + c[0]) * 4];
  /* ---- camera: it stays level like a view camera, so walls stay upright; it flies through the court and turns to face the wall it goes to ---- */
  function fit() { const W = cv.width || 1, H = cv.height || 1, a = W / H, land = a > 1.2, tx = land ? .72 : a > .8 ? .56 : .37, ty = Math.max(tx / a, land ? .36 : .5), tx2 = ty * a, D = X * 2 / ((land ? .675 : a > .8 ? .80 : .94) * 2 * tx2), Hv = ty * D * 2; view = { W, H, a, ty0: ty, D, ey: land ? 27 : 30, cy: mix(TOP * .5, Hv * .5, .0) + (land ? -1.5 : a > .8 ? -1 : 1.5), ty1: land ? .385 : a > .8 ? .46 : .60, zn: land ? 1.94 : a > .8 ? 2.2 : Math.max(1.94, 1.18 / (.60 * a) - 1.6) }; if (!land && Hv < TOP * 1.14) { const k = TOP * 1.14 / Hv; view.D *= k; } }
  function spot(c, px = 0, py = 0) { const s = (c[0] - wc + .5) * CW - X, y = GH + c[1] * CH + 1.40 + py, q = s + px; if (c[0] < wc) return { p: [-X, y, -X - q], n: [1, 0], r: [0, -1] }; if (c[0] >= wc + cols) return { p: [X, y, q - X], n: [-1, 0], r: [0, 1] }; return { p: [q, y, 0], n: [0, 1], r: [1, 0] }; }
  function camera() {
    const k = S.k, W0 = view, dn = W0.D * S.zoom, z = Math.exp(mix(Math.log(dn), Math.log(W0.zn * (S.push || 1)), k)), qn = Math.pow(W0.zn * (S.push || 1) / dn, .92), p = clamp((1 - Math.pow(z / dn, .92)) / (1 - qn)), T = spot(S.cell, S.pan[0] + S.slide[0], S.pan[1] + S.slide[1]), dr = calm.matches || S.script ? 0 : 1, zn = W0.zn * (S.push || 1);
    const near = Math.pow(p, 6), ox = S.turn[0] * mix(3.2, .055, near) + dr * Math.sin(S.t * .11) * mix(1.4, .03, near), oy = S.turn[1] * mix(2.2, .04, near) + dr * Math.sin(S.t * .083 + 1) * mix(.7, .02, near), side = T.n[0] !== 0, P0 = [(S.ex || 0), W0.ey, dn], P1 = [T.p[0] + T.n[0] * zn, T.p[1], T.p[2] + T.n[1] * zn]; let e;
    if (side) { const c = [T.p[0] + T.n[0] * X * .95, T.p[1], mix(T.p[2], W0.D * .42, .35)], a = (1 - p) * (1 - p), b = 2 * p * (1 - p), d = p * p; e = [0, 1, 2].map(i => P0[i] * a + c[i] * b + P1[i] * d); } else e = P0.map((v, i) => mix(v, P1[i], p));
    const u = sm(k / .42), L = [mix(0, T.p[0], u), mix(W0.cy, T.p[1], u), mix(0, T.p[2], u)]; let fx = L[0] - e[0], fz = L[2] - e[2]; if (k > .9) { const w = sm((k - .9) / .1), l = Math.hypot(fx, fz); fx = mix(fx / l, -T.n[0], w); fz = mix(fz / l, -T.n[1], w); } const l = Math.hypot(fx, fz) || 1, F = [fx / l, 0, fz / l], R = [-F[2], 0, F[0]], dist = Math.max(.2, (L[0] - e[0]) * F[0] + (L[2] - e[2]) * F[2]), ty = Math.exp(mix(Math.log(W0.ty0), Math.log(W0.ty1), sm((k - .25) / .65))) * (S.lens || 1);
    const E2 = [e[0] + R[0] * ox, e[1] + oy, e[2] + R[2] * ox]; return { e: E2, F, R, tx: ty * W0.a, ty, sx: -ox / dist, sy: (L[1] - E2[1]) / dist, W: W0.W, H: W0.H, z, p, k, time: S.t, cell: [S.cell[0], S.cell[1]], gain: mix(2.1, .68, sm((k - .18) / .5)), hi: S.hi, open: sm((k - .72) / .24), foc: mix(W0.D, 5, sm((k - .3) / .6)), exposure: mix(1.24, 1.16, k), bloom: mix(.052, .035, k), thr: 0, edge: sm((k - .8) / .2) * .32, moon: MOON() };
  }
  const MOON = () => { const a = shape === 0 ? [-.40, .335, -1] : shape === 1 ? [-.30, .42, -1] : [-.155, .60, -1], l = Math.hypot(...a); return [...a.map(v => v / l), shape === 0 ? .030 : .034]; };
  /* ---- pictures of the visited flat: on twos, like puppets on a film stage ---- */
  const wantRoom = {}; window.BD = { small(o) { this.S = o; }, fac(o) { this.F = o; }, court(o) { this.C = o; }, room(n, o) { wantRoom[n](o); } };
  const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = () => { s.remove(); ok(); }; s.onerror = no; document.head.append(s); });
  const have = new Map(); function fetchRoom(n) { if (WD.rooms && WD.rooms.has(n)) return Promise.resolve(); if (have.has(n)) return have.get(n); const p = new Promise((ok, no) => { wantRoom[n] = o => WD.takeRoom(n, o).then(ok, no); script(`data/room_${n}.js`).catch(no); }).finally(() => have.delete(n)); have.set(n, p); return p; }
  const pl = { name: null, seq: null, i: 0, t: 0, cur: 0 };
  function puppets(dt) {
    const near = S.k > .30, n = names[idAt(S.cell)]; if (!near) { S.hi = Math.max(0, S.hi - dt * 4); if (!S.hi) pl.name = null; return; } const r = WD.rooms && WD.rooms.get(n); if (!r) { S.hi = 0; return; } if (pl.name !== n) { pl.name = n; pl.seq = null; pl.t = 0; S.hi = 0; }
    const F = r.frames, idx = f => F.indexOf(f), id = F.filter(f => f[0] === 'i'), tr = F.filter(f => f[0] === 't'), wv = F.filter(f => f[0] === 'w'), rate = n === 'hero' ? 5 : 6; let f; pl.t += dt;
    if (S.pose) f = S.pose(F); else if (pl.seq) { const j = Math.floor(pl.t * 11); if (j >= pl.seq.length) { pl.seq = null; pl.t = 0; f = id[0]; } else f = pl.seq[j]; } else f = id[Math.floor(pl.t * rate) % id.length];
    if (pl.ask) { pl.ask = false; const hold = Array(7).fill(tr[tr.length - 1]), W = []; for (let q = 0; q < 4; q++) for (const w of wv) W.push(w, n === 'hero' ? w : w); if (pl.seq && pl.t * 11 > tr.length) { const s = pl.seq; pl.seq = [...hold.slice(0, 3), ...W, ...tr.slice().reverse()]; pl.t = 0; } else if (!pl.seq) { pl.seq = [...tr.flatMap(x => [x, x]), ...hold, ...W, ...tr.slice().reverse()]; pl.t = 0; } }
    if (WD.show(n, Math.max(0, idx(f)))) S.hi = Math.min(1, S.hi + dt * 3);
  }
  /* ---- lamps ---- */
  const E = { W: 0, H: 0, F: 0, look: [0, 0] };
  function lampsStep(dt) {
    E.W = X * 2; E.H = rows * CH; E.F = FW * CW / 2; film.setTransform(1, 0, 0, 1, 0, 0); film.globalAlpha = 1; film.fillStyle = '#000'; film.fillRect(0, 0, FW, rows); film.setTransform(1 / CW, 0, 0, 1 / CH, FW / 2, 0); if (S.play) S.play(film, E); const d = film.getImageData(0, 0, FW, rows).data, nr = S.k > .5 ? sm((S.k - .5) / .35) : 0; let n = 0, nx = 0; const up = 1 - Math.exp(-dt / .045), dn = 1 - Math.exp(-dt / .055), hc = S.cell;
    for (let y = 0; y < rows; y++) for (let x = 0; x < FW; x++) {
      const i = y * FW + x, b = base[i]; let v = Math.max(sm((d[i * 4] / 255 - .20) / .52), tvs[i] = b < (x < wc || x >= wc + cols ? .10 : .024) && ((b * 9999 + S.t * .021) % 1) > .3 ? .16 + b * 2.6 : 0, paint[i]);
      if (nr > 0 && Math.abs(x - hc[0]) < 7 && Math.abs(y - hc[1]) < 6 && !S.script) { const q = (S.t * (.6 + b * .4) + b * 97) % 7.2, on = q < 3.9 || q > 5.2; v = Math.max(v, on ? nr : 0); if (x === hc[0] && y === hc[1]) v = S.dark > 0 ? 0 : 1; } v *= S.night; if (S.force) v = S.force(x, y, v, b, nr);
      if (v > .5 !== tg[i] > .5) { n++; nx += x; } if (paint[i] > 0) paint[i] = Math.max(0, paint[i] - dt * .20); tg[i] = v; lv[i] += (v - lv[i]) * (v > lv[i] ? up : dn); bytes[i] = lv[i] * 255; }
    S.clicks = n; S.clickAt = n ? nx / n / FW * 2 - 1 : 0; S.dark = Math.max(0, (S.dark || 0) - dt);
  }
  const slow = () => calm.matches ? .35 : 1; S.slide = [0, 0];
  function step(dt) {
    S.t += dt; S.at += dt * slow(); S.idle += dt; const A = ACTS[S.act]; if (S.at > A.len && !S.script) { S.at = 0; S.act = (S.act + 1) % ACTS.length; if (!S.act) S.round++; }
    if (S.fl) { const f = S.fl; f.t += dt; const u = clamp(f.t / f.T); S.k = mix(f.a, f.b, u * u * u * (u * (u * 6 - 15) + 10)); if (u >= 1) S.fl = null; }
    for (const i of [0, 1]) { S.slide[i] *= Math.exp(-dt * 5); S.turn[i] += (S.tw[i] - S.turn[i]) * (1 - Math.exp(-dt * 3.2)); } lampsStep(dt); puppets(dt);
  }
  function draw() { WD.lamps(bytes); S.cam = camera(); WD.draw(S.cam); }

  /* ---- what a visitor can do ---- */
  const say = $('say'), back = $('back'), snd = $('snd'); let hush = 0;
  function tell(s, ms = 4200) { if (!say) return; clearTimeout(hush); if (s) say.textContent = s; say.classList.toggle('quiet', !s); if (s && ms) hush = setTimeout(() => say.classList.add('quiet'), ms); }
  const wake = () => { S.idle = 0; if (S.asleep) { S.asleep = false; S.act = 0; S.at = 0; S.night = 1; } live && live.wake(); };
  function fly(to, T) { S.want = to; if (calm.matches) { S.k = to; S.fl = null; cv.classList.remove('cut'); void cv.offsetWidth; cv.classList.add('cut'); } else S.fl = { a: S.k, b: to, t: 0, T: T || (to ? 4.6 : 3.8) * (.45 + .55 * Math.abs(to - S.k)) }; root.classList.toggle('near', !!to); if (back) back.hidden = !to; }
  function pick(cx, cy) { const c = S.cam; if (!c) return null; const u = cx / innerWidth * 2 - 1, v = 1 - cy / innerHeight * 2, a = u * c.tx + c.sx, d = [c.F[0] + c.R[0] * a, v * c.ty + c.sy, c.F[2] + c.R[2] * a], e = c.e; let t = d[2] < 0 ? -e[2] / d[2] : 1e9, s = e[0] + d[0] * t; const tw = d[0] > 0 ? (X - e[0]) / d[0] : (-X - e[0]) / d[0]; if (tw > 0 && tw < t) { t = tw; const z = e[2] + d[2] * t; s = d[0] > 0 ? X + z : -X - z; } return [s, e[1] + d[1] * t]; }
  const cellAt = p => { if (!p) return null; const c = Math.floor((p[0] + X) / CW) + wc, r = Math.floor((p[1] - GH) / CH); return c >= 0 && c < FW && r >= 0 && r < rows ? [c, r] : null; };
  function light(p, q, v, rad) { const U = a => (a[0] + X) / CW + wc - .5, Y = a => (a[1] - GH) / CH - .5, x0 = U(p), y0 = Y(p), x1 = U(q), y1 = Y(q), dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy; if (L > 900) return; for (let r = Math.max(0, Math.floor(Math.min(y0, y1) - rad - 1)); r <= Math.min(rows - 1, Math.max(y0, y1) + rad + 1); r++) for (let c = Math.max(0, Math.floor(Math.min(x0, x1) - rad - 1)); c <= Math.min(FW - 1, Math.max(x0, x1) + rad + 1); c++) { const t = L ? clamp(((c - x0) * dx + (r - y0) * dy) / L) : 0, d = Math.hypot(c - x0 - dx * t, r - y0 - dy * t), k = clamp(rad + .5 - d) * v, i = r * FW + c; if (k > paint[i]) paint[i] = k; } }
  const LINES = ['Somebody is coming.', 'Yes, yes. I heard you.', 'I am missing my cue.', 'Good night.']; let knocks = 0;
  function knock() { if (S.dark > 0) return; knocks++; if (window.Snd) Snd.knock(); tell(LINES[Math.min(3, knocks - 1)], 3200); if (knocks > 3) { knocks = 0; S.dark = 3.4; pl.seq = null; } else pl.ask = true; }
  function visit(cell, by) { if (S.want && cell[0] === S.cell[0] && cell[1] === S.cell[1]) return knock(); tell(''); const near = S.want; knocks = 0; S.dark = 0; if (near) { const d = cell[0] - S.cell[0], e = cell[1] - S.cell[1]; if (Math.abs(d) < 4 && Math.abs(e) < 4) S.slide = [S.slide[0] - d * CW, S.slide[1] - e * CH]; } S.cell = cell; S.pan = [0, 0]; const go = by !== 'tour'; S.tour = go ? 0 : 1; fetchRoom(names[idAt(cell)]).then(() => { if (go && S.want && S.cell === cell) { const w = () => { if (S.cell !== cell || !S.want) return; if (S.fl) return setTimeout(w, 150); knock(); }; setTimeout(w, 250); } }).catch(e => console.warn('flat', e)); fly(1); }
  function home() { if (!S.want) return; S.tour = 0; S.dark = 0; fly(0); tell('Draw on the walls, or knock on a window.', 3600); }

  /* ---- start ---- */
  async function boot() { WD = window.World(gl, { small: PHONE }); await Promise.all([script('data/small.js'), script('data/fac.js'), script('data/court.js')]); names = BD.S.names; await WD.takeSmall(BD.S); await WD.takeFac(BD.F); build(); await WD.takeCourt(BD.C); BD.S = BD.F = BD.C = null; S.play = (c, e) => ACTS[S.act].draw(c, e, S.at); }
  window.Block = { S, pl, boot, step, draw, fit, camera, fetchRoom, visit, home, knock, light, cellAt, pick, get W() { return WD; }, get view() { return view; }, get grid() { return { cols, rows, wc, FW, cells, names, X, TOP }; }, paint: () => paint, lv: () => lv };
  if (HAND) { root.classList.add('ready'); cv.style.transition = 'none'; cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; return; }
  const fail = () => { root.classList.add('still'); tell('This browser cannot open the windows. Here is a picture of them.', 0); }; if (!gl) return fail();
  let ready = 0, born = 1e12; const coarse = matchMedia('(pointer: coarse)').matches; Object.defineProperty(window.Block, 'ready', { get: () => ready });
  const P = new Map(); let down = null, spread = 0;
  boot().then(() => {
    live = window.Live({ canvas: cv, maxDpr: 2, maxPixels: +Q.get('px') || (coarse || PHONE ? .82e6 : 2.1e6), busy: () => ready < 2 || !!S.fl || performance.now() - born < 2500,
      resize() { if (kindOf() !== shape) { S.k = S.want = 0; S.fl = null; root.classList.remove('near'); back.hidden = true; S.cell = [0, 0]; build(); } else { fit(); } if (ready > 1) { step(0); draw(); } },
      frame(dt) {
        if (ready < 2) { if (!WD.compiled()) return true; for (let i = 0; i < 20; i++) step(1 / 30); draw(); ready = 2; born = performance.now(); root.classList.add('ready'); S.at = .25; S.idle = 0; tell(coarse ? 'Draw on the walls. Tap a window to knock.' : 'Draw on the walls. Click a window to knock.', 6000); setTimeout(() => fetchRoom('hero').catch(() => 0), 1500); return true; }
        step(dt); draw(); if (window.Snd) Snd.follow(S);
        if (!S.want && S.round === 0 && S.act === 3 && S.at > 1 && S.idle > 20 && !S.toured) { S.toured = true; visit(S.hero.slice(), 'tour'); tell('This is where the horse lives.', 5000); }
        if (S.tour) { S.tour += dt; if (S.tour > 6.6 && !S.tk) { S.tk = 1; pl.ask = true; } if (S.tour > 13) { S.tk = 0; home(); } }
        if (S.want && !S.tour && S.idle > 45) home(); if (S.idle > 62 && !S.want && !S.fl && S.act === 4 && S.at > 6.6) S.night = 0; if (S.night === 0 && S.act !== 4) { S.asleep = true; tell('They have gone to bed. Touch the walls to wake them.', 0); return false; } return true;
      }, lost: fail }); Object.assign(window.Block, { live }); live.wake();
  }).catch(e => { console.warn(e); fail(); });
  cv.addEventListener('pointerdown', e => { if (e.button || ready < 2) return; e.preventDefault(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch (_) { } const was = S.asleep; wake(); if (was) tell('Draw on the walls, or knock on a window.', 4000); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { const [a, b] = [...P.values()]; spread = Math.hypot(a[0] - b[0], a[1] - b[1]); down = null; S.drag = false; return; } down = { x: e.clientX, y: e.clientY, p: pick(e.clientX, e.clientY), moved: false }; if (S.tour) S.tour = 0; if (!S.want && down.p) light(down.p, down.p, 1, e.pointerType === 'mouse' ? 1 : 1.25); });
  cv.addEventListener('pointermove', e => {
    if (ready < 2) return; const m = e.pointerType === 'mouse'; if (m) S.tw = [(e.clientX / innerWidth - .5) * 1.6, (.5 - e.clientY / innerHeight) * 1.6]; E.look = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; if (P.has(e.pointerId)) P.set(e.pointerId, [e.clientX, e.clientY]);
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > spread * 1.22 && !S.want) { const c = cellAt(pick((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); spread = 1e9; if (c) visit(c, 'pinch'); } else if (d < spread * .8 && S.want) { spread = 0; home(); } return; }
    if (!S.cam || (S.asleep && m)) return; const q = pick(e.clientX, e.clientY); if (down) { if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true; if (!down.moved) return; S.idle = 0; if (S.want) { S.drag = true; const w = 4.4 * S.cam.tx; S.pan = [-clamp((e.clientX - down.x) / innerWidth * 2, -1, 1) * w * .8, clamp((e.clientY - down.y) / innerHeight * 2, -1, 1) * 2.4]; } else { const L = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const o of L.length ? L : [e]) { const z = pick(o.clientX, o.clientY); if (z && down.p) light(down.p, z, 1, m ? 1 : 1.25); down.p = z; } } }
    else if (m && !S.want && q) { S.idle = Math.min(S.idle, 30); light(S.hov || q, q, .8, .55); } S.hov = q; live && live.wake(); });
  const up = e => { P.delete(e.pointerId); if (!down) { S.drag = false; return; } const d = down; down = null; if (S.drag) { S.drag = false; const n = (v, u) => Math.abs(v) > u && e.type !== 'pointercancel' ? Math.sign(v) : 0, c = [clamp(S.cell[0] + n(S.pan[0], Math.min(CW * .34, 4.4 * S.cam.tx * .8 * .36)), 0, FW - 1), clamp(S.cell[1] + n(S.pan[1], CH * .30), 0, rows - 1)]; const p = S.pan; S.pan = [0, 0]; if (c[0] !== S.cell[0] || c[1] !== S.cell[1]) { visit(c, 'drag'); } S.slide = [S.slide[0] + p[0], S.slide[1] + p[1]]; return; } if (e.type === 'pointercancel') return; if (!d.moved) { const c = cellAt(pick(e.clientX, e.clientY)); if (c) visit(c, 'tap'); else if (S.want) home(); } S.hov = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('pointerleave', () => { S.hov = null; S.tw = [0, 0]; });
  let wh = 0; cv.addEventListener('wheel', e => { e.preventDefault(); if (ready < 2 || !S.cam) return; wake(); const n = performance.now(); if (n - wh < 700 || Math.abs(e.deltaY) < 4) return; wh = n; if (e.deltaY < 0 && !S.want) { const c = cellAt(pick(e.clientX, e.clientY)); if (c) visit(c, 'wheel'); } else if (e.deltaY > 0) home(); }, { passive: false });
  const K = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  cv.addEventListener('keydown', e => { if (ready < 2) return; const k = K[e.key]; if (k) { e.preventDefault(); wake(); S.tour = 0; const c = [clamp(S.cell[0] + k[0], 0, FW - 1), clamp(S.cell[1] + k[1], 0, rows - 1)]; if (S.want) { if (c[0] !== S.cell[0] || c[1] !== S.cell[1]) visit(c, 'key'); } else { S.cell = c; const m = [(c[0] - wc + .5) * CW - X, GH + (c[1] + .5) * CH]; light(m, m, 1, .6); } } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (e.repeat) return; wake(); visit(S.want ? S.cell : S.cell.slice(), 'key'); } });
  addEventListener('keydown', e => { if (e.key === 'Escape') { wake(); home(); } });
  back.onclick = () => { wake(); home(); cv.focus({ preventScroll: true }); }; snd.onclick = () => { const on = snd.getAttribute('aria-pressed') !== 'true'; snd.setAttribute('aria-pressed', on); snd.textContent = on ? 'Sound on' : 'Sound off'; wake(); if (window.Snd) Snd.power(on); };
})();
