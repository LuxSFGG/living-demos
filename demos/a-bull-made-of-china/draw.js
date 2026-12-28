/* draw.js - everything on the graphics card: the bull (whole, in pieces, mended), the china on the shelves, the shop, the light. */
(() => {
  'use strict';
  const ROOM = window.ROOM = { x: 4.4, z0: -6.6, z1: 5.6, h: 4.0, row: .64, y0: .42, deep: .44, cs: 12.2 / 16, cb: 8.8 / 12 };
  const F = v => { const s = String(v); return /[.e]/.test(s) ? s : s + '.'; };
  const HEAD = `precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
#define RX ${F(ROOM.x)}
#define Z0 (${F(ROOM.z0)})
#define Z1 ${F(ROOM.z1)}
#define RH ${F(ROOM.h)}
#define ROW ${F(ROOM.row)}
#define Y0 ${F(ROOM.y0)}
#define DEEP ${F(ROOM.deep)}
#define CS ${F(ROOM.cs)}
#define CB ${F(ROOM.cb)}
`;
  const LIGHT = `
uniform vec3 uEye;uniform float uDim;
const vec3 L=normalize(vec3(-.50,.78,.62)),SUN=vec3(3.0,2.86,2.62);
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float box(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
// what the shop looks like from p in direction d, as a glaze would mirror it. s = how blurred
vec3 env(vec3 p,vec3 d,float s){
  vec3 b=vec3(RX,0.,0.);d+=vec3(1e-5);float tx=((d.x>0.?RX:-RX)-p.x)/d.x,ty=((d.y>0.?RH:0.)-p.y)/d.y,tz=((d.z>0.?Z1:Z0)-p.z)/d.z,t=min(tx,min(ty,tz));vec3 q=p+d*t;
  if(ty<=t+1e-5){ if(d.y>0.){float e=.05+s,w=box(q.x,-2.5,-.25,e)*box(q.z,-4.2,3.6,e)+.45*box(q.x,.9,2.6,e)*box(q.z,-4.2,3.6,e);float bars=1.-.55*(1.-smoothstep(.03,.06+s,abs(fract(q.z/1.3)-.5)*1.3));bars=mix(bars,.8,smoothstep(.1,.4,s));return vec3(.05,.022,.015)+w*bars*vec3(5.4,5.3,5.1);}
    return vec3(.030,.014,.010)*(1.+2.*smoothstep(-4.,5.,q.z)); }
  if(tz<=t+1e-5&&d.z>0.){ float e=.03+s,w=box(q.x,-3.6,3.6,e)*box(q.y,.55,3.5,e),bx=abs(fract(q.x/1.2)-.5)*1.2,by=abs(fract((q.y-.55)/.983)-.5)*.983;w*=mix(smoothstep(.56,.53-s*.4,bx)*smoothstep(.46,.43-s*.4,by),.8,smoothstep(.1,.4,s));return vec3(.06,.02,.014)+w*mix(vec3(2.2,2.4,2.7),vec3(4.2,4.7,5.4),smoothstep(.4,3.3,q.y)); }
  float a=tx<tz?q.z-Z0:q.x+RX,c=tx<tz?CS:CB;vec2 g=vec2(a/c,(q.y-Y0)/ROW),f=fract(g)-.5;float in_=step(0.,g.y)*step(g.y,5.),day=.35+.9*smoothstep(-6.,5.,q.z);
  float o=smoothstep(.34+s,.20,length(f*vec2(1.,1.1)+vec2(0.,.08))),sh=smoothstep(.47,.44-s,abs(f.x))*smoothstep(.47,.44-s,abs(f.y));
  float far_=smoothstep(.12,.40,s);o*=1.-.7*far_;sh=mix(sh,.8,far_);
  vec3 k=mix(vec3(.10,.012,.009),mix(vec3(.05,.007,.006),vec3(.24,.075,.035),smoothstep(-.4,.5,f.y)),sh);k+=in_*sh*o*vec3(.62,.70,.86)*(.5+.5*h2(floor(g)));return k*day*1.15;
}
vec3 tone(vec3 c){c*=uDim;c=max(c,0.);c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
float glow(vec3 c){return clamp((dot(c*uDim,vec3(.3,.5,.2))-1.7)*.22,0.,1.);}
`;
  const VS = `
layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in uvec4 aB;layout(location=3)in vec4 aW;layout(location=4)in uint aS;layout(location=5)in uvec2 aK;layout(location=6)in vec2 aU;layout(location=7)in float aE;
uniform mat4 uVP;uniform float uMir,uIn;uniform sampler2D uT;
out vec3 vP,vN,vB;out vec2 vU;out float vE,vA;flat out vec4 vI;flat out int vK;flat out float vM;
vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float hs(float n){return fract(sin(n*12.9898)*43758.5453);}
#ifdef ITEM
layout(location=8)in vec4 iP;layout(location=9)in vec4 iQ;uniform float uBreak;uniform vec4 uOne;
void main(){
  vec4 c0=texelFetch(uT,ivec2(int(aS),int(iQ.z)),0);float k=iQ.y+float(aS)*.137,sc=iQ.x,cr=cos(iP.w),sr=sin(iP.w);mat3 M=mat3(cr,0.,-sr,0.,1.,0.,sr,0.,cr);
  vec3 ctr=iP.xyz+M*(c0.xyz*sc),p=M*((aP-c0.xyz)*sc),n=M*aN.xyz;float t=iQ.w<900.?uBreak-iQ.w:uOne.x;float hot=0.;
  if(iQ.w>=900.&&uOne.w>0.){                                                             // the last cup: leans, slides, falls whole, breaks on the floor
    vec3 f=M*vec3(0.,0.,1.);float g=uOne.y;vec3 bas=iP.xyz;vec3 whole=ctr+p-bas;float a=uOne.z;vec3 ax=normalize(cross(vec3(0.,1.,0.),f));float ca=cos(a),sa=sin(a);whole=whole*ca+cross(ax,whole)*sa+ax*dot(ax,whole)*(1.-ca);n=n*ca+cross(ax,n)*sa+ax*dot(ax,n)*(1.-ca);
    vec3 at=bas+f*uOne.w;at.y=max(.05,at.y-g);if(t<=0.){ctr=at;p=whole;}else{ctr=vec3(at.x,.05,at.z)+M*((c0.xyz-vec3(0.,.05,0.))*sc);} }
  if(t>0.){
    vec3 out_=M*vec3(c0.x,0.,c0.z),f=M*vec3(0.,0.,1.);float big=iQ.w<900.?1.:.55;
    vec3 v=(normalize(out_+vec3(1e-4))*(.35+.9*hs(k))+f*(.7+1.9*hs(k+3.1))*big+vec3(0.,.5+1.9*hs(k+7.7),0.)+(vec3(hs(k+1.),hs(k+2.),hs(k+4.))-.5)*.8)*big;
    float y=ctr.y-.02,g=9.8,t1=(v.y+sqrt(max(0.,v.y*v.y+2.*g*y)))/g,s=t;vec3 ax=normalize(vec3(hs(k+5.),hs(k+6.),hs(k+8.))-.5+1e-3);float w=(4.+11.*hs(k+9.))*(hs(k+11.)>.5?1.:-1.),an;
    if(t<t1){ctr+=v*t-vec3(0.,.5*g*t*t,0.);an=w*t;}else{float vy=1.0+1.6*hs(k+12.),t2=2.*vy/g,u=t-t1;ctr.xz+=v.xz*t1+v.xz*.42*(1.-exp(-3.2*u))/3.2*2.;ctr.y=.02+(u<t2?vy*u-.5*g*u*u:0.);an=w*t1+w*.8*min(u,t2);}
    ctr.xz=clamp(ctr.xz,vec2(-RX+.02,Z0+.02),vec2(RX-.02,Z1-.02));vec4 q=vec4(ax*sin(an*.5),cos(an*.5));p=rot(q,p);n=rot(q,n);
    float rest=smoothstep(t1,t1+.5,t);if(rest>0.){p.y*=mix(1.,.45,rest);ctr.y+=c0.w*.25*rest;} }
  vec3 w=ctr+p;vB=aP;vI=vec4(iQ.y,iQ.z,hs(k),t);vK=int(aK.y);
#else
uniform vec4 uB[72];uniform float uFly;
void main(){
  vec4 h=vec4(aP,1.),m0=vec4(0.),m1=m0,m2=m0;for(int i=0;i<4;i++){int b=int(aB[i])*3;m0+=uB[b]*aW[i];m1+=uB[b+1]*aW[i];m2+=uB[b+2]*aW[i];}
  vec3 w=vec3(dot(m0,h),dot(m1,h),dot(m2,h)),n=normalize(vec3(dot(m0.xyz,aN.xyz),dot(m1.xyz,aN.xyz),dot(m2.xyz,aN.xyz)));float in_=uIn+(aK.y==3u?1.:0.);w-=n*.0125*in_;
  float set=1.,heat=0.;if(uFly>.5){vec4 a=texelFetch(uT,ivec2(int(aS),0),0),q=texelFetch(uT,ivec2(int(aS),1),0),c=texelFetch(uT,ivec2(int(aS),2),0);w=a.xyz+rot(q,w-c.xyz);n=rot(q,n);set=a.w;heat=c.w;}
  vB=aP;vI=vec4(hs(float(aS)+3.),set,heat,hs(float(aS)*1.7+9.));vK=int(aK.y)+int(uIn+.5);
#endif
  vN=n;vA=aN.w;vU=(aU-.25)*2.;vE=aE;vM=float(aK.x);if(uMir>.5)w.y=-w.y;vP=w;gl_Position=uVP*vec4(w,1.);
}`;
  const FS = `
in vec3 vP,vN,vB;in vec2 vU;in float vE,vA;flat in vec4 vI;flat in int vK;flat in float vM;out vec4 o;
uniform sampler2D uInk;uniform sampler2DShadow uSh;uniform mat4 uSM;uniform vec4 uG;uniform float uFl,uMir,uTime;   // uG: gold in the seams before, after, pieces of gold before, after
float fret(vec2 p){ivec2 i=ivec2(floor(fract(p)*8.));const int R[8]=int[8](255,129,189,165,173,161,191,128);return float((R[i.y&7]>>(7-i.x))&1);}
void main(){
#ifdef DEPTH
  o=vec4(1.);
#else
  vec3 V=normalize(uEye-vP);vec3 P=vP;if(uMir>.5)P.y=-P.y;vec3 N=normalize(vN),W=normalize(cross(dFdx(vP),dFdy(vP)));if(uMir>.5){V=normalize(uEye-vP);V.y=-V.y;W.y=-W.y;}if(dot(W,V)<0.)W=-W;
  bool wall=vK>=2,inside=vK==1;if(wall)N=W;else if(inside)N=-N;
#ifdef ITEM
  if(dot(N,W)<0.){N=-N;inside=true;}
#endif
  float ink=0.;if(vM<250.&&!inside&&!wall&&vU.x>0.&&vU.x<1.&&vU.y>0.&&vU.y<1.){vec2 t=(vec2(mod(vM,4.),floor(vM/4.))+vU)/4.;ink=textureGrad(uInk,t,dFdx(vU)/4.,dFdy(vU)/4.).r;}
  vec3 base=vec3(.90,.905,.885),cob=vec3(.012,.045,.30);float gold=0.,ao=vA,heat=0.;bool whole=false;vec3 bump=vec3(0.);
#ifdef ITEM
  float ty=vI.y,sd=vI.x,H=ty<.5?.47:ty<1.5?.455:ty<2.5?.165:ty<3.5?.44:ty<4.5?.115:.45,f=vB.y/H;if(ty>4.5){float r=length(vB.xy-vec2(0.,.225))/.222;ink=max(ink,box(r,.93,.965,.006)*.95);ink=max(ink,box(r,.66,.68,.006)*.9);float a=atan(vB.x,vB.y-.225);float sc=abs(sin(a*7.));ink=max(ink,box(r,.70,.71+.19*sc,.012)*(.35+.6*step(.70+.19*sc-.03,r)));f=.5;}
  else{ink=max(ink,max(box(f,.03,.055,.004),max(box(f,.07,.08,.004),max(box(f,.90,.915,.005),box(f,.935,.985,.006)))));float a=atan(vB.x,vB.z)*2.546;if(f>.09&&f<.17)ink=max(ink,.9*box(f,.09,.10+.06*abs(sin(a*2.)),.005));}
  float kind=h1(sd*3.7);if(kind>.80){base=vec3(.012,.04,.24);cob=vec3(.88,.89,.86);}else if(kind>.70){base=vec3(.30,.47,.36);cob=vec3(.12,.27,.19);}else if(kind>.62){base=vec3(.42,.02,.012);cob=vec3(.80,.52,.14);}
  if(wall){ink=0.;base=vec3(.82,.80,.75);}if(inside){ink=0.;if(ty>4.5)base*=.9;}
#else
  vec3 B=vB;float ax=abs(B.x);bool horn=B.y>1.395&&ax>.135&&B.z>1.08;
  if(!wall&&!inside){
    if(horn){ink=0.;float s=ax<.44?ax:ax+(B.y-1.52)*1.6;ink=max(box(s,.165,.185,.003),max(box(s,.20,.206,.002),smoothstep(.50,.74,s)*.95));ink=max(ink,.75*box(s,.21,.44,.004)*smoothstep(.55,.75,sin(s*95.)));}
    else if(B.y<.30&&B.z>-1.0){ink=B.y<.112?.93:0.;ink=max(ink,box(B.y,.118,.124,.002));bool fr=B.z>0.;vec2 c=vec2(.22,fr?.556:-.735);float a=atan(ax-c.x,B.z-c.y)/6.2831853;float v=(B.y-.215)/.055;if(v>0.&&v<1.)ink=max(ink,fret(vec2(a*8.,v))*.9);ink=max(ink,max(box(B.y,.203,.209,.0015),box(B.y,.276,.282,.0015)));}
    float cz=(B.z-.93-.18*(B.y-1.2))/.045;if(abs(cz)<1.6&&B.y>.80&&B.y<1.62){float a=atan(B.x,B.y-1.2)/6.2831853*26.;float e=length(vec2(fract(a)-.5,cz*.42+.1));ink=abs(cz)<1.?max(.86*smoothstep(.03,-.03,abs(e-.30)-.055),.8*smoothstep(.14,.10,e)):0.;ink=max(ink,box(abs(cz),1.08,1.24,.03));}
    if(B.z>1.05&&!horn){vec2 e=vec2(B.z-1.362,B.y-1.226);float d=length(e*vec2(1.,1.25)),al=length(e*vec2(.72,1.35)-vec2(0.,.0));if(ax>.10){float m=smoothstep(.050,.047,al);ink=mix(ink,0.,m);ink=max(ink,m*smoothstep(.034,.037,al));ink=max(ink,smoothstep(.0215,.0195,d));ink=max(ink,.5*smoothstep(.028,.026,d));float hl=length(e-vec2(.007,.008));ink*=smoothstep(.0045,.006,hl);
        float lid=e.y-.043-.18*e.x;ink=max(ink,.9*box(lid,-.004,.006,.002)*box(e.x,-.052,.05,.006));ink=max(ink,.6*box(lid,.014,.019,.002)*box(e.x,-.042,.03,.008));}
      float mz=smoothstep(1.50,1.62,B.z);ink=max(ink,mz*.30);vec2 ns=vec2(ax-.055,B.y-.998);if(B.z>1.58){ink=max(ink,smoothstep(.034,.022,length(ns*vec2(1.,1.25)))*.98);ink=max(ink,.8*box(length(ns*vec2(1.,1.2)),.041,.046,.002));}ink=max(ink,.85*box(B.y+.10*(B.z-1.5),.936,.944,.002)*step(1.40,B.z)); }
  }
  float set=vI.y,seam=mix(uG.x,uG.y,set),sh=mix(uG.z,uG.w,set);whole=vI.x<sh;heat=vI.z;
  if(wall){base=vec3(.86,.835,.78);ink=0.;if(max(uG.x,uG.y*set)>.0)gold=.85;}
  if(inside){base=vec3(.84,.83,.80);ink=0.;ao=.8;}
  if(whole){gold=1.;}
  if(!wall&&!inside){ float w=seam*(.0030+.0022*vI.w),aa=fwidth(vE)*.75;float s=w>0.?1.-smoothstep(w-aa,w+aa,vE):0.;
    if(s>0.||whole){vec3 dx=dFdx(P),dy=dFdy(P);vec3 r1=cross(dy,N),r2=cross(N,dx);float de=dot(dx,r1);vec3 g=(r1*dFdx(vE)+r2*dFdy(vE))*sign(de)/max(abs(de),1e-12);float k=w>0.?clamp(1.-vE/w,0.,1.):0.;bump+=g*1.1*k*(1.-.6*k)*(whole?0.:1.);gold=max(gold,s);}
    if(whole){bump+=.016*vec3(sin(B.y*61.+B.z*27.),sin(B.z*57.+B.x*41.),sin(B.x*67.+B.y*33.))+.30*(texture(uInk,(vec2(mod(vM,4.),floor(vM/4.))+clamp(vU,0.,1.))/4.).r-.5)*0.;float en=ink;ink=0.;base=vec3(1.);gold=1.;ao*=1.-.62*en;if(w>0.&&vE<w*.5)ao*=.86;}
    else if(gold>0.)ink*=1.-gold; }
#endif
  N=normalize(N+bump*(1.-.0));
  float ndv=max(.0,dot(N,V)),ndl=dot(N,L);vec4 sp=uSM*vec4(P+N*.012,1.);float shd=1.;
#ifndef ITEM
  if(all(lessThan(abs(sp.xy-.5),vec2(.499)))){shd=0.;for(int i=0;i<4;i++){vec2 q=vec2(float(i&1)-.5,float(i>>1)-.5)*1.4;shd+=texture(uSh,vec3(sp.xy+q/1024.,sp.z-.0022));}shd*=.25;}
#endif
  float day=.45+.75*smoothstep(-6.,4.,P.z),wrap=clamp((ndl+.18)/1.18,0.,1.);
  vec3 amb=mix(vec3(.17,.075,.055),vec3(.56,.56,.56),N.y*.5+.5)+vec3(.13,.16,.21)*max(0.,N.z)*day;
  ink=clamp(ink*1.3,0.,1.);vec3 alb=mix(base,cob,clamp(ink*1.12,0.,1.));alb=mix(alb,base*mix(vec3(1.),vec3(.34,.50,.86),clamp(ink*1.7,0.,1.)),smoothstep(.62,.0,ink));
#ifdef ITEM
  vec3 sun=SUN*.42*day;amb*=.62*day;float cub=vI.w>0.?1.:.55+.45*smoothstep(0.,.5,vB.y);amb*=cub;
#else
  vec3 sun=SUN*(.62+.38*smoothstep(-6.,2.,P.z));
#endif
  vec3 c=alb*(sun*wrap*wrap*shd*.30+amb*ao*.92);
  vec3 Rf=reflect(-V,N);float fr=.045+.955*pow(1.-ndv,5.);float occ=mix(.25,1.,smoothstep(.1,.75,ao))*mix(.45,1.,smoothstep(-.35,.25,Rf.y+ (P.y-.4)*.4));vec3 en=env(P,Rf,gold>.0?.16:.0);float hl=pow(max(0.,dot(normalize(L+V),N)),gold>0.?160.:900.)*(gold>0.?3.:16.)*shd;
  if(!wall)c+=(en*fr*.92+hl*fr*4.)*(inside?.7:occ);else c+=en*fr*.10;
  if(gold>0.){vec3 F0=vec3(1.0,.68,.25),fg=F0+(1.-F0)*pow(1.-ndv,5.);vec3 gc=fg*(env(P,Rf,.42)*1.05*occ+hl*.9+vec3(.20,.125,.05)*ao+sun*wrap*shd*.07);if(wall)gc=vec3(1.0,.66,.24)*(.25+.35*wrap*shd+.35*env(P,Rf,.4));c=mix(c,gc,gold);}
  c+=heat*mix(vec3(1.0,.30,.05),vec3(1.6,1.0,.42),heat)*(gold>.0?(whole?.55:1.25):.03);
  o=vec4(tone(c),uMir>.5?1.:glow(c));
#endif
}`;
  const RVS = `layout(location=0)in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP,1.);}`;
  const RFS = `in vec3 vP;out vec4 o;uniform mat4 uVP;uniform sampler2D uRef;uniform sampler2DShadow uSh;uniform mat4 uSM;uniform vec2 uRes;uniform vec4 uFoot;uniform float uDust;
void main(){
  vec3 d=normalize(vP-uEye),c,at=vP;float day=.42+.95*smoothstep(-6.5,5.,vP.z);
  if(vP.y<.001){                                                                         // the floor: old polished boards
    vec2 p=vP.xz;float px=p.x/.19,id=floor(px),zz=p.y/1.9+h1(id)*7.,j=floor(zz);vec2 f=vec2(fract(px),fract(zz));float hh=h2(vec2(id,j));float fade=exp(-length(vP-uEye)*.05);
    float gap=min(smoothstep(.0,.03,min(f.x,1.-f.x)),smoothstep(0.,.0025,min(f.y,1.-f.y)));float gr=sin(p.x*90.+sin(p.y*2.3+hh*40.)*3.+sin(p.y*7.)*.6)*.5+.5;gr=mix(gr,h2(floor(vec2(p.x*260.,p.y*7.+hh*90.))),.35);
    gap=mix(gap,.82,smoothstep(3.5,8.,length(vP-uEye)));vec3 w=mix(vec3(.105,.040,.021),vec3(.20,.085,.042),hh*.7+gr*.3*fade);w*=mix(.35,1.,gap);
    vec4 sp=uSM*vec4(vP,1.);float sh=0.;for(int i=0;i<9;i++){vec2 q=(vec2(float(i%3),float(i/3))-1.)*2.2;sh+=texture(uSh,vec3(clamp(sp.xy,.002,.998)+q/1024.,sp.z-.001));}sh/=9.;if(any(greaterThan(abs(sp.xy-.5),vec2(.498))))sh=1.;
    float win=box(vP.x,-3.8,3.8,.5);float ct=1.;{vec2 q=(vP.xz-uFoot.xy);float e=dot(q*vec2(1.9,.85),q*vec2(1.9,.85));ct=1.-.55*uFoot.z*exp(-e*1.6);}
    c=w*(SUN*.30*sh*day*(.55+.45*win)+vec3(.42,.36,.33)*day*ct);
    vec3 n=normalize(vec3((h1(id)-.5)*.012+(gr-.5)*.006,1.,0.));vec3 R=reflect(d,n);float fr=.05+.95*pow(1.-max(0.,dot(-d,n)),5.);vec2 uv=gl_FragCoord.xy/uRes+n.xz*vec2(2.,0.);vec4 r=vec4(0.);for(int i=0;i<5;i++){float k=float(i)-2.;r+=texture(uRef,uv+vec2(k*.0016,k*.0035*(1.+hh)));}r/=5.;
    vec3 rc=pow(r.rgb,vec3(2.2))*1.35;c+=mix(env(vP,R,.28)*.34,rc,r.a)*min(1.,fr*1.5+.07)*mix(.5,1.,gap);
  } else if(vP.y>RH-.001){c=env(vP-vec3(0.,.01,0.),vec3(0.,1.,0.),.02)*.26;}
  else if(vP.z>Z1-.001){c=env(vP-vec3(0.,0.,.01),vec3(0.,0.,1.),.01)*.7;}
  else {                                                                                 // red shelves, each with its real depth
    bool side=abs(vP.x)>RX-.001;float a=side?vP.z-Z0:vP.x+RX,cw=side?CS:CB;vec3 r=side?vec3(d.z,d.y,abs(d.x)):vec3(d.x,d.y,-d.z);vec2 g=vec2(a/cw,(vP.y-Y0)/ROW);vec3 red=vec3(.235,.017,.012);
    vec2 cell=floor(g),f=fract(g)*vec2(cw,ROW),s=vec2(cw,ROW);const float T=.022;bool in_=g.y>0.&&g.y<5.&&f.x>T&&f.x<cw-T&&f.y>T&&f.y<ROW-T;
    if(!in_){float e=min(min(f.x,cw-f.x),min(f.y,ROW-f.y));vec3 n=side?vec3(-sign(vP.x),0.,0.):vec3(0.,0.,1.);float ll=smoothstep(.0,T,e);c=red*(.36+.5*ll)*day;if(g.y<0.||g.y>5.){float q=abs(fract(a/cw)-.5)*cw;float pan=smoothstep(.30,.29,q)*(g.y<0.?box(vP.y,.10,.36,.006):0.);c=red*mix(.55,.85,pan)*day;c+=vec3(.75,.42,.10)*.5*(g.y<0.?box(vP.y,.385,.395,.003):box(vP.y,3.655,3.67,.003))*day;}
      vec3 R=reflect(d,n);c+=env(vP+n*.02,R,.35)*(.03+.5*pow(1.-max(0.,dot(-d,n)),5.))*.35;}
    else{vec3 p=vec3(f,0.);vec3 t1=vec3((r.x>0.?cw-T:T)-p.x,(r.y>0.?ROW-T:T)-p.y,DEEP)/(r+vec3(1e-6));float t=min(t1.x,min(t1.y,t1.z));vec3 q=p+r*t;at=vP+d*t;float lamp=.30+.70*smoothstep(0.,ROW,q.y);float corner=min(min(q.x-T,cw-T-q.x)*6.+.35,1.)*min((ROW-T-q.y)*4.+.6,1.);
      bool bot=t==t1.y&&r.y<0.,back=t==t1.z;vec3 w=back?red*.75:bot?red*1.05:red*.6;float open_=1.-.72*q.z/DEEP;
      c=w*day*(vec3(.95,.52,.26)*lamp*.75*corner+vec3(.75,.80,.9)*open_*.42);if(bot){float e=length((q.xz-vec2(cw*.5,DEEP*.55))/vec2(.20,.14));c*=.45+.55*smoothstep(.5,1.5,e);}if(back)c*=.80;}
  }
  vec4 pz=uVP*vec4(at,1.);gl_FragDepth=pz.z/pz.w*.5+.5;o=vec4(tone(c),glow(c));
}`;
  const QVS = `out vec2 u;void main(){u=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(u*2.-1.,0.,1.);}`;
  const DOWN = `in vec2 u;out vec4 o;uniform sampler2D uS;uniform vec2 uD;uniform float uFirst;void main(){vec4 a=vec4(0.);for(int i=0;i<4;i++){vec4 s=texture(uS,u+(vec2(float(i&1),float(i>>1))-.5)*uD*2.);a+=uFirst>.5?vec4(s.rgb*s.a,1.):s;}o=a*.25;}`;
  const POST = `in vec2 u;out vec4 o;uniform sampler2D uS,uA,uC,uE;uniform float uVig,uSeed,uWipe;
void main(){vec3 c=texture(uS,u).rgb;vec3 g=texture(uA,u).rgb*.9+texture(uC,u).rgb*1.1+texture(uE,u).rgb*1.3;c+=g*(1.-c*.6);vec2 q=(u-.5);c*=1.-uVig*dot(q,q)*1.15;float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uSeed)*43758.5453);c+=(n-.5)*.012;o=vec4(c,1.);}`;

  window.Draw = (canvas, o) => {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) return null;
    const P = (v, f, d = '') => Live.program(gl, HEAD + d + v, HEAD + d + f), bullP = P(VS, LIGHT + FS), itemP = P(VS, LIGHT + FS, '#define ITEM\n'), shP = P(VS, LIGHT + FS, '#define DEPTH\n'), roomP = P(RVS, LIGHT + RFS), downP = P(QVS, DOWN), postP = P(QVS, POST);
    const tex = (w, h, i, f, t, d, min = gl.NEAREST, mag = min) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, d); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const inkT = tex(o.ink, o.ink, gl.R8, gl.RED, gl.UNSIGNED_BYTE, Paint(o.ink), gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.generateMipmap(gl.TEXTURE_2D); { const a = gl.getExtension('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(gl.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    const PW = 2048, flyT = tex(PW, 3, gl.RGBA32F, gl.RGBA, gl.FLOAT, null), cenT = tex(128, 6, gl.RGBA32F, gl.RGBA, gl.FLOAT, null);
    const SS = o.shadow, shT = tex(SS, SS, gl.DEPTH_COMPONENT16, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, null, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    const fb = (t, a = gl.COLOR_ATTACHMENT0) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, a, gl.TEXTURE_2D, t, 0); return f; }; const shF = fb(shT, gl.DEPTH_ATTACHMENT); gl.drawBuffers([gl.NONE]);
    let W = 0, H = 0, msF, msC, msD, colT, colF, refT, refF, refD, bl = [];
    function size(w, h) {
      if (w === W && h === H) return; W = w; H = h; for (const t of [colT, refT, ...bl.map(b => b.t)]) if (t) gl.deleteTexture(t); for (const f of [msF, colF, refF, ...bl.map(b => b.f)]) if (f) gl.deleteFramebuffer(f); for (const r of [msC, msD, refD]) if (r) gl.deleteRenderbuffer(r);
      const rb = (f, s, a, b) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, f, a, b); return r; };
      colT = tex(W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR); colF = fb(colT); msF = fb(null); msC = rb(gl.RGBA8, o.aa, W, H); msD = rb(gl.DEPTH_COMPONENT24, o.aa, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msC); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msD);
      const rw = W >> 1, rh = H >> 1; refT = tex(rw, rh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR); refF = fb(refT); refD = rb(gl.DEPTH_COMPONENT16, 0, rw, rh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, refD);
      bl = [4, 8, 16, 32, 64].map(q => { const a = Math.max(1, W / q | 0), b = Math.max(1, H / q | 0), t = tex(a, b, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR); return { t, f: fb(t), w: a, h: b }; });
    }
    const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    function mesh(m, inst) {
      const v = gl.createVertexArray(); gl.bindVertexArray(v); buf(gl.ARRAY_BUFFER, m.vb); const a = (i, n, t, q, f) => { gl.enableVertexAttribArray(i); q === 2 ? gl.vertexAttribIPointer(i, n, t, 36, f) : gl.vertexAttribPointer(i, n, t, !!q, 36, f); };
      a(0, 3, gl.FLOAT, 0, 0); a(1, 4, gl.BYTE, 1, 12); a(2, 4, gl.UNSIGNED_BYTE, 2, 16); a(3, 4, gl.UNSIGNED_BYTE, 1, 20); a(4, 1, gl.UNSIGNED_SHORT, 2, 24); a(5, 2, gl.UNSIGNED_BYTE, 2, 26); a(6, 2, gl.UNSIGNED_SHORT, 1, 28); a(7, 1, gl.FLOAT, 0, 32); buf(gl.ELEMENT_ARRAY_BUFFER, m.ib);
      const r = { v, n: m.ib.length, skin: m.skin, count: 0 }; if (inst) { buf(gl.ARRAY_BUFFER, inst); for (const i of [0, 1]) { gl.enableVertexAttribArray(8 + i); gl.vertexAttribPointer(8 + i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(8 + i, 1); } r.count = inst.length / 8; } gl.bindVertexArray(null); return r;
    }
    // the room: six walls; order keeps every wall flat
    const room = gl.createVertexArray(); gl.bindVertexArray(room); { const X = ROOM.x, a = ROOM.z0, b = ROOM.z1, h = ROOM.h, q = (...p) => [0, 1, 2, 0, 2, 3].flatMap(i => p[i]); buf(gl.ARRAY_BUFFER, new Float32Array([...q([-X, 0, a], [-X, 0, b], [X, 0, b], [X, 0, a]), ...q([-X, h, a], [-X, h, b], [X, h, b], [X, h, a]), ...q([-X, 0, a], [X, 0, a], [X, h, a], [-X, h, a]), ...q([-X, 0, b], [X, 0, b], [X, h, b], [-X, h, b]), ...q([-X, 0, a], [-X, 0, b], [-X, h, b], [-X, h, a]), ...q([X, 0, a], [X, 0, b], [X, h, b], [X, h, a])])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); } gl.bindVertexArray(null);
    let bull = null; const items = []; let light = new Float32Array(16);
    const bind = (u, t, x) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); }, quad = () => gl.drawArrays(gl.TRIANGLES, 0, 3); const empty = gl.createVertexArray();
    // the sun looks at the middle of whatever is flying about
    function sun(c, r) { const l = [-.50, .78, .62], n = Math.hypot(...l), f = l.map(v => v / n), u = [f[2] / Math.hypot(f[2], f[0]), 0, -f[0] / Math.hypot(f[2], f[0])], v = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], s = 1 / r, d = 1 / 6, D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return new Float32Array([u[0] * s, v[0] * s, -f[0] * d, 0, u[1] * s, v[1] * s, -f[1] * d, 0, u[2] * s, v[2] * s, -f[2] * d, 0, -D(u, c) * s, -D(v, c) * s, D(f, c) * d, 1]); }
    function drawBull(p, S, vp, pass) {
      gl.useProgram(p.p); const u = p.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform4fv(u.uB, S.bones); gl.uniform1f(u.uFly, S.fly ? 1 : 0); gl.uniform1i(u.uT, 1); gl.uniform1f(u.uMir, pass === 1 ? 1 : 0); gl.uniform1f(u.uIn, 0);
      if (pass !== 2) { gl.uniform1i(u.uInk, 0); gl.uniform1i(u.uSh, 2); gl.uniformMatrix4fv(u.uSM, false, light); gl.uniform4fv(u.uG, S.gold); gl.uniform3fv(u.uEye, S.eye); gl.uniform1f(u.uDim, S.dim); }
      gl.bindVertexArray(bull.v); gl.enable(gl.CULL_FACE); gl.frontFace(pass === 1 ? gl.CW : gl.CCW); gl.cullFace(gl.BACK); if (pass === 2) gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, bull.skin, gl.UNSIGNED_INT, 0);
      if (!S.fly && pass !== 2) { gl.uniform1f(u.uIn, .3); gl.drawElements(gl.TRIANGLES, bull.skin, gl.UNSIGNED_INT, 0); }
      if (S.fly && pass !== 2) { gl.uniform1f(u.uIn, 1); gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, bull.skin, gl.UNSIGNED_INT, 0); gl.uniform1f(u.uIn, 0); gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, bull.n - bull.skin, gl.UNSIGNED_INT, bull.skin * 4); } gl.disable(gl.CULL_FACE); gl.frontFace(gl.CCW);
    }
    return {
      gl, size, setBull(m) { bull = mesh(m); }, setItem(k, m, inst) { gl.bindTexture(gl.TEXTURE_2D, cenT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, k, m.n, 1, gl.RGBA, gl.FLOAT, m.cen); items[k] = mesh(m, inst); },
      fly(d, n) { gl.bindTexture(gl.TEXTURE_2D, flyT); for (let r = 0; r < 3; r++) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, r, n, 1, gl.RGBA, gl.FLOAT, d, r * PW * 4); }, PW,
      frame(S, target = null) {
        const vp = S.vp; bind(0, 0, inkT); bind(1, 0, flyT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
        const lm = sun(S.focus, S.span); { const b = lm.slice(); for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) b[c * 4 + r] = lm[c * 4 + r] * .5 + (c === 3 ? .5 : 0); light = b; }
        bind(2, 0, null); gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, SS, SS); gl.clear(gl.DEPTH_BUFFER_BIT); if (bull && S.show) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); drawBull(shP, S, lm, 2); gl.disable(gl.POLYGON_OFFSET_FILL); } bind(2, 0, shT);
        gl.bindFramebuffer(gl.FRAMEBUFFER, refF); gl.viewport(0, 0, W >> 1, H >> 1); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (bull && S.show) { gl.colorMask(true, true, true, true); drawBull(bullP, S, vp, 1); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, msF); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (bull && S.show) drawBull(bullP, S, vp, 0);
        gl.useProgram(itemP.p); { const u = itemP.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1i(u.uT, 1); gl.uniform1i(u.uInk, 0); gl.uniform1i(u.uSh, 2); gl.uniformMatrix4fv(u.uSM, false, light); gl.uniform3fv(u.uEye, S.eye); gl.uniform1f(u.uDim, S.dim); gl.uniform1f(u.uMir, 0); gl.uniform1f(u.uIn, 0); gl.uniform1f(u.uBreak, S.shop); gl.uniform4fv(u.uOne, S.cup); bind(1, 0, cenT); for (const m of items) if (m) { gl.bindVertexArray(m.v); gl.drawElementsInstanced(gl.TRIANGLES, S.shop > 0 || S.cup[3] > 0 ? m.n : m.skin, gl.UNSIGNED_INT, 0, m.count); } bind(1, 0, flyT); }
        gl.useProgram(roomP.p); { const u = roomP.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1i(u.uRef, 3); bind(3, 0, refT); gl.uniform1i(u.uSh, 2); gl.uniformMatrix4fv(u.uSM, false, light); gl.uniform2f(u.uRes, W, H); gl.uniform4fv(u.uFoot, S.foot); gl.uniform3fv(u.uEye, S.eye); gl.uniform1f(u.uDim, S.dim); gl.bindVertexArray(room); gl.drawArrays(gl.TRIANGLES, 0, 36); }
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msF); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, colF); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
        gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); gl.useProgram(downP.p); let src = colT, sw = W, sh = H; gl.uniform1i(downP.u.uS, 0); bl.forEach((b, i) => { bind(0, 0, src); gl.uniform2f(downP.u.uD, .5 / sw * (i ? 1 : 2), .5 / sh * (i ? 1 : 2)); gl.uniform1f(downP.u.uFirst, i ? 0 : 1); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); quad(); src = b.t; sw = b.w; sh = b.h; });
        gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, W, H); gl.useProgram(postP.p); const u = postP.u; [colT, bl[1].t, bl[3].t, bl[4].t].forEach((t, i) => bind(i, 0, t)); gl.uniform1i(u.uS, 0); gl.uniform1i(u.uA, 1); gl.uniform1i(u.uC, 2); gl.uniform1i(u.uE, 3); gl.uniform1f(u.uVig, S.vig); gl.uniform1f(u.uSeed, S.seed || 0); quad(); gl.bindVertexArray(null);
      }
    };
  };
})();
