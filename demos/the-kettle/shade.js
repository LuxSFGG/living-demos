/* shade.js - every shader of the world: the waves, the sky, the water, the tower and rock, the spray, the beam and the final picture. */
(() => {
  'use strict';
  const HEAD = `precision highp float;precision highp int;precision highp sampler2D;
uniform mat4 uVP;uniform vec3 uEye;uniform float uT,uStorm,uFlash,uLamp,uAmb;uniform vec2 uWind;
uniform vec3 uZen,uHor,uSun,uSunDir,uBeamCol;uniform vec4 uBeam;            // uBeam: direction (x,y,z) and brightness
uniform sampler2D uNoise;uniform float uVis,uWatch;uniform vec3 uBolt;
const vec3 LAMP=vec3(0.,46.2,0.);
float sat(float x){return clamp(x,0.,1.);}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// how much of the turning beam falls on a point: a fan that is narrow sideways and tall
float beamAt(vec3 p){vec2 v=p.xz;float d=length(v)+1e-3;vec2 b=normalize(uBeam.xz);float c=(v.x*b.y-v.y*b.x)/d,w=.045+.055*uWatch+1.6/d;return uBeam.w*exp(-c*c/(w*w))*ss(16.,70.,d)*exp(-d/420.);}
// the light of the sky from one direction, without clouds in detail
vec3 dome(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*5.));float s=max(dot(d,uSunDir),0.);c+=uSun*(pow(s,5.)*.22+pow(s,3.)*1.5*exp(-h*15.));return c;}
vec3 bolt(vec3 d){float s=max(dot(d,uBolt),0.);return vec3(.75,.85,1.)*uFlash*(pow(s,5.)*.9+pow(s,40.)*1.6+.05);}
vec3 haze(vec3 c,vec3 p){float d=length(p-uEye);vec3 r=(p-uEye)/max(d,1e-3);float f=1.-exp(-pow(d/uVis,1.25));return mix(c,dome(vec3(r.x,.03,r.z))+bolt(r)*.5,f);}
`;
  const S = window.Shade = { HEAD };
  S.full = `out vec2 vUV;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUV=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;

  // ---------- the waves: a sum of real sea waves over one repeating square, with their slopes and how far they fold over ----------
  S.waves = n => `precision highp float;in vec2 vUV;uniform vec4 uW[${n}];uniform vec2 uD[${n}];uniform float uChop;layout(location=0)out vec4 A;layout(location=1)out vec4 B;
void main(){vec3 d=vec3(0.);vec2 s=vec2(0.);float xx=0.,zz=0.,xz=0.;
for(int i=0;i<${n};i++){vec4 w=uW[i];vec2 D=uD[i];float t=6.2831853*dot(w.xy,vUV)+w.z,sn=sin(t),cs=cos(t),a=w.w,k=length(D);vec2 e=D/k;
d.y+=a*cs;d.xz-=e*a*sn*uChop;s-=D*a*sn;float q=k*a*cs*uChop;xx-=e.x*e.x*q;zz-=e.y*e.y*q;xz-=e.x*e.y*q;}
float J=(1.+xx)*(1.+zz)-xz*xz;A=vec4(d,J);B=vec4(s/vec2(max(.35,1.+xx),max(.35,1.+zz)),J,0.);}`;
  // foam is born where a crest folds, and dies slowly
  S.foam = `precision highp float;in vec2 vUV;uniform sampler2D uOld,uA,uB;uniform float uFade,uGain;out vec4 o;
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
void main(){vec2 f=texture(uOld,vUV).rg*uFade;float a=texture(uA,vUV).w,b=texture(uB,vUV).w;o=vec4(max(f,vec2(ss(.86,.28,a),ss(.80,.28,b))*uGain),0.,1.);}`;

  // ---------- sky ----------
  S.sky = HEAD + `in vec2 vUV;uniform mat4 uInv;uniform float uClear;uniform vec3 uMoonDir;out vec4 o;
void main(){vec4 q=uInv*vec4(vUV*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-uEye);vec3 c=dome(d);float h=max(d.y,.0);
 vec2 p=d.xz/(h+.16);vec2 w=uWind*uT*.012;
 float n1=texture(uNoise,p*.085+w*.4).r,n2=texture(uNoise,p*.21+w*.8+n1*.16).g,n3=texture(uNoise,p*.55+w*1.5+n2*.05).r;
 float n=(n1*.50+n2*.34+n3*.18-.5)*1.35+.5;
 float cover=ss(.62-.34*uStorm,.78-.18*uStorm,n);                                    // clouds
 float lump=ss(.72,.34,n),under=ss(.30,.75,n1+n3*.25-.1);vec3 dark=mix(uZen*.35,uHor*.62,lump*lump)*(.55+.75*under);
 float glow=pow(max(dot(d,uSunDir),0.),3.);dark+=uSun*glow*lump*(.25+.9*exp(-h*7.));
 float mo=max(dot(d,uMoonDir),0.);
 float st=0.;if(uClear>.02){vec2 g=vec2(atan(d.x,-d.z)*46.,d.y*52.);vec2 id=floor(g),f=fract(g)-.5;float r=hash(id);vec2 j=vec2(hash(id+3.1),hash(id+7.7))*.7-.35;st=step(.80,r)*ss(.13*(r-.6)*2.4,.0,length(f-j))*(.35+1.4*pow(hash(id+1.7),4.))*(.75+.25*sin(uT*(1.+3.*r)+r*90.));}
 c+=vec3(.9,.95,1.)*st*uClear*ss(.0,.25,h)*(1.-cover);
 vec3 moon=vec3(1.,.96,.86)*(ss(.99962,.99974,mo)*(1.7-.8*texture(uNoise,d.xy*6.).r)+pow(mo,900.)*.35+pow(mo,40.)*.05);
 c+=moon*uClear*(1.-cover*.9);
 c=mix(c,dark,cover*(.45+.5*uStorm)*ss(.0,.09,d.y));
 c+=bolt(d)*(.35+1.5*ss(.75,.3,n));
 float fl=ss(.0,.07,h);c=mix(dome(vec3(d.x,.03,d.z))+bolt(d)*.5,c,mix(fl,1.,uClear*.8));
 o=vec4(c,1.);}`;

  // ---------- the water ----------
  const TILE = `uniform sampler2D uDA,uDB,uSA,uSB,uFoam,uRockMap;const float LA=236.,LB=43.;`;
  S.seaV = HEAD + TILE + `layout(location=0)in vec2 a;uniform vec3 uFan;out vec3 vP;out vec2 vG;out float vH;
void main(){float r=.6*exp(a.y*9.),ang=uFan.x+a.x*min(3.1416,uFan.y+(.6+8.*uStorm)/r);vec2 g=uEye.xz+r*vec2(sin(ang),-cos(ang));vG=g;float sp=r*uFan.z;
 float la=max(0.,log2(sp*256./LA)),lb=max(0.,log2(sp*256./LB));
 vec3 d=textureLod(uDA,g/LA,la).xyz+textureLod(uDB,g/LB,lb).xyz*ss(6.,3.,lb);
 float rh=textureLod(uRockMap,g/96.+.5,0.).r*24.-12.,near=ss(-9.,-1.,rh)*step(max(abs(g.x),abs(g.y)),47.);d.xz*=1.-near*.7;d.y=mix(d.y,d.y*.75+.8*uStorm,near);
 vP=vec3(g.x+d.x,d.y,g.y+d.z);vH=d.y;gl_Position=uVP*vec4(vP,1.);}`;
  S.seaF = HEAD + TILE + `in vec3 vP;in vec2 vG;in float vH;uniform float uHs,uMoon;uniform vec3 uMoonDir;out vec4 o;
void main(){vec3 V=uEye-vP;float D=length(V);V/=D;
 vec2 rg=vG*.21+uWind*uT*.35,rh2=vG*.47-uWind.yx*uT*.22;float e=1./256.;
 vec2 rip=vec2(texture(uNoise,rg*.5+vec2(e,0.)).r-texture(uNoise,rg*.5-vec2(e,0.)).r,texture(uNoise,rg*.5+vec2(0.,e)).r-texture(uNoise,rg*.5-vec2(0.,e)).r)+.7*vec2(texture(uNoise,rh2*.5+vec2(e,0.)).g-texture(uNoise,rh2*.5-vec2(e,0.)).g,texture(uNoise,rh2*.5+vec2(0.,e)).g-texture(uNoise,rh2*.5-vec2(0.,e)).g);
 vec2 s=texture(uSA,vG/LA).xy+texture(uSB,vG/LB).xy*1./(1.+D*.006)+rip*(1.4+3.4*uStorm)/(1.+D*.02);
 vec3 N=normalize(vec3(-s.x,1.,-s.y));float nv=max(dot(N,V),.0);
 float rough=.10+.16*uStorm+min(D*.0006,.25);
 float F=.02+.98*pow(1.-max(nv,.02),5.)/(1.+rough*5.);
 vec3 R=reflect(-V,N);R.y=abs(R.y)*.92+.03;R=normalize(R);
 vec3 refl=dome(R)*.92+bolt(R)*.6;
 float bl=beamAt(vP);vec3 Lv=normalize(LAMP-vP);
 // light coming through the top of a wave: bottle green
 float thick=sat((vH/max(uHs,.6))*.8+.25),back=pow(sat(dot(-V,normalize(vec3(Lv.x,.05,Lv.z)))*.5+.5),3.);
 vec3 green=vec3(.030,.235,.185);
 vec3 body=vec3(.004,.022,.026)*(uAmb*2.2+.15)+green*thick*thick*(dome(vec3(0.,.6,0.))*.55+uHor*.22*pow(1.-nv,2.)+uBeamCol*bl*(.35+2.2*back)+bolt(vec3(0.,1.,0.))*1.2);
 vec3 c=mix(body,refl,F);
 // glints: the lamp itself, the beam, the moon
 vec3 H=normalize(Lv+V);float nh=max(dot(N,H),0.),pw=2./(rough*rough);
 c+=uBeamCol*(uLamp*.16*pow(nh,pw*2.2)+bl*(1.5*pow(nh,pw*.8)+.10*pow(nh,pw*.12)))*(.4+F*1.2);
 c+=uBeamCol*uWatch*bl*(.035+.9*pow(nh,60.)*ss(.45,.75,texture(uNoise,vG*.17+uT*.01).b))*(1.-.6*uStorm);
 vec3 Hm=normalize(uMoonDir+V);c+=vec3(1.,.95,.84)*uMoon*pow(max(dot(N,Hm),0.),1./(rough*rough)*2.)*.8;
 // foam
 vec2 f2=texture(uFoam,vG/LA).rg;float fb=texture(uFoam,vG/LB).g;
 float lace=texture(uNoise,vG*.085+texture(uSB,vG/LB).xy*.02).b,fine=texture(uNoise,vG*.31).b;
 vec2 wd=normalize(uWind);vec2 sg=vec2(dot(vG,wd)*.012,dot(vG,vec2(-wd.y,wd.x))*.11);float streak=texture(uNoise,sg+texture(uNoise,vG*.01).r*.12).r;
 float rock=texture(uRockMap,vG/96.+.5).r*24.-12.,inR=step(max(abs(vG.x),abs(vG.y)),47.);
 float shore=ss(-7.5,-.5,rock-vP.y*.35)*inR*(.35+.65*uStorm);
 float f=f2.r*.95+fb*.55*(1.-ss(120.,500.,D))+ss(.50,.78,streak)*.40*uStorm+shore*1.15;
 float m=ss(1.02-f,1.3-f*.8,lace*.62+fine*.38);m=max(m,sat(f-.85)*.9);
 float dif=.55+.45*N.y;
 vec3 lit=dome(vec3(0.,.7,.2))*2.3+uHor*.75*uAmb+uBeamCol*(bl*1.5+uLamp*.05/(1.+dot(vP,vP)*.0006))+bolt(vec3(0.,1.,0.))*2.+uMoon*vec3(.10,.11,.12);
 c=mix(c,lit*dif*vec3(.86,.93,.92),m*.93);
 o=vec4(haze(c,vP),1.);}`;

  // ---------- tower and rock ----------
  S.solidV = HEAD + `layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec4 m;out vec3 vP,vN;out vec4 vM;void main(){vP=a;vN=n;vM=m;gl_Position=uVP*vec4(a,1.);}`;
  // m: material, u (metres round), v (height), extra.  0 white stone, 1 granite, 2 iron, 3 glass, 4 lens, 5 rock, 6 copper dome, 7 red door, 8 brass
  S.solidF = HEAD + `in vec3 vP,vN;in vec4 vM;uniform float uWin[8];uniform vec4 uCut;uniform float uHs,uTurn;uniform sampler2D uDA;out vec4 o;
float line(float x,float w){float f=abs(fract(x)-.5);return ss(.5-w,.5,f);}
void main(){vec3 N=normalize(vN),V=normalize(uEye-vP);float id=floor(vM.x+.5);vec3 al=vec3(.5);float gl=.25,em=0.;vec3 E=vec3(0.);float wet=.35+.65*uStorm;
 if(uCut.x>.5&&vP.y<40.1&&vP.y>5.65&&(id<2.5||id>6.5&&id<7.5)){float rw=floor(vP.y/1.15),b=floor(vM.y/2.1+mod(rw,2.)*.5);if(rw*1.15+(id>1.5?2.:hash(vec2(b,rw))*5.)>uCut.y)discard;}
 vec2 uv=vM.yz;float g1=texture(uNoise,uv*.09).r,g2=texture(uNoise,uv*.31+.3).g,g3=texture(uNoise,vec2(uv.x*.22,uv.y*.018)).r;
 if(id<1.5){float ch=1.15,row=floor(uv.y/ch),bx=uv.x/2.1+mod(row,2.)*.5;float jy=line(uv.y/ch,.035),jx=line(bx,.022);float j=max(jy,jx);float bv=hash(vec2(floor(bx),row));
  vec3 white=vec3(.80,.79,.73)*(.86+.18*bv),stone=vec3(.29,.28,.265)*(.7+.55*bv)*(.75+.5*g2);
  float peel=ss(.52,.62,g1*.55+g2*.35+.22*ss(16.,5.,uv.y)-.03);if(id>.5)peel=1.;
  al=mix(white,stone,peel);al*=1.-j*(.28+.25*peel);
  float drip=ss(.5,.75,g3)*ss(41.5,30.,uv.y);al=mix(al,al*vec3(.62,.47,.32),drip*.55);              // rust and rain marks
  al*=mix(1.,.55+.45*g1,.5);
  float weed=ss(10.5+g1*3.,6.5,uv.y);al=mix(al,vec3(.035,.05,.028)*(.6+g2),weed*.85);
  vec3 T=vec3(-N.z,0.,N.x);N=normalize(N+(g2-.5)*.28*T+vec3(0.,(texture(uNoise,uv*.31+vec2(.3,.307)).g-g2)*2.2,0.)-vec3(0.,jy*.12,0.));gl=.35+.4*wet;
  // windows: a deep reveal, four panes, a light that can be put out
  for(int k=0;k<8;k++){vec2 c;float hh=1.05;if(k<4)c=vec2(0.,float(k));else c=vec2(1.,float(k-4));float wy=36.6-c.y*8.7,wa=k<4?.30:-1.02;
   float R=length(vP.xz),a=atan(vP.x,vP.z)-wa;vec2 q=vec2(a*R,vP.y-wy);if(abs(q.x)<1.1&&abs(q.y)<1.7){vec2 b=abs(q)-vec2(.52,.92);float dw=max(b.x,b.y);
    float fr=1.-ss(.0,.05,abs(dw-.14)-.13);al=mix(al,vec3(.36,.35,.33),fr*.9);
    if(dw<0.){vec2 pq=q+V.xy/max(V.z*cos(wa)+V.x*sin(wa),.35)*-.18;float bar=min(abs(pq.x),min(abs(pq.y-.28),abs(pq.y+.28)));float on=uWin[k];
     float in1=step(max(abs(pq.x)-.5,abs(pq.y)-.9),0.);float pane=ss(.022,.05,bar)*in1;
     float room=.55+.6*ss(-.9,.7,pq.y)*(.7+.5*texture(uNoise,pq*.25+float(k)*.37).r)-.35*ss(.12,.42,abs(pq.x))*step(pq.y,.55);
     al=mix(vec3(.05),vec3(.02,.025,.03),pane);gl=mix(.3,1.,pane);E=vec3(1.,.55,.19)*on*room*pane*2.5+vec3(1.,.5,.2)*on*(1.-pane)*.10;N=normalize(vec3(vP.x,0.,vP.z));}
    else E=vec3(1.,.52,.18)*uWin[k]*.22*exp(-dw*4.);}}
 }else if(id<2.5){al=vec3(.055,.06,.062);gl=.6;}
 else if(id<3.5){}
 else if(id<4.5){float r=abs(fract(uv.y*5.)-.5);al=vec3(.2,.24,.22);float face=pow(sat(dot(normalize(vec3(uBeam.x,0.,uBeam.z)),normalize(vec3(V.x,0.,V.z)))),18.)+pow(sat(dot(-normalize(vec3(uBeam.x,0.,uBeam.z)),normalize(vec3(V.x,0.,V.z)))),18.);
  E=uBeamCol*uLamp*(1.6+2.4*ss(.1,.5,r)+30.*face);gl=1.;}
 else if(id<5.5){float n=texture(uNoise,vP.xz*.07+vP.y*.05).r,n2=texture(uNoise,vP.xy*.12+vP.z*.03).g,n3=texture(uNoise,vP.zy*.33+vP.x*.1).r;vec3 nb=vec3(n2-.5,n-.5,n3-.5);N=normalize(N+nb*.9);
  al=mix(vec3(.045,.046,.045),vec3(.13,.125,.112),ss(.35,.75,n*.6+n3*.5));al=mix(al,vec3(.03,.045,.016),ss(3.,.0,vP.y+n2*2.-1.)*.8);
  float run=ss(.55,.72,texture(uNoise,vec2(atan(vP.x,vP.z)*3.2+n*.2,vP.y*.05+uT*.10)).b)*uStorm*ss(5.5,1.5,vP.y);al=mix(al,vec3(.62,.68,.67),run*.6*n2);gl=.75*wet+.1;}
 else if(id<6.5){al=mix(vec3(.10,.16,.14),vec3(.17,.10,.06),ss(.45,.7,g1));gl=.6;}
 else if(id<7.5){al=vec3(.36,.045,.03)*(.8+.4*g2);gl=.4;}
 else{al=vec3(.5,.33,.1);gl=.9;}
 float up=N.y*.5+.5;vec3 amb=mix(dome(normalize(vec3(N.x,.05,N.z)))*.55,dome(vec3(N.x*.4,.8,N.z*.4)),up)*1.25+dome(normalize(vec3(N.x,.12,N.z)))*.8+bolt(N)*1.1;
 float ao=id<1.5?1.-.55*ss(3.,.0,41.2-vP.y)*step(vP.y,41.2):1.;
 vec3 toL=LAMP-vP;float dl=length(toL);vec3 lampL=uBeamCol*uLamp*sat(dot(N,toL/dl)*.8+.2)*9./(9.+dl*dl);if(id<1.5&&vP.y<41.)lampL*=0.;
 float bl=beamAt(vP);
 vec3 c=al*(amb*ao+lampL+uBeamCol*bl*.8);
 // the glow of the spray round it, when the beam goes by
 vec3 b3=normalize(vec3(uBeam.x,0.,uBeam.z));float sweep=pow(abs(dot(b3,normalize(vec3(N.x,.0001,N.z)))),6.);c+=al*uBeamCol*uBeam.w*sweep*.10*uStorm*ss(10.,40.,vP.y);
 float fr=pow(1.-sat(dot(N,V)),5.);vec3 R=reflect(-V,N);R.y=abs(R.y);c+=(dome(R)+bolt(R)*.6)*(.03+.5*fr)*gl;
 if(id>2.5&&id<3.5){float a=.12+.5*fr;o=vec4((dome(R)*.6+uBeamCol*uLamp*.06)*1.,a);return;}
 c+=E;o=vec4(id>3.5&&id<4.5?c:haze(c,vP),1.);}`;

  // ---------- gulls: they go round the tower on quiet nights and in the morning, and flash white when the beam passes them ----------
  S.gullV = HEAD + `out vec3 vP;out vec2 vW;
const vec2 Q[12]=vec2[12](vec2(.05,.20),vec2(.05,-.15),vec2(.50,.27),vec2(.50,.27),vec2(.05,-.15),vec2(.50,-.05),vec2(.50,.27),vec2(.50,-.05),vec2(1.,-.14),vec2(0.,.44),vec2(.085,.05),vec2(0.,-.46));
void main(){float id=float(gl_InstanceID),r=hash(vec2(id,3.7)),r2=hash(vec2(id,9.1));int n=gl_VertexID%12;float side=gl_VertexID<12?1.:-1.;vec2 q=Q[n];
 float R=9.+15.*r,dir=id<5.?1.:-1.,w=dir*(6.5+2.*r2)/R,a=r2*6.28+uT*w,beat=ss(-.1,.5,sin(uT*(.35+.3*r)+r2*40.)),f=.20+beat*sin(uT*(9.+3.*r)+r*6.)*.62;
 vec3 up=normalize(vec3(-cos(a)*.42,1.,-sin(a)*.42)),fw=vec3(-sin(a),0.,cos(a))*dir,rt=normalize(cross(fw,up));up=cross(rt,fw);
 float x=q.x,z=min(x,.5)*sin(f)+max(x-.5,0.)*sin(f*1.25-.35);if(n>8)z=-.02;
 vec3 c=vec3(cos(a)*R,20.+27.*fract(r*7.3)+1.4*sin(uT*.31+r*9.),sin(a)*R);vP=c+(rt*x*cos(f*.7)*side+fw*q.y+up*z)*1.25*(1.-ss(.42,.62,uStorm));vW=vec2(n>8?0.:x,z);gl_Position=uVP*vec4(vP,1.);}`;
  S.gullF = HEAD + `in vec3 vP;in vec2 vW;out vec4 o;void main(){vec2 v=vP.xz;float d=length(v);vec2 b=normalize(uBeam.xz);float k=(v.x*b.y-v.y*b.x)/d,lit=uBeam.w*exp(-k*k*26.)*ss(16.,34.,vP.y);
 vec3 al=vec3(.80,.81,.80)*(1.-.75*ss(.80,.92,vW.x));vec3 c=al*(dome(vec3(0.,.5,.3))*1.7+dome(normalize(vec3(vP.x,2.,vP.z)))*.5+uHor*.5+uBeamCol*(lit*2.6+uLamp*3./(9.+dot(vP-LAMP,vP-LAMP))));o=vec4(haze(c,vP),1.);}`;

  // ---------- what is out there: flat pictures standing on the water, lit by the lamp when it finds them ----------
  S.thingV = HEAD + `uniform vec4 uAt,uSpan;uniform vec2 uCell;out vec2 vU,vQ;out vec3 vP;out float vH;void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vQ=v;vU=(uCell+vec2(v.x*.5+.5,.5-v.y*.5)*.992+.004)/vec2(3.,4.);vec2 q=vec2(v.x*uSpan.x,uSpan.y+v.y*uSpan.x*.8333)*uAt.w;float c=cos(uSpan.z),s=sin(uSpan.z);q=mat2(c,s,-s,c)*q;vH=q.y;vec2 f=normalize(uEye.xz-uAt.xz);vP=vec3(uAt.x+f.y*q.x,uAt.y+q.y,uAt.z-f.x*q.x);gl_Position=uVP*vec4(vP,1.);}`;
  S.thingF = HEAD + `in vec2 vU,vQ;in vec3 vP;in float vH;uniform sampler2D uTex;uniform float uLit;uniform vec4 uSig,uSpan;out vec4 o;void main(){vec4 k=texture(uTex,vU);float a=ss(.35,.75,k.a);vec3 l=texture(uTex,vU+vec2(0.,.5)).rgb;l=pow(l,vec3(2.2));vec3 key=pow(k.rgb,vec3(2.2))/.8+vec3(.060,.030,.024)*step(20.,uSpan.x);
 // the water laps up and down along it, with a lip of foam
 float lap=(texture(uNoise,vec2(vQ.x*.55+uT*.018,uT*.03)).r-.36)*1.5+(texture(uNoise,vec2(vQ.x*2.1,uT*.09)).g-.5)*.5,wl=vH-lap*(.45+.75*uStorm);a*=ss(-.05,.12,wl);
 float b=max(beamAt(vP)*2.6,uLit*uBeam.w);vec3 c=key*uBeamCol*b*1.5+(key*.35+l.r*.5)*(dome(vec3(0.,.6,0.))*2.4+uHor*.9+bolt(vec3(0.,1.,0.))*2.)+vec3(1.,.70,.36)*l.g*2.*1.6;
 c=mix(c,(uBeamCol*b*1.3+dome(vec3(0.,.6,0.))*2.6+uHor*.6)*.8,ss(.42,.08,wl)*.85);
 c=haze(c,vP);vec2 d=(vQ-uSig.xy)*vec2(1.,.83);float g=uSig.w*(.0016/(dot(d,d)+.0009)+.05*exp(-dot(d,d)*20.));if(a<.02&&g<.004)discard;c=c*a+vec3(1.,.93,.78)*g;o=vec4(c,max(a,min(g,.0)));}`;

  // ---------- spray ----------
  S.sprayV = HEAD + `layout(location=0)in vec4 s;layout(location=1)in vec4 q;uniform vec4 uBurst[4],uCut;uniform vec2 uPx;out vec2 vC;out vec4 vL;flat out float vK;out float vZ;
void main(){int b=int(q.w);vec4 B=uBurst[b];float t=B.x-s.w*.55*B.y,ok=step(0.,t);t=max(t,0.);
 float phi=B.z+(s.x-.5)*(1.5+.9*B.w)*(1.+.0*q.x);float core=exp(-pow((s.x-.5)*2.6,2.));
 float R=17.+3.*sin(phi*3.)+(q.x-.5)*7.;vec3 p=vec3(sin(phi)*R,-1.,-cos(phi)*R);
 float up=B.y*(5.+25.*pow(s.y,1.6)*core+5.*q.y);vec2 inw=-vec2(sin(phi),-cos(phi))*(1.5+4.*q.z)*B.y;
 float k=.42,ek=(1.-exp(-k*t))/k;p.y+=up*ek-3.1*t*t*(.65+.35*q.x);p.xz+=inw*ek*1.3+uWind*(t*2.1+t*t*1.25)*(.4+.6*s.z);
 vec2 pr=p.xz;float rr=length(pr);float keep=6.4+2.*s.z;if(rr<keep&&p.y<42.)p.xz=pr/max(rr,.1)*keep;                                     // it goes round the tower, not through it
 float life=2.2+2.6*s.y+1.4*q.y,a=t/life;float size=(1.1+2.4*q.y+t*(1.6+1.7*s.z))*(.65+.5*B.y);
 float al=ss(0.,.07,a)*pow(max(1.-a,0.),1.35)*ok*ss(-3.,1.,p.y)*min(B.y*1.3,1.);if(uCut.x>.5)al*=mix(1.,ss(-1.,-8.,p.z),ss(40.,20.,uCut.y));al*=ss(6.,24.,length(p-uEye));if(al<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec4 c=uVP*vec4(p,1.);vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float r=q.x*6.28+t*(q.y-.5)*.7;vC=v;vec2 w=mat2(cos(r),-sin(r),sin(r),cos(r))*v;float st=1.+.5*exp(-t*1.2);
 c.xy+=vec2(w.x,w.y*st)*size*uPx;gl_Position=c;vZ=c.w;vK=floor(q.z*3.999);
 float bl=0.;vec3 toL=p-LAMP;{vec3 bd=normalize(uBeam.xyz);float sd=dot(toL,bd);vec3 e=toL-bd*sd;float w2=2.5+abs(sd)*.10;bl=exp(-dot(e,e)/(w2*w2))*3.2+exp(-dot(toL,toL)/120.)*.9;}
 vec3 L=dome(vec3(0.,.6,0.))*2.+uHor*1.5+dome(vec3(uSunDir.x,.1,uSunDir.z))*.35+uBeamCol*bl*uLamp+bolt(vec3(0.,1.,0.))*2.4+vec3(1.,.5,.18)*.05*ss(12.,5.,rr);
 L*=.62+.5*ss(-2.,22.,p.y);vL=vec4(mix(L,dome(vec3(0.,.03,-1.)),1.-exp(-pow(vZ/uVis,1.25))),al);}`;
  S.sprayF = `precision highp float;in vec2 vC;in vec4 vL;flat in float vK;in float vZ;uniform sampler2D uPuff,uDepth;uniform vec2 uNF,uHalf;out vec4 o;
void main(){vec2 u=(vC*.5+.5)*.5+vec2(mod(vK,2.),floor(vK*.5))*.5;float a=texture(uPuff,u).r;float z=texture(uDepth,gl_FragCoord.xy/uHalf).r*2.-1.;float d=2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));a*=vL.a*clamp((d-vZ)*.35+.15,0.,1.);if(a<.003)discard;o=vec4(vL.rgb*a,a);}`;

  // ---------- shadows the words throw, away from the lamp ----------
  S.maskV = `uniform vec4 uRect;out vec2 vUV;uniform vec2 uLean;void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1);vUV=vec2(v.x,1.-v.y);vec2 p=uRect.xy+v*uRect.zw;gl_Position=vec4(p,0.,1.);}`;
  S.maskF = `precision highp float;in vec2 vUV;uniform sampler2D uTex;uniform float uA;out vec4 o;void main(){o=vec4(texture(uTex,vUV).a*uA);}`;
  S.shaft = `precision highp float;in vec2 vUV;uniform sampler2D uMask;uniform vec2 uLampS;uniform float uSeed;out vec4 o;
void main(){vec2 d=uLampS-vUV;float l=length(d);vec2 st=d/l*min(l,.62)/22.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 p=vUV+st*j;float s=0.,w=1.;for(int i=0;i<22;i++){s=max(s,texture(uMask,p).r*w);p+=st;w*=.955;}o=vec4(texture(uMask,vUV).r,s,0.,1.);}`;

  // ---------- light that spills round bright things ----------
  S.down = `precision highp float;in vec2 vUV;uniform sampler2D uTex;uniform vec2 uStep;uniform float uCutoff;out vec4 o;
void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 k=vec2(float(i&1),float(i>>1))*2.-1.;vec3 t=min(texture(uTex,vUV+k*uStep).rgb,vec3(24.));c+=t;}c*=.25;float b=max(c.r,max(c.g,c.b));o=vec4(c*max(b-uCutoff,0.)/max(b,1e-4),1.);}`;
  S.up = `precision highp float;in vec2 vUV;uniform sampler2D uTex;uniform vec2 uStep;uniform float uGain;out vec4 o;
void main(){vec3 c=texture(uTex,vUV).rgb*4.;for(int i=0;i<4;i++){vec2 k=vec2(float(i&1),float(i>>1))*2.-1.;c+=texture(uTex,vUV+k*uStep).rgb*2.;}c+=texture(uTex,vUV+vec2(uStep.x*2.,0.)).rgb+texture(uTex,vUV-vec2(uStep.x*2.,0.)).rgb+texture(uTex,vUV+vec2(0.,uStep.y*2.)).rgb+texture(uTex,vUV-vec2(0.,uStep.y*2.)).rgb;o=vec4(c/16.*uGain,1.);}`;

  // ---------- the final picture ----------
  S.last = HEAD + `in vec2 vUV;uniform sampler2D uScene,uDepth,uSpray,uBloom,uShaft;uniform mat4 uInv;uniform vec2 uNF,uRes,uLampS;uniform float uRain,uGrain,uDim;uniform vec3 uScope;uniform vec4 uLee[5];uniform float uLeeA[5];out vec4 o;
vec3 film(vec3 x){x*=.92;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float ray(vec3 ro,vec3 rd,vec3 b,float zf,float dep,out float s){vec3 w=ro-LAMP;float B=dot(rd,b),D=dot(rd,w),E=dot(b,w),den=max(1.-B*B,1e-4);float t=(B*E-D)/den;s=(E-B*D)/den;
 if(t<0.){t=0.;s=E;}s=max(s,0.);vec3 q=ro+rd*t-(LAMP+b*s);float R=.5+s*.036,d=length(q)/R;float si=sqrt(den);
 float g=(exp(-d*d*2.)+.22*exp(-d*d*.22))/(R*max(si,.10));float reach=dep*zf;return g*exp(-s/210.)*ss(-R*1.2,R*1.2,reach-t)*ss(0.,1.5,s);}
void main(){vec2 uv=vUV;vec4 sh=texture(uShaft,uv);vec3 c=texture(uScene,uv).rgb;float z=texture(uDepth,uv).r*2.-1.;float dep=2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));
 vec4 q=uInv*vec4(uv*2.-1.,1.,1.);vec3 rd=q.xyz/q.w-uEye;float len=length(rd);rd/=len;vec3 fw=normalize(vec3(uVP[0][3],uVP[1][3],uVP[2][3]));float zf=1./max(dot(rd,fw),.05);
 vec4 sp=texture(uSpray,uv);c=c*(1.-sp.a)+sp.rgb;
 // the beam in the air
 float s1,s2;vec3 b=normalize(uBeam.xyz);float g1=ray(uEye,rd,b,zf,dep,s1),g2=ray(uEye,rd,normalize(vec3(-b.x,b.y,-b.z)),zf,dep,s2);
 float air=texture(uNoise,vec2(s1*.013-uT*.05,uv.y*.6+uT*.013)).r,air2=texture(uNoise,vec2(s2*.013-uT*.05,uv.y*.6-uT*.017)).r;
 air=mix(air,.5,ss(.0008,.005,fwidth(s1*.013)));air2=mix(air2,.5,ss(.0008,.005,fwidth(s2*.013)));
 float g=(g1*(.45+1.1*air)+g2*(.45+1.1*air2))*(.22+.78*uStorm);float shadow=1.-.88*sh.g*(1.-sh.r);
 vec3 beam=uBeamCol*uBeam.w*min(g,mix(9.,.16,uWatch))*mix(1.15,.13,uWatch)*shadow;
 float asp=uRes.x/uRes.y;vec2 ld=(uv-uLampS)*vec2(asp,1.);float lr=length(ld);
 vec3 halo=uBeamCol*uLamp*(.020/(lr*lr*40.+.05)*.10+.05*exp(-lr*3.2))*(.3+.7*uStorm)*shadow*(1.-uWatch);
 c+=beam+halo;
 // rain, and rain jumping off the tops of the letters
 if(uRain>.01){vec2 r=vec2(uv.x*asp,uv.y);float sl=uWind.x*.032;r.x-=r.y*sl;float a=0.;
  float r1=texture(uNoise,vec2(r.x*4.2,r.y*.13+uT*1.25)).a,r2=texture(uNoise,vec2(r.x*2.1+.37,r.y*.075+uT*.95)).a;a=ss(.80,.98,r1)*.55+ss(.84,.99,r2)*.75;
  float lee=1.-.75*sh.r;vec3 rl=dome(vec3(0.,.3,-1.))*.30+(beam+halo)*.85+bolt(vec3(0.,1.,0.))*.3;c+=rl*a*uRain*lee*ss(16.,40.,dep);
  vec2 px=vec2(0.,1./uRes.y);float above=max(texture(uShaft,uv-px*4.).r,texture(uShaft,uv-px*9.).r*.6)*(1.-sh.r);float dr=step(.72,texture(uNoise,vec2(uv.x*asp*3.1,floor(uT*14.)*.137)+uv.y*2.).a);c+=(uHor*1.2+beam)*above*dr*uRain*.9;}
 c+=texture(uBloom,uv).rgb*.22;
 // the lee: calm, dark water behind small words
 float l=0.;for(int i=0;i<5;i++){if(uLeeA[i]<=0.)continue;vec4 k=uLee[i];vec2 e=abs(uv-k.xy)-k.zw;e.x*=asp;float d2=length(max(e,0.))+min(max(e.x,e.y),0.);l=max(l,uLeeA[i]*ss(asp>1.?.36:.20,-.03,d2));}
 c=mix(c,c*mix(vec3(.27),vec3(.17,.23,.30),min(uHor.r*2.,1.))/(1.+2.2*max(c.r,max(c.g,c.b)))+vec3(.0012,.0045,.0052),l*uDim);
 if(uScope.z>.001){vec2 e=(uv-uScope.xy)*vec2(asp,1.);float r=mix(max(asp,1.)*1.2,asp<1.?asp*.46:min(.46,asp*.285),ss(0.,1.,uScope.z)),d2=length(e)-r;c*=ss(.006,-.03,d2);c+=vec3(.20,.13,.04)*ss(.012,.0,abs(d2-.012))*uScope.z*.5;}
 vec2 vg=uv-.5;c*=1.-dot(vg,vg)*.55;
 c=film(c*1.25);c=pow(c,vec3(1./2.2));float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*61.,vec2(12.9898,78.233)))*43758.5453);c+=(n-.5)*.018*uGrain;o=vec4(c,1.);}`;
})();
