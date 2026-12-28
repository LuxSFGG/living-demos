/* page.js - the director: where we stand for each part of the page, what the weather is, where the lamp points, and everything that can be touched. */
(() => {
  'use strict';
  const $ = i => document.getElementById(i), all = (q, e = document) => [...e.querySelectorAll(q)], root = document.documentElement;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, canvas = $('sea');

  // ---------- the weather, in numbers and in words ----------
  const ROOMS = [[.9, 36.6], [.85, 27.9], [1, 19.2], [1.25, 10.5]];                    // share of the price, height of the window
  const cost = (s, k = 1) => { const P = [[0, 70], [.3, 110], [.62, 190], [1, 325]]; let i = 0; while (i < 2 && s > P[i + 1][0]) i++; const [a, p] = P[i], [b, q] = P[i + 1]; return '£' + Math.round(mix(p, q, clamp((s - a) / (b - a), 0, 1)) * k / 5) * 5; };
  const FEEL = [
    [.06, 'Flat calm, force 0', 'You will hear the clock. Bring a book, and somebody you get on with.'],
    [.22, 'Light air, force 2', 'The sea breathes on the rock. The seals argue half the night.'],
    [.38, 'A breeze, force 4', 'White horses. One window starts to tick in its frame.'],
    [.54, 'Strong wind, force 6', 'Spray on the lowest window. You begin to count between the big ones.'],
    [.72, 'A gale, force 8', 'The door stays shut. Somebody puts the cups on the floor without being asked.'],
    [.90, 'A storm, force 10', 'You feel each sea land before you hear it. Nobody goes to bed. Nobody wants to.'],
    [9, 'Violent storm, force 11', 'The whole tower hums, one low note, and your tea has rings in it.']];

  const st = { storm: .92, want: .92, az: -1.95, vel: 0, aim: null, aimAt: -99, spin: .17, yaw: 0, yawTo: 0, t: 40, rate: 1, seen: performance.now(), dawn: 0, dawnTo: 0, peer: 0, peerTo: 0, seal: 0, scope: 0, scopeTo: 0, lamp: 1, win: [1, 1, 1, 1], winNow: [1, 1, 1, 1], flash: 0, bolt: [-.4, .3, -.85], nextBolt: 9, bursts: [0, 1, 2, 3].map(() => ({ t0: -99, s: 0, a: 0, w: 0 })), nb: 0, last: -9, crest: 0, up: false, morse: null, gust: 0, lean: 0, leanTo: 0, flood: 0, floodAt: -99, floodS: 0, steam: 0, steamTo: 0, on: -1, zoom: 0, dwell: 0, found: new Set(), sink: 0, sig: 0, tex: null };
  let world, live, W = 1, H = 1, land = false, stops = [], casts = [], lees = [], scrollS = scrollY, at = { name: 'hero', i: 0, k: 0 };

  // ---------- what the lamp can find. a: where to look (0 is towards the first view), d: how far, s: how big ----------
  const THINGS = [
    { n: 'The boat', a: .45, d: 118, s: 1.75, span: [5.4, 2.2], cell: [0, 0], say: 'It runs from the quay on Tuesdays and Fridays, forty minutes, when the sea lets it. If it cannot fetch you home, the extra nights are free.' },
    { n: 'The neighbours', a: -.62, d: 100, s: 1.9, span: [5.0, .9], cell: [1, 0], say: 'Six seals. They sing at low water, badly. You may join in.' },
    { n: 'The bell', a: -1.6, d: 105, s: 2.0, span: [3.2, 2.25], cell: [2, 0], say: 'The sea rings it, so you know how bad it is without getting up. There is cotton wool in the top drawer.' },
    { n: 'The wreck', a: 2.3, d: 135, s: 1.7, span: [9.8, 2.4], cell: [0, 1], say: 'She was carrying tea. Some say that is how the rock got its name. There was no light here then, which is why there is one now.' },
    { n: 'The ship', a: 1.38, d: 390, s: 1.35, zoom: land => land ? 2.2 : 1.1, span: [31, 8], cell: [1, 1], say: 'Ships still steer by this lamp, so it stays lit all night. It never shines in at your window.' },
    { n: 'That', a: -2.6, d: 120, s: 1.8, span: [6.4, 2.3], cell: [2, 1], say: 'That is not on the chart. Please do not point the lamp at it for long.', secret: true }];

  // ---------- where to stand ----------
  // A tower that stands upright: the lens is shifted instead of the camera being tilted, as in photographs of buildings.
  function stand(D, eyeY, Y1, s1, Y0, s0, x) { const f = (s1 - s0) * D / (Y1 - Y0); return { eye: [0, eyeY, D], yaw: 0, pitch: 0, f, ox: x, oy: s0 - (Y0 - eyeY) * f / D }; }
  const wideish = () => land && W >= 900;
  const POSE = {
    hero: () => land ? stand(120, 8, 46, .72, 3, -.40, .46) : stand(120, 8, 46, .68, 3, -.02, .06),
    weather: () => land ? stand(170, 8, 46, .60, 3, -.12, .48) : stand(165, 8, 46, .74, 3, .22, .10),
    room: s => { const D = 13.86, y = Rooms.FLOOR[s.room] + 1.95, x = st.lean * .7; return land ? { eye: [x, y, D], yaw: 0, pitch: 0, f: Math.min(D / 3.35, W / H * .62 * D / 3.6), ox: .36 - x * .0, oy: -.04 } : { eye: [x, y, D], yaw: 0, pitch: 0, f: W / H * D / 2.96, ox: -st.lean * .085, oy: 1 - 2 * Math.max(78 + W * .33, Math.min((s.text || 0) * .5 + 6, 78 + W * .56)) / H }; },
    watch: () => { const T = THINGS[st.on] || THINGS[0], z = st.zoom, f0 = land ? 1.35 : 1.7, f = f0 * (1 + z * (T.zoom ? T.zoom(land) : 1)), oy = land ? .1 : .30, ty = land ? .02 : .26, a = Math.atan(43.5 / T.d), p0 = land ? -.06 : -.10, y = st.yaw + wrap(T.a - st.yaw) * z * .9; return { eye: [Math.sin(y) * -4.7, 43.6, Math.cos(y) * 4.7], yaw: Math.PI + y, pitch: mix(p0, -a - Math.atan((ty - oy) / f), z), f, ox: land ? .34 : 0, oy }; },
    ask: () => land ? stand(330, 7, 46, .46, 3, .10, .55) : stand(330, 7, 46, .80, 3, .56, .1),
    send: () => land ? stand(520, 7, 46, .34, 3, .14, .5) : stand(520, 7, 46, .62, 3, .46, .0)
  };
  const peer = v => { if (st.peer < .001) return v; const f = v.f * (1 + 1.75 * st.peer), D = v.eye[2], tx = land ? .36 : 0, ty = land ? 0 : .42, X = -.10 * Rooms.K, Y = Rooms.FLOOR[3] + 1.78 * Rooms.K; return { ...v, f, ox: mix(v.ox, tx - f / (W / H) * (X - v.eye[0]) / D, st.peer), oy: mix(v.oy, ty - f * (Y - v.eye[1]) / D, st.peer) }; };
  const lerpPose = (a, b, k) => ({ eye: mixv(a.eye, b.eye, k), yaw: mix(a.yaw, b.yaw, k), pitch: mix(a.pitch, b.pitch, k), f: Math.exp(mix(Math.log(a.f), Math.log(b.f), k)), ox: mix(a.ox, b.ox, k), oy: mix(a.oy, b.oy, k) });
  function where(y) {                                                                  // which two stops we are between
    let i = 0; while (i + 1 < stops.length && y >= stops[i + 1].a) i++; const s = stops[i], n = stops[i + 1]; if (!n || y <= s.b) return { i, s, n: null, k: 0 }; return { i, s, n, k: sm(0, 1, (y - s.b) / Math.max(1, n.a - s.b)) };
  }
  function layout() {
    W = canvas.clientWidth; H = canvas.clientHeight; land = W > H * 1.05; const v = innerHeight, y0 = scrollY;
    stops = all('[data-stop]').map(e => { const r = e.getBoundingClientRect(), top = r.top + y0, a = Math.max(0, top), b = Math.max(a, top + r.height - v); const l = e.querySelector('.low').getBoundingClientRect(); return { name: e.dataset.stop, room: +e.dataset.room, a, b, e, text: l.top + y0 - a }; });
    lees = all('.lee').map(e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + y0, w: r.width, h: r.height }; });
    casts.forEach(c => { const r = c.e.getBoundingClientRect(); Object.assign(c, { x: r.left, y: r.top + y0, w: r.width, h: r.height }); });
  }
  // Each big line of words is copied once into a small picture, only so that it can throw a shadow in the beam. The words you read are ordinary text.
  function cast() {
    if (!world) return; casts = all('[data-cast]').map(e => {
      const r = e.getBoundingClientRect(), k = Math.min(1, 700 / r.width), cv = document.createElement('canvas'), c = cv.getContext('2d'), cs = getComputedStyle(e); cv.width = Math.max(2, Math.ceil(r.width * k)); cv.height = Math.max(2, Math.ceil(r.height * k)); c.scale(k, k); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if ('letterSpacing' in c) c.letterSpacing = cs.letterSpacing; c.fillStyle = '#fff'; const up = c.measureText('H').fontBoundingBoxAscent;
      const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()) for (const m of n.data.matchAll(/\S+/g)) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const b = g.getClientRects()[0]; if (b) c.fillText(m[0], b.left - r.left, b.top - r.top + up); }
      return { e, tex: world.wordTex(cv) }; });
    layout();
  }

  // ---------- light and colour of the hour ----------
  const HOUR = {
    calm: { zen: [.004, .010, .030], hor: [.030, .058, .098], sun: [.12, .055, .035], amb: .30, vis: 5200 },
    storm: { zen: [.0045, .0105, .0145], hor: [.040, .064, .066], sun: [.30, .27, .17], amb: .35, vis: 900 },
    dawn: { zen: [.10, .20, .34], hor: [.62, .50, .44], sun: [1.5, .72, .34], amb: 1.1, vis: 4200 } };
  function light() { const s = sm(.05, .85, st.storm), d = st.dawn, o = {}; for (const q of ['zen', 'hor', 'sun']) o[q] = mixv(mixv(HOUR.calm[q], HOUR.storm[q], s), HOUR.dawn[q], d); o.amb = mix(mix(.30, .35, s), 1.1, d); o.vis = Math.exp(mix(mix(Math.log(5200), Math.log(900), s), Math.log(4200), d)); return o; }

  // ---------- Morse ----------
  const CODE = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.' };
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  function morse(s, unit = .19) { const on = [], letters = []; let t = 0; for (const ch of plain(s)) { if (ch === ' ') { t += 4 * unit; continue; } const a = t; for (const d of CODE[ch] || '') { const l = (d === '.' ? 1 : 3) * unit; on.push([t, t + l]); t += l + unit; } letters.push({ ch, a, b: t - unit }); t += 2 * unit; } return { on, letters, end: t }; }

  const wake = () => { st.seen = performance.now(); if (live) live.wake(); };
  let bigSeen = 0;
  function sea(strength, a, w) { const b = st.bursts[st.nb++ % 4]; b.t0 = st.t; b.s = strength; b.a = a; b.w = w; }

  function frame(dt, now) {
    const quiet = (performance.now() - st.seen) / 1000; st.rate += ((quiet > 30 || still ? 0 : 1) - st.rate) * Math.min(1, dt * (quiet > 30 ? .8 : 5)); if (still) st.rate = 0;
    const d = dt * st.rate; st.t += d;
    scrollS += (scrollY - scrollS) * (still ? 1 : Math.min(1, dt * 9)); if (Math.abs(scrollS - scrollY) < .3) scrollS = scrollY;
    at = where(scrollS); const near = at.n && at.k > .5 ? at.n : at.s;
    st.storm += (st.want * (1 - st.dawnTo * .95) - st.storm) * (still ? 1 : Math.min(1, dt * 1.6)); st.dawn += (st.dawnTo - st.dawn) * (still ? 1 : Math.min(1, dt * .35));
    st.winNow = st.winNow.map((v, i) => v + (st.win[i] - v) * (still ? 1 : Math.min(1, dt * 9)));
    // the lamp: follows a finger for a while, otherwise turns by itself. Two beams back to back, so it never turns more than a quarter to reach you.
    const since = st.t - st.aimAt, hold = near.name === 'watch' ? 45 : 4; let to = st.spin; if (st.aim !== null && since < hold) { const e = Math.atan(Math.tan(st.aim - st.az)); to = clamp(e * 4.5, -2.6, 2.6); } st.vel += (to - st.vel) * Math.min(1, dt * 5); st.az += st.vel * (st.aim !== null && since < hold ? dt : d); if (still && st.aim !== null) st.az = st.aim;
    const onWatch = (at.s.name === 'watch' ? 1 - at.k : 0) + (at.n && at.n.name === 'watch' ? at.k : 0); if (onWatch > .5 !== !!st.onW) { st.onW = onWatch > .5; if (st.onW && st.t - st.aimAt > 1) { st.aim = Math.PI + st.yawTo + (land ? .16 : 0); st.aimAt = st.t; } } if (st.pan && onWatch > .8 && since < 2) st.yawTo += st.pan * dt * .7; st.yaw += (st.yawTo - st.yaw) * (still ? 1 : Math.min(1, dt * 5));
    // Seas: when a real wave stands high at the weather side of the rock, it breaks there.
    if (st.storm > .22 && d > 0) { const h = world.heightAt(24, -10), hs = mix(.32, 9.6, Math.pow(st.storm, 1.3)); if (h < st.crest && st.up && st.crest > hs * .13 && st.t - st.last > 1.5) { const s = sm(.16, 1, st.storm) * clamp(.45 + st.crest / hs * 1.5, .4, 1.08); sea(s, 1.17 + (Math.random() - .5) * .5, .25 + Math.random() * .5); if (Math.random() < .55) sea(s * .55, 1.17 + (Math.random() < .5 ? -1.5 : 1.35), .1); st.last = st.t; Sound.sea(s); if (s > .55 && st.storm > .6) { st.floodAt = st.t + .5; st.floodS = s; } } st.up = h > st.crest; st.crest = h; }
    if (d > 0 && st.storm > .74 && st.t > st.nextBolt) { const a = near.name === 'watch' ? Math.PI + st.yaw + (Math.random() - .5) : (Math.random() - .5) * 1.1; st.bolt = [Math.sin(a) * .95, .28, -Math.cos(a) * .95]; st.flashAt = st.t; st.nextBolt = st.t + 9 + Math.random() * 14; const w = 1.2 + Math.random() * 3.5; Sound.thunder(1.25 - w * .2, w); } const fa = st.t - (st.flashAt ?? -99); st.flash = fa < 0 ? 0 : (Math.exp(-fa * 5) * .55 + (fa > .42 ? Math.exp(-(fa - .42) * 3.2) : 0)) * .27;
    const ff = st.t - st.floodAt; st.flood = ff < 0 ? 0 : sm(0, .5, ff) * sm(4.2, 1.1, ff) * clamp(st.floodS * 1.15, 0, 1); st.lean += (st.leanTo - st.lean) * Math.min(1, dt * 3); st.steam += (st.steamTo - st.steam) * Math.min(1, dt * .9);
    const cutK = at.s.name === 'room' ? (at.n && at.n.name !== 'room' ? 1 - sm(.02, .42, at.k) : 1) : at.n && at.n.name === 'room' ? sm(.16, .80, at.k) : 0; if (!st.tex && !st.texAsked && (at.i > 2 || st.letter)) { st.texAsked = true; const im = new Image(); im.src = 'rooms/things.webp'; im.decode().then(() => { st.tex = world.picture(im, world.gl.RGBA); wake(); }).catch(() => {}); }
    if (at.i > 0 || at.k > .2) for (let i = 3; i >= 0; i--) if (live && Math.abs(stops.findIndex(s => s.room === i) - at.i) < 3) Rooms.load(world, i, wake);
    // what the lamp is resting on
    if (onWatch > .8 && st.steer) { st.cand = st.on; st.dwell = 1; } else if (onWatch > .8) { let hit = -1; if (since < 6 || st.on >= 0) THINGS.forEach((T, i) => { if (T.secret && st.sink > .5) return; if (Math.abs(wrap(Math.PI + T.a - st.az)) < .17 && Math.abs(wrap(T.a - st.yaw)) < .62 || Math.abs(wrap(T.a - st.az)) < .17 && Math.abs(wrap(T.a - st.yaw)) < .62) hit = i; }); if (hit >= 0 && hit === st.cand) st.dwell += dt; else st.dwell = 0; st.cand = hit; if (hit >= 0 && st.dwell > .12 && hit !== st.on) find(hit); if (st.on >= 0 && hit !== st.on && since < .3 && !st.steer) { st.on < 0 || (st.lastOn = st.on); st.on = -1; mark(); } } else if (st.on >= 0) { st.on = -1; mark(); }
    if (st.on >= 0) st.lastOn = st.on; const zt = st.on >= 0 ? 1 : 0; st.zoom += (zt - st.zoom) * (still ? 1 : Math.min(1, dt * 2)); if (st.on === 5 && st.t - st.foundAt > 3.4) { st.sinkTo = 1; st.sunk = st.t; st.on = -1; mark(); $('found').innerHTML = '<b>Gone.</b> We would not mention it at breakfast.'; } if (st.sinkTo && st.t - st.sunk > 30) st.sinkTo = 0; st.sink += ((st.sinkTo || 0) - st.sink) * Math.min(1, dt * .9);
    // the bell rings when the water tips it
    { const a = -1.6, d = 105, h = world.heightAt(-Math.sin(a) * d, Math.cos(a) * d), up = h > (st.bh ?? h); if (st.bUp && !up && h > .12 + st.storm * 1.1 && st.t - (st.bellAt ?? -9) > 2.2) { st.bellAt = st.t; Sound.bell(st.on === 2 ? .42 : (.05 + .05 * st.storm)); } st.bUp = up; st.bh = h; }
    st.gust = .5 + .5 * Math.sin(st.t * .31) * Math.sin(st.t * .117 + 1) + .2 * Math.sin(st.t * .9); const room = (at.s.name === 'room' ? 1 - at.k : 0) + (at.n && at.n.name === 'room' ? at.k : 0); Sound.hear({ storm: st.storm * (1 - .3 * st.dawn), height: st.crest / Math.max(.5, mix(.32, 9.6, Math.pow(st.storm, 1.3)) * .5), gust: st.gust, indoors: sm(.4, .95, room), room: near.room, live: st.rate, az: st.az, watch: onWatch, day: st.dawn });
    // Morse
    let lamp = 1; if (st.morse) { const m = st.morse, q = m.t += still ? 99 : dt; const on = m.on.some(([a, b]) => q >= a && q < b); lamp = q < 0 || q > m.end ? .0 : on ? 1 : .02; if (m.each) for (const l of m.letters) if (!l.done && q >= l.b) { l.done = true; m.each(l.ch, m.letters.indexOf(l)); } if (q > m.end + .7) { const f = m.done; st.morse = null; if (f) f(); } } st.lamp += (lamp - st.lamp) * Math.min(1, dt * 24);

    if (st.sigOn) { const m = st.sigOn, q = m.t += dt, on = m.on.some(([a, b]) => q >= a && q < b); st.sig += ((on ? 1 : 0) - st.sig) * Math.min(1, dt * 22); if (q > m.end + .4) { st.sigOn = null; st.sig = 0; if (m.done) m.done(); } }
    const here = near.name === 'room' && (at.k < .3 || at.k > .7) ? near.room : -1; if (here !== st.here) { if (st.here >= 0) aside(st.here, ''); st.here = here; if (here !== 3 && st.peerTo) peerAt(0); if (here !== 0 && st.scopeTo) scope(0); } if (st.scopeTo && st.t - st.scopeAt > 45) scope(0); if (st.peerTo && st.t - st.peerAt > 22) peerAt(0); const e2 = (a, b, k) => a + (b - a) * (still ? 1 : Math.min(1, dt * k)); st.peer = e2(st.peer, st.peerTo, 1.6); st.scope = e2(st.scope, st.scopeTo, 3.6);
    const sealIn = st.peerTo && st.sealGo && st.flood > .75; if (sealIn && !st.sealOn) { st.sealOn = true; st.sealAt = st.t; aside(3, 'Somebody is looking in.'); } if (st.sealOn) { const q = st.t - st.sealAt; st.flood = Math.max(st.flood, sm(0, .4, q) * sm(7.6, 6.2, q)); st.seal = sm(.3, 1.5, q) * sm(6.4, 5.2, q); if (q > 7.6) { st.sealOn = st.sealGo = false; st.seal = 0; aside(3, 'He comes most nights. We think it is the lamp.'); } }
    const pose = s => s.name === 'room' && s.room === 3 ? peer(POSE.room(s)) : POSE[s.name](s); let v = at.n ? lerpPose(pose(at.s), pose(at.n), at.k) : pose(at.s); st.letterK = (st.letterK || 0) + ((st.letter ? 1 : 0) - (st.letterK || 0)) * Math.min(1, dt * .9); if (st.letterK > .002) v = lerpPose(v, land ? stand(900, 7, 46, .22, 3, .06, 0) : stand(900, 7, 46, .25, 3, .14, 0), st.letterK); const L = light();
    const low = v.eye[1] < 20 && v.eye[2] > 60; if (low) { const h = world.heightAt(v.eye[0], v.eye[2]); st.lift = mix(st.lift ?? h, h, Math.min(1, dt * 2.2)); v.eye[1] += st.lift * .75 + st.storm * 1.2; v.roll = Math.sin(st.t * .43) * .012 * st.storm; const f = v.f; v.oy += (st.lift * .75 + st.storm * 1.2) * f / v.eye[2] * .55; }
    if (at.s.name === 'watch' && at.n) v.yaw = mix(Math.PI + wrap(st.yaw), 0, at.k); const scoped = st.scope > .5; if (scoped) { const T = THINGS[4], a = T.a + st.lean * .05; v = { eye: [Math.sin(a) * -5, 38, Math.cos(a) * 5], yaw: Math.PI + a, pitch: -Math.atan(27 / T.d) + Math.sin(st.t * .6) * .003, f: Math.min(1, W / H) * 7.2, ox: land ? .34 : 0, oy: land ? 0 : .42 }; }
    const vh = innerHeight, y = scrollY, box = [], ba = []; for (const l of lees) { const t = l.y - y; if (t > vh || t + l.h < 0 || ba.length > 4) continue; if (land && l.w < W * .7) { const x1 = l.x + l.w, y1 = Math.max(H + 60, t + l.h); box.push((x1 / 2 - W * .25) / W, 1 - (t + y1) / 2 / H, (x1 + W * .5) / 2 / W, (y1 - t) / 2 / H); } else box.push((l.x + l.w / 2) / W, 1 - (t + l.h / 2) / H, l.w / 2 / W, l.h / 2 / H); ba.push(1); } while (ba.length < 5) { ba.push(0); box.push(0, 0, 0, 0); }
    if (st.bare) ba.fill(0); const words = []; for (const c of casts) { const t = c.y - y; if (t > vh || t + c.h < 0 || st.bare) continue; words.push({ tex: c.tex, a: 1, rect: [c.x / W * 2 - 1, 1 - (t + c.h) / H * 2, c.w / W * 2, c.h / H * 2] }); }
    const things = []; if ((onWatch > .02 || st.scope > .5) && st.tex) THINGS.forEach((T, i) => { const x = -Math.sin(T.a) * T.d, z = Math.cos(T.a) * T.d, h = i === 1 || i === 3 ? .3 : world.heightAt(x, z) * .7, roll = i === 1 || i === 3 ? 0 : i === 4 ? .015 : .09, dy = T.secret ? -st.sink * 14 - 1.3 : i === 4 ? .6 : -.35; if (T.secret && st.sink > .97) return; things.push({ tex: st.tex, at: [x, h + dy, z, T.s], span: [...T.span, Math.sin(st.t * 1.1 + i * 2) * roll * (.3 + st.storm), 0], cell: T.cell, lit: st.on === i ? .9 : st.scope > .5 ? .16 : 0, sig: [-.485, .31, 0, i === 4 ? st.sig : 0] }); });
    const far = (at.s.name === 'ask' || at.s.name === 'send' ? 1 : 0) + (at.n && at.n.name === 'ask' ? at.k : 0); if (far > .3 && st.tex && !onWatch) things.push({ tex: st.tex, at: [-46, world.heightAt(-46, 70) * .6 - .4, 70, .82], span: [31, 8, Math.sin(st.t * .8) * .02 * (1 + st.storm), 0], cell: [1, 1], lit: .05, sig: [-.485, .31, 0, st.sig] });
    if (st.dawn > .45 !== !!st.day) { st.day = st.dawn > .45; root.classList.toggle('day', st.day); } const g = st.storm, wind = [-1, .42].map(q => q * (.2 + g));
    world.draw({ still, t: st.t, dt: d, storm: g, view: v, beam: { az: st.az, dip: mix(.05, .16, onWatch), on: 1 - st.dawn * .75 }, lamp: st.lamp, beamCol: [1, .86, .6], amb: L.amb, wind, flash: st.flash, bolt: st.bolt, zen: L.zen, hor: L.hor, sun: L.sun, sunDir: mixv([-.75, .06, -.65], [-.62, .10, -.77], st.dawn), vis: L.vis, moonDir: [.36, .42, -.83], clear: Math.max(0, 1 - g * 2.4) * (1 - st.dawn), moon: Math.max(0, 1 - g * 2.1) * (1 - st.dawn), rain: sm(.45, .8, g), bursts: st.bursts.flatMap(b => [st.t - b.t0 > 9 ? -1 : st.t - b.t0, b.s, b.a, b.w]), windows: [...st.winNow, ...st.winNow], scope: st.scope > .01 ? [land ? .67 : .5, land ? .5 : .71, st.scope > .5 ? (st.scope - .5) * 2 : 0, 0].slice(0, 3) : null, cut: cutK > .001 && st.scope <= .5 ? [1, mix(46, 2, cutK), 0, 0] : null, rooms: cutK > .001 && st.scope <= .5 ? { seal: st.seal, focus: [0, 1, 2, 3].map(i => { const w = (s, k) => s && s.room === i ? k : 0; return land ? .45 + .55 * (w(at.s, 1 - at.k) + w(at.n, at.k)) : clamp(w(at.s, 1 - sm(.4, 1, at.k)) + w(at.n, sm(0, .6, at.k)), 0, 1); }), flood: st.flood, steam: st.steam, rock: Math.sin((st.t - (st.kick ?? -99)) * 5) * .42 * Math.exp(-Math.max(0, st.t - (st.kick ?? -99)) * .7) * (st.t - (st.kick ?? -99) < 9 ? 1 : 0) + Math.sin(st.t * 2.1) * .10 * g + Math.sin(st.t * 3.3) * .04 * g, eyeY: v.eye[1], reach: 13.9 * 1.2 / v.f + 5 } : null, words, things, watch: onWatch, dim: st.scope > .5 ? .0 : 1, lee: box, leeA: ba });
    return !still && (st.rate > .01 || Math.abs(scrollS - scrollY) > .3 || Math.abs(st.storm - st.want * (1 - st.dawnTo * .95)) > .002) || !!st.morse || !!st.sigOn || (still && Math.abs(scrollS - scrollY) > .3);
  }

  // ---------- the glass ----------
  const glass = $('glass'), range = $('storm');
  function dial() { let s = ''; for (let i = 0; i <= 40; i++) { const a = (i / 40 - .5) * Math.PI, m = i % 10 === 0, r0 = m ? 118 : i % 5 ? 132 : 126, x = Math.sin(a), y = -Math.cos(a); s += `<path d="M${170 + x * r0} ${170 + y * r0}L${170 + x * 142} ${170 + y * 142}" stroke-width="${m ? 4 : 2}"/>`; } [['Calm', 0], ['Breeze', .3], ['Gale', .62], ['Storm', 1]].forEach(([w, k]) => { const a = (k - .5) * Math.PI; s += `<text x="${170 + Math.sin(a) * 160 + (k === 0 ? 8 : k === 1 ? -10 : 0)}" y="${170 - Math.cos(a) * 158 + (k === 0 || k === 1 ? 20 : 4)}" ${k === .3 ? 'style="text-anchor:end"' : k === .62 ? 'style="text-anchor:start"' : ''}>${w}</text>`; }); $('ticks').innerHTML = s; }
  let said = -1; function weather(v, from) {
    st.want = v = clamp(v, 0, 1); if (from !== 'range') range.value = Math.round(v * 100); $('needle').style.transform = `rotate(${(v - .5) * 180}deg)`; const i = FEEL.findIndex(f => v <= f[0]); if (i !== said) { said = i; $('force').textContent = FEEL[i][1]; $('feel').textContent = FEEL[i][2]; range.setAttribute('aria-valuetext', FEEL[i][1]); } root.style.setProperty('--calm', clamp(1.3 - v * 2.2, 0, 1).toFixed(2)); $('price').textContent = cost(v, .85); range.setAttribute('aria-valuetext', FEEL[i][1] + ', ' + 'from ' + cost(v, .85) + ' a night'); all('[data-cost]').forEach(e => e.textContent = cost(v, ROOMS[+e.dataset.cost][0])); wake();
  }
  dial(); weather(.92); range.addEventListener('input', () => weather(range.value / 100, 'range'));
  const turnGlass = e => { const r = glass.querySelector('svg').getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = r.top + r.height * 170 / 186 - e.clientY; weather(Math.atan2(x, Math.max(y, 1)) / Math.PI + .5); };
  glass.addEventListener('pointerdown', e => { glass.setPointerCapture(e.pointerId); glass._on = true; turnGlass(e); e.preventDefault(); }); glass.addEventListener('pointermove', e => { if (glass._on) turnGlass(e); }); for (const n of ['pointerup', 'pointercancel']) glass.addEventListener(n, () => { glass._on = false; });

  // ---------- turning the lamp ----------
  function aimAt(x, y) {
    if (!world || !live) return; const [w, h] = [W, H], nx = x / w * 2 - 1, ny = 1 - y / h * 2, U = world.last && world.last(); if (!U) return; const q = (z) => { const m = U.inv, a = [nx, ny, z, 1], o = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[i] += m[j * 4 + i] * a[j]; return o.slice(0, 3).map(v => v / o[3]); }, p = q(1), e = U.eye, d = p.map((v, i) => v - e[i]); const s = d[1] < -.02 * Math.hypot(...d) ? -e[1] / d[1] : 0; let g = s ? [e[0] + d[0] * s, e[2] + d[2] * s] : null; if (!g || Math.hypot(g[0], g[1]) > 900) { const L = Math.hypot(d[0], d[2]); g = [e[0] + d[0] / L * 420, e[2] + d[2] / L * 420]; } st.aim = Math.atan2(g[0], -g[1]); st.aimAt = st.t; $('hint').style.visibility = 'hidden'; wake();
  }
  const own = e => e.target.closest('a,button,input,select,label,form,.glass'); let down = null;
  addEventListener('pointerdown', e => { wake(); if (own(e)) return; down = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, yaw: st.yawTo, t: performance.now() }; if (e.pointerType !== 'touch') e.target.closest('h1,h2,p') || e.preventDefault(); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') st.leanTo = (e.clientX / W - .5) * 2; else if (down) st.leanTo = clamp((down.x0 - e.clientX) / W * 3, -1, 1); if (e.pointerType === 'mouse' && !down) { if (!own(e)) { st.steer = false; aimAt(e.clientX, e.clientY); if (st.onW) { const u = e.clientX / W; st.pan = u > .86 ? 1 : u < .06 ? -1 : 0; } } return; } if (!down) return; if (Math.hypot(e.clientX - down.x0, e.clientY - down.y0) > 6) { if (st.onW) { st.steer = false; st.yawTo = down.yaw - (e.clientX - down.x0) / W * (land ? 2.2 : 1.5); if (e.pointerType !== 'mouse') { st.aim = Math.PI + st.yawTo; st.aimAt = st.t; $('hint').style.visibility = 'hidden'; wake(); return; } } aimAt(e.clientX, e.clientY); } });
  addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x0, e.clientY - down.y0) < 8 && performance.now() - down.t < 500 && !own(e)) tap(e.clientX, e.clientY); down = null; }); addEventListener('pointercancel', () => { down = null; });
  function tap(x, y) { if (touchRoom(x, y)) return; for (let i = 0; i < 4; i++) for (const a of [.30, -1.02]) { const p = world && world.project([Math.sin(a) * 5, ROOMS[i][1], Math.cos(a) * 5]); if (p && p[2] > 0 && Math.hypot((p[0] * .5 + .5) * W - x, (.5 - p[1] * .5) * H - y) < 24) { lampIn(i); return; } } aimAt(x, y); }
  function lampIn(i, on = !st.win[i]) { st.win[i] = on ? 1 : 0; Sound.fx(on ? 'match' : 'blow'); const b = document.querySelector(`[data-win="${i}"]`); b.setAttribute('aria-pressed', on); b.textContent = on ? 'Put the lamp out' : 'Light the lamp'; wake(); }
  all('[data-win]').forEach(b => b.onclick = () => lampIn(+b.dataset.win));
  addEventListener('keydown', e => { if (e.target.closest('input,select')) return; const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!k) return; e.preventDefault(); if (st.onW) { st.yawTo += k * .16; st.aim = Math.PI + st.yawTo; } else st.aim = (st.aim ?? st.az) + k * .22; st.aimAt = st.t; wake(); });
  all('[data-ask]').forEach(a => a.addEventListener('click', () => { $('room').value = a.dataset.ask; }));
  addEventListener('scroll', wake, { passive: true });

  // ---------- in the rooms ----------
  const aside = (i, t) => { const e = document.querySelector(`[data-aside="${i}"]`); if (e) e.textContent = t; };
  const scope = v => { st.scopeTo = v; st.scopeAt = st.t; root.classList.toggle('scoped', !!v); document.querySelector('[data-do="0"]').textContent = v ? 'Put it down' : 'Use the telescope'; if (v) { aside(0, 'A coaster, going north. She says good night.'); answer('good night', 2); Sound.horn(.22); } else aside(0, ''); wake(); };
  const peerAt = v => { st.peerTo = v; st.peerAt = st.t; document.querySelector('[data-do="3"]').textContent = v ? 'Sit back again' : 'Watch the window'; if (v) { if (st.storm < .6) aside(3, 'Too calm tonight. Turn the weather towards storm first.'); else if (still) { st.floodAt = st.t - .8; st.floodS = 1; st.sealOn = true; st.sealAt = st.t - 3; aside(3, 'Somebody is looking in.'); } else { aside(3, 'Wait for a big one.'); st.sealGo = true; if (st.t - st.floodAt > 1) { st.floodAt = st.t + 1.6; st.floodS = 1; } } } else { aside(3, ''); if (still) { st.sealOn = false; st.seal = 0; st.floodAt = -99; } } wake(); };
  const DO = { 3: () => peerAt(st.peerTo ? 0 : 1), 0: () => scope(st.scopeTo ? 0 : 1), 1: () => { st.kick = st.t; aside(1, 'It belonged to a boy called Tom. He is sixty now, and still asks for this room.'); wake(); }, 2: () => { const v = st.steamTo < 1; st.steamTo = v ? 1.5 : 0; aside(2, v ? 'Four minutes. The cat will want to know what you are having with it.' : ''); document.querySelector('[data-do="2"]').textContent = v ? 'Take it off' : 'Put the kettle on'; if (v) Sound.fx('steam'); wake(); } };
  all('[data-do]').forEach(b => b.onclick = () => DO[b.dataset.do]());
  // places in the pictures that can be touched: x, y in metres from the middle of the floor, how near counts, what happens
  const SPOTS = [[[.2, .94, .45, () => DO[0]()], [-1.14, 1.25, .28, () => lampIn(0)]], [[1.51, .85, .4, () => DO[1]()], [.30, 1.89, .28, () => lampIn(1)]], [[-.48, .17, .46, () => { Sound.fx('purr'); st.purr = st.t; aside(2, 'Her name is Fog.'); wake(); }], [-1.39, 1.16, .30, () => DO[2]()], [.78, 1.94, .34, () => lampIn(2)]], [[-.10, 1.77, .55, () => DO[3]()], [-.13, .66, .6, () => { Sound.fx('drops'); aside(3, 'Hot. The stove below does nothing else all day.'); }], [-1.46, 1.12, .3, () => lampIn(3)]]];
  function touchRoom(x, y) { const s = at.n && at.k > .5 ? at.n : at.s, U = world && world.last(); if (s.name !== 'room' || !U || st.scope > .4) { if (st.scope > .4) { scope(0); return true; } return false; } const p = world.floorAt(x / W * 2 - 1, 1 - y / H * 2), X = p[0] / Rooms.K, Y = (p[1] - Rooms.FLOOR[s.room]) / Rooms.K; for (const [a, b, r, f] of SPOTS[s.room]) if (Math.hypot(X - a, Y - b) < r) { f(); return true; } return false; }

  // ---------- the watch ----------
  const list = $('things'); THINGS.forEach((T, i) => { if (T.secret) return; const b = document.createElement('button'); b.textContent = T.n; b.type = 'button'; b.dataset.thing = i; b.setAttribute('aria-pressed', 'false'); b.onclick = () => look(i); list.append(b); });
  const mark = () => all('button', list).forEach(b => b.setAttribute('aria-pressed', +b.dataset.thing === st.on));
  function find(i) { const T = THINGS[i]; st.on = i; st.foundAt = st.t; st.found.add(i); const n = [...st.found].filter(k => k < 5).length; $('found').innerHTML = `<b>${T.n}.</b> ${T.say}` + (n === 5 && !st.found.has(5) && i < 5 ? ' That is everything on the chart.' : ''); mark(); if (i === 4 && !st.sigOn) { answer('good night', 1.2); Sound.horn(.3); } }
  function look(i) { const T = THINGS[i]; st.steer = true; st.yawTo = st.yaw + wrap(T.a - st.yaw); st.aim = Math.PI + T.a; st.aimAt = st.t; find(i); clearTimeout(look.t); look.t = setTimeout(() => { st.steer = false; }, 2600); wake(); }
  // the ship has a small lamp of its own
  function answer(s, wait, done) { st.sigOn = { ...morse(s, .16), t: -wait, done }; wake(); }

  // ---------- listening ----------
  $('ear').onclick = () => { const v = !Sound.on; Sound.toggle(v); $('ear').setAttribute('aria-pressed', v); $('ear').textContent = v ? 'Quiet' : 'Listen'; wake(); };

  // ---------- the form ----------
  $('form').addEventListener('submit', e => { e.preventDefault(); const n = $('name').value.trim(), s = $('said'); if (!plain(n)) { s.textContent = 'What name shall we flash? Letters only, the lamp has no pictures.'; $('name').focus({ preventScroll: true }); s.scrollIntoView({ block: 'center' }); return; } const m = morse(n), sp = $('spell'); sp.textContent = ''; if (!live) { for (const ch of plain(n).replace(/ /g, '')) letter(sp, ch); s.textContent = `${n}, that is your name in light. Nothing was sent: the Kettle is invented.`; $('ask').scrollIntoView({ block: 'start' }); return; } s.textContent = 'The lamp is spelling your name.'; $('ask').scrollIntoView({ block: 'start' }); $('ring').disabled = true; st.dawnTo = 0; st.morse = { ...m, t: -1.2, each: ch => letter(sp, ch), done() { s.textContent = 'She has seen it. Watch the ship.'; answer(plain(n).slice(0, 1) + ' ok', .5, () => { s.textContent = `${n}, that was your name in light, and a ship has answered it. Nothing was sent: the Kettle is invented. Here is the morning.`; $('ring').disabled = false; st.dawnTo = 1; wake(); }); } }; wake(); });

  function letter(sp, ch) { const e = document.createElement('span'); e.textContent = ch.toUpperCase(); const i = document.createElement('i'); for (const d of CODE[ch]) { const b = document.createElement('b'); if (d === '-') b.className = 'l'; i.append(b); } e.append(i); sp.append(e); }
  // a light sent to a friend: everything it needs is in the link itself
  $('lightform').addEventListener('submit', async e => { e.preventDefault(); const w = $('words').value.trim() || $('words').placeholder, o = $('linksaid'); if (!plain(w)) { o.textContent = 'Letters and numbers only: the lamp cannot spell that.'; return; } const url = location.href.split('#')[0] + '#light=' + encodeURIComponent(w.slice(0, 28)); let how = ''; try { await navigator.clipboard.writeText(url); how = 'The link is copied. Paste it to somebody.'; } catch (x) { how = 'Copy this link and send it to somebody.'; } o.textContent = how + ' '; const a = document.createElement('a'); a.href = url; a.textContent = 'Or look at it yourself'; a.onclick = () => setTimeout(open, 30); o.append(a); o.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); st.sayTry = w; });
  function open() {
    const m = /[#&]light=([^&]+)/.exec(location.hash); if (!m) return; let w; try { w = decodeURIComponent(m[1]).slice(0, 28); } catch (e) { return; } if (!plain(w)) return; root.classList.add('lettered'); $('letter').hidden = false; $('lettersay').textContent = 'The lamp spells: ' + w; st.letter = { w, k: 1 }; st.letterK = 1; st.want = .12; st.storm = .12;
    const go = () => { const sp = $('spell2'); sp.textContent = ''; const M = morse(w), gaps = plain(w).split(' ').map(x => x.length); let n = 0, word = 0; st.morse = { ...M, t: -1.4, each: ch => { if (n === gaps[word]) { n = 0; word++; const g = document.createElement('span'); g.className = 'gap'; sp.append(g); } n++; letter(sp, ch); }, done: null }; wake(); }; $('again').onclick = go; if (!world) { for (const ch of plain(w).replace(/ /g, '')) letter($('spell2'), ch); } else go();
    $('closer').onclick = () => { root.classList.remove('lettered'); $('letter').hidden = true; st.morse = null; st.letter = null; history.replaceState(null, '', location.pathname + location.search); scrollTo(0, 0); weather(.92); wake(); };
  }
  addEventListener('hashchange', open);

  // ---------- begin ----------
  function start() {
    try { world = World(canvas, { small: Math.min(innerWidth, innerHeight) < 600 }); } catch (e) { console.error(e); } if (!world) { root.classList.add('flat'); return; }
    const go = () => { if (!world.ready()) return setTimeout(go, 40); try { layout(); live = Live({ canvas, maxDpr: 1.5, maxPixels: 1.7e6, resize(w, h, d) { world.resize(canvas.width, canvas.height); layout(); }, frame, slow: () => performance.now() - st.seen > 6000 && !st.morse && !st.sigOn && !st.peerTo, lost() { root.classList.remove('live'); root.classList.add('flat'); } }); live.wake(); root.classList.add('live'); (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { cast(); wake(); }); open(); window.__demo = { st, world, engine: { live }, lampIn, weather }; } catch (e) { console.error(e); root.classList.add('flat'); } }; go();
    let rz; new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { cast(); wake(); }, 120); }).observe(document.body);
  }
  start();
})();
