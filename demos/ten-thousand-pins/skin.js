/* Ten Thousand Pins: everything that is drawn. The canvas lies OVER the page: below the drawing it only lights and shades what is there,
   so the words look as if they were in the skin. Positions are page pixels, y downwards; body shapes are in units of half a drawing. */
(() => {
  'use strict';
  const BODY = `uniform vec2 uView, uMid, uPan; uniform float uHalf, uTime, uBreath; uniform vec4 uW; uniform vec3 uPoke;
    float g1(float x){ return exp(-x * x); }
    float bent(vec2 a){ float p = g1((a.x * .5 + a.y * .87) / .56) * smoothstep(-.5, .9, -a.x * .87 + a.y * .5), q = g1((a.x * .64 - a.y * .77) / .54) * smoothstep(-.5, .9, -a.x * .77 - a.y * .64); return log(exp(p * 7.0) + exp(q * 7.0) - 1.0) / 7.0; }   // two halves of a bent arm
    // Height of the body under the drawing: back, forearm, shoulder, elbow. uW says how much of each.
    float body(vec2 s){ float h = 0.0;
      if (uW.x > .002) { float up = 1.0 + .20 * uBreath, ax = abs(s.x);
        h += uW.x * (.30 * up * exp(-pow((ax - .66 + .10 * s.y) / .40, 2.0) - pow((s.y + .10) / .72, 2.0)) + .09 * exp(-pow((ax - .34 - .16 * (s.y + .5)) / .10, 2.0) - pow((s.y - .02) / .55, 2.0)) - .080 * g1(s.x / .19) * smoothstep(-1.5, -.4, s.y) + .012 * g1(s.x / .08) * (.5 + .5 * cos(s.y * 15.0)) * smoothstep(-.3, .4, s.y) + .26 * exp(-pow((s.y + 1.35) / .55, 2.0) - s.x * s.x * .5) - .20 * pow(ax / 1.35, 4.0) / (1.0 + .10 * pow(ax / 1.35, 4.0))); }
      if (uW.y > .002) { float d = s.x * .96 + s.y * .22, l = s.y * .96 - s.x * .22, w = 1.24 - .15 * l; h += uW.y * (.66 * (1.0 - pow(min(abs(d) / w, 1.0), 2.8)) + .024 * g1((d + .16) / .10) * smoothstep(-.6, .9, l) + .020 * g1((d - .10) / .09) * smoothstep(-.2, 1.1, l) + .013 * g1((d + .44 - .10 * sin(l * 2.3 + .5)) / .045) + .012 * g1((d - .42 - .13 * sin(l * 1.7 + 2.0)) / .040) + .010 * g1((d + .20 - .30 * l) / .036) * smoothstep(.75, .3, abs(l + .3)) + .03 * uBreath * g1(d / .5)); }
      if (uW.z > .002) { vec2 q = s - vec2(-.10, -.12); float r = length(q * vec2(1.0, .88)); h += uW.z * (.86 * exp(-r * r * .72) - .10 * g1((s.x - .55 - .5 * s.y) / .16) * smoothstep(.0, .9, s.y) + .10 * exp(-pow((s.y + 1.0) / .16 + s.x * 1.2, 2.0)) + .03 * uBreath); }
      if (uW.w > .002) { float r = length(s - vec2(.02, .05)); vec2 a = s - vec2(.02, .05); float arm = bent(a), fold = 0.0; for (int i = 0; i < 5; i++) fold += g1((a.y * .95 + .22 * a.x + .5 * a.x * a.x - (float(i) - 1.8) * .125) / .017) * (1.0 - .13 * float(i)); h += uW.w * (.40 * exp(-r * r * 1.7) + .44 * arm - .0065 * fold * exp(-a.x * a.x * 4.5) + .028 * exp(-pow((r - .24) / .13, 2.0)) * smoothstep(.0, 1.0, .5 + a.x)); }
      vec2 k = (s * uHalf + uMid - uPoke.xy) / 15.0; h -= uPoke.z * .035 * exp(-dot(k, k)); return h; }
    vec2 slope(vec2 s){ const float e = .012; float h = body(s); return vec2(body(s + vec2(e, 0)) - h, body(s + vec2(0, e)) - h) / e; }
    vec2 wrap(vec2 q){ const float e = .07; return q - .055 * vec2(body(q + vec2(e, 0)) - body(q - vec2(e, 0)), body(q + vec2(0, e)) - body(q - vec2(0, e))) / (2.0 * e); }        // the drawing bulges with what it is drawn on
    `;
  const HASH = `float hash(float n){ return fract(sin(n * 12.9898) * 43758.5453); } vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }`;

  window.Skin = gl => {
    const T2 = gl.TEXTURE_2D, FULL = `out vec2 v; void main(){ v = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(v * 2.0 - 1.0, 0, 1); }`, none = gl.createVertexArray();
    const full = () => { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    const tile = (w, h, data) => { const t = gl.createTexture(); gl.bindTexture(T2, t); gl.texStorage2D(T2, 10, gl.RGBA8, w, h); if (data) gl.texSubImage2D(T2, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; };

    // the fine grain of skin, drawn once into a repeating tile: slope (rg), blotches (b), furrows (a)
    const grain = Live.program(gl, FULL, `precision highp float; in vec2 v; out vec4 o; ${HASH}
      float cell(vec2 p, vec2 n){ vec2 g = p * n, c = floor(g), f = g - c; float a = 9., b = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 q = vec2(x, y); vec2 d = q + h2(mod(c + q, n)) - f; float m = dot(d, d); if (m < a) { b = a; a = m; } else b = min(b, m); } return smoothstep(0.0, .34, sqrt(b) - sqrt(a)); }
      float ht(vec2 p){ return cell(p, vec2(92., 78.)) * .42 + cell(p + .13, vec2(41., 33.)) * .26; }
      float ns(vec2 p, float n){ p *= n; vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(mod(i, n)).x, h2(mod(i + vec2(1, 0), n)).x, f.x), mix(h2(mod(i + vec2(0, 1), n)).x, h2(mod(i + 1., n)).x, f.x), f.y); }
      void main(){ float e = 1. / 512., h = ht(v); vec2 d = vec2(ht(v + vec2(e, 0)) - h, ht(v + vec2(0, e)) - h) * 1.6; o = vec4(clamp(d * .5 + .5, 0., 1.), ns(v, 5.) * .5 + ns(v, 11.) * .3 + ns(v, 27.) * .2, h * .8); }`);
    const micro = tile(512, 512), fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, micro, 0); gl.viewport(0, 0, 512, 512); gl.useProgram(grain.p); full(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(T2, micro); gl.generateMipmap(T2);
    // fine hair: light where it catches the light (r), its shadow (g)
    const hair = (() => { const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(n * n * 4); let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.lineCap = 'round';
      const list = Array.from({ length: 150 }, () => [rnd() * n, rnd() * n, .95 + rnd() * .3, 9 + rnd() * 13, .15 + rnd() * .35, .35 + rnd() * .65]);
      for (const [k, off] of [[1, 2.5], [0, 0]]) { x.fillStyle = '#000'; x.fillRect(0, 0, n, n); for (const [a, b, t, l, bend, s] of list) for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const X = a + ox + off, Y = b + oy + off; if (X < -40 || Y < -40 || X > n + 40 || Y > n + 40) continue; x.strokeStyle = `rgba(255,255,255,${s})`; x.lineWidth = k ? 1.5 : .9; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + Math.cos(t) * l * .5, Y + Math.sin(t) * l * .5, X + Math.cos(t + bend) * l, Y + Math.sin(t + bend) * l); x.stroke(); }
        const d = x.getImageData(0, 0, n, n).data; for (let i = 0; i < n * n; i++) out[i * 4 + k] = d[i * 4]; } c.width = c.height = 0; const t = tile(n, n, out); gl.generateMipmap(T2); return t; })();

    const skin = Live.program(gl, FULL, `precision highp float; in vec2 v; out vec4 o; ${HASH} ${BODY}
      uniform sampler2D uGrain, uHair; uniform vec3 uSkin, uLight; uniform vec4 uChill, uRed[8], uBlack; uniform float uCover, uCalmX, uBand, uMark, uHeal, uAge, uNight; uniform vec2 uMole; uniform float uStrand;
      void main(){
        vec2 p = vec2(v.x, 1.0 - v.y) * uView, s = (p - uMid) / uHalf, page = p - uMid - uPan * uHalf;
        // solid black, reached through dots that grow until they touch
        float t = (p.y - uBlack.x) / uBlack.y; if (t >= 1.0) { float k = smoothstep(uBand + 22.0, uBand, p.y) * (uCalmX > 0.0 ? smoothstep(uCalmX - 26.0, uCalmX - 8.0, p.x) : 1.0); o = vec4(vec3(.043, .027, .023) * k, k); return; } float black = 0.0;
        if (t > -.05) { vec2 g = vec2(p.x, p.y - uBlack.x) / 8.0; vec2 r2 = vec2(1.0, 1.7320508), a = mod(g, r2) - r2 * .5, b = mod(g - r2 * .5, r2) - r2 * .5, c = dot(a, a) < dot(b, b) ? a : b, id = g - c, j = h2(floor(id * 2.0 + .5)); float rad = .64 * pow(clamp(t + (j.x - .5) * .16, 0.0, 1.0), .72), d = length(c + (j - .5) * .16 * (1.0 - t)); black = smoothstep(rad + .07, rad - .07, d) * smoothstep(-.02, .06, t); black = mix(black, smoothstep(.40, .46, (32.0 - uBlack.x) / uBlack.y), smoothstep(uBand + 26.0, uBand - 2.0, p.y) * smoothstep(uMark + 44.0, uMark, p.x)); }   // the studio's name keeps a clear ground
        float cover = uCover < 0.0 ? 0.0 : smoothstep(uCover, uCover - 26.0, p.y), under = uCalmX > 0.0 ? 0.0 : smoothstep(uCover - 70.0, uCover + 50.0, p.y), calm = uCalmX > 0.0 ? smoothstep(uCalmX - 160.0, uCalmX + 30.0, p.x) * .94 : smoothstep(uCover - 10.0, uCover + 210.0, p.y) * .94; if (uCover < 0.0 && uCalmX < 0.0) calm = 0.0; if (uCalmX > 0.0) cover = smoothstep(uBand + 26.0, uBand, p.y) * smoothstep(uCalmX - 26.0, uCalmX - 8.0, p.x);
        vec2 dh = slope(s) * mix(1.0, .10, calm); vec4 m = texture(uGrain, page / 430.0), m2 = texture(uGrain, page.yx / 1300.0 + .4); vec2 fine = (m.rg - .5) * (.26 + .34 * uAge) * mix(1.0, .5, calm);
        float bumps = 0.0; if (uChill.w > .01) { float r = distance(p, uChill.xy), wave = smoothstep(uChill.z, uChill.z - 70.0, r) * smoothstep(uChill.z - 420.0, uChill.z - 160.0, r) * uChill.w; if (wave > .01) { vec2 g = page / 13.0, c = floor(g), f = g - c; vec2 near = vec2(9); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 q = vec2(x, y); vec2 d = q + .5 + (h2(c + q) - .5) * .95 - f; if (dot(d, d) < dot(near, near)) near = d; } float e = dot(near, near); fine += near * exp(-e * 13.0) * 3.2 * wave * mix(1.0, .45, calm); bumps = wave; } }
        // old skin: long soft creases
        if (uAge > .01) { vec4 w = texture(uGrain, page * vec2(1.0, 3.2) / 900.0); fine += (w.rg - .5) * .55 * uAge * mix(1.0, .4, calm); }
        vec3 n = normalize(vec3(-dh - fine, 1.0)), L = normalize(uLight); float dif = dot(n, L) / L.z, sh = .30 + .70 * dif; sh = mix(sh, clamp(sh, .90, 1.07), calm); under = max(under, smoothstep(uBand + 60.0, uBand - 16.0, p.y) * smoothstep(uMark + 150.0, uMark, p.x)); sh = clamp(sh, mix(.16, .76, under), mix(1.42, 1.18, under));
        float deep = 1.0 - smoothstep(.12, .42, dot(uSkin, vec3(.3, .6, .1))); sh = mix(sh, max(sh, .62 + .38 * sh), deep) * (1.0 + .42 * deep * (1.0 - calm) * exp(-pow(length(s) / 1.25, 4.0)));
        if (uW.y > .002) { float d = s.x * .96 + s.y * .22, w = 1.24 - .15 * (s.y * .96 - s.x * .22), off = abs(d) - w; sh *= 1.0 - uW.y * (1.0 - max(calm, under * .7)) * max(.62 * exp(-abs(off) / .035), smoothstep(-.03, .03, off) * exp(-max(off, 0.0) / .55) * (d > 0.0 ? .74 : .50)); }
        if (uW.w > .002) sh *= mix(1.0, .50 + .50 * smoothstep(.10, .52, bent(s - vec2(.02, .05)) + .55 * exp(-dot(s, s) * 1.7)), uW.w * (1.0 - max(calm, under * .85)));
        vec3 shade = pow(vec3(sh), sh < 1.0 ? vec3(.80, 1.08, 1.22) : vec3(.72, .82, .95)); shade *= 1.0 + ((m2.b - .5) * vec3(.10, .17, .19) + (m.b - .5) * vec3(.05, .07, .08)) * mix(1.0, .5, calm) - (1.0 - m.a) * .035;
        vec3 red = vec3(0); float sore = 0.0;                          // today it is red and wet; pokes are red for a moment
        if (uHeal < 1.0) { float r = length(s * vec2(1.0, 1.05)); sore = (1.0 - uHeal) * exp(-pow(r / .98, 5.0)) * (.75 + .5 * m2.b); }
        for (int i = 0; i < 8; i++) if (uRed[i].z > .01) { vec2 d = (p - uRed[i].xy) / 17.0; sore += uRed[i].z * .8 * exp(-dot(d, d)); }
        shade *= mix(vec3(1), vec3(1.05, .66, .62), min(sore, 1.0) * .62);
        if (uStrand > .01 && p.y < uMid.y) for (int i = 0; i < 9; i++) { float fi = float(i), k = hash(fi + 3.0), y = s.y + 1.55, x = -.46 + fi * .115 + (hash(fi + 9.0) - .5) * .16 + .16 * y * (.6 + .5 * k) + (.02 + .04 * y) * sin(y * (1.8 + k) + fi * 1.7) + .02 * uBreath * sin(uTime * .9 + fi) * y, len = .55 + .75 * k, d = (s.x - x) * uHalf, a = uStrand * smoothstep(len, len - .35, y); shade *= 1.0 - .20 * a * exp(-pow((d - 5.0) / 4.0, 2.0)); shade *= 1.0 - .72 * a * smoothstep(1.4, .4, abs(d) + .5 * smoothstep(len - .6, len, y)); }
        vec2 q = (p - uMole) / vec2(8.5, 7.5); float r = length(q) * (1.0 + .07 * sin(atan(q.y, q.x) * 2.0 + .8)); float mole = smoothstep(1.08, .82, r) * step(uCalmX > 0.0 ? 0.0 : p.y, uCover < 0.0 ? 1e6 : uCover); shade *= 1.0 - .22 * smoothstep(1.9, .9, length((p - uMole - vec2(3, 4)) / vec2(8.5, 7.5))) * step(p.y, uCover < 0.0 ? 1e6 : uCover); shade = mix(shade, vec3(.40, .27, .22) * (1.0 + .24 * dot(q, L.xy) + .5 * (m.a - .5) + .10 * smoothstep(.6, .0, length(q - L.xy * .5))), mole);
        vec2 hr = texture(uHair, page / 512.0).rg; float graze = mix(1.0, .5, calm); shade *= 1.0 - hr.g * .10 * graze;
        vec3 H = normalize(L + vec3(0, 0, 1)); float sp = pow(max(dot(n, H), 0.0), 34.0) * smoothstep(.0, 1.0, dif); vec3 S = vec3(1.0, .93, .85) * (sp * (.085 + .10 * deep + .34 * (1.0 - uHeal) * exp(-pow(length(s) / .95, 6.0))) * (1.0 - .8 * calm) + hr.r * (.055 + .20 * bumps) * graze * clamp(dif, 0.0, 1.0));
        shade *= mix(vec3(1), vec3(.62, .70, .92), uNight * (1.0 - calm)); float keep = min(1.0, min(shade.r, min(shade.g, shade.b))); 
        vec3 c = mix((shade - keep) * uSkin, shade * uSkin, cover) + S; float a = mix(1.0 - keep, 1.0, cover);
        c += (hash(dot(p, vec2(.131, .717))) - .5) / 160.0 * a; o = vec4(max(c, 0.0), a); o = mix(o, vec4(.043, .027, .023, 1), black); }`);

    const QUAD = `uniform vec2 uView; uniform vec4 uBox; out vec2 q; void main(){ q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; vec2 p = (uBox.xy + q * uBox.zw) / uView; gl_Position = vec4(p * vec2(2, -2) + vec2(-1, 1), 0, 1); }`;
    // the ink cap: a little steel cup
    const pot = Live.program(gl, QUAD, `precision highp float; in vec2 q; out vec4 o; uniform float uLevel, uShow, uTime; void main(){ float r = length(q), a = atan(q.y, q.x); o = vec4(0, 0, 0, .42 * smoothstep(1.0, .55, length(q - vec2(.12, .16)))); float rim = smoothstep(.78, .76, r) * smoothstep(.60, .62, r); vec2 d = q / max(r, .01); vec3 st = vec3(.46, .45, .45) * (.55 + .75 * max(0.0, dot(d, vec2(-.6, -.75)) * sign(.69 - r)) + .4 * pow(max(0.0, sin(a * 2.0 + 1.0)), 6.0)); o = mix(o, vec4(st, 1), rim);
      float in_ = smoothstep(.62, .60, r); vec3 wall = vec3(.20, .19, .19) * (.6 + .8 * max(0.0, dot(d, vec2(.6, .75)))); float ink = smoothstep(uLevel, uLevel - .03, r); vec3 c = mix(wall, vec3(.035, .024, .024) + vec3(.8, .78, .75) * smoothstep(.10, .02, abs(r - uLevel * .80)) * smoothstep(.2, .9, dot(d, vec2(-.6, -.75))) * .7, ink); o = mix(o, vec4(c, 1), in_); o *= uShow; }`);
    // the needle: steel tip, thread, a wooden handle. The tip is at the lower left corner of its box.
    const needle = Live.program(gl, QUAD, `precision highp float; in vec2 q; out vec4 o; uniform float uDip, uShow; void main(){ vec2 p = vec2(q.x + 1.0, 1.0 - q.y) * .5; o = vec4(0);
      for (int k = 0; k < 2; k++) { vec2 z = k == 0 ? p - vec2(.030 + .05 * (1.0 - uDip) + p.y * .10, -.045 - .04 * (1.0 - uDip)) : p; float l = dot(z, normalize(vec2(.62, .78))), d = dot(z, normalize(vec2(.78, -.62))); l -= k == 1 ? .035 * (1.0 - uDip) : .0; float w = l < .30 ? mix(.0012, .0065, smoothstep(0.0, .12, l)) : l < .52 ? .017 + .0016 * sin(l * 620.0) : .030 + .008 * sin((l - .52) * 5.0); float soft = k == 0 ? .016 : .0028, a = smoothstep(w + soft, w - soft, abs(d)) * step(0.0, l) * smoothstep(1.24, 1.22, l); float e = d / w;
        if (k == 0) o = vec4(0, 0, 0, .34 * a); else { float lit = .5 + .5 * sqrt(max(0.0, 1.0 - e * e)) - .32 * e; vec3 c = l < .30 ? vec3(.78, .79, .82) * lit * 1.1 : l < .52 ? mix(vec3(.55, .07, .05), vec3(.78, .16, .10), .5 + .5 * sin(l * 620.0 + d * 90.0)) * lit * 1.15 : vec3(.36, .20, .10) * lit * (1.0 + .22 * sin(d * 420.0 + sin(l * 21.0) * 3.0)) * 1.25; if (l > .52 && l < .545) c = vec3(.75, .62, .34) * lit * 1.2; o = mix(o, vec4(c, 1), a); } } o *= uShow; }`);
    return { gl, BODY, HASH, T2, full, micro, hair, skin, pot, needle };
  };
})();
