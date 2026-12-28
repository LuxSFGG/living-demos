/* Halloran Vey: one opal, carried through one day. This file moves things; glass.js draws them.
   The stone's colour is worked out, not painted: each patch mirrors one direction of the room and passes one
   colour, which shifts towards blue as it leans (Bragg's law). */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), root = document.documentElement, all = s => [...document.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const hint = $('hint'), gyro = $('gyro'), loupe = $('loupe');
  // shape: half-width, half-height, dome, base. pat: cells across, metric (0 round .. 1 square), jitter, stretch, warp.
  // hue: middle wavelength and spread. milk: haze. rock: ironstone seams.
  const STONES = {
    ferry: { fleck: 5, name: 'Night Ferry', kind: 'black opal, harlequin', pattern: 'Harlequin', ct: '6.42 ct', price: '£4,200', more: 'red to green as it rolls left', shape: [1, .80, .46, .17], pat: [11, 1, .62, 1, .12], hue: [592, 84], base: [.010, .017, .040], milk: .012, rock: 0, fire: 1.75, seed: 3 },
    water: { fleck: 4, name: 'Low Water', kind: 'crystal opal, rolling flash', pattern: 'A rolling flash', ct: '9.10 ct', price: '£1,850', more: 'one wave, edge to edge', shape: [.80, 1, .52, .20], pat: [6, 2, .9, 1, 0], hue: [545, 92], base: [.060, .135, .175], milk: .06, rock: 0, fire: 1.35, seed: 11 },
    iron: { fleck: 4, name: 'Ironbark', kind: 'boulder opal, ribbon', pattern: 'A ribbon', ct: '14.75 ct', price: '£960', more: 'the seam runs under the brown', shape: [1.03, .70, .36, .20], pat: [7, 0, .9, 3.2, .7], hue: [560, 105], base: [.045, .022, .012], milk: 0, rock: 1, fire: 1.55, seed: 23 },
    frost: { fleck: 9, name: 'First Frost', kind: 'white opal, pinfire', pattern: 'Pinfire', ct: '4.05 ct', price: '£640', more: 'holds its red by candle', shape: [.86, .86, .56, .18], pat: [30, 0, .95, 1, .15], hue: [585, 95], base: [1.15, 1.12, 1.08], milk: .55, rock: 0, fire: 1.75, seed: 41 } };
  const KEYS = Object.keys(STONES), S = { stone: 'ferry', light: 2, lit: true, nm: 236, dim: 1, tab: 'turn' };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  let engine = null;

  function live() {
    const canvas = $('world'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const G = Glass(gl), tiles = {}, notes = {};
    for (const k of KEYS) G.cut(tiles[k] = G.texture(768, 768, gl.RGBA8, null, true), 768, STONES[k]);
    const pencil = k => {                            // what the dealer wrote on the back
      if (notes[k]) return notes[k]; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center'; x.translate(128, 118); x.rotate(-.10);
      x.font = '34px Pen, cursive'; x.fillText(STONES[k].name, 0, -10); x.font = '46px Pen, cursive'; x.fillText(STONES[k].ct, 0, 44); const t = G.texture(c, 0, gl.RGBA8); G.bind(7, t); gl.generateMipmap(G.T2); c.width = 0; return notes[k] = t;
    };

    // ---------- where everything is on the page. Measured on a change of size, never while scrolling. ----------
    let W = 1, H = 1, dpr = 1, wide = false; const seat = [], slot = {}, at = {}, cuts = [];
    const rect = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width, h: r.height, top: r.top + scrollY, bottom: r.bottom + scrollY }; };
    const holds = [1, 2, 3, 4].map(i => $('hold' + (i > 1 ? i : '')));
    function measure() {
      wide = W >= 860 && H > 480;
      holds.forEach((h, i) => { const r = rect(h), m = Math.min(r.w, r.h * (i ? 1 : 1.12)); r.r = m * [wide ? .365 : .40, .31, .275, .215][i]; seat[i] = r; });
      if (!wide && W > H * 1.1) seat[0].r *= .86;
      for (const l of all('.tray label')) { const r = rect(l.querySelector('i')); r.r = Math.min(r.w, r.h) * .46; slot[l.firstElementChild.value] = r; }
      for (const n of ['inside', 'evening', 'judge', 'approval']) at[n] = rect($(n)); at.words = rect(document.querySelector('.inside .words')); at.note = rect($('note')); at.form = rect($('form'));
      for (const c of cuts) carve(c);
    }
    // Copy a headline, letter by letter where the browser has put it, into a mask the opal shows through.
    function carve(c) {
      const el = c.el, r = el.getBoundingClientRect(), pad = 6, k = 2, w = Math.ceil((r.width + pad * 2) * k), h = Math.ceil((r.height + pad * 2) * k); if (w < 4 || h < 4) return;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), st = getComputedStyle(el); x.scale(k, k); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      const m = x.measureText('Hg'), up = m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent), n = el.firstChild, s = n.data, g = document.createRange();
      for (let i = 0; i < s.length; i++) { if (s[i] === ' ') continue; g.setStart(n, i); g.setEnd(n, i + 1); const b = g.getBoundingClientRect(); x.fillText(s[i], b.left - r.left + pad, b.top - r.top + pad + b.height * up); }
      if (c.tex) gl.deleteTexture(c.tex); c.tex = G.texture(cv, 0, gl.RGBA8); G.bind(7, c.tex); gl.generateMipmap(G.T2); cv.width = 0;
      Object.assign(c, { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width / 2 + pad, h: r.height / 2 + pad, tw: 1 / w, th: 1 / h }); el.classList.add('cut');
    }

    // ---------- the light: a window, a lamp, a candle, the moon ----------
    // paper: room, light, colour of the ground. stone: room, light. pool: window or not, size, height.
    const LIGHTS = {
      window: { room: [.585, .675, .80], col: [.375, .315, .185], tint: [.965, .975, .98], sroom: [.34, .38, .43], scol: [1.08, 1.04, 1.0], win: 1, size: 1, z: 300 },
      lamp: { room: [.40, .36, .34], col: [1.75, 1.42, 1.0], tint: [.235, .170, .120], sroom: [.17, .15, .13], scol: [1.40, 1.12, .80], win: 0, size: .95, z: 300 },
      candle: { room: [.62, .56, .60], col: [2.0, 1.22, .62], tint: [.200, .140, .110], sroom: [.085, .062, .055], scol: [1.75, 1.12, .60], win: 0, size: .62, z: 235 },
      moon: { room: [.26, .36, .58], col: [.50, .70, 1.05], tint: [.215, .185, .20], sroom: [.055, .075, .13], scol: [.52, .68, 1.0], win: 1, size: 1, z: 300 } };
    const which = () => S.light === 0 ? 'window' : !S.lit ? 'moon' : S.light === 1 ? 'lamp' : 'candle';
    const flat = l => [...l.room, ...l.col, ...l.tint, ...l.sroom, ...l.scol, l.win, l.size, l.z]; let eve = flat(LIGHTS[which()]); const day = flat(LIGHTS.window);
    const big = innerWidth >= 860, lamp = { x: big ? 1.18 : 1.02, y: big ? -1.12 : -1.36, tx: big ? 1.18 : 1.02, ty: big ? -1.12 : -1.36, sun: [0, 0], live: 1, smoke: 0 };

    // ---------- the moving parts ----------
    let rx = 0, ry = 0, tx = 0, ty = 0, vx = 0, vy = 0, flip = 0, flipTo = 0, touched = false, born = -1, clock = 0, energy = 7, lastY = 0, speed = 0, d1 = 0, d2 = 0, swap = null, lens = 0, lensTo = 0, lx = .2, ly = .12, quiet = false;
    const hand = { x: -999, y: -999, on: 0, to: 0 }, press = Array.from({ length: 8 }, () => ({ x: 0, y: 0, z: 0, w: 0, held: false })); let slotNo = 0, disorder = 0, test = null, testT = 0;
    const fold = { open: calm ? 1 : 0, close: 0, to: 0 };
    const MAX = .66, wake = (e = 5) => { energy = Math.max(energy, e); L.wake(); };

    // ---------- the fingerprint ----------
    const RN = 120, ringPx = new Uint8Array(RN * 4), ringTex = G.texture(RN, 1, gl.RGBA8); let fire = null, seen = new Uint8Array(RN), ringDirty = true, fireKey = '';
    gl.texParameteri(G.T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(G.T2, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const hue = w => { const g = (m, s) => Math.exp(-(((w - m) / s) ** 2)); return [g(632, 44) * 1.3 + g(422, 22) * .34 + g(587, 17) * .3, g(535, 37) * .95 + g(587, 17) * .16, g(465, 34) * 1.1 + g(505, 22) * .24]; };
    function survey() {                                // the colour the stone sends to the eye when leaned towards each of 120 sides
      const key = S.stone + which(); if (fireKey === key) return; fireKey = key; const s = STONES[S.stone], a = G.sample(s), n = a.length / 4; fire = [];
      const l = which() === 'window' || which() === 'moon' ? [-.42, .5] : [.55, .6];
      for (let i = 0; i < RN; i++) { const th = i / RN * 6.2832, cx = Math.cos(th) * .5, cy = -Math.sin(th) * .5, c = [0, 0, 0];
        for (let j = 0; j < n; j++) { const fx = (a[j * 4] / 255 - .5) * 1.02 + cx * 1.05, fy = (a[j * 4 + 1] / 255 - .5) * 1.02 + cy * 1.05, k = 2 / (1 + fx * fx + fy * fy), z = k - 1; if (z < .05) continue; const dx = fx * k / z - l[0], dy = fy * k / z - l[1], lit = Math.exp(-(dx * dx + dy * dy) * 1.25) * a[j * 4 + 3] / 255, w = (s.hue[0] + (a[j * 4 + 2] / 255 - .5) * 2 * s.hue[1]) * (1 - .55 * (1 - z) * .6), h = hue(w); for (let q = 0; q < 3; q++) c[q] += h[q] * lit; }
        fire.push(c.map(v => v / n)); }
      const top = Math.max(...fire.map(c => Math.max(...c))); fire = fire.map(c => { const m = Math.max(...c); return [...c.map(v => v / (m + 1e-5) * (.55 + .45 * m / top)), m / top]; }); seen.fill(0); ringDirty = true;
    }
    function look(a) { if (!fire) return; const i = Math.floor((((a / 6.2832) % 1) + 1) % 1 * RN); for (let d = -3; d <= 3; d++) { const j = (i + d + RN) % RN; if (!seen[j]) { seen[j] = 1; ringDirty = true; } } }
    function ringUp() {
      if (!ringDirty) return; ringDirty = false; let n = 0, good = 0; for (let i = 0; i < RN; i++) { const f = fire[i]; if (seen[i]) { n++; if (f[3] > .24) good++; } for (let q = 0; q < 3; q++) ringPx[i * 4 + q] = seen[i] ? 3 + 252 * Math.min(1, f[q]) : 0; ringPx[i * 4 + 3] = 255 * f[3]; }
      G.bind(3, ringTex); gl.texSubImage2D(G.T2, 0, 0, 0, RN, 1, gl.RGBA, gl.UNSIGNED_BYTE, ringPx);
      const p = Math.round(n / RN * 100), g = Math.round(good / RN * 100); $('turnsay').textContent = !n ? (touch ? 'Roll a finger round the stone.' : 'Move the pointer round the stone.') : p < 99 ? `${p}% of the way round` : g > 97 ? 'Colour from every side. This is a good one.' : `Colour from ${g}% of its sides. No two stones draw the same ring.`;
    }

    // ---------- drawing ----------
    const arr2 = (a, b) => new Float32Array([...a, ...b]);
    const V = v => [v[0], v[1], v[2]];
    let scene = null;
    function lights(p, forStone) {                     // [0] is above the dawn line, [1] below it
      const u = p.u, A = scene.top, B = day, r = forStone ? 9 : 0, c = forStone ? 12 : 3; const pa = scene.lampTop, pb = scene.sunLow;
      gl.uniform3fv(u.uPos, arr2([pa[0], pa[1], A[17]], [pb[0], pb[1], 300])); gl.uniform3fv(u.uCol, arr2(A.slice(c, c + 3), B.slice(c, c + 3))); gl.uniform3fv(u.uRoom, arr2(A.slice(r, r + 3), B.slice(r, r + 3))); if (u.uTint) gl.uniform3fv(u.uTint, arr2(A.slice(6, 9), B.slice(6, 9)));
      const sz = Math.max(W * .62, H * .52), lean = scene.d2 > 0 ? lamp.sun : [0, 0]; gl.uniform4fv(u.uPool, arr2([A[15], A[15] > .5 ? sz : Math.min(W, 900) * A[16], ...lean], [1, sz, 0, 0])); gl.uniform1f(u.uDawn, scene.dawn); gl.uniform2f(u.uView, W, H); gl.uniform1f(u.uTime, clock);
    }
    function drawStone(key, x, y, r, a, b, extra = 0, isMain = true, ground = 1) {
      if (r < 2 || y < -r * 2 || y > H + r * 2 || x < -r * 2 || x > W + r * 2) return;
      const s = STONES[key], p = G.stone, u = p.u; gl.useProgram(p.p); lights(p, true); G.bind(0, tiles[key]); gl.uniform1i(u.uT, 0); G.bind(4, pencil(key)); gl.uniform1i(u.uNote, 4);
      b += extra; const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); gl.uniformMatrix3fv(u.uR, false, [cb, sa * sb, -ca * sb, 0, ca, sa, sb, -sa * cb, ca * cb]);
      gl.uniform4f(u.uBox, x, y, r * 1.9, r * 1.9); gl.uniform4f(u.uShape, ...s.shape); gl.uniform2f(u.uHue, ...s.hue); gl.uniform3f(u.uBase, ...s.base); gl.uniform1f(u.uMilk, s.milk); gl.uniform1f(u.uRock, s.rock); gl.uniform1f(u.uFireK, s.fire); gl.uniform1f(u.uSheetK, s.pat[1] > 1.5 ? 1 : 0);
      gl.uniform1f(u.uOut, ground); gl.uniform1f(u.uDim, isMain ? scene.dim : 1); gl.uniform4f(u.uLens, lx, ly, .50, isMain ? lens : 0); G.quad();
    }
    function parcel(x, y, r, f, band, over, hx, hy, turned = 0) {
      const p = G.parcel, u = p.u; gl.useProgram(p.p); lights(p, false); G.bind(1, G.paper); gl.uniform1i(u.uPaper, 1); G.bind(2, G.gobo); gl.uniform1i(u.uGobo, 2); gl.uniform1f(u.uBreeze, scene.breeze);
      gl.uniform4f(u.uBox, x, y, r * hx / .8, r * hy / .8); gl.uniform4f(u.uFold, ...f); gl.uniform1f(u.uOver, over); gl.uniform1f(u.uShadow, 1); gl.uniform1f(u.uBand, band); gl.uniform1f(u.uTurn, turned); G.quad();
    }
    function draw() {
      const s = scene; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (s.inside < .999) {
        gl.disable(gl.BLEND); let p = G.bench, u = p.u; gl.useProgram(p.p); lights(p, false); G.bind(0, tiles.water); G.bind(1, G.paper); G.bind(2, G.gobo); gl.uniform1i(u.uT, 0); gl.uniform1f(u.uFleck, STONES[S.stone].fleck * (wide ? 1.4 : 1)); gl.uniform1i(u.uPaper, 1); gl.uniform1i(u.uGobo, 2); gl.uniform1f(u.uBreeze, s.breeze);
        { const n = s.i === 3 ? at.form : at.note; gl.uniform4f(u.uCalm, n.x, n.y - s.y, n.w / 2, n.h / 2); } gl.uniform1f(u.uScroll, s.y); gl.uniform1f(u.uFire, s.fire * (1 - lens * .6)); gl.uniform1f(u.uDark, s.dawn > s.sy ? (s.d2 > 0 && S.light ? 1 : 0) : 0); gl.uniform3f(u.uStone, s.sx, s.sy, s.sr); gl.uniform3f(u.uSpin, ry * 1.7 + .10, rx * 1.7 - .06, .31 + s.roll * .16); gl.uniform2f(u.uHue, ...STONES[S.stone].hue); gl.uniform4f(u.uSheet, wide ? .275 : .5, wide ? .735 : -1, seat[0].y - H * .1, Math.max(H * .92, 560)); G.quad(); gl.enable(gl.BLEND);
        const h = seat[0], hy = h.y - s.y, op = 1 - s.open; if (hy > -H * .6 && s.d1 < .9) { const g = s.r0 / h.r; parcel(h.x, hy, h.r * g, [op, op, 0, 0], .60, 0, wide ? 1.36 : 1.24, wide ? 1.34 : 1.22, .055);
          if (wide && s.open > .5) { const T = G.tool, v = T.u; gl.useProgram(T.p); gl.uniform2f(v.uView, W, H); const z = h.r * .82; gl.uniform4f(v.uBox, h.x - h.r * 1.42, hy + h.r * 1.02, z, z * .62); gl.uniform1f(v.uTurn, -.42 + 3.14159); gl.uniform3f(v.uKey, .95, .92, .85); gl.uniform3f(v.uSoft, .55, .63, .75); G.quad(); } }
        const f = seat[3], fy = f.y - s.y; if (fy < H * 1.6) parcel(f.x, fy, f.r * s.near, s.fold, .42, 0, wide ? 2.05 : 1.95, 2.12, -.05);
        const q = seat[2], qy = q.y - s.y; if (qy > -q.h && qy < H + q.h) { survey(); ringUp(); p = G.print; u = p.u; gl.useProgram(p.p); gl.uniform2f(u.uView, W, H); gl.uniform4f(u.uBox, q.x, qy, q.r * 1.64, q.r * 1.64); G.bind(3, ringTex); gl.uniform1i(u.uRing, 3); gl.uniform1f(u.uLeanA, Math.atan2(rx, ry) / 6.2832); gl.uniform1f(u.uInk, clamp(Math.hypot(rx, ry) * 5 - .3, 0, 1)); gl.uniform3f(u.uText, ...(S.light ? [1, .83, .64] : [.06, .14, .32])); G.quad(); }
        if (s.d1 < .5) for (const k of KEYS) { if (k === S.stone && !swap || swap && (k === swap.a || k === swap.b)) continue; const t = slot[k]; drawStone(k, t.x, t.y - s.y, t.r, rx * .8, ry * .8, 0, false); }
        const tr = Math.max(0, 1 - s.shut);
        if (swap) { const k = ease(swap.t), o = s.y0 ? slot : null, A = o && o[swap.a], B = o && o[swap.b], arc = Math.sin(k * 3.1416); const go = (key, sl, q) => { const ex = sl ? sl.x : s.sx, ey = sl ? sl.y - s.y : s.sy, er = sl ? sl.r : 0; drawStone(key, mix(s.sx, ex, q) + arc * (sl ? (key === swap.a ? 1 : -1) * 40 : 0), mix(s.sy, ey, q), mix(s.sr, er, q) * (1 + arc * .12), rx, ry, q * 6.2832, true, 1 - .8 * arc); }; go(swap.a, A, k); go(swap.b, B, 1 - k); }
        else drawStone(S.stone, s.sx, s.sy, s.sr * s.near * mix(.82, 1, Math.min(s.open, tr)), rx * tr, ry * tr, s.roll + flip * 3.14159, true, 1 - .6 * Math.min(1, Math.abs(s.roll)));
        if (op > .001 && hy > -H * .6) parcel(h.x, hy, s.r0, [op, op, 0, 0], .60, 1, wide ? 1.36 : 1.24, wide ? 1.34 : 1.22, .055);
        if (s.shut > .001) parcel(f.x, fy, f.r * s.near, s.fold, .42, 1, wide ? 2.05 : 1.95, 2.12, -.05);
        if (s.d2 > .72 && S.light && s.lampTop[1] > -200 && s.lampTop[1] < s.dawn + 40) { p = G.flame; u = p.u; gl.useProgram(p.p); const z = Math.min(104 * (wide ? 1.35 : 1), seat[1].r * .92) * (.3 + .7 * ease((s.d2 - .72) / .28)); gl.uniform2f(u.uView, W, H); gl.uniform1f(u.uTime, clock); gl.uniform4f(u.uBox, s.lampTop[0], s.lampTop[1], z, z); gl.uniform1f(u.uLive, lamp.live * (1 - .0 * s.breeze)); gl.uniform1f(u.uSmoke, S.light === 2 ? lamp.smoke : 0); gl.uniform1f(u.uKind, S.light === 2 ? 1 : 0); G.quad(); }
      } else { gl.clearColor(0, 0, 0, 1); }
      if (s.inside > .002) {
        const p = G.inside, u = p.u; gl.useProgram(p.p); gl.uniform2f(u.uView, W, H); gl.uniform1f(u.uTime, clock); gl.uniform1f(u.uIn, s.inside); gl.uniform1f(u.uScale, s.ball); gl.uniform1f(u.uNm, S.nm); gl.uniform1f(u.uDisorder, disorder); gl.uniform1f(u.uScroll, s.y - at.inside.top); gl.uniform2f(u.uLean, ry * 2.1 + s.drift, rx * 2.1 + s.drift * .6); gl.uniform2f(u.uMid, W / 2, H / 2);
        gl.uniform4fv(u.uTouch, new Float32Array(press.flatMap(t => [t.x, t.y, t.z, t.w]))); const w = at.words; gl.uniform4f(u.uCalm, w.x, w.y - s.y, w.w / 2, w.h / 2); G.quad();
      }
      const p = G.inlay, u = p.u; let on = false;
      for (const c of cuts) {
        const y = c.y - s.y; if (!c.tex || y < -c.h || y > H + c.h) continue; if (!on) { on = true; gl.useProgram(p.p); lights(p, true); gl.uniform1i(u.uMask, 3); gl.uniform1i(u.uT, 0); G.bind(0, tiles.ferry); gl.uniform3f(u.uSpin, ry * .9 + .05, rx * .9, 0); gl.uniform3f(u.uHand, hand.x, hand.y, hand.on); gl.uniform2f(u.uHue, 575, 90); }
        G.bind(3, c.tex); gl.uniform4f(u.uBox, c.x, y, c.w, c.h); gl.uniform2f(u.uTexel, c.tw, c.th); gl.uniform1f(u.uPale, c.kind === 'pale' || c.kind === 'dusk' && S.light ? 1 : 0); gl.uniform1f(u.uAlpha, c.first ? s.words : 1); G.quad();
      }
    }

    // ---------- the day, from the scroll position ----------
    function stage() {
      const y = scrollY, vh = innerHeight, s = {}; s.y = y; s.breeze = clamp(energy / 2.5, 0, 1);
      s.d1 = ease(((y + vh - at.inside.top) / vh - .36) / .50); s.d2 = ease((y - seat[1].y + vh * (wide ? 1.24 : 1.30)) / (vh * .74)); s.words = 1 - ease(s.d1 * 2.2);
      s.inside = ease((s.d1 - .48) / .34) * (1 - ease((s.d2 - .34) / .40)); s.ball = 27 * Math.pow(wide ? 1.35 : 1, 1) * Math.pow(.05, 1 - ease((s.d1 - .40) / .60)) * Math.pow(.05, ease(s.d2 / .8)); s.drift = (y - at.inside.top) / vh * .55;
      // which seat the stone is in, and how far it has rolled between two
      const c = y + vh / 2, ys = seat.map(q => q.y); let i = s.d2 > 0 || s.d1 >= 1 ? 1 : 0, off = 0; s.roll = 0;
      if (i) { i = c < (ys[1] + ys[2]) / 2 ? 1 : c < (ys[2] + ys[3]) / 2 ? 2 : 3; for (const [a, b, dirA, dirB] of [[1, 2, 1, -1], [2, 3, -1, 1]]) if (i === a || i === b) { const f = (c - ys[a]) / (ys[b] - ys[a]); if (f > 0 && f < 1) { if (i === a && f < .5) off = dirA * ease((f - .33) / .17); else if (i === b && f >= .5) off = dirB * (1 - ease((f - .50) / .22)); } } }
      const q = seat[i], big = 2.3 * Math.hypot(W, H); s.i = i; s.r0 = seat[0].r; let X = q.x, Y = q.y - y, R = q.r; const out = off * (off > 0 ? W - q.x + q.r * 1.9 : q.x + q.r * 1.9); if (off) { X += out; s.roll = calm ? 0 : out / q.r; }
      const dive = i === 0 ? s.d1 : i === 1 && s.d2 < 1 ? 1 - s.d2 : 0; if (dive > 0) { R = q.r * Math.pow(big / q.r, dive); const k = ease(dive * 1.3); X = mix(X, W / 2, k); Y = mix(clamp(Y, -H, H * 2), H / 2, k); }
      s.sx = X; s.sy = Y; s.sr = R; s.y0 = i === 0;
      s.open = ease(fold.open); s.shut = clamp(fold.close * 4, 0, 1); const z = fold.close * 4; s.fold = [ease(z), ease(z - 1), ease(z - 2), ease((z - 3) * 1.4)]; s.near = i === 3 ? 1 + .62 * ease((z - 1.2) / 2.4) : 1;
      s.dawn = at.approval.top + vh * .16 - y; s.top = s.d2 > 0 || s.d1 >= 1 ? eve : day; s.dim = i === 2 ? S.dim : 1;
      const e1 = seat[1], e2 = seat[2], k = ease(((c - e1.y) / (e2.y - e1.y) - .3) / .4), off2 = wide ? [-1.95, -1.35] : [1.0, -1.42];
      const l = [mix(e1.x + lamp.x * e1.r, e2.x + (wide ? 1.62 : off2[0]) * e2.r, k), mix(e1.y + lamp.y * e1.r, e2.y + off2[1] * e2.r, k) - y]; s.lamp = l;
      s.lampTop = s.top === day ? [seat[0].x, seat[0].y - y + 10] : !wide && eve[15] < .5 ? [(i < 2 ? e1.x + lamp.x * e1.r : e2.x + off2[0] * e2.r) + out, (i < 2 ? e1.y + lamp.y * e1.r : e2.y + off2[1] * e2.r) - y] : eve[15] > .5 ? [mix(e1.x, e2.x, k) + lamp.sun[0] * 200, mix(e1.y, e2.y, k) - y - lamp.sun[1] * 200] : l; s.sunLow = [seat[3].x - (wide ? W * .06 : 0), seat[3].y - y - 40];
      const show = i === 0 ? 1 - ease(s.d1 * 3) : i === 1 ? ease((s.d2 - .75) / .25) : 1; s.fire = show * (1 - Math.abs(off)) * s.open * (1 - s.shut) * (i === 1 || i === 2 ? (S.light === 0 ? .8 : S.lit ? .75 : .35) * mix(.25, 1, s.dim) : .85) * (swap ? Math.abs(1 - 2 * swap.t) : 1);
      return s;
    }

    function frame(dt, now) {
      clock += dt; energy -= dt; if (born < 0) born = now; const y = scrollY, dy = y - lastY; lastY = y; speed = mix(speed, clamp(dy / dt / 2600, -1, 1), .25);
      const k = r => calm ? 1 : 1 - Math.exp(-dt * r); let more = energy > 0;
      if (fold.open < 1) { fold.open = Math.min(1, fold.open + dt / 1.25); more = true; }
      if (fold.close !== fold.to) { fold.close = calm ? fold.to : fold.to > fold.close ? Math.min(fold.to, fold.close + dt / 2.3) : Math.max(fold.to, fold.close - dt / 1.3); more = true; if (fold.close === fold.to) sealed(fold.to === 1); }
      if (!touched && !calm) { const t = now - born - .8, a = Math.max(0, 1 - t / 5.5); if (t > 0 && a > 0) { tx = Math.sin(t * 1.5) * .50 * a; ty = Math.sin(t * 1.1 + .6) * .30 * a; more = true; } }
      if (test === 'turn') { testT += dt; const a = testT * 1.45; tx = Math.cos(a) * .5; ty = Math.sin(a) * .5; more = true; if (a > 6.6) { test = null; tx = ty = 0; mark(); } }
      if (test === 'dim') { testT += dt; S.dim = testT < 2.6 ? 1 - ease(testT / 2.4) * .94 : ease((testT - 3.4) / 1.6) * .94 + .06; $('dim').value = S.dim * 100; more = true; if (testT > 5.1) { test = null; mark(); } }
      const lean = calm ? 0 : speed * .55; rx = mix(rx, ty - lean, k(8)); ry = mix(ry, tx, k(8)); flip = mix(flip, flipTo, k(5.5)); if (Math.abs(flip - flipTo) < .002) flip = flipTo; else more = true;
      if (Math.abs(rx - ty) + Math.abs(ry - tx) + Math.abs(speed) > .003) more = true;
      if (swap) { swap.t += dt / .75; more = true; if (swap.t >= 1 || calm) swap = null; }
      const goal = flat(LIGHTS[which()]); eve = eve.map((v, i) => { const g = goal[i], n = i >= 15 ? (i === 15 ? g : mix(v, g, k(6))) : mix(v, g, k(6)); if (Math.abs(n - g) > .003) more = true; return n; });
      const lit = S.lit ? 1 : 0; if (lamp.live !== lit) { lamp.live = mix(lamp.live, lit, k(lit ? 6 : 14)); if (Math.abs(lamp.live - lit) < .01) lamp.live = lit; more = true; } if (lamp.smoke > 0) { lamp.smoke -= dt / 3.2 * 1.4; more = true; } lamp.x = mix(lamp.x, lamp.tx, k(14)); lamp.y = mix(lamp.y, lamp.ty, k(14));
      lens = mix(lens, lensTo, k(9)); if (Math.abs(lens - lensTo) > .004) more = true; else lens = lensTo; hand.on = mix(hand.on, hand.to, k(hand.to ? 10 : 2.4)); if (Math.abs(hand.on - hand.to) > .01) more = true;
      if (scene && scene.inside < .5) letGo(); let wild = 0; for (const t of press) { t.z = mix(t.z, t.held ? 1 : 0, k(t.held ? 12 : 4)); if (t.z < .004) t.z = 0; t.w = Math.max(0, t.w * Math.exp(-dt * .30) - dt * .05); wild = Math.max(wild, t.w); if (t.z || t.w) more = true; }
      if (wild > .5 !== quiet) { quiet = wild > .5; say(); }
      scene = stage(); if (scene.i === 2 && fire && Math.hypot(tx, ty) > .2 && Math.hypot(rx, ry) > .2) look(Math.atan2(rx, ry));
      const hy = holds[1]; handle.style.transform = `translate(${lamp.x * seat[1].r}px,${lamp.y * seat[1].r}px)`; handle.hidden = S.light === 0; top_.style.opacity = scene.words;
      draw(); return more;
    }

    const top_ = $('top'), handle = document.createElement('div'); handle.className = 'handle'; handle.setAttribute('aria-hidden', 'true'); holds[1].append(handle);
    const L = Live({ canvas, maxDpr: 2, maxPixels: touch ? 1.5e6 : 2.1e6, frame, lost() { root.classList.remove('live'); all('.cut').forEach(e => e.classList.remove('cut')); engine = null; },
      resize(w, h, d) { W = w; H = h; dpr = canvas.width / w; measure(); scene = stage(); draw(); } });
    root.classList.add('live'); measure();
    for (const el of all('[data-cut]')) cuts.push({ el, kind: el.dataset.cut, first: el.tagName === 'H1' });
    document.fonts.ready.then(() => { for (const k in notes) { gl.deleteTexture(notes[k]); delete notes[k]; } measure(); wake(); });
    new ResizeObserver(() => { measure(); wake(1); }).observe(document.body);
    addEventListener('scroll', () => wake(3.5), { passive: true });
    if (scrollY > innerHeight * .5) fold.open = 1;

    // ---------- hands ----------
    const turn = (x, y) => { const l = Math.hypot(x, y), m = l > MAX ? MAX / l : 1; tx = x * m; ty = y * m; touched = true; if (test === 'turn') { test = null; mark(); } wake(4); }, hush = () => { hint.style.opacity = 0; };
    const stoneAt = (x, y) => { const s = scene; return s && s.inside < .5 && Math.hypot((x - s.sx) / s.sr, (y - s.sy) / s.sr / .9); };
    const insideNow = () => scene && scene.inside > .6;
    function poke(x, y, down) {                       // a finger on the spheres
      let t = press[slotNo]; if (down || !t.held) { const was = t, now = performance.now(), again = now - (was.t || 0) < 1500 ? was.w * .92 : 0; slotNo = (slotNo + 1) % 8; t = press[slotNo]; Object.assign(t, { x, y, held: true, z: 0, w: again, fast: again ? was.fast : 0, run: 0, t: now }); wake(6); return; }
      const now = performance.now(), d = Math.hypot(x - t.x, y - t.y), v = d / Math.max(8, now - t.t); t.t = now; t.fast = mix(t.fast || 0, v, .3); if (t.fast > (touch ? .45 : .9)) t.w = Math.min(1, t.w + d * (touch ? .0032 : .0011) * Math.min(2, t.fast)); t.x = x; t.y = y;
      t.run = (t.run || 0) + d; if (t.run > 110 && t.w > .2) { t.run = 0; const w = t.w; t.held = false; slotNo = (slotNo + 1) % 8; Object.assign(press[slotNo], { x, y, held: true, z: .8, w: w * .8, t: now, fast: t.fast }); } wake(6);
    }
    const letGo = () => { for (const t of press) t.held = false; };
    addEventListener('pointermove', e => {
      hand.x = e.clientX; hand.y = e.clientY; if (e.pointerType !== 'mouse') return; hand.to = 1; clearTimeout(hand.t); hand.t = setTimeout(() => { hand.to = 0; wake(1.5); }, 900);
      if (insideNow()) { poke(e.clientX, e.clientY); if (!calm) turn((e.clientX / W - .5) * .9, (e.clientY / H - .5) * .7); return; }
      if (dragLamp) return; const s = scene; if (!s) return; const q = s.i === 2 ? 1.5 : 3;
      if (s.i === 2) { const dx = (e.clientX - s.sx) / s.sr, dy = (e.clientY - s.sy) / s.sr; if (Math.hypot(dx, dy) < 2.6) turn(dx * .42, dy * .42); }
      else turn(.46 * Math.tanh((e.clientX - s.sx) / W * q), .40 * Math.tanh((e.clientY - s.sy) / H * 2.6));
      if (lensTo && stoneAt(e.clientX, e.clientY) < 1.4) { lx = (e.clientX - s.sx) / s.sr; ly = -(e.clientY - s.sy) / s.sr; } hush();
    }, { passive: true });
    document.addEventListener('pointerleave', () => { letGo(); hand.to = 0; wake(2); });
    // fingers: the page still scrolls up and down; sideways rolls the stone
    let drag = null, dragLamp = null;
    addEventListener('touchstart', e => { const t = e.touches[0]; hand.x = t.clientX; hand.y = t.clientY; hand.to = 1; wake(4); if (insideNow() && !e.target.closest('input,button,a')) poke(t.clientX, t.clientY, true); }, { passive: true });
    addEventListener('touchmove', e => { const t = e.touches[0]; hand.x = t.clientX; hand.y = t.clientY; if (insideNow() && press[slotNo].held) poke(t.clientX, t.clientY); wake(4); }, { passive: true });
    for (const n of ['touchend', 'touchcancel']) addEventListener(n, () => { letGo(); hand.to = 0; wake(4); });
    for (const h of holds) {
      h.addEventListener('touchstart', e => { if (dragLamp) return; const t = e.touches[0]; drag = { x: t.clientX, y: t.clientY, tx, ty, lx, ly, moved: 0 }; hush(); }, { passive: true });
      h.addEventListener('touchmove', e => { if (!drag || dragLamp) return; const t = e.touches[0], s = scene, dx = t.clientX - drag.x, dy = t.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
        if (s.i === 2) turn((t.clientX - s.sx) / s.sr * .42, (t.clientY - s.sy) / s.sr * .42); else if (lensTo && s.i === 0) { lx = clamp(drag.lx + dx / s.sr, -1, 1); ly = clamp(drag.ly - dy / s.sr, -.9, .9); touched = true; wake(4); } else turn(drag.tx + dx / s.sr * .75, drag.ty + dy / s.sr * .75); }, { passive: true });
      for (const n of ['touchend', 'touchcancel']) h.addEventListener(n, () => { drag = null; rest = null; });
      let px = 0, py = 0; h.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; }); h.addEventListener('click', e => { if (e.target === handle || Math.hypot(e.clientX - px, e.clientY - py) > 9) return; if (fold.to === 1) return open_(); if (stoneAt(e.clientX, e.clientY) < 1.05) over(); });
    }
    const over = () => { touched = true; flipTo += flipTo % 2 ? -1 : 1; if (lensTo) api.lens(false); hush(); wake(5); };
    holds[0].addEventListener('keydown', e => { const d = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (d) { e.preventDefault(); turn(tx + d[0], ty + d[1]); hush(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); over(); } });
    handle.addEventListener('pointerdown', e => { e.preventDefault(); handle.setPointerCapture(e.pointerId); dragLamp = { x: e.clientX, y: e.clientY, lx: lamp.tx, ly: lamp.ty, moved: 0 }; });
    handle.addEventListener('pointermove', e => { if (!dragLamp) return; const q = seat[1], dx = e.clientX - dragLamp.x, dy = e.clientY - dragLamp.y; dragLamp.moved = Math.max(dragLamp.moved, Math.hypot(dx, dy)); const mx = Math.max(.6, q.w / 2 / q.r - .3), my = Math.max(.6, q.h / 2 / q.r - .35); lamp.tx = clamp(dragLamp.lx + dx / q.r, wide ? -mx * 1.5 : -mx, mx); lamp.ty = clamp(dragLamp.ly + dy / q.r, -my, my); wake(4); });
    for (const n of ['pointerup', 'pointercancel']) handle.addEventListener(n, e => { if (dragLamp && dragLamp.moved < 8 && n === 'pointerup') snuff(); dragLamp = null; });
    // by the window there is nothing to hold, so any drag beside the stone moves the sun
    const sunny = e => { if (S.light === 0 || !S.lit) { const q = seat[1]; lamp.sun = [clamp((e.clientX - q.x) / q.w * .9, -.45, .45), clamp(-(e.clientY + scrollY - q.y) / q.h * .7, -.3, .3)]; } }; holds[1].addEventListener('pointermove', sunny);

    // phone tilt, measured from however the phone is being held; that resting angle follows slowly
    let rest = null, got = 0;
    function tilt(e) {
      if (e.gamma == null || drag || calm || test) return;
      let x = e.gamma, y = e.beta; const o = (screen.orientation && screen.orientation.angle) || window.orientation || 0; if (o === 90) [x, y] = [y, -x]; else if (o === 270 || o === -90) [x, y] = [-y, x]; else if (Math.abs(o) === 180) { x = -x; y = -y; }
      if (!rest || Math.abs(x - rest[0]) > 60 || Math.abs(y - rest[1]) > 60) rest = [x - tx * 32, y - ty * 32]; rest[0] += (x - rest[0]) * .004; rest[1] += (y - rest[1]) * .004;
      const a = (x - rest[0]) / 32, b = (y - rest[1]) / 32; if (Math.abs(a - tx) + Math.abs(b - ty) < .012) return;
      if (++got > 4) { turn(a, b); if (got === 40) hush(); }
    }
    const D = window.DeviceOrientationEvent;
    if (D && touch && !calm) {
      addEventListener('deviceorientation', tilt); hint.textContent = 'Tilt or roll it. Tap to turn it over';
      // iPhone sends nothing until it is asked, and it may only be asked from a tap.
      if (typeof D.requestPermission === 'function') setTimeout(() => { if (got) return; gyro.hidden = false; hint.classList.add('up');
        gyro.onclick = () => D.requestPermission().catch(() => {}).finally(() => { gyro.hidden = true; hint.classList.remove('up'); }); }, 700);
    } else hint.textContent = touch ? 'Roll it. Tap to turn it over' : 'Move to tilt it. Click to turn it over';

    function snuff() { S.lit = !S.lit; if (!S.lit) lamp.smoke = 1.4; snuffWords(); wake(6); }
    const api = {
      live: L, over, snuff, press, S,
      stone(k, from) { if (k === from) return; swap = { a: from, b: k, t: 0 }; flip = flipTo = 0; fireKey = ''; if (fold.to === 1) open_(); wake(5); },
      light() { S.lit = true; lamp.smoke = 0; fireKey = ''; wake(5); },
      lens(on) { lensTo = on ? 1 : 0; if (on) { lx = .22; ly = .10; flipTo = 0; } loupe.setAttribute('aria-pressed', on); loupe.textContent = on ? 'Put it away' : 'Use the loupe'; wake(4); },
      test(n) { test = test === n ? null : n; testT = 0; S.dim = 1; $('dim').value = 100; if (n === 'turn' && test) seen.fill(0), ringDirty = true; if (calm && test) { if (n === 'turn') { seen.fill(1); ringDirty = true; } test = null; } mark(); wake(5); },
      get testing() { return test; }, wake, fold(on) { fold.to = on ? 1 : 0; flipTo = 0; tx = ty = 0; touched = true; wake(5); }, lensOn: () => !!lensTo, get scene() { return scene; }, sides() { survey(); return fire.filter(f => f[3] > .24).length / RN; }
    };
    wake(); return api;
  }

  // ---------- the page ----------
  const colourName = w => w < 400 ? 'too short to see' : w < 440 ? 'violet' : w < 490 ? 'blue' : w < 505 ? 'blue-green' : w < 565 ? 'green' : w < 590 ? 'yellow' : w < 622 ? 'orange' : w < 715 ? 'red' : 'too long to see';
  const css = w => { const g = (m, s) => Math.exp(-(((w - m) / s) ** 2)), c = [g(632, 44) * 1.3 + g(422, 22) * .34 + g(587, 17) * .3, g(535, 37) * .95 + g(587, 17) * .16, g(465, 34) * 1.1 + g(505, 22) * .24]; return `rgb(${c.map(v => Math.round(28 + 227 * Math.min(1, v))).join(' ')})`; };
  function say() {
    const w = S.nm * 2.37, n = colourName(w), off = n.startsWith('too'); let wild = engine ? Math.max(...engine.press.map(t => t.w)) : 0;
    $('nmsay').textContent = wild > .5 ? 'Out of order: no colour, no value. Wait, it grows back.' : off ? `${S.nm} millionths of a millimetre: ${n}. Dead glass.` : `${S.nm} millionths of a millimetre across: ${n}.`; $('nm').style.setProperty('--bead', css(w)); $('nm').setAttribute('aria-valuetext', `${S.nm} nanometres, ${n}`);
  }
  function words() { const s = STONES[S.stone]; $('n-name').textContent = s.name; $('n-kind').textContent = s.kind; $('n-ct').textContent = s.ct; $('n-price').textContent = s.price; $('n-more').textContent = s.more; $('wanted').value = S.stone; $('patsay').textContent = `${s.pattern}. That is ${s.name}.`; }
  function pick(k) { const was = S.stone; if (k === was) return; S.stone = k; document.querySelector(`.tray input[value=${k}]`).checked = true; words(); all('.hold .still').forEach(i => i.src = `stones/${k}.webp`); if (engine) engine.stone(k, was); }
  function snuffWords() { const b = $('snuff'); b.hidden = S.light === 0; b.textContent = S.light === 2 ? (S.lit ? 'Blow out the candle' : 'Light the candle') : S.lit ? 'Switch off the lamp' : 'Switch on the lamp'; }
  function mark() { all('[data-test]').forEach(b => b.setAttribute('aria-pressed', S.tab === b.dataset.test)); }
  function sealed(shut) { $('label').classList.toggle('on', shut); $('send').textContent = shut ? 'Open it again' : 'Fold it up and send it'; }
  function open_() { $('label').classList.remove('on'); $('said').textContent = ''; engine.fold(false); }

  KEYS.forEach(k => $('wanted').add(new Option(`${STONES[k].name}, ${STONES[k].price}`, k)));
  $('stones').addEventListener('change', e => pick(e.target.value)); $('wanted').addEventListener('change', e => pick(e.target.value));
  document.querySelector('.switch').addEventListener('change', e => { S.light = +e.target.value; S.lit = true; root.dataset.light = S.light; $('lightdo').textContent = ['move the sun across it', 'drag the lamp round the stone', 'drag the candle round the stone'][S.light]; snuffWords(); if (engine) engine.light(); });
  $('snuff').onclick = () => engine && engine.snuff(); loupe.onclick = () => engine && engine.lens(!engine.lensOn());
  $('nm').addEventListener('input', e => { S.nm = +e.target.value; say(); if (engine) engine.wake(4); });
  $('dim').addEventListener('input', e => { const v = +e.target.value; if (engine && engine.testing) engine.test(engine.testing); S.dim = Math.max(.04, v / 100); e.target.value = v; if (engine) engine.wake(3); });
  all('[data-test]').forEach(b => b.onclick = () => { S.tab = b.dataset.test; all('.panel').forEach(p => p.hidden = p.dataset.panel !== S.tab); mark(); if (engine) engine.test(b.dataset.test); });
  $('other').onclick = () => pick(KEYS[(KEYS.indexOf(S.stone) + 1) % 4]);
  $('form').addEventListener('submit', e => {
    e.preventDefault(); if (engine && $('send').textContent.startsWith('Open')) return open_(); const n = $('form').elements.name.value.trim();
    $('label').textContent = `${STONES[S.stone].name}\nfor ${n || 'you'}`; $('said').textContent = 'That is how it would arrive. This is a demo for a fictional firm: nothing was sent and no parcel is coming. Open it again if you like.';
    if (engine) { engine.fold(true); if (innerWidth < 860) $('hold4').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }
  });
  root.dataset.light = 2; words(); say(); snuffWords(); mark();
  try { engine = live(); } catch (err) { console.warn(err); root.classList.remove('live'); }
  if (!engine) hint.classList.add('up');
  window.__demo = { S, get engine() { return engine; } };
})();
