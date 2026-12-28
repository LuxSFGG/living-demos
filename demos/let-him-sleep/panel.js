/* panel.js - the picture: a red lacquer panel with gold drawing, a dragon in beaten gold on top of it, black lacquer over both.
   Everything is flat: strips and one head plate, each pixel working out its own little slope and catching the light of the moon. */
window.Panel = function Panel(canvas) {
  'use strict';
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return null;
  const COMMON = `precision highp float;precision highp int;
  float h11(float n){return fract(sin(n*127.1)*43758.5453);} float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);} vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n+7.3));}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
  vec3 voro(vec2 p){vec2 n=floor(p),f=fract(p),mr,mg;float m=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+h22(n+g)*.9+.05-f;float d=dot(r,r);if(d<m){m=d;mr=r;mg=g;}}float e=8.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),r=g+h22(n+g)*.9+.05-f;if(dot(mr-r,mr-r)>1e-4)e=min(e,dot(.5*(mr+r),normalize(r-mr)));}return vec3(e,h21(n+mg),sqrt(m));}`;
  const VQ = `in vec2 a;out vec2 q;void main(){q=a;gl_Position=vec4(a*2.-1.,0,1);}`;

  /* ---- the head, beaten out once at the start. x across, y towards the snout ---- */
  // curves: A, B, C, thickness at both ends, height it sits at, gain, group (0 behind the skull, 1 brow, 2 fang, 3 jaw tooth), rings
  const CURVES = [[.17,-.30,.36,-.72,.60,-1.20,.085,.012,.32,1.2,0,60],[.30,-.60,.50,-.70,.74,-.74,.052,.010,.33,1.2,0,40],[.33,-.22,.52,-.32,.66,-.52,.10,.008,.27,.8,4,0],
    ...[0, 1, 2, 3, 4].map(f => { const a = .36 + .02 * f, b = .10 - .13 * f; return [a, b, a + .24, b + .05, a + .40 - .055 * f, b - .10 - .09 * f, .085, .006, .10 + .03 * f, 1.15, 4, 0]; }),
    [.085,.225,.22,.10,.60,-.20,.074,.008,.40,1.75,1,0],[.13,.11,.27,-.04,.30,-.34,.052,.006,.44,1.5,1,0],[.27,.02,.42,-.08,.50,-.38,.050,.005,.40,1.5,1,0],[.07,.10,.13,-.06,.11,-.34,.040,.005,.48,1.3,1,0],[.12,.255,.27,.245,.43,.08,.028,.010,.35,1.6,1,0],[.15,.31,.31,.30,.47,.14,.022,.006,.31,1.6,1,0],[.045,.985,.23,1.03,.315,.80,.030,.030,.14,1.7,1,0],[.205,.72,.215,.58,.15,.47,.034,.010,.31,1.3,1,0],
    [.255,.66,.35,.76,.325,.95,.040,.004,.10,1.5,2,0],[.17,.90,.205,.97,.185,1.05,.026,.003,.09,1.5,2,0],[.06,.93,.07,.98,.062,1.02,.020,.003,.09,1.5,2,0],
    ...[0, 1, 2, 3, 4].map(f => { const a = f === 4 ? [.09, .905] : [.225 - .0054 * f * f, .40 + .115 * f], z = f === 3 ? 1.7 : 1; return [a[0], a[1], a[0] - .01 * z, a[1] + .04 * z, a[0] - .02 * z, a[1] + .085 * z, .026 * z, .002, .30, 1.4, 3, 0]; })], NC = CURVES.length;
  const FS_HEIGHT = COMMON + `in vec2 q;layout(location=0)out vec4 o;uniform int J;uniform vec4 c1[${NC}],c2[${NC}],c3[${NC}];
  float cap(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 d=b-a,e=p-a;float h=clamp(dot(e,d)/dot(d,d),0.,1.),r=mix(ra,rb,h),l=length(e-d*h)/r;return l<1.?r*sqrt(1.-l*l):0.;}
  float bmp(vec2 p,vec2 c,vec2 r,float h){vec2 e=(p-c)/r;float l=dot(e,e);return l<1.?h*sqrt(1.-l):0.;}
  float smx(float a,float b,float k){k=k*smoothstep(0.,k,min(a,b))+1e-4;float h=clamp(.5+.5*(a-b)/k,0.,1.);return mix(b,a,h)+k*h*(1.-h);}
  void main(){vec2 p=vec2(-1.1,-1.3)+q*vec2(2.2,2.45);float sx=p.x<0.?-1.:1.;p.x=abs(p.x);const vec2 EYE=vec2(.262,.085);float H0=0.,H4=0.,B=0.,F=0.,T=0.;
    for(int j=0;j<${NC};j++){vec2 A=c1[j].xy,Q=c1[j].zw,C=c2[j].xy,o_=A;float best=0.,tt=0.;for(int i=1;i<=14;i++){float t=float(i)/14.;vec2 n=mix(mix(A,Q,t),mix(Q,C,t),t);float u=t-1./14.,h=cap(p,o_,n,mix(c2[j].z,c2[j].w,u),mix(c2[j].z,c2[j].w,t));if(h>best){best=h;tt=t;}o_=n;}
      if(best>0.){float k=c3[j].x+best*c3[j].y+(c3[j].w>0.?.010*sin(tt*c3[j].w)*(1.-tt):0.);int g=int(c3[j].z+.5);if(g==0)H0=max(H0,k);else if(g==4)H4=max(H4,k);else if(g==1)B=B>0.?smx(B,k,.02):k;else if(g==2)F=max(F,k);else T=max(T,k);}}
    float h=0.,m=0.;
    if(J==1){float s=bmp(p,vec2(0,.42),vec2(.27,.60),.30),in_=bmp(p,vec2(0,.36),vec2(.205,.52),.30);if(s>0.)h=s;if(in_>0.){h=.16-in_*.35;m=3.;float tg=bmp(p,vec2(0,.42),vec2(.10,.40),.2);if(tg>0.)h=.05+tg-.03*smoothstep(.015,.0,p.x);h=max(h,.012);}if(T>0.){h=T;m=1.;}}
    else{h=H0;m=H0>0.?1.:0.;if(H4>h){h=H4;m=0.;}
      float s=bmp(p,vec2(0,-.16),vec2(.44,.42),.52);s=smx(s,bmp(p,vec2(0,.30),vec2(.29,.52),.46),.10);s=smx(s,bmp(p,vec2(0,.72),vec2(.31,.24),.44),.10);s=smx(s,bmp(p,vec2(.33,-.10),vec2(.20,.26),.44),.09);s-=.045*smoothstep(.06,.0,s);
      float br=smoothstep(.22,.0,p.x)*smoothstep(.02,.2,p.y)*smoothstep(.78,.6,p.y);s+=.05*br*(.5+.5*sin(p.y*44.+p.x*10.));s+=.055*smoothstep(.055,.0,p.x)*smoothstep(-.62,-.3,p.y)*smoothstep(.62,.3,p.y);
      float lip=smoothstep(.0,.12,s)*smoothstep(.27,.13,s)*smoothstep(.12,.36,p.y);s+=.055*lip;
      s-=.20*exp(-dot((p-EYE)/vec2(.15,.105),(p-EYE)/vec2(.15,.105))*1.2)*step(.05,s);if(B>0.)s=smx(s,B,.035);
      s=smx(s,bmp(p,vec2(.128,.80),vec2(.120,.135),.55),.07);vec2 nq=p-vec2(.158,.835);nq=vec2(.80*nq.x+.60*nq.y,-.60*nq.x+.80*nq.y);nq.y+=nq.x*nq.x*7.;float no=length(nq/vec2(.066,.027));if(s>.05)s-=.20*smoothstep(1.35,.4,no);s-=.05*smoothstep(.022,.0,p.x)*smoothstep(.72,.85,p.y);
      if(s>.06){vec3 v=voro(vec2(p.x*sx,p.y)*vec2(12.,10.)+3.);float am=(smoothstep(.42,.0,p.y)+.75*smoothstep(.10,.22,p.x)*smoothstep(.72,.5,p.y))*smoothstep(.13,.21,length((p-EYE)/vec2(1.25,1.)));am=min(am,1.);s+=am*(.022*smoothstep(.0,.16,v.x)-.012);}
      if(s>.02&&s>=h-.02){h=max(h,s);m=no<.75?2.:0.;}if(F>0.&&h<.16){h=F;m=1.;}}
    h=clamp(h,0.,.999);float a=floor(h*255.)/255.;o=vec4(a,fract(h*255.),m/3.,h>.004?1.:0.);}`;
  const FS_HEAD = COMMON + `in vec2 q;layout(location=0)out vec4 o;layout(location=1)out vec4 o2;uniform sampler2D HT;ivec2 sz;float f(ivec2 i){vec2 v=texelFetch(HT,clamp(i,ivec2(0),sz-1),0).rg;return v.x+v.y/255.;}
  void main(){sz=textureSize(HT,0);ivec2 i=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(HT,i,0);float h=f(i),px=2.2/float(sz.x),py=2.45/float(sz.y);float hx=0.,hy=0.;for(int k=-1;k<=1;k++){float w=k==0?.5:.25;hx+=w*(f(i+ivec2(2,k))-f(i+ivec2(-2,k)));hy+=w*(f(i+ivec2(k,2))-f(i+ivec2(k,-2)));}vec3 n=normalize(vec3(-hx/(4.*px),-hy/(4.*py),.95));
    float ao=0.;for(int k=0;k<24;k++){float a=float(k)*2.4,r=.015+.008*float(k);ao+=clamp((f(i+ivec2(r*vec2(cos(a)/px,sin(a)/py)))-h)/r*.6,0.,1.);}ao=1.-ao/20.;float w=c.a;o=vec4((n.xy*.5+.5)*w,ao*w,w);o2=vec4(h*w,c.b*w,0.,w);}`;

  /* ---- everything gold ---- */
  const VS = `layout(location=0)in vec2 a;layout(location=1)in vec2 u;layout(location=2)in vec4 k;uniform vec2 C,W;uniform float Z;out vec2 uv,wp;flat out int mode;out vec3 g;void main(){uv=u;wp=a;mode=int(k.x+.5);g=k.yzw;vec2 s=(a-C)*Z/W*2.;gl_Position=vec4(s.x,-s.y,0,1);}`;
  const FS = COMMON + `in vec2 uv,wp;flat in int mode;in vec3 g;out vec4 o;uniform vec4 moon;uniform vec4 heat;uniform vec3 eye;uniform vec2 look;uniform float S,t;uniform vec4 ring;uniform float em;uniform sampler2D HA,HB,JA,JB;
  /* g = direction angle, seed or place along the body, size */
  vec3 LIT(vec3 n,float gs,vec3 dk,vec3 md,vec3 hi,float occ){vec3 L=vec3(moon.xy-wp,moon.z*S);float d=dot(L,L)/(S*S);L=normalize(L);float at=moon.w*3.1/(1.+4.4*d);float df=max(dot(n,L),0.);vec3 H=normalize(L+vec3(0,0,1));float sp=pow(max(dot(n,H),0.),gs);
    vec3 r=vec3(2.*n.z*n.xy,2.*n.z*n.z-1.);float en=smoothstep(.15,.95,dot(r.xy,normalize(vec2(-.5,.85))))*.5;float fr=pow(1.-clamp(n.z,0.,1.),3.);
    vec3 c=dk*(.35+.65*occ);c+=md*df*df*at*occ;c+=hi*sp*at*1.5*(.3+.7*occ);c+=md*vec3(1.,.42,.22)*en*.34*occ;c+=vec3(.75,.16,.03)*fr*.34*(1.-em);c+=vec3(1.,.34,.07)*em*pow(fr,1.7)*1.5;if(ring.w>.01){vec2 rd=wp-ring.xy;float rl=length(rd)+.01,rr=rl-ring.z;c+=(md+hi*.25)*exp(-rr*rr/(S*S*.006))*ring.w*(.25+max(0.,-dot(n.xy,rd/rl))*1.6)*occ;}return c;}
  const vec3 GD=vec3(.040,.013,.006),GM=vec3(.80,.40,.085),GH=vec3(1.,.80,.42),IM=vec3(.72,.62,.46),IH=vec3(1.,.96,.84);
  float glowAt(float s){float d=(s-heat.x)/heat.y;return heat.z*exp(-d*d);}
  vec2 rot(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
  vec3 scales(vec2 p,out float gap,out float lift,out float rnd){ // p.x across, p.y towards the tail; returns slope
    gap=0.;lift=0.;rnd=0.;float past=9.,pw=fwidth(p.y)+fwidth(p.x)*.6;for(int j=1;j>=0;j--){float r=floor(p.y)-float(j),ox=mod(r,2.)*.5,cx=floor(p.x-ox)+.5+ox,lx=p.x-cx,ly=p.y-r,tip=1.02+.92*(1.-pow(abs(2.*lx),1.7));float e=tip-ly;if(e>0.){rnd=h21(vec2(cx*3.1,r));lift=ly/tip;float rim=smoothstep(.13,.03,e);gap=smoothstep(.34,.0,past)*.85;gap=max(gap,smoothstep(max(.035,pw*1.6),.0,e));float keel=smoothstep(.10,.0,abs(lx))*sign(lx);return vec3(lx*1.05+keel*.35,-.34+.95*rim*smoothstep(1.,1.5,ly)+(rnd-.5)*.16,rim);}past=min(past,-e);}
    return vec3(0);}
  void main(){vec3 c=vec3(0);float a=1.;
   if(mode==0){float d=1.-abs(uv.x);d=smoothstep(0.,.62,d)*smoothstep(0.,.28,.5-abs(uv.y-.5));o=vec4(0,0,0,d*g.y*g.z);return;}
   if(mode==1||mode==5){ // body and limbs
     float v=clamp(uv.x,-1.,1.),th=asin(v)/1.5708,n0=mode==1?3.5:2.;vec2 p=vec2(th*n0,uv.y);float gap,lf,rn;vec3 s=scales(p+vec2(.0,0.),gap,lf,rn);float z=sqrt(max(0.,1.-v*v));
     float back=smoothstep(.30,.02,abs(th));vec3 n=vec3(v+s.x*z*.72,s.y*.62,z*.92+.10);n=normalize(n);n.xy=rot(n.xy,g.x);float edge=smoothstep(1.,.86,abs(v));
     float occ=(1.-gap*.9)*edge*(.55+.45*lf);vec3 md=GM*mix(vec3(.80,.62,.55),vec3(1.12,1.06,1.),rn);md=mix(md,vec3(.62,.115,.03),back*.55);c=LIT(n,26.,GD,md,GH,occ);
     float gw=glowAt(g.y)+heat.z*.085*(.7+.3*sin(t*2.6-g.y*30.));c*=1.-.55*min(1.,gw);float brk=smoothstep(.10,1.,gap)+.22*pow(1.-lf,2.);c+=gw*(vec3(1.,.40,.09)*brk*1.9+vec3(1.,.80,.50)*pow(brk,3.)*.9*min(1.,gw)+vec3(.55,.10,.015)*.40);
     float ew=smoothstep(0.,fwidth(uv.x)*1.4,1.-abs(uv.x));o=vec4(c*ew,ew);return;}
   if(mode==2){ // hair: locks of the mane, whiskers, tail
     float v=uv.x,w=1.-abs(v);float st=sin(v*9.+g.y*40.+uv.y*2.)*.5+.5;vec3 n=normalize(vec3(v*1.1+(st-.5)*.8,0.,.75));n.xy=rot(n.xy,g.x);float root=smoothstep(0.,.35,uv.y);vec3 md=mix(vec3(.60,.10,.025),GM*1.15,smoothstep(.25,1.,uv.y));c=LIT(n,18.,GD*.8,md,GH,(.35+.65*st)*mix(.35,1.,root));c+=glowAt(0.)*vec3(.9,.25,.04)*.5*root;c+=vec3(1.,.5,.12)*pow(1.-w,5.)*.10;
     float ew=smoothstep(0.,fwidth(v)*1.4,w);o=vec4(c*ew,ew);return;}
   if(mode==3){ // horn, claw
     float v=uv.x;vec3 n=normalize(vec3(v*1.15,.12*sin(uv.y*24.),sqrt(max(0.,1.-v*v))+.08));n.xy=rot(n.xy,g.x);c=LIT(n,40.,vec3(.05,.035,.03),mix(vec3(.30,.16,.10),IM*1.15,uv.y),IH*1.3,1.);c+=IH*pow(abs(v),6.)*.30*(moon.w+.1)*uv.y;float ew=smoothstep(0.,fwidth(v)*1.4,1.-abs(v));o=vec4(c*ew,ew);return;}
   if(mode==4){ // fins along the spine
     float x=uv.x,y=uv.y,sh=(1.-y)*(.55+.45*smoothstep(0.,.25,y))*(1.-.12*sin(y*9.));float e=sh-abs(x-.22*sin(y*2.6)*(h11(g.y)-.5));if(e<=0.)discard;float f=fwidth(e);vec3 n=normalize(vec3(x*1.5+.22*sin(x*13.+y*3.),-.30,.7));n.xy=rot(n.xy,g.x);c=LIT(n,22.,GD,mix(vec3(.42,.055,.018),GM*1.25,smoothstep(.13,.02,e)),GH,.4+.6*y);float gw=glowAt(g.z);c*=1.-.6*min(1.,gw);c+=gw*vec3(1.,.42,.09)*smoothstep(.10,.01,e)*1.1;float ew=smoothstep(0.,f*1.4,e);o=vec4(c*ew,ew);return;}
   // the head and jaw plates
   bool jw=mode==7;vec4 A=jw?texture(JA,uv):texture(HA,uv),B=jw?texture(JB,uv):texture(HB,uv);if(A.a<.02)discard;A.xyz/=A.a;B/=A.a;vec2 p=vec2(-1.1,-1.3)+uv*vec2(2.2,2.45);vec3 n;n.xy=A.xy*2.-1.;n.z=sqrt(max(.03,1.-dot(n.xy,n.xy)));n.xy=rot(n.xy,g.x);float m=B.y*3.,ao=A.z*A.z;
   vec3 md=GM,hi=GH,dk=GD;if(m>.5&&m<1.5){md=IM;hi=IH;dk=vec3(.05,.035,.03);}md=mix(md,vec3(.62,.13,.035),(m<.5)?smoothstep(.62,.30,B.x)*.35:0.);c=LIT(n,m>.5&&m<1.5?46.:24.,dk,md,hi,ao);
   if(m>1.5&&m<2.5)c=vec3(.02,.004,.002)+vec3(1.,.35,.06)*heat.w*.9;if(m>2.5){c=LIT(n,30.,vec3(.05,.004,.004),vec3(.50,.03,.02),vec3(1.,.55,.4),ao)+vec3(1.,.36,.07)*heat.w*1.2*smoothstep(1.,-.1,p.y);}
   if(!jw){ // eyes: mother of pearl with a slit
     vec2 e=vec2(abs(p.x),p.y)-vec2(.262,.085);float sx=sign(p.x);e=rot(e,.52);vec2 E=e/vec2(.128,.080);float l=length(E);if(l<1.12){float lid=eye.x*1.05*sqrt(max(0.,1.-E.x*E.x));float up=lid*.98,lo=-lid*.80;float inE=smoothstep(up+.05,up-.05,-E.y)*smoothstep(lo-.05,lo+.05,-E.y)*smoothstep(1.02,.94,l);
       vec2 lk=vec2(look.x*sx,look.y);lk=rot(lk,.52)*vec2(.034,.020);vec2 i=(e-lk);float ri=length(i)/.070;float sl=abs(i.x+i.y*.12)/(.0060+.024*eye.y)+pow(abs(i.y)/.060,2.);
       float an=atan(i.y,i.x);vec3 iris=.5+.5*cos(6.283*(vec3(.02,.36,.62)+ri*.55+.08*sin(an*23.)+n.x*.15+t*.02));iris=mix(vec3(.80,.94,.90),iris,.45)*(.35+.75*smoothstep(1.05,.2,ri))*(.75+.25*sin(an*41.+sin(an*7.)*3.));iris=mix(iris,vec3(1.,.55,.16),eye.z*.75);
       vec3 ec=mix(vec3(.030,.010,.010),iris*(.40+.75*moon.w+.5*eye.z),smoothstep(1.04,.96,ri));ec*=smoothstep(.75,1.15,sl);ec*=.35+.65*smoothstep(-.9,.2,-(-E.y)-(-up)*.0+up-abs(E.y)*.6);ec+=vec3(1.)*smoothstep(.016,.008,length(e-vec2(-.030,-.026)))*(.25+.75*moon.w);
       vec3 ln=normalize(vec3(E.x*sx*.75,E.y*.95,.62));ln.xy=rot(ln.xy,g.x-.52*sx);float seam=(1.-smoothstep(.03,.10,abs(E.y+.18-.30*E.x*E.x)))*(1.-smoothstep(.0,.12,eye.x));vec3 lidc=LIT(ln,20.,GD,GM*.9,GH,1.-.9*seam)*(.86+.14*sin(length(e-vec2(0.,.10))*230.));c=mix(c,mix(lidc,ec,inE),smoothstep(1.10,1.,l));}}
   if(!jw){float gw=heat.w;c+=gw*vec3(1.,.36,.07)*(1.-ao)*1.2;}
   o=vec4(c*A.a,A.a);}`;

  /* ---- the red ground ---- */
  const FS_GROUND = COMMON + `in vec2 q;out vec4 o;uniform sampler2D G;uniform vec2 C,W;uniform float Z,S,t,night;uniform vec4 moon;uniform vec4 ring;uniform vec4 heatP;uniform vec4 cor;uniform float lamps;
  void main(){vec2 w=C+(vec2(q.x,1.-q.y)-.5)*W/Z;vec2 u=w/W;vec4 g=texture(G,u);vec3 L=vec3(moon.xy-w,moon.z*S);float d=dot(L,L)/(S*S);L=normalize(L);float at=moon.w*3.0/(1.+4.0*d);
   float f=vn(w*.012)*.6+vn(w*.05)*.4;vec3 c=vec3(.052,.0065,.0060)*(.55+.9*f);c+=vec3(.36,.036,.020)*at*(.30+.2*f)*L.z;
   // gold line work: slightly raised, so it only burns where the light grazes it
   vec2 e=1.2/W;float gx=texture(G,u+vec2(e.x,0)).r-texture(G,u-vec2(e.x,0)).r,gy=texture(G,u+vec2(0,e.y)).r-texture(G,u-vec2(0,e.y)).r;vec3 n=normalize(vec3(-gx*1.2,-gy*1.2,.8));float sp=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),14.),df=max(dot(n,L),0.);vec3 gold=vec3(.050,.018,.007)+vec3(.80,.40,.09)*df*at+vec3(1.,.8,.45)*sp*at*1.1;c=mix(c,gold,g.r);
   // sprinkled gold dust, each grain facing its own way
   vec2 cell=floor(w*1.5),r=h22(cell);float on=step(1.-g.g*.62,r.x);vec3 dn=normalize(vec3(h22(cell+9.1)-.5,.45));float sg=pow(max(dot(dn,normalize(L+vec3(0,0,1))),0.),18.);c+=on*(vec3(.10,.045,.012)*at+vec3(1.,.72,.34)*sg*at*1.6);
   // the village: windows, lit when it is dark up there
   float hs=floor(w.x/(S*.155)-.1);float lt=night*smoothstep(0.,.08,lamps-h11(hs+3.7));c*=1.-.72*cor.w;c+=vec3(1.,.50,.14)*g.b*lt*(.75+.25*sin(t*7.+floor(w.x*.05)*3.));vec4 gl2=textureLod(G,u,4.5);c+=vec3(.9,.28,.05)*gl2.b*lt*1.8;
   // his own light on the ground
   vec2 hd=(w-heatP.xy)/(S*.62);float hl=heatP.z/(1.+dot(hd,hd)*3.2);c+=vec3(1.,.26,.045)*hl*(.17*(.6+.8*f)+1.1*g.r+on*.9);
   if(cor.w>.01){vec2 k=(w-cor.xy)/cor.z;float l=length(k),an=atan(k.y,k.x);float st=.55+.9*vn(vec2(an*3.2+2.,t*.10))*vn(vec2(an*8.,3.+t*.07));float r1=max(l-1.,0.);vec3 cc=vec3(1.,.90,.74)*exp(-r1*26.)*1.6+vec3(1.,.55,.22)*exp(-r1*5.5)*.75*st+vec3(.75,.20,.05)*exp(-r1*1.7)*.32*st;c=mix(c*step(1.,l)+cc*smoothstep(.985,1.005,l),c,1.-cor.w);}
   if(ring.w>0.){float rr=length(w-ring.xy)-ring.z;c+=(vec3(1.,.62,.25)*(.20+1.7*g.r+on*1.8))*(exp(-rr*rr/(S*S*.0022))+.5*exp(-(rr+S*.16)*(rr+S*.16)/(S*S*.0012)))*ring.w;}
   o=vec4(c,1);}`;

  /* ---- black lacquer on top ---- */
  const FS_MASK = COMMON + `in vec2 q;out vec4 o;uniform vec4 L;uniform vec3 R;uniform vec2 W;void main(){vec2 p=vec2(q.x,1.-q.y)*W,a=L.xy,b=L.zw,d=b-a;float h=clamp(dot(p-a,d)/max(dot(d,d),.01),0.,1.),r=R.x*(.50+.85*vn(p*.07+R.y))*(.72+.56*vn(p*.33));float e=length(p-a-d*h)/r;o=vec4(smoothstep(.55,1.45,e)+step(1.6,e));}`;
  const FS_CHIP = COMMON + `in vec2 q;out vec4 o;void main(){vec2 p=q*vec2(13.);p+=(vec2(fbm(p*1.1),fbm(p*1.1+7.))-.5)*1.1;vec3 v=voro(p);vec3 w=voro(p*3.1+4.);o=vec4(v.x,v.y,w.x*1.6,fbm(p*.8));}`;
  const FS_SHOW = COMMON + `in vec2 q;out vec4 o;uniform sampler2D A,M,N;uniform vec2 W;uniform float t,S,K,breath,dark,px,flash;uniform vec4 moon,ms;uniform vec2 tilt;
  float edge(vec2 u,vec2 p){float m=texture(M,u).r;vec4 n=texture(N,p/620.);float cr=(n.z-.32)*.42+(n.w-.5)*.35;return m+cr*smoothstep(1.02,.86,m)*smoothstep(-.02,.15,m);}
  void main(){vec2 u=q,p=vec2(q.x,1.-q.y)*W;vec3 g=texture(A,u).rgb;vec3 bl=max(textureLod(A,u,4.).rgb-.16,0.)*.30+max(textureLod(A,u,6.).rgb-.10,0.)*.34;g+=bl;
   float m=edge(u,p);vec4 n=texture(N,p/620.),nb=texture(N,p/max(max(W.x,W.y)*1.01,760.));float cell=nb.y,crk=nb.x;
   float gone=smoothstep(cell*.82,cell*.82+.035,K-.02);m=m-gone*1.4;float on=smoothstep(.44,.52,m);
   vec3 lac=vec3(0);if(on>0.||m>.1){vec2 e=1.6/W;float mx=edge(u+vec2(e.x,0),p+vec2(1.6,0))-edge(u-vec2(e.x,0),p-vec2(1.6,0)),my=edge(u-vec2(0,e.y),p+vec2(0,1.6))-edge(u+vec2(0,e.y),p-vec2(0,1.6));float bev=smoothstep(.95,.45,m);
     vec3 N3=normalize(vec3(vec2(-mx,-my)*3.2*bev+(vec2(n.w,vn(p*.012+4.))-.5)*.10,1.));vec3 L=vec3(ms.xy-p,.42*S);float dd=dot(L,L)/(S*S);L=normalize(L);float at=moon.w/(1.+1.3*dd);float sp=pow(max(dot(N3,normalize(L+vec3(0,0,1))),0.),60.);
     vec2 rf=(p-ms.xy)/S+N3.xy*1.2+tilt;lac=vec3(.0060,.0050,.0085);lac+=vec3(.050,.062,.095)*exp(-rf.x*rf.x*5.)*exp(-max(rf.y,0.)*.9)*moon.w*smoothstep(-.1,.3,rf.y);lac+=vec3(.55,.62,.75)*sp*at*.35;
     float hair=pow(vn(vec2(p.x*.9+p.y*.5,p.y*.02-p.x*.012)*1.6),7.);lac+=vec3(.20,.21,.26)*hair*at*.16;
     lac+=vec3(1.,.55,.20)*bev*max(dot(N3.xy,L.xy),0.)*at*1.0;          // the broken edge catches the light
     float dust=step(.9978,h21(floor(p*.8)));lac+=vec3(1.,.7,.3)*dust*at*.55*h21(floor(p*.8)+3.);
     float cw=.004+.030*smoothstep(cell*.82-.35,cell*.82,K);float ck=smoothstep(cw,cw*.2,crk)*smoothstep(.04,.24,K+breath*.085*smoothstep(.55,.95,cell));lac=mix(lac,g*1.6+vec3(1.,.42,.10)*(.12+K*.8),ck*.85);lac*=1.-.6*smoothstep(cw*3.,cw,crk)*smoothstep(.0,.2,K)*(1.-ck);}
   // the black layer throws a small shadow on the gold
   vec2 away=normalize(p-ms.xy)*3.5;float sh=smoothstep(.40,.60,edge(u-vec2(away.x,-away.y)/W,p-away)-smoothstep(.0,.1,K-cell*.82)*1.4);g*=1.-.72*sh*(1.-on);
   vec3 c=mix(g,lac,on);
   // the moon: a disc of mother of pearl
   vec2 d=(p-ms.xy)/ms.z;float l=length(d);if(ms.w>.01){if(l<1.15){float f1=fbm(d*1.6+3.),f2=fbm(d*vec2(2.,7.)+f1*2.);vec3 ir=.5+.5*cos(6.283*(vec3(.0,.33,.62)+f1*1.3+f2*.35+(ms.x+ms.y)/S*.6+dot(tilt,vec2(.6))));vec3 mc=mix(vec3(.95,.955,.90),ir,.15)*(.80+.26*f2)*(1.-.26*smoothstep(.42,.66,fbm(d*1.9+vec2(9.,2.))));mc*=.82+.30*smoothstep(1.,-.6,dot(d,normalize(vec2(.6,.8))));float cut=smoothstep(.025,.0,abs(voro(d*2.4+5.).x))*.10;mc*=1.-cut;c=mix(c,mc*1.12+vec3(.30,.32,.32)*smoothstep(1.,.0,l),smoothstep(1.01,1.01-2.5/ms.z,l)*ms.w);}
     c+=vec3(.55,.66,.85)*ms.w*(.16*exp(-max(l-1.,0.)*2.2)+.050*exp(-max(l-1.,0.)*.55))*step(1.,l);}
   c+=flash*vec3(1.,.86,.62)*(.03+g*1.3)*(1.-.85*on);
   vec2 v=q-.5;c*=1.-dot(v,v)*.55;c+=(h21(p+fract(t))-.5)*.010;c=c/(1.+max(c-.75,0.)*.55);o=vec4(pow(max(c,0.),vec3(.86)),1);}`;
  const VS_FL = `layout(location=0)in vec2 a;layout(location=1)in vec4 k;uniform vec2 W;out vec4 c;void main(){c=k;gl_Position=vec4(a.x/W.x*2.-1.,1.-a.y/W.y*2.,0,1);}`, FS_FL = `precision mediump float;in vec4 c;out vec4 o;void main(){o=vec4(c.rgb*c.a,c.a);}`;

  const P = Live.program, pg = {}; for (const [k, v, f] of [['height', VQ, FS_HEIGHT], ['head', VQ, FS_HEAD], ['gold', VS, FS], ['ground', VQ, FS_GROUND], ['mask', VQ, FS_MASK], ['chip', VQ, FS_CHIP], ['show', VQ, FS_SHOW], ['fl', VS_FL, FS_FL]]) pg[k] = P(gl, v, f);
  const quad = gl.createVertexArray(), qb = gl.createBuffer(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); for (const k of ['height', 'head', 'ground', 'mask', 'chip', 'show']) { const l = gl.getAttribLocation(pg[k].p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
  const VMAX = 14000, buf = new Float32Array(VMAX * 8), vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW); [[0, 2, 0], [1, 2, 8], [2, 4, 16]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  { const q = new Uint16Array(VMAX / 4 * 6); for (let i = 0, k = 0; i < VMAX; i += 4) { q[k++] = i; q[k++] = i + 1; q[k++] = i + 2; q[k++] = i + 1; q[k++] = i + 3; q[k++] = i + 2; } gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, q, gl.STATIC_DRAW); }
  const FMAX = 700, fbuf = new Float32Array(FMAX * 6 * 6), fvao = gl.createVertexArray(), fvb = gl.createBuffer(); gl.bindVertexArray(fvao); gl.bindBuffer(gl.ARRAY_BUFFER, fvb); gl.bufferData(gl.ARRAY_BUFFER, fbuf.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8); gl.bindVertexArray(null);
  const tex = (w, h, f = gl.RGBA8, mip = false, wrap = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? 1 + Math.floor(Math.log2(Math.max(w, h))) : 1, f, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; };
  const fbo = (...t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };
  const use = (k, u = {}) => { const { p, u: L } = pg[k]; gl.useProgram(p); let n = 0; for (const s in u) { const v = u[s], l = L[s]; if (l === undefined) { if (v && v.tx) n++; continue; } if (v && v.tx) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, v.tx); gl.uniform1i(l, n++); } else if (typeof v === 'number') s === 'J' ? gl.uniform1i(l, v) : gl.uniform1f(l, v); else if (v.length > 4) gl.uniform4fv(l, v); else gl['uniform' + v.length + 'fv'](l, v); } }, T = tx => ({ tx }), draw = () => { gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };

  // the head and the crackle pattern are worked out once
  const HR = 1024, H = [0, 1].map(j => { const ht = tex(HR, HR), fh = fbo(ht); gl.viewport(0, 0, HR, HR); gl.disable(gl.BLEND); use('height', { J: j, c1: CURVES.flatMap(c => c.slice(0, 4)), c2: CURVES.flatMap(c => c.slice(4, 8)), c3: CURVES.flatMap(c => c.slice(8, 12)) }); draw(); const a = tex(HR, HR, gl.RGBA8, true), b = tex(HR, HR, gl.RGBA8, true), f = fbo(a, b); use('head', { HT: T(ht) }); draw(); gl.deleteFramebuffer(fh); gl.deleteTexture(ht); for (const t of [a, b]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); } gl.deleteFramebuffer(f); return [a, b]; });
  const chip = tex(1024, 1024, gl.RGBA8, true, gl.MIRRORED_REPEAT); { const f = fbo(chip); gl.viewport(0, 0, 1024, 1024); use('chip'); draw(); gl.bindTexture(gl.TEXTURE_2D, chip); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteFramebuffer(f); }
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic'); if (aniso) for (const t of [H[0][0], H[0][1]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); }

  const D = { w: 0, h: 0 }, me = { buf, n: 0, fbuf, fn: 0, VMAX, FMAX };
  me.size = (w, h, cw, ch, ground) => {
    if (D.w !== w || D.h !== h) { if (D.A) gl.deleteTexture(D.A); for (const k of ['fA', 'fS']) if (D[k]) gl.deleteFramebuffer(D[k]); if (D.rb) gl.deleteRenderbuffer(D.rb);
      D.w = w; D.h = h; D.A = tex(w, h, gl.RGBA8, true); D.fA = fbo(D.A); D.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, D.rb); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), gl.RGBA8, w, h); D.fS = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, D.fS); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, D.rb);
}
    let fresh = false; if (D.cw !== cw || D.ch !== ch) { fresh = true; if (D.M) { gl.deleteTexture(D.M); gl.deleteFramebuffer(D.fM); } D.mw = Math.round(cw * 1.25); D.mh = Math.round(ch * 1.25); D.M = tex(D.mw, D.mh); D.fM = fbo(D.M); me.fill(1); } if (!ground) return fresh;
    D.cw = cw; D.ch = ch; if (D.G) gl.deleteTexture(D.G); D.G = tex(ground.width, ground.height, gl.RGBA8, true); gl.bindTexture(gl.TEXTURE_2D, D.G); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, ground); gl.generateMipmap(gl.TEXTURE_2D); return fresh;
  };
  me.fill = v => { gl.bindFramebuffer(gl.FRAMEBUFFER, D.fM); gl.clearColor(v, v, v, 1); gl.clear(gl.COLOR_BUFFER_BIT); };
  me.scratch = (x0, y0, x1, y1, r, seed) => { gl.bindFramebuffer(gl.FRAMEBUFFER, D.fM); const kx = D.mw / D.cw, ky = D.mh / D.ch, m = r * 2.6; gl.viewport(0, 0, D.mw, D.mh); gl.enable(gl.SCISSOR_TEST); const a = Math.floor((Math.min(x0, x1) - m) * kx), b = Math.floor((D.ch - Math.max(y0, y1) - m) * ky); gl.scissor(Math.max(0, a), Math.max(0, b), Math.max(1, Math.ceil((Math.abs(x1 - x0) + 2 * m) * kx)), Math.max(1, Math.ceil((Math.abs(y1 - y0) + 2 * m) * ky))); gl.enable(gl.BLEND); gl.blendEquation(gl.MIN); gl.blendFunc(gl.ONE, gl.ONE); use('mask', { L: [x0, y0, x1, y1], R: [r, seed, 0], W: [D.cw, D.ch] }); draw(); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.SCISSOR_TEST); };
  // the black flows back: k is how much this frame, 0..1
  me.heal = k => { gl.bindFramebuffer(gl.FRAMEBUFFER, D.fM); gl.viewport(0, 0, D.mw, D.mh); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pg.fl.p); gl.disable(gl.BLEND); gl.enable(gl.BLEND); me._add(k); };
  me._add = k => { const f = fbuf; [[0, 0], [D.cw, 0], [0, D.ch], [D.cw, 0], [D.cw, D.ch], [0, D.ch]].forEach(([x, y], i) => f.set([x, y, k, k, k, 1], i * 6)); gl.bindVertexArray(fvao); gl.bindBuffer(gl.ARRAY_BUFFER, fvb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, f, 0, 36); use('fl', { W: [D.cw, D.ch] }); gl.drawArrays(gl.TRIANGLES, 0, 6); };
  me.draw = s => { // s: cam, Z, S, t, moon [x,y,z,light] in the world, ms [x,y,r,shown] on the screen
    const W = [D.cw, D.ch]; gl.bindFramebuffer(gl.FRAMEBUFFER, D.fS); gl.viewport(0, 0, D.w, D.h); gl.disable(gl.BLEND); use('ground', { G: T(D.G), C: s.cam, W, Z: s.Z, S: s.S, t: s.t, night: s.night, moon: s.moon, ring: s.ring, heatP: s.heatP, cor: s.cor, lamps: s.lamps }); draw();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, me.n * 8); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use('gold', { HA: T(H[0][0]), HB: T(H[0][1]), JA: T(H[1][0]), JB: T(H[1][1]), C: s.cam, W, Z: s.Z, S: s.S, t: s.t, moon: s.moon, heat: s.heat, eye: s.eye, look: s.look, ring: s.ring, em: s.em }); gl.drawElements(gl.TRIANGLES, me.n / 4 * 6, gl.UNSIGNED_SHORT, 0);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, D.fS); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, D.fA); gl.blitFramebuffer(0, 0, D.w, D.h, 0, 0, D.w, D.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindTexture(gl.TEXTURE_2D, D.A); gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, D.w, D.h); gl.disable(gl.BLEND); use('show', { A: T(D.A), M: T(D.M), N: T(chip), W, t: s.t, S: s.S, K: s.crack, breath: s.breath, dark: 0, px: D.w / D.cw, flash: s.flash, moon: s.moon, ms: s.ms, tilt: s.tilt }); draw();
    if (me.fn) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(fvao); gl.bindBuffer(gl.ARRAY_BUFFER, fvb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fbuf, 0, me.fn * 6); use('fl', { W }); gl.drawArrays(gl.TRIANGLES, 0, me.fn); }
  };
  me.gl = gl; return me;
};
