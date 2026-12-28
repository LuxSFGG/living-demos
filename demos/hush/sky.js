/* sky.js - everything the graphics chip draws. No simulation: every spark, trail and puff of smoke is a formula of its age,
   so any moment can be shown, stopped, or run backwards. */
(() => {
  'use strict';
  const HEAD = `precision highp float;precision highp int;precision highp sampler2D;
uniform vec3 uCam;uniform vec2 uYaw;uniform vec4 uLens;uniform vec2 uRes;uniform float uW;
vec4 proj(vec3 p){p-=uCam;float w=uYaw.y*p.x-uYaw.x*p.z;return vec4((uYaw.x*p.x+uYaw.y*p.z)*uLens.x+uLens.z*w,p.y*uLens.y+uLens.w*w,1.002*w-1.,w);}
float hs(float n){n=fract(n*.1031);n*=n+33.33;n*=n+n;return fract(n);}
float hs2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
  const LIGHTS = `const int NL=6;uniform vec4 uLp[NL];uniform vec3 uLc[NL];uniform int uLn;`;
  /* ---------- sparks: ribbons (trails) and round heads ---------- */
  const PATH = `uniform vec3 uO,uFrom;uniform mat3 uRot;uniform float uAge,uSeed,uSize,uUp;uniform vec4 uA,uB,uC,uD;uniform vec3 uCa,uCb,uCt;uniform float uWind;
#define N uA.x
#define SPEED uA.y
#define K uA.z
#define G uA.w
#define LIFE uB.x
#define TRAIL uB.y
#define TAU uB.z
#define SPREAD uB.w
#define SHAPE uC.x
#define SPLIT uC.y
#define CRACK uC.z
#define CHANGE uC.w
vec3 V,V2;float hh,life;
vec3 ball(float i,float n){float y=1.-2.*(i+.5)/n,f=i*2.399963,r=sqrt(max(0.,1.-y*y));return vec3(r*cos(f),y,r*sin(f));}
void star(float i){hh=hs(i*1.7+uSeed*3.1);float h2=hs(i*2.3+uSeed*5.7),sp=1.+SPREAD*(hh-.5)*2.;V2=vec3(0);
 if(SHAPE<.5){V=ball(i,N)+.09*(vec3(hh,h2,hs(i*3.9+uSeed))-.5);}
 else if(SHAPE<1.5){float hf=N*.5,k=step(hf,i),a=6.28318*fract(i/hf)+k*.05;V=k<.5?vec3(cos(a),sin(a)*.94,sin(a)*.34):vec3(cos(a)*.62,sin(a)*.24,sin(a)*.95)*.92;V*=1.+.02*(h2-.5);}
 else{float arm=floor(i/8.);V=ball(arm,N/8.);vec3 u=normalize(cross(V,vec3(.31,.9,.2))),w=cross(V,u);float q=mod(i,8.)*.7854+arm;V2=(cos(q)*u+sin(q)*w+V*.12*(h2-.5))*SPEED*.62*uSize;}
 V=uRot*V*SPEED*sp*uSize;V2=uRot*V2;life=LIFE*sqrt(uSize)*(.84+.3*h2);}
vec3 path(float s){float E=(1.-exp(-K*s))/K;vec3 p=V*E;p.y-=G/K*(s-E);if(SPLIT>0.&&s>SPLIT){float t=s-SPLIT;p+=V2*(1.-exp(-2.2*t))/2.2;}return p;}
vec3 climb(float s){float q=clamp(1.-s/uUp,0.,1.);return mix(uO,uFrom,q*q)+vec3(sin(s*9.+uSeed),0,cos(s*7.+uSeed))*q*(1.-q)*2.2;}
`;
  const RIB_V = HEAD + PATH + `uniform float uSeg,uMode;out float vE,vA,vS,vB,vI;out vec3 vC;
void main(){float i=float(gl_InstanceID),u=float(gl_VertexID/2)/uSeg,side=float(gl_VertexID&1)*2.-1.;vec3 p,q;float a,b,wd;vI=i;
 if(uMode>.5){float now=uAge+uUp;hh=hs(i*3.1+uSeed);float en=min(now,uUp),st=max(0.,now-.55-.35*hh);if(st>=en||i>3.5){gl_Position=vec4(2,2,2,1);return;}
  float s=mix(en,st,u);a=now-s;p=climb(s);q=climb(s-.02);vec3 j=vec3(hh-.5,hs(i+uSeed)-.5,hs(i*5.+uSeed)-.5)*a*5.*step(.5,i);p+=j;q+=j;p.y-=a*a*4.;q.y-=a*a*4.;b=exp(-a/.16)*2.2*smoothstep(uUp,uUp*.7,s+.0)*.8+exp(-a/.2)*.35;vS=s;wd=.45;vC=uCt*1.2+vec3(.12);}
 else{star(i);float en=min(uAge,life),st=max(0.,uAge-TRAIL);if(st>=en||uAge<0.){gl_Position=vec4(2,2,2,1);return;}
  float s=mix(en,st,u*(.35+.65*u));a=uAge-s;p=uO+path(s);q=uO+path(max(0.,s-.03));vec3 w=vec3(uWind*a*.8,-.55*a*a,uWind*a*.2);p+=w;q+=w;
  b=exp(-a/TAU)*(1.-exp(-s*14.))*smoothstep(TRAIL,TRAIL*.6,a);b*=mix(1.,.25+.75*smoothstep(life,life*.6,s),step(.6,TRAIL));
  vec3 c=mix(uCa,uCb,smoothstep(CHANGE-.12,CHANGE+.18,s+.2*hh));if(SHAPE>.5&&SHAPE<1.5)c=i<N*.5?uCa:uCb;vC=mix(c,uCt,uD.x*smoothstep(0.,.3,a));vS=s;wd=uD.y;}
 vec4 c=proj(p),d=proj(q);if(c.w<4.||d.w<4.){gl_Position=vec4(2,2,2,1);return;}
 vec2 t=(c.xy/c.w-d.xy/d.w)*uRes;float ln=length(t);t=ln>1e-4?t/ln:vec2(0,1);float px=wd*uLens.y*uRes.y*.5/c.w,mn=1.05;b*=min(1.,px/mn)*.55+.45*min(1.,(px*px)/(mn*mn));px=max(px,mn)*(1.-.45*u)+.8;
 b*=smoothstep(-1.,3.,p.y);c.xy+=vec2(-t.y,t.x)*side*px*2./uRes*c.w;gl_Position=c;vE=side*px;vA=px;vB=b;}`;
  const RIB_F = HEAD + `in float vE,vA,vS,vB,vI;in vec3 vC;uniform vec4 uD;out vec4 o;
void main(){float e=clamp(vA-abs(vE),0.,1.);float g=hs(floor(vS*34.)+vI*17.3+floor(uW*13.+vI)*3.7);g=mix(1.,.3+2.6*g*g*g,uD.z);o=vec4(vC*vB*e*g*1.5,0);}`;
  const DOT_V = HEAD + PATH + `uniform float uMode,uPops,uMax;out vec3 vC;out float vH;
void main(){int id=gl_VertexID;float nN=N*(1.+uPops),i=mod(float(id),N),pop=floor(float(id)/N);gl_Position=vec4(2,2,2,1);gl_PointSize=1.;vH=0.;vec3 p;float b,sz;
 if(uMode>.5){float now=uAge+uUp;if(id>0||now<0.)return;
   if(uAge<0.){p=climb(now);b=1.6*smoothstep(uUp,uUp*.6,now)+.15;sz=2.2;vC=uCt+.3;}else{float f=exp(-uAge/.055);if(uAge>.4)return;p=uO;b=f*9.;sz=30.*uSize*(.6+uAge*3.);vC=vec3(1.,.93,.82)+uCa*.3;}}
 else{if(uAge<0.)return;star(i);float bl=1.;
   if(pop<.5){if(uAge>life)return;p=uO+path(uAge);b=1.5*smoothstep(life,life*.7,uAge)*(.75+.5*hh);if(uD.w>.5){bl=step(.62,hs(floor(uAge*8.+hh*9.)+i*3.))*2.4;}
     vC=mix(uCa,uCb,smoothstep(CHANGE-.12,CHANGE+.18,uAge+.2*hh));if(SHAPE>.5&&SHAPE<1.5)vC=i<N*.5?uCa:uCb;vC=mix(vC,vec3(dot(vC,vec3(.4))),.1)+.03;b*=bl;sz=1.25*uD.y/.7;if(TRAIL>2.)b*=.6;}
   else{float h3=hs(float(id)*1.31+uSeed),at=life*.8+h3*h3*2.3,t=uAge-at;if(t<0.||t>.15)return;p=uO+path(life*.8)+(vec3(hs(float(id)*2.1),hs(float(id)*3.3),hs(float(id)*4.7))-.5)*17.*uSize;p.y-=t*3.;b=6.*(1.-t/.15);sz=.95+.5*h3;vC=vec3(1.3,1.12,.8);}}
 if(p.y<0.)return;vec4 c=proj(p);if(c.w<4.)return;gl_Position=c;float px=sz*uLens.y*uRes.y*.5/c.w;gl_PointSize=clamp(px*2.6,3.2,uMax);b*=min(1.,px*2.6/3.2);vH=b;}`;
  const DOT_F = HEAD + `in vec3 vC;in float vH;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;float k=(1.-r);o=vec4((vC*k*k+vec3(.55)*pow(k,8.)*min(1.,vH))*vH,0);}`;
  /* ---------- smoke: a dozen soft balls for each firework, carried by the wind and lit by whatever burns now ---------- */
  const SMK_V = HEAD + PATH + `out vec2 vP;out float vO,vR,vZ;out vec3 vM;uniform float uHaze;
void main(){float i=float(gl_InstanceID);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=vec4(2,2,2,1);if(uAge<.02)return;
 float h=hs(i*7.7+uSeed),h2=hs(i*3.3+uSeed*2.),R=SPEED/K*uSize;vec3 d=ball(i,12.)*(.35+.6*h);d=uRot*d;
 vec3 p=uO+d*R*(1.-exp(-1.1*uAge))+vec3(uWind*(1.3+.5*h2)*uAge,-G*.5*(1.-exp(-.4*uAge))+.25*uAge,uWind*.35*uAge);
 float r=R*(.2+.44*(1.-exp(-.35*uAge))+.016*uAge)*(.75+.6*h2);
 float op=smoothstep(.05,1.5,uAge)*exp(-uAge/(8.+4.*h))*smoothstep(26.,17.,uAge)*uHaze;if(op<.004)return;
 vM=p;p-=uCam;float w=uYaw.y*p.x-uYaw.x*p.z;if(w<r*.6)return;vec2 c=vec2(uYaw.x*p.x+uYaw.y*p.z,p.y)+q*r;gl_Position=vec4(c.x*uLens.x+uLens.z*w,c.y*uLens.y+uLens.w*w,0,w);vP=q;vO=op;vR=r;vZ=h*7.+i;}`;
  const SMK_F = HEAD + LIGHTS + `in vec2 vP;in float vO,vR,vZ;in vec3 vM;uniform sampler2D uNoise;uniform vec3 uAmb;uniform float uAge;out vec4 o;
void main(){float r=length(vP);if(r>1.)discard;vec2 q=vP*.31+vZ*.37+vec2(uAge*.006,0);vec4 n=texture(uNoise,q),m=texture(uNoise,q*2.7+.3);
 float d=smoothstep(1.,.12,r+(n.r-.5)*1.05+(m.r-.5)*.42);if(d<.003)discard;vec3 N=normalize(vec3(vP+(n.gb-.5)*1.6+(m.gb-.5)*.9,.35+sqrt(max(0.,1.-r*r))));
 vec3 wr=vec3(uYaw.x,0,uYaw.y),wf=vec3(-uYaw.y,0,uYaw.x),pt=vM+(wr*vP.x+vec3(0,vP.y,0))*vR,wn=wr*N.x+vec3(0,N.y,0)+wf*N.z,l=uAmb;
 for(int i=0;i<NL;i++){if(i>=uLn)break;vec3 L=uLp[i].xyz-pt;float D=length(L);l+=uLc[i]*(.16+.84*pow(max(0.,dot(wn,L/D)*.6+.4),1.6))/(1.+D*D/3600.)*.62;}
 float a=d*vO*(.55+.6*n.r);o=vec4(l*a,a);}`;
  /* ---------- the whole picture ---------- */
  const QUAD = `#version 300 es
`;
  const FULL_V = `precision highp float;out vec2 vN;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;vN=p;gl_Position=vec4(p,0,1);}`;
  const DOWN_F = `precision highp float;in vec2 vN;uniform sampler2D uT;uniform vec2 uD2;out vec4 o;void main(){vec2 u=vN*.5+.5;vec3 c=vec3(0);for(int y=0;y<3;y++)for(int x=0;x<3;x++)c+=min(texture(uT,u+uD2*(vec2(x,y)-1.)*1.5).rgb,vec3(30.));o=vec4(c/9.,1);}`;
  const BLUR_F = `precision highp float;in vec2 vN;uniform sampler2D uT;uniform vec2 uD2;out vec4 o;void main(){vec2 u=vN*.5+.5;vec3 c=texture(uT,u).rgb*.227;c+=(texture(uT,u+uD2*1.385).rgb+texture(uT,u-uD2*1.385).rgb)*.316;c+=(texture(uT,u+uD2*3.231).rgb+texture(uT,u-uD2*3.231).rgb)*.0703;o=vec4(min(c,vec3(40.)),1);}`;
  const MAIN_F = HEAD + LIGHTS + `in vec2 vN;out vec4 o;
uniform sampler2D uFire,uGlow,uWide,uSmoke,uPano,uPano2,uNoise;uniform vec3 uZen,uMid,uHor,uSun,uDeep,uMoon;uniform vec4 uSky;uniform vec4 uSh[5];uniform float uShade[5];uniform vec2 uBusy;uniform float uTime,uMix,uDark,uWave,uGrain,uSoft,uRefl,uPhase,uGround;
const float PI=3.14159265;
float pu(float a){float b=abs(a)*57.29578;return .5+.5*sign(a)*(b<${Place.FRONT}.?b/${Place.FRONT}.*${Place.SHARE}:${Place.SHARE}+(b-${Place.FRONT}.)/${180 - Place.FRONT}.*${(1 - Place.SHARE).toFixed(3)});}
vec3 stars(vec3 d,float e){vec3 c=vec3(0);vec2 g=vec2(atan(d.x,-d.z)*46.,e*52.);vec2 id=floor(g),f=fract(g)-.5;float h=hs2(id);if(h>.72){vec2 j=vec2(hs2(id+7.),hs2(id+13.))-.5;float r=length((f-j*.7)*vec2(1./max(1.,length(vec2(1.,e))*.9),1.));float m=pow((h-.72)/.28,6.);
 c=mix(vec3(.75,.85,1.2),vec3(1.2,.95,.75),hs2(id+3.))*(.12+1.6*m)*smoothstep(.075+.05*m,.0,r)*(1.-.5*m*sin(uTime*(1.+3.*hs2(id+5.))+h*90.)*.6);}return c;}
vec3 skyc(vec3 d,float e,float a){float t=clamp(e,0.,3.);vec3 c=mix(uHor,uMid,smoothstep(0.,.32,t));c=mix(c,uZen,smoothstep(.2,1.15,t));
 float s=.5+.5*cos(a-uSky.x);c+=uSun*exp(-t*(5.+3.*(1.-s)))*(.18+.82*s*s*s);
 if(uSky.w>.01){float q=texture(uNoise,vec2(a*.33,e*1.5)+.11).r*.6+texture(uNoise,vec2(a*1.1+e*.3,e*5.2)).r*.4;float k=smoothstep(.5,.78,q)*exp(-t*2.6)*smoothstep(.0,.1,t);c=mix(c,uHor*.42+uSun*(.75*s*exp(-t*6.)),k*uSky.w);}
 float mm=dot(d,uMoon);if(uSky.z>.01&&mm>.9){vec3 mr=normalize(cross(uMoon,vec3(0,1,0))),mu=cross(mr,uMoon);vec2 q=vec2(dot(d,mr),dot(d,mu))/.021;float r2=dot(q,q);float lit=0.;if(r2<1.){vec3 n=vec3(q,sqrt(1.-r2));lit=smoothstep(-.12,.4,dot(n,vec3(sin(uPhase),0,-cos(uPhase))));float cr=smoothstep(.42,.62,texture(uNoise,q*.13+.4).r*.7+texture(uNoise,q*.4+.1).r*.3);c=mix(c,vec3(.98,.88,.7)*(1.-.5*cr)*(.72+.28*n.z)*lit+c*.8+vec3(.012,.016,.026),smoothstep(1.,.86,r2)*uSky.z);}
  float fr=.5-.5*cos(uPhase);c+=vec3(.55,.6,.75)*fr*uSky.z*(.10*exp(-(1.-mm)*900.)+.035*exp(-(1.-mm)*60.));}
 return c;}
vec3 lampc=vec3(1.75,.86,.28);
vec3 above(vec3 d,float rough){float h=length(d.xz),e=d.y/max(h,1e-3),a=atan(d.x,-d.z);vec3 q=vec3(uYaw.x*d.x+uYaw.y*d.z,d.y,uYaw.y*d.x-uYaw.x*d.z);vec3 c=skyc(d/length(d),e,a);
 if(rough<.5&&uSky.y>.01)c+=stars(d,e)*uSky.y*smoothstep(.02,.3,e);
 float lum=0.;vec3 near=vec3(0);for(int i=0;i<NL;i++){if(i>=uLn)break;near+=uLc[i];}
 if(e<${Place.TOP}){vec2 u=vec2(pu(a),1.-e/${Place.TOP});float lod=uSoft+rough*2.;vec4 p=textureLod(uPano,u,lod);if(uMix>0.)p=mix(p,textureLod(uPano2,u,lod),uMix);
  vec3 pc=p.r*(uMid*.42+uHor*.2+uSun*.05*(.5+.5*cos(a-uSky.x)))+p.r*near*.03*(1.-.5*p.b);pc=mix(pc,uHor*.62+uMid*.25,p.b*p.b*.62);pc+=lampc*p.g*p.g*1.25*uDark;c=mix(c,pc,smoothstep(.25,.75,p.a)*smoothstep(-.002,.001,e));}
 vec2 uv=vec2(q.x*uLens.x/max(q.z,.02)+uLens.z,q.y*uLens.y/max(q.z,.02)+uLens.w)*.5+.5;float in1=step(.02,q.z)*smoothstep(0.,.03,uv.x)*smoothstep(1.,.97,uv.x)*step(uv.y,1.);
 if(rough<.5)in1=1.;if(uBusy.y>.5){vec4 sm=texture(uSmoke,uv)*in1;c=c*(1.-sm.a)+sm.rgb;in1*=1.-.45*sm.a;}
 if(uBusy.x>.5&&in1>0.){vec3 f=texture(uFire,uv).rgb,g=texture(uGlow,uv).rgb;c+=(rough<.5?f+g*.3+texture(uWide,uv).rgb*.55:f*.75+g*1.2+texture(uWide,uv).rgb*.55)*in1;}
 return c;}
vec2 wav(vec2 p,float t){vec2 a=texture(uNoise,p*.031+vec2(t*.011,t*.017)).gb-.5,b=texture(uNoise,p*.0107+vec2(-t*.006,t*.004)).gb-.5,c=texture(uNoise,p*.13+vec2(t*.05,-t*.031)).gb-.5;return a*.5+b*.55+c*.28;}
vec3 filmic(vec3 x){x*=1.05;x=mix(x,vec3(dot(x,vec3(.3,.55,.15))),smoothstep(1.2,9.,max(x.r,max(x.g,x.b)))*.7);return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(.4545));}
void main(){float w=1.;vec3 q=vec3((vN.x-uLens.z)/uLens.x,(vN.y-uLens.w)/uLens.y,1.);vec3 d=vec3(uYaw.x*q.x+uYaw.y,q.y,uYaw.y*q.x-uYaw.x);vec3 c;
 float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 if(d.y>=0.)c=above(d,0.);
 else{float t=uCam.y/-d.y;vec3 p=uCam+d*t;float dist=length(d)*t;float far=1.-exp(-dist*.006);vec2 n=wav(p.xz,uTime)*uWave;n*=mix(1.,.22,far);vec3 acc=vec3(0);float slope=-d.y/length(d.xz);
  for(int i=0;i<3;i++){float j=(float(i)+ig)*.3333-.5;vec3 r=normalize(vec3(d.x,0,d.z));r+=vec3(n.x,0.,n.y)*.15;r.y=slope*uRefl+n.y*(.16+.75*slope)*uWave+j*(.03+.3*uWave*slope);r.y=max(r.y,.0006);acc+=above(r,1.);}
  acc*=.3333;float fr=mix(.92,.42,smoothstep(0.,.55,slope))*uGround;c=acc*fr*vec3(.86,.95,1.)+uDeep*(1.-fr);
  for(int i=0;i<NL;i++){if(i>=uLn)break;vec3 L=uLp[i].xyz-p;float D=length(L);c+=uLc[i]*uDeep*3.2/(1.+D*D/9000.)+(uGround<.7?uLc[i]*vec3(.035,.05,.02)*(.6+n.x*2.)/(1.+D*D/30000.):vec3(0));}
  c=mix(c,above(vec3(d.x,.0012,d.z),1.),smoothstep(.012,.0,slope)*.5);}
 float sh=0.;for(int i=0;i<5;i++){if(uShade[i]<=0.)continue;vec2 k=(gl_FragCoord.xy-uSh[i].xy)/uSh[i].zw;float r=length(max(abs(k)-.72,0.)/.55);sh=max(sh,uShade[i]*smoothstep(1.,0.,r));}
 float L=dot(c,vec3(.3,.55,.15));c*=mix(1.,.24/(1.+L*1.7),sh);
 vec2 v=vN;c*=1.-.24*dot(v,v)*.5;
 c=filmic(c);o=vec4(c+(ig-.5)/170.+(hs2(gl_FragCoord.xy+fract(uTime)*91.)-.5)*uGrain,1);}`;
  /* ---------- words in fire ---------- */
  const LAN_V = HEAD + `layout(location=0)in vec3 aP;uniform vec4 uAt;uniform vec4 uL;uniform vec3 uWo,uWx;uniform float uWorld,uPx,uDrip;out float vF,vK;
void main(){float o=aP.z,k=uL.x-o;vK=0.;vec2 fall=vec2(0);float dl=1.;float fl=1.+.22*sin(uW*(17.+hs(o*9.)*9.)+o*40.)*uL.z;float lit=smoothstep(0.,.8,k);float fresh=exp(-max(k,0.)*.35)*step(0.,k);float out1=smoothstep(uL.y-1.,uL.y+1.,o);if(uDrip>0.){float h=hs(o*3.7+floor(aP.x*31.)),cy=uW*(.5+h)+h*31.,n=floor(cy),q=fract(cy);float go=step(.965-.5*fresh,hs(n*7.1+o*11.3+aP.y));fall=vec2((hs(n+o)-.5)*q*9.,q*q*26.+q*3.);dl=go*(1.-q)*step(1.,k);}
 vec4 c;float px=uPx;if(uWorld>.5){vec3 p=uWo+uWx*aP.x*uAt.z+vec3(0,aP.y*uAt.z,0);c=proj(p);px=max(1.6,uPx*uLens.y*uRes.y*.5/c.w);}else{vec2 s=uAt.xy+vec2(aP.x,-aP.y)*uAt.z+fall*uDrip;c=vec4(s.x/uRes.x*2.-1.,1.-s.y/uRes.y*2.,0,1);}
 gl_Position=c;vF=(lit*fl+fresh*1.6)*out1*dl;vK=fresh;gl_PointSize=uDrip>0.?px*(1.3+dl):px*(4.+2.6*fresh);if(vF<.004)gl_Position=vec4(2,2,2,1);}`;
  const LAN_F = `precision highp float;in float vF,vK;uniform vec3 uCol;uniform float uWorld,uDim;out vec4 o;void main(){vec2 d=gl_PointCoord*2.-1.;float r=length(d);if(r>1.)discard;float core=smoothstep(.5,.2,r),halo=pow(1.-r,2.2)*.42;
 vec3 c=mix(uCol,vec3(1.,.97,.9),.72)*core+uCol*halo*(.8+vK);c*=min(vF,1.7);if(uWorld>.5){o=vec4(c*1.6,0);}else{c=clamp(c*uDim,0.,1.);o=vec4(c,0);}}`;

  /* first call: starts the compiling. Then ask .done() now and again, and call .make() */
  window.Sky = function Sky(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'default', depth: true, preserveDrawingBuffer: false }); if (!gl) throw new Error('no webgl2');
    const L = [[RIB_V, RIB_F], [DOT_V, DOT_F], [SMK_V, SMK_F], [FULL_V, BLUR_F], [FULL_V, DOWN_F], [FULL_V, MAIN_F], [LAN_V, LAN_F]].map(q => Live.begin(gl, ...q)); return { gl, done: () => L.every(q => q.done()), make: () => make(canvas, gl, L.map(q => q.get())) };
  };
  function make(canvas, gl, [rib, dot, smk, blur, down, main, lan]) {
    const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    const none = gl.createVertexArray(); let W = 0, H = 0, D = 1; const maxPoint = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1];
    function target(w, h) { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, half ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
      for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
    const drop = t => { if (t) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); } };
    let fire, smoke, ga, gb, wa, wb;
    function size(w, h, d) { W = w; H = h; D = d; const cw = canvas.width, ch = canvas.height, q = n => [Math.max(2, Math.ceil(cw / n)), Math.max(2, Math.ceil(ch / n))]; [fire, smoke, ga, gb, wa, wb].forEach(drop); fire = target(cw, ch); const s = Math.max(3, Math.round(d * 2.6)); smoke = target(...q(s)); ga = target(...q(s)); gb = target(...q(s)); wa = target(...q(s * 4)); wb = target(...q(s * 4)); }
    const noise = (() => { // soft noise that repeats, with its own slope in green and blue
      const n = 256, v = new Float32Array(n * n), rnd = i => { const z = Math.sin(i * 127.1 + 3.7) * 43758.5453; return z - Math.floor(z); };
      for (let o = 0, f = 4, a = .5; o < 6; o++, f *= 2, a *= .52) { const g = new Float32Array(f * f); for (let i = 0; i < f * f; i++) g[i] = rnd(i + o * 977); for (let y = 0; y < n; y++) { const fy = y * f / n, y0 = fy | 0, ty = fy - y0, uy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % f; for (let x = 0; x < n; x++) { const fx = x * f / n, x0 = fx | 0, tx = fx - x0, ux = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % f; v[y * n + x] += a * ((g[y0 * f + x0] * (1 - ux) + g[y0 * f + x1] * ux) * (1 - uy) + (g[y1 * f + x0] * (1 - ux) + g[y1 * f + x1] * ux) * uy); } } }
      const px = new Uint8Array(n * n * 4), c = q => Math.max(0, Math.min(255, q * 255)); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, r = y * n + (x + 1) % n, l = y * n + (x + n - 1) % n, u = ((y + 1) % n) * n + x, b = ((y + n - 1) % n) * n + x; px[i * 4] = c((v[i] - .5) * 1.6 + .5); px[i * 4 + 1] = c(.5 - (v[r] - v[l]) * 6); px[i * 4 + 2] = c(.5 - (v[u] - v[b]) * 6); px[i * 4 + 3] = 255; }
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; })();
    if (gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 8192) Place.W = 6144; const panos = {}; function pano(name) { if (panos[name]) return panos[name]; const c = Place.paint(name), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); c.width = c.height = 1; return panos[name] = t; }
    const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
    const lp = new Float32Array(24), lc = new Float32Array(18); let ln = 0;
    function common(p, st, w, h) { gl.useProgram(p.p); const u = p.u, c = st.cam; if (u.uCam) gl.uniform3f(u.uCam, c.x, c.y, c.z); if (u.uYaw) gl.uniform2f(u.uYaw, Math.cos(c.yaw), Math.sin(c.yaw)); if (u.uLens) gl.uniform4f(u.uLens, c.f * H / W, c.f, c.sx, c.sy); if (u.uRes) gl.uniform2f(u.uRes, w, h); if (u.uW) gl.uniform1f(u.uW, st.t % 1000);
      if (u.uLp) { gl.uniform4fv(u.uLp, lp); gl.uniform3fv(u.uLc, lc); gl.uniform1i(u.uLn, ln); } return u; }
    function kin(u, s, wind, scale) { const k = s.kin; gl.uniform3f(u.uO, s.x, s.y, s.z); if (u.uFrom) gl.uniform3fv(u.uFrom, s.from); if (u.uRot) gl.uniformMatrix3fv(u.uRot, false, s.rot); gl.uniform1f(u.uAge, s.age); gl.uniform1f(u.uSeed, s.seed); gl.uniform1f(u.uSize, s.size); if (u.uUp) gl.uniform1f(u.uUp, s.up);
      gl.uniform4f(u.uA, k.n, k.v, k.k, k.g); if (u.uB) gl.uniform4f(u.uB, k.life, k.trail, k.tau, k.spread); if (u.uC) gl.uniform4f(u.uC, k.shape, k.split, k.crackle, k.change); if (u.uD) gl.uniform4f(u.uD, k.mix, k.w, k.trail > .5 ? .85 : .15, k.blink || 0); if (u.uCa) { gl.uniform3fv(u.uCa, s.ca || k.a); gl.uniform3fv(u.uCb, s.cb || k.b); } if (u.uCt) gl.uniform3fv(u.uCt, k.t); if (u.uWind) gl.uniform1f(u.uWind, wind); }
    function lights(list) { const L = []; for (const s of list) { const b = brightness(s, s.age); if (b > .004) { const k = s.kin, q = Math.min(1, Math.max(0, (s.age - k.change + .15) / .35)), a = s.ca || k.a, c = s.cb || k.b, f = Math.min(1, 1.4 * Math.exp(-s.age / .09)), two = k.shape === 1 ? .5 : q, m = [0, 1, 2].map(i => ((a[i] * (1 - two) + c[i] * two) * (1 - f) + f * [1.25, 1.1, .95][i]) * b); const drop = Math.min(18, s.age * s.age * 1.5); L.push([b, s.x, s.y - drop, s.z, m]); } }
      L.sort((a, b) => b[0] - a[0]); ln = Math.min(6, L.length); for (let i = 0; i < ln; i++) { lp[i * 4] = L[i][1]; lp[i * 4 + 1] = L[i][2]; lp[i * 4 + 2] = L[i][3]; lc.set(L[i][4], i * 3); } return ln; }
    let dark = false; const beads = {};                                               // words in fire, by key
    return {
      gl, size, pano, lp, lc, get ln() { return ln; }, maxPoint,
      setBeads(key, b) { let o = beads[key]; if (!o) { o = beads[key] = { vao: gl.createVertexArray(), buf: gl.createBuffer() }; gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ARRAY_BUFFER, o.buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); } gl.bindBuffer(gl.ARRAY_BUFFER, o.buf); gl.bufferData(gl.ARRAY_BUFFER, b.pts, gl.STATIC_DRAW); o.n = b.n; gl.bindVertexArray(null); },
      /* st: {t, cam:{x,y,z,yaw,f,sx,sy}, shells:[..with age], sky:{...}, words:[...], shades:[...], people} */
      draw(st) {
        const list = st.shells, cw = canvas.width, ch = canvas.height; lights(list); gl.bindVertexArray(none); gl.disable(gl.DEPTH_TEST);
        // 1. sparks
        gl.bindFramebuffer(gl.FRAMEBUFFER, fire.f); gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        const live = list.filter(s => s.age > -s.up && s.age < s.kin.last);
        if (live.length) {
          let u = common(rib, st, cw, ch); for (const s of live) { kin(u, s, st.wind); if (s.age < .9) { gl.uniform1f(u.uMode, 1); gl.uniform1f(u.uSeg, 10); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 22, 4); } if (s.age > 0) { const seg = s.kin.trail > 2 ? 16 : s.kin.trail > .6 ? 9 : 4; gl.uniform1f(u.uMode, 0); gl.uniform1f(u.uSeg, seg); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, seg * 2 + 2, Math.round(s.kin.n * (st.thin || 1))); } }
          u = common(dot, st, cw, ch); gl.uniform1f(u.uMax, Math.min(maxPoint, 420)); for (const s of live) { kin(u, s, st.wind); gl.uniform1f(u.uPops, s.kin.crackle ? 11 : 0); if (s.age < .4) { gl.uniform1f(u.uMode, 1); gl.drawArrays(gl.POINTS, 0, 1); } if (s.age > 0) { gl.uniform1f(u.uMode, 0); gl.drawArrays(gl.POINTS, 0, s.kin.n * (s.kin.crackle && s.age > s.kin.life * .7 ? 12 : 1)); } }
        }
        if (st.world) { const u = common(lan, st, cw, ch); gl.uniform1f(u.uWorld, 1); gl.uniform1f(u.uDrip, 0); for (const w of st.world) { const b = beads[w.key]; if (!b) continue; gl.bindVertexArray(b.vao); gl.uniform4f(u.uAt, 0, 0, w.k, 0); gl.uniform4f(u.uL, w.lit, w.gone == null ? -99 : w.gone, 1, 0); gl.uniform3fv(u.uWo, w.at); gl.uniform3f(u.uWx, w.dx, 0, w.dz); gl.uniform1f(u.uPx, w.px); gl.uniform3fv(u.uCol, w.col); gl.uniform1f(u.uDim, 1); gl.drawArrays(gl.POINTS, 0, b.n); } gl.bindVertexArray(none); }
        // 2. smoke
        gl.bindFramebuffer(gl.FRAMEBUFFER, smoke.f); gl.viewport(0, 0, smoke.w, smoke.h); gl.clear(gl.COLOR_BUFFER_BIT); const puffs = list.filter(s => s.age > 0 && s.age < 26);
        if (puffs.length) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const u = common(smk, st, smoke.w, smoke.h); bind(0, noise); gl.uniform1i(u.uNoise, 0); gl.uniform3fv(u.uAmb, st.sky.amb); for (const s of puffs) { kin(u, s, st.wind); gl.uniform1f(u.uHaze, .5 * (s.kin.puff || 1) * (s.haze == null ? 1 : s.haze)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 12); } }
        // 3. glow
        gl.disable(gl.BLEND); let u; const pass = (p, src, dst, x, y) => { u = common(p, st, 1, 1); gl.uniform1i(u.uT, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h); bind(0, src.t); gl.uniform2f(u.uD2, x, y); gl.drawArrays(gl.TRIANGLES, 0, 3); };
        const lit = live.length || st.world && st.world.length; if (lit || !dark) { pass(down, fire, ga, 1 / fire.w, 1 / fire.h); pass(down, ga, wa, 1 / ga.w, 1 / ga.h); pass(blur, ga, gb, 1 / ga.w, 0); pass(blur, gb, ga, 0, 1 / ga.h); for (const k of [1, 1.7, 2.6]) { pass(blur, wa, wb, k / wa.w, 0); pass(blur, wb, wa, 0, k / wa.h); } dark = !lit; }
        // 4. the picture
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); u = common(main, st, cw, ch); const k = st.sky; [fire.t, ga.t, wa.t, smoke.t, pano(st.place), pano(st.place2 || st.place), noise].forEach((t, i) => bind(i, t)); ['uFire', 'uGlow', 'uWide', 'uSmoke', 'uPano', 'uPano2', 'uNoise'].forEach((n, i) => gl.uniform1i(u[n], i));
        gl.uniform3fv(u.uZen, k.zen); gl.uniform3fv(u.uMid, k.mid); gl.uniform3fv(u.uHor, k.hor); gl.uniform3fv(u.uSun, k.sun); gl.uniform3fv(u.uDeep, k.deep); gl.uniform3fv(u.uMoon, k.moon); gl.uniform4f(u.uSky, k.sunAz, k.stars, k.moonOn, k.cloud); gl.uniform1f(u.uPhase, k.phase); gl.uniform1f(u.uTime, st.sea); gl.uniform1f(u.uMix, st.mix || 0); gl.uniform1f(u.uDark, k.lamps); gl.uniform1f(u.uWave, k.wave); gl.uniform1f(u.uGrain, .012); gl.uniform2f(u.uBusy, live.length || st.world && st.world.length ? 1 : 0, puffs.length ? 1 : 0); gl.uniform1f(u.uSoft, st.soft || 0); gl.uniform1f(u.uRefl, k.refl); gl.uniform1f(u.uGround, k.ground);
        const sh = new Float32Array(20), sv = new Float32Array(5); (st.shades || []).slice(0, 5).forEach((s, i) => { sh[i * 4] = (s.x + s.w / 2) * D; sh[i * 4 + 1] = ch - (s.y + s.h / 2) * D; sh[i * 4 + 2] = (s.w / 2 + 22) * D; sh[i * 4 + 3] = (s.h / 2 + 22) * D; sv[i] = s.v; }); gl.uniform4fv(u.uSh, sh); gl.uniform1fv(u.uShade, sv);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (st.people) st.people(gl, st, common, noise, cw, ch);
        // 5. words in fire
        if (st.words && st.words.length) { gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); u = common(lan, st, cw, ch); gl.uniform1f(u.uWorld, 0); for (const w of st.words) { const b = beads[w.key]; if (!b) continue; gl.bindVertexArray(b.vao); gl.uniform4f(u.uAt, w.x * D, w.y * D, w.k * D, 0); gl.uniform4f(u.uL, w.lit, w.gone == null ? -99 : w.gone, w.flick, 0); gl.uniform1f(u.uPx, w.px * D); gl.uniform3fv(u.uCol, w.col); gl.uniform1f(u.uDim, w.dim == null ? 1 : w.dim); gl.uniform3f(u.uWo, 0, 0, 0); gl.uniform1f(u.uDrip, 0); gl.drawArrays(gl.POINTS, 0, b.n); if (w.flick > .02 && w.key !== 'fuse') { gl.uniform1f(u.uDrip, D); gl.uniform1f(u.uDim, w.flick); gl.drawArrays(gl.POINTS, 0, b.n); } } gl.bindVertexArray(null); }
        gl.disable(gl.BLEND);
      },
      spot(x, y, dist, cam) { // window point -> place in the air, dist metres away
        const nx = x / W * 2 - 1, ny = 1 - y / H * 2, q = [(nx - cam.sx) * W / H / cam.f, (ny - cam.sy) / cam.f], c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); return [cam.x + (c * q[0] + s) * dist, cam.y + q[1] * dist, cam.z + (s * q[0] - c) * dist]; },
      see(p, cam) { const c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), x = p[0] - cam.x, y = p[1] - cam.y, z = p[2] - cam.z, w = s * x - c * z; return [((c * x + s * z) * cam.f * H / W / w + cam.sx + 1) * W / 2, (1 - (y * cam.f / w + cam.sy)) * H / 2, w]; },
      get W() { return W; }, get H() { return H; },
    };
  }
})();
