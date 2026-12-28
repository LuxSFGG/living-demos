/* glsl2.js - the knife and the other three fruits: an orange full of water, a peach with a city awake in it, an apple with this very room inside. */
(() => {
  'use strict';
  // the knife: x along the blade to its tip, y towards the back of it, z through it. The edge is y = 0
  Glsl.KNIFE = `in vec2 v;out vec4 o;uniform mat3 uKM;uniform vec3 uKP;
float bx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float mt;float kn(vec3 p){float x=p.x,e=.30*pow(sat((x-1.1)/2.05),2.3)*1.25,s=.62-.30*pow(sat((x-1.7)/1.45),1.8),w=.004+.024*sat((p.y-e)/.5);float d=max(max(e-p.y,p.y-s)*.8,max(-x,x-3.12));d=max(d,(abs(p.z)-w)*.98);
 vec3 h=p-vec3(-.86,.44-.05*sin((x+.2)*2.6),0.);float g=bx(h,vec3(.86,.125+.02*sin(x*4.),.075),.06);mt=1.;if(g<d){d=g;mt=2.;}float b=bx(p-vec3(-.02,.42,0),vec3(.07,.15,.07),.03);if(b<d){d=b;mt=1.5;}for(int i=0;i<3;i++){float r=max(length(h.xy-vec2(float(i-1)*.45,0.))-.034,abs(h.z)-.079);if(r<d){d=r;mt=3.;}}return d;}
void main(){vec3 rw=normalize(uCz+uCx*v.x+uCy*v.y),rd=rw*uKM,ro=(uE-uKP)*uKM;vec3 a=(vec3(-1.8,-.02,-.12)-ro)/rd,b=(vec3(3.2,.66,.12)-ro)/rd,m=min(a,b),M=max(a,b);float t=max(max(m.x,max(m.y,m.z)),.05),T=min(M.x,min(M.y,M.z));if(t>T)discard;bool k=false;vec3 p;for(int i=0;i<60;i++){p=ro+rd*t;float d=kn(p);if(d<.0008){k=true;break;}t+=d;if(t>T)break;}if(!k)discard;float q=mt;
 vec2 e=vec2(.002,-.002);vec3 n=normalize(e.xyy*kn(p+e.xyy)+e.yyx*kn(p+e.yyx)+e.yxy*kn(p+e.yxy)+e.xxx*kn(p+e.xxx));vec3 c;vec3 w=uKP+uKM*p;float br=N(vec3(p.x*3.,p.y*130.,1.))-.5;
 if(q<1.9||q>2.5){n=normalize(n+vec3(0.,br*.05,0.));vec3 W=uKM*n,r=reflect(rw,W);vec3 f=q>2.5?vec3(.95,.72,.38):vec3(.80,.81,.82);c=f*(env(r,.17)*1.1+env(r,.5)*.8)+f*spill(w,normalize(r+W*.5))*.9+f*SUN*.06*sat(dot(W,uL));c+=f*ss(.05,.0,p.y-.30*pow(sat((p.x-1.1)/2.05),2.3)*1.25)*.35*step(q,1.2);if(q<1.2){float u=p.x*.62-p.y*.55+br*.05;c*=.38+.35*ss(.0,.55,p.y)+1.5*exp(-pow((u-.55)*3.2,2.))+.9*exp(-pow((u-1.35)*7.,2.));c+=f*vec3(1.,.9,.75)*.5*exp(-pow((p.y-.40)*26.,2.))*ss(.1,.4,p.x);}}
 else{float g=N(vec3(p.x*4.,p.y*50.,p.z*50.));vec3 A=mix(vec3(.05,.022,.012),vec3(.17,.075,.035),g);vec3 W=uKM*n;c=A*(SUN*.8*sat(dot(W,uL))+amb(W)+spill(w,W));c+=env(reflect(rw,W),.3)*.045;}
 o=vec4(c,1.);gl_FragDepth=depthOf(t*dot(rw,uCz));}`;

  // ---- ORANGE: it is full of water, and the fish have not noticed the knife ----
  Glsl.ORANGE = `
float body(vec3 p){return ell(p,uR)+.05*exp(-dot(p.xz,p.xz)*30.)*ss(0.,.6,p.y);}
float stem(vec3 p){p.y-=uR.y-.052;float a=atan(p.z,p.x);return (length(p/vec3(1.,.42,1.))-.062-.014*cos(a*5.))*.42;}
vec3 dent(vec3 p){vec3 g=vec3(0);vec3 i=floor(p),f=p-i-.5;vec3 h=hash3(i.xy+i.z*37.)-.5;f-=h*.42;return f*exp(-dot(f,f)*13.)*(.6+h.z);}
vec3 skin(vec3 p,inout vec3 n,out float rough,out float s){vec3 g=dent(p*21.)+dent(p*21.+vec3(.5,.37,.61)+3.)+.55*dent(p*33.+9.);g-=n*dot(g,n);float k=length(g);n=normalize(n+g*.85+(vec3(N(p*5.),N(p*5.+9.),N(p*5.+19.))-.5)*.10);
 vec3 a=mix(vec3(.72,.115,.003),vec3(.78,.165,.005),N(p*3.));a=mix(a,vec3(.62,.33,.03),.4*ss(.78,.98,p.y/uR.y)*N(p*6.));a*=1.-.42*ss(.05,.22,k);rough=.21;s=.55;dew(p,n,a,rough,.30);return a;}
vec3 flesh(vec3 p,float h,out float wet,out vec3 gl){float k=h+.05*(N(p*16.)-.5);vec3 c=mix(vec3(.80,.19,.005),vec3(.84,.72,.52),ss(.17,.27,k));float a=atan(p.z,p.x)/(2.*PI)*11.,m=abs(fract(a)-.5);float R0=length(p),ph=acos(clamp(p.y/R0,-1.,1.));vec4 v=V3(vec3(a*2.3+.25*N(p*6.),ph*8.5,R0*4.6-abs(ph-1.57)*.8)),v2=V3(p*40.);vec3 f=mix(vec3(.62,.085,.001),vec3(.94,.33,.018),v.b*.65+.35*ss(.0,.40,v.g));f=mix(f,vec3(1.,.62,.24),ss(.085,.0,v.g)*.55);f*=.90+.22*v2.b;f=mix(f,vec3(1.,.55,.14),ss(.30,.05,v.r)*.35);f=mix(f,vec3(.92,.70,.42),ss(.455,.485,m)*.9);float e=ss(.46,.52,k);c=mix(c,f,e);wet=.3+.7*e;gl=c*vec3(.55,.22,.04)*e*(.3+.5*ss(.5,1.,h))+c*.03;return c;}
float SY(){return .50;}
float surf(vec2 q){return SY()+.012*sin(q.x*7.+uT*1.7)+.009*sin(q.y*9.-uT*1.3+q.x*4.);}
float bed(vec2 q){return -.60+.12*(N(vec3(q*2.6,2.))-.4)+.26*ss(.3,.8,length(q));}
float gM;vec3 gA;void put(inout float d,float e,float m){if(e<d){d=e;gM=m;}}
vec4 fishAt(int i){float f=float(i),a=uT*(.75-.08*f)*(i==1?-1.:1.)+f*2.3;float R=.46-.07*f;return vec4(cos(a)*R,-.02+.24*(f-1.)*(i==0?.6:1.)+.05*sin(uT*.5+f*3.),sin(a)*R*.92,a+(i==1?PI:0.));}
float fish(vec3 p,int i){vec4 F=fishAt(i);vec3 q=p-F.xyz;float r2=dot(q,q);if(r2>.34)return sqrt(r2)-.52;float ca=cos(F.w),sa=sin(F.w);vec3 l=vec3(-q.x*sa+q.z*ca,q.y,q.x*ca+q.z*sa);float sz=i==0?1.42:i==1?1.24:1.02;l/=sz;
 float x=l.x,ph=uT*(6.2+float(i))-x*9.;float tl=ss(.12,-.35,x);l.z+=x*x*.55*(i==1?-1.:1.)+.055*tl*sin(-ph)+0.;
 float u=sat((x+.19)/.40);float w=.088*pow(sin(PI*pow(u,.62)*.985+.015),.75);float d=length(vec2(max(abs(x-.01)-.2,0.),max(length(l.yz*vec2(.80,1.25))-w,0.)));d=min(d,1e3)-.0+min(0.,max(abs(x-.01)-.2,length(l.yz*vec2(.80,1.25))-w));{float pe=max(length(vec2(l.y*.80,l.z*1.5))-mix(.020,.074,ss(-.27,-.06,x)),abs(x+.165)-.105),k=max(.035-abs(d-pe),0.)/.035;d=min(d,pe)-k*k*.009;}float m=1.;
 // fins, thin as wet silk
 float tx=-x-.15;float fan=max(max(-tx,tx-.21-.05*cos(l.y*30.)),abs(l.y)-.02-tx*.72+.09*ss(.03,0.,abs(l.y))*ss(.08,.2,tx));fan=max(fan,abs(l.z+.02*sin(l.y*22.+uT*3.)*tl)-.0035);if(fan<d){d=fan;m=2.;}
 float df=max(max(abs(x-.0)-.10,l.y-.135-.25*(x)+.6*x*x*4.),max(-l.y+.03,abs(l.z)-.003));if(df<d){d=df;m=2.;}
 vec3 s=l;s.z=abs(s.z)-.055;s.y+=.045;s.x-=.055;float fl=.35*sin(uT*5.+float(i)*2.);s.yz=vec2(s.y*cos(fl)-s.z*sin(fl),s.y*sin(fl)+s.z*cos(fl));float pf=max(length(s.xz*vec2(1.1,.9)+vec2(.045,-.035))-.052,abs(s.y+s.z*.5)-.003);if(pf<d){d=pf;m=2.;}
 gA=vec3(x,l.y,l.z);gM=(m>1.5?20.:10.)+float(i);return d*sz*.62;}
float map(vec3 p){float d=1e3;float b=(p.y-bed(p.xz));gM=1.;d=b*.8;
 if(b<.22){ // juice sacs grown up like coral, and weed
  vec2 g=p.xz/.105,id=floor(g);float e=1e3;for(int j=0;j<4;j++){vec2 c=id+vec2(j&1,j>>1)*sign(fract(g)-.5+1e-4);vec3 h=hash3(c+3.);vec2 o=(c+.5+(h.xy-.5)*.55)*.105;vec3 q=p-vec3(o.x,bed(o),o.y);float H=.03+.10*h.z*h.z*(.4+1.2*N(vec3(o*3.,8.)));float y=clamp(q.y,0.,H);float r=length(vec3(q.x,q.y-y,q.z))-(.020+.026*y/H);if(r<e){e=r;if(r<d){gA=vec3(h.x,y/H,h.y);gM=2.;}}}d=min(d,e*.85);}
 {vec2 g=p.xz/.21,id=floor(g);vec3 h=hash3(id+21.);if(h.z>.5){vec2 o=(id+.5+(h.xy-.5)*.4)*.21;vec3 q=p-vec3(o.x,bed(o),o.y);float H=.30+.36*h.x;float y=sat(q.y/H);q.xz-=y*y*.10*vec2(sin(uT*.8+h.x*9.+q.y*4.),cos(uT*.65+h.y*9.+q.y*3.));float a=h.y*3.+q.y*3.;q.xz=vec2(q.x*cos(a)-q.z*sin(a),q.x*sin(a)+q.z*cos(a));float w=max(max(abs(q.x)-.024*(1.-y*y),abs(q.z)-.003),q.y-H)*.55;put(d,w,3.);}else d=min(d,max(d,.05));vec2 f=abs(fract(g)-.5);d=min(d,max((.5-max(f.x,f.y))*.21+.012,.012));}
 for(int i=0;i<3;i++){float m=gM;vec3 a=gA;float e=fish(p,i);if(e<d)d=e;else{gM=m;gA=a;}}
 {vec3 q=p-vec3(-.12,0.,-.18);float y=fract((q.y+.6)*2.6-uT*.33)-.5,id=floor((q.y+.6)*2.6-uT*.33);vec3 h=hash3(vec2(id,4.));q.xz-=(h.xy-.5)*.10+.012*sin(q.y*30.+uT*2.);float r=length(vec3(q.x,y/2.6,q.z))-.010-.012*h.z;if(q.y<SY())put(d,r*.8,4.);}
 return d;}
const vec3 S=vec3(-.35,.86,.36);
vec3 lit(vec3 p,out float r){float m=gM;vec3 a=gA,n=vec3(0);r=1.;float t=.02;for(int i=Z0;i<18;i++){vec3 k=vec3((i+3)>>1&1,i>>1&1,i&1)*2.-1.;float d=map(i<4?p+k*.0016:p+n*.004+S*t);if(i<4){n+=k*d;if(i==3)n=normalize(n);}else{r=min(r,11.*d/t);if(r<.02||t>.8)break;t+=clamp(d,.015,.09);}}gM=m;gA=a;r=sat(r);return n;}
float caust(vec3 p){vec2 q=p.xz-S.xz/S.y*p.y;float a=abs(N(vec3(q*7.,uT*.45))-.5),b=abs(N(vec3(q*7.+9.,uT*.45+4.))-.5);return pow(sat(1.-(a+b)*2.2),5.);}
vec3 waterC(float y){return mix(vec3(.001,.035,.085),vec3(.006,.255,.330),ss(-.75,.55,y));}
vec4 world(vec3 ro,vec3 rd,vec3 fn,float t0,float t1,out float th){vec3 p=ro+rd*t0,add=vec3(0),mul=vec3(1),c;th=t0;vec3 rw=uM*rd,W=uM*fn;bool wa=p.y<surf(p.xz);float tw=t0,t=t0;float d=map(p);bool cutf=d<0.;
 if(wa){vec3 r=reflect(rw,W);float F=.03+.7*pow(1.-sat(dot(-rw,W)),5.);add+=env(r,.04)*F*.28;add+=vec3(.9,1.6,1.5)*exp(-abs(p.y-surf(p.xz))*120.)*.8;}
 bool hit=cutf,wl=false;float shaft=0.;if(!hit)for(int i=0;i<90;i++){p=ro+rd*t;float h=-body(p)-uTh*.97;d=map(p);if(!wa){float dw=p.y-surf(p.xz);if(dw<.0015){wa=true;tw=t;vec2 e=vec2(.01,0);vec3 n=normalize(vec3(surf(p.xz)-surf(p.xz+e.xy),.01,surf(p.xz)-surf(p.xz+e.yx)));n=normalize(n+vec3(N(vec3(p.xz*24.,uT))-.5,0.,N(vec3(p.xz*24.+7.,uT))-.5)*.16);float F=.04+.96*pow(1.-sat(dot(-rd,n)),5.);vec3 r=reflect(rd,n);add+=mul*F*mix(vec3(1.5,.72,.2),vec3(2.2,1.7,1.),sat(r.y))*1.1+mul*vec3(7.,6.,4.)*pow(sat(dot(r,S)),160.);mul*=1.-F;}else d=min(d,max(dw*.7,.002));}
  if(h<.002){hit=true;wl=true;break;}if(d<.0011){hit=true;break;}float st=min(d,h*.9+.003);if(wa)shaft+=st*caust(p)*ss(-.7,.5,p.y);t+=st;if(t>t1)break;}
 if(!hit){if(t>t1){th=t1;if(!wa)return vec4(0);t=t1;c=waterC(p.y)*.8;return vec4(add+mul*c,1.);}}
 p=ro+rd*t;th=t;vec3 lc=vec3(2.5,2.3,1.75),am=vec3(.30,.55,.56);
 if(wl){float a=atan(p.z,p.x)/(2.*PI)*11.,m=abs(fract(a)-.5);float v=N(vec3(a*7.,p.y*20.,2.))*.6+N(vec3(a*15.,p.y*40.,5.))*.4;c=mix(vec3(.85,.20,.006),vec3(.95,.42,.05),v);c=mix(c,vec3(.95,.74,.45),ss(.45,.485,m)*.8);c*=wa?(.30+.42*caust(p))*mix(.45,1.,ss(-.6,.45,p.y)):.95;if(wa)c*=vec3(.42,.86,.95);}
 else{float m=gM;vec3 g=gA,a;float o=1.;vec3 n=fn;if(!cutf)n=lit(p,o);float sp=.2,tr=0.;
  if(m<1.5){vec4 v=V3(p*30.);float y=bed(p.xz)-p.y,b=y*9.+.7*N(p*5.);a=mix(vec3(.66,.38,.16),vec3(.36,.17,.065),ss(.2,.8,fract(b))*step(.04,y)*.7+.3*N(p*9.));a=mix(a,mix(vec3(.30,.20,.14),vec3(.80,.62,.40),v.b),ss(.33,.24,v.r)*step(.60,v.b)*step(.015,y));a*=(.80+.35*N(p*60.))*mix(1.,.55,ss(.0,.30,y));}
  else if(m<2.5){vec4 v=V3(p*70.);vec3 q=g.x<.36?vec3(.86,.25,.030):g.x<.62?vec3(.80,.085,.070):g.x<.80?vec3(.92,.52,.20):vec3(.46,.10,.22);a=mix(q*vec3(.30,.18,.22),q,ss(.05,.95,g.y))*(.72+.45*v.b);a=mix(a,vec3(1.,.82,.62),ss(.28,.10,v.r)*.55*ss(.4,.9,g.y));tr=.30;o*=1.;}
  else if(m<3.5){a=mix(vec3(.05,.24,.05),vec3(.30,.55,.10),ss(-.5,.2,p.y));tr=.5;}
  else if(m<4.5){a=vec3(.7,.9,.9);sp=2.;}
  else{int id=int(m)%10;bool fin=m>19.;float x=g.x,y=g.y;float sc;{vec2 q=vec2(x*62.,y*62.+g.z*20.);q.x+=.5*mod(floor(q.y),2.);sc=length(fract(q)-vec2(.35,.5));}
   vec3 A=id==0?vec3(1.,.21,.008):id==1?vec3(.92,.82,.70):vec3(1.,.13,.01);vec3 B=id==0?vec3(1.,.48,.06):id==1?vec3(1.,.20,.02):vec3(1.,.40,.10);float bl=id==1?ss(.5,.56,N(vec3(x*9.,y*12.,3.+sign(g.z)))):ss(.03,-.07,y);a=mix(A,B,bl);if(!fin){a*=.50+.72*ss(.70,.15,sc);a=mix(a,A*vec3(.50,.32,.30),ss(.02,.09,y)*(id==1?.25:.75));a+=vec3(.05,.10,.09)*ss(.45,.1,sc);float ey=length(vec2(x-.145,y-.018));a=mix(a,vec3(.98,.85,.45),ss(.021,.018,ey));a=mix(a,vec3(.01),ss(.0135,.011,ey));a*=1.-.35*ss(.006,.0,abs(x-.105+.02*cos(y*30.)))*ss(.06,.03,abs(y));sp=.9;}else{a=mix(a,vec3(1.,.85,.65),.25)*(.7+.4*sin(atan(y,x+.12)*70.));tr=.75;}if(cutf){float r=length(vec2(y*.8,g.z*1.25))/.088;a=mix(vec3(1.,.20,.035),vec3(1.,.50,.26),ss(.80,1.,sin(r*13.+2.5*y/.088+1.5*abs(g.z)/.05))*.5);a=mix(a,A*.8,ss(.86,.93,r));a=mix(a,vec3(.95,.86,.7),ss(.13,.09,r));}}
  float nl=dot(n,S);nl=mix(sat(nl),.55+.35*abs(nl),tr);c=a*(lc*nl*o*(.62+1.7*caust(p))*1.15+am*(.40+.42*n.y)+vec3(.5,.26,.08)*(.4-.4*n.y));vec3 r=reflect(rd,n);c+=lc*sp*pow(sat(dot(r,S)),24.)*o*.5+vec3(.4,.6,.55)*sp*pow(1.-sat(dot(-rd,n)),3.)*.35;}
 if(wa){float l=max(t-tw,0.);float m0=(!wl&&gM>9.)?.55:1.8;vec3 f=exp(-l*vec3(m0,.62,.50));c=c*f+waterC(p.y)*(1.-f)*(m0<1.?.55:1.05);c+=vec3(.34,.80,.72)*shaft*.80;}
 return vec4(add+mul*c,1.);}
`;

  // ---- PEACH: it is night in there, and nobody is asleep ----
  Glsl.PEACH = `
float body(vec3 p){float y=p.y/uR.y,a=atan(p.x,p.z)-.75;a=abs(a>PI?a-2.*PI:a<-PI?a+2.*PI:a);float k=sqrt(max(0.,1.-y*y));return (ell(p,uR)+.085*exp(-a*a*26.)*ss(0.,.5,k)*(.45+.55*ss(-1.,.9,y))+.16*exp(-dot(p.xz,p.xz)*13.)*ss(.2,.8,y))*.85;}
float stem(vec3 p){return 9.;}
vec3 skin(vec3 p,inout vec3 n,out float rough,out float s){vec3 q=normalize(p);float f=atan(q.z,q.x),b=.30+N(q*1.3+4.)*.34+.42*dot(q,normalize(vec3(-.62,.15,.72)));float st=N(vec3(cos(f)*17.,q.y*2.6,sin(f)*17.))*.6+N(vec3(cos(f)*45.,q.y*5.,sin(f)*45.))*.4;b+=(st-.5)*.24;
 vec3 a=mix(vec3(.80,.40,.075),vec3(.74,.19,.04),ss(.28,.52,b));a=mix(a,vec3(.42,.018,.028),ss(.45,.85,b));a=mix(a,vec3(.72,.46,.12),.75*ss(.72,.97,q.y+.06*st));a*=.9+.2*N(p*110.);
 vec3 vd=normalize(uO-p);float fz=pow(1.-sat(dot(n,vd)),2.4);a+=vec3(.40,.24,.17)*fz*.75;n=normalize(n+(vec3(N(p*75.),N(p*75.+9.),N(p*75.+19.))-.5)*.20);rough=.95;s=.75;return a;}
vec3 flesh(vec3 p,float h,out float wet,out vec3 gl){float k=h+.13*(N(p*9.)-.5);vec3 q=normalize(p);float f=N(q*24.+length(p)*2.)*.6+N(q*52.+length(p)*4.)*.4;vec3 c=mix(vec3(.62,.07,.05),vec3(.84,.44,.075),ss(.02,.09,k));vec4 v=V3(p*30.),v3=V3(q*13.+vec3(0,0,length(p)*1.2));vec3 fc=mix(vec3(.72,.27,.022),vec3(.90,.52,.11),f*.75+.25*v.b);fc=mix(fc,vec3(.97,.70,.30),ss(.10,.0,v3.g)*.45);fc*=.90+.2*v.b;fc=mix(fc,vec3(.80,.18,.04),ss(.45,.95,k+.25*(N(q*7.)-.5))*.45);c=mix(c,fc,ss(.1,.2,k));c=mix(c,vec3(.56,.025,.035),ss(.70,1.0,k+.35*(f-.5)));wet=ss(.05,.15,k);gl=c*vec3(.10,.07,.06)*(1.+1.5*ss(.4,1.,h));return c;}
const float GY=-.36;const float CE=.196;
float gM;vec3 gA;void put(inout float d,float e,float m){if(e<d){d=e;gM=m;}}
vec4 house(vec2 id){vec3 h=hash3(id+11.);vec2 c=(id+.5)*CE;float r=length(c-vec2(.03,-.04))*.9;float park=step(.93,h.z);float H=(.10+.20*h.x*h.x+.62*exp(-r*r*8.)*(.35+.65*h.y))*(1.-park);H=min(H,sqrt(max(0.,.70-dot(c,c)))+.10);if(id.x==1.&&id.y==-1.)H=.84;if(id.x==-2.&&id.y==0.)H=.70;return vec4(.058+.022*h.y,.058+.022*h.z,floor(max(H,.0)/.042)*.042,h.x);}
float train(vec3 p){float x=p.x-(mod(uT*.55,3.4)-1.7);float d=1e3;x+=0.;float i=clamp(floor(x/.27+.5),-1.,1.);x-=i*.27;return max(max(abs(x)-.125,abs(p.y+.655)-.042),abs(p.z+.05)-.036);}
float map(vec3 p){float tun=max(length(vec2(p.z+.05,(p.y+.645)*1.0))-.088,-(p.y+.71));float d=max(p.y-GY,-tun);gM=1.;vec2 g=p.xz/CE,id=floor(g);if(p.y<GY+.92){vec4 H=house(id);vec3 q=p-vec3((id.x+.5)*CE,GY,(id.y+.5)*CE);float e;vec2 b=H.xy;if(H.z>.40&&q.y>H.z*.62){b*=.74;}e=max(max(max(abs(q.x)-b.x,abs(q.z)-b.y),q.y-H.z),-q.y-.002);if(H.z>.0){put(d,e,2.);if(H.z>.55)put(d,max(length(q.xz)-.0035,q.y-H.z-.13),3.);else if(H.w>.55)put(d,max(max(abs(q.x-.012)-.012,abs(q.z)-.014),q.y-H.z-.022),3.);}else{put(d,length(q-vec3(.02,.035,.01))-.032,4.);put(d,length(q-vec3(-.03,.028,-.025))-.025,4.);put(d,length(q-vec3(-.02,.03,.035))-.027,4.);}gA=vec3(id,H.z);vec2 f=.5-abs(fract(g)-.5);d=min(d,max(min(f.x,f.y)*CE+.006,.006));if(q.y>.9)d=min(d,.1);}
 {vec3 q=p-vec3(-.33,.44,-.24);put(d,length(q)-.105,5.);}
 float tr=train(p);put(d,tr,6.);return d;}
vec3 nm(vec3 p){float m=gM;vec3 a=gA;vec3 n=vec3(0);for(int i=0;i<4;i++){vec3 k=vec3((i+3)>>1&1,i>>1&1,i&1)*2.-1.;n+=k*map(p+k*.0012);}gM=m;gA=a;return normalize(n);}
vec3 lampC(float h){return h<.55?vec3(1.,.66,.28):h<.8?vec3(1.,.82,.52):h<.92?vec3(.55,.78,1.):vec3(1.,.36,.30);}
vec3 windows(vec3 p,vec3 n,vec3 cell){vec2 q=abs(n.x)>.5?vec2(p.z,p.y-GY):vec2(p.x,p.y-GY);q/=vec2(.0235,.042);vec2 id=floor(q),f=fract(q);vec3 h=hash3(id+cell.xy*17.+abs(n.x)*5.+floor(uT*.05+hash(id+cell.xy)*1.));float on=step(.40,h.x);float w=ss(.12,.2,f.x)*ss(.88,.8,f.x)*ss(.2,.28,f.y)*ss(.82,.74,f.y);vec3 c=mix(vec3(.010,.013,.022),vec3(.030,.026,.030),hash(cell.xy+3.))*(1.-w*.5)*(.6+.8*step(.12,f.y))*(.75+.5*step(.06,f.x));float cur=.55+.45*f.y;return c+w*(on*lampC(h.y)*(.35+3.4*h.z*h.z*h.z)*cur+(1.-on)*vec3(.02,.035,.06));}
vec3 nightsky(vec3 p){vec3 d=normalize(p-vec3(0,GY,0));vec3 c=mix(vec3(.050,.062,.150),vec3(.003,.007,.030),ss(.0,.62,d.y));c+=vec3(.95,.33,.10)*exp(-max(d.y,0.)*6.5)*.55;c=mix(c,vec3(.16,.085,.095),ss(.45,.8,fbm(vec3(d.x*2.4+uT*.01,d.y*8.,d.z*2.4)))*ss(.0,.1,d.y)*ss(.85,.3,d.y)*.55);vec3 q=d*34.,i=floor(q),f=fract(q)-.5;vec3 h=hash3(i.xy+i.z*37.);float s=length(f-(h-.5)*.7);c+=vec3(.9,.95,1.)*ss(.10,.0,s)*step(.80,h.x)*(1.+2.5*h.y)*(.75+.25*sin(uT*1.3+h.z*40.))*ss(.05,.3,d.y);float m=length(p-vec3(-.33,.44,-.24));c+=vec3(.55,.62,.85)*(.055/(m*m*9.+.12)+.10*exp(-m*9.));return c;}
// a house cut open: real rooms, with somebody home
vec3 rooms(vec3 p,vec3 rd,vec3 cell,vec3 fn){vec3 sz=vec3(.066,.042,.066);vec3 o=p-vec3((cell.x+.5)*CE,GY,(cell.y+.5)*CE);o.xz+=sz.xz*.5*0.;vec3 id=floor(o/sz);vec3 lo=id*sz,q=o-lo;vec3 h=hash3(id.xy*3.+id.z*19.+cell.xy*7.);vec3 tt=mix(-q/rd,(sz-q)/rd,step(0.,rd));float t=min(tt.x,min(tt.y,tt.z));vec3 e=q+rd*t;vec3 u=e/sz;
 vec3 kk=1./max(sqrt(1.-fn*fn),.05);float edge=min(min(q.y,sz.y-q.y)*kk.y,min(min(q.x,sz.x-q.x)*kk.x,min(q.z,sz.z-q.z)*kk.z));vec3 lc=lampC(h.y);float on=step(.22,h.x);vec3 wal=mix(vec3(.75,.55,.35),h.z<.33?vec3(.25,.45,.5):h.z<.66?vec3(.65,.25,.2):vec3(.7,.62,.4),.75);vec3 c=tt.y<=min(tt.x,tt.z)?(rd.y<0.?vec3(.28,.15,.08):vec3(.8,.75,.65)):wal*(.8+.2*step(.5,fract(u.x*9.+u.z*9.)));
 if(tt.y>min(tt.x,tt.z)){vec2 w=tt.x<tt.z?u.zy:u.xy;c=mix(c,vec3(.03,.05,.12),step(abs(w.x-.5),.16)*step(abs(w.y-.58),.2)*step(.5,h.z));c=mix(c,vec3(.10,.05,.03),step(w.y,.30+.25*step(.6,fract(h.x*7.)))*step(abs(w.x-.25-.4*fract(h.y*5.)),.17));float px=.3+.4*fract(h.z*13.)+.06*sin(uT*.8+h.x*20.);float man=min(length((w-vec2(px,.52))*vec2(1.,.75))-.055,max(abs(w.x-px)-.05-.02*(.5-w.y),abs(w.y-.24)-.24));c=mix(c,vec3(.02,.015,.02),step(man,0.)*step(.45,fract(h.x*31.)));}
 float l=.16+2.1*exp(-length((u-vec3(.5,.92,.5))*vec3(1.,1.2,1.))*2.9);c*=on*lc*l*2.7+.02;return mix(c,vec3(.115,.095,.085),ss(.0036,.0026,edge));}
vec4 world(vec3 ro,vec3 rd,vec3 fn,float t0,float t1,out float th){vec3 p=ro+rd*t0,c;th=t0;vec3 W=uM*fn,rw=uM*rd;float d=map(p);float ex=0.;
 if(d<0.){float m=gM;vec3 g=gA;float o=shadow(toW(p)+W*.03,gl_FragCoord.xy,.05);vec3 li=SUN*.42*o*(.3+.7*sat(dot(W,uL)))+amb(W);if(m==2.){c=rooms(p,rd,g,fn)+.10*li*vec3(.3,.27,.25);}else if(m==6.)c=vec3(.35)*li;else if(m==5.)c=vec3(1.,.95,.8)*1.5;else{float y=GY-p.y;float w=y+.03*(N(p*6.)-.5);vec3 k=y<.018?vec3(.10):mix(vec3(.20,.090,.040),vec3(.055,.028,.020),ss(.02,.30,w));float b=fract(w*8.),id=floor(w*8.);k*=.65+.7*hash(vec2(id,2.));vec4 v=V3(p*17.+.5*N(p*9.)),v2=V3(p*52.);k*=.62+.55*v2.b;float sn=ss(.40,.31,v.r+.22*(N(p*40.)-.5))*step(.66,v.b)*step(.03,y);k=mix(k,mix(vec3(.13,.105,.090),vec3(.36,.29,.22),fract(v.b*17.))*(.55+.6*N(p*60.))*(.7+.9*ss(.0,.25,v.r)),sn);k*=1.-.4*ss(.05,.0,abs(v.r-.42))*step(.66,v.b);float pi=min(abs(length(p.yz-vec2(GY-.075,.30))-.022),abs(length(p.yz-vec2(GY-.10,-.42))-.03));k=mix(k,vec3(.30,.14,.07)*(.6+.7*N(p*70.)),ss(.007,.005,pi));float tu=length(vec2(p.z+.05,p.y+.645));float br=step(.12,fract(atan(p.y+.645,p.z+.05)*3.18+.5*step(.099,tu)))*step(.0016,abs(tu-.099));k=mix(k,vec3(.40,.17,.09)*(.45+.55*br)*(.7+.6*N(p*50.)),ss(.112,.108,tu));c=k*li*1.45+k*vec3(3.,1.6,.6)*.55*ss(.24,.085,tu);}return vec4(c,1.);}
 float t=t0;bool hit=false,wl=false;float gl=0.;for(int i=0;i<110;i++){p=ro+rd*t;float h=-body(p)-uTh*.97;d=map(p);if(h<.002){hit=wl=true;break;}if(d<.0009){hit=true;break;}float st=min(d,h*.9+.003);gl+=st*exp(-max(p.y-GY,0.)*9.);t+=st;if(t>t1)break;}
 if(!hit){if(t>t1){th=t1;return vec4(0);}}p=ro+rd*t;th=t;
 if(wl){c=p.y>GY-.02?nightsky(p):vec3(.05,.03,.02);}
 else{float m=gM;vec3 g=gA,n=nm(p);vec3 ml=normalize(vec3(-.33,.44,-.24)-p),am=vec3(.05,.06,.13)+vec3(.35,.2,.1)*exp(-max(p.y-GY,0.)*16.)*.5;
  if(m==5.){{float cr=fbm(p*9.+4.),v=V3(p*26.).r;c=vec3(3.3,3.0,2.45)*mix(.42,1.,ss(.36,.58,cr))*(.84+.35*ss(.2,.42,v))*(.55+.45*sat(dot(n,-rd)));}}
  else if(m==6.){float w=step(abs(p.y+.645),.018)*step(.25,fract((p.x-uT*.55)*17.));c=mix(vec3(.55,.08,.05),vec3(2.4,1.9,1.1),w);}
  else{vec3 a=mix(vec3(.030,.034,.046),vec3(.070,.058,.054),hash(g.xy+5.));vec3 e=vec3(0);if(m==2.){if(abs(n.y)<.5)e=windows(p,n,g)*(g.z>.0?1.:0.);else a=vec3(.10,.10,.13);if(p.y-GY<.026&&abs(n.y)<.5)e+=vec3(1.,.55,.25)*1.1*step(.3,fract((p.x+p.z)*30.));}
   else if(m==4.){a=vec3(.05,.16,.06);e=vec3(1.,.8,.45)*ss(.93,.97,N(p*150.)+.12)*2.;}
   else if(p.y<GY-.02){a=vec3(.35,.3,.27);e=a*vec3(1.,.72,.4)*.8;}
   else if(abs(p.y-GY)<.01){vec2 f=fract(p.xz/CE)-.5;vec2 k=floor(p.xz/CE+.5);float X=min(.5-abs(f.x),.5-abs(f.y));a=vec3(.05);bool al=.5-abs(f.y)<.5-abs(f.x);float s=al?p.x:p.z,l=al?p.z/CE-k.y:p.x/CE-k.x;float dir=l>0.?1.:-1.;float hv=hash(al?vec2(k.y,1.):vec2(k.x,2.));float u=s*9.-dir*uT*(.7+hv*.5)+hv*7.;vec3 hh=hash3(vec2(floor(u),(al?k.y:k.x+50.)+dir*9.));float car=ss(.10,.05,abs(fract(u)-.5))*ss(.035,.018,abs(abs(l)-.055))*step(.35,hh.x)*step(X,.13);e=vec3(.30,.16,.07)*ss(.2,.0,X)*.6+car*(dir>0.?vec3(3.6,3.,2.1):vec3(3.4,.22,.10));}
   c=a*(vec3(.50,.58,.85)*.8*sat(dot(n,ml))+am)+e;}
  c=mix(c,mix(vec3(.030,.036,.080),vec3(.42,.17,.065),exp(-max(p.y-GY,0.)*5.)),1.-exp(-(t-t0)*.50));}
 c+=vec3(.95,.42,.13)*gl*.24;return vec4(c,1.);}
`;

  // ---- APPLE: inside is a dark room with a table, and on it a watermelon nobody has cut yet ----
  Glsl.APPLE = `uniform sampler2D uPt;uniform vec3 uRo,uRy;
float body(vec3 p){vec2 q=vec2(length(p.xz),p.y);float y=q.y/uR.y;float w=1.+.10*y-.10*y*y;w*=1.+.018*cos(atan(p.z,p.x)*5.+.4)*ss(.2,-1.,y);q.x/=w;q.y/=1.30;return (length(q-vec2(.36,0.))-.665)*.86;}
float stem(vec3 p){vec3 q=p-vec3(0,.60,0);float y=clamp(q.y,0.,.52);q.x-=y*y*.5;return (length(vec3(q.x,q.y-y,q.z))-.022-.022*ss(.40,.52,y))*.9;}
vec3 skin(vec3 p,inout vec3 n,out float rough,out float s){vec3 q=normalize(p);float f=atan(q.z,q.x),y=p.y/uR.y;float st=N(vec3(cos(f)*13.,q.y*1.6,sin(f)*13.))*.55+N(vec3(cos(f)*38.,q.y*3.,sin(f)*38.))*.45;float b=N(q*1.6+2.)*.8+(st-.5)*.75+.22*dot(q,normalize(vec3(.4,.2,.8)));
 vec3 a=mix(vec3(.66,.36,.05),vec3(.50,.028,.014),ss(.12,.45,b+.18));a=mix(a,vec3(.20,.005,.010),ss(.45,.85,b));float R=length(p.xz);a=mix(a,mix(vec3(.52,.50,.12),vec3(.33,.22,.08),ss(.2,.05,R)),ss(.42,.12,R+.10*(st-.5))*step(0.,p.y));vec3 g=p*13.,i=floor(g);vec3 h=hash3(i.xy+i.z*37.);float l=length(fract(g)-.5-(h-.5)*.6);a=mix(a,vec3(.86,.66,.36),ss(.085,.05,l)*step(.45,h.x)*.75);
 n=normalize(n+(vec3(N(p*4.),N(p*4.+9.),N(p*4.+19.))-.5)*.05);rough=.09;s=.3;dew(p,n,a,rough,.60);return a;}
vec3 flesh(vec3 p,float h,out float wet,out vec3 gl){float k=h+.04*(N(p*14.)-.5);vec3 c=mix(vec3(.55,.02,.02),mix(vec3(.72,.62,.34),vec3(.80,.72,.46),N(p*30.)*.5+.5*V3(p*24.).b),ss(.05,.13,k));{vec4 v=V3(p*24.);c=mix(c,vec3(.90,.84,.62),ss(.10,.0,v.g)*.35*ss(.1,.2,k));}c=mix(c,c*vec3(.96,.97,.80),ss(.84,.9,k)*ss(1.,.94,k));wet=.6;gl=c*.05;return c;}
vec4 world(vec3 ro,vec3 rd,vec3 fn,float t0,float t1,out float th){vec3 p=ro+rd*t0;th=t0;if(dot(p-uRo,uRy)<0.){vec3 W=uM*fn;float y=-dot(p-uRo,uRy);float r=length(vec2(p.z*.55-.1,y+.55));float g=sin(r*95.+5.*N(p*7.))*.5+.5;vec3 c=mix(vec3(.15,.07,.035),vec3(.40,.22,.11),g*.6+.4*N(vec3(p.z*60.,p.y*60.,2.)));if(y>.13)c=mix(vec3(.72,.62,.34),vec3(.80,.72,.46),N(p*30.))*.9;float o=shadow(toW(p)+W*.03,gl_FragCoord.xy,.05);c*=SUN*.7*o*(.2+.8*sat(dot(W,uL)))+amb(W);return vec4(c,1.);}return vec4(textureLod(uPt,gl_FragCoord.xy/uRes,0.).rgb,1.);}
`;
})();
