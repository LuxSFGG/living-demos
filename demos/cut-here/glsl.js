/* glsl.js - the pictures' rules. Every fruit is a solid worked out by formula: a cut anywhere shows what is really there. */
(() => {
  'use strict';
  const COMMON = `precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2D;
uniform vec3 uE,uCx,uCy,uCz;uniform float uT;uniform sampler3D uN,uV3;uniform sampler2D uSh,uWd;uniform vec3 uL,uLx,uLy;
uniform vec4 uGp[8];uniform vec4 uGn[8];uniform vec3 uGc;uniform int uGk;uniform vec3 uFill;
#define sat(x) clamp(x,0.,1.)
#define PI 3.14159265
#define Z0 min(uGk,0)
const float NEAR=.15,FAR=500.;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 hash3(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float N(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(uN,(i+f+.5)/32.,0.).r;}
float fbm(vec3 p){return N(p)*.53+N(p*2.03+7.)*.27+N(p*4.1+3.)*.14+N(p*8.2)*.06;}
// little cells lying side by side: distance to the middle, distance to the wall, a number of its own, a cloud
vec4 V3(vec3 p){return textureLod(uV3,p*.125,0.);}
float gob(vec3 p){vec2 q=vec2(dot(p-vec3(0,1,0),uLx)-.35,dot(p-vec3(0,1,0),uLy)-.1);vec2 a=smoothstep(vec2(4.3,3.7),vec2(2.9,2.4),abs(q));return .10+.90*a.x*a.y;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
float depthOf(float z){return .5+.5*(FAR+NEAR-2.*FAR*NEAR/z)/(FAR-NEAR);}
const vec3 SUN=vec3(1.,.84,.62)*3.25;
// the room as a shiny thing sees it: one tall window with bars, a dark room, the warm table below
vec3 env(vec3 d,float r){float k=dot(d,uL);vec2 q=vec2(dot(d,uLx),dot(d,uLy))/max(k,.02);float e=.02+r*.9;vec2 b=vec2(.34,.5);
 float w=k>0.?ss(b.x+e,b.x-e,abs(q.x))*ss(b.y+e,b.y-e,abs(q.y)):0.;float bar=min(abs(q.x),min(abs(q.y-.17),abs(q.y+.17)));w*=mix(1.,ss(.012,.03+r*.2,bar),sat(1.-r*3.2));
 vec3 c=mix(vec3(.016,.014,.014),vec3(.060,.064,.076),sat(d.y*.6+.4+.3*d.x*-1.));c=mix(c,vec3(.085,.040,.018),ss(.05,-.35,d.y));return c+vec3(1.,.93,.82)*w*(11./(1.+r*r*22.));}
vec3 amb(vec3 n){float k=max(0.,dot(n,normalize(vec3(.75,.30,.55))));return (mix(vec3(.070,.034,.017),vec3(.082,.090,.112),n.y*.5+.5)*(.85-.35*n.x)+k*k*vec3(.050,.066,.100))*uFill;}
float shadow(vec3 p,vec2 fc,float bias){vec3 q=p-vec3(0,1,0);vec2 u=vec2(dot(q,uLx),dot(q,uLy))/7.*.5+.5;float z=dot(q,uL);float G=gob(p);if(abs(u.x-.5)>.49||abs(u.y-.5)>.49)return G;
 float a=ign(fc)*6.283,bl=0.,n=0.;for(int i=Z0;i<8;i++){float r=sqrt((float(i)+.5)/8.)*.032,t=a+float(i)*2.4;float s=(textureLod(uSh,u+r*vec2(cos(t),sin(t)),0.).r*2.-1.)*-10.;if(s>z+bias){bl+=s;n++;}}
 if(n<.5)return G;float w=clamp((bl/n-z)*.0125,.0011,.032),v=0.;for(int i=Z0;i<16;i++){float r=sqrt((float(i)+.5)/16.)*w,t=a+float(i)*2.4;v+=(textureLod(uSh,u+r*vec2(cos(t),sin(t)),0.).r*2.-1.)*-10.>z+bias?0.:1.;}return v/16.*G;}
// light that comes out of the open fruit
vec3 spill(vec3 p,vec3 n){float s=0.;for(int i=Z0;i<uGk;i++){vec3 d=uGp[i].xyz-p;float r=uGp[i].w,l2=dot(d,d);d/=sqrt(l2);s+=uGn[i].w*sat(dot(-d,uGn[i].xyz)+.06)*sat(dot(d,n)*.9+.1)*r*r/(l2+r*r*.55);}return uGc*s;}
`;
  const QUAD = `in vec2 a;uniform vec4 uBox;out vec2 v;void main(){v=mix(uBox.xy,uBox.zw,a);gl_Position=vec4(v,0.,1.);}`;

  // ---- table and wall ----
  const ROOM = COMMON + `in vec2 v;out vec4 o;
vec3 wall(vec3 rd){vec2 q=rd.xy/max(-rd.z,.2);float n=fbm(vec3(q*6.,1.))*.55+fbm(vec3(q*vec2(1.6,2.2),4.))*.45,m=fbm(vec3(q*26.,2.));float g=exp(-dot(q-vec2(.30,.10),q-vec2(.30,.10))*3.6);
 vec3 c=mix(vec3(.0045,.0055,.0075),vec3(.040,.037,.032),g)*(.45+1.1*n)*(.86+.28*m);
 // the window once more, long and slanting on the plaster
 vec2 w=vec2(q.x-.31+.30*(q.y+.02),(q.y+.045)*.86);vec2 e=smoothstep(vec2(.175,.150),vec2(.115,.095),abs(w));float b=e.x*e.y*(1.-.62*smoothstep(.030,.004,abs(w.x)))*(1.-.62*smoothstep(.026,.004,abs(abs(w.y)-.038)));return c+vec3(.235,.160,.088)*b*(.40+.95*n)*(.88+.24*m);}
void main(){vec3 rd=normalize(uCz+uCx*v.x+uCy*v.y);float t=rd.y<0.&&uE.y>0.?-uE.y/rd.y:1e5;vec3 p=uE+rd*t;vec3 c;
 if(p.z<-5.2||t>1e4){c=wall(rd);float y=rd.z<-.02?(uE+rd*((-5.2-uE.z)/rd.z)).y:2.;c*=.35+.65*ss(0.,1.8,y);gl_FragDepth=depthOf((-5.2-uE.z)/min(rd.z,-.02)*dot(rd,uCz));}
 else{ // old walnut boards, oiled, with the marks of other knives
  vec2 u=vec2(p.x/11.+.31,(p.z+.7)/6.2),dx=dFdx(u),dy=dFdy(u);vec4 T=textureGrad(uWd,u,dx,dy);float bw=1.55,f=fract((p.z+.7)/bw),gap=ss(.0,.016,min(f,1.-f)*bw);
  vec2 e=vec2(.7/2048.,.7/1024.);float hx=textureGrad(uWd,u+vec2(e.x,0),dx,dy).a-T.a,hz=textureGrad(uWd,u+vec2(0,e.y),dx,dy).a-T.a;vec3 alb=T.rgb*T.rgb;alb=mix(vec3(dot(alb,vec3(.3,.6,.1))),alb,.78)*vec3(.36,.335,.32);float fine=N(vec3(p.x*6.,p.z*150.,2.));alb*=.82+.36*fine;
  float ed=(f<.5?1.:-1.)*ss(.05,.0,min(f,1.-f)*bw);vec3 n=normalize(vec3(-hx*1.1+(N(vec3(p.x*1.7,p.z*2.2,1.))-.5)*.035,1.,-hz*1.6-ed*.35+(N(vec3(p.x*1.3,p.z*3.,5.))-.5)*.035));alb*=.10+.90*gap;
  float wet=0.,ca=0.;vec3 wn=vec3(0);{ // juice: drops round the open fruit
   for(int k=Z0;k<2;k++){float s=k==0?3.1:7.3;vec2 g=p.xz*s+float(k)*5.3,i=floor(g);vec3 h=hash3(i+float(k)*31.);vec2 c0=i+.5+(h.xy-.5)*.42,d=(g-c0)*vec2(1.,1.+.35*h.x);float r=.07+.17*h.z*h.z,l=length(d);if(l<r*1.6){vec2 w=(c0-float(k)*5.3)/s;float near=0.;for(int q=Z0;q<uGk;q++){vec2 z=w-uGp[q].xz-uGn[q].xz*.75;near=max(near,exp(-dot(z,z)*1.05));}if(h.x*.93+.02<near*.62){float x=l/r;wet=max(wet,ss(1.,.93,x));wn+=vec3(d.x,0.,d.y)/r*ss(1.,.95,x)*(.35+x*x*1.4);ca+=ss(1.,.4,length(d/r-uL.xz*-.55))*ss(1.,.9,x);}}}}
  n=normalize(n*(1.-wet)+wet*(vec3(0,1,0)+wn));
  float sh=shadow(p,gl_FragCoord.xy,.02),fall=1./(1.+.03*dot(p.xz-vec2(-.6,.5),p.xz-vec2(-.6,.5)));vec3 sp=spill(p,vec3(0,1,0));alb=mix(alb,alb*.62+uGc*.012,wet);
  c=alb*(SUN*sat(dot(n,uL))*sh*(1.+ca*1.7)*1.25+amb(n)*.95*fall+sp*1.5);float nv=sat(dot(-rd,n)),ro=mix(mix(.34,.17,T.a),.02,wet),F=.04+.80*pow(1.-nv,5.);vec3 r=reflect(rd,n);
  c+=env(r,ro)*F*(.25+.75*sh)*mix(gap,1.,wet);vec3 h=normalize(uL-rd);c+=SUN*sh*pow(sat(dot(n,h)),mix(36.,900.,wet))*mix(.10,2.2,wet)*(.4+T.a);c+=spill(p,normalize(r+n*.35))*F*2.6;
  vec3 wq=wall(rd);c=mix(wq*.35,c,ss(-5.2,-2.2,p.z)*.97+.03);gl_FragDepth=depthOf(t*dot(rd,uCz));}
 o=vec4(max(c,0.),1.);}`;

  // ---- one piece of fruit: outside, cut faces, and whatever lives in the hollow ----
  const PIECE = `in vec2 v;out vec4 o;uniform mat3 uM;uniform vec3 uO,uR,uC,uP;uniform vec4 uPl[7];uniform int uNp;uniform float uTh,uWarm;uniform vec2 uRes;
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
uniform float uNs;float body(vec3 p);float stem(vec3 p);float stm(vec3 p){return stem(p)+uNs;}
vec3 skin(vec3 p,inout vec3 n,out float rough,out float sss);
vec3 flesh(vec3 p,float h,out float wet,out vec3 glow);
vec4 world(vec3 ro,vec3 rd,vec3 fn,float t0,float t1,out float th);
float rind(vec3 p){return uTh*(1.+.12*(N(p*3.)-.5)+.05*(N(p*9.)-.5));}
vec3 nb(vec3 p){vec2 e=vec2(.004,-.004);return normalize(e.xyy*body(p+e.xyy)+e.yyx*body(p+e.yyx)+e.yxy*body(p+e.yxy)+e.xxx*body(p+e.xxx));}
// dew: small round drops sitting on the skin
void dew(vec3 p,inout vec3 n,inout vec3 a,inout float ro,float am){vec3 l=uL*uM;for(int k=Z0;k<2;k++){float s=k==0?5.2:12.5;vec3 i=floor(p*s+float(k)*7.),h=hash3(i.xy+i.z*23.+float(k)*9.);if(h.x>am)continue;vec3 c=(i+.5+(h-.5)*.3-float(k)*7.)/s;c-=nb(c)*body(c);vec3 f=c*s+float(k)*7.-i-.5;if(max(abs(f.x),max(abs(f.y),abs(f.z)))>.30)continue;float r=(.06+.14*h.z*h.z)/s*1.35;vec3 d=(p-c)/r;d-=n*dot(d,n);d.y*=d.y>0.?1.25:.86;float x=length(d);if(x<1.){float e=ss(1.,.86,x);a*=mix(1.,.62+.9*ss(-.1,.75,dot(d,-l)),e);a+=.035*e*ss(.75,1.,x);n=normalize(n+d*e*(.45+1.1*x*x*x));ro=mix(ro,.015,e);}else a*=1.-.30*ss(1.5,1.,x)*ss(-.3,.6,dot(d,-l));}}
vec3 toW(vec3 p){return uP+uM*(p-uC);}
// does the window's light come in through a cut?
float open(vec3 p){vec3 l=uL*uM;vec3 q=p/uR,d=l/uR;float A=dot(d,d),B=dot(q,d),C=dot(q,q)-1.,D=B*B-A*C;float te=D>0.?(-B+sqrt(D))/A:0.,tp=1e5;for(int i=Z0;i<uNp;i++){float k=dot(uPl[i].xyz,l);if(k>1e-4)tp=min(tp,(uPl[i].w-dot(uPl[i].xyz,p))/k);}
 if(tp>te+.02)return te<.03?1.:0.;return shadow(toW(p+l*max(tp,0.)),gl_FragCoord.xy,.05);}
`;
  const MAIN = `
void main(){vec3 rw=normalize(uCz+uCx*v.x+uCy*v.y),rd=rw*uM,ro=uO;float bb=length(uR)*0.+max(uR.x,max(uR.y,uR.z))*1.13;
 float B=dot(ro,rd),D=B*B-dot(ro,ro)+bb*bb;if(D<0.)discard;D=sqrt(D);float a=max(-B-D,.02),b=-B+D;int fi=-1;
 for(int i=Z0;i<uNp;i++){float k=dot(uPl[i].xyz,rd),q=uPl[i].w-dot(uPl[i].xyz,ro);if(abs(k)<1e-6){if(q<0.)discard;continue;}float t=q/k;if(k<0.){if(t>a){a=t;fi=i;}}else b=min(b,t);}
 if(a>=b)discard;float t=a;bool sk=false;vec3 p=ro+rd*t;float d=min(body(p),stm(p));
 if(d>0.||fi<0){for(int i=Z0;i<70;i++){p=ro+rd*t;d=min(body(p),stm(p));if(d<.0006*t*.3){sk=true;break;}t+=d*.92;if(t>b)break;}if(!sk)discard;}
 vec3 c;vec3 fn=fi>=0?uPl[fi].xyz:vec3(0);
 if(sk){vec3 n;float ro2,ss_;if(stm(p)<body(p)){vec2 e=vec2(.003,-.003);n=normalize(e.xyy*stm(p+e.xyy)+e.yyx*stm(p+e.yyx)+e.yxy*stm(p+e.yxy)+e.xxx*stm(p+e.xxx));vec3 W=uM*n;c=mix(vec3(.16,.10,.045),vec3(.30,.25,.11),N(p*vec3(30.,60.,30.)));c*=SUN*.5*sat(dot(W,uL))*shadow(toW(p)+W*.03,gl_FragCoord.xy,.05)+amb(W);}
  else{n=nb(p);vec3 g=n;vec3 alb=skin(p,n,ro2,ss_);vec3 W=uM*n,G=uM*g,w=toW(p);float sh=shadow(w+G*.035,gl_FragCoord.xy,.05),nl=dot(W,uL);
   float ao=.35+.65*ss(0.,.9,w.y+G.y*.45+.25);vec3 df=SUN*sh*mix(vec3(sat(nl)),sat((nl+vec3(.45,.3,.22))/1.4),ss_);
   c=alb*(df+amb(W)*ao+vec3(.12,.055,.025)*sat(-W.y)*ss(1.6,0.,w.y)*1.2+spill(w,W)*.8);vec3 r=reflect(rw,W);float F=.04+.96*pow(1.-sat(dot(-rw,W)),5.)*(1.-ro2*.9);
   c+=env(r,ro2)*F*mix(ao,1.,.3)*mix(.25,1.,sh);}
 }else{p=ro+rd*t;float h=-body(p),R=rind(p);bool fl=h<R;float th=t;
  if(!fl){vec4 q=world(ro,rd,fn,t,b,th);if(q.a<.5)discard;c=q.rgb;t=th;}
  else{float wet;vec3 gl;vec3 alb=flesh(p,h/R,wet,gl);vec3 q=p*22.;vec3 n=normalize(fn+(vec3(N(q),N(q+9.),N(q+19.))-.5)*.16*wet+(vec3(N(q*.23),N(q*.23+9.),N(q*.23+5.))-.5)*.12*wet);{float v0=V3(p*26.).r;vec3 b=vec3(V3(p*26.+vec3(.07,0,0)).r,V3(p*26.+vec3(0,.07,0)).r,V3(p*26.+vec3(0,0,.07)).r)-v0;b-=fn*dot(b,fn);n=normalize(n-b*1.5*wet);}vec3 W=uM*n,w=toW(p);
   float sh=shadow(w+uM*fn*.055,gl_FragCoord.xy,.05);c=alb*(SUN*.8*sh*(sat(dot(W,uL))*.8+.2)+amb(W)*1.1)+gl;vec3 r=reflect(rw,W);float F=.05+.9*pow(1.-sat(dot(-rw,W)),5.);c+=min(env(r,.10)*F,.34)*wet*(.3+.7*sh);c+=SUN*sh*wet*pow(sat(dot(W,normalize(uL-rw))),120.)*.40;}
 }
 o=vec4(max(c,0.),1.);gl_FragDepth=depthOf(t*dot(rw,uCz));}`;

  // the same hull, only its distance, for the shadow
  const SHADE = `in vec2 v;out vec4 o;void main(){vec3 ro=(uLx*v.x*7.+uLy*v.y*7.+uL*10.+vec3(0,1,0)-uP)*uM+uC,rd=-uL*uM;vec3 q=ro/uR,d=rd/uR;float A=dot(d,d),B=dot(q,d),C=dot(q,q)-1.,D=B*B-A*C;if(D<0.)discard;D=sqrt(D);float a=(-B-D)/A,b=(-B+D)/A;
 for(int i=0;i<uNp;i++){float k=dot(uPl[i].xyz,rd),t=(uPl[i].w-dot(uPl[i].xyz,ro))/k;if(k<0.)a=max(a,t);else b=min(b,t);}if(a>=b)discard;float z=10.-a;gl_FragDepth=(-z/10.)*.5+.5;o=vec4(1);}`;
  const SHADEH = `precision highp float;uniform mat3 uM;uniform vec3 uP,uC,uR,uL,uLx,uLy;uniform vec4 uPl[7];uniform int uNp;`;

  // ---- WATERMELON: a beach at the end of the afternoon. The red is the sky, the sea is on both sides of the knife ----
  const MELON = `
float body(vec3 p){return ell(p,uR);}
float stem(vec3 p){p-=vec3(-uR.x,0,0);if(dot(p,p)>.2)return length(p)-.35;float x=-p.x;p.y-=.35*x*x*3.;p.z-=.05*sin(x*9.);return max(length(p.yz)-.034-.012*ss(.1,0.,x)-.02*ss(.2,.26,x),max(x-.27,-x-.05))*.6;}
vec3 skin(vec3 p,inout vec3 n,out float rough,out float s){float f=atan(p.z,p.y),x=p.x/uR.x;float w=(N(vec3(x*3.,cos(f)*3.,sin(f)*3.))-.5)*.8+(N(vec3(x*8.,cos(f)*5.,sin(f)*5.)+4.)-.5)*.6;
 float jag=(N(vec3(x*24.,cos(f)*9.,sin(f)*9.))-.5)*1.5+(N(vec3(x*55.,cos(f)*17.,sin(f)*17.))-.5)*.9;float c=cos(f*11.+w*2.2+.4);float dark=ss(-.1,.5,c+jag*(.75-.3*abs(c))),core=ss(.35,1.,c+jag*.35);
 float net=fbm(vec3(x*30.,cos(f)*26.,sin(f)*26.));float vein=1.-ss(.0,.09,abs(net-.5));vec3 a=mix(vec3(.30,.40,.115),vec3(.17,.30,.075),net);a=mix(a,vec3(.075,.20,.045),vein*.6);a=mix(a,vec3(.018,.075,.020),dark*.95);a=mix(a,vec3(.007,.036,.012),core*.85);
 a=mix(a,vec3(.55,.52,.24),.6*ss(.35,.95,dot(normalize(p),vec3(.2,-.9,.25))+.25*(net-.5)));a*=1.-.35*ss(.86,1.,abs(x));a*=.9+.25*N(p*70.);
 vec3 q=p*9.;n=normalize(n+(vec3(N(q),N(q+9.),N(q+19.))-.5)*.05+(vec3(N(p*60.),N(p*60.+9.),N(p*60.+19.))-.5)*.03);rough=.07+.10*net;s=.25;dew(p,n,a,rough,.62);return a;}
const vec3 S=vec3(.90,.235,-.33);
vec3 sky(vec3 d){float y=d.y;float s=sat(dot(d,normalize(S)));vec3 c=mix(vec3(1.55,.56,.17),vec3(1.02,.17,.085),ss(-.02,.26,y));c=mix(c,vec3(.50,.036,.050),ss(.2,.62,y));c=mix(c,vec3(.17,.012,.045),ss(.6,1.,y));c=c*(.42+.72*s)+vec3(2.1,.85,.2)*pow(s,9.)*.6+vec3(3.4,2.2,.9)*pow(s,60.);
 float k=1./(max(y,0.)+.16);vec3 q=vec3(d.x*k*1.5+uT*.012,d.z*k*1.5,3.);float cl=ss(.47,.74,fbm(q*vec3(1.,1.7,1.)+.8*N(q*.8)))*ss(.02,.12,y)*(1.-.55*ss(.5,1.,y));vec3 cc=mix(vec3(.38,.040,.060),vec3(2.0,.62,.22),sat(pow(s,2.2)*1.1+.18*fbm(q*4.)));return mix(c,cc,cl*.72);}
vec3 flesh(vec3 p,float h,out float wet,out vec3 gl){float k=h+.10*(N(p*11.)-.5)*ss(.2,.5,h);vec3 c=mix(vec3(.05,.17,.035),vec3(.42,.58,.25),ss(.03,.12,k));c=mix(c,vec3(.80,.86,.62),ss(.12,.24,k));c=mix(c,vec3(.93,.45,.36),ss(.28,.42,k));c=mix(c,vec3(.80,.075,.06),ss(.4,.62,k));
 float g=fbm(p*vec3(26.));vec4 v1=V3(p*15.+.4*N(p*7.)),v2=V3(p*33.);float rd_=ss(.36,.6,k);c*=.80+.34*g;c=mix(c,c*mix(vec3(.62,.50,.50),vec3(1.32,1.75,1.75),v1.b),rd_*.55);c=mix(c,vec3(.98,.42,.34),rd_*(ss(.12,.0,v1.g)*.30+ss(.10,.0,v2.g)*.16));c*=1.-.16*rd_*v2.b;
 // seeds, true little solids lying in the red
 vec3 q=p*5.2;vec3 id=floor(q),f=fract(q)-.5;vec3 j=hash3(id.xy+id.z*17.);f-=(j-.5)*.5;vec3 ax=normalize(p*vec3(.2,1,1));float al=dot(f,ax);float sd=length(vec2(length(f-ax*al)*1.55,al*.9))-.17*step(.45,j.x)*ss(.5,.62,h)*ss(1.02,.93,h);if(sd<0.&&j.x>.45){c=mix(vec3(.02,.011,.008),vec3(.10,.05,.03),ss(-.05,0.,sd));}else c=mix(c,vec3(.9,.38,.3),ss(.05,0.,sd)*.5*step(.45,j.x)*ss(.5,.6,h));
 wet=ss(.25,.45,k);float in_=ss(.35,1.,h);gl=c*vec3(1.6,.5,.28)*in_*in_*(.55+.35*ss(-.6,.6,p.y));return c;}
float WL(){return -.10+.028*sin(uT*.42);}
float shore(vec2 q){return .62*q.x-.78*q.y+.13*(N(vec3(q*2.1,3.))-.5)+.19;}
float sandH(vec2 q){float s=shore(q);return -.085+(s<0.?.25*(1.-exp(s*2.6)):-.66*(1.-exp(-s*1.35)))+.02*(N(vec3(q*6.,1.))-.5)*ss(.1,-.2,s);}
float seaH(vec2 q,float s){float d=ss(-.25,.55,s),w=uT*1.25;float a=s*12.+w+2.6*N(vec3(q*1.6,uT*.05));float r=sin(a);r=r*.5+.5;r=r*r*r;return WL()+(.05*r-.012)*mix(.55,1.,d)*ss(1.4,.2,s)+.010*(N(vec3(q*9.+vec2(uT*.35,0.),uT*.5))-.5)+.014*sin(q.x*5.-uT*.9+q.y*3.)*d;}
float gM;vec3 gA;
void put(inout float d,float e,float m){if(e<d){d=e;gM=m;}}
float palm(vec3 p,float h,float sd,out float lf){float y=clamp(p.y,-.1,h);vec3 q=p;q.x-=.42*y*y/h;q.z+=.12*y*y/h;float tr=length(vec2(length(q.xz),q.y-y))-(.017-.012*y/h*.6+.003*sin(p.y*150.)*.4);q=p-vec3(.42*h,h,-.12*h);lf=1e3;if(dot(q,q)<.12){float an=atan(q.z,q.x)+sd,k=2.*PI/9.,i=floor(an/k+.5);an-=i*k;float R=length(q.xz);vec3 l=vec3(cos(an)*R,q.y,sin(an)*R);float H=hash(vec2(i,sd)),L=.23+.05*H,x=sat(l.x/L);float yy=(.42+.35*H)*l.x-(4.6+1.6*H)*l.x*l.x+.012*sin(uT*1.4+i)*x;float wd=.034*sqrt(x)*(1.-x*x)*(.55+.45*sin(l.x*330.))+.002;l.y+=abs(l.z)*.7;lf=max(max(abs(l.y-yy)-.004,abs(l.z)-wd),max(l.x-L,-l.x))*.55;}else lf=length(q)-.3;return tr*.8;}
float map(vec3 p){gM=1.;float d=(p.y-sandH(p.xz))*.8;
 if(p.y<.12&&d<.3){float s=shore(p.xz);if(s<.0){vec2 g=p.xz/.225,id=floor(g);vec3 h=hash3(id+7.);vec2 c=(id+.5+(h.xy-.5)*.45)*.225;float sc=shore(c);if(h.z>.16&&sc<-.07){vec3 q=p-vec3(c.x,sandH(c),c.y);q.xz-=q.y*vec2(.18,.1)*(h.x-.3);float R=length(q.xz),e=max(abs(q.y-.15+R*R*3.8)-.004,R-.086)*.6;put(d,e,2.);put(d,max(R-.003,abs(q.y-.065)-.075),3.);gA=vec3(h.x,h.y,atan(q.z,q.x));vec3 b=q-vec3(.065,.006,.04);put(d,max(max(abs(b.x)-.034,abs(b.z)-.062),abs(b.y)-.003),4.);if(h.y>.45){b=q-vec3(.065,.018,.04);b.z-=clamp(b.z,-.036,.014);put(d,min(length(b)-.0105,length(q-vec3(.065,.022,.068))-.0105),5.);}}
   else put(d,.05+max(0.,sc*0.),1.);d=min(d,max(d,.0));}}
 {vec3 a=p-vec3(-.38,0.,.28),b=p-vec3(-.70,0.,.05);float da=length(a.xz),db=length(b.xz);bool f=da<db;vec2 c=f?vec2(-.50,.30):vec2(-.72,.02);vec3 q=p-vec3(c.x,sandH(c)-.01,c.y);if(!f)q=q.zyx*vec3(-1,1,1);float lf,tr=palm(q,f?.54:.42,f?.3:1.7,lf);put(d,tr,6.);put(d,lf,7.);d=min(d,max(max(da,db)-.36,abs(da-db)*.4+.006));}
 {float a=uT*.21;vec3 b=vec3(.62*sin(a),0.,-.44-.16*cos(a*1.0));vec2 dr=normalize(vec2(.62*cos(a),.16*sin(a)));vec3 q=p-b;if(dot(q,q)<.14){q.y-=WL()+.012*sin(uT*1.3);q.xz=vec2(dot(q.xz,dr),dot(q.xz,vec2(-dr.y,dr.x)));float ro=.10*sin(uT*1.1);q.zy=vec2(q.z*cos(ro)-q.y*sin(ro),q.z*sin(ro)+q.y*cos(ro));float w=.034*(1.-pow(abs(q.x/.115),2.4))*ss(-.05,.03,q.y);put(d,max(max(abs(q.z)-w,abs(q.y-.012)-.026-.05*q.x*q.x*8.),abs(q.x)-.11)*.6,8.);
   put(d,max(length(q.xz-vec2(.012,0.))-.0035,abs(q.y-.17)-.15),6.);float y=q.y-.05,bl=.03*sin(sat(y/.26)*PI);float m=max(max(-(q.x+.004),(q.x+.105*(1.-y/.255))*-1.+0.),max(-y,y-.25));m=max(max(q.x-.004,-(q.x+.11*(1.-y/.255))),max(-y,y-.255));put(d,max(m,abs(q.z-bl*.6)-.0025)*.7,9.);m=max(max(.022-q.x,q.x-.022-.085*(1.-y/.2)),max(-y,y-.2));put(d,max(m,abs(q.z-bl*.8)-.0025)*.7,10.);}else d=min(d,sqrt(dot(q,q))-.28);}
 {vec3 q=p-vec3(-.02,.43,-.05);float R=length(q.xz);if(abs(q.y)<.16&&R<.62){float a=atan(q.z,q.x)-uT*.33,k=2.*PI/5.,i=floor(a/k+.5);a-=i*k;vec3 l=vec3(cos(a)*R-.42-.09*sin(i*4.),q.y-.07*sin(i*2.4+uT*.5),sin(a)*R);float f=sin(uT*5.2+i*1.9)*.5+.15,x=abs(l.x);l.y-=x*f*(1.-x*4.);put(d,max(max(abs(l.y)-.0035,x-.075),abs(l.z+x*.25)-.017*(1.-x*11.))*.6,11.);put(d,length(l*vec3(1.,1.,.33)+vec3(0,0,0))-.0085,11.);}else d=min(d,max(max(abs(q.y)-.13,R-.6),.03));}
 return d;}
vec3 lit(vec3 p,out float r){vec3 l=normalize(S);float m=gM;vec3 a=gA,n=vec3(0);r=1.;float t=.015;for(int i=Z0;i<22;i++){vec3 k=vec3((i+3)>>1&1,i>>1&1,i&1)*2.-1.;float d=map(i<4?p+k*.0016:p+n*.004+l*t);if(i<4){n+=k*d;if(i==3)n=normalize(n);}else{r=min(r,14.*d/t);if(r<.02||t>.75)break;t+=clamp(d,.012,.07);}}gM=m;gA=a;r=sat(r);return n;}
vec3 strata(vec3 p){float y=sandH(p.xz)-p.y;float w=y+.05*(N(p*4.)-.5)+.02*(N(p*13.)-.5);vec3 c=mix(vec3(.88,.62,.33),vec3(.66,.38,.18),ss(.0,.06,w));float b=fract(w*8.5),id=floor(w*8.5);vec3 k=mix(vec3(.56,.29,.125),vec3(.31,.135,.065),hash(vec2(id,3.)));k=mix(k,vec3(.74,.50,.28),step(.7,hash(vec2(id,9.))));k*=1.-.35*ss(.12,.0,abs(b-.97))-.16*V3(p*vec3(9.,30.,9.)).b;c=mix(c,k*(.8+.3*b),ss(.05,.1,w));vec3 q=p*17.;vec3 i=floor(q);vec3 h=hash3(i.xy+i.z*31.);float s=length(fract(q)-.5-(h-.5)*.4)-.12-.2*h.y;c=mix(c,mix(vec3(.42,.36,.33),vec3(.88,.80,.70),h.z)*(.7-1.3*s),step(.60,h.x)*ss(.02,-.02,s)*ss(.07,.12,w));vec4 vc=V3(p*46.);return c*(.74+.30*N(p*90.)+.24*vc.b)*(1.-.30*ss(.10,.0,vc.g))*mix(1.,.52,ss(.0,.75,w));}
vec4 world(vec3 ro,vec3 rd,vec3 fn,float t0,float t1,out float th){vec3 p=ro+rd*t0;vec3 add=vec3(0),mul=vec3(1);float s=shore(p.xz);float d=map(p);vec3 c;th=t0;vec3 l=normalize(S),lc=vec3(3.1,1.85,.92),sh=vec3(.62,.26,.22);vec3 rw=uM*rd;
 if(d<0.){vec3 W=uM*fn;float o=shadow(toW(p)+W*.03,gl_FragCoord.xy,.05);vec3 a=gM<1.5?strata(p):gM==7.?vec3(.16,.30,.05):gM==6.?vec3(.5,.33,.18):gM>10.?vec3(.03):vec3(.85,.75,.6);float top=sandH(p.xz)-p.y;c=a*(SUN*.50*o*(.3+.7*sat(dot(W,uL)))+amb(W)+vec3(.52,.27,.15)*(.35+1.2*exp(-max(top,0.)*9.)));float wt=WL()-p.y;if(s>-.02&&wt>0.)c*=.8;return vec4(c,1.);}
 bool wa=p.y<seaH(p.xz,s)&&s>-.12;float tw=t0;if(wa){vec3 W=uM*fn,r=reflect(rw,W);float F=.03+.7*pow(1.-sat(dot(-rw,W)),5.);add+=env(r,.05)*F*.35;add+=vec3(1.3,1.6,1.25)*exp(-abs(p.y-seaH(p.xz,s))*110.)*.7;}
 float t=t0;bool hit=false,wall_=false;for(int i=Z0;i<96;i++){p=ro+rd*t;float h=-body(p)-uTh*.97;d=map(p);s=shore(p.xz);
  if(!wa&&s>-.3){float H=seaH(p.xz,s),dw=p.y-H;if(dw<.0015&&H>sandH(p.xz)+.001){wa=true;tw=t;vec2 e=vec2(.006,0.);vec3 n=normalize(vec3(H-seaH(p.xz+e.xy,shore(p.xz+e.xy)),.006,H-seaH(p.xz+e.yx,shore(p.xz+e.yx))));vec3 q=vec3(p.xz*38.,uT*.9);n=normalize(n+vec3(N(q)-.5,0.,N(q+11.)-.5)*.34);vec3 r=reflect(rd,n);r.y=abs(r.y);float F=.03+.97*pow(1.-sat(dot(-rd,n)),5.);add+=mul*(sky(r)*F+vec3(9.,5.6,2.4)*pow(sat(dot(r,l)),220.));mul*=1.-F;
     float dep=H-sandH(p.xz),cr=sin(s*12.+uT*1.25+2.6*N(vec3(p.xz*1.6,uT*.05)));float fo=ss(.055,.0,dep+.03*(N(vec3(p.xz*26.,uT*.35))-.5))+ss(.55,.98,cr)*ss(.42,.12,s)*.9*ss(-.1,.02,s);fo*=ss(.32,.6,fbm(vec3(p.xz*34.,uT*.3))+fo*.28);fo=sat(fo);add+=mul*fo*vec3(1.6,1.22,1.0)*(.75+.5*sat(dot(n,l)));mul*=1.-fo;}
   else if(H>sandH(p.xz)-.02)d=min(d,max(dw*.55,.002));}
  if(h<.002){hit=true;wall_=true;break;}if(d<.0011){hit=true;break;}t+=min(d,h*.9+.003);if(t>t1)break;}
 if(!hit){if(t>t1){th=t1;if(!wa)return vec4(0);float f=exp(-(t1-tw)*3.);if(t1-tw>.02||true){c=mix(vec3(.03,.38,.40),vec3(.10,.5,.5),f);return vec4(add+mul*c,1.);}}}
 p=ro+rd*t;th=t;
 if(wall_){vec3 q=p;q.y-=-.10;c=sky(normalize(q*vec3(.85,1.,1.)));float g=fbm(p*vec3(16.));c*=.80+.4*g;c+=vec3(3.4,2.5,1.2)*ss(.115,.095,length(normalize(p-vec3(0.,-.10,0.))-l))*(wa?.3:1.6);c*=mix(.42,1.,ss(-.35,-.1,p.y));}
 else{float m=gM;vec3 ga=gA;float o;vec3 n=lit(p,o);if(m==7.)n=normalize(vec3(.2,1.,.1));vec3 a=vec3(1);float sp=0.;
  if(m==1.){float we=ss(.035,.0,p.y-WL()-.02)*ss(-.4,-.0,s);a=mix(vec3(.95,.70,.42),vec3(.80,.54,.30),N(p*7.))*(.86+.28*N(p*140.));a=mix(a,a*vec3(.50,.45,.45),we);sp=we*.4;vec3 q=p*34.;n=normalize(n+vec3(N(q)-.5,0.,N(q+5.)-.5)*.35*ss(.02,-.1,s));}
  else if(m==2.){float k=step(.5,fract(ga.z/(2.*PI)*4.));vec3 A=ga.x<.33?vec3(.9,.10,.07):ga.x<.62?vec3(.05,.40,.62):ga.x<.82?vec3(.98,.62,.06):vec3(.10,.50,.32);a=mix(A,vec3(.96,.92,.84),k);n=normalize(n+vec3(0,.35,0));}
  else if(m==3.)a=vec3(.9);else if(m==4.)a=mix(vec3(.95,.85,.7),ga.y<.5?vec3(.15,.5,.7):vec3(.95,.3,.25),step(.5,fract(p.z*60.)));else if(m==5.)a=vec3(.62,.30,.17);else if(m==6.)a=vec3(.30,.17,.09)*(.7+.5*sin(p.y*150.));else if(m==7.)a=mix(vec3(.03,.13,.03),vec3(.13,.27,.04),N(p*30.));else if(m==8.)a=p.y>WL()+.03?vec3(.95):vec3(.10,.22,.40);else if(m==9.)a=vec3(1.05,1.,.92);else if(m==10.)a=vec3(1.0,.22,.12);else a=vec3(.022,.012,.012);
  float nl=dot(n,l);nl=(m==9.||m==10.||m==7.)?abs(nl)*.7+.35:sat(nl);vec3 r=reflect(rd,n);c=a*(lc*nl*o+sh*(.75+.45*n.y)*1.35+vec3(.9,.45,.2)*.3*sat(n.x));c+=sky(r)*sp*.35;
  if(wa){float ca=N(vec3(p.xz*13.+uT*.25,uT*.3));c*=.75+1.1*ss(.09,.0,abs(ca-.5));}}
 if(wa){float L=t-tw;vec3 f=exp(-L*vec3(5.6,1.5,1.25));vec3 wc=mix(vec3(.015,.42,.42),vec3(.01,.22,.34),ss(.1,.8,L));c=c*f+wc*(1.-f)*(1.05+.35*ss(-.6,0.,p.y));}
 return vec4(add+mul*c,1.);}
`;
  const WOOD = `precision highp float;precision highp int;in vec2 v;out vec4 o;uniform int nO;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float f_(vec2 p){float a=.5,r=0.,w=0.;for(int i=0;i<nO;i++){r+=a*n(p);w+=a;p=p*2.03+3.7;a*=.52;}return r/w;}
void main(){vec2 u=v*.5+.5;float x=u.x*11.,b=u.y*4.,id=floor(b),z=(fract(b)-.5)*1.55;float a1=h1(vec2(id,3.)),a2=h1(vec2(id,7.)),a3=h1(vec2(id,11.));
 // a board out of a tree: rings round a heart that wanders under the saw
 float wx=x+a1*37.;float hz=(a2-.5)*1.3+.35*(n(vec2(wx*.23,id*9.))-.5),dp=.10+.62*n(vec2(wx*.17+5.,id*5.))+.10*a3;vec2 k=vec2((floor(wx/4.3)+.5+(h1(vec2(floor(wx/4.3),id))-.5)*.7)*4.3,(h1(vec2(floor(wx/4.3)+3.,id))-.5)*.9);vec2 kd=vec2((wx-k.x)*.75,z-k.y);float kn=step(.45,h1(vec2(floor(wx/4.3)+9.,id))),kr=length(kd);
 float r=length(vec2(z-hz,dp))+.055*(f_(vec2(wx*.8,z*2.4+id*7.))-.5)+.030*(f_(vec2(wx*3.,z*13.))-.5);r+=kn*.20*exp(-kr*kr*26.);float rg=r*11.5,q=fract(rg),wv=h1(vec2(floor(rg),id));float ring=smoothstep(0.,.72,q)*(1.-smoothstep(.86,1.,q));ring=mix(ring,.5,.25*wv);
 float fib=n(vec2(wx*3.,z*150.))*.6+n(vec2(wx*7.,z*330.))*.4,pore=smoothstep(.70,.86,n(vec2(wx*9.,z*230.+id*5.)))*(.35+.65*(1.-ring));float lo=f_(vec2(wx*.45,z*1.3+id*4.));
 vec3 c=mix(vec3(.400,.255,.165),vec3(.690,.470,.300),(1.-ring)*.55+lo*.45);c*=.80+.34*fib;c*=mix(vec3(.80,.78,.78),vec3(1.12,1.08,1.0),a3);c*=1.-.45*pore;
 float ks=smoothstep(.115,.045,kr*(1.+.3*n(kd*20.)))*kn;c=mix(c,vec3(.17,.095,.060)*(.7+.6*n(kd*60.)),ks);
 float ht=.62+.20*(1.-ring)-.28*pore+.10*fib-.2*ks;
 // knife marks and old stains
 for(int i=0;i<nO*5;i++){vec2 s=vec2(h1(vec2(float(i),1.)),h1(vec2(float(i),2.)))*vec2(11.,6.2);float a=1.25+(h1(vec2(float(i),4.))-.5)*1.1,L=.25+.65*h1(vec2(float(i),5.));vec2 d=vec2(x,u.y*6.2)-s,t=vec2(cos(a),sin(a));float al=dot(d,t),ac=abs(dot(d,vec2(-t.y,t.x))+al*al*.05),m=smoothstep(L,L*.6,abs(al))*smoothstep(.0085,.002,ac);c=mix(c,c*.55,m);ht-=.35*m;c+=.07*smoothstep(.016,.009,ac)*smoothstep(.006,.010,ac)*smoothstep(L,L*.6,abs(al));}
 float st=smoothstep(.62,.80,f_(vec2(x*.7+9.,u.y*5.)));c*=1.-.28*st;o=vec4(c,clamp(ht,0.,1.));}`;
  const FXAA = `precision highp float;uniform sampler2D uS;in vec2 v;out vec4 o;float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
void main(){vec2 u=v*.5+.5,e=1./vec2(textureSize(uS,0));vec3 m=texture(uS,u).rgb;float a=lu(texture(uS,u-e).rgb),b=lu(texture(uS,u+vec2(e.x,-e.y)).rgb),c=lu(texture(uS,u+vec2(-e.x,e.y)).rgb),d=lu(texture(uS,u+e).rgb),q=lu(m),mn=min(q,min(min(a,b),min(c,d))),mx=max(q,max(max(a,b),max(c,d)));vec3 k=m;
 if(mx-mn>max(.035,mx*.1)){vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float w=max((a+b+c+d)*.03,.008),i=1./(min(abs(r.x),abs(r.y))+w);r=clamp(r*i,-6.,6.)*e;vec3 A=.5*(texture(uS,u+r*(1./3.-.5)).rgb+texture(uS,u+r*(2./3.-.5)).rgb),B=A*.5+.25*(texture(uS,u-r*.5).rgb+texture(uS,u+r*.5).rgb);float z=lu(B);k=z<mn||z>mx?A:B;}o=vec4(k,1.);}`;
  window.Glsl = { COMMON, WOOD, FXAA, QUAD, ROOM, PIECE, MAIN, SHADE, SHADEH, MELON,
    KNIFE: `in vec2 v;out vec4 o;void main(){o=vec4(1);gl_FragDepth=depthOf(1.)+0.*uE.x*uT*texture(uN,uCx+uCy+uCz).r*texture(uSh,v).r*uL.x*uLx.x*uLy.x;}`
 };
})();
