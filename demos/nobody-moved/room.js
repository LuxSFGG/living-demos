/* room.js - the graphics card's side: a room with one low sun, a board, and the shadow picture.
   The trick: the chessmen are drawn as they are, but what is drawn into the shadow picture is somebody else (folk.js). */
window.Room = function (canvas) {
  'use strict';
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const { sin, cos, tan, min, max, PI } = Math, KINDS = ['pawn', 'rook', 'bishop', 'queen', 'king', 'knight'], MAXP = 16;
  const SUN = `
uniform vec3 U,V,D;uniform vec4 box;uniform highp sampler2D sm;uniform highp sampler2DShadow sc;uniform vec3 sunC;uniform vec3 sky;uniform float T,leaf,texel;uniform mediump sampler2D nz;
vec3 toL(vec3 p){return vec3((dot(p,U)-box.x)*box.z,(dot(p,V)-box.y)*box.w,(dot(p,D)+16.)/40.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
const vec2 K[12]=vec2[](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.092,-.129));
// how much sun: soft edges that widen with the way the shadow has fallen, then the window it came through, then the tree outside
float sunAt(vec3 p,float bias){vec3 l=toL(p);float z=l.z-bias;float a=ign(gl_FragCoord.xy)*6.283;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));float s=1.;
 if(all(greaterThan(l.xy,vec2(.002)))&&all(lessThan(l.xy,vec2(.998)))){float n=0.,b=0.;vec2 r=.095*box.zw;for(int i=0;i<12;i++){float d=texture(sm,l.xy+R*K[i]*r).r;if(d<z){n+=1.;b+=d;}}
  if(n>0.){float w=clamp((z-b/n)*40.*.0125,.010,.13);s=0.;vec2 q=w*box.zw;for(int i=0;i<12;i++)s+=texture(sc,vec3(l.xy+R*K[i]*q,z));s/=12.;}}
 vec2 q=vec2(dot(p,U),dot(p,V));float far=max(0.,dot(p,D)+6.);float e=.07+far*.012;
 vec2 h=vec2(6.3,5.9);vec2 c=abs(q-vec2(-.1,2.5))-h;s*=(1.-smoothstep(-e,e,c.x))*(1.-smoothstep(-e,e,c.y));
 s*=1.-(1.-smoothstep(.07-e*.5,.07+e,abs(abs(q.x+.1)-2.2)))*.9*smoothstep(5.2,5.4,q.y);s*=1.-(1.-smoothstep(.07-e*.5,.07+e,abs(q.y-5.3)))*.93;
 vec2 g=q*.075+vec2(sin(T*.6+q.y*.5)*.012,sin(T*.47)*.010);float f=texture(nz,g).r*.62+texture(nz,g*2.7+vec2(sin(T*1.1)*.012,.3)).g*.38;float crown=smoothstep(4.6,9.5,q.y+max(0.,-q.x-1.5)*.9);
 s*=mix(1.,smoothstep(.34,.66,f+.34-crown*.40),leaf*min(1.,crown*1.6)*.85);return s;}
vec3 envir(vec3 d){float t=dot(d,-D);vec3 c=mix(vec3(.040,.030,.030),vec3(.085,.075,.085),smoothstep(-.3,.9,d.y))*(.5+sky*3.);c+=sunC*.035*smoothstep(.1,-.8,d.z)*smoothstep(-.4,.3,d.y);if(t>.05){vec2 q=vec2(dot(d,U),dot(d,V))/t-vec2(0.,.30);vec2 a=abs(q)-vec2(.62,.62);float w=(1.-smoothstep(-.03,.03,a.x))*(1.-smoothstep(-.03,.03,a.y));w*=1.-.9*(1.-smoothstep(.02,.05,abs(abs(q.x)-.21)));w*=1.-.9*(1.-smoothstep(.02,.05,abs(q.y-.12)));c+=w*(sky*3.5+sunC*.42);}return c;}
vec3 film(vec3 c){c*=.98;float y=max(dot(c,vec3(.25,.65,.10)),1e-4);vec3 k=c/y;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);float z=(y*(2.51*y+.03))/(y*(2.43*y+.59)+.14);c=mix(c,min(k*z,1.),.30);return pow(clamp(c,0.,1.),vec3(1./2.2));}
uniform vec2 res;uniform float dusk;
vec3 finish(vec3 c){vec2 v=gl_FragCoord.xy/res-.5;c*=1.-dot(v,v)*.72;c=film(c);return c+(ign(gl_FragCoord.xy+7.)-.5)/220.;}`;
  const PV = `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in float ao;layout(location=3)in vec4 a;layout(location=4)in vec4 b;layout(location=5)in vec4 c;layout(location=6)in vec4 k;
uniform mat4 VP;uniform float mir;out vec3 w,N,o;out float A;flat out vec4 kk;void main(){o=p;kk=k;A=ao;w=vec3(dot(a,vec4(p,1.)),dot(b,vec4(p,1.)),dot(c,vec4(p,1.)));N=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));gl_Position=VP*vec4(w.x,mir>.5?-w.y:w.y,w.z,1.);}`;
  const HEAD = 'precision highp float;precision highp int;' + SUN;
  const piece = Live.program(gl, PV, HEAD + `
in vec3 w,N,o;in float A;flat in vec4 kk;uniform vec3 eye;uniform float mir;out vec4 f;
void main(){if(w.y<-.02&&mir>.5)discard;vec3 n=normalize(N),e=eye;if(mir>.5)e.y=-e.y;vec3 v=normalize(e-w);if(dot(n,v)<0.)n=normalize(n-v*dot(n,v)*1.02);
 float g=texture(nz,vec2(atan(o.z,o.x)*.35+kk.y,o.y*.16)).r,g2=texture(nz,o.xy*vec2(3.1,.42)+kk.y*7.).g;
 bool blk=kk.x>.5;vec3 al=blk?mix(vec3(.034,.015,.012),vec3(.105,.045,.030),smoothstep(.35,.75,g2)):mix(vec3(.72,.54,.34),vec3(.85,.70,.50),smoothstep(.3,.7,g2*.6+g*.4));
 float cut=1.;if(kk.z>1.5&&kk.z<2.5){float s=abs(dot(o.xy-vec2(.10,1.16),normalize(vec2(.62,-.78))));cut=mix(1.,smoothstep(.010,.022,s),step(.0,o.x)*step(1.02,o.y)*step(o.y,1.33));}al*=mix(.12,1.,cut);
 float occ=A*mix(.42,1.,smoothstep(-.05,.55,w.y));float nl=dot(n,-D),s=nl>-.15?sunAt(w+n*.02,.0012):0.;float wrap=blk?max(nl,0.):max(0.,(nl+.12)/1.12);
 vec3 c=al*(sunC*wrap*s);vec3 am=mix(sunC*vec3(.105,.060,.040),sky*2.2,n.y*.5+.5)+sky*.55*max(0.,dot(n,normalize(vec3(-.5,.3,.8))))+sunC*.030*max(0.,-n.z);c+=al*am*occ;if(!blk)c+=vec3(.55,.20,.07)*sunC*.05*smoothstep(-.5,.1,nl)*(1.-smoothstep(.1,.5,nl))*s;
 vec3 r=reflect(-v,n);float fr=.042+.958*pow(1.-max(0.,dot(n,v)),5.);c+=envir(r)*fr*(blk?1.55:1.)*occ*cut;vec3 h=normalize(v-D);float q=max(0.,dot(n,h));c+=sunC*s*step(0.,nl)*(pow(q,420.)*5.5+pow(q,38.)*(blk?.20:.13))*cut;
 f=vec4(finish(c),1.);}`);
  const room = Live.program(gl, `layout(location=0)in vec3 p;uniform mat4 VP;uniform float mir;out vec3 w;void main(){w=p;gl_Position=VP*vec4(p.x,mir>.5?-p.y:p.y,p.z,1.);}`, HEAD + `
in vec3 w;uniform vec3 eye;uniform float mir,part;uniform vec4 men[${MAXP}];uniform vec4 size[${MAXP}];uniform int nmen;out vec4 f;
float nse(vec2 p){return texture(nz,p).r;}
void main(){vec3 n,e=eye;if(mir>.5)e.y=-e.y;vec3 v=normalize(e-w),al;float occ=1.,ref=0.,rough=0.;
 if(part<.5){n=vec3(0.,0.,1.);float g=nse(w.xy*.21),h=nse(w.xy*1.7),j=texture(nz,w.xy*5.).g;al=vec3(.70,.50,.335)*(.90+.12*g+.05*h);n=normalize(vec3((h-.5)*.05+(j-.5)*.035,(texture(nz,w.yx*1.7).g-.5)*.05,1.));occ=mix(.45,1.,smoothstep(-.4,2.2,w.y));}
 else{n=vec3(0.,1.,0.);vec2 q=abs(w.xz);float m=max(q.x,q.y);
  if(w.y>-.01){vec2 c=floor(w.xz+100.),u=fract(w.xz)-.5;float dk=mod(c.x+c.y,2.);float fw=max(fwidth(w.x),fwidth(w.z));float in4=1.-smoothstep(4.-fw,4.+fw,m);float id=fract(sin(dot(c,vec2(12.7,78.2)))*437.5);
   vec2 g=(dk>.5?w.xz:w.zx)*vec2(.055,.62)+id*3.;float gr=nse(g)*.6+texture(nz,g*vec2(2.,3.7)).g*.4;vec3 lt=mix(vec3(.66,.47,.27),vec3(.84,.66,.43),gr),dd=mix(vec3(.150,.052,.026),vec3(.300,.115,.052),smoothstep(.2,.8,gr));al=mix(dd,lt,dk);
   float ed=.5-max(abs(u.x),abs(u.y));al*=mix(.45,1.,smoothstep(0.,.012+fw,ed));vec2 bg=(q.x>q.y?w.xz:w.zx)*vec2(.62,.05);vec3 br=mix(vec3(.085,.036,.024),vec3(.17,.075,.045),nse(bg)*.6+texture(nz,bg*3.).g*.4);float ln=smoothstep(.022+fw,.0,abs(m-4.16));br=mix(br,vec3(.86,.62,.30),ln);al=mix(br,al,in4);ref=1.;occ*=1.-.35*smoothstep(4.62,4.72,m);
  }else{vec2 g=w.xz*vec2(.045,.42);float pl=floor(w.z*.55);g.x+=pl*.37;float gr=nse(g)*.55+texture(nz,g*vec2(2.3,4.1)).g*.45;al=mix(vec3(.080,.036,.021),vec3(.235,.115,.062),gr);al*=mix(.5,1.,smoothstep(0.,.02,abs(fract(w.z*.55)-.5)*2.*.9+.0));float d=length(max(q-vec2(4.6),0.));occ=mix(.25,1.,smoothstep(0.,.9,d))*mix(.4,1.,smoothstep(-5.5,-4.6,w.z));}
  for(int i=0;i<nmen;i++){vec4 a=men[i];vec2 ab=a.zw-a.xy;float t=clamp(dot(w.xz-a.xy,ab)/max(1e-4,dot(ab,ab)),0.,1.);float r=mix(size[i].x,size[i].y,t);float d=length(w.xz-a.xy-ab*t)-r;occ*=1.-size[i].z*exp(-max(d,0.)*5.5)*step(-.35,w.y)*(w.y>-.01?1.:0.);}
 }
 float nl=max(0.,dot(n,-D));float s=sunAt(w+n*.004,.0006);vec3 c=al*sunC*nl*s*(part<.5?.80:1.18);
 vec3 am=sky*1.05+sunC*vec3(.016,.009,.007);if(part<.5)am=sky*1.55+sunC*vec3(.048,.028,.020)*mix(1.4,.55,smoothstep(-.3,5.,w.y));c+=al*am*occ;
 vec3 r=reflect(-v,n);float F=.045+.955*pow(1.-max(0.,dot(n,v)),5.);float a=1.;
 if(ref>.5){vec3 h=normalize(v-D);float q=max(0.,dot(normalize(n+vec3(texture(nz,w.xz*2.).r-.5,0.,texture(nz,w.zx*2.).g-.5)*.02),h));c+=sunC*s*(pow(q,300.)*1.2+pow(q,40.)*.07);a=1.-min(.36,F*.8);}else if(part>.5)c+=envir(r)*F*.5*occ;
 f=vec4(finish(c),a);}`);
  const LV = `uniform vec3 U,V,D;uniform vec4 box;vec4 put(vec3 q){return vec4((dot(q,U)-box.x)*box.z*2.-1.,(dot(q,V)-box.y)*box.w*2.-1.,(dot(q,D)+16.)/20.-1.,1.);}`;
  const caps = Live.program(gl, LV + `layout(location=0)in vec4 a;layout(location=1)in vec4 b;out vec2 q;flat out vec4 e;flat out vec2 r;uniform float far;
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec2 A=a.zw,B=b.xy,d=B-A;float l=length(d);d=l>1e-5?d/l:vec2(1.,0.);float m=max(b.z,b.w)*1.02;q=(k.x<0.?A-d*m:B+d*m)+vec2(-d.y,d.x)*k.y*m;e=vec4(A,B);r=b.zw;vec4 c=put(vec3(a.x,0.,a.y)+U*q.x+vec3(0.,q.y,0.));if(far>.5)c.z=1.;gl_Position=c;}`,
    `precision highp float;in vec2 q;flat in vec4 e;flat in vec2 r;void main(){vec2 d=e.zw-e.xy;float h=max(1e-5,length(d));d/=h;vec2 p=q-e.xy;p=vec2(abs(p.x*d.y-p.y*d.x),dot(p,d));float b=clamp((r.x-r.y)/h,-1.,1.),a=sqrt(1.-b*b),k=dot(p,vec2(-b,a));if((k<0.?length(p)-r.x:k>a*h?length(p-vec2(0.,h))-r.y:dot(p,vec2(a,b))-r.x)>0.)discard;}`);
  const tris = Live.program(gl, LV + `layout(location=0)in vec4 a;void main(){gl_Position=put(vec3(a.x,0.,a.y)+U*a.z+vec3(0.,a.w,0.));}`, `precision mediump float;void main(){}`);
  const real = Live.program(gl, LV + `layout(location=0)in vec3 p;layout(location=3)in vec4 a;layout(location=4)in vec4 b;layout(location=5)in vec4 c;layout(location=6)in vec4 k;void main(){vec4 q=vec4(p.x*k.w,p.y*k.w,p.z*k.w,1.);gl_Position=k.w<.02?vec4(9.,9.,9.,1.):put(vec3(dot(a,q),dot(b,q),dot(c,q)));}`, `precision mediump float;void main(){}`);
  // dust that is only there where the sun is
  const dust = Live.program(gl, 'precision highp float;' + SUN.split('// how much')[0].replace(/uniform mediump sampler2D nz;/, '') + `uniform mat4 VP;uniform float px;out float g;
void main(){float i=float(gl_VertexID);vec3 h=fract(sin(vec3(i*12.98,i*78.23,i*37.71))*43758.5);vec3 p=vec3(mix(-5.5,5.5,h.x),mix(.2,5.4,h.y),mix(-5.,5.,h.z));p+=vec3(sin(T*.21+h.y*40.),sin(T*.17+h.x*40.)*.7,cos(T*.19+h.z*40.))*.45;vec3 l=toL(p);float d=textureLod(sm,l.xy,0.).r;g=(d<l.z?0.:1.)*smoothstep(6.2,5.4,abs(dot(p,U)))*(.35+.65*sin(T*(.6+h.x)+h.z*50.)*sin(T*(.6+h.x)+h.z*50.));gl_Position=VP*vec4(p,1.);gl_PointSize=max(1.2,px*(.6+h.y)/gl_Position.w);}`,
    `precision highp float;in float g;uniform vec3 dc;out vec4 f;void main(){vec2 q=gl_PointCoord-.5;f=vec4(dc*g*exp(-dot(q,q)*16.),0.);}`);
  // ---- things to draw
  const buf = (d, t = gl.ARRAY_BUFFER, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; }, attr = (l, n, s, o, v) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, s, o); if (v) gl.vertexAttribDivisor(l, 1); };
  const inst = buf(MAXP * 64, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), IM = {}; let bytes = 0;
  for (const k of KINDS) { const m = Solids[k], vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(new Float32Array(m.v)); attr(0, 3, 28, 0); attr(1, 3, 28, 12); attr(2, 1, 28, 24); gl.bindBuffer(gl.ARRAY_BUFFER, inst); IM[k] = { vao, n: m.i.length }; buf(new Uint16Array(m.i), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); bytes += m.v.length * 4; m.v = m.i = null; }
  const R = []; const face = (a, b, c, d) => R.push(...a, ...b, ...c, ...a, ...c, ...d);
  face([-30, -.35, -5.5], [30, -.35, -5.5], [30, 16, -5.5], [-30, 16, -5.5]); // wall
  { const e = 4.72, y = -.35; face([-e, 0, e], [e, 0, e], [e, 0, -e], [-e, 0, -e]); face([-30, y, 16], [30, y, 16], [30, y, -5.5], [-30, y, -5.5]); face([-e, y, e], [e, y, e], [e, -.012, e], [-e, -.012, e]); face([-e, y, -e], [-e, y, e], [-e, -.012, e], [-e, -.012, -e]); face([e, y, e], [e, y, -e], [e, -.012, -e], [e, -.012, e]); }
  const rv = gl.createVertexArray(); gl.bindVertexArray(rv); buf(new Float32Array(R)); attr(0, 3, 12, 0);
  const cv = gl.createVertexArray(), cb = (gl.bindVertexArray(cv), buf(Folk.out.C.byteLength, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW)); attr(0, 4, 32, 0, 1); attr(1, 4, 32, 16, 1);
  const tv = gl.createVertexArray(), tb = (gl.bindVertexArray(tv), buf(Folk.out.T.byteLength, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW)); attr(0, 4, 16, 0); gl.bindVertexArray(null); const none = gl.createVertexArray();
  // one small cloudy picture for wood, plaster and leaves
  const nz = gl.createTexture(); { const S = 256, a = new Uint8Array(S * S * 2); let sd = 5; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let c = 0; c < 2; c++) { const o = new Float32Array(S * S); let amp = 1, sum = 0; for (let q = c ? 16 : 6; q <= 128; q *= 2) { const g = new Float32Array(q * q).map(rn); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * q, v = y / S * q, i = u | 0, j = v | 0, s = u - i, t = v - j, f = s * s * (3 - 2 * s), h = t * t * (3 - 2 * t), G = (a, b) => g[(b % q) * q + a % q]; o[y * S + x] += amp * ((G(i, j) * (1 - f) + G(i + 1, j) * f) * (1 - h) + (G(i, j + 1) * (1 - f) + G(i + 1, j + 1) * f) * h); } sum += amp; amp *= .55; } for (let i = 0; i < S * S; i++) a[i * 2 + c] = max(0, min(255, ((o[i] / sum - .5) * 1.7 + .5) * 255)); } gl.bindTexture(gl.TEXTURE_2D, nz); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, S, S, 0, gl.RG, gl.UNSIGNED_BYTE, a); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
  let SZ = 0; const dt = gl.createTexture(), fb = gl.createFramebuffer(), plain = gl.createSampler(), cmp = gl.createSampler();
  for (const [s, f] of [[plain, gl.NEAREST], [cmp, gl.LINEAR]]) { gl.samplerParameteri(s, gl.TEXTURE_MIN_FILTER, f); gl.samplerParameteri(s, gl.TEXTURE_MAG_FILTER, f); gl.samplerParameteri(s, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.samplerParameteri(s, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } gl.samplerParameteri(cmp, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.samplerParameteri(cmp, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  function shadowSize(n) { if (n === SZ) return; SZ = n; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT16, n, n, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dt, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }

  function look(eye, at, fov, asp) {
    let z = [eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]], l = Math.hypot(...z); z = z.map(v => v / l); const x = [z[2], 0, -z[0]], k = Math.hypot(...x); x[0] /= k; x[2] /= k; const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], f = 1 / tan(fov / 2), n = .5, F = 90, d = (a) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]);
    const p = f / asp, q = (F + n) / (n - F), r = 2 * F * n / (n - F), t = [d(x), d(y), d(z)]; return new Float32Array([p * x[0], f * y[0], q * z[0], -z[0], p * x[1], f * y[1], q * z[1], -z[1], p * x[2], f * y[2], q * z[2], -z[2], p * t[0], f * t[1], q * t[2] + r, -t[2]]);
  }
  const sunFrame = (az, el) => ({ D: [cos(el) * sin(az), -sin(el), -cos(el) * cos(az)], U: [cos(az), 0, sin(az)], V: [sin(el) * sin(az), cos(el), -sin(el) * cos(az)] });
  const BOX = [-7.8, -4.4, 1 / 15.6, 1 / 14.4], IB = new Float32Array(MAXP * 16), men = new Float32Array(MAXP * 4), sz = new Float32Array(MAXP * 4);
  const each = (order, fn) => { for (const k of KINDS) { const o = order[k]; if (!o || !o[1]) continue; const m = IM[k]; gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let i = 0; i < 4; i++) attr(3 + i, 4, 64, o[0] * 64 + i * 16, 1); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, o[1]); } };
  /* s: { sun:{az,el,c,sky}, cam:{eye,at,fov}, t, men:[{kind, m:[12 numbers], black, seed, real, foot:[x,z,x2,z2], r:[a,b,strength]}] } and Folk.out */
  function draw(s) {
    const W = canvas.width, H = canvas.height, { D, U, V } = sunFrame(s.sun.az, s.sun.el), VP = look(s.cam.eye, s.cam.at, s.cam.fov, W / H), F = Folk.out, order = {}; let n = 0; draw.VP = VP; draw.sun = { D, U, V };
    for (const k of KINDS) { order[k] = [n, 0]; for (const p of s.men) if (p.kind === k) { IB.set(p.m, n * 16); IB.set([p.black ? 1 : 0, p.seed, KINDS.indexOf(k), p.real], n * 16 + 12); men.set(p.foot, n * 4); sz.set(p.r, n * 4); n++; order[k][1]++; } }
    gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, IB.subarray(0, n * 16)); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, F.C.subarray(0, F.c * 8)); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, F.T.subarray(0, F.t * 4));
    gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); for (const i of [0, 1]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SZ, SZ); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    const light = P => { gl.useProgram(P.p); gl.uniform3fv(P.u.U, U); gl.uniform3fv(P.u.V, V); gl.uniform3fv(P.u.D, D); gl.uniform4fv(P.u.box, BOX); };
    light(real); each(order, 0); light(tris); gl.bindVertexArray(tv); gl.drawArrays(gl.TRIANGLES, 0, F.t); light(caps); gl.bindVertexArray(cv);
    const run = (a, b) => { gl.bindBuffer(gl.ARRAY_BUFFER, cb); attr(0, 4, 32, a * 32, 1); attr(1, 4, 32, a * 32 + 16, 1); if (b > a) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b - a); }, hd = F.c - (F.heads || 0);
    gl.uniform1f(caps.u.far, 0); run(0, F.h); gl.uniform1f(caps.u.far, 1); gl.depthFunc(gl.ALWAYS); run(F.h, hd); gl.depthFunc(gl.LEQUAL); gl.uniform1f(caps.u.far, 0); run(hd, F.c);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(.02, .015, .02, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dt); gl.bindSampler(0, plain); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dt); gl.bindSampler(1, cmp); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, nz);
    const scene = P => { light(P); gl.uniform1i(P.u.sm, 0); gl.uniform1i(P.u.sc, 1); gl.uniform1i(P.u.nz, 2); gl.uniform3fv(P.u.sunC, s.sun.c); gl.uniform3fv(P.u.sky, s.sun.sky); gl.uniform1f(P.u.T, s.t); gl.uniform1f(P.u.leaf, s.leaf ?? 1); gl.uniform2f(P.u.res, W, H); gl.uniformMatrix4fv(P.u.VP, false, VP); gl.uniform3fv(P.u.eye, s.cam.eye); };
    const wall = (m, first, cnt, part) => { gl.uniform1f(room.u.mir, m); gl.uniform1f(room.u.part, part); gl.bindVertexArray(rv); gl.drawArrays(gl.TRIANGLES, first, cnt); };
    scene(room); gl.uniform4fv(room.u.men, men); gl.uniform4fv(room.u.size, sz); gl.uniform1i(room.u.nmen, n); wall(1, 0, 6, 0);
    scene(piece); gl.uniform1f(piece.u.mir, 1); each(order);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(room.p); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); wall(0, 6, 6, 1); gl.disable(gl.BLEND); wall(0, 12, 24, 1); wall(0, 0, 6, 0);
    gl.useProgram(piece.p); gl.uniform1f(piece.u.mir, 0); each(order);
    scene(dust); gl.uniform3f(dust.u.dc, s.sun.c[0] * .085, s.sun.c[1] * .075, s.sun.c[2] * .06); gl.uniform1f(dust.u.px, H * .036); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(none); gl.drawArrays(gl.POINTS, 0, s.dust ?? 260); gl.disable(gl.BLEND); gl.depthMask(true);
  }
  return { gl, draw, look, sunFrame, shadowSize, bytes, H: { D: 0 } };
};
