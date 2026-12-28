/* Halloran Vey: everything that is drawn. One window-sized picture made of a few layers: the bench, the stones, the inside of a
   stone, the folded paper, the candle, and the headlines. Positions are in page pixels, y downwards. */
(() => {
  'use strict';
  const VS = `layout(location=0) in vec2 a; out vec2 v; void main(){ v = a; gl_Position = vec4(a, 0, 1); }`;
  const HEAD = `precision highp float; in vec2 v; out vec4 o; uniform vec2 uView; uniform float uTime;
    #define PX (vec2(v.x * .5 + .5, .5 - v.y * .5) * uView)
    float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    // The colour of one wavelength, as the eye sees it.
    vec3 colour(float w){ vec3 c = exp(-pow((w - vec3(632., 535., 465.)) / vec3(44., 37., 34.), vec3(2.))) * vec3(1.30, .95, 1.10); c.b += .24 * exp(-pow((w - 505.) / 22., 2.)); c.r += .34 * exp(-pow((w - 422.) / 22., 2.)); c.rg += vec2(.30, .16) * exp(-pow((w - 587.) / 17., 2.)); return c; }`;
  // The light on the bench: [0] above the dawn line, [1] below it. win: how much it is a window; spread: size of the pool it makes.
  const LIGHT = `uniform vec3 uPos[2], uCol[2], uRoom[2], uTint[2]; uniform vec4 uPool[2]; uniform float uDawn;
    float side(vec2 p){ return smoothstep(-90.0, 90.0, p.y - uDawn); }`;

  window.Glass = gl => {
    const prog = (fs, vs) => Live.program(gl, vs || VS, HEAD + fs), T2 = gl.TEXTURE_2D;
    const tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const QUAD = `layout(location=0) in vec2 a; uniform vec2 uView; uniform vec4 uBox; out vec2 v, q; void main(){ q = a; vec2 p = (uBox.xy + a * uBox.zw) / uView; v = p * vec2(2, -2) + vec2(-1, 1); gl_Position = vec4(v, 0, 1); }`;
    const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const bind = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(T2, t); };
    function texture(w, h, fmt, data, wrap) {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(T2, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      if (typeof w === 'number') { gl.texStorage2D(T2, Math.floor(Math.log2(Math.max(w, h))) + 1, fmt, w, h); if (data) gl.texSubImage2D(T2, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data); }
      else gl.texImage2D(T2, 0, fmt, gl.RGBA, gl.UNSIGNED_BYTE, w);
      gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (!wrap) for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T2, k, gl.CLAMP_TO_EDGE);
      return t;
    }
    const fbo = gl.createFramebuffer();
    function into(t, w, h, draw, mip = true) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, 0); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); draw(); quad();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (mip) { bind(7, t); gl.generateMipmap(T2); }
    }

    // ---------- the grain of a stone: lean of each patch (rg), its colour (b), where it is (a). A small repeating tile. ----------
    const grain = prog(`uniform vec4 uPat; uniform float uWarp, uSeed, uRock;
      vec3 h3(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973) + uSeed * .137); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
      float wave(vec2 p){ return sin(p.x + 1.3 * sin(p.y + uSeed)) + sin(p.y * 2.0 + 1.7 * sin(p.x * 1.0 + 2.0 * uSeed)) * .6 + sin((p.x - p.y) * 3.0 + uSeed) * .3; }
      void main(){
        vec2 t = (v * .5 + .5) * 6.2831853, p = v * .5 + .5;
        p += uWarp * .16 * vec2(sin(t.y + uSeed) + .5 * sin(t.x * 2.0 + t.y), sin(t.x + 2.0 * uSeed) + .5 * sin(t.y * 2.0 - t.x));
        vec2 n = vec2(uPat.x, max(2.0, floor(uPat.x * uPat.w + .5))), g = p * n, c = floor(g), f = g - c; float a = 9.0, b = 9.0; vec3 id = vec3(0); vec2 who = vec2(0);
        for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
          vec2 q = vec2(x, y); vec3 h = h3(mod(c + q, n)); vec2 d = abs(q + .5 + (h.xy - .5) * uPat.z - f);
          float m = mix(length(d), max(d.x, d.y) * .8 + .2 * (d.x + d.y), uPat.y); if (m < a) { b = a; a = m; id = h3(mod(c + q, n) + 71.0); who = mod(c + q, n); } else b = min(b, m); }
        // neighbours lean roughly together, so the fire comes in drifts and leaves the rest dark
        vec2 tt = (who + .5) / n * 6.2831853, drift = .5 + .5 * vec2(sin(tt.x + 1.4 * sin(tt.y + uSeed) + uSeed * 2.0), sin(tt.y * 2.0 - tt.x + 1.2 * sin(tt.x * 2.0) + uSeed));
        if (uPat.x < 20.0) { id.xy = mix(id.xy, drift, .42); id.z = mix(id.z, .5 + .5 * sin(tt.x * 2.0 + tt.y + 2.0 * drift.y + uSeed), .34); }
        float edge = mix(.35, 1.0, smoothstep(.0, .10, b - a)), seam = smoothstep(-.18, .12, .62 - abs(wave(t + 1.0) + .30 * wave(t * 3.0)));
        if (uPat.x > 20.0) edge = max(edge, .72);
        if (uPat.y > 1.5) {                        // no patches: one folded sheet of colour
          vec2 q = t + .8 * vec2(sin(t.y + uSeed), sin(t.x - uSeed)); id = .5 + .5 * vec3(sin(q.x + q.y * 2.0 + .6 * sin(q.x * 3.0)), sin(q.y - q.x * 2.0 + .5 * sin(q.y * 4.0 + 1.0)), sin(q.x * 2.0 + q.y + uSeed + .7 * sin(q.y * 3.0)));
          edge = .35 + .65 * smoothstep(-.7, .5, sin(q.x * 3.0 - q.y * 2.0) + .5 * sin(q.y * 5.0 + q.x)); }
        o = vec4(id.xy, id.z, edge * mix(1.0, seam, uRock)); }`);
    function cut(t, size, s) {
      gl.useProgram(grain.p); const u = grain.u; gl.uniform4f(u.uPat, ...s.pat.slice(0, 4)); gl.uniform1f(u.uWarp, s.pat[4]); gl.uniform1f(u.uSeed, s.seed); gl.uniform1f(u.uRock, s.rock); into(t, size, size, () => gl.useProgram(grain.p));
    }
    // The same grain at 24 x 24, read back once, to work out how much fire a stone shows from each side.
    function sample(s) {
      const n = 24, t = texture(n, n, gl.RGBA8), a = new Uint8Array(n * n * 4); gl.useProgram(grain.p); const u = grain.u;
      gl.uniform4f(u.uPat, ...s.pat.slice(0, 4)); gl.uniform1f(u.uWarp, s.pat[4]); gl.uniform1f(u.uSeed, s.seed); gl.uniform1f(u.uRock, s.rock); into(t, n, n, () => gl.useProgram(grain.p), false);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, a); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(t); return a;
    }

    // ---------- paper: slope (rg), dents (b), fibre (a) ----------
    const crumple = prog(`
      vec2 cr(vec2 p, float n, float s){ vec2 g = p * n, c = floor(g), f = g - c; float a = 9., b = 9.; vec2 id = vec2(0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 q = vec2(x, y), k = mod(c + q, n) + s; vec2 d = q + vec2(h1(k), h1(k + 9.1)) - f; float m = dot(d, d); if (m < a) { b = a; a = m; id = k; } else b = min(b, m); }
        return (vec2(h1(id + 3.3), h1(id + 5.7)) - .5) * smoothstep(0., .25, sqrt(b) - sqrt(a)); }
      void main(){ vec2 p = v * .5 + .5, t = p * 6.2831853; p += .012 * vec2(sin(t.y * 3.0), sin(t.x * 2.0));
        vec2 n = cr(p, 5., 0.) * 1.0 + cr(p, 13., 20.) * .55 + cr(p, 31., 50.) * .22; float f = h1(floor(p * 512.)) * .5 + h1(floor(p * vec2(64., 512.)) + 7.) * .5;
        o = vec4(n * .5 + .5, .5 + n.x * n.y, f); }`);
    const paper = texture(512, 512, gl.RGBA8, null, true); gl.useProgram(crumple.p); into(paper, 512, 512, () => gl.useProgram(crumple.p));

    // ---------- what stands between the sun and the bench: near leaves (r), far leaves (g), window (b). Drawn once, small. ----------
    const gobo = (() => {
      const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(n * n * 4); let r = 5; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
      const plane = (k, draw) => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.fillStyle = x.strokeStyle = '#000'; draw(); const d = x.getImageData(0, 0, n, n).data; for (let i = 0; i < n * n; i++) out[i * 4 + k] = d[i * 4]; };
      const branch = (x0, y0, a, len, leaf) => { let px = x0, py = y0; for (let i = 0; i < len; i++) { a += (rnd() - .5) * .35; const qx = px + Math.cos(a) * 9, qy = py + Math.sin(a) * 9; x.lineWidth = Math.max(.8, 3 - i * .16); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); px = qx; py = qy;
        for (const s of [-1, 1]) if (rnd() > .2) { const b = a + s * (.6 + rnd() * .6), l = leaf * (.7 + rnd() * .6); x.beginPath(); x.moveTo(px, py); const ex = px + Math.cos(b) * l, ey = py + Math.sin(b) * l, w = l * .34; x.quadraticCurveTo((px + ex) / 2 - Math.sin(b) * w, (py + ey) / 2 + Math.cos(b) * w, ex, ey); x.quadraticCurveTo((px + ex) / 2 + Math.sin(b) * w, (py + ey) / 2 - Math.cos(b) * w, px, py); x.fill(); } } };
      plane(0, () => { branch(256, 10, 2.7, 17, 25); branch(256, 90, 2.9, 11, 24); branch(200, 0, 2.2, 10, 22); });
      plane(1, () => { branch(0, 40, .5, 16, 17); branch(30, 256, -1.0, 15, 16); branch(256, 220, 3.5, 13, 17); });
      plane(2, () => { x.fillRect(0, 0, n, n); x.fillStyle = '#fff'; for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) x.fillRect(24 + i * 107, 14 + j * 78, 100, 71); });
      c.width = c.height = 0; for (let i = 0; i < n * n; i++) out[i * 4 + 3] = 255; const t = texture(n, n, gl.RGBA8, out); bind(7, t); gl.generateMipmap(T2); return t;
    })();

    // ---------- the bench ----------
    const SUN = `uniform sampler2D uGobo; uniform float uBreeze;
      float sun(vec2 p, vec2 at, float size){ vec2 q = (p - at) / size; q = vec2(q.x * .94 + q.y * .30, q.y * 1.02 - q.x * .16); vec2 u = q * .5 + .5;
        vec2 sway = uBreeze * vec2(sin(uTime * 1.3) + .5 * sin(uTime * 2.9 + u.y * 5.0), .6 * sin(uTime * 1.7 + u.x * 4.0)) * .014;
        float w = textureLod(uGobo, u, 1.4).b; float a = textureLod(uGobo, u + sway, 1.2).r, b = textureLod(uGobo, u * .96 + .02 - sway * .6, 2.8).g; return w * a * (.35 + .65 * b); }`;
    const bench = prog(LIGHT + SUN + `uniform sampler2D uPaper, uT; uniform float uScroll, uFire, uDark; uniform vec3 uStone, uSpin; uniform vec2 uHue; uniform vec4 uSheet; uniform float uFleck; uniform vec4 uCalm;
      vec3 lit(int i, vec2 p, vec3 n, float dents, float fibre){
        vec3 q = vec3(uPos[i].xy - p, uPos[i].z); float s; vec3 L;
        if (uPool[i].x > .5) { L = normalize(vec3(-.62, -.52, .62)); s = sun(p, uPos[i].xy, uPool[i].y); } else { L = normalize(q); float d = length(q.xy) / uPool[i].y; s = 1.0 / pow(1.0 + d * d, 1.35); }
        float dif = max(dot(n, L), 0.0) / max(L.z, .5); return uTint[i] * (uRoom[i] * (.94 + .12 * dents) * (.985 + .03 * fibre) + uCol[i] * s * dif); }
      void main(){
        vec2 p = PX, page = vec2(p.x, p.y + uScroll); vec4 t = texture(uPaper, page / 760.0), t2 = texture(uPaper, page.yx / 290.0 + .37); vec3 n = vec3((t.rg - .5) * .85 + (t2.rg - .5) * .30, 1.0);
        // the creases the paper was folded along
        vec2 w = vec2(uView.x, uView.y); float k = side(p + (t.rg - .5) * 14.0 + vec2(0, 34.0 * sin(p.x / uView.x * 3.0 + 1.0)));
        float fx = p.x - w.x * uSheet.x, fx2 = p.x - w.x * uSheet.y; n.x += .34 * (exp(-fx * fx / 8.0) * sign(fx) + exp(-fx2 * fx2 / 8.0) * sign(-fx2)) + .05 * (exp(-abs(fx) / 60.0) * sign(fx) - exp(-abs(fx2) / 60.0) * sign(fx2));
        float cy = mod(page.y - uSheet.z, uSheet.w) - uSheet.w * .5; n.y += .30 * exp(-cy * cy / 8.0) * sign(cy) + .05 * exp(-abs(cy) / 70.0) * sign(cy); n = normalize(n);
        float wood = uDark * (1.0 - k); vec3 grainy = vec3(1);
        if (wood > .001) { float plank = floor(page.y / 230.0), py = fract(page.y / 230.0); vec2 q = vec2(page.x / 2300.0 + plank * .37, page.y / 420.0 + plank * .21); float w1 = textureLod(uPaper, q, 2.5).r, w2 = textureLod(uPaper, q * vec2(3.0, 6.0), 1.0).g, w3 = textureLod(uPaper, vec2(page.x / 900.0, page.y / 38.0), 1.0).b;
          float ring = sin(page.y * .16 + w1 * 46.0 + w2 * 7.0); float g = .62 + .20 * ring + .55 * (w2 - .5) + .5 * (w3 - .5); grainy = mix(vec3(.50, .40, .36), vec3(1.45, 1.22, 1.02), clamp(g, 0.0, 1.0)); float gap = min(py, 1.0 - py) * 230.0; grainy *= .25 + .75 * smoothstep(.6, 2.6, gap); n = normalize(mix(n, vec3((w2 - .5) * .10, ring * .035 + .5 * (smoothstep(5.0, 0.0, py * 230.0) - smoothstep(5.0, 0.0, 230.0 - py * 230.0)), 1.0), wood)); }
        vec3 c = mix(lit(0, p, n, t.b, t2.a), lit(1, p, n, t.b, t2.a), k); c *= mix(vec3(1), grainy, wood);
        if (wood > .001 && uPool[0].x < .5) { vec2 z = p - uPos[0].xy - vec2(0, 120); c += wood * uCol[0] * .13 * exp(-z.x * z.x / 9000.0 - z.y * z.y / 52000.0) * (.6 + .4 * grainy.r); }
        // the stone's fire: every patch inside it is a small mirror and throws its own fleck on to the paper
        vec2 d = (p - uStone.xy) / uStone.z; float r = length(d); if (uFire > .01 && r > .5) {
          vec2 dir = d / r; float a = atan(d.y, d.x) / 6.2831853, lr = log(r); vec2 lamp = mix(uPos[0].xy, uPos[1].xy, k) - uStone.xy; float aw = mix(uPool[0].x, uPool[1].x, k) > .5 ? dot(dir, normalize(vec2(.77, .64))) : dot(dir, -normalize(lamp + .01));
          vec2 u = vec2(a * uFleck + uSpin.z, lr * .085 * uFleck + dot(dir, uSpin.xy) * .62); float lod = 2.2 + lr * .5;
          vec4 g = textureLod(uT, u, lod + 1.0); vec3 m, m2;       // red, green and blue land a little apart, as they do from a prism
          for (int j = 0; j < 3; j++) { float fj = float(j) - 1.0; vec4 q = textureLod(uT, u - vec2(.006, .026) * fj, lod + .8), z = textureLod(uT, u * vec2(2.0, 1.6) + .31 - vec2(.0, .034) * fj, lod + 1.2); m[j] = smoothstep(.58, .80, q.r * .55 + q.g * .45) * q.a; m2[j] = smoothstep(.62, .82, z.g * .5 + z.b * .5) * z.a; }
          vec2 cd = max(abs(p - uCalm.xy) - uCalm.zw, 0.0); float fall = (1.0 - .72 * smoothstep(70.0, 0.0, length(cd))) * 1.6 * exp(-max(0.0, r - 1.0) * .60) * smoothstep(.85, 1.25, r) * (.22 + 1.0 * smoothstep(-.5, .8, aw)), on = max(m.r, max(m.g, m.b)), on2 = max(m2.r, max(m2.g, m2.b));
          vec3 f = m * (colour(uHue.x + (g.b - .5) * 3.6 * uHue.y - 60.0 * dot(dir, uSpin.xy)) * 1.5 + .10) + m2 * .75;
          vec3 col = mix(uCol[0], uCol[1], k); f *= fall * uFire * max(max(col.r, col.g), col.b); float w8 = min(.60, (on + on2 * .55) * fall * uFire * .95), top = max(max(f.r, f.g), max(f.b, .001)); c = mix(mix(c, mix(vec3(1), f / top, .80) * (.55 + .5 * max(c.r, c.b)), w8), c * (1.0 - .2 * w8) + f * mix(uTint[0], uTint[1], k) * .85, uDark); }
        c += vec3(.62, .26, .10) * k * (1.0 - k) * 1.5; c = min(c, .82 + .18 * (1.0 - exp(-(max(c, .82) - .82) / .18))); c += (h1(gl_FragCoord.xy) - .5) / 170.0; o = vec4(c, 1); }`);

    // ---------- the stone ----------
    const stone = prog(LIGHT + `in vec2 q; uniform sampler2D uT, uNote; uniform mat3 uR; uniform vec4 uShape, uBox, uLens; uniform vec2 uHue; uniform vec3 uBase; uniform float uMilk, uRock, uFireK, uSheetK, uOut, uDim, uBezel;
      vec3 lampS, lampC, room; float lampR, soft, winK;
      float lamp(vec3 d, float s){ vec2 a2 = d.xy / max(d.z, .05) - lampS.xy, a = abs(a2) - lampR; float e = mix(length(a2 * vec2(1.25, .8)) - lampR, length(max(a, 0.0)) + min(max(a.x, a.y), 0.0), winK); return (1.0 - smoothstep(-s * .3, s, e)) * step(0.0, d.z); }
      bool half_(vec3 ro, vec3 rd, vec3 r, float sd, out float t){ vec3 a = ro / r, b = rd / r; float B = dot(a, b), A = dot(b, b), D = B * B - A * (dot(a, a) - 1.0); if (D < 0.0) return false; t = (-B - sqrt(D)) / A; return (ro.z + rd.z * t) * sd >= 0.0; }
      vec4 look(vec2 s, float px){
        vec3 eye = vec3(0, 0, 5.2), dir = normalize(vec3(s, 0) - eye), up = uShape.xyz, dn = uShape.xyw; vec4 res;
        vec2 throw_ = -lampS.xy * mix(.17, .24, winK); vec2 sh = (s - throw_ * .8) / (uShape.xy * 1.03); float ql = length(sh), far = length(q);
        float shade = (.70 * (1.0 - smoothstep(.62, 1.42, ql)) + .30 * (1.0 - smoothstep(.75, 1.12, length(s / uShape.xy)))) * (1.0 - smoothstep(.72, .98, far)) * uOut;
        res = vec4(vec3(.045, .065, .14) * shade * (room.r + room.g + room.b) * .6, shade);
        vec3 ro = eye * uR, rd = dir * uR; float t, ta, tb; bool hit = half_(ro, rd, up, 1.0, ta); vec3 r = up; t = ta; bool front = true;
        if (!hit) { hit = half_(ro, rd, dn, -1.0, tb); r = dn; t = tb; front = false; } if (!hit) return res;
        vec3 p = ro + rd * t, n = normalize(p / (r * r)); float c = max(dot(-rd, n), 0.0), fres = .034 + .966 * pow(1.0 - c, 5.0); vec3 col = vec3(0);
        float rim = length(p.xy / uShape.xy), body = max(dot(uR * n, normalize(vec3(lampS.xy, 1.0))), 0.0);
        if (front) {
          vec3 inn = refract(rd, n, 1.0 / 1.45), T = vec3(1);
          for (int i = 0; i < 4; i++) {
            float z = mix(uShape.z * .70, -uShape.w * .35, float(i) / 3.0), k = (z - p.z) / min(inn.z, -.12); if (k < 0.0) continue;
            vec3 w = p + inn * k; float inside = 1.0 - smoothstep(.84, 1.0, length(w.xy / uShape.xy)); if (inside <= 0.0) continue;
            float fi = float(i); vec2 u = w.xy * .36 + vec2(fi * .37, fi * .61); float ca = cos(fi * 1.1), sa = sin(fi * 1.1); if (uRock < .5) u = mat2(ca, sa, -sa, ca) * u; else u = w.xy * .36 + vec2(0, fi * .015);
            vec4 fine = texture(uT, u * 3.7 + .21, 1.3), dust = texture(uT, u.yx * 9.0 + .5, 1.0); vec4 g = texture(uT, u + .0055 * vec2(sin(u.y * 61.0 + 3.0 * sin(u.x * 47.0)), sin(u.x * 67.0 + 3.0 * sin(u.y * 41.0))) + .0022 * sin(u.yx * 190.0));
            vec3 facet = normalize(vec3((g.rg - .5) * 1.10 + (fine.rg - .5) * .24 + (dust.rg - .5) * .10, 1.0)), out_ = reflect(inn, facet); float cs = max(dot(-inn, facet), 0.0);
            float wl = (uHue.x + (g.b - .5) * 2.0 * uHue.y + (fine.b - .5) * 46.0 + (dust.b - .5) * 22.0) * (1.0 - 1.60 * (1.0 - cs));
            vec3 world = uR * out_; float lit = lamp(world, soft); lit = lit * lit * lit * 1.7 + .10 * winK * smoothstep(-.1, .9, world.x * .7 - world.y * .4) + .04;
            float ribs = uSheetK > .5 ? 1.0 : .80 + .20 * sin(dot(w.xy, normalize(g.rg - .47)) * 95.0 + g.b * 40.0 + dust.r * 5.0);
            float here = g.a * inside * (i == 3 || uRock > .5 || uSheetK > .5 ? 1.0 : step(.40 + .06 * fi, fract(g.b * 7.3 + fi * .31 + g.r * 3.1)));
            vec3 fire = colour(wl) * mix(1.0, smoothstep(640.0, 520.0, wl), (1.0 - uDim) * .97);
            col += T * fire * lit * ribs * here * uFireK * lampC * (.65 + .7 * g.r); T *= 1.0 - here * (uRock > .5 ? .92 : .45); if (uRock > .5 && i == 1) break; }
          vec4 glow = textureLod(uT, p.xy * .36, 5.5); vec3 ground = uBase;
          if (uRock > .5) { vec4 g1 = texture(uT, p.xy * .9 + .3), g2 = texture(uT, p.yx * 4.3), g3 = texture(uT, p.xy * 11.0); ground = mix(vec3(.060, .026, .014), vec3(.26, .115, .045), g1.b * .35 + g2.g * .35 + g3.r * .35) * (.72 + .35 * g3.b); }
          ground *= (room + lampC * body * 1.0); vec3 milk = mix(vec3(.60, .74, .92), vec3(1.0, .93, .82), .25) * uMilk * (room + lampC * body);
          col += T * ground * (1.0 - .45 * smoothstep(.55, 1.0, rim)) + milk; col *= 1.0 - .60 * smoothstep(.78, 1.0, rim);
        } else {                                   // the back: plain grey rock, sawn flat, with the dealer's pencil on it
          vec2 u = vec2(-p.x, p.y); vec4 g1 = textureLod(uT, u * .8 + (texture(uT, u * 3.0).rg - .5) * .05, 4.0), g2 = texture(uT, u * 7.0); float saw = .93 + .07 * sin(u.y * 130.0 + 3.0 * g1.r); vec2 e = u / uShape.xy; vec4 note = texture(uNote, vec2(e.x * .56 + .5, .5 - e.y * .56));
          col = mix(vec3(.17, .16, .16), vec3(.34, .31, .28), g1.g * .5 + g2.b * .5) * saw; col = mix(col, vec3(.90, .89, .84), note.a * .82); col += colour(uHue.x) * .30 * smoothstep(.62, .74, g1.r) * (.5 + .5 * g2.r); col *= (room * 1.1 + lampC * body * .95) * (1.0 - .5 * smoothstep(.8, 1.0, rim)); fres *= .3; }
        vec3 m = uR * reflect(rd, n); vec2 pane = m.xy / max(m.z, .05) - lampS.xy; float hot = lamp(m, mix(.05, .10, winK)); hot *= 1.0 - winK * .85 * max(smoothstep(.045, .02, abs(pane.x)), smoothstep(.045, .02, abs(pane.y + .06)));
        col += (front ? 1.0 : .05) * (hot * lampC * mix(1.25, .40 + .22 * smoothstep(-.4, .4, pane.y - pane.x), winK) + fres * (room * 1.5 + .06) + .20 * room * smoothstep(.15, 1.0, m.x * .8 - m.y * .4) * smoothstep(.45, .92, rim) + .30 * lampC * pow(max(0.0, dot(normalize(vec3(-lampS.xy, .35)), n)), 5.0) * smoothstep(.6, .95, rim) * colour(uHue.x));
        col = 1.0 - exp(-col * 1.55); col = pow(col, vec3(.78)); float sil = clamp(c / max(fwidth(c), .002) * .9, 0.0, 1.0); if (front) sil = max(sil, smoothstep(0.0, .02, p.z) * step(.2, c));
        return mix(res, vec4(col, 1), sil); }
      void main(){
        vec2 at = uBox.xy; float k = side(at), rad = uBox.z / 1.9; vec2 s = q * 1.9 * vec2(1, -1);
        vec3 A = vec3((uPos[0].xy - at) / uPos[0].z, 0), B = vec3((uPos[1].xy - at) / uPos[1].z, 0); if (uPool[0].x > .5) A.xy = vec2(-.42, -.50) + (uPool[0].zw); if (uPool[1].x > .5) B.xy = vec2(-.42, -.50) + uPool[1].zw;
        lampS = mix(A, B, k) * vec3(1, -1, 1); lampS.xy *= min(1.0, .95 / max(length(lampS.xy), .01)); winK = mix(uPool[0].x, uPool[1].x, k); room = mix(uRoom[0], uRoom[1], k); lampC = mix(uCol[0], uCol[1], k) * mix(1.0, 1.35, 1.0 - winK) * max(uDim, .30); lampR = mix(.10, .38, winK); soft = mix(1.05, .92, winK);
        float lens = 0.0, ring = 9.0; vec2 e = s; if (uLens.w > .001) { vec2 d = s - uLens.xy; float l = length(d) / uLens.z; ring = l; if (l < 1.0) { lens = 1.0; e = uLens.xy + d * mix(1.0, .36 + .10 * l * l, uLens.w); } }
        o = look(e, 1.0);
        if (uLens.w > .001) {
          float l = ring, a = smoothstep(1.0, .985, l), b = smoothstep(1.17, 1.155, l) * smoothstep(.985, 1.0, l); vec2 d = normalize(s - uLens.xy); vec3 steel = vec3(.10, .12, .16) + .75 * pow(max(0.0, sin((l - 1.0) * 19.0)), 3.0) * (.35 + .65 * max(0.0, dot(d, vec2(-.6, .8)))) + .25 * pow(max(0.0, dot(d, vec2(.6, -.8))), 4.0);
          float sha = .5 * smoothstep(1.6, 1.0, length((s - uLens.xy - vec2(.12, -.16)) / uLens.z)) * step(1.0, l); o = mix(o, vec4(vec3(.03, .04, .07), 1), sha * uLens.w * (1.0 - b));
          o.rgb *= 1.0 - .5 * a * smoothstep(.72, 1.0, l) * uLens.w; o += a * uLens.w * vec4(vec3(.16), .10) * smoothstep(.25, .0, abs(dot(s - uLens.xy, vec2(.7, -.7)) / uLens.z + .62)); o = mix(o, vec4(steel, 1), b * uLens.w); } }`, QUAD);

    // ---------- inside the stone: spheres of glass in rows, in regions that lean differently ----------
    const inside = prog(`uniform float uScale, uIn, uNm, uDisorder, uScroll; uniform vec2 uLean, uMid; uniform vec4 uTouch[8]; uniform vec4 uCalm;
      vec2 hs(vec2 p){ return vec2(h1(p), h1(p + 17.3)); }
      // nearest sphere in a hexagonal sheet: offset from its centre, and which one it is
      vec4 hexa(vec2 p){ const vec2 r = vec2(1, 1.7320508); vec2 a = mod(p, r) - r * .5, b = mod(p - r * .5, r) - r * .5; vec2 g = dot(a, a) < dot(b, b) ? a : b; return vec4(g, p - g); }
      void main(){
        vec2 p = PX - uMid; float press = 0.0, broken = uDisorder; vec2 push = vec2(0);
        for (int i = 0; i < 8; i++) { vec4 t = uTouch[i]; if (t.z <= 0.0 && t.w <= 0.0) continue; vec2 d = p + uMid - t.xy; float r2 = dot(d, d), g = exp(-r2 / 11000.0); push -= d * g * t.z * .42; press += g * t.z; broken += exp(-r2 / 14000.0) * t.w; }
        broken = min(broken, 1.0); press = min(press, 1.0);
        vec2 z = (p + push + vec2(0, uScroll * .22)) / uScale;
        // which region of the crystal this is
        vec2 g = z / 9.5, c = floor(g), id = vec2(0); float a = 9.0, b = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 k = c + vec2(x, y), h = hs(k); vec2 d = abs(k + h - g); float m = max(d.x, d.y) * .75 + .25 * (d.x + d.y); if (m < a) { b = a; a = m; id = k; } else b = min(b, m); }
        vec2 lean = hs(id + 4.4) * 2.0 - 1.0; float edge = smoothstep(0.0, .14, b - a), turn = h1(id + 8.8) * 1.05, ca = cos(turn), sa = sin(turn); mat2 R = mat2(ca, sa, -sa, ca);
        vec2 zz = R * z; float open = 1.0 + press * .0;
        vec4 h = hexa(zz); vec2 jit = (hs(h.zw + 3.0) - .5) * broken * .30 + broken * .05 * sin(uTime * 2.0 + h.zw * 3.0); vec2 e = h.xy - jit; float r = length(e), rad = .485 - .05 * press - broken * (.13 + .10 * h1(h.zw + 5.0));
        vec4 h2 = hexa(zz + vec2(.5, .2886)); float r2 = length(h2.xy);           // the sheet below, seen through the gaps
        // Bragg: wavelength from the size of the spheres and the angle
        float ang = sin(dot(lean, uLean)) * .55 + (h1(id + 2.2) - .5) * .22, wl = uNm * (2.37 + .56 * (h1(id + 6.1) - .5)) * sqrt(max(.2, 1.0 - .55 * ang * ang - .10 * max(0.0, ang))) + press * 150.0 + 16.0 * sin(z.x * .35 + z.y * .22);
        float glint = pow(.5 + .5 * cos((dot(lean, vec2(.7, .4)) - dot(uLean, vec2(.9, .7)) + .12 * sin(dot(z, lean) * .16 + uTime * .5)) * 1.9), 2.0);
        float order = 1.0 - broken; vec3 fire = colour(wl) * (.36 + .95 * glint) * order * smoothstep(745.0, 690.0, wl) * smoothstep(385.0, 420.0, wl);
        float wave = .72 + .28 * sin(dot(zz, vec2(1.3, .75)) * 1.05 - uTime * 1.6); fire *= wave;
        vec3 milk = vec3(.34, .37, .42) * (broken * .55) + vec3(.035, .05, .085);
        // one glass sphere
        float aa = min(fwidth(r) * 1.1, .09); vec3 n = vec3(e / rad, 0); n.z = sqrt(max(0.0, 1.0 - dot(n.xy, n.xy))); n.xy = n.xy * R; float ins = smoothstep(rad + aa, rad - aa, r);
        float rimL = pow(1.0 - n.z, 2.2), core = pow(n.z, 1.5), spec = pow(max(0.0, dot(n, normalize(vec3(-.45, -.55, .72)))), 60.0), under = pow(max(0.0, dot(n, normalize(vec3(.5, .55, .55)))), 5.0);
        vec3 ball = fire * (.34 + .85 * under + .55 * rimL) + milk * (.4 + .9 * core * .6 + .6 * rimL) + (fire * .5 + .5) * spec * .95 + vec3(.55, .7, 1.0) * rimL * .10;
        vec3 deep = fire * .42 * smoothstep(.5, .1, r2) + milk * .3; vec3 col = mix(deep, ball, ins) * mix(.55, 1.0, edge);
        col = mix(col, (fire * .62 + milk * .7) * mix(.7, 1.0, edge), smoothstep(7.0, 3.0, uScale));   // from far away the spheres melt into one colour
        col += colour(wl) * press * .35 * order * ins; col = 1.0 - exp(-col * 1.7);
        vec2 u = PX; vec2 cd = max(abs(u - uCalm.xy) - uCalm.zw, 0.0); float quiet = 1.0 - smoothstep(0.0, 90.0, length(cd)); col *= 1.0 - .80 * quiet; col *= 1.0 - .35 * smoothstep(.5, 1.1, length(v));
        o = vec4(col * uIn, uIn); }`);

    // ---------- the parcel paper: uFold.x bottom flap, .y top flap, .z the two sides, .w the wax ----------
    const parcel = prog(LIGHT + SUN + `in vec2 q; uniform sampler2D uPaper; uniform vec4 uBox, uFold; uniform float uOver, uShadow, uBand, uTurn;
      float box(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
      vec4 acc; void put(vec3 c, float a){ acc = vec4(mix(acc.rgb, c, a), a + acc.a * (1.0 - a)); }
      vec3 sheet(vec2 p, float tilt, float back, vec2 at){ vec4 t = texture(uPaper, p / 520.0 + back * .3), t2 = texture(uPaper, p.yx / 210.0); vec3 n = normalize(vec3((t.rg - .5) * .95 + (t2.rg - .5) * .42, 1.0)); n = normalize(n + vec3(0, tilt, 0)); float k = side(at); vec3 c = vec3(0);
        for (int i = 0; i < 2; i++) { vec3 L; float s; if (uPool[i].x > .5) { L = normalize(vec3(-.62, -.52, .62)); s = sun(at, uPos[i].xy, uPool[i].y); } else { vec3 d = vec3(uPos[i].xy - at, uPos[i].z); L = normalize(d); float e = length(d.xy) / uPool[i].y; s = 1.0 / pow(1.0 + e * e, 1.35); }
          c += (i == 0 ? 1.0 - k : k) * (uRoom[i] * 1.02 + uCol[i] * s * max(dot(n, L), 0.0) / max(L.z, .5)); }
        return c * mix(vec3(.80, .89, .97), vec3(.93, .82, .64), back) * (.97 + .05 * t2.a); }
      void main(){
        vec2 p = q * uBox.zw, at = uBox.xy + p; p = mat2(cos(uTurn), -sin(uTurn), sin(uTurn), cos(uTurn)) * p; p += 1.6 * sin(p.yx / 61.0) + .8 * sin(p.yx / 23.0); vec2 H = uBox.zw * .80; acc = vec4(0); float hw = mix(H.x, H.x * .52, uFold.z > .5 ? 1.0 : 0.0); float band = H.y * uBand, flap = H.y - band;
        float top = uFold.y < .5 ? H.y : band, bot = uFold.x < .5 ? H.y : band; 
        if (uOver < .5) {
                    vec2 half_ = vec2(uFold.z > 0.0 ? H.x * .52 + (H.x * .48) * max(0.0, cos(uFold.z * 3.14159)) : H.x, 0.0); float y0 = -(uFold.y > 0.0 ? band + flap * max(0.0, cos(uFold.y * 3.14159)) : H.y), y1 = uFold.x > 0.0 ? band + flap * max(0.0, cos(uFold.x * 3.14159)) : H.y;
          vec2 mid = vec2(0, (y0 + y1) * .5), hs = vec2(half_.x, (y1 - y0) * .5); float sh = box(p - mid - vec2(11, 15), hs - 5.0), lift = 1.0 + uFold.z; put(vec3(.03, .04, .08), .46 * smoothstep(30.0 * lift, -8.0, sh)); float in_ = step(abs(p.x), half_.x) * step(y0, p.y) * step(p.y, y1); float cr = exp(-pow(abs(p.y) - band, 2.0) / 5.0) * sign(abs(p.y) - band) * sign(p.y) * .5 + exp(-pow(abs(p.x) - H.x * .52, 2.0) / 5.0) * sign(p.x) * .0; put(sheet(p, cr, 0.0, at), in_);
        } else {
          float w = uFold.z > 0.0 ? H.x * .52 + (H.x * .48) * max(0.0, cos(uFold.z * 3.14159)) : H.x;
          for (int i = 0; i < 2; i++) { float f = i == 0 ? uFold.x : uFold.y, s = i == 0 ? 1.0 : -1.0; if (f <= .5) continue; float c = -cos(f * 3.14159), y = band - s * p.y, len = flap * c, lift = 1.0 - c;
            float ins = step(0.0, y) * step(y, len) * step(abs(p.x), w); put(vec3(.02, .03, .06), .5 * step(0.0, y) * smoothstep(len + 12.0 + 60.0 * lift, len, y) * step(len, y) * step(abs(p.x), w)); put(sheet(vec2(p.x, y / max(c, .02)) + float(i) * 300.0, s * lift * -.9, 1.0, at) * (1.0 - .22 * lift), ins); }
          if (uFold.z > .5) for (int i = 0; i < 2; i++) { float s = i == 0 ? 1.0 : -1.0, c = -cos(uFold.z * 3.14159), x = H.x * .52 - s * p.x, len = H.x * .48 * c, lift = 1.0 - c; float ins = step(0.0, x) * step(x, len) * step(abs(p.y), band); put(vec3(.02, .03, .06), .45 * smoothstep(len + 10.0 + 50.0 * lift, len, x) * step(len, x) * step(abs(p.x), H.x * .52) * step(abs(p.y), band)); put(sheet(vec2(p.y, x / max(c, .02)) + 700.0 + float(i) * 210.0, lift * .5, 1.0, at) * (1.0 - .2 * lift), ins); }
          if (uFold.w > .001) { vec2 e = (p - vec2(0, band * .42)) / (H.y * .15); float a = atan(e.y, e.x), r = length(e) / (.35 + .65 * uFold.w), edge = 1.0 + .07 * sin(a * 3.0 + 1.0) + .05 * sin(a * 7.0); float in_ = smoothstep(edge, edge - .05, r); float bev = smoothstep(edge - .30, edge - .06, r) - smoothstep(.62, .56, r) * .0; vec2 d = normalize(e + 1e-4); 
            float ringd = smoothstep(.70, .64, r) ; float l = dot(d, normalize(vec2(-.6, -.6))); vec2 m = e * 1.7; float stem = min(min(box(m - vec2(-.42, 0), vec2(.045, .42)), box(m - vec2(-.06, 0), vec2(.045, .42))), box(m - vec2(-.24, 0), vec2(.16, .045))); vec2 vv = m - vec2(.42, 0); stem = min(stem, abs(abs(vv.x) * .93 - (.42 - vv.y) * .30) - .045 + step(.42, abs(vv.y)) * .4);
            float g = smoothstep(.03, -.02, stem); put(vec3(.02, .02, .04), .4 * smoothstep(edge + .3, edge - .1, length(e - vec2(.14, .2)))); vec3 wax = vec3(.60, .060, .075) * (.75 + .5 * bev * l + .35 * (smoothstep(.72, .66, r) - smoothstep(.66, .58, r)) * -l) + vec3(1., .75, .7) * pow(max(0.0, l * bev), 6.0) * .5; wax *= 1.0 - .38 * g; put(wax, in_ * min(1.0, uFold.w * 4.0)); } }
        o = acc; }`, QUAD);

    // ---------- the lamp, the candle, its smoke ----------
    const flame = prog(`in vec2 q; uniform float uLive, uSmoke, uKind;
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.0), f.x), f.y); }
      void main(){ vec2 p = q; o = vec4(0); float r = length(p - vec2(0, .1));
        if (uKind > .5) {                         // a candle in a brass dish, from a little above
          vec2 d = p - vec2(0, .34); float dish = length(d * vec2(1.0, 1.16)); vec3 brass = vec3(.55, .36, .13) * (.35 + .9 * smoothstep(.46, .30, dish) * smoothstep(.20, .34, dish) + .5 * max(0.0, -d.y * 2.0)) ; brass += vec3(1., .75, .4) * .55 * smoothstep(.03, 0.0, abs(dish - .43)) * (.3 + max(0.0, -d.y * 2.4)) * uLive;
          float sh = smoothstep(.75, .35, length((d - vec2(.0, .08)) * vec2(1., 1.6))) * .5; o = vec4(vec3(.01), sh); float a = smoothstep(.47, .455, dish); o = mix(o, vec4(brass * (.35 + .65 * uLive), 1), a);
          vec2 w = p - vec2(0, .24); float wx = abs(w.x) - .115, cap = length(w * vec2(1.0, 1.22)) / .118, body = step(wx, 0.0) * step(0.0, w.y) * step(length((w - vec2(0, .13)) * vec2(1.0, 1.22)) * step(.13, w.y), .118) * step(w.y, .25); vec3 wax = vec3(.80, .66, .48) * (.35 + .65 * sqrt(max(0.0, 1.0 - w.x * w.x / .0139))) * (.30 + .55 * uLive); o = mix(o, vec4(wax, 1), body);
          vec3 top_ = mix(vec3(.93, .82, .64) * (.30 + .75 * uLive), mix(vec3(.42, .36, .30), vec3(1.0, .80, .42), uLive), smoothstep(.86, .60, cap)); top_ += uLive * .35 * vec3(1., .7, .3) * exp(-cap * cap * 3.0); o = mix(o, vec4(top_, 1), smoothstep(1.03, .97, cap)); w = vec2(1);
          float wick = step(abs(p.x), .010) * step(.17, p.y) * step(p.y, .245); o = mix(o, vec4(.03, .02, .02, 1), wick);
          float sway = uLive * (.035 * sin(uTime * 7.0) + .02 * sin(uTime * 17.0)), y = (.225 - p.y) / .36; float x = p.x - sway * y * y * 1.6; float wd = .078 * sqrt(max(0.0, y)) * (1.0 - y) * 2.55 * (1.0 + .08 * sin(uTime * 11.0)); float f = smoothstep(wd, wd * .35, abs(x)) * step(0.0, y) * step(y, 1.0) * uLive;
          vec3 fc = mix(vec3(1.0, .52, .12), vec3(1.0, .93, .72), smoothstep(.95, .25, y + abs(x) * 4.0)); fc = mix(vec3(.25, .4, 1.0) * .7, fc, smoothstep(.02, .22, y)); o = o * (1.0 - f) + vec4(fc * f, f);
          float glow = uLive * exp(-dot(p, p) * 9.0) * .42; o.rgb += vec3(1., .55, .2) * glow; 
        } else { float hot = exp(-r * r * 60.0), halo = exp(-r * r * 7.0) * .35; float shade_ = smoothstep(.40, .385, r) * smoothstep(.17, .20, r); vec3 en = vec3(.10, .17, .15) * (.8 + 1.6 * max(0.0, dot(normalize(p - vec2(0, .1) + 1e-4), vec2(-.6, -.7)))) + vec3(1., .8, .45) * .5 * smoothstep(.24, .18, r); float sh = .45 * smoothstep(.62, .34, length(p - vec2(.05, .2))); o = vec4(vec3(0), sh); o = mix(o, vec4(en, 1), shade_); vec3 bulb = vec3(1.0, .86, .58) * smoothstep(.205, .16, r); o = mix(o, vec4(bulb + hot * .3, 1), smoothstep(.20, .19, r)); o.rgb += vec3(1., .72, .36) * halo * .6; }
        if (uSmoke > 0.0) { float y = (.2 - p.y); float w = .02 + y * .10, x = p.x + (ns(vec2(y * 3.5 - uTime * 1.1, 1.0)) - .5) * y * .75; float s = exp(-x * x / (w * w)) * smoothstep(0.0, .06, y) * smoothstep(1.15, .5, y) * smoothstep(1.4, .5, uSmoke) * smoothstep(-.0, .12, 1.3 * uSmoke - y * .7) * (.5 + .5 * ns(vec2(x * 9.0, y * 6.0 - uTime * 2.0))); o = o * (1.0 - s * .5) + vec4(vec3(.62, .68, .78) * s * .5, s * .5); } }`, QUAD);

    // ---------- the dealer's tweezers, half in the shade ----------
    const tool = prog(`in vec2 q; uniform vec4 uBox; uniform vec3 uKey, uSoft; uniform float uTurn;
      void main(){ vec2 p = q * uBox.zw / uBox.z; float c = cos(uTurn), s = sin(uTurn); p = mat2(c, -s, s, c) * p; o = vec4(0); float t = clamp((p.x + .92) / 1.84, 0.0, 1.0);   // t: 0 at the tips, 1 where the arms join
        for (int k = 0; k < 2; k++) { vec2 z = k == 0 ? p - vec2(.02, .05) : p; float tt = clamp((z.x + .92) / 1.84, 0.0, 1.0); float gap = .052 * sin(pow(tt, .8) * 3.1416) + .010 * (1.0 - tt), wd = mix(.006, .040, smoothstep(0.0, .62, tt)) * (1.0 - .35 * smoothstep(.8, 1.0, tt)); float on = step(-.92, z.x) * step(z.x, .92); float y = abs(z.y) - gap; float soft = k == 0 ? .030 : .0032; float a = smoothstep(wd + soft, wd - soft, abs(y)) * on;
          if (k == 0) o = vec4(vec3(.02, .03, .07) * .5 * a, .5 * a); else { float e = y / wd; float line = .5 + .5 * sin(z.x * 9.0 + z.y * 20.0); vec3 st = uSoft * (.40 + .22 * line) + uKey * (.75 * exp(-pow((e + .35) * 3.2, 2.0)) + .10) ; st *= mix(1.0, .72, step(0.0, z.y)); float knurl = smoothstep(.45, .5, tt) * smoothstep(.72, .67, tt); st *= 1.0 - .35 * knurl * step(.5, fract(z.x * 34.0)); o = mix(o, vec4(st, 1), a); } } }`, QUAD);

    // ---------- the fingerprint: the colour a stone shows from every side, drawn as a ring ----------
    const print = prog(`in vec2 q; uniform sampler2D uRing; uniform vec4 uBox; uniform float uLeanA, uInk; uniform vec3 uText;
      void main(){ float r = length(q), a = fract(atan(q.y, q.x) / 6.2831853), n = 120.0, c = (floor(a * n) + .5) / n; vec4 t = texture(uRing, vec2(c, .5)); float w = abs(fract(a * n) - .5) / n * 6.2831853 * r * uBox.z, aa = 1.0; float len = .75 + .235 * t.a; vec2 px = vec2(uBox.z);
        float seen = step(.004, max(t.r, max(t.g, t.b))); float bar = smoothstep(2.0, 1.0, w) * smoothstep(.745, .75, r) * smoothstep(len + .006, len, r) * seen; float dot_ = smoothstep(1.7, .7, length(vec2(w, (r - .745) * uBox.z))) * .55; o = vec4(uText * dot_, dot_); o = mix(o, vec4(t.rgb, 1), bar);
        float d = abs(fract(a - uLeanA + .5) - .5) * 6.2831853 * r * uBox.z; float tip = smoothstep(1.0, 0.0, max(d - (r - .655) * uBox.z * .55, (.655 - r) * uBox.z)) * step(r, .70); o = mix(o, vec4(uText, 1), tip * uInk); }`, QUAD);

    // ---------- headlines cut out of opal ----------
    const inlay = prog(LIGHT + `in vec2 q; uniform sampler2D uMask, uT; uniform vec4 uBox; uniform vec3 uSpin, uHand; uniform vec2 uHue, uTexel; uniform float uPale, uAlpha;
      void main(){ vec2 u = q * .5 + .5; float m = texture(uMask, u).r; if (m < .01) { o = vec4(0); return; }
        float l = textureLod(uMask, u - vec2(uTexel.x, 0) * 2.0, 1.6).r, r = textureLod(uMask, u + vec2(uTexel.x, 0) * 2.0, 1.6).r, t = textureLod(uMask, u - vec2(0, uTexel.y) * 2.0, 1.6).r, b = textureLod(uMask, u + vec2(0, uTexel.y) * 2.0, 1.6).r; vec2 n = vec2(l - r, t - b);
        vec2 p = PX, h = p - uHand.xy; float near = exp(-dot(h, h) / 26000.0) * uHand.z; vec2 lean = uSpin.xy + n * .55 + normalize(h + .01) * near * .9;
        vec4 g = texture(uT, (q * uBox.zw + uBox.zw) / 330.0 + lean * .035), f = texture(uT, (q * uBox.zw).yx / 120.0 - lean * .05); vec2 fac = (g.rg - .5) * 1.5 + (f.rg - .5) * .5; float hit = exp(-dot(fac - lean * 1.5 + vec2(-.12, .10), fac - lean * 1.5 + vec2(-.12, .10)) * mix(5.5, 3.0, near)) * (.75 + .9 * near);
        vec3 fire = colour(uHue.x + (g.b - .5) * 2.4 * uHue.y - 60.0 * dot(lean, lean)) * hit; float li = dot(n, normalize(vec2(-.6, -.7)));
        vec3 dark = vec3(.030, .060, .135) + fire * vec3(.62, .40, .85) * .82 + max(0.0, li) * vec3(.42, .50, .62) - max(0.0, -li) * .03; float lum = dot(dark, vec3(.21, .72, .07)); dark *= min(1.0, .26 / max(lum, .01));
        vec3 pale = vec3(.93, .90, .84) * (1.0 - .30 * hit) + fire * .42 + li * .16; pale = max(pale, vec3(.52));
        vec3 c = mix(dark, pale, uPale); float a = m * uAlpha; o = vec4(c * a, a); }`, QUAD);

    return { gl, T2, bind, texture, cut, sample, quad, bench, stone, inside, parcel, tool, flame, print, inlay, paper, gobo };
  };
})();
