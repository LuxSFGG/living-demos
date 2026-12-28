/* scene.js - the graphics card's part. Order of a picture:
   1 the shape of the storm, coarse, in 64 slices (D)   2 how much light reaches each spot of it (L)   3 the light it throws on table and wall (R)
   4 the shelf behind, out of focus (W)                 5 the cloud itself, walked through step by step (C)   6 all of it on the screen, glass last */
(() => {
  'use strict';
  const NX = 40, NY = 64, TX = 8, AT = NX * TX;
  const HEAD = `precision highp float;precision highp int;precision highp sampler3D;
#define sat(x) clamp(x,0.,1.)
const float PI=3.14159265;const vec3 KEY=normalize(vec3(-.80,.46,-.30));
uniform float uT,uDW,uDH,uSun;uniform vec4 uB0,uB1;uniform mat3 uJ;uniform vec3 uJo;uniform sampler2D uD,uL;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float f2(vec2 p){return .5*n2(p)+.25*n2(p*2.03+7.)+.125*n2(p*4.1+3.)+.125*n2(p*8.2);}
float jarR(float y){float s=smoothstep(2.28,2.80,y);return mix(.945,.655,s);}
vec4 atl(sampler2D S,vec3 p){vec2 q=(clamp(p.xz/uDW,-1.,1.)*.5+.5)*${NX - 1}.+.5;float s=clamp(p.y/uDH,0.,1.)*${NY - 1}.,a=floor(s),b=min(a+1.,${NY - 1}.);vec2 A=vec2(mod(a,8.),floor(a/8.))*${NX}.,B=vec2(mod(b,8.),floor(b/8.))*${NX}.;return mix(textureLod(S,(A+q)/${AT}.,0.),textureLod(S,(B+q)/${AT}.,0.),s-a);}
vec3 tone(vec3 x){x=max(x,0.);x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);return pow(sat(x),vec3(1./2.2));}
const vec3 KC=vec3(1.,.56,.25)*2.35,BC=vec3(.56,.62,1.);
`;
  const FSQ = `const vec2 q[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));out vec2 v;void main(){v=q[gl_VertexID]*.5+.5;gl_Position=vec4(q[gl_VertexID],0,1);}`;
  const NOISE = `uniform sampler3D uN;`;

  // ---- noise in a cube: R puffs, G finer puffs, B streaks, A soft ----
  const F_NOISE = `precision highp float;in vec2 v;out vec4 o;uniform float uZ;
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float wo(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i;float d=9.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),q=g+h3(mod(i+g,n)+n)-f;d=min(d,dot(q,q));}return 1.-min(1.,sqrt(d));}
float vn(vec3 p,float n){p*=n;vec3 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);float r=0.;for(int k=0;k<8;k++){vec3 g=vec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,g);r+=w.x*w.y*w.z*h3(mod(i+g,n)+n*3.).x;}return r;}
void main(){vec3 p=vec3(v,uZ);float a=wo(p,3.),b=wo(p,6.),c=wo(p,12.),d=wo(p,20.);o=vec4(a*.6+b*.28+c*.12,b*.30+c*.42+d*.28,vn(p*vec3(1),16.),vn(p,4.)*.6+vn(p,8.)*.3+vn(p,16.)*.1);}`;

  // ---- 1 the shape: how deep inside the cloud a point is (minus = outside) ----
  const F_D = HEAD + NOISE + `in vec2 v;out vec4 o;uniform float uA,uFill,uSpin,uFun,uOut,uTop,uKnock,uTrunk,uGone;uniform vec4 uFeed[6];
float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
void main(){ivec2 px=ivec2(gl_FragCoord.xy),t=px/${NX};vec2 q=vec2(px-t*${NX});float s=float(t.x+t.y*8);vec3 p=vec3((q.x/${NX - 1}.*2.-1.)*uDW,s/${NY - 1}.*uDH,(q.y/${NX - 1}.*2.-1.)*uDW);
 float r=length(p.xz),y=p.y,an=uA+uSpin*1.5*(1.-r)+uSpin*(y-1.2)*.5;mat2 M=mat2(cos(an),sin(an),-sin(an),cos(an));vec3 n=p;n.xz=M*n.xz;n/=mix(1.,uDW,.62);
 float w=texture(uN,n*vec3(.55,.50,.55)+vec3(.13,-uT*.022,.37)).r,w2=texture(uN,n*vec3(1.05,.9,1.05)+vec3(.5,-uT*.035,.1)).r,big=(w-.50)*.75+(w2-.5)*.32;
 // the tower with its flat dark foot and its anvil under the glass shoulder
 vec2 c=p.xz-vec2(.10,-.02)*(y-1.5)*(1.-uSpin);float rr=length(c),R=.60+(y<1.5?.55:.42)*(y-1.5)*(y-1.5)-.05*uSpin;R=mix(R,.50+.42*sat((y-1.)/1.5),uSpin*.7);
 float band=sin(atan(n.z,n.x)*2.+y*11.)*.045*uSpin*smoothstep(2.1,1.2,y);
 float d=min(R-rr,min((y-1.06-.26*uSpin+.12*uSpin*smoothstep(.45,0.,r))*1.5,(2.70-y)*.9));d+=big*(.55+.45*smoothstep(1.,1.5,y))+band-(1.-uFill)*1.1;
 if(uKnock>0.)d=smax(d,min(.52-r,min(y-2.2,2.62+.24*uKnock-y))+big*.3-.2*(1.-uKnock),.2);
 if(y<2.95)d=min(d,(jarR(y)-r)*1.2);else d=min(d,-.3);
 // what has got out: a turning column, and a storm of its own above the table
 if(uOut>0.){float yy=y-2.5,g=sat(uOut*2.2-.0)*(uTop-2.5),cr=.30+.05*sin(y*2.6-uT*3.)+.16*yy*yy*.55;vec2 cc=vec2(sin(y*1.7-uT*3.1),cos(y*1.4-uT*2.6))*.16*sat(yy);
  float col=min(cr*1.15-length(p.xz-cc)-uGone*.9,g-yy)+big*.55+sin(atan(n.z,n.x)*2.+y*7.-uT*5.)*.05;if(y<3.0)col=min(col,(.62-r));col-=.62*smoothstep(2.5,1.3,y);
  float k=smoothstep(.12,.75,uOut);vec3 e=(p-vec3(.10,uDH-.35-.62*k,-.2))/vec3(.5+uDW*1.05*k,.2+.95*k,.4+uDW*.8*k);float top=(1.-length(e))*(.3+.75*k)+big*1.25*k-1.6*smoothstep(.80,1.,max(abs(p.x),abs(p.z))/uDW);top=min(top,uDH-.02-y+.1);if(k<=0.)top=-.5;d=smax(d,max(col,top)-uGone*1.6,.18);}
 // the trunk with which it takes back what is its own
 if(uTrunk>0.){float m=-.5;for(int i=0;i<5;i++){vec3 a=uFeed[i].xyz,b=uFeed[i+1].xyz-a,x=p-a;float h=sat(dot(x,b)/dot(b,b));m=max(m,mix(uFeed[i].w,uFeed[i+1].w,h)-length(x-b*h));}m+=big*.16+.025*sin(atan(p.z,p.x)*3.+y*9.-uT*9.);if(y<2.95)m=min(m,(y>.5&&r<jarR(y))?m:(r<1.05?-.3:m));d=smax(d,m,.12);}
 o=vec4(sat(d*.8+.5),0,0,1);}`;

  // ---- 2 the light in it ----
  const F_L = HEAD + `in vec2 v;out vec4 o;float D(vec3 p){return sat((atl(uD,p).r-.5)*6.);}
float gl(vec3 p,vec4 b){if(b.w<=0.)return 0.;vec3 d=b.xyz-p;float l=length(d),s=0.;for(int i=0;i<5;i++)s+=D(p+d*(float(i)+.5)/5.);return b.w*(exp(-s*l*.2*6.)*.85+exp(-s*l*.2*1.6)*.15)/(l*l*6.+.14);}
void main(){ivec2 px=ivec2(gl_FragCoord.xy),t=px/${NX};vec2 q=vec2(px-t*${NX});float s=float(t.x+t.y*8);vec3 p=vec3((q.x/${NX - 1}.*2.-1.)*uDW,s/${NY - 1}.*uDH,(q.y/${NX - 1}.*2.-1.)*uDW);
 vec3 K=transpose(uJ)*KEY;float u=uDW/1.05,k=0.,a=0.;for(int i=0;i<7;i++){float f=(float(i)+.6)*.105*(1.+.12*float(i));k+=D(p+K*f*u)*(1.+.24*float(i));}
 for(int i=0;i<4;i++)a+=D(p+vec3(.05,.13*(float(i)+.7),.06*float(i))*u);
 float b=gl(p,uB0)+gl(p,uB1);o=vec4(exp(-k*.62*u)*.90+exp(-k*.16*u)*.10,sqrt(b/12.),exp(-a*.55),1);}`;

  // ---- 3 what falls on the table (left half) and on the wall (right half) ----
  const F_R = HEAD + `in vec2 v;out vec4 o;uniform vec4 uCork;uniform float uCorkUp;
float D(vec3 p){return sat((atl(uD,p).r-.5)*5.);}
vec2 cyl(vec3 o,vec3 d,float r){float a=dot(d.xz,d.xz),b=dot(o.xz,d.xz),c=dot(o.xz,o.xz)-r*r,h=b*b-a*c;if(h<0.)return vec2(1,-1);h=sqrt(h);return vec2(-b-h,-b+h)/a;}
float glassy(vec3 p){float th=atan(p.z,p.x);float g=n2(vec2(th*5.+3.,p.y*1.7))+.5*n2(vec2(th*13.,p.y*4.));return .72+.75*smoothstep(.62,.95,g)-.25*smoothstep(.5,.2,g);}
// from P towards something at distance len: glass, cloud, earth, cork
float way(vec3 P,vec3 d,float len,bool from){float T=1.;vec2 h=cyl(P,d,1.);if(h.y>h.x&&h.y>0.){float a=max(h.x,0.),b=min(h.y,len);vec3 e=P+d*a;float ye=e.y;
   if(b>a&&ye<3.05&&(ye>0.||P.y+d.y*b>0.)){T*=mix(1.,glassy(e),smoothstep(3.05,2.8,ye));float ed=abs(h.y-h.x)*.5;if(!from)T*=mix(.42,1.,smoothstep(.0,.55,ed));float s=0.,sl=0.;for(int i=0;i<9;i++){vec3 p=P+d*mix(a,b,(float(i)+.5)/9.);s+=D(p);sl=max(sl,smoothstep(.24,.12,p.y)*step(length(p.xz),.93));}T*=exp(-s*(b-a)/9.*(from?1.9:3.0))*(1.-sl);
    if(!from){vec3 m=P+d*(h.x+h.y)*.5;float u=length(m.xz);T+=.9*exp(-u*u*60.)*smoothstep(2.5,.6,ye)*.5;}}}
  vec2 c=cyl(P-vec3(0,0,0),d,.69);if(uCorkUp>0.&&c.y>c.x&&c.x>0.){float a=max(c.x,0.),b=min(c.y,len);float y0=P.y+d.y*a,y1=P.y+d.y*b;if(b>a)T*=1.-smoothstep(2.80,2.9,max(y0,y1))*smoothstep(3.5,3.36,min(y0,y1));}
  if(uCorkUp<=0.){vec3 q=P-uCork.xyz;c=cyl(q,d,.68);if(c.y>c.x&&c.y>0.){float a=max(c.x,0.),b=min(c.y,len),y0=q.y+d.y*a,y1=q.y+d.y*b;if(b>a)T*=1.-smoothstep(-.02,.05,max(y0,y1))*smoothstep(.64,.56,min(y0,y1));}}
  return T;}
float lamp(vec3 P,vec4 b){if(b.w<=0.)return 0.;vec3 q=b.xyz-P;float l=length(q);return b.w*way(P,q/l,l,true)/(l*l+.6);}
void main(){bool wall=v.x>.5;vec2 u=vec2(fract(v.x*2.),v.y);vec3 P=wall?vec3(u.x*14.-7.,u.y*7.,-4.6):vec3(u.x*10.-5.,.002,u.y*9.-4.6);mat3 J=transpose(uJ);vec3 p=J*(P-uJo),K=J*KEY;
 float n=wall?.8:1.,b=lamp(p,uB0)+lamp(p,uB1),k=wall?0.:way(p,K,30.,false);if(!wall)b*=.35+.65*sat((uJ*uB0.xyz).y/2.);o=vec4(sqrt(sat(b/6.)),sat(k*.6),0,1);}`;

  // ---- 4 the shelf: other weather, kept ----
  const F_W = HEAD + `in vec2 v;out vec4 o;uniform float uAsk[12];
float box(vec2 p,vec2 b,float r){p=abs(p)-b+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
void main(){vec2 P=vec2(v.x*14.-7.,v.y*7.);const float SH=2.42;float row=floor(P.y/SH),y=P.y-row*SH,cx=floor((P.x+row*.45)/1.56),x=P.x+row*.45-(cx+.5)*1.56;float id=cx+row*17.+40.,h=h1(id),w=.52+.10*h1(id+.3),H=1.42+.32*h1(id+.7);x+=.16*(h1(id+.1)-.5);
 float pl=fract(P.x*1.35),gr=f2(vec2(P.x*9.,P.y*.7));vec3 wood=mix(vec3(.022,.052,.056),vec3(.045,.085,.082),gr)*(.55+.45*smoothstep(0.,.05,pl)*smoothstep(1.,.95,pl));float al=.5;
 float shade=smoothstep(0.,.9,SH-.16-y);vec3 c=wood*(.35+.65*shade);
 float s=step(SH-.15,y);c=mix(c,mix(vec3(.10,.055,.030),vec3(.17,.095,.05),f2(vec2(P.x*1.3,y*18.)))*(y>SH-.045?1.8:.75),s);
 float neck=box(vec2(x,y-H-.02),vec2(w*.66,.22),.05),body=box(vec2(x,y-H*.5),vec2(w,H*.5),.17),jar=min(body,neck),cork=box(vec2(x,y-H-.27),vec2(w*.60,.13),.04);
 int k=int(mod((cx+20.)*3.+row*4.+2.,8.));float ask=0.;vec2 q=vec2(x/w,y/H);vec3 g=vec3(0),halo=vec3(0);float t=uT;
 float e=1.;
 if(k==0){float d=length(vec2(x,y-H*.62)/w);g=mix(vec3(.25,.55,.95),vec3(.55,.78,1.),q.y)*.55+vec3(1.,.72,.25)*(smoothstep(.34,.27,d)*3.+.55*exp(-d*d*6.));g=mix(g,vec3(.20,.42,.10),smoothstep(.27,.2,q.y+.05*sin(x*7.)));halo=vec3(1.,.72,.3)*.9;}
 else if(k==1){float a=0.;for(int i=0;i<3;i++){float f=float(i);a+=exp(-pow((q.x-.35*sin(q.y*3.+t*.35+f*2.1)-.25*(f-1.))*4.,2.))*smoothstep(.1,.5,q.y)*smoothstep(1.,.75,q.y);}g=vec3(.01,.03,.07)+a*mix(vec3(.12,1.,.45),vec3(.55,.2,.95),q.y);halo=vec3(.2,.9,.5)*.55;}
 else if(k==2){g=mix(vec3(.60,.70,.90),vec3(.10,.17,.34),smoothstep(.02,.42,q.y))*.7;for(int i=0;i<3;i++){float f=float(i);vec2 u=vec2(x*(3.2+f)+sin(t*.5+f+y*2.)*.3,y*(3.2+f)+t*(.6+f*.2));vec2 z=fract(u)-.5;g+=smoothstep(.17,.09,length(z+.4*(vec2(h2(floor(u)),h2(floor(u)+9.))-.5)))*step(.45,h2(floor(u)+4.))*.9;}halo=vec3(.55,.7,1.)*.4;}
 else if(k==3){float d=length(vec2(x,(y-.10*H)*1.0)/w);float a=smoothstep(.62,.68,d)*smoothstep(1.02,.96,d);vec3 rb=.5+.5*cos(6.28*((d-.62)/.42*.8+vec3(.0,.33,.67)));g=mix(vec3(.30,.50,.68),vec3(.55,.68,.76),q.y)*.6;g=mix(g,rb*1.2,a*.75);g=mix(g,vec3(.14,.34,.12),smoothstep(.2,.12,q.y));halo=vec3(.5,.7,.8)*.35;}
 else if(k==4){g=mix(vec3(1.2,.36,.14),vec3(.35,.12,.42),smoothstep(.15,.85,q.y));float d=length(vec2(x-.05,y-H*.30)/w);g+=vec3(1.5,.6,.2)*smoothstep(.22,.16,d);g=mix(g,vec3(.05,.02,.06),smoothstep(.25,.2,q.y));halo=vec3(1.,.38,.2)*.7;}
 else if(k==5){g=vec3(.015,.02,.07);vec2 u=q*vec2(3.4,5.4);float st=step(.55,h2(floor(u)))*smoothstep(.13,.05,length(fract(u)-.5+.5*(vec2(h2(floor(u)+2.),h2(floor(u)+5.))-.5)));g+=st*(.6+.4*sin(t*.8+h2(floor(u))*40.));float d=length(vec2(x-.06,y-H*.66)/w),d2=length(vec2(x-.15,y-H*.70)/w);g+=vec3(1.,.93,.75)*1.9*smoothstep(.36,.32,d)*smoothstep(.29,.36,d2);halo=vec3(.6,.65,.9)*.3;}
 else if(k==6){float f=f2(vec2(q.x*1.6+t*.05,q.y*3.-t*.02)+id);g=vec3(.42,.47,.50)*(.25+.9*f)*mix(1.2,.5,q.y);halo=vec3(.5)*.2;}
 else{float f=f2(q*vec2(1.4,2.5)+vec2(t*.04,id));g=mix(vec3(.22,.45,.85),vec3(.95,.95,.98),smoothstep(.42,.6,f))*.65;g=mix(g,vec3(.16,.30,.08),smoothstep(.2,.12,q.y));halo=vec3(.5,.7,1.)*.4;}
 float in_=smoothstep(.02,-.05,jar),ed=smoothstep(-.16,-.0,jar);vec3 gl=g*(.95-.55*ed)*smoothstep(.98,.90,y/H*.9)+vec3(.35,.42,.45)*.35*smoothstep(.05,.0,abs(x+w*.72))*step(.15,y)*step(y,H*.85);
 c+=halo*.16*exp(-max(jar,0.)*2.6)*(1.-s*.3);c+=halo*.30*s*exp(-abs(x)*1.4)*.0;c=mix(c,gl,in_);c=mix(c,vec3(.24,.13,.065)*(.55+.6*n2(vec2(x,y)*22.)),smoothstep(.02,-.03,cork));
 // light of each jar on the board it stands on
 float under=smoothstep(.12,.0,y)*exp(-abs(x)*1.2);c+=halo*under*.18*(1.-in_);
 c*=vec3(.40,.38,.40)*(.62+.38*smoothstep(.6,3.4,abs(P.x)));c=pow(c,vec3(1.22))*1.05;o=vec4(c,mix(.35,.6,s));}`;
  const F_BLUR = `precision highp float;in vec2 v;out vec4 o;uniform sampler2D uS;uniform float uR;void main(){vec4 s=vec4(0);float w=0.;for(int i=0;i<28;i++){float r=sqrt((float(i)+.5)/28.),a=float(i)*2.39996;vec4 c=textureLod(uS,v+vec2(cos(a),sin(a)*2.)*r*uR,1.6);float k=1.+3.*max(c.r,max(c.g,c.b));s+=c*k;w+=k;}o=s/w;}`;

  // ---- the wood, once ----
  const F_WOOD = HEAD + `in vec2 v;out vec4 o;void main(){vec2 P=vec2(v.x*10.,v.y*9.);float b=floor(P.y/1.08),f=fract(P.y/1.08),id=h1(b+3.);vec2 q=vec2(P.x+id*20.,P.y*1.);float wv=f2(vec2(q.x*.55,q.y*1.5)+id*9.)*1.6;float kn=0.;vec2 kc=vec2(3.+id*5.,(b+.3+.4*id)*1.08);vec2 kd=(P-kc)*vec2(.55,1.);float kl=length(kd);wv+=.55*exp(-kl*kl*9.);
 float ring=fract((q.y*1.7+wv)*5.);ring=smoothstep(0.,.75,ring)*smoothstep(1.,.86,ring);float fib=n2(vec2(q.x*3.,q.y*150.)),fib2=n2(vec2(q.x*9.,q.y*70.)),pore=smoothstep(.76,.9,n2(vec2(q.x*7.,q.y*190.)));
 vec3 c=mix(vec3(.085,.036,.016),vec3(.235,.115,.052),ring*.62+.28*fib+.1*fib2);c*=.72+.5*id;c*=1.-.55*pore;c=mix(c,vec3(.03,.012,.007),exp(-kl*kl*260.)*.9);float gap=smoothstep(.014,.004,min(f,1.-f));c*=1.-.93*gap;
 float worn=f2(P*1.3+4.);c*=.8+.4*worn;o=vec4(sqrt(c),sat(.35+.35*worn+.25*fib-.6*gap));}`;

  // ---- 5 the cloud ----
  const F_C = HEAD + NOISE + `in vec2 v;out vec4 o;uniform vec3 uCam,uF,uRt,uUp;uniform vec2 uTan;uniform sampler2D uZb;uniform vec2 uNF;uniform float uA,uSpin,uFun,uFat,uRain,uSnow,uOut,uFill,uTrunk;uniform vec3 uFc;
float fun(vec3 p,out float hol){float y=p.y;hol=0.;if(uFun<=.0||y>1.75)return -.5;float tip=mix(1.5,.20,uFun);vec2 c=vec2(sin(uT*1.9+y*3.4),cos(uT*1.5+y*2.7))*.075*(1.35-y)*uFun+uFc.xz*sat(1.4-y);float R=(.055+.36*pow(sat((y-.36)/1.25),1.9)+.03*sin(y*13.-uT*7.))*uFat;float l=length(p.xz-c),d=R-l;d=min(d,(y-tip)*.9);hol=sat(d/max(R,.01));
 float an=atan(p.z-c.y,p.x-c.x);d+=.018*sin(an*2.+y*17.-uT*14.)+.010*sin(an*3.-y*31.-uT*19.);return d;}
void main(){vec2 s=v*2.-1.;vec3 rd=normalize(uF+uRt*s.x*uTan.x+uUp*s.y*uTan.y);float z=texelFetch(uZb,ivec2(gl_FragCoord.xy),0).r;float zl=2.*uNF.x*uNF.y/(uNF.y+uNF.x-(z*2.-1.)*(uNF.y-uNF.x))/dot(rd,uF);
 vec3 ro=transpose(uJ)*(uCam-uJo);rd=transpose(uJ)*rd;float W=uDW*1.0,a=dot(rd.xz,rd.xz),b=dot(ro.xz,rd.xz),c=dot(ro.xz,ro.xz)-(uDW<1.2?.945*.945:W*W*1.6),h=b*b-a*c;o=vec4(0);if(h<0.)return;h=sqrt(h);float t0=max((-b-h)/a,0.),t1=(-b+h)/a;
 vec3 iy=vec3((.05-ro.y)/rd.y,(uDH-.02-ro.y)/rd.y,0);t0=max(t0,min(iy.x,iy.y));t1=min(t1,max(iy.x,iy.y));t1=min(t1,zl);if(t1<=t0)return;
 float dt=uDW<1.2?.030:.030+.026*(uDW-1.),t=t0+dt*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 C=vec3(0);float T=1.;vec3 K=transpose(uJ)*KEY;float mu=dot(rd,K),ph=.55+.75*pow(sat(.5+.5*mu),5.);
 float ca=cos(uA),sa=sin(uA);float fogz=0.;
 for(int i=0;i<110;i++){if(t>t1||T<.015)break;vec3 p=ro+rd*t;float d=(atl(uD,p).r-.5)*1.25,hol,f=p.y<1.5?fun(p,hol):-.5;float m=max(d,f),st=dt;
  bool rn=uRain>0.&&p.y<1.2&&length(p.xz)<.93;
  if(m<-.10&&!rn){t+=clamp(-m*.55,dt,dt*3.);continue;}
  float den=0.;vec3 em=vec3(0);vec4 l=vec4(0);bool lit=false;
  if(m>-.12){float r=length(p.xz),an=uA+uSpin*1.5*(1.-r)+uSpin*(p.y-1.2)*.5;float c1=cos(an),s1=sin(an);vec3 n=p;n.xz=mat2(c1,s1,-s1,c1)*n.xz;float far=uDW<1.2?1.:.62;
    vec4 q=texture(uN,n*2.1*far+vec3(0,-uT*.05,0));float q2=texture(uN,n*4.7*far+vec3(.3,-uT*.09,.2)).g;float er=(1.-q.r)*.17+(1.-q.g)*.10+(1.-q2)*.065;float dd=d-(er-.105)/far*(uDW<1.2?1.:uTrunk>0.?.55:1.35);float bas=smoothstep(1.35,1.05,p.y)*step(p.y,1.6);dd=mix(dd,d+(q.a-.5)*.12,bas*.65);
    den=sat(dd/.055)*30.;if(uDW>1.2)den*=.42;float fd=sat((f+(q.g-.5)*.05)/.035);den=max(den,fd*mix(16.,30.,1.-hol));
    if(uFun>.6){float gy=p.y-.24,rg=length(p.xz-uFc.xz*1.2);float dust=smoothstep(.34,.05,rg+.25*gy)*smoothstep(.34,.0,gy)*smoothstep(.0,.05,gy)*sat((q.r-.25)*2.2)*sat((uFun-.6)*2.5);den+=dust*9.;em+=vec3(.20,.13,.07)*dust*0.;}
    if(den>.01){l=atl(uL,p);lit=true;float bo=l.g*l.g*12.;float e=sat(dd/.10),pw=.55+.45*e;float under=smoothstep(1.55,1.0,p.y)*step(p.y,1.6)*(uDW<1.2?1.:.6);
      vec3 am=mix(vec3(.012,.016,.030),vec3(.062,.088,.155),l.b)*(.55+.45*sat((p.y-.8)/1.2))*(1.-.35*under)+vec3(.03,.02,.012)*sat(.9-p.y);if(uDW>1.2)am*=2.1;vec3 S=KC*l.r*ph*pw*uSun+am+BC*bo*(1.+.25*e);S*=mix(1.,.55+.75*q.g,.8);S*=mix(vec3(.50,.55,.68),vec3(1.),sat(l.r*2.2+bo*.6));
      if(f>d)S=S*(.65+.5*sat(1.-hol))+vec3(.018,.018,.022);
      float a1=1.-exp(-den*st);C+=T*a1*S;T*=1.-a1;}}
  if(rn){float r=length(p.xz);float k=uRain*smoothstep(.93,.6,r)*smoothstep(.20,.34,p.y)*smoothstep(1.25,1.0,p.y);vec2 u=mat2(ca,sa,-sa,ca)*p.xz;float sk=texture(uN,vec3(u.x*2.6,p.y*.22+uT*.55,u.y*2.6)).b;float ds=k*(.35+2.2*smoothstep(.45,.85,sk));if(uSnow>.5)ds*=.7;if(!lit)l=atl(uL,p);
    vec3 S=KC*l.r*.30*uSun+vec3(.030,.040,.062)+BC*l.g*l.g*12.*.40;float a1=1.-exp(-ds*st);C+=T*a1*S;T*=1.-a1;}
  t+=st;}
 o=vec4(C,1.-T);}`;

  // ---- the solid things: land, cow, cork, tag ----
  const V_M = `layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec4 c;uniform mat4 uVP,uM;uniform int uKind;uniform vec4 uLegs,uHead;out vec3 P,N,O;out vec4 C;
mat3 rx(float t){float c=cos(t),s=sin(t);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 rz(float t){float c=cos(t),s=sin(t);return mat3(c,s,0,-s,c,0,0,0,1);}mat3 ry(float t){float c=cos(t),s=sin(t);return mat3(c,0,-s,0,1,0,s,0,c);}
void main(){vec3 p=a,m=n;if(uKind==1){float w=smoothstep(.50,.36,p.y)*step(p.x,.45)*step(-.47,p.x);if(w>0.&&abs(p.z)>.035){float L=p.x>0.?(p.z>0.?uLegs.x:uLegs.y):(p.z>0.?uLegs.z:uLegs.w);vec3 h=vec3(p.x>0.?.25:-.30,.48,0);mat3 R=rz(L*w);p=R*(p-h)+h;m=R*m;}
  float g=smoothstep(.27,.50,p.x)*smoothstep(.45,.62,p.y);if(g>0.){vec3 h=vec3(.36,.74,0);mat3 R=ry(uHead.x*g)*rz(uHead.y*g);p=R*(p-h)+h;m=R*m;}
  float tl=smoothstep(-.50,-.56,p.x);p.z+=tl*uHead.z*(.85-p.y);p.y=mix(p.y,p.y*uHead.w,1.);}
 O=a;vec4 w=uM*vec4(p,1);P=w.xyz;N=mat3(uM)*m;C=c;gl_Position=uVP*w;}`;
  const F_M = HEAD + `in vec3 P,N,O;in vec4 C;out vec4 o;uniform vec3 uCam;uniform int uKind;uniform float uWhite,uWet,uCowOn;uniform sampler2D uTag;uniform vec4 uCork;
void main(){vec3 n=normalize(N),V=normalize(uCam-P),c=C.rgb*C.rgb;if(dot(n,V)<-.35)n=-n;float gl=0.;vec3 pj=transpose(uJ)*(P-uJo);bool in_=length(pj.xz)<1.02&&pj.y<2.95;
 if(uKind==0){float g=f2(O.xz*38.),g2=n2(O.xz*150.);if(O.y<.165){float st=O.y*34.+.8*f2(O.xz*5.+O.y*9.);c=mix(vec3(.060,.030,.016),vec3(.16,.088,.045),.5+.5*sin(st*3.1));c=mix(c,vec3(.30,.26,.21),smoothstep(.77,.8,n2(vec2(atan(O.z,O.x)*22.,O.y*46.))));c*=.7+.5*g2;}
   else if(C.a<.1){c*=.55+.9*g*.9+.25*g2;}
   float up=smoothstep(.25,.75,n.y);c=mix(c,vec3(.80,.86,.95)*(.85+.2*g),up*smoothstep(.0,.35,uWhite-.45*g)*step(.165,O.y));}
 if(uKind==1){float sp=n2(O.xy*90.+O.z*40.);c*=.85+.3*sp;gl=.18;}
 if(uKind==2){float a=atan(O.z,O.x);vec2 u=(O.y<.006||O.y>.597)?O.xz*1.:vec2(a*.67,O.y);float sp=smoothstep(.60,.74,n2(u*vec2(17.,23.)+3.)),s2=smoothstep(.63,.72,n2(u*vec2(46.,40.))),ln=smoothstep(.74,.83,n2(u*vec2(7.,44.)+9.));c=mix(vec3(.50,.285,.135),vec3(.64,.40,.21),f2(u*7.));c*=1.-.62*sp*n2(u*60.)-.38*s2;c*=1.-.5*ln;
   if(uCowOn>0.&&O.y>.2){float d=length((O.xz-vec2(.03,0))*vec2(1.,1.9));c*=1.-.55*uCowOn*smoothstep(.34,.05,d);}c*=1.-.4*uWet;gl=uWet*.6;}
 if(uKind==3){vec4 t=texture(uTag,vec2(O.x/.62+.5,.5-O.y/.40));c=t.rgb*t.rgb;if(t.a<.5)discard;if(!gl_FrontFacing)c=vec3(.62,.50,.33);}
 vec4 l=vec4(1,0,1,0);if(in_||abs(pj.x)<uDW&&abs(pj.z)<uDW&&uDW>1.2)l=atl(uL,pj);float bo=l.g*l.g*12.;
 vec3 B=normalize(uJ*uB0.xyz+uJo-P);float bw=sat(.45+.55*dot(n,B)),kd=sat((dot(n,KEY)+.12)/1.12);
 float ao=1.;if(uKind==0&&O.y>.165)ao=C.a>.3&&C.a<.8?.75:1.;
 vec3 am=mix(vec3(.050,.030,.018),vec3(.085,.115,.185),.5+.5*n.y)*(in_?.70:1.)+vec3(.02,.016,.012);
 if(uKind==1)am*=in_?1.5:2.3;
 vec3 r=c*(KC*kd*l.r*uSun*(in_?.75:.9)+am*ao+BC*bo*bw*(in_?.8:1.));
 float rim=pow(1.-sat(dot(n,V)),3.);r+=(KC*.10*sat(dot(n,KEY)+.6)*uSun*l.r+am*.4)*rim;
 vec3 H=normalize(V+KEY);r+=KC*uSun*l.r*pow(sat(dot(n,H)),40.)*gl*.6;
 if(uKind==0&&C.a>.85)r+=vec3(1.,.55,.18)*2.4;if(uKind==1&&C.a>.85)r+=pow(sat(dot(n,normalize(V+vec3(-.3,.6,.3)))),60.)*1.5;
 o=vec4(tone(r),1);}`;
  const F_Z = `precision mediump float;out vec4 o;void main(){o=vec4(1);}`;

  // ---- 6 the room ----
  const F_ROOM = HEAD + `in vec2 v;out vec4 o;uniform vec3 uCam,uF,uRt,uUp;uniform vec2 uTan;uniform sampler2D uW,uR,uWood,uC;uniform mat4 uVP;uniform float uWet,uDrops,uLow,uAll;uniform vec4 uCork;uniform float uCorkUp;
vec3 wall(vec3 P,float lod){vec2 u=vec2(P.x/14.+.5,P.y/7.);vec4 w=texture(uW,vec2(1.-abs(1.-abs(u.x)),u.y));float b=texture(uR,vec2(.5+.5*clamp(u.x,.003,.997),sat(u.y))).r;b=b*b*6.;return w.rgb*(1.05)+(w.rgb*1.4+w.a*vec3(.05,.055,.06))*BC*b*15.;}
vec3 hitw(vec3 P,vec3 d){float t=(-4.6-P.z)/min(d.z,-1e-4);vec3 q=P+d*t;if(d.z>-.02||q.y>7.5)return vec3(.02,.028,.034);return wall(q,0.);}
float drop(vec2 p,out vec2 g){g=vec2(0);float s=0.;for(int k=0;k<3;k++){float f=float(k);vec2 u=p*(1.5+f*.45)+f*7.3,i=floor(u),w=fract(u)-.5;float ti=uT*1.7+h2(i+f*31.)*9.,c=floor(ti),a=fract(ti);if(h2(i+c*3.7+f)>uDrops)continue;vec2 o=(vec2(h2(i+c*1.3+f),h2(i+c*2.1+5.))-.5)*.5,d=w-o;float r=length(d),e=r-a*.30,q=exp(-e*e*1500.)*(1.-a)*(1.-a)*(1.-a)*.6;g+=normalize(d+1e-4)*q*sin(e*70.);s+=q;}return s;}
void main(){vec2 s=v*2.-1.;vec3 rd=normalize(uF+uRt*s.x*uTan.x+uUp*s.y*uTan.y);float tw=(-4.6-uCam.z)/min(rd.z,-1e-4),tt=rd.y<0.?-uCam.y/rd.y:1e9;vec3 c;
 if(tt<tw){vec3 P=uCam+rd*tt;vec2 u=vec2((P.x+5.)/10.,(P.z+4.6)/9.);float far=smoothstep(1.5,-3.5,P.z);vec4 w=texture(uWood,u,far*2.5);vec3 al=w.rgb*w.rgb;al*=.86+.28*n2(P.xz*vec2(14.,230.))*(1.-far);
   vec4 L=texture(uR,vec2(clamp(u.x,.004,.996)*.5,sat(u.y)));float bo=L.r*L.r*6.,k=L.g/.6;vec2 e=vec2(P.x,P.z);
   // the window the evening comes through: two panes on the table
   vec2 g=P.xz+KEY.xz/KEY.y*0.;float al1=g.y+g.x*.36,pane=smoothstep(-3.6,-2.6,al1)*smoothstep(3.7,2.9,al1);pane*=.80+.20*smoothstep(.04,.16,abs(al1-1.55));pane*=.55+.45*smoothstep(5.,1.,length(e-vec2(-.5,.4)));
   float r0=length(P.xz-uJo.xz),ao=1.-.75*exp(-max(r0-.98,0.)*7.)*uAll;if(uCorkUp<=0.){float rc=length(P.xz-uCork.xz);ao*=1.-.7*exp(-max(rc-.62,0.)*9.)*smoothstep(1.2,0.,uCork.y);}
   vec2 gr=vec2(0);float ri=0.;if(uDrops>0.)ri=drop(P.xz,gr);float wet=uWet*sat(1.25-.8*w.a+.6*f2(P.xz*1.4));
   al*=1.-.45*wet;vec3 d=al*(KC*.95*pane*k*uSun*KEY.y*2.+vec3(.045,.055,.082)*ao+BC*bo*8.*ao);
   vec3 n=normalize(vec3((w.a-.5)*.05+gr.x*.5,1.,(n2(P.xz*vec2(3.,40.))-.5)*.035*(1.-wet)+gr.y*.5));vec3 rf=reflect(rd,n);float F=.035+.60*pow(1.-sat(dot(n,-rd)),4.);F*=mix(.55+.4*w.a,1.6,wet);
   vec3 env=hitw(P,rf);// the jar seen again in the polish
   float tz=(0.-P.z)/min(rf.z,-1e-4);if(rf.z<0.&&P.z>0.){vec3 q=P+rf*tz;vec4 cp=uVP*vec4(q,1);vec2 uv=cp.xy/cp.w*.5+.5;float bl=(1.-wet*.8)*(.004+.006*q.y);vec4 m=vec4(0);for(int i=0;i<4;i++)m+=texture(uC,uv+vec2(float(i)-1.5,(float(i&1)-.5)*3.)*bl);m*=.25;float in_=smoothstep(1.02,.9,abs(q.x-uJo.x))*step(q.y,3.4);env=mix(env,env*.55,in_*uAll);env=env*(1.-m.a)+m.rgb*1.25;}
   c=d+env*F*(1.+.4*wet)*ao;c+=ri*vec3(.10,.12,.16)*(.6+bo*4.+uSun);
   c*=mix(1.,.55,smoothstep(1.6,4.2,P.z));c=mix(c,wall(vec3(P.x,.05,-4.6),0.)*.6,smoothstep(-3.6,-4.6,P.z)*.6);}
 else c=wall(uCam+rd*tw,0.);
 // the evening dust in the light that comes past the jar
 float beam=smoothstep(.9,.0,abs((s.y-.15)+(s.x+.55)*.42))*smoothstep(.9,-.8,s.x);c+=KC*.012*beam*uSun;
 vec2 q=s*vec2(.8,.9);c*=1.-.42*smoothstep(.35,1.6,dot(q,q));o=vec4(tone(c)+(h2(gl_FragCoord.xy+fract(uT)*61.)-.5)/200.,1);}`;
  const F_COMP = HEAD + `in vec2 v;out vec4 o;uniform sampler2D uC;uniform vec2 uPx;void main(){vec4 c=texture(uC,v)*.36;for(int i=0;i<4;i++){float a=float(i)*1.5708+.78;c+=texture(uC,v+vec2(cos(a),sin(a))*uPx)*.16;}if(c.a<.002)discard;o=vec4(tone(c.rgb/c.a)*c.a,c.a);}`;

  // ---- lightning, rain, snow ----
  const V_B = HEAD + `layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec4 k;uniform mat4 uVP;uniform vec2 uPix;uniform vec3 uCam;out vec3 e;out float I;
void main(){vec4 A=uVP*vec4(a,1),B=uVP*vec4(b,1);vec2 p=A.xy/A.w*uPix,q=B.xy/B.w*uPix,d=q-p;float l=length(d);bool dot_=l<1e-3;d=dot_?vec2(1,0):d/l;vec2 n=vec2(-d.y,d.x);bool end=k.x>0.;vec4 C=end?B:A;float w=k.z*uPix.y/C.w;vec2 s=(end?q:p)+n*k.y*w+d*(end?1.:-1.)*w;e=vec3(k.y,(end?1.+w/max(l,1e-3):-w/max(l,1e-3)),dot_?1.:l/w);if(dot_)e.y=k.x>0.?1.:-1.;
 vec3 P=transpose(uJ)*((end?b:a)-uJo),V=transpose(uJ)*(uCam-uJo)-P;V/=length(V);float t=0.;for(int i=0;i<9;i++)t+=sat((atl(uD,P+V*(float(i)+.7)*.10).r-.5)*6.);I=k.w*mix(exp(-t*.42),1.,dot_?1.:0.);gl_Position=vec4(s/uPix*C.w,C.z-.02,C.w);}`;
  const F_B = `precision highp float;in vec3 e;in float I;out vec4 o;void main(){float r,k=1.;if(e.z==1.)r=length(e.xy);else{r=abs(e.x);float x=e.y*e.z;k=smoothstep(-1.,1.,x)-smoothstep(-1.,1.,x-e.z);}if(r>1.)discard;float g=1.-r;vec3 c=vec3(.36,.36,1.)*(g*g*g*1.1)+vec3(1.,.95,1.)*smoothstep(.17,.07,r)*2.2;if(e.z==1.)c=vec3(.50,.52,1.)*g*g*g*.9;o=vec4(c*I*k,0.);}`;
  const V_S = HEAD + `uniform mat4 uVP;uniform vec3 uCam,uDown;uniform int uMode;uniform float uAm,uA,uFun;uniform vec3 uFc;out vec2 e;out float A;
void main(){int i=gl_InstanceID,c=gl_VertexID;float f=float(i),a=h1(f+.1),b=h1(f*1.7+.4),d=h1(f*2.3+.9);vec2 q=vec2(c==1||c==2||c==4?1.:-1.,c==2||c==4||c==5?1.:-1.);vec3 P,L;float w,I=1.;A=step(h1(f*3.3+.7)*.999,uAm);
 if(uMode==0){float r=sqrt(b)*.86,th=d*6.283+uA*.6,y=1.12-fract(a*7.+uT*(1.5+.5*b))*.86;P=uJ*(vec3(cos(th)*r,y,sin(th)*r))+uJo;L=uDown*.085;w=.0042;vec4 l=atl(uL,vec3(cos(th)*r,y,sin(th)*r));I=.20+.5*l.r*uSun+l.g*l.g*9.;}
 else if(uMode==1){float r=sqrt(b)*.88,y=1.2-fract(a*7.+uT*(.17+.08*b))*.95,th=d*6.283+uA*.35+.6*sin(uT*.7+b*9.);P=uJ*(vec3(cos(th)*r,y,sin(th)*r))+uJo;L=vec3(0);w=.010+.008*a;vec4 l=atl(uL,vec3(cos(th)*r,y,sin(th)*r));I=.55+.7*l.r*uSun+l.g*l.g*9.;}
 else if(uMode==2){float x=a*7.6-3.8,z=b*5.5-3.2,y=5.6-fract(d*9.+uT*(1.15+.25*a))*5.6;P=vec3(x,y,z);L=vec3(.03,-.34,0);w=.0074;if(length(P.xz)<1.05&&y<3.1)A=0.;I=.20+.55*uB0.w;}
 else if(uMode==3){float g=floor(f/4.),t=uT*1.5+h1(g)*9.,k=floor(t),u=fract(t);float x=h1(g*3.1+k)*6.4-3.2,z=h1(g*5.3+k*1.7)*5.4-2.4;if(length(vec2(x,z))<1.04)A=0.;float an=(f-g*4.)*1.57+h1(g+k)*6.;float s=u*.62;P=vec3(x+cos(an)*s*.28,.01+s*1.15-s*s*3.2,z+sin(an)*s*.28);if(P.y<0.)A=0.;L=vec3(0);w=.013*(1.-u*.6);I=.6+1.4*uB0.w;}
 else{float s=fract(a*3.+uT*(.16+.1*b)),r=.10+.36*s*(.5+b),th=d*6.283-uT*(7.-4.*s);vec3 p=vec3(cos(th)*r,.28+1.1*s,sin(th)*r)+uFc*sat(1.4-s*1.4);P=uJ*p+uJo;L=vec3(-sin(th),.2,cos(th))*.022;w=.008+.006*b;I=-1.;A*=uFun*smoothstep(0.,.1,s)*smoothstep(1.,.8,s);}
 vec3 V=normalize(uCam-P),X=length(L)>0.?normalize(cross(L,V)):normalize(cross(vec3(0,1,0),V)),Y=length(L)>0.?L*.5:cross(V,X)*w;vec3 W=P+X*q.x*w+Y*q.y;e=q;if(length(L)==0.||uMode==4)e=q;else e.y*=.0;A*=I;gl_Position=uVP*vec4(W,1);if(A==0.)gl_Position=vec4(2,2,2,1);}`;
  const F_S = `precision highp float;in vec2 e;in float A;out vec4 o;void main(){float r=length(e);if(r>1.)discard;float g=1.-r*r;if(A<0.){o=vec4(vec3(.10,.07,.045)*g*-A,g*-A);return;}float a=min(1.,A*g*.55);o=vec4(vec3(.80,.88,1.)*a,a*.6);}`;

  // ---- the glass ----
  const V_G = `layout(location=0)in vec3 a;layout(location=1)in vec3 n;uniform mat4 uVP;uniform mat3 uJ;uniform vec3 uJo;out vec3 P,N,O;void main(){O=a;P=uJ*a+uJo;N=uJ*n;gl_Position=uVP*vec4(P,1);}`;
  const F_G = HEAD + `in vec3 P,N,O;out vec4 o;uniform vec3 uCam;uniform sampler2D uW;uniform float uBack,uTurn,uDew;uniform vec4 uTouch;
vec3 env(vec3 r){vec3 c=vec3(.004,.005,.008);vec3 a=normalize(vec3(-.62,.40,.68)),x=normalize(cross(vec3(0,1,0),a)),y=cross(a,x);float d=dot(r,a);if(d>0.){vec2 u=vec2(dot(r,x),dot(r,y))/d;float f=.035,m=smoothstep(.34+f,.34,abs(u.x))*smoothstep(.62+f,.62,abs(u.y));m*=smoothstep(.02,.045,abs(u.x))*smoothstep(.02,.045,abs(u.y-.12));c+=vec3(.42,.60,1.)*.75*m;}
 c+=vec3(1.,.55,.22)*2.2*smoothstep(.93,.985,dot(r,normalize(vec3(.80,.25,.55))));c+=KC*1.6*smoothstep(.90,.97,dot(r,KEY))*uSun;if(r.z<-.05){vec3 q=vec3(0,1.6,0)+r*(4.6/-r.z);c+=texture(uW,vec2(clamp(q.x/14.+.5,.02,.98),clamp(q.y/7.,.02,.98))).rgb*.9;}return c;}
void main(){vec3 V=normalize(uCam-P),n=normalize(N);if(dot(n,V)<0.)n=-n;float th=atan(O.z,O.x)+uTurn;vec2 w=vec2(n2(vec2(th*3.,O.y*2.)),n2(vec2(th*3.+9.,O.y*2.)))-.5;n=normalize(n+uJ*vec3(w.x,w.y,w.x)*.035);
 vec4 dr=vec4(0);if(uDew>0.&&uBack<.5&&O.y>.3&&O.y<2.75){for(int k=0;k<2;k++){float f=float(k),sc=16.+f*15.;vec2 u=vec2(th*sc*.62,O.y*sc);if(k==0)u.y+=uT*.6*step(.8,h1(floor(u.x)))*(.5+.5*sin(uT*.7+floor(u.x)));vec2 i=floor(u);float h=h2(i+f*17.);vec2 q=fract(u)-.5-(vec2(h2(i+3.),h2(i+8.))-.5)*.5;float R=.30*fract(h*7.),l=length(q*vec2(1.,.85));if(h<uDew*.55&&l<R){vec2 g=q/R;dr=vec4(g,1.,smoothstep(R,R*.7,l));}}}
 float nv=sat(dot(n,V)),e=pow(1.-nv,2.6),F=.04+.96*pow(1.-nv,5.);vec3 r=reflect(-V,n),R=env(r);
 float base=smoothstep(.17,.05,O.y),lip=smoothstep(2.86,2.95,O.y);
 vec3 rf=refract(-V,n,.72);vec3 q=P+rf*((-4.6-P.z)/min(rf.z,-.05));vec3 thru=texture(uW,vec2(clamp(q.x/14.+.5,.02,.98),clamp(q.y/7.,.02,.98))).rgb;
 float b=(uB0.w/(.35+dot(P-uJo-uJ*uB0.xyz,P-uJo-uJ*uB0.xyz))+uB1.w*.5);
 float a=sat(e*.75+base*.35+lip*.28)*(uBack>.5?.55:1.);vec3 body=mix(vec3(.012,.020,.019),thru*vec3(.75,.95,.90),.7)+vec3(.03,.045,.045)*uSun*.5*e;
 vec3 c=body*a+R*F*(uBack>.5?.45:1.)*(1.+lip+base*.5)+BC*b*(e*.42+lip*.22+base*.20);c+=KC*uSun*(.16*e*sat(dot(n,KEY)+.3)+.05*lip+.05*base*n2(vec2(th*9.,O.y*30.)));
 if(dr.w>0.){vec2 g=dr.xy;float s=smoothstep(.45,.15,length(g-vec2(-.35,.40))),u=smoothstep(.2,.9,-g.y+.15*g.x);c+=dr.w*(vec3(.75,.85,1.)*.22*s+(vec3(.025,.032,.045)+BC*b*.35+KC*.05*uSun)*u);a=max(a,dr.w*.22);}
 if(uTouch.w>0.&&uBack<.5){float d=length(P-uTouch.xyz);c+=vec3(.55,.60,1.)*uTouch.w*(.55*exp(-d*d*42.)+1.4*exp(-d*d*700.));}
 o=vec4(tone(c/max(a,.35))*max(a,.35),a);float m=max(o.r,max(o.g,o.b));}`;

  window.Scene = (gl, MESH, o) => {
    const P = Live.program, small = o.small, prog = { noise: P(gl, FSQ, F_NOISE), D: P(gl, FSQ, F_D), L: P(gl, FSQ, F_L), R: P(gl, FSQ, F_R), W: P(gl, FSQ, F_W), blur: P(gl, FSQ, F_BLUR), wood: P(gl, FSQ, F_WOOD), C: P(gl, FSQ, F_C), M: P(gl, V_M, F_M), Z: P(gl, V_M, F_Z), room: P(gl, FSQ, F_ROOM), comp: P(gl, FSQ, F_COMP), B: P(gl, V_B, F_B), S: P(gl, V_S, F_S), G: P(gl, V_G, F_G) };
    const half = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear'); const aniso = gl.getExtension('EXT_texture_filter_anisotropic'), empty = gl.createVertexArray();
    const tex = (w, h, f = gl.RGBA8, fm = gl.RGBA, ty = gl.UNSIGNED_BYTE, near) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, fm, ty, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    const target = (w, h, t, z) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (z) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0); return { f, t, z, w, h }; };
    const rt = (w, h, ...a) => target(w, h, tex(w, h, ...a)), Dt = rt(AT, AT), Lt = rt(AT, AT), Rt = rt(small ? 384 : 512, small ? 192 : 256), WW = small ? 640 : 960, W0 = rt(WW, WW / 2), W1 = rt(WW, WW / 2); let Ct = null; gl.bindTexture(gl.TEXTURE_2D, W0.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const use = (p, set) => { gl.useProgram(p.p); let n = 0; for (const k in set) { const u = p.u[k], v = set[k]; if (u === undefined || u === null) continue; if (v && v.tex) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(v.d3 ? gl.TEXTURE_3D : gl.TEXTURE_2D, v.tex); gl.uniform1i(u, n++); } else if (v && v.int !== undefined) gl.uniform1i(u, v.int); else if (typeof v === 'number') gl.uniform1f(u, v); else if (v.length === 16) gl.uniformMatrix4fv(u, false, v); else if (v.length === 9) gl.uniformMatrix3fv(u, false, v); else if (v.length === 24) gl.uniform4fv(u, v); else gl['uniform' + v.length + 'fv'](u, v); } };
    const full = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.f : null); if (t) gl.viewport(0, 0, t.w, t.h); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); }, T = t => ({ tex: t.t || t });
    // the noise, grown once, slice by slice
    const NZ = 64, N3 = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, N3); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, NZ, NZ, NZ); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT);
    const nf = gl.createFramebuffer(); gl.disable(gl.BLEND); for (let z = 0; z < NZ; z++) { gl.bindFramebuffer(gl.FRAMEBUFFER, nf); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, N3, 0, z); use(prog.noise, { uZ: (z + .5) / NZ }); full({ f: nf, w: NZ, h: NZ }); }
    const wd = small ? 1024 : 2048, wood = tex(wd, wd / 2 * (small ? 2 : 1)), wh = wd / 2 * (small ? 2 : 1); { const t = target(wd, wh, wood); use(prog.wood, {}); full(t); gl.deleteFramebuffer(t.f); gl.bindTexture(gl.TEXTURE_2D, wood); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameteri(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
    const tag = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tag); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, o.tag); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameteri(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    const vao = m => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 24); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); gl.bindVertexArray(null); return { v, n: m.i.length }; };
    const G = {}; for (const k in MESH) G[k] = vao(MESH[k]);
    const bv = gl.createVertexArray(), bb = gl.createBuffer(); gl.bindVertexArray(bv); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, 240000, gl.DYNAMIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([i, n, f]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, f); }); gl.bindVertexArray(null);

    const cam = { p: [0, 2.3, 9.6], t: [0, 1.6, 0], v: 1, near: .5, far: 40 }, V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nor: a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); } };
    function view(aspect) { const F = V.nor(V.sub(cam.t, cam.p)), R = V.nor(V.cross(F, [0, 1, 0])), U = V.cross(R, F), ty = cam.v, tx = ty * aspect, n = cam.near, f = cam.far, d = [-V.dot(R, cam.p), -V.dot(U, cam.p), -V.dot(F, cam.p)], A = (f + n) / (f - n), B = -2 * f * n / (f - n); cam.F = F; cam.R = R; cam.U = U; cam.tan = [tx, ty]; cam.VP = new Float32Array([R[0] / tx, U[0] / ty, F[0] * A, F[0], R[1] / tx, U[1] / ty, F[1] * A, F[1], R[2] / tx, U[2] / ty, F[2] * A, F[2], d[0] / tx, d[1] / ty, d[2] * A + B, d[2]]); }
    const ray = (x, y) => V.nor([0, 1, 2].map(i => cam.F[i] + cam.R[i] * x * cam.tan[0] + cam.U[i] * y * cam.tan[1]));
    let odd = 0;
    function draw(bw, bh, s) {
      const cs = s.fine || (bw * bh > 1.6e6 ? .5 : small ? .5 : .62), cw = Math.max(8, Math.round(bw * cs)), ch = Math.max(8, Math.round(bh * cs));
      if (!Ct || Ct.w !== cw || Ct.h !== ch) { if (Ct) { gl.deleteTexture(Ct.t); gl.deleteTexture(Ct.z); gl.deleteFramebuffer(Ct.f); gl.deleteFramebuffer(Ct.zf); } const z = tex(cw, ch, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, true), c = half ? tex(cw, ch, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT) : tex(cw, ch); Ct = target(cw, ch, c); const zf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, zf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0); gl.drawBuffers([gl.NONE]); Ct.z = z; Ct.zf = zf; }
      const U = Object.assign({ uN: { tex: N3, d3: 1 }, uD: T(Dt), uL: T(Lt), uR: T(Rt), uW: T(W1), uC: T(Ct), uWood: { tex: wood }, uTag: { tex: tag }, uVP: cam.VP, uCam: cam.p, uF: cam.F, uRt: cam.R, uUp: cam.U, uTan: cam.tan, uNF: [cam.near, cam.far] }, s.u);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); const only = (p, t, more) => { const u = Object.assign({}, U, more); for (const k in u) if (u[k] && u[k].tex && t && u[k].tex === t.t) delete u[k]; use(p, u); full(t); };
      only(prog.D, Dt); only(prog.L, Lt); only(prog.R, Rt); if (!(odd++ & 1) || s.fine) { only(prog.W, W0); gl.bindTexture(gl.TEXTURE_2D, W0.t); gl.generateMipmap(gl.TEXTURE_2D); only(prog.blur, W1, { uS: T(W0), uR: .0085 }); }
      const solids = p => { for (const m of s.solids) { use(p, Object.assign({}, U, { uKind: { int: m.kind }, uM: m.m, uLegs: m.legs || [0, 0, 0, 0], uHead: m.head || [0, 0, 0, 1] })); gl.bindVertexArray(G[m.g].v); gl.drawElements(gl.TRIANGLES, G[m.g].n, gl.UNSIGNED_SHORT, 0); } };
      gl.bindFramebuffer(gl.FRAMEBUFFER, Ct.zf); gl.viewport(0, 0, cw, ch); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); solids(prog.Z); gl.disable(gl.DEPTH_TEST); only(prog.C, Ct, { uZb: { tex: Ct.z } });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, bw, bh); gl.clear(gl.DEPTH_BUFFER_BIT); only(prog.room, null); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);
      const glass = back => { gl.enable(gl.CULL_FACE); gl.cullFace(back ? gl.FRONT : gl.BACK); gl.depthMask(false); use(prog.G, Object.assign({}, U, { uBack: back ? 1 : 0 })); gl.bindVertexArray(G.glass.v); gl.drawElements(gl.TRIANGLES, G.glass.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE); };
      glass(true); gl.depthMask(true); gl.disable(gl.BLEND); solids(prog.M); gl.enable(gl.BLEND); gl.depthMask(false);
      const fall = (mode, n, am) => { if (am <= 0) return; use(prog.S, Object.assign({}, U, { uMode: { int: mode }, uAm: am })); gl.bindVertexArray(empty); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); };
      gl.disable(gl.DEPTH_TEST); only(prog.comp, null, { uPx: [.8 / cw, .8 / ch] }); gl.enable(gl.DEPTH_TEST);
      for (const f of s.falls) fall(...f);
      if (s.bolt.n) { gl.bindVertexArray(bv); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.bolt.v.subarray(0, s.bolt.n * 10)); use(prog.B, Object.assign({}, U, { uPix: [bw / 2, bh / 2] })); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, s.bolt.n); gl.enable(gl.DEPTH_TEST); }
      glass(false); gl.depthMask(true);
    }
    return { cam, view, ray, draw, V };
  };
})();
