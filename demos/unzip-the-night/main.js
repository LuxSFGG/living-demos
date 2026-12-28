/* main.js - the hand on the zip. S.sheets is the pile of coats, the outermost first; behind the last one is the next world, or, behind the fifth, the dark and who sits in it. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), canvas = $('#stage'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, hand = /[?&]hand/.test(location.search), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const still = () => { document.body.classList.remove('on'); document.body.classList.add('still'); };
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.FILM }); if (!gl) { still(); return; }
  const small = Math.min(innerWidth, innerHeight) < 600 && !window.FILM; let land, zip, crowd, cat, film; try { film = Film(gl, { small, samples: small ? 2 : 4, ao: false, sharp: .18 }); if (!film) throw new Error('no float targets'); land = Land(gl, small); zip = Zip(gl); crowd = Crowd(gl, zip); cat = Cat(gl, zip); } catch (e) { console.error(e); still(); return; }
  const FILM = !!window.FILM, NW = 5, TOP = 1.06, TEETH = 116;
  // light of each world on brass and cloth, and what it sends through a gap; the sixth is the dark
  const KEY = [[.62, .74, 1.05], [1.05, 1.0, .92], [1.18, .80, .52], [1.02, .95, 1.02], [.55, .98, 1.0]], OUT = [[.10, .17, .42], [.85, .92, .80], [1.05, .48, .14], [.90, .82, .98], [.10, .78, .86], [.05, .06, .10]];
  const WORDS = ['Night', 'Summer', 'Autumn', 'Winter', 'The bottom of the sea', 'Somebody is in there'];
  const S = { t: 0, idle: 0, sheets: [], next: 1, bursts: [], drag: null, look: [0, 0], aim: [0, 0], sway: [0, 0], cat: null, auto: !hand && !calm, rounds: 0, on: 0, w: 1, h: 1, A: 1, wait: 0, baked: 0 };
  const sheet = (w, o) => Object.assign({ w, rows: new Float32Array(132), gl: new Float32Array(33), gr: new Float32Array(33), vl: new Float32Array(33), vr: new Float32Array(33), s: TOP, v: 0, goal: null, F: 0, z: 0, cap: 9, on: 0, grow: 0, deep: 1, swing: 0, sv: 0, lift: .12, key: KEY[w], inn: OUT[w + 1], burst: 0, roll: 1, heard: 0 }, o);
  S.sheets = [sheet(0, { on: 1, grow: TEETH * 2, deep: 0 })];

  // ---- the cloth lets go: every height has its own spring, held at the slider and pulled along by its neighbours
  const yOf = i => 1.2 - i * .075;
  function open(l, dt) {
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let k = 0; k < n; k++) for (const [g, v, e] of [[l.gl, l.vl, 1], [l.gr, l.vr, -1]]) for (let i = 0; i < 33; i++) {
      const y = yOf(i), d = y - l.s, held = Math.max(0, d) * 1.25; let to = d <= 0 ? 0 : Math.min(l.cap, .30 * d + .30 * d * d); to = mix(to, S.A + .85 + .10 * e, l.F); const w = mix(13, 5.2 + 1.5 * (y + 1.2), l.F), up = i ? g[i - 1] : g[i], dn = i < 32 ? g[i + 1] : g[i];
      v[i] += ((to - g[i]) * w * w - 2 * (l.roll < 1 ? 1.1 : l.F > .3 ? .8 : .42) * w * v[i] + (up + dn - 2 * g[i]) * 620) * h; g[i] += v[i] * h; const top = l.F > .5 ? 9 : held; if (g[i] > top) { g[i] = top; v[i] = Math.min(v[i], 0); } if (g[i] < 0) { g[i] = 0; v[i] = Math.max(0, v[i]); } }
    const yt = 1.19 - l.grow / 2 * .042; for (let i = 0; i < 33; i++) { l.rows[i * 4] = l.gl[i]; l.rows[i * 4 + 1] = l.gr[i]; l.rows[i * 4 + 2] = l.roll; l.rows[i * 4 + 3] = .010 * l.on * ss(yt - .06, yt + .02, yOf(i)); }
  }
  const gone = l => l.goal !== 'up' && l.s < -1.3 && l.gl[32] > S.A + .45 && l.gr[32] > S.A + .45 && l.gl[0] > S.A + .45;
  const wide = l => { let m = 0; for (let i = 0; i < 33; i += 4) m = Math.max(m, l.gl[i] + l.gr[i]); return m; };

  // ---- things that come out
  const KIND = [-1, 0, 1, 2, 3, -1], COUNT = [0, 70, 90, 900, 44, 0];
  function burst(w) { if (KIND[w] < 0) return; S.bursts.push({ w, t: 0, b: (S.bn = (S.bn || 0) + 1) * 211 % 1900 }); if (S.bursts.length > 4) S.bursts.shift(); }

  // ---- the one in the dark. c.t is its clock
  const CT = { open: .35, see: 1.5, out: 2.35, hook: 2.75, back: 3.35, zip: 3.8, len: 1.9 };
  function wakeCat() { S.cat = { t: 0, open: 0, wide: 1, look: [0, 0], x: 0, y: 0, size: 1, near: 0, light: [.2, .7, .8], blink: 0, bt: 1.2, fish: 0 }; }
  function catTick(dt) {
    const c = S.cat; c.t += dt; const t = c.t, tall = clamp((1.1 - S.A) / .5, 0, 1); c.size = mix(.92, .54, tall); c.y = mix(.06, .10, tall); c.near = ss(.6, 2.2, t); c.y += .02 * Math.sin(t * 1.4);
    c.bt -= dt; if (c.bt < 0) { c.blink = 1; c.bt = 2.2 + 2 * Math.abs(Math.sin(t * 5.3)); } c.blink = Math.max(0, c.blink - dt * 6);
    const o = ss(CT.open, CT.open + .32, t) * (1 - .30 * ss(CT.back, CT.back + .5, t) * (1 - ss(CT.zip, CT.zip + .3, t))); c.open = o * (1 - Math.sin(Math.PI * c.blink)); c.wide = mix(.25, .95, ss(CT.see - .3, CT.see + .2, t) * (1 - ss(CT.back, CT.back + .4, t)));
    if (t > CT.hook - .12 && !c.hit) { c.hit = 1; Sound.play('paw', .8); Sound.play('splash', .7, { wait: .08 }); } const f = fish(t), k = 1 - Math.exp(-dt * 9), L = S.idle < 2 && t < CT.see && !hand ? S.aim : f ? [clamp(f.p[0] / .9, -1, 1), clamp((f.p[1] - c.y) / .8, -1, 1)] : [0, clamp(S.sheets[0] ? S.sheets[0].s : 0, -1, 1)]; c.look[0] += (L[0] - c.look[0]) * k; c.look[1] += (L[1] - c.look[1]) * k;
    if (t >= CT.zip && !c.back) { c.back = 1; S.sheets = [0, 1, 2, 3, 4].map(w => { const l = sheet(w, { on: 1, grow: TEETH * 2, deep: 0, s: -1.45, F: 1, z: -.20 * w, burst: 1, roll: .42 }); l.gl.fill(S.A + .9); l.gr.fill(S.A + .9); open(l, 1e-4); return l; }); Sound.play('up', 1); }
    if (c.back) { const q = clamp((t - CT.zip) / CT.len, 0, 1), y = mix(-1.42, TOP, q < .5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q)); S.sheets.forEach((l, i) => { const lag = .21 * i; l.v = (Math.min(TOP + .5, y + lag) - l.s) / dt; l.s = Math.min(TOP + .5, y + lag); l.F = 0; l.cap = Math.max(.10, (S.A > 1 ? .92 * S.A : S.A * 1.05) * (1 - .175 * i)); l.lift = .35; });
      c.y = mix(c.y, c.y + .35, q); if (t > CT.zip + CT.len + .02) { const l = S.sheets[0]; S.sheets = [l]; l.burst = 0; l.roll = 1; l.cap = 9; l.v = 0; l.sv = 2.2; S.next = 1; S.cat = null; S.rounds++; S.wait = 2.6; S.bursts = []; Sound.play('snap', .8); Sound.world(0); say(); } }
  }
  // the goldfish that swims too far out
  function fish(t) { if (t < CT.see - .75 || t > CT.back + .06) return null; const hooked = t > CT.hook, q = t - CT.see; if (!hooked) { const x = mix(1.15, -.05, ss(-.75, 1.15, q)) * Math.min(1, S.A), y = -.34 + .10 * Math.sin(q * 3.4) + .06 * q; return { p: [x, y, .15], d: [-1, .10 * Math.cos(q * 3.4) * 1.2, .22], s: S.A < .9 ? .22 : .30, w: 13 }; } const m = paw(t); if (!m) return null; const p = m.c; return { p: [p[0], p[1] - .10, p[2] - .07], d: [-.55, .8 + .2 * Math.sin(t * 40), .2], s: S.A < .9 ? .22 : .30, w: 46 }; }
  // where the arm is. Out of the dark, over the fish, back; later up the whole zip
  function paw(t) {
    const m = S.A < .9 ? .78 : 1; if (t < CT.zip - .25) { const k = ss(CT.out, CT.hook - .06, t) * (1 - ss(CT.hook + .10, CT.back + .1, t)); if (k < .003) return null; const e = t < CT.hook ? 1 - Math.pow(1 - k, 1.6) : k; return { a: [.50 * m, -2.3, -1.3], b: [mix(.40, .22, e) * m, mix(-1.3, .46, e), mix(-1.5, .75, e)], c: [mix(.34, -.10, e) * m, mix(-1.5, -.22, e) - .10 * Math.sin(Math.PI * ss(CT.hook, CT.back, t)), mix(-1.4, .32, e)], spread: t < CT.hook ? 1 : 0, size: 1.12 * m, curl: t < CT.hook ? .1 : .9 }; }
    const q = t - CT.zip, l = S.sheets[0], y = l && S.cat && S.cat.back ? l.s : -1.42, inn = ss(-.25, .05, q), out = ss(CT.len * .80, CT.len * .98, q), k = inn * (1 - out);
    const u = q > .3 ? 1 : -.62; return { a: [.06, y + (q > .3 ? 1.45 : mix(-.6, 1.45, k)), -1.9], b: [mix(.16, .10, k) * m, y + mix(1.25 * u, .92, k), mix(-1.5, .95, k)], c: [mix(.05, .0, k) * m, y + mix(1.3 * u, -.02, k), mix(-1.7, .20, k)], spread: .5, size: 1.05 * m, curl: .7 };
  }

  // ---- the clock
  function pullDown(l, dt) { // it falls with its own weight, the teeth hold it back
    l.v += (-7.5 - l.v * 2.6) * dt; l.s += l.v * dt; }
  function tick(dt) {
    S.t += dt; S.idle += dt; const L = k => 1 - Math.exp(-dt * k); if (S.idle > 3 && !calm) S.aim = hand ? [0, 0] : [.5 * Math.sin(S.t * .5), .3 * Math.sin(S.t * .37)];
    for (const i of [0, 1]) { S.look[i] += (S.aim[i] - S.look[i]) * L(5); S.sway[i] = S.look[i] * -.045; }
    if (S.cat) catTick(dt);
    const n = S.sheets.length;
    for (let i = 0; i < n; i++) {
      const l = S.sheets[i], was = l.s;
      if (!(S.cat && S.cat.back)) {
        l.z += (-.20 * i - l.z) * L(6); l.deep += (0 - l.deep) * L(1.6);
        const free = i === 0 ? 1 : ss(.35, .9, wide(S.sheets[i - 1])); if (free >= 1 || l.on > 0) { l.on = Math.min(1, l.on + dt * 5); l.grow = Math.min(TEETH * 2 + 2, l.grow + dt * TEETH * 2.6); }
        if (S.drag && S.drag.l === l) { const to = clamp(S.drag.to, -1.6, TOP); l.v = (to - l.s) * 16; l.s += l.v * dt; } else if (l.goal === 'down') { if (l.s > -1.6) pullDown(l, dt); } else if (l.goal === 'up') { l.v += (9 - l.v * 3) * dt; l.s = Math.min(TOP, l.s + l.v * dt); if (l.s >= TOP) { l.goal = null; l.v = 0; l.burst = 0; l.sv += 2; Sound.play('snap', .7); } } else if (!hand) l.v *= Math.exp(-dt * 8);
        l.F += ((l.s < -1.12 ? 1 : 0) - l.F) * L(l.s < -1.12 ? 9 : 12);
      }
      const acc = (l.v - (l.pv || 0)) / Math.max(dt, .001); l.pv = l.v; l.sv += (-l.swing * 90 - l.sv * 2.6) * dt + clamp(acc, -60, 60) * .010 * Math.sin(S.t * 9 + i) + (l.v * .28 * Math.sin(S.t * 23)) * dt * 6; l.swing = clamp(l.swing + l.sv * dt, -.7, .7); l.lift += (clamp(.10 - l.v * -.05, .05, .5) - l.lift) * L(10);
      l.sd = l.roll < 1 ? 0 : .5 * (1 - ss(TEETH * .1, TEETH * 1.5, l.grow)); if (S.drag && S.drag.l === l && !calm) Sound.tick(was, l.s);
      open(l, dt); if (!l.burst && l.s < TOP - .16) { l.burst = 1; burst(l.w + 1); Sound.world(l.w + 1); if (l.w + 1 < NW) say(l.w + 1); }
    }
    const f = S.sheets[0]; if (f && !(S.cat && S.cat.back) && gone(f)) { S.sheets.shift(); if (f.w + 1 < NW) { if (!S.sheets.length) add(f.w + 1); } else if (!S.cat) { wakeCat(); say(5); } S.wait = 0; }
    else if (f && f.w + 1 < NW && S.sheets.length === 1 && !(S.cat && S.cat.back) && f.s < -1.2 && wide(f) > 1.5 * S.A) add(f.w + 1);
    if (n > 1 && !S.cat && f && !f.goal && f.s >= TOP && wide(f) < .002) S.sheets.length = 1;                                             // closed again: what is behind it need not be drawn
    S.bursts.forEach(b => b.t += dt); S.bursts = S.bursts.filter(b => b.t < 5.2);
    if (S.want && f && f.w < S.baked - 1) go(f);
    if (S.auto && f && !S.cat && !S.drag && !f.goal) { S.wait += dt; if (S.idle > 1.2 && S.wait > (S.rounds || f.w ? 3.4 : 1.5) && f.grow >= TEETH * 2 && S.baked > Math.min(f.w + 1, NW - 1) && S.rounds < 2) { S.wait = 0; go(f); } }
    const busy = S.cat || S.drag || S.bursts.length || f && (f.goal || f.on < 1 || f.deep > .01 || Math.abs(f.v) > .01 || Math.abs(f.sv) + Math.abs(f.swing) > .02) || S.baked < NW;
    return !(!busy && S.idle > (calm ? .8 : S.auto && S.rounds < 2 ? 1e9 : 14) && Math.abs(S.aim[0] - S.look[0]) < (calm ? .01 : 9));
  }
  const add = w => S.sheets.push(sheet(w, { z: -.20 }));
  function go(l) { if (!l || l.goal === 'down') return; if (S.baked <= l.w + 1 && l.w + 1 < NW) { S.want = 1; return; } S.want = 0; l.goal = 'down'; l.v = Math.min(l.v, 0); Sound.play('down', 1); $('#hint').classList.add('gone'); live.wake(); }
  function back() { const f = S.sheets[0]; if (!f || S.cat) return; if (f.s < TOP - .02) { f.goal = 'up'; Sound.play('up', .8); return; } if (!f.w) return; const l = sheet(f.w - 1, { on: 1, grow: TEETH * 2, deep: 0, s: -1.6, F: 1, burst: 1, goal: 'up' }); l.gl.fill(S.A + .9); l.gr.fill(S.A + .9); S.sheets.unshift(l); f.on = 0; f.grow = 0; Sound.play('up', .9); say(f.w - 1); }
  function say(w) { const i = w === undefined ? (S.sheets[0] ? S.sheets[0].w : 5) : w; $('#who').textContent = WORDS[i]; }

  // ---- the picture
  const fr = { margin: 1.06, moon: [0, 0], big: 1 };
  function draw() {
    fr.A = S.A; fr.sx = S.sway[0]; fr.sy = S.sway[1]; fr.t = S.film !== undefined ? S.film : S.t % 600; fr.big = S.A < .9 ? 1.1 : 1.22; { const m = land.WORLDS[0].L; fr.moon = [m[0] / m[2] / S.view, (m[1] / m[2] - .055) / S.view]; }
    film.size(canvas.width, canvas.height); film.begin(); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(.0003, .0005, .001, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    const n = S.sheets.length, last = S.sheets[n - 1], w = last ? last.w + 1 : 5;
    if (last && !(last.s > TOP - .03 && wide(last) < .002) || !last) { if (w < NW && S.baked > w) zip.back(fr, w, land.tex[w], last ? last.rows : null); else if (S.cat) cat.face(fr, S.cat); }
    if (w === 4 && last && wide(last) > .01) crowd.draw(fr, 3, 16, 1, 0, KEY[4], [Math.min(1.3, S.A * 1.1), 0, 0, 3]);
    for (let i = n - 1; i >= 0; i--) zip.sheet(fr, S.sheets[i], land.tex[S.sheets[i].w], i ? S.sheets[i - 1] : null);
    for (let i = n - 1; i >= 0; i--) { const l = S.sheets[i]; if (l.on > .5 && (i === 0 || wide(S.sheets[i - 1]) > 1.2)) zip.slider(fr, l); }
    if (S.cat) { const t = S.cat.t, m = paw(t), F = fish(t); if (m) { m.key = [1.0, 1.04, 1.08]; m.inn = S.cat.back ? [.10, .18, .34] : [.10, .42, .50]; cat.arm(fr, m); } if (F) crowd.draw(fr, 3, 1, 2, 0, KEY[4], [1, 0, 0, 0], 7, F); }
    for (const b of S.bursts) crowd.draw(fr, KIND[b.w], S.few ? COUNT[b.w] * .6 | 0 : COUNT[b.w], 0, b.t, KEY[b.w], [S.A > 1 ? .8 : .45, -.75, .95, S.A > 1 ? 1.5 : .8], b.b);
    for (let i = n - 1; i >= 0; i--) { const l = S.sheets[i]; if (l.w < 4 && !S.cat) zip.glow(fr, l, clamp(wide(l) * 9, 0, 1) * (1 - l.F * .8)); }
    film.end({ t: S.t, bloom: .06, expo: 1.22, sat: 1.24, con: .72, vig: .38, grain: .016 });
  }

  // ---- worlds are painted in small tiles between the pictures, programs are made beside the page
  const jobs = []; let left = 0; const AA = () => window.FINE ? 9 : S.few ? 3 : 4;
  function plan() { // size of the pictures of the worlds
    const W0 = canvas.width, H0 = canvas.height, m = fr.margin, k = Math.min(1, Math.sqrt((window.FINE || (S.few ? 9.0e5 : 1.75e6)) / (W0 * H0 * m * m))) * m, W = Math.round(W0 * k), H = Math.round(H0 * k); const a = S.A, q = clamp((a - .6) / 1.0, 0, 1), v = mix(.80, .50, q); S.view = v; S.for = a; land.size_(W, H, v * a * m, v * m); jobs.length = 0; const nx = 6, ny = 6;
    const from = S.baked && S.sheets[0] ? S.sheets[0].w : 0; for (let q = 0; q < NW; q++) { const w = (from + q) % NW, T = []; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) T.push([w, Math.floor(x * W / nx), Math.floor(y * H / ny), Math.ceil(W / nx) + 1, Math.ceil(H / ny) + 1]); T[T.length - 1].last = 1; jobs.push(...T); } }
  function paint() { if (!jobs.length) return; const w = jobs[0][0]; if (!land.ready(w)) return; { const j = jobs.find(j => j[0] !== w); if (j) land.ready(j[0]); } const n = FILM ? 36 : S.on ? 1 : 4; for (let i = 0; i < n && jobs.length && jobs[0][0] === w; i++) { const j = jobs.shift(); land.tile(...j, AA()); if (j.last) { land.done(w); S.baked = Math.max(S.baked, w + 1); } } if (!jobs.length) { land.forget(); } }

  // ---- programs of the show, all asked for at once, looked at when they are done
  const all = [...Object.entries(zip.srcs).map(([k, s]) => [zip.pr, k, s]), [crowd, 'p_', crowd.src], ...Object.entries(cat.srcs).map(([k, s]) => [cat.pr, k, s])], par = gl.getExtension('KHR_parallel_shader_compile'); land.ready(0);
  for (const a of all) { const p = a[3] = gl.createProgram(); a[2].forEach((src, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); gl.attachShader(p, s); }); gl.linkProgram(p); }
  land.ready(1);
  function programs() { if (S.prog) return true; for (const a of all) { if (a[4]) continue; const p = a[3]; if (par && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) return false; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(a[1] + ': ' + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('') + gl.getProgramInfoLog(p));
      const u = {}; for (let k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); k--;) { const n = gl.getActiveUniform(p, k).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); } const o = { p, u }; if (a[1] === 'p_') crowd.set(o); else a[0][a[1]] = o; a[4] = 1; if (!FILM) return false; } return S.prog = true; }


  const live = Live({ canvas, maxDpr: 2, maxPixels: window.FILM || (Math.min(innerWidth, innerHeight) < 600 ? 1.02e6 : 1.75e6), busy: () => jobs.length > 0, resize(w, h) { S.w = w; S.h = h; S.A = w / h; S.few = Math.min(w, h) < 600; zip.fine(FILM); cat.hairs = FILM ? 26000 : S.few ? 6500 : 11000; if (!S.for || Math.abs(S.A / S.for - 1) > .04) { S.for = 1; S.replan = performance.now(); } },
    frame(dt) { try { if (S.replan && (!S.baked || performance.now() - S.replan > 260)) { S.replan = 0; plan(); } paint(); if (!programs() || !S.baked) return true; } catch (e) { console.error(e); still(); return false; } if (!S.on) { S.on = 1; document.body.classList.add('on'); say(); } const m = tick(dt); draw(); return m || jobs.length > 0 || !!S.replan; }, lost: still });

  // ---- the finger
  const at = e => { S.aim = [clamp(e.clientX / S.w * 2 - 1, -1, 1), clamp(1 - e.clientY / S.h * 2, -1, 1)]; }, touched = () => { S.idle = 0; S.wait = 0; S.rounds = 0; live.wake(); };
  canvas.addEventListener('pointerdown', e => { if (!e.isPrimary || !S.on) return; at(e); touched(); const l = S.sheets[0]; if (S.cat) { if (!S.cat.back && S.cat.t > CT.open + .3 && S.cat.t < CT.see - .75) S.cat.t = CT.see - .75; return; } if (S.baked <= (l ? l.w : 0) + 1 && l && l.w + 1 < NW) { S.want = 1; return; } if (!l || l.goal || l.on < 1) return; S.drag = { l, y: e.clientY, s: l.s, to: l.s, moved: 0, t: e.timeStamp }; try { canvas.setPointerCapture(e.pointerId); } catch (_) { } });
  canvas.addEventListener('pointermove', e => { if (!e.isPrimary) return; at(e); touched(); const d = S.drag; if (!d) return; const dy = (e.clientY - d.y) / S.h * 2; if (Math.abs(dy) > .02) d.moved = 1; if (d.moved) { d.to = d.s - dy * 1.12; $('#hint').classList.add('gone'); if (d.s > TOP - .02 && dy < -.12) { S.drag = null; back(); } } });
  const up = e => { const d = S.drag; if (!d) return; S.drag = null; const l = d.l; if (e.type !== 'pointerup') return; if (!d.moved) go(l); else if (l.s < .42 || l.v < -1.6) { l.goal = 'down'; if (l.s > -.4) Sound.play('down', .8); } else if (l.s < TOP - .01) { l.goal = 'up'; Sound.play('up', .6); } live.wake(); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  let wh = 0; canvas.addEventListener('wheel', e => { e.preventDefault(); touched(); const n = performance.now(); if (n - wh < 600 || Math.abs(e.deltaY) < 8) return; wh = n; e.deltaY > 0 ? go(S.sheets[0]) : back(); }, { passive: false });
  canvas.addEventListener('keydown', e => { const k = e.key; if (['ArrowDown', 'ArrowRight', 'PageDown', 'Enter', ' '].includes(k)) { touched(); go(S.sheets[0]); } else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(k)) { touched(); back(); } else return; e.preventDefault(); });
  window.Night = { S, live, tick, draw, go, back, sheet, land, zip, cat, CT, TOP, TEETH, OUT, KEY, burst, wakeCat, say, get ready() { return !!S.on && S.baked >= NW; } };
  live.wake();
})();
