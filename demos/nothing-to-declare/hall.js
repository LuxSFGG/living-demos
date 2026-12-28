/* hall.js - the graphics card's side: one list of things, drawn four times: for the sun's shadows, for the mirror in the floor,
   for the eye, and for the X-ray, where every solid adds up its thickness (back faces minus front faces) and the sums become colours. */
window.Hall = (canvas, small) => {
  'use strict';
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const film = Film(gl, { small, ao: small ? false : undefined, samples: small ? 2 : 4, dof: small ? 0 : 1, sharp: .2 }); if (!film) return null;
  const par = gl.getExtension('KHR_parallel_shader_compile'), wait = ms => new Promise(r => setTimeout(r, ms));
  // programs are handed over and left alone until they are done, so nothing stands still meanwhile
  const P = (g, vs, fs) => { const p = gl.createProgram(), S = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const q = gl.createShader(t); gl.shaderSource(q, '#version 300 es\n' + s); gl.compileShader(q); gl.attachShader(p, q); return q; }); gl.linkProgram(p); return { p, S, u: {} }; };
  const done = async o => { while (par && !gl.isContextLost() && !gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)) await wait(25); if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw new Error(o.S.map(q => gl.getShaderInfoLog(q)).join('') + gl.getProgramInfoLog(o.p)); for (let i = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(o.p, i); o.u[a.name.replace('[0]', '')] = gl.getUniformLocation(o.p, a.name); } };
  const SUN = (v => { const l = Math.hypot(...v); return v.map(q => q / l); })([-.34, .33, -1]);
  // what each stuff does to the rays: solid per metre (flesh, bone, metal), then per surface
  const MU = [[0, 0, 0, .085, 0, 0], [1.7, 0, 0, .02, 0, 0], [0, 9, 0, 0, .17, 0], [0, 0, 11, 0, 0, .22], [0, 0, 0, .10, .015, 0], [0, 0, 0, 0, 0, .055], [0, 0, 0, .04, .05, 0], [9, 2, 0, .05, 0, 0], [0, 0, 0, .085, .03, 0], [.42, 0, 0, .05, 0, 0], [0, 2.6, 0, 0, .16, 0], [0, 0, 0, 0, .012, .058], [0, 1.1, 0, 0, .22, 0], [0, 5, 0, 0, .15, 0], [4.2, 0, 0, .13, 0, 0], [0, 5, 0, 0, .040, 0]];
  const COMMON = `precision highp float;precision highp int;
#define ss smoothstep
const vec3 SUN=vec3(${SUN.map(v => v.toFixed(4))});
float h1(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
vec3 tone(vec3 c){return clamp(c,0.,24.);}
vec3 lin(vec3 c){return c*c*(.7*c+.3);}`;
  const VS = `${COMMON}
layout(location=0) in vec3 P;layout(location=1) in vec4 N;layout(location=2) in vec4 C;layout(location=3) in vec4 a0;layout(location=4) in vec4 a1;layout(location=5) in vec4 a2;layout(location=6) in vec4 a3;layout(location=7) in vec4 iC;layout(location=8) in vec4 iD;
uniform mat4 VP;uniform vec3 eye;uniform bool tube;
out vec3 w,n,o;out vec4 c;flat out vec4 fC,fD;out float dep;
void main(){vec3 cen;if(tube){float t=P.x,u=1.-t;vec4 b=u*u*u*a0+3.*u*u*t*a1+3.*u*t*t*a2+t*t*t*a3;vec3 T=u*u*(a1-a0).xyz+2.*u*t*(a2-a1).xyz+t*t*(a3-a2).xyz;T=normalize(T+1e-6);vec3 ch=normalize(a3.xyz-a0.xyz+1e-6),ref=abs(ch.z)>.8?vec3(1,0,0):vec3(0,0,1);vec3 s=normalize(cross(ref,T)),q=cross(T,s);float R=b.w,f=iD.w;
w=b.xyz+T*P.y*R*min(1.,f*1.5)*(iD.y==7.||iD.y==8.&&P.x<.5?0.:1.)+(s*N.x+q*N.y*f)*R*P.z;n=normalize((s*N.x+q*N.y/f)*P.z+T*P.y);cen=b.xyz;o=vec3(N.x,N.y,t*length(a3.xyz-a0.xyz)/max(R,.001));c=vec4(1);}
else{w=vec3(dot(a0,vec4(P,1)),dot(a1,vec4(P,1)),dot(a2,vec4(P,1)));vec3 s2=vec3(a0.x*a0.x+a1.x*a1.x+a2.x*a2.x,a0.y*a0.y+a1.y*a1.y+a2.y*a2.y,a0.z*a0.z+a1.z*a1.z+a2.z*a2.z),m=N.xyz/s2;n=normalize(vec3(dot(a0.xyz,m),dot(a1.xyz,m),dot(a2.xyz,m)));cen=vec3(a0.w,a1.w,a2.w);o=P;c=C;}
fC=iC;fD=iD;dep=length(w-eye)-length(cen-eye);gl_Position=VP*vec4(w,1);}`;
  const LIGHT = `uniform highp sampler2DShadow shad;uniform mat4 SM;uniform vec4 pane;uniform float T;uniform vec3 eye;
float gobo(vec3 p){float k=(p.z+7.)/-SUN.z;vec3 q=p+SUN*k;float x=abs(fract(q.x/2.4)-.5)*2.4,b=.10+k*.006;return ss(.08-b*.3,.08+b,x)*ss(.5-b,.5+b,q.y)*ss(3.42-b,3.36-b,q.y)+ss(.08-b*.3,.08+b,x)*ss(3.52,3.52+b,q.y)*ss(6.,5.6,q.y);}
float sunlit(vec3 p,vec3 n){float g=gobo(p);if(g<.01)return 0.;vec4 s=SM*vec4(p+n*.02,1);vec3 q=s.xyz*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return g;float a=0.;for(int i=0;i<5;i++)a+=texture(shad,q+vec3(vec2(i==1?1:i==2?-1:0,i==3?1:i==4?-1:0)*.0012,-.0012));return g*a*.2;}`;
  const FS = `${COMMON}
in vec3 w,n,o;in vec4 c;flat in vec4 fC,fD;in float dep;out vec4 O;${LIGHT}uniform sampler2D board;uniform float mir;
void main(){if(mir>.5&&w.y<0.)discard;vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec3 V=normalize(eye-w);vec3 A=lin(c.rgb*fC.rgb);float ao=c.a,G=fD.x,em=0.,cl=0.;int p=int(fC.a+.5);if(p==1&&fD.y==3.)A=lin(mix(c.rgb*fC.rgb,c.rgb,ss(.30,.45,c.g/max(c.r,.01))));float d=length(eye-w);
if(p==1){float g=fbm(o.xy*46.+o.z*31.);A*=.82+.36*g;N=normalize(N+(vec3(vn(o.xy*130.),vn(o.yz*130.),vn(o.zx*130.))-.5)*.12);G*=.7+.6*g;}
else if(p==2){vec2 q=vec2(atan(o.x,o.z)*46.,o.y*150.);float g=vn(o.xy*vec2(150,60)+o.z*70.)*.6+vn(o.xy*320.+o.z*200.)*.4,tw=.5+.5*sin((o.x+o.y+o.z*.6)*420.),fo=fbm(vec2(atan(o.x,o.z)*5.,o.y*2.6));float nr=ss(16.,6.,d);A*=(.62+.5*g)*(.86+.28*fo)*mix(1.,.80+.36*tw,nr);N=normalize(N+(vec3(vn(o.xy*210.),vn(o.yz*210.),vn(o.zx*210.))-.5)*.34*nr+vec3(fo-.5,0.,.4*(fo-.5))*.35);G*=.12;cl=1.;}
else if(p==3){vec3 q=normalize(o);float r=acos(clamp(dot(q,normalize(vec3(fD.y,fD.w,1.))),-1.,1.));A=mix(vec3(.86,.83,.78),fC.rgb*fC.rgb,ss(.50,.46,r));A=mix(A,vec3(.01),ss(.25,.21,r));A*=.6+.4*ss(.62,.50,abs(r-.0));G=1.;ao=1.;}
else if(p==4){float r=ss(.35,.65,vn(o.xy*vec2(9,3)));A*=.8+.3*r;}
else if(p==5){vec2 u=o.xy*.5+.5;if(o.z>.98){vec3 t=texture(board,vec2(u.x,1.-u.y)).rgb;O=vec4(tone(lin(t)*2.1),1.);return;}}
else if(p==6){float f=max(dot(N,V),0.);O=vec4(tone(lin(fC.rgb)*(2.6+5.*f)),1.);return;}
else if(p==7){float win=ss(.032,.022,abs(o.y-.10))*ss(.24,.20,abs(fract(o.z*2.9)-.5))*step(-4.6,o.z)*step(o.z,4.9)*step(.3,abs(o.x)),st=ss(.0,.02,.02-o.y)*ss(-.16,-.14,o.y);A=mix(vec3(.80,.80,.84),vec3(.55,.05,.04),max(st,step(.55,o.y-.4*ss(-4.,-6.,o.z))*step(o.z,-3.9)));float ck=ss(.05,.03,abs(o.y-.2))*step(5.35,o.z)*step(o.z,5.85);A=mix(A,vec3(.02),ck);em=win;G=.8;}
else if(p==8){A*=.8+.35*vn(vec2(o.x*3.,o.y*160.+o.z*90.));}
else if(p==9){vec2 q=o.xz;float r=length(q),s=fD.y,a=atan(q.y,q.x);if(r>1.)discard;vec3 k=.5+.5*cos(vec3(0,2.1,4.2)+s*2.4);A=mix(lin(k),vec3(.86,.82,.70),ss(.80,.84,r)*ss(.96,.92,r)+(1.-ss(.02,.05,abs(q.y+.25*sin(q.x*4.+s))))*step(r,.8)+step(r,.8)*ss(.34,.30,length(q-vec2(.2,.32))));A*=.75+.4*vn(q*9.+s);}
else if(p==10){float b=fract((w.x-fD.y)*7.);A*=.55+.6*ss(.0,.18,b)*ss(1.,.7,b);}
else if(p==11){A*=.7+.6*vn(vec2(atan(o.x,o.z)*34.,o.y*3.));G=.7;}
else if(p==12){A*=.90+.16*vn(o.xy*20.)+.05*vn(o.xy*90.+o.z*70.);G=.34;}
vec3 R=reflect(-V,N);float ndv=max(dot(N,V),0.),fr=pow(1.-ndv,5.);
float s=sunlit(w,N),wr=p==12?.35:p==2?.25:.10,sd=max((dot(N,SUN)+wr)/(1.+wr),0.);vec3 K=vec3(6.2,2.75,.98);
vec3 L1=normalize(vec3(.35,.72,.62));float f1=.5+.5*dot(N,L1);
vec3 E=vec3(.115,.125,.235)*(.55+.45*N.y)*ao+vec3(1.10,.90,.74)*f1*f1*(.16+.84*ao)*.56+vec3(.95,.38,.20)*max(-N.z*.6+.3,0.)*ao*.62+vec3(.42,.20,.11)*max(-N.y,0.)*ao;
vec3 pl=vec3(pane.xy,.9)-w;float pd=length(pl);E+=vec3(.75,.90,1.)*pane.z*max(dot(N,pl/pd)*.6+.4,0.)/(.7+pd*pd*1.6)*ao;
vec3 C=A*(E+K*s*(p==12?vec3(pow(sd,.65),sd,sd*.9):vec3(sd)));if(p==12)C+=A*vec3(.55,.10,.05)*(1.-ndv)*.35;C+=cl*(sqrt(A)+.10)*pow(1.-ndv,2.6)*(vec3(.24,.22,.30)*ao+K*s*.10+vec3(.75,.30,.16)*max(.3-N.z,0.)*.5);
vec3 H=normalize(SUN+V);float e=mix(12.,90.,G);C+=K*s*pow(max(dot(N,H),0.),e)*G*(.35+fr*2.);H=normalize(L1+V);C+=vec3(1.,.93,.85)*(pow(max(dot(N,H),0.),e*2.2)*1.0+pow(max(dot(N,H),0.),e*.35)*.10)*G*.6*ao;
vec3 env=mix(vec3(.10,.09,.13),mix(vec3(1.2,.42,.15),vec3(.20,.13,.26),ss(-.05,.5,R.y)),ss(.2,-.5,R.z)*ss(-.35,-.05,R.y))+vec3(.9,.82,.7)*ss(.86,.93,R.y)*.8;C+=env*(fr*.8+.04+(p==8?.35:0.))*G*(.3+.7*ao)*(p==8?mix(vec3(1),A*2.,.6):vec3(1));
C+=(A*.8+.05)*K*s*pow(1.-ndv,2.5)*ss(-.2,.5,-N.z+.25)*1.1;
if(d>30.){C=mix(C,vec3(.50,.17,.12),.28);C+=em*vec3(5.,3.3,1.5);}else C=mix(C,vec3(.20,.085,.08),ss(11.,24.,d)*.30);
O=vec4(tone(C),em>.3?.6:ss(.8,1.8,dot(C,vec3(.33)))*.30);}`;
  const XF = `${COMMON}
in vec3 w,n,o;in vec4 c;flat in vec4 fC,fD;in float dep;uniform vec3 eye,MS[16],MH[16];uniform float far;out vec4 O;
void main(){int m=int(fD.z+.5);int p=int(fC.a+.5);if(p==9||p==10)discard;float k=gl_FrontFacing?-1.:1.,q=1./max(abs(dot(normalize(n),normalize(eye-w))),.10);float bk=m==11||m==12?far:mix(.26,1.,ss(-3.2,-2.2,w.z));O=vec4((MS[m]*dep*k+MH[m]*(q*.55+.45))*bk,1.);
if(p==3){vec3 z=normalize(o);float r=acos(clamp(dot(z,normalize(vec3(fD.y,fD.w,1.))),-1.,1.));O.rgb+=vec3(.1,.0,1.6)*ss(.44,.36,r)+vec3(.25,0,.1)*ss(.80,.72,r);}}`;
  const Q = 'out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(u*2.-1.,.9999,1);}', Qh = 'precision highp float;' + Q;
  const SKY = `${COMMON}in vec2 u;out vec4 O;uniform vec3 eye,X,Y,Z;uniform vec2 hs;uniform float T,mir;
void main(){vec2 q=u*2.-1.;vec3 d=normalize(Z+X*q.x*hs.x+Y*q.y*hs.y);if(mir>.5)d.y=-d.y;float e=d.y/length(d.xz),x=d.x/-d.z;vec3 C;float a=0.;vec2 sp=vec2(-.215,.092);float r=length(vec2(x,e)-sp);
vec3 S=mix(vec3(1.30,.40,.10),vec3(.78,.18,.13),ss(.0,.09,e));S=mix(S,vec3(.30,.10,.22),ss(.05,.19,e));S=mix(S,vec3(.055,.055,.20),ss(.14,.36,e));S+=vec3(1.5,.48,.09)*exp(-r*9.)*.9;
float cl=fbm(vec2(x*7.+.06*sin(T*.3927)+.5*fbm(vec2(x*4.,e*16.)),e*36.+1.6*fbm(vec2(x*9.,e*20.+4.))));float cc=ss(.50,.74,cl)*ss(.02,.08,e);S=mix(S,mix(vec3(1.7,.50,.20),vec3(.42,.12,.22),ss(.03,.22,e+.10*cl)),cc*.85);float cu=ss(.42,.62,fbm(vec2(x*5.+3.,e*24.+9.)));S=mix(S,vec3(.16,.06,.15),cu*.45*ss(.0,.1,e));
float sun=ss(.0235,.0225,r);S+=vec3(9.,5.2,1.9)*sun*(1.-.5*cc);a=sun;
for(int j=0;j<4;j++){float J=float(j),fr=3.+2.6*J,h=.052-.0125*J+(.044-.009*J)*(fbm(vec2(x*fr+J*7.3,J*3.1+2.))-.42)+.0035*(fbm(vec2(x*fr*9.,J+5.))-.5);float k=ss(.0011,-.0011,e-h);if(k<=0.)continue;float dd=h-e,gu=fbm(vec2(x*(38.+14.*J)+dd*60.,e*(70.+20.*J)+J*9.)),sl=fbm(vec2((x+.012)*fr+J*7.3,J*3.1+2.))-fbm(vec2((x-.012)*fr+J*7.3,J*3.1+2.));
vec3 gl2=vec3(1.45,.52,.17)*exp(-length(vec2(x,e*1.6)-sp)*3.4),far_=mix(vec3(.50,.20,.20),vec3(.115,.045,.085),J/3.)+gl2*(.62-.14*J);vec3 g=far_*(.55+.75*gu)+gl2*clamp(-sl*sign(x-sp.x)*9.,0.,1.)*.35;g=mix(g,vec3(.95,.38,.19)*(.45+gl2),exp(-max(e,0.)*mix(46.,95.,J/3.))*(.62-.10*J));S=mix(S,g,k);}
{vec2 g=vec2(x*260.,e*420.);vec2 ig=floor(g);float ci=step(.86,h2(ig))*step(abs(e-.0045),.0045)*ss(.5,.1,length(fract(g)-.5));S+=vec3(2.6,1.6,.7)*ci*(.4+h2(ig+7.));}
C=S;if(e<0.){float k=-3.3/d.y;vec2 g=eye.xz+d.xz*k;C=mix(vec3(.050,.030,.055),vec3(.75,.26,.10),exp(-abs(x-sp.x)*9.)*.7+.10*ss(-.05,0.,e));C*=1.+.35*(vn(g*vec2(.10,.12))-.5)*ss(-.004,-.05,e);for(int i=0;i<3;i++){float z=-46.-float(i)*34.;float ex=3.3/(eye.z-z);float dx=(x*(eye.z-z)+eye.x)/6.;float l=ss(.13,.0,length(vec2((fract(dx)-.5)*6.,(e+ex)*(eye.z-z)*1.0))/(.8+float(i)*.5));vec3 kc=i==1?vec3(.3,1.,.5):i==0?vec3(1.,.75,.35):vec3(.4,.6,1.);C+=kc*l*2.6;a=max(a,l*.8);}}
// the tower
float tx=x-.40;float tw=ss(.0016,.0,abs(tx)-.0065)*step(e,.085)*step(-.02,e);C=mix(C,vec3(.07,.03,.06),tw);float ca=ss(.0016,.0,max(abs(tx)-.020+(e-.095)*-.3,abs(e-.095)-.012));C=mix(C,vec3(.09,.04,.07),ca);float wl=ss(.0010,.0,max(abs(tx)-.018,abs(e-.097)-.0045));C=mix(C,vec3(1.8,1.2,.5)*(.7+.5*step(.3,fract(tx*150.))),wl);float rl=ss(.0035,.001,length(vec2(tx,e-.118)))*(.5+.5*sin(T*TAU2/2.));C+=vec3(3,.2,.1)*rl;
O=vec4(tone(C),clamp(a+r*0.,0.,1.));}`.replace('TAU2', '6.28319');
  const FLOOR = [`precision highp float;out vec3 w;uniform mat4 VP;uniform float Y,Z0,Z1;void main(){vec2 u=vec2(gl_VertexID&1,gl_VertexID>>1);w=vec3((u.x*2.-1.)*60.,Y,mix(Z0,Z1,u.y));gl_Position=VP*vec4(w,1);}`, `${COMMON}in vec3 w;out vec4 O;${LIGHT}uniform sampler2D refl;uniform vec2 res;uniform float ceil;
void main(){vec3 N=vec3(0,1,0),V=normalize(eye-w);if(ceil>.5){vec2 g=abs(fract(w.xz/vec2(2.4,1.6))-.5);float r=ss(.03,.0,.5-max(g.x,g.y));O=vec4(tone(vec3(.055,.03,.035)*(1.-.5*r)),0);return;}
vec2 q=w.xz;float ch=vn(q*26.),c2=vn(q*61.+9.);vec3 A=vec3(.30,.255,.24);A=mix(A,vec3(.52,.46,.42),ss(.62,.72,ch));A=mix(A,vec3(.10,.09,.10),ss(.70,.80,c2));A=mix(A,vec3(.42,.17,.12),ss(.80,.86,vn(q*37.+40.)));vec2 g=abs(fract(q/1.6)-.5)*1.6;float br=ss(.012,.006,.8-max(g.x,g.y));A=mix(A,vec3(.55,.38,.16),br);
float s=sunlit(w,N);vec3 E=vec3(.26,.23,.27);vec3 pl=vec3(pane.xy,.9)-w;float pd=length(pl);E+=vec3(.75,.9,1.)*pane.z*max(pl.y/pd,0.)/(.7+pd*pd*1.2);float occ=1.-.6*ss(1.5,.75,abs(w.z))*step(-1.,0.);vec3 C=A*(E*occ+vec3(4.2,1.75,.62)*s*.55);
vec2 uv=gl_FragCoord.xy/res;float lod=.6+1.4*vn(q*3.)+ss(0.,3.,abs(w.z-.7))*1.2;vec3 R=textureLod(refl,uv+(vec2(ch,c2)-.5)*.002,lod).rgb;R=min(R,vec3(5.));float f=.10+.75*pow(1.-max(V.y,0.),4.);C=mix(C,R,f*.80);O=vec4(tone(C),0.);}`];
  const POST = `${COMMON}in vec2 u;out vec4 O;uniform sampler2D sc,xr;uniform vec2 res;uniform vec4 pn;uniform float rad,unit,T,xs,on,full,ping;
float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 ray(vec2 v){vec3 a=texture(xr,v).rgb,b=vec3(0);vec2 e=1.6/(res*xs)*max(1.,unit);for(int i=0;i<4;i++)b+=texture(xr,v+vec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0)*e).rgb;a=max(a+.55*(a-b*.25),0.);a=2.6*(1.-exp(-a/2.6))*1.12;
return exp(-(a.r*vec3(.05,.52,1.75)+a.g*vec3(1.75,.50,.60)+a.b*vec3(2.1,1.15,.30)));}
void main(){vec2 p=u*res;vec4 s=texture(sc,u);vec3 C=s.rgb;vec2 q=p-pn.xy;float d=rr(q,pn.zw,rad)/unit;
if(on>.001){float m=on*(1.-full);
C*=1.-.42*m*exp(-max(rr(q+vec2(0,14.*unit),pn.zw,rad)/unit-10.,0.)/26.);C+=C*vec3(.55,.78,.95)*m*.9*exp(-max(d,0.)/90.);C+=vec3(.10,.16,.20)*m*exp(-max(d,0.)/70.);
// the arm it hangs on
float ax=abs(q.x)/unit;if(q.y>pn.w){float k=ss(8.5,7.,ax);C=mix(C,mix(vec3(.16,.17,.20),vec3(.86,.88,.92),pow(max(0.,1.-abs(q.x/unit+2.)/6.),2.)),k*m);}
if(d<1.){vec3 B=mix(vec3(.935,.965,.985),vec3(.86,.91,.95),length((u-.5)*vec2(1,.8)));B*=1.+.012*sin(p.y/unit*1.6)+.018*(h2(floor(p/max(1.,unit))+floor(T*24.))-.5);
vec3 X=B*ray(u);float sw=fract(T*.25);float ln=exp(-abs((q.x/pn.z)-(sw*2.6-1.3))*26.);X+=ln*.10*vec3(.3,.8,1.)*(1.-full);X*=1.-.22*ss(-26.,0.,d)*(1.-full);X+=ping*.10;C=mix(C,X,ss(.6,-.6,d)*on);}
float b=abs(d-8.)-8.;if(b<1.&&m>.01){vec2 g=normalize(vec2(dFdx(d),dFdy(d))+1e-6);float t=clamp(d/16.,0.,1.);vec3 st=mix(vec3(.20,.21,.24),vec3(.72,.74,.78),ss(-.3,.9,dot(g,vec2(-.35,.94))*(1.-2.*t)));st+=.35*pow(max(0.,dot(g,vec2(-.4,.9))*(1.-2.*t)),8.);st*=.92+.08*h2(floor(p));
float cr=max(abs(q.x)-pn.z,abs(q.y)-pn.w)/unit,cc=min(pn.z-abs(q.x),pn.w-abs(q.y))/unit;float crn=ss(74.,72.,max(pn.z-abs(q.x),pn.w-abs(q.y))/unit);st=mix(st,st*vec3(1.6,.62,.12)+vec3(.10,.03,0),crn);float led=ss(1.6,.6,abs(d-8.))*(1.-crn)*step(q.y,-pn.w)*step(.3,fract(q.x/unit/9.));float run=exp(-abs(fract(q.x/unit/900.-T*.5+.5)-.5)*18.);st+=led*vec3(.1,.9,.7)*(.35+run);C=mix(C,st,ss(.7,-.7,b)*m);C=mix(C,vec3(.02),ss(1.6,.2,abs(d-.4))*.6*m);}}
O=vec4(C,1);}`;
  let pg; try { pg = { m: P(gl, VS, FS), z: P(gl, VS, 'precision lowp float;out vec4 O;void main(){O=vec4(1);}'), x: P(gl, VS, XF), s: P(gl, Qh, SKY), f: P(gl, ...FLOOR), p: P(gl, Qh, POST) }; } catch (e) { console.error(e); return null; }
  // ---- meshes and the one list
  const mesh = {}, FL = 24; let ibuf = gl.createBuffer(), cap = 0, data = new Float32Array(0), empty = gl.createVertexArray();
  const names = []; const API = { gl, names, mesh, SUN, inner: true, ready: false };
  API.add = (k, m) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); const b = (T, d) => { const q = gl.createBuffer(); gl.bindBuffer(T, q); gl.bufferData(T, d, gl.STATIC_DRAW); }; b(gl.ARRAY_BUFFER, m.v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); b(gl.ARRAY_BUFFER, m.n); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 0, 0); b(gl.ARRAY_BUFFER, m.c); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 0, 0); const n = m.v.length / 3, ix = n < 65536 ? new Uint16Array(m.i) : m.i; b(gl.ELEMENT_ARRAY_BUFFER, ix); for (let i = 3; i < 9; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); mesh[k] = { a, n: ix.length, t: n < 65536 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, L: [[], [], []], off: 0, c: [0, 0, 0] }; names.push(k); };
  // things: layer 1 only for the eye, 0 both, 2 only inside
  let pool = [], pn = 0; const slot = () => pool[pn] ? pool[pn++] : (pool[pn++] = new Float32Array(FL));
  API.begin = () => { pn = 0; for (const k of names) { const L = mesh[k].L; L[0].length = L[1].length = L[2].length = 0; } };
  API.put = (k, m, col, pat = 0, gloss = .3, mu = 0, layer = 0, sx = 0, sy = 1) => { if (layer === 2 && !API.inner) return; const s = slot(); s.set(m); s[16] = col[0]; s[17] = col[1]; s[18] = col[2]; s[19] = pat; s[20] = gloss; s[21] = sx; s[22] = mu; s[23] = sy; mesh[k].L[layer === 1 ? 0 : layer === 0 ? 1 : 2].push(s); };
  API.tube = (a, b, c, d, col, pat = 0, gloss = .3, mu = 0, layer = 0, flat = 1, seed = 0) => { if (layer === 2 && !API.inner) return; const s = slot(); s.set(a, 0); s.set(b, 4); s.set(c, 8); s.set(d, 12); s[16] = col[0]; s[17] = col[1]; s[18] = col[2]; s[19] = pat; s[20] = gloss; s[21] = seed; s[22] = mu; s[23] = flat; mesh.tube.L[layer === 1 ? 0 : layer === 0 ? 1 : 2].push(s); };
  function upload() { let n = 0; for (const k of names) { const m = mesh[k]; m.off = n; m.c = m.L.map(l => l.length); n += m.c[0] + m.c[1] + m.c[2]; } if (n * FL > data.length) data = new Float32Array(Math.ceil(n * 1.3) * FL); let o = 0; for (const k of names) for (const L of mesh[k].L) for (const s of L) { data.set(s, o); o += FL; } gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); if (data.byteLength > cap) { cap = data.byteLength; gl.bufferData(gl.ARRAY_BUFFER, cap, gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, o); API.count = n; }
  function draw(pr, x, far = 1) { gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); for (const k of names) { const m = mesh[k], a = x ? m.c[0] : 0, n = x ? m.c[1] + m.c[2] : m.c[0] + m.c[1]; if (!n || !far && (k === 'plane' || k === 'wing' || k === 'wingL')) continue; gl.bindVertexArray(m.a); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); for (let i = 0; i < 6; i++) gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, FL * 4, (m.off + a) * FL * 4 + i * 16); gl.uniform1i(pr.u.tube, k === 'tube' ? 1 : 0); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.t, 0, n); } gl.bindVertexArray(empty); }
  // ---- sheets to draw on
  const tex = (f, w, h, fl = gl.LINEAR, min = fl) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, min === gl.LINEAR_MIPMAP_LINEAR ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, f, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const rb = (f, w, h, s) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); s ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, f, w, h) : gl.renderbufferStorage(gl.RENDERBUFFER, f, w, h); return r; };
  const fbo = (c, d, ms) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (c) ms ? gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c) : gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); if (d) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); return f; };
  const SZ = small ? 1024 : 1536, shT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, SZ, SZ); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  const shF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0); gl.drawBuffers([gl.NONE]);
  const bT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, bT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); API.board = cv => { gl.bindTexture(gl.TEXTURE_2D, bT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); };
  let W = 0, H = 0, B = null, xs = 1; const maxS = Math.min(small ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES)), xS = Math.min(small ? 2 : 4, Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || [0])));
  API.size = (w, h) => {
    if (B) { B.t.forEach(t => gl.deleteTexture(t)); B.r.forEach(t => gl.deleteRenderbuffer(t)); B.f.forEach(t => gl.deleteFramebuffer(t)); } W = w; H = h; const x4 = w * h > 1.5e6 ? 1 : small ? .72 : .86; xs = x4; const xw = Math.round(w * xs), xh = Math.round(h * xs), rw = w >> 1, rh = h >> 1;
    film.size(w, h); const ct = tex(gl.RGBA8, w, h), xc = rb(gl.RGBA16F, xw, xh, xS), xt = tex(gl.RGBA16F, xw, xh), rt = tex(gl.R11F_G11F_B10F, rw, rh, gl.LINEAR, gl.LINEAR_MIPMAP_LINEAR), rd = rb(gl.DEPTH_COMPONENT16, rw, rh);
    B = { ct, xt, rt, xw, xh, rw, rh, C: fbo(ct), X: fbo(xc, null, 1), XT: fbo(xt), R: fbo(rt, rd) }; B.t = [ct, xt, rt]; B.r = [xc, rd]; B.f = [B.C, B.X, B.XT, B.R];
  };
  const mul = (a, b) => { const r = new Float32Array(16); for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) r[c * 4 + i] += a[k * 4 + i] * b[c * 4 + k]; return r; }, sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  const view = (X, Y, Z, e) => new Float32Array([X[0], Y[0], Z[0], 0, X[1], Y[1], Z[1], 0, X[2], Y[2], Z[2], 0, -dot(X, e), -dot(Y, e), -dot(Z, e), 1]);
  const sX = nrm(cross([0, 1, 0], SUN)), sY = cross(SUN, sX), SM = mul(new Float32Array([1 / 8.2, 0, 0, 0, 0, 1 / 4.6, 0, 0, 0, 0, -1 / 13, 0, 0, 0, 0, 1]), view(sX, sY, SUN, [0, 1.2, -1.2]));
  const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  API.draw = (cam, o) => {      // cam: {eye, at, h: half height of the picture at distance 1}
    upload(); const e = cam.eye, Z = nrm(sub(e, cam.at)), X = nrm(cross([0, 1, 0], Z)), Y = cross(Z, X), as = W / H, n = 2, f = 160, hv = cam.h, PR = new Float32Array([1 / hv / as, 0, 0, 0, 0, 1 / hv, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]), VP = mul(PR, view(X, Y, Z, e)), MV = VP.slice(); for (let i = 4; i < 8; i++) MV[i] = -MV[i]; API.VP = VP;
    gl.bindVertexArray(empty); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.clearColor(0, 0, 0, 0);
    // the sun's own view
    if (o.real) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(pg.z.p); gl.uniformMatrix4fv(pg.z.u.VP, false, SM); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3); gl.disable(gl.CULL_FACE); draw(pg.z, 0, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.CULL_FACE);
      const scene = (mir, fb, w, h) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); let u = pg.s.u; gl.useProgram(pg.s.p); gl.disable(gl.DEPTH_TEST); gl.uniform3fv(u.eye, e); gl.uniform3fv(u.X, X); gl.uniform3fv(u.Y, Y); gl.uniform3f(u.Z, -Z[0], -Z[1], -Z[2]); gl.uniform2f(u.hs, hv * as, hv); gl.uniform1f(u.T, o.T); gl.uniform1f(u.mir, mir); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
        u = pg.m.u; gl.useProgram(pg.m.p); gl.frontFace(mir ? gl.CW : gl.CCW); const ey = mir ? [e[0], -e[1], e[2]] : e; bind(0, shT); bind(1, bT); bind(2, B.rt); const lit = (u, V) => { gl.uniformMatrix4fv(u.VP, false, V); gl.uniformMatrix4fv(u.SM, false, SM); gl.uniform1i(u.shad, 0); gl.uniform3fv(u.eye, e); gl.uniform4f(u.pane, o.px, o.py, o.glow, 0); gl.uniform1f(u.T, o.T); };
        lit(u, mir ? MV : VP); gl.uniform1i(u.board, 1); gl.uniform1f(u.mir, mir); if (mir) bind(2, null); gl.uniform3fv(u.eye, e); draw(pg.m, 0); gl.frontFace(gl.CCW);
        gl.useProgram(pg.f.p); u = pg.f.u; gl.disable(gl.CULL_FACE); lit(u, mir ? MV : VP); gl.uniform1i(u.refl, 2); gl.uniform2f(u.res, w, h); gl.uniform1f(u.ceil, 1); gl.uniform1f(u.Y, 5.5); gl.uniform1f(u.Z0, -7); gl.uniform1f(u.Z1, 6); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (!mir) { gl.uniform1f(u.ceil, 0); gl.uniform1f(u.Y, 0); gl.uniform1f(u.Z1, 8); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.enable(gl.CULL_FACE);
      };
      scene(1, B.R, B.rw, B.rh); bind(2, B.rt); gl.generateMipmap(gl.TEXTURE_2D); film.begin(); scene(0, film.target, W, H);
      film.end({ out: { f: B.C, w: W, h: H }, near: 2, far: 160, tan: hv, t: o.T, ao: { r: .34, k: 1.25, p: 1.25, far: 40, tint: [.05, .02, .03] }, bloom: .075, dof: { z: Math.hypot(e[0] - cam.at[0], e[2] - cam.at[2]) - .15, k: .030, near: .002, far: .0034 }, expo: .95, sat: 1.22, con: .62, vig: .40, grain: .014 });
    }
    gl.bindVertexArray(empty); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    if (o.on > .001) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.X); gl.viewport(0, 0, B.xw, B.xh); gl.enable(gl.SCISSOR_TEST); const s = xs, x0 = Math.max(0, Math.floor((o.pn[0] - o.pn[2]) * s) - 4), y0 = Math.max(0, Math.floor((o.pn[1] - o.pn[3]) * s) - 4), x1 = Math.min(B.xw, Math.ceil((o.pn[0] + o.pn[2]) * s) + 4), y1 = Math.min(B.xh, Math.ceil((o.pn[1] + o.pn[3]) * s) + 4); gl.scissor(x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pg.x.p); const v = pg.x.u; gl.uniformMatrix4fv(v.VP, false, VP); gl.uniform3fv(v.eye, e); gl.uniform1f(v.far, .10 + .90 * Math.min(1, o.f * 1.3)); gl.uniform3fv(v.MS, MU.flatMap(m => m.slice(0, 3))); gl.uniform3fv(v.MH, MU.flatMap(m => m.slice(3))); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); draw(pg.x, 1); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, B.X); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, B.XT); gl.blitFramebuffer(0, 0, B.xw, B.xh, 0, 0, B.xw, B.xh, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.SCISSOR_TEST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(pg.p.p); const v = pg.p.u; bind(0, B.ct); bind(1, B.xt); gl.uniform1i(v.sc, 0); gl.uniform1i(v.xr, 1); gl.uniform2f(v.res, W, H); gl.uniform4fv(v.pn, o.pn); gl.uniform1f(v.rad, o.rad); gl.uniform1f(v.unit, o.unit); gl.uniform1f(v.T, o.T); gl.uniform1f(v.xs, xs); gl.uniform1f(v.on, o.on); gl.uniform1f(v.full, o.full); gl.uniform1f(v.ping, o.ping || 0); gl.drawArrays(gl.TRIANGLES, 0, 3); bind(0, null); bind(1, null); gl.activeTexture(gl.TEXTURE0);
  };
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  API.load = async q => { const m = knead(q); for (const k in pg) { await done(pg[k]); await wait(0); } await m; API.ready = true; };
  const knead = q => new Promise((ok, no) => {      // three helpers knead the shapes, so the page never stands still
    const K = ['coatC headG skullH hairG beard hand vert plane skullB catH gearB wingL seat cello tube capP shoe', 'skullT trunk headM coatG jackM hairM jawT scarfC fedora egg wing femur jawH cyl bag gearA', 'coatL headL jackP skullC scarfL hoodG ball cube tache pelvis scap jawC jawB skullW key'].map(s => s.split(' ')); let left = 3; const wait = []; let busy = 0;
    const next = () => { const t = performance.now(); while (wait.length && performance.now() - t < 6) API.add(...wait.shift()); busy = wait.length ? setTimeout(next, 4) : 0; if (!busy && !left) ok(); };
    for (const keys of K) { const w = new Worker('shapes.js'); w.onerror = no; w.onmessage = e => { if (!e.data) left--; else wait.push(e.data); if (!busy) busy = setTimeout(next, 0); }; w.postMessage({ keys, q }); }
  });
  return API;
};
