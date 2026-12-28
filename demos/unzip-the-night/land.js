/* land.js - one valley, five times over: night, summer, autumn, winter, and with the sea in it.
   The ground is a formula; every picture of it is worked out here once, in small tiles, light, shadow and mirror lake included. Nothing is loaded. */
(() => {
  'use strict';
  const N = `float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
  float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
  uniform int Oc;float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<Oc;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}`;
  const QV = `void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,0.,1.);}`;
  // the ground: height, how much wood grows, a slow noise, how rocky
  const GROUND = `precision highp float;out vec4 o;uniform float Gs;` + N + `
  float ridge(vec2 p){float a=.55,s=0.,w=1.;for(int i=0;i<8;i++){float n=1.-abs(vn(p)*2.-1.);n*=n;n*=w;w=clamp(n*1.9,0.,1.);s+=a*n;p=mat2(1.62,1.18,-1.18,1.62)*p+7.3;a*=.47;}return s;}
  void main(){vec2 u=gl_FragCoord.xy/Gs,p=vec2(u.x*36.-18.,u.y*36.);vec2 q=p+(vec2(fbm(p*.5),fbm(p*.5+9.))-.5)*1.3;
   float d=length((q-vec2(.55,7.6))/vec2(3.1,4.3))-1.;d=min(d,length((q-vec2(-1.6,12.2))/vec2(2.2,2.6))-1.);
   float h=d<0.?d*.5:.16*smoothstep(0.,.5,d)*1.+.05*d;float far=smoothstep(.12,2.6,d);
   float r=ridge(p*.21+vec2(3.1,1.7));float env=far*(1.1+.28*abs(p.x)+.13*max(p.y-8.,0.));env*=smoothstep(-1.,5.5,p.y+abs(p.x)*.8);
   float hero=5.6*exp(-pow(length((p-vec2(-4.3,20.5))*vec2(1.,.8))/3.1,1.25)),he2=3.4*exp(-pow(length((p-vec2(5.8,22.))*vec2(1.,.8))/3.4,1.3)),he3=2.6*exp(-pow(length((p-vec2(-8.6,12.))*vec2(1.,.8))/2.7,1.4));
   h+=env*r*.95+(hero+he2+he3)*(.62+.75*r);h+=.05*(fbm(p*2.3)-.5)*smoothstep(0.,.3,d);{float hi=smoothstep(.9,3.,h),gu=1.-abs(vn(vec2(q.x*3.1+q.y*.6,q.y*1.1))*2.-1.),g2=1.-abs(vn(vec2(q.x*7.3-q.y*1.2,q.y*2.3)+9.)*2.-1.);h-=hi*(.20*gu*gu+.09*g2*g2)*(.5+r);}
   h=mix(h,h*.55+.05,exp(-pow(length((p-vec2(-1.9,4.1))/vec2(1.3,1.0)),2.))*step(0.,d));                 // a level place for the village
   h+=.42*exp(-pow(length((p-vec2(0.,-.2))/vec2(6.,1.6)),2.));                                              // the meadow under our feet
   float slope=length(vec2(dFdx(h),dFdy(h)))*Gs/36.;float wood=smoothstep(.40,.60,fbm(p*.62+4.)+.13*far)*smoothstep(.05,.3,h)*(1.-smoothstep(1.5,2.3,h+.8*fbm(p*1.7)))*(1.-smoothstep(1.3,1.9,slope));
   wood*=smoothstep(.75,1.25,length((p-vec2(-1.95,4.2))/vec2(1.1,.8)));wood*=smoothstep(1.2,2.6,p.y+abs(p.x)*.9);
   o=vec4(h,wood,fbm(p*1.3+20.),slope);}`;
  const HOUSES = (() => { let s = 41; const r = () => (s = s * 16807 % 2147483647) / 2147483647, o = [];
    for (let i = 0; i < 15; i++) { const a = i * 2.4, q = .22 + .085 * Math.sqrt(i) * 2.2; o.push([-1.9 + Math.cos(a) * q * 1.15, 4.15 + Math.sin(a) * q * .85, .075 + .035 * r(), r() * 3.1]); } return o; })();
  const LAND = w => `#define W ${w}\nprecision highp float;precision highp sampler2D;out vec4 o;uniform sampler2D G;uniform vec4 fr;uniform vec2 off;uniform int AA;uniform vec3 L,Lc,Am,Fc,Gr,Rk,Wa,Ta,Tb;uniform vec4 pr;uniform vec4 Ho[15];uniform ivec4 Lp;` + N + `
  #define PI 3.14159265
  vec4 gr(vec2 p){return textureLod(G,vec2(p.x+18.,p.y)/36.,0.);}
  const float CS=.128;
  // one tree in each small square: a spruce in tiers, or a round crown; x height, y kind, z number
  vec3 tree(vec2 p,float wood){vec2 c=floor(p/CS),r=h2(c);vec2 e=p-(c+.5+(r-.5)*.40)*CS;if(r.x*.92+.04>wood)return vec3(0);float k=h1(c+7.),d=length(e)/CS,an=atan(e.y,e.x);float th=(.10+.21*h1(c+3.))*(.62+.62*vn(c*.31));
   if(k<pr.y){th*=.80;float w=.47;d/=w;d+=.34*(vn(e/CS*5.+c)-.5)+.10*(vn(p*130.)-.5);if(d>1.)return vec3(0);float b=vn(p*62.)*.5+vn(p*150.)*.35;return vec3(th*(.16+.84*sqrt(max(0.,1.-d*d)))*(.78+.36*b),1.,k/max(pr.y,.01));}
   float w=.43*(.8+.4*h1(c+13.));d/=w;d*=1.+.17*sin(an*6.+k*60.)+.12*sin(an*13.+k*90.+d*9.);d+=.14*(vn(p*150.)-.5);if(d>1.)return vec3(0);float t=1.-d,s=t*7.5;return vec3(th*(mix(t,(floor(s)+pow(fract(s),.38))/7.5,.55)),0.,k);}
  float near(vec2 p){return W==4?.012*vn(p*14.):.010*vn(p*40.)+.016*vn(p*11.);}
  float H(vec2 p,out vec3 tr){vec4 g=gr(p);tr=g.g>.03?tree(p,g.g):vec3(0);return g.r+tr.x+near(p)*step(.0,g.r);}
  float march(vec3 ro,vec3 rd,float t,float tm,int n,float sc){vec3 tr;float a=t,b=-1.;int left=n;for(int i=0;i<left;i++){float m=b<0.?t:.5*(a+b);vec3 p=ro+rd*m;float d=p.y-H(p.xz,tr);if(b>0.){if(d<0.)b=m;else a=m;}else if(d<.0006*t){b=t;left=min(n+Lp.y,i+1+Lp.y);}else{if(p.y>9.5&&rd.y>0.)break;a=t;t+=clamp(d*sc*mix(.52,1.,smoothstep(1.5,8.,t)),.0022*(1.+t),.7);if(t>tm)break;}}return b;}
  // houses: walls and a roof, exact
  vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
  float houses(vec3 ro,vec3 rd,float tm,out vec3 n,out vec3 lp,out float id){id=-1.;float best=tm;for(int i=0;i<Lp.x;i++){vec4 ho=Ho[i];vec3 c=vec3(ho.x,gr(ho.xy).r-.02,ho.y);float s=ho.z;bool ch=i==0;if(ch)s*=1.05;vec3 oc=ro-c;float bb=dot(oc,rd);if(bb>0.||dot(oc,oc)-bb*bb>(ch?.7:.09))continue;
    vec3 a=vec3(rot(oc.xz,ho.w),oc.y).xzy,d=vec3(rot(rd.xz,ho.w),rd.y).xzy;
    // body under a gable: slab x, slab z, floor, two roof planes
    vec3 e=vec3(s*(ch?1.75:1.35),s*(ch?1.5:1.15),s);float tn=-1e9,tf=1e9;vec3 nn=vec3(0);
    #define PL(N_,D_) {vec3 pn=N_;float dn=dot(pn,d),k=(D_-dot(pn,a))/dn;if(dn<0.){if(k>tn){tn=k;nn=pn;}}else tf=min(tf,k);}
    PL(vec3(1,0,0),e.x)PL(vec3(-1,0,0),e.x)PL(vec3(0,0,1),e.z)PL(vec3(0,0,-1),e.z)PL(normalize(vec3(0,1,1)),(e.y+e.z*.9)*.7071)PL(normalize(vec3(0,1,-1)),(e.y+e.z*.9)*.7071)PL(vec3(0,-1,0),0.)
    if(tn<tf&&tn>0.&&tn<best){best=tn;lp=a+d*tn;n=nn;id=float(i);}
    if(ch){tn=-1e9;tf=1e9;vec3 a0=a;a.x-=e.x;float r=s*.62;PL(vec3(1,0,0),r)PL(vec3(-1,0,0),r)PL(vec3(0,0,1),r)PL(vec3(0,0,-1),r)PL(vec3(0,-1,0),0.)float hh=s*4.1,sl=.24;PL(normalize(vec3(1,sl,0)),hh*sl/length(vec2(1,sl))+0.)PL(normalize(vec3(-1,sl,0)),hh*sl/length(vec2(1,sl)))PL(normalize(vec3(0,sl,1)),hh*sl/length(vec2(1,sl)))PL(normalize(vec3(0,sl,-1)),hh*sl/length(vec2(1,sl)))
     float lim=1.6;if(tn<tf&&tn>0.&&tn<best){best=tn;lp=a+d*tn;n=nn;id=20.;}}
    }
    if(id>=0.){float w=id>19.?Ho[0].w:Ho[int(id)].w;n=vec3(rot(n.xz,-w),n.y).xzy;return best;}return -1.;}
  float shadow(vec3 p,float t0){float r=1.,t=t0;for(int i=0;i<Lp.z;i++){vec3 q=p+L*t,tr;float d=q.y-H(q.xz,tr);if(d<.0)return 0.;r=min(r,14.*d/t);t+=clamp(d*.45,.012+.01*t,.6);if(q.y>9.)break;}vec3 n,l;float id;if(houses(p+L*.004,L,9.,n,l,id)>0.)return 0.;return clamp(r,0.,1.);}
  vec3 sky(vec3 d){float y=max(d.y/ d.z,0.),x=d.x/d.z;vec2 s=vec2(x,y);vec3 c;
   if(W==0){c=mix(vec3(.105,.20,.46),vec3(.010,.022,.088),smoothstep(-.05,.62,y));float b=exp(-pow((x*.62+y-.42+.25*(fbm(s*2.)-.5))/.17,2.)),m=fbm(s*5.+3.);c+=b*vec3(.10,.12,.24)*smoothstep(.25,.8,m)*1.6;c+=b*vec3(.16,.09,.13)*smoothstep(.5,.85,fbm(s*8.+9.));
     for(int i=0;i<3;i++){float k=i==0?46.:i==1?88.:150.;vec2 g=floor(s*k),r=h2(g+float(i)*31.);float on=step(i==0?.965:i==1?.91:.84-.40*b,h1(g+5.+float(i)));float q=length((fract(s*k)-.2-.6*r));float mag=pow(h1(g+2.),i==0?2.:4.);c+=on*mix(vec3(.7,.83,1.),vec3(1.,.85,.68),r.x)*mag*exp(-q*q*(i==0?190.:60.))*(i==0?5.5:1.7);}
     vec2 mp=vec2(L.x,L.y)/L.z;float r=length(s-mp)/.062;vec2 e=(s-mp)/.062;if(r<1.){float sh=sqrt(1.-r*r);float ma=smoothstep(.36,.68,fbm(e*1.25+4.)+.10*(fbm(e*6.)-.5));float cr=smoothstep(.56,.80,vn(e*6.+2.))*.10+.10*(fbm(e*9.)-.5);c=vec3(2.6,2.42,2.05)*(1.-.50*ma-cr)*mix(.70,1.,sh);}else{r=(r-1.)*.062;c+=vec3(.42,.52,.80)*(.30*exp(-r*7.)+.55*exp(-r*34.));}
     float cl=smoothstep(.52,.80,fbm(vec2(x*1.5+2.,y*7.)))*smoothstep(.0,.12,y)*(1.-smoothstep(.22,.42,y));c=mix(c,vec3(.17,.24,.44)+vec3(.35,.38,.45)*exp(-length(s-mp)*4.),cl*.6);}
   else if(W==1){c=mix(vec3(.46,.66,.90),vec3(.026,.110,.40),pow(smoothstep(-.02,.62,y),.8));vec2 q=vec2(x*1.55+.6,y*2.9);float a=0.,li=0.;float n=fbm(q*1.5+vec2(4.2,1.)),n2=fbm(q*1.5+vec2(4.2,1.)+vec2(-.16,.20));float cov=smoothstep(.50,.62,n+.10*(fbm(q*6.)-.5)-.10*smoothstep(.35,.7,y));li=clamp(.50+(n-n2)*5.4+.5*(fbm(q*9.+3.)-.5),0.,1.);vec3 cc=mix(vec3(.30,.40,.58),vec3(1.75,1.62,1.42),li*li);c=mix(c,cc,cov*smoothstep(.0,.08,y));}
   else if(W==2){float g=smoothstep(-.02,.8,y);c=mix(vec3(1.15,.42,.09),vec3(.56,.11,.14),smoothstep(0.,.30,g));c=mix(c,vec3(.045,.035,.17),smoothstep(.20,.85,g));vec2 sp=vec2(L.x,L.y)/L.z;float r=length(s-sp);c+=vec3(1.5,.75,.22)*(.75*exp(-r*5.)+1.*exp(-r*22.));c=mix(c,vec3(5.,3.6,1.6),smoothstep(.052,.046,r));
     float f=fbm(vec2(x*1.1+y*1.4+8.,y*6.5-x*.8)+.5*fbm(s*3.)),k=smoothstep(.46,.74,f);vec3 cc=mix(vec3(1.5,.42,.12),vec3(.55,.11,.17),smoothstep(.1,.75,y));cc=mix(cc,cc*.42,smoothstep(.62,.85,f)*.6);c=mix(c,cc,k*.85*smoothstep(.02,.14,y));}
   else if(W==3){c=mix(vec3(1.05,.46,.36),vec3(.36,.34,.64),smoothstep(.02,.30,y));c=mix(c,vec3(.055,.125,.40),smoothstep(.20,.72,y));float f=fbm(vec2(x*1.3+3.,y*5.+x*.6)),k=smoothstep(.48,.75,f);c=mix(c,mix(vec3(1.0,.52,.46),vec3(.52,.42,.66),smoothstep(.12,.6,y)),k*.7);}
   else{c=mix(vec3(.010,.19,.32),vec3(.035,.42,.58),smoothstep(.0,.85,y));vec2 sp=vec2(.25,1.02);float r=length((s-sp)*vec2(.8,1.));c+=vec3(.55,.75,.62)*exp(-r*2.7);float an=atan(s.x-sp.x,sp.y-s.y);float ry=pow(vn(vec2(an*13.,1.)),2.)*.7+pow(vn(vec2(an*29.,5.)),3.)*.6;c+=vec3(.20,.42,.40)*ry*exp(-r*1.25);}
   return c;}
  uniform float Mi;vec3 fog(vec3 c,vec3 ro,vec3 rd,float t){{float k=W==4?.6:3.2,x=clamp(t*rd.y*k,-20.,20.),a=abs(x)<1e-3?1.:(1.-exp(-x))/x;vec3 e=ro+rd*t;float n=.45+1.1*fbm(e.xz*vec2(.55,.9)+3.);float m=1.-exp(-Mi*exp(-max(ro.y,0.)*k)*t*a*n);vec3 g=Fc*(W==0?1.7:W==2?.95:1.1)+Lc*((W==2?.012:.03)+(W==2?.10:.16)*pow(max(dot(rd,L),0.),6.));c=mix(c,g,clamp(m,0.,.92));}float f=1.-exp(-pow(t*pr.x,1.35));float s=pow(max(dot(rd,L),0.),6.);vec3 k=Fc+Lc*s*(W==2?.10:.02);if(W==4)c*=exp(-t*vec3(.16,.035,.022));return mix(c,k,f);}
  vec3 land(vec3 ro,vec3 rd,float t,vec3 hn,vec3 hp,float hid){vec3 p=ro+rd*t,tr;vec3 alb,n;float ao=1.,em=0.,sp=0.;vec4 g=gr(p.xz);float snowy=0.;
   if(hid>=0.){n=hn;bool roof=n.y>.2;vec3 rc=mix(vec3(.38,.13,.07),vec3(.24,.10,.08),h1(vec2(hid,3.)));alb=roof?rc:mix(vec3(.70,.62,.50),vec3(.55,.36,.22),step(.62,h1(vec2(hid,1.))));if(hid>19.)alb=roof||hp.y>.23?vec3(.17,.24,.24):vec3(.76,.72,.64);
     alb*=.82+.36*vn(hp.xz*60.+hid*9.);if(roof){float q=fract((hp.y+abs(hp.z)*.2)*95.);alb*=.70+.42*q;}else alb*=mix(.55,1.,smoothstep(.0,.03,abs(hp.y-.105)));if(W==3&&roof)alb=vec3(.90,.93,1.);if(!roof){vec2 q=abs(n.x)>-1.?vec2(hp.x+hp.z,hp.y):vec2(0);float k=.052;vec2 c=floor(q/vec2(k,.058)),f=fract(q/vec2(k,.058));float w=step(.28,f.x)*step(f.x,.72)*step(.28,f.y)*step(f.y,.80);if(hp.y<.115||hid>19.&&hp.y<.26){em=w*step(.30,h1(c+hid*3.1));alb=mix(alb,vec3(.10,.11,.14),w);}}ao=.55+.45*smoothstep(0.,.05,hp.y);}
   else{float e=.006;vec2 dh=vec2(0);for(int i=0;i<=Lp.w+Lp.w;i++){vec2 k=i==0?vec2(0):i==1?vec2(-1,0):i==2?vec2(1,0):i==3?vec2(0,-1):vec2(0,1);vec3 q;float y=H(p.xz+k*e,q);if(i==0){tr=q;if(tr.x<=0.)e+=.0022*t;}else dh-=k*y;}n=normalize(vec3(dh.x,2.*e,dh.y));vec2 ge=vec2(.05,0);vec3 gn=normalize(vec3(gr(p.xz-ge.xy).r-gr(p.xz+ge.xy).r,.1,gr(p.xz-ge.yx).r-gr(p.xz+ge.yx).r));
     float no=fbm(p.xz*7.),nf=fbm(vec2(p.x+p.z*.4,p.y*3.)*3.);
     if(tr.x>0.){float up=clamp(tr.x/.26,0.,1.);alb=mix(Ta,Tb,tr.y>.5?tr.z:tr.z*.30);if(W==2&&tr.y<.5)alb=mix(vec3(.022,.050,.024),vec3(.060,.080,.022),tr.z*tr.z);if(tr.y>.5&&W==2)alb=mix(alb,vec3(.62,.05,.03),step(.72,tr.z));if(W==4){float k=fract(tr.z*7.3);alb=k<.25?vec3(.78,.16,.26):k<.5?vec3(.86,.42,.10):k<.75?vec3(.55,.20,.62):vec3(.16,.46,.26);alb*=.8+.5*vn(p.xz*120.);}
       else{float lf=vn(p.xy*vec2(95.,80.)+p.z*60.)*.6+vn(p.zy*vec2(150.,130.)+p.x*70.)*.4;alb*=.30+1.35*lf;alb*=mix(.55,1.25,up);}vec3 bn=vec3(vn(p.xy*85.+p.z*50.),vn(p.xz*85.+4.),vn(p.zy*85.+p.x*50.))-.5;n=normalize(n*.75+vec3(0,.35,0)+bn*(tr.y>.5?1.3:.8));ao=mix(.14,1.,up);if(W==3){snowy=smoothstep(.36,.62,n.y+.30*(vn(p.xz*70.)-.5));alb=mix(alb,vec3(.88,.92,1.),snowy);}}
     else{float rock=smoothstep(.62,1.15,g.a+.5*(no-.5));n=normalize(n+rock*.55*(vec3(fbm(p.xy*9.+p.z*4.),.5,fbm(p.zy*9.+p.x*4.))-.5));float pa=fbm(p.xz*.85+2.),bl=t<16.?vn(vec2(p.x*85.,p.z*30.))*.6+vn(vec2(p.x*190.,p.z*60.))*.4:.5;vec3 gc=Gr*mix(vec3(.72,.86,.70),vec3(1.65,1.22,.90),smoothstep(.34,.66,pa))*(.50+.55*no+.62*bl);float str=fbm(vec2(p.x*.5+p.z*.3,p.y*7.+no*.8));alb=mix(gc,Rk*(.42+.75*nf+.55*str)*(.70+.6*no)*mix(vec3(1.),vec3(1.12,.98,.86),smoothstep(.4,.7,str)),rock);
       if(W<3&&t<30.){float w2=g.g;alb=mix(alb,Ta*.8,w2*.35*(1.-rock));}
       float sl=pr.z+.9*(no-.5)+.5*(g.b-.5);snowy=smoothstep(sl-.12,sl+.12,p.y)*smoothstep(.50,.72,gn.y+.2*(nf-.5)+.1);if(W==3)snowy=max(smoothstep(.40,.60,gn.y+.22*(nf-.5)),snowy);if(W==4)snowy=0.;alb=mix(alb,W==0?vec3(.66,.74,.92):vec3(.90,.93,.98),snowy);
       float sh=smoothstep(.075,.0,g.r);if(W!=3)alb=mix(alb,W==4?vec3(.74,.66,.46):vec3(.25,.215,.155),sh*(W==4?1.:.72));
       if(t<7.&&W<3&&rock<.4){vec2 c=floor(p.xz*46.),r=h2(c);float fl=smoothstep(.26,.10,length(fract(p.xz*46.)-.3-.4*r))*step(W==1?.80-.34*smoothstep(.45,.7,fbm(p.xz*2.1+7.)):.90,h1(c+4.))*smoothstep(.12,.2,g.r)*smoothstep(7.,3.,t);vec3 fc=r.x<.4?vec3(1.,.82,.10):r.x<.7?vec3(.95,.95,.92):vec3(.90,.16,.22);alb=mix(alb,fc,fl*(W==1?.95:.35));}
       ao=.62+.38*smoothstep(-.2,.35,n.y);ao*=mix(1.,.55,g.g*step(t,24.));}
   }
   float nl=dot(n,L),sh=nl>0.?shadow(p+n*.006+vec3(0,.004,0),.012):0.;if(W==1||W==3)sh*=mix(1.,W==3?.5:.25,smoothstep(.52,.68,fbm((p.xz+L.xz/max(L.y,.2)*(2.-p.y))*.21+vec2(5.3,1.))));vec3 c=alb*(Lc*max(nl,0.)*sh+Am*ao*(.55+.45*n.y)+Lc*.045*ao*max(dot(n,normalize(vec3(-L.x,.2,-L.z))),0.)+Gr*Lc*.05*ao*max(-n.y*.5+.5,0.));
   if(hid<0.&&tr.x>0.&&W!=4)c+=alb*vec3(1.1,1.2,.6)*Lc*(.10+.75*pow(max(dot(rd,L),0.),3.))*ao*mix(.35,1.,sh)*(tr.y>.5?1.5:.55);                    // light through leaves
   if(W==4){float ca=pow(1.-abs(vn(p.xz*5.+vn(p.xz*3.)*2.)*2.-1.),5.);c*=.75+1.5*ca*max(n.y,0.);}
   if(em>.5)c=mix(c,vec3(5.,2.3,.62)*pr.w,min(1.,pr.w*2.));
   return c;}
  vec3 trace(vec3 ro,vec3 rd,out float dep,int n,float sc){vec3 hn,hp;float id;float t=march(ro,rd,.05,42.,n,sc);float th=houses(ro,rd,t>0.?t:42.,hn,hp,id);if(id>=0.)t=th;if(t<0.){dep=.85;return sky(rd);}dep=.8*(1.-1./(1.+t*.25));vec3 c=land(ro,rd,t,hn,hp,id);
   if(W==0||W==2){vec2 v=(ro+rd*t).xz-vec2(-1.9,4.15);c+=vec3(1.,.42,.10)*(W==0?.050:.02)*exp(-dot(v,v)*5.);}                                                                             // the glow of the village on the ground
   return fog(c,ro,rd,t);}
  void main(){vec3 sum=vec3(0);float dd=0.;for(int i=0;i<AA;i++){vec2 j=AA==1?vec2(.5):fract(vec2(float(i)*.7548777+.31,float(i)*.5698403+.13));vec2 u=(gl_FragCoord.xy-off+j-.5)/fr.xy;                                                       // where in the picture, 0..1
     vec2 p=(u*2.-1.)*fr.zw;vec3 ro=vec3(0.,1.06,0.),rd=normalize(vec3(p.x,p.y+.055,1.)),r1=rd,acc=vec3(0),thr=vec3(1),ice=vec3(0);float dep=0.,tw=-1.,sn=0.;
     // first what the eye sees, then, if that is water or ice, what the water sees
     for(int b=0;b<Lp.w;b++){float d;vec3 c=trace(ro,rd,d,b==0?230:110,b==0?.34:.5);if(b==1){acc+=thr*c;break;}
       dep=d;float t=rd.y<0.&&W!=4?-ro.y/rd.y:1e9;vec3 q=ro+rd*t;bool wet=false;if(t<40.&&(d>.8||t<4.*(1./(1.-d/.8)-1.)))wet=gr(q.xz).r<0.;if(!wet){acc=c;break;}
       tw=t;float dp=-gr(q.xz).r;vec2 z=q.xz*vec2(7.,21.);float am=(.0065+.012*smoothstep(.35,.7,vn(q.xz*vec2(.5,1.1)+3.)))*(W==0?1.15:1.);vec2 k=vec2(fbm(z),fbm(z+7.))-.5;vec3 n;float f;
       if(W==3){n=normalize(vec3(k.x*.06,1.,k.y*.06));vec2 y=q.xz*2.2;float cr=smoothstep(.035,.0,abs(vn(y)-.5))+.6*smoothstep(.03,.0,abs(vn(y*2.3+4.)-.5));f=.10+.60*pow(1.-max(-rd.y,0.),4.);sn=.8*smoothstep(.42,.66,fbm(q.xz*1.4));acc=mix(vec3(.10,.24,.42),vec3(.45,.62,.80),.6*cr)*.9*(1.-f);acc=mix(acc,vec3(.52,.46,.66),sn);thr=vec3(f*(1.-sn));}
       else{n=normalize(vec3(k.x*am*1.2,1.,k.y*am*2.4));f=.342+.658*pow(1.-max(dot(-rd,n),0.),5.);acc=mix(Wa*1.8,Wa,smoothstep(0.,.35,dp))*(1.-f);thr=vec3(f);vec3 m=normalize(vec3((vn(z*3.)-.5)*.34,1.,(vn(z*3.+3.)-.5)*.34));acc+=Lc*pow(max(dot(reflect(rd,m),L),0.),W==0?90.:60.)*(W==0?1.1:W==2?.35:.25);}
       ro=q+vec3(0,.004,0);rd=reflect(rd,n);rd.y=abs(rd.y)+.002;}
     if(tw>0.){acc=fog(acc,vec3(0.,1.06,0.),r1,tw);dep=W==3?.8*(1.-1./(1.+tw*.25)):1.;}
     sum+=min(acc,vec3(5.))/float(AA);dd+=dep/float(AA);}
   vec3 c=sqrt(clamp(sum/5.,0.,1.));c+=(h1(gl_FragCoord.xy)+h1(gl_FragCoord.yx+31.)-1.)/255.;o=vec4(c,dd);}`;
  const nz = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  // L light from, Lc its colour, Am sky light, Fc distance, Gr grass, Rk rock, Wa water, Ta/Tb trees, pr: haze, share of round trees, snow line, lit windows
  const WORLDS = [
    { name: 'night', L: nz([.50, .36, 1]), Lc: [.62, .82, 1.30], Am: [.050, .095, .22], Fc: [.055, .105, .235], Gr: [.075, .125, .080], Rk: [.20, .22, .28], Wa: [.004, .014, .040], Ta: [.014, .038, .036], Tb: [.030, .070, .056], pr: [.026, .12, 2.1, 1.0], mi: .11 },
    { name: 'summer', L: nz([-.80, .47, .30]), Lc: [2.75, 2.15, 1.40], Am: [.17, .27, .48], Fc: [.24, .40, .68], Gr: [.088, .145, .016], Rk: [.25, .235, .22], Wa: [.006, .075, .105], Ta: [.014, .052, .012], Tb: [.075, .150, .018], pr: [.0175, .34, 2.5, .0], mi: .022 },
    { name: 'autumn', L: nz([.42, .155, 1]), Lc: [3.6, 1.60, .55], Am: [.17, .17, .36], Fc: [.34, .19, .24], Gr: [.20, .125, .030], Rk: [.24, .19, .20], Wa: [.03, .025, .045], Ta: [.42, .115, .012], Tb: [.74, .40, .035], pr: [.021, .66, 2.5, .9], mi: .085 },
    { name: 'winter', L: nz([-.80, .30, .16]), Lc: [2.9, 1.42, .84], Am: [.115, .20, .48], Fc: [.33, .36, .66], Gr: [.8, .84, .92], Rk: [.20, .19, .24], Wa: [.2, .4, .5], Ta: [.010, .030, .032], Tb: [.018, .046, .040], pr: [.020, .0, -1., 1.], mi: .03 },
    { name: 'sea', L: nz([.22, 1, .35]), Lc: [.75, 1.25, 1.12], Am: [.030, .17, .25], Fc: [.004, .115, .215], Gr: [.32, .34, .22], Rk: [.18, .24, .27], Wa: [0, 0, 0], Ta: [.5, .2, .2], Tb: [.2, .5, .3], pr: [.080, .55, 99, .8], mi: .02 }];
  window.Land = (gl, small) => { const GS = small ? 1024 : 2048;
    gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    const P = Live.program, ground = P(gl, QV, GROUND), fb = gl.createFramebuffer(), none = gl.createVertexArray(); let G = null;
    // the map of the ground is only needed while the pictures are painted
    function soil() { if (G) return; G = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, GS, GS); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindVertexArray(none); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no float pictures'); gl.viewport(0, 0, GS, GS); gl.useProgram(ground.p); gl.uniform1f(ground.u.Gs, GS); gl.uniform1i(ground.u.Oc, 5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    // five programs, made side by side while the page goes on
    const par = gl.getExtension('KHR_parallel_shader_compile'), progs = WORLDS.map(() => null);
    function ask(i) { const p = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, QV], [gl.FRAGMENT_SHADER, LAND(i)]]) { const q = gl.createShader(k); gl.shaderSource(q, '#version 300 es\n' + src); gl.compileShader(q); gl.attachShader(p, q); } gl.linkProgram(p); progs[i] = { p, u: null }; }
    function ready(i) { const o = progs[i]; if (!o) { ask(i); return !par && ready(i); } if (o.u) return true; if (par && !gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw new Error('valley ' + i + ': ' + gl.getAttachedShaders(o.p).map(q => gl.getShaderInfoLog(q)).join('') + gl.getProgramInfoLog(o.p));
      const u = o.u = {}; for (let k = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); k--;) { const n = gl.getActiveUniform(o.p, k).name; u[n.replace('[0]', '')] = gl.getUniformLocation(o.p, n); }
      gl.useProgram(o.p); gl.uniform1i(u.G, 0); gl.uniform1i(u.Oc, 5); gl.uniform4fv(u.Ho, HOUSES.flat()); gl.uniform4i(u.Lp, 15, 6, 56, 2); return true; }
    let tex = [], fresh = [], w = 0, h = 0, tx = 1, ty = 1;
    return { WORLDS, ready, forget() { progs.forEach(o => o && gl.deleteProgram(o.p)); progs.fill(null); if (G) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); gl.deleteTexture(G); G = null; } }, get tex() { return tex; }, get size() { return [w, h]; },
      // view: half width and half height of what the eye sees
      size_(W, H, vx, vy) { soil(); const k = Math.min(1, Math.max(0, (vx / vy - .55) / .7)); WORLDS[0].L = nz([.20 + .30 * k, .56 - .20 * k, 1]); WORLDS[2].L = nz([.16 + .26 * k, .165, 1]); w = W; h = H; tx = vx; ty = vy; fresh.forEach(t => t && gl.deleteTexture(t)); fresh = WORLDS.map(() => null); },
      // a new picture is painted beside the old one, which stays in use until the new one is whole
      make(i) { const t = fresh[i] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); },
      done(i) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fresh[i]); gl.generateMipmap(gl.TEXTURE_2D); if (tex[i]) gl.deleteTexture(tex[i]); tex[i] = fresh[i]; fresh[i] = null; },
      // one tile of one world
      tile(i, x, y, tw, th, aa) { if (!fresh[i]) this.make(i); gl.bindVertexArray(none); const o = WORLDS[i], u = progs[i].u; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fresh[i], 0); gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, tw, th); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(progs[i].p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, G); gl.uniform4f(u.fr, w, h, tx, ty); gl.uniform2f(u.off, 0, 0); gl.uniform1i(u.AA, aa); for (const k of ['L', 'Lc', 'Am', 'Fc', 'Gr', 'Rk', 'Wa', 'Ta', 'Tb']) gl.uniform3fv(u[k], o[k]); gl.uniform4fv(u.pr, o.pr); gl.uniform1f(u.Mi, o.mi); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST); } };
  };
})();
