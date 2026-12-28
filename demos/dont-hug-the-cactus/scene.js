/* scene.js - the graphics card. One light in the whole desert: the sun, and it is a balloon like the others. Rubber lets coloured light through, so shadows are red where the dog is red. */
(() => {
  'use strict';
  const { sin, cos, tan, PI, max, min, floor, hypot, abs } = Math, B = window.Balloon, HS = 15, CZ = 5;
  const LIB = `precision highp float;precision highp int;
uniform mat4 VP; uniform vec3 E, L, XV, YV, ZV; uniform vec4 Su, Q; // Su: sun radius, day 0..1, time, glow | Q: tan, aspect
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n2(p)*.55+n2(p*2.03+7.)*.28+n2(p*4.1+3.)*.17;}
const vec3 SUNC=vec3(1.,.66,.32);
float irr(vec3 p){vec3 d=L-p;float k=Su.x*Su.x/max(dot(d,d),Su.x*Su.x*1.05)*28.;return k*1.22/(1.+k*.22);}
vec3 sky(vec3 d){float y=max(d.y,0.),D=Su.y;vec3 s=normalize(L-E);float c=dot(d,s),bk=.5-.5*dot(normalize(d.xz+1e-4),normalize(s.xz+1e-4));bk*=D;
 vec3 lo=mix(vec3(1.50,.60,.235),vec3(.74,.33,.34),bk),mi=mix(vec3(.98,.44,.33),vec3(.50,.32,.46),bk),h1_=vec3(.095,.325,.420),hi=vec3(.012,.115,.235);
 vec3 a=mix(lo,mi,smoothstep(.0,.13,y));a=mix(a,h1_,smoothstep(.07,.31,y));a=mix(a,hi,smoothstep(.22,.62,y));
 vec3 n=mix(vec3(.034,.066,.125),vec3(.007,.014,.050),smoothstep(0.,.42,y));
 float g=Su.w;return mix(n,a,D)+g*(vec3(1.,.44,.13)*exp((c-1.)*7.)*.42*D*(1.-.6*smoothstep(.18,.60,y))+vec3(1.,.50,.17)*exp((c-1.)*46.)*mix(.10,.62,D));}
// the open sky, the warm ground, and the bright half of the sky behind the camera
vec3 amb(vec3 n,float D){float u=n.y*.5+.5,k=max(0.,dot(n,normalize(vec3(-.58,.46,.67)))*.62+.38);k*=k;return mix(mix(vec3(.022,.026,.045),vec3(.034,.052,.110),u)+k*vec3(.050,.082,.165),mix(vec3(.44,.20,.10),vec3(.25,.33,.44),u)*.60+k*vec3(.86,.68,.60)*.62,D);}
float terr(vec2 p){float l=length(p-vec2(0,2)),k=smoothstep(8.,46.,l),c=sin(p.x*.047+p.y*.031+.9*sin(p.y*.043+1.)+.5*sin(p.x*.021));c=1.-abs(c);return k*(1.5*sin(p.x*.085+1.1+.6*sin(p.y*.05))*cos(p.y*.062)+.9*sin(p.x*.031-p.y*.11)+.35)+smoothstep(14.,60.,l)*c*c*2.3;}
vec3 tone(vec3 x){return clamp(x,0.,40.);}
vec3 haze(vec3 c,vec3 p){float d=length(p-E);vec3 v=(p-E)/d;return mix(c,sky(normalize(vec3(v.x,.018,v.z))),(1.-exp(-d*.0050))*.80);}
`;
  // coloured, soft shadow lying on the sand: sharp at the feet, wide where the thing stands high
  const SHD = `uniform sampler2D sh,sf;
vec3 shd(vec3 w){vec2 p=w.xz,u=(p-vec2(0,${CZ}.))/${2 * HS}.+.5;vec3 s=vec3(1);float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,wd=clamp(Su.x/length(L-w),.05,.5);
 if(all(lessThan(abs(u-.5),vec2(.498)))){float h=max(textureLod(sh,u,2.).a,textureLod(sh,u,4.).a)*5.,r=clamp(h*wd*.95/${2 * HS}.,.0011,.022);vec3 a=vec3(0);float lo=clamp(log2(r*float(textureSize(sh,0).x)*.42),0.,4.);for(int i=0;i<12;i++){float q=g+float(i)*2.39996,e=sqrt((float(i)+.5)/12.)*r;a+=textureLod(sh,u+vec2(cos(q),sin(q))*e,lo).rgb;}s=a/12.;s=mix(vec3(1),s,smoothstep(.498,.44,max(abs(u.x-.5),abs(u.y-.5))));}
 vec2 uf=(p-vec2(0,-40.))/130.+.5;if(all(lessThan(abs(uf-.5),vec2(.498)))){float a=0.;for(int i=0;i<5;i++){float q=g+float(i)*2.39996;a+=textureLod(sf,uf+vec2(cos(q),sin(q))*sqrt((float(i)+.5)/5.)*.0026,1.).r;}s*=a/5.;}
 return s;}
`;
  // ---- a cactus: trunk and two arms on a formula; it can be limp, it can hug
  const CACT = `uniform float uH;
vec3 cc(float part,float u,vec4 I,float hug,out vec3 T,out float r){
 float s1=fract(I.w*7.31),s2=fract(I.w*3.77),a=max(I.z,0.),hg=mix(.03,1.,pow(min(a,1.),.7))*(1.+max(a-1.,0.)*.35),fat=.10+.90*pow(a,.75);vec3 c;
 if(part<.5){float H=3.45*(.86+.3*s1)*hg;c=vec3(.03*sin(u*3.),u*H,0);T=vec3(0,1,0);r=.41*(.90+.16*sin(u*2.7))*sqrt(max(1.-pow(max((u-.80)/.20,0.),2.2),0.));
  float b=(1.-min(a,1.));c.x+=b*u*u*.9*sin(I.w*40.);c.z+=b*u*u*.7;c+=vec3(-1,0,0)*hug*.10*u*u;}
 else{float e=part<1.5?0.:1.,al=e<.5?3.70:.44,h0=e<.5?mix(1.05,1.75,s2)-.05:mix(1.75,1.0,s2);al=mix(al,e<.5?4.05:1.32,hug);float rd=.80,up=(e<.5?1.15:.80)*(.7+.5*s1);if(I.w>.02&&fract(I.w*11.)<.22&&e>.5)up=.02;
  vec3 D=vec3(cos(al),0,sin(al)),U=normalize(mix(vec3(0,1,0),vec3(-1.,.10,e<.5?.16:-.10),hug*.92));float k=u/.46;
  if(u<.46){float th=k*1.5708;c=vec3(0,h0*hg,0)+D*sin(th)*rd+vec3(0,1,0)*(1.-cos(th))*rd*mix(1.,.45,hug)*hg;T=normalize(D*cos(th)+vec3(0,1,0)*sin(th)*mix(1.,.45,hug));T=normalize(mix(T,U,hug*smoothstep(.6,1.,k)));}
  else{float w=(u-.46)/.54;c=vec3(0,h0*hg,0)+D*rd+vec3(0,1,0)*rd*mix(1.,.45,hug)*hg+U*w*up*hg*mix(1.,1.25,hug);T=U;}
  c.xz*=mix(.4,1.,min(a,1.));r=.245*(.94+.1*sin(u*5.))*sqrt(max(1.-pow(max((u-.80)/.20,0.),2.2),0.));if(up<.1)r*=.0;}
 r*=fat;return c;}
vec3 cs(vec3 q,vec4 I,float hug,out vec3 N0){vec3 T;float r;
 if(q.x>2.5){float id=floor(q.z),ac=fract(q.z)*2.-1.,ly=step(8.5,id),an=(id+ly*.5)*(ly<.5?.69813:1.0472)+I.w*9.,op=mix(.96,.40,ly),v=q.y,a=max(I.z,0.),l=.37*a*step(.55,fract(I.w*5.3));vec3 c=cc(0.,1.,I,hug,T,r)-vec3(0,.035*a,0),dr=vec3(cos(an),0,sin(an)),tn=vec3(-sin(an),0,cos(an));
  float wd=l*.36*sin(3.14159*min(1.,pow(v,.8)*.95+.03));N0=normalize(vec3(0,1,0)-dr*.5);return c+dr*l*(.12+v*op*.92+.12*v*v*op)+vec3(0,l*(v*(1.12-op*.72)-.30*v*v*v*op+.10*ac*ac*v),0)+tn*ac*wd;}vec3 c=cc(q.x,q.y,I,hug,T,r);vec3 S=normalize(abs(T.y)>.8&&q.x<.5?vec3(1,0,0):cross(T,normalize(vec3(.31,.2,-.93))));S=normalize(S-T*dot(S,T));vec3 V=cross(T,S);N0=S*cos(q.z)+V*sin(q.z);
 float nr=q.x<.5?13.:9.,rb=pow(.5+.5*cos(q.z*nr),.62);return c+N0*r*(.895+.125*rb+(uH*.10)*(1.-rb));}
vec3 wp(vec3 p,vec4 I0,vec4 I1){float a=I1.x,c=cos(a),s=sin(a);p*=I0.w;return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+I0.xyz;}
`;
  const BAL = `in vec2 q;uniform vec3 A,M,Bb,S;uniform vec4 K,Ca,De,Gr;out vec3 wpos,nor;out vec2 uv;
vec3 P(float v,float an){float s=sin((v-.5)*3.14159*.992),u=.5+.5*s;vec3 m=2.*M-.5*(A+Bb),c=mix(mix(A,m,u),mix(m,Bb,u),u),T=normalize(mix(m-A,Bb-m,u)),N=normalize(S-T*dot(S,T)),V=cross(T,N);
 float r=K.x*pow(max(1.-pow(abs(s),K.y),0.),K.y>2.1?.44:.5),e=1.-abs(s);r*=1.+.10*exp(-e*22.)*sin(an*8.+K.w)*step(2.1,K.y);if(K.y<2.1)r*=1.-.16*smoothstep(-.2,-1.,s);
 if(K.z>0.)r*=1.-K.z*(.42*n2(vec2(an*1.9+K.w,v*5.))+.24*sin(an*3.+v*7.)+.22*sin(an*7.-v*3.));
 vec3 p=c+(N*cos(an)+V*sin(an))*r;
 if(Gr.w<1.)p.y=Gr.y+(p.y-Gr.y)*Gr.w;
 if(De.w>0.){vec3 o=p-De.xyz;float d=length(o);p+=normalize(c-p)*De.w*(exp(-d*d*42.)-.16*exp(-pow(d-.36,2.)*40.));}
 if(Ca.z>0.&&p.y<Ca.w){vec2 o=p.xz-Ca.xy;float d=length(o),k=.10,x=clamp(.5+.5*(d-Ca.z)/k,0.,1.),nd=mix(Ca.z,d,x)+k*x*(1.-x);p.xz=Ca.xy+o/max(d,1e-3)*nd;}
 return p;}
void main(){float an=q.y*6.28319,v=clamp(q.x,.012,.988);vec3 p=P(q.x,an),a=P(v+.008,an)-P(v-.008,an),b=P(v,an+.03)-P(v,an-.03);nor=normalize(cross(b,a));wpos=p;uv=q;`;
  window.Scene = async (canvas, opt) => {
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null; const small = !!opt.small, film = Film(gl, { small, samples: small ? 2 : 4, shafts: 1, dof: !small, sharp: .2, ao: small ? false : undefined }); if (!film) return null; const wait_ = [], PR = (v, f) => { const p = gl.createProgram(), S = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); const o = { p, u: {}, S }; wait_.push(o); return o; };
    const FS = LIB + 'out vec4 o;';
    // ---- painted once at the start: clouds, the far mesas, the sand
    const BK = LIB + `in vec2 s;out vec4 o;uniform int nO,nS;uniform sampler2D HM;
float f_(vec2 p){float a=.5,r=0.,w=0.;for(int i=0;i<nO;i++){r+=a*n2(p);w+=a;p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.52;}return r/w;}
`, VB = 'in vec2 q;out vec2 s;void main(){s=q;gl_Position=vec4(q,0,1);}';
    const pB1 = PR(LIB + VB, BK + `void main(){float az=s.x*3.14159265,v=s.y*.5+.5,y=v*v,c=sqrt(max(0.,1.-y*y));vec3 d=vec3(sin(az)*c,y,-cos(az)*c);vec2 p=d.xz/(y+.085),q=vec2(p.x*.36+p.y*.13,p.y*.92);q+=.55*vec2(f_(q*.8+3.),f_(q*.8+19.))-.27;
 float a=f_(q*1.25+2.),b=f_(q*1.25+2.+vec2(.02,-.17)),cv=smoothstep(.47,.70,a+.10*(n2(p*.22+5.)-.5)),fine=f_(q*5.+7.);cv*=.72+.5*fine;cv=clamp(cv,0.,1.)*smoothstep(.012,.07,y);
 vec3 m=normalize(vec3(-.55,.50,.42));float e=dot(d,m),mw=exp(-e*e*11.)*(.35+1.1*f_(d.xy*5.+d.z*3.))*smoothstep(.28,.62,f_(d.zx*3.4+d.y*4.));o=vec4(cv,clamp(.42+(a-b)*4.2+(fine-.5)*.35,0.,1.),smoothstep(.56,.86,a),clamp(mw,0.,1.));}`);
    const pB2 = PR(LIB + VB, BK + `float bt(vec2 p,vec2 c,float r){return 1.-.5*length(p-c)/r;}void main(){vec2 p=vec2(s.x*640.,mix(-60.,-960.,s.y*.5+.5));float n=f_(p*.0062+vec2(3.1,8.4))*.90;n=max(n,bt(p,vec2(-118.,-330.),38.));n=max(n,bt(p,vec2(96.,-390.),30.));n=max(n,bt(p,vec2(150.,-400.),20.));n=max(n,bt(p,vec2(-265.,-430.),52.));n=max(n,bt(p,vec2(245.,-360.),54.));
 float g=1.-abs(2.*f_(p*.050)-1.),g2=1.-abs(2.*f_(p*.17+4.)-1.);n+=(g-.80)*.13+(g2-.8)*.035;float H=mix(30.,56.,n2(p*.0045+9.)),t=smoothstep(.40,.595,n);float h=t*t*13.+smoothstep(.590,.612,n)*H*.60+smoothstep(.640,.655,n)*H*.36+(f_(p*.06+2.)-.5)*3.*t;o=vec4(h*smoothstep(-130.,-230.,p.y),0,0,1);}`);
    const pB3 = PR(LIB + VB, BK + `float ht(vec2 p){return textureLod(HM,vec2(p.x/1280.+.5,(-60.-p.y)/900.),0.).r;}
vec4 one(vec2 q){float a=q.x*1.02,el=mix(-.012,.165,q.y*.5+.5);vec2 d=vec2(sin(a),-cos(a));float t=130.,pt=t;bool hit=false;float k=pow(940./130.,1./float(nS));for(int i=0;i<nS;i++){if(1.3+el*t<ht(d*t)){hit=true;break;}pt=t;t*=k;}if(!hit)return vec4(.5,.35,1.,0.);
 for(int i=0;i<6;i++){float m=.5*(t+pt);if(1.3+el*m<ht(d*m))t=m;else pt=m;}vec2 p=d*t;float y=1.3+el*t,e=1.1;vec3 n=normalize(vec3(ht(p-vec2(e,0))-ht(p+vec2(e,0)),2.*e,ht(p-vec2(0,e))-ht(p+vec2(0,e)))),l=normalize(vec3(-.80,.40,.46));
 float s=1.;for(int i=1;i<14;i++){vec3 c=vec3(p.x,y+.8,p.y)+l*float(i*i)*.55;s=min(s,1.-smoothstep(0.,2.5,ht(c.xz)-c.y));}float st=.5*n2(vec2(y*.55+.4*n2(p*.03),1.))+.32*n2(vec2(y*1.7,5.+p.x*.004))+.18*f_(vec2(p.x*.4+p.y*.3,y*.35));
 return vec4(st,clamp(max(dot(n,l),0.)*s*.92+.08+.10*n.y,0.,1.),clamp((t-130.)/810.,0.,1.),1.);}
void main(){vec4 a=vec4(0);vec2 e=fwidth(s)*.25;for(int i=0;i<4;i++){vec2 k=vec2(i&1,i>>1)*2.-1.;vec4 c=one(s+e*k*vec2(1.,.6)+e*vec2(.4,-.4)*k.yx);a+=vec4(c.rgb*c.a,c.a);}o=a.a>0.?vec4(a.rgb/a.a,a.a*.25):vec4(.5,.35,1.,0.);}`);
    const pB4 = PR(LIB + VB, BK + `float hp(vec2 i,float m){return h1(mod(i,m)+m*.37);}float pn(vec2 p,float m){p*=m;vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hp(i,m),hp(i+vec2(1,0),m),f.x),mix(hp(i+vec2(0,1),m),hp(i+vec2(1,1),m),f.x),f.y);}
float rp(float x){x=fract(x);float a=smoothstep(0.,1.,x/.60),b=1.-smoothstep(0.,1.,(x-.60)/.40);return x<.60?a:b;}
float H(vec2 p){float w=pn(p,3.)*1.0+pn(p,6.)*.55+pn(p+.31,13.)*.20,m=smoothstep(.18,.62,pn(p+.17,4.));float a=rp(19.*p.y+2.*p.x+w*2.6),b=rp(41.*p.y-5.*p.x+w*2.6+pn(p,17.)*.5);return a*mix(.35,1.,m)*.0066+b*.0011+pn(p,5.)*.010+(pn(p,90.)*.0009+pn(p,210.)*.0007);}
void main(){vec2 p=s*.5+.5;float e=1./1024.,a=H(p);vec2 g=vec2(H(p+vec2(e,0))-H(p-vec2(e,0)),H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e);o=vec4(clamp(.5-g*.62,0.,1.),clamp(a*46.,0.,1.),h1(floor(p*1024.)));}`);
    const SKT = `uniform sampler2D CL,ME;const float PI_=3.14159265;
vec4 cld(vec3 d,float lod){float az=atan(d.x,-d.z);return textureLod(CL,vec2(az/6.2831853+.5+Su.z*.00022,sqrt(max(d.y,0.))),lod);}
vec3 clouds(vec3 c,vec3 d,vec4 k){float D=Su.y;vec3 sd=normalize(L-E);float g=exp((dot(d,sd)-1.)*3.2);vec3 li=mix(vec3(1.05,.46,.36),vec3(2.5,1.05,.42),g),da=mix(vec3(.36,.24,.34),vec3(.86,.34,.24),g);vec3 a=mix(da,li,k.g)*(1.-.35*k.b);return mix(c,mix(vec3(.020,.030,.062)*(.6+.8*k.g),a,D),k.r*mix(.55,.88,D)*(1.-.35*smoothstep(.35,.8,d.y)));}
`;
    const pSky = PR(LIB + 'in vec2 q;out vec2 s;void main(){s=q;gl_Position=vec4(q,1.,1);}', FS + SKT + `in vec2 s;void main(){vec3 d=normalize(-ZV+XV*s.x*Q.x*Q.y+YV*s.y*Q.x);vec3 c=sky(d);float D=Su.y,az=atan(d.x,-d.z);float lod=0.;vec4 k=cld(d,lod);
 if(D<.98&&d.y>0.){float nt=(1.-D)*(1.-D);c+=vec3(.105,.110,.185)*k.a*nt*.85*smoothstep(.02,.25,d.y);for(int i=0;i<2;i++){float sc=i==0?66.:150.;vec2 g=vec2(az*cos(d.y),d.y)*sc,ig=floor(g);float h=h1(ig+float(i)*31.);float th=i==0?.915:.80;if(h>th){vec2 o2=vec2(h1(ig+3.),h1(ig+9.))*.7+.15;float r=length(fract(g)-o2),m=pow((h-th)/(1.-th),i==0?3.:5.),R=max((i==0?.045:.07),sc*Q.w*1.5);vec3 tc=mix(vec3(1.,.80,.62),vec3(.70,.84,1.25),h1(ig+17.));c+=tc*nt*smoothstep(R,0.,r)*(.12+2.6*m)*(i==0?1.:.35+k.a)*smoothstep(.015,.16,d.y)*(1.-k.r*.8);}}}
 if(d.y>0.)c=clouds(c,d,k);
 float el=d.y/length(d.xz);vec2 mu=vec2(az/2.04+.5,(el+.012)/.177);if(mu.y<1.&&mu.y>-.3){vec4 m=texture(ME,vec2(mu.x,max(mu.y,.004)));vec3 al=mix(vec3(.40,.105,.055),vec3(.86,.40,.21),smoothstep(.22,.68,m.r));vec3 li=mix(vec3(.030,.044,.088)*(.5+1.1*m.g),vec3(2.7,1.30,.66)*m.g*m.g*1.25+vec3(.17,.13,.22),D);vec3 hz=sky(normalize(vec3(d.x,.03,d.z)));float hk=mix(.12,.74,sqrt(m.b))+.22*exp(-max(el,0.)*60.);c=mix(c,mix(al*li,hz,min(hk,.95)),m.a);}
 o=vec4(tone(c),1);}`);
    const pGr = PR(LIB + `in vec2 q;out vec3 w;void main(){float t=q.y,z=mix(15.,-175.,pow(t,2.0)),x=q.x*(9.+(15.-z)*1.02);vec3 p=vec3(x,0,z);p.y=terr(p.xz);w=p;gl_Position=VP*vec4(p,1);}`,
      FS + SHD + `in vec3 w;uniform vec4 Ao[8];uniform sampler2D SA;
void main(){vec3 v=w-E;float d=length(v);v/=d;float e=.30;vec3 n=normalize(vec3(terr(w.xz-vec2(e,0))-terr(w.xz+vec2(e,0)),2.*e,terr(w.xz-vec2(0,e))-terr(w.xz+vec2(0,e))));
 vec2 p=w.xz;float fw=length(fwidth(p));vec4 a=texture(SA,p/5.6),b=texture(SA,vec2(p.x*.93-p.y*.36,p.x*.36+p.y*.93)/17.3+.37);float am=.35+.65*smoothstep(.30,.62,fb(p*.21+4.));
 vec2 g=(a.xy-.5)*1.45*am+(b.xy-.5)*.95;n=normalize(n+vec3(g.x,0.,g.y)*1.10);float cav=mix(.62,1.12,a.z*.65+b.z*.35);
 vec3 l=L-w;float dl=length(l);l/=dl;float so=min(Su.x/dl,.9),nl=clamp((dot(n,l)+so*.30)/(1.+so*.30),0.,1.);vec3 s=shd(w);
 float big=fb(p*.13+2.);vec3 al=mix(vec3(.60,.235,.105),vec3(.88,.455,.235),clamp(big*.75+b.z*.35,0.,1.));al*=mix(1.,.72+.56*a.w,smoothstep(.05,.008,fw));al*=mix(1.,.80,smoothstep(.62,.78,fb(p*vec2(1.1,2.3)+9.))*smoothstep(30.,8.,d));float E0=irr(w);
 float ao=1.;for(int i=0;i<8;i++){vec3 q=w-Ao[i].xyz;ao*=1.-Ao[i].w*exp(-dot(q.xz,q.xz)*7.)*exp(-max(Ao[i].y,0.)*5.);}
 vec3 c=al*(SUNC*E0*nl*nl*mix(3.4,9.5,Su.y)*s+amb(n,Su.y)*ao*cav*.72);
 vec3 hv=normalize(l-v);float nh=max(dot(n,hv),0.);c+=SUNC*E0*s*(pow(nh,18.)*.16+pow(1.-max(dot(n,-v),0.),4.)*max(dot(l,v),0.)*.42)*cav;
 float gk=h1(floor(p*64.));if(gk>.982&&fw<.04){float q=fract(gk*913.+dot(v,vec3(9.,7.,5.))*1.4);c+=SUNC*E0*s*pow(q,18.)*7.*smoothstep(.04,.01,fw);}
 float dr=smoothstep(.56,.80,fb(vec2(p.x*.16-Su.z*.55,p.y*.75+.3*sin(p.x*.2))));c=mix(c,(SUNC*E0*1.25*s+amb(vec3(0,1,0),Su.y))*vec3(.9,.62,.42),dr*.13*smoothstep(5.,18.,d));
 o=vec4(tone(haze(c,w)),1);}`);
    const LAT = SKT + `in vec3 wpos,nor;in vec2 uv;uniform vec3 tint;uniform vec4 md;uniform sampler2D sh; // md: pass(0 multiply,1 add), inside?, sun?, thin
vec3 env(vec3 p,vec3 d,float bl){vec3 c;if(d.y>0.||p.y<.01){vec3 e=normalize(vec3(d.x,max(d.y,.012),d.z));c=clouds(sky(e),e,cld(e,2.+bl));
  // a tall bright window of evening sky behind the camera, crossed by two bars, as every balloon shows one
  vec3 k=normalize(vec3(-.50,.62,.60)),r=normalize(cross(vec3(0,1,0),k)),t=cross(k,r);vec2 q=vec2(dot(d,r),dot(d,t))/max(dot(d,k),.05);float f=.018+bl*.02,b=smoothstep(.34+f,.34-f,abs(q.x))*smoothstep(.50+f,.50-f,abs(q.y))*step(.05,dot(d,k));b*=mix(.62,1.,smoothstep(-.5,.5,q.y))*(1.-.75*smoothstep(.020+f,.0,abs(q.x))*step(bl,.5));c+=b*mix(vec3(.10,.16,.34),vec3(9.5,8.6,8.0),Su.y);
  c=mix(c,vec3(.42,.17,.11)*(amb(vec3(0,.3,1),Su.y)+SUNC*.25*Su.y),smoothstep(.085,.05,d.y+.03*n2(d.xz*7.))*.75);}
 else{float t=-p.y/min(d.y,-1e-3);vec2 g=p.xz+d.xz*t;vec2 u=(g-vec2(0,${CZ}.))/${2 * HS}.+.5;vec3 s=all(lessThan(abs(u-.5),vec2(.49)))?textureLod(sh,u,2.5).rgb:vec3(1);c=vec3(.80,.40,.20)*(SUNC*irr(vec3(g.x,0,g.y))*1.05*s+amb(vec3(0,1,0),Su.y)*mix(.35,1.,smoothstep(0.,1.2,t)));c=mix(c,sky(vec3(d.x,.02,d.z)),smoothstep(6.,60.,t));}
 return c;}
vec3 disc(vec3 p,vec3 d,float r){vec3 l=L-p;float k=length(l),a=acos(clamp(dot(l/k,d),-1.,1.)),w=asin(min(Su.x/k,.95));return vec3(1.,.50,.12)*smoothstep(w+r,w-r*.5,a)*8.*min(1.,Su.w*1.2);}`;
    const pBal = PR(LIB + BAL + 'gl_Position=VP*vec4(p,1);}', FS + LAT + `void main(){vec3 v=normalize(E-wpos),n=normalize(nor);
 if(md.z>.5){if(dot(n,v)<0.)n=-n;float nv=max(dot(n,v),0.),D=Su.w;vec3 r=reflect(-v,n);
  // light comes through the rubber: pale gold where it is seen straight on, deep red-orange where one looks through more of it
  float m=fb(uv*vec2(5.,9.))*.6+n2(uv*vec2(31.,47.))*.4,th=1./max(nv,.10);vec3 em=vec3(2.9,1.02,.055)*exp(-vec3(.10,.36,.70)*(th-1.))*mix(.70,1.12,pow(nv,.8));em*=.90+.20*m;em*=mix(vec3(1),vec3(.62,.30,.16),exp(-uv.x*13.)*.90);em*=mix(vec3(1),vec3(.95,.82,.62),exp(-(1.-uv.x)*18.)*.6);em*=.985+.03*cos(uv.y*6.28*14.+.6*sin(uv.x*20.))*exp(-uv.x*7.);
  vec3 sf=vec3(.80,.26,.05)*(SUNC*.12+amb(n,Su.y));float F=.055+.75*pow(1.-nv,4.5);vec3 c=mix(sf,em,D)+env(wpos,r,1.)*F*mix(1.,2.1,D);
  o=vec4(tone(c),1);return;}
 bool in_=md.y>.5;if(in_)n=-n;float nv=abs(dot(n,v)),e=min(uv.x,1.-uv.x),th=md.w*(1.+1.9*exp(-e*15.));vec3 T=pow(tint,vec3(th*(.58+.50/max(nv,.14))))*.90;
 if(md.x<.5){o=vec4(T,1);return;}
 vec3 no=in_?-n:n,l=normalize(L-wpos);float E0=irr(wpos),so=.25,nl=clamp((dot(no,l)+so)/(1.+so),0.,1.),back=clamp((dot(-no,l)+so)/(1.+so),0.,1.);vec3 ts=pow(tint,vec3(.62));
 vec2 gu=(wpos.xz-vec2(0,${CZ}.))/${2 * HS}.+.5;vec3 bn=vec3(.84,.44,.22)*(SUNC*E0*.8*textureLod(sh,gu,3.).rgb+amb(vec3(0,1,0),Su.y)*.7)*(.5-.5*no.y)*exp(-wpos.y*.45);
 // the sun behind him fills the rubber with light, most of all near the edge that is turned to it
 float fw=pow(max(dot(-v,l),0.),3.);float fm=max(0.,dot(no,normalize(vec3(-.50,.62,.60))));vec3 dt=pow(tint,vec3(1.35)),ir=dt*(SUNC*E0*(nl*1.7+back*.22+fw*2.2*pow(1.-nv,3.)*max(no.y+.35,0.))+amb(no,Su.y)*(.22+1.25*fm*fm)+bn*.9);float mt=.94+.12*n2(uv*vec2(40.,60.));vec3 c=ir*(in_?.08:.60*(1.-.45*(1.-nv)))*mt;
 vec3 r=reflect(-v,n);float F=.062+.85*pow(1.-nv,4.2);c+=(env(wpos+n*.02,r,in_?2.:0.)+disc(wpos,r,.05))*F*(in_?.22:1.)*(in_?ts:vec3(1));
 o=vec4(tone(c),1);}`);
    const shadow = `vec4 S4(vec3 p,vec2 c,vec2 s){float w=L.y-p.y;return vec4((L.xz*w+(p.xz-L.xz)*L.y-c*w)/s,0.,w);}`;
    const pBSh = PR(LIB + BAL.replace('void main', shadow + '\nvoid main') + `gl_Position=S4(max(p,vec3(-1e3,.0,-1e3)),vec2(0,${CZ}.),vec2(${HS}.));}`, FS + `in vec3 wpos,nor;in vec2 uv;uniform vec3 tint;uniform vec4 md;void main(){float nl=abs(dot(normalize(nor),normalize(L-wpos))),e=min(uv.x,1.-uv.x);o=vec4(pow(tint,vec3(md.w*(.30+.10/max(nl,.12))*(1.+1.4*exp(-e*16.)))),clamp(wpos.y*.2,0.,1.));}`);
    const cin = `in vec3 q;in vec4 I0,I1;uniform float hug;`;
    const pCa = PR(LIB + CACT + cin + `out vec3 w,n,q3;out float rr,seed,air;void main(){vec4 I=vec4(0,0,I1.y,I1.z);vec3 N,N1;float hu=hug*I1.w;vec3 p=cs(q,I,hu,N),a=cs(q+vec3(0,.006,0),I,hu,N1)-cs(q-vec3(0,.006,0),I,hu,N1),b=cs(q+vec3(0,0,.02),I,hu,N1)-cs(q-vec3(0,0,.02),I,hu,N1);n=cross(b,a);n=length(n)<1e-9?N:normalize(n);w=wp(p,I0,I1);n=wp(n,vec4(0,0,0,1),I1);if(dot(n,wp(N,vec4(0,0,0,1),I1))<0.)n=-n;q3=q;rr=q.x<.5?13.:9.;seed=I1.z;air=I1.y;gl_Position=VP*vec4(w,1);}`,
      FS + `in vec3 w,n,q3;in float rr,seed,air;uniform float uH;void main(){vec3 N=normalize(n),v=normalize(E-w),l=normalize(L-w);float d=length(w-E),E0=irr(w),bk=pow(max(dot(-v,l),0.),2.5);
 if(q3.x>2.5){if(dot(N,v)<0.)N=-N;float a=fract(q3.z)*2.-1.,ly=step(8.5,floor(q3.z));vec3 al=mix(vec3(1.,.62,.10),mix(vec3(.95,.045,.20),vec3(1.,.16,.34),q3.y),smoothstep(.02,.34,q3.y));al*=.86+.14*cos(a*16.)*(1.-q3.y);
  float nl=dot(N,l);vec3 c=al*(SUNC*E0*(max(nl,0.)*1.6+max(-nl,0.)*1.9*al+.25)+amb(N,Su.y)*1.25)*mix(.45,1.,smoothstep(0.,.35,q3.y));c+=sky(reflect(-v,N))*.06*pow(1.-max(dot(N,v),0.),3.);o=vec4(tone(haze(c,w)),1);return;}
 float ph=q3.z*rr,c=cos(ph),rb=.5+.5*c;vec2 g=vec2(ph/6.28319,q3.y*(q3.x<.5?30.:22.));
 float ns=fb(vec2(q3.z*6.,q3.y*24.)+seed*9.),fi=n2(vec2(q3.z*42.,q3.y*190.));N=normalize(N+(vec3(fi,n2(vec2(q3.z*42.+9.,q3.y*190.)),.5)-.5)*.16*smoothstep(26.,6.,d));
 vec3 al=mix(vec3(.010,.070,.040),vec3(.105,.330,.120),pow(rb,.8));al=mix(al,vec3(.20,.36,.13),smoothstep(.80,1.,rb)*.5);al*=.62+.70*ns;al=mix(al,vec3(.27,.20,.10),smoothstep(.62,.80,fb(vec2(q3.z*2.6,q3.y*9.)+seed*31.))*.45);
 al=mix(al,vec3(.25,.165,.085)*(.6+.7*fi),smoothstep(.17,.02,q3.y+.05*ns)*step(q3.x,.5)*.92);
 vec2 f=vec2(fract(g.x+.5)-.5,fract(g.y+.5*mod(floor(g.x+.5),2.))-.5);float r0=length(f*vec2(1.,.62)),ar=smoothstep(.155,.07,r0)*smoothstep(34.,9.,d);al*=1.-.45*smoothstep(.26,.12,r0)*smoothstep(30.,9.,d);al=mix(al,vec3(.80,.66,.44)*(.7+.5*fi),ar*.9);
 float cv=mix(.30,1.,smoothstep(0.,.75,rb)),nl=clamp((dot(N,l)+.20)/1.20,0.,1.),nv=max(dot(N,v),0.);cv*=mix(.45,1.,smoothstep(0.,.10,q3.y+step(.5,q3.x)));
 vec3 col=al*(SUNC*E0*nl*3.9+amb(N,Su.y)*1.12*cv);
 // light creeps through the flesh at the edges, and the wool of the ribs catches it
 float fz=pow(1.-nv,2.4);col+=vec3(.30,.62,.10)*SUNC*E0*fz*(.10+.75*bk)*cv;col+=SUNC*vec3(1.,.86,.6)*E0*bk*pow(1.-nv,4.5)*2.6*smoothstep(.3,1.,rb);
 float st=clamp(uH,0.,1.);vec3 r=reflect(-v,N);float ws=.030+.42*pow(1.-nv,5.);vec3 rs=sky(vec3(r.x,max(r.y,.02),r.z)),kd=normalize(vec3(-.50,.62,.60));float wn=smoothstep(.80,.97,dot(r,kd));rs+=wn*mix(vec3(.1,.16,.3),vec3(5.,4.6,4.3),Su.y)*(.55+1.4*st);col+=rs*ws*(.55+1.3*st)*mix(cv,1.,st);col+=vec3(.30,.62,.12)*SUNC*E0*st*(.20+.75*bk)*(.4+.6*nv);
 float lim=smoothstep(1.,.45,air);col=mix(col,al*1.4*(SUNC*E0*(nl*2.4+.25)+amb(N,Su.y))+pow(1.-nv,3.)*sky(vec3(r.x,abs(r.y)+.02,r.z))*.6,lim);
 o=vec4(tone(haze(col,w)),1);}`);
    const pCSh = PR(LIB + CACT + cin + shadow + `uniform vec4 Rg;out float hy;void main(){vec4 I=vec4(0,0,I1.y,I1.z);vec3 N;vec3 w=wp(cs(q,I,hug*I1.w,N),I0,I1);w.y=max(w.y-I0.y,0.);hy=w.y;gl_Position=S4(w,Rg.xy,Rg.zw);}`, FS + `in float hy;void main(){o=vec4(.03,.03,.03,clamp(hy*.2,0.,1.));}`);
    const pSp = PR(LIB + CACT + `in vec2 k;in vec3 q;in vec4 j;uniform vec4 I0,I1,Q2;uniform float hug;out float a;out vec3 w;void main(){vec4 I=vec4(0,0,I1.y,I1.z);vec3 N,p=cs(q,I,hug,N);vec3 d=normalize(N+(j.xyz-.5)*1.7);p=wp(p,I0,I1);d=wp(d,vec4(0,0,0,1),I1);float ln=(.07+.11*j.w)*smoothstep(.5,1.,I1.y);vec3 b=p+d*ln*k.y;w=b;vec4 c0=VP*vec4(p,1),c1=VP*vec4(p+d*ln,1),c=VP*vec4(b,1);vec2 t=(c1.xy/c1.w-c0.xy/c0.w)*vec2(Q.y,1.);t=length(t)>1e-6?normalize(t):vec2(1,0);float wd=.0040*(1.-k.y*.80)/Q.x,px=Q2.x*c.w,ww=max(wd,px);a=clamp(wd/ww,.22,1.);c.xy+=vec2(-t.y,t.x)*vec2(1./Q.y,1.)*ww*k.x;gl_Position=ln<.01?vec4(2,2,2,1):c;}`,
      FS + `in float a;in vec3 w;void main(){vec3 v=normalize(E-w),l=normalize(L-w);float b=pow(max(dot(-v,l),0.),2.);vec3 c=vec3(.92,.74,.46)*(SUNC*irr(w)*(.28+2.3*b)+amb(normalize(vec3(0,.5,1)),Su.y)*1.1);o=vec4(tone(c),a);}`);
    // torn rubber: every scrap flies on a formula, so time can be set to any moment
    const SHR = `in vec2 q;in vec4 a0,a1,a2,a3;uniform float now;out vec3 w,n;out vec2 uv;out vec4 col;mat3 rot(vec3 a,float t){float c=cos(t),s=sin(t),k=1.-c;return mat3(c+a.x*a.x*k,a.y*a.x*k+a.z*s,a.z*a.x*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.z*a.y*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k);}
void main(){float t=now-a0.w,s=a1.w,sd=a3.w;if(t<0.||t>a2.w){gl_Position=vec4(2,2,2,1);return;}float K=2.3+sd,ex=(1.-exp(-K*t))/K;vec3 p=a0.xyz+a2.xyz*ex;p.y-=(1.7+1.2*sd)*(t-ex);float fl=smoothstep(.45,.04,p.y);p.y=max(p.y,.02+.02*sd);
 float sz=s*mix(1.75,1.,1.-exp(-t*26.))*smoothstep(a2.w,a2.w-.7,t);vec3 z=normalize(a1.xyz),x=normalize(cross(abs(z.y)<.9?vec3(0,1,0):vec3(1,0,0),z)),y=cross(z,x);vec3 ax=normalize(vec3(sin(sd*37.),cos(sd*71.),sin(sd*113.)+.2));float g=(6.+11.*sd)*(1.-exp(-t*1.1));mat3 R=rot(ax,g)*mat3(x,y,z),R2=mat3(vec3(cos(sd*40.),0,sin(sd*40.)),vec3(-sin(sd*40.),0,cos(sd*40.)),vec3(0,1,0));
 float cu=mix(.35,2.1,1.-exp(-t*7.))*(sd>.5?1.:-1.)*(1.-.6*fl);vec2 e=q*vec2(1.,.62+.5*sd);float th=e.x*cu;vec3 lp=vec3(sin(th)/cu,e.y,(cos(th)-1.)/cu),ln=vec3(sin(th),0,cos(th));lp.z+=.12*sin(e.y*4.+t*9.*(1.-fl)+sd*9.);
 vec3 P0=mix(R*lp,R2*lp,fl),N0=normalize(mix(R*ln,R2*ln,fl));w=p+P0*sz;w.y=max(w.y,.012);n=N0;uv=q;col=vec4(a3.xyz,sd);`;
    const pSh = PR(LIB + SHR + 'gl_Position=VP*vec4(w,1);}', FS + `in vec3 w,n;in vec2 uv;in vec4 col;void main(){float r=length(uv*vec2(1.,1.05)),an=atan(uv.y,uv.x),ed=.74+.17*sin(an*2.+col.w*30.)+.09*sin(an*5.+col.w*70.)+.035*sin(an*11.+col.w*20.);if(r>ed)discard;vec3 v=normalize(E-w),N=normalize(n);bool bk=dot(N,v)<0.;if(bk)N=-N;float E0=irr(w),nv=max(dot(N,v),0.);vec3 l=normalize(L-w),al=bk?mix(col.rgb,vec3(1.),.10)*1.5:col.rgb*(col.g>col.r?.75+.35*cos(uv.x*22.):1.);
 vec3 c=al*(SUNC*E0*(max(dot(N,l),0.)*3.2+max(dot(-N,l),0.)*3.0*al+.2)+amb(N,Su.y)*1.2);vec3 rf=reflect(-v,N);c+=(sky(vec3(rf.x,abs(rf.y)+.02,rf.z))+SUNC*E0*22.*pow(max(dot(rf,l),0.),70.)+smoothstep(.86,.97,dot(rf,normalize(vec3(-.50,.62,.60))))*mix(vec3(.1,.16,.3),vec3(8.,7.4,7.),Su.y))*(.055+.75*pow(1.-nv,4.));o=vec4(tone(haze(c,w)),1);}`);
    const pSS = PR(LIB + SHR.replace('void main', shadow + '\nvoid main') + `gl_Position=S4(w,vec2(0,${CZ}.),vec2(${HS}.));}`, FS + `in vec3 w,n;in vec2 uv;in vec4 col;void main(){if(length(uv)>.75)discard;o=vec4(col.rgb*.45+.05,clamp(w.y*.2,0.,1.));}`);
    const pDu = PR(LIB + `in vec2 q;in vec4 a0,a1;out vec2 u;out vec4 c;out vec3 w;void main(){u=q;c=a1;w=a0.xyz+(XV*q.x+YV*q.y)*a0.w;gl_Position=VP*vec4(w,1);}`, FS + `in vec2 u;in vec4 c;in vec3 w;void main(){float r=dot(u,u);if(r>1.)discard;vec3 k=c.rgb*(SUNC*min(irr(w),1.1)*1.5+amb(vec3(0,1,0),Su.y));o=vec4(tone(k),c.a*pow(1.-r,1.6));}`);
    // stones and dry grass: they give the sand its size
    const RK = `in vec3 q,m;in vec4 a0,a1;out vec3 w,n,ob;out float sd;void at(){float c=cos(a1.x),s=sin(a1.x);vec3 k=vec3(a1.y,a1.z,1.)*a0.w,p=q*k,t=normalize(m/k);w=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+a0.xyz;n=vec3(t.x*c+t.z*s,t.y,-t.x*s+t.z*c);ob=q*3.+a1.w*9.;sd=a1.w;}
`;
    const pRk = PR(LIB + RK + 'void main(){at();gl_Position=VP*vec4(w,1);}', FS + SHD + `in vec3 w,n,ob;in float sd;void main(){vec3 N=normalize(n),v=normalize(E-w),l=normalize(L-w);float a=fb(ob.xy*2.3+ob.z),b=n2(ob.xz*9.+ob.y*7.),c0=n2(ob.yz*17.+ob.x*5.);N=normalize(N+(vec3(a,b,c0)-.5)*.75);vec3 al=mix(vec3(.23,.085,.045),vec3(.62,.32,.18),clamp(a*.75+sd*.45,0.,1.))*(.70+.5*b);al=mix(al,vec3(.78,.42,.23),smoothstep(.55,.95,n.y)*.45);
 float E0=irr(w),nl=clamp((dot(N,l)+.12)/1.12,0.,1.),nv=max(dot(N,v),0.);vec3 c=al*(SUNC*E0*nl*3.5*mix(vec3(1),shd(w),.0+.9*step(w.y,1.2))+amb(N,Su.y)*(.55+.55*smoothstep(-.4,.5,N.y)));c+=SUNC*E0*pow(1.-nv,4.)*pow(max(dot(-v,l),0.),2.)*.7;o=vec4(tone(haze(c,w)),1);}`);
    const pRS = PR(LIB + RK + shadow + `void main(){at();gl_Position=S4(w,vec2(0,${CZ}.),vec2(${HS}.));}`, FS + `in vec3 w,n,ob;in float sd;void main(){o=vec4(.03,.03,.03,clamp(w.y*.2,0.,1.));}`);
    const pGs = PR(LIB + `in vec2 k;in vec4 a0,a1;out vec3 w;out vec2 u;out float sd;void main(){float t=k.y,h=a0.w,s=a1.w;vec3 d=vec3(cos(a1.x),0,sin(a1.x));float wi=sin(Su.z*1.7+a0.x*.8+a0.z*.5+s*3.)*.5+sin(Su.z*3.9+s*19.)*.2;w=a0.xyz+vec3(0,1,0)*h*t*(1.-.32*a1.y*t*t)+d*h*a1.y*t*t*.8+vec3(1,0,.2)*wi*h*.10*t*t;float wd=max(.0085*(1.-t*.85)*a1.z,Q.w*length(w-E)*.55);w+=XV*wd*k.x;u=k;sd=s;gl_Position=VP*vec4(w,1);}`,
      FS + `in vec3 w;in vec2 u;in float sd;void main(){vec3 v=normalize(E-w),l=normalize(L-w);float b=pow(max(dot(-v,l),0.),2.);vec3 al=mix(vec3(.42,.22,.085),vec3(.95,.66,.30),u.y*.7+sd*.3);vec3 c=al*(SUNC*irr(w)*(.55+2.8*b)*(.25+.75*u.y)+amb(vec3(0,.7,.7),Su.y)*(.35+.65*u.y));o=vec4(tone(haze(c,w)),1);}`);
    // the programs are made beside the page, all at once; nobody waits for them with a frozen screen
    const ext = gl.getExtension('KHR_parallel_shader_compile'); for (const o of wait_) { if (ext) while (!gl.getProgramParameter(o.p, ext.COMPLETION_STATUS_KHR) && !gl.isContextLost()) await new Promise(r => setTimeout(r, 16)); if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw new Error(o.S.map(s => gl.getShaderInfoLog(s)).join(' ') + gl.getProgramInfoLog(o.p)); for (let i = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(o.p, i); o.u[a.name.replace('[0]', '')] = gl.getUniformLocation(o.p, a.name); } await new Promise(r => setTimeout(r)); }
    // ---- nets
    const buf = (d, t = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, use); return b; };
    const net = (nx, ny, f, wrap) => { const v = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(...f(i / nx, j / ny)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } return [v, ix]; };
    const mesh = ([v, ix], n) => ({ b: buf(new Float32Array(v)), i: buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER), c: ix.length, n });
    const vaos = new Map(), use = (pr, key, m, inst = []) => { gl.useProgram(pr.p); let o = vaos.get(key); if (!o) { o = gl.createVertexArray(); gl.bindVertexArray(o); const at = (nm, b, n, st, of, dv) => { const l = gl.getAttribLocation(pr.p, nm); if (l < 0) return; gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, st, of); gl.vertexAttribDivisor(l, dv); }; at(m.nm || 'q', m.b, m.n, m.st || 0, 0, 0); if (m.st) at('m', m.b, 3, m.st, 12, 0); if (m.i) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); for (const [nm, b, n, st, of] of inst) at(nm, b, n, st, of, 1); vaos.set(key, o); } gl.bindVertexArray(o); return pr.u; };
    const mQ = { b: buf(new Float32Array([-1, -1, 3, -1, -1, 3])), n: 2 }, mB = mesh(net(36, 40, (a, b) => [b, a]), 2), mG = mesh(net(150, 190, (a, b) => [a * 2 - 1, b]), 2), mS = mesh(net(12, 6, (a, b) => [a * 2 - 1, b * 2 - 1]), 2), mP = mesh(net(1, 1, (a, b) => [a * 2 - 1, b * 2 - 1]), 2);
    const cact = (pa, pu, aa, au) => { let V = [], I = []; for (const p of [0, 1, 2]) { const [v, ix] = net(p ? aa : pa, p ? au : pu, (a, b) => [p, Math.pow(b, .82) * .9995, a * 2 * PI]), o = V.length / 3; V = V.concat(v); I = I.concat(ix.map(i => i + o)); } for (let id = 0; id < 15; id++) { const [v, ix] = net(pa > 80 ? 6 : 2, pa > 80 ? 9 : 4, (a, b) => [3, b, id + .05 + .90 * a]), o = V.length / 3; V = V.concat(v); I = I.concat(ix.map(i => i + o)); } return mesh([V, I], 3); }, mC = cact(104, 46, 72, 40), mF = cact(small ? 39 : 65, small ? 16 : 22, small ? 27 : 45, small ? 14 : 18);
    const sp = []; let sd = 5; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (const [p, nr, nu] of [[0, 13, 30], [1, 9, 22], [2, 9, 22]]) for (let i = 0; i < nr; i++) for (let j = 0; j < nu; j++) for (let k = 0; k < 5; k++) { const u = (j + .5 * (i % 2)) / nu; if (u > .985 || (p && u < .12)) continue; sp.push(p, u, i / nr * 2 * PI, R(), R(), R(), R()); }
    const bSp = buf(new Float32Array(sp)), nSp = sp.length / 7, mK = { b: buf(new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1])), n: 2, nm: 'k' };
    // stones: a ball cut by random planes, corners worn a little; two shapes, scattered away from where he hops
    const stone = () => { const pl = []; for (let i = 0; i < 17; i++) { const z = R() * 2 - 1, a = R() * 6.283, c = Math.sqrt(1 - z * z); pl.push([c * cos(a), z, c * sin(a), .62 + .38 * R()]); } const P = (a, b) => { const t = b * PI, p = a * 2 * PI, d = [sin(t) * cos(p), cos(t), sin(t) * sin(p)]; let s = 0; for (const q of pl) { const k = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / q[3]; if (k > 0) s += Math.pow(k, 16); } const r = 1 / Math.pow(s + 1e-4, 1 / 16); return [d[0] * r, d[1] * r, d[2] * r]; }; const [v, ix] = net(26, 16, (a, b) => { const p = P(a, b), e = .012, u = B.add(P(a + e, b), P(a - e, b), -1), w = B.add(P(a, min(b + e, 1)), P(a, max(b - e, 0)), -1); let n = B.cross(u, w); const l = hypot(...n); n = l < 1e-7 ? B.norm(p) : B.norm(n); if (B.dot(n, p) < 0) n = B.mul(n, -1); return [...p, ...n]; }); return { ...mesh([v, ix], 3), st: 24 }; };
    const mR = [stone(), stone()]; const rock = [[], []], put = (x, z, s) => rock[rock[0].length > rock[1].length ? 1 : 0].push(x, opt.terr(x, z) + s * (.05 + .25 * R()) * .6, z, s, R() * 6.28, .8 + .7 * R(), .45 + .45 * R(), R());
    for (const [x, z, s] of [[-5.9, -4.6, .62], [-6.7, -4.2, .34], [-5.1, -5.1, .24], [5.6, -3.4, .30], [5.1, -3.0, .16], [9.2, -7.4, .85], [8.1, -7.0, .42], [-11.5, -10.5, 1.1], [-3.0, 4.35, .13], [3.6, 3.9, .17], [3.95, 4.15, .09], [-2.2, -7.5, .28], [2.9, -8.8, .36]]) put(x, z, s);
    for (let i = 0, n = small ? 90 : 190; i < n; i++) { const z = 4.6 - Math.pow(R(), 1.6) * 62, w = 7 + (9 - z) * .62, x = (R() * 2 - 1) * w; if (abs(x) < 6 && z > -3 && z < 3.4 && R() < .55) { put(x, z, .018 + .028 * R()); continue; } put(x, z, (.03 + .13 * Math.pow(R(), 3)) * (1 + max(0, -z) * .06)); }
    const bR = rock.map(a => buf(new Float32Array(a))), nR = rock.map(a => a.length / 8), blade = [];
    for (const [x, z, s] of [[-5.3, -3.9, 1.1], [-7.0, -5.0, .8], [6.1, -3.9, 1.0], [8.6, -6.4, 1.2], [-2.9, -6.6, .8], [3.2, -8.2, 1.0], [-10.4, -9.4, 1.4], [4.7, 3.2, .55], [-4.9, 3.5, .62], [12.4, -11, 1.4], [-6.4, -14.5, 1.3], [1.6, -14, 1.2], [-16, -18, 1.7], [18, -19, 1.7], [6.6, -21, 1.5], [-2.0, -23, 1.5]]) for (let i = 0, n = small ? 22 : 44; i < n; i++) { const a = R() * 6.283, r = R() * R() * .34 * s, X = x + cos(a) * r, Z = z + sin(a) * r; blade.push(X, opt.terr(X, Z) - .03, Z, (.34 + .62 * R()) * s, a + (R() - .5) * 1.4, .25 + 1.05 * R(), .8 + .8 * R() + s * .3, R()); }
    const bG = buf(new Float32Array(blade)), nG = blade.length / 8, mBl = { ...mesh(net(1, 6, (a, b) => [a * 2 - 1, b]), 2), nm: 'k' }, RI = b => [['a0', b, 4, 32, 0], ['a1', b, 4, 32, 16]];
    const NC = opt.cacti, bC = buf(new Float32Array(NC * 8), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), bC0 = buf(new Float32Array(8), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), NS = 420, bS = buf(new Float32Array(NS * 16).fill(-99), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), ND = 90, bD = buf(new Float32Array(ND * 8), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), dD = new Float32Array(ND * 8);
    const CI = b => [['I0', b, 4, 32, 0], ['I1', b, 4, 32, 16]], SI = [0, 1, 2, 3].map(i => ['a' + i, bS, 4, 64, i * 16]), DI = [['a0', bD, 4, 32, 0], ['a1', bD, 4, 32, 16]]; let shAt = 0;
    const target = n => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, n, n); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, n }; };
    const T1 = target(opt.sm), T2 = target(opt.sm), aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const paint = async (pr, w, h, wr, wt, fmt, mip, nO, nS, parts = 1, hm = null) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? 1 + floor(Math.log2(max(w, h))) : 1, fmt, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wt); gl.bindTexture(gl.TEXTURE_2D, hm);
      for (let k = 0; k < parts; k++) { use(pr, 'bake', mQ); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.scissor(floor(w * k / parts), 0, Math.ceil(w / parts) + 1, h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hm); gl.uniform1i(pr.u.HM || null, 0); gl.uniform1i(pr.u.nO, nO); pr.u.nS && gl.uniform1i(pr.u.nS, nS); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.flush(); if (parts > 1) await new Promise(r => setTimeout(r)); }
      gl.bindTexture(gl.TEXTURE_2D, t); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, small ? 4 : 8); } gl.deleteFramebuffer(f); return t; };
    const RP = gl.REPEAT, CE = gl.CLAMP_TO_EDGE, MR = gl.MIRRORED_REPEAT, q8 = gl.RGBA8, tCL = await paint(pB1, small ? 1024 : 2048, small ? 384 : 768, RP, CE, q8, 1, 6, 0, 2), tHM = await paint(pB2, small ? 768 : 1024, small ? 768 : 1024, CE, CE, gl.R16F, 0, 6, 0, 2), tME = await paint(pB3, small ? 1280 : 2560, small ? 160 : 320, MR, CE, q8, 1, 4, small ? 90 : 150, 4, tHM), tSA = await paint(pB4, small ? 768 : 1024, small ? 768 : 1024, RP, RP, q8, 1, 1, 0, 2); gl.deleteTexture(tHM); for (const p of [pB1, pB2, pB3, pB4]) gl.deleteProgram(p.p);
    let VP, X, Y, Z, asp = 1, th = .3;
    const cam = (e, a, fov, roll = 0) => { Z = B.norm(B.add(e, a, -1)); X = B.norm(B.cross([sin(roll), cos(roll), 0], Z)); Y = B.cross(Z, X); th = tan(fov / 2); asp = canvas.width / canvas.height; const n = .3, f = 420, m = [1 / (th * asp), 1 / th, -(f + n) / (f - n), -2 * f * n / (f - n)], t = [-B.dot(X, e), -B.dot(Y, e), -B.dot(Z, e)]; const r = new Float32Array(16); for (let i = 0; i < 3; i++) { r[i * 4] = m[0] * X[i]; r[i * 4 + 1] = m[1] * Y[i]; r[i * 4 + 2] = m[2] * Z[i]; r[i * 4 + 3] = -Z[i]; } r[12] = m[0] * t[0]; r[13] = m[1] * t[1]; r[14] = m[2] * t[2] + m[3]; r[15] = -t[2]; VP = r; };
    let O; const com = u => { gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.E, O.eye); gl.uniform3fv(u.L, O.sun.p); u.XV && gl.uniform3fv(u.XV, X); u.YV && gl.uniform3fv(u.YV, Y); u.ZV && gl.uniform3fv(u.ZV, Z); gl.uniform4f(u.Su, O.sun.r, O.day, O.t, O.sun.glow); u.Q && gl.uniform4f(u.Q, th, asp, 1, 1.3 * th / canvas.height); };
    const segU = (u, s, k) => { gl.uniform3fv(u.A, s.A); gl.uniform3fv(u.M, s.M); gl.uniform3fv(u.Bb, s.B); gl.uniform3fv(u.S, s.side); gl.uniform4f(u.K, s.R, s.sun ? 2 : s.small ? 2.2 : 2.5, s.wr || 0, k * 1.7); gl.uniform4f(u.Gr, 0, s.gy || 0, 0, s.flat === undefined ? 1 : s.flat); };
    const all = pr => { const u = pr.u; [['sh', 0], ['sf', 1], ['CL', 2], ['ME', 3], ['SA', 4]].forEach(([k, i]) => u[k] && gl.uniform1i(u[k], i)); };
    function draw(o) {
      O = o; cam(o.eye, o.at, o.fov, o.roll); gl.bindBuffer(gl.ARRAY_BUFFER, bC0); gl.bufferSubData(gl.ARRAY_BUFFER, 0, o.cact, 0, 8); gl.bindBuffer(gl.ARRAY_BUFFER, bC); gl.bufferSubData(gl.ARRAY_BUFFER, 0, o.cact, 8, (NC - 1) * 8);
      const ca = o.hugC, far = NC - 1; let u; gl.activeTexture(gl.TEXTURE0); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      // shadows, laid flat on the sand as coloured light
      const shp = (T, rg, fn) => { gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.viewport(0, 0, T.n, T.n); gl.clearColor(1, 1, 1, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); fn(rg); gl.blendEquation(gl.FUNC_ADD); gl.bindTexture(gl.TEXTURE_2D, T.t); gl.generateMipmap(gl.TEXTURE_2D); };
      shp(T1, [0, CZ, HS, HS], rg => { gl.blendEquationSeparate(gl.FUNC_ADD, gl.MAX); gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ONE, gl.ONE); u = use(pBSh, 'bsh', mB); com(u); gl.uniform4fv(u.Ca, ca); gl.uniform4fv(u.De, o.dent); o.segs.forEach((s, k) => { segU(u, s, k); gl.uniform3fv(u.tint, s.tint || o.tint); gl.uniform4f(u.md, 0, 0, 0, s.small ? 2.2 : 1); gl.drawElements(gl.TRIANGLES, mB.c, gl.UNSIGNED_SHORT, 0); });
        if (o.day > .01 || 1) mR.forEach((m, i) => { u = use(pRS, 'rs' + i, m, RI(bR[i])); com(u); gl.drawElementsInstanced(gl.TRIANGLES, m.c, gl.UNSIGNED_SHORT, 0, nR[i]); }); gl.disable(gl.BLEND); if (o.cact[5] > .02) { u = use(pCSh, 'csh0', mF, CI(bC0)); com(u); gl.uniform1f(u.hug, o.hug); u.uH && gl.uniform1f(u.uH, 0); gl.uniform4fv(u.Rg, rg); gl.drawElementsInstanced(gl.TRIANGLES, mF.c, gl.UNSIGNED_SHORT, 0, 1); } u = use(pSS, 'ss', mS, SI); com(u); gl.uniform1f(u.now, o.t); gl.drawElementsInstanced(gl.TRIANGLES, mS.c, gl.UNSIGNED_SHORT, 0, NS); });
      shp(T2, [0, -40, 65, 65], rg => { gl.disable(gl.BLEND); u = use(pCSh, 'csh', mF, CI(bC)); com(u); gl.uniform1f(u.hug, 0); u.uH && gl.uniform1f(u.uH, 0); gl.uniform4fv(u.Rg, rg); gl.drawElementsInstanced(gl.TRIANGLES, mF.c, gl.UNSIGNED_SHORT, 0, far); });
      film.size(canvas.width, canvas.height); film.begin(); [tCL, tME, tSA].forEach((t, i) => { gl.activeTexture(gl.TEXTURE2 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T2.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T1.t); gl.disable(gl.BLEND);
      gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); u = use(pSky, 'sky', mQ); com(u); all(pSky); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
      const ball = (s, k, md) => { segU(u, s, k); gl.uniform3fv(u.tint, s.tint || o.tint); gl.uniform4fv(u.md, md); gl.drawElements(gl.TRIANGLES, mB.c, gl.UNSIGNED_SHORT, 0); };
      u = use(pBal, 'bal', mB); com(u); all(pBal); gl.uniform4fv(u.Ca, [0, 0, 0, 0]); gl.uniform4f(u.De, 0, 0, 0, 0); o.suns.forEach((s, k) => ball(s, k, [1, 0, 1, 1]));
      u = use(pGr, 'gr', mG); com(u); all(pGr); gl.uniform4fv(u.Ao, o.ao); gl.drawElements(gl.TRIANGLES, mG.c, gl.UNSIGNED_SHORT, 0);
      mR.forEach((m, i) => { u = use(pRk, 'rk' + i, m, RI(bR[i])); com(u); all(pRk); gl.drawElementsInstanced(gl.TRIANGLES, m.c, gl.UNSIGNED_SHORT, 0, nR[i]); });
      u = use(pGs, 'gs', mBl, RI(bG)); com(u); gl.drawElementsInstanced(gl.TRIANGLES, mBl.c, gl.UNSIGNED_SHORT, 0, nG);
      u = use(pCa, 'ca', mF, CI(bC)); com(u); gl.uniform1f(u.hug, 0); gl.uniform1f(u.uH, 0); gl.drawElementsInstanced(gl.TRIANGLES, mF.c, gl.UNSIGNED_SHORT, 0, far);
      if (o.cact[5] > .02) { u = use(pCa, 'ca0', mC, CI(bC0)); com(u); gl.uniform1f(u.hug, o.hug); gl.uniform1f(u.uH, o.tense); gl.drawElementsInstanced(gl.TRIANGLES, mC.c, gl.UNSIGNED_SHORT, 0, 1);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); u = use(pSp, 'sp', mK, [['q', bSp, 3, 28, 0], ['j', bSp, 4, 28, 12]]); com(u); gl.uniform1f(u.hug, o.hug); u.uH && gl.uniform1f(u.uH, o.tense); gl.uniform4f(u.Q2, .62 * 2 / canvas.height, 0, 0, 0); gl.uniform4f(u.I0, ...o.cact.subarray(0, 4)); gl.uniform4f(u.I1, ...o.cact.subarray(4, 8)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nSp); gl.disable(gl.BLEND); }
      u = use(pSh, 'sh', mS, SI); com(u); gl.uniform1f(u.now, o.t); gl.drawElementsInstanced(gl.TRIANGLES, mS.c, gl.UNSIGNED_SHORT, 0, NS);
      // the dog: far pieces first; each piece takes light away, then gives its own, far wall before near wall
      u = use(pBal, 'bal', mB); com(u); all(pBal); gl.uniform4fv(u.Ca, ca); gl.uniform4fv(u.De, o.dent); gl.enable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.depthMask(false);
      const S = o.segs.map((s, k) => [s, k, B.dot(Z, B.add(B.mix3(s.A, s.B, .5), B.add(s.M, B.mix3(s.A, s.B, .5), -1), .6))]).sort((a, b) => a[2] - b[2]);
      for (const [s, k] of S) { const w = s.small ? 2.2 : s.thin || 1; for (const f of [1, 0]) { gl.cullFace(f ? gl.FRONT : gl.BACK); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); ball(s, k, [0, f, 0, w]); gl.blendFunc(gl.ONE, gl.ONE); ball(s, k, [1, f, 0, w]); } }
      gl.depthMask(true); gl.colorMask(false, false, false, false); gl.cullFace(gl.BACK); o.segs.forEach((s, k) => ball(s, k, [0, 0, 0, 1])); gl.colorMask(true, true, true, true); gl.depthMask(false);
      gl.disable(gl.CULL_FACE); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); const nd = min(ND, o.dust.length); for (let i = 0; i < nd; i++) dD.set(o.dust[i], i * 8); if (nd) { gl.bindBuffer(gl.ARRAY_BUFFER, bD); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dD, 0, nd * 8); u = use(pDu, 'du', mP, DI); com(u); gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, nd); }
      gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
      const sd = B.norm(B.add(o.sun.p, o.eye, -1)), su = film.sunAt(sd, X, Y, B.mul(Z, -1), th); if (su) su[2] *= o.day;
      film.end({ near: .3, far: 420, tan: th, t: o.t, ao: { r: .55, k: 1.0, p: 1.25, far: 60, tint: [.10, .035, .02] }, bloom: .045, sun: su && su[2] > .02 ? su : null, shaft: .030, shaftTint: [1, .62, .30], dof: { z: hypot(o.eye[0] - .2, o.eye[2]), k: .0085, near: .004, far: .0042 }, expo: .84, sat: 1.30, con: .85, vig: .42, grain: .010 });
    }
    const one = new Float32Array(16), tear = a => { one.set(a); gl.bindBuffer(gl.ARRAY_BUFFER, bS); gl.bufferSubData(gl.ARRAY_BUFFER, shAt * 64, one); shAt = (shAt + 1) % NS; };
    // where a finger points: a ray from the eye
    const ray = (x, y) => { const a = (x * 2 - 1) * th * asp, b = (1 - y * 2) * th; return B.norm([-Z[0] + X[0] * a + Y[0] * b, -Z[1] + X[1] * a + Y[1] * b, -Z[2] + X[2] * a + Y[2] * b]); };
    return { gl, draw, tear, ray, get VP() { return VP; } };
  };
})();
