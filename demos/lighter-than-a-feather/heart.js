/* Lighter Than a Feather - somebody small has come to be weighed. What is in the heart can be taken out. */
(() => {
  'use strict';
  const canvas = document.getElementById('stage'), $ = id => document.getElementById(id), hint = $('hint'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let V = null; try { V = Look(canvas); } catch (e) { console.error(e); } if (!V) { canvas.hidden = true; hint.hidden = true; document.body.classList.add('still'); return; }
  const { sin, cos, PI, abs, min, max, hypot, exp, pow, atan2, sign, random } = Math, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, now = () => performance.now(), go = (dt, k) => 1 - exp(-dt * k);
  const sound = Sound(), HOR = 1.16, BANK = 1.60, SEA = 1.47, ARM = .71, TOP = .56, HANG = .56;
  const LOAD = { crown: 1.1, purse: .9, dagger: 1.2, mask: .8, chain: 1.2, horse: .6 }, ALL = 5.8, ORDER = ['crown', 'purse', 'dagger', 'mask', 'chain', 'horse'], JUDGE = ['falcon', 'ibis', 'lion', 'ram', 'falcon', 'lion'];
  let W = 1, H = 1, U = 1, ox = 0, oy = 0, live = null, cutU = 0, sm, things = [], bits = [], rip = [];
  const F = { id: null, x: 0, y: 0, sx: 0, sy: 0, moved: 0, item: null, press: 0, t: 0 };
  const fresh = round => { sm = { t: 0, round, left: round ? shuffle() : ORDER.slice(), a: .33, av: 0, sl: 0, slv: 0, sr: 0, srv: 0, beat: 0, pulse: 0, light: 0, rise: 0, jaw: 0, jv: 0, mx: -.36, glare: 0, look: 0, hw: 0, state: 'weigh', wait: 0, e: 0, bird: null, dark: 0, torn: 0, snapT: 9, chew: 0, last: now(), kick: 0 }; things = []; bits = []; rip = []; };
  const shuffle = () => { const a = ORDER.slice(0, 5); for (let i = 4; i; i--) { const j = random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return [...a, 'horse']; };
  const done = () => 1 - sm.left.length / 6;

  function layout(w, h) {
    V.size(canvas.width, canvas.height); W = w; H = h; const side = W > H; U = min(W * .5, (H - (side ? 30 : 70)) / 3.25); ox = W / 2; oy = max(1.5 * U + 2, min(H * .455, H - (side ? 20 : 95) - 1.72 * U));      // from the tips of his ears to the feet of the small one on the bank
    const u = min(430, U * canvas.width / W);
    if (!cutU || abs(u / cutU - 1) > .18) { cutU = u; const wide = W / 2 / U > 1.12; for (const n in Cut.all) { if (!wide && /judge|falcon|ibis|lion|ram|column/.test(n)) continue; V.cut(n, Cut.all[n](u)); } }
  }
  // where things are
  const end = s => [s * ARM * cos(sm.a), TOP - s * ARM * sin(sm.a)], panAt = s => { const [x, y] = end(s), q = s < 0 ? sm.sl : sm.sr; return [x + sin(q) * HANG, y + cos(q) * HANG, q]; }, heartAt = () => { const [x, y, q] = panAt(-1); return [x + sin(q) * -.19, y - cos(q) * .17 - .02]; };

  function splash(x, y, v) { rip.unshift([x, y, sm.t, v]); rip.length = min(4, rip.length); for (let i = 0; i < 12 * v; i++) bits.push({ x: x + (random() - .5) * .08, y, vx: (random() - .5) * .5, vy: -(.5 + random() * .9) * v, l: .9, c: [.9, .55, .25], g: 2.2, s: .006 + random() * .006 }); sound.plop(v, x); }
  const sparks = (x, y, n, c) => { for (let i = 0; i < n; i++) { const a = random() * 2 * PI, v = .1 + random() * .6; bits.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - .25, l: .7 + random() * .9, c: c || [1, .32, .06], g: -.12, s: .004 + random() * .006 }); } };
  // take the next thing out of the heart
  function draw(x, y) { const k = sm.left.shift(); if (!k) return null; const [hx, hy] = heartAt(), q = { k, x: hx, y: hy, vx: 0, vy: 0, r: (random() - .5) * .8, rv: 0, w: LOAD[k], out: 0, s: .35, mode: 'held', tx: x, ty: y, born: sm.t }; things.push(q); hint.classList.add('gone'); sm.look = 1; return q; }
  function tear(q) { q.out = 1; sm.torn = 1; const [hx, hy] = heartAt(); sparks(hx, hy, 26); sm.av += .9; sound.tear(q.k, 5 - sm.left.length); }
  function release(q, tap) { if (!q) return; if (tap || !q.out) { if (!q.out) tear(q); q.vx = .55 + random() * .35; q.vy = -1.9; } else { q.vx = cl(q.vx * .3, -.8, .8); q.vy = cl(q.vy * .3, -.9, .6); } q.mode = 'fall'; }
  function birdOut() { if (sm.state !== 'level') return; const [x, y] = heartAt(); sm.state = 'end'; sm.e = 0; sm.bird = { x, y, a: 0, t: 0, x0: x, y0: y }; sparks(x, y, 30, [1, .75, .35]); sound.bird(); hint.classList.add('gone'); }

  function step(dt) {
    sm.t += dt; const L = sm.left.length, onHeart = things.filter(q => q.mode === 'heart').reduce((a, q) => a + q.w, 0), onFeather = things.filter(q => q.mode === 'feather').reduce((a, q) => a + q.w, 0);
    sm.dark = min(1, sm.dark + dt * .55); if (sm.state === 'end' && sm.e > 19) sm.dark = 1 - ss(19, 21.5, sm.e);
    // the scales: weight, a slow swing, and a pan on each side that hangs behind the movement
    const heavy = sm.left.reduce((a, k) => a + LOAD[k], 0) + things.filter(q => q.mode === 'held' && !q.out).reduce((a, q) => a + q.w, 0), diff = heavy + onHeart - onFeather; let to = sign(diff) * .25 * pow(min(1.25, abs(diff) / ALL), .75); if (sm.state === 'end') to = -.05 * ss(0, 1.5, sm.e); if (F.press) to += F.press * .34; to = cl(to, -.36, .36);
    const aa = (to - sm.a) * 13 - sm.av * 1.7 + sm.kick; sm.kick = 0; sm.av += aa * dt; sm.a += sm.av * dt; for (const [q, v, s] of [['sl', 'slv', -1], ['sr', 'srv', 1]]) { sm[v] += (-sm[q] * 16 - sm[v] * 1.5 + s * sm.a * sm.av * 3 - s * aa * .10) * dt; sm[q] += sm[v] * dt; }
    // the heart beats, slower when it is lighter
    sm.beat += dt * mix(1.45, .85, done()); if (sm.beat > 1) { sm.beat -= 1; const near = 1 - (now() - sm.last) / 5000; if (near > 0 && sm.state !== 'end') sound.beat(mix(1, .6, done()) * min(1, near * 2)); }      // heard only while you are there sm.pulse = exp(-sm.beat * 7) + .55 * exp(-pow((sm.beat - .24) * 11, 2)); sm.torn *= exp(-dt * 2.2);
    sm.light += ((sm.state === 'weigh' ? .40 + .45 * done() : 1) - sm.light) * go(dt, .9); sm.look *= exp(-dt * .5);
    // pressing the scales down yourself
    const cheat = F.press < 0 || onFeather > .05; sm.glare += ((cheat ? 1 : 0) - sm.glare) * go(dt, cheat ? 1.6 : .9); if (cheat && sm.glare > .82) { sound.glare(); sm.kick = 0; sm.av += 3.4; sm.srv += 3; F.press = 0; for (const q of things) if (q.mode === 'feather') { q.mode = 'fall'; q.vy = -1.8; q.vx = -.9; } sm.glare = 1.6; }
    // what has been taken out
    let prey = null; for (const q of things) { const [hx, hy] = heartAt(); if (q.mode === 'held') { const d = hypot(q.tx - hx, q.ty - hy); q.s += (cl(.35 + d * 1.6, .35, 1) - q.s) * go(dt, 10); const k = q.out ? 13 / q.w : 6 / q.w; let gx = q.tx, gy = q.ty + .06 * q.w; if (!q.out) { gx = mix(hx, q.tx, .55); gy = mix(hy, q.ty, .55); sm.av -= dt * 1.2 * min(d, .6) * sign(hy - q.ty || 1); } const ox1 = q.x; q.vx = (gx - q.x) * k; q.vy = (gy - q.y) * k; q.x += q.vx * dt; q.y += q.vy * dt; q.rv += ((-q.vx * .35 - q.r) * 30 - q.rv * 5) * dt; if (!q.out && hypot(q.x - hx, q.y - hy) > .17) tear(q); }
      else if (q.mode === 'fall') { q.vy += 4.6 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rv += (sin(q.x * 9) * 2 - q.rv) * dt; q.s += (1 - q.s) * go(dt, 8); for (const s of [1, -1]) { const [px, py] = panAt(s); if (q.vy > 0 && q.out && abs(q.x - px) < .19 && q.y > py - .13 && q.y < py + .06) { if (s > 0) { q.mode = 'feather'; q.off = q.x - px; sm.av -= .5 * q.w; sound.clink(.4); } else { q.mode = 'heart'; sm.av += .5 * q.w; sound.clink(-.4); } } } if (q.mode === 'fall' && q.y > SEA - .15 && q.y < SEA + .1 && abs(q.x - sm.mx - .30) < .26) { q.mode = 'gone'; sm.snapT = 0; sm.chew = 1.5; sound.snap(sm.mx + .3); splash(sm.mx + .3, SEA, .7); } else if (q.mode === 'fall' && q.y > SEA) { q.mode = 'gone'; splash(q.x, SEA, 1); } }
      else if (q.mode === 'feather' || q.mode === 'heart') { const [px, py, r] = panAt(q.mode === 'heart' ? -1 : 1); q.x = px + (q.mode === 'heart' ? -.02 : q.off); q.y = py - .10; q.r += (r - q.r) * go(dt, 6); q.age = (q.age || 0) + dt; }
      if (q.mode === 'fall' || q.mode === 'held' && q.out) prey = q; q.r += q.rv * dt * (q.mode === 'heart' || q.mode === 'feather' ? 0 : 1); }
    things = things.filter(q => q.mode !== 'gone');
    // she who waits below
    sm.snapT += dt; sm.chew = max(0, sm.chew - dt); const hungry = sm.state === 'weigh' ? 1 : 0; sm.rise += ((prey ? 1 : hungry * (L && L < 6 ? .40 : L ? .30 : .0)) - sm.rise) * go(dt, prey ? 3.2 : .8); const wantX = prey ? cl(prey.x + prey.vx * .12 - .30, -1.15, .62) : -.36 + .10 * sin(sm.t * .3); sm.mx += (wantX - sm.mx) * go(dt, prey ? 4 : .7); const open = prey && sm.snapT > .3 ? .55 + .45 * ss(.9, 1.3, prey.y) : sm.chew > 0 ? .10 + .10 * sin(sm.chew * 16) : F.poke > 0 ? 1 : .03 + .02 * sin(sm.t * .8); if (F.poke > 0) { F.poke -= dt; if (F.poke <= 0) { sound.snap(sm.mx + .3); sm.snapT = 0; } } sm.jaw += (open - sm.jaw) * go(dt, sm.snapT < .3 ? 40 : 7);
    for (const b of bits) { b.l -= dt; b.vy += b.g * dt; b.vx *= exp(-dt * 1.2); b.x += b.vx * dt; b.y += b.vy * dt; } bits = bits.filter(b => b.l > 0 && b.y < SEA + .1);
    if (random() < dt * 5 * (1 - done())) { const [hx, hy] = heartAt(); bits.push({ x: hx + (random() - .5) * .2, y: hy - .1, vx: (random() - .5) * .08, vy: -.12 - random() * .15, l: 1.4, c: [1, .3, .06], g: -.05, s: .004 }); }
    // level at last
    if (sm.state === 'weigh' && !L && !things.length) { sm.wait += dt; if (sm.wait > .9) { sm.state = 'level'; sm.wait = 0; sound.level2(); } } else if (sm.state === 'level') { sm.wait += dt; if (sm.wait > 6) birdOut(); }
    if (sm.state === 'end') ending(dt);
  }
  function ending(dt) { sm.e += dt; const b = sm.bird; if (b) { b.t += dt; b.a += dt * (15 - 5 * ss(1, 3, b.t)); const q = ss(0, 4.4, b.t), an = b.t * 1.9; b.x = mix(b.x0, 0, q) + sin(an) * .34 * (1 - q); b.y = mix(b.y0, -.74, pow(q, 1.15)) - sin(q * PI) * .15; b.s = mix(1.15, .28, q); if (b.t > 4.4) { sm.bird = null; sparks(0, -.74, 10, [1, .9, .6]); sound.end(); } } if (sm.e > 21.6) { fresh(sm.round + 1); sm.dark = 0; sound.begin(); } }

  function paint() {
    const e = sm.state === 'end' ? sm.e : 0, kneel = ss(6.2, 12, e), bow = ss(4.4, 6.6, e), down = kneel * 1.72 + .02 * sin(sm.t * .5), day = ss(4.4, 12, e), sunY = -.74 + day * .98, sun = [0, sunY, .60 + .22 * day, sm.light * (1 + .10 * sm.pulse * (1 - done())) + .35 * day], [hx, hy] = heartAt(), gold = done(), coalI = (.75 + 1.0 * sm.pulse) * mix(1, .75, gold) + sm.torn * 1.6;
    const clip = { clip: HOR }, far = [], front = [], P = W / 2 / U;
    // the hall and those who listen, when the screen is wide enough
    if (P > 1.12) for (const s of [-1, 1]) { for (let i = 2; i >= 0; i--) { const x = s * (1.98 + i * .88); if (abs(x) - .4 < P) far.push(['column', x, HOR, 0, 1, 1, { own: .9, haze: .10 }]); } for (let i = 3; i >= 0; i--) { const x = s * (1.50 + i * .88); if (abs(x) - .5 > P) continue; const n = JUDGE[(i * 2 + (s > 0 ? 1 : 0)) % 6]; far.push(['judge', x, HOR + .02, 0, -s, 1, clip]); far.push([n, x - s * .025, HOR - .915, 0, -s, 1, { ...clip }]); const g = ss(i * 1.1, i * 1.1 + 1.2, 6 - sm.left.length + (sm.state === 'end' ? 1 : 0)); if (g > 0) far.push(['eye', x - s * .082, HOR - .915 - .138, 0, -s * .30, .34, { emit: [1.6 * g, .9 * g, .3 * g, 1] }]); } }
    far.push(['body', 0, down, 0, 1, 1, clip]); const nod = -.36 * bow - .07 * sm.look * (1 - bow) + .10 * min(1, sm.glare) + .010 * sin(sm.t * .5), hxx = .05, hyy = -.10 + down + .05 * bow; far.push(['head', hxx, hyy, nod, 1, 1, clip]);
    { const c = cos(nod), s = sin(nod), x = -.125, y = -.632, g = min(1.4, sm.glare), v = .30 + .5 * sm.look + g * 2.2 + bow * .8; far.push(['eye', hxx + c * x - s * y, hyy + s * x + c * y, nod, 1, 1 + .5 * min(1, g) - .75 * bow * (1 - day), { ...clip, emit: [v * 1.2, v * mix(.72, .12, min(1, g)), v * mix(.26, .03, min(1, g)), 1] }]); }
    far.push(['arm', 0, .32 + down, 0, 1, 1, clip]); const y0 = down;
    far.push(['beam', 0, TOP + .017 + y0, -sm.a, ARM / .765, 1, clip]);
    for (const s of [1, -1]) { const [ex, ey] = end(s), q = s < 0 ? sm.sl : sm.sr; far.push(['pan', ex, ey + y0, -q, 1, 1, clip]); }
    { const [fx, fy, q] = panAt(1), g = .55 + .30 * sm.light + (sm.state !== 'weigh' ? .25 : 0); far.push(['feather', fx - .02 + sin(q) * -.05, fy - .005 + y0, -q + .12 * sin(sm.t * .9) * .4 - sm.srv * .06, 1, 1, { ...clip, emit: [g, g * .84, g * .60, .35] }]); }
    { const b = 1 + .055 * sm.pulse + .05 * sm.torn, full = mix(.86, 1.08, 1 - gold), wob = sm.state === 'level' ? .05 * sin(sm.t * 23) * ss(1, 3, sm.wait) : 0, c = mix(.55, 1, sm.pulse) * (1 + 1.4 * sm.torn); far.push(['heart', hx, hy + y0, -sm.sl + wob, b * full, b * full, { ...clip, emit: [mix(1.5, 1.7, gold) * c, mix(.22, 1.05, gold) * c, mix(.03, .42, gold) * c, .94] }]); }
    for (const q of things) if (q.mode === 'heart' || q.mode === 'feather') far.push([q.k, q.x, q.y + y0, q.r, 1, 1]);
    // the scales hang before the water, so what dips below the line of the water is drawn once more in front of it
    if (!kneel) for (const f of far) if (/^(pan|heart|feather)$/.test(f[0]) || LOAD[f[0]]) front.push([...f.slice(0, 6), { ...f[6], clip: 99 }]);
    // before the water: she who eats, the threads, the small one who waits
    const rise = (1 - sm.rise) * .27, mc = { clip: SEA, own: .8 }, my = SEA - .09 + rise + .008 * sin(sm.t * 1.1), up = -.72 * sm.jaw; if (sm.state !== 'end' || e < 3) { const sink = ss(0, 2.5, e) * .5; front.push(['maw', sm.mx, my + sink, .16 * sm.jaw, 1, 1, mc], ['snout', sm.mx, my + sink, up, 1, 1, mc]); const c = cos(up), s = sin(up), g = .5 + .9 * sm.rise; front.push(['eye', sm.mx + c * .065 + s * .108, my + sink + s * .065 - c * .108, up, .42, .60, { clip: SEA, emit: [g * 1.5, g * .55, g * .06, 1] }]); }
    for (const q of things) { if (q.mode === 'heart' || q.mode === 'feather') continue; if (q.mode === 'held' && !q.out) for (const o of [-.03, .0, .03]) { const x0 = hx + o, y1 = hy - .02, dx = q.x - x0 + o, dy = q.y - y1, l = hypot(dx, dy); front.push(['dot', (x0 + q.x - o) / 2, (y1 + q.y) / 2, atan2(dy, dx), l / 2, .0045 * (1.4 - l * 2), { emit: [1.6, .35, .06, 0] }]); } front.push([q.k, q.x, q.y, q.r, q.s, q.s, { own: 1.3, emit: [.55 * (1 - q.out) + .10, .12, .02, 0].map((v, i) => i === 3 ? 0 : v * exp(-(sm.t - q.born) * 1.2)) }]); }
    if (sm.bird) { const b = sm.bird, f = .25 + .95 * abs(sin(b.a)), d = sin(b.a) > 0 ? 1 : -.8, m = { own: 1.6, emit: [.30, .18, .07, 0] }; front.push(['wing', b.x, b.y - .02, -.15, b.s * .9, b.s * f * d, m], ['bird', b.x, b.y, -.25, b.s, b.s, m], ['wing', b.x + .01, b.y - .01, .10, b.s, b.s * f * d, m]); }
    for (const b of bits) { const g = min(1, b.l * 2); front.push(['dot', b.x, b.y, 0, b.s, b.s, { emit: [b.c[0] * 2 * g, b.c[1] * 2 * g, b.c[2] * 2 * g, 0], solid: g }]); }
    { const q = ss(9.5, 18, e), x = mix(.40, .0, ss(9.5, 13, e)), y = mix(BANK + .075, HOR + .03, q), k = mix(1.05, .22, q), bob = q > 0 && q < 1 ? abs(sin(sm.t * 5)) * .006 * k : 0; front.push(['soul', x, y - bob, q > 0 && q < 1 ? .03 * sin(sm.t * 5) : 0, k, k, { own: 1.5, solid: 1 - ss(17.4, 18.4, e) }]); }
    const R = new Float32Array(16); rip.forEach((r, i) => R.set(r, i * 4)); const k = canvas.width / W;
    V.draw({ O: [ox, oy], U, W: [W, H], t: sm.t % 1000, sun, coal: [hx, hy + y0, coalI * (1 - ss(6, 9, e)), gold], day }, far, front, { hor: HOR, bank: BANK, path: ss(6.5, 11, e), flash: ss(16.6, 19.6, e) * .96, dark: sm.dark, rip: R });
  }

  const wake = () => { sm.last = now(); sound.wake(); live && live.wake(); }, at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - ox) / U, (e.clientY - r.top - oy) / U]; };
  canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; const [x, y] = at(e); wake(); try { canvas.setPointerCapture(e.pointerId); } catch (_) { } Object.assign(F, { id: e.pointerId, x, y, sx: x, sy: y, moved: 0, item: null, press: 0, t: sm.t }); const [hx, hy] = heartAt(), [fx, fy] = panAt(1);
    const lying = things.filter(q => (q.mode === 'heart' || q.mode === 'feather' || q.mode === 'fall') && hypot(q.x - x, q.y - y) < .20).pop(); if (lying) { lying.mode = 'held'; lying.tx = x; lying.ty = y; F.item = lying; return; }
    if (hypot(hx - x, hy - y) < .40) { if (sm.state === 'level') birdOut(); else if (sm.state === 'weigh') F.item = draw(x, y); return; }
    if (sm.state === 'weigh' && y > TOP - .1 && y < HOR + .2 && x > .15 && x < 1.2) { F.press = -.5; return; } if (y > SEA - .45 && y < SEA + .1 && abs(x - sm.mx - .25) < .5) { F.poke = .35; return; } if (hypot(x + .1, y + .7) < .45) { sm.look = 1; } });
  canvas.addEventListener('pointermove', e => { if (e.pointerId !== F.id) return; const [x, y] = at(e); F.moved = max(F.moved, hypot(x - F.sx, y - F.sy)); F.x = x; F.y = y; wake(); if (F.item && F.item.mode === 'held') { F.item.tx = x; F.item.ty = y; } else if (F.press) F.press = -cl(.5 + (y - F.sy) * 2, .2, 1.2); });
  const up = e => { if (e.pointerId !== F.id) return; F.id = null; if (F.item && F.item.mode === 'held') release(F.item, F.moved < .06 && !F.item.out); F.item = null; F.press = 0; wake(); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const auto = () => { if (sm.state === 'level') { birdOut(); return; } if (sm.state !== 'weigh' || things.length > 1) return; const [x, y] = heartAt(), q = draw(x, y); if (q) release(q, true); };
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || /^(A|BUTTON)$/.test(e.target.tagName) && /^(Enter| )$/.test(e.key)) return; const k = e.key.toLowerCase(); let ok = true; if (k === 'm') $('sound').click(); else if (k === ' ' || k === 'enter' || k === 'arrowup') { if (!e.repeat) auto(); } else if (k === 'arrowdown') F.press = -.8; else ok = false; if (ok) { e.preventDefault(); wake(); } }); addEventListener('keyup', e => { if (e.key === 'ArrowDown') F.press = 0; });
  sound.button($('sound')); $('sound').addEventListener('click', e => { wake(); if (e.detail) canvas.focus({ preventScroll: true }); });      // so that the space bar plays the picture again, not the button
  { V.cut('dot', (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#7f7fff'; g.beginPath(); g.arc(16, 16, 14, 0, 7); g.fill(); return { im: g.getImageData(0, 0, 32, 32), W: 32, T: 32, x: -1.14, y: -1.14, w: 2.28, h: 2.28 }; })()); }
  fresh(0); live = Live({ canvas, maxDpr: 2, maxPixels: 2.4e6, resize: layout, pace: () => F.id !== null || things.length || sm.state === 'end' || now() - sm.last < 4000 ? 0 : 33,
    frame(dt) { step(dt); paint(); const go = sm.state === 'end' || now() - sm.last < (still ? 5000 : 30000); if (!go) sound.rest(true); return go; } });
  sm.last = now(); live.wake(); addEventListener('pageshow', wake); addEventListener('focus', wake); document.addEventListener('visibilitychange', () => sound.rest(document.hidden));
  window.__demo = { V, F, get sm() { return sm; }, get things() { return things; }, engine: { live }, sound, auto, birdOut, step(s) { for (let i = 0; i < s * 60; i++) step(1 / 60); wake(); }, left(n) { sm.left = sm.left.slice(0, n); wake(); }, end(e) { sm.left = []; things = []; sm.state = 'end'; sm.e = e; sm.bird = null; hint.classList.add('gone'); wake(); } };
})();
