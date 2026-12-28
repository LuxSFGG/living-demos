/* scene.js - everything on the graphics card. Two feathers are grown barb by barb into two small textures; the tails, bodies and legs are laid from them and from round pegs. Then the black water that mirrors it all. */
window.Scene = canvas => {
  'use strict';
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const { sin, cos, PI, tan, hypot, floor, max, min } = Math, P = Live.program, N = 28, small = min(innerWidth, innerHeight) < 600 && !window.FILM, film = Film(gl, { small, samples: small ? 2 : 4, prog: (a, b) => P(gl, a, b), shafts: 1, sharp: .25 }); if (!film) return null;
  const HEAD = `precision highp float;precision highp int;uniform float time;uniform vec3 eye,lamp;uniform vec4 glow;
const float PI=3.14159265;float hash(float n){return fract(sin(n*12.9898)*43758.5453);}float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
vec3 spec(float l){vec3 d=(vec3(l)-vec3(604.,540.,462.))/vec3(38.,33.,30.);vec3 c=exp(-d*d);c.r+=.10*exp(-pow((l-428.)/20.,2.));c*=vec3(1.05,.66,1.12);return mix(vec3(dot(c,vec3(.3,.55,.15))),c,.86);}
vec3 tone(vec3 c){return clamp(c,0.,14.);}
`;
  const buf = (data, t = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, data, use); return b; };
  // one mesh drawn many times: A = shared corners, I = numbers per copy
  function mesh(prog, attr, data, idx, inst) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); const at = (name, size, stride, off, div) => { const l = gl.getAttribLocation(prog.p, name); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, off * 4); if (div) gl.vertexAttribDivisor(l, 1); };
    buf(data); let st = attr.reduce((s, a) => s + a[1], 0), o = 0; for (const [n, s] of attr) { at(n, s, st, o); o += s; } const eb = buf(idx, gl.ELEMENT_ARRAY_BUFFER); let ib = null; if (inst) { ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, inst.data || inst.max * 4 * inst.attr.reduce((s, a) => s + a[1], 0), inst.data ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); st = inst.attr.reduce((s, a) => s + a[1], 0); o = 0; for (const [n, s] of inst.attr) { at(n, s, st, o, 1); o += s; } }
    gl.bindVertexArray(null); return { v, ib, st, n: idx.length, count: inst && inst.data ? inst.data.length / st : 0, draw(c) { gl.bindVertexArray(v); inst ? gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, c ?? this.count) : gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); }, put(a, c) { gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a, 0, c * st); } };
  }
  const grid = (a, b) => { const v = [], i = []; for (let y = 0; y <= b; y++) for (let x = 0; x <= a; x++) v.push(x / a * 2 - 1, y / b); for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) { const k = y * (a + 1) + x; i.push(k, k + 1, k + a + 1, k + 1, k + a + 2, k + a + 1); } return [new Float32Array(v), new Uint16Array(i)]; };

  /* ---------- the two feathers ---------- */
  const FULL = `in vec2 q;out vec2 p;void main(){p=q;gl_Position=vec4(q,.999,1);}`, tri = new Float32Array([-1, -1, 3, -1, -1, 3]), tidx = new Uint16Array([0, 1, 2]);
  // each barb leaves the shaft at b with a slant that closes towards the tip; for every point we look for the barb it lies on. R light on the fibre, G a number of its own, B slant, A how much is there
  const bake = P(gl, FULL, HEAD + `in vec2 p;out vec4 o;uniform float kind;
float slant(float b){return kind<.5?mix(1.02,.04,smoothstep(.10,1.,b)):mix(1.15,.02,pow(clamp(b,0.,1.),1.4));}
float reach(float b){if(kind>.5)return mix(.75,1.0,smoothstep(0.,.3,b));return mix(.62,.86,smoothstep(.0,.5,b));}
void main(){vec2 u=vec2(p.x,p.y*.5+.5);float asp=kind<.5?4.:1.3,x=abs(u.x),v=u.y*asp;float lo=-.6,hi=1.;
 for(int i=0;i<16;i++){float m=(lo+hi)*.5,a=slant(m);float vx=m*asp*.985+x/tan(max(a,.02));if(vx>v)hi=m;else lo=m;}
 float b=(lo+hi)*.5,a=slant(b),t=x/sin(max(a,.02));float n=kind<.5?150.:70.,side=u.x<0.?17.:0.,id=floor(b*n+side*.03),f=fract(b*n+side*.03);float r1=hash(id+side),r2=hash(id*1.7+side+9.);
 // the outline: an egg round the eye, loose hairs below it
 float len,cov,w;if(kind<.5){vec2 c=vec2(u.x/.90,(u.y-.845)/.150);float egg=1.-length(c);float dense=smoothstep(-.10,.10,egg+(r1-.5)*.13);
  float below=smoothstep(.80,.66,u.y);len=reach(b)*(.72+.42*r1);float loose=(1.-smoothstep(len*.92,len,x))*smoothstep(.0,.05,u.y)*below;
  // two or three barbs hang together, with gaps you can see through
  float g=b*n*.36+side,gf=abs(fract(g+noise(vec2(t*3.,g*.6))*.5)-.5)*2.;float strand=smoothstep(.34+.5*x,.12+.3*x,gf);cov=max(dense,loose*strand*.96);w=dense;}
 else{float egg=1.-length(vec2(u.x/.93,(u.y-.50)/.49));cov=smoothstep(0.,.05,egg+(r1-.5)*.07);cov*=mix(.75+.25*r2,1.,smoothstep(.1,.35,u.y));w=1.;}
 float fib=.5+.5*cos((f-.5)*2.*PI);float barbule=.5+.5*sin(t*230.+f*9.);float light=mix(.35,1.,fib)*(.80+.20*barbule)*(.72+.40*r2);
 float shaft=1.-smoothstep(.012,.024,x*(kind<.5?1.:.55));cov=max(cov,shaft*step(u.y,.9)*(kind<.5?1.:.0));
 o=vec4(light,r1,a/1.5708,cov);}`);
  function grow(kind, w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.log2(max(w, h)), gl.RGBA8, w, h); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); gl.useProgram(bake.p); gl.uniform1f(bake.u.kind, kind); full.draw(); gl.deleteFramebuffer(f); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 6); return t; }
  const full = mesh(bake, [['q', 2]], tri, tidx); gl.disable(gl.BLEND); const texTail = grow(0, 512, 2048), texBody = grow(1, 256, 512); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  /* ---------- the tail ---------- */
  // a: angle, length, half width, own number. b: kind (0 scale, 1 eye, 2 fork at the rim), where the strip begins, layer, rows of the great tail (0 = always there)
  const FAN = HEAD + `uniform mat4 V,M;uniform float U[16];uniform vec4 fan,mode;uniform vec4 wave[4];in vec4 a,b;
float open(float lag){float k=clamp(lag*30.,0.,14.99);int i=int(k);return mix(U[i],U[i+1],k-float(i));}
float big(){return b.w<.5?1.:smoothstep(0.,1.,clamp(fan.y*3.4-(b.w-1.)*.45-a.w*.35,0.,1.));}
vec3 pt(float s,float G){float r=s*a.y*G,u=open(s*.15+a.w*.045+abs(a.x)*.05),e=u*1.5708;float th=a.x*mix(.06,1.,smoothstep(.08,.96,u)+max(u-1.,0.)*.5);
 th+=fan.x*s*(.030*sin(time*31.+a.x*7.+a.w*2.)+.022*sin(time*23.-a.x*11.));th+=.006*s*sin(time*1.3+a.w*40.);
 vec3 op=vec3(sin(th),cos(th),-.10),cl=vec3(a.x*.12,-.10,-1.);vec3 d=normalize(cl*cos(e)+op*sin(e));vec3 q=d*r;q.z+=sin(e)*(.050*r*r-.02*r)-b.z*.035-fan.x*.03*s*sin(time*27.+a.x*9.);q.y+=max(cos(e),0.)*(.10*sin(min(r*1.1,3.))-.035*r*r*.3);return q;}
// what the eyes show: 1 rings, 2 a heart, 3 a wheel, 4 all of them
float heart(vec2 p){p.x=abs(p.x);p.y+=.25;float d=p.y+p.x>1.?sqrt(dot(p-vec2(.25,.75),p-vec2(.25,.75)))-.35355:sqrt(min(dot(p-vec2(0,1),p-vec2(0,1)),dot(p-.5*max(p.x+p.y,0.),p-.5*max(p.x+p.y,0.))))*sign(p.x-p.y);return d;}
vec4 show(float m,vec2 p,float n){float r=length(p),t=atan(p.x,p.y);if(m<.5)return vec4(0);if(m<1.5){float w=pow(.5+.5*cos(r*4.6-time*8.),5.);return vec4(mix(vec3(.08,1.,.95),vec3(.07,.42,1.75),.5+.5*sin(r*2.-time*2.)),w);}
 if(m<2.5){float beat=pow(.5+.5*cos(time*2.*PI/1.375*2.),4.);float d=heart((p-vec2(0.,1.58))/(1.62+.08*beat)+vec2(0.,.32));return vec4(mix(vec3(1.9,.10,.22),vec3(1.9,.34,.12),n*.6),smoothstep(.03,-.03,d)*(.85+.5*beat)+.02);}
 if(m<3.5){float w=pow(.5+.5*cos(t*6.+r*2.2-time*6.),4.);return vec4(mix(vec3(1.9,.75,.10),vec3(.1,1.1,1.),step(.5,fract((t*6.+r*2.2-time*6.)/12.566))),w);}
 return vec4(mix(vec3(1.7,.85,.18),vec3(.12,1.1,1.1),smoothstep(.3,.7,fract(r*.55-time*.7+n*.2))),.65+.5*sin(time*9.+n*40.+r*3.));}
vec4 pearl(vec2 p,float n){float r=length(p),t=atan(p.x,p.y);float w=pow(.5+.5*cos(r*2.6-time*5.),3.);return vec4(mix(vec3(.80,1.0,1.25),vec3(1.30,.98,.58),w),.33+.52*w);}
vec4 lampAt(vec2 p,float n){if(fan.z>.5){vec4 c=pearl(p,n);c.a*=mode.w;return c;}vec4 A=show(mode.x,p,n),B=show(mode.y,p,n);float k=smoothstep(0.,1.,clamp(mode.z*1.6-n*.6,0.,1.));vec4 c=vec4(mix(A.rgb,B.rgb,k),mix(A.a,B.a,k)*mode.w);for(int i=0;i<4;i++){float d=length(p-wave[i].xy)-wave[i].z;float w=exp(-d*d*9.)*wave[i].w;c=vec4(mix(c.rgb,vec3(.30,1.25,1.05),w/(w+c.a+.02)),c.a+w);}return c;}
`;
  const fanP = P(gl, FAN + `in vec2 q;out vec2 uv;out vec3 W,T,B;out vec4 dat,lit;flat out vec2 kd;
void main(){float G=big();float s0=b.y,wx=b.x>.5&&b.x<1.5?1.34:1.,qy=b.x>.5&&b.x<1.5?q.y*1.055:q.y,s=mix(s0,1.,qy);vec3 p=pt(s,G),t=normalize(pt(s+.03,G)-pt(s-.03,G));float u=open(s*.15);vec3 n0=normalize(mix(vec3(0,1,.0),vec3(0,.0,1),smoothstep(.1,.8,u)));vec3 w=normalize(cross(t,n0));float tw=(a.w-.5)*.7;vec3 n=cross(w,t);w=normalize(w*cos(tw)+n*sin(tw));
 float wd=a.z*(b.w>.5?G:1.)*mix(.55,1.,smoothstep(.0,.7,u));p+=w*q.x*wx*wd+cross(w,t)*(-.10*q.x*q.x*wd);vec4 wp=M*vec4(p,1);wp.y=max(wp.y,.012);W=wp.xyz;T=mat3(M)*t;B=mat3(M)*w;uv=vec2(q.x*wx,qy);kd=vec2(b.x,b.w);dat=vec4(s,a.w,u,length(p));
 vec2 c=vec2(sin(a.x),cos(a.x))*a.y*(1.-.15*(1.-b.y))*G;lit=lampAt(c,a.w)*smoothstep(.5,1.,u);gl_Position=G<.02?vec4(2,2,2,1):V*wp;}`,
    HEAD + `in vec2 uv;in vec3 W,T,B;in vec4 dat,lit;flat in vec2 kd;out vec4 o;uniform sampler2D tail,plain;uniform vec4 fan;uniform float fade;
void main(){vec2 st=vec2(uv.x*.5+.5,uv.y);float K=kd.x,white=fan.z;vec4 k=K<.5?texture(plain,st):texture(tail,st);if(K>1.5){k=texture(tail,vec2(st.x,uv.y*.70));float v=uv.y;k.a*=1.-smoothstep(-.02,.02,v-.72-.25*abs(uv.x)-.03*k.g);}
 if(abs(uv.x)>1.||uv.y>1.)k.a=0.;float cov=k.a,sd=0.;if(K>.5&&K<1.5){float q=length(vec2(uv.x/.98,(uv.y-.838)/.170));sd=smoothstep(1.30,.86,q)*.62;}if(K>.5&&K<1.5){float q=length(vec2(uv.x/.90,(uv.y-.845)/.150));float fr=smoothstep(.80-.42*fan.z,1.02,q);cov*=mix(1.,smoothstep(.16,.55+.12*fan.z,k.r+.25*(k.g-.5)),fr*(.92+.08*fan.z));sd*=1.+.35*fan.z;}else if(K<.5){float q=length(vec2(uv.x/.93,(uv.y-.5)/.49));cov*=mix(1.,smoothstep(.12,.5,k.r),smoothstep(.72,1.,q));}if(max(cov,sd)<.015)discard;vec3 t=normalize(T),w=normalize(B),n=normalize(cross(w,t));vec3 E=eye-W,L=lamp-W;float ld=length(L);vec3 e=normalize(E);L/=ld;if(dot(n,e)<0.)n=-n;float a=k.b*1.5708;vec3 fi=normalize(t*cos(a)+w*(uv.x<0.?-1.:1.)*sin(a));
 // barbs are cylinders: light runs along the line where they lie across it
 vec3 H=normalize(L+e);float tH=dot(fi,H),nH=max(dot(n,H),0.);float an=pow(max(1.-tH*tH,0.),14.),an2=pow(max(1.-tH*tH,0.),70.);float att=pow(31./(9.+ld*ld),1.45);
 float r=(k.g-.5),lam=556.,dark=1.,em=0.;vec3 wz=vec3(0.);vec3 pig=vec3(.05,.035,.01);
 float ez=9.;if(K>.5&&K<1.5){vec2 c=vec2(uv.x/.90,(uv.y-.845)/.150);ez=length(c)+r*.13;vec2 h=vec2(uv.x/.34,(uv.y-.862)/.052);float notch=smoothstep(.0,-.95,h.y)*exp(-h.x*h.x*7.)*1.15;float pu=length(h*vec2(1.,h.y<0.?.92:1.06))+notch+r*.12;
  float tq=length(vec2(uv.x/.53,(uv.y-.855)/.088))+r*.12;
  lam=mix(572.,552.,smoothstep(.90,1.02,ez));dark=mix(1.,.62,smoothstep(.90,.96,ez)*(1.-smoothstep(1.,1.1,ez)));float br=1.-smoothstep(.80,.88,ez);lam=mix(lam,594.,br);pig=mix(pig,vec3(.15,.055,.010),br);dark=mix(dark,.80,br);
  float ri=smoothstep(.80,.84,ez)*(1.-smoothstep(.88,.93,ez));dark*=1.-.55*ri;float bt=1.-smoothstep(.97,1.05,tq);lam=mix(lam,503.,bt);dark=mix(dark,1.42,bt);pig=mix(pig,vec3(.0,.06,.07),bt);float bp=1.-smoothstep(.95,1.06,pu);lam=mix(lam,470.,bp);dark=mix(dark,.40,bp);pig=mix(pig,vec3(.006,.006,.05),bp);em=bt*(1.-bp*.75)+.12*br;wz=vec3(br,bt,bp);}
 else if(K<.5){lam=mix(572.,508.,smoothstep(.35,.95,uv.y+r*.1));dark=mix(.10,.62,smoothstep(.28,.62,uv.y))*(1.-.75*smoothstep(.80,.97,length(vec2(uv.x/.93,(uv.y-.5)/.49))));pig=vec3(.03,.035,.01);}
 else{lam=552.;}
 float tip=1.-nH;lam+=-mix(46.,15.,wz.y)*tip+r*mix(26.,15.,wz.y)+(dat.y-.5)*16.+10.*sin(dat.w*2.+time*.35);
 float sw=.55+.75*pow(nH,5.);vec3 c=spec(lam)*dark*(.05+1.0*an*sw+2.6*an2*sw)*k.r*att*(ez<1.05?mix(vec3(.92,.62,.40),vec3(1.2,1.12,1.1),wz.y):mix(vec3(.30,.50,.20),vec3(1.15,.62,.16),clamp(.25+1.1*tip+.5*r,0.,1.))*mix(.30,.62,k.g));c+=pig*(.5+.9*max(dot(n,L),0.))*k.r*att;c+=vec3(.95,.92,.80)*an2*.16*k.r*att;c+=vec3(.20,.34,.55)*.10*k.r*pow(1.-max(dot(n,e),0.),2.);
 if(white>.0){float eye_=K>.5&&K<1.5?1.:0.;vec3 iv=mix(vec3(.74,.84,1.),vec3(1.,.985,.95),eye_*(1.-smoothstep(.98,1.06,ez)));if(K<.5)iv=vec3(.93,.95,1.)*smoothstep(.2,.75,uv.y);float ring=eye_*smoothstep(.10,.03,abs(ez-.86));iv=mix(iv,vec3(1.,.88,.70),max(ring*.35,wz.x*(1.-wz.y)*.22));iv=mix(iv,vec3(.36,.66,1.),wz.y*(1.-wz.z)*.80);iv=mix(iv,vec3(1.,.96,.88),wz.z);
  vec3 pe=spec(500.+120.*sin(tip*9.+dat.y*5.+uv.y*4.))*.16;float edg=ez<1.06?mix(1.12,.62,smoothstep(.55,1.03,ez)*eye_):.46;c=mix(c,((iv*(.34+.85*an*sw+1.9*an2*sw)+pe*an)*att*mix(.06,1.12,k.r*k.r*.55+k.r*.45))*edg*vec3(.90,.95,1.05),white);em=eye_*(.10*(1.-smoothstep(.9,1.,ez))+.55*wz.y*(1.-wz.z)+1.1*wz.z)+.03;}
 if(K>.5&&K<1.5){vec2 bw=vec2(uv.x/.90,(uv.y-.845)/.150);float up=dot(bw,normalize(vec2(-.55,.8)));c*=mix(.70,1.34,smoothstep(-.9,.9,up))*mix(1.,.80,smoothstep(.5,1.,length(bw)));c+=vec3(.55,.75,1.)*.035*k.r*smoothstep(.25,1.,up)*att;}
 // the shaft
 float sh=1.-smoothstep(.010,.026,abs(uv.x));sh*=K<.5?.25:1.-smoothstep(.70,.80,uv.y);c=mix(c,vec3(.55,.47,.32)*(.25+.6*an)*att*.8,sh*.8);
 // each feather lies in the shade of the ones in front, more so towards the root
 c*=mix(.22,1.,smoothstep(.0,.55,uv.y+(K<.5?.25:0.)));c*=mix(1.,.62,smoothstep(3.,6.5,dat.w))*(1.+1.4*(1.-smoothstep(.1,.7,dat.z)));
 {vec3 lc=lit.rgb*lit.rgb;float la=min(lit.a,1.5),core=K>.5&&K<1.5?exp(-ez*ez*5.5):0.;c+=lc*la*(em*.62+.07*smoothstep(.55,.8,uv.y))*(.06+1.5*k.r*k.r)*mix(.8,1.35,core);if(K>.5&&K<1.5){float rg=exp(-pow((ez-.62)/.16,2.)),ot=exp(-pow((ez-.93)/.07,2.));c+=lc*la*(rg*.95+ot*.30)*(.06+1.6*k.r*k.r)*(1.-.4*white)+mix(lc,vec3(1.,.93,.8),.25)*la*la*exp(-ez*ez*16.)*.8*(.2+1.1*k.r);}}c*=1.-.62*min(glow.w,1.)*(1.-min(lit.a,1.))*(1.-white);
 float rs=fade*smoothstep(.0,.10,uv.y+(K<.5?.1:0.)),al=cov*rs;o=vec4(tone(c)*al,al+(1.-al)*sd*rs*(1.-white*.45));}`);
  const rnd = i => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5453; return x - floor(x); };
  const DATA = (() => { const F = []; let k = 0; const row = (r, type, w, half, layer, ext, gap, tex) => { const n = Math.round(2 * half * r / gap); for (let i = 0; i <= n; i++) { const odd = layer % 2 ? .5 : 0; if (odd && i === n) continue; const a = ((i + odd) / n * 2 - 1) * half, s = rnd(++k); F.push([a + (rnd(k + 500) - .5) * .03, r * (1 + (rnd(k + 900) - .5) * .035), w * (.94 + .12 * rnd(k + 77)), s, type, max(.04, 1 - tex * w / r), layer, ext]); } };
    // the great tail (rows that only grow when he gives everything), then the forks at the rim, then eyes, then scales; far first
    for (let j = 6; j >= 1; j--) row(2.45 + j * .56 + (j === 6 ? .1 : 0), j === 6 ? 2 : 1, .25 + .022 * j, 1.62 - .02 * j, 20 + j, j, .47 + .02 * j, 8);
    row(2.86, 2, .15, 1.80, 11, 0, .115, 8); [2.62, 2.40, 2.17, 1.94, 1.71, 1.48, 1.27, 1.07].forEach((r, i) => row(r, 1, .172 - .0085 * i, 1.82, 9 - i, 0, .305 - .016 * i, 8));
    for (let i = 0; i < 9; i++) row(1.02 - i * .088, 0, .062 - .0025 * i, 1.95, -i * .4 | 0, 0, .066, 2.6 * 1.3 / 1.3); return F; })();
  const fanA = [['a', 4], ['b', 4]], fanD = new Float32Array(DATA.flat()), fan = mesh(fanP, [['q', 2]], ...grid(2, 14), { attr: fanA, data: fanD });
  const haloP = P(gl, FAN + `in vec2 q;out vec2 h;out vec4 c;uniform vec4 res;void main(){float G=big();h=vec2(q.x,q.y*2.-1.);vec3 p=pt(1.-.15*(1.-b.y),G);vec4 wp=M*vec4(p,1);wp.y=max(wp.y,.02);vec4 l=lampAt(vec2(sin(a.x),cos(a.x))*a.y*(1.-.15*(1.-b.y))*G,a.w)*smoothstep(.6,1.,open(.1));c=l;c.a*=1.-fan.z*.45;float z=(b.w>.5?.50:.30)*(.8+.2*min(l.a,1.5));gl_Position=(b.x<.5||b.x>1.5||l.a<.03||G<.05)?vec4(2,2,2,1):V*wp+vec4(h*z*res.xy,0,0);}`,
    HEAD + `in vec2 h;in vec4 c;out vec4 o;void main(){float d=dot(h,h);if(d>1.)discard;float g=pow(1.-d,3.);float v=min(c.a,1.6)*(g*.07+.05*pow(g,6.));vec3 h3=c.rgb/(max(c.r,max(c.g,c.b))+.01);o=vec4(h3*h3*v,0.);}`);
  const halo = mesh(haloP, [['q', 2]], ...grid(1, 1), { attr: fanA, data: fanD });

  /* ---------- the bodies: a tube along a spine of 28 rings, and a coat of small feathers laid on it ---------- */
  const BODY = HEAD + `uniform mat4 V,M;uniform vec4 sp[${N}],sd[${N}];uniform float hen;
void ring(float s,float a,out vec3 p,out vec3 n,out vec3 t){float k=clamp(s,0.,.9999)*${N - 1}.;int i=int(k);float f=k-float(i);int h=max(i-1,0),j=min(i+1,${N - 1}),l=min(i+2,${N - 1});vec3 A=sp[i].xyz,B=sp[j].xyz,ta=(B-sp[h].xyz)*.5,tb=(sp[l].xyz-A)*.5;float f2=f*f,f3=f2*f;
 vec3 c=A*(2.*f3-3.*f2+1.)+ta*(f3-2.*f2+f)+B*(3.*f2-2.*f3)+tb*(f3-f2);t=normalize(mix(ta,tb,f)+1e-5);vec3 S=normalize(mix(sd[i].xyz,sd[j].xyz,f));S=normalize(S-t*dot(S,t));vec3 U=cross(t,S);float g=f*f*(3.-2.*f),rx=mix(sp[i].w,sp[j].w,g),ry=mix(sd[i].w,sd[j].w,g);p=c+S*cos(a)*rx+U*sin(a)*ry;n=normalize(S*cos(a)*ry+U*sin(a)*rx);
 float dr=(mix(sp[j].w,sp[l].w,f)-mix(sp[h].w,A==B?sp[i].w:sp[i].w,f))/max(distance(B,A)*2.,1e-3);n=normalize(n-t*clamp(dr,-1.2,1.2));}
`;
  // the colours of both animals, by place on the body: s along the spine, a round it (0 side, +90 degrees back, -90 belly)
  const COAT = `uniform float hen;
void coat(float s,float a,float r,out float lam,out float ir,out vec3 pig){float d=sin(a),neck=smoothstep(.30,.42,s);
 if(hen<.5){lam=mix(505.,468.,smoothstep(.26,.44,s));lam=mix(lam,460.,smoothstep(.6,.8,s));lam+=14.*d*(1.-neck);ir=mix(.55,1.35,smoothstep(.20,.42,s));pig=mix(vec3(.012,.03,.025),vec3(.004,.018,.10),neck);if(s<.24){lam=mix(530.,lam,smoothstep(.10,.24,s));}}
 else{float n2=smoothstep(.36,.46,s)*(1.-smoothstep(.70,.80,s));lam=mix(560.,528.,neck);ir=n2*.85;vec3 br=mix(vec3(.105,.060,.032),vec3(.20,.125,.070),r);vec3 cream=vec3(.40,.31,.21);pig=mix(br,cream,smoothstep(.05,-.95,d)*(1.-smoothstep(.40,.50,s)));pig=mix(pig,vec3(.10,.10,.05),n2*.8);pig=mix(pig,vec3(.30,.16,.07),smoothstep(.74,.80,s));pig=mix(pig,cream,smoothstep(.70,.78,s)*smoothstep(-.1,-.6,d));}}
vec3 shade(vec3 W,vec3 n,vec3 fi,float lam,float ir,vec3 pig,float fib){vec3 E=normalize(eye-W),L=lamp-W;float ld=length(L);L/=ld;vec3 H=normalize(L+E);float tH=dot(fi,H),an=pow(max(1.-tH*tH,0.),10.),nH=max(dot(n,H),0.),df=max(dot(n,L)*.75+.25,0.),att=pow(31./(9.+ld*ld),1.45),rim=pow(1.-max(dot(n,E),0.),3.);
 vec3 c=pig*(vec3(.05,.08,.13)*(1.2+.8*n.y)+df*vec3(1.25,1.08,.88))*fib*att;c+=spec(lam+22.-95.*(1.-nH))*ir*(.07+.95*an*pow(nH,2.)+1.5*pow(nH,16.))*df*fib*att;vec3 bl=normalize(vec3(W.x*.15,1.2,-1.));c+=(glow.rgb*glow.w*1.3+vec3(.16,.28,.50))*rim*(.25+.95*max(dot(n,bl),0.))*fib*1.6*(.35+pig*1.2+ir*.5);c+=glow.rgb*glow.w*.05*(pig*4.+.1);return c;}
`;
  const cardP = P(gl, BODY + `in vec2 q;in vec4 a;out vec2 uv;out vec3 W,Nn,T,B;out vec3 d;void main(){vec3 p,n,t;ring(a.x,a.y,p,n,t);vec3 D=normalize(-t+n*.17),w=normalize(cross(n,D));float l=a.z*1.45;p+=D*l*(q.y-.12)+w*q.x*a.z*.62-n*(q.x*q.x*.16+q.y*q.y*.10)*a.z+n*(.006+.010*a.w);vec4 wp=M*vec4(p,1);wp.y=max(wp.y,.01);W=wp.xyz;Nn=mat3(M)*normalize(n+w*q.x*.45+D*(q.y-.4)*.35);T=mat3(M)*D;B=mat3(M)*w;uv=q;d=vec3(a.x,a.y,a.w);gl_Position=V*wp;}`,
    HEAD + COAT + `in vec2 uv;in vec3 W,Nn,T,B,d;out vec4 o;uniform sampler2D plain;uniform float soft;void main(){vec4 k=texture(plain,vec2(uv.x*.5+.5,uv.y));if(k.a<soft)discard;float al=soft>.3?1.:clamp((k.a-.5)/max(fwidth(k.a),1e-4)+.5,0.,1.);float lam,ir;vec3 pig;coat(d.x,d.y,d.z,lam,ir,pig);lam+=(d.z-.5)*14.+(k.g-.5)*22.;float a=k.b*1.5708;vec3 fi=normalize(normalize(T)*cos(a)+normalize(B)*(uv.x<0.?-1.:1.)*sin(a));
 float edge=length(vec2(uv.x/.93,(uv.y-.5)/.49)),ao=mix(.20,1.,smoothstep(.25,.80,uv.y));float bar=1.;if(hen>.5&&d.x<.42)bar=mix(1.,.62,smoothstep(.62,.72,edge)*(1.-smoothstep(.84,.9,edge)));vec3 c=shade(W,normalize(Nn),fi,lam,ir,pig*bar,mix(.45,1.15,k.r))*ao;c*=1.+(hen>.5?.35:.9)*smoothstep(.72,.95,edge);o=vec4(tone(c),al);}`);
  const skinP = P(gl, BODY + `in vec2 q;out vec3 W,Nn,T;out vec2 d;void main(){vec3 p,n,t;float a=q.x*PI;ring(q.y,a,p,n,t);vec4 wp=M*vec4(p-n*.018,1);W=wp.xyz;Nn=mat3(M)*n;T=mat3(M)*t;d=vec2(q.y,a);gl_Position=V*wp;}`,
    HEAD + COAT + `in vec3 W,Nn,T;in vec2 d;out vec4 o;void main(){float lam,ir;vec3 pig;float s=d.x,a=d.y;coat(s,a,.4,lam,ir,pig);float fz=noise(vec2(a*42.,s*420.))*.6+noise(vec2(a*90.,s*900.))*.4;float el=asin(clamp(sin(a),-1.,1.));
 // the face: white above and below the eye, a black line through it
 float up=smoothstep(.36,.46,el+fz*.12)*(1.-smoothstep(.82,.95,el+fz*.10))*smoothstep(.842,.862,s+fz*.01)*(1.-smoothstep(.955,.975,s));float lo=smoothstep(-.20,-.30,el-fz*.1)*(1.-smoothstep(-1.0,-1.15,el))*smoothstep(.832,.852,s+fz*.012)*(1.-smoothstep(.925,.945,s));float ln=(1.-smoothstep(.22,.40,abs(el-.05)+fz*.1))*smoothstep(.845,.865,s);
 float wh=max(up,lo);ir*=1.-max(wh,ln);pig=mix(pig,hen>.5?vec3(.05,.03,.02):vec3(.008,.008,.014),ln*.95);pig=mix(pig,vec3(.92,.90,.86),wh);
 vec3 c=shade(W,normalize(Nn),normalize(T),lam,ir,pig,.62+.55*fz);c*=s<.80?.4:mix(1.,.55,(1.-wh)*step(ln,.5));o=vec4(tone(c),1.);}`);
  const skin = mesh(skinP, [['q', 2]], ...grid(28, 84)), cards = [0, 1].map(hen => { const A = []; let s = .02, k = 0; const R = hen ? BIRD.R1 : BIRD.R0, L = hen ? BIRD.L1 : BIRD.L0; while (s < .862) { const i = min(N - 2, floor(s * (N - 1))), r = max(.02, (R[i][0] + R[i][1]) / 2), z = s < .30 ? .115 : s < .74 ? .115 - .067 * (s - .30) / .44 : .048 - .022 * min(1, (s - .74) / .08), n = Math.round(2 * PI * r / (z * .66)); k++; for (let j = 0; j < n; j++) A.push(s + (rnd(k * 31 + j) - .5) * z * .55 / L, ((j + (k % 2) * .5 + (rnd(k * 3 + j * 11) - .5) * .5) / n * 2 - 1) * PI, z * (.9 + .2 * rnd(k * 7 + j * 3)), rnd(k * 13 + j * 5)); s += z * .42 / L * (s > .22 && s < .47 ? .48 : 1); } return mesh(cardP, [['q', 2]], ...grid(4, 3), { attr: [['a', 4]], data: new Float32Array(A) }); });

  /* ---------- loose feathers: crest, wing quills, her short tail, down ---------- */
  const quillP = P(gl, HEAD + `uniform mat4 V;in vec2 q;in vec3 p0,p1,p2;in vec4 e;out vec2 uv;out vec3 W,T,B,Nn;flat out vec4 k;void main(){float s=q.y;vec3 n=normalize(cross(p2,p1));vec3 p=p0+p1*s+n*e.y*s*s*length(p1)+p2*q.x-n*q.x*q.x*length(p2)*.25;p.y=max(p.y,.008);W=p;T=normalize(p1);B=normalize(p2);Nn=normalize(n+B*q.x*.5);uv=q;k=e;gl_Position=V*vec4(p,1);}`,
    HEAD + `in vec2 uv;in vec3 W,T,B,Nn;flat in vec4 k;out vec4 o;uniform sampler2D plain;void main(){vec4 x=texture(plain,vec2(uv.x*.5+.5,uv.y));float K=k.x,al=x.a;vec3 pig;float ir=0.,lam=500.;
 if(K<.5){float sh=1.-smoothstep(.05,.10,abs(uv.x)),fanw=length(vec2(uv.x/.95,(uv.y-.84)/.16));al=max(sh,1.-smoothstep(.86,1.,fanw+x.g*.12))*step(.01,uv.y);pig=k.z>.5?vec3(.22,.13,.05):vec3(.004,.02,.07);ir=fanw<1.?(k.z>.5?.35:1.5):.1;lam=k.z>.5?540.:486.;}
 else if(K<1.5){pig=mix(vec3(.23,.075,.022),vec3(.135,.042,.014),x.g);pig=mix(pig,vec3(.03,.035,.05),smoothstep(.62,.98,uv.y+x.g*.10-.05)*.85);pig=mix(pig,vec3(.42,.26,.14),smoothstep(.80,.93,abs(uv.x))*.5);pig*=1.-.8*(1.-smoothstep(.02,.06,abs(uv.x)));pig*=mix(.25,1.,smoothstep(.0,.55,uv.y))*mix(.55,1.1,smoothstep(-.9,.8,uv.x));}
 else if(K<2.5){float ba=.5+.5*sin(uv.y*34.+x.g*2.);pig=mix(vec3(.13,.08,.045),vec3(.34,.23,.14),ba*.7);}
 else{pig=mix(vec3(.02,.10,.09),vec3(.85),k.z);ir=1.-k.z;lam=505.;al*=k.w;}
 if(al<.02)discard;vec3 E=normalize(eye-W),L=lamp-W;float ld=length(L);L/=ld;vec3 n=normalize(Nn);if(dot(n,E)<0.)n=-n;float a=x.b*1.5708;vec3 fi=normalize(normalize(T)*cos(a)+normalize(B)*(uv.x<0.?-1.:1.)*sin(a)),H=normalize(L+E);float an=pow(1.-pow(dot(fi,H),2.),9.),att=26./(9.+ld*ld);vec3 c=pig*(.20+.9*max(dot(n,L),0.)+.35*an)*(.5+.65*x.r)*att+spec(lam-30.*(1.-max(dot(n,H),0.)))*ir*(.25+an)*x.r*att;c+=glow.rgb*glow.w*(pig*.5+.02);o=vec4(tone(c)*al,al);}`);
  const QA = [['p0', 3], ['p1', 3], ['p2', 3], ['e', 4]], quills = [0, 1].map(() => mesh(quillP, [['q', 2]], ...grid(2, 6), { attr: QA, max: 200 }));
  /* ---------- round pegs: legs, beaks, eyes, the chip ---------- */
  const pegP = P(gl, HEAD + `uniform mat4 V;in vec2 q;in vec4 A,Z,c;in vec2 g;out vec3 W,Nn;out vec4 col;out vec2 gs,uv;void main(){vec3 d=Z.xyz-A.xyz;float l=max(length(d),1e-4);d/=l;vec3 s=normalize(abs(d.y)>.95?cross(d,vec3(1,0,0)):cross(d,vec3(0,1,0))),u=cross(s,d);float t=q.y*3.,an=q.x*PI,h,r,e;vec3 b;if(t<1.){e=(1.-t)*1.5708;b=A.xyz;r=A.w;h=-sin(e);}else if(t>2.){e=(t-2.)*1.5708;b=Z.xyz;r=Z.w;h=sin(e);}else{e=0.;b=mix(A.xyz,Z.xyz,t-1.);r=mix(A.w,Z.w,t-1.);h=0.;}
 vec2 cs=vec2(cos(an),sin(an));if(g.y>.5){an+=PI*.25;cs=vec2(cos(an),sin(an));cs/=max(max(abs(cs.x),abs(cs.y)),.001)*1.0;cs=mix(cs,vec2(cos(an),sin(an)),.12);h*=.25;}vec3 n=s*cs.x*cos(e)+u*cs.y*cos(e)+d*h;vec3 p=b+n*r;if(g.y>.5)n=normalize(s*pow(abs(cs.x),5.)*sign(cs.x)*cos(e)+u*pow(abs(cs.y),5.)*sign(cs.y)*cos(e)+d*h*4.);W=p;Nn=n;col=c;gs=g;uv=vec2(q.x,t);gl_Position=V*vec4(p,1);}`,
    HEAD + `in vec3 W,Nn;in vec4 col;in vec2 gs,uv;out vec4 o;void main(){vec3 n=normalize(Nn),E=normalize(eye-W),L=lamp-W;float ld=length(L);L/=ld;vec3 H=normalize(L+E);float att=26./(9.+ld*ld),df=max(dot(n,L)*.8+.2,0.),rim=pow(1.-max(dot(n,E),0.),3.);vec3 a=col.rgb;if(gs.y>.5){a*=.82+.3*noise(uv*vec2(9.,4.)+W.xy*3.);a=mix(a,a*vec3(.8,.5,.25),smoothstep(.55,.95,abs(uv.y-1.5)/1.5));}if(gs.y<.5&&gs.x<.6&&col.a<.9){float z=fract(W.y*46.+.35*sin(uv.x*9.));a*=.55+.6*smoothstep(.0,.30,z)*(1.-.35*smoothstep(.7,1.,z));}vec3 c=a*(.10+df*1.1)*att+a*glow.rgb*glow.w*.12;c+=col.a*(pow(max(dot(n,H),0.),mix(18.,260.,gs.x))*mix(.5,5.,gs.x)*att+rim*.10*(vec3(.5,.7,1.)+glow.rgb*glow.w*2.));
 if(gs.x>.8){vec3 r=reflect(-E,n);c+=smoothstep(.93,.96,dot(r,normalize(vec3(-.35,.65,.75))))*vec3(1.3);}o=vec4(tone(c),1.);}`);
  const PA = [['A', 4], ['Z', 4], ['c', 4], ['g', 2]], peg = mesh(pegP, [['q', 2]], ...grid(16, 15), { attr: PA, max: 120 });
  /* ---------- soft lights in the air ---------- */
  const dotP = P(gl, HEAD + `uniform mat4 V;uniform vec4 res;in vec2 q;in vec4 a,c;out vec2 h;out vec4 k;void main(){h=vec2(q.x,q.y*2.-1.);k=c;gl_Position=V*vec4(a.xyz,1)+vec4(h*a.w*res.xy,0,0);}`, HEAD + `in vec2 h;in vec4 k;out vec4 o;void main(){float d=dot(h,h);if(d>1.)discard;float g=pow(1.-d,2.5);o=vec4(tone(k.rgb*(g*.35*k.a+pow(g,6.))),0.);}`);
  const dots = mesh(dotP, [['q', 2]], ...grid(1, 1), { attr: [['a', 4], ['c', 4]], max: 700 });

  /* ---------- night garden and black water ---------- */
  const backP = P(gl, FULL, HEAD + `in vec2 p;out vec4 o;uniform mat4 iV;uniform vec4 rings[12],fc;uniform sampler2D mirror;uniform vec2 px;uniform float dawn;
uniform sampler2D garden;vec4 panel(vec3 d){float a=atan(d.x,-d.z);vec4 c=texture(garden,vec2(clamp(a/1.9+.5,.001,.999),sqrt(clamp(d.y,0.,1.)/.80)));return vec4(c.rgb*c.rgb*3.,c.a);}
vec3 sky(vec3 d){float y=max(d.y,0.),a=atan(d.x,-d.z);vec4 g=panel(vec3(d.x,y,d.z));vec3 c=g.rgb;float m=exp(-9.*pow(length(vec2(a-fc.x,(y-fc.y)*1.1)),2.));c+=glow.rgb*glow.rgb*glow.w*(.040*m*(1.-g.a)+g.a*(.012+.07*m)*(.2+9.*dot(g.rgb,vec3(.33))));
 c+=vec3(.02,.045,.06)*exp(-y*24.)*(.5+.8*noise(vec2(a*7.+time*.05,y*30.-time*.03)));return c;}
void main(){vec4 q=iV*vec4(p,1,1);vec3 d=normalize(q.xyz/q.w-eye);if(d.y>-.0004){o=vec4(tone(sky(d)),1);return;}
 float t=-eye.y/d.y;vec3 w=eye+d*t;vec2 s=vec2(0);float far=1./(1.+t*t*.004);float foam=0.;
 for(int i=0;i<12;i++){vec4 r=rings[i];if(r.w<=0.)continue;vec2 v=w.xz-r.xy;float l=length(v)+1e-4,x=l-r.z*1.15;float env=exp(-x*x*9.)*r.w*exp(-r.z*.75)/(1.+l*.35);s+=v/l*cos(x*17.)*env;}
 s+=.030*(vec2(noise(w.xz*2.2+time*.30),noise(w.xz*2.2+7.-time*.26))-.5)+.022*(vec2(noise(w.xz*vec2(5.,9.)+time*.5),noise(w.xz*vec2(5.,9.)+31.-time*.45))-.5);s*=far*(.35+.65*smoothstep(30.,6.,t));
 vec3 n=normalize(vec3(-s.x,1.,-s.y));float gk=1./(1.+t*.05),fr=.22+.78*pow(1.-max(-d.y,0.),4.);vec4 m=vec4(0);vec3 sk=vec3(0);
 for(int i=0;i<5;i++){float k=float(i);vec2 j=(vec2(noise(w.xz*vec2(7.,13.)+k*9.1+time*.6),noise(w.xz*vec2(8.,14.)-k*7.7-time*.5))-.5)*.050*far;vec2 z=s+j;vec2 uv=(gl_FragCoord.xy*px)+vec2(z.x,z.y*1.6-abs(k-2.)*.0045)*vec2(.36,.56)*gk;m+=texture(mirror,uv);vec3 r=reflect(d,normalize(vec3(-z.x,1.,-z.y)));r.y=abs(r.y);sk+=sky(r);}m/=5.;sk/=5.;
 vec3 c=(sk*(1.-m.a)+m.rgb)*fr*vec3(.80,.92,1.);c+=vec3(.0010,.0050,.0075);
 vec3 L=normalize(lamp-w),H=normalize(L-d);c+=vec3(.8,.9,1.)*pow(max(dot(n,H),0.),420.)*.12;vec3 ml=normalize(vec3(-.36,.45,-1.));vec3 r1=reflect(d,n);c+=vec3(.75,.88,1.)*(pow(max(dot(r1,ml),0.),260.)*1.6+pow(max(dot(r1,ml),0.),24.)*.05);c+=vec3(.10,.16,.20)*clamp(length(s)-.08,0.,.5)*.5;o=vec4(tone(c),1);}`);
  const back = mesh(backP, [['q', 2]], tri, tidx);
  const gardenP = P(gl, FULL, HEAD + `in vec2 p;out vec4 o;
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+5.3;a*=.5;}return s;}
float bx(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return max(q.x,q.y);}
// a cypress: returns how far inside, its light side
float cyp(vec2 p,float x,float w,float h,float s){vec2 q=vec2((p.x-x)/w,p.y/h);if(q.y>1.05||abs(q.x)>1.4)return -1.;float t=1.-q.y,r=pow(max(t,0.),.62)*min(1.,.55+q.y*5.)*(.92+.08*sin(q.y*9.+s));return r-abs(q.x)-(fb(p*vec2(1.,.55)*150.+s)-.5)*.62;}
void main(){vec2 u=p*.5+.5;float a=(u.x-.5)*1.9,y=u.y*u.y*.80;vec2 P2=vec2(a,y);vec2 M=vec2(-.345,.40);vec3 c=mix(vec3(.030,.066,.105),vec3(.0045,.0105,.034),smoothstep(0.,.62,y));float md=length((P2-M)*vec2(.9165,1.0911));
 // stars, fine ones and a few bright ones
 for(int k=0;k<3;k++){float z=k==0?150.:k==1?90.:46.;vec2 g=P2*z,i=floor(g),f=fract(g)-.5;float r=hash2(i+float(k)*17.),q=length(f-(vec2(hash2(i+3.),hash2(i+7.))-.5)*.7);c+=mix(vec3(1.,.82,.62),vec3(.66,.82,1.),hash2(i+9.))*step(.86,r)*(r-.80)*(k==2?5.:2.2)*smoothstep(k==2?.085:.16,0.,q)*smoothstep(.03,.25,y);}
 c+=vec3(.26,.40,.55)*(exp(-md*5.)*.34+exp(-md*18.)*.55);
 float mr=.052;float disc=smoothstep(mr,mr-.0016,md);vec2 mq=(P2-M)*vec2(.9165,1.0911)/mr;float cr=fb(mq*1.6+3.)*.65+fb(mq*5.)*.35;c=mix(c,vec3(1.75,1.68,1.48)*(.30+.80*smoothstep(.36,.62,cr))*(1.-.30*dot(mq,mq)),disc);
 // clouds with silver edges
 vec2 q=vec2(a*2.1,y*6.2);float w=fb(q*1.2+2.),n=fb(q+vec2(w*1.5,w*.6)+vec2(3.,.0)),n2=fb(q+vec2(w*1.5,w*.6)+vec2(3.,.0)+normalize(M-P2)*.10);float cl=smoothstep(.46,.78,n)*smoothstep(.02,.16,y)*.92;vec3 cc=mix(vec3(.020,.040,.070),vec3(.050,.085,.125),n)+vec3(.62,.80,1.)*(exp(-md*4.2)*.75+.03)*clamp((n-n2)*3.2+.14,0.,1.);c=mix(c,cc,cl);
 float fg=0.;vec3 mist=vec3(.050,.092,.122);
 // hills
 float h2=.050+.050*fb(vec2(a*2.6+9.,1.)),h1=.030+.040*fb(vec2(a*4.5,4.))+.006*fb(vec2(a*90.,2.));c=mix(c,mist*(.72+.2*fb(P2*60.)),smoothstep(.0012,-.0012,y-h2));c=mix(c,mist*.60,smoothstep(.0012,-.0012,y-h1)*.9);
 // the palace: a dome, two wings, two pavilions, warm windows
 {vec2 e=P2-vec2(.13,.012);float x=abs(e.x),d=bx(vec2(x,e.y),vec2(0.,.026),vec2(.215,.026));d=min(d,bx(vec2(x,e.y),vec2(.195,.036),vec2(.030,.036)));d=min(d,bx(vec2(x,e.y),vec2(0.,.042),vec2(.050,.042)));d=min(d,max(length(vec2(x,(e.y-.084)*.92))-.036,.084-e.y));d=min(d,bx(vec2(x,e.y),vec2(0.,.127),vec2(.0055,.010)));d=min(d,length(vec2(x,e.y-.142))-.0045);d=min(d,max(abs(x-.195)*1.6+(e.y-.072)*1.5-.045,.072-e.y));d=min(d,max((x-.05)*1.2+(e.y-.084)*2.2-.004,max(.078-e.y,x-.058)));
  float in_=smoothstep(.0008,-.0008,d);vec3 wl=vec3(.075,.115,.150)*(.75+.5*fb(e*90.))*(1.+.7*smoothstep(.1,-.2,e.x));wl*=1.-.35*smoothstep(.0012,.0,abs(e.y-.050))-.3*smoothstep(.0012,.0,abs(e.y-.026))*step(x,.215);float sx=.0118;vec2 g=vec2(x/sx,e.y);float ix=floor(g.x),fx=(fract(g.x)-.5)*sx,rw=e.y<.026?0.:1.;float wy=e.y-(rw<.5?.0125:.0365),win=smoothstep(.0007,-.0003,max(abs(fx)-.0026,abs(wy)-(rw<.5?.0070:.0052)));win*=step(x,.222);float arch=smoothstep(.0007,-.0003,max(length(vec2(mod(x+.008,.016)-.008,max(e.y-.058,0.)))-.0044,.0-e.y+.050))*step(x,.040);float on=.35+.85*hash(ix*3.+rw*31.+step(0.,e.x)*7.);on*=step(.16,hash(ix*5.+rw*11.+step(0.,e.x)*3.));
  c=mix(c,wl*(.16+.55*smoothstep(.02,-.12,e.x)*smoothstep(.012,.0,abs(d+.004)))+mist*.07,in_);c+=vec3(1.9,.92,.32)*(win*on+arch*.95)*in_;c+=vec3(1.,.50,.18)*exp(-max(d,0.)*46.)*.050*(1.-in_*.5)*smoothstep(-.01,.03,e.y);c+=vec3(1.,.48,.16)*in_*.028*(1.-smoothstep(.0,.06,e.y));}
 // terrace, steps, urns, lamps along the shore
 {float t=.0135+.0016*step(.5,fract(a*70.));c=mix(c,mist*.52,smoothstep(.0008,-.0008,y-t));}
 c+=mist*exp(-y*34.)*(.55+.8*fb(vec2(a*6.,y*40.)))*.9;
 // cypresses, in an avenue that comes nearer on both sides
 for(int L=0;L<4;L++){float fl=float(L),z=pow(.60,3.-fl);for(int s=0;s<2;s++)for(int i=0;i<3;i++){float k=float(i)+float(L)*3.,sg=s==0?-1.:1.;float r=hash(k*7.+float(s)*3.1),x=sg*(.29+(.10+.17*fl)*(float(i)*.42+.25)+.06*r)+.02,ht=(.085+.075*r+.02*float(i))*(1.+fl*1.05),wd=ht*(.105+.03*hash(k*3.));float v=cyp(P2,x,wd,ht,k*3.+float(s));if(v>-.99){float e=smoothstep(-.03,.05,v);float lx=(P2.x-x)/wd;vec3 tc=mix(mist*.42,vec3(.0050,.0125,.0155),(fl+1.)/4.)*(.55+1.1*fb(P2*vec2(210.,120.)));tc+=vec3(.20,.34,.46)*smoothstep(-.1,-1.,lx-.25*v)*smoothstep(.55,.0,v)*(.15+.85*fb(P2*vec2(260.,160.)+4.))*.62*mix(.5,1.,fl/3.);c=mix(c,tc,e);fg=mix(fg,.25+.25*fl,e);}}
  if(L<3)c+=mist*exp(-y*(30.-6.*fl))*(.35+.75*fb(vec2(a*(5.+3.*fl)+fl*9.,y*26.)))*.34;}
 // clipped hedges with roses along the near bank
 {float hh=.024+.010*smoothstep(.2,.8,sin(a*21.)*.5+.5)*smoothstep(.12,.3,abs(a))+.004*fb(vec2(a*160.,y*160.));float e=smoothstep(.0010,-.0010,y-hh);float lf=fb(P2*vec2(330.,330.));vec3 hc=vec3(.0035,.0095,.0105)*(.5+1.6*lf)+vec3(.10,.17,.22)*smoothstep(.007,.0,hh-y)*lf*lf*1.5;vec2 g=P2*vec2(120.,130.);float r=hash2(floor(g));hc+=vec3(.30,.10,.15)*step(.90,r)*smoothstep(.45,.1,length(fract(g)-.5))*.55;c=mix(c,hc,e);fg=mix(fg,1.,e);}
 // lanterns on posts
 for(int i=0;i<9;i++){float r=hash(float(i)*9.7),x=-.86+float(i)*.215+.05*(r-.5);vec2 q=P2-vec2(x,.040+.006*r);float d=length(q*vec2(1.15,1.));c=mix(c,vec3(.004),smoothstep(.0011,.0,abs(q.x))*step(q.y,0.)*.9);c+=vec3(2.6,1.25,.42)*smoothstep(.0046,.0026,d)+vec3(1.,.44,.13)*(exp(-d*85.)*.55+exp(-d*24.)*.085);}
 c+=mist*exp(-y*70.)*.55;
 // willow, hanging into the picture from above
 for(int i=0;i<54;i++){float k=float(i),r=hash(k*3.3),sd=k<27.?-1.:1.;float x=sd*(.98-pow(r,1.35)*.60),b=.17+.44*hash(k*5.7)+.40*max(0.,.62-abs(x));if(y<b-.02)continue;float dx=a-x-.010*sin(y*17.+k)-.004*sin(y*41.+k*2.);if(abs(dx)>.018)continue;float t=smoothstep(b-.01,b+.03,y),fy=y*92.+k*.37,lfy=fract(fy)-.5,s2=mod(floor(fy),2.)*2.-1.;vec2 l=vec2((dx-s2*.0050)*1.,(lfy-s2*dx*22.)/92.);float leaf=smoothstep(1.,.72,length(l/vec2(.0062,.0034)));float st=smoothstep(.0010,.0003,abs(dx));float m=max(leaf,st*.8)*t;c=mix(c,vec3(.004,.011,.012)+vec3(.05,.10,.12)*exp(-md*2.6)*hash(floor(fy)+k*9.),m);fg=mix(fg,.8,m);}
 o=vec4(sqrt(clamp(c/3.,0.,1.))+(hash2(gl_FragCoord.xy)-.5)/255.,fg);}`);
  const texGarden = (() => { const [w, h] = small ? [1536, 768] : [2560, 1280], t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); gl.useProgram(gardenP.p); gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < 16; i++) { gl.scissor(0, i * h / 16, w, h / 16); full.draw(); gl.flush(); } gl.disable(gl.SCISSOR_TEST); gl.deleteFramebuffer(f); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return t; })();

  /* ---------- matrices ---------- */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  function camera(e, at, f, asp, roll = 0) { const n = .1, F = 120, F_ = at.map((v, i) => v - e[i]), l = hypot(...F_), z = F_.map(v => v / l); let x = [-z[2], 0, z[0]]; const xl = hypot(...x); x = x.map(v => v / xl); let y = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]]; if (roll) { const c = cos(roll), s = sin(roll), X = x.map((v, i) => v * c + y[i] * s); y = y.map((v, i) => v * c - x[i] * s); x = X; } const g = 1 / tan(f / 2), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const view = new Float32Array([x[0], y[0], -z[0], 0, x[1], y[1], -z[1], 0, x[2], y[2], -z[2], 0, -d(x, e), -d(y, e), d(z, e), 1]), pr = new Float32Array([g / asp, 0, 0, 0, 0, g, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, 2 * F * n / (n - F), 0]), V = mul(pr, view), h = 1 / g, iV = new Float32Array(16);
    // back from the screen to a point one step away
    const X = x.map(v => v * h * asp), Y = y.map(v => v * h); iV.set([...X, 0, ...Y, 0, 0, 0, 0, 0, e[0] + z[0], e[1] + z[1], e[2] + z[2], 1]); return { V, iV, eye: e, x, y, z, g, asp }; }
  const FLIP = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  /* ---------- the mirror ---------- */
  let mt = null, mf = null, md = null, mw = 0, mh = 0, W = 1, H = 1;
  function resize(w, h) { W = w; H = h; film.size(w, h); const s = small ? .45 : w * h > 5e6 ? .5 : .6, a = max(8, Math.round(w * s)), b = max(8, Math.round(h * s)); if (a === mw && b === mh) return; mw = a; mh = b; if (mt) { gl.deleteTexture(mt); gl.deleteRenderbuffer(md); gl.deleteFramebuffer(mf); } mt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, mt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, a, b); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); md = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, md); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, a, b); mf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, mf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mt, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, md); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }

  const Q = [0, 1].map(() => new Float32Array(200 * 13)), G = new Float32Array(120 * 14), D = new Float32Array(700 * 8); let nq = [0, 0], ng = 0, nd = 0;
  const S = {
    who: 0, begin() { nq = [0, 0]; ng = nd = 0; }, resize, info: () => ({ fan: fan.count, eyes: DATA.filter(f => f[4] === 1).length, cards: cards.map(c => c.count) }),
    quill(p, d, w, kind, bend, x = 0, y = 1) { const b = this.who; if (nq[b] > 199) return; Q[b].set([...p, ...d, ...w, kind, bend, x, y], nq[b]++ * 13); }, peg(a, ra, b, rb, col, gloss = .3, hard = 0, square = 0) { if (ng > 119) return; G.set([...a, ra, ...b, rb, ...col, gloss, hard, square], ng++ * 14); }, light(p, r, c, a) { if (nd > 699) return; D.set([...p, r, ...c, a], nd++ * 8); },
    // birds: far one first; each has M, U, fan, mode, wave, sp, sd, hen, q0..q1 (its quills), g0..g1 (its pegs)
    draw(cam, w, birds) {
      const res = new Float32Array([cam.g / cam.asp, cam.g, 0, 0]), glow = new Float32Array(w.glow), VF = mul(cam.V, FLIP), eF = [cam.eye[0], -cam.eye[1], cam.eye[2]];
      for (const b of [0, 1]) if (nq[b]) quills[b].put(Q[b], nq[b]); if (ng) peg.put(G, ng); if (nd) dots.put(D, nd);
      const use = (p, V, e) => { gl.useProgram(p.p); const u = p.u; if (u.V) gl.uniformMatrix4fv(u.V, false, V); if (u.eye) gl.uniform3fv(u.eye, e); if (u.lamp) gl.uniform3fv(u.lamp, w.lamp); if (u.glow) gl.uniform4fv(u.glow, glow); if (u.time) gl.uniform1f(u.time, w.t); if (u.res) gl.uniform4fv(u.res, res); if (u.tail) gl.uniform1i(u.tail, 0); if (u.plain) gl.uniform1i(u.plain, 1); return u; };
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texBody); gl.activeTexture(gl.TEXTURE0);
      const world = (V, e, ms) => { gl.bindTexture(gl.TEXTURE_2D, texTail); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
        for (const b of birds) {
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (b.shown > .001) { let u = use(fanP, V, e); const set = u => { gl.uniformMatrix4fv(u.M, false, b.M); gl.uniform1fv(u.U, b.U); gl.uniform4fv(u.fan, b.fan); gl.uniform4fv(u.mode, b.mode); gl.uniform4fv(u.wave, b.wave); }; set(u); gl.uniform1f(u.fade, b.shown); fan.draw(); gl.blendFunc(gl.ONE, gl.ONE); u = use(haloP, V, e); set(u); if (b.mode[3] > .01 || b.wave.some((v, i) => i % 4 === 3 && v > .02)) halo.draw(); }
          gl.disable(gl.BLEND); gl.depthMask(true); let u = use(skinP, V, e); const body = u => { gl.uniformMatrix4fv(u.M, false, b.M); gl.uniform4fv(u.sp, b.sp); gl.uniform4fv(u.sd, b.sd); gl.uniform1f(u.hen, b.hen); }; body(u); skin.draw(); if (b === birds[0]) { use(pegP, V, e); if (ng) peg.draw(ng); }
          if (ms) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); u = use(cardP, V, e); body(u); gl.uniform1f(u.soft, ms ? .12 : .5); cards[b.hen].draw(); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); use(quillP, V, e); if (nq[b.hen]) quills[b.hen].draw(nq[b.hen]); gl.depthMask(true);
        }
        gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE); use(dotP, V, e); if (nd) dots.draw(nd); gl.depthMask(true); };
      gl.bindFramebuffer(gl.FRAMEBUFFER, mf); gl.viewport(0, 0, mw, mh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); world(VF, eF, false);
      film.begin(); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.bindTexture(gl.TEXTURE_2D, mt); const u = use(backP, cam.V, cam.eye); gl.uniformMatrix4fv(u.iV, false, cam.iV); gl.uniform4fv(u.rings, w.rings); gl.uniform4fv(u.fc, w.fc); gl.uniform2f(u.px, 1 / W, 1 / H); gl.uniform1i(u.mirror, 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, texGarden); gl.uniform1i(u.garden, 2); gl.activeTexture(gl.TEXTURE0); back.draw(); gl.depthMask(true); world(cam.V, cam.eye, true);
      const md = [-.3100, .40, -.8625], g1 = 1 / cam.g; film.end({ near: .1, far: 120, tan: g1, t: w.t, ao: { r: .30, k: 1.1, p: 1.2, far: 30, tint: [.01, .015, .03] }, bloom: .085, sun: film.sunAt(md, cam.x, cam.y, cam.z, g1), shaft: .35, shaftTint: [.62, .8, 1], expo: 1.25, sat: 1.24, con: .56, vig: .45, grain: .020, lift: [.002, .004, .010] });
    }, camera, mul
  };
  return S;
};
