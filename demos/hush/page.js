/* page.js - the director: where the camera looks at each part of the evening, what a finger does there, the show being drawn, the form. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), mixv = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, canvas = $('#night');
  const NAMES = ['gran', 'nell', 'twins', 'cousins', 'father', 'fitz'];
  const SAY = {
    gran: 'Gold willow. Charcoal and patience. She is always the last to leave, and she touches the water on her way out.',
    nell: 'Peony, red into blue. Round, punctual, and over before you have finished your sentence.',
    twins: 'Two rings, one shell. They have never agreed on which way is up.',
    cousins: 'Crossette. They arrive as sixteen and leave as a hundred and twenty-eight.',
    father: 'Our largest shell. He says one thing all evening and they hear it in three villages.',
    fitz: 'Crackle. Late every time, and then he will not stop talking.',
  };
  let engine = null, sky = null, W = innerWidth, H = innerHeight, T = 0, sea = 0, breeze = 1, stirred = 0, raf = 0;
  const now = () => performance.now() / 1000, stir = () => { stirred = now(); if (engine && engine.live) engine.live.wake(); };

  /* ---- fireworks in the air now, on the page's own clock ---- */
  const air = []; const DIST = 300;
  function fire(kin, x, y, o = {}) {
    const s = shell(kin, x, y, o.z || -DIST, 0, o.size || 1, o.more); if (o.up) s.up = o.up; s.t = T + s.up; s.heard = false; if (calm) { s.t = T - s.kin.seen; s.heard = true; if (air.length > 5) air.shift(); } else Sound.launch(x, s.size);
    air.push(s); if (air.length > 34) air.shift(); stir(); return s;
  }
  function label(s, text) { const b = document.createElement('b'); b.textContent = text; $('#names').append(b); s.label = b; if (calm) setTimeout(() => b.remove(), 2500); }

  /* ---- the show ---- */
  const LONG = 30; const show = { ev: [], at: 0, state: 'idle', last: 0, shells: [], place: 'harbour', made: false };
  const rebuild = () => { const fit = Math.min(1, halfWidth() / Math.max(1, ...show.ev.map(e => Math.abs(e.x) + 26))); show.shells = show.ev.map((e, i) => { const old = e.s; const s = old || (e.s = shell(e.k, e.x, e.y, -DIST, e.t, e.z)); s.x = e.x * fit; s.t = e.t; s.up = Math.min(s.up, 1.1); return s; }); };
  const halfWidth = () => !sky ? 150 : $('#paper').clientWidth / H / cams.draw().f * DIST;
  const length = () => show.ev.length ? Math.max(...show.ev.map(e => e.t)) + 3 : 0;

  /* ---- where the camera stands in each part ---- */
  const wide = () => W >= 900 || (W > H && W >= 560), rect = s => $(s).getBoundingClientRect();
  /* while a part arrives or leaves, its picture moves a third as fast as its words, so the subject stays in the window through the turn */
  const drift = s => { const q = $(s).closest('section').getBoundingClientRect(); return q.top > 0 ? -q.top * (s === '#raft' && !wide() ? .3 : .68) : (s === '#raft' && !wide() ? 0 : Math.max(0, Math.min(-q.top, H - q.bottom)) * .68); };
  const mid = s => { const r0 = rect(s), d = drift(s), r = { left: r0.left, width: r0.width, height: r0.height, top: r0.top + d }; return { x: (r.left + r.width / 2) / W * 2 - 1, y: 1 - (r.top + r.height / 2) / H * 2, w: r.width / W, h: r.height / H }; };
  /* when the fuse reaches the water we turn round first: the crowd by the light of the name, and the name in a child's eyes; then back over their heads for the show */
  let tl = 99, hold = false; const TL = { there: 1.2, near: 3.9, end: 5.9 };
  let sm = 0;                                                       // 0 = the form, 1 = the show is fired and we stand among the others
  const turn = { a: .5, v: 0, to: null, kin: 'gran', age: 1.4, rate: 0, s: null };
  const cams = {
    harbour() { return wide() ? { x: .1, y: 2.02, z: 6.9, yaw: 0, f: 1.8, sx: .3, sy: -.4 } : { x: 0, y: 2.02, z: 6.8, yaw: 0, f: 1.32, sx: 0, sy: .1 }; },
    family() { const m = mid('#turn'), R = 330, need = 86, f = Math.min(m.h * R / need, m.w * (W / H) * R / need) * 1.02, cy = 70, a = turn.a; return { x: Math.sin(a) * -R, y: cy, z: -DIST + Math.cos(a) * R, yaw: a, f, sx: m.x, sy: m.y - (138 - cy) * f / R }; },
    faces() { const m = mid('#crowd'); const f = wide() ? 6.2 * Math.min(1, W / H / 1.2) * .95 : Math.min(m.h * 9.2, W / H * 7.4); return { x: wide() ? .02 : -.13, y: 1.66, z: 0, yaw: Math.PI, f, sx: m.x - (wide() ? W < 1000 ? .01 : .1 : 0), sy: m.y + (wide() ? -.06 : -.02) }; },
    draw() { const r = rect('#paper'), d = drift('#paper'), top = 1 - (r.top + d) / H * 2, bot = 1 - (r.bottom + d) / H * 2, span = top - bot, f = span * .84 / .74; return { x: 0, y: 11, z: 0, yaw: 0, f, sx: (r.left + r.width / 2) / W * 2 - 1, sy: bot + span * .15 }; },
    turned(b) {
      const m = mid('#raft'), kid = Crowd.who('small'), w = wide(), wideF = w ? 6 : Math.min(7, W / H * 13), A = { x: 0, y: 1.6, z: 0, yaw: Math.PI, f: wideF, sx: m.x, sy: m.y - .02 }, B = { x: -kid.x, y: kid.y + .008, z: 0, yaw: Math.PI, f: w ? 38 : Math.min(35, W / H * 72), sx: m.x, sy: m.y }, c = {};
      if (tl < TL.there) { const a = cams.form(), t = ease(tl / TL.there), p = 1 - (1 - t) ** 4; for (const k in a) c[k] = k === 'y' ? Math.exp(lerp(Math.log(a.y), Math.log(A.y), p)) : k === 'f' ? Math.exp(lerp(Math.log(a.f), Math.log(A.f), t)) : lerp(a[k], A[k], k === 'x' || k === 'z' ? p : t); return c; }
      const t = ease(clamp((tl - TL.there - .3) / (TL.near - TL.there - 1.1))); for (const k in A) c[k] = k === 'f' ? Math.exp(lerp(Math.log(A.f), Math.log(B.f), t)) : lerp(A[k], B[k], t); if (tl < TL.near) return c;
      const q = (tl - TL.near) / (TL.end - TL.near), back = ease(clamp((q - .42) / .58)), out = ease(clamp(q / .5)), d = { yaw: Math.PI * (1 - ease(clamp((q - .1) / .6))), f: Math.exp(lerp(Math.log(B.f), Math.log(b.f), out)), x: lerp(B.x, b.x, back), z: lerp(B.z, b.z, back), y: lerp(lerp(B.y, 2.5, ease(clamp((q - .2) / .35))), b.y, back) + .5 * Math.sin(Math.PI * back), sx: lerp(B.sx, b.sx, out), sy: lerp(B.sy, b.sy, out) }; return d;
    },
    back() { const m = mid('#raft'); return wide() ? { x: .1, y: 2.02, z: 6.9, yaw: 0, f: 1.8, sx: m.x, sy: -.4 } : { x: 0, y: 2.02, z: 6.8, yaw: 0, f: 1.32, sx: 0, sy: m.y - m.h * .42 }; },
    order() { if (!sm) return cams.form(); const b = cams.back(); if (tl < TL.end) return cams.turned(b); if (sm === 1) return b; const a = cams.form(), t = ease(sm), c = {}; for (const k in a) c[k] = lerp(a[k], b[k], t); return c; },
    form() { const m = mid('#raft'), f = Math.min(m.h * 2.1, m.w * W / H * 2 * 1.5); return { x: 0, y: 14, z: -40, yaw: 0, f, sx: m.x, sy: m.y - m.h * .45 }; },
    quiet() { return wide() ? { x: 0, y: 1.78, z: 6.7, yaw: 0, f: 2.1, sx: .34, sy: -.34 } : { x: 0, y: 1.78, z: 6.7, yaw: 0, f: 1.9, sx: 0, sy: -.2 }; },
  };
  const N = { // the light of each hour
    dusk: { zen: [.0024, .0056, .028], mid: [.008, .021, .075], hor: [.03, .056, .11], sun: [.34, .105, .03], deep: [.0015, .006, .012], amb: [.012, .02, .045], moon: [.3, .35, -.88], sunAz: -.62, stars: .3, moonOn: 0, cloud: 1, phase: 1, lamps: 1, wave: 1, refl: 1.6, ground: 1 },
    night: { zen: [.0012, .0022, .013], mid: [.003, .0075, .034], hor: [.011, .02, .052], sun: [.05, .016, .018], deep: [.0008, .003, .008], amb: [.007, .011, .028], moon: [.3, .35, -.88], sunAz: -.62, stars: .7, moonOn: 0, cloud: .6, phase: 1, lamps: 1, wave: 1, refl: 1.6, ground: 1 },
    late: { zen: [.0006, .0014, .009], mid: [.0016, .0044, .02], hor: [.005, .0125, .032], sun: [.0, .0, .0], deep: [.0004, .002, .006], amb: [.006, .009, .02], moon: [.2, .36, -.91], sunAz: 0, stars: 1.6, moonOn: 1, cloud: .25, phase: 2.2, lamps: .75, wave: .3, refl: 1.45, ground: 1 },
  };
  const skies = { harbour: N.dusk, family: N.night, faces: N.night, draw: N.night, order: N.night, quiet: N.late };
  let moonNow = null;                                               // set by the date in the form
  const mixSky = (a, b, t) => { if (a === b || t <= 0) return Object.assign({}, a); const o = {}; for (const k in a) o[k] = Array.isArray(a[k]) ? mixv(a[k], b[k], t) : lerp(a[k], b[k], t); return o; };

  const parts = $$('[data-scene]'), order = parts.map(p => p.dataset.scene); let where = { i: 0, t: 0, name: 'harbour' };
  function find() {                                                 // which part are we in, and how far towards the next one
    let i = 0; for (let k = 1; k < parts.length; k++) if (parts[k].getBoundingClientRect().top < H * 1.05) i = k; let t = 0;
    if (i) { const top = parts[i].getBoundingClientRect().top; t = clamp((H * 1.05 - top) / (H * .85)); if (t < 1) { i--; } else t = 0; }
    where = { i, t: ease(t), name: order[t > .5 && i < order.length - 1 ? i + 1 : i], raw: t };
  }
  const near = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d; };
  function camera() {
    const a = cams[order[where.i]](), t = where.t; if (!t) return a; const b = cams[order[where.i + 1]](), c = {}; b.yaw = near(a.yaw, b.yaw);
    const r = where.raw, into = order[where.i + 1] === 'faces', out = order[where.i] === 'faces', far = into ? 1 - (1 - t) ** 8 : out ? t ** 8 : t, turnT = into ? ease(clamp(r * 1.9)) : out ? ease(clamp((r - .3) / .7)) : t, zoom = into ? t ** 1.7 : out ? 1 - (1 - t) ** 1.7 : t;   // round to the faces: be there first, turn, and only then look closely
    const T4 = { x: far, y: far, z: far, yaw: turnT, f: zoom, sx: t, sy: t };
    for (const k in a) { const t = T4[k]; c[k] = k === 'f' || k === 'y' ? Math.exp(lerp(Math.log(Math.max(.05, a[k])), Math.log(Math.max(.05, b[k])), t)) : lerp(a[k], b[k], t); } return c;
  }

  /* upright windows: the moon of the quiet part hangs in free sky, never behind words: under them where there is room above the couple's heads, otherwise beside the end of the heading */
  function quietMoon() {
    const c = cams.quiet(), q = rect('#quiet'), line = rect('#quietsay').bottom - q.top, h = heads[heads.length - 1], b = h.el.getBoundingClientRect(), r = .021 * c.f * H / 2, top = H * .56;       // r: how big the moon is in the window; top: where the taller head begins
    let x = W * .7, y = (line + top) / 2 - r * .3; if (top - line < r * 4.5) { x = Math.min(W - r * 1.5, Math.max(W * .8, b.left + (h.end || 0) + r * 2)); y = b.bottom - q.top - 6.2 * (h.u || 4) - Math.max(0, Math.min(-q.top, q.height - H)); }       // beside the heading it goes with the heading
    const dx = (x / W * 2 - 1 - c.sx) * W / H / c.f, dy = (1 - y / H * 2 - c.sy) / c.f, n = Math.hypot(dx, dy, 1); return [dx / n, dy / n, -1 / n];
  }

  /* ---- words in fire ---- */
  const COL = { gold: [1, .6, .2], amber: [1, .5, .14], rose: [1, .32, .38], sea: [.12, .9, .72], blue: [.3, .5, 1.3], silver: [.8, .86, 1.05] };
  const heads = $$('[data-fire]').map((el, i) => ({ el, key: 'h' + i, col: COL[el.dataset.fire], born: 0, lit: -9 }));
  function setHeads() { for (const h of heads) { h.el.classList.add('fire'); const u = parseFloat(getComputedStyle(h.el).getPropertyValue('--u')) || 4, w = h.el.clientWidth, lines = Letters.wrap(h.el.textContent, (w - 8) / u), lead = 13.2, b = Letters.beads(lines, Math.min(1.1, 3.1 / u), lead); h.u = u; h.end = 4 + Letters.width(lines[lines.length - 1]) * u; h.run = b.run; h.el.style.height = Math.ceil(((lines.length - 1) * lead + 12.4) * u + 6) + 'px'; sky.setBeads(h.key, b); } }
  function words(dt) { const L = []; for (const h of heads) { const r = h.el.getBoundingClientRect(); if (r.bottom < -40 || r.top > H + 40 || !r.width) { if (r.top > H * 1.3) h.born = 0, h.lit = -9; continue; } if (!h.born && r.top < H * .9) { h.born = now(); Sound.lance(); } if (!h.born) continue; h.lit = calm ? h.run + 40 : (now() - h.born) * h.run / 1.1; const fresh = h.lit < h.run + 22; if (fresh) stir(); L.push({ key: h.key, x: r.left + 4, y: r.top + 4 + 8.6 * h.u, k: h.u, lit: h.lit, px: clamp(h.u * .66, 2.4, 3.6), col: h.col, flick: calm ? 0 : breeze }); } return L; }

  /* ---- the frame ---- */
  let mix = 0, placeA = 'harbour', placeB = 'harbour', cam = null, world = [], fuse = null, sent = null;
  function goPlace(p) { if (p === placeB) return; placeA = mix < .5 ? placeA : placeB; placeB = p; mix = calm ? 1 : 0; stir(); }
  function frame(dt) {
    const t0 = now(), quietFor = t0 - stirred; find(); T += dt; breeze += ((quietFor < 9 ? 1 : 0) - breeze) * Math.min(1, dt * .8); if (breeze < .004 && quietFor > 9) breeze = 0; sea += dt * breeze;
    cam = camera(); const sc = where.name; let more = breeze > 0;
    if (mix < 1) { mix = Math.min(1, mix + dt / 1.1); more = true; }
    pilot(dt); drive(dt);
    // everything in the air
    const list = []; for (let i = air.length; i--;) { const s = air[i]; s.age = calm ? s.kin.seen : T - s.t; if (!s.heard && s.age >= 0) { s.heard = true; Sound.burst(s, DIST); if (s.onburst) s.onburst(s); } if (s.age > 26 || s.age > s.kin.last && !where.t && /family|faces|order/.test(where.name)) { air.splice(i, 1); continue; } if (!calm || weight('harbour') > .5) list.push(s); more = more || !calm;
      if (s.label) { const p = sky.see([s.x, s.y + 4, s.z], cam); s.label.style.left = clamp(p[0], 60, W - 60) + 'px'; s.label.style.top = p[1] + 'px'; s.label.style.opacity = s.age > 0 && s.age < 1.5 ? 1 : 0; if (s.age > 2.4) { s.label.remove(); s.label = null; } } }
    if (tl < TL.end) { const t9 = tl; tl += hold ? 0 : dt; if (t9 < TL.there && tl >= TL.there) Sound.name(); more = true; stir(); if (window.Crowd) { Crowd.name.on = tl < TL.near + .6 && tl > .35 ? 1 : 0; Crowd.name.lit = clamp(raft.lit / raft.run); Crowd.name.near = clamp((tl - TL.there - .4) / 1) * clamp((TL.near + .5 - tl) / .5); } }
    { const to = sent ? 1 : 0; if (sm !== to && tl < TL.end) { sm = to; placeRaft(); } if (sm !== to) { sm = calm ? to : clamp(sm + (to ? dt : -dt) / 2.2); placeRaft(); more = true; stir(); } }
    const inFam = weight('family'), inDraw = weight('draw') + (sent ? weight('order') : 0);
    if (inFam > 0) { const p = portrait(dt); if (where.t > 0 && p.age > 0) p.age *= Math.min(1, inFam * 2.6); list.push(p); if (turn.busy) more = true; }
    if (inDraw > 0) { if (runShow(dt)) more = true; for (const s of show.shells) { s.age = calm && show.state === 'idle' && show.at >= length() - .05 ? s.kin.seen : show.at - s.t; if (s.age > -s.up && s.age < 26) list.push(s); } }
    const A = skies[order[where.i]], B = skies[order[Math.min(order.length - 1, where.i + 1)]], sk = mixSky(A, B, where.t); lamps += ((dark ? .04 : 1) - lamps) * Math.min(1, dt * 1.8); sk.lamps *= lamps; if (Math.abs((dark ? .04 : 1) - lamps) > .01) more = true; if (!wide() && weight('quiet') > 0) sk.moon = quietMoon(); if (moonNow && weight('order') > 0) { const q = weight('order'); sk.moon = moonNow.dir; sk.phase = moonNow.phase; sk.moonOn = Math.max(0, moonNow.on * q); }
    const crowd = window.Crowd && Crowd.ready && (weight('faces') > 0 || tl < TL.end && Math.cos(cam.yaw) < -.1 ? 'faces' : weight('harbour') > 0 || sm > 0 && weight('order') > 0 ? 'back' : weight('quiet') > 0 ? 'two' : null); if (crowd && Crowd.tick(dt, T, list, crowd)) more = true;
    const W3 = []; for (const w of world) { if (w.show()) W3.push(w); }
    const L = words(dt); if (fuse) { more = true; const b = burnFuse(dt); if (fuse) L.push(Object.assign({}, b, { lit: 1e6, dim: .3, col: [.8, .5, .35], flick: 0 })); L.push(b); }
    const shades = []; for (const e of shadeEls) { const r = e.getBoundingClientRect(), low = !wide() && e.parentNode.id === 'faces' ? 260 : 8; if (tl < TL.end && wide() && e.id === 'sent') { shades.push({ x: -W * .2, y: -H * .3, w: r.right + W * .2, h: H * 1.6, v: .97 }); continue; } if (r.bottom > 0 && r.top < H && r.width) shades.push({ x: r.left - 6 - low / 6, y: r.top - 4, w: r.width + 12 + low / 3, h: r.height + low, v: e.sv }); }
    sky.draw({ t: T, sea, cam, shells: list, sky: sk, wind: 1.7, place: placeA, place2: placeB, mix: ease(mix), words: L, world: W3, shades: shades.slice(0, 5), breeze, soft: 3.2 * (tl < TL.end ? 1 : Math.min(1, weight('faces') * 1.6)) * smooth(Math.abs(cam.yaw), 1.2, 2.4), people: crowd ? Crowd.draw : null });
    if (score.dirty) drawScore();
    return more || quietFor < 9 || where.t > 0 && quietFor < 1;
  }
  const smooth = (v, a, b) => ease(clamp((v - a) / (b - a)));
  const weight = n => { const k = order.indexOf(n); return k === where.i ? 1 - where.t : k === where.i + 1 ? where.t : 0; };
  const shadeEls = $$('[data-shade]'); shadeEls.forEach(e => { e.sv = +e.dataset.shade; });

  /* ---- 1. the harbour: a small show of its own, until you take over ---- */
  const TUNE = [[2.2, 'nell', -62, 118, .9], [4.2, 'cousins', 48, 150, 1], [6.4, 'twins', -30, 165, .85], [8.2, 'fitz', 66, 120, .9], [9.4, 'nell', -20, 135, 1], [12.2, 'father', 8, 160, 1.12], [16.2, 'gran', -46, 170, 1.05], [16.9, 'gran', 40, 150, 1.05], [20.5, 'twins', 20, 140, 1], [22.4, 'cousins', -60, 150, .9], [22.9, 'father', 6, 165, 1.15]];
  let early0 = () => {}, dark = false, lamps = 1; const auto = { t: 0, i: 0, off: false }; let hand = 0;
  let shown = false; function pilot(dt) {
    if (calm) return; if (where.name === 'draw' && !shown && !show.ev.length && show.state === 'idle') { shown = true; fire('nell', 0, 128, { size: .8, up: 1.2 }); } if (where.name !== 'harbour' || auto.off) { return; } if (now() - hand < 5) return; auto.t += dt; const nxt = TUNE[auto.i]; if (!nxt) { auto.off = true; return; } stir();
    if (auto.t >= nxt[0]) { auto.i++; const x = wide() ? nxt[2] * 1.15 : nxt[2] * clamp(W / H / .46, .7, 1.2); fire(nxt[1], x, nxt[3], { size: nxt[4], up: 1.3 }); }
  }
  const skyKin = (() => { let i = 0; const o = ['father', 'gran', 'nell', 'cousins', 'twins', 'fitz']; return () => o[i++ % 6]; })();
  {
    const el = $('#harbour'); let held = null, early = null; early0 = () => { if (early && scrollY < 40) el.dispatchEvent(new PointerEvent('pointerdown', { clientX: early[0], clientY: early[1], button: 0 })); early = null; held = null; };       // somebody who touched the sky before it was ready gets their firework
    el.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('a,button')) return; if (!sky) { early = [e.clientX, e.clientY]; return; } const c = cams.harbour(), p = sky.spot(e.clientX, e.clientY, DIST, cam || c), y = clamp(p[1], 40, 260); hand = now(); auto.off = false; const k = skyKin(), hint = $('#hint');
      if (window.Crowd && Crowd.ready) { const who = Crowd.peek(e.clientX, e.clientY); if (who) { hint.textContent = who; stir(); return; } }
      if (p[1] < 2) { const z = -270, s = fire('nell', p[0] * .9, 3, { z, size: .55, up: .8, more: { ca: [.04, .5, 1.1], cb: [1.2, .42, .08] } }); s.haze = .3; hint.textContent = 'A water shell. It floats, and opens half of itself. The harbour does the other half.'; return; }
      if (p[1] < 34 && p[0] > 24) { dark = !dark; hint.textContent = dark ? 'The whole village turns its lights off for us.' : 'And on again, one kettle at a time.'; stir(); return; }
      held = fire(k, p[0], y, { size: .7, up: .95 }); label(held, KIN[k].name); held.hold = now(); $('#hint').textContent = 'That was ' + KIN[k].name.replace(/^The /, 'the ') + '. Hold for a bigger one.';
    });
    const grow = () => { if (!held) return; if (T < held.t && !calm) { held.size = .7 + clamp((now() - held.hold) / .95) * .75; requestAnimationFrame(grow); } }; el.addEventListener('pointerdown', () => requestAnimationFrame(grow));
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { held = null; });
  }

  /* ---- 2. the family: one of them, stopped ---- */
  function portrait() { const k = KIN[turn.kin]; if (!turn.s || turn.s.kin !== k) { turn.s = shell(turn.kin, 0, 138 + (turn.kin === 'gran' ? 14 : 0), -DIST, 0, turn.kin === 'father' ? .8 : 1.05, { up: .9 }); const a = turn.a, c = Math.cos(a), z = Math.sin(a), r = turn.s.rot; turn.s.rot = r.map((v, i) => i % 3 === 1 ? v : i % 3 === 0 ? r[i] * c - r[i + 2] * z : r[i - 2] * z + r[i] * c); }   // whoever is chosen faces us first
    turn.s.age = turn.age; return turn.s; }
  const ageBar = $('#age'), span = () => KIN[turn.kin].last;
  function drive(dt) {
    turn.busy = false; if (weight('family') <= 0) { return; }
    if (turn.rate) { turn.age += dt * turn.rate; turn.busy = true; if (turn.rate > 0 && !turn.boom && turn.age > 0) { turn.boom = true; Sound.burst(turn.s, 60); } if (turn.age > span()) { turn.age = -.9; turn.boom = false; turn.rate = 1; turn.loops = (turn.loops || 0) + 1; Sound.launch(0, 1); }
      if (turn.stopAt != null && ((turn.rate > 0 && turn.age >= turn.stopAt && turn.boom) || (turn.rate < 0 && turn.age <= turn.stopAt))) { turn.age = turn.stopAt; if (turn.rate < 0 && turn.then) { turn.rate = 1; turn.boom = false; turn.stopAt = turn.then; turn.then = null; } else { turn.rate = 0; turn.stopAt = null; } sayTime(); }
      ageBar.value = clamp(turn.age / span()) * 1000; }
    if (turn.v) { turn.a += turn.v * dt; turn.v *= Math.exp(-dt * 1.7); if (Math.abs(turn.v) < .01) turn.v = 0; turn.busy = true; }
    if (!turn.touched && !calm && where.t < .5) { turn.a += dt * .14; if (now() - turn.since < 14) { turn.busy = true; stir(); } }
    if (turn.busy) stir();
  }
  function sayTime() { $('#letgo').textContent = turn.rate ? 'Stop' : 'Let go'; ageBar.setAttribute('aria-valuetext', Math.max(0, turn.age).toFixed(1) + ' seconds after it opened'); }
  function meet(k, first) { if (!sky) $('#turn').replaceChildren(badge(k, 230)); turn.kin = k; turn.since = now(); $('#kinsay').textContent = SAY[k]; if (first || calm) { turn.age = KIN[k].seen; turn.rate = 0; } else { turn.age = -.7; turn.rate = 1; turn.boom = false; turn.stopAt = KIN[k].seen; turn.then = null; Sound.launch(0, 1); } ageBar.value = clamp(turn.age / span()) * 1000; sayTime(); stir(); }
  ageBar.addEventListener('input', () => { turn.rate = 0; turn.stopAt = null; turn.age = ageBar.value / 1000 * span(); sayTime(); stir(); });
  $('#letgo').addEventListener('click', () => { if (turn.rate) { turn.rate = 0; } else { turn.stopAt = null; turn.boom = turn.age > 0; turn.rate = 1; } sayTime(); stir(); });
  {
    const el = $('#turn'); let d = null;
    el.addEventListener('pointerdown', e => { if (e.button) return; d = { x: e.clientX, t: now(), v: 0, far: 0, id: e.pointerId }; el.setPointerCapture(e.pointerId); turn.touched = true; turn.v = 0; stir(); });
    el.addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX - d.x, t = now(); d.far += Math.abs(dx); turn.a -= dx * .0065; d.v = lerp(d.v, -dx * .0065 / Math.max(.008, t - d.t), .5); d.x = e.clientX; d.t = t; stir(); });
    const up = e => { if (!d) return; if (d.far < 6 && e.type === 'pointerup') { back(); } else if (now() - d.t < .08) turn.v = clamp(d.v, -5, 5); d = null; stir(); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    const back = () => { if (calm) return; turn.rate = -1.6; turn.stopAt = -.85; turn.then = KIN[turn.kin].seen; sayTime(); stir(); };        // a tap: back into its shell, and out again
    el.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowLeft' || k === 'ArrowRight') { turn.touched = true; if (calm) turn.a += k === 'ArrowLeft' ? -.25 : .25; else turn.v = k === 'ArrowLeft' ? -1.2 : 1.2; } else if (k === 'ArrowUp' || k === 'ArrowDown') { turn.rate = 0; turn.stopAt = null; turn.age = clamp(turn.age + (k === 'ArrowUp' ? .12 : -.12), 0, span()); ageBar.value = turn.age / span() * 1000; sayTime(); } else if (k === 'Enter' || k === ' ') back(); else return; e.preventDefault(); stir(); });
  }
  function badge(k, px) {                                            // a small picture of each relative, by the same arithmetic
    const c = document.createElement('canvas'), n = 2; c.width = c.height = px * n; const g = c.getContext('2d'), q = KIN[k], m = px * n / 2; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; const rgb = (a, f) => `rgba(${a.map(v => Math.min(255, 60 + v * 190) | 0)},${f})`;
    const line = (pts, col, w) => { g.strokeStyle = col; g.lineWidth = w * n; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(m + p[0] * m, m + p[1] * m) : g.moveTo(m + p[0] * m, m + p[1] * m)); g.stroke(); }, dotp = (x, y, col, r) => { g.fillStyle = col; g.beginPath(); g.arc(m + x * m, m + y * m, r * n, 0, 7); g.fill(); };
    if (k === 'twins') { for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; dotp(Math.cos(a) * .86, Math.sin(a) * .4, rgb(q.a, 1), 1.15); dotp(Math.cos(a) * .4, Math.sin(a) * .86, rgb(q.b, 1), 1.15); } return c; }
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + .1, x = Math.cos(a), y = Math.sin(a); if (k === 'gran') { const p = []; for (let t = 0; t <= 1; t += .1) p.push([x * .72 * (1 - (1 - t) ** 2), y * .5 * (1 - (1 - t) ** 2) - .28 + t * t * .75]); line(p, rgb(q.a, .85), 1.3); } else if (k === 'nell') { for (const r of [.38, .64, .88]) dotp(x * r, y * r, rgb(r > .8 ? q.b : q.a, 1), 1.5); } else if (k === 'father') { line([[x * .2, y * .2], [x * .9, y * .9]], rgb(q.a, .9), 1.5); dotp(x * .9, y * .9, rgb(q.b, 1), 1.6); } else if (k === 'cousins') { if (i % 2) continue; line([[x * .12, y * .12], [x * .5, y * .5]], rgb(q.a, .9), 1.5); for (const d of [-.7, 0, .7]) line([[x * .5, y * .5], [x * .5 + Math.cos(a + d) * .4, y * .5 + Math.sin(a + d) * .4]], rgb(q.b, .9), 1.2); } else { line([[x * .1, y * .1], [x * .45, y * .45]], rgb(q.a, .8), 1.3); for (let j = 0; j < 4; j++) { const z = Math.sin(i * 9 + j * 5), w = Math.cos(i * 5 + j * 7); dotp(x * .68 + z * .2, y * .68 + w * .2, 'rgba(255,240,210,.95)', .9); } } } return c;
  }
  for (const [box, name] of [['#kin', 'kin'], ['#who', 'who']]) for (const k of NAMES) { const l = document.createElement('label'), i = document.createElement('input'), s = document.createElement('span'); i.type = 'radio'; i.name = name; i.value = k; i.checked = name === 'kin' ? k === 'gran' : k === 'father'; const short = { gran: 'Gran', nell: 'Nell', twins: 'Twins', cousins: 'Cousins', father: 'Father', fitz: 'Fitz' }[k]; s.append(badge(k, 44)); for (const [c, t] of name === 'who' ? [['', short]] : [['long', KIN[k].name], ['short', short]]) { const q = document.createElement('span'); q.className = 'n ' + c; q.textContent = t; s.append(q); } l.append(i, s); $(box).append(l); }
  $('#kin').addEventListener('change', e => meet(e.target.value));

  /* ---- 3. the faces ---- */
  {
    const el = $('#crowd'), go = e => { if (!window.Crowd || !Crowd.ready) return; const r = el.getBoundingClientRect(); Crowd.aim((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); stir(); }; let p = null;
    el.addEventListener('pointermove', go); el.addEventListener('pointerdown', e => { go(e); p = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', e => { if (p && Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 10 && window.Crowd && Crowd.ready) { const m = Crowd.tap(e.clientX, e.clientY); if (m) $('#facesay').textContent = m; } p = null; stir(); });
    let ax = 0, ay = 0; el.addEventListener('keydown', e => { const k = e.key, m = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.2], ArrowDown: [0, .2] }[k]; if (m) { ax = clamp(ax + m[0], -1, 1); ay = clamp(ay + m[1], -1, 1); if (window.Crowd) Crowd.aim(ax, ay); } else if (k === 'Enter' || k === ' ') { if (window.Crowd) { const t = Crowd.tap(); if (t) $('#facesay').textContent = t; } } else return; e.preventDefault(); stir(); });
  }

  /* ---- 4. drawing a show ---- */
  const score = { c: $('#score'), dirty: true }, paper = $('#paper'), who = () => $('#who input:checked').value;
  function runShow(dt) {
    if (show.state === 'idle') return false; const was = show.at; show.at += dt; const end = length();
    for (const s of show.shells) { if (!s.quiet && s.t - s.up > was && s.t - s.up <= show.at) Sound.launch(s.x, s.size); if (s.t > was && s.t <= show.at) Sound.burst(s, DIST); if (s.quiet && s.t <= show.at) s.quiet = false; }
    if (show.state === 'rec' && (show.at >= LONG || show.at > show.last + 4.5)) { show.state = 'idle'; show.at = Math.min(show.at, end); tell(); }
    if (show.state === 'play' && show.at > end + (sent ? 4 : 2)) { show.state = 'idle'; show.at = end; tell(); if (sent) $('#copysay').textContent = `Those were ${Math.round(end)} seconds of it. On the night it runs for ${PL[show.place].min} minutes.`; if (show.done) { const f = show.done; show.done = null; f(); } }
    score.dirty = true; stir(); return true;
  }
  function add(x, y, k, z, instant) {
    if (show.ev.length > 79) return; if (show.state === 'idle' && show.ev.length && show.at >= length() - .1) show.at = Math.min(LONG - 2, Math.max(...show.ev.map(e => e.t)) + .5);
    const st = calm || !sky, up = .8, t = Math.min(LONG, show.at + (st ? 0 : up)); if (show.state !== 'play') show.state = st ? 'idle' : 'rec'; if (!sky) pin(k, x, y, z); const e = { k, x: Math.round(x), y: Math.round(y), t: Math.round(t * 20) / 20, z: Math.round(z * 20) / 20 }; show.ev.push(e); rebuild(); e.s.up = up; if (!instant) Sound.launch(x, z); show.last = show.at; if (st) { show.at = e.t + 1.2; Sound.burst(e.s, 150); } show.made = true; score.dirty = true; tell(); stir();
  }
  {
    let d = null; const at = (x, y) => { const r = paper.getBoundingClientRect(), p = sky ? sky.spot(x, y, DIST, cam || cams.draw()) : [((x - r.left) / r.width - .5) * 300, 255 - (y - r.top) / r.height * 255]; return [clamp(p[0], -230, 230), clamp(p[1], 40, 250)]; };
    paper.addEventListener('pointerdown', e => { if (e.button) return; paper.setPointerCapture(e.pointerId); const p = at(e.clientX, e.clientY); add(p[0], p[1], who(), 1); const ev = show.ev[show.ev.length - 1]; d = { x: e.clientX, y: e.clientY, t: now(), born: now(), ev }; });
    paper.addEventListener('pointermove', e => { if (!d) return; const far = Math.hypot(e.clientX - d.x, e.clientY - d.y); if (far > 34 && now() - d.t > .07) { const p = at(e.clientX, e.clientY); add(p[0], p[1], who(), .5); d.x = e.clientX; d.y = e.clientY; d.t = now(); d.ran = true; if (d.ev && d.ev.z > .6) { d.ev.z = .5; d.ev.s.size = .5; } } });
    const grow = () => { if (!d || !d.ev || d.ran) return; const q = now() - d.born; if (q < .8) { d.ev.z = Math.round((.8 + q * .8) * 20) / 20; d.ev.s.size = d.ev.z; requestAnimationFrame(grow); } }; paper.addEventListener('pointerdown', () => requestAnimationFrame(grow));
    for (const n of ['pointerup', 'pointercancel']) paper.addEventListener(n, () => { d = null; });
    const aim = $('#aim'); let ax = .5, ay = .4; paper.addEventListener('focus', () => { if (paper.matches(':focus-visible')) { aim.hidden = false; put(); } }); paper.addEventListener('blur', () => { aim.hidden = true; }); const put = () => { aim.style.left = ax * 100 + '%'; aim.style.top = ay * 100 + '%'; };
    paper.addEventListener('keydown', e => { const m = { ArrowLeft: [-.06, 0], ArrowRight: [.06, 0], ArrowUp: [0, -.08], ArrowDown: [0, .08] }[e.key]; if (m) { ax = clamp(ax + m[0], .05, .95); ay = clamp(ay + m[1], .05, .8); aim.hidden = false; put(); } else if (e.key === 'Enter' || e.key === ' ') { const r = paper.getBoundingClientRect(), p = at(r.left + ax * r.width, r.top + ay * r.height); add(p[0], p[1], who(), 1); } else return; e.preventDefault(); });
  }
  function pin(k, x, y, z) { const b = badge(k, Math.round(90 * z)); b.className = 'pin'; b.style.left = (x / 300 + .5) * 100 + '%'; b.style.top = (255 - y) / 255 * 100 + '%'; b.style.width = b.style.height = 70 * z + 'px'; paper.append(b); }
  const repin = () => { if (sky) return; paper.replaceChildren($('#aim')); show.ev.forEach(e => pin(e.k, e.x, e.y, e.z)); drawScore(); };
  const PL = { harbour: { say: 'harbour night', min: 12, base: 3900, per: 9 }, wedding: { say: 'wedding', min: 5, base: 950, per: 5 }, village: { say: 'village night', min: 8, base: 1400, per: 6 } };
  function money() { const p = PL[show.place], avg = show.ev.length ? show.ev.reduce((a, e) => a + KIN[e.k].cost * e.z * e.z, 0) / Math.max(8, length()) : 0; return Math.round((p.base + avg * p.min * p.per) / 50) * 50; }
  function tell() {
    const n = show.ev.length, p = PL[show.place], end = length(); $('#play').hidden = !sky && !engine; $('#play').textContent = show.state === 'play' ? 'Stop' : 'Play it'; $('#play').disabled = $('#undo').disabled = $('#clear').disabled = !n;
    $('#cost').textContent = n ? `${n} ${n === 1 ? 'shell' : 'shells'} in ${Math.round(end)} seconds. At that pace a ${p.min}-minute ${p.say} is about £${money().toLocaleString('en-GB')}, with the barge, the permits and all of us.` : `A ${p.say} usually runs ${p.min} minutes. Draw a few seconds of it and we will price the rest.`;
    $('#drawsay').textContent = show.state === 'rec' ? 'We are writing it down. Keep going, or stop and it stops.' : n ? 'That is your show so far. Play it, pull through it, or touch the sky to add to it.' : 'Touch the sky. Every touch is written down, with its moment. Drag to fire a run of them.';
    if (!sky && score.dirty) repin();
    score.c.setAttribute('aria-valuenow', show.at.toFixed(1)); score.c.setAttribute('aria-valuetext', show.at.toFixed(1) + ' seconds of ' + end.toFixed(0));
  }
  function drawScore() {
    score.dirty = false; const c = score.c, w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (!w) return; if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(6,9,26,.6)'; g.fillRect(0, 0, w, h);
    const X = t => 8 + t / LONG * (w - 16), Y = y => h - 20 - (y - 40) / 210 * (h - 28); g.fillStyle = 'rgba(255,241,220,.9)'; g.font = '16px Laila,serif'; g.textBaseline = 'alphabetic'; for (let t = 0; t <= LONG; t += 5) { g.globalAlpha = .4; g.fillRect(X(t), h - 18, 1, 5); g.globalAlpha = .85; if (t % 10 === 0) { g.textAlign = t === 0 ? 'left' : t === LONG ? 'right' : 'center'; g.fillText(t === LONG ? '30 s' : t, X(t), h - 1); } } g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    for (const e of show.ev) { const k = KIN[e.k], x = X(e.t), y = Y(e.y), l = X(e.t + Math.min(5, k.last * .75)) - x, r = c => c.map(v => Math.min(255, v * 200 + 30) | 0), a = r(k.a), b = r(k.b), on = show.at > e.t - .05 && show.at < e.t + 1.2, q = g.createLinearGradient(x, 0, x + l, 0); q.addColorStop(0, `rgba(${a},1)`); q.addColorStop(.35, `rgba(${b},.7)`); q.addColorStop(1, `rgba(${b},0)`); g.fillStyle = q; const t = (on ? 5 : 3) * e.z; g.beginPath(); g.moveTo(x, y - t); g.quadraticCurveTo(x + l * .4, y - t * .5, x + l, y); g.quadraticCurveTo(x + l * .4, y + t * .5, x, y + t); g.arc(x, y, t, 1.57, 4.71); g.fill(); if (on) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } }
    g.globalCompositeOperation = 'source-over'; const x = X(show.at); g.fillStyle = '#ffbf5c'; g.fillRect(x - 1, 2, 2, h - 20); g.beginPath(); g.moveTo(x - 6, 0); g.lineTo(x + 6, 0); g.lineTo(x, 8); g.fill();
  }
  {
    const c = score.c; let on = false; const to = e => { const r = c.getBoundingClientRect(); seek(((e.clientX - r.left - 8) / (r.width - 16)) * LONG); }, seek = t => { if (!show.ev.length) return; show.state = 'idle'; show.at = clamp(t, 0, length()); score.dirty = true; tell(); stir(); };
    c.addEventListener('pointerdown', e => { on = true; c.setPointerCapture(e.pointerId); to(e); }); c.addEventListener('pointermove', e => { if (on) to(e); }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { on = false; });
    c.addEventListener('keydown', e => { const m = { ArrowLeft: -.25, ArrowRight: .25, PageDown: -2, PageUp: 2, Home: -99, End: 99 }[e.key]; if (m == null) return; seek(show.at + m); e.preventDefault(); });
  }
  const play = () => { if (!show.ev.length) return; if (show.state === 'play') { show.state = 'idle'; } else { show.at = -.9; show.state = 'play'; for (const s of show.shells) s.quiet = false; } tell(); stir(); };
  $('#play').addEventListener('click', play); $('#undo').addEventListener('click', () => { show.ev.pop(); show.state = 'idle'; rebuild(); show.at = Math.min(show.at, length()); score.dirty = true; tell(); stir(); }); $('#clear').addEventListener('click', () => { show.ev = []; show.state = 'idle'; show.at = 0; rebuild(); score.dirty = true; tell(); stir(); });
  let wrote = 0; function compose(seed) {                                              // a show written by the family: opening, a talk, a held breath, the end
    let q = seed * 9301 + 49297; const r = (a = 1, b = 0) => { q = (q * 9301 + 49297) % 233280; return b + (a - b) * q / 233280; }, ev = [], w = Math.min(105, halfWidth() * .8), put = (t, k, x, y, z) => ev.push({ k, x: Math.round(x * w), y: Math.round(y), t: Math.round(t * 20) / 20, z });
    const A = ['nell', 'twins', 'cousins'][seed % 3], B = ['cousins', 'nell', 'twins'][(seed + 1) % 3], s = seed % 2 ? 1 : -1; put(.8, A, 0, 125, .9); put(2, A, -.7 * s, 105, .7); put(2.5, A, .7 * s, 105, .7); for (let i = 0; i < 5; i++) put(4 + i * .42, B, (-.9 + i * .45) * s, 95 + i * 16, .6); put(7.2, 'fitz', .55 * s, 130, .95); put(7.8, 'fitz', -.55 * s, 130, .95); put(10.8, 'father', 0, 165, 1.15);
    put(14.4, 'twins', .45 * s, 155, .8); put(14.9, 'twins', -.45 * s, 120, .8); for (let i = 0; i < 7; i++) put(16.6 + i * .2, 'nell', (-1 + i / 3) * s, 80 + Math.sin(i / 6 * 3.14) * 62, .55); put(18.8, 'cousins', -.6, 165, .9); put(19, 'cousins', .6, 165, .9); put(20.6, 'father', .1 * s, 150, 1.05); put(21.7, 'gran', -.75, 160, 1); put(21.9, 'gran', .75, 160, 1); put(22.6, 'gran', 0, 195, 1.3); return ev.map(e => Object.assign(e, { y: clamp(e.y + Math.round(r(10, -10)), 45, 240) })); }
  $('#write').addEventListener('click', () => { show.ev = compose(++wrote); show.made = true; rebuild(); show.state = 'idle'; score.dirty = true; if (calm || !sky) { show.at = 11.9; tell(); score.dirty = true; stir(); } else play(); });
  $('#where').addEventListener('change', e => { show.place = e.target.value; goPlace(show.place); tell(); moon(); });

  /* ---- 5. the night, the name, the fuse ---- */
  const NAMEKEY = 'name'; const raft = { key: NAMEKEY, k: 2, at: [0, 8, -DIST], dx: 1, dz: 0, lit: -5, px: 1.1, col: COL.gold, n: 0, show() { const w = weight('order'); if (!sent && !wide() && $('#order').getBoundingClientRect().top < -H * .42) return false; const here = order[where.i] === 'order', on = here ? w > .1 : w > .5; if (on && !raft.was && !calm && !sent) raft.lit = -2; raft.was = on; raft.gone = w > .99 || !here ? null : raft.run * (1 - (.99 - w) / (wide() ? .6 : .16)); return raft.n && on; } }; world.push(raft);
  let nameBorn = 0, nameWas = '';
  function name(v) {
    v = Letters.plain(v.trim() || 'Your name here').slice(0, 24); if (v === nameWas || !sky) return; const kept = nameWas && v.startsWith(nameWas.slice(0, -1)) ? raft.lit : -2; nameWas = v; const full = Letters.width(v), one = full > (wide() ? 90 : 60) ? Letters.wrap(v, Math.max(34, full * .68)) : [v], b = Letters.beads(one, .95, 12.5, true); sky.setBeads(NAMEKEY, b); if (window.Crowd) Crowd.setName(b); raft.n = b.n; raft.run = b.run; raft.w = b.w; raft.rows = b.rows; raft.lit = calm ? b.run + 9 : Math.min(kept, b.run); placeRaft(); stir();
  }
  function placeRaft() { const c = sent ? cams.back() : cams.form(), m = mid('#raft'), d = DIST + c.z, half = m.w * W / H / c.f * d * .9; raft.k = Math.min(2 * half / raft.w, 3.4, (raft.rows > 1 ? .3 : .42) * m.h * 2 * d / c.f / 10); raft.at = [-raft.w * raft.k / 2, 7 + (raft.rows - 1) * 12.5 * raft.k + 3 * raft.k, -DIST]; raft.px = clamp(raft.k * .62, .5, 1.6); }
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']; const dateIn = $('#date'); let night = null;
  { const d = new Date(Date.now() + 864e5), z = n => String(n).padStart(2, '0'); dateIn.min = `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; const s = new Date(d.getFullYear(), d.getMonth() + 5, 15); while (s.getDay() !== 6) s.setDate(s.getDate() + 1); dateIn.value = `${s.getFullYear()}-${z(s.getMonth() + 1)}-${z(s.getDate())}`; }
  const FACE = { harbour: 200, wedding: 160, village: 240 };             // compass direction you look in, at each place
  function moon() {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(dateIn.value); if (!m) { night = null; moonNow = null; $('#moonsay').textContent = 'Choose a night and we will tell you about its moon.'; return; } const a = almanac(+m[1], m[2] - 1, +m[3]), day = new Date(+m[1], m[2] - 1, +m[3]), off = ((a.az - FACE[show.place] + 540) % 360) - 180, up = a.alt > 0, seen = up && Math.abs(off) < 80, l = a.lit;
    const shape = l < .03 ? 'No moon at all' : l < .35 ? 'A thin moon' : l < .65 ? 'Half a moon' : l < .96 ? 'A fat moon' : 'A full moon', pos = l < .03 ? '' : !up ? ', and it is below the horizon by then' : a.alt < 14 ? ', low over the ' + (Math.abs(off) < 60 ? 'water' : 'rooftops') : Math.abs(off) < 80 ? ', up over the water' : ', behind you';
    const verdict = l < .03 || !up || l < .2 ? 'A properly dark sky: our favourite.' : l < .65 ? 'Dark enough for blue, the shyest colour.' : 'We would use more gold and less blue.'; night = { text: `${DAYS[day.getDay()]} ${day.getDate()} ${MON[day.getMonth()]}`, dark: a.dark, year: +m[1] }; $('#moonsay').textContent = `${night.text}. Dark enough by ${a.dark}. ${shape}${pos}. ${verdict}`;
    const vis = clamp(off, wide() ? -26 : -9, wide() ? 26 : 9) / 57.3, al = clamp(a.alt, 9, wide() ? 28 : 21) / 57.3; moonNow = { phase: a.phase, on: up && l > .015 ? 1 : 0, dir: [Math.sin(vis) * Math.cos(al), Math.sin(al), -Math.cos(vis) * Math.cos(al)], seen }; stir();
  }
  dateIn.addEventListener('change', moon); dateIn.addEventListener('input', moon); $('#for').addEventListener('input', e => name(e.target.value));
  world[0].tick = dt => { if (tl < TL.there - .1) return true; if (raft.lit < raft.run + 6) { raft.lit += dt * Math.max(26, raft.run / 1.6); stir(); return true; } };
  function burnFuse(dt) { fuse.t += dt; const q = fuse.t / fuse.dur; if (q >= 1.15) { const f = fuse.end; fuse = null; f(); return { key: 'none' }; } const at = q * fuse.run; return { key: 'fuse', x: 0, y: 0, k: 1, lit: at + fuse.run * 0, gone: at - 26, px: 3, col: [1, .55, .16], flick: 1 }; }
  function lightFuse(from, to, end) { // a fuse from the button to the barge
    const a = from.getBoundingClientRect(), p0 = [a.right + 14, a.top + a.height / 2], p1 = [lerp(p0[0], W, .5), p0[1] + 10], p2 = [W * .5 + 60, to[1] + 90], p3 = to, pts = []; let run = 0, px = p0; for (let i = 0; i <= 260; i++) { const t = i / 260, u = 1 - t, q = [0, 1].map(k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]); q[0] += Math.sin(t * 21) * 7 * Math.sin(t * 3.14); run += Math.hypot(q[0] - px[0], q[1] - px[1]); px = q; pts.push(q[0], -q[1], run); }
    sky.setBeads('fuse', { pts: new Float32Array(pts), n: 261 }); fuse = { t: 0, dur: 1.5, run, end }; Sound.fizz(); stir();
  }
  $('#form').addEventListener('submit', e => {
    e.preventDefault(); const er = $('#err'), who = $('#for').value.trim(), mail = $('#email').value.trim(), bad = !who ? ['#for', 'Who is it for? A name, or a place, or both.'] : !night ? ['#date', 'Which night? Choose a date.'] : !/^\S+@\S+\.\S+$/.test(mail) ? ['#email', 'That email address will not reach you. Please look at it again.'] : null; $$('.f input').forEach(i => i.removeAttribute('aria-invalid'));
    if (bad) { er.textContent = bad[1]; $(bad[0]).setAttribute('aria-invalid', 'true'); $(bad[0]).focus(); return; } er.textContent = ''; if (!show.ev.length) { show.ev = compose(1); rebuild(); }
    const c = cams.order(), to = sky ? sky.see([0, 4, -DIST], c) : [W / 2, H / 2], done = () => { $('#form').hidden = true; $('#sent').hidden = false; sent = { who }; name(who); root.classList.add('sent'); const eyes = sky && !calm && window.Crowd && Crowd.ready && Crowd.who('small').H; if (eyes) tl = 0; $('#sentsay').textContent = `This one is for ${who}. ${night.text}, at ${night.dark}.`; $('#sentsay').focus({ preventScroll: true }); $('#again').hidden = !sky; if (sky) { raft.lit = calm ? raft.run + 9 : -2; show.at = calm ? 12 : eyes ? -5 : -2; show.state = calm ? 'idle' : 'play'; for (const s of show.shells) s.quiet = false; $('#order').scrollIntoView({ behavior: 'auto', block: 'start' }); stir(); } };
    if (calm || !sky) done(); else { $('#light').disabled = true; lightFuse($('#light'), to, () => { $('#light').disabled = false; done(); }); }
  });
  $('#again').addEventListener('click', () => { raft.lit = -2; show.at = -1.5; show.state = 'play'; stir(); }); $('#change').addEventListener('click', () => { sent = null; tl = 99; root.classList.remove('sent'); show.state = 'idle'; $('#sent').hidden = true; $('#form').hidden = false; $('#for').focus({ preventScroll: true }); stir(); });
  /* a link that carries the whole show: each shell is 5 letters */
  const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', two = n => AB[n >> 6 & 63] + AB[n & 63];
  const pack = () => show.ev.map(e => AB[NAMES.indexOf(e.k) * 8 + clamp(Math.round((e.z - .4) / .15), 0, 7)] + two(Math.round(e.t * 20)) + AB[clamp(Math.round((e.x + 230) / 460 * 63), 0, 63)] + AB[clamp(Math.round((e.y - 40) / 210 * 63), 0, 63)]).join('');
  const unpack = s => { const o = []; for (let i = 0; i + 4 < s.length && o.length < 80; i += 5) { const v = [0, 1, 2, 3, 4].map(k => AB.indexOf(s[i + k])); if (v.some(x => x < 0) || (v[0] >> 3) > 5) return o; o.push({ k: NAMES[v[0] >> 3], z: .4 + (v[0] & 7) * .15, t: Math.min(LONG, (v[1] * 64 + v[2]) / 20), x: Math.round(v[3] / 63 * 460 - 230), y: Math.round(v[4] / 63 * 210 + 40) }); } return o; };
  $('#copy').addEventListener('click', async () => { const u = location.href.split('#')[0] + '#for=' + encodeURIComponent(sent ? sent.who : '') + '&at=' + show.place + '&on=' + dateIn.value + '&show=' + pack(); try { await navigator.clipboard.writeText(u); $('#copysay').textContent = 'Copied. Whoever opens it sees this show, with the name on the water.'; } catch (e) { $('#copysay').textContent = u; } });
  function fromLink() { const h = new URLSearchParams(location.hash.slice(1)); const ev = h.get('show') && unpack(h.get('show')); if (!ev || !ev.length) return false; const who = (h.get('for') || '').slice(0, 18); show.ev = ev; show.made = true; if (PL[h.get('at')]) { show.place = h.get('at'); $(`#where input[value=${show.place}]`).checked = true; goPlace(show.place); mix = 1; } if (/^\d{4}-\d\d-\d\d$/.test(h.get('on') || '')) dateIn.value = h.get('on'); moon(); $('#for').value = who; name(who); rebuild(); tell(); $('#form').hidden = true; $('#sent').hidden = false; sent = { who: who || 'you' }; root.classList.add('sent'); $('#sentsay').textContent = `Somebody drew this show for ${who || 'you'}.${night ? ' ' + night.text + ', at ' + night.dark + '.' : ''}`; $('#change').textContent = 'Draw one back'; $('#change').onclick = () => { $('#draw').scrollIntoView(); $('#clear').click(); };
    $('#order').scrollIntoView({ behavior: 'instant', block: 'start' }); raft.lit = calm ? raft.run + 9 : -2; show.at = calm ? 12 : -2.5; show.state = calm ? 'idle' : 'play'; return true; }

  /* ---- 6. the quiet: wait, and one of them is late ---- */
  const hush = { t: 0, n: 0 }; setInterval(() => {
    if (Sound.on && where.name === 'quiet' && now() > (hush.lap || 0)) { hush.lap = now() + 4 + Math.random() * 6; Sound.lap(); }
    if (document.hidden || calm || !sky || where.name !== 'quiet' || where.t > .1) { hush.t = 0; return; } const still = now() - lastInput; if (still < 7 || hush.n > 2) return; if (hush.n === 0 || still > 7 + hush.n * 13) { hush.n++; const s = fire('baby', wide() ? 40 : 8, 78, { size: 1.1, up: 1.7 }); s.kin.puff = .5; s.onburst = () => { $('#quietsay').textContent = ['There is always one late. That was the baby.', 'And again. We did not plan that one either.', 'Bedtime.'][hush.n - 1]; }; }
  }, 500); let lastInput = now(); for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'scroll', 'touchmove']) addEventListener(n, () => { lastInput = now(); }, { passive: true });

  /* ---- start ---- */
  $('#sound').addEventListener('click', e => { const on = Sound.toggle(); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Mute' : 'Play sound'; if (on) setTimeout(() => { if (Sound.failed) { Sound.toggle(); $('#sound').textContent = 'No sound here'; $('#sound').disabled = true; } }, 2500); stir(); });
  const past = () => root.classList.toggle('past', scrollY > 30); addEventListener('scroll', () => { past(); stir(); }, { passive: true }); past(); addEventListener('pointerdown', stir, { passive: true });
  let seen = false, clock0 = 0, lazy = false, beat = 0, owed = 0; const origFrame = frame, step = dt0 => { const t1 = now(), dt = t1 - clock0 < 1 ? Math.max(.004, t1 - clock0) : dt0; clock0 = t1; let m = false;       // the true clock, so a slow phone sees fewer pictures but the same show
    if (raft.n && weight('order') > 0 && raft.tick(dt)) m = true; if (lazy && (++beat % 3)) { owed += dt; return true; } try { const r = origFrame(dt + owed); owed = 0; if (!seen) { seen = true; root.classList.add('on'); early0(); } lazy = r && breeze < .35 && !calm && where.t === 0 && show.state === 'idle' && !turn.busy && mix === 1 && tl > TL.end && air.every(s => s.age > s.kin.last && !s.label) && (where.name === 'harbour' || where.name === 'draw' || where.name === 'order' || where.name === 'quiet');       // nothing left but smoke drifting: 20 pictures a second are plenty
      return r || m; } catch (e) { console.error(e.stack || e); flat(); return false; } };
  function flat() { root.classList.add('flat'); $('#family .words p').textContent = 'Nobody in this family can hold still for a photograph. These are from memory.'; show.state = 'idle'; score.dirty = true; if (engine && engine.live) engine.live.stats.running = false; heads.forEach(h => { h.el.classList.remove('fire'); h.el.style.height = ''; }); sky = null; try { rebuild(); tell(); moon(); name($('#for').value); } catch (e) { console.error(e.message); } meet('gran', true); if (document.fonts) document.fonts.ready.then(drawScore); }
  function start() {
    const bad = e => { if (/shader|link|compile|ERROR/i.test(e.message)) console.error(e.message); flat(); }; let pre; try { pre = Sky(canvas); } catch (e) { bad(e); return; }
    const t0 = now(), wait = () => { if (!pre.done() && now() - t0 < 12) { setTimeout(wait, 20); return; } try { sky = pre.make(); } catch (e) { bad(e); return; } begin(); }; wait();      // the words can be read while the graphics chip gets ready
  }
  function begin() {
    $('#turn').replaceChildren();
    engine = {}; if (window.Crowd) Crowd.build(sky.gl, { see: () => cam, size: () => [W, H], narrow: () => !wide(), calm, ready: stir });
    engine.live = Live({ canvas, maxDpr: 2, maxPixels: matchMedia('(pointer:coarse)').matches ? 1.15e6 : 1.9e6, resize(w, h, d) { const wide0 = W; W = w; H = h; sky.size(w, h, d); if (window.Crowd && Crowd.crowdIn && Crowd.isIn === wide()) Crowd.crowdIn(); setHeads(); if (raft.n) placeRaft(); if (show.ev.length) rebuild(); score.dirty = true; stirred = Math.max(stirred, now() - 7); }, frame: step, lost: flat });
    rebuild(); tell(); moon(); name($('#for').value); meet($('#kin input:checked').value, true); show.place = $('#where input:checked').value; goPlace(show.place); tell();
    if (!fromLink() && !calm) { const s = fire('gran', wide() ? 34 : 14, wide() ? 166 : 146, { size: wide() ? 1.15 : 1 }); s.t = T - 1.5; s.heard = true; const n = fire('nell', wide() ? -72 : -50, wide() ? 112 : 96, { size: .8 }); n.t = T - .55; n.heard = true; }
    if (calm) { for (const [k, x, y, z] of [['gran', 30, 165, 1.15], ['nell', -60, 115, .85]]) fire(k, x * (wide() ? 1 : .8), y, { size: z }); }
    if (document.fonts) document.fonts.ready.then(() => { score.dirty = true; setHeads(); stir(); }); engine.live.wake();
  }
  window.__demo = { get engine() { return engine; }, show, turn, air, get where() { return where; }, get cam() { return cam; }, get sky() { return sky; }, fire, bare() { heads.length = 0; world.length = 0; shadeEls.length = 0; document.querySelectorAll('header,main,#names').forEach(e => { e.style.visibility = 'hidden'; }); stir(); }, get T() { return T; }, eyes(t) { tl = t; hold = true; stir(); }, on() { hold = false; } };
  start();
})();
