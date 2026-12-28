/* sea.js - the graphics card's side: waves, the whirl, sky, sea bed, spray, light. Each program has one output on purpose (two make Windows compile it again in the middle of the show). */
(() => {
  'use strict';
  const { sin, cos, min, max, abs, exp, hypot, PI, sqrt, pow, floor, tan } = Math, TAU = PI * 2;
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++)for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++)s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
  const norm = v => { const l = hypot(...v); return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function look(e, t) { const z = norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x); return { x, y, z, m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]) }; }
  const SUN = norm([-.30, .215, -1]);

  const HEAD = `precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
#define TAU 6.2831853
const vec3 SUN=vec3(${SUN.map(v => v.toFixed(5))});const vec3 SUNC=vec3(5.2,2.55,1.02);
float sq(float x){return x*x;}
`;
  const SKY = `uniform sampler2D uSky;uniform sampler2D uN;
vec3 skyAt(vec3 d,float lod){return textureLod(uSky,vec2(atan(d.x,-d.z)/TAU+.5,sqrt(clamp(d.y,0.,1.))*.98+.01),lod).rgb;}
vec3 haze(vec3 d){return skyAt(normalize(vec3(d.x,.035,d.z)),3.2);}
vec3 fogged(vec3 c,vec3 d,float dist,float y){float k=1.-exp(-max(dist-250.,0.)*(.000045+.00012*exp(-max(y+165.,0.)/45.)));vec3 hz=haze(d);c=mix(c,hz*vec3(.62,.66,.78),k);return mix(c,hz,smoothstep(7000.,30000.,dist)*.9);}
`;
  const SKYF = `
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*textureLod(uN,p,0.).r;p=p*2.03+.17;a*=.5;}return s;}
vec3 dome(vec3 d,float fine){float y=max(d.y,0.),sd=max(dot(d,SUN),0.),side=.5+.5*dot(normalize(d.xz+1e-5),normalize(SUN.xz));
 vec3 zen=vec3(.030,.066,.18),mid=mix(vec3(.13,.16,.31),vec3(.38,.27,.33),side*side),hor=mix(vec3(.27,.22,.32),vec3(1.10,.38,.105),pow(side,2.6));
 vec3 c=mix(zen,mid,exp(-y*3.4));c=mix(c,hor,exp(-y*9.));c+=vec3(1.5,.55,.13)*(pow(sd,9.)*.22+pow(sd,60.)*.7)+vec3(2.2,1.2,.5)*pow(sd,700.)*2.;
 vec2 p=d.xz/(y+.13)*.060;float w=fb(p*.7+.3),n=fb(p*vec2(.8,1.5)+w*.22),dn=smoothstep(.44,.62,n+.10*(w-.5));
 vec2 sp=p+normalize(SUN.xz)*.018;float n2=fb(sp*vec2(.8,1.5)+w*.22),lit=clamp((n-n2)*7.+.42,0.,1.);
 vec3 cl=mix(mix(vec3(.085,.09,.165),vec3(.20,.12,.17),side),mix(vec3(.62,.34,.34),vec3(2.5,.95,.30),side*side),lit*exp(-y*1.2));cl+=vec3(2.4,1.0,.3)*pow(sd,24.)*(1.-dn)*.8;
 c=mix(c,cl,dn*smoothstep(.0,.07,y)*.92);c+=vec3(9.,5.4,2.6)*30.*smoothstep(.99985,.99993,dot(d,SUN))*fine*(1.-dn*.85);return c;}`;
  // the shape of the whole sea: level, whirl, the wall of water that comes back, the slam. main.js holds the same sum for ship and duck.
  const MACRO = `uniform vec4 uW,uF;uniform vec3 uS;uniform float uT;
float funnel(float r,float Dp){float a=mix(40.,140.,clamp(Dp/200.,0.,1.));return Dp/(1.+pow(r/a,3.));}
float front(vec2 p){float r=length(p),q=atan(p.y,p.x);return smoothstep(-70.,70.,r-uF.x+14.*sin(q*3.+1.)+8.*sin(q*7.+uT*.6))*uF.y;}
float macro(vec2 p){vec2 q=p-uW.xy;float r=length(q),r0=length(p),Dp=max(uW.w+214.,0.),f=front(p),h=mix(uW.w,0.,f);
 h+=uF.y*smoothstep(-90.,0.,uF.x)*20.*exp(-sq((r0-uF.x-66.)/42.));
 h-=uW.z*funnel(r,Dp)*(1.-f);
 float a=atan(q.y,q.x);h+=uW.z*(1.-f)*(2.6*sin(3.*a+7.5*log(r+24.)+uT*1.1)+1.3*sin(7.*a+13.*log(r+24.)+uT*1.9))*smoothstep(8.,70.,r)*exp(-r/210.)*min(1.,Dp/90.);
 h+=uS.y*(34.*exp(-sq((r0-uS.x*150.)/52.))/(1.+r0/420.)-15.*exp(-sq((r0-uS.x*150.+95.)/70.))/(1.+r0/300.))+uS.z*exp(-r0*r0/1100.);return h;}
float omega(float r){return uW.z*1.0/(1.+pow(r/92.,1.7));}
vec2 spin(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
`;
  const SHADOW = `uniform sampler2DShadow uSh;uniform mat4 uSM;
float shade(vec3 p){vec4 q=uSM*vec4(p,1.);vec3 s=q.xyz*.5+.5;if(max(abs(q.x),abs(q.y))>.99||s.z>1.)return 1.;float r=0.;for(int i=0;i<4;i++)r+=texture(uSh,vec3(s.xy+(vec2(i&1,i>>1)-.5)*1.3/1024.,s.z-.0012));return mix(r*.25,1.,smoothstep(.85,.99,max(abs(q.x),abs(q.y))));}
`;
  const FULL = `void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,1.,1.);}`;
  const SRC = {
    noise: [FULL, HEAD + `out vec4 o;
vec2 h2(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
float gn(vec2 p,float n){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
#define G(a) dot(h2(mod(i+a,n)+n*3.1)*2.-1.,f-a)
 return mix(mix(G(vec2(0,0)),G(vec2(1,0)),u.x),mix(G(vec2(0,1)),G(vec2(1,1)),u.x),u.y);}
float fbn(vec2 p,float n){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*gn(p*n,n);n*=2.;a*=.5;}return s;}
vec2 vor(vec2 p,float n){vec2 i=floor(p*n),f=fract(p*n);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),q=g+h2(mod(i+g,n)+n)-f;float d=length(q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
void main(){vec2 u=gl_FragCoord.xy/512.;vec2 w=u+vec2(fbn(u,4.),fbn(u+.37,4.))*.07;vec2 a=vor(w,9.),b=vor(w+.3,23.),c=vor(u,48.);
 float lace=max(1.-smoothstep(0.,.30,a.y-a.x),max((1.-smoothstep(0.,.34,b.y-b.x))*.8,(1.-smoothstep(0.,.5,c.y-c.x))*.52));
 lace*=clamp(.62+1.5*fbn(u+.71,5.),0.,1.);o=vec4(.5+fbn(u,8.)*.95,.5+fbn(u+.5,32.)*.95,lace,1.-a.x);}`],
    sky: [FULL, HEAD + SKY + SKYF + `out vec4 o;void main(){vec2 u=gl_FragCoord.xy/vec2(768.,256.);float a=(u.x-.5)*TAU,y=sq(clamp((u.y-.01)/.98,0.,1.)),r=sqrt(max(0.,1.-y*y));o=vec4(dome(vec3(sin(a)*r,y,-cos(a)*r),0.),1.);}`],
    wave: [FULL, HEAD + `uniform vec4 uK[56];uniform float uT;uniform vec3 uM;out vec4 o;                 // K: whole waves across the tile, height, phase. M: size, how many, which
void main(){vec2 u=gl_FragCoord.xy/uM.x;vec4 s=vec4(0.);float xx=0.,zz=0.,xz=0.;int n=int(uM.y);
 for(int i=0;i<n;i++){vec4 k=uK[i];float l=length(k.xy),w=sqrt(9.81*l*TAU/300.),a=TAU*dot(k.xy,u)-w*uT+k.w,c=cos(a)*k.z,q=sin(a)*k.z;vec2 d=k.xy/l;
  if(uM.z<.5)s+=vec4(-d.x*q,c,-d.y*q,0.);else{float K=l*TAU/300.;s.xy-=K*d*q;xx-=d.x*d.x*K*c;zz-=d.y*d.y*K*c;xz-=d.x*d.y*K*c;}}
 if(uM.z>.5){float J=(1.+1.15*xx)*(1.+1.15*zz)-1.32*xz*xz;s.xy/=max(vec2(.35),1.+1.15*vec2(xx,zz));s.z=J;s.w=dot(s.xy,s.xy);}o=s;}`],
    solid: [`layout(location=0)in vec3 p;layout(location=1)in vec4 n;layout(location=2)in vec4 c;uniform mat4 VP,M;out vec3 vP,vN;out vec4 vC;void main(){vec4 q=M*vec4(p,1.);vP=q.xyz;vN=mat3(M)*n.xyz;vC=c;gl_Position=VP*q;}`,
      HEAD + SKY + SHADOW + `in vec3 vP,vN;in vec4 vC;out vec4 o;uniform vec3 eye,uGaze;uniform float uLamp;uniform vec4 uW;
void main(){int m=int(vC.a*255.+.5);vec3 V=normalize(eye-vP),N=normalize(vN);float D=length(eye-vP);if(dot(N,V)<0.)N=-N;vec3 al=vC.rgb;float rough=.75,met=0.,f0=.04,wet=0.;
 vec4 n1=texture(uN,vP.xz*.013+vP.y*.021),n2=texture(uN,vec2(vP.x+vP.z,vP.y)*.055);
 if(m==0){float up=clamp(N.y,0.,1.),g=smoothstep(.40,.72,n1.r*.6+n2.g*.4+up*.16-.02);al*=.55+.9*n2.r;al=mix(al,vec3(.035,.055,.024)*(.5+1.2*n2.g),g*.72);rough=.42;wet=.55;al*=mix(.45,1.,smoothstep(-160.,-118.,vP.y+n1.g*10.));}
 else if(m==1){rough=.34;f0=.05;al*=.8+.4*n2.r;}else if(m==2){rough=.07;met=1.;}else if(m==4){rough=.40;wet=.6;al*=.75+.5*n1.g;if(al.r>.3)al*=.72+.28*smoothstep(-.6,.2,sin(vP.y*3.4+vP.x*.25));N=normalize(N+(n2.rgg-.5)*.10);}else if(m==5){rough=.26;f0=.045;al*=.86+.28*n2.r;}
 if(m==6){float g=dot(N,uGaze);al=mix(vec3(.62,.58,.50),vec3(.45,.20,.03),smoothstep(.62,.67,g));al=mix(al,vec3(.004),smoothstep(.82,.86,g));if(N.y>.52)al=vec3(.09,.115,.15);rough=.10;}
 if(m==3){vec3 e=al*al*uLamp*(3.4+2.*n2.g);o=vec4(fogged(e+vec3(.02,.025,.03),-V,D,vP.y),1.);return;}
 float sh=shade(vP+N*1.2),nl=max(dot(N,SUN),0.);vec3 am=mix(vec3(.13,.10,.085),vec3(.19,.24,.38),N.y*.5+.5)+vec3(.50,.23,.09)*pow(max(dot(N,normalize(vec3(SUN.x,.15,SUN.z))),0.),2.)*.55;
 vec3 c=al*(1.-met)*(am+SUNC*nl*sh);vec3 R=reflect(-V,N);float F=f0+(1.-f0)*pow(1.-max(dot(N,V),0.),5.)*(1.-rough*.7);vec3 en=skyAt(vec3(R.x,abs(R.y),R.z),rough*6.);en=mix(en,vec3(.022,.020,.022),smoothstep(.10,-.12,R.y)*.93);
 vec3 Hh=normalize(V+SUN);float a2=pow(rough,4.)+1e-4,nh=max(dot(N,Hh),0.),d=a2/(3.14*sq(nh*nh*(a2-1.)+1.));vec3 fc=mix(vec3(F),al,met);c+=en*fc*mix(1.,.55,rough)+SUNC*fc*min(d,60.)*nl*sh*.25;
 float rim=pow(1.-max(dot(N,V),0.),3.)*max(dot(-V,normalize(SUN)),0.);c+=vec3(1.3,.6,.22)*rim*.35*sh;
 float dk=mix(.05,1.,exp(-max(uW.w-vP.y-25.,0.)/38.));c*=dk;o=vec4(mix(c,fogged(c,-V,D,vP.y),dk),1.);}`],
    bed: [`layout(location=0)in vec3 p;layout(location=1)in vec4 n;uniform mat4 VP;out vec3 vP,vN;void main(){vP=p;vN=n.xyz;gl_Position=VP*vec4(p,1.);}`,
      HEAD + SKY + SHADOW + `in vec3 vP,vN;out vec4 o;uniform vec3 eye;uniform float uLamp;uniform vec2 uTown;uniform vec4 uW;
float hh(vec2 p){float a=texture(uN,p*.0061).r;return a*9.+abs(texture(uN,p*.017+.3).r-.5)*-8.+texture(uN,p*.052).r*1.5;}
void main(){vec3 V=normalize(eye-vP);float D=length(eye-vP);vec2 p=vP.xz;vec3 N=normalize(vN);float e=2.2+D*.006,h=hh(p);vec2 g=vec2(hh(p+vec2(e,0.))-h,hh(p+vec2(0.,e))-h)/e;
 vec4 n1=texture(uN,p*.0035),n2=texture(uN,p*.022);float flatn=smoothstep(.90,.995,N.y),pud=smoothstep(.565,.50,n1.r*.72+n2.r*.28+(1.-smoothstep(.93,.985,N.y))*.4)*smoothstep(2600.,500.,D);
 float ph=dot(p,vec2(.55,.83))*.62+n2.r*9.+n1.g*8.;g+=vec2(.55,.83)*cos(ph)*.20*flatn*smoothstep(700.,150.,D)*(1.-pud);
 vec3 Nd=normalize(N-vec3(g.x,0.,g.y)*(1.-pud)*.62);
 vec3 al=mix(vec3(.045,.038,.036),vec3(.125,.108,.092),smoothstep(.3,.7,n1.g*.5+n2.g*.5));al=mix(al,vec3(.060,.062,.066)*(.5+n2.r),smoothstep(.95,.80,N.y));al=mix(al,vec3(.022,.040,.016)*(.6+n2.g),smoothstep(.52,.74,n2.r*.5+n1.a*.45+.05)*(1.-pud)*.75);al*=mix(1.,.45,pud);
 float sh=shade(vP+N*2.),nl=max(dot(Nd,SUN),0.);vec3 am=mix(vec3(.08,.07,.075),vec3(.17,.23,.40),Nd.y*.5+.5);vec3 c=al*(am+SUNC*nl*sh);
 float rough=mix(.36,.03,pud);vec3 R=reflect(-V,Nd);R.y=abs(R.y);float F=.03+.97*pow(1.-max(dot(Nd,V),0.),5.)*(1.-rough*.8);c+=skyAt(R,rough*7.)*F*mix(.46,1.,pud);
 vec3 Hh=normalize(V+SUN);float a2=pow(rough+.05,4.)+2e-4,nh=max(dot(Nd,Hh),0.),d=a2/(3.14*sq(nh*nh*(a2-1.)+1.));c+=SUNC*F*min(d,5.)*nl*sh*.6;
 float dk=mix(.02,1.,exp(-max(uW.w-vP.y-25.,0.)/38.));c*=dk;c+=al*vec3(3.,1.35,.4)*uLamp*exp(-length(p-uTown)/70.)*1.3;o=vec4(mix(c,fogged(c,-V,D,vP.y),dk),1.);}`],
    shadow: [`layout(location=0)in vec3 p;uniform mat4 VP,M;void main(){gl_Position=VP*M*vec4(p,1.);}`, HEAD + `out vec4 o;void main(){o=vec4(1.);}`],
    dome: [`uniform mat3 IV;out vec3 d;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;d=IV*vec3(p,1.);gl_Position=vec4(p,1.,1.);}`, HEAD + SKY + SKYF + `in vec3 d;out vec4 o;void main(){vec3 v=normalize(d);o=vec4(mix(dome(v,1.),haze(v),smoothstep(.055,-.01,v.y)*.8),1.);}`],
    water: [HEAD + MACRO + `layout(location=0)in vec2 a;uniform mat4 VP;uniform sampler2D uD;uniform vec4 uP;uniform float uRough;uniform vec3 eye;out vec3 vP;out vec2 vA;
vec3 dis(vec2 p){return textureLod(uD,p/300.,0.).xyz;}
void main(){vec2 q=a-uW.xy;float r=length(q),w=omega(r);vec2 p=spin(q,-w*uP.x)+uW.xy,p2=spin(q,-w*uP.y)+uW.xy+vec2(71.,133.);vec3 d=dis(p)*uP.z+dis(p2)*uP.w;float D=length(a-eye.xz),k=uRough*smoothstep(9000.,1500.,D)*mix(1.,.55,uW.z*exp(-r/150.));
 vA=a;vP=vec3(a.x+d.x*k*1.15,macro(a)+d.y*k,a.y+d.z*k*1.15);gl_Position=VP*vec4(vP,1.);}`,
      HEAD + SKY + MACRO + SHADOW + `in vec3 vP;in vec2 vA;out vec4 o;uniform vec3 eye;uniform vec4 uP;uniform float uRough;uniform sampler2D uSl,uA,uZ;uniform vec2 uR;uniform vec4 uShip;
vec4 sl(vec2 p,float w,float ph){p=spin(p,-w*ph);vec4 a=texture(uSl,p/300.),b=texture(uSl,spin(p,.9)/61.+.31);vec2 s=a.xy+spin(b.xy,-.9)*.62;float v=max(a.w-dot(a.xy,a.xy),0.)+max(b.w-dot(b.xy,b.xy),0.)*.38;s=spin(s,w*ph);return vec4(s,v,min(a.z,b.z*.6+.4));}
float lace(vec2 p,float w,float ph){p=spin(p,-w*ph);return texture(uN,p/132.).b*.62+texture(uN,p/47.+.4).b*.5;}
void main(){vec2 p=vA,q=p-uW.xy;float r=length(q),w=omega(r),Dp=max(uW.w+214.,0.);vec3 V=eye-vP;float D=length(V);V/=D;
 vec4 s1=sl(q,w,uP.x),s2=sl(q+vec2(71.,133.),w,uP.y),S=s1*uP.z+s2*uP.w;S.xy/=sqrt(uP.z*uP.z+uP.w*uP.w)*.5+.5;S.xy*=uRough;S.z*=uRough*uRough;
 float e=max(1.2,D*.0025),h=macro(p);vec2 g=vec2(macro(p+vec2(e,0.))-h,macro(p+vec2(0.,e))-h)/e;float steep=length(g),fr=front(p);
 vec2 sp=g+S.xy;vec3 N=normalize(vec3(-sp.x,1.,-sp.y)),G=normalize(vec3(-g.x,1.,-g.y));float NV=dot(N,V);if(NV<.02){N=normalize(N+V*(.03-NV));NV=max(dot(N,V),.02);}
 float var=S.z+.0025+.012*(1.-exp(-D/2500.));
 // what lies below
 vec2 uv=gl_FragCoord.xy/uR;float z0=2.*4.*40000./(40004.-(2.*texture(uZ,uv).r-1.)*39996.),zw=2.*4.*40000./(40004.-(2.*gl_FragCoord.z-1.)*39996.);
 vec2 off=(N.xz-G.xz)*vec2(1.,-1.)*.10*clamp((z0-zw)/60.,0.,1.);float z1=2.*4.*40000./(40004.-(2.*texture(uZ,uv+off).r-1.)*39996.);if(z1<zw){off=vec2(0.);z1=z0;}float th=(z1-zw)*D/zw;vec3 bed=texture(uA,uv+off).rgb;
 float lev=mix(uW.w,0.,fr),dep=max(lev-vP.y,0.);
 // light: how much sky and sun reach this place inside the funnel
 float a=mix(40.,140.,clamp(Dp/200.,0.,1.))*1.15;vec2 sd=normalize(SUN.xz);float b=dot(q,sd),disc=b*b-(r*r-a*a),toRim=r<a?-b+sqrt(max(disc,0.)):0.;float sunv=r<a*1.02?smoothstep(-.10,.10,SUN.y/length(SUN.xz)-dep/max(toRim,6.)):1.;
 float sh=mix(1.,shade(vP+vec3(0.,1.5,0.)),.18)*mix(1.,sunv,uW.z);float open=mix(1.,exp(-dep/62.),uW.z);
 vec3 T=exp(-th*vec3(.075,.026,.021));vec3 deep=vec3(.003,.030,.042)*(.12+.88*open)+vec3(.010,.062,.062)*max(dot(G,SUN)+.25,0.)*sh;
 float wa=atan(p.y,p.x)*max(uF.x,60.);float ws=texture(uN,vec2(wa/150.,vP.y/520.+uT*.10)).r*.6+texture(uN,vec2(wa/47.,vP.y/300.+uT*.17)).g*.5;
 // light through the thin tops of the water, seen against the sun
 float back=pow(max(dot(-V,normalize(vec3(SUN.x,.05,SUN.z))),0.),3.);float crest=clamp((vP.y-h)*.16+.25,0.,1.)*clamp(steep*0.+length(S.xy)*1.6,0.,1.);
 deep+=vec3(.02,.34,.27)*back*crest*.8*sh;float wall=clamp(-dot(g,sd),0.,2.);deep+=vec3(.03,.50,.40)*back*uW.z*exp(-dep/42.)*smoothstep(.10,.7,wall)*1.25;
 deep+=(vec3(.012,.27,.235)*back*(.35+1.3*ws)+vec3(.004,.055,.070))*uF.y*smoothstep(-20.,150.,uF.x)*smoothstep(.25,1.3,steep)*smoothstep(-200.,10.,vP.y);
 vec3 c=mix(deep,bed,T*step(0.,th)*(1.-uW.z*smoothstep(95.,170.,Dp)*step(r,a*2.))*(1.-fr*uF.y*smoothstep(.2,.8,steep)));
 // sky in the water; inside the funnel the ray may meet the other wall instead
 vec3 R=reflect(-V,N);float Fr=.02+.98*pow(1.-NV,5.)/(1.+22.*var);float up=R.y/max(length(R.xz),1e-3);float vis=mix(1.,smoothstep(-.12,.16,up-dep/max(a+r,20.)*1.25),uW.z*step(r,a*1.6));if(uF.y>0.)vis*=mix(1.,smoothstep(-.5,.1,R.y),smoothstep(.2,.7,steep));
 vec3 Rr=normalize(vec3(R.x,abs(R.y)+sqrt(var)*.32,R.z));vec3 sky=skyAt(Rr,clamp(1.2+var*26.,0.,5.));c=mix(c,mix(deep*.9,sky,vis),Fr);
 vec3 Hv=normalize(V+SUN);vec2 hs=-Hv.xz/max(Hv.y,.05)-sp;float s2v=2.*(var+.0012),Ds=exp(-dot(hs,hs)/s2v)/(3.1416*s2v*pow(Hv.y,4.));c+=SUNC*min(Ds,90.)*(.02+.98*pow(1.-max(dot(V,Hv),0.),5.))/(4.*max(NV,.12))*sh*.30;
 // foam: crests, the turning arms, the edge of the land, the wall
 float an=atan(q.y,q.x),lr=log(r+14.);float wd=length(p)-uF.x;float lc=lace(q,w,uP.x)*uP.z+lace(q+37.,w,uP.y)*uP.w;
 vec2 su=vec2(an/TAU*3.+lr*.55+uT*.055,lr*2.3+an/TAU*2.+uT*.10);float st=textureGrad(uN,su,dFdx(q)*.004,dFdy(q)*.004).b,sm=textureGrad(uN,su*vec2(1.,2.)+.37,dFdx(q)*.006,dFdy(q)*.006).r;
 float arm=.5+.5*sin(3.*an+7.5*lr+uT*1.1-.6);float am=uW.z*(1.-fr)*min(1.,Dp/60.)*(smoothstep(330.,95.,r)*.38+exp(-sq((r-a*.86)/(a*.42)))*.46)*(.28+1.05*arm);
 float foam=smoothstep(1.-am,1.55-am,lc*.55+st*.62+sm*.32);foam=max(foam,uW.z*(1.-fr)*exp(-r/max(12.,a*.24))*(.35+.65*sm)*.6);
 foam=max(foam,smoothstep(.40,-.15,S.w)*smoothstep(.25,.75,lc)*.8*min(uRough,1.3));foam=max(foam,smoothstep(9.,0.,th)*smoothstep(.15,.55,lc+.25)*step(0.,th)*.85);
 float fm=uF.y*smoothstep(-90.,-10.,uF.x)*(.92*exp(-sq((wd-74.)/27.))+(.30+1.5*smoothstep(.50,.72,ws))*.50*smoothstep(-80.,-30.,wd)*smoothstep(75.,20.,wd)+.55*exp(-sq((wd+66.)/16.))+.34*smoothstep(0.,60.,length(p)-uF.x)*smoothstep(900.,60.,length(p)-uF.x));foam=max(foam,smoothstep(1.-fm,1.5-fm,lc*.8+sm*.45));
 float r0=length(p),sl0=uS.y*(exp(-sq((r0-uS.x*150.)/60.))+.5*smoothstep(uS.x*150.+20.,uS.x*150.-60.,r0)*exp(-uS.x*.45));foam=max(foam,smoothstep(1.-sl0*.85,1.5-sl0*.85,lc*.85+sm*.4));
 // the ship's wake, a short white tail
 {vec2 k=p-uShip.xy;vec2 d=vec2(cos(uShip.z),-sin(uShip.z));float x=-dot(k,d),y=abs(dot(k,vec2(-d.y,d.x))+x*x*.0011*uShip.w);float wk=smoothstep(-44.,-30.,x)*exp(-max(x,0.)/75.)*exp(-sq(y/(7.+max(x,0.)*.10)))*uShip.w;foam=max(foam,wk*smoothstep(.1,.6,lc+.2)*.9);}
 float fl=.55+.45*max(dot(N,SUN),0.);vec3 fc=vec3(.80,.80,.80)*(mix(vec3(.030,.050,.085),vec3(.24,.29,.43),open)+(SUNC*(.045+.30*max(dot(N,SUN),0.))*sh+vec3(.55,.26,.10)*back*.35)*(.12+.88*open))*fl*(.62+.62*lc);c=mix(c,fc,clamp(foam,0.,1.)*.92);
 o=vec4(mix(c,fogged(c,-V,D,max(vP.y,lev-20.)),open*open),1.);}`],
    puff: [HEAD + `uniform mat4 VP;uniform vec3 eye,uX,uY;uniform vec4 uO,uQ,uB;uniform float uT;out vec2 vU;out vec3 vP;out float vA;out float vH;
float h(float n){return fract(sin(n*127.1+uQ.w*3.7)*43758.5453);}
void main(){float i=float(gl_InstanceID),a=h(i),b=h(i+71.3),c=h(i+31.7),d=h(i+113.9);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec3 P=uO.xyz;vec2 z=vec2(1.);vec3 X=uX,Y=uY;vA=1.;int k=int(uQ.x);float n=uQ.y;
 if(k==0){float l=fract(uT*.045*(.7+.6*b)+a),r=uO.w*(.25+.75*sqrt(c));float g=d*TAU+uT*.33;P+=vec3(cos(g)*r,mix(-70.,75.,l),sin(g)*r);z=vec2(mix(30.,95.,l));vA=sin(l*3.1416)*uQ.z;}
 else if(k==1){float l=fract(uT*.42*(.8+.4*b)+a),g=d*TAU,t=l*3.6;P+=vec3(cos(g)*uO.w,-4.9*t*t*1.6,sin(g)*uO.w);z=vec2(.9+.8*c,4.+15.*l);vA=uQ.z*(1.-l*.6)*step(c,.25+uQ.z);}
 else if(k==2){float late=fract(c*7.3+a*3.1)*.75,t=max(0.,uQ.z-late),g=d*TAU;vec3 v=vec3(cos(g)*uB.x*sqrt(c),uB.y*(.30+.70*a*(1.-c*.5)),sin(g)*uB.x*sqrt(c));P+=vec3(cos(g),0.,sin(g))*uO.w*c+v*t+vec3(0.,-uB.w*t*t,0.);float vy=v.y-2.*uB.w*t,s=uB.z*(.13+t*.30)*(.30+b*b);vec2 e=vec2(dot(vec3(v.x,vy,v.z),uX),dot(vec3(v.x,vy,v.z),uY));float m=length(e);e=m>1.?e/m:vec2(0.,1.);X=uX*e.y-uY*e.x;Y=uX*e.x+uY*e.y;z=vec2(s,s*(1.+1.5*smoothstep(8.,90.,m)));vA=smoothstep(0.,.10,t)*exp(-t*.55)*.62*(1.-late*.4)*smoothstep(uO.y-14.,uO.y+6.,P.y);}
 else if(k==3){float g=(i+a*.8)/n*TAU,l=fract(uT*.9+b);float r=uO.w+14.*sin(g*3.+1.)*-1.+40.+30.*c;P=vec3(cos(g)*r,uO.y+6.+l*46.,sin(g)*r);z=vec2(20.+36.*l);vA=sin(l*3.1416)*uQ.z;}
 else{float l=fract(uT*.10+a);P+=vec3(uB.x*l*70.+(b-.5)*14.*l,34.*sqrt(l)+3.,uB.y*l*70.+(c-.5)*14.*l);z=vec2(2.5+17.*l);vA=(1.-l)*smoothstep(0.,.08,l)*uQ.z;}
 vU=q;vH=a*7.+c;vP=P+X*q.x*z.x+(k==1?vec3(0.,1.,0.):Y)*q.y*z.y;gl_Position=VP*vec4(vP,1.);if(vA<.004)gl_Position=vec4(9.,9.,9.,1.);}`,
      HEAD + SKY + `in vec2 vU;in vec3 vP;in float vA,vH;out vec4 o;uniform vec3 eye;uniform vec4 uQ;uniform float uT;void main(){float r=length(vU);if(r>1.)discard;vec3 V=normalize(vP-eye);float s=max(dot(V,SUN),0.),a;int k=int(uQ.x);
 if(k==1)a=(1.-vU.x*vU.x)*(1.-vU.y*vU.y);else{float n=texture(uN,vU*.16+vH+vec2(0.,uT*.006)).r*.6+texture(uN,vU*.42+vH*1.7).g*.4;a=smoothstep(1.,.15,r)*(k==2?smoothstep(.44,.72,n+.16*(1.-r)):smoothstep(.30,.68,n+.22*(1.-r)));}
 vec3 c=k==4?vec3(.055,.05,.06)+vec3(.9,.38,.12)*pow(s,5.)*.5:vec3(.20,.25,.36)+vec3(1.5,.74,.32)*(.07+.80*pow(s,6.))*(.55+.45*vU.y);a*=vA;o=vec4(c*a,a);}`],
    down: [FULL, HEAD + `uniform sampler2D uA;uniform vec4 uR;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*uR.zw;vec2 e=uR.xy;vec3 c=texture(uA,u+e).rgb+texture(uA,u-e).rgb+texture(uA,u+vec2(e.x,-e.y)).rgb+texture(uA,u+vec2(-e.x,e.y)).rgb;c=min(c*.25,vec3(24.));o=vec4(c,1.);}`],
    last: [FULL, HEAD + `uniform sampler2D uA,uB,uC;uniform vec2 uR;uniform float uT;out vec4 o;
vec3 tone(vec3 c){c*=.86;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 g(vec2 u){return tone(texture(uA,u).rgb);}float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){vec2 u=gl_FragCoord.xy/uR,e=1./uR;vec3 m=g(u);float a=lu(g(u+vec2(-e.x,-e.y))),b=lu(g(u+vec2(e.x,-e.y))),c=lu(g(u+vec2(-e.x,e.y))),d=lu(g(u+e)),l=lu(m),lo=min(l,min(min(a,b),min(c,d))),hi=max(l,max(max(a,b),max(c,d)));
 vec3 H=texture(uA,u).rgb;if(hi-lo>.05){vec2 k=vec2(-((a+b)-(c+d)),(a+c)-(b+d));k=clamp(k/(min(abs(k.x),abs(k.y))+max((a+b+c+d)*.03,.008)),-6.,6.)*e;vec3 A=.5*(texture(uA,u+k*(1./3.-.5)).rgb+texture(uA,u+k*(2./3.-.5)).rgb),B=A*.5+.25*(texture(uA,u-k*.5).rgb+texture(uA,u+k*.5).rgb);float lb=lu(tone(B));H=lb<lo||lb>hi?A:B;}
 vec3 bl=texture(uB,u).rgb*.55+texture(uC,u).rgb*.45;H=mix(H,bl,.085);vec2 v=u-.5;H*=1.-dot(v,v)*.42;vec3 q=tone(H);q=mix(q,q*q*(3.-2.*q),.22);q+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uT)*43758.5453)-.5)/200.;o=vec4(q,1.);}`]
  };

  window.Sea = function Sea(gl, opt) {
    const f32 = gl.getExtension('EXT_color_buffer_float'), f16 = f32 || gl.getExtension('EXT_color_buffer_half_float'); if (!f16) throw new Error('no float pictures'); const ani = gl.getExtension('EXT_texture_filter_anisotropic');
    const G = {}, P = {}; for (const k in SRC) P[k] = Live.program(gl, SRC[k][0].startsWith('precision') ? SRC[k][0] : 'precision highp float;precision highp int;' + SRC[k][0], SRC[k][1]);
    const HDR = f32 ? [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT] : [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], none = gl.createVertexArray();
    function tex(w, h, [i, f, t], o = {}) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, o.mips ? floor(Math.log2(max(w, h))) + 1 : 1, i, w, h); const W = o.wrap || gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.wrapS || W); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, W); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, o.near ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.near ? gl.NEAREST : o.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (o.ani && ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, 8); return x; }
    function target(t, z) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (z) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0); return f; }
    let cur; const use = k => { cur = P[k]; gl.useProgram(cur.p); return cur.u; }, bind = (n, u, t) => { if (!u) return; gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); }, tri = () => { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); }, f4 = (u, v) => u && gl.uniform4f(u, ...v), f3 = (u, v) => u && gl.uniform3f(u, ...v);
    const R16 = [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT];
    // things made once
    const N = tex(512, 512, [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], { mips: 1, wrap: gl.REPEAT, ani: 1 }), Sky = tex(768, 256, HDR, { mips: 1, wrapS: gl.REPEAT });
    { let f = target(N); gl.viewport(0, 0, 512, 512); use('noise'); tri(); gl.bindTexture(gl.TEXTURE_2D, N); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteFramebuffer(f); f = target(Sky); gl.viewport(0, 0, 768, 256); const u = use('sky'); bind(0, u.uN, N); bind(1, u.uSky, null); tri(); gl.bindTexture(gl.TEXTURE_2D, Sky); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteFramebuffer(f); }
    const SL = opt.small ? 128 : 256, Dis = tex(64, 64, R16, { wrap: gl.REPEAT }), Slo = tex(SL, SL, R16, { mips: 1, wrap: gl.REPEAT, ani: 1 }), fD = target(Dis), fS = target(Slo);
    const K = new Float32Array(224); { let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, L = []; while (L.length < 56) { const i = L.length, k = i < 22 ? 2 + r() * r() * 11 : 8 + pow(r(), 1.5) * (opt.small ? 26 : 44), a = 1.25 + (r() + r() + r() - 1.5) * (i < 22 ? .9 : 1.7), x = Math.round(k * cos(a)), y = Math.round(k * sin(a)), l = hypot(x, y); if (l < 1.5) continue; L.push([x, y, (i < 22 ? 1.9 : 1.75) / pow(l, 1.28), r() * TAU, l]); } L.sort((a, b) => a[4] - b[4]); L.forEach((w, i) => K.set(w.slice(0, 4), i * 4)); }
    const SZ = 1024, Sh = tex(SZ, SZ, [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); const fSh = target(null, Sh); gl.drawBuffers([gl.NONE]);
    const sv = look(SUN.map(v => v * 900), [0, -60, 0]), SM = mul(new Float32Array([1 / 560, 0, 0, 0, 0, 1 / 250, 0, 0, 0, 0, -1 / 900, 0, 0, 0, -1, 1]), sv.m);
    function mesh(m, kind) { const v = gl.createVertexArray(), b = gl.createBuffer(), i = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); if (kind === 'sea') gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); else { const s = kind === 'bed' ? 16 : 20; gl.vertexAttribPointer(0, 3, gl.FLOAT, false, s, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, s, 12); if (s === 20) { gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, s, 16); } } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW); gl.bindVertexArray(null); return { v, n: m.index.length, t: m.index instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT }; }
    const put = m => { gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES, m.n, m.t, 0); };
    let w = 0, h = 0, T = []; const drop = [];
    function resize(W, H) {
      if (W === w && H === h) return; w = W; h = H; drop.splice(0).forEach(f => f()); T = {}; const t = (a, b, f, o) => { const x = tex(a, b, f, o); drop.push(() => gl.deleteTexture(x)); return x; }, fb = (a, z) => { const x = target(a, z); drop.push(() => gl.deleteFramebuffer(x)); return x; };
      T.a = t(w, h, HDR); T.z = t(w, h, [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT], { near: 1 }); T.fa = fb(T.a, T.z); T.b = t(w, h, HDR); T.fb = fb(T.b); const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); drop.push(() => gl.deleteRenderbuffer(r));
      T.m = []; for (let i = 0, a = w, b = h; i < 5; i++) { a = max(2, a >> 1); b = max(2, b >> 1); const x = t(a, b, HDR); T.m.push({ x, f: fb(x), w: a, h: b }); }
    }
    const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); let VP = I, cam = null;
    function view(e, to, fov, W, H) { cam = look(e, to); cam.e = e; const f = 1 / tan(fov / 2), a = W / H, n = 4, z = 40000; cam.f = f; cam.a = a; VP = mul(new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]), cam.m); }
    const ray = (x, y) => norm([0, 1, 2].map(i => cam.x[i] * x * cam.a / cam.f + cam.y[i] * y / cam.f - cam.z[i])), toScreen = p => { const c = [0, 1, 2, 3].map(i => VP[i] * p[0] + VP[4 + i] * p[1] + VP[8 + i] * p[2] + VP[12 + i]); return [c[0] / c[3], c[1] / c[3], c[3]]; };
    // x: everything main.js decides. solids: [mesh, matrix]
    function draw(x) {
      const phase = [0, .5].map(o => { const v = x.t / 7 + o; return (v - floor(v)) * 7; }), k1 = 1 - abs(phase[0] / 7 * 2 - 1), pw = [phase[0] - 3.5, phase[1] - 3.5, k1, 1 - k1];
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      { const u = use('wave'); gl.uniform4fv(u.uK, K); gl.uniform1f(u.uT, x.t); gl.bindFramebuffer(gl.FRAMEBUFFER, fD); gl.viewport(0, 0, 64, 64); f3(u.uM, [64, 22, 0]); tri(); gl.bindFramebuffer(gl.FRAMEBUFFER, fS); gl.viewport(0, 0, SL, SL); f3(u.uM, [SL, opt.small ? 44 : 56, 1]); tri(); gl.bindTexture(gl.TEXTURE_2D, Slo); gl.generateMipmap(gl.TEXTURE_2D); }
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
      { const u = use('shadow'); gl.bindFramebuffer(gl.FRAMEBUFFER, fSh); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4); gl.uniformMatrix4fv(u.VP, false, SM); if (x.deep) { gl.uniformMatrix4fv(u.M, false, I); put(x.bed); } for (const [m, M] of x.solids) { gl.uniformMatrix4fv(u.M, false, M || I); put(m); } gl.disable(gl.POLYGON_OFFSET_FILL); }
      const common = u => { gl.uniformMatrix4fv(u.VP, false, VP); f3(u.eye, cam.e); bind(0, u.uN, N); bind(1, u.uSky, Sky); bind(2, u.uSh, Sh); if (u.uSM) gl.uniformMatrix4fv(u.uSM, false, SM); if (u.uT) gl.uniform1f(u.uT, x.t); f4(u.uW, x.W); f4(u.uF, x.F); f3(u.uS, x.S); };
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.fa); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT);
      { const u = use('solid'); common(u); f3(u.uGaze, x.gaze); gl.uniform1f(u.uLamp, x.lamp); for (const [m, M] of x.solids) { gl.uniformMatrix4fv(u.M, false, M || I); put(m); } }
      { const u = use('bed'); common(u); gl.uniform1f(u.uLamp, x.lamp); gl.uniform2f(u.uTown, Things.TOWN[0], Things.TOWN[1]); put(x.bed); }
      { const u = use('dome'); common(u); const r = cam, X = r.a / r.f, Y = 1 / r.f; gl.uniformMatrix3fv(u.IV, false, new Float32Array([r.x[0] * X, r.x[1] * X, r.x[2] * X, r.y[0] * Y, r.y[1] * Y, r.y[2] * Y, -r.z[0], -r.z[1], -r.z[2]])); tri(); }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.fa); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.fb); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb);
      { const u = use('water'); common(u); bind(3, u.uD, Dis); bind(4, u.uSl, Slo); bind(5, u.uA, T.a); bind(6, u.uZ, T.z); f4(u.uP, pw); gl.uniform1f(u.uRough, x.rough); gl.uniform2f(u.uR, w, h); f4(u.uShip, x.ship); put(x.sea); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      { const u = use('puff'); common(u); f3(u.uX, cam.x); f3(u.uY, cam.y); gl.bindVertexArray(none); for (const p of x.puffs) { f4(u.uO, p.o); f4(u.uQ, [p.k, p.n, p.a, p.seed || 0]); f4(u.uB, p.b || [0, 0, 0, 0]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, p.n); } }
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true);
      { const u = use('down'); let s = T.b, sw = w, sh = h; for (const m of T.m) { gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, m.w, m.h); bind(0, u.uA, s); f4(u.uR, [1 / sw, 1 / sh, 1 / m.w, 1 / m.h]); tri(); s = m.x; sw = m.w; sh = m.h; } }
      { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); const u = use('last'); bind(0, u.uA, T.b); bind(1, u.uB, T.m[2].x); bind(2, u.uC, T.m[4].x); gl.uniform2f(u.uR, w, h); gl.uniform1f(u.uT, x.t % 1); tri(); }
    }
    return { mesh, draw, resize, view, ray, toScreen, SUN, get cam() { return cam; } };
  };
})();
