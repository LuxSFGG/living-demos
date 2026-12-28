/* scene.js - the graphics card. The cake is ordinary geometry lit by eleven small fires that move.
   The dancers are drawn from their 21 tapered pieces for every pixel, and what they shed (flame, smoke) is
   carried along in one small sheet of pictures, a cell for each. */
window.Scene = canvas => {
  'use strict';
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  if (!gl.getExtension('EXT_color_buffer_float')) return null; gl.getExtension('OES_texture_float_linear');
  const B = Ballet, M = Cake.N + 1, TW = 52, HEAD = 'precision highp float;precision highp int;precision highp sampler2D;\n';
  const AW = 1280, AH = 768, E0 = 1.25, E1 = 1.15;
  const PRE = HEAD + `uniform mat4 VP;uniform vec3 eye,cR,cU,cF;uniform float T;uniform vec4 L[${M}];uniform vec3 amb;uniform float flip;uniform vec4 C[${M}];
const vec3 FIRE=vec3(1.,.60,.28);`;
  const DATA = `uniform sampler2D D;vec4 dt(int i,int k){return texelFetch(D,ivec2(k,i),0);}`;
  const NOISE = `uniform sampler2D Nz;vec4 nz(vec2 p){return texture(Nz,mat2(.8,.6,-.6,.8)*p);}`;
  const RAMP = `vec3 ramp(float h){vec3 c=mix(vec3(.75,.07,.004),vec3(1.,.30,.025),smoothstep(.04,.38,h));c=mix(c,vec3(1.,.60,.15),smoothstep(.32,.72,h));c=mix(c,vec3(1.,.86,.52),smoothstep(.7,1.08,h));return c*(h*h*1.65+h*.30);}`;
  // the 21 pieces at a pixel: x = heat of the skin there (0 edge, 1 middle), y = cover; group after group, nearest last
  const BODY = `vec2 body(int id,vec2 p,float aa,float soft){float cov=0.,heat=0.,d=9.,rw=0.,w=0.,sh=1.,jo=0.;
for(int i=0;i<=21;i++){vec4 a=i<21?dt(id,i):vec4(0.,0.,0.,1.);
 if(a.w>.5&&i>0){float r=rw/max(w,1e-5),n=clamp(-d/max(r,.004),0.,1.),c=smoothstep(aa,-aa-soft,d),t=max(sqrt(1.-(1.-n)*(1.-n)),jo);heat=mix(heat,mix(.36,1.,t)*sh,c);jo=0.;cov=mix(cov,1.,c);d=9.;rw=w=0.;}
 if(i==21)break;vec4 b=dt(id,21+i);vec2 ba=b.xy-a.xy,pa=p-a.xy;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.),r=mix(a.z,b.z,h),e=length(pa-ba*h)-r;
 float k=.014,m=clamp(.5+.5*(d-e)/k,0.,1.);d=d>8.?e:mix(d,e,m)-k*m*(1.-m);if(a.w>1.5)jo=.93*(1.-smoothstep(.05,.42,h));float q=exp(-e*90.);rw+=q*r;w+=q;sh=b.w;}
return vec2(heat,cov);}`;
  const QUAD = PRE + DATA + `layout(location=0) in vec2 q;out vec2 p;flat out int id;out vec2 uv;out float occ;uniform float grow;
void main(){id=gl_InstanceID;vec4 o=dt(id,43),r=dt(id,44);p=vec2(q.x*o.w,o.w*(-.38+(q.y+1.)));uv=r.xy+r.zw*(q*.5+.5);float s=dt(id,42).w;vec3 w=o.xyz;w.y=mix(w.y,2.*C[0].w*0.+w.y,0.);
vec3 P=w+cR*p.x*s+cU*p.y*s;if(flip>-50.){P=vec3(w.x,2.*flip-w.y,w.z)+cR*p.x*s-cU*p.y*s;}gl_Position=VP*vec4(P-cF*.02,1);if(dt(id,42).x+dt(id,42).y<.003)gl_Position=vec4(9);}`;
  const prog = {}, par = gl.getExtension('KHR_parallel_shader_compile');
  const LIST = {
    // 1. what the fire sheds: every cell carries its own flames upward, cools them, and gets new heat from the skin
    shed: [HEAD + DATA + `layout(location=0) in vec2 q;out vec2 p;flat out int id;void main(){id=gl_InstanceID;vec4 r=dt(id,44);float E=dt(id,43).w;p=vec2(q.x*E,E*(-.38+(q.y+1.)));gl_Position=vec4((r.xy+r.zw*(q*.5+.5))*2.-1.,0,1);}`,
      HEAD + DATA + NOISE + BODY + `in vec2 p;flat in int id;uniform sampler2D A;uniform float h,T;out vec4 o;
float was(vec2 q,int c){vec4 r=dt(id,44);float E=dt(id,43).w;vec2 u=vec2(q.x/E,q.y/E+.38-1.)*.5+.5;vec2 e=min(u,1.-u);if(min(e.x,e.y)<.008)return 0.;vec4 t=texture(A,r.xy+r.zw*u);return c==0?t.x:t.y;}
void main(){vec4 s=dt(id,42),v=dt(id,45);vec2 w=p-dt(id,50).xy;vec2 n=nz(w*.42+vec2(s.z,-T*.42)).xy*2.-1.,m=nz(w*1.25+vec2(s.z*1.7,-T*.95)).zw*2.-1.,k=nz(w*.23+vec2(s.z*.7+T*.03,-T*.10)).xy*2.-1.;
vec2 vf=v.xy+vec2(0,1.05)+n*vec2(1.0,.5)+m*vec2(.75,.4);vec2 z=p-vf*h,e=vec2(.004,.010);float f=.5*(was(z+e,0)+was(z-e,0));f=f*exp(-h*1.5)-h*v.w;
vec2 vs=v.xy*.5+vec2(0,.30)+k*vec2(.34,.18)+n*.10;float g=was(p-vs*h,1)*exp(-h*1.25)-h*.06;
int k9=int(clamp(length(v.xy)*h/.012,1.,9.));vec2 b=vec2(0);for(int j=0;j<k9;j++)b=max(b,body(id,p+m*.006-v.xy*h*float(j)/float(k9),.014,.01));b.y*=v.z;f=max(f,b.y*(.40+.38*b.x)*s.x);g=max(g,b.y*(.10+.42*b.x)*s.y);o=vec4(max(f,0.),max(g,0.),0,1);}`],
    // 2. the skirt, once into the sheet and once into the picture
    skirt: [PRE + DATA + `layout(location=0) in vec3 q;uniform float cell;out vec3 lp;out vec4 k;flat out int id;
void main(){id=gl_InstanceID;vec4 c=dt(id,46),U=dt(id,47),V=dt(id,48),N=dt(id,49),S=dt(id,42),o=dt(id,43);float a=q.y*6.2831853,r=q.x,l=q.z,ph=S.z*9.+l*1.9;
float R=(.27-.035*l)*(1.+.22*c.w)*(1.+N.w),lift=U.w;float y=(.012-.02*l)+r*r*(lift-.050*l)-.03*r+r*(.020+.012*l)*sin(a*(9.+l)+ph+T*1.3)+r*r*.014*sin(a*5.-T*5.+ph);
vec3 z=c.xyz+(U.xyz*cos(a)+V.xyz*sin(a))*(.036+(R-.036)*r)+N.xyz*y;lp=z;k=vec4(r,a+V.w,l,S.x);
if(cell>.5){vec4 t=dt(id,44);float E=o.w;gl_Position=vec4((t.xy+t.zw*(vec2(z.x/E,z.y/E+.38-1.)*.5+.5))*2.-1.,0,1);}else gl_Position=VP*vec4(o.xyz+cR*z.x*S.w+cU*z.y*S.w-cF*(.03+z.z*S.w*0.),1);if(S.x<.003)gl_Position=vec4(9);}`,
      PRE + NOISE + RAMP + `in vec3 lp;in vec4 k;flat in int id;uniform float cell;out vec4 o;void main(){vec3 n=cross(dFdx(lp),dFdy(lp));n/=max(length(n),1e-12);float f=cell>.5?.45:.30/max(.42,abs(n.z));
float g=nz(vec2(k.y*.55+k.z*.3,k.x*.35-T*.55)).x,e=nz(vec2(k.y*1.4,k.x*.8-T*1.2+k.z)).z;float edge=smoothstep(1.02,.72,k.x+(g-.5)*.55+(e-.5)*.25);float t=1.5*f*edge*(.45+.55*g)*(.55+.45*smoothstep(0.,.35,k.x));
if(cell>.5)o=vec4(min(.60,t*.85)*k.w,0,0,1);else o=vec4(ramp(min(1.,t*.72))*.40*k.w,0.);}`],
    // 3. a dancer in the picture
    dancer: [QUAD, PRE + DATA + NOISE + RAMP + BODY + `in vec2 p,uv;flat in int id;uniform sampler2D A;uniform float cheap;out vec4 o;
void main(){vec4 s=dt(id,42);vec2 a=texture(A,uv).xy,w=p-dt(id,50).xy;float px=length(dFdx(p));vec2 e=nz(p*.8+vec2(s.z,-T*.8)).xy-.5;float fl=a.x;vec3 c=vec3(0);float al=0.,sk=0.;
vec2 ed=min(p*vec2(1,1)/dt(id,43).w-vec2(-1.,-.38),vec2(1.,1.62)-p/dt(id,43).w);fl*=smoothstep(.02,.34,min(ed.x,ed.y));a.y*=smoothstep(.02,.34,min(ed.x,ed.y));
float hz=fl*(.55+.95*(nz(w*vec2(1.5,.8)+vec2(s.z*2.,-T*1.0)).y));c=ramp(hz*1.12);al=min(.55,fl*.7);
if(cheap<.5){vec2 q=p+e*.020*smoothstep(0.,.5,p.y);vec2 b=body(id,q,max(px*.8,.0035),.007);float st=nz(vec2(q.x*2.2+s.z,q.y*.55-T*.9)).z;float t=b.x*(.62+.62*st);
float foot=smoothstep(.13,.0,length(p*vec2(1.,.8)))*s.x;vec3 k=ramp(.10+(.70+.16*smoothstep(.1,.85,p.y))*t)*1.2;k=mix(k,vec3(.10,.24,1.)*(.5+.9*t),foot*.75);c=mix(c,k*(.25+.75*s.x),b.y*s.x);al=mix(al,1.,b.y*s.x);
 sk=b.y*(.25+.75*b.x)*s.y;}
float g=a.y;g*=.55+.45*nz(w*1.3+vec2(s.z,-T*.12)).x+.35*nz(w*.5+vec2(s.z,-T*.07)).y;vec3 sm=(vec3(.34,.44,.66)*amb.z*7.+FIRE*.25*amb.x)*(g*.80+sk*.55);c=c*(1.-min(.6,g*.6))+sm;al=al+(1.-al)*min(.65,g*.7);o=vec4(c,al);}`],
    // 4. cake, candles, plate
    cake: [PRE + `layout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in vec4 c;layout(location=3) in vec4 m;out vec3 w,N;out vec4 al;flat out ivec2 st;out float up;
void main(){w=a;N=n;al=vec4(c.rgb*c.rgb,c.a);st=ivec2(m.xy*255.+.5);up=a.y;vec3 p=a;if(flip>-50.)p.y=2.*flip-p.y;gl_Position=VP*vec4(p,1);}`,
      PRE + NOISE + `in vec3 w,N;in vec4 al;flat in ivec2 st;in float up;uniform sampler2D Rt;uniform float glow;uniform vec2 res;out vec4 o;
float shade(vec3 P,vec3 l){float s=1.;for(int i=0;i<${M};i++){vec4 c=C[i];vec2 d=l.xz-P.xz,e=c.xy-P.xz;float t=clamp(dot(e,d)/max(dot(d,d),1e-5),0.,1.);float y=mix(P.y,l.y,t),q=length(e-d*t),r=i==0?.034:.028,g=smoothstep(r*.55,r*1.5+t*.03,q);s*=max(g,smoothstep(c.z-.02,c.z+.05,y));}return s;}
void main(){if(flip>-50.&&up<flip+.002)discard;vec3 n=normalize(N),E=normalize(eye-w);if(flip>-50.)E=normalize(vec3(eye.x,2.*flip-eye.y,eye.z)-w);int s=st.x;float ao=al.a;vec3 a=al.rgb;
if(s==0||s==6){float g=nz(w.xz*2.2+w.y*1.7).x-.5;a*=1.+.10*g;}
float gl=s==1?150.:s==2?170.:s==3?46.:s==5?120.:26.,ks=s==1?.9:s==2?1.1:s==3?.30:s==5?.8:.10,wr=s==0||s==6?.42:s==3?.5:s==2?.12:.05;
vec3 df=vec3(0),sp=vec3(0);for(int k=0;k<${M};k++){vec4 q=L[k];if(q.w<.0005)continue;vec3 v=q.xyz-w;float d2=dot(v,v),i=q.w/(d2+.035);v*=inversesqrt(d2);float nl=dot(n,v);if(k==0&&s!=4)i*=mix(.12,1.,shade(w,q.xyz));
 float x=max(0.,(nl+wr)/(1.+wr));df+=i*mix(vec3(1.,.50,.32),vec3(1.),clamp(nl*1.6+.25,0.,1.))*x;float h=max(0.,dot(n,normalize(v+E)));sp+=i*pow(h,gl)*step(0.,nl);}
float fr=pow(clamp(1.-dot(n,E),0.,1.),4.);vec3 sky=amb*(.55+.45*n.y)+FIRE*vec3(1.,.8,.7)*glow*.0075;vec3 c=a*(df*FIRE*(.35+.65*ao)+sky*ao*1.4)+sp*FIRE*ks*ao+fr*sky*(s==1||s==2||s==5?1.1:.25)*ao;
c+=pow(max(0.,dot(reflect(-E,n),normalize(vec3(-.5,.62,-.6)))),30.)*amb*(s==1||s==2||s==5?2.4:.0);
if(s==3){float I=L[st.y].w*(st.y==0?.8:2.),d=C[st.y].z-w.y;c+=mix(vec3(1.,.42,.12),a*vec3(1.,.66,.30),.55)*I*(exp(-d*13.)*2.1+exp(-d*4.)*.22);}
if(s==4){float I=C[st.y].w;c+=vec3(1.,.16,.02)*I*1.6*smoothstep(.3,1.,al.a);}
if(s==1&&flip<-50.&&n.y>.9){vec2 u=gl_FragCoord.xy/res+n.xz*.05+(nz(w.xz*.7).xy-.5)*.006;c+=texture(Rt,u).rgb*(.20+.55*fr)*smoothstep(.93,.995,n.y);}
o=vec4(c,1);}`],
    // 5. the table
    table: [PRE + `layout(location=0) in vec2 q;out vec3 w;uniform float fl;void main(){w=vec3(q.x*14.,fl,q.y*14.);gl_Position=VP*vec4(w,1);}`,
      PRE + NOISE + `in vec3 w;uniform sampler2D Rt;uniform vec2 res;out vec4 o;void main(){vec3 E=normalize(eye-w);float r=length(w.xz);vec2 g=vec2(w.x*.10,w.z*1.3);float pl=floor(w.z*1.6),gr=nz(g*.9+pl*.37).x*.6+nz(g*vec2(3.,4.)+pl*.7).y*.4;vec3 a=mix(vec3(.030,.013,.008),vec3(.105,.048,.024),gr*gr*1.5);float seam=smoothstep(.0,.03,abs(fract(w.z*1.6)-.0))*smoothstep(1.,.97,fract(w.z*1.6));a*=.45+.55*seam;
float df=0.;for(int k=0;k<${M};k++){vec4 q=L[k];vec3 v=q.xyz-w;float d2=dot(v,v);float hid=smoothstep(1.55,2.5,r+max(0.,q.y-.5)*.9);df+=q.w/(d2+.1)*max(0.,v.y*inversesqrt(d2))*hid;}
float fr=pow(clamp(1.-E.y,0.,1.),3.);vec2 u=gl_FragCoord.xy/res+vec2(gr-.5,0.)*.012;float sh=smoothstep(1.35,1.95,r);vec3 rf=textureLod(Rt,u,2.2).rgb*.55+textureLod(Rt,u,3.6).rgb*.45;
vec3 c=a*(df*FIRE*1.5+amb*1.3*sh)+rf*(.10+.55*fr)*(.6+.4*seam);float far=smoothstep(3.,8.5,r);o=vec4(c*(1.-far),1.-far);}`],
    // 6. the room, far out of focus
    room: [HEAD + `layout(location=0) in vec2 q;out vec2 u;void main(){u=q;gl_Position=vec4(q,.9999,1);}`, PRE + NOISE + `in vec2 u;uniform vec2 tanf;uniform float glow;out vec4 o;void main(){vec3 d=normalize(cF+cR*u.x*tanf.x+cU*u.y*tanf.y);vec3 c=mix(vec3(.010,.012,.026),vec3(.022,.018,.044),smoothstep(-.3,.5,d.y));c*=.35+amb.z*9.;c+=FIRE*vec3(.9,.55,.75)*glow*.006*exp(-abs(d.y+.08)*3.2)*(.7+.6*nz(d.xz*.25).x);o=vec4(c,1);}`],
    blob: [PRE + `layout(location=0) in vec2 q;layout(location=1) in vec4 a;layout(location=2) in vec4 b;out vec2 u;out vec4 c;void main(){u=q;c=b;vec3 p=a.xyz+(cR*q.x*(b.w<0.?.86:1.)+cU*q.y)*a.w*1.25;gl_Position=VP*vec4(p,1);}`,
      PRE + `in vec2 u;in vec4 c;uniform float glow;out vec4 o;void main(){float r=length(u)*1.25;if(c.w>0.){float d=smoothstep(1.02,.90,r)*(.75+.35*smoothstep(.5,.95,r));o=vec4(c.rgb*c.w*d*(.6+.4*sin(T*.7+c.r*40.)),0);}
else{float d=smoothstep(1.12,.80,r);vec3 n=vec3(u*1.25,sqrt(max(0.,1.-r*r)));float l=max(0.,dot(n,normalize(vec3(-u.x*0.-sign(c.w+9.)*0.,-.5,.55)))),k=pow(max(0.,dot(n,normalize(vec3(-.4,.55,.7)))),24.);o=vec4((c.rgb*((l+.16)*glow*.10+amb*1.2)+k*(amb*1.5+glow*.006))*d,d);}}`],
    down: [HEAD + `layout(location=0) in vec2 q;out vec2 u;void main(){u=q*.5+.5;gl_Position=vec4(q,0,1);}`, HEAD + `in vec2 u;uniform sampler2D A;uniform vec2 d;uniform float cut;out vec4 o;void main(){vec3 c=vec3(0);if(cut>.0){for(int i=0;i<4;i++){vec3 x=clamp(texture(A,u+d*(vec2(i&1,i>>1)*2.-1.)).rgb,0.,6.);c+=x*smoothstep(.25,1.3,max(x.r,x.g))*.25;}}else{float w[5]=float[](.204,.180,.124,.066,.028);c=texture(A,u).rgb*w[0];for(int i=1;i<5;i++)c+=(texture(A,u+d*float(i)*1.35).rgb+texture(A,u-d*float(i)*1.35).rgb)*w[i];}o=vec4(c,1);}`],
    show: [HEAD + `layout(location=0) in vec2 q;out vec2 u;void main(){u=q*.5+.5;gl_Position=vec4(q,0,1);}`, HEAD + `in vec2 u;uniform sampler2D A,B0,B1;uniform float ex,T;uniform vec2 res;out vec4 o;vec3 f(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(A,u).rgb+texture(B0,u).rgb*.13+texture(B1,u).rgb*.12;vec2 v=(u-.5)*vec2(1.,.9);c*=1.-.75*dot(v,v);c=f(c*ex*.82);c=pow(c,vec3(1./2.2));float n=fract(sin(dot(gl_FragCoord.xy+fract(T)*61.,vec2(12.9898,78.233)))*43758.5453);o=vec4(c+(n-.5)*.014,1);}`]
  };
  const names = Object.keys(LIST);
  // buffers
  const vao = fn => { const a = gl.createVertexArray(); gl.bindVertexArray(a); fn(); gl.bindVertexArray(null); return a; }, abuf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
  const at = (i, n, t, norm, st, off, div) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, t, norm, st, off); if (div) gl.vertexAttribDivisor(i, div); };
  let qb; const quad = vao(() => { qb = abuf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); at(0, 2, gl.FLOAT, false, 0, 0); });
  let cake = null; const CN = Cake.idx.length, serve = () => { cake = vao(() => { abuf(Cake.buf); at(0, 3, gl.FLOAT, false, 32, 0); at(1, 3, gl.FLOAT, false, 32, 12); at(2, 4, gl.UNSIGNED_BYTE, true, 32, 24); at(3, 4, gl.UNSIGNED_BYTE, true, 32, 28); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Cake.idx, gl.STATIC_DRAW); }); Cake.buf = Cake.idx = null; };
  const sv = [], NA = 126, NR = 5; for (let l = 0; l < 2; l++) for (let r = 0; r < NR; r++) for (let a = 0; a < NA; a++) { const q = (i, j) => sv.push(Math.pow((r + i) / NR, .8), (a + j) / NA, l); q(0, 0); q(1, 0); q(0, 1); q(0, 1); q(1, 0); q(1, 1); }
  const skirt = vao(() => { abuf(new Float32Array(sv)); at(0, 3, gl.FLOAT, false, 0, 0); }), SN = sv.length / 3;
  const bl = [], rd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(4242), COL = [[1, .55, .2], [1, .35, .3], [.35, .6, 1], [1, .75, .4], [.6, .9, .7]];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 26; i++) { const a = -Math.PI * (i + .5 * k + rd() * .3) / 25 + (k - 1) * .1, r = 8.5 + k, y = 2.6 + k * 1.1 - 1.3 * Math.sin((i % 9) / 8 * Math.PI) + rd() * .1; bl.push(Math.cos(a) * r, y, Math.sin(a) * r, .20 + .05 * rd(), ...COL[(rd() * 5) | 0], .085 + .05 * rd()); }
  const NB0 = bl.length / 8; for (const [x, y, z, r, c] of [[-5.2, 1.6, -5, .95, [.85, .12, .16]], [-6.3, .4, -4.4, .85, [.16, .34, .75]], [-4.1, 2.9, -5.6, .85, [.95, .62, .18]], [5.0, 2.2, -5.2, 1.0, [.20, .55, .70]], [6.2, .9, -4.6, .9, [.92, .36, .46]], [4.0, 3.5, -6.0, .8, [.80, .14, .20]]]) bl.push(x, y, z, r, ...c, -1);
  const blob = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, qb); at(0, 2, gl.FLOAT, false, 0, 0); abuf(new Float32Array(bl)); at(1, 4, gl.FLOAT, false, 32, 0, 1); at(2, 4, gl.FLOAT, false, 32, 16, 1); }), NB = bl.length / 8;
  // pictures
  const tex = (w, h, int, f, t, fil, data = null, wrap = gl.CLAMP_TO_EDGE, mip) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); if (mip) gl.texStorage2D(gl.TEXTURE_2D, mip, int, w, h); else gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, f, t, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : fil); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fil); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return x; };
  const fb = (t, rb) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (rb) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); return f; };
  const row = new Float32Array(TW * 16 * 4), Dt = tex(TW, 16, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST, row);
  const nd = new Uint8Array(64 * 64 * 4); for (let i = 0; i < nd.length; i++) nd[i] = rd() * 256; const Nz = tex(64, 64, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, nd, gl.REPEAT);
  // smooth the noise once: a value every 8th texel, the rest rounded in between
  { const o = new Uint8Array(nd.length); const S = 64; for (let c = 0; c < 4; c++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0, a = 0; for (const [st, am] of [[8, .62], [4, .38]]) { const g = S / st, X = x / st, Y = y / st, i = X | 0, j = Y | 0, f = (X - i) ** 2 * (3 - 2 * (X - i)), h = (Y - j) ** 2 * (3 - 2 * (Y - j)), q = (m, k) => nd[(((k % g) * st + 1) * S + (m % g) * st + 1) * 4 + c]; v += am * ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - h) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * h); a += am; } o[(y * S + x) * 4 + c] = Math.max(0, Math.min(255, (v / a - 127) * 1.35 + 127)); } gl.bindTexture(gl.TEXTURE_2D, Nz); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, o); }
  const At = [0, 1].map(() => tex(AW, AH, gl.RG16F, gl.RG, gl.HALF_FLOAT, gl.LINEAR)), Af = At.map(t => fb(t)); let cur = 0; for (const f of Af) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  const RECT = [[0, 0, 768 / AW, 1]]; for (let i = 0; i < 12; i++) RECT.push([(768 + (i % 3) * 170) / AW, ((i / 3 | 0) * 170) / AH, 170 / AW, 170 / AH]);
  let W = 0, H = 0, G = null;
  function size(w, h) {
    if (G) { for (const t of G.t) gl.deleteTexture(t); for (const f of G.f) gl.deleteFramebuffer(f); for (const r of G.r) gl.deleteRenderbuffer(r); }
    W = w; H = h; const R11 = [gl.R11F_G11F_B10F, gl.RGB, gl.UNSIGNED_INT_10F_11F_11F_REV], mk = (w, h, mip) => tex(w, h, ...R11, gl.LINEAR, null, gl.CLAMP_TO_EDGE, mip), rb = (w, h, f, s) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); s ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, f, w, h) : gl.renderbufferStorage(gl.RENDERBUFFER, f, w, h); return r; };
    const h2 = [w >> 1, h >> 1], q = [w >> 2, h >> 2], e = [w >> 4, h >> 4], smp = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), col = mk(w, h), c0 = rb(w, h, gl.R11F_G11F_B10F, smp), d0 = rb(w, h, gl.DEPTH_COMPONENT16, smp), dr = rb(...h2, gl.DEPTH_COMPONENT16), mt = mk(...h2), mb = mk(...h2, 6), b0 = mk(...q), b1 = mk(...q), s0 = mk(...e), s1 = mk(...e);
    const ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d0);
    G = { t: [col, mt, mb, b0, b1, s0, s1], r: [c0, d0, dr], h2, q, e, ms, col, mt, mb, b0, b1, s0, s1, F: { col: fb(col), mt: fb(mt, dr), mb: fb(mb, dr), b0: fb(b0), b1: fb(b1), s0: fb(s0), s1: fb(s1) } }; G.f = [ms, ...Object.values(G.F)];
  }
  const cam = { eye: [0, 1, 5], R: [1, 0, 0], U: [0, 1, 0], F: [0, 0, -1], VP: new Float32Array(16), tan: [1, 1] };
  function look(eye, at, vf, asp, sx = 0, sy = 0) {
    const F = B.nrm(B.sub(at, eye)), R = B.nrm([-F[2], 0, F[0]]), U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]], t = Math.tan(vf / 2), n = .3, f = 40;
    Object.assign(cam, { eye, F, R, U, tan: [t * asp, t], sx, sy }); const v = [R, U, F].map(a => [...a, -B.dot(a, eye)]), m = cam.VP;
    for (let c = 0; c < 4; c++) { m[c * 4] = v[0][c] / (t * asp) + v[2][c] * sx; m[c * 4 + 1] = v[1][c] / t + v[2][c] * sy; m[c * 4 + 2] = v[2][c] * (f + n) / (f - n) - (c === 3 ? 2 * f * n / (f - n) : 0); m[c * 4 + 3] = v[2][c]; }
  }
  const viewOf = p => { const d = B.sub(p, cam.eye); return [B.dot(d, cam.R), B.dot(d, cam.U), B.dot(d, cam.F)]; };
  function project(p) { const v = viewOf(p); return [(v[0] / v[2] / cam.tan[0] + cam.sx) * .5 + .5, .5 - .5 * (v[1] / v[2] / cam.tan[1] + cam.sy), v[2]]; }
  // write the dancers into their rows
  const Ls = new Float32Array(M * 4), Cs = new Float32Array(M * 4);
  function dancers(list) {
    row.fill(0); const ord = list.slice().sort((a, b) => viewOf(b.O)[2] - viewOf(a.O)[2]);
    ord.forEach((d, i) => {
      const o = i * TW * 4, S = (k, a) => row.set(a, o + k * 4), vo = viewOf(d.O), s = d.s, loc = p => { const v = viewOf(B.add(d.O, p, s)), k = vo[2] / Math.max(.05, v[2]); return [(v[0] * k - vo[0]) / s, (v[1] * k - vo[1]) / s, (v[2] - vo[2]) / s, k]; }, dir = a => [B.dot(a, cam.R), B.dot(a, cam.U), B.dot(a, cam.F)];
      if (d.fire + d.smoke > .002) {
        const g = [[], [], [], [], []], z = [0, 0, 0, 0, 0]; for (const j of d.b.J) { const a = loc(j[1]), b = loc(j[3]); g[j[0]].push([a, j[2], b, j[4]]); z[j[0]] += (a[2] + b[2]) / 2; }
        const od = [0, 1, 2, 3, 4].map(k => [z[k] / g[k].length, k]).sort((a, b) => b[0] - a[0]); let n = 0;
        od.forEach(([zz, k]) => { const sh = B.cl(1 - (zz - od[4][0]) * .55, .74, 1); g[k].forEach(([a, ra, b, rb], q) => { S(n, [a[0], a[1], ra * a[3], q === 0 ? (k ? 2 : 1) : 0]); S(21 + n, [b[0], b[1], rb * b[3], sh]); n++; }); });
      }
      S(42, [d.fire, d.smoke, d.seed, s]); S(43, [...d.O, d.i ? E1 : E0]); S(44, RECT[d.i]); S(45, [B.dot(d.drift, cam.R), B.dot(d.drift, cam.U), d.inj, d.cool]); S(50, [B.dot(d.air, cam.R), B.dot(d.air, cam.U), 0, 0]);
      const F = d.b.F, c = loc(F.c), P = d.P; S(46, [c[0], c[1], c[2], d.flare]); S(47, [...dir(F.U), d.lift]); S(48, [...dir(F.V), d.turn]); S(49, [...dir(F.N), d.wide || 0]);
    });
    gl.bindTexture(gl.TEXTURE_2D, Dt); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TW, 16, gl.RGBA, gl.FLOAT, row); return ord.length;
  }
  const bind = (u, t, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, k); }; let env, count = 0;
  function use(n) { const { p, u } = prog[n]; gl.useProgram(p); const f = (k, fn, ...a) => u[k] && gl[fn](u[k], ...a); f('VP', 'uniformMatrix4fv', false, cam.VP); f('eye', 'uniform3fv', cam.eye); f('cR', 'uniform3fv', cam.R); f('cU', 'uniform3fv', cam.U); f('cF', 'uniform3fv', cam.F); f('T', 'uniform1f', env.t % 512); f('L', 'uniform4fv', Ls); f('C', 'uniform4fv', Cs); f('amb', 'uniform3fv', env.amb); f('flip', 'uniform1f', -99); f('glow', 'uniform1f', env.glow); if (u.D) bind(u.D, Dt, 1); if (u.Nz) bind(u.Nz, Nz, 2); if (u.A) bind(u.A, At[cur], 0); return u; }
  const tri = () => { gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  function step(e, list, dt) {
    env = e; count = dancers(list); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); let u = use('shed'); gl.uniform1f(u.h, dt); gl.bindFramebuffer(gl.FRAMEBUFFER, Af[1 - cur]); gl.viewport(0, 0, AW, AH); gl.bindVertexArray(quad); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    cur = 1 - cur; u = use('skirt'); gl.uniform1f(u.cell, 1); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(skirt); gl.drawArraysInstanced(gl.TRIANGLES, 0, SN, count); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
  }
  function world(flip, w, h) {                                   // cake + fires; flip = height of a mirror, or none
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); let u = use('cake'); gl.uniform2f(u.res, w, h); gl.uniform1f(u.flip, flip); bind(u.Rt, flip > -50 ? Nz : G.mt, 3); gl.bindVertexArray(cake); gl.drawElements(gl.TRIANGLES, CN, gl.UNSIGNED_INT, 0);
  }
  function fires(flip) {
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); let u = use('dancer'); gl.uniform1f(u.flip, flip); gl.uniform1f(u.cheap, flip > -50 ? 1 : 0); gl.bindVertexArray(quad); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    if (flip < -50) { u = use('skirt'); gl.uniform1f(u.cell, 0); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(skirt); gl.drawArraysInstanced(gl.TRIANGLES, 0, SN, count); } gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function draw(e, list) {
    if (!G) return; env = e; count = dancers(list); Cake.C.forEach((c, i) => Cs.set([c.x, c.z, c.top, e.ember[i]], i * 4)); Ls.set(e.L);
    gl.clearColor(0, 0, 0, 1);
    for (const [f, y] of [['mt', 0], ['mb', Cake.floor]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, G.F[f]); gl.viewport(0, 0, ...G.h2); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); world(y, ...G.h2); fires(y); } gl.bindTexture(gl.TEXTURE_2D, G.mb); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.ms); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); let u = use('room'); gl.uniform2fv(u.tanf, cam.tan); tri();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use('blob'); gl.bindVertexArray(blob); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NB); gl.disable(gl.BLEND);
    world(-99, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = use('table'); gl.uniform1f(u.fl, Cake.floor); gl.uniform2f(u.res, W, H); bind(u.Rt, G.mb, 3); tri(); fires(-99);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, G.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, G.F.col); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST);
    const pass = (to, sz, from, dx, dy, cut) => { gl.bindFramebuffer(gl.FRAMEBUFFER, G.F[to]); gl.viewport(0, 0, ...sz); const u = use('down'); bind(u.A, G[from], 0); gl.uniform2f(u.d, dx, dy); gl.uniform1f(u.cut, cut); tri(); };
    pass('b0', G.q, 'col', 1 / W, 1 / H, 1); pass('b1', G.q, 'b0', 1 / G.q[0], 0, 0); pass('b0', G.q, 'b1', 0, 1 / G.q[1], 0); pass('s0', G.e, 'b0', 1 / G.e[0], 0, 0); pass('s1', G.e, 's0', 0, 1 / G.e[1], 0); pass('s0', G.e, 's1', 2 / G.e[0], 0, 0); pass('s1', G.e, 's0', 0, 2 / G.e[1], 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); u = use('show'); bind(u.A, G.col, 0); bind(u.B0, G.b0, 3); bind(u.B1, G.s1, 4); gl.uniform1f(u.ex, env.ex); gl.uniform2f(u.res, W, H); tri();
  }
  // all programs are handed over at once and worked out beside the page; nobody asks for the result before it is there
  const raw = {}; let made = -1;
  function begin() { for (const n of names) { const p = gl.createProgram(), sh = LIST[n].map((src, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); raw[n] = { p, sh }; } gl.flush(); }
  function finish(n) { const { p, sh } = raw[n]; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(n + ' ' + sh.map(s => gl.getShaderInfoLog(s)).join(' ') + gl.getProgramInfoLog(p)); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } prog[n] = { p, u }; }
  const make = () => { if (made < 0) { begin(); made = 0; return false; } if (!Cake.bake(7)) return false; if (made < names.length) { const n = names[made]; if (par && !gl.getProgramParameter(raw[n].p, par.COMPLETION_STATUS_KHR)) return false; finish(n); made++; return false; } if (!cake) { serve(); return false; } return true; };
  return { gl, make, size, look, step, draw, project, cam, M };
};
