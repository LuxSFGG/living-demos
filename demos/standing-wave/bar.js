/* bar.js - the director: decides which round thing the circle is, pours the drinks, drops the needle, seats the guests, and listens to fingers. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, clock = () => performance.now() / 1000, rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  // Four sleeves. ink: page, words, side of the words, vinyl, liquid from trough to crest (5), sheen, loudspeaker dark and light, page a little darker and lighter
  const DRINKS = {
    green: { name: 'Green Room', words: 'gin, green herb liqueur, cucumber, sea salt', garnish: 0, fizz: 0, ink: ['#0d6b45', '#ffd3e2', '#05351f', '#04251a', '#6f8a14', '#aab81c', '#e3e04a', '#f3f19a', '#fffee8', '#3f9d74', '#053a24', '#12784e', '#0b5f3d', '#137a50'] },
    red: { name: 'Red Line', words: 'bitter orange, vermouth, blood orange, soda', garnish: 1, fizz: 1, ink: ['#f0412a', '#2b0713', '#a8141d', '#1c0410', '#4d0a1f', '#7d0f26', '#b5162b', '#ff6f55', '#ffe0cc', '#b0415a', '#ea3d27', '#ff9279', '#ea3b25', '#ff6a50'] },
    amber: { name: 'Last Waltz Home', words: 'whisky, burnt honey, one big piece of ice', garnish: 2, fizz: 0, ink: ['#f6ae1b', '#3a1505', '#b4560a', '#260d03', '#5b1e08', '#8f3a0a', '#c25a0d', '#ea8f2a', '#ffeab5', '#b8773a', '#f0a414', '#ffdc8a', '#efa312', '#ffc651'] },
    blue: { name: 'Night Boat', words: 'rum, violet, lime, a black cherry', garnish: 3, fizz: 0, ink: ['#2742c9', '#ffe27a', '#0f1b74', '#080d3d', '#1b0f52', '#40208f', '#7a45d6', '#b793f5', '#f6ecff', '#5f78ff', '#152394', '#2f4fe0', '#2139b6', '#3454e2'] } };
  const S = { drink: 'green', view: 'green', seats: [4, 5], side: '7.00', name: '', mine: null, guest: null };
  let D = null, V = null, band = null, live = null, shown = 'green';

  // ---------- which round thing, where ----------
  const stages = ['st-top', 'st-what', 'st-menu', 'st-rules', 'st-seat'].map($), slots = stages.map(s => s.firstElementChild), rows = [...document.querySelectorAll('.row')], rules = [...document.querySelectorAll('.rules li')], tabs = [...document.querySelectorAll('.four button')], scenes = [...document.querySelectorAll('.scene')];
  const now = { stage: 0, act: '', err: [0, 0, 0], drop: 0, warm: 0 }; let aim = null, awake = 0, hover = '';
  const wake = (s = 6) => { awake = Math.max(awake, clock() + s); if (live) live.wake(); };
  const twoCols = () => getComputedStyle(scenes[0]).display === 'grid';
  function near(list, line) { let best = null, d0 = 1e9; for (const e of list) { const b = e.getBoundingClientRect(), d = line < b.top ? b.top - line : line > b.bottom ? line - b.bottom : 0; if (d < d0) { d0 = d; best = e; } } return best; }
  function camera(dt) {
    const vh = V.h, scores = stages.map((el, i) => { const b = el.getBoundingClientRect(); return Math.max(0, Math.min(b.bottom, vh) - Math.max(b.top, 0)) + (i === now.stage ? vh * .06 : 0); }); let i = scores.indexOf(Math.max(...scores)); if (scores[i] < 8) i = now.stage;
    const b = slots[i].getBoundingClientRect(), f = { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 }; if (now.act === 'sip' && i === 3) { const g = f.r * .46; if (twoCols()) { f.x += g; f.y += g * .25; } else f.y -= g; f.r += g; } if (now.act === 'sit' && i === 3 ) f.r *= twoCols() ? .79 : .92;
    if (now.zoom !== now.act && aim && i === now.stage && i === 3) now.err = [aim.x - f.x, aim.y - f.y, aim.r - f.r]; now.zoom = now.act; if (i !== now.stage) { if (aim) now.err = [aim.x - f.x, aim.y - f.y, aim.r - f.r]; now.stage = i; say(''); }
    const k = Math.exp(-dt * 6.5); now.err = now.err.map(v => Math.abs(v * k) < .3 ? 0 : v * k); aim = { x: f.x + now.err[0], y: f.y + now.err[1], r: f.r + now.err[2] }; V.cx = aim.x; V.cy = aim.y; V.r = Math.max(30, aim.r); V.pair = twoCols() ? V.w * .47 : 0;
    const two = twoCols(); for (const s of scenes) { const u = s.querySelector('.under'), lip = two ? 0 : s.querySelector('.stage').getBoundingClientRect().bottom, top = u.getBoundingClientRect().top; let cut = lip - top; u._lip = !two && cut > -2 ? lip - 14 : 0; if (u._lip) for (const h of u._heads || (u._heads = [...u.querySelectorAll('.row,.rules li')])) { const b = h.getBoundingClientRect(); if (b.top < lip + 6 && b.bottom > lip) cut = Math.max(cut, Math.min(lip + 6 + h.querySelector('b').offsetHeight, b.bottom - 62) - top - 8); } const m = !two && cut > 0 ? `linear-gradient(transparent ${Math.round(cut + 4)}px,#000 ${Math.round(cut + 30)}px)` : ''; if (u._m !== m) { u._m = m; u.style.maskImage = u.style.webkitMaskImage = m; } }
    const line = two ? vh * .56 : stages[2].getBoundingClientRect().bottom + 110; if (now.stage === 2) { const r = near(rows, line); S.view = hover || (r ? r.dataset.k : S.drink); } else { S.view = now.stage === 3 && !S.chosen ? 'blue' : S.drink; hover = ''; } const m = now.stage === 2 ? S.view : ''; if (m !== now.menu) { now.menu = m; root.classList.toggle('inmenu', !!m); for (const t of tabs) t.toggleAttribute('aria-current', t.dataset.drink === m); }
    const act = now.stage === 3 ? near(rules, two ? vh * .46 : stages[3].getBoundingClientRect().bottom + 90).dataset.act : ''; if (act !== now.act) { now.act = act; now.drop = 0; now.came = 0; root.classList.toggle('dim', act === 'quiet'); say(''); labels(); if (band) band.hush(act === 'quiet' ? .07 : 1); wake(act === 'quiet' ? 3 : act === 'sit' ? 9 : 7); }
    return now.err.some(v => v);
  }
  const letters = () => (now.stage === 4 && S.mine ? S.mine.name : now.stage === 0 && S.guest ? S.guest.name : '');
  const kindNow = () => [S.guest ? 3 : 0, 1, 0, now.act === 'sit' ? 2 : 0, S.mine ? 3 : 2][now.stage];

  // ---------- pouring ----------
  function paint(k) { const o = V.N3 || (V.N3 = D.N * 3); DRINKS[k].ink.forEach((c, i) => V.pal.set(rgb(c), i * 3)); }
  let flooding = 9, reach = 1, wet = [], dressed = 'green';
  const cloth = [...document.querySelectorAll('.tag,h1,.how,.row span,.row i,.rules li span,.hint,legend,.line,.many>span,.first,footer,#said')], blocks = [...document.querySelectorAll('.play,.row em,.mini,.many button,.go,.pressed button,.sides')];
  // while the new colour runs out from the glass, each word and button changes exactly where the edge of it has got to
  function soak(k) { dry(); const seen = e => { const b = e.getBoundingClientRect(); return b.width && b.bottom > 0 && b.top < V.h; }; wet = cloth.filter(seen).map(e => [e, 1]).concat(blocks.filter(seen).map(e => [e, 0])); root.style.setProperty('--old', DRINKS[dressed].ink[1]); root.style.setProperty('--new', DRINKS[k].ink[1]); for (const [e, w] of wet) if (w) e.classList.add('wet'); else e.dataset.drink = dressed; dressed = k; soaking(); root.dataset.drink = k; }
  function soaking() { const at = wet.map(([e]) => e.getBoundingClientRect()); wet.forEach(([e, w], i) => { const b = at[i], x = V.cx - b.left, y = V.cy - b.top; if (w) e.style.setProperty('--wet', `${x.toFixed(0)}px ${y.toFixed(0)}px,var(--new) ${Math.max(0, V.flood - 1).toFixed(0)}px,var(--old) ${V.flood.toFixed(0)}px`); else if (Math.hypot(x - b.width / 2, y - b.height / 2) < V.flood) e.dataset.drink = dressed; }); }
  function dry() { for (const [e, w] of wet) if (w) { e.classList.remove('wet'); e.style.removeProperty('--wet'); } else delete e.dataset.drink; wet = []; }
  function pour(k) {
    if (k === shown) return; V.pal.copyWithin(D.N * 3, 0, D.N * 3); V.garnishWas = V.garnish; paint(k); V.garnish = DRINKS[k].garnish; V.fizz = DRINKS[k].fizz; shown = k; ringed = false; if (calm) ring(); labels(); ghost = null;
    reach = Math.hypot(Math.max(V.cx, V.w - V.cx), Math.max(V.cy, V.h - V.cy)) + 30; if (calm) { flooding = 9; dress(k); } else { flooding = 0; V.flood = 0; soak(k); dipIn(0, 0, -1.5, .02); }
    clearTimeout(change); if (band && band.on) change = setTimeout(tune, 260);
  }
  let ringed = true; function ring() { ringed = true; D.ringText(`${DRINKS[shown].name} · ${DRINKS[shown].words}`); }
  function dress(k) { dry(); dressed = k; root.dataset.drink = k; document.querySelector('meta[name=theme-color]').content = DRINKS[k].ink[0]; }
  let change = 0, playing = ''; function tune() { if (!band || !band.on) return; const key = shown + letters(); if (key === playing) return; playing = key; band.start(shown, letters()); }
  let labelled = ''; function labels() { const J = DRINKS[shown].ink, pale = rgb(J[1])[0] + rgb(J[1])[1] < 1 ? J[8] : J[1], I = [J[0], pale, J[2], J[3]], k = kindNow(), who = now.stage === 0 ? S.guest : S.mine, o = k === 3 && who ? { paper: I[1], ink: I[3], band: I[2], name: who.name, side: 'Side ' + who.side, drink: DRINKS[shown].name } : { paper: I[1], ink: I[3], band: I[2], big: S.side, small: DRINKS[shown].name }; const key = JSON.stringify(o); if (key === labelled) return; labelled = key; D.label(o); const w = (who ? who.name : 'side').toLowerCase(); let h = 7; for (const c of w) h = (h * 31 + c.codePointAt(0)) % 9973; V.groove = [3 + h % 5, 7 + h % 7, 12 + h % 11]; }

  // ---------- notes: heard from the band when it plays; read silently from the score when it does not ----------
  const NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], PETALS = [6, 9, 5, 8, 12, 7, 10, 4, 8, 6, 11, 5], hz = m => 440 * 2 ** ((m - 69) / 12), pitch = f => 13 + 45 * clamp(Math.log2(f / 55) / 5, 0, 1);
  const voices = [0, 1, 2, 3].map(() => ({ f: 0, k: 0, a: 0, to: 0, ph: 0, fade: 0 })), dip = { x: 0, y: 0, z: 0, w: .004 }, fruit = { x: -.36, y: .34, vx: 0, vy: 0, a: .4, va: 0 }; let petals = 6, turned = 0, turn = 0, spectrum = null, until = 0, push = 0, pushV = 0, pushTo = 0, hand = 0;
  let ghost = null, gt = 0, gnext = 0, queue = []; const LATER = { piano: (t, m, len, v) => queue.push([t, hz(m), v * .8]), vibe: (t, m, v) => queue.push([t, hz(m), v]), bass: (t, m, len, v) => queue.push([t, hz(m), v * .9, 1]), pad: (t, m, len, v) => queue.push([t, hz(m), v * .6]), kick: (t, v) => queue.push([t, 0, v, 1]), hush() {} };
  function silent(dt, amount) { // the picture reads the score by itself
    if (!ghost) { ghost = Score(shown, letters()); gt = gnext = 0; queue = []; } gt += dt; while (gnext < gt + .1) { ghost.next(gnext, LATER); gnext += ghost.eighth; }
    queue = queue.filter(([t, f, v, low]) => { if (t > gt) return true; if (low) pushV += 9 * v * amount; if (f) strike(f, v * amount); return false; });
  }
  function strike(f, v) { const s = voices.find(s => s.f && Math.abs(Math.log2(s.f / f)) < .035) || voices.reduce((a, b) => b.a < a.a ? b : a); if (s.a > .35 && Math.abs(s.f - f) > 1) return; s.f = f; s.k = pitch(f); s.to = v * .85; s.fade = 1; if (f < 180) petal(f); }
  function petal(f) { const pc = Math.round(12 * Math.log2(f / 440) + 69), n = PETALS[((pc % 12) + 12) % 12]; if (n !== petals && performance.now() - turned > 1100) { petals = n; turned = performance.now(); turn = pc * .7; } }
  function listen() { // the loudest separate notes in what the page hears itself playing
    const ear = band.ear; spectrum = spectrum || new Uint8Array(ear.frequencyBinCount); ear.getByteFrequencyData(spectrum); const hzb = band.ctx.sampleRate / ear.fftSize, found = [], top = Math.min(spectrum.length - 2, Math.ceil(1900 / hzb)); let low = 0;
    for (let i = Math.max(2, Math.floor(42 / hzb)); i < top; i++) { const m = spectrum[i]; if (i * hzb < 130) low = Math.max(low, m); if (m > 82 && m >= spectrum[i - 1] && m > spectrum[i + 1]) { const a = spectrum[i - 1], b = spectrum[i + 1], off = (b - a) / (2 * (2 * m - a - b) || 1); found.push([m * (1 + i / top * .35), (i + off) * hzb]); } }
    pushTo = clamp((low - 120) / 135, 0, 1) * 1.1; found.sort((a, b) => b[0] - a[0]); const keep = []; for (const p of found) { if (keep.length > 3) break; if (keep.every(q => Math.abs(Math.log2(q[1] / p[1])) > .22)) keep.push(p); } if (keep.length) petal(Math.min(...keep.map(p => p[1])));
    for (const s of voices) { s.to = 0; s.fade = 0; } const free = []; for (const [m, f] of keep) { const s = voices.find(s => s.f && Math.abs(Math.log2(s.f / f)) < .035); if (s) s.to = Math.max(0, m - 70) / 150; else free.push([m, f]); }
    for (const [m, f] of free) { const s = voices.reduce((a, b) => (b.a + b.to * 9 < a.a + a.to * 9 ? b : a)); if (s.to > 0 || s.a > .12) continue; s.f = f; s.k = pitch(f); s.to = Math.max(0, m - 70) / 150; s.a = 0; }
  }
  const called = f => { const pc = Math.round(12 * Math.log2(f / 440) + 69); return NOTES[((pc % 12) + 12) % 12] + (Math.floor(pc / 12) - 1); };
  function shake(keep) { const dx = 2 / 256; D.step(voices.flatMap((s, i) => { s.ph += 2 * Math.asin(.5 * Math.sin(s.k * dx * .5)); return [s.a * .046 * (.35 + s.k / 40), s.ph, petals, turn + (i % 2 ? Math.PI / petals : 0)]; }), [dip.x, dip.y, dip.z, dip.w], keep); dip.z = 0; }
  function dipIn(x, y, force, wide) { if (now.act === 'quiet') force *= .35; dip.x = x; dip.y = y; dip.z = force; dip.w = wide || .004; const dx = fruit.x - x, dy = fruit.y - y, d = Math.hypot(dx, dy) + .05; if (d < .5) { fruit.vx += dx / d * .15 * Math.abs(force) / d; fruit.vy += dy / d * .15 * Math.abs(force) / d; fruit.va += (dx * .6 + dy * .4) * 2; } until = Math.max(until, clock() + 4.5); wake(5); }
  function ripple(x, y, s = 9) { if (calm || !D) return; V.rip.push([x, y, 0, s]); if (V.rip.length > 6) V.rip.shift(); wake(3); }

  // ---------- one frame ----------
  let breeze = 0, armA = -.07, spinV = 0, lamp = 0, lampTo = 0, lastLamp = 9, told = '', heard = 0, lastY = 0, spans = [];
  function frame(dt) {
    const on = !!(band && band.on), t = clock(); V.scroll = scrollY; const sv = scrollY - lastY; lastY = scrollY; if (sv) { awake = Math.max(awake, t + 5); if (Math.abs(sv) > 30) fruit.vy += clamp(sv * .002, -.2, .2); }
    let busy = camera(dt); const quiet = now.act === 'quiet', want = on || t < awake ? 1 : 0; breeze += (want - breeze) * (1 - Math.exp(-dt * (want ? 3 : 1.4))); if (!want && breeze < .02) breeze = 0; V.time += dt * breeze;
    // the needle, and what the circle has to be
    const k = kindNow(); if (k !== V.kind) { V.was = V.kind; V.kind = k; V.morph = 0; labels(); } if (V.morph < 9) { V.morph = V.morph > 2.3 ? 9 : V.morph + dt * (1.1 + V.morph * 3.4); busy = 1; } pour(S.view); if (flooding < 1) { flooding += dt / .46; V.flood = flooding >= 1 ? 1e5 : reach * Math.pow(flooding, 1.25); if (flooding >= 1) dress(shown); else soaking(); busy = 1; } if (!ringed && V.flood > V.r * .70) ring();
    if (now.act === 'sip') { now.drop = Math.min(1, now.drop + dt / 1.7); if (now.drop < 1) busy = 1; } const arm = now.stage === 0 || (on && now.stage === 2) || (now.stage === 4 && S.mine) ? (on ? .185 + .05 * Math.sin(V.time * .02) + (V.kind === 3 ? .10 : 0) : -.07) : now.act === 'sip' ? -.07 + .30 * ease(now.drop / .62) : -.75;
    let na = armA + (arm - armA) * (1 - Math.exp(-dt * 4.2)); if (Math.abs(na - arm) < .002) na = arm; else busy = 1; armA = na; V.arm = na < -.6 ? 2 : na; const up = now.act === 'sip' ? 1 - ease((now.drop - .66) / .25) : on ? clamp(Math.abs(na - arm) * 14, 0, 1) : 1; V.armUp += (up - V.armUp) * (1 - Math.exp(-dt * 9));
    if (now.act === 'sip' && now.drop > .9 && !now.warm) { now.warm = 1; ripple(V.cx + V.r * .7, V.cy + V.r * .4, 14); dipIn(0, 0, -1.2, .03); pushV += 9; if (on) { playing = ''; tune(); } } if (now.act !== 'sip') now.warm = 0;
    // sound, seen
    if (on && !(now.act === 'sip' && now.drop < .9)) { listen(); until = t + 3.5; } else { pushTo = 0; for (const s of voices) s.to *= Math.exp(-dt * 5); if (breeze > .05 && !quiet && !calm && !on && !(now.act === 'sip' && now.drop < .9)) { silent(dt, breeze * (now.act === 'sip' ? 1.5 : 1)); until = t + 3; } }
    if (quiet) for (const s of voices) s.to *= .1; for (const s of voices) s.a += (s.to - s.a) * (1 - Math.exp(-dt * (s.to > s.a ? 16 : 5)));
    const e = quiet ? 0 : clamp(voices.reduce((a, s) => a + s.a, 0) * .55, 0, 1) * (V.kind === 0 || V.kind === 1 || on ? 1 : .6); V.energy += (e - V.energy) * (1 - Math.exp(-dt * 7)); V.phase += dt * breeze * (1.2 + 5 * V.energy); const dark = quiet ? 1 : 0; V.dark += (dark - V.dark) * (1 - Math.exp(-dt * 4)); if (Math.abs(dark - V.dark) < .004) V.dark = dark; else busy = 1; V.flat += ((quiet ? 0 : 1) - V.flat) * (1 - Math.exp(-dt * 3));
    const pt = hand || pushTo; pushV += ((pt - push) * (hand ? 260 : on ? 420 : 150) - pushV * (on || hand ? 26 : 9)) * dt; push = clamp(push + pushV * dt, -1.2, 1.4); V.push = push;
    // the hand on the record
    const hand_ = grab ? grab.v : (on ? 2.3 : breeze * 1.0) * (now.act === 'sip' && now.drop < .9 ? .8 : 1) * (quiet ? .35 : 1); spinV += (hand_ - spinV) * (1 - Math.exp(-dt * (grab ? 24 : 3.4))); V.spin += spinV * dt; if (grab) grab.v *= Math.exp(-dt * 14); if (!on && !grab && V.kind === 3) { const near_ = Math.round(V.spin / 6.283185) * 6.283185; V.spin += (near_ - V.spin) * (1 - Math.exp(-dt * 2.5)); spinV *= Math.exp(-dt * 6); if (Math.abs(near_ - V.spin) > .004) busy = 1; }
    if (on) { const late = band.late; if (grab || late > .002) band.warp(grab ? clamp(grab.v / 2.3, 0, 1.9) : 1.32, dt); }
    // garnish: pushed by a finger, drawn gently home
    fruit.vx += ((-.36 - fruit.x) * 5 - fruit.vx * 1.9) * dt; fruit.vy += ((.34 - fruit.y) * 5 - fruit.vy * 1.9) * dt; fruit.va += ((.4 - fruit.a) * 1.2 - fruit.va * 1.4) * dt; fruit.x += fruit.vx * dt; fruit.y += fruit.vy * dt; fruit.a += fruit.va * dt; const fr = Math.hypot(fruit.x, fruit.y); if (fr > .60) { fruit.x *= .60 / fr; fruit.y *= .60 / fr; } V.fruit = [fruit.x, fruit.y, fruit.a, 0];
    if (V.kind === 0 || V.was === 0) { const n = clamp(Math.round(dt * 180), 1, 5); for (let i = 0; i < n; i++) shake(quiet ? .955 : on ? .990 : .986); }
    busy = room(dt) || busy; for (const q of V.rip) q[2] += dt; V.rip = V.rip.filter(q => q[2] < 2.2); if (V.rip.length) busy = 1;
    // the lamp swings a little with the pointer, and moves on with the evening
    const far = clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight), 0, 1), to = .90 + lampTo * .28 + far * .75; lamp += (to - lamp) * (1 - Math.exp(-dt * 4)); if (Math.abs(to - lamp) > .004) busy = 1; V.lamp = [Math.cos(lamp), Math.sin(lamp)]; if (Math.abs(lamp - lastLamp) > .02) { lastLamp = lamp; root.style.setProperty('--lx', V.lamp[0].toFixed(3)); root.style.setProperty('--ly', V.lamp[1].toFixed(3)); }
    if (now.stage === 1) shoveWords(); D.draw();
    if (on && t - heard > .3) { heard = t; const n = [...new Set(voices.filter(s => s.a > .1).sort((a, b) => a.f - b.f).map(s => called(s.f)))]; tell(n.length ? 'You are looking at ' + n.join(', ') + '.' + hint : base + hint); }
    return on || breeze > 0 || busy || t < until || Math.abs(pushV) + Math.abs(push) > .01 || Math.abs(spinV) > .01;
  }
  function shoveWords() { const c = [V.cx, V.cy], two = V.pair > 0; for (const s of spans) { const y = s.y + (s.pin ? s.pin.getBoundingClientRect().top : 0), x = s.x, cx = two ? V.cx + (x < V.cx ? -V.pair : V.pair) : c[0], dx = x - cx, dy = y - c[1], l = Math.hypot(dx, dy) + 1, k = push * 13 * (1 - .5 * l / V.r) + V.energy * 5 * Math.sin(l * .03 - V.phase * 2); s.el.style.transform = `translate(${(dx / l * k).toFixed(1)}px,${(dy / l * k).toFixed(1)}px)`; } }

  // ---------- the room: guests, barman, glasses ----------
  let orders = []; const ang = j => (j + .5) * .349066;
  const COME = [4, 5, 13, 0, 9, 16, 2, 11, 7, 14, 6, 17, 1, 10, 3, 12, 8, 15];
  function room(dt) {
    let busy = 0; if (V.kind !== 2 && !calm) return 0; const all = now.act === 'sit'; if (all && now.came < 18) { now.came = calm ? 18 : Math.min(18, now.came + dt * 6.5); busy = 1; } const taken = all ? COME.slice(0, Math.floor(now.came)) : S.seats; for (let j = 0; j < 18; j++) { const on = taken.includes(j) ? 1 : 0, a = V.sit[j]; if (a !== on) { V.sit[j] = Math.abs(on - a) < .01 || calm ? on : a + (on - a) * (1 - Math.exp(-dt * 7)); busy = 1; } if (!on && V.serve[j]) { V.serve[j] = V.serve[j] < .02 ? 0 : V.serve[j] * Math.exp(-dt * 10); busy = 1; } if (calm) V.serve[j] = on; }
    orders = taken.filter(j => V.serve[j] < 1); if (orders.length && !calm) { busy = 1; const j = orders.reduce((a, b) => Math.abs(turnTo(ang(b))) < Math.abs(turnTo(ang(a))) ? b : a), d = turnTo(ang(j)); V.keeper += clamp(d * 6, -2.6, 2.6) * (all ? 2.2 : 1) * dt; if (Math.abs(d) < .10) { if (!V.serve[j]) ripple(...at(.625, ang(j)), 4); V.serve[j] = Math.min(1, V.serve[j] + dt * (all ? 9 : 3.2)); } }
    V.bob += dt * (band && band.on ? 5 : 2.6) * breeze; return busy; }
  const turnTo = a => { let d = (a - V.keeper) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; return d; }, at = (r, a) => [V.cx + V.r * r * Math.cos(a), V.cy + V.r * r * Math.sin(a)];

  // ---------- music, only ever from a button ----------
  const play = $('play'), mini = $('mini'), how = $('how'); let topSeen = true, base = how.textContent; const hint = /iP(hone|ad|od)/.test(navigator.userAgent) ? ' Silent? Flick the switch on the side of the phone.' : '';
  function tell(s) { if (s !== told) how.textContent = told = s; }
  function state() { const on = !!(band && band.on); root.classList.toggle('playing', on); play.setAttribute('aria-pressed', on); $('playword').textContent = on ? 'Stop the record' : 'Play ' + (S.guest ? 'the record for ' + S.guest.name : DRINKS[S.drink].name); mini.hidden = !on || topSeen || !!S.mine; $('mine').textContent = on && S.mine ? 'Stop it' : 'Play it'; if (!on) tell(base); }
  function start() { try { band = band || Band(); } catch (_) { tell('This browser cannot make sound.'); return; } playing = shown + letters(); band.start(shown, letters()); band.hush(now.act === 'quiet' ? .07 : 1); state(); if (D && !calm) wake(); }
  const stop = () => { band.stop(); playing = ''; state(); wake(3); };
  play.onclick = () => { if (band && band.on) stop(); else start(); }; mini.onclick = () => { stop(); };
  document.addEventListener('visibilitychange', () => { if (!band || !band.on) return; if (document.hidden) band.ctx.suspend(); else band.ctx.resume(); });
  new IntersectionObserver(e => { topSeen = e[0].isIntersecting; mini.hidden = topSeen || !!S.mine || !(band && band.on); }, { threshold: .5 }).observe(play);

  // ---------- fingers ----------
  let grab = null, POINT = null, sayT = 0; function say(t, ms = 1300) { const e = $('says'); clearTimeout(sayT); if (!t) { e.classList.remove('on'); return; } e.textContent = t; e.classList.add('on'); sayT = setTimeout(() => e.classList.remove('on'), ms); }
  const own = e => e.target.closest('a,button,input,label,form,footer'), spot = (x, y) => { let dx = x - V.cx; if (V.kind === 1 && V.pair) dx = Math.abs(dx) - V.pair; return [dx / V.r, (y - V.cy) / V.r]; };
  function begin(x, y) {
    wake(); const [a, b] = spot(x, y), r = Math.hypot(a, b), k = V.kind, over = document.elementFromPoint(x, y), stage = over && over.closest('.stage,.what'), P = { x, y, x0: x, y0: y, t: performance.now(), what: '' };
    if (now.act === 'quiet') { say(['Shh.', 'After the side.', 'Shh!', 'Listen.'][shh++ % 4]); if (r < .55) dipIn(a / .6, b / .6, -.8, .008); return P; }
    if (stage || now.stage === 0) {
      if (k === 0 && r < .645) { const q = r / .60; if (q > .82) P.what = 'rim'; else { P.what = 'drink'; dipIn(a / .60, b / .60, -1.6, .008); if (band && band.on) band.ping(1 - q); } return P; }
      if ((k === 0 || k === 3) && r < 1.02) { P.what = 'record'; P.a = Math.atan2(b, a); ripple(x, y, 5); return P; }
      if (k === 1 && r < .93) { P.what = 'cone'; hand = 1; ripple(x, y, 12); if (band && band.on) band.thump(1); return P; }
      if (k === 2 && r > .74 && r < 1.12) { const j = Math.floor(((Math.atan2(b, a) + 6.283185) % 6.283185) / .349066); if (now.act === 'sit') { V.sit[j] = .45; V.serve[j] = 0; ripple(...at(.885, ang(j)), 9); say(['Evening.', 'Is this seat taken?', 'Cheers.', 'Budge up.'][hello++ % 4]); if (band && band.on) band.ping(j / 18); } else toggle(j); P.what = 'stool'; return P; }
      if (k === 2) { ripple(x, y, 5); return P; }
    }
    ripple(x, y, 10); if (band && band.on) band.ping(clamp(1 - y / V.h, 0, .99)); return P; }
  let shh = 0, hello = 0;
  function drag(x, y) {
    if (!POINT) return; const P = POINT, t = performance.now(), dt = Math.max(8, t - (P.last || P.t)) / 1000; if (Math.hypot(x - P.x, y - P.y) < 1.5) return; const [a, b] = spot(x, y), [a0, b0] = spot(P.x, P.y), sp = Math.hypot(a - a0, b - b0) / .60 / dt, r = Math.hypot(a, b) || 1; P.last = t; P.x = x; P.y = y;
    if (P.what === 'rim') { dipIn(a / r * .84, b / r * .84, Math.min(.5, sp * .1) * (Math.sin(t * .045) > 0 ? 1 : -1), .003); if (band) band.rub(sp); }
    else if (P.what === 'drink') { if (r < .56) dipIn(a / .6, b / .6, -Math.min(.5, sp * .16), .004); }
    else if (P.what === 'record' && grab) { let d = Math.atan2(b, a) - P.a; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; P.a += d; V.spin += d; grab.v = clamp(d / dt, -14, 14); wake(); }
    else if (P.what === 'cone') hand = clamp(1 + (P.y0 - y) / 300, .4, 1.4); }
  function end() { if (!POINT) return; if (POINT.what === 'rim' && band) band.lift(); if (POINT.what === 'cone') { hand = 0; pushV -= 6; } if (grab) { spinV = grab.v; grab = null; } POINT = null; wake(); }
  const gone = new AbortController();
  function hands() {
    const on = (t, n, f, o) => t.addEventListener(n, f, { ...o, signal: gone.signal });
    on(window, 'pointerdown', e => { if (own(e)) { const b = e.target.closest('.block,.sides label,.row'); if (b) ripple(e.clientX, e.clientY, 8); return; } if (e.pointerType !== 'mouse' || e.button) return; POINT = begin(e.clientX, e.clientY); if (POINT.what === 'record') grab = { v: 0 }; if (POINT.what) e.preventDefault(); });
    let was = 0; on(window, 'pointermove', e => { if (e.pointerType !== 'mouse') return; const l = e.clientX / innerWidth * 2 - 1; if (Math.abs(l - lampTo) > .06) { lampTo = l; live.wake(); } if (POINT) return drag(e.clientX, e.clientY); const [a, b] = spot(e.clientX, e.clientY), r = Math.hypot(a, b), t = performance.now(); let c = '';
      if (!own(e)) { if ((V.kind === 0 || V.kind === 3) && r < 1) c = r < .62 && V.kind === 0 ? 'pointer' : 'grab'; else if (V.kind === 1 && r < .93) c = 'pointer'; else if (V.kind === 2 && r > .78 && r < 1) c = 'pointer'; if (V.kind === 0 && r < .5 && t - was > 40 && Math.hypot(e.movementX, e.movementY) > 2) { was = t; dipIn(a / .6, b / .6, -.12, .003); } } root.style.cursor = c; });
    for (const n of ['pointerup', 'pointercancel']) on(window, n, e => { if (e.pointerType === 'mouse') end(); });
    // Touch: a quick swipe scrolls as always. A finger that rests, or goes sideways, has hold. The rim of the glass takes hold at once.
    on(window, 'touchstart', e => { if (own(e) || e.touches.length > 1) return; const t = e.touches[0]; POINT = begin(t.clientX, t.clientY); POINT.mode = ''; if (POINT.what === 'rim') { POINT.mode = 'hold'; e.preventDefault(); } else if (POINT.what === 'record') { const p = POINT; setTimeout(() => { if (POINT === p && !p.mode) { p.mode = 'hold'; grab = { v: 0 }; wake(); } }, 180); } }, { passive: false });
    on(window, 'touchmove', e => { if (!POINT) return; const t = e.touches[0], dx = Math.abs(t.clientX - POINT.x0), dy = Math.abs(t.clientY - POINT.y0); if (!POINT.mode && dx + dy > 5) { POINT.mode = POINT.what && POINT.what !== 'stool' && (dx > dy || performance.now() - POINT.t > 180) ? 'hold' : 'scroll'; if (POINT.mode === 'hold' && POINT.what === 'record') grab = { v: 0 }; if (POINT.mode === 'scroll') hand = 0; } if (POINT.mode === 'hold') { if (e.cancelable) e.preventDefault(); drag(t.clientX, t.clientY); } }, { passive: false });
    for (const n of ['touchend', 'touchcancel']) on(window, n, end);
    on($('st-top'), 'keydown', e => { const d = { ' ': [0, 0, -1.8], Enter: [0, 0, -1.8], ArrowLeft: [-.5, 0, -1.4], ArrowRight: [.5, 0, -1.4], ArrowUp: [0, -.5, -1.4], ArrowDown: [0, .5, -1.4] }[e.key]; if (d) { e.preventDefault(); dipIn(...d, .008); ripple(V.cx + d[0] * V.r, V.cy + d[1] * V.r, 6); if (band && band.on) band.ping(.6); } });
    if (!touch) for (const r of rows) { on(r, 'pointerenter', () => { hover = r.dataset.k; wake(); }); on(r, 'pointerleave', () => { hover = ''; }); }
    let rest = null; const motion = e => { const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; const g = [a.x, a.y]; if (rest) { const dx = g[0] - rest[0], dy = g[1] - rest[1]; if (Math.hypot(dx, dy) > 1.3 && V.kind === 0) dipIn(clamp(-dx * .1, -.7, .7), clamp(dy * .1, -.7, .7), -.9, .02); rest = rest.map((v, i) => v + (g[i] - v) * .3); } else rest = g; }; if (window.DeviceMotionEvent && touch && typeof DeviceMotionEvent.requestPermission !== 'function') on(window, 'devicemotion', motion);
  }

  // ---------- the menu, the seats, the record with a name ----------
  $('menu').addEventListener('change', e => { S.drink = e.target.value; S.chosen = true; hover = ''; words(); const row = e.target.closest('.row'), r = row.getBoundingClientRect(); front(row); ripple(r.left + 80, r.top + r.height * .5, 12); refresh(); state(); });
  const front = row => { if (D) row.scrollIntoView({ behavior: calm ? 'instant' : 'smooth', block: 'start' }); };
  for (const r of rows) r.querySelector('input').addEventListener('focus', e => { if (e.target.matches(':focus-visible')) front(r); });
  for (const t of tabs) t.onclick = () => { hover = ''; front(rows.find(r => r.dataset.k === t.dataset.drink)); };
  const form = $('form');
  function words() { const n = S.seats.length; $('many').textContent = n; $('hold').textContent = `${n} ${n > 1 ? 'seats' : 'seat'} at ${S.side}`; $('first').textContent = DRINKS[S.drink].name; $('less').disabled = n < 2; $('more').disabled = n > 5; }
  function unpress() { if (!S.mine) return; S.mine = null; $('said').textContent = ''; $('pressed').hidden = true; $('ask').hidden = false; clearTimeout(change); change = setTimeout(tune, 200); state(); }
  function refresh() { if (D) { labels(); if (calm) stillFrame(); else wake(); } }
  function toggle(j) { unpress(); if (S.seats.includes(j)) { if (S.seats.length > 1) S.seats = S.seats.filter(q => q !== j); } else { S.seats.push(j); if (S.seats.length > 6) S.seats.shift(); } ripple(...at(.885, ang(j)), 9); if (band && band.on) band.ping(j / 18); words(); refresh(); }
  $('less').onclick = () => { unpress(); if (S.seats.length > 1) S.seats.pop(); words(); refresh(); };
  $('more').onclick = () => { unpress(); if (S.seats.length < 6) { const l = S.seats[S.seats.length - 1]; for (let d = 1; d < 18; d++) { const j = [l + d, l - d].map(q => (q + 18) % 18).find(q => !S.seats.includes(q)); if (j !== undefined) { S.seats.push(j); break; } } } words(); refresh(); };
  form.addEventListener('input', e => { if (e.target.name === 'side') { S.side = e.target.value; unpress(); if (!calm && D) { spinV += 9; ripple(V.cx, V.cy, 12); } } else if (e.target.name === 'name') { S.name = e.target.value; unpress(); if (band && band.on && S.name) band.ping((S.name.toLowerCase().codePointAt(S.name.length - 1) * 7 + 3) % 10 / 10); if (D && !calm) ripple(V.cx, V.cy, 5); } words(); refresh(); });
  const address = o => location.href.split('#')[0] + '#' + new URLSearchParams({ for: o.name, side: o.side, drink: S.drink }).toString();
  form.addEventListener('submit', e => { e.preventDefault(); S.mine = { name: S.name.trim() || 'Nobody', side: S.side }; $('said').textContent = `This is a demo for a fictional bar, so nothing was sent and no seat is held. But we pressed you a record. Its tune is made from the letters of ${S.name.trim() ? 'your name' : '“Nobody”'}.`; $('pressed').hidden = false; $('ask').hidden = true; $('link').hidden = true; $('said').scrollIntoView({ block: 'start', behavior: 'instant' }); $('mine').focus({ preventScroll: true }); if (D && !calm) { ripple(V.cx, V.cy, 22); spinV = 16; } if (band && band.on) { clearTimeout(change); change = setTimeout(tune, 500); } state(); remeasure(); refresh(); });
  $('again').onclick = () => { unpress(); remeasure(); refresh(); $('h-seat').scrollIntoView({ behavior: 'instant', block: 'center' }); $('name').focus({ preventScroll: true }); };
  $('mine').onclick = () => { if (band && band.on) stop(); else start(); };
  let copyT = 0; $('copy').onclick = async () => { const l = $('link'), b = $('copy'); l.value = address(S.mine); let ok = false; try { await navigator.clipboard.writeText(l.value); ok = true; } catch (_) { ok = false; } l.hidden = ok; b.textContent = ok ? 'Copied. Send it on' : 'Copy it from here'; if (!ok) { l.focus(); l.select(); } clearTimeout(copyT); copyT = setTimeout(() => { b.textContent = 'Copy a link to it'; }, 4000); };
  function fromLink() { const q = new URLSearchParams(location.hash.slice(1)), n = (q.get('for') || '').trim().slice(0, 18); if (!n) return; S.guest = { name: n, side: ['7.00', '8.15', '9.30', '10.45'].includes(q.get('side')) ? q.get('side') : '7.00' }; if (DRINKS[q.get('drink')]) { S.drink = S.view = q.get('drink'); document.querySelector(`input[value=${S.drink}]`).checked = true; } base = `Somebody had this pressed for ${n}. The tune is made from the letters of the name.`; how.textContent = told = base; }

  // ---------- opening time ----------
  function fallback() { gone.abort(); root.classList.remove('live'); if (!$('flat')) { const l = document.createElement('link'); l.id = 'flat'; l.rel = 'stylesheet'; l.href = 'flat.css'; document.head.append(l); } for (const s of spans) s.el.style.transform = ''; for (const u of document.querySelectorAll('.under')) u.style.maskImage = u.style.webkitMaskImage = ''; D = null; dress(S.drink); $('menu').addEventListener('change', () => dress(S.drink)); }
  function remeasure() { if (!D) return; D.measure(); const p = $('words'), top = p.getBoundingClientRect().top; for (const s of spans) { s.el.style.transform = ''; } for (const s of spans) { const b = s.el.getBoundingClientRect(); s.x = b.left + b.width / 2; s.y = b.top - top + b.height / 2; s.pin = p; } }
  function stillFrame() { if (!D) return; V.scroll = scrollY; now.err = [0, 0, 0]; for (let i = 0; i < 2; i++) camera(9); V.kind = V.was = kindNow(); V.morph = 9; labels(); pour(S.view); V.flood = 1e5; V.flat = now.act === 'quiet' ? 0 : 1; V.energy = now.act === 'quiet' ? 0 : .35; V.dark = now.act === 'quiet' ? 1 : 0; V.arm = now.stage === 0 || now.act === 'sip' ? .2 : 2; V.armUp = 0; V.push = .2; room(0); if (S.seats.length) V.keeper = ang(S.seats[0]) + .5; V.lamp = [.62, .78]; D.draw(); }
  async function open() {
    fromLink(); words(); state(); const p = $('words'), all = p.textContent.split(' '), box = document.createElement('span'); p.textContent = ''; box.className = 'all'; p.append(box); all.forEach((w, i) => { const s = document.createElement('span'); s.textContent = w; box.append(s, i < all.length - 1 ? ' ' : ''); spans.push({ el: s, x: 0, y: 0 }); });
    const nl = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('100px Dela', 'Standing'), new Promise(r => setTimeout(r, 4000))]) : null;
    try { D = await Disc($('world')); if (!D) return fallback(); await nl; } catch (err) { console.warn(err); D = null; return fallback(); }
    V = D.V; paint(S.drink); V.pal.copyWithin(D.N * 3, 0, D.N * 3); shown = S.drink; V.garnish = V.garnishWas = DRINKS[shown].garnish; V.fizz = DRINKS[shown].fizz; dress(shown); V.kind = V.was = kindNow(); V.arm = -.07; V.armUp = 1; D.ringText(`${DRINKS[shown].name} · ${DRINKS[shown].words}`); root.classList.add('live'); lastY = scrollY;
    if (calm) { [110, 220, 440].forEach((f, i) => Object.assign(voices[i], { f, k: pitch(f), a: .75 })); for (let i = 0; i < 700; i++) shake(.990); }
    live = Live({ canvas: $('world'), maxDpr: touch ? 1.8 : 1.6, maxPixels: touch ? 1.3e6 : 2.4e6, resize(w, h, d) { D.resize(w, h, d); if (calm) stillFrame(); }, frame, lost: fallback }); remeasure();
    new ResizeObserver(() => { remeasure(); refresh(); }).observe(document.body); addEventListener('resize', () => { remeasure(); refresh(); });
    if (calm) { addEventListener('scroll', () => requestAnimationFrame(stillFrame), { passive: true }); stillFrame(); } else { hands(); addEventListener('scroll', () => wake(4), { passive: true }); wake(9); setTimeout(() => dipIn(.2, .1, -1.6, .012), 350); }
    window.__demo.engine = { live };
  }
  window.__demo = { S, now, get grab() { return grab; }, get point() { return POINT; }, V: () => V, get D() { return D; }, get band() { return band; }, engine: null, voices };
  open();
})();
