/* silk.js - the cloth and the light, all on the graphics card.
   The sheet is N x N points kept in a picture; each small step moves them (weight, wind, the unseen body)
   and then pulls neighbours, near and far, back to their right distance. */
(() => {
  'use strict';
  const W = 5.6, MAXP = Rig.MAX;                                    // width of the sheet in metres
  const QUAD = 'void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}';
  const HEAD = 'precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n';
  const BODY = `
uniform int uN;uniform vec4 uA[${MAXP}],uB[${MAXP}],uC[${MAXP}],uD[${MAXP}];
// distance to the body, the way out, and how fast the body moves there
float body(vec3 x,out vec3 g,out vec3 v){float s=1e-20,m=9.;g=vec3(0);v=vec3(0);vec3 g0=vec3(0,1,0);
 for(int i=0;i<uN;i++){vec3 pa=x-uA[i].xyz,ba=uB[i].xyz-uA[i].xyz;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-6),0.,1.);vec3 q=pa-ba*h;float l=max(length(q),1e-5),d=l-mix(uA[i].w,uB[i].w,h);q/=l;
  float w=exp(-max(d,-.6)/.028);s+=w;g+=q*w;v+=(mix(uA[i].xyz-uC[i].xyz,uB[i].xyz-uD[i].xyz,h))*w;if(d<m){m=d;g0=q;}}
 if(s<1e-12){g=g0;v=vec3(0);return m;}
 g=normalize(g/s+g0*.01);v/=s;return min(m,-.028*log(s));}`;
  const MOVE = HEAD + BODY + `
uniform sampler2D P,Q;uniform float dt,t,rest,uLift,uReach,uCling,uFric,uFloor,uCalm;uniform vec3 uWind,uEye,uRay,uGust;uniform vec4 uGrab,uGrabTo,uSheet,uPoke;uniform float uOff,uLegs,uBelt,uFlat;uniform ivec2 sz;layout(location=0) out vec4 o;layout(location=1) out vec4 pl;
vec3 at(ivec2 i){return texelFetch(P,clamp(i,ivec2(0),sz-1),0).xyz;}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec3 x=at(i),p=texelFetch(Q,i,0).xyz,v=(x-p)/dt*(1.-.10*smoothstep(1.6,2.4,uLift));vec2 uv=(vec2(i)+.5)/vec2(sz)-.5;
 vec3 n=cross(at(i+ivec2(0,2))-at(i-ivec2(0,2)),at(i+ivec2(2,0))-at(i-ivec2(2,0)));n/=max(length(n),1e-9);
 vec3 w=uWind;float a1=dot(x,vec3(1.3,.7,.9)),a2=dot(x,vec3(-.8,1.6,1.9));w+=uCalm*vec3(sin(a1*1.7+t*2.1),sin(a2*1.4-t*1.7)*.6,sin(a2+a1+t*2.6))*(.35+length(uWind)*.28);
 vec3 c=x-uEye;float along=dot(c,uRay);c-=uRay*along;w+=uGust*exp(-dot(c,c)*3.5);
 vec3 r=w-v,f=vec3(0,-7.2,0)+n*dot(r,n)*5.2+r*.35;
 vec3 g,bv;float d=body(x,g,bv);
 float cl=uCling*smoothstep(uReach,.01,d)*mix(1.,smoothstep(.75,1.35,x.y),uLegs);f-=g*cl;
 vec3 q=x+v*dt*.9985+f*dt*dt;
 // the hand that lifts the sheet off: nine soft fingers, one edge first
 if(uLift+uFlat>0.){vec2 e=cos(uv*vec2(12.566,12.566));float m0=smoothstep(.35,1.,e.x*e.y),m=m0*smoothstep(0.,.35,uLift-(uv.x*uSheet.w+.5)*.45);
  float cs=cos(uSheet.y),sn=sin(uSheet.y);vec2 s=uv*rest*float(sz.x)*uSheet.z;vec3 to=vec3(uOff+s.x*cs+s.y*sn,uSheet.x+.16*sin(uv.x*7.+t*3.)+.14*sin(uv.y*6.-t*2.3),-s.x*sn+s.y*cs);vec3 go=to-q;q.xz+=go.xz*m0*uFlat;go=to-q;q+=go*step(1e-4,uLift)*m*mix(.06,.34,smoothstep(.9,2.3,uLift))*min(1.,.16/max(length(go),1e-3)+mix(.12,.6,smoothstep(.9,2.3,uLift)));}
 if(uGrab.z>0.){vec2 u=uv+.5-uGrab.xy;float m=exp(-dot(u,u)/(uGrab.z*uGrab.z));q=mix(q,uGrabTo.xyz+vec3(u.x,0.,u.y)*0.,m*uGrabTo.w*.35);}
 if(uPoke.w!=0.){vec3 k=q-uPoke.xyz;q-=normalize(k+vec3(0,1e-4,0))*uPoke.w*exp(-dot(k,k)*14.)*dt;}
 // the body: push out, and rub
 float th=.013+.016*(uv.x+.5)+.010*(uv.y+.5);d=body(q,g,bv);pl=vec4(g,d<.16?dot(g,q)+th-d:-1e6);if(d<th){q+=g*(th-d);vec3 s=q-x-bv;s-=g*dot(s,g);q-=s*uFric;}
 if(q.y<.006){vec3 s=q-x;s.x+=uBelt*dt;q.y=.006;q.xz-=s.xz*uFloor;}
 o=vec4(q,min(d,9.));}`;
  const PULL = HEAD + `
uniform sampler2D P,K;uniform ivec2 sz;uniform int st;uniform float rest;out vec4 o;vec4 x;vec3 s;
void pull(ivec2 i,ivec2 e,float L,float k,float push){ivec2 j=i+e;if(any(lessThan(j,ivec2(0)))||any(greaterThanEqual(j,sz)))return;vec3 r=texelFetch(P,j,0).xyz-x.xyz;float l=max(length(r),1e-6),c=l-L;c=c>0.?c:c*push;s+=r*(c/l)*k;}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);x=texelFetch(P,i,0);s=vec3(0);float L=rest*float(st);
 if(st==1){pull(i,ivec2(1,0),L,.19,1.);pull(i,ivec2(-1,0),L,.19,1.);pull(i,ivec2(0,1),L,.19,1.);pull(i,ivec2(0,-1),L,.19,1.);
  float D=L*1.41421;pull(i,ivec2(1,1),D,.05,.5);pull(i,ivec2(-1,1),D,.05,.5);pull(i,ivec2(1,-1),D,.05,.5);pull(i,ivec2(-1,-1),D,.05,.5);}
 else{float b=st==2?.55:st==4?.30:st==8?.10:.02;pull(i,ivec2(st,0),L,.19,b);pull(i,ivec2(-st,0),L,.19,b);pull(i,ivec2(0,st),L,.19,b);pull(i,ivec2(0,-st),L,.19,b);}
 float sl=length(s);x.xyz+=s*min(1.,.03/max(sl,1e-6));
 vec4 k=texelFetch(K,i,0);x.xyz+=k.xyz*max(0.,k.w-.001-dot(k.xyz,x.xyz));x.y=max(x.y,.005);   // the body as one flat wall per thread: nothing slips through
 o=x;}`;
  const COPY = HEAD + `uniform sampler2D P;uniform ivec2 sz;uniform float k;out vec4 o;vec4 a(ivec2 i){return texelFetch(P,clamp(i,ivec2(0),sz-1),0);}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec4 c=a(i),e=a(i+ivec2(1,0))+a(i-ivec2(1,0))+a(i+ivec2(0,1))+a(i-ivec2(0,1)),d=a(i+ivec2(1,1))+a(i-ivec2(1,1))+a(i+ivec2(1,-1))+a(i+ivec2(-1,1));o=mix(c,c*.25+e*.125+d*.0625,k);}`;
  const NORM = HEAD + `uniform sampler2D P,S;uniform ivec2 sz;out vec4 o;vec3 at(ivec2 i){return texelFetch(P,clamp(i,ivec2(0),sz-1),0).xyz;}
void main(){ivec2 i=ivec2(gl_FragCoord.xy);vec3 n=cross(at(i+ivec2(0,1))-at(i-ivec2(0,1)),at(i+ivec2(1,0))-at(i-ivec2(1,0)));n/=max(length(n),1e-9);
 vec2 uv=gl_FragCoord.xy/vec2(sz);vec3 x=at(i);float c=dot(textureLod(S,uv,2.).xyz-x,n)*9.+dot(textureLod(S,uv,3.4).xyz-x,n)*5.;o=vec4(n,c);}`;
  const START = HEAD + `uniform ivec2 sz;uniform float rest,h,yaw,k,off;out vec4 o;void main(){vec2 u=(gl_FragCoord.xy/vec2(sz)-.5),s=u*rest*float(sz.x)*.93;float c=cos(yaw),n=sin(yaw);
 o=vec4(off+s.x*c+s.y*n,h+.22*sin(u.x*7.+1.)+.2*sin(u.y*8.+u.x*3.)+.10*sin(u.x*17.-u.y*9.)-dot(u,u)*k,-s.x*n+s.y*c,0);}`;

  // ---- light ----
  const SUN = [-.80, .46, -.38], sl = Math.hypot(...SUN), S = SUN.map(v => v / sl);
  const LIGHT = `const vec3 SUN=vec3(${S.map(v => v.toFixed(5))}),SUNC=vec3(1.,.80,.58);uniform sampler2D uSky;
vec3 sky(vec3 d,float l){return textureLod(uSky,vec2(atan(d.z,d.x)*.1591549+.5,sqrt(clamp(abs(d.y),.0,1.))*.98+.01),l).rgb;}
vec3 tone(vec3 c){c=1.-exp(-c*1.25);c=c*c*(3.-2.*c)*.35+c*.65;return pow(c,vec3(1./2.2));}
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))))-.5;}
`;
  const SKYB = HEAD + LIGHT.replace('uniform sampler2D uSky;', '').replace(/vec3 sky[^\n]*\n/, '') + `out vec4 o;uniform vec2 px;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*ns(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
void main(){vec2 u=gl_FragCoord.xy/px;float a=(u.x-.5)*6.2831853,y=(u.y-.01)/.98;y=max(y,0.);y*=y;float c=sqrt(max(0.,1.-y*y));vec3 d=vec3(cos(a)*c,y,sin(a)*c);
 float s=max(dot(d,SUN),0.),near=pow(max(dot(normalize(vec3(d.x,0.,d.z)+1e-5),normalize(vec3(SUN.x,0,SUN.z))),0.)*.5+.5,2.);
 vec3 lo=mix(vec3(.86,.58,.50),vec3(1.35,.72,.34),near),mi=mix(vec3(.20,.46,.58),vec3(.50,.60,.60),near),hi=vec3(.020,.15,.27);
 vec3 k=mix(lo,mi,smoothstep(0.,.20,y));k=mix(k,hi,smoothstep(.10,.62,y));
 vec3 q=d/(y+.16);float f=fb(vec3(q.xz*vec2(.55,1.25),2.)+.7*fb(vec3(q.xz*.9,7.)));float cl=smoothstep(.50,.80,f)*smoothstep(.0,.10,y);
 k=mix(k,mix(vec3(.60,.52,.56),vec3(1.25,.90,.66),near*.8+.2*f),cl*.62);
 k+=vec3(1.,.72,.42)*(pow(s,6.)*.22+pow(s,60.)*.7+pow(s,900.)*9.);o=vec4(k,1);}`;
  const CLOTHV = HEAD + `uniform sampler2D P;uniform ivec2 sz;uniform mat4 M,MS;uniform float mir;out vec3 vx,vt;out vec2 uv;out vec4 vs;
void main(){ivec2 i=ivec2(gl_VertexID%sz.x,gl_VertexID/sz.x);vec3 x=texelFetch(P,i,0).xyz;vt=texelFetch(P,min(i+ivec2(1,0),sz-1),0).xyz-texelFetch(P,max(i-ivec2(1,0),ivec2(0)),0).xyz;
 vx=x;uv=(vec2(i)+.5)/vec2(sz);vs=MS*vec4(x,1);gl_Position=M*vec4(x.x,x.y*mir,x.z,1);}`;
  const DEPTHF = HEAD + 'out vec4 o;void main(){o=vec4(1);}';
  const SHADOW = `uniform sampler2DShadow uSh;uniform sampler2D uShD;
const vec2 PD[12]=vec2[](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float shade(vec3 s,float r,float b,vec2 fc){float a=(grain(fc)+.5)*6.283,c=cos(a),n=sin(a),k=0.;mat2 R=mat2(c,n,-n,c);for(int i=0;i<TAPS;i++)k+=textureLod(uSh,vec3(s.xy+R*PD[i]*r,s.z-b),0.);return k/float(TAPS);}
`;
  const CLOTHF = taps => HEAD + `#define TAPS ${taps}\n` + LIGHT + SHADOW + `in vec3 vx,vt;in vec2 uv;in vec4 vs;uniform sampler2D N;uniform vec3 uEye,uCol,uGlow,uSheen;uniform float uNz,uFade;uniform bool uLow;out vec4 o;
vec4 cub(vec2 p){p=p*uNz-.5;vec2 i=floor(p),f=p-i,f2=f*f,f3=f2*f;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,h0=(i-.5+w1/g0)/uNz,h1=(i+1.5+w3/g1)/uNz;h0+=0./uNz;
 return (texture(N,vec2(h0.x,h0.y))*g0.x+texture(N,vec2(h1.x,h0.y))*g1.x)*g0.y+(texture(N,vec2(h0.x,h1.y))*g0.x+texture(N,vec2(h1.x,h1.y))*g1.x)*g1.y;}
float gg(vec3 h,vec3 n,vec3 t,vec3 b,float at,float ab){float x=dot(h,t)/at,y=dot(h,b)/ab,z=dot(h,n),d=x*x+y*y+z*z;return 1./(3.14159*at*ab*d*d);}
void main(){if(uFade<0.&&vx.y<0.)discard;vec4 nn=uLow?texture(N,uv):cub(uv);vec3 n=normalize(nn.xyz),v=normalize(uEye-vx);float side=dot(n,v)<0.?-1.:1.;n*=side;float cav=nn.w*side;
 vec3 t=normalize(vt-n*dot(vt,n)),b=cross(n,t);
 float ao=clamp(1.-cav*1.15,.12,1.25);ao*=mix(.55,1.,smoothstep(0.,.5,vx.y));
 float nl=dot(n,SUN);vec3 s=vs.xyz*.5+.5;float bias=.0035+.004*(1.-abs(nl));float sh=shade(s,.0032,bias,gl_FragCoord.xy);
 float dz=max(0.,s.z-textureLod(uShD,s.xy,0.).r-bias);float thru=exp(-dz*26.);     // light that already came through one layer
 vec3 sun=SUNC*3.6;
 vec3 L=mix(uGlow*(.16+.34*thru),vec3(1),sh);
 vec3 c=uCol*sun*L*max(nl,0.)*.80;
 c+=uGlow*uCol*sun*L*pow(max(-nl,0.),1.2)*.62*mix(.55,1.,clamp(ao,0.,1.));                                         // the sun behind the silk
 vec3 up=sky(normalize(n+vec3(0,.45,0)),6.);if(n.y<-.2)up*=.75;c+=uCol*up*ao*.48+uCol*uCol*ao*.16;
 // satin: the shine is wide across the threads and narrow along them
 float fr=.10+.60*pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n),q=vec3(0);
 q+=sky(normalize(r+b*.42),4.2);q+=sky(normalize(r-b*.42),4.2);q+=sky(r,3.6)*1.4;q/=3.4;
 c+=mix(uSheen,vec3(1),fr*.45)*q*fr*1.35*clamp(ao,.2,1.);
 vec3 h=normalize(v+SUN);float g=gg(h,n,t,b,.20,.52)*.5+gg(h,n,t,b,.52,.24)*.35;c+=mix(uSheen,SUNC,.35)*sun*L*g*max(nl,0.)*.42;
 vec3 F=normalize(vec3(.55,.55,.9));h=normalize(v+F);c+=uSheen*vec3(.75,.85,1.)*gg(h,n,t,b,.30,.55)*max(dot(n,F),0.)*.38*clamp(ao,.15,1.);        // open sky behind you
 vec2 e=min(uv,1.-uv)*uNz;float hem=min(e.x,e.y);c*=mix(.62,1.,smoothstep(1.6,2.6,hem)+smoothstep(1.4,.6,hem)*.7);
 o=vec4(tone(c)+grain(gl_FragCoord.xy)/255.,1);}`;
  const GROUND = taps => HEAD + `#define TAPS ${taps}\n` + LIGHT + SHADOW + `uniform vec2 px;uniform mat4 IV,MS;uniform vec3 uEye,uCol,uGlow;uniform sampler2D R;uniform vec4 ring[12];uniform float t,uRun;out vec4 o;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
float ns(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float hill(float a){return .012+.030*ns(vec2(a*5.,1.))+.014*ns(vec2(a*17.,4.))+.004*ns(vec2(a*60.,9.));}
vec2 vor(vec2 x){vec2 n=floor(x),f=fract(x);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j);vec2 r=g+.5+.38*vec2(h(n+g)-.5,h(n+g+71.)-.5)*2.-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(sqrt(a),sqrt(b)-sqrt(a));}
vec3 far(vec3 d){vec3 k=(sky(d+vec3(0,.0022,0),0.)+sky(d,0.)+sky(d+vec3(.003,-.0022,0),0.))/3.;float a=atan(d.z,d.x),m=hill(a),y=abs(d.y);vec3 z=mix(sky(vec3(d.x,.012,d.z),2.),vec3(.20,.27,.36),.55);k=mix(k,z,smoothstep(m+.0015,m-.0015,y));return k;}
void main(){vec2 u=gl_FragCoord.xy/px;vec4 a=IV*vec4(u*2.-1.,1,1);vec3 d=normalize(a.xyz/a.w-uEye);vec3 c;
 if(d.y>=0.)c=far(d);else{float l=-uEye.y/d.y;vec3 x=uEye+d*l;vec2 g=x.xz+vec2(uRun,0.);float fade=exp(-l*.035);
  // water a finger deep over a salt floor: tiny ripples, and rings where nobody treads
  vec2 w=vec2(0);w+=(vec2(ns(g*3.1+t*.25),ns(g*3.1+9.-t*.22))-.5)*.010;w+=(vec2(ns(g*9.+t*.5),ns(g*9.+3.))-.5)*.006;float foam=0.;
  for(int i=0;i<12;i++){if(ring[i].w<=0.)continue;vec2 e=x.xz-ring[i].xy;float q=length(e),T=ring[i].z,R0=T*1.15,b=(q-R0)/(.05+T*.07),A=ring[i].w*exp(-T*1.5);w+=e/max(q,.02)*sin(b*3.6)*exp(-b*b*.5)*A*.13;foam+=exp(-b*b*2.)*A*.10+smoothstep(.16,.0,q)*exp(-T*7.)*ring[i].w*.7;}
  w*=exp(-l*.16)*1.5;vec3 n=normalize(vec3(w.x,1.,w.y)),r=reflect(d,n);r.y=abs(r.y)+.0005;
  vec4 m=textureLod(R,vec2(u.x,1.-u.y)+0.*w,0.);vec2 ru=vec2(u.x+w.x*1.1,u.y-abs(w.y)*0.+w.y*1.6);m=textureLod(R,ru,0.);float bl=.0012+.004*fade*0.;m=(m+textureLod(R,ru+vec2(bl,bl*1.5),0.)+textureLod(R,ru-vec2(bl,-bl*1.5),0.)+textureLod(R,ru+vec2(-bl,bl*2.5),0.))*.25;
  float fr=mix(.30,1.,pow(1.-max(-d.y,0.),3.5));
  vec3 s=(MS*vec4(x,1)).xyz*.5+.5;float sh=1.,dz=0.;if(all(greaterThan(s.xy,vec2(.01)))&&all(lessThan(s.xy,vec2(.99)))){sh=shade(s,.006,.004,gl_FragCoord.xy);}
  vec2 vv=vor(g*1.15+.12*ns(g*3.));float rim=smoothstep(.11,.015,vv.y)*exp(-l*.09);vec3 salt=vec3(.56,.55,.56)*(.80+.22*ns(g*7.))+rim*.30;
  vec3 lit=SUNC*1.05*mix(uGlow*uCol*.95,vec3(1),sh)+sky(vec3(0,1,0),6.)*.9;
  vec3 base=salt*lit*.62;vec3 rf=far(normalize(r));m.rgb=-log(max(1.-pow(m.rgb,vec3(2.2)),.004))/1.25;rf=mix(rf,m.rgb,m.a);
  c=mix(base,rf,fr)+foam*vec3(.8,.85,.9);
  float s2=pow(max(dot(normalize(reflect(d,normalize(vec3(w.x*2.,1,w.y*2.)))),SUN),0.),700.);c+=SUNC*s2*3.*sh*(1.-m.a);
  c=mix(far(vec3(d.x,.002,d.z)),c,smoothstep(0.,.010,-d.y));}
 vec2 q=u-.5;c*=1.-dot(q,q)*.42;o=vec4(tone(c)+grain(gl_FragCoord.xy)/255.,1);}`;
  const PICKF = HEAD + 'in vec3 vx,vt;in vec2 uv;in vec4 vs;out vec4 o;void main(){o=vec4(uv,length(vx),1);}';

  // ---- little matrices ----
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++)for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const persp = (f, a, n, z) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); };
  const norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const look = (e, c, up) => { const z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
  function inv(m) { const a = Array.from({ length: 4 }, (_, r) => [m[r], m[4 + r], m[8 + r], m[12 + r], +(r === 0), +(r === 1), +(r === 2), +(r === 3)]); for (let i = 0; i < 4; i++) { let p = i; for (let r = i; r < 4; r++)if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r;[a[i], a[p]] = [a[p], a[i]]; const d = a[i][i]; for (let c = 0; c < 8; c++)a[i][c] /= d; for (let r = 0; r < 4; r++)if (r !== i) { const f = a[r][i]; for (let c = 0; c < 8; c++)a[r][c] -= f * a[i][c]; } } const o = new Float32Array(16); for (let r = 0; r < 4; r++)for (let c = 0; c < 4; c++)o[c * 4 + r] = a[r][4 + c]; return o; }

  window.Silk = function Silk(gl, N, SH, taps) {
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float'); gl.getExtension('OES_texture_float_linear');
    const pr = (v, f) => Live.program(gl, v, f), Q = QUAD;
    const move = pr(Q, MOVE), pull = pr(Q, PULL), copy = pr(Q, COPY), nor = pr(Q, NORM), start = pr(Q, START), cloth = pr(CLOTHV, CLOTHF(taps)), dep = pr(CLOTHV, DEPTHF), gnd = pr(Q, GROUND(taps)), pick = pr(CLOTHV, PICKF);
    const rest = W / N, REPEAT = gl.REPEAT, EDGE = gl.CLAMP_TO_EDGE;
    function tex(w, h, f, min = gl.NEAREST, mag = gl.NEAREST, lv = 1, wrap = EDGE) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, lv, f, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
    function fbo(t, d, l = 0) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, l); if (d) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); return f; }
    const vao = gl.createVertexArray(), vaoQ = gl.createVertexArray(); gl.bindVertexArray(vao);
    { const ix = new Uint32Array((N - 1) * (N - 1) * 6); let k = 0; for (let y = 0; y < N - 1; y++)for (let x = 0; x < N - 1; x++) { const a = y * N + x; if ((x ^ y) & 1) ix.set([a, a + 1, a + N, a + 1, a + N + 1, a + N], k); else ix.set([a, a + 1, a + N + 1, a, a + N + 1, a + N], k); k += 6; } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); }
    const count = (N - 1) * (N - 1) * 6; gl.bindVertexArray(vaoQ);
    let P = [0, 1, 2, 3].map(() => { const t = tex(N, N, gl.RGBA32F); return { t, f: fbo(t) }; });      // now, before, two for work
    const wall = tex(N, N, gl.RGBA32F); for (const p of P) { p.two = fbo(p.t); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, wall, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); }
    const LV = Math.log2(N) | 0, soft = tex(N, N, gl.RGBA16F, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, LV + 1), softF = fbo(soft), R0 = tex(N, N, gl.RGBA32F), R0F = fbo(R0), nt = tex(N, N, gl.RGBA16F, gl.LINEAR, gl.LINEAR), ntF = fbo(nt);
    const sh = tex(SH, SH, gl.DEPTH_COMPONENT16, gl.LINEAR, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); const shF = fbo(null, sh);
    const plain = gl.createSampler(); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.NONE]]) gl.samplerParameteri(plain, k, v);
    const pk = tex(1, 1, gl.RGBA32F), pkF = fbo(pk, tex(1, 1, gl.DEPTH_COMPONENT16));
    const SX = 1024, SY = 512, skyT = tex(SX, SY, gl.RGBA16F, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, 8, REPEAT);
    const bind = (p, l) => { let i = 0; for (const k in l) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, l[k]); gl.bindSampler(i, k === 'uShD' ? plain : null); if (p.u[k]) gl.uniform1i(p.u[k], i); i++; } };
    const tri = () => { gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    { const p = pr(Q, SKYB), f = fbo(skyT); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, SX, SY); gl.useProgram(p.p); gl.uniform2f(p.u.px, SX, SY); tri(); gl.bindTexture(gl.TEXTURE_2D, skyT); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteFramebuffer(f); gl.deleteProgram(p.p); }
    let rf = null, rw = 0, rh = 0;
    // the sun looks straight at the figure through a square window
    const MS = mul(new Float32Array([1 / 3.3, 0, 0, 0, 0, 1 / 3.0, 0, 0, 0, 0, -1 / 5, 0, 0, 0, 0, 1]), look(S.map((v, i) => v * 5 + [0, 1.35, 0][i]), [0, 1.35, 0], [0, 1, 0])); MS[14] -= 1;
    const cam = { eye: [0, 1.1, 8], to: [0, 1.35, 0], fov: .5, V: null, PV: null, IV: null };
    const A0 = new Float32Array(MAXP * 4), B0 = new Float32Array(MAXP * 4), a1 = new Float32Array(MAXP * 4), b1 = new Float32Array(MAXP * 4), a2 = new Float32Array(MAXP * 4), b2 = new Float32Array(MAXP * 4);
    let n0 = 0, tag0 = null;
    const pass = f => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, N, N); tri(); };
    const lerp = (o, a, b, k) => { for (let i = 0; i < o.length; i++) o[i] = a[i] + (b[i] - a[i]) * k; };
    const u3 = (l, v) => gl.uniform3f(l, v[0], v[1], v[2]), u4 = (l, v) => gl.uniform4f(l, v[0], v[1], v[2], v[3]);
    const me = {
      N, cam, rest, MS,
      reset(h, yaw, off = 0, k = 1.2) { gl.useProgram(start.p); gl.uniform2i(start.u.sz, N, N); gl.uniform1f(start.u.rest, rest); gl.uniform1f(start.u.h, h); gl.uniform1f(start.u.yaw, yaw); gl.uniform1f(start.u.k, k); gl.uniform1f(start.u.off, off); pass(P[0].f); pass(P[1].f); },
      // one picture's worth of movement; b = pose of the body, tag = whose body (a new one has no speed yet)
      step(dt, b, tag, F, subs) {
        if (tag !== tag0 || b.n !== n0) { A0.set(b.A); B0.set(b.B); tag0 = tag; n0 = b.n; }
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); const h = dt / subs;
        for (let s = 0; s < subs; s++) {
          lerp(a1, A0, b.A, (s + 1) / subs); lerp(b1, B0, b.B, (s + 1) / subs); lerp(a2, A0, b.A, s / subs); lerp(b2, B0, b.B, s / subs);
          const m = move.u; gl.useProgram(move.p); bind(move, { P: P[0].t, Q: P[1].t }); gl.uniform1i(m.uN, b.n); gl.uniform4fv(m.uA, a1); gl.uniform4fv(m.uB, b1); gl.uniform4fv(m.uC, a2); gl.uniform4fv(m.uD, b2);
          gl.uniform2i(m.sz, N, N); gl.uniform1f(m.dt, h); gl.uniform1f(m.t, F.t + s * h); gl.uniform1f(m.rest, rest); gl.uniform1f(m.uLift, F.lift); gl.uniform1f(m.uCling, F.cling); gl.uniform1f(m.uReach, F.reach); gl.uniform1f(m.uFric, F.fric); gl.uniform1f(m.uFloor, F.floor); gl.uniform1f(m.uCalm, F.calm);
          u3(m.uWind, F.wind); u3(m.uEye, cam.eye); u3(m.uRay, F.ray); u3(m.uGust, F.gust); u4(m.uGrab, F.grab); u4(m.uGrabTo, F.to); u4(m.uSheet, F.sheet); gl.uniform1f(m.uOff, F.off); gl.uniform1f(m.uLegs, F.legs); gl.uniform1f(m.uBelt, F.belt); gl.uniform1f(m.uFlat, F.flat); u4(m.uPoke, F.poke);
          pass(P[2].two); let r = P[2], w = P[1]; const now = P[0], spare = P[3];
          gl.useProgram(pull.p); gl.uniform2i(pull.u.sz, N, N); gl.uniform1f(pull.u.rest, rest);
          const L = N > 200 ? [16, 8, 4, 2, 1, 2, 1, 1] : [8, 4, 2, 1, 1, 1];
          L.forEach((st, i) => { gl.uniform1i(pull.u.st, st); bind(pull, { P: r.t, K: wall }); pass(w.f);[r, w] = [w, r]; });
          P = [r, now, w, spare];
        }
        A0.set(b.A); B0.set(b.B);
      },
      view(w, h) { cam.V = look(cam.eye, cam.to, [0, 1, 0]); cam.PV = mul(persp(cam.fov, w / h, .4, 60), cam.V); cam.IV = inv(cam.PV); },
      grid(p, M, mir) { gl.useProgram(p.p); gl.uniform2i(p.u.sz, N, N); gl.uniformMatrix4fv(p.u.M, false, M); if (p.u.MS) gl.uniformMatrix4fv(p.u.MS, false, MS); gl.uniform1f(p.u.mir, mir); gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0); },
      draw(w, h, C) {
        me.view(w, h); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
        gl.useProgram(copy.p); gl.uniform2i(copy.u.sz, N, N); gl.uniform1f(copy.u.k, 1); bind(copy, { P: P[0].t }); pass(R0F); gl.uniform1f(copy.u.k, 0); bind(copy, { P: R0 }); pass(softF); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, soft); gl.generateMipmap(gl.TEXTURE_2D);
        gl.useProgram(nor.p); bind(nor, { P: R0, S: soft }); gl.uniform2i(nor.u.sz, N, N); pass(ntF);
        gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
        gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(dep.p); bind(dep, { P: R0 }); me.grid(dep, MS, 1);
        const W2 = Math.max(2, w >> 1), H2 = Math.max(2, h >> 1); if (rw !== W2 || rh !== H2) { if (rf) { gl.deleteTexture(rf.t); gl.deleteTexture(rf.d); gl.deleteFramebuffer(rf.f); } gl.activeTexture(gl.TEXTURE0); const t = tex(W2, H2, gl.RGBA8, gl.LINEAR, gl.LINEAR), d = tex(W2, H2, gl.DEPTH_COMPONENT16); rf = { t, d, f: fbo(t, d) }; rw = W2; rh = H2; }
        const one = (f, vw, vh, mir, low) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, vw, vh); const c = cloth.u; gl.useProgram(cloth.p); bind(cloth, { P: R0, N: nt, uSh: sh, uShD: sh, uSky: skyT }); u3(c.uEye, mir < 0 ? [cam.eye[0], -cam.eye[1], cam.eye[2]] : cam.eye); u3(c.uCol, C.col); u3(c.uGlow, C.glow); u3(c.uSheen, C.sheen); gl.uniform1f(c.uNz, N); gl.uniform1f(c.uFade, 0); gl.uniform1i(c.uLow, low); me.grid(cloth, cam.PV, mir); };
        gl.bindFramebuffer(gl.FRAMEBUFFER, rf.f); gl.viewport(0, 0, W2, H2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); one(rf.f, W2, H2, -1, 1);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
        const g = gnd.u; gl.useProgram(gnd.p); bind(gnd, { R: rf.t, uSh: sh, uSky: skyT }); gl.uniform2f(g.px, w, h); gl.uniformMatrix4fv(g.IV, false, cam.IV); gl.uniformMatrix4fv(g.MS, false, MS); u3(g.uEye, cam.eye); u3(g.uCol, C.col); u3(g.uGlow, C.glow); gl.uniform4fv(g.ring, C.rings); gl.uniform1f(g.t, C.t); gl.uniform1f(g.uRun, C.run); tri();
        gl.enable(gl.DEPTH_TEST); one(null, w, h, 1, 0);
      },
      // which thread is under the finger? x, y from -1 to 1
      pick(x, y) { const s = 400, m = mul(new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1, 0, -x * s, -y * s, 0, 1]), cam.PV); gl.bindFramebuffer(gl.FRAMEBUFFER, pkF); gl.viewport(0, 0, 1, 1); gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(pick.p); bind(pick, { P: P[0].t }); me.grid(pick, m, 1); const o = new Float32Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, o); if (!o[3]) return null; gl.bindFramebuffer(gl.FRAMEBUFFER, P[0].f); const q = new Float32Array(4); gl.readPixels(Math.min(N - 1, o[0] * N | 0), Math.min(N - 1, o[1] * N | 0), 1, 1, gl.RGBA, gl.FLOAT, q); return { u: o[0], v: o[1], x: q[0], y: q[1], z: q[2] }; },
      ray(x, y) { const m = cam.IV, w = m[3] * x + m[7] * y + m[11] + m[15], p = [0, 1, 2].map(i => (m[i] * x + m[4 + i] * y + m[8 + i] + m[12 + i]) / w - cam.eye[i]); return norm(p); }
    };
    return me;
  };
})();
