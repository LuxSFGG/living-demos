/* zip.js - the coat: cloth with a world printed on it, its lining, the brass teeth, the slider, and the light that comes out of the gap.
   Measures: half the height of the screen is 1, the zip hangs at x = 0, the sheet at z = 0, the eye at z = 3.2. A closed sheet fills the screen exactly. */
(() => {
  'use strict';
  const HEAD = `precision highp float;precision highp int;precision highp sampler2D;uniform vec4 uS;uniform vec4 uW;`;                                            // uS: half width, sway x, sway y, time; uW: margin of the pictures, haste, -, -
  const NOISE = `float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
  const PROJ = `vec4 proj(vec3 p){p.xy+=uS.yz*p.z;float w=(3.2-p.z)/3.2;return vec4(p.x/uS.x,p.y,-p.z*.2*w,w);}`;
  // the cloth. uR: for 33 heights: gap to the left, gap to the right, how far the edge rolls back, room for the teeth ; uZ: depth of the sheet
  const CLOTH = `uniform vec4 uR[33];uniform float uZ;
  vec4 gap(float y){float k=clamp((1.2-y)/2.4*32.,0.,31.999);int i=int(k);float f=k-float(i);vec4 a=uR[max(i-1,0)],b=uR[i],c=uR[i+1],d=uR[min(i+2,32)];vec4 r=b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a)));return vec4(max(r.xy,0.),mix(b.zw,c.zw,f));}
  vec2 flat_(float u,float y,float g,float sd){float L=.42+1.25*g;float x=g+u-g*(1.-exp(-u/L));float q=u/(.15+.40*g);float ph=q*4.6+.9*sin(y*2.1+sd)+.5*sin(y*4.7+q),am=.115*min(g,1.1)*smoothstep(0.,1.1,q)*exp(-.30*q);
   float z=am*(sin(ph)+.35*sin(ph*2.17+1.3+y*3.))+.010*exp(-pow((u-.02)/.05,2.))+.0035*sin(y*31.+sd*1.3+2.*sin(y*9.))*exp(-u*11.)+.022*min(g,1.)*sin(uS.w*2.4+y*2.6-q*1.2)*smoothstep(0.,.5,g);return vec2(x,z);}
  vec3 cloth(vec2 m,float sd){float u=m.x,y=m.y;vec4 G=gap(y);float g=sd<0.?G.x:G.y;float uc=.40*G.z*smoothstep(.04,.75,g)+1e-4,pm=2.75*smoothstep(.03,.62,g)+1e-4;vec2 p;
   if(u<uc){vec2 e=flat_(uc,y,g,sd);float R=uc/pm,a=(uc-u)/R;p=vec2(e.x-R*sin(a),e.y+R*(1.-cos(a)));p=mix(flat_(u,y,g,sd),p,smoothstep(.02,.12,g));}else p=flat_(u,y,g,sd);
   float zz=uZ+p.y;return vec3(sd*(p.x+G.w),y-.10*g*exp(-u*2.)*.5,zz);}
  vec3 sheet(vec3 p){p.xy*=(3.2-uZ)/3.2;p.xy-=uS.yz*uZ;return p;}`;
  // a world as it is seen: the picture, and what moves in it
  const WORLD = NOISE + `uniform sampler2D uT;uniform int uI;
  vec3 world(vec2 s,float deep){float t=uS.w;vec2 uv=vec2(s.x/uS.x,s.y)*.5/uW.x+.5;if(uI==4)uv+=vec2(sin(s.y*7.+t*1.7),cos(s.x*6.+t*1.3))*.0016;float a=textureLod(uT,uv,0.).a;uv-=uS.yz*deep*(a<.82?a:.8)*.10*vec2(1./uS.x,1.);a=textureLod(uT,uv,0.).a;
   if(a>.93&&uI!=4){float k=clamp((.03-s.y)*1.6,.05,1.);uv+=vec2(sin(s.y*150./(.25+k)+t*2.4+3.*sin(s.x*9.+t)),.6*sin(s.x*24.+s.y*70./(.3+k)-t*2.))*.0011*k;}
   vec3 c=texture(uT,uv).rgb;c*=c*5.;
   if(uI==0&&a>.83&&a<.87){vec3 c2=textureLod(uT,uv+vec2(.0032,.0021),0.).rgb;float l=dot(c-c2*c2*5.,vec3(.33));c+=c*smoothstep(.10,.34,l)*step(.15,length(s-uW.zw))*1.5*(vn(s*23.+vec2(t*1.3,-t*.9))-.5);}
   if(a>.93&&uI<3){float gl=pow(vn(vec2(s.x*50.,s.y*170.)+vec2(t*.9,t*1.5))*vn(vec2(s.x*37.,s.y*140.)-vec2(t*1.1,-t)),3.);c+=c*gl*1.1;}
   if(uI==4){float an=atan(s.x-.4,1.5-s.y);float r=pow(vn(vec2(an*11.+t*.12,t*.10)),2.)*vn(vec2(an*31.-t*.16,3.));c+=vec3(.16,.34,.32)*r*smoothstep(-1.,1.1,s.y)*1.5;}
   return c;}`;
  const QV = HEAD + `layout(location=0) in vec2 a;out vec2 s;void main(){s=vec2(a.x*uS.x,a.y);gl_Position=vec4(a,.999,1.);}`;
  const BACK = HEAD + WORLD + `in vec2 s;out vec4 o;uniform vec4 uR[33];uniform float uDim;void main(){vec3 c=world(s,1.);float k=clamp((1.2-s.y)/2.4*32.,0.,31.999);int i=int(k);vec4 r=mix(uR[i],uR[i+1],fract(k));float g=s.x<0.?r.x:r.y;c*=mix(1.,smoothstep(.03,-.30,abs(s.x)-g),uDim*.24);o=vec4(c,1.);}`;
  const CV = HEAD + PROJ + CLOTH + `uniform float uSd;uniform ivec2 uN;out vec3 P,N;out vec2 M;
  void main(){int q=gl_VertexID/6,c=gl_VertexID%6;ivec2 g=ivec2(q%uN.x,q/uN.x)+ivec2(c==1||c==2||c==4?1:0,c==2||c==4||c==5?1:0);float k=float(g.x)/float(uN.x);M=vec2((k*.45+k*k*.55)*(uS.x+.42),1.2-2.4*float(g.y)/float(uN.y));
   vec3 a=cloth(M,uSd),b=cloth(M+vec2(.006,0),uSd),d=cloth(M+vec2(0,.012),uSd);N=normalize(cross(b-a,d-a))*uSd;P=sheet(a);gl_Position=proj(P);}`;
  // linings, one for each world
  const LINING = `vec3 lining(int i,vec2 m){if(i==0){vec3 c=vec3(.62,.035,.07);vec2 q=m*9.;q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5;float a=atan(f.y,f.x),r=length(f);float st=smoothstep(.02,-.02,r-.15*(.62+.38*cos(a*5.)));return mix(c,vec3(1.,.72,.25),st);}
   if(i==1){float k=smoothstep(.45,.55,abs(fract(m.y*4.5+m.x*4.5)-.5)*2.);return mix(vec3(1.,.70,.07),vec3(1.,.90,.62),k);}
   if(i==2){vec2 q=m*7.;vec2 f=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5);float l=smoothstep(.46,.49,max(f.x,f.y));return mix(vec3(.02,.32,.33),vec3(.93,.72,.30),l);}
   if(i==3){vec2 f=fract(m*5.);float a=step(.35,f.x)*step(f.x,.7),b=step(.35,f.y)*step(f.y,.7);vec3 c=mix(vec3(.70,.05,.07),vec3(.10,.03,.07),.5*(a+b));float l=max(step(abs(f.x-.12),.02),step(abs(f.y-.12),.02));return mix(c,vec3(1.,.86,.5),l*.8);}
   vec2 q=m*8.;q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5;float r=length(f+vec2(0,.5));return mix(vec3(1.,.36,.30),vec3(1.,.66,.52),smoothstep(.06,.0,abs(fract(r*3.2)-.5)-.36));}`;
  const CF = HEAD + WORLD + LINING + `in vec3 P,N;in vec2 M;out vec4 o;uniform float uSd,uOn_,uDeep,uTop;uniform vec4 uQ[33];uniform float uSh;uniform vec4 uP;uniform vec3 uIn,uKey;
  float gQ(float y,float x){float k=clamp((1.2-y)/2.4*32.,0.,31.999);int i=int(k);vec4 r=mix(uQ[i],uQ[i+1],fract(k));return x<0.?r.x:r.y;}
  void main(){vec3 n=normalize(N);vec3 v=normalize(vec3(-P.xy,3.2-P.z));bool in_=dot(n,v)<0.;if(in_)n=-n;vec3 L=normalize(vec3(-.42,.50,.80));float open=1.-n.z;float u=M.x;float uOn=uOn_*smoothstep(uTop-.05,uTop+.01,M.y);vec3 c,raw=vec3(0);float sat=0.;
   float yy=M.y;if(!in_){c=raw=world(vec2(uSd*M.x,yy),uDeep);float we=sin(M.x*520.)*sin(yy*520.);c*=1.+.045*we*uOn*smoothstep(.0,.25,open+.05);}else{c=lining(uI,vec2(M.x,yy));sat=1.;c=pow(c,vec3(2.2))*(.80+.14*sin(M.x*700.+yy*700.));}
   // the tape the teeth are sewn to, and its stitches
   float tp=smoothstep(.0505,.0480,u)*uOn;vec3 tc=uKey*.0+mix(vec3(.030,.034,.060),vec3(.075,.08,.13),step(.5,fract(yy*42.+abs(fract(u*42.)-.5)*1.6)));c=mix(c,tc*tc*2.2,tp);
   float st=smoothstep(.0022,.0008,abs(u-.0585))*step(.28,fract(yy*34.))*uOn;c=mix(c,vec3(.88,.62,.24),st*.85);c*=1.-.45*uOn*smoothstep(.007,.0,abs(u-.0515))*(1.-tp);
   float d=dot(n,L)/L.z,amb=.34;float lit=amb+(1.-amb)*clamp(d,0.,1.5);c*=pow(lit,1.55);
   vec3 h=normalize(L+v);float s=pow(max(dot(n,h),0.),sat>.5?26.:44.);c+=uKey*uKey*.06*pow(1.-max(dot(n,v),0.),3.)*smoothstep(.02,.2,open);c+=(sat>.5?.30:.10)*s*uKey*smoothstep(.02,.2,open)*(sat>.5?c+.12:vec3(1.));
   // what shines out of the gap, on everything that is turned towards it
   float gl=max(0.,dot(n,normalize(vec3(-P.x*1.0,.05,-.10))));float fall=exp(-max(0.,abs(P.x)-.25)*1.1);c+=uIn*uIn*(c*2.2+.05)*gl*fall*smoothstep(.02,.4,abs(P.x))*1.15;
   c*=1.-.55*smoothstep(.015,-.13,P.z-uP.w);
   if(uSh>0.){float g=gQ(P.y,P.x);c*=mix(1.,.40+.60*smoothstep(.03,-.11,abs(P.x)-g),uSh);}
   // the slider's own shadow
   vec2 q=(P.xy-uP.xy-vec2(.026,-.035))/1.22;float w=.055+.035*smoothstep(-.05,.1,q.y);float b=length(max(abs(q-vec2(0,.0))-vec2(w,.085),0.));vec2 t=q-vec2(0,-.09);float ca=cos(uP.z),sa=sin(uP.z);t=vec2(ca*t.x-sa*t.y,sa*t.x+ca*t.y);float b2=length(max(abs(t-vec2(0,-.17))-vec2(.03,.15),0.));c*=1.-.62*uOn*exp(-pow(min(b,b2)/.030,2.));
   if(!in_&&uOn<1.)c=mix(raw,c,uOn);o=vec4(c,1.);}`;
  const ENV = `vec3 env(vec3 r,vec3 key,vec3 inn){float y=r.y*.5+.5;vec3 c=mix(vec3(.05,.04,.045),key*.9+.08,smoothstep(.35,.95,y));c+=key*1.7*smoothstep(.10,.0,abs(r.x*.55+r.y*.35-.46))*step(0.,r.z);c+=vec3(.9)*smoothstep(.93,.99,dot(r,normalize(vec3(-.42,.62,.68))))*2.2;c+=inn*smoothstep(.1,.9,-r.y)*.55;return c;}`;
  const TV = HEAD + PROJ + CLOTH + `uniform float uSp,uGrow;layout(location=0) in vec3 a;layout(location=1) in vec3 n;out vec3 P,N,l;
  void main(){int i=gl_InstanceID/2;float sd=(gl_InstanceID&1)==0?-1.:1.;float y=1.19-(float(i)+(sd>0.?.5:0.))*uSp;float k=clamp(uGrow-float(i)*2.-(sd>0.?1.:0.),0.,1.);vec3 p=cloth(vec2(0,y),sd),du=normalize(p-cloth(vec2(.012,y),sd)),dy=normalize(cloth(vec2(0,y+.008),sd)-p);vec3 nz=normalize(cross(du,dy))*(sd<0.?1.:-1.);dy=cross(nz,du)*(sd<0.?1.:-1.);
   float b=k<1.?1.+1.4*(1.-k):1.;vec3 q=a*vec3(1.,uSp/.042,1.)*(k<=0.?0.:b);P=sheet(p+du*q.x+dy*q.y+nz*(q.z+.05*(1.-k)));N=normalize(du*n.x+dy*n.y+nz*n.z);l=a;gl_Position=k<=0.?vec4(2,2,2,1):proj(P);}`;
  const TF = HEAD + ENV + NOISE + `in vec3 P,N,l;out vec4 o;uniform vec3 uKey,uIn;uniform vec4 uQ[33];uniform float uSh;void main(){vec3 n=normalize(N),v=normalize(vec3(-P.xy,3.2-P.z)),r=reflect(-v,n);vec3 b=vec3(1.,.70,.30);vec3 c=b*env(r,uKey,uIn);c*=.55+.45*smoothstep(-.012,.012,l.z);c+=b*uKey*.35*max(dot(n,normalize(vec3(-.42,.5,.8))),0.);
   if(uSh>0.){float k=clamp((1.2-P.y)/2.4*32.,0.,31.999);int i=int(k);vec4 q=mix(uQ[i],uQ[i+1],fract(k));c*=mix(1.,.40+.60*smoothstep(.03,-.11,abs(P.x)-(P.x<0.?q.x:q.y)),uSh);}o=vec4(pow(max(c,0.),vec3(2.5))*1.25,1.);}`;
  // the slider, worked out ray by ray in its own small window
  const SV = HEAD + PROJ + `layout(location=0) in vec2 a;uniform vec4 uP;uniform float uK;out vec2 q;void main(){q=vec2(a.x*.34,a.y*.43-.17);gl_Position=proj(vec3(uP.xy*(3.2-uP.w)/3.2-uS.yz*uP.w+q*uK,uP.w+.09));}`;
  const SF = HEAD + ENV + `in vec2 q;out vec4 o;uniform vec4 uP,uH;uniform vec3 uKey,uIn;uniform float uK;                                                   // uP: place, swing, depth; uH: lift, badge
  float rb(vec3 p,vec3 b,float r){vec3 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
  float shield(vec2 p){p.x=abs(p.x);float a=length(p-vec2(clamp(p.x,0.,.052),.072))-.040;vec2 e=vec2(.052,.072),f=vec2(.022,-.082),k=f-e;float t=clamp(dot(p-e,k)/dot(k,k),0.,1.);float b=length(p-e-k*t)-mix(.040,.034,t);bool in_=p.x<mix(.052,.022,clamp((.072-p.y)/.154,0.,1.))&&p.y<.072&&p.y>-.082;float c=length(p-vec2(clamp(p.x,0.,.022),-.082))-.034;float d=min(a,min(b,c));return in_?min(d,-.034):d;}
  vec3 pull(vec3 p){p-=vec3(0,-.052,.098);float a=uP.z,c=cos(a),s=sin(a);p.xy=vec2(c*p.x-s*p.y,s*p.x+c*p.y);float b=uH.x;c=cos(b);s=sin(b);p.yz=vec2(c*p.y+s*p.z,-s*p.y+c*p.z);return p;}
  float map(vec3 p){float sh=shield(p.xy);float dz=abs(p.z-.036-.010*smoothstep(-.0,-.05,sh))-.011;float d=length(max(vec2(sh,dz),0.))+min(max(sh,dz),0.)-.006;d=max(d,-(length(vec2(abs(sh+.024),p.z-.056))-.0045));                                            // plate with a groove
   d=min(d,max(length(vec2(abs(sh+.004),(p.z-.012)*.55))-.011,-.03-p.y*0.));
   vec3 b=p-vec3(0,-.004,.052);float ar=length(vec2(length(b.yz*vec2(.82,1.))-.046,b.x*.62))-.0125;ar=max(ar,-b.z-.012);d=smin(d,ar,.012);
   vec3 t=pull(p);vec2 r=t.xy-vec2(0,-.024);float ring=length(vec2(length(r*vec2(1.,.86))-.029,t.z))-.0085;float w=.040+.012*smoothstep(-.09,-.27,t.y);vec2 k=vec2(abs(t.x),t.y+.185);vec2 e=vec2(max(k.x-w+.030,0.),max(abs(k.y)-.128+.030,0.));float pl=length(e)-.030;
   float hole=length((t.xy-vec2(0,-.083))*vec2(.62,1.))-.0135;float moon=max(length(t.xy-vec2(0,-.248))-.036,-(length(t.xy-vec2(.016,-.238))-.031));pl=max(pl,-min(hole,moon));float pz=abs(t.z)-.0065;float pd=length(max(vec2(pl,pz),0.))+min(max(pl,pz),0.)-.0045;pd=max(pd,-(length(vec2(abs(pl+.011),abs(t.z)-.0115))-.0035));
   return min(d,min(ring,pd));}
  void main(){vec3 e=vec3(0.,0.,3.2/uK),ro=vec3(q,.16);vec3 off=vec3(uP.xy*(3.2-uP.w)/3.2/uK,0.);vec3 rd=normalize(vec3(q+off.xy,.0)-vec3(0,0,(3.2-uP.w)/uK));float t=0.,mn=1.,d=0.;bool hit=false;for(int i=0;i<64;i++){d=map(ro+rd*t);mn=min(mn,d);if(d<.0005){hit=true;break;}t+=d*.9;if(t>.24)break;}
   float px=fwidth(q.x)*1.1;float al=hit?1.:smoothstep(px,0.,mn);if(al<.02)discard;vec3 p=ro+rd*min(t,.2);vec2 k=vec2(.0012,-.0012);vec3 n=normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));
   float ao=clamp(.35+map(p+n*.012)/.012*.4+map(p+n*.035)/.035*.35,0.,1.);vec3 L=normalize(vec3(-.42,.50,.80));float sh=1.;for(float s=.012;s<.10;s+=.012)sh=min(sh,.25+.75*clamp(map(p+L*s)*9./s*.5+.5,0.,1.));
   vec3 r=reflect(rd,n);vec3 b=mix(vec3(1.,.70,.30),vec3(1.,.80,.46),.4);vec3 c=b*env(r,uKey,uIn)*ao;c+=b*uKey*.55*max(dot(n,L),0.)*sh*ao;c+=vec3(1.,.95,.85)*pow(max(dot(r,L),0.),60.)*sh*1.4*max(max(uKey.r,uKey.g),uKey.b);c=mix(c*vec3(.55,.42,.35),c,smoothstep(.35,.85,ao));c=pow(max(c,0.),vec3(2.5))*1.15;o=vec4(c*al,al);}`;
  // light out of the gap, laid over everything
  const GF = HEAD + NOISE + `in vec2 s;out vec4 o;uniform vec4 uR[33];uniform vec4 uP;uniform vec3 uIn;uniform float uA;void main(){float k=clamp((1.2-s.y)/2.4*32.,0.,31.999);int i=int(k);vec4 r=mix(uR[i],uR[i+1],fract(k));float g=s.x<0.?r.x:r.y,d=max(0.,abs(s.x)-g);float up=smoothstep(-.03,.12,s.y-uP.y);vec2 e=s-vec2(uP.x,uP.y-.02);float l=length(e),an=atan(e.x,e.y);float ra=pow(vn(vec2(an*9.,uS.w*.55)),2.)*.8+pow(vn(vec2(an*23.,uS.w*.8+7.)),3.)*.9;
   float nar=exp(-g*2.6);float a=up*(exp(-d*15.)*.30+exp(-d*4.)*.08)*smoothstep(0.,.02,g+.004)+ra*exp(-l*1.5)*.42*smoothstep(1.75,.5,abs(an))*smoothstep(.0,.10,l)*nar;a+=.55*exp(-l*l*210.)*nar;a*=smoothstep(-.02,.10,g+.03)*uA*mix(.07,1.,smoothstep(-.03,.01,abs(s.x)-g));o=vec4(uIn*uIn*a*(.55+a),0.);}`;

  // a brass tooth: a bevelled bar with a head, some forty triangles
  function tooth() { const o = [], S = [[-.024, .0072, .0085], [.010, .0078, .0095], [.018, .0125, .0125], [.031, .0125, .0125], [.038, .0070, .0070]], R = 8, at = (i, j) => { const [x, y, z] = S[i], a = (j + .5) / R * 6.2832, k = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 5) + Math.pow(Math.abs(Math.sin(a)), 5), .2); return [x, y * k * Math.cos(a), z * k * Math.sin(a) + .004]; };
    const nrm = (a, b, c) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; return n.map(v => v / l); };
    const tri = (a, b, c) => { const n = nrm(a, b, c); for (const p of [a, b, c]) o.push(...p, ...n); };
    for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < R; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); tri(a, d, c); tri(a, c, b); }
    for (let j = 1; j < R - 1; j++) tri(at(4, 0), at(4, j), at(4, j + 1)); return new Float32Array(o); }

  window.Zip = gl => {
    const srcs = { back: [QV, BACK], cloth: [CV, CF], teeth: [TV, TF], slide: [SV, SF], glow: [QV, GF] }, pr = {}, T = tooth(), tn = T.length / 6;
    const empty = gl.createVertexArray(), tv = gl.createVertexArray(); gl.bindVertexArray(tv); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, T, gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    const qv = gl.createVertexArray(); gl.bindVertexArray(qv); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    let N = [84, 72]; const fine = v => { N = v ? [150, 130] : [84, 72]; };
    const use = (k, f) => { const p = pr[k]; gl.useProgram(p.p); gl.uniform4f(p.u.uS, f.A, f.sx, f.sy, f.t); if (p.u.uW) gl.uniform4f(p.u.uW, f.margin, 0, f.moon[0], f.moon[1]); return p.u; };
    const tex = (u, t) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u.uT, 0); };
    return { srcs, pr, qv, empty, fine, HEAD, PROJ, NOISE, ENV,
      back(f, w, t, rows) { const u = use('back', f); tex(u, t); gl.uniform1i(u.uI, w); gl.uniform4fv(u.uR, rows || ZERO); gl.uniform1f(u.uDim, rows ? 1 : 0); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(qv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); },
      // l: one sheet { w, z, rows, on (0..1 zip is there), grow (teeth), s (slider), swing, lift, inn, key }, outer: the sheet in front of it
      sheet(f, l, t, outer) {
        let u = use('cloth', f); tex(u, t); gl.uniform1i(u.uI, l.w); gl.uniform4fv(u.uR, l.rows); gl.uniform1f(u.uZ, l.z); gl.uniform2i(u.uN, N[0], N[1]); gl.uniform1f(u.uOn_, l.on); gl.uniform1f(u.uTop, 1.19 - l.grow / 2 * .042); gl.uniform1f(u.uDeep, l.deep || 0); gl.uniform4fv(u.uQ, outer ? outer.rows : ZERO); gl.uniform1f(u.uSh, outer ? 1 : 0); gl.uniform4f(u.uP, l.sx || 0, l.on > .5 ? l.s + (l.sd || 0) : 9, l.swing, l.z); gl.uniform3fv(u.uIn, l.inn); gl.uniform3fv(u.uKey, l.key);
        gl.bindVertexArray(empty); for (const s of [-1, 1]) { gl.uniform1f(u.uSd, s); gl.drawArrays(gl.TRIANGLES, 0, N[0] * N[1] * 6); }
        if (l.grow > 0) { u = use('teeth', f); gl.uniform4fv(u.uR, l.rows); gl.uniform1f(u.uZ, l.z); gl.uniform1f(u.uSp, .042); gl.uniform1f(u.uGrow, l.grow); gl.uniform4fv(u.uQ, outer ? outer.rows : ZERO); gl.uniform1f(u.uSh, outer ? 1 : 0); gl.uniform3fv(u.uKey, l.key); gl.uniform3fv(u.uIn, l.inn); gl.bindVertexArray(tv); gl.drawArraysInstanced(gl.TRIANGLES, 0, tn, 116); }
      },
      slider(f, l) { if (l.s < -1.5 || l.s + (l.sd || 0) > 1.7) return; const u = use('slide', f); gl.uniform4f(u.uP, l.sx || 0, l.s + (l.sd || 0), l.swing, l.z); gl.uniform4f(u.uH, l.lift || 0, 0, 0, 0); gl.uniform1f(u.uK, f.big); gl.uniform3fv(u.uKey, l.key); gl.uniform3fv(u.uIn, l.inn); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(qv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); },
      glow(f, l, a) { if (a < .01) return; const u = use('glow', f); gl.uniform4fv(u.uR, l.rows); gl.uniform4f(u.uP, l.sx || 0, l.s, 0, 0); gl.uniform3fv(u.uIn, l.inn); gl.uniform1f(u.uA, a); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(qv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); } };
  };
  const ZERO = new Float32Array(132);
})();
