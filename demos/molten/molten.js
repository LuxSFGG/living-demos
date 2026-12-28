/* Molten: the page. What is where, what the hand does, the word you write, the tune, the counter and the casting. oil.js does the drawing. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), all = s => [...document.querySelectorAll(s)], root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  let E = null;                                          // the engine, once it runs
  const word = { text: '' };

  // ---------- a line of type, as big as its seat allows ----------
  const pen = document.createElement('canvas').getContext('2d');
  function fit(el, w, h) { pen.font = '800 100px Unbounded, "Arial Black", sans-serif'; const m = pen.measureText(el.textContent).width - el.textContent.length * 4; el.style.fontSize = Math.max(18, Math.min(100 * w / m, h)) + 'px'; }
  function fits() { const n = $('seat-name'), r = $('seat-run'), t = $('mould'); fit($('yours'), n.clientWidth * .96, n.clientHeight * .62); fit($('build'), r.clientWidth * .96, (r.clientHeight - 60) * .6); fit($('thanks'), t.clientWidth * .96, t.clientHeight * .7); }

  function engine() {
    const canvas = $('oil'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) return null;
    const O = Oil(gl), S = O.S; root.classList.add('live');
    let bare = false, sizing = 0, settled = false, W = 1, H = 1, energy = 9, clock = 0, lastY = scrollY, heatT = 0, seeded = false, warm = 0, oil = .7, grid = 0, wantGrid = 0, tick = 0, cold = false, ready = false;
    const look = [0, 0, 0], P = { x: 0, y: 0, vx: 0, vy: 0, t: 0, down: false, on: 0, hue: 0, tap: false, moved: 0, heat: 0 }, tilt = [0, 0], tiltTo = [0, 0], beat = { a: 0, p: 0 }, boxes = [];
    const items = all('[data-metal]').map(el => ({ el, tex: null, on: true, fill: 'later' in el.dataset ? 0 : undefined, born: 'later' in el.dataset, w: 0, h: 0 })), by = id => items.find(i => i.el.id === id), soaps = all('.soap');

    // ---------- moulds: every headline is cast from its own type ----------
    function blur(a, w, h) { const t = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) t[i] = (a[i - 1] + 2 * a[i] + a[i + 1]) >> 2; for (let y = 1; y < h - 1; y++) for (let x = 0, i = y * w; x < w; x++, i++) a[i] = (t[i - w] + 2 * t[i] + t[i + w]) >> 2; }
    const PAD = 6, pieces = t => { const out = []; if (/[\u0590-\u0dff\u0e00-\u109f]/.test(t)) for (const m of t.matchAll(/\S+/g)) out.push([m.index, m[0]]); else if (window.Intl && Intl.Segmenter) { for (const s of new Intl.Segmenter().segment(t)) if (s.segment.trim()) out.push([s.index, s.segment]); } else { let i = 0; for (const c of t) { if (c.trim()) out.push([i, c]); i += c.length; } } return out; };
    function raster(el, k, shape) {
      const r = el.getBoundingClientRect(), w = Math.ceil((r.width + PAD * 2) * k), h = Math.ceil((r.height + PAD * 2) * k), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.scale(k, k); x.fillStyle = '#fff';
      if (shape) { x.beginPath(); x.roundRect ? x.roundRect(PAD, PAD, r.width, r.height, r.height / 2) : x.rect(PAD, PAD, r.width, r.height); x.fill(); }
      else { const st = getComputedStyle(el); x.font = `800 ${st.fontSize} Unbounded, "Arial Black", sans-serif`; const m = x.measureText('Hg'), up = m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent), g = document.createRange(), tw = document.createTreeWalker(el, 4);
        for (let n; n = tw.nextNode();) for (const [i, s] of pieces(n.data)) { g.setStart(n, i); g.setEnd(n, i + s.length); const b = g.getBoundingClientRect(); x.fillText(s, b.left - r.left + PAD, b.top - r.top + PAD + b.height * up); } }
      const d = x.getImageData(0, 0, w, h).data, a = new Uint8Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; c.width = 0; return { a, w, h, cw: r.width, ch: r.height };
    }
    function cast(i, shape) { try { const q = raster(i.el, S.k, shape); blur(q.a, q.w, q.h); if (i.tex) O.forget(i.tex); i.tex = O.letter(q.w, q.h, q.a); i.w = q.w / S.k; i.h = q.h / S.k; i.cw = q.cw; i.ch = q.ch; i.said = i.el.textContent; i.size = shape ? 40 : parseFloat(getComputedStyle(i.el).fontSize); } catch (e) { i.el.style.color = 'inherit'; } }
    const recast = () => { for (const i of items) cast(i); cold = false; };

    // ---------- the points: where each one belongs ----------
    let half = 1, pointsIn = false;
    function mark() {
      const c = document.createElement('canvas'), w = 720; let h = 720; const x = c.getContext('2d', { willReadFrequently: true });
      if (word.text) { x.font = '800 100px Unbounded'; const s = 100 * w * .98 / x.measureText(word.text).width; h = Math.min(720, Math.round(s * 1.1)); c.width = w; c.height = h; x.font = `800 ${Math.min(s, 640)}px Unbounded`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(word.text, w / 2, h * .54); }
      else { c.width = w; c.height = h; x.lineCap = 'round'; x.beginPath(); x.moveTo(360, 26); x.bezierCurveTo(420, 190, 610, 300, 610, 458); x.arc(360, 458, 250, 0, Math.PI); x.bezierCurveTo(110, 300, 300, 190, 360, 26); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 22; for (const r of [186, 128, 70]) { x.beginPath(); x.arc(360, 458, r, Math.PI * (.08 + r / 900), Math.PI * (1.02 - r / 900) + Math.PI * .55); x.stroke(); } }
      const d = x.getImageData(0, 0, w, h).data, at = [], out = new Float32Array(O.points.N * 2); for (let y = 0; y < h; y += 2) for (let X = 0; X < w; X += 2) if (d[(y * w + X) * 4 + 3] > 120) at.push([X, y]); c.width = 0; if (!at.length) at.push([w / 2, h / 2]);
      let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < O.points.N; i++) { const q = at[rnd() * at.length | 0]; out[i * 2] = (q[0] + rnd() * 2 - w / 2) / (w / 2); out[i * 2 + 1] = (q[1] + rnd() * 2 - h / 2) / (w / 2); } O.points.homes(out); mark.tall = h / w;
    }

    const live = Live({ canvas, maxDpr: 2, maxPixels: touch ? 1.6e6 : 2.6e6, resize(w, h, d) { if (ready && !settled && (Math.abs(w - W) > 1 || Math.abs(h - H) > 1)) { clearTimeout(sizing); sizing = setTimeout(() => { settled = true; live.fit(true); settled = false; live.wake(); }, 170); return; } const fresh = O.size(W = w, H = h, d, Math.min(w, h) < 700); if (ready) { fits(); if (fresh) seed(); recast(); } energy = Math.max(energy, 1.5); if (ready) { lastY = scrollY; frame(.001); } $('cells').textContent = S.sim.join(' × '); }, frame, lost() { stop(); steps.forEach(l => { l.firstElementChild.style.opacity = ''; }); $('send').classList.remove('gone'); $('send').removeAttribute('aria-disabled'); root.classList.remove('live', 'away'); flat(); E = null; } });
    const settle = s => { energy = Math.max(energy, still ? .02 : s); }, wake = (s = 4) => { settle(s); live.wake(); };

    // ---------- slow stirring that dies away when nobody is there ----------
    const STIR = [[.27, .62, .18, .14, .085, .061, 0], [.73, .40, .17, .16, .058, .093, 2.1], [.50, .20, .26, .08, .047, .077, 4.2]], at = (s, t) => [(s[0] + s[2] * Math.sin(s[4] * t * 6.283 + s[6])) * W, (1 - s[1] - s[3] * Math.cos(s[5] * t * 6.283 + s[6] * 1.7)) * H]; let next = .3; const big = () => Math.min(W, H);
    function drift(dt, k) { for (const s of STIR) { const a = at(s, clock - dt), b = at(s, clock); O.push(b[0], b[1], (b[0] - a[0]) / dt * 1.6 * k, (b[1] - a[1]) / dt * 1.6 * k, big() * .11); } next -= dt; if (next <= 0) { next = .5 + Math.random() * .8; const [x, y] = at(STIR[Math.random() * 3 | 0], clock); O.drip(x, y, (.28 + Math.random() * .40) * k, Math.random(), big() * (.07 + Math.random() * .05)); } }
    function seed() { for (let i = 0; i < 12; i++) { const x = (.05 + Math.random() * .9) * W, y = (.05 + Math.random() * .9) * H, a = Math.random() * 6.283, v = (.3 + Math.random() * .5) * big(); O.push(x, y, Math.cos(a) * v, Math.sin(a) * v, big() * .2); O.drip(x, y, .35 + Math.random() * .5, Math.random(), big() * (.10 + Math.random() * .12)); } if (still) O.moulds([]); else place(); O.forge(.016, 0, true, [], [], 0); for (let i = 0; i < (still ? 120 : 50); i++) O.step(1 / 40, 0, 0, 0); cold = false; }      // without motion the letters leave no mark in the oil, since that picture stays all the way down


    // ---------- what is in view ----------
    const box = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, seen = q => q.y < H + 40 && q.y + q.h > -40;
    let moulds = [];
    function place() { moulds = []; for (const i of items) { if (!i.on || !i.tex) continue; const b = i.b = box(i.el); if (!seen(b)) continue; moulds.push({ tex: i.tex, x: b.x - PAD, y: b.y - PAD, w: i.w, h: i.h, fill: i.fill, land: i.land, drain: i.drain, size: i.size || 40 }); if (!i.born && b.y < innerHeight * .9 && b.y + b.h > 40) { i.born = true; if (!still) { boxes.push({ i, t: .1, k: .46 }); } } } O.moulds(moulds); }

    const secs = all('main > section'), weather = [[0, .62], [.05, .95], [.10, .45], [.24, .85], [.34, 1.1], [.20, .34], [.46, .9], [1, .8]].map((q, i) => [secs[i], ...q]), lightIn = () => { const r = $('light').getBoundingClientRect(); return r.top < innerHeight * .6 && r.bottom > innerHeight * .4; };
    const wellEl = $('seat-well'), soundEl = $('seat-sound'), pointsEl = $('seat-points'), runEl = $('seat-run'), lightEl = $('light'), steps = all('#steps li'); let hid = false, stage = -1, chosen = -1, chosenY = 0;
    function frame(dt) {
      clock += dt; energy -= dt; const y = scrollY, dy = y - lastY; lastY = y; const k = r => still ? 1 : 1 - Math.exp(-dt * r), vh = innerHeight; if (Math.abs(dy) > .5) { settle(3); cold = false; if (Math.abs(dy) > 3) { const away = dy > 0 && y > vh * .3; if (away !== hid) root.classList.toggle('away', hid = away); } }
      place(); const alive = clamp(energy / 2.5, 0, 1), hots = [];
      // the hand
      if (!still) {
        const idle = (performance.now() - P.moved) / 1000; if (P.tap) { P.tap = false; O.drip(P.x, P.y, .6, P.hue, big() * .10); O.burst(P.x, P.y, 9, big() * .16); }
        if (P.stir) { P.stir = false; const sp = Math.hypot(P.vx, P.vy); O.push(P.x, P.y, P.vx * .55, P.vy * .55, big() * (touch ? .085 : .06)); O.drip(P.x, P.y, .03 + Math.min(sp / 5200, .2), (clock * .05 + P.hue) % 1, big() * .055); }
        const on = moulds.length && items.some(i => i.on && i.b && P.x > i.b.x - 8 && P.x < i.b.x + i.b.w + 8 && P.y > i.b.y - 8 && P.y < i.b.y + i.b.h + 8); P.heat = mix(P.heat, on && P.down ? 1 : on && !touch && idle < .4 ? .25 : 0, k(8)); if (P.heat > .02) { hots.push({ x: P.x, y: P.y, r: big() * (touch ? .13 : .085), k: 2.4 * P.heat }); heatT = 7; if (P.down) { settle(3); if (P.heat > .8 && (P.long = (P.long || 0) + dt) > .5) melted(); } }
        P.on = mix(P.on, idle < .15 || P.down ? 1 : 0, k(12));
      }
      const hot = []; for (let i = boxes.length; i--;) { const q = boxes[i], b = q.i ? box(q.i.el) : q; q.t -= dt; hot.push({ x: b.x - 10, y: b.y - 10, w: b.w + 20, h: b.h + 20, k: q.k }); heatT = 7; if (q.t <= 0) boxes.splice(i, 1); }
      let fall = .075; if (pour) fall = pouring(dt, hots, hot); const quick = lightIn(); if (quick && !tune && !pour) { energy = Math.min(energy, 1.7); heatT = Math.min(heatT, 1.9); } heatT = Math.max(0, heatT - dt); if (heatT > 0) settle(.2);
      if (!still) { if (alive > 0) drift(dt, alive); O.step(dt, dy / dt * .8, dy * .45, -y * .45 / H); }
      if (heatT > 0 && !still) { O.forge(dt, dy, false, hots, hot, fall, quick ? 3 : 1); cold = false; } else if (!cold) { O.forge(dt, dy, true, [], [], 0); cold = true; }

      // the pictures inside the page
      const wb = box(wellEl), sb = box(soundEl), pb = box(pointsEl), rb = box(runEl); { let w = 0, t = .8, best = 1e9; for (const [e, a, b] of weather) { const q = e.getBoundingClientRect(), d = Math.max(0, q.top - vh * .5, vh * .5 - q.bottom); if (d < best) { best = d; w = a; t = b; } } warm = mix(warm, w, k(1.6)); oil = mix(oil, t, k(1.4)); }
      const sway = clock * .5, tk = k(5); tilt[0] = mix(tilt[0], tiltTo[0] + (still ? .12 : .10 * Math.sin(sway) * alive), tk); tilt[1] = mix(tilt[1], tiltTo[1] + (still ? -.10 : .08 * Math.cos(sway * .8) * alive), tk);
      if (tune) { settle(1); playing(sb); } beat.a *= Math.exp(-dt * 2.6); beat.p += dt * 13;
      let st = -1; if (rb.y < vh * .55 && rb.y + rb.h > vh * .30) { const line = vh * (rb.x > W * .3 ? .55 : .80); steps.forEach((l, i) => { if (l.getBoundingClientRect().top < line) st = i; }); st = Math.max(st, 0); if (chosen >= 0) { if (Math.abs(y - chosenY) > vh * .12) chosen = -1; else st = chosen; } }
      if (st >= 0 || stage >= 0) { const edge = rb.x > W * .3 ? -1e4 : rb.y + rb.h; steps.forEach(l => { const b = l.firstElementChild, t = b.getBoundingClientRect(); b.style.opacity = clamp((t.top + 34 - edge) / 60, 0, 1); }); }
      if (st !== stage) { stage = st; steps.forEach((l, i) => l.firstElementChild.firstElementChild.setAttribute('aria-current', i === st ? 'step' : 'false')); settle(3); }
      look[0] = mix(look[0], st === 0 ? 1 : 0, k(5)); look[1] = mix(look[1], st === 1 ? 1 : 0, k(4)); look[2] = mix(look[2], st === 3 ? 1 : 0, k(2)); grid = mix(grid, wantGrid && lightEl.getBoundingClientRect().bottom > vh * .25 && lightEl.getBoundingClientRect().top < vh * .8 ? 1 : 0, k(5)); if (st === 3 && alive > 0 && !still && Math.random() < dt * 5) { O.drip(Math.random() * W, Math.random() * H, .6, Math.random(), big() * .12); O.burst(Math.random() * W, Math.random() * H, 5, big() * .2); }
      const soap = []; if (!bare) for (const e of soaps) { if (e === pointsEl) { if (seen(pb)) soap.push({ x: pb.x + 14, y: pb.y + 14, w: pb.w - 28, h: pb.h - 28 }); continue; } const b = box(e); if (b.w && seen(b) && e.style.opacity !== '0') soap.push(b); }
      O.show({ uTime: clock, uWarm: warm, uGrid: grid, uSketch: look[0], uCoarse: look[1], uFullness: look[2], uThick: oil, uBlock: clamp(by('build').h / 9, 5, 16), uTilt: tilt, uWell: [wb.x + wb.w / 2, wb.y + wb.h / 2, Math.min(wb.w * .52, wb.h * .49), seen(wb) ? 1 : 0], uBeat: [sb.x + sb.w / 2, sb.y + sb.h / 2, beat.a, beat.p], soap });
      if (seen(pb)) { if (!mark.tall) mark(); const hf = Math.min(pb.w * .47, pb.h * .47 / Math.min(1, mark.tall)) ; half = hf; O.points.step(Math.min(dt, .025), pb.x + pb.w / 2, pb.y + pb.h / 2, hf, pointsIn ? -dy : 0, P, touch ? P.on : P.on, still || !pointsIn); pointsIn = true; O.points.show(clamp(hf * .0062, .9, 1.7), 1, box(pointsEl.previousElementSibling)); } else pointsIn = false;
      count(); return energy > 0;
    }

    const melted = () => { if (!melted.once) { melted.once = true; setTimeout(() => { const h = $('hint'); h.style.minHeight = h.offsetHeight + 'px'; h.textContent = 'It sets again. Every headline melts.';      // same height, so that the button below does not move under a finger
      }, 1200); } };

    // ---------- the honest counter ----------
    const drawn = []; let said = '', offT = 0; function count() { const t = performance.now(); drawn.push(t); while (drawn[0] < t - 1000) drawn.shift(); if (t - tick > 240) { tick = t; meter(drawn.length); } clearTimeout(offT); offT = setTimeout(() => { drawn.length = 0; meter(0); }, 700); }
    function meter(n) { const a = String(Math.min(n, 60)), b = n ? 'frames drawn in the last second' : 'frames. Nothing is drawn until you touch it again'; if ($('fps').textContent !== a) $('fps').textContent = a; if (said !== b) $('fpssay').textContent = said = b; }

    // ---------- hands ----------
    function go(x, y, first) { const t = performance.now(), dt = Math.max(.008, (t - P.moved) / 1000); if (!first && dt < .15) { P.vx = mix(P.vx, clamp((x - P.x) / dt, -2600, 2600), .6); P.vy = mix(P.vy, clamp((y - P.y) / dt, -2600, 2600), .6); if (Math.hypot(P.vx, P.vy) > 12) P.stir = true; } else P.vx = P.vy = 0; P.x = x; P.y = y; P.moved = t; wake(5); }
    addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; go(e.clientX, e.clientY); const b = box(wellEl); tiltTo[0] = clamp((e.clientX - b.x - b.w / 2) / (W * .5), -1, 1) * -.55; tiltTo[1] = clamp((e.clientY - b.y - b.h / 2) / (H * .5), -1, 1) * -.55; }, { passive: true });
    addEventListener('pointerdown', e => { if (e.button) return; P.hue = Math.random(); go(e.clientX, e.clientY, true); P.down = true; if (!e.target.closest('input,textarea,button,a')) P.tap = true; }, { passive: true });
    addEventListener('touchmove', e => { const t = e.touches[0], b = box(wellEl); go(t.clientX, t.clientY); if (seen(b) && !tilting) { tiltTo[0] = clamp((t.clientX - b.x - b.w / 2) / (b.w * .5), -1, 1) * -.55; tiltTo[1] = clamp((t.clientY - b.y - b.h / 2) / (b.h * .5), -1, 1) * -.55; } }, { passive: true });
    for (const n of ['pointerup', 'touchend', 'touchcancel', 'blur']) addEventListener(n, () => { P.down = false; });
    addEventListener('contextmenu', e => { if (touch && e.target.closest('[data-metal],.seat')) e.preventDefault(); });
    addEventListener('scroll', () => wake(3), { passive: true });
    let tilting = false; const lean = () => addEventListener('deviceorientation', e => { if (e.gamma == null) return; const r = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * Math.PI / 180, gx = e.gamma * Math.cos(r) + e.beta * Math.sin(r), gy = e.beta * Math.cos(r) - e.gamma * Math.sin(r); if (!tilting || tilting !== r + 9) { tilting = r + 9; lean.x = gx; lean.y = gy; } const a = clamp((gx - lean.x) / 30, -1, 1) * .55, b = clamp((gy - lean.y) / 30, -1, 1) * .55; if (Math.abs(a - tiltTo[0]) + Math.abs(b - tiltTo[1]) > .02) { tiltTo[0] = a; tiltTo[1] = b; if (seen(box(wellEl))) wake(1.2); } });
    if (touch) { $('tiltsay').textContent = 'Lean the phone, or drag a finger, and look round the edge.'; if (window.DeviceOrientationEvent) { if (DeviceOrientationEvent.requestPermission) { $('tilt').hidden = false; $('tilt').onclick = () => DeviceOrientationEvent.requestPermission().then(a => { if (a === 'granted') lean(); $('tilt').hidden = true; }).catch(() => { $('tilt').hidden = true; }); } else lean(); } }

    // ---------- casting: the button runs down into the mould ----------
    let pour = null; const button = { el: $('send'), tex: null, on: false, born: true }; items.push(button);
    function pouring(dt, hots, hot) {
      const p = pour, t = p.t += dt, b = box(button.el), th = by('thanks'), m = box(th.el); settle(3); heatT = 7; button.on = t < 1.35; button.drain = clamp((t - .3) / 1.0, 0, 1.1); if (button.on) hot.push({ x: b.x - 2, y: b.y - 2, w: b.w + 4, h: b.h + 4, k: 3.05 }); if (t > .03) button.el.classList.add('gone');       // the button is liquid: its level drops while it runs out below
      const q = Math.max(0, t - .22), top = b.y + b.h * .72, end = m.y + m.h * .75, tail = Math.max(0, t - 1.35); S.flow = q > 0 && top + 900 * tail * tail < end ? [b.x + b.w / 2, top + 900 * tail * tail, Math.min(end, top + 60 * q + 1300 * q * q), clamp(b.w * .045, 6, 10)] : null;       // the stream: it falls faster and faster, then runs dry from the top
      th.land = clamp((b.x + b.w / 2 - m.x) / m.w, 0, 1); th.fill = clamp((t - .62) / 1.5, 0, 1) * 2; if (t > .6 && t < 2.35) hot.push({ x: m.x - 8, y: m.y - 8, w: m.w + 16, h: m.h + 16, k: 2.52 });
      if (t > 4.6) { button.el.classList.remove('gone'); button.el.removeAttribute('aria-disabled'); th.fill = undefined; pour = null; } return t < 1 ? .30 : .075;
    }

    // ---------- the tune: put together here, note by note, from recordings (reel.js): a bass drum, a stick on the rim of a snare drum, a hi-hat, a plucked double bass and a dan tranh, a zither with steel strings ----------
    let tune = null; const scale = [0, 3, 5, 7, 10, 12, 15], reel = Reel(SCORE);
    function start() {
      const A = new (window.AudioContext || window.webkitAudioContext)(), out = A.createGain(), press = A.createDynamicsCompressor(); out.gain.value = 0; out.gain.linearRampToValueAtTime(.8, A.currentTime + .2); press.threshold.value = -12; press.ratio.value = 4; out.connect(press).connect(A.destination);
      const echo = A.createDelay(1), back = A.createGain(), dull = A.createBiquadFilter(); echo.delayTime.value = .469; back.gain.value = .34; dull.frequency.value = 2600; echo.connect(dull).connect(back).connect(echo); dull.connect(out); const string = A.createGain(), send = A.createGain(); send.gain.value = .5; string.connect(out); string.connect(send).connect(echo);
      const T = { A, out, i: 0, at: 0, events: [], seed: 5 }, rnd = () => (T.seed = (T.seed * 16807) % 2147483647) / 2147483647, sx = 60 / 96 / 4, hit = (to, name, o) => reel.play(A, to, name, o), late = () => .006 * Math.random();
      const bar = () => { while (T.at < A.currentTime + .16) { const s = T.i % 16, b = (T.i / 16 | 0) % 4, rootN = [45, 41, 48, 43][b], t = T.at; if (s === 0 || s === 8 || s === 11 && b % 2) { hit(out, 'kick', { t, v: s === 11 ? .8 : 1.15 }); T.events.push({ t, k: 1 }); } if (s === 4 || s === 12) { hit(out, 'rim', { t: t + late(), v: .55, pan: -.15 }); T.events.push({ t, k: 2 }); } if (T.i > 31 && s % 2 === 0) hit(out, 'hat', { t: t + late(), v: s % 4 ? .24 : .13, pan: .3 });
          if (s % 2 === 0) hit(out, 'bass', { t: t + late(), note: rootN - 12 + (s === 14 ? 7 : 0), v: s % 8 ? .55 : .8, len: .24, fade: .05 }); if ((s % 3 === 0 || rnd() > .72) && T.i > 15) { const p = scale[rnd() * 7 | 0]; hit(string, 'string', { t: t + late(), note: 69 + p + (b === 1 ? -4 : 0), v: s % 4 ? .42 : .56, pan: .3 * (rnd() - .5) }); T.events.push({ t, k: 0, p: p / 15 }); } T.i++; T.at += sx; } };
      tune = T; wake(); reel.load(A).then(() => { if (tune !== T) return; T.at = A.currentTime + .12; bar(); T.timer = setInterval(bar, 40); }).catch(e => { if (tune !== T) return; console.error('the tune did not load', e); stop(); });
    }
    function stop() { if (!tune) return; const T = tune; tune = null; clearInterval(T.timer); T.out.gain.cancelScheduledValues(T.A.currentTime); T.out.gain.setTargetAtTime(0, T.A.currentTime, .06); setTimeout(() => T.A.close(), 400); $('play').textContent = 'Play it'; $('play').setAttribute('aria-pressed', 'false'); }
    function playing(b) { const now = tune.A.currentTime, x = b.x + b.w / 2, y = b.y + b.h / 2, r = Math.min(b.w, b.h) * .5; if (b.y > H * 1.3 || b.y + b.h < -H * .3) return stop(); if (still) return; while (tune.events.length && tune.events[0].t <= now) { const q = tune.events.shift(); if (q.k === 1) { beat.a = 1; beat.p = 0; O.burst(x, y, 17, r * .75); O.drip(x, y, .5, Math.random(), r * .4); } else if (q.k === 2) { for (const s of [-1, 1]) { O.push(x + s * r * .9, y, 0, -900, r * .3); O.drip(x + s * r * .9, y, .5, .2, r * .24); } } else { const px = x + (q.p - .5) * r * 2.1, py = y + r * .75; O.push(px, py, 0, -1300, r * .16); O.drip(px, py - r * .1, .7, q.p, r * .2); } } }
    $('play').onclick = () => { if (tune) return stop(); try { start(); } catch (e) { return; } $('play').textContent = 'Stop'; $('play').setAttribute('aria-pressed', 'true'); const r = soundEl.getBoundingClientRect(); if (r.top + r.height * .6 > innerHeight) soundEl.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); }; document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

    // ---------- buttons ----------
    $('works').onclick = () => { wantGrid = wantGrid ? 0 : 1; $('works').textContent = wantGrid ? 'Hide the works' : 'Show the works'; $('works').setAttribute('aria-pressed', String(!!wantGrid)); wake(6); };
    $('melt').onclick = () => { boxes.push({ i: items[0], t: 1.1, k: 1.05 }); melted(); wake(6); };
    steps.forEach((l, i) => { l.firstElementChild.firstElementChild.onclick = () => { chosen = i; chosenY = scrollY; wake(5); }; });
    for (const id of ['email', 'brief', 'yname']) $(id).addEventListener('input', e => { const r = box(e.target); if (still) return; const x = r.x + clamp(e.target.value.length % 34 * 10 + 20, 0, r.w - 10), y = r.y + r.h + 26; O.drip(x, y, .7, Math.random(), 30); O.push(x, y, (Math.random() - .5) * 300, 420, 34); wake(4); });

    const begin = () => { if (ready) { fits(); recast(); mark(); return wake(2); } ready = true; fits(); for (const i of items) if (i !== button) cast(i); seed(); energy = 9; mark(); lastY = scrollY; live.wake(); if (still) wake(); };
    const font = document.fonts.load('800 60px Unbounded'); Promise.race([font, new Promise(r => setTimeout(r, 1500))]).then(begin, begin); font.then(() => { if (ready && !begin.done) { begin.done = true; if (performance.now() > 1500) begin(); } }, () => {});
    let redo = 0; const check = () => { clearTimeout(redo); redo = setTimeout(() => { if (!ready) return; let any = false; for (const i of items) { if (i === button || !i.tex) continue; const r = i.el.getBoundingClientRect(); if (Math.abs(r.width - i.cw) > 1 || Math.abs(r.height - i.ch) > 1 || i.el.textContent !== i.said) { cast(i); any = true; } } if (any) { cold = false; wake(2); } }, 220); };
    const sizes = new ResizeObserver(check), wordsSeen = new MutationObserver(check); for (const i of items) if (i !== button) { sizes.observe(i.el); wordsSeen.observe(i.el, { childList: true, characterData: true, subtree: true }); }
    new ResizeObserver(() => { if (ready) wake(1.5); }).observe(document.body);
    return { live, O, S, items, P, look, tilt, wake, stop, get tune() { return tune; }, get pour() { return pour; }, get stage() { return stage; }, get grid() { return wantGrid; }, get heat() { return heatT; },
      write() { fits(); for (const id of ['yours', 'build']) { const i = by(id); cast(i); if (!still && i.b && seen(box(i.el))) boxes.push({ i, t: .12, k: .9 }); } if (!still && seen(box(by('yours').el))) { const b = box(by('yours').el), r = b.h * .75; for (let n = 0; n < 5; n++) { const x = b.x + Math.random() * b.w, y = b.y + (n & 1 ? -.7 : 1.7) * b.h; O.drip(x, y, .55, Math.random(), r); O.burst(x, y, 7, r * 1.4); O.push(x, y, (Math.random() - .5) * 900, 0, r); } } cold = false; mark(); wake(5); },      // a new name spills fresh oil round itself
      // one frame without the clear patches kept for the small print, cut out round the word
      keep() { const n = $('seat-name').getBoundingClientRect(), g = by('yours'), r = g.el.getBoundingClientRect(), q = canvas.width / W, w = Math.min(W, Math.max(r.width * 1.16, 300)), h = Math.min(H, Math.max(n.height, w * .8)), x = clamp(r.left + r.width / 2 - w / 2, 0, W - w), y = clamp(r.top + r.height / 2 - h / 2, 0, H - h), s = document.createElement('canvas'); s.width = Math.round(w * q); s.height = Math.round(h * q); lastY = scrollY; bare = true; frame(.001); bare = false; s.getContext('2d').drawImage(canvas, x * q, y * q, w * q, h * q, 0, 0, s.width, s.height); s.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (word.text || 'yours').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-') + '-molten.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); wake(2); },
      cast() { if (still) { by('thanks').fill = undefined; cold = false; wake(); return; } if (pour) return; cast(button, true); by('thanks').fill = 0; button.el.setAttribute('aria-disabled', 'true'); pour = { t: 0 }; wake(6); } };
  }

  // ---------- the page ----------
  try { E = engine(); } catch (e) { console.warn(e); root.classList.remove('live'); }
  function flat() { root.classList.add('flat'); for (const b of all('#steps button')) b.disabled = true; }
  if (!E) flat(), document.fonts.ready.then(fits), addEventListener('resize', fits);
  let typing; $('yname').addEventListener('input', e => { clearTimeout(typing); typing = setTimeout(() => { word.text = e.target.value.trim().toUpperCase(); $('yours').textContent = word.text || 'YOURS'; $('build').textContent = word.text || 'MOLTEN'; $('seat-points').setAttribute('aria-label', word.text ? word.text + ', made of thousands of points' : 'A drop made of thousands of points'); if (E) E.write(); else fits(); }, 160); });
  $('ask').addEventListener('submit', e => {
    e.preventDefault(); if ($('send').getAttribute('aria-disabled')) return; const said = $('said'); if (!$('email').value.trim() && !$('brief').value.trim()) { said.textContent = 'Write something first. One word will do.'; $('brief').focus(); return; }
    said.textContent = 'Cast, but not sent: this is a concept site and there is no inbox behind it.'; if (E) { E.cast(); const m = $('said').getBoundingClientRect(); if (m.bottom > innerHeight) scrollBy({ top: m.bottom - innerHeight + 10, behavior: still ? 'auto' : 'smooth' }); }
  });
  $('keep').onclick = () => E && E.keep();
  window.__demo = { word, get engine() { return E; } };
})();
