/* world.js - the garden table: what stands on it, how it moves, and the order it is drawn in. page.js tells it where on the screen to be. */
(() => {
  'use strict';
  const { MOULDS, Cage, lattice, LX, LY, weights, low, pour, lathe, spoon, REST, N, BY } = Body, S = Shade;
  const lin = c => [1, 3, 5].map(i => Math.pow(parseInt(c.slice(i, i + 2), 16) / 255, 2.1)), mixv = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
  // sig: how fast each colour of light is soaked up. glow: colour scattered back. fruit: what is set in it.
  const TASTES = {
    raspberry: { name: 'raspberry', page: '#c40a35', sig: [.15, 4.0, 2.5], glow: [.93, .012, .060], fruit: [.62, .012, .075], bump: 1, say: 'whole raspberries' },
    lime: { name: 'lime', page: '#0f7434', sig: [1.35, .14, 2.9], glow: [.21, .60, .030], fruit: [.60, .78, .16], bump: 0, say: 'white grapes' },
    orange: { name: 'orange', page: '#c24a00', sig: [.03, 1.05, 4.6], glow: [1.0, .33, .008], fruit: [.95, .24, .02], bump: .25, say: 'blood orange' },
    blackcurrant: { name: 'blackcurrant', page: '#571789', sig: [1.15, 3.6, .55], glow: [.34, .030, .60], fruit: [.09, .012, .13], bump: 0, say: 'blackcurrants' } };
  const SEATS = { solid: [[.10, .30, .44], [-.48, .26, .20], [.52, .28, -.06], [-.08, .66, .14], [.18, .62, -.30], [.02, 1.02, .04]], ring: [[.70, .34, .10], [-.62, .30, .34], [.18, .42, .68], [-.30, .28, -.62], [.52, .30, -.48], [-.70, .46, -.12]], boss: [[-.235, 1.03, .455], [.235, 1.03, .455], [0, .335, .56], [0, .15, .76], [.05, .22, -.4], [0, .60, -.1]] };

  window.World = (canvas, opt) => {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: true, stencil: false, powerPreference: 'low-power' });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
    // ---------- small helpers ----------
    // Compiling can take a second on some computers: everything is started at once, and page.js waits without freezing.
    const pending = [], para = gl.getExtension('KHR_parallel_shader_compile');
    const program = (vs, fs) => {
      const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); gl.attachShader(p, s); return s; }), list = {}; gl.linkProgram(p);
      pending.push({ p, done() {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(parts.map(s => gl.getShaderInfoLog(s)).join('') + gl.getProgramInfoLog(p));
        for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i), at = gl.getUniformLocation(p, a.name); list[a.name.replace('[0]', '')] = { 5126: v => gl.uniform1fv(at, v.length === undefined ? [v] : v), 35664: v => gl.uniform2fv(at, v), 35665: v => gl.uniform3fv(at, v), 35666: v => gl.uniform4fv(at, v), 5124: v => gl.uniform1i(at, v), 35678: v => gl.uniform1i(at, v), 35679: v => gl.uniform1i(at, v), 35675: v => gl.uniformMatrix3fv(at, false, v), 35676: v => gl.uniformMatrix4fv(at, false, v) }[a.type]; } } });
      return { use() { gl.useProgram(p); return this; }, set(o) { for (const k in o) if (list[k]) list[k](o[k]); return this; } };
    };
    const ready = () => new Promise((yes, no) => { const t0 = performance.now(), look = () => { try { if (para && performance.now() - t0 < 12000 && pending.some(q => !gl.getProgramParameter(q.p, para.COMPLETION_STATUS_KHR))) return setTimeout(look, 30); pending.splice(0).forEach(q => q.done()); yes(); } catch (e) { no(e); } }; look(); });
    const mesh = m => { const a = gl.createVertexArray(), v = gl.createBuffer(), i = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 24, k * 12); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); gl.bindVertexArray(null); return { n: m.idx.length, draw() { gl.bindVertexArray(a); gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0); }, free() { gl.deleteVertexArray(a); gl.deleteBuffer(v); gl.deleteBuffer(i); } }; };
    const flat = (pts, divisor) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return a; };
    const texture = (src, unit, o = {}) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); if (src) { if (src.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, src.W, src.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, src.data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); if (o.mip) gl.generateMipmap(gl.TEXTURE_2D); } gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.wrapT || o.wrap || gl.CLAMP_TO_EDGE); return t; };
    const U = { sky: 0, leaf: 1, behind: 2, thick: 3, wide: 4, type: 5, flag: 6, cage: 7, light: 8 };

    // ---------- programs, pictures, meshes ----------
    const light = program(S.FULL, S.LIGHT), back = program(S.FULL, S.BACK), jelly = program(S.VERT, S.JELLY), thick = program(S.VERT, S.THICK), solid = program(S.THING, S.SOLID), card = program(S.CARD, S.CARDF);
    const tri = flat([-1, -1, 3, -1, -1, 3]), quad = flat([-1, -1, 1, -1, -1, 1, 1, 1]);
    texture(Paint.garden(), U.sky, { mip: true, wrap: gl.MIRRORED_REPEAT, wrapT: gl.CLAMP_TO_EDGE }); texture(Paint.leaves(), U.leaf, { mip: true, wrap: gl.REPEAT });
    const moulds = {}, mould = k => moulds[k] || (moulds[k] = (() => { const m = pour(k), t = new Float32Array(48 * 4); for (let i = 0; i < 48; i++) { t[i * 4] = m.wide[i]; t[i * 4 + 1] = m.thin[i]; } const o = { ...m, ...mesh(m), prof: [.16, .53, .90, 1.27].map(y => Math.max(.02, m.radius(y))), table: t }; delete o.data; delete o.idx; return o; })()), small = {}, little = k => small[k] || (small[k] = mesh(pour(k, 60, 34)));
    const wide = texture(null, U.wide); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, 48, 1);
    const ball = mesh(lathe([[0, -1], [.38, -.92], [.71, -.71], [.92, -.38], [1, 0], [.92, .38], [.71, .71], [.38, .92], [0, 1]], 28, 20, 2));
    const M = {
      plate: mesh(lathe([[1.42, .15], [1.46, .16], [1.475, .145], [1.44, .115], [1.18, .045], [.95, .018], [0, .018]].reverse(), 84, 34, 1)),
      saucer: mesh(lathe([[0, .02], [.42, .02], [.62, .07], [.66, .085], [.665, .075], [.6, .03]], 44, 16, 1)),
      cup: mesh(lathe([[.20, .06], [.22, .09], [.34, .17], [.42, .34], [.455, .56], [.47, .60], [.45, .60], [.43, .55], [.40, .36], [.30, .20], [0, .17]], 44, 30, 1)),
      stand: mesh(lathe([[.52, .0], [.50, .05], [.24, .10], [.10, .20], [.12, .34], [.09, .48], [.16, .60], [.62, .66], [.98, .69], [1.02, .73], [.99, .74], [.90, .715], [0, .715]], 56, 44, 1)),
      jug: mesh(lathe([[.36, 0], [.40, .04], [.50, .25], [.54, .50], [.46, .82], [.34, 1.06], [.36, 1.28], [.41, 1.36], [.38, 1.35], [.31, 1.10], [0, 1.0]], 48, 40, 1)),
      bowl: mesh(lathe([[.24, 0], [.26, .05], [.44, .16], [.60, .36], [.66, .46], [.63, .46], [.56, .37], [.40, .20], [0, .15]], 48, 28, 1)),
      candle: mesh(lathe([[.045, -.2], [.045, .20], [.035, .225], [0, .22]], 18, 12)), stick: mesh(lathe([[.016, -.5], [.016, .85], [0, .86]], 8, 4)),
      berry: mesh(lathe([[0, 0], [.05, .015], [.12, .10], [.155, .19], [.14, .245], [.08, .265], [0, .255]], 26, 20, 2)), spoon: mesh(spoon()) };

    const lat = new Float32Array(LX * 2 * LY * LX * 4 * 4), latTex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + U.cage); gl.bindTexture(gl.TEXTURE_3D, latTex); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA16F, LX * 2, LY, LX * 4); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE);
    // ---------- the cast ----------
    const cage = Cage(), other = Cage(), flavour = k => ({ sig: [...TASTES[k].sig], glow: [...TASTES[k].glow], fruit: [...TASTES[k].fruit], bump: TASTES[k].bump });
    const main = { cage, mould: 'duchess', put: [0, .02, 0, 1], to: [0, .02, 0, 1], now: flavour('raspberry'), was: flavour('raspberry'), front: 9, pick: 'duchess', gone: 0, set: .45, fruit: [], grown: 1, growV: 0, melt: 0, woke: 0, energy: 1, rest: [0, 1.3, 0] };
    const second = { cage: other, on: 0, mould: 'duchess', put: [1.2, .02, 0, .8], set: .9, now: flavour('raspberry'), grown: 1, energy: 0 };
    const sons = [{ x: -1.75, z: -2.55, y: .02, s: .74, mould: 'ring', taste: 'orange', plate: 1 }, { x: 1.72, z: -2.75, y: .735, s: .66, mould: 'tower', taste: 'lime', stand: 1 }, { x: .42, z: -3.7, y: .02, s: .70, mould: 'pudding', taste: 'blackcurrant', plate: 1 }].map(s => ({ ...s, l: [0, 0, 0], v: [0, 0, 0], jolt: 0 }));
    const V = { sun: [-.50, .66, -.56], sunCol: [1.36, 1.17, .90], amb: [.30, .37, .48], dusk: 0, grey: 0, dapple: .62, drive: 0, lid: 1, speed: 0, time: 0, sway: 0, breeze: 1, eyeY: 2.0, eyeZ: 6.4, orbit: 0, cx: 200, cy: 500, s: 900, w: 1, h: 1, dpr: 1, wide: 0, bunting: 1, gaze: [0, 0, 1], sonsOut: 1, props: 1 };
    const dent = { p: [0, 0, 0], d: [0, 0, -1], x: 0, v: 0, to: 0 }, bites = []; let hold = null, shake = [0, 0, 0], candles = [], flag = null, dipper = null, rain = null, ants = [], panic = 0, copper = null;
    const tip = weights(0, 1.3, 0), G = 26, sag = s => G * (1 + 1.7 * (1 - s) ** 5), stiff = s => 900 * Math.pow(11, s);
    const seats = () => { const m = mould(main.mould), l = m.hole ? SEATS.ring : m.face ? SEATS.boss : SEATS.solid; main.fruit = l.map((p, i) => ({ at: p, w: weights(...p), r: m.face ? (i < 2 ? .118 : .13) : i === 5 && !m.hole ? .12 : .155 })); };
    const relax = (c, set) => { for (let i = 0; i < 1500; i++) c.step(1 / 720, stiff(set), 22, 0, -sag(set), 0, null); c.v.fill(0); };
    const fill = k => { main.mould = k; const m = mould(k); gl.activeTexture(gl.TEXTURE0 + U.wide); gl.bindTexture(gl.TEXTURE_2D, wide); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 48, 1, gl.RGBA, gl.FLOAT, m.table); bites.length = 0; seats(); };
    fill('duchess'); relax(cage, .45); other.p.set(cage.p); main.rest = cage.where(tip);

    // ---------- camera ----------
    let cam = null, basis = null, eye = [0, 2, 6], bx, by, bz;
    function look() {
      const a = V.orbit, at = [0, .60, 0], sub = (p, q) => p.map((v, i) => v - q[i]), norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
      eye = [Math.sin(a) * V.eyeZ, V.eyeY, Math.cos(a) * V.eyeZ]; bz = norm(sub(eye, at)); bx = norm(cross([0, 1, 0], bz)); by = cross(bz, bx); basis = [...bx, ...by, ...bz];
      const m = [bx[0], by[0], bz[0], 0, bx[1], by[1], bz[1], 0, bx[2], by[2], bz[2], 0, -dot(bx, eye), -dot(by, eye), -dot(bz, eye), 1], n = .6, f = 60, W = V.w, H = V.h, P = [2 * V.s / W, 0, 0, 0, 0, 2 * V.s / H, 0, 0, 1 - 2 * V.cx / W, 2 * V.cy / H - 1, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0], o = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += P[k * 4 + r] * m[c * 4 + k]; cam = o;
    }
    // the same view, fitted into a little window of its own (for the small jellies on the form): cx, cy, s inside a w x h box
    function peep(cx, cy, s, w, h) { const keep = [V.cx, V.cy, V.s, V.w, V.h, V.orbit, V.eyeY, cam, basis, eye, bx, by, bz]; Object.assign(V, { cx, cy, s, w, h, orbit: 0, eyeY: 2.5 }); look(); const o = { uCam: cam, uEye: eye, uBasis: basis }; [V.cx, V.cy, V.s, V.w, V.h, V.orbit, V.eyeY, cam, basis, eye, bx, by, bz] = keep; return o; }
    const project = p => { const q = [0, 1, 3].map(r => cam[r] * p[0] + cam[4 + r] * p[1] + cam[8 + r] * p[2] + cam[12 + r]); return [(q[0] / q[2] * .5 + .5) * V.w, (.5 - q[1] / q[2] * .5) * V.h, q[2]]; };
    const ray = (x, y) => { const u = (x - V.cx) / V.s, v = (V.cy - y) / V.s, d = [0, 1, 2].map(i => bx[i] * u + by[i] * v - bz[i]), l = Math.hypot(...d); return d.map(k => k / l); };
    const common = (k, w, h) => ({ uEye: eye, uSun: V.sunN, uSunCol: V.sunCol, uAmb: V.amb, uBasis: basis, uLens: [V.cx * k, h - V.cy * k, V.s * k, k], uCam: cam, uDusk: V.dusk, uGrey: V.grey, uTime: V.time, uSway: Math.sin(V.sway) * .012 + V.sway * .0012, uDrive: V.drive, uSpeed: V.speed, uDapple: V.dapple * (1 - V.dusk) * (1 - V.grey), uSky: U.sky, uLeaf: U.leaf, uBehind: U.behind, uThick: U.thick, uWide: U.wide, uLattice: U.cage, uLight: U.light, uPlot: plot, uRes: [w, h] });

    // ---------- drawing ----------
    const tex = [null, null], box = { bw: 0, bh: 0, tw: 0, th: 0 }; let fbB = null, fbT = null, fbL = null, dep = null;
    function resize(w, h, d) {
      V.w = w; V.h = h; V.dpr = d; for (const t of tex) if (t) gl.deleteTexture(t); for (const f of [fbB, fbT]) if (f) gl.deleteFramebuffer(f); if (dep) dep.forEach(r => gl.deleteRenderbuffer(r)); dep = [];
      box.bw = Math.max(8, Math.round(canvas.width * .36)); box.bh = Math.max(8, Math.round(canvas.height * .36)); box.tw = Math.max(8, Math.round(canvas.width * .5)); box.th = Math.max(8, Math.round(canvas.height * .5));
      const make = (unit, W, H, f, mip) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? 4 : 1, f, W, H); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); const fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); dep.push(rb); return [t, fb]; };
      [tex[0], fbB] = make(U.behind, box.bw, box.bh, gl.RGBA8, true); [tex[1], fbT] = make(U.thick, box.tw, box.th, gl.RGBA16F, false); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    // the light on the table, worked out once a frame in a small map instead of for every point of the picture
    const MAP = [320, 256]; let plot = [-5, -4.7, .1, .11]; { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + U.light); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, ...MAP); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); fbL = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbL); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    const place = (x, y, z, s, ry = 0, rz = 0) => { const c = Math.cos(ry), n = Math.sin(ry), a = Math.cos(rz), b = Math.sin(rz); return [c * a * s, b * s, -n * a * s, 0, -c * b * s, a * s, n * b * s, 0, n * s, 0, c * s, 0, x, y, z, 1]; };
    function lights() { // everything the table needs to know about who is standing in the sun
      const top = cage.where(tip), lean = [top[0] - main.rest[0], top[2] - main.rest[2]], J = [], sg = [], gw = [], ln = []; const full = bites.length ? 1 - bites.length / 11 : 1;
      const add = (x, z, s, a, sig, glow, l) => { J.push(x, z, s, a); sg.push(...sig); gw.push(...glow); ln.push(...l); };
      add(main.put[0], main.put[2], main.put[3], clamp(main.grown, 0, 1) * full, main.now.sig, main.now.glow, lean);
      if (second.on > .01) { const t = other.where(tip); add(second.put[0], second.put[2], second.put[3], second.on, second.now.sig, second.now.glow, [t[0] - main.rest[0], t[2] - main.rest[2]]); }
      if (V.sonsOut > .01) for (const s of sons) if (J.length < 16) add(s.x, s.z, s.s, V.sonsOut, TASTES[s.taste].sig, TASTES[s.taste].glow, [s.l[0], s.l[2]]); while (J.length < 16) add(9, 9, 1, 0, [1, 1, 1], [0, 0, 0], [0, 0]);
      const m = mould(main.mould), T = []; T.push(main.put[0], main.put[2], 1.40, .15); if (V.props) for (const p of props()) if (p.shade && T.length < 24) T.push(p.x, p.z, p.shade, p.tall); while (T.length < 24) T.push(0, 0, 0, 0);
      return { uJ: J, uJsig: sg, uJglow: gw, uLean: ln, uProf: m.prof.map(v => v * (1 + main.melt * .3)), uLobes: m.lobes, uThing: T };
    }
    let propList = null; function props() { if (propList && propList.wide === V.wide) return propList; const k = V.wide, china = [.93, .94, .93];
      const l = [ { m: 'stand', x: sons[1].x, y: 0, z: sons[1].z, s: 1, kind: 0, tint: china, band: [.735, .10, .012, 0], shade: .55, tall: .7 }, { m: 'saucer', x: sons[0].x, y: 0, z: sons[0].z, s: 1.55, kind: 0, tint: china, band: [.60, 5, .012, 1], shade: 0 }, { m: 'saucer', x: sons[2].x, y: 0, z: sons[2].z, s: 1.5, kind: 0, tint: china, band: [.60, 5, .012, 1] } ];
      l.push({ m: 'berry', x: k ? -1.42 : -1.07, y: .02, z: k ? 1.02 : 1.16, s: 1, rz: 1.9, ry: .7, kind: 4, tint: [.72, .022, .02], shade: .15, tall: .2 }, { m: 'berry', x: k ? -1.12 : -.80, y: .02, z: 1.42, s: .9, rz: 1.7, ry: 2.6, kind: 4, tint: [.70, .02, .02], shade: .14, tall: .2 }, { m: 'berry', x: k ? 1.55 : 1.12, y: .02, z: k ? .98 : 1.20, s: .95, rz: 1.8, ry: 4.1, kind: 4, tint: [.74, .03, .02], shade: .14, tall: .2 });
      if (k) l.push({ m: 'saucer', x: -2.95, y: 0, z: .1, s: 1.12, kind: 0, tint: china, band: [.60, 5, .012, 1], shade: .74, tall: .1 }, { m: 'cup', x: -2.95, y: .03, z: .1, s: 1.05, kind: 0, tint: china, band: [.55, .48, .010, 0], shade: .44, tall: .6 }, { m: 'jug', x: 3.25, y: 0, z: -.9, s: 1.15, kind: 0, tint: [.42, .70, .86], band: [1.22, .12, .016, 0], shade: .5, tall: 1.5 }, { m: 'bowl', x: -3.4, y: 0, z: -2.2, s: 1.1, kind: 0, tint: [.96, .80, .34], band: [.42, .05, .012, 0] });
      l.wide = k; return propList = l; }
    function drawThings(base, L) { gl.enable(gl.DEPTH_TEST); solid.use().set(base); const put = p => { solid.set({ uM: place(p.x, p.y, p.z, p.s, p.ry || 0, p.rz || 0), uKind: p.kind, uTint: p.tint, uBand: p.band || [0, 0, 0, 0], uFade: 1, uStain: p.stain || 0, uTintB: p.drip || [1, 1, 1] }); M[p.m].draw(); };
      put({ m: 'plate', x: main.put[0], y: 0, z: main.put[2], s: main.put[3], kind: 0, tint: [.94, .95, .94], band: [1.30, 1.36, .014, 1], stain: main.gone && bites.length ? 1 : main.licked || 0, drip: main.now.sig.map(v => Math.exp(-v * .8)) }); if (second.on > .01) put({ m: 'plate', x: second.put[0], y: 0, z: second.put[2], s: second.put[3] * second.on, kind: 0, tint: [.94, .95, .94], band: [1.30, 1.36, .014, 1] });
      if (V.props) for (const p of props()) put(p); }
    // flat pictures standing in the world; sort says which kind
    const at = new Float32Array(192), how = new Float32Array(192), PAL = [lin('#e2264a'), lin('#ffb400'), lin('#1d9a52'), lin('#fff6e6'), lin('#6b2aa0')]; let palette = PAL;
    function cards(base, sort, list, add) { if (!list.length) return; card.use().set(base).set({ uSort: sort, uX: bx, uY: by, uPal: palette.flat() }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(quad); for (let i = 0; i < list.length; i += 48) { const n = Math.min(48, list.length - i); for (let j = 0; j < n; j++) { at.set(list[i + j][0], j * 4); how.set(list[i + j][1], j * 4); } card.set({ uAt: at, uHow: how }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } gl.depthMask(true); gl.disable(gl.BLEND); }
    const LINES = [[-6.4, 2.75, -7.6, 6.6, 2.95, -7.6, .9, 20]];
    function bunting() { const o = []; for (const [i, l] of LINES.entries()) for (let k = 0; k < l[7]; k++) { const t = (k + .5) / l[7], y = l[1] + (l[4] - l[1]) * t - l[6] * 4 * t * (1 - t) - V.dusk * .85, sw = Math.sin(V.sway * 2.1 + k * .55 + i * 2) * .20 * V.breeze; o.push([[l[0] + (l[3] - l[0]) * t, y + Math.sin(V.sway * 1.3 + t * 5) * .03 * V.breeze, l[2], i ? .235 : .27], [(k + i * 2) % 5, 1, sw + (t - .5) * .22, V.sway * 2.6 + k * .9]]); } return o; }
    function lampsList() { const o = []; if (V.dusk < .02) return o; const k = V.keep, behind = p => { if (!k) return false; const q = project(p); return q[0] > k[0] && q[0] < k[2] && q[1] > k[1] && q[1] < k[3]; }; for (let i = 0; i < 46; i++) { const a = i % 3, t = (i / 45 + a * .013) % 1; o.push([[-8 + 16 * t, [4.0, 5.2, 3.3][a] - [4.4, 3.4, 2.2][a] * t * (1 - t) + Math.sin(V.sway * 1.1 + t * 6 + a) * .03, [-7.4, -9.5, -13][a], [.17, .24, .20][a]], [0, clamp(V.dusk * 1.7 - ((i * 7) % 23) / 30, 0, 1) * [1, .8, .55][a], 0, 0]]); } return o.filter(l => !behind(l[0])); }

    function drawJelly(base, j, extra) {
      const face = mould(j.mould).face; jelly.set({ uPut: j.put, uSig: j.now.sig, uGlow: j.now.glow, uFruitCol: j.now.fruit, uFace: face ? Math.max(.12, V.lid) : 0, uGaze: V.gaze, uPlain: [0, 0, 0, 0], uSigB: (j.was || j.now).sig, uGlowB: (j.was || j.now).glow, uFruitB: (j.was || j.now).fruit, uFront: j.front === undefined ? 9 : j.front, uBump: j.now.bump, uNight: V.dusk, uInner: 0, ...extra });
    }
    const squash = (c, g) => { if (g === 1) return c; const o = new Float32Array(c), s = Math.max(.02, g), w = 1 / Math.sqrt(Math.max(.25, s)); for (let i = 0; i < N; i++) { o[i * 3] *= w; o[i * 3 + 1] *= s; o[i * 3 + 2] *= w; } return o; };
    const melted = c => { if (main.melt < .002) return c; const o = new Float32Array(c), k = main.melt; for (let i = 0; i < N; i++) { const y = o[i * 3 + 1], h = 1 - .72 * k, sp = 1 + k * (.42 - .2 * y); o[i * 3] *= sp; o[i * 3 + 1] = y * h; o[i * 3 + 2] *= sp; } return o; };
    function draw(ui) {
      const n = Math.hypot(...V.sun); V.sunN = V.sun.map(v => v / n); look(); const L = lights(), W = canvas.width, H = canvas.height, K = W / V.w, main_ = melted(squash(cage.p, main.grown)), biteU = { uBites: bites.length, uBite: [...bites.flat(), ...new Array(36 - bites.length * 4).fill(0)] };
      if (ui && ui.hides && ui.hides()) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); ui.top(common(K, W, H), K); gl.bindVertexArray(null); return; }
      const m = mould(main.mould), showMain = main.grown > .03 && bites.length < 9; lattice(main_, lat, 0, 2); if (second.on > .01) lattice(squash(other.p, second.on), lat, 1, 2); gl.activeTexture(gl.TEXTURE0 + U.cage); gl.bindTexture(gl.TEXTURE_3D, latTex); gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, 0, LX * 2, LY, LX * 4, gl.RGBA, gl.FLOAT, lat);
      // 1. how thick each jelly is: the far skin, seen from behind
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbT); gl.viewport(0, 0, box.tw, box.th); gl.clearColor(0, 1, 0, 40); gl.clearDepth(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.GREATER); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.disable(gl.BLEND);
      const bent = l => ({ uBend: [...l, 1], uDent: [0, 9, 0, 0], uPush: dent.d, uBall: [0, 0, 0, 0] }), shape = (r, d) => ({ uSlot: r, uBend: [0, 0, 0, 0], uDent: d ? [...dent.p, dent.x] : [0, 9, 0, 0], uPush: dent.d, uBall: [0, 0, 0, 0] });
      thick.use().set({ uCam: cam, uEye: eye, uLattice: U.cage }); if (showMain) { thick.set(shape(0, 1)).set({ uPut: main.put }); m.draw(); } if (second.on > .01) { thick.set(shape(1)).set({ uPut: second.put }); mould(second.mould).draw(); }
      gl.disable(gl.CULL_FACE); gl.clearDepth(1); gl.depthFunc(gl.LEQUAL);
      { const side = z => (eye[2] - z) / V.s, l = Math.max(-9, -V.cx * side(-4.6) - .5), r = Math.min(9, (V.w - V.cx) * side(-4.6) + .5); plot = [l, -4.7, 1 / (r - l), 1 / 8.6]; gl.bindFramebuffer(gl.FRAMEBUFFER, fbL); gl.viewport(0, 0, ...MAP); gl.disable(gl.DEPTH_TEST); light.use().set(common(1, ...MAP)).set({ ...L, uLight: U.sky }); gl.bindVertexArray(tri); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      // 2. the world without the jellies, small: what the jellies will bend
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbB); gl.viewport(0, 0, box.bw, box.bh); gl.clear(gl.DEPTH_BUFFER_BIT); const kb = box.bw / V.w, small_ = { ...common(kb, box.bw, box.bh), uBehind: U.sky };
      const scene = b => { gl.disable(gl.DEPTH_TEST); back.use().set(b); gl.bindVertexArray(tri); gl.drawArrays(gl.TRIANGLES, 0, 3); if (V.bunting) cards(b, 0, bunting()); cards(b, 1, lampsList(), true); if (ants.length) cards(b, 2, ants.map(a => a.card)); drawThings(b, L); };
      scene(small_); if (ui && ui.behind) ui.behind(small_, kb); gl.activeTexture(gl.TEXTURE0 + U.behind); gl.bindTexture(gl.TEXTURE_2D, tex[0]); gl.generateMipmap(gl.TEXTURE_2D);
      // 3. the picture itself
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.invalidateFramebuffer && 0; gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); const base = common(K, W, H), clip = ui && ui.clip && ui.clip(); if (clip) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.max(0, Math.floor(H - clip[1] * K)), W, Math.max(0, Math.ceil((clip[1] - clip[0]) * K))); } scene(base); if (ui && ui.under) ui.under(base, K);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); jelly.use().set(base).set({ uMap: [1, 1, 0, 0], uBowl: -1, uBites: 0, uFruits: 0, uFlute: [m.lobes, m.deep, m.soft, m.twist], uSquare: m.square });
      if (V.sonsOut > .01) for (const [i, s] of sons.entries()) { const t = TASTES[s.taste]; drawJelly(base, { mould: s.mould, put: [s.x, s.y, s.z, s.s * V.sonsOut], now: t }, { ...bent(s.l), uFlat: 1.5 * s.s }); little(s.mould).draw(); }
      if (second.on > .01) { drawJelly(base, second, { ...shape(1), uFlat: 0 }); mould(second.mould).draw(); }
      if (showMain) { const left = main.fruit.filter((b, i) => m.face ? i > 1 || !bites.length : !bites.some(e => Math.hypot(b.at[0] - e[0], b.at[1] - e[1], b.at[2] - e[2]) < e[3] + .06)), fr = left.flatMap(b => { const q = cage.where(b.w), k = b.r * (1 - main.melt * .3); return [q[0] * (1 + main.melt * .3) * main.put[3] + main.put[0], Math.max(q[1] * Math.max(.05, main.grown) * (1 - main.melt * .7), k * .8) * main.put[3] + main.put[1], q[2] * (1 + main.melt * .3) * main.put[3] + main.put[2], main.grown < .5 ? .001 : k * main.put[3]]; });
        drawJelly(base, main, { ...shape(0, 1), ...biteU, uFlat: 0, uFruits: left.length, ...(fr.length ? { uFruit: fr } : {}) }); m.draw(); gl.cullFace(gl.FRONT); for (let i = 0; i < bites.length; i++) { jelly.set({ uBowl: i, uBall: bites[i] }); ball.draw(); } jelly.set({ uBowl: -1, uBall: [0, 0, 0, 0], uBites: 0, uFruits: 0 }); gl.cullFace(gl.BACK); }
      gl.disable(gl.CULL_FACE); if (ui && ui.over) ui.over(base, K, { solid, M, place, jelly, cards, shape, bent, drawJelly }); gl.disable(gl.DEPTH_TEST); if (clip) gl.disable(gl.SCISSOR_TEST); if (ui && ui.top) ui.top(base, K); gl.bindVertexArray(null);
    }

    // ---------- time ----------
    const settle = () => { main.woke = performance.now(); };
    function nudge(x, y, z, sonsToo = 1) { if (opt.calm) return; for (const c of second.on > .5 ? [cage, other] : [cage]) for (let a = 0; a < N; a++) { const k = REST[a * 3 + 1] / BY; c.v[a * 3] += x * k; c.v[a * 3 + 1] += y * k; c.v[a * 3 + 2] += z * k; } if (sonsToo) for (const s of sons) { s.v[0] += x * .5 * sonsToo; s.v[1] += y * .22 * sonsToo; s.v[2] += z * .5 * sonsToo; } settle(); }
    function step(dt) {
      const n = Math.max(1, Math.round(dt * 720)), h = dt / n, now = performance.now(); if (hold) settle(); const quiet = 1 + Math.max(0, (now - main.woke) / 1000 - 3.2) * .9, damp = s => (1.3 + 3.2 * s) * quiet;
      for (let i = 0; i < n; i++) { main.energy = cage.step(h, stiff(main.set), damp(main.set), shake[0], -sag(main.set) + shake[1], shake[2], hold); if (second.on > .5) second.energy = other.step(h, stiff(second.set), damp(second.set), shake[0], -sag(second.set) + shake[1], shake[2], null);
        dent.v += ((dent.to - dent.x) * 520 - dent.v * 15) * h; dent.x += dent.v * h; main.growV += ((main.gone ? 0 : 1) - main.grown) * 210 * h - main.growV * 8.5 * h; main.grown += main.growV * h; }
      let sw = 0; for (const s of sons) { for (let i = 0; i < 3; i++) { const k = i === 1 ? 900 : 330; s.v[i] += (-s.l[i] * k + (i === 1 ? shake[1] * .25 : shake[i] * .5)) * dt; s.v[i] *= Math.exp(-dt * 2.6 * quiet); s.l[i] = clamp(s.l[i] + s.v[i] * dt, -.5, .5); sw += Math.abs(s.v[i]) + Math.abs(s.l[i]) * 4; } }
      shake = shake.map(s => s * Math.exp(-dt * 7)); if (Math.hypot(...shake) < .02) shake = [0, 0, 0];
      return !!hold || main.energy > .00008 || (second.on > .5 && second.energy > .00008) || sw > .03 || Math.abs(dent.x - dent.to) + Math.abs(dent.v) > .004 || Math.abs(main.grown - (main.gone ? 0 : 1)) + Math.abs(main.growV) > .003;
    }

    // ---------- fingers ----------
    function find(x, y) { // march from the eye to the first bit of jelly
      const d = ray(x, y), m = mould(main.mould); if (main.grown < .5 || bites.length >= 9) return null;
      for (let t = 2.5; t < 14; t += .035) { const q = eye.map((e, i) => (e + d[i] * t - main.put[i]) / main.put[3]); if (q[1] < 0) return null; if (m.inside(...q) && !bites.some(b => Math.hypot(q[0] - b[0], q[1] - b[1], q[2] - b[2]) < b[3])) return { q, d, t }; } return null; }
    function findSon(x, y) { const d = ray(x, y); let best = null; for (const s of sons) { const c = [s.x, s.y + .5 * s.s, s.z], e = eye.map((v, i) => v - c[i]), B = e[0] * d[0] + e[1] * d[1] + e[2] * d[2], D = B * B - (e[0] ** 2 + e[1] ** 2 + e[2] ** 2) + (s.s * .95) ** 2; if (D > 0 && (!best || -B < best.t)) best = { s, t: -B }; } return V.sonsOut > .5 ? best : null; }
    function press(x, y) {
      const g = find(x, y); if (!g || opt.calm) return null; const w = weights(...g.q); let n = 0; for (let a = 0; a < N; a++) if (!low(a)) n += w[a] * w[a]; const from = cage.where(w), k = stiff(main.set);
      hold = { w, n: 1 / Math.max(n, .02) * .055, k: 9 * k, max: 2.6 * k, from, to: from.map((v, i) => v + g.d[i] * .30), t: g.t, start: [x, y], d: g.d, moved: 0 }; dent.p = g.q; dent.d = g.d.map((v, i) => i === 1 ? v * .6 : v); dent.to = .30; dent.v = 5; settle(); return g; }
    function pull(x, y) { if (!hold) return; const a = ray(x, y), b = ray(...hold.start); hold.moved = Math.hypot(x - hold.start[0], y - hold.start[1]); const k = Math.min(1, hold.moved / 26); hold.to = hold.from.map((v, i) => v + (a[i] - b[i]) * hold.t * 1.05 / main.put[3] + hold.d[i] * .30 * (1 - k)); const reach = hold.to.map((v, i) => v - hold.from[i]), l = Math.hypot(...reach), m = .85; if (l > m) hold.to = hold.from.map((v, i) => v + reach[i] / l * m); hold.to[1] = Math.max(.05, hold.to[1]); dent.to = .30 * (1 - k); }
    const letGo = () => { if (hold) { hold = null; dent.to = 0; settle(); } };

    return { gl, V, peep, ready, main, second, sons, dent, bites, U, S, TASTES, MOULDS, program, mesh, texture, flat, quad, tri, M, mould, little, resize, draw, step, nudge, press, pull, letGo, find, findSon, project, ray, fill, relax, flavour, cards, place, cage, other, tip, weights, lin,
      get eye() { return eye; }, get hold() { return hold; }, set ants(a) { ants = a; }, get ants() { return ants; }, set palette(p) { palette = p; }, get palette() { return palette; }, PAL, shake(x, y, z) { shake = [clamp(shake[0] + x, -120, 120), clamp(shake[1] + y, -120, 120), clamp(shake[2] + z, -120, 120)]; settle(); }, settle };
  };
  window.TASTES = TASTES;
})();
