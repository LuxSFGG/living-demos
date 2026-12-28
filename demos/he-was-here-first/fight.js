/* fight.js - what the titan wants, what the rider does, and what your finger does to both.
   All places are in one drawing space: the titan's head is at 0,0, y runs downward, one unit is about a pixel of the original banner. */
(() => {
  'use strict';
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), hyp = Math.hypot, D = Math.PI / 180;
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, rr = (a, b) => a + (b - a) * rnd();
  const hash = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const vn = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(hash(i), hash(i + 1), u) * 2 - 1; };
  const crest = (x, cell, s, oct = 8) => { let v = 0, a = 1, t = 0; for (let i = 0; i < oct; i++) { v += (1 - 2.6 * Math.abs(vn(x / cell + s * 17.3 + i * 5.1))) * a; t += a; a *= .52; cell /= 2; } return v * 1.7 / t; };
  const spline = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x < P[i][0]) return mix(P[i - 1][1], P[i][1], ease((x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]))); return P[P.length - 1][1]; };
  const spring = (v = 0) => ({ x: v, v: 0, to(target, w, z, dt) { const n = Math.max(1, Math.ceil(dt * w / .35)); dt /= n; for (let i = 0; i < n; i++) { this.v += ((target - this.x) * w * w - 2 * z * w * this.v) * dt; this.x += this.v * dt; } return this.x; } });

  // Fingers: where each starts on the palm, bone lengths, and joint angles (degrees, 0 = away from the wrist, clockwise) for each pose
  const F = [[-42, 18, 61, 52, 54, 19], [-32, -50, 67, 56, 54, 17.5], [-3, -58, 74, 60, 56, 18], [25, -48, 69, 55, 53, 17], [43, -20, 60, 44, 48, 15.5]];
  const POSE = {
    open: [[-46, -9, 40], [-12, 24, 48], [11, 39, 70], [33, 62, 97], [60, 93, 137]],
    loose: [[-38, 4, 52], [-8, 32, 70], [8, 46, 92], [24, 66, 112], [44, 88, 140]],
    cage: [[-66, -6, 44], [-34, 2, 38], [-6, 8, 24], [24, -6, -44], [58, 0, -56]],
    wide: [[-78, -50, -20], [-34, -18, 4], [0, 4, 18], [34, 46, 62], [74, 88, 104]],
    fist: [[8, 92, 118], [-10, 168, 200], [2, 176, 196], [12, 184, 176], [22, 192, 160]],
    dead: [[-52, -24, 10], [-16, 10, 34], [8, 26, 58], [30, 54, 86], [56, 84, 120]],
  };
  const LEN = { open: [1, 1, 1], loose: [.95, .92, .9], cage: [1, 1, 1], wide: [1, 1, 1], fist: [.62, .72, .5], dead: [1, .95, .9] };

  window.Fight = (paint, sound, calmStill) => {
    const s = { t: 0, view: [0, 0, 1, 1], cam: [0, 0], sun: [10, -52, 74, 1], L: new Float32Array(16), Lc: new Float32Array(12), calm: 0, rage: 0, glow: [0, 250, 240, 1], flash: [0, 0, 300, 0], spin: [0, 0, 0, 0], all: 0, wave: [0, 0, 0, 0], rays: .5, dark: 0, hole: [0, 0, 300], white: 0, shade: [0, 0, 1, 1, 0], farBolts: [], bolts: [], halos: [], titan: [], arm: [], front: [], fog: [], riderBox: [0, 0, 1, 1], riderDirty: true };
    const rider = Rider(paint.small ? 384 : 512); s.riderCanvas = rider.canvas;
    let lay, bw = 3;
    const finger = { on: false, x: 0, y: 0, px: 0, py: 0, sp: 0, vx: 0, vy: 0, t: 0, hover: false, hx: 0, hy: 0, charge: 1 };
    const g = { mode: 'watch', mt: 0, hp: 1, reach: 0, creep: 0, guard: 0, stun: 0, caught: 0, held: 0, idle: 0, dying: 0, peace: 0, wake: 0, horn: [2.1, 2.1], hornFall: [null, null], roar: 0, roarT: 0, anger: 0, shock: 0, first: false, hits: 0 };
    const hx = spring(), hy = spring(), ha = spring(), hz = spring(1.15), headX = spring(), headY = spring(), tilt = spring(), jaw = spring(.12), gx = spring(), gy = spring(), sink = spring(), rear = spring(.2), aim = spring(-2.2), up = spring(0), sq = spring(.6), brow = spring();
    const joints = F.map((_, i) => [0, 1, 2].map(j => ({ a: spring(POSE.open[i][j]), l: spring(1) })));
    let pose = 'open', side = 1, sideV = 0, shake = 0, breath = 0, bphase = 0, nextFlash = 2, flashT = 0, reboltT = 0, firing = 0, farT = 0, wind = 0, waveT = 9, wavePow = 0, whiteV = 0, sleepAt = 0, tip = [0, 0], target = null, cool = 0, bufT = 0;
    const back = [], front = [], debris = [], birds = [];
    const NB = paint.small ? 170 : 330, NF = paint.small ? 46 : 90;

    // ---- where everything stands, for this shape of window
    const layout = (w, h) => {
      const a = w / h; let W, H, x0, y0;
      if (a < .85) { W = mix(840, 1150, clamp((a - .46) / .39)); H = W / a; if (H < 1500) { H = 1500; W = H * a; } x0 = -W * .485; y0 = -H * .325; const ry = y0 + H * .80; lay = { tall: true, W, H, x0, y0, rider: [W * .10, ry, 1.95], rest: [W * .31, 420], restA: -148, restZ: 1.28, gripZ: 1.6, gripA: -174, hover: true, elbow: 1, base: [400, 560, ry - 190] }; }
      else { H = Math.max(1050, 1290 / a); W = H * a; x0 = -Math.min(W * .42, 860); y0 = -428 - (H - 1050) * .4; const rx = Math.min(x0 + W * .862, 930), ry = y0 + H * .845; lay = { tall: false, W, H, x0, y0, rider: [rx, ry, 1.95], rest: [Math.min(rx - 336, 540), 66], restA: 6, restZ: 1.22, gripZ: 1.62, gripA: 172, elbow: 1, base: [300, 400, 600] }; }
      s.view = [x0, y0, W, H]; bw = H * .00155 * (lay.tall ? .66 : 1);
      const [rx, ry] = lay.rider, [b0, b1, b2] = lay.base, X0 = x0 - 60, X1 = x0 + W + 60, bot = y0 + H + 60, n = Math.min(1100, Math.round(w / 2)), f = W / w * 1.4, lift = lay.tall ? 70 : 46;
      const r0 = x => b0 - 60 - 70 * crest(x, 300, 5) - 90 * Math.exp(-(((Math.abs(x) - 620) / 260) ** 2));
      const r1 = x => b1 + 30 - 70 * crest(x, 400, 16.4) + 46 * Math.exp(-((x / 300) ** 2));
      const r2 = x => b2 + 20 - 84 * crest(x, 460, 29.2) + (lay.tall ? 0 : 40 * Math.exp(-(((x - 60) / 420) ** 2)));
      const shape = lay.tall ? [[X0, ry + 330], [rx - 330, ry + 215], [rx - 210, ry + 130], [rx - 128, ry + 16], [rx - 96, ry], [rx + 116, ry], [rx + 170, ry + 26], [rx + 260, ry + 14], [X1, ry - 60]] : [[X0, ry + 190], [rx - 900, ry + 176], [rx - 560, ry + 150], [rx - 330, ry + 118], [rx - 170, ry + 60], [rx - 92, ry + 5], [rx - 66, ry], [rx + 92, ry], [rx + 160, ry + 24], [rx + 260, ry + 34], [X1, ry + 40]];
      const r3 = x => { const flat = Math.exp(-(((x - rx - 8) / 96) ** 6)); return spline(shape, x) - (22 + (lay.tall ? 8 : 0)) * crest(x, 120, 91) * (1 - flat) + 2 * vn(x / 9) * flat + (1 - flat) * 8; };
      lay.top1 = r1; // each ridge ends just below the skyline of the next, so nothing is painted twice
      const low = f => { let m = -1e9; for (let x = X0; x < X1; x += 14) m = Math.max(m, f(x)); return Math.min(bot, m + 44); }; paint.setRidges([[r0, X0, X1, n >> 1, low(r1), f], [r1, X0, X1, n, low(r2), f], [r2, X0, X1, n, low(r3), f], [r3, X0, X1, n, bot, f]]);
      s.fog = [[b1 - 170, b1 + 260], [b1 + 10, b2 + 170], [b2 - 10, b2 + 330]];
      if (!s.t) { hx.x = lay.rest[0]; hy.x = lay.rest[1]; ha.x = lay.restA; hz.x = lay.restZ; }
      while (back.length < NB) back.push(newEmber(true)); while (front.length < NF) front.push(newEmber(true));
      if (!birds.length) for (let i = 0; i < 26; i++) birds.push({ a: rr(0, 6.28), r: rr(230, 480), y: rr(-60, 90), w: rr(.10, .2), p: rr(0, 6), z: rr(7, 14), land: rr(0, 1), k: 0 });
    };
    const newEmber = any => { const v = s.view; return { x: v[0] + rnd() * v[2], y: any ? v[1] + rnd() * v[3] : v[1] + v[3] * (.45 + .6 * rnd()), vx: 0, vy: 0, z: rr(.55, 1.25) * (rnd() < .06 ? 1.9 : 1) * (lay.tall ? 1.25 : 1), i: rr(.25, 1.2), l: rr(3, 9), a: any ? rr(0, 5) : 0, s: rnd() * 100, c: 0 }; };
    const spark = (x, y, n, pow, cold = 0) => { for (let i = 0; i < n; i++) { const e = back[(rnd() * back.length) | 0], a = rr(0, 6.28), v = rr(.2, 1) * pow; Object.assign(e, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - pow * .35, i: rr(.8, 2.2), a: 0, l: rr(.5, 1.6), c: cold }); } };
    const rubble = (x, y, n, pow) => { for (let i = 0; i < n && debris.length < 60; i++) { const a = rr(-2.9, -.25), v = rr(.3, 1) * pow; debris.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: rr(1.4, 5.5), r: rr(0, 6), w: rr(-7, 7), h: 1 }); } };
    const boom = (x, y, p) => { s.wave[0] = x; s.wave[1] = y; waveT = 0; wavePow = p; shake = Math.max(shake, p); };

    // ---- lightning
    const jag = (a, b, rough, depth) => { let P = [a, b]; for (let d = 0; d < depth; d++) { const Q = [P[0]]; for (let i = 0; i + 1 < P.length; i++) { const p = P[i], q = P[i + 1], L = hyp(q[0] - p[0], q[1] - p[1]), o = (rnd() + rnd() + rnd() - 1.5) * rough * L, nx = -(q[1] - p[1]) / (L + 1e-6), ny = (q[0] - p[0]) / (L + 1e-6); Q.push([(p[0] + q[0]) / 2 + nx * o, (p[1] + q[1]) / 2 + ny * o], q); } P = Q; } return P; };
    const lay_ = (out, P, w0, w1, i) => { const n = P.length - 1; for (let k = 0; k < n; k++) out.push(P[k][0], P[k][1], P[k + 1][0], P[k + 1][1], mix(w0, w1, k / n), mix(w0, w1, (k + 1) / n), i, 0); };
    const bolt = (out, a, b, w, i, branch = 5, rough = .34) => { const L = hyp(a[0] - b[0], a[1] - b[1]), P = jag(a, b, rough, L > 500 ? 6 : 5); lay_(out, P, w, w * .75, i); const dir = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let k = 0; k < branch; k++) { const q = P[(P.length * rr(.12, .85)) | 0], an = dir + rr(.35, .95) * (rnd() < .5 ? -1 : 1), l = L * rr(.1, .3), e = [q[0] + Math.cos(an) * l, q[1] + Math.sin(an) * l], B = jag(q, e, .4, 4); lay_(out, B, w * .42, w * .06, i * .6); if (rnd() < .5) { const m = B[B.length >> 1], a2 = an + rr(-.8, .8); lay_(out, jag(m, [m[0] + Math.cos(a2) * l * .5, m[1] + Math.sin(a2) * l * .5], .4, 3), w * .2, w * .04, i * .4); } } };

    // ---- the titan's body: which part is under a point
    const headPos = () => [headX.x, headY.x + sink.x];
    const hitTest = (x, y) => {
      const z = hz.x, px = hx.x, py = hy.x; if (hyp(x - px, y - py) < 118 * z || joints.some((_, i) => nearFinger(i, x, y))) return 'hand';
      if (segd(x, y, limbs.elbow, limbs.wrist) < 62 * z) return 'arm';
      const [cx, cy] = headPos(), u = x - cx, v = y - cy; for (const q of [0, 1]) { const m = q ? -u : u; if (g.horn[q] > 0 && [[72, -60, 34], [115, -75, 38], [160, -108, 38], [192, -150, 36], [212, -205, 30], [210, -265, 26], [190, -315, 24]].some(h => hyp(m - h[0], v - h[1]) < h[2])) return q ? 'hornL' : 'hornR'; }
      if (Math.abs(u) < 92 && v > -104 && v < 176) return 'head'; const by = y - sink.x; if (hyp(x, (by - 300) * .9) < 135) return 'heart'; const sh = 128 + Math.max(0, Math.abs(x) - 250) * .5; if (Math.abs(x) < 490 && by > sh && y < lay.top1(x) + 30) return 'body'; return x > lay.rider[0] - 90 && x < lay.rider[0] + 90 && y > lay.rider[1] - 105 * lay.rider[2] && y < lay.rider[1] ? 'rider' : 'sky';
    };
    const segd = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy + 1)); return hyp(x - a[0] - dx * t, y - a[1] - dy * t); };
    const limbs = { shoulder: [0, 0], elbow: [0, 0], wrist: [0, 0], f: F.map(() => [[0, 0], [0, 0], [0, 0], [0, 0]]) };
    const nearFinger = (i, x, y) => { const f = limbs.f[i]; return segd(x, y, f[0], f[1]) < 30 * hz.x || segd(x, y, f[1], f[2]) < 27 * hz.x || segd(x, y, f[2], f[3]) < 22 * hz.x; };
    const heatAt = (part, x, y, dt) => { const [cx, cy] = headPos(), r = 46, k = dt * 2.6, sc = dt * .5;
      if (part === 'head' || part === 'hornL' || part === 'hornR') { const u = x - cx, v = y - cy; paint.splat('skull', u, v, r, k, sc); paint.splat('face', u, v, r, k * .8, sc); paint.splat('jaw', u, v - jaw.x * 34, r, k, sc); if (part !== 'head') paint.splat('horn', part === 'hornL' ? -u : u, v, r * 1.2, k * 1.4, sc * 2); }
      if (part === 'body' || part === 'heart' || part === 'head') paint.splat('body', x, y - sink.x, r * 1.9, k, sc * 1.3);
      if (part === 'hand') { const a = -ha.x * D, u = (x - hx.x) / hz.x, v = (y - hy.x) / hz.x; paint.splat('palm', u * Math.cos(a) - v * Math.sin(a), u * Math.sin(a) + v * Math.cos(a), r, k * 1.4, sc); }
      if (part === 'hand' || part === 'arm') { const a = limbs.elbow, b = limbs.wrist, L = hyp(b[0] - a[0], b[1] - a[1]) + 1, c = (b[0] - a[0]) / L, q = (b[1] - a[1]) / L, u = x - a[0], v = y - a[1]; paint.splat('fore', (u * c + v * q) / L * 300, (-u * q + v * c) / hz.x, r, k, sc); } };

    // ---- one moment of the fight
    const setMode = m => { g.mode = m; g.mt = 0; };
    const roar = (p = 1) => { g.roar = p; g.roarT = 0; sound.roar(p); boom(headX.x, headY.x + 100, .9 * p); for (const e of back) { const dx = e.x - headX.x, dy = e.y - 100 - headY.x, d = hyp(dx, dy) + 30, k = 1400 * p * Math.exp(-d / 420); e.vx += dx / d * k; e.vy += dy / d * k; } };
    const breakHorn = q => { g.horn[q] = 0; const m = q ? -1 : 1; g.hornFall[q] = { x: headX.x, y: headY.x + sink.x, a: 0, vx: m * 34, vy: -330, w: m * -1.5, on: true }; const x = headX.x + m * 100, y = headY.x - 66; spark(x, y, 60, 900); rubble(x, y, 22, 640); g.hp -= .13; g.mute = .75; g.slow = .85; g.stun = 1.6; roar(1.15); whiteV = .9; sound.crack(1.3); tilt.v += m * 2.2; };
    const dead_ = () => g.mode === 'peace';
    const release = blast => { setMode('watch'); g.reach = 0; g.creep = blast ? -3 : -1; g.dark = 0; g.stun = blast ? 2.2 : .5; g.held = 0; if (blast) { const r = lay.rider; boom(r[0], r[1] - 60 * r[2], 1.3); spark(r[0], r[1] - 60 * r[2], 90, 1100, 1); whiteV = 1; hx.v += -900; hy.v += -1300; ha.v += 260 * Math.sign(lay.gripA); rear.v += 6; g.hp -= .05; sound.crack(1.4); sound.roar(.8); } };

    const step = real => {
      let dt = real; if (g.slow > 0) { g.slow -= real; dt *= mix(1, .30, clamp(g.slow * 4)); } g.mute = Math.max(0, (g.mute || 0) - real);
      s.t += dt; g.mt += dt; const V = s.view, [rx, ry, U] = lay.rider, on = finger.on && !g.caught && !g.mute && g.mode !== 'peace' && g.mode !== 'dying'; const F0 = [finger.x, finger.y]; finger.t += dt;
      if (finger.on) g.idle = 0; else g.idle += dt;
      target = on ? hitTest(finger.x, finger.y) : null; const fv = hyp(finger.x - finger.px, finger.y - finger.py) / Math.max(dt, .004); finger.px = finger.x; finger.py = finger.y; finger.sp += (Math.min(fv, 3000) - finger.sp) * Math.min(1, dt * 9);
      // he may close his hand round a bolt that stands still; a moving one burns him
      if (target === 'hand' || target === 'arm') { if (g.guard > .3 && finger.sp < 300 && g.face) target = g.face; } else if (target && target !== 'sky' && target !== 'rider') g.face = target; if (g.mode === 'held' && on) { release(true); target = 'hand'; }
      const awake = g.mode !== 'peace' && g.mode !== 'dying';

      // damage
      if (on && awake) {
        const hurt = { head: .040, heart: .062, body: .022, arm: .012, hand: .012, hornL: .012, hornR: .012 }[target] || 0; g.hp -= hurt * dt; g.anger = Math.min(1, g.anger + dt * (hurt ? .5 : .1)); if (hurt) { heatAt(target, finger.x, finger.y, dt); g.hits += dt; bufT -= dt; if (bufT < 0) { bufT = rr(.07, .18); spark(finger.x, finger.y, 5, 520); if (rnd() < .6) rubble(finger.x, finger.y, 2, 420); } }
        if (target === 'head') { headX.v += (headX.x - finger.x + rr(-60, 60)) * dt * 14; tilt.v += rr(-9, 9) * dt * 3 - (finger.x - headX.x) * dt * .03; }
        for (const q of [0, 1]) if (target === (q ? 'hornL' : 'hornR')) { g.horn[q] -= dt; tilt.v += (q ? 1 : -1) * dt * 1.6; if (g.horn[q] <= 0) breakHorn(q); }
        if (target === 'hand' || target === 'arm') { g.stun = 1.5; g.reach = Math.max(0, g.reach - dt * .9); g.creep = -1.2; const d = hyp(hx.x - finger.x, hy.x - finger.y) + 40; hx.v += (hx.x - finger.x) / d * dt * 2600 + rr(-60, 60); hy.v += ((hy.x - finger.y) / d * 2600 - 1500) * dt + rr(-60, 60); }
        if (g.hits > 5.5 && !g.roar) { g.hits = 0; roar(.8 + .3 * (1 - g.hp)); }
        if (g.hp <= 0) { setMode('dying'); sound.crack(1.5); g.caught = 0; }
      } else g.anger = Math.max(0, g.anger - dt * .06);
      const rage = clamp((1 - g.hp) * .75 + g.anger * .45); s.rage = rage;

      // the hand: guard, catch, creep
      g.stun = Math.max(0, g.stun - dt); let T = null, A = lay.restA, Z = lay.restZ, w = 3.1;
      if (awake && g.mode !== 'held') {
        const face = on && (target === 'head' || target === 'heart' || target === 'hornR' || target === 'hornL' || target === 'body'); g.guard = face && !g.stun ? g.guard + dt : Math.max(0, g.guard - dt * 2);
        if (g.caught) {
          g.caught += dt; T = [hx.x, hy.x]; pose = 'fist'; const c = g.caught; const cx_ = lay.tall ? 250 : lay.rest[0], cy_ = lay.tall ? 40 : lay.rest[1]; T = c < .5 ? [hx.x, hy.x - 20] : c < 1.25 ? [mix(cx_, 0, .35), cy_ + 10] : [cx_ - 40, cy_ - 110]; A = lay.tall ? 6 : 0; w = 4;
          if (c > 1.62) { const p = [hx.x, hy.x]; g.caught = 0; finger.on = finger.stay && false; g.hp = Math.min(1, g.hp + .05); g.stun = .8; roar(1.1); whiteV = .8; const out = []; bolt(out, p, [rx - 40 * U * .5, ry + 8], bw * 1.6, 1.3, 7, .2); g.thrown = { l: out, t: .28, p }; boom(rx, ry, 1.7); rubble(rx - 60, ry, 16, 520); spark(rx - 40, ry, 40, 700, 1); rear.v += 7; sound.crack(1.2); }
        } else if (g.guard > .45) { T = [finger.x + 14, finger.y + 30 * hz.x]; A = lay.tall ? 8 : -4; w = 2.9 + rage * 1.6; pose = 'open'; Z = lay.restZ * 1.08; if (hyp(hx.x - T[0], hy.x - T[1]) < 74) { g.held += dt; if (g.held > .32) { g.caught = .01; g.held = 0; g.guard = 0; sound.grab(); boom(finger.x, finger.y, .7); } } else g.held = Math.max(0, g.held - dt); }
        else if (g.stun) { pose = 'wide'; T = [lay.rest[0] + 46, lay.rest[1] - (lay.tall ? 230 : 70)]; A = lay.tall ? -30 : lay.restA + 16; w = 4.2; }
        else {
          // creeping: in lurches, a breath at a time
          g.creep += dt; if (g.creep > 0) g.reach = Math.min(1, g.reach + dt * (.048 + .02 * rage) * (1 + .9 * Math.sin(bphase)) * (finger.on ? .8 : 1));
          const r = ease(g.reach), gp = [rx + 3 * U, ry - 108 * U - 52 * lay.gripZ * (1.25 - .45 * r)]; const arc = Math.sin(r * Math.PI); T = [mix(lay.rest[0], gp[0], r) + (lay.tall ? 95 : 20) * arc, mix(lay.rest[1], gp[1], r) - (lay.tall ? 0 : 46) * arc]; A = mix(lay.restA, lay.gripA, ease(clamp(r * 1.25 - .1))); Z = mix(lay.restZ, lay.gripZ, r); pose = r > .3 || lay.hover ? 'cage' : 'loose'; if (r < .12 && !lay.hover) pose = 'open';
          T[1] += Math.sin(bphase) * 7; if (g.reach >= 1 && hyp(hx.x - T[0], hy.x - T[1]) < 40) { setMode('held'); sound.grab(true); }
        }
      } else if (g.mode === 'held') { T = [rx + 3 * U, ry - 62 * U - 40 * lay.gripZ]; A = lay.gripA; Z = lay.gripZ * 1.04; pose = 'fist'; w = 5; }
      else { const q = clamp(g.peace); T = lay.tall ? [rx + 250, ry - 120] : [rx - 330, ry - 26]; A = lay.tall ? -74 : 78; Z = lay.restZ; pose = 'dead'; w = .8; if (g.mode === 'dying') { pose = 'wide'; T = [lay.tall ? 300 : lay.rest[0] + 30, lay.tall ? 20 : lay.rest[1] - 90]; A = 4; w = 3; } }
      hx.to(T[0], w, .95, dt); hy.to(T[1], w, .95, dt); ha.to(A, w * .85, .9, dt); hz.to(Z, 2.4, 1, dt);
      const pw = pose === 'fist' ? 11 : pose === 'wide' ? 13 : g.mode === 'peace' ? 1.4 : 4.2; joints.forEach((J, i) => J.forEach((q, j) => { q.a.to(POSE[pose][i][j] + (g.mode === 'peace' ? 0 : Math.sin(s.t * 1.1 + i * .8 + j * .5) * 5), pw * (1 - j * .13), .72, dt); q.l.to(LEN[pose][j], pw, .9, dt); }));

      // breath, head, face
      bphase += dt * (g.mode === 'peace' ? .5 : 1.35 + rage * 2.4); breath = g.calmK ? Math.sin(bphase) * (1 - g.calmK) : Math.sin(bphase); s.glowPulse = .5 + .5 * breath;
      if (g.roar) { g.roarT += dt; if (g.roarT > 1.5) g.roar = 0; }
      let look = on ? F0 : g.caught || (g.thrown && 1) ? [headX.x, 60] : g.mode === 'held' ? [rx, ry - 200] : finger.hover && g.idle < 6 ? [finger.hx, finger.hy] : g.reach > .25 || Math.sin(s.t * .37) > .2 ? [rx, ry - 50 * U] : [headX.x, 260]; const lx = clamp((look[0] - headX.x) / 420, -1, 1), ly = clamp((look[1] - headY.x - 40) / 420, -1, 1);
      gx.to(lx, 7, .8, dt); gy.to(dead_() ? 2.4 : ly, dead_() ? 1.2 : 7, .8, dt); const dead = g.mode === 'peace'; headX.to(dead ? 0 : gx.x * 20, 3.4, .55, dt); headY.to((dead ? 62 : 0) - breath * 5 + gy.x * 9 - (g.roar ? 16 * Math.sin(Math.min(1, g.roarT / 1.5) * Math.PI) : 0), 3.6, .6, dt); tilt.to(dead ? .16 : -gx.x * .05, 4, .4, dt); sink.to(dead ? 46 : g.mode === 'dying' ? 10 : 0, .8, 1, dt);
      jaw.to(dead ? 0 : g.roar ? 1.15 + .06 * Math.sin(s.t * 47) : g.mode === 'dying' ? 1 : .20 + .14 * breath + rage * .22 + (target === 'head' ? .35 : 0), g.roar ? 13 : 7, .7, dt); sq.to(dead ? 0 : g.mode === 'held' ? .5 : .55 + rage * .4 + (on ? .2 : 0), 6, .8, dt); brow.to(rage + (g.roar ? .5 : 0), 5, .8, dt);

      // rider
      const danger = g.reach > .55 && awake ? 1 : 0, act = finger.on && awake; rear.to(g.mode === 'held' ? .1 : dead ? 0 : act ? .96 : danger ? .55 + .3 * Math.sin(s.t * 3.1) : .06 + .05 * Math.sin(s.t * .8), act ? 5.2 : 2.8, .55, dt); up.to(act ? 1 : 0, 9, .8, dt); { const p = [rx + 13 * U, ry - 80 * U]; let a = Math.atan2(finger.y - p[1], finger.x - p[0]); if (a > .9) a -= Math.PI * 2; aim.to(act ? clamp(a, -3.5, -.35) : -2, 12, .8, dt); }
      wind += (((g.roar ? 1.7 : 0) + Math.max(0, .9 - waveT) + rage * .35 + .22 + .2 * Math.sin(s.t * .7)) * (1 - s.calm * .75) - wind) * Math.min(1, dt * 5);
      const tp = rider.draw({ rear: clamp(rear.x, -.05, 1.1), aim: aim.x, up: clamp(up.x), t: s.t * (1 - s.calm * .55), gust: wind, head: act ? .25 : 0, hat: dead ? clamp(g.mt - 9) * clamp(13 - g.mt) : 0 }); tip = [rx + tp[0] * U, ry + tp[1] * U]; s.riderBox = rider.box(rx, ry, U); s.riderDirty = true;

      // dying, peace, waking again
      if (g.mode === 'dying') { s.all = Math.min(1.1, s.all + dt * .62); shake = Math.max(shake, .8); if (rnd() < dt * 16) { const x = rr(-420, 420), y = rr(120, 420); spark(x, y, 10, 700); rubble(x, y, 3, 420); } if (g.mt > 2.1) { setMode('peace'); g.peace = 0; whiteV = 2.4; boom(0, 200, 1.6); s.all = 1.05; sound.peace(); for (let i = 0; i < 40; i++) rubble(rr(-420, 420), rr(60, 300), 1, 300); } }
      else if (g.mode === 'peace') { g.peace = Math.min(1, g.peace + dt / 5); s.all = Math.max(0, s.all - dt * 1.1); paint.wipe(Math.exp(-dt * .8)); }
      else s.all = Math.max(0, s.all - dt);
      if (g.mode === 'peace' && finger.on && g.mt > 4) { const near = hyp(finger.x, (finger.y - sink.x - 300)) < 190; g.wake = near ? g.wake + dt : Math.max(0, g.wake - dt); if (near) paint.splat('body', finger.x, finger.y - sink.x, 60, dt * 1.3 * (1 + g.wake), 0); if (g.wake > 2.6) { g.wake = 0; g.hp = 1; g.horn = [2.1, 2.1]; g.hornFall = [null, null]; g.reach = 0; g.creep = -5; g.stun = 1; setMode('watch'); finger.on = false; roar(1.3); whiteV = .5; } } else g.wake = Math.max(0, g.wake - dt);
      s.calm += ((g.mode === 'peace' ? ease(clamp(g.peace)) : 0) - s.calm) * Math.min(1, dt * (g.mode === 'peace' ? 1.4 : 2.2)); g.calmK = s.calm;
      for (const h of g.hornFall) if (h && h.on) { h.vy += 620 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.a += h.w * dt; if (h.y > 620) { h.on = false; shake = Math.max(shake, 1); rubble(h.x + 100, lay.top1(h.x + 100), 10, 420); sound.thud(); } }

      // dark when the rider is held
      s.dark += ((g.mode === 'held' ? 1 : 0) - s.dark) * Math.min(1, dt * (g.mode === 'held' ? 1.1 : 9)); s.hole = [headX.x, headY.x + 60, lay.tall ? 620 : 520];
      s.shade = [rx, ry + 20, 240, 120, clamp((g.reach - .55) * 2) * .7 * (g.mode === 'peace' ? 0 : 1)];

      // light
      const flick = .72 + .5 * rnd(); s.L.fill(0); const lamp = (i, x, y, r, w, c = [2.2, 2.4, 4.4]) => { s.L.set([x, y, r, w], i * 4); s.Lc.set(c, i * 3); }; const big = lay.tall ? 1.05 : 1;
      if (on) { lamp(0, finger.x, finger.y, 250 * big, 1.15 * flick); lamp(1, tip[0], tip[1], 130 * big, .75 * flick); lamp(2, tip[0] + 40, V[1] + 40, 240 * big, .5 * flick); }
      if (g.caught) { const k = .5 + g.caught; lamp(0, hx.x, hy.x - 20, 230, k * flick); }
      if (g.thrown) { g.thrown.t -= dt; lamp(3, rx - 40, ry, 280, 1.6 * flick); if (g.thrown.t < 0) g.thrown = null; }
      if (g.mode === 'peace' && g.wake > 0) lamp(0, finger.x, finger.y, 200, g.wake * .35, [3, .8, .2]);
      if (g.mode === 'dying') lamp(3, rr(-200, 200), rr(-100, 300), 420, 1.3 * flick);
      const heart = (.42 + .40 * s.glowPulse + rage * .55 + (g.roar ? .5 : 0)) * (1 - s.calm); s.chest = heart; s.glow = [0, 285 + sink.x, 230, heart * 1.15 + s.all]; s.sun[0] = 10; s.sun[2] = 74 + breath * 1.5; s.sun[3] = mix(1 - rage * .22, 1.12, s.calm) * (1 - .8 * s.dark) * (1 - .30 * firing); firing += ((on || g.caught ? 1 : 0) - firing) * Math.min(1, dt * 14); s.halos = [[rx - 8, ry - 55 * U, 150 * U, 125 * U, ...(s.calm > .5 ? [.30, .17, .10] : [.60, .15, .16]).map(v => v * (1 - .6 * s.dark))]]; if (s.dark > .02) s.halos.push([hx.x, ry - 10, 330, 300, 3.0 * s.dark, .62 * s.dark, .10 * s.dark]); if (g.mode === 'held') lamp(1, hx.x, ry - 20, 90, s.dark * (.35 + .12 * Math.sin(s.t * 5)), [3.4, .25, .12]);
      s.rays = mix(.34, .62, s.calm) + .06 * breath;

      // sheet lightning somewhere far off
      nextFlash -= dt; if (nextFlash < 0 && awake) { nextFlash = rr(3.4, 8) * (1 - rage * .6); s.flash[0] = V[0] + V[2] * rr(.02, .98); s.flash[1] = V[1] + V[3] * rr(.02, .3); s.flash[2] = rr(200, 380); flashT = .55; if (rnd() < .5) { const o = []; bolt(o, [s.flash[0], V[1] - 20], [s.flash[0] + rr(-120, 120), V[1] + V[3] * rr(.28, .4)], bw * .62, .5, 3); s.farBolts = o; farT = .17; } sound.far(); }
      flashT = Math.max(0, flashT - dt); s.flash[3] = flashT > 0 ? 1.7 * (flashT / .55) * (Math.sin(flashT * 60) > -.2 ? 1 : .25) : 0; farT -= dt; if (farT < 0 && s.farBolts.length) s.farBolts = [];

      // the visitor's bolt, redrawn about twenty times a second
      reboltT -= dt; if (on || g.mode === 'dying' || g.caught || g.thrown) { if (reboltT < 0) { reboltT = rr(.035, .065); const o = s.bolts = []; if (on) { const sky = [tip[0] + rr(20, 90) * (lay.tall ? .6 : 1), V[1] - 20]; bolt(o, sky, tip, bw * 1.0, 1, 4); bolt(o, tip, F0, bw * 1.15, 1.1, 5, .3); for (let k = 0; k < 4; k++) { const a = rr(0, 6.28), l = rr(20, 74); lay_(o, jag(F0, [F0[0] + Math.cos(a) * l, F0[1] + Math.sin(a) * l], .5, 3), bw * .5, bw * .1, .8); } }
            if (g.caught) for (let k = 0; k < 5; k++) { const f = limbs.f[k], a = rr(0, 6.28), p = [hx.x + rr(-24, 24), hy.x + rr(-30, 10)]; lay_(o, jag(p, k < 3 ? f[(rnd() * 3 | 0) + 1] : [p[0] + Math.cos(a) * 95, p[1] + Math.sin(a) * 95], .5, 4), bw * .7, bw * .15, .9); if (k < 2) lay_(o, jag(p, limbs.elbow, .3, 5), bw * .5, bw * .2, .5); }
            if (g.mode === 'dying') for (let k = 0; k < 4; k++) { const x = rr(-430, 430); bolt(o, [x + rr(-200, 200), V[1] - 20], [x * .8, rr(-60, 330)], bw * rr(.7, 1.6), 1, 3); } if (g.thrown) for (const v of g.thrown.l) o.push(v); } } else if (s.bolts.length) s.bolts = [];

      // sky wheels faster the angrier he is
      const sp = (1 + rage * 2.6) * (1 - s.calm * .8); s.spin[0] += dt * .0052 * sp; s.spin[1] += dt * .0135 * sp; s.spin[2] += dt * .0021 * sp; s.spin[3] += dt * .021 * sp;
      // shock ring, white, shaking
      waveT += dt; s.wave[2] = 60 + waveT * 1500; s.wave[3] = wavePow * Math.exp(-waveT * 3.2); whiteV *= Math.exp(-dt * 5); s.white = whiteV * .8; shake *= Math.exp(-dt * 3.4); const k = shake * 13 + (on ? 1.6 : 0) + (g.roar ? 5 * Math.sin(Math.min(1, g.roarT / 1.5) * Math.PI) : 0), px = finger.on ? finger.x : finger.hover ? finger.hx : V[0] + V[2] / 2; cool += ((px - V[0] - V[2] / 2) / V[2] * 26 - cool) * Math.min(1, dt * 1.6);
      s.cam = [cool + Math.sin(s.t * 61) * k, Math.sin(s.t * 71 + 1) * k];
      moveEmbers(dt, on, rage); buildTitan(); buildArm(); if (dt) paint.coolDown(dt);
      sound.set({ on, x: (finger.x - V[0]) / V[2], rage, breath: s.glowPulse, calm: s.calm, held: g.mode === 'held' ? 1 : 0, near: g.reach, caught: g.caught ? 1 : 0, target });
    };

    // ---- embers, stones, birds
    const EB = new Float32Array(8 * 900), EF = new Float32Array(8 * 400);
    const HN = [[112, -74, 30], [184, -132, 25], [222, -214, 17.5], [208, -290, 10]], perchAt = (m, h) => { const q = Math.min(2.999, h * 3), i = q | 0, t = q - i, [a, b, w] = [0, 1, 2].map(j => mix(HN[i][j], HN[i + 1][j], t)); return [headX.x + m * (a - w * .8), headY.x + sink.x + b - w * .55 - 3]; };
    const moveEmbers = (dt, on, rage) => {
      const V = s.view, [rx, ry, U] = lay.rider, sp = (1 + rage * 1.6) * (1 - s.calm * .7); let n = 0;
      const go = (e, near) => { const dx = e.x - s.sun[0], dy = e.y - s.sun[1], r = hyp(dx, dy) + 60, sw = 34000 / (r + 260) * sp; let wx = -dy / r * sw + 26 * Math.sin(e.y * .011 + s.t * .7 + e.s), wy = dx / r * sw * .5 - 46 * sp + 22 * Math.sin(e.x * .013 - s.t * .6 + e.s); if (near) { wx = wx * .4 + 120 * sp; wy -= 30; }
        if (on) { const a = e.x - finger.x, b = e.y - finger.y, d = hyp(a, b) + 20, f = 260 * Math.exp(-d / 130); wx += a / d * f - b / d * f * .8; wy += b / d * f + a / d * f * .8; }
        const k = Math.min(1, dt * 1.7); e.vx += (wx - e.vx) * k; e.vy += (wy - e.vy) * k; e.x += e.vx * dt; e.y += e.vy * dt; e.a += dt; e.c *= Math.exp(-dt * 2.4); if (e.i > 1.2) e.i -= dt * 1.1;
        if (e.x < V[0] - 40 || e.x > V[0] + V[2] + 40 || e.y < V[1] - 40 || e.y > V[1] + V[3] + 60) { Object.assign(e, newEmber(false)); if (near) e.x = V[0] + rnd() * V[2]; }
        const v = hyp(e.vx, e.vy), tw = .65 + .35 * Math.sin(s.t * 6 + e.s * 9); let q = e.i * tw * Math.min(1, e.a * 1.5) * (1 - s.calm * .8); return [e.x, e.y, Math.atan2(e.vy, e.vx), e.z * 1.1 + v * .03, e.z, q, clamp(e.c), 0]; };
      for (const e of back) { EB.set(go(e, false), n); n += 8; }
      for (const b of birds) { b.p += dt * (9 + b.z * .4) * (b.k > .95 ? 0 : 1); b.a += dt * b.w * (1 + rage + (finger.on ? 1.2 : 0)) * (b.k > .9 ? 0 : 1); b.k += ((s.calm > .9 && b.land > .3 && !finger.on ? 1 : 0) - b.k) * Math.min(1, dt * .8); const q = b.land * 2 - 1, m = q > 0 ? 1 : -1, h = Math.abs(q), hq = m > 0 ? 0 : 1, perch = g.horn[hq] > 0 && h < .75 ? perchAt(m, h / .75) : [m * mix(300, 440, h), mix(128, 186, h) + sink.x]; const x = mix(s.sun[0] + Math.cos(b.a) * b.r, perch[0], ease(b.k)), y = mix(-60 + b.y + Math.sin(b.a) * b.r * .34, perch[1], ease(b.k)), f = Math.sin(b.p) * .7 * (1 - b.k) + 1.9 * b.k, z = b.z * (lay.tall ? 1.1 : 1); for (const m2 of [1, -1]) { EB.set([x + m2 * z * .5, y - z * .5 * f, Math.atan2(-f, m2), z * .55, z * .09 + .25, 1, 0, 1], n); n += 8; } }
      s.backEmbers = EB.subarray(0, n); n = 0;
      for (const e of front) { const o = go(e, true), hx_ = headPos(); const a = 1 - Math.exp(-(((o[0] - rx) / (62 * U)) ** 2 + ((o[1] - ry + 62 * U) / (66 * U)) ** 2)), b = 1 - .95 * Math.exp(-(((o[0] - hx_[0]) / 150) ** 2 + ((o[1] - 40) / 190) ** 2)); o[5] *= a * b; o[4] *= 1.35; EF.set(o, n); n += 8; }
      for (let i = debris.length; i--;) { const d = debris[i]; d.vy += 760 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.w * dt; d.h *= Math.exp(-dt * 1.3); if (d.y > V[1] + V[3] + 30) { debris.splice(i, 1); continue; } EF.set([d.x, d.y, d.r, d.z * .9, d.z * .5, 1, d.h, 1], n); n += 8; }
      s.embers = EF.subarray(0, n);
    };

    // ---- put the puppet together
    const RIGHT = [1, 0, 0, 1], LEFT = [-1, 0, 0, 1];
    const rot = (m, a) => { const c = Math.cos(a), q = Math.sin(a); return [m[0] * c - m[1] * q, m[0] * q + m[1] * c, m[2] * c - m[3] * q, m[2] * q + m[3] * c]; };
    const buildTitan = () => {
      const [x, y] = headPos(), a = tilt.x, L = [], c = Math.cos(a), q = Math.sin(a), P = (u, v) => [x + u * c - (v - 70) * q, y + 70 + u * q + (v - 70) * c], Z = P(0, 0), px = gx.x * 9, py = gy.x * 6, j = jaw.x * 36, live = 1 - s.calm;
      L.push({ s: 'body', m: RIGHT, at: [0, sink.x], breath, chest: s.chest, off: [.1, .2], shadow: [headX.x, headY.x + 118, 118, 104] });
      for (const k of [0, 1]) { const M = k ? LEFT : RIGHT, h = g.hornFall[k]; if (h && h.on) { const o = 130 * (k ? -1 : 1), hy_ = -190, cc = Math.cos(h.a), ss = Math.sin(h.a); L.push({ s: 'horn', m: rot(M, h.a), at: [h.x + o - (o * cc - hy_ * ss), h.y + hy_ - (o * ss + hy_ * cc)], off: [.6, .1], hot: .4 }); } L.push(g.horn[k] > 0 ? { s: 'horn', m: rot(M, a), at: Z, off: [.6, .1], hot: Math.max(0, .9 - g.horn[k] * .43) } : { s: 'stump', m: rot(M, a), at: Z, off: [.6, .1], hot: .55 * live }); }
      const J = P(px * .55, j + py * .4), Fc = P(px, py); L.push({ s: 'jaw', m: rot(RIGHT, a), at: J, off: [.3, .5] }); L.push({ s: 'skull', m: rot(RIGHT, a), at: Z, off: [.4, .7] });
      const my = 108 + j * .5 + py * .8, mh = 26 + j * .5, mp = (.16 + jaw.x * .95 + s.all * .4) * live; const mc = P(px * .8, my); L.push({ fire: 2, box: [mc[0], mc[1], 41, mh], rot: [c, q], pow: mp });
      L.push({ s: 'lowteeth', m: rot(RIGHT, a), at: J, off: [.3, .5] }, { s: 'face', m: rot(RIGHT, a), at: Fc, off: [.2, .9] });
      const o = clamp(sq.x, 0, 1.2); if (o > .02) for (const m of [1, -1]) { const e = P(px * 1.15 + m * 45, py + 3 + brow.x * 1.5), an = a - m * .38; L.push({ fire: 1, box: [e[0], e[1], m * 27, 15], rot: [Math.cos(an), Math.sin(an)], pow: (.75 + rage_() * .6) * Math.min(1, o * 2) * live, open: .55 + o * .6, gaze: [m * gx.x, gy.x] }); }
      s.titan = L;
    };
    const rage_ = () => s.rage;
    const buildArm = () => {
      const z = hz.x, al = ha.x * D, c = Math.cos(al), q = Math.sin(al), H = (u, v) => [hx.x + (u * c - v * q) * z, hy.x + (u * q + v * c) * z], S = [398, 246 + sink.x - breath * 8], Wr = H(0, 72); limbs.shoulder = S; limbs.wrist = Wr;
      let L1 = 335, L2 = 300 * (.5 + z * .5); const d = Math.min(hyp(Wr[0] - S[0], Wr[1] - S[1]), (L1 + L2) * .985), dx = Wr[0] - S[0], dy = Wr[1] - S[1], dd = hyp(dx, dy) + 1e-3; if (dd > (L1 + L2) * .985) { const k = dd / ((L1 + L2) * .985); L1 *= k; L2 *= k; } else { const k = Math.max(dd / (L1 + L2) * 1.02, .60 + .40 * dd / (L1 + L2)); L1 *= k; L2 *= k; }
      const e = Math.min(dd, L1 + L2 - 1), co = clamp((L1 * L1 + e * e - L2 * L2) / (2 * L1 * e), -1, 1), base = Math.atan2(dy, dx), ac = Math.acos(co), up_ = g.mode === 'held' || g.reach > .35, wx = lay.tall ? 1 : up_ ? .3 : 0, wy = lay.tall ? .5 : up_ ? -1 : 1, want = clamp((Math.cos(base + ac) - Math.cos(base - ac)) * wx * 3 + (Math.sin(base + ac) - Math.sin(base - ac)) * wy * 3, -1, 1), an = base + ac * (side += (want - side) * .09), E = limbs.elbow = [S[0] + Math.cos(an) * L1, S[1] + Math.sin(an) * L1];
      const bone = (n, a, b, len, k, o, hot) => { const x = (b[0] - a[0]) / len, y = (b[1] - a[1]) / len, L = hyp(x, y) + 1e-5; return { s: n, m: [x, y, -y / L * k, x / L * k], at: a, off: o, hot }; };
      const hot = (g.caught ? .25 + .25 * g.caught : 0), arm = [bone('upper', S, E, 300, .94, [.7, .2]), bone('fore', E, Wr, 300, .5 + z * .47, [.15, .6], hot)], fr = [], palm = { s: 'palm', m: [c * z, q * z, -q * z, c * z], at: [hx.x, hy.x], off: [.8, .3], hot };
      const fing = i => { let [fx, fy, a, b, cl, w] = F[i], p = H(fx, fy); const J = joints[i], len = [a, b, cl], P = [p]; let u = fx, v = fy; for (let k = 0; k < 3; k++) { const t = J[k].a.x * D, l = len[k] * J[k].l.x; u += Math.sin(t) * l; v -= Math.cos(t) * l; P.push(H(u, v)); } limbs.f[i] = P; const k = w / 17.5 * z, side = Math.sin((J[2].a.x - J[1].a.x) * D) >= 0 ? 1 : -1; const c1 = bone('claw', P[2], P[3], 100, k * side, [.5, .5], hot); return [c1, bone('bone', P[1], P[2], 100, k * .88, [i * .17, .4], hot), bone('bone', P[0], P[1], 100, k, [i * .13, .1], hot)]; };
      const B = [1, 3], Fr = [0, 2, 4]; for (const i of B) arm.push(...fing(i)); arm.push(palm); for (const i of Fr) (g.reach > .3 || g.mode === 'held' ? fr : arm).push(...fing(i)); s.arm = arm; s.front = fr;
    };

    const api = {
      s, g, finger, step, layout, get lay() { return lay; }, hitTest,
      place: (u, v) => [s.view[0] + u * s.view[2], s.view[1] + v * s.view[3]],
      press: (x, y) => { finger.on = true; finger.t = 0; finger.x = finger.px = x; finger.y = finger.py = y; finger.sp = 0; g.face = null; g.idle = 0; if (g.mode === 'peace') return; if (g.caught) { finger.on = false; return; } reboltT = 0; whiteV = Math.max(whiteV, .16); shake = Math.max(shake, .45); rear.v += 3; sound.strike(); g.first = true; },
      move: (x, y) => { finger.x = x; finger.y = y; }, hover: (x, y) => { finger.hover = true; finger.hx = x; finger.hy = y; }, lift: () => { finger.on = false; },
      // still awake? The dark fist, and the long peace, are where the piece stops drawing.
      resting: () => (g.mode === 'held' && g.mt > 5) || (g.mode === 'peace' && g.idle > 24 && g.mt > 24), kill: () => { g.hp = 0; },
    };
    return api;
  };
})();
