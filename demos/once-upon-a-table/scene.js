/* scene.js - the graphics card: paper with fibres in it, one warm lamp with soft shadows, the dark in the corners, light coming through thin sheets.
   Everything is measured in the size of the book being looked at (S), so the book inside the book is lit exactly like the one outside. */
(() => {
  'use strict';
  const FRAME = `precision highp float;layout(std140) uniform F{mat4 VP,V,LVP;vec4 fs;vec4 light;vec4 lens;vec4 px;};`;       // fs: focus xyz, size; lens: tan x, tan y, near, far; px: 1/w, 1/h, time, dim
  const VS = FRAME + `precision highp sampler2D;layout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in vec4 c;layout(location=3) in vec2 k;uniform sampler2D T;uniform int base;out vec3 w,N,l;out vec4 col;flat out vec4 pm;
  void main(){int i=int(k.x)+base;vec4 X=texelFetch(T,ivec2(0,i),0),Y=texelFetch(T,ivec2(1,i),0),Z=texelFetch(T,ivec2(2,i),0),m=texelFetch(T,ivec2(3,i),0);
   float b=m.x*a.y*a.y;w=vec3(X.w,Y.w,Z.w)+X.xyz*a.x+Y.xyz*a.y+Z.xyz*(a.z+b);N=normalize(X.xyz*n.x+(Y.xyz+Z.xyz*2.*m.x*a.y)*n.y+(Z.xyz-Y.xyz*2.*m.x*a.y)*n.z);l=vec3(a.xy,k.x*.37);col=c;pm=vec4(m.y,k.y,m.z,m.w);`;
  const MAIN = VS + `gl_Position=VP*vec4(w,1.);}`, SHAD = VS + `gl_Position=LVP*vec4(w,1.);}`, CUT = `uniform vec4 cl,cr;`, OFF = `if(dot(w,cl.xyz)<cl.w||dot(w,cr.xyz)<cr.w)discard;`, NONE = `precision highp float;in vec3 w;` + CUT + `void main(){` + OFF + `}`;
  const FS = FRAME + `precision highp sampler2D;uniform sampler2D D,S,P;` + CUT + `in vec3 w,N,l;in vec4 col;flat in vec4 pm;out vec4 o;uniform vec4 la,lb;
  float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
  float lin(float d){return 2.*lens.z*lens.w/(lens.w+lens.z-(2.*d-1.)*(lens.w-lens.z));}
  float shade(vec3 p,float r,float lo){vec4 q=LVP*vec4(p,1.);vec3 s=q.xyz*.5+.5;if(s.x<.01||s.y<.01||s.x>.99||s.y>.99)return 1.;float bl=0.,bn=0.;vec2 e;float bias=.0011;
   for(int i=0;i<6;i++){float a=r*6.283+float(i)*2.4,q=sqrt((float(i)+.5)/6.)*.020;float d=texture(S,s.xy+q*vec2(cos(a),sin(a))).r;if(d<s.z-bias){bl+=d;bn+=1.;}}
   if(bn<.5)return 1.;float wd=clamp((s.z-bl/bn)*.20,lo,.016),t=0.;for(int i=0;i<14;i++){float a=r*6.283+float(i)*2.4,q=sqrt((float(i)+.5)/14.)*wd;t+=step(s.z-bias-q*.12,texture(S,s.xy+q*vec2(cos(a),sin(a))).r);}return t/14.;}
  float corner(vec3 n,float r){vec2 uv=gl_FragCoord.xy*px.xy;float z=lin(gl_FragCoord.z);vec3 v=vec3((uv*2.-1.)*lens.xy*z,-z),nv=mat3(V)*n;float t=0.,S0=fs.w;
   for(int i=0;i<12;i++){float a=r*6.283+float(i)*2.4,q=(i<5?.045:.20)*S0*sqrt((float(i<5?i:i-5)+r+.15)/7.2);vec2 u=uv+q*vec2(cos(a),sin(a))/(lens.xy*z*2.);float d=lin(texture(D,u).r);vec3 g=vec3((u*2.-1.)*lens.xy*d,-d)-v;float h=dot(g,nv)-.0035*S0;t+=max(0.,h)*(i<5?.9:1.)/(length(g)+.012*S0)*step(length(g),.34*S0);}return max(0.,1.-t/12.*2.1);}
  // wood: q runs along the grain. x how light, y pores
  vec2 wood(vec2 q,float id){vec2 s=vec2(q.x+id*.37,q.y+id*.213);float a=texture(P,s*vec2(.35,3.1)).r,b=texture(P,s*vec2(1.3,5.)).r,f=s.y*210.+a*24.+b*7.,k=smoothstep(2.6,.8,fwidth(f)),rg=mix(.5,.5+.5*sin(f),k);float po=texture(P,s*vec2(1.7,23.)).r,fi=texture(P,s*vec2(5.,64.)).r;
   return vec2((.62+.62*a)*mix(.70,1.16,rg*rg)*(.80+.40*po)*(.86+.28*fi)*(.84+.32*fract(id*.618)),po*.6+fi*.4);}
  float weave(vec2 u,float f){vec2 a=u*f*6.2832;float k=smoothstep(2.4,.7,max(fwidth(a.x),fwidth(a.y)));return mix(.5,.5+.25*(sin(a.x)*sign(sin(a.y*.5))+sin(a.y)*sign(sin(a.x*.5))),k);}
  void main(){` + OFF + `float S0=fs.w;vec3 n=normalize(N),eye=-(transpose(mat3(V))*V[3].xyz),v=normalize(w-eye),L=light.xyz;vec3 c=pow(col.rgb,vec3(2.2));if(pm.z>.5&&col.a<.004){float y=dot(c,vec3(.3,.59,.11));if(pm.z<1.5)c=mix(vec3(.62,.17,.03)*min(1.6,y*22.+.25),c,smoothstep(.2,.4,y));else if(pm.z<2.5)c=mix(vec3(.72,.66,.62)*min(1.25,y*14.+.45),c,smoothstep(.2,.4,y));else if(c.r>c.g*4.)c=(pm.z<3.5?vec3(.03,.17,.42):vec3(.03,.24,.10))*(c.r*2.9);}float r=ign(gl_FragCoord.xy);
   float mt=floor(pm.y+.5),coat=0.,rough=0.,lg=log2(max(pm.w/S0,.2)),oc=floor(lg);vec2 u=l.xy+l.z;float f0=2.3*exp2(oc);vec3 pp=mix(texture(P,u*f0).rgb,texture(P,u*f0*2.).rgb,lg-oc),pf=mix(texture(P,u.yx*f0*3.3).rgb,texture(P,u.yx*f0*6.6).rgb,lg-oc);
   vec3 t1=normalize(cross(n,vec3(.31,.2,.93))),t2=cross(n,t1);vec2 bump=(pp.gb-.5)*.50+(pf.gb-.5)*.34;if(mt<.5){float hot=clamp((c.r-max(c.g,c.b)*1.6)*2.2,0.,1.);c=mix(c,vec3(c.r*.92,c.g*1.9+c.r*.035,c.b*.35),hot);}
   if(mt<.5||mt>5.5&&mt<6.5||mt>1.5&&mt<2.5){c*=.78+.34*pp.r+.20*pf.r;float wh=min(c.r,min(c.g,c.b));c*=mix(vec3(1.),vec3(1.14,1.05,.90),smoothstep(.25,.6,wh));}
   if(mt>2.5&&mt<3.5||mt>6.5){bool up=mt>6.5;vec2 q=up?l.yx:l.xy;float id=up?floor(l.z*7.):floor((q.y+.295)/.078);vec2 g=wood(q,id);c=pow(c,vec3(1.06))*vec3(1.0,1.18,.80)*g.x*1.22;bump=vec2(g.y-.5,0.)*.10;coat=1.25;rough=(1.-g.y)*.5;}
   else if(mt>3.5&&mt<4.5){float f=150.*exp2(oc),q=mix(weave(l.xy,f),weave(l.xy,f*2.),lg-oc);c*=.62+.70*q;bump=bump*.4+vec2(q-.5,.5-q)*.22;}
   else if(mt>5.5&&mt<6.5){coat=.55;bump*=.12;}
   else if(mt>1.5&&mt<2.5)bump*=.55;
   if(mt<.5||mt>1.5)n=normalize(n+t1*bump.x+t2*bump.y);
   float d=dot(n,L),sh=1.,far=length((w-fs.xyz)*vec3(1.,.8,1.))/S0,pool=exp(-far*far*.105)*.965+.035,mo=light.w;
   if(d>.0)sh=shade(w+n*.004*S0,r,.0011);vec3 key=vec3(1.,.80,.56)*4.1*pool*mo;vec3 lit=key*max(d,0.)*sh;
   float back=max(-d,0.);if(back>0.)lit+=key*vec3(1.,.62,.40)*back*.40*shade(w+L*.030*S0,r,.003);                       // the lamp through the paper
   float ao=corner(n,r);vec3 R=normalize(vec3(-.55,.42,-.72));
   vec3 amb=mix(vec3(.10,.055,.05),vec3(.09,.125,.27),n.y*.5+.5)*(.30+.70*pool)+vec3(.10,.085,.09)*max(dot(n,normalize(vec3(-.3,.25,.9))),0.)*pool;lit+=amb*ao*1.25;lit+=vec3(.10,.25,.70)*(max(dot(n,R),0.)*(1.15+.9*(1.-mo))+.20*(1.-mo))*ao*(.35+.65*pool);
   // the lamps themselves, near enough to warm what stands beside them
   vec3 rv=reflect(v,n),gl=vec3(0);for(int i=0;i<2;i++){vec4 a=i==0?la:lb;if(a.w<=0.)continue;vec3 e=(a.xyz-w)/S0;float q=dot(e,e),m=a.w*mo/(1.+q*1.5+q*q*.35);e/=sqrt(q+1e-4);lit+=vec3(1.,.56,.24)*(max(dot(n,e)*.85+.15,0.)*3.0*m*ao);gl+=vec3(1.,.66,.34)*m*(pow(max(dot(rv,e),0.),mix(34.,10.,rough))*4.+pow(max(dot(rv,e),0.),5.)*.5);}
   // the moon through the window lies on the table: four panes
   if(mt>2.5&&mt<3.5&&N.y>.6){vec2 q=(w.xz-fs.xz)/S0-vec2(-1.50,.30);q=vec2(q.x+q.y*.42,q.y-q.x*.16);vec2 g=abs(abs(q)-vec2(.27,.42))-vec2(.235,.385);lit+=vec3(.20,.40,.85)*smoothstep(.05,-.03,max(g.x,g.y))*(1.9-.7*mo)*ao;}
   lit*=mix(1.,ao,.35);vec3 q=c*lit;
   if(coat>0.){float fr=.045+.75*pow(1.-max(dot(-v,n),0.),5.);vec3 sp=gl+key*sh*pow(max(dot(rv,L),0.),mix(46.,16.,rough))*1.1+vec3(.05,.10,.26)*pow(max(dot(rv,R),0.),6.);q+=sp*fr*coat*ao*2.2;if(mt>5.5&&mt<6.5)q+=key*sh*pow(max(dot(rv,normalize(L+vec3(0,.1,.6))),0.),50.)*.10;}
   if(mt>1.5&&mt<2.5){float a=max(dot(rv,L),0.),b=.5+.5*rv.y;vec3 en=vec3(.12,.075,.05)*(.4+b)+vec3(1.,.74,.42)*(pow(a,4.)*2.2*(.25+.75*sh)+.55*b*b)*pool*(.12+.88*mo)+gl*1.4+vec3(.10,.20,.50)*pow(max(dot(rv,R),0.),3.);q=mix(q*.45,pow(c,vec3(.8))*en*1.9,.8)*mix(.45,1.,ao);}
   if(mt>3.5&&mt<4.5)q+=sqrt(c)*lit*pow(1.-max(dot(-v,n),0.),3.)*.22;
   float e=col.a;if(e>.004){float on=smoothstep(e-.03,e+.03,pm.x*1.06);if(mt>4.5&&mt<5.5){vec2 h=l.xy-vec2(0.,.026);float g=exp(-dot(h,h)*1100.);q=mix(q*.6,vec3(1.,.60,.25)*c*(.75+3.6*g)*(.72+.38*pp.r+.18*pf.r)*mix(.35,1.35,mo),smoothstep(.02,.3,pm.x));}else q=mix(q*mix(1.,.45,step(.13,e)),c*c*(1.4+3.0*(1.-mo))+c*(1.05+.7*(1.-mo)),on);}
   o=vec4(clamp(q*px.w,0.,24.),1.);}`;
  const GV = FRAME + `layout(location=0) in vec2 a;uniform vec4 at,tint;out vec2 u;void main(){u=a;vec4 p=VP*vec4(at.xyz,1.);p.xy+=a*at.w/lens.xy;gl_Position=p;}`, GF = `precision highp float;in vec2 u;uniform vec4 tint;out vec4 o;void main(){float d=length(u),g=max(0.,1.-d);o=vec4(tint.rgb*tint.rgb*(g*g*g*.55+pow(g,9.)*.45)*tint.a*.9,1.);}`;
  // specks of dust in the lamp's light. They come round again after sixteen seconds
  const DV = FRAME + `uniform float k;out vec2 u;out float b;float h(float n){return fract(sin(n*91.17)*4375.85);}void main(){float i=float(gl_InstanceID),t=px.z*.3926991;vec3 p=vec3(h(i)*3.8-1.7,h(i+.31)*1.7-.25,h(i+.67)*2.2-.9);p+=vec3(sin(t+i*2.1)*.10,sin(t+i*1.3)*.07,cos(t+i*2.7)*.09);
    u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 q=VP*vec4(fs.xyz+p*fs.w,1.);float s=(.0022+.0042*h(i+.9)*h(i+.5))*fs.w;b=k*(.35+.65*sin(t*2.+i*3.7))*(.25+1.5*exp(-dot(p-vec3(1.4,.7,-.4),p-vec3(1.4,.7,-.4))*.8));q.xy+=u*s/lens.xy;gl_Position=b<=0.?vec4(2,2,2,1):q;}`, DFS = `precision highp float;in vec2 u;in float b;out vec4 o;void main(){float d=max(0.,1.-dot(u,u));o=vec4(vec3(1.,.72,.42)*d*d*b*1.1,1.);}`;

  window.Scene = canvas => {
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.FILM }); if (!gl) return null;
    const P = Live.program, main = P(gl, MAIN, FS), dep = P(gl, MAIN, NONE), sha = P(gl, SHAD, NONE), glo = P(gl, GV, GF), dus = P(gl, DV, DFS), small = Math.min(innerWidth, innerHeight) < 600 && !window.FILM, film = window.Film(gl, { small, samples: small ? 2 : 4, dof: !small, ao: false, sharp: .2 }), m = Book.mesh.pack(), N = m.panels, panels = new Float32Array(N * 2 * 16);
    const ubo = gl.createBuffer(), ub = new Float32Array(48 + 16); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo); gl.bufferData(gl.UNIFORM_BUFFER, ub.byteLength, gl.DYNAMIC_DRAW); for (const p of [main, dep, sha, glo, dus]) gl.uniformBlockBinding(p.p, gl.getUniformBlockIndex(p.p, 'F'), 0);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW); [[3, gl.FLOAT, false, 0], [3, gl.BYTE, true, 12], [4, gl.UNSIGNED_BYTE, true, 16], [2, gl.FLOAT, false, 20]].forEach((a, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a[0], a[1], a[2], 28, a[3]); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW); m.data = m.index = null;
    const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = (unit, f, w, h, fmt, type, data, lin, rep) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, fmt, type, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, lin ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); return t; };
    const pt = tex(0, gl.RGBA32F, 4, N * 2, gl.RGBA, gl.FLOAT, null);
    let paper; { // paper: soft clouds, grain, and a few hundred fibres
      const n = 512, h = new Float32Array(n * n), out = new Uint8Array(n * n * 4); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (const [k, a] of [[8, .5], [32, .45], [128, .45], [256, .3]]) { const g = Float32Array.from({ length: k * k }, r); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x * k / n, Y = y * k / n, i = X | 0, j = Y | 0, f = X - i, q = Y - j, u = f * f * (3 - 2 * f), v = q * q * (3 - 2 * q), i1 = (i + 1) % k, j1 = (j + 1) % k; h[y * n + x] += a * ((g[j * k + i] * (1 - u) + g[j * k + i1] * u) * (1 - v) + (g[j1 * k + i] * (1 - u) + g[j1 * k + i1] * u) * v - .5); } }
      for (let i = 0; i < 1900; i++) { let x = r() * n, y = r() * n, a = r() * 6.28, d = (r() - .5) * .8; for (let k = 0; k < 26; k++) { a += d * .12; x += Math.cos(a); y += Math.sin(a); h[((y | 0) + n) % n * n + ((x | 0) + n) % n] += d * .5; } }
      for (let i = 0; i < n * n; i++) { const x = i % n, y = i - x, c = k => Math.max(0, Math.min(255, k)); out[i * 4] = c(128 + h[i] * 120); out[i * 4 + 1] = c(128 + 95 * (h[y + (x + 1) % n] - h[y + (x + n - 1) % n])); out[i * 4 + 2] = c(128 + 95 * (h[(y + n) % (n * n) + x] - h[(y + n * n - n) % (n * n) + x])); out[i * 4 + 3] = 255; } paper = tex(1, gl.RGBA8, n, n, gl.RGBA, gl.UNSIGNED_BYTE, out, 1, 1); gl.generateMipmap(gl.TEXTURE_2D); }
    const SM = 2048, st = tex(2, gl.DEPTH_COMPONENT16, SM, SM, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, null), sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0); gl.drawBuffers([gl.NONE]);
    let dt = null, dw = 0, dh = 0; const df = gl.createFramebuffer();
    for (const p of [main, dep, sha]) { gl.useProgram(p.p); gl.uniform1i(p.u.T, 0); } gl.useProgram(main.p); gl.uniform1i(main.u.P, 1); gl.uniform1i(main.u.S, 2); gl.uniform1i(main.u.D, 3);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(.012, .010, .020, 1);
    function mul4(a, b, o, k) { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[k + i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3]; }
    const nrm = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const look = (e, z) => { z = nrm(z); const x = nrm(crs([0, 1, 0], z)), y = crs(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };
    let rough = 0;
    // draw: which sheets to draw = [[range name, which set of places], ...]; cam {eye, at, fov, s, focus}; glows [[x,y,z,size,r,g,b,a], ...]
    function draw(list, cam, light, glows, dim, mood, lamps, time, dust) {
      const W = canvas.width, H = canvas.height, s = cam.s, near = .3 * s, far = 46 * s, ty = Math.tan(cam.fov / 2), tx = ty * W / H, sub = (a, b) => a.map((x, i) => x - b[i]);
      const V = look(cam.eye, sub(cam.eye, cam.at)), Pm = [1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0], L = nrm(light), F = cam.focus, e = 1.95 * s, r = 3.4 * s, Lv = look([F[0] + L[0] * r, F[1] + L[1] * r, F[2] + L[2] * r], L), Lp = [1 / e, 0, 0, 0, 0, 1 / e, 0, 0, 0, 0, -1 / r, 0, 0, 0, -1, 1];
      mul4(Pm, V, ub, 0); ub.set(V, 16); mul4(Lp, Lv, ub, 32); ub.set([F[0], F[1], F[2], s, L[0], L[1], L[2], mood, tx, ty, near, far, 1 / W, 1 / H, time, dim], 48); gl.bindBuffer(gl.UNIFORM_BUFFER, ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, ub);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pt); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, N * 2, gl.RGBA, gl.FLOAT, panels);
      const hw = W >> 1, hh = H >> 1; if (dw !== hw || dh !== hh) { if (dt) gl.deleteTexture(dt); dw = hw; dh = hh; dt = tex(3, gl.DEPTH_COMPONENT16, hw, hh, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, null); gl.bindFramebuffer(gl.FRAMEBUFFER, df); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dt, 0); gl.drawBuffers([gl.NONE]); }
      gl.bindVertexArray(vao); const all = p => { let was = -1; for (const [n, set, q] of list) { gl.uniform4f(p.u.cl, q ? q.nl[0] : 0, q ? q.nl[1] : 0, 0, q ? q.nl[1] * Book.lift - .003 : -1); gl.uniform4f(p.u.cr, q ? q.nr[0] : 0, q ? q.nr[1] : 0, 0, q ? q.nr[1] * Book.lift - .003 : -1); if (set !== was) { gl.uniform1i(p.u.base, set * N); was = set; } const g = Book.ranges[n]; gl.drawElements(gl.TRIANGLES, g[1], gl.UNSIGNED_INT, g[0] * 4); } };
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 2); gl.bindFramebuffer(gl.FRAMEBUFFER, sf); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(sha.p); all(sha); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, df); gl.viewport(0, 0, dw, dh); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(dep.p); all(dep);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, st); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, dt);
      film.size(W, H); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pt); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, paper); film.begin(); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(main.p); gl.uniform4f(main.u.la, ...lamps[0]); gl.uniform4f(main.u.lb, ...lamps[1]); all(main);
      if (glows.length) { gl.useProgram(glo.p); gl.bindVertexArray(quad); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (const g of glows) { gl.uniform4f(glo.u.at, g[0], g[1], g[2], g[3]); gl.uniform4f(glo.u.tint, g[4], g[5], g[6], g[7]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
      if (dust > .02) { gl.useProgram(dus.p); gl.uniform1f(dus.u.k, dust * (.25 + .75 * mood)); gl.bindVertexArray(quad); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, small ? 60 : 110); gl.depthMask(true); gl.disable(gl.BLEND); }
      const dz = Math.hypot(...sub(cam.eye, cam.at)); film.end({ near, far, tan: ty, t: time, ao: { k: 0 }, bloom: .075, dof: small ? null : { z: dz - .1 * s, k: .010, near: .004, far: .0052 }, expo: .97, sat: 1.22, con: .58, lift: [.002, .001, .004], vig: .42, grain: .014 }); gl.enable(gl.DEPTH_TEST);
    }
    return { gl, draw, panels, N, mb: () => (SM * SM * 2 + dw * dh * 2 + N * 128 + 3.4e6) / 1e6 };
  };
})();
