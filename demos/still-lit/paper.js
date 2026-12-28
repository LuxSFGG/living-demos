/* paper.js - a small theatre for cut paper.
   Every sheet is flat triangles. Next to its colour each pixel stores how HIGH its sheet lies above the backing, and a second pass
   walks over those heights towards each light. So every sheet shadows every other one, from any light, without blurring any layer. */
(() => {
  'use strict';
  const STRIDE = 24, MAXV = 26000, MAXI = 78000;

  /* ---- shaders ---- */
  const VS_SHEET = `precision highp float;
  layout(location=0) in vec2 p; layout(location=1) in vec2 q; layout(location=2) in vec4 c; layout(location=3) in vec4 m; layout(location=4) in float o;
  uniform vec4 V; out vec2 vq; out vec4 vc; out vec4 vm;
  void main(){ vq=q; vc=c; vm=m; gl_Position=vec4(p*V.xy+V.zw, 1.-o/2048., 1.); }`;
  // colour + height; paper grain, light of its own, how much light comes through
  const FS_SHEET = `precision highp float; in vec2 vq; in vec4 vc; in vec4 vm; uniform sampler2D F;
  layout(location=0) out vec4 a; layout(location=1) out vec4 b;
  void main(){ vec4 f=texture(F, vq/420.+vm.z*vec2(7.31,3.77)); vec3 c=vc.rgb; float l=dot(c,vec3(.33));
    float g=(f.r-.5)*(.86-.42*l)+(f.b-.5)*.17; c*=1.+g*(1.-vc.a*.7);
    a=vec4(c, vm.x); b=vec4(f.g, vc.a, vm.y, vm.w); }`;
  const VS_FULL = `precision highp float; out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); u=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  // Heights are 0..1 for 0..255 units. P = units per texture axis.
  const FS_SHADE = `precision highp float; in vec2 u; out vec4 o; uniform sampler2D A; uniform vec2 P; uniform vec3 K; uniform vec4 L; uniform vec4 J; uniform float T;
  float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
  void main(){ float h=texture(A,u).a*255., j=ign(gl_FragCoord.xy+T), s=0., z=0.;
    vec2 at=vec2(u.x,1.-u.y)*P+J.xy;                             // position in the world, y down
    // the key light: from a direction (K.xy, K.z = rise per unit), or during a flash from the bolt
    vec2 d=normalize(K.xy); float rise=K.z;
    for(int i=0;i<11;i++){ float t=(float(i)+j)*(float(i)+j)*.48+.9; float H=texture(A,u+vec2(d.x,-d.y)*t/P).a*255.; float r=H-h-t*rise; s=max(s, smoothstep(0.,2.+t*.50,r)*(1.-t/62.)); }
    // the lamp: walk from here to the flame
    if(L.w>.01){ vec2 w=L.xy-at; float D=length(w); vec2 e=w/max(D,1.); float far=min(D*.92, 230.), up=(L.z-h)/max(D,1.); 
      if(D<900.) for(int i=0;i<12;i++){ float q=(float(i)+j)/12.; float t=q*q*far+1.5; float H=texture(A,u+vec2(e.x,-e.y)*t/P).a*255.; float r=H-(h+t*up); z=max(z, smoothstep(0.,2.+t*.13,r)); } }
    o=vec4(s,z,0.,h/255.); }`;
  const VS_GLOW = `precision highp float; layout(location=0) in vec4 g; layout(location=1) in float s; uniform vec4 V; uniform vec2 S; out vec2 v; out float k;
  void main(){ vec2 c=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1); v=c; k=s; gl_Position=vec4((g.xy+c*vec2(g.z,g.w))*V.xy+V.zw,0.,1.); }`;
  const FS_GLOW = `precision highp float; in vec2 v; in float k; out vec4 o; void main(){ float r=dot(v,v); float e=max(0.,1.-r); o=vec4(0.,0.,k*e*e*(.35+.65*e*e*e),0.); }`;
  const FS_LIGHT = `precision highp float; in vec2 u; out vec4 o; uniform sampler2D A,B,S; uniform vec2 P,R,Z; uniform vec4 J,L,N; uniform vec3 K,KC,LC,NC,FC,HC; uniform float AM,VG,FL,RK,T; uniform vec2 BP;
  float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  const float L4=165.;
  void main(){
    vec4 a=texture(A,u), b=texture(B,u); float h=a.a*255.; vec2 at=vec2(u.x,1.-u.y)*P+J.xy;
    // shadows were worked out at half size: take the ones that belong to this sheet
    vec3 s=vec3(0.); float w=0.;
    for(int i=0;i<9;i++){ vec2 k=vec2(float(i%3)-1.,float(i/3)-1.); vec4 t=texture(S,u+k*Z*1.05); float g=exp(-abs(t.a*255.-h)*.9)*(1.-.17*dot(k,k))+1e-4; s+=t.rgb*g; w+=g; } s/=w;
    vec2 px=J.z/P;                                                // about one screen point
    vec2 kd=normalize(K.xy), sd=N.xy-at; float sr=length(sd); sd/=max(sr,1.); vec2 ld=L.xy-at; float lr=length(ld); ld/=max(lr,1.);
    #define E(d) clamp((h-texture(A,u+vec2(d.x,-d.y)*px).a*255.)*.16,0.,1.)
    float ek=E(kd), eb=E(-kd), es=E(sd), el=L.w>.01?E(ld):0.;
    vec3 c=a.rgb*a.rgb; vec3 pal=mix(c, vec3(dot(c,vec3(.33))), .25)*.6+.4*c+vec3(.10,.095,.085);
    float grain=(texture(B,u+vec2(ld.x,-ld.y)*px).r-b.r)*RK;
    float sh=1.-s.r*.90;
    vec3 lit=KC*(AM+(1.-AM)*sh)*(1.-.34*eb);
    float glow=exp(-pow(sr/N.z,1.5));
    lit+=NC*N.w*glow*(.45+.55*sh);
    vec3 thru=NC*N.w*b.b*(.25+1.5*exp(-sr/(N.z*.8)));             // sun through the sheet itself
    vec3 r=c*lit+c*thru;
    // the lamp
    float up=clamp((L.z-h)/46.+.62,.10,1.15); float fall=1./(1.+pow(lr/L4,2.))+.09*exp(-lr/360.);
    float ls=1.-s.g*.93;
    r+=(c+.012)*LC*L.w*fall*up*ls*(1.+grain); r+=c*LC*L.w*b.b*1.1*exp(-lr/120.);
    // small far lamps, already added up at half size
    r+=((c+.03)*3.2+.17)*LC*s.b*smoothstep(136.,124.,h);
    // a flash
    r+=min(c,vec3(.30))*FC*FL*(.05+.95*sh)*(.30+.70*exp(-length(BP-at)/420.));
    // cut edges: the paper's own thickness catches each light
    float lip=mix(.55,1.25,texture(B,u*1.7).r);                    // a cut edge is never one even line
    r+=pal*lip*(KC*ek*sh*.26 + NC*N.w*es*3.2*exp(-sr/(N.z*1.05)) + LC*L.w*el*ls*fall*2.6 + FC*FL*ek*1.5);
    r=mix(r, c*(.98+1.9*b.g*b.b*b.b), b.g*b.a);                           // things that shine by themselves
    r+=LC*L.w*HC.x*(exp(-pow(lr/40.,1.2))*.30+exp(-lr/105.)*.10); // lamp light hanging in wet air
    r+=NC*N.w*HC.y*exp(-sr/(N.z*.75))*.10;
    if(FL>.01) r+=FC*FL*exp(-length((BP-at)*vec2(1.,.42))/70.)*.22;   // air around the bolt
    vec2 q=u-.5; r*=1.-VG*smoothstep(.12,.62,dot(q,q)*1.25);
    r=r*(1.+r*.10)/(1.+r*.34);                                    // soft shoulder, blacks stay black
    o=vec4(sqrt(max(r,0.))+(hash(gl_FragCoord.xy+T)-.5)/200.,1.); }`;

  /* ---- pulp: fibres drawn once, tiling ---- */
  function pulp() {
    const n = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c.getContext('2d', { willReadFrequently: true }); };
    let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, a = mk(), b = mk();
    a.fillStyle = b.fillStyle = 'rgb(128,128,128)'; a.fillRect(0, 0, n, n); b.fillRect(0, 0, n, n);
    for (let i = 0; i < 5200; i++) {
      const x = R() * n, y = R() * n, t = R() * 3.14, l = 3 - Math.log(R() + 1e-6) * 5.5, v = 128 + (R() + R() - 1) * 92 | 0, w = .5 + R() * .7;
      for (const c of [a, b]) {
        c.strokeStyle = `rgba(${v},${v},${v},${c === a ? .5 : .75})`; c.lineWidth = w; c.beginPath();
        for (const ox of [0, x > n - 50 ? -n : x < 50 ? n : 0]) for (const oy of [0, y > n - 50 ? -n : y < 50 ? n : 0]) { c.moveTo(x + ox, y + oy); c.quadraticCurveTo(x + ox + l * Math.cos(t), y + oy + l * Math.sin(t), x + ox + l * 1.9 * Math.cos(t + .5), y + oy + l * 1.9 * Math.sin(t + .5)); }
        c.stroke();
      }
    }
    const A = a.getImageData(0, 0, n, n), B = b.getImageData(0, 0, n, n).data, D = A.data, g = 16, N = new Float32Array(g * g).map(() => R());
    const sm = t => t * t * (3 - 2 * t), no = (x, y, k) => { x = x / n * k; y = y / n * k; const i = x | 0, j = y | 0, u = sm(x - i), v = sm(y - j), q = (a, b) => N[(b % k) * g + a % k]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { D[i] += (R() - .5) * 16; D[i + 1] = B[i] + (R() - .5) * 26; D[i + 2] = 255 * (no(x, y, 5) * .5 + no(x, y, 16) * .5); D[i + 3] = 255; }
    return A;
  }

  /* ---- geometry ---- */
  function Batch() {
    const buf = new ArrayBuffer(MAXV * STRIDE), f = new Float32Array(buf), s = new Int16Array(buf), b = new Uint8ClampedArray(buf), us = new Uint16Array(buf), idx = new Uint16Array(MAXI);
    let nv = 0, ni = 0, ord = 0; const cur = { h: 0, trans: 0, seed: 0, glow: 0 }, spans = [];
    const me = {
      buf, idx, cur,
      reset() { nv = ni = ord = 0; spans.length = 0; },
      get verts() { return nv; }, get count() { return ni; },
      // begin a sheet lying at height h
      sheet(h, seed = 0, trans = 0) { cur.h = h; cur.seed = seed; cur.trans = trans; ord++; return me; },
      v(x, y, u, v, r, g, bl, e = 0) {
        if (nv >= MAXV) return nv - 1;
        const o = nv * STRIDE; f[o >> 2] = x; f[(o >> 2) + 1] = y; s[(o >> 1) + 4] = u * 4; s[(o >> 1) + 5] = v * 4;
        b[o + 12] = r; b[o + 13] = g; b[o + 14] = bl; b[o + 15] = e * 255; b[o + 16] = cur.h; b[o + 17] = cur.trans * 255; b[o + 18] = cur.seed * 255; b[o + 19] = 255; us[(o >> 1) + 10] = ord;
        return nv++;
      },
      t(a, b_, c) { if (ni < MAXI - 3) { idx[ni++] = a; idx[ni++] = b_; idx[ni++] = c; } },
      // nearest sheets are drawn first so hidden paper costs nothing
      flip() { for (let i = 0, j = ni - 1; i < j; i++, j--) { const t = idx[i]; idx[i] = idx[j]; idx[j] = t; } },
      // convex polygon
      fan(P, c, U = P, e = 0) { const a = nv; for (let i = 0; i < P.length; i += 2) me.v(P[i], P[i + 1], U[i], U[i + 1], c[0], c[1], c[2], e); for (let i = 2; i < P.length / 2; i++) me.t(a, a + i - 1, a + i); },
      // ribbon between two lines of equal length
      band(A, B, c, e = 0, UA = A, UB = B) { const a = nv, n = A.length / 2; for (let i = 0; i < n; i++) { me.v(A[2 * i], A[2 * i + 1], UA[2 * i], UA[2 * i + 1], c[0], c[1], c[2], e); me.v(B[2 * i], B[2 * i + 1], UB[2 * i], UB[2 * i + 1], c[0], c[1], c[2], e); if (i) { const q = a + 2 * i; me.t(q - 2, q - 1, q); me.t(q - 1, q + 1, q); } } },
      // any outline, using triangles worked out beforehand
      mesh(P, T, c, U = P, e = 0) { const a = nv; for (let i = 0; i < P.length; i += 2) me.v(P[i], P[i + 1], U[i], U[i + 1], c[0], c[1], c[2], e); for (let i = 0; i < T.length; i += 3) me.t(a + T[i], a + T[i + 1], a + T[i + 2]); }
    };
    return me;
  }
  // ear clipping for outlines (only ever run once per shape, at the start)
  function ears(P) {
    const n = P.length / 2, L = [...Array(n).keys()], T = []; let ar = 0;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += P[2 * i] * P[2 * j + 1] - P[2 * j] * P[2 * i + 1]; }
    if (ar < 0) L.reverse();
    const cr = (a, b, c) => (P[2 * b] - P[2 * a]) * (P[2 * c + 1] - P[2 * a + 1]) - (P[2 * b + 1] - P[2 * a + 1]) * (P[2 * c] - P[2 * a]);
    let guard = 0;
    while (L.length > 3 && guard++ < 4000) {
      let done = false;
      for (let i = 0; i < L.length; i++) {
        const a = L[(i + L.length - 1) % L.length], b = L[i], c = L[(i + 1) % L.length]; if (cr(a, b, c) <= 0) continue;
        if (L.some(q => q !== a && q !== b && q !== c && cr(a, b, q) >= 0 && cr(b, c, q) >= 0 && cr(c, a, q) >= 0)) continue;
        T.push(a, b, c); L.splice(i, 1); done = true; break;
      }
      if (!done) L.splice(0, 1);
    }
    T.push(...L); return T;
  }
  // smooth line through control points
  function curve(P, k = 8, closed = false) {
    const n = P.length / 2, o = [], g = i => closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i));
    for (let i = 0; i < (closed ? n : n - 1); i++) for (let q = 0; q < k; q++) { const t = q / k, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (const e of [0, 1]) { const A = P[2 * a + e], B = P[2 * b + e], C = P[2 * c + e], D = P[2 * d + e]; o.push(.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t)); } }
    if (!closed) o.push(P[2 * n - 2], P[2 * n - 1]); return o;
  }

  /* ---- the stage ---- */
  function Stage(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'default', preserveDrawingBuffer: false }); if (!gl) return null;
    const pr = Live.program, sheet = pr(gl, VS_SHEET, FS_SHEET), shade = pr(gl, VS_FULL, FS_SHADE), light = pr(gl, VS_FULL, FS_LIGHT), glow = pr(gl, VS_GLOW, FS_GLOW);
    const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(), empty = gl.createVertexArray(), gv = gl.createVertexArray(), gb = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, MAXV * STRIDE, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, MAXI * 2, gl.DYNAMIC_DRAW);
    [[2, gl.FLOAT, false, 0], [2, gl.SHORT, false, 8], [4, gl.UNSIGNED_BYTE, true, 12], [4, gl.UNSIGNED_BYTE, true, 16], [1, gl.UNSIGNED_SHORT, false, 20]].forEach((a, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[0], a[1], a[2], STRIDE, a[3]); });
    gl.bindVertexArray(gv); gl.bindBuffer(gl.ARRAY_BUFFER, gb); gl.bufferData(gl.ARRAY_BUFFER, 48 * 20, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(0, 1); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(1, 1);
    const tex = (f) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, f); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
    const F = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, F); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pulp()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    let W = 0, H = 0, hw = 0, hh = 0, ms, rb = [], ta, tb, ts, fa, fb, fs; const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    const fbo = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
    function size(w, h) {
      if (w === W && h === H) return; W = w; H = h; hw = Math.ceil(w / 2); hh = Math.ceil(h / 2);
      rb.forEach(r => gl.deleteRenderbuffer(r)); [ta, tb, ts].forEach(t => t && gl.deleteTexture(t)); [ms, fa, fb, fs].forEach(f => f && gl.deleteFramebuffer(f));
      ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      rb = [gl.RGBA8, gl.RGBA8, gl.DEPTH_COMPONENT16].map((f, i) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, i < 2 ? gl.COLOR_ATTACHMENT0 + i : gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); return r; });
      ta = tex(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); tb = tex(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); ts = tex(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, hw, hh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      fa = fbo(ta); fb = fbo(tb); fs = fbo(ts);
    }
    const bind = (u, t, n) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); };
    const G = new Float32Array(48 * 5);
    // view: x0,y0 = world at the top left corner, w,h = world size shown. e = the lights.
    function draw(batch, view, e) {
      batch.flip();
      const V = [2 / view.w, -2 / view.h, -1 - 2 * view.x0 / view.w, 1 + 2 * view.y0 / view.h];
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(batch.buf, 0, batch.verts * STRIDE)); gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, batch.idx.subarray(0, batch.count));
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.viewport(0, 0, W, H); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(sheet.p); gl.uniform4fv(sheet.u.V, V); bind(sheet.u.F, F, 0); gl.drawElements(gl.TRIANGLES, batch.count, gl.UNSIGNED_SHORT, 0); gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms);
      gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fa); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.DEPTH_ATTACHMENT]);
      const J = [view.x0, view.y0, 1.35 * view.w / view.cssW, 0], P = [view.w, view.h], t = e.time * 60 % 64 | 0;
      gl.bindVertexArray(empty); gl.bindFramebuffer(gl.FRAMEBUFFER, fs); gl.viewport(0, 0, hw, hh); gl.useProgram(shade.p); bind(shade.u.A, ta, 0); gl.uniform2fv(shade.u.P, P); gl.uniform3fv(shade.u.K, e.key); gl.uniform4fv(shade.u.L, e.lamp); gl.uniform4fv(shade.u.J, J); gl.uniform1f(shade.u.T, 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const n = Math.min(48, e.far.length); if (n) {
        for (let i = 0; i < n; i++) G.set(e.far[i], i * 5);
        gl.bindVertexArray(gv); gl.bindBuffer(gl.ARRAY_BUFFER, gb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, G.subarray(0, n * 5)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.colorMask(false, false, true, false); gl.useProgram(glow.p); gl.uniform4fv(glow.u.V, V); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); gl.bindVertexArray(empty);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(light.p); const u = light.u; bind(u.A, ta, 0); bind(u.B, tb, 1); bind(u.S, ts, 2);
      gl.uniform2fv(u.P, P); gl.uniform2f(u.Z, 1 / hw, 1 / hh); gl.uniform4fv(u.J, J); gl.uniform4fv(u.L, e.lamp); gl.uniform4fv(u.N, e.sun); gl.uniform3fv(u.K, e.key); gl.uniform3fv(u.KC, e.keyCol); gl.uniform3fv(u.LC, e.lampCol); gl.uniform3fv(u.NC, e.sunCol); gl.uniform3fv(u.FC, e.flashCol); gl.uniform3fv(u.HC, e.haze); gl.uniform1f(u.AM, e.ambient); gl.uniform1f(u.VG, e.vignette); gl.uniform1f(u.FL, e.flash); gl.uniform1f(u.RK, e.rake); gl.uniform1f(u.T, t); gl.uniform2fv(u.BP, e.bolt);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { gl, size, draw };
  }
  window.Paper = { Stage, Batch, ears, curve };
})();
