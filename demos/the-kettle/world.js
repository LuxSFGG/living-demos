/* world.js - the rock, the tower and the sea: what they are made of and the order they are drawn in. page.js says where to stand and what the weather is. */
(() => {
  'use strict';
  const S = Shade, NA = 44, NB = 44, G = 9.81, TAU = Math.PI * 2, LA = 236, LB = 43;
  const rng = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

  // ---------- one repeating square of noise: r, g cloudy; b foam lace; a rain ----------
  function noise(n) {
    const out = new Uint8Array(n * n * 4), R = rng(7), lat = (m, seed) => { const r = rng(seed), a = new Float32Array(m * m); for (let i = 0; i < m * m; i++) a[i] = r(); return a; };
    const layer = (dst, start, oct, seed, gain) => { let amp = 1, tot = 0; for (let o = 0, m = start; o < oct; o++, m *= 2, amp *= gain) { const L = lat(m, seed + o); tot += amp; for (let y = 0; y < n; y++) { const fy = y / n * m, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % m; for (let x = 0; x < n; x++) { const fx = x / n * m, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % m; dst[y * n + x] += amp * mix(mix(L[y0 * m + x0], L[y0 * m + x1], sx), mix(L[y1 * m + x0], L[y1 * m + x1], sx), sy); } } } for (let i = 0; i < n * n; i++) dst[i] /= tot; };
    const norm = a => { let lo = 9, hi = -9; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) / (hi - lo); };
    const a = new Float32Array(n * n), b = new Float32Array(n * n), c = new Float32Array(n * n); layer(a, 4, 6, 11, .52); layer(b, 8, 5, 41, .55); norm(a); norm(b);
    // foam: the thin walls between bubbles, at two sizes, pushed about by the cloudy noise
    for (const [m, w, sd] of [[13, .62, 3], [31, .38, 5]]) { const r = rng(sd), px = new Float32Array(m * m * 2); for (let i = 0; i < px.length; i++) px[i] = r(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, fx = (x / n + (a[i] - .5) * .10) * m, fy = (y / n + (b[i] - .5) * .10) * m, cx = Math.floor(fx), cy = Math.floor(fy); let d1 = 9, d2 = 9; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const k = ((cy + v + m) % m * m + (cx + u + m) % m) * 2, dx = cx + u + px[k] - fx, dy = cy + v + px[k + 1] - fy, d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } c[i] += w * (1 - clamp((d2 - d1) * 2.4, 0, 1)); } }
    norm(c); for (let i = 0; i < n * n; i++) { out[i * 4] = a[i] * 255; out[i * 4 + 1] = b[i] * 255; out[i * 4 + 2] = c[i] * 255; out[i * 4 + 3] = R() * 255; } return out;
  }
  // four puffs of spray: torn cloud and flung drops
  function puffs(n, nz, nn) {
    const o = new Uint8Array(n * n * 4), h = n / 2, r = rng(91), N = (x, y, c) => nz[(((y | 0) & (nn - 1)) * nn + ((x | 0) & (nn - 1))) * 4 + c] / 255;
    for (let k = 0; k < 4; k++) for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) { const u = x / h * 2 - 1, v = y / h * 2 - 1, ox = k * 57, d = Math.hypot(u, v) + (N(x * .7 + ox, y * .7, 0) - .5) * .9 + (N(x * 1.6, y * 1.6 + ox, 1) - .5) * .5; let a = sm(.86, .1, d) * sm(1, .8, Math.hypot(u, v)); a *= .35 + .9 * N(x * 1.9 + ox, y * 1.9, 1) * N(x * .9, y * .9 + ox, 0) * 2; const i = ((y + (k >> 1) * h) * n + x + (k & 1) * h) * 4; o[i] = clamp(a, 0, 1) * 215; }
    for (let k = 0; k < 4; k++) for (let j = 0; j < 260; j++) { const an = r() * TAU, d = Math.sqrt(r()) * .86, s = .4 + 1.3 * r() * r(), cx = (d * Math.cos(an) * .5 + .5) * h, cy = (d * Math.sin(an) * .5 + .5) * h; for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) { const px = cx + x | 0, py = cy + y | 0; if (px < 1 || py < 1 || px >= h - 1 || py >= h - 1) continue; const i = ((py + (k >> 1) * h) * n + px + (k & 1) * h) * 4, a = clamp(s + .5 - Math.hypot(px - cx, py - cy), 0, 1) * (1 - d) * 1.3; o[i] = Math.min(255, o[i] + a * 190); } }
    for (let i = 0; i < n * n; i++) { o[i * 4 + 1] = o[i * 4 + 2] = o[i * 4]; o[i * 4 + 3] = 255; } return o;
  }

  // ---------- the rock ----------
  const ridge = (() => { const r = rng(23), g = new Float32Array(64 * 64); for (let i = 0; i < g.length; i++) g[i] = r(); return (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (i, j) => g[((Y + j) & 63) * 64 + ((X + i) & 63)]; return mix(mix(q(0, 0), q(1, 0), a), mix(q(0, 1), q(1, 1), a), b); }; })();
  function rockAt(x, z) {
    const r = Math.hypot(x, z), t = Math.atan2(x, -z), edge = 17.5 + 5 * (ridge(Math.cos(t) * 2 + 9, Math.sin(t) * 2 + 5) - .3) + 4 * Math.max(0, Math.cos(t - 2.5)) + 2.4 * (ridge(Math.cos(t) * 7 + 30, Math.sin(t) * 7 + 9) - .5);
    // tilted layers of stone: high on the weather side, sliding into the water on the other
    let h = 4.6 - Math.pow(Math.max(0, r - 8.6) / (edge - 8.6), 1.55) * 6.4; const n = 1 - Math.abs(ridge(x * .16 + 11, z * .16 + 4) * 2 - 1), n2 = 1 - Math.abs(ridge(x * .39 + 3 + z * .1, z * .39 + 14) * 2 - 1), k = sm(8, 12, r);
    h += k * ((n - .55) * 4.6 + (n2 - .5) * 1.7); const st = 1.35, q = h + x * .12, f = q / st - Math.floor(q / st); h = mix(h, (Math.floor(q / st) + sm(.55, 1, f)) * st - x * .12, .62 * k);
    for (const [a, b, s, p] of [[33, 11, 5, 3.4], [-27, 17, 4, 2.2], [-34, 8, 2.6, 1.8], [25, 25, 3.2, 1.6]]) { const d = Math.hypot(x - a, z - b) / s; h = Math.max(h, p * 1.6 - d * d * p * 1.1 + (n2 - .5) * 2.2 - 1.2); }
    return Math.max(-12, r < 8.6 ? 4.6 : h);
  }

  window.World = (canvas, opt) => {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
    gl.getExtension('OES_texture_float_linear');
    const pending = [], para = gl.getExtension('KHR_parallel_shader_compile'), U = {};
    const SET = { 5126: 'uniform1fv', 35664: 'uniform2fv', 35665: 'uniform3fv', 35666: 'uniform4fv' };
    // Everything is compiled at once and nobody waits for it; page.js shows the page meanwhile.
    const program = (vs, fs) => {
      const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); gl.attachShader(p, s); return s; }), list = []; gl.linkProgram(p);
      pending.push({ p, done() {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(parts.map(s => gl.getShaderInfoLog(s)).join('') + gl.getProgramInfoLog(p));
        let unit = 0; gl.useProgram(p);
        for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i), at = gl.getUniformLocation(p, a.name), n = a.name.replace('[0]', ''); if (a.type === gl.SAMPLER_2D) { const u = unit++; gl.uniform1i(at, u); list.push([n, v => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, v); }]); } else if (a.type === gl.FLOAT_MAT4) list.push([n, v => gl.uniformMatrix4fv(at, false, v)]); else { const f = gl[SET[a.type]].bind(gl, at); list.push([n, v => f(v.length === undefined ? [v] : v)]); } }
      } });
      return more => { gl.useProgram(p); for (const [n, set] of list) { const v = more && more[n] !== undefined ? more[n] : U[n]; if (v !== undefined) set(v); } };
    };
    const P = { waves: program(S.full, S.waves(NA)), foam: program(S.full, S.foam), sky: program(S.full, S.sky), sea: program(S.seaV, S.seaF), solid: program(S.solidV, S.solidF), spray: program(S.sprayV, S.sprayF), thing: program(S.thingV, S.thingF), gull: program(S.gullV, S.gullF), mask: program(S.maskV, S.maskF), shaft: program(S.full, S.shaft), down: program(S.full, S.down), up: program(S.full, S.up), last: program(S.full, S.last) };
    if (window.Rooms) Rooms.programs(program, P);
    const ready = () => !para || pending.every(q => gl.getProgramParameter(q.p, para.COMPLETION_STATUS_KHR));

    const tex = (w, h, int, fmt, type, data, o = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, data); const f = o.near ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : f); const c = o.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, c); if (o.mip) gl.generateMipmap(gl.TEXTURE_2D); return t; };
    const half = (w, h, o) => tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, o);
    const fbo = (cols, depth) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); cols.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); if (cols.length > 1) gl.drawBuffers(cols.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };
    const vao = (attrs, index) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); attrs.forEach(([data, size, div], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0); if (div) gl.vertexAttribDivisor(i, div); }); if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); } gl.bindVertexArray(null); return a; };
    const none = gl.createVertexArray(), tri = () => { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); };

    // ---------- fixed things ----------
    const nz = noise(256), NT = tex(256, 256, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, nz, { mip: 1, wrap: 1 }), PT = tex(256, 256, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, puffs(256, nz, 256), { mip: 1 });
    const RM = (() => { const n = 128, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d[(y * n + x) * 4] = clamp((rockAt(((x + .5) / n - .5) * 96, ((y + .5) / n - .5) * 96) + 12) / 24, 0, 1) * 255; return tex(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, d); })();
    const seaMesh = (() => { const nx = opt.small ? 128 : 192, ny = opt.small ? 130 : 190, a = new Float32Array((nx + 1) * (ny + 1) * 2), ix = new Uint32Array(nx * ny * 6); let k = 0; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { a[k++] = x / nx * 2 - 1; a[k++] = y / ny; } k = 0; for (let y = ny; y--;) for (let x = 0; x < nx; x++) { const i = y * (nx + 1) + x; ix.set([i, i + 1, i + nx + 1, i + 1, i + nx + 2, i + nx + 1], k); k += 6; } return { a: vao([[a, 2]], ix), n: ix.length, nx, ny }; })();
    const solid = (() => {
      const p = [], n = [], m = [], ix = [], V = (x, y, z, nx, ny, nz, id, u, v) => { p.push(x, y, z); n.push(nx, ny, nz); m.push(id, u, v, 0); return p.length / 3 - 1; };
      const lathe = (prof, id, seg = 72) => { for (let i = 0; i + 1 < prof.length; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; let nr = y1 - y0, ny = r0 - r1; const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l; const w = prof[i][2] ?? id, b = p.length / 3; for (let j = 0; j <= seg; j++) { const t = j / seg * TAU, s = Math.sin(t), c = Math.cos(t), ru = Math.max(r0, 1) * t; V(s * r0, y0, c * r0, s * nr, ny, c * nr, w, ru, Math.abs(ny) > .8 ? y0 + r0 * .5 : y0); V(s * r1, y1, c * r1, s * nr, ny, c * nr, w, ru, Math.abs(ny) > .8 ? y0 + r1 * .5 : y1); } for (let j = 0; j < seg; j++) { const q = b + j * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } } };
      const bar = (a, b, r, id, k = 5) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); d.forEach((v, i) => d[i] = v / l); const u = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], sl = Math.hypot(...s); s.forEach((v, i) => s[i] = v / sl); const t = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]], q = p.length / 3; for (let j = 0; j <= k; j++) { const an = j / k * TAU, c = Math.cos(an), e = Math.sin(an), N = [0, 1, 2].map(i => s[i] * c + t[i] * e); V(a[0] + N[0] * r, a[1] + N[1] * r, a[2] + N[2] * r, ...N, id, 0, 0); V(b[0] + N[0] * r, b[1] + N[1] * r, b[2] + N[2] * r, ...N, id, 0, 0); } for (let j = 0; j < k; j++) { const z = q + j * 2; ix.push(z, z + 1, z + 2, z + 1, z + 3, z + 2); } };
      const ring = (r, y, th, id, seg = 48) => { for (let j = 0; j < seg; j++) { const a = j / seg * TAU, b = (j + 1) / seg * TAU; bar([Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(b) * r, y, Math.cos(b) * r], th, id, 4); } };
      const R = y => 4.55 + 2.7 * Math.exp(-(y - 5.6) / 8.5), prof = []; lathe([[8.9, 3.2], [8.9, 4.9], [8.3, 4.9], [8.3, 5.6], [R(5.6), 5.6]], 1);
      for (let y = 5.6; y < 39.4; y += 1.15) prof.push([R(y), y]); prof.push([R(39.4), 39.4], [4.75, 39.6], [4.75, 40], [5.15, 40.35], [5.15, 40.6], [5.75, 41.1], [5.75, 41.5], [2.9, 41.5]); lathe(prof, 0);
      lathe([[2.75, 41.5], [2.75, 43.2], [2.95, 43.2], [2.95, 43.45], [2.6, 43.45]], 0);
      // gallery rail, lantern bars, lens, dome
      for (let i = 0; i < 30; i++) { const t = i / 30 * TAU; bar([Math.sin(t) * 5.55, 41.5, Math.cos(t) * 5.55], [Math.sin(t) * 5.55, 42.75, Math.cos(t) * 5.55], .035, 2, 4); } ring(5.55, 42.75, .055, 2); ring(5.55, 42.3, .03, 2); ring(5.55, 41.9, .03, 2);
      const g0 = 43.45, g1 = 48.6, gr = 2.55, gm = 14; for (let i = 0; i < gm; i++) { const t = i / gm * TAU, u = (i + 1) / gm * TAU, P0 = (a, y) => [Math.sin(a) * gr, y, Math.cos(a) * gr], h = (g1 - g0) / 2; for (let j = 0; j < 2; j++) { bar(P0(t, g0 + j * h), P0(u, g0 + (j + 1) * h), .042, 2, 4); bar(P0(u, g0 + j * h), P0(t, g0 + (j + 1) * h), .042, 2, 4); } } for (const y of [g0, (g0 + g1) / 2, g1]) ring(gr, y, .06, 2, 28);
      const lens = []; for (let i = 0; i <= 14; i++) { const k = i / 14, y = 44.3 + k * 3.8, b = Math.sin(k * Math.PI); lens.push([.55 + .85 * Math.pow(b, .6), y]); } lathe(lens, 4, 40); lathe([[.5, 43.4], [.6, 44.3]], 8, 20);
      lathe([[2.95, 48.6], [3.0, 48.85], [2.75, 49.0], [2.55, 49.6], [2.0, 50.35], [1.2, 50.85], [.55, 51.05], [.5, 51.4], [.62, 51.6], [.62, 51.85], [.45, 52.1], [.02, 52.2]], 6, 40); bar([0, 52, 0], [0, 55, 0], .05, 2); bar([-.9, 53.4, 0], [.9, 53.4, 0], .035, 2); bar([.9, 53.4, 0], [.5, 53.75, 0], .035, 2); bar([.9, 53.4, 0], [.5, 53.05, 0], .035, 2);
      // the door, its steps and the rail down to the landing
      const da = -.52, dx = Math.sin(da), dz = Math.cos(da), tx = dz, tz = -dx, dr = R(8) + .1, q = p.length / 3; for (const [u, v] of [[-.62, 7.2], [.62, 7.2], [.62, 9.6], [-.62, 9.6]]) V(dx * dr + tx * u, v, dz * dr + tz * u, dx, 0, dz, 7, u, v); ix.push(q, q + 1, q + 2, q, q + 2, q + 3);
      for (let i = 0; i < 9; i++) { const y = 7.2 - i * .32, k = dr + .25 + i * .42; bar([dx * k - tx * .7, y, dz * k - tz * .7], [dx * k + tx * .7, y, dz * k + tz * .7], .11, 2, 4); } for (const s of [-.75, .75]) { bar([dx * dr + tx * s, 8.25, dz * dr + tz * s], [dx * (dr + 3.9) + tx * s, 5.3, dz * (dr + 3.9) + tz * s], .045, 2, 4); }
      // the rock
      const n0 = p.length / 3, K = 112, L = 90; for (let y = 0; y <= K; y++) for (let x = 0; x <= K; x++) { const X = (x / K - .5) * L, Z = (y / K - .5) * L, h = rockAt(X, Z), e = .5, nx = rockAt(X - e, Z) - rockAt(X + e, Z), nq = rockAt(X, Z - e) - rockAt(X, Z + e), l = Math.hypot(nx, 2 * e, nq); V(X, h, Z, nx / l, 2 * e / l, nq / l, 5, X, Z); }
      for (let y = 0; y < K; y++) for (let x = 0; x < K; x++) { const i = n0 + y * (K + 1) + x; if (Math.max(p[i * 3 + 1], p[(i + K + 2) * 3 + 1], p[(i + 1) * 3 + 1], p[(i + K + 1) * 3 + 1]) < -7) continue; ix.push(i, i + K + 1, i + 1, i + 1, i + K + 1, i + K + 2); }
      // the lantern glass goes last, because we look through it
      const at = ix.length; lathe([[gr - .02, g0], [gr - .02, g1]], 3, 28); return { a: vao([[new Float32Array(p), 3], [new Float32Array(n), 3], [new Float32Array(m), 4]], new Uint32Array(ix)), n: at, glass: ix.length - at };
    })();
    const SP = opt.small ? 420 : 640, spray = (() => { const r = rng(5), s = new Float32Array(SP * 4), q = new Float32Array(SP * 4); for (let i = 0; i < SP * 4; i++) { s[i] = r(); q[i] = r(); } for (let i = 0; i < SP; i++) q[i * 4 + 3] = i % 4; return vao([[s, 4, 1], [q, 4, 1]]); })();

    // ---------- the sea's own memory ----------
    const WN = 256, sets = [LA, LB].map((L, k) => { const d = half(WN, WN, { mip: 1, wrap: 1 }), s = half(WN, WN, { mip: 1, wrap: 1 }); return { L, d, s, f: fbo([d, s]) }; }), foam = [0, 1].map(() => { const t = tex(WN, WN, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, { mip: 1, wrap: 1 }); return { t, f: fbo([t]) }; });
    // Which waves there are: many directions around the wind. Their heights follow the weather.
    const spec = [LA, LB].map((L, k) => { const r = rng(k ? 77 : 13), list = [], lo = k ? 2.0 : 1.6, hi = k ? 17 : 13, n = k ? NB : NA; let guard = 0; const seen = new Set(); while (list.length < n && guard++ < 9000) { const m = lo * Math.pow(hi / lo, Math.pow(r(), .9)), sp = (r() + r() + r() - 1.5) * (k ? 2.6 : 1.1), a = Math.atan2(.42, -1) + sp, x = Math.round(Math.cos(a) * m), z = Math.round(Math.sin(a) * m), key = x + ',' + z; if ((!x && !z) || seen.has(key)) continue; seen.add(key); const kk = TAU * Math.hypot(x, z) / L; list.push({ x, z, k: kk, w: Math.sqrt(G * kk), p: r() * TAU, c: Math.cos(sp) }); } return { L, list, w: new Float32Array(n * 4), d: new Float32Array(n * 2) }; });
    let hsNow = 0;
    function setSea(storm, t) {
      const hs = mix(.32, 9.6, Math.pow(storm, 1.3)), hb = mix(.12, 1.55, storm), peak = mix(.30, .062, Math.pow(storm, .6)); hsNow = hs;
      spec.forEach((s, k) => { let e = 0; const a = s.list.map(q => { const v = q.k / (k ? .42 : peak), E = Math.exp(-1.25 / (v * v)) * Math.pow(v, -1.8) * (.3 + .7 * q.c * q.c); const am = Math.sqrt(E) / q.k * .3; e += am * am / 2; return am; }), g = (k ? hb : hs) / 4 / Math.sqrt(e); s.list.forEach((q, i) => { s.w[i * 4] = q.x; s.w[i * 4 + 1] = q.z; s.w[i * 4 + 2] = (q.p - q.w * t) % TAU; s.w[i * 4 + 3] = a[i] * g; s.d[i * 2] = TAU * q.x / s.L; s.d[i * 2 + 1] = TAU * q.z / s.L; }); });
    }
    const heightAt = (x, z) => { let h = 0; const w = spec[0].w, d = spec[0].d; for (let i = 0; i < NA; i++) h += w[i * 4 + 3] * Math.cos(d[i * 2] * x + d[i * 2 + 1] * z + w[i * 4 + 2]); return h; };

    // ---------- pictures as big as the window ----------
    let W = 0, H = 0, T = null; const drop = () => { if (!T) return; for (const t of T.tex) gl.deleteTexture(t); for (const f of T.fb) gl.deleteFramebuffer(f); for (const r of T.rb) gl.deleteRenderbuffer(r); };
    function resize(w, h) {
      W = w; H = h; drop(); const c = half(w, h), z = tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, { near: 1 }), f = fbo([c], z), rb = [], all = [f]; let ms = null;
      const s = Math.min(4, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || [0]).slice(0, 1)); if (s > 1) { ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); for (const [fm, at] of [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, fm, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); rb.push(r); } if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteFramebuffer(ms); ms = null; } else all.push(ms); }
      const hw = Math.max(1, w >> 1), hh = Math.max(1, h >> 1), sp = half(hw, hh), sf = fbo([sp]), r8 = () => tex(hw >> 1, hh >> 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null), mk = r8(), mf = fbo([mk]), st = r8(), stf = fbo([st]), B = []; let bw = w, bh = h; for (let i = 0; i < 5; i++) { bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1); const t = half(bw, bh); B.push({ t, f: fbo([t]), w: bw, h: bh }); }
      all.push(sf, mf, stf, ...B.map(b => b.f)); T = { c, z, f, ms, sp, sf, hw, hh, mk, mf, st, stf, B, tex: [c, z, sp, mk, st, ...B.map(b => b.t)], fb: all, rb };
    }
    // ---------- eyes ----------
    const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
    const inv = m => { const o = new Float32Array(16), [a, b, c, d, e, f, g, h, i, j, k, l, p, q, r, s] = m, A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g, X = i * q - j * p, Y = i * r - k * p, Z = i * s - l * p, M = j * r - k * q, N = j * s - l * q, O = k * s - l * r, t = 1 / (A * O - B * N + C * M + D * Z - E * Y + F * X); o.set([(f * O - g * N + h * M) * t, (c * N - b * O - d * M) * t, (q * F - r * E + s * D) * t, (k * E - j * F - l * D) * t, (g * Z - e * O - h * Y) * t, (a * O - c * Z + d * Y) * t, (r * C - p * F - s * B) * t, (i * F - k * C + l * B) * t, (e * N - f * Z + h * X) * t, (b * Z - a * N - d * X) * t, (p * E - q * C + s * A) * t, (j * C - i * E - l * A) * t, (f * Y - e * M - g * X) * t, (a * M - b * Y + c * X) * t, (q * B - p * D - r * A) * t, (i * D - j * B + k * A) * t]); return o; };
    const near = .4, far = 6000;
    // eye: x,y,z; yaw 0 looks along -z, turning right is positive; pitch up is positive; f: how long the lens is; ox, oy: a shifted lens, so upright things stay upright
    function eyes(v) {
      const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch), cr = Math.cos(v.roll || 0), sr = Math.sin(v.roll || 0), F = [sy * cp, sp, -cy * cp], R0 = [cy, 0, sy], U0 = [R0[1] * F[2] - R0[2] * F[1], R0[2] * F[0] - R0[0] * F[2], R0[0] * F[1] - R0[1] * F[0]], R = R0.map((a, i) => a * cr + U0[i] * sr), Up = U0.map((a, i) => a * cr - R0[i] * sr), e = v.eye, dt = a => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]);
      const view = [R[0], Up[0], -F[0], 0, R[1], Up[1], -F[1], 0, R[2], Up[2], -F[2], 0, dt(R), dt(Up), -dt(F), 1], asp = W / H, pr = new Float32Array(16); pr[0] = v.f / asp; pr[5] = v.f; pr[8] = -v.ox; pr[9] = -v.oy; pr[10] = -(far + near) / (far - near); pr[11] = -1; pr[14] = -2 * far * near / (far - near);
      return mul(pr, view);
    }
    const project = (p, m = U.uVP) => { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w]; };

    let odd = 0, first = true;
    const pass = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); };
    /* k: storm, t, dt, view, beam{az,dip,on}, lamp, colours, wind, flash, bolt, bursts, windows, words[], lee[] */
    function draw(k) {
      if (first) { pending.forEach(q => q.done()); first = false; }
      setSea(k.storm, k.t); const v = k.view; U.uVP = eyes(v); U.uInv = inv(U.uVP); const bz = k.beam;
      Object.assign(U, { uEye: v.eye, uT: k.t % 1000, uStorm: k.storm, uFlash: k.flash, uBolt: k.bolt, uLamp: k.lamp, uAmb: k.amb, uWind: k.wind, uZen: k.zen, uHor: k.hor, uSun: k.sun, uSunDir: k.sunDir, uBeamCol: k.beamCol, uBeam: [Math.sin(bz.az) * Math.cos(bz.dip), -Math.sin(bz.dip), -Math.cos(bz.az) * Math.cos(bz.dip), bz.on * k.lamp], uNoise: NT, uVis: k.vis, uMoonDir: k.moonDir, uClear: k.clear, uMoon: k.moon, uHs: hsNow, uNF: [near, far], uRes: [W, H], uWin: k.windows, uCut: k.cut || [0, 0, 0, 0], uTurn: bz.az, uRockMap: RM, uGrain: 1, uWatch: k.watch || 0, uRain: k.rain });
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      // waves
      sets.forEach((s, i) => { pass(s.f, WN, WN); P.waves({ uW: spec[i].w, uD: spec[i].d, uChop: i ? mix(.7, 1.35, k.storm) : mix(.8, 1.9, k.storm) }); tri(); gl.activeTexture(gl.TEXTURE0); for (const t of [s.d, s.s]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); } });
      odd ^= 1; pass(foam[odd].f, WN, WN); P.foam({ uOld: foam[1 - odd].t, uA: sets[0].d, uB: sets[1].d, uFade: k.still ? .02 : Math.exp(-k.dt * .42), uGain: sm(.12, .5, k.storm) }); tri(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, foam[odd].t); gl.generateMipmap(gl.TEXTURE_2D);
      Object.assign(U, { uDA: sets[0].d, uDB: sets[1].d, uSA: sets[0].s, uSB: sets[1].s, uFoam: foam[odd].t });
      // the world
      pass(T.ms || T.f, W, H); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); gl.depthMask(false); P.sky(); tri();
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
      if (!k.noSolid) { P.solid(); gl.bindVertexArray(solid.a); gl.drawElements(gl.TRIANGLES, solid.n, gl.UNSIGNED_INT, 0); }
      const hf = Math.atan(1 / v.f * W / H * (1 + Math.abs(v.ox))) , fan = Math.min(Math.PI, hf * 1.12 + .06 + Math.abs(v.pitch) * 1.6); P.sea({ uFan: [v.yaw, fan, Math.max(9 / seaMesh.ny, fan * 2 / seaMesh.nx)] }); gl.bindVertexArray(seaMesh.a); gl.drawElements(gl.TRIANGLES, seaMesh.n, gl.UNSIGNED_INT, 0);
      if (k.things && k.things.length) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.bindVertexArray(none); for (const q of k.things) { P.thing({ uTex: q.tex, uAt: q.at, uSpan: q.span, uCell: q.cell, uLit: q.lit, uSig: q.sig }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND); }
      if (k.storm < .62 && !k.scope) { P.gull(); gl.bindVertexArray(none); gl.drawArraysInstanced(gl.TRIANGLES, 0, 24, 8); }
      if (window.Rooms && k.rooms) Rooms.draw({ gl, P, k, U, W, H, target: T.ms || T.f });
      if (!k.noSolid) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); P.solid(); gl.bindVertexArray(solid.a); gl.drawElements(gl.TRIANGLES, solid.glass, gl.UNSIGNED_INT, solid.n * 4); gl.disable(gl.BLEND); gl.depthMask(true); }
      if (T.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); }
      gl.disable(gl.DEPTH_TEST);
      // spray, at half size
      pass(T.sf, T.hw, T.hh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (k.bursts.some((b, i) => i % 4 === 0 && b >= 0) && !k.noSpray) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); P.spray({ uBurst: k.bursts, uPx: [v.f / (W / H), v.f], uPuff: PT, uDepth: T.z, uHalf: [T.hw, T.hh] }); gl.bindVertexArray(spray); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, SP); gl.disable(gl.BLEND); }
      // the words' shadows
      const L = project([0, 46.2, 0]), ls = L[2] > 0 ? [L[0] * .5 + .5, L[1] * .5 + .5] : [.5, 1.6]; U.uLampS = ls;
      pass(T.mf, T.hw >> 1, T.hh >> 1); gl.clear(gl.COLOR_BUFFER_BIT); if (k.words.length && L[2] > 0 && !(k.watch > .5)) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (const w of k.words) { P.mask({ uTex: w.tex, uRect: w.rect, uA: w.a }); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND); }
      pass(T.stf, T.hw >> 1, T.hh >> 1); P.shaft({ uMask: T.mk }); tri();
      // glow
      let src = T.c; T.B.forEach((b, i) => { pass(b.f, b.w, b.h); P.down({ uTex: src, uStep: [.5 / b.w, .5 / b.h], uCutoff: i ? 0 : .75 }); tri(); src = b.t; });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = T.B.length - 1; i > 0; i--) { const a = T.B[i], b = T.B[i - 1]; pass(b.f, b.w, b.h); P.up({ uTex: a.t, uStep: [1 / a.w, 1 / a.h], uGain: .8 }); tri(); } gl.disable(gl.BLEND);
      pass(null, W, H); P.last({ uScene: T.c, uDepth: T.z, uSpray: T.sp, uBloom: T.B[0].t, uShaft: T.st, uScope: k.scope || [0, 0, 0], uLee: k.lee, uLeeA: k.leeA, uDim: k.dim ?? 1 }); tri();
    }
    const wordTex = (cv, old) => { const t = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const picture = (im, fm = gl.RGB) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, fm, fm, gl.UNSIGNED_BYTE, im); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); return t; };
    const floorAt = (nx, ny) => { const m = U.uInv, a = [nx, ny, 1, 1], o = [0, 0, 0, 0]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[i] += m[j * 4 + i] * a[j]; const p = o.slice(0, 3).map(v => v / o[3]), e = U.uEye, s = e[2] / (e[2] - p[2]); return [e[0] + (p[0] - e[0]) * s, e[1] + (p[1] - e[1]) * s]; };   // where a touch meets the cut face of the tower
    return { picture, floorAt, last: () => U.uInv && { inv: U.uInv, eye: U.uEye }, gl, draw, resize, ready, project, eyes, heightAt, wordTex, rockAt, size: () => [W, H], tex, fbo, vao, half };
  };
})();
