/* wool.js - the graphics card's half. One stitch (two fat bends of yarn) is drawn some fifteen thousand times along the rows
   counted in shape.js. Yarn is a flat ribbon turned to the eye; its roundness, its three twisted strands and its fluff are worked out per point. */
(() => {
  'use strict';
  const S = Shape, HEAD = 'precision highp float;precision highp int;precision highp sampler2DShadow;\n';
  const SURF = `uniform vec4 uP[8];uniform float uQ[8];uniform vec3 uUp;uniform vec2 uCap;uniform vec4 uCut;uniform vec4 uRow;uniform mat4 M;uniform vec3 uEye;uniform float uT;
vec4 gp(int j){return j<0?2.*uP[0]-uP[1]:j>7?2.*uP[7]-uP[6]:uP[j];}float gq(int j){return j<0?2.*uQ[0]-uQ[1]:j>7?2.*uQ[7]-uQ[6]:uQ[j];}
vec3 surf(float s,float f,float off){float x=clamp(s,0.,1.)*7.;int i=min(int(x),6);float t=x-float(i),t2=t*t,t3=t2*t;vec4 w=vec4(-.5*t+t2-.5*t3,1.-2.5*t2+1.5*t3,.5*t+2.*t2-1.5*t3,.5*t3-.5*t2),d=vec4(-.5+2.*t-1.5*t2,-5.*t+4.5*t2,.5+4.*t-4.5*t2,1.5*t2-t);
 vec4 a=gp(i-1),b=gp(i),c=gp(i+1),e=gp(i+2),p=a*w.x+b*w.y+c*w.z+e*w.w;vec3 T=normalize(a.xyz*d.x+b.xyz*d.y+c.xyz*d.z+e.xyz*d.w),X=normalize(cross(uUp,T)),Y=cross(T,X);float q=gq(i-1)*w.x+gq(i)*w.y+gq(i+1)*w.z+gq(i+2)*w.w;
 float k=1.;if(s<uCap.x){k=1.-s/uCap.x;k=sqrt(max(0.,1.-k*k));}if(1.-s<uCap.y){float m=1.-(1.-s)/uCap.y;k=min(k,sqrt(max(0.,1.-m*m)));}
 return p.xyz+(X*(p.w+off)*cos(f)+Y*(q+off)*sin(f))*k;}
// rows still to go before the thread reaches this place. uCut: rows gone, where round the body the step is, how lively, 1/width of a row
float togo(float row,float f){return row+fract((f-uCut.y)*uCut.w)-uCut.x;}
float curl(float row){float e=row-uCut.x;return uCut.z*(.020+.05*exp(-max(e,0.)*.45)*(1.+.35*sin(uT*31.+e)))*uRow.w;}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
  const DYE = `uniform vec3 uCol,uCol2;uniform int uPat;uniform vec3 uBand;uniform vec4 uBC[5];
vec3 dye(float s,float f,float row,float seed){float n=.86+.28*seed;if(uBand.z>0.){float y=uBand.x+uBand.y*(row+f*.159)/uRow.x+(seed-.5)*.012;vec3 c=uBC[4].rgb;for(int i=3;i>=0;i--)if(y<uBC[i].w)c=uBC[i].rgb;if(c.b>.12&&c.r<.05){if(hash(vec2(row,floor(f*9.)))>.94)c=vec3(.8,.75,.6);}return c*n;}
 if(uPat==2)return(row>uRow.x-3.5?uCol2:uCol)*n;
 if(uPat==3){float k=fract(s*3.5);return(s>.10&&k<.30+.16*seed||s<.06?uCol2:uCol*(.7+.7*seed));}
 if(uPat==4){float id=floor(f/uRow.y+.5)-uRow.z,r=mod(row,17.),z=abs(mod(id,8.)-4.);bool q=r==3.&&mod(id,4.)<1.||r==13.&&mod(id,4.)<1.||(r>5.&&r<11.&&abs(z-(r-6.))<.6);return mix(uCol,uCol2,q?1.:.16*step(.8,seed))*(.9+.2*seed);}
 if(uPat==5){return uCol*n;}
 return uCol*n;}
`;
  const LIT = `uniform vec3 uKey,uMoon,uMoonC,uAmb,uGnd;uniform mat4 MS;uniform sampler2DShadow uSh;uniform float uDay;
const vec3 K=normalize(vec3(-.52,.80,.62));
float shade(vec3 p,vec3 n){vec4 q=MS*vec4(p+n*.035,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(.002)))||any(greaterThan(s,vec3(.998))))return 1.;float a=0.;for(int i=0;i<TAPS;i++){float t=float(i)*2.4+gl_FragCoord.x*.7+gl_FragCoord.y*1.9;a+=textureLod(uSh,vec3(s.xy+vec2(cos(t),sin(t))*.0035*sqrt((float(i)+.5)/float(TAPS)),s.z-.004),0.);}return a/float(TAPS);}
vec3 lit(vec3 p,vec3 n,vec3 v,vec3 c,float ao,float sh,float fz){vec3 m=uMoon-p;float l2=dot(m,m);m/=sqrt(l2);float k=max(0.,(dot(n,K)+.22)/1.22),w=max(0.,(dot(n,m)+.4)/1.4),f=pow(1.-max(dot(n,v),0.),2.5)*fz;
 vec3 a=mix(uGnd,uAmb,n.y*.5+.5),L=uKey*k*sh*mix(.45,1.,ao)+uMoonC*w*9./(l2+3.)*mix(.5,1.,ao)+a*ao;
 return c*L+(c*.6+.05)*f*(uKey*sh*.35+uMoonC*w*9./(l2+3.)+a*ao*1.1);}
vec3 tone(vec3 c){c=max(c,0.);c=1.-exp(-c*1.15);c=c*c*(3.-2.*c)*.30+c*.70;return pow(c,vec3(1./2.2));}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
`;
  // everything made of yarn ends here
  const OUTV = `out vec3 vP,vW,vD;out vec4 vA;flat out vec3 vC;flat out float vS;
void yarn(vec3 p,vec3 d,float side,float r,float len,float ao,vec3 c,float seed){vec3 V=normalize(uEye-p);vec3 W=cross(d,V);W/=max(length(W),1e-5);const float F=1.42;vP=p+W*side*r*F;vW=W;vD=normalize(d);vA=vec4(side*F,len,ao,r);vC=c;vS=seed;gl_Position=M*vec4(vP,1.);}
void none(){gl_Position=vec4(2.,2.,2.,1.);vP=vW=vD=vec3(0);vA=vec4(0);vC=vec3(0);vS=0.;}
`;
  const YARNF = T => HEAD + `#define TAPS ${T}\n` + LIT + `in vec3 vP,vW,vD;in vec4 vA;flat in vec3 vC;flat in float vS;uniform vec3 uEye;uniform float uGlow;out vec4 o;
void main(){float x=vA.x,ax=abs(x),L=vA.y,px=fwidth(x);
 // fluff: single hairs stand out past the edge
 float al=clamp((.96-ax)/max(px,.02)+.5,0.,1.);if(ax>.9){float u=max(0.,ax-.93)/.49,q=L*7.+u*2.2*(vn(vec2(L*2.,vS*31.+sign(x)))-.5)*3.+vS*50.,id=floor(q),r=h1(vec2(id,sign(x)+vS*7.)),w=fwidth(L)*7.,one=step(u,r*r)*clamp((.11+.05*r-abs(fract(q)-.5))/max(w,.02)+.5,0.,1.)*step(.25,r);al=max(al,mix(one,.42*(1.-u)*(1.-u),clamp(w*1.6-.3,0.,1.)));}if(al<.05)discard;
 float xx=clamp(x,-.995,.995),th=asin(xx);vec3 D=normalize(vD),W=normalize(vW),B=normalize(cross(W,D)),n=W*xx+B*sqrt(1.-xx*xx);
 float ph=L*1.15-th*1.05,fd=clamp(1.3-fwidth(ph)*1.1,0.,1.),c=cos(ph),rd=abs(sin(ph)),s=sign(sin(ph));n=normalize(n+(W*.75-D*.5)*c*s*.42*fd);
 float fib=vn(vec2(ph*7.,(L+th*1.2)*2.2+vS*37.)),ff=clamp(1.4-fwidth(ph*7.)*.9,0.,1.);
 float ao=vA.z*mix(1.,mix(.50,1.08,smoothstep(0.,.55,rd)),fd)*mix(1.,.72,smoothstep(.55,1.,ax));
 vec3 v=normalize(uEye-vP),col=vC*(1.+(fib-.5)*.55*ff);col=mix(col*col*1.6,col,clamp(ao*.9+.25,0.,1.));
 vec3 q=lit(vP,n,v,col,ao,shade(vP,n),1.)*(1.-.62*min(1.,uGlow));q+=vC*uGlow*(.12+1.25*ao*ao)*(.70+.40*dot(n,v));
 o=vec4(tone(q),al);}`;
  const SEG = 6, STITCHV = HEAD + SURF + DYE + OUTV + `layout(location=0) in vec4 a;layout(location=1) in vec2 b;
vec3 leg(float t,float k){return vec3(k*(.075+.30*smoothstep(0.,1.,t)),-.84+1.68*t,.30*sin(3.14159*clamp(t,0.,1.))-.06);}
void main(){int q=gl_VertexID&15,k=clamp(q-1,0,13);float side=(k&1)==1?1.:-1.,t=float(k>>1)/6.,lg=gl_VertexID<16?-1.:1.;float f=a.y+uRow.z*0.;f=a.y+fract(uRow.z)*uRow.y;float g=togo(a.z,f);if(g<-.12){none();return;}
 float cu=curl(a.z),e=.012;vec3 c=surf(a.x,f,cu),A=surf(a.x+a.x*0.+min(b.x,.02),f,cu)-surf(a.x-min(b.x,.02),f,cu),Bv=surf(a.x,f+b.y*.5,cu)-surf(a.x,f-b.y*.5,cu);float h=length(A)/(2.*min(b.x,.02))*b.x,w=length(Bv);if(a.x-min(b.x,.02)<0.||a.x+min(b.x,.02)>1.)h=min(h*1.5,w*1.1);h=min(h,w*1.35);
 A=normalize(A);Bv=normalize(Bv-A*dot(Bv,A));vec3 n=cross(Bv,A);
 // the last row before the gap: loops with nothing left to hold them, they stand up and sway
 float lo=uCut.z*exp(-max(g,0.)*1.1),pop=smoothstep(-.12,.25,g);vec3 l0=leg(t,lg),l1=leg(t+.06,lg);
 float sw=sin(uT*23.+f*5.)*.18;l0.z+=lo*(.25+.55*(1.-t))+0.;l1.z+=lo*(.25+.55*(1.-t-.06));l0.x*=1.+lo*.35;l1.x*=1.+lo*.35;l0.y-=lo*.55*(1.-t);l1.y-=lo*.55*(1.-t-.06);l0.x+=lo*sw*(1.-t);l1.x+=lo*sw*(1.-t-.06);
 vec3 p0=c+Bv*l0.x*w+A*l0.y*h+n*l0.z*w,p1=c+Bv*l1.x*w+A*l1.y*h+n*l1.z*w;float r=w*.222*(.66+.40*sin(3.14159*t))*mix(.55,1.,pop);
 float ao=.40+.64*pow(max(0.,sin(3.14159*clamp(t*.90+.05,0.,1.))),.7);ao=mix(ao,1.,lo*.6);vec3 dd=p1-p0;
 yarn(p0,p1-p0,side,r,t*1.75*h/(w*.228)+a.w*6.,ao,dye(a.x,uPat==4?a.y:f,a.z,uPat==4?hash(vec2(floor(a.y/uRow.y+.5)-floor(uRow.z),a.z)):a.w),a.w);vD=normalize(dd-n*dot(dd,n)*.72);}`;
  const HAIRV = HEAD + SURF + DYE + OUTV + `layout(location=0) in vec4 a;layout(location=1) in vec2 b;uniform vec4 uSwing;
void main(){int k=gl_VertexID;float side=(k&1)==1?1.:-1.,t=float(k>>1)/7.;if(togo(a.z,a.y)<.3){none();return;}vec3 c=surf(a.x,a.y,0.),A=surf(a.x+.01,a.y,0.)-surf(a.x-.01,a.y,0.),B=surf(a.x,a.y+.02,0.)-surf(a.x,a.y-.02,0.),n=normalize(cross(B,A));float l=b.x*uRow.w;
 vec3 q[2];for(int i=0;i<2;i++){float u=t+float(i)*.05;q[i]=c+n*l*(.42*u-.30*u*u)+vec3(0,-1,0)*l*(.15*u+.75*u*u)+uSwing.xyz*l*u*u*(1.+.4*sin(a.w*40.+uT*5.))+vec3(cos(a.w*50.),0.,sin(a.w*77.))*l*.13*u+vec3(sin(u*7.+a.w*30.),0,cos(u*6.+a.w*20.))*l*.045*u;}
 yarn(q[0],q[1]-q[0],side,.0145*uRow.w*(1.-.45*t*t),t*l/.0145/uRow.w+a.w*9.,.55+.5*t,dye(a.x,a.y,a.z,a.w),a.w);}`;
  const BALLV = HEAD + SURF + OUTV + `layout(location=0) in vec4 a;uniform mat3 uBR;uniform vec4 uBall;
vec3 on(float u,float i){float g=floor(i/10.),k=i-g*10.-4.5;vec3 n=normalize(vec3(sin(g*12.99+1.),sin(g*7.23+2.)*1.0,sin(g*4.11+.6))+1e-3),x=normalize(cross(n,vec3(.31,.9,.27))),y=cross(n,x);float be=k*uBall.w*1.62/uBall.x+(sin(g*3.7)*.42)+sin(u*2.+g)*.035;return uBR*((x*cos(u)+y*sin(u))*cos(be)+n*sin(be));}
void main(){if(a.w<=0.){none();return;}int k=gl_VertexID;float side=(k&1)==1?1.:-1.,u=float(k>>1)/44.*6.2832,i=float(gl_InstanceID);vec3 C=vec3(uBall.y,uBall.x+uCap.x,uBall.z);float R=uBall.x*(.955+.045*a.w);vec3 p=C+on(u,i)*R,q=C+on(u+.03,i)*R;
 yarn(p,q-p,side,uBall.w,u*uBall.x/uBall.w+i*3.,.62+.42*a.w,a.rgb,fract(i*.618));}`;
  const THREADV = HEAD + SURF + OUTV + `uniform vec3 uB[4],uTC;uniform vec4 uTh;const float N=219.;
vec3 on(float t){float s=1.-t;vec3 p=uB[0]*s*s*s+uB[1]*3.*s*s*t+uB[2]*3.*s*t*t+uB[3]*t*t*t,d=normalize(uB[3]-uB[0]),a=normalize(cross(d,vec3(0,0,1)));float e=smoothstep(0.,.04,t)*smoothstep(1.,.97,t),w=t*uTh.x+uTh.y;return p+a*sin(w)*uTh.z*e+vec3(0,0,1)*cos(w*1.02)*uTh.z*e+a*sin(t*9.-uT*17.)*uTh.w*e*t*s*4.;}
void main(){int k=gl_VertexID;float side=(k&1)==1?1.:-1.,t=float(k>>1)/N;vec3 p=on(t),q=on(t+.002);yarn(p,q-p,side,uCap.y,t*uRow.x/uCap.y,1.,uTC,.4);}`;
  const LINEV = HEAD + SURF + DYE + `layout(location=0) in vec4 a;out vec3 vP,vC;out vec4 vR;uniform float uIn;void main(){float f=a.y+fract(uRow.z)*uRow.y;vP=surf(a.x,f,curl(a.z)-uIn);vR=vec4(a.z,f,a.x,0.);vC=uBand.z>0.?dye(a.x,1.,a.z,.5):uCol;gl_Position=M*vec4(vP,1.);}`;
  const CUTF = `uniform vec4 uCut,uRow;in vec4 vR;void cut(){if(vR.x+fract((vR.y-uCut.y)*uCut.w)-uCut.x<0.)discard;}\n`;
  const LINEF = T => HEAD + `#define TAPS ${T}\n` + LIT + CUTF + `in vec3 vP,vC;uniform vec3 uEye;uniform float uGlow;out vec4 o;
void main(){cut();vec3 v=normalize(uEye-vP),dx=dFdx(vP),dy=dFdy(vP),n=normalize(cross(dx,dy));n*=sign(dot(n,v));
 // the inside: rows of little bumps, the back of the stitches
 vec2 q=vec2(vR.y/max(uRow.y,1e-3)*2.,vR.x*2.);float k=floor(q.y);vec2 g=vec2(fract(q.x+.5*mod(k,2.))-.5,fract(q.y)-.5);float fw=clamp(1.5-max(fwidth(q.x),fwidth(q.y))*1.5,0.,1.);float b=clamp(1.-dot(g*vec2(1.7,2.1),g*vec2(1.7,2.1)),0.,1.);vec3 T=normalize(dFdx(vR.x)*dx+dFdy(vR.x)*dy+1e-6);n=normalize(n-T*g.y*1.3*fw);
 vec3 c=vC*mix(.55,.28+.62*b,fw);vec3 r=lit(vP,n,v,c,.55*(.4+.6*b),shade(vP,n)*.8,.7);r+=vC*uGlow*(.25+.5*b);o=vec4(tone(r),1.);}`;
  const SHF = HEAD + CUTF + 'in vec3 vP,vC;out vec4 o;void main(){cut();o=vec4(1);}';
  const EYEV = HEAD + `uniform mat4 M;uniform vec4 uE;uniform mat3 uER;uniform float uBl;out vec3 vP,vN,vL;void main(){int row=gl_VertexID/34;int i=gl_VertexID%34;float t=(float(row)+float(i&1))/12.*3.14159,f=float(i>>1)/16.*6.28318;vL=vec3(sin(t)*cos(f),sin(t)*sin(f),cos(t));vec3 q=vL;vN=uER*q;vP=uE.xyz+uER*(q*vec3(1.,uBl,1.))*uE.w;gl_Position=M*vec4(vP,1.);}`;
  const EYEF = HEAD + '#define TAPS 6\n' + LIT + `in vec3 vP,vN,vL;uniform vec3 uEye,uLook;out vec4 o;void main(){vec3 n=normalize(vN),v=normalize(uEye-vP),l=normalize(vL);float d=dot(l,normalize(uLook)),w=fwidth(d),p=smoothstep(.80-w,.80+w,d),rim=smoothstep(-.02,.10,dot(n,v));vec3 c=mix(vec3(.86,.83,.76),vec3(.008),p);float sh=shade(vP,n);vec3 r=lit(vP,n,v,c,.85,sh,.2);
 vec3 h=normalize(K+v),m=normalize(uMoon-vP),h2=normalize(m+v);float g=pow(max(dot(n,h),0.),420.)*7.+pow(max(dot(n,h),0.),40.)*.16;r+=uKey*g*(.3+.7*sh)+uMoonC*pow(max(dot(n,h2),0.),70.)*.6+(uAmb+.05)*pow(1.-max(dot(n,v),0.),4.)*.6;vec3 rr=reflect(-v,n);r+=p*.10*uAmb*smoothstep(.1,.5,rr.y);o=vec4(tone(r),1.);}`;
  // the night itself is a cloth: down the wall, round the bend, along the floor. Behind it: nothing but paper.
  const SKYF = T => HEAD + `#define TAPS ${T}\n` + LIT + `uniform vec2 px;uniform vec3 uEye;uniform mat3 uCam;uniform vec2 uFov;uniform vec4 uSky,uBall2;uniform vec4 uFeet[4];uniform vec4 uBody,uHill;uniform vec3 uN,uPaper;uniform float uT;out vec4 o;
const float FL=-1.05,ZW=-8.6,TOP=10.6,H=.165,W=.19;
float knit(vec2 q,out vec2 g,out vec2 id){float best=-9.;g=vec2(0);id=floor(q);vec2 f=q-vec2(floor(q.x)+.5,0.);for(int j=-1;j<=1;j++){float r=floor(q.y)+float(j),y=q.y-r-.5,t=(y+.86)/1.66;if(t<0.||t>1.)continue;for(int k=-1;k<=1;k+=2){float s=float(k),cx=s*(.085+.285*smoothstep(0.,1.,t)),ra=.225*(.66+.40*sin(3.14159*t)),d=(f.x-cx)/ra*.93;if(abs(d)>1.)continue;float z=.27*sin(3.14159*t)-.03+sqrt(1.-d*d)*ra;if(z>best){best=z;g=vec2(d,-cos(3.14159*t)*.55);id.y=r;}}}return best;}
void main(){vec2 u=(gl_FragCoord.xy/px*2.-1.)*uFov;vec3 d=normalize(uCam*vec3(u,-1.)),p;float tw=(ZW-uEye.z)/d.z,tf=d.y<0.?(FL-uEye.y)/d.y:1e9;bool fl=tf<tw;float t=min(tw,tf);p=uEye+d*t;
 float v=fl?TOP-FL+(p.z-ZW):TOP-p.y,bend=fl?1.-smoothstep(0.,1.6,p.z-ZW):1.-smoothstep(0.,1.6,p.y-FL);bend*=.5;vec3 n=normalize(fl?vec3(0,1.-bend,bend):vec3(0,bend,1.-bend)),vv=-d,tx=vec3(1,0,0),ty=cross(tx,n);
 vec2 q=vec2(p.x/W,-v/H);float e=v/H-uSky.x+fract(p.x*.07)*1.;vec3 c;
 float ao=1.;for(int i=0;i<4;i++){vec3 a=p-uFeet[i].xyz;ao*=1.-.55*uFeet[i].w*exp(-dot(a,a)*9.);}{vec3 a=p-uBody.xyz;ao*=1.-.42*uBody.w*exp(-(a.x*a.x+a.z*a.z*1.6)*.75);}{vec3 a=uBall2.xyz-p;float l=length(a),s=uBall2.w/l;ao*=1.-clamp(dot(n,a/l),0.,1.)*s*s*.95;}
 if(fl){vec2 a=(p.xz-uHill.xy)/vec2(3.75,2.7);ao*=1.-uHill.w*.75*exp(-max(dot(a,a)-.72,0.)*3.);}
 float sh=fl?shade(p,n):1.;
 if(e<0.){vec3 w=uPaper;float lift=.80+.20*smoothstep(-8.,6.,p.z)*float(fl)+.20*(1.-float(fl))*smoothstep(-1.,5.,p.y)*0.+.10*bend;c=w*(uAmb*ao+uKey*.52*sh)*lift;c*=1.-.35*exp(e*.55)*step(0.,1.);c+=(h1(gl_FragCoord.xy)-.5)*.006;}
 else{vec2 g,id;float h=knit(q,g,id);float fw=max(fwidth(q.x),fwidth(q.y));float k=clamp(1.6-fw*1.6,0.,1.);if(fw>1.)k=0.;float s=h1(id*1.37+3.),a=clamp(.30+h*2.0,0.,1.);if(h<-1.){a=.05;}
  vec3 w=uN*(.72+.56*s);float star=0.;if(!fl){vec2 cl=vec2(27.,24.);float rw=floor(id.y/cl.y);vec2 m=vec2(id.x+13.*mod(rw,2.),id.y),cc=floor(m/cl),z=m-(cc+.5)*cl;z=floor(z);float ax=abs(z.x),ay=abs(z.y);bool f=(ax==ay&&ax<=4.)||(ax==0.&&ay<=6.)||(ay==0.&&ax<=6.)||(ax+ay==6.&&min(ax,ay)==1.)||(ax+ay==5.&&min(ax,ay)==1.);star=f&&h1(cc+7.)>.22?1.:0.;if(h1(id+.5)>.9885)star=1.;}
  w=mix(w,vec3(.60,.62,.66),star*.75);float ph=q.y*7.+g.x*2.2+q.x*5.;w*=1.+.22*sin(ph)*clamp(1.2-fw*7.,0.,1.);vec3 nn=normalize(n+(tx*g.x*.95+ty*g.y*.8)*k);a=mix(.62,a,k);
  float eh=exp(-e*.6);w*=1.+.5*eh*uSky.y;c=lit(p,nn,vv,w,a*ao,sh,.8);if(!fl)c*=mix(.62,1.,uDay);c+=w*star*.12;}
 vec2 mm=uMoon.xy-p.xy;if(!fl)c+=uMoonC*vec3(.95,.62,.40)*(.040*exp(-max(length(mm)-1.9,0.)*.5)+.075*exp(-max(length(mm)-1.9,0.)*2.4));{vec2 z=gl_FragCoord.xy/px-.5;c*=1.-(1.-uDay)*1.15*dot(z,z);}
 o=vec4(tone(c),1.);}`;
  const QUAD = 'void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,.99999,1);}';

  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function basis(e, to) { const z = S.unit([e[0] - to[0], e[1] - to[1], e[2] - to[2]]), x = S.unit(S.cross([0, 1, 0], z)), y = S.cross(z, x); return { x, y, z, view: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]) }; }

  window.Wool = (gl, { small, coarse }) => {
    const Pr = Live.program, T = small ? 5 : 9, prog = { stitch: Pr(gl, STITCHV, YARNF(T)), line: Pr(gl, LINEV, LINEF(T)), sky: Pr(gl, QUAD, SKYF(T)), hair: Pr(gl, HAIRV, YARNF(T)), ball: Pr(gl, BALLV, YARNF(T)), thread: Pr(gl, THREADV, YARNF(T)), sh: Pr(gl, LINEV, SHF), eye: Pr(gl, EYEV, EYEF) };
    const D = S.cast(coarse), buf = (d, t = gl.ARRAY_BUFFER, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
    const vao = () => { const v = gl.createVertexArray(); gl.bindVertexArray(v); return v; }, ptr = (l, n, st, o, div) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, st, o); gl.vertexAttribDivisor(l, div); };
    const empty = vao(), vl = vao(); buf(D.li); ptr(0, 4, 16, 0, 0); buf(D.ix, gl.ELEMENT_ARRAY_BUFFER); const vs = vao(), bs = buf(D.st), vh = vao(), bh = buf(D.hair), NB = 240, wrap = new Float32Array(NB * 4), vb = vao(), bb = buf(wrap, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); ptr(0, 4, 16, 0, 1); gl.bindVertexArray(null);
    const SZ = small ? 1024 : 2048, tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, small ? gl.DEPTH_COMPONENT16 : gl.DEPTH_COMPONENT24, SZ, SZ); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const LB = basis([-.52 * 9, .8 * 9 + .6, .62 * 9], [0, .6, 0]), lw = 4.7, MS = mul(new Float32Array([1 / lw, 0, 0, 0, 0, 1 / (lw * .82), 0, 0, 0, 0, -1 / 8, 0, 0, 0, -9 / 8, 1]), LB.view);
    let st = 0;
    function shared(P, F) { const u = P.u; gl.useProgram(P.p); if (u.uEye) gl.uniform3fv(u.uEye, F.eye); if (u.uT) gl.uniform1f(u.uT, F.t); if (u.uKey) { gl.uniform3fv(u.uKey, F.key); gl.uniform3fv(u.uMoon, F.moon); gl.uniform3fv(u.uMoonC, F.moonC); gl.uniform3fv(u.uAmb, F.amb); gl.uniform3fv(u.uGnd, F.gnd); gl.uniform1i(u.uSh, 0); if (u.uDay) gl.uniform1f(u.uDay, F.day); } if (u.MS) gl.uniformMatrix4fv(u.MS, false, MS); if (u.uBC) gl.uniform4fv(u.uBC, F.bands); }
    function part(P, p, F, mat) {
      const u = P.u, full = p.f1 - p.f0 > 6; gl.uniformMatrix4fv(u.M, false, mat); gl.uniform4fv(u.uP, p.P); gl.uniform1fv(u.uQ, p.Q); gl.uniform3fv(u.uUp, p.up); gl.uniform2f(u.uCap, p.ca, p.cb); gl.uniform4f(u.uCut, p.U, full ? p.fv : p.f0, p.act, 1 / (p.f1 - p.f0));
      if (u.uRow) gl.uniform4f(u.uRow, p.rows, p.cols ? p.dphi : .16, p.scroll ? p.scroll / p.dphi : 0, p.size || 1); if (u.uCol) { gl.uniform3fv(u.uCol, p.col); if (u.uCol2) gl.uniform3fv(u.uCol2, p.col2); if (u.uPat) gl.uniform1i(u.uPat, p.pat); if (u.uBand) { const b = p.band; gl.uniform3f(u.uBand, b ? b[0] : 0, b ? b[1] : 0, b ? 1 : 0); } } if (u.uGlow) gl.uniform1f(u.uGlow, p.glow * F.glow);
    }
    const seen = p => p.show && p.U < p.rows + .9;
    function draw(w, h, F) {
      const P = S.parts, L = prog.line; gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(vl); shared(prog.sh, F); gl.uniform1f(prog.sh.u.uIn, 0); for (const p of P) if (seen(p) && p.k !== 'moon') { part(prog.sh, p, F, MS); gl.drawElements(gl.TRIANGLES, p.jn, gl.UNSIGNED_INT, p.j0 * 4); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, tex); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const B = basis(F.eye, F.to), ty = Math.tan(F.fov / 2), tx = ty * w / h, n = .3, f = 40, VP = mul(new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]), B.view); F.VP = VP; F.B = B; F.tx = tx; F.ty = ty;
      shared(L, F); for (const p of P) if (seen(p)) { gl.uniform1f(L.u.uIn, p.w * (p.size || 1) * (p.k === 'core' ? 0 : .10)); part(L, p, F, VP); gl.drawElements(gl.TRIANGLES, p.jn, gl.UNSIGNED_INT, p.j0 * 4); }
      { const E = prog.eye, u = E.u; gl.bindVertexArray(empty); shared(E, F); gl.uniformMatrix4fv(u.M, false, VP); for (const e of F.eyes) if (e.r > 0) { gl.uniform4f(u.uE, ...e.p, e.r); gl.uniformMatrix3fv(u.uER, false, e.m); gl.uniform1f(u.uBl, e.blink); gl.uniform3fv(u.uLook, e.look); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 34 * 12); } }
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); const Q = prog.stitch; shared(Q, F); gl.bindVertexArray(vs); gl.bindBuffer(gl.ARRAY_BUFFER, bs);
      for (const p of P) if (p.n && seen(p)) { part(Q, p, F, VP); ptr(0, 4, 24, p.i0 * 24, 1); ptr(1, 2, 24, p.i0 * 24 + 16, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 32, p.n); }
      const Hh = prog.hair; shared(Hh, F); gl.uniform4f(Hh.u.uSwing, ...F.swing, 0); gl.bindVertexArray(vh); gl.bindBuffer(gl.ARRAY_BUFFER, bh); for (const p of P) if (p.hn && seen(p)) { part(Hh, p, F, VP); ptr(0, 4, 24, p.h0 * 24, 1); ptr(1, 2, 24, p.h0 * 24 + 16, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 16, p.hn); }
      if (F.ball[0] > 0) { const b = prog.ball, u = b.u; shared(b, F); gl.uniformMatrix4fv(u.M, false, VP); gl.uniformMatrix3fv(u.uBR, false, F.spin); gl.uniform4f(u.uBall, F.ball[0], F.ball[1], F.ball[3], F.ball[4]); gl.uniform2f(u.uCap, F.ball[2] - F.ball[0], 0); gl.uniform1f(u.uGlow, 0); gl.bindVertexArray(vb); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, wrap); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 90, NB); }
      if (F.thread) { const h = prog.thread, u = h.u, t = F.thread; shared(h, F); gl.uniformMatrix4fv(u.M, false, VP); gl.uniform3fv(u.uB, t.b); gl.uniform3fv(u.uTC, t.col); gl.uniform4f(u.uTh, t.turns, t.phase, t.crimp, t.whip); gl.uniform2f(u.uCap, 0, t.r); gl.uniform4f(u.uRow, t.len, 0, 0, 1); gl.uniform1f(u.uGlow, t.glow || 0); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 440); }
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      { const s = prog.sky, u = s.u; shared(s, F); gl.depthFunc(gl.LEQUAL); gl.uniform2f(u.px, w, h); gl.uniformMatrix3fv(u.uCam, false, [...B.x, ...B.y, ...B.z]); gl.uniform2f(u.uFov, tx, ty); gl.uniform4f(u.uSky, F.sky, F.skyAct, 0, 0); gl.uniform4fv(u.uFeet, F.feet); gl.uniform4fv(u.uBody, F.body); gl.uniform4f(u.uHill, 0, -.3, 0, F.hill); gl.uniform4f(u.uBall2, F.ball[1], F.ball[2], F.ball[3], F.ball[0]); gl.uniform3fv(u.uN, S.NIGHT); gl.uniform3f(u.uPaper, .86, .82, .76); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS); }
      gl.bindVertexArray(null);
    }
    return { draw, wrap, NB, D, prog, basis };
  };
  window.Wool.SKYROWS = 166;
})();
