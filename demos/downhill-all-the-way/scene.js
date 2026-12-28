/* scene.js - everything on the graphics card: sun and shadow, lime plaster, the sea and its bed, the marbles, the keeper.
   No perspective: parallel lines stay parallel, which is what makes the lie possible. */
window.Scene = (gl, B, small) => {
  'use strict';
  const { SUN, FOOT, PLAN, ROUND, M } = House, P = Live.program, { sin, cos, min, max, hypot, PI } = Math;
  const SHADE = `precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
uniform highp vec3 uV,uSun;uniform float uT;uniform mat4 uS;uniform sampler2DShadow uSh,uSd;uniform sampler2D uPlan;uniform vec4 uRing[16];uniform float uTx;
const vec3 SUNC=vec3(1.30,1.08,.80);
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
float lit(vec3 p,vec3 n){vec3 q=(uS*vec4(p+n*.045+uSun*.02,1)).xyz*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.499))))return 1.;float s=0.,d=0.;vec2 o=vec2(.7*uTx,0);for(int i=0;i<4;i++){vec2 k=i==0?o:i==1?-o:i==2?o.yx:-o.yx;k+=vec2(k.y,-k.x)*.4;s+=texture(uSh,vec3(q.xy+k,q.z));d+=texture(uSd,vec3(q.xy+k,q.z));}return min(s,d)*.25;}
vec3 skyc(vec3 d){float h=clamp(d.y,0.,1.);return mix(vec3(.62,.80,.98),vec3(.16,.38,.86),pow(h,.55))*.78;}
// the surface: slope of the waves and of every ring a marble has made
vec2 slope(vec2 p,out float foam){float t=uT;vec2 s=vec2(0);foam=0.;p+=.35*vec2(sin(p.y*.7+t*.3),sin(p.x*.6-t*.25));
 for(int i=0;i<5;i++){float a=float(i)*2.13+.4,k=1.3*pow(1.62,float(i));vec2 d=vec2(cos(a),sin(a));s+=d*cos(dot(p,d)*k+t*sqrt(k)*1.25+float(i)*1.7)*.052;}
 vec2 q=p*3.1+vec2(t*.5,-t*.36);float e=.15,c=n2(q);s+=vec2(n2(q+vec2(e,0))-c,n2(q+vec2(0,e))-c)/e*.075;q=p*6.7-vec2(t*.6,t*.5);c=n2(q);s+=vec2(n2(q+vec2(e,0))-c,n2(q+vec2(0,e))-c)/e*.05;return s;}
vec2 rings(vec2 p,out float foam){vec2 s=vec2(0);foam=0.;for(int i=0;i<16;i++){vec4 r=uRing[i];if(r.w<=0.)continue;vec2 d=p-r.xy;float l=length(d),a=r.z,w=l-a*1.9,e=exp(-w*w*5.)*exp(-a*1.5)*r.w;if(l>1e-3)s+=d/l*cos(w*9.)*e*.7;foam+=r.w*exp(-a*2.1)*smoothstep(.16+a*.62,.02+a*.3,l+.22*n2(p*7.+r.xy))*1.1;}return s;}
float caust(vec2 p){float t=uT*.55,c=0.;p*=1.15;p+=.45*vec2(n2(p*.9+t*.4),n2(p*.9-t*.35+7.));for(int i=0;i<2;i++){float a=float(i)*1.1+.3;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p*(1.+.55*float(i))+vec2(t*.5,-t*.3)*(i==0?1.:-1.);vec2 g=floor(q),f=q-g;float m=9.,m2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 b=vec2(x,y),o=vec2(h2(g+b),h2(g+b+41.));o=.5+.4*sin(t*1.7+6.28*o);float d=length(b+o-f);if(d<m){m2=m;m=d;}else if(d<m2)m2=d;}c+=pow(1.-smoothstep(0.,.34,m2-m),2.);}return c;}
float dist(vec2 p){vec2 q=(p-vec2(-3.,0.))/40.+.5;return texture(uPlan,q).r*10.;}
float lace(vec2 p){vec2 g=floor(p),f=p-g;float m=9.,m2=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 b=vec2(x,y),o=vec2(h2(g+b),h2(g+b+41.));o=.5+.42*sin(uT*.5+6.28*o);float d=length(b+o-f);if(d<m){m2=m;m=d;}else if(d<m2)m2=d;}return m2-m;}
float bed(vec2 p){float d=dist(p);return 1.35+7.5*smoothstep(.5,10.,d)+3.2*(n2(p*.2+3.)-.4)*smoothstep(1.,7.,d)+.22*n2(p*1.1);}
const vec3 ABS=vec3(.40,.080,.045);
vec3 scat(float s,float l){return mix(vec3(.010,.215,.255),vec3(.004,.060,.150),smoothstep(3.,17.,l))*(.42+.58*s);}
vec3 sheen(vec2 s){vec3 n=normalize(vec3(-s.x,1,-s.y)),r=reflect(-uV,n);r.y=abs(r.y);float c=clamp(dot(uV,n),0.,1.),F=.02+.98*pow(1.-c,5.);vec3 h=normalize(uV+uSun);float g=dot(n,h);return skyc(r)*F*1.15+vec3(1.,.95,.86)*(smoothstep(.9972,.9996,g)*1.5+smoothstep(.975,.999,g)*.10);}
vec3 gloss(vec2 p,out float foam){float f1;return sheen(slope(p,f1)+rings(p,foam));}
vec3 under(vec3 c,vec3 p,float s){float l=-p.y*(1.+1./uV.y);vec3 a=exp(-ABS*l*1.15);return c*a+scat(s,l)*(1.-a);}
vec3 tone(vec3 c){c*=1.02;float y=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(y),c,1.10),0.);c*=mix(vec3(.93,.98,1.08),vec3(1.035,1.,.95),smoothstep(.02,.7,y));c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
`;
  const VIEW = `uniform mat4 uC;`;
  // ---- the house, the boat, the keeper ----
  const house = P(gl, `precision highp float;precision highp sampler2D;layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 uv;layout(location=3)in float dt;layout(location=4)in float m;uniform mat4 uC,uO;uniform sampler2D uDots;uniform float uAmb;out vec3 vp,vn,vl;out vec2 vuv;out float vd;flat out int vm;
void main(){vec4 w=uO*vec4(p,1);vp=w.xyz;vn=mat3(uO)*n;vuv=uv;vd=dt<-.5?0.:1.;vm=int(m+.5);vl=vec3(0);if(uAmb>0.){vd=1.;vl=mix(vec3(.30,.33,.36),vec3(.34,.46,.62),.5+.5*vn.y)*.9;}else if(dt>-.5){int i=int(dt+.5);vec3 e=texelFetch(uDots,ivec2(i%${B.DW},i/${B.DW}),0).rgb;vl=e*e*1.6;}gl_Position=uC*w;}`,
    SHADE + `in vec3 vp,vn,vl;in vec2 vuv;in float vd;flat in int vm;uniform sampler2D uLight;uniform vec2 uLs;out vec4 o;
vec3 same(vec3 p){return p.x>-3.82&&p.x<-2.18&&p.z>-6.12&&p.z<-3.48?p+vec3(3.,4.84,3.):p;}
float pl(vec3 p){return n3(p*vec3(2.3,1.7,2.3))*.6+n3(p*5.3)*.28+n3(p*13.)*.1;}
void main(){vec3 n=normalize(vn),p=vp;if(p.y<0.&&p.y<-bed(p.xz)-.04)discard;bool front=dot(n,uV)>0.;int m=vm;if(!front&&(m==5||m==9||m==4||m==10))n=-n;
 vec3 E;if(vd>.5)E=vl;else{E=texture(uLight,vuv/uLs).rgb;E=E*E*1.6;}
 vec3 a=vec3(.84,.82,.78),N=n;float gl=0.;
 if(m==0||m==13){p=same(p);float e=.03,c=pl(p);vec3 g=vec3(pl(p+vec3(e,0,0)),pl(p+vec3(0,e,0)),pl(p+vec3(0,0,e)))-c;g/=e;N=normalize(n-(g-n*dot(g,n))*(m==0?.034:.018));
  float st=n3(vec3(p.x*5.,p.y*.55,p.z*5.)),big=n3(p*.45+3.);a*=mix(vec3(1.02),vec3(.93,.91,.87),smoothstep(.35,.8,big)*.7);if(m==0&&abs(n.y)<.5){a*=1.-.10*smoothstep(.55,.9,st);a*=1.-.10*smoothstep(.62,.78,n3(p*vec3(1.1,.8,1.1)+9.))*step(.4,c);}
  p=vp;float wet=smoothstep(.55,.05,p.y+.25*n3(p*3.));a*=mix(vec3(1),vec3(.62,.60,.50),wet*step(-.2,p.y));}
 else if(m==1){a=mix(vec3(.50,.40,.275),vec3(.60,.50,.37),n3(p*1.7+5.));a*=.86+.22*n3(p*9.)+.1*n3(p*31.)-.05;if(p.y<7.5){vec2 q=p.xz/vec2(.9,.6);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5)*vec2(.9,.6);float j=max(f.x-.43,f.y-.28);a*=.9+.2*h2(floor(q));a=mix(a,vec3(.80,.78,.72),smoothstep(0.,.008,j));}else a*=.93+.14*h2(floor(p.xz*.99+vec2(.31,.17))+floor(p.y*4.6));}
 else if(m==2){a=vec3(.02,.035,.045);gl=1.;}
 else if(m==3){a=vec3(.13,.29,.27)*(.85+.3*n3(p*vec3(3,9,3)));float s=fract(p.y*15.);if(abs(n.y)<.5)a*=.62+.5*smoothstep(0.,.55,s)*smoothstep(1.,.8,s);}
 else if(m==4){a=mix(vec3(.30,.19,.105),vec3(.46,.33,.21),n3(p*vec3(3,18,3)));a*=.8+.4*n3(p*vec3(14,40,14));}
 else if(m==5){a=mix(vec3(.10,.20,.035),vec3(.26,.38,.08),h3(floor(p*9.)));}
else if(m==6){float L=p.y*3.1+1.4*n3(p*1.1),b=n3(p*vec3(2.2,7.,2.2)),c0=n3(p*5.),c1=n3(p*13.),c2=n3(p*31.);a=mix(vec3(.47,.36,.255),vec3(.74,.62,.47),smoothstep(.25,.75,n3(vec3(p.xz*.5,L*.8).xzy)));a*=.60+.34*b+.28*c0+.22*c1;a=mix(a,vec3(.86,.79,.66),smoothstep(.62,.80,n3(p*1.9+7.))*.42*max(n.y,0.));
  {float e=.035;
#define RK(q) (n3((q)*vec3(3.,6.5,3.))+.42*n3((q)*9.)+.20*n3((q)*24.))
  float c=RK(p);vec3 g=(vec3(RK(p+vec3(e,0,0)),RK(p+vec3(0,e,0)),RK(p+vec3(0,0,e)))-c)/e;N=normalize(n-(g-n*dot(g,n))*.105);a*=mix(.62,1.12,smoothstep(.45,1.05,c));}
  a=mix(a,vec3(.72,.50,.12)*(.6+.6*c2),smoothstep(.66,.74,n3(p*3.3+31.)+.12*c1)*smoothstep(.8,1.6,p.y)*.55);
  float yy=p.y+.35*(n3(p*2.5)-.5)+.12*c1;a=mix(a,vec3(.88,.86,.80)*(.7+.4*c1),smoothstep(.95,.62,yy)*smoothstep(.36,.5,yy)*.5);a=mix(a,mix(vec3(.055,.060,.035),vec3(.14,.17,.05),c0),smoothstep(.50,.30,yy)*.88);if(p.y>0.)gl=.35*smoothstep(.42,.25,yy);}
 else if(m==7)a=vec3(.60,.27,.15)*(.85+.3*n3(p*7.));else if(m==8)a=vec3(.92,.66,.05);
 else if(m==9){a=mix(vec3(.78,.015,.23),vec3(.98,.12,.46),h3(floor(p*11.)));a=mix(a,vec3(.86,.20,.72),step(.86,h3(floor(p*7.)+3.)));}
 else if(m==10){a=vec3(.80,.82,.80);if(p.y>.29)a=vec3(.05,.22,.27);if(p.y<.02)a=vec3(.62,.13,.07);}
 else if(m==11)a=vec3(.045);else if(m==14)a=vec3(.035,.075,.20)*(.85+.3*n3(p*12.));else if(m==15)a=vec3(.62,.36,.24);else if(m==16)a=mix(vec3(.80,.58,.24),vec3(.92,.74,.40),n3(p*24.));else if(m==17)a=vec3(.86);else if(m==18)a=vec3(.12,.07,.04);
 float s=dot(n,uSun)>0.?lit(p,n):0.,d=max(dot(N,uSun),0.);if(m==5||m==9){d=.25+.75*abs(dot(N,uSun));s=lit(p,uSun);E*=1.15;}
 vec3 sun=SUNC*s;if(p.y<0.)sun*=.45+.9*caust(p.xz+p.y*.5)*exp(p.y*.3);
 vec3 c=a*(E*mix(1.,.86+.14*dot(N,n)*1.,.5)+sun*d);if(m==9)c+=a*sun*.34*abs(dot(n,uV));if(m==5)c+=a*vec3(.5,.6,.1)*sun*.25*max(-dot(n,uSun)*sign(dot(n,uV)),0.);
 if(gl>0.){vec3 r=reflect(-uV,N);float F=gl>.9?.22+.7*pow(1.-clamp(dot(N,uV),0.,1.),4.):gl*.25;c+=skyc(vec3(r.x,abs(r.y),r.z))*F+(gl>.9?.03*n2(p.xy*2.+p.z):0.)+vec3(1.,.95,.85)*s*pow(max(dot(r,uSun),0.),gl>.9?300.:26.)*(gl>.9?1.5:gl*.8);}
 if(m==0||m==13||m==1)c+=a*vec3(.02,.05,.055)*smoothstep(3.5,0.,p.y)*(.6+.8*caust(p.xz*.7+vec2(p.y*.8,-p.y*.5)))*(1.-abs(n.y)*.5)*step(0.,p.y);
 if(p.y<0.){float bd=-bed(p.xz),k=smoothstep(bd+.5,bd+.05,p.y);c=mix(c,vec3(.72,.64,.49)*(vec3(.30,.40,.46)+SUNC*lit(vec3(p.x,0.,p.z)+vec3(0,.02,0),n)*.75),k);float f;vec3 q=p+uV*(-p.y/uV.y);c=under(c,p,1.);vec3 g=gloss(q.xz,f);c=mix(c,vec3(.80,.86,.86),clamp(f,0.,.9))+g;}
 o=vec4(tone(c),1);}`);
  const depth = P(gl, `layout(location=0)in vec3 p;uniform mat4 uC,uO;void main(){gl_Position=uC*uO*vec4(p,1);}`, 'precision mediump float;void main(){}');
  // ---- the sea ----
  const sea = P(gl, `uniform mat4 uC;uniform vec4 uBox;out vec3 vp;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1);vp=vec3(uBox.x+uBox.z*c.x,0.,uBox.y+uBox.w*c.y);gl_Position=uC*vec4(vp,1);gl_Position.z=.999;}`,
    SHADE + `in vec3 vp;out vec4 o;
void main(){vec2 p=vp.xz;float f1,f2;vec2 s=slope(p,f1)+rings(p,f2);vec3 n=normalize(vec3(-s.x,1,-s.y)),R=refract(-uV,n,.75);float d=bed(p);vec2 q=p+R.xz*(d/-R.y);d=bed(q);q=p+R.xz*(d/-R.y);d=bed(q);
 float sh=lit(vec3(q.x,0.,q.y)-uSun*.3,vec3(0,1,0));float w=n2(q*.55+11.)*.65+n2(q*1.7)*.35,weed=smoothstep(.56,.70,w)*smoothstep(1.,3.5,dist(q));vec3 a=mix(vec3(.80,.72,.56),vec3(.66,.58,.44),n2(q*2.3))*(.92+.12*sin(dot(q,vec2(5.,2.4))+3.*n2(q*1.3)));a=mix(a,vec3(.10,.15,.08)*(.7+.6*n2(q*5.)),weed*.7);
 vec3 c=a*(vec3(.30,.40,.46)+SUNC*sh*(.62+.60*caust(q)*exp(-d*.22)));c=under(c,vec3(q.x,-d,q.y),.35+.65*sh);
 float e=dist(p),lap=.10+.07*sin(uT*.9+n2(p*.8)*6.),wv=.5+.5*sin(e*5.-uT*1.1+3.*n2(p*.7)),en=n2(p*1.3+uT*.12),reach=.16+.55*en*en+lap,fo=0.;if(e<1.7){vec2 lp=p+.12*vec2(n2(p*4.),n2(p*4.+9.));float th=1.-smoothstep(0.,reach*1.7,e),l1=lace(lp*4.2),l2=lace(lp*9.5+3.);fo=smoothstep(.34*th+.02,.10*th,l1)*th*.62+smoothstep(.40*th+.02,.06*th,l2)*th*th*.55+smoothstep(lap+.06,lap-.06,e+.14*(en-.35))*(.25+.45*smoothstep(.30,.05,l2));fo+=smoothstep(.16,.0,l1)*wv*wv*smoothstep(1.7,.5,e)*.12;}
 float ss=lit(vec3(p.x,0.,p.y),vec3(0,1,0));c=mix(c,vec3(.92,.95,.94)*(vec3(.36,.46,.55)+SUNC*.62*ss),clamp(fo+f2,0.,.93));c+=sheen(s)*mix(.55,1.,ss);o=vec4(tone(c),1);}`);
  // ---- marbles: red glass with a white and a dark ribbon wound inside ----
  const ballV = `layout(location=0)in vec3 p;layout(location=1)in vec4 c;layout(location=2)in vec4 r;uniform mat4 uC;`, rotq = `vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}`;
  const marble = P(gl, ballV + `uniform highp vec3 uV,uSun;out vec3 vp,vn,vo;flat out vec3 cc,ve,vs;${rotq}void main(){vo=p;vec4 b=vec4(-r.xyz,r.w);ve=rot(b,uV);vs=rot(b,uSun);vn=rot(r,p);vp=c.xyz+vn*c.w;cc=c.xyz;gl_Position=uC*vec4(vp,1);}`,
    SHADE + `in vec3 vp,vn,vo;flat in vec3 cc,ve,vs;out vec4 o;
vec2 rib(vec3 q){float a=q.y*2.7,c=cos(a),s=sin(a);return vec2(q.x*s+q.z*c,q.x*c-q.z*s);}
void main(){vec3 n=normalize(vn),q=normalize(vo);float s=lit(cc+uSun*.36,vec3(0));float c=clamp(dot(n,uV),0.,1.);
 vec3 rd=refract(-ve,q,.66);float T=-2.*dot(q,rd),t0=0.,hit=0.,side=0.;vec2 f0=rib(q);vec3 x=q;
 for(int i=1;i<=16;i++){float t=T*float(i)/16.;vec3 y=q+rd*t;vec2 f=rib(y);if(f.x*f0.x<=0.){float k=f0.x/(f0.x-f.x+1e-6),u=mix(t-T/16.,t,k);vec3 z=q+rd*u;if(abs(rib(z).y)<.60&&length(z)<.95){t0=u;x=z;hit=1.;break;}}f0=f;}
 vec3 ex=q+rd*T;float up=.5+.5*n.y,foc=pow(max(dot(normalize(ex),-vs),0.),5.);vec3 AB=vec3(.30,3.6,3.3);vec3 E=mix(vec3(.62,.54,.44)*(.35+.65*s),vec3(.46,.58,.78),up);
 vec3 thr=exp(-AB*T);vec3 back=(vec3(.70,.60,.48)*(.35+.65*s)*.75+vec3(1.9,1.4,.9)*s*foc*2.2)*thr*1.1+vec3(.20,.003,.007)*(E*.6+SUNC*s*(.08+.62*max(dot(n,uSun),0.)));vec3 col=back;
 if(hit>.5){float w=abs(rib(x).y),aa=fwidth(rib(q).y)*.7+.02;vec3 rc=mix(vec3(.96,.90,.82),vec3(.98,.50,.07),smoothstep(.20+aa,.20-aa,w));rc=mix(rc,vec3(.55,.01,.02),smoothstep(.045+aa,.045,abs(w-.32)));float lt=.35+.65*clamp(.5+.6*dot(normalize(x+1e-3),vs),0.,1.),dep=.10+t0*.42+.25*max(0.,-dot(normalize(x+1e-3),vs));vec3 rb=rc*(E*.55+SUNC*s*lt*.85)*exp(-AB*dep)+vec3(.5,.012,.008)*s*foc*.6+vec3(.09,.001,.002)*E;col=mix(col,rb,smoothstep(.60,.60-aa*1.5,w)*smoothstep(.95,.84,length(x))*.95);}
 col+=vec3(.20,.004,.004)*(E*.5+s*.5)*(1.-c)*.9;
 vec3 r=reflect(-uV,n);float F=.045+.95*pow(1.-c,5.);vec3 env=r.y>0.?mix(vec3(.80,.86,.92),skyc(r),smoothstep(.0,.35,r.y)):mix(vec3(.80,.78,.72),vec3(.55,.5,.44),-r.y)*(.45+.55*s);col+=env*F*.9;col+=vec3(1,.97,.9)*s*(smoothstep(.985,.997,dot(r,uSun))*2.6+pow(max(dot(r,uSun),0.),40.)*.25);
 if(vp.y<0.){float f;{vec3 cu=col*(.9+.5*caust(vp.xz));col=mix(under(cu,vp,1.),cu,.42);}vec3 g=gloss((vp+uV*(-vp.y/uV.y)).xz,f);col=mix(col,vec3(.8,.86,.86),clamp(f,0.,.9))+g;}
 o=vec4(tone(col),1);}`);
  const ballD = P(gl, ballV + `void main(){gl_Position=uC*vec4(c.xyz+p*c.w,1);}`, 'precision mediump float;void main(){}');
  // soft dark where a marble touches, with a breath of its red; and drops of water
  const soft = P(gl, `layout(location=0)in vec4 c;layout(location=1)in vec4 r;uniform mat4 uC;uniform vec3 uR,uU;uniform float uDrop;uniform mat4 uS;uniform highp sampler2DShadow uSh;out vec2 k;out float a;flat out vec3 fo;void main(){fo=vec3(0);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;if(uDrop<.5){fo.xy=vec2(.434,-.737)*r.y;vec3 h=(uS*vec4(c.xyz+vec3(0,r.y*c.w,0)+vec3(-.33,.76,.56)*.5,1)).xyz*.5+.5;fo.z=r.z*texture(uSh,h);q*=1.15+.85*r.y;}k=q;a=r.x;vec3 p=uDrop>.5?c.xyz+(uR*q.x+uU*q.y)*c.w:c.xyz+vec3(q.x,0,q.y)*c.w;gl_Position=uC*vec4(p,1);gl_Position.z-=uDrop>.5?0.:.0006;}`,
    `precision highp float;in vec2 k;in float a;flat in vec3 fo;uniform float uDrop;out vec4 o;void main(){float d=dot(k,k);if(d>1.&&uDrop>.5)discard;if(uDrop>.5){o=vec4(vec3(.93,.98,1.)*a*(1.-d*.35),a*(1.-d*d*.6));}else{float e=pow(max(0.,1.-d),2.)*a;vec2 g=k-fo.xy;float l=dot(g,g),f=(exp(-l*9.)*.62+exp(-l*46.)*.75+max(0.,exp(-l*4.)-.018)*.30)*fo.z;o=vec4(vec3(.16,.012,.01)*e*.8+vec3(1.,.20,.10)*f,e*.8);}}`);

  // ---- things in memory ----
  const buf = (d, t = gl.ARRAY_BUFFER, u = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, u); return b; };
  function mesh(V, I) { const a = gl.createVertexArray(); gl.bindVertexArray(a); buf(V); [[3, 0], [3, 3], [2, 6], [1, 8], [1, 9]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o * 4); }); buf(I, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return a; }
  const hv = mesh(B.V, B.I), split = B.split, all = B.I.length;
  // the keeper, in his own measures: feet at 0, up is y, he looks along z
  const KP = (() => { const V = [], I = [], parts = {}; const part = (name, f) => { const s = I.length; f(); parts[name] = [s, I.length - s]; };
    const lathe = (x, y, z, prof, m, sz = 1, seg = 12) => { const b = V.length / 10; prof.forEach(([r, h], i) => { const A = prof[max(0, i - 1)], C = prof[min(prof.length - 1, i + 1)], l = hypot(C[0] - A[0], C[1] - A[1]) || 1; for (let k = 0; k < seg; k++) { const t = k / seg * 2 * PI, nr = (C[1] - A[1]) / l; V.push(x + cos(t) * r, y + h, z + sin(t) * r * sz, cos(t) * nr, -(C[0] - A[0]) / l, sin(t) * nr, 0, 0, -1, m); } }); for (let i = 0; i + 1 < prof.length; i++) for (let k = 0; k < seg; k++) { const p = b + i * seg + k, q = b + i * seg + (k + 1) % seg; I.push(p, q, q + seg, p, q + seg, p + seg); } };
    part('leg', () => { lathe(0, -.36, 0, [[0, .36], [.075, .34], [.07, .1], [.062, .06]], 14); lathe(0, -.38, .03, [[0, .1], [.07, .09], [.085, .0], [0, 0]], 18, 1.5); });
    part('body', () => { lathe(0, .34, 0, [[0, 0], [.16, .0], [.175, .06], [.16, .2], [.125, .36], [.05, .42], [0, .43]], 14, .82); lathe(0, .74, .01, [[0, 0], [.07, .015], [.105, .08], [.1, .15], [.06, .2], [0, .21]], 15); lathe(0, .72, .055, [[0, 0], [.06, .02], [.085, .07], [.06, .11], [0, .12]], 17); lathe(0, .885, 0, [[0, 0], [.25, -.012], [.255, .0], [.12, .02], [.115, .09], [.08, .115], [0, .12]], 16, 1, 18); lathe(0, .905, 0, [[.122, 0], [.12, .035]], 14, 1, 18); });
    part('arm', () => { lathe(0, -.32, 0, [[0, .34], [.05, .32], [.042, .06], [.04, .05]], 14); lathe(0, -.335, 0, [[0, 0], [.04, .02], [.042, .05], [0, .08]], 15); }); return { a: mesh(new Float32Array(V), new Uint32Array(I)), parts }; })();
  const MAXB = 300, inst = new Float32Array(MAXB * 8), blob = new Float32Array(MAXB * 8), drop = new Float32Array(420 * 8); let ballN;
  const ib = buf(inst.byteLength, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), bb = buf(blob.byteLength, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), db = buf(drop.byteLength, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  const bv = (() => { const V = [], I = [], r = small ? 14 : 18, s = r * 2; for (let j = 0; j <= r; j++) for (let i = 0; i <= s; i++) { const a = i / s * 2 * PI, b = j / r * PI; V.push(sin(b) * cos(a), cos(b), sin(b) * sin(a)); } for (let j = 0; j < r; j++) for (let i = 0; i < s; i++) { const p = j * (s + 1) + i; I.push(p, p + 1, p + s + 2, p, p + s + 2, p + s + 1); } ballN = I.length; const a = gl.createVertexArray(); gl.bindVertexArray(a); buf(new Float32Array(V)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, ib); for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(1 + k, 1); } buf(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return a; })();
  const flatV = b => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let k = 0; k < 2; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null); return a; }, blobV = flatV(bb), dropV = flatV(db), none = gl.createVertexArray();
  const tex = (unit, f) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); f(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }, filt = f => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); };
  // how far each place of the sea is from a wall or a rock
  tex(4, () => { const n = 192, d = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ((i + .5) / n - .5) * 40 - 3, z = ((j + .5) / n - .5) * 40; let m = 10; for (const r of PLAN) { const a = max(r[0] - x, x - r[2]), b = max(r[1] - z, z - r[3]); m = min(m, a > 0 && b > 0 ? hypot(a, b) : max(a, b)); } for (const r of ROUND) m = min(m, hypot(x - r[0], z - r[1]) - r[2]); d[j * n + i] = max(0, m) * 25.5; } gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, n, n, 0, gl.RED, gl.UNSIGNED_BYTE, d); filt(gl.LINEAR); });
  // ---- the sun's own view of it all ----
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a); return a.map(v => v / l); }, sx = unit(cross([0, 1, 0], SUN)), sy = cross(SUN, sx), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < B.V.length; i += 10) { if (B.V[i + 1] < -1.2) continue; [sx, sy, SUN].forEach((a, k) => { const v = B.V[i] * a[0] + B.V[i + 1] * a[1] + B.V[i + 2] * a[2]; lo[k] = min(lo[k], v); hi[k] = max(hi[k], v); }); } lo[2] -= 6; hi[2] += 4; for (let k = 0; k < 2; k++) { lo[k] -= .3; hi[k] += .3; }
  const uS = new Float32Array(16); [sx, sy, SUN].forEach((a, k) => { const s = 2 / (hi[k] - lo[k]) * (k === 2 ? -1 : 1); for (let i = 0; i < 3; i++) uS[i * 4 + k] = a[i] * s; uS[12 + k] = -(hi[k] + lo[k]) / 2 * s; }); uS[15] = 1;
  const SZ = small ? 1536 : 2048, shadow = unitNo => { const t = tex(unitNo, () => { gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT16, SZ, SZ); filt(gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return f; };
  const fs = shadow(2), fd = shadow(3), ONE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const count = (s, n) => gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, s * 4);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  function still() { gl.bindFramebuffer(gl.FRAMEBUFFER, fs); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u.uC, false, uS); gl.uniformMatrix4fv(depth.u.uO, false, ONE); gl.bindVertexArray(hv); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); count(0, split); gl.disable(gl.POLYGON_OFFSET_FILL); }
  still();
  const setImg = (unitNo, img, f) => tex(unitNo, () => { gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img); filt(f); });

  const uC = new Float32Array(16), cam = { az: PI / 4, el: House.ELEV, cx: 0, cy: 0, hw: 10, hh: 8, R: [], U: [], V: [], P: [-3.0, 7.0, -1.3] };
  function view() { const { az, el, P: p } = cam, V = cam.V = [cos(el) * sin(az), sin(el), cos(el) * cos(az)], R = cam.R = [cos(az), 0, -sin(az)], U = cam.U = cross(V, R); [[R, 1 / cam.hw, cam.cx], [U, 1 / cam.hh, cam.cy], [V, -1 / 70, 0]].forEach(([a, s, c], k) => { for (let i = 0; i < 3; i++) uC[i * 4 + k] = a[i] * s; uC[12 + k] = -(a[0] * p[0] + a[1] * p[1] + a[2] * p[2] + c) * s; }); uC[15] = 1; }
  const common = (g, t, ring) => { gl.useProgram(g.p); gl.uniformMatrix4fv(g.u.uC, false, uC); const u = g.u; if (u.uV) gl.uniform3fv(u.uV, cam.V); if (u.uSun) gl.uniform3fv(u.uSun, SUN); if (u.uT) gl.uniform1f(u.uT, t); if (u.uS) gl.uniformMatrix4fv(u.uS, false, uS); if (u.uTx) gl.uniform1f(u.uTx, 1 / SZ); if (u.uSh) gl.uniform1i(u.uSh, 2); if (u.uSd) gl.uniform1i(u.uSd, 3); if (u.uPlan) gl.uniform1i(u.uPlan, 4); if (u.uRing) gl.uniform4fv(u.uRing, ring); if (u.uLight) { gl.uniform1i(u.uLight, 0); gl.uniform2f(u.uLs, B.S, B.SH); } if (u.uDots) gl.uniform1i(u.uDots, 1); };
  const mat = new Float32Array(16);
  function boats(g, t) { const put = (x, z, a, s) => { const b = sin(t * .9 + s) * .05, r = sin(t * .7 + s * 2) * .035, c = cos(a), d = sin(a), ox = 7.4, oz = 7.6; const X = [c, r * .4, -d], Z = [d, b, c], Y = [-r * .4, 1, -b]; for (let i = 0; i < 3; i++) { mat[i] = X[i]; mat[4 + i] = Y[i]; mat[8 + i] = Z[i]; mat[12 + i] = [x, .02 + .03 * sin(t * 1.1 + s), z][i] - X[i] * ox - Z[i] * oz; } mat[15] = 1; mat[3] = mat[7] = mat[11] = 0; gl.uniformMatrix4fv(g.u.uO, false, mat); count(split, all - split); }; put(6.3, 5.6, 1.45, 0); put(5.9, -8.6, .5, 2); }
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }, move = (x, y, z) => { const m = ONE.slice(); m[12] = x; m[13] = y; m[14] = z; return m; }, turnX = a => { const m = ONE.slice(); m[5] = m[10] = cos(a); m[6] = sin(a); m[9] = -sin(a); return m; }, turnZ = a => { const m = ONE.slice(); m[0] = m[5] = cos(a); m[1] = sin(a); m[4] = -sin(a); return m; };
  function keeper(g, k) { if (!k) return; gl.bindVertexArray(KP.a); const w = (n, m) => { gl.uniformMatrix4fv(g.u.uO, false, mul(k.m, m)); count(...KP.parts[n]); }, bend = mul(mul(move(0, .36, 0), turnX(k.bend)), move(0, -.36, 0)); for (const s of [-1, 1]) { w('leg', mul(move(s * .075, .38, 0), turnX(s * k.step))); w('arm', mul(bend, mul(move(s * .165, .7, 0), mul(turnX(k.arm[s > 0 ? 1 : 0]), turnZ(s * .16))))); } w('body', bend); }

  /* S: t, balls [x,y,z,r,qx,qy,qz,qw]*n, blobs, drops, ring, keeper */
  function draw(W, H, S) {
    view(); const nb = min(MAXB, S.balls.length / 8), nl = min(MAXB, S.blobs.length / 8), nd = min(420, S.drops.length / 8); const put = (b, a, n, src) => { for (let i = 0; i < n * 8; i++) a[i] = src[i]; gl.bindBuffer(gl.ARRAY_BUFFER, b); if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, a, 0, n * 8); }; put(ib, inst, nb, S.balls); put(bb, blob, nl, S.blobs); put(db, drop, nd, S.drops);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fd); gl.viewport(0, 0, SZ, SZ); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.useProgram(ballD.p); gl.uniformMatrix4fv(ballD.u.uC, false, uS); gl.bindVertexArray(bv); if (nb) gl.drawElementsInstanced(gl.TRIANGLES, ballN, gl.UNSIGNED_SHORT, 0, nb);
    gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u.uC, false, uS); gl.bindVertexArray(hv); boats(depth, S.t); keeper(depth, S.keeper); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, .3, .35, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // the house first, then the sea only where nothing stands in front of it
    common(house, S.t, S.ring); gl.uniform1f(house.u.uAmb, 0); gl.uniformMatrix4fv(house.u.uO, false, ONE); gl.bindVertexArray(hv); count(0, split); boats(house, S.t); if (S.keeper) { gl.uniform1f(house.u.uAmb, 1); keeper(house, S.keeper); }
    if (nb) { common(marble, S.t, S.ring); gl.bindVertexArray(bv); gl.drawElementsInstanced(gl.TRIANGLES, ballN, gl.UNSIGNED_SHORT, 0, nb); }
    // the plane is laid as deep as the bed so that what lies under water stays visible in front of it
    common(sea, S.t, S.ring); { const e = cam.hh / max(.3, sin(cam.el)) + cam.hw + 14, x = cam.P[0] + cam.R[0] * cam.cx, z = cam.P[2] + cam.R[2] * cam.cx; gl.uniform4f(sea.u.uBox, x - e * 1.6 - 9 * cam.V[0], z - e * 1.6 - 9 * cam.V[2], e * 3.2, e * 3.2); } gl.depthMask(false); gl.depthRange(.99, 1); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthRange(0, 1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); common(soft, S.t, S.ring); gl.uniform3fv(soft.u.uR, cam.R); gl.uniform3fv(soft.u.uU, cam.U); for (const [v, n, d] of [[blobV, nl, 0], [dropV, nd, 1]]) if (n) { gl.uniform1f(soft.u.uDrop, d); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } gl.disable(gl.BLEND); gl.depthMask(true);
  }
  return { cam, view, draw, light(a, b) { setImg(0, a, gl.LINEAR); setImg(1, b, gl.NEAREST); } };
};
