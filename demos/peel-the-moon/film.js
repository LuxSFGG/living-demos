/* film.js - the last stage of the picture (each demo keeps its own copy). The scene is drawn in real light values into a
   smooth-edged target; then come shadow in the corners, glow, rays from the sun, a little lens blur and a film-like curve. */
(() => {
  'use strict';
  const HEAD = 'precision highp float;precision highp int;\n', VS = HEAD + 'out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(u*2.-1.,0.,1.);}';
  const LIN = 'uniform vec2 nf;float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}\n';
  const AO = HEAD + `in vec2 u;out vec4 o;uniform highp sampler2D Z;uniform vec2 px,tn;uniform vec4 k;` + LIN + `
  vec3 P(vec2 q){float z=lin(textureLod(Z,q,0.).r);return vec3((q*2.-1.)*tn*z,z);}
  void main(){float z0=textureLod(Z,u,0.).r;vec3 p=P(u);if(z0>.999995||p.z>k.w){o=vec4(1.,1.,1.,1.);return;}
    vec3 r=P(u+vec2(px.x,0)),l=P(u-vec2(px.x,0)),t=P(u+vec2(0,px.y)),b=P(u-vec2(0,px.y));
    vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b,n=normalize(cross(dy,dx));if(dot(n,p)>0.)n=-n;
    float R=k.x,sr=min(R/(p.z*tn.y)*.5,.16),a=0.,g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;
    if(sr<px.y*1.2){o=vec4(1.,0.,0.,1.);}
    for(int i=0;i<NS;i++){float f=(float(i)+.5)/float(NS),q=g+float(i)*2.39996323;vec2 e=vec2(cos(q)*tn.y/tn.x,sin(q))*sr*sqrt(f)*(.35+.65*f)*1.2;vec3 v=P(u+e)-p;float vv=dot(v,v),vn=dot(v,n);float w=max(0.,1.-vv/(R*R));a+=w*w*max(0.,vn-.012*p.z*.12-R*.012)/(sqrt(vv)+R*.02);}
    a=max(0.,1.-a*k.y/float(NS)*2.4);a=pow(a,k.z);a=mix(a,1.,smoothstep(k.w*.6,k.w,p.z));float d=clamp(p.z/k.w,0.,.9999)*255.;o=vec4(a,floor(d)/255.,fract(d),1.);}`;
  const AB = HEAD + `in vec2 u;out vec4 o;uniform sampler2D A;uniform vec2 d;float D(vec4 c){return c.g+c.b/255.;}void main(){vec4 c=texture(A,u);float z=D(c),s=c.r,w=1.;for(int i=1;i<4;i++)for(int j=-1;j<2;j+=2){vec4 q=texture(A,u+d*float(i*j));float g=(1.-float(i)*.2)*max(0.,1.-abs(D(q)-z)/(z*.04+.0006));s+=q.r*g;w+=g;}o=vec4(s/w,c.gb,1.);}`;
  const DN = HEAD + `in vec2 u;out vec4 o;uniform sampler2D A;uniform vec2 px;uniform vec2 th;void main(){vec3 a=texture(A,u).rgb,s=vec3(0);float w=0.;for(int i=0;i<4;i++){vec2 e=vec2(i&1,i>>1)*2.-1.;vec3 c=min(texture(A,u+e*px).rgb,vec3(24.));float k=th.x>.0?1./(1.+max(c.r,max(c.g,c.b))):1.;s+=c*k;w+=k;}float k=th.x>0.?1./(1.+max(a.r,max(a.g,a.b))):1.;s=(s+min(a,vec3(24.))*k)/(w+k);if(th.x>0.){float l=max(s.r,max(s.g,s.b));s*=clamp((l-th.x)/max(l,1e-4),0.,1.)*(1.-th.y)+th.y;}o=vec4(s,1.);}`;
  const UP = HEAD + `in vec2 u;out vec4 o;uniform sampler2D A;uniform vec2 px;uniform float k;void main(){vec3 s=texture(A,u).rgb*4.;for(int i=0;i<4;i++){vec2 e=vec2(i&1,i>>1)*2.-1.;s+=texture(A,u+e*px).rgb*2.;s+=texture(A,u+(i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1))*px*1.5).rgb;}o=vec4(s/16.*k,k);}`;
  const SM = HEAD + `in vec2 u;out vec4 o;uniform sampler2D C;uniform highp sampler2D Z;uniform vec2 s;uniform float asp;void main(){float z=step(.99999,textureLod(Z,u,0.).r);vec2 e=(u-s)*vec2(asp,1.);float r=dot(e,e);vec3 c=min(texture(C,u).rgb,vec3(6.));z=max(z,smoothstep(2.2,4.,max(c.r,max(c.g,c.b))));o=vec4(c*z*(exp(-r*7.)+.25*exp(-r*1.6)),1.);}`;
  const SB = HEAD + `in vec2 u;out vec4 o;uniform sampler2D A;uniform vec2 s;uniform float st;void main(){vec2 d=(s-u)*st;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 c=vec3(0);float w=0.,k=1.;for(int i=0;i<10;i++){vec2 q=u+d*(float(i)+j);c+=texture(A,clamp(q,0.,1.)).rgb*k;w+=k;k*=.93;}o=vec4(c/w,1.);}`;
  const DF = HEAD + `in vec2 u;out vec4 o;uniform sampler2D C;uniform highp sampler2D Z;uniform vec4 f;uniform float asp;` + LIN + `float coc(vec2 q){float z=lin(textureLod(Z,q,0.).r);return clamp((z-f.x)/z*f.y,-f.z,f.w);}
  void main(){float c0=coc(u),a=abs(c0);vec3 s=texture(C,u).rgb;float w=1.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.28,m=max(f.z,f.w),far=a;for(int i=0;i<ND;i++){float r=sqrt((float(i)+.5)/float(ND)),q=j+float(i)*2.39996323;vec2 e=vec2(cos(q)/asp,sin(q))*r*m;float c=coc(u+e),b=c>c0+.001?min(abs(c),a+max(0.,-c)):abs(c);float k=smoothstep(r*m-.0025,r*m+.0005,b);s+=min(texture(C,u+e).rgb,vec3(14.))*k;w+=k;far=max(far,k*abs(c)*step(c,0.));}o=vec4(s/w,clamp(far*420.,0.,1.));}`;
  // the curve: colours lean together towards white as film does, instead of burning out one by one
  const CURVE = `vec3 curve(vec3 c){c=mat3(.842479062,.0423282423,.0423756950,.0784336,.878468636,.0784336,.0792237,.0791661,.879142973)*max(c,vec3(1e-6));c=clamp((log2(c)+12.47393)/16.5,0.,1.);vec3 x=c*c,y=x*x;c=15.5*y*x-40.14*y*c+31.96*y-6.868*x*c+.4298*x+.1191*c-.00232;return c;}
  vec3 uncurve(vec3 c){return mat3(1.19687901,-.0528968517,-.0529716355,-.0980208811,1.15190313,-.0980434507,-.0990297124,-.0989611768,1.15107367)*c;}\n`;
  const OUT = HEAD + `in vec2 u;out vec4 o;uniform sampler2D C,A,B,S,D;uniform vec4 on;uniform float expo,bloom,shaft,vig,grain,sat,con,T,asp,dirt;uniform vec3 lift,gain,aoc,shc;uniform vec2 px;` + CURVE + `
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  void main(){vec3 c=texture(C,u).rgb;
    #ifdef SHARP
    vec3 e=texture(C,u+vec2(px.x,0)).rgb+texture(C,u-vec2(px.x,0)).rgb+texture(C,u+vec2(0,px.y)).rgb+texture(C,u-vec2(0,px.y)).rgb;vec3 z=c+(c-e*.25)*SHARP;c=clamp(z,min(c,e*.25)*.75,max(c,e*.25)*1.2+.02);
    #endif
    if(on.x>.5){float a=texture(A,u).r;a=mix(a,1.,smoothstep(1.2,4.,max(c.r,max(c.g,c.b))));c*=mix(aoc,vec3(1.),a);}
    if(on.w>.5){vec4 d=vec4(0);vec2 h=1./vec2(textureSize(D,0));for(int i=0;i<4;i++)d+=texture(D,u+(vec2(i&1,i>>1)*2.-1.)*h);d*=.25;c=mix(c,d.rgb,d.a);}
    c=mix(c,texture(B,u).rgb,bloom);if(on.z>.5)c+=texture(S,u).rgb*shaft*shc;
    vec2 q=(u-.5)*vec2(min(asp,1.6),min(1./asp,1.6)*asp/min(asp,1.6)*min(asp,1.6));float r=dot(u-.5,u-.5);c*=1.-vig*smoothstep(.10,.62,r*1.25);
    c=curve(c*expo*gain);c=c*(1.-lift)+lift;float l=dot(c,vec3(.2126,.7152,.0722));c=max(vec3(0),mix(vec3(l),c,sat));c=mix(c,c*c*(3.-2.*c),con);c=uncurve(c);
    float g=h(gl_FragCoord.xy+floor(T*24.)*vec2(17.,41.))+h(gl_FragCoord.yx+floor(T*24.)*vec2(29.,13.)+7.)-1.;l=clamp(l,0.,1.);c+=g*(grain*(.35+l*(1.-l)*3.)+.5/255.);o=vec4(clamp(c,0.,1.),1.);}`;
  window.Film = (gl, o = {}) => {
    const full = gl.getExtension('EXT_color_buffer_float'), half = full || gl.getExtension('EXT_color_buffer_half_float'); if (!half) return null;
    const small = !!o.small, IF = full ? gl.R11F_G11F_B10F : gl.RGBA16F, F = full ? gl.RGB : gl.RGBA, TY = full ? gl.UNSIGNED_INT_10F_11F_11F_REV : gl.HALF_FLOAT, sm = gl.getInternalformatParameter(gl.RENDERBUFFER, IF, gl.SAMPLES) || [0], ms = Math.min(o.samples ?? 4, sm[0] || 0), { max, min } = Math;
    const own = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\n' + s); gl.compileShader(h); gl.attachShader(p, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error('film: ' + gl.getShaderInfoLog(h)); } gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    const mk = o.prog || own, P = { ao: o.ao === false ? null : mk(VS, AO.replace(/NS/g, small ? '9' : '14')), ab: o.ao === false ? null : mk(VS, AB), dn: mk(VS, DN), up: mk(VS, UP), sm: o.shafts ? mk(VS, SM) : null, sb: o.shafts ? mk(VS, SB) : null, df: o.dof ? mk(VS, DF.replace(/ND/g, small ? '18' : '34')) : null, out: mk(VS, (o.sharp ? HEAD + '#define SHARP ' + o.sharp.toFixed(3) + '\n' : '') + OUT.slice(o.sharp ? HEAD.length : 0)) };
    const va = gl.createVertexArray(), DA = o.stencil ? gl.DEPTH_STENCIL_ATTACHMENT : gl.DEPTH_ATTACHMENT; let R = null, W = 1, H = 1;
    const tex = (w, h, i, f, t, filt = gl.LINEAR) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D ? gl.texStorage2D(gl.TEXTURE_2D, 1, i, w, h) : gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, filt); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); return x; };
    const fbo = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
    const pair = (w, h, i = IF, f = F, t = TY) => { w = max(1, w | 0); h = max(1, h | 0); const x = tex(w, h, i, f, t); return { t: x, f: fbo(x), w, h }; };
    function drop() { if (!R) return; for (const x of R.all) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } gl.deleteTexture(R.z); if (R.mf) { gl.deleteFramebuffer(R.mf); gl.deleteRenderbuffer(R.mc); gl.deleteRenderbuffer(R.md); } R = null; }
    function size(w, h) {
      if (R && w === W && h === H) return; drop(); W = w; H = h; gl.activeTexture(gl.TEXTURE0); R = { all: [] }; const add = p => (R.all.push(p), p);
      R.c = add(pair(w, h)); R.z = o.stencil ? tex(w, h, gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL, gl.UNSIGNED_INT_24_8, gl.NEAREST) : tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, R.c.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, DA, gl.TEXTURE_2D, R.z, 0);
      if (ms > 1) { R.mf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, R.mf); R.mc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, R.mc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, IF, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, R.mc); R.md = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, R.md); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, o.stencil ? gl.DEPTH24_STENCIL8 : gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, DA, gl.RENDERBUFFER, R.md); }
      const n = small ? 4 : 5, d0 = 2; R.b = []; for (let i = 0; i < n; i++) R.b.push(add(pair(w / d0 / 2 ** i, h / d0 / 2 ** i)));
      if (P.ao) { const g = small ? 2 : 2; R.a = [0, 1].map(() => add(pair(w / g, h / g, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE))); }
      if (P.sm) R.s = [0, 1].map(() => add(pair(w / 4, h / 4))); if (P.df) R.d = add(pair(w / 2, h / 2, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT)); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    const bind = (l, t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(l, i); }, to = r => { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : W, r ? r.h : H); }, tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
    const DEF = { near: .1, far: 100, tan: .5, ao: { r: .5, k: 1, p: 1.2, far: 40, tint: [0, 0, 0] }, bloom: .06, th: 0, keep: 0, sun: null, shaft: .5, shaftTint: [1, 1, 1], dof: null, expo: 1, sat: 1.15, con: .25, lift: [0, 0, 0], gain: [1, 1, 1], vig: .35, grain: .018, t: 0 };
    return {
      P, size, get target() { return R.mf || R.c.f; }, get w() { return W; }, get h() { return H; }, ms, clampTo: 24, get tex() { return R.c.t; }, get depth() { return R.z; },
      begin() { gl.bindFramebuffer(gl.FRAMEBUFFER, R.mf || R.c.f); gl.viewport(0, 0, W, H); },
      // take the picture so far out of the smooth-edged target (for glass and water that must see what is behind them), then go on drawing
      grab(depth = false) { if (!R.mf) return; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.mf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.c.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | (depth ? gl.DEPTH_BUFFER_BIT : 0), gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, R.mf); },
      end(q) {
        q = Object.assign({}, DEF, q); q.ao = Object.assign({}, DEF.ao, q.ao || {}); const asp = W / H, nf = u => gl.uniform2f(u.nf, q.near, q.far);
        if (R.mf) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.mf); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.c.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, R.mf); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true); gl.bindVertexArray(va); let p;
        const ao = P.ao && q.ao.k > 0; if (ao) { p = P.ao; gl.useProgram(p.p); to(R.a[0]); bind(p.u.Z, R.z, 0); nf(p.u); gl.uniform2f(p.u.px, 1 / W, 1 / H); gl.uniform2f(p.u.tn, q.tan * asp, q.tan); gl.uniform4f(p.u.k, q.ao.r, q.ao.k, q.ao.p, q.ao.far); tri(); p = P.ab; gl.useProgram(p.p); for (const [a, b, x, y] of [[0, 1, 1, 0], [1, 0, 0, 1]]) { to(R.a[b]); bind(p.u.A, R.a[a].t, 0); gl.uniform2f(p.u.d, x / R.a[0].w, y / R.a[0].h); tri(); } }
        const dof = P.df && q.dof; if (dof) { p = P.df; gl.useProgram(p.p); to(R.d); bind(p.u.C, R.c.t, 0); bind(p.u.Z, R.z, 1); nf(p.u); gl.uniform1f(p.u.asp, asp); gl.uniform4f(p.u.f, q.dof.z, q.dof.k, q.dof.near ?? .02, q.dof.far ?? .02); tri(); }
        p = P.dn; gl.useProgram(p.p); let s = { t: R.c.t, w: W, h: H }; R.b.forEach((b, i) => { to(b); bind(p.u.A, s.t, 0); gl.uniform2f(p.u.px, 1 / s.w, 1 / s.h); gl.uniform2f(p.u.th, i ? 0 : max(q.th, 1e-3), i ? 0 : q.keep); tri(); s = b; });
        p = P.up; gl.useProgram(p.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (let i = R.b.length - 1; i > 0; i--) { const a = R.b[i], b = R.b[i - 1]; to(b); bind(p.u.A, a.t, 0); gl.uniform2f(p.u.px, 1 / a.w, 1 / a.h); gl.uniform1f(p.u.k, .62); tri(); } gl.disable(gl.BLEND);
        const sh = P.sm && q.sun && q.shaft > 0; if (sh) { p = P.sm; gl.useProgram(p.p); to(R.s[0]); bind(p.u.C, R.b[0].t, 0); bind(p.u.Z, R.z, 1); gl.uniform2f(p.u.s, q.sun[0], q.sun[1]); gl.uniform1f(p.u.asp, asp); tri(); p = P.sb; gl.useProgram(p.p); gl.uniform2f(p.u.s, q.sun[0], q.sun[1]); for (const [a, b, st] of [[0, 1, .085], [1, 0, .0095]]) { to(R.s[b]); bind(p.u.A, R.s[a].t, 0); gl.uniform1f(p.u.st, st); tri(); } }
        p = P.out; const u = p.u; gl.useProgram(p.p); to(q.out || null); bind(u.C, R.c.t, 0); if (P.ao) bind(u.A, R.a[0].t, 1); bind(u.B, R.b[0].t, 2); if (P.sm) bind(u.S, R.s[0].t, 3); else gl.uniform1i(u.S, 0); if (P.df) bind(u.D, R.d.t, 4); else gl.uniform1i(u.D, 0); if (!P.ao) gl.uniform1i(u.A, 0);
        gl.uniform4f(u.on, ao ? 1 : 0, 0, sh ? 1 : 0, dof ? 1 : 0); for (const k of ['expo', 'bloom', 'vig', 'grain', 'sat', 'con']) gl.uniform1f(u[k], q[k]); gl.uniform1f(u.shaft, sh ? q.shaft * (q.sun[2] ?? 1) : 0); gl.uniform1f(u.asp, asp); gl.uniform1f(u.T, q.t % 60); gl.uniform3fv(u.lift, q.lift); gl.uniform3fv(u.gain, q.gain); gl.uniform3fv(u.aoc, q.ao.tint); gl.uniform3fv(u.shc, q.shaftTint); if (u.px) gl.uniform2f(u.px, 1 / W, 1 / H); tri(); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null);
      },
      // where the sun stands in the picture (0..1), and how strongly it may shine through
      sunAt(d, r, up, f, tan) { const z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; if (z < .05) return null; const x = (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / z / (tan * W / H), y = (d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) / z / tan; return [x * .5 + .5, y * .5 + .5, max(0, min(1, 1.9 - Math.hypot(x, y) * .7))]; }
    };
  };
})();
