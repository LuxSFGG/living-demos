/* scene.js - the graphics card. The street is drawn three times: as you see it, upside down (that is what the wet ground shows), and what swims under the ground.
   The ground lays the last two over each other, bent by a small running wave sheet. All light on walls and ground comes from the tubes themselves. */
const Scene = (() => {
  'use strict';
  const NL = 16, NS = 12, GW = 256, GH = 144, SEG = 9000, FS = 11;
  const HEAD = `precision highp float;precision highp int;precision highp sampler2D;
`, NOISE = `float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(.8,.6,-.6,.8)*p*2.03+7.1;a*=.5;}return s;}
`, LIGHT = `uniform vec4 Lp[${NL}];uniform vec3 Lc[${NL}];uniform int nl;uniform vec3 eye;
vec3 lit(vec3 p,vec3 n,float sp,out vec3 gl){vec3 s=vec3(0);gl=vec3(0);vec3 v=normalize(eye-p);for(int i=0;i<nl;i++){vec3 d=Lp[i].xyz-p;float r=dot(d,d);vec3 l=d*inversesqrt(r);float a=1./(r+Lp[i].w);s+=Lc[i]*max(dot(n,l)*.85+.15,0.)*a;gl+=Lc[i]*pow(max(dot(n,normalize(l+v)),0.),sp)*a;}return s;}
`, SKY = `uniform float t;vec3 sky(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(.150,.050,.115),vec3(.030,.022,.085),1.-exp(-h*5.));c=mix(c,vec3(.006,.008,.032),1.-exp(-h*1.9));float k=fb(d.xy/(h*.7+.35)*2.2+vec2(t*.008,3.));return c*(.72+.75*k*k*1.5);}
`;
  // ---- boxes: everything that is built
  const V_BOX = HEAD + `layout(location=0) in vec3 q;layout(location=1) in vec3 n;layout(location=2) in vec3 c;layout(location=3) in vec3 h;layout(location=4) in vec4 m;layout(location=5) in vec2 r;uniform mat4 VP;out vec3 P,N,L;flat out vec4 I;flat out vec3 Hh;
void main(){vec3 o=q*h;L=o;o.y-=(o.z+h.z)*r.y;float cs=cos(r.x),sn=sin(r.x);mat2 R=mat2(cs,sn,-sn,cs);o.xy=R*o.xy;P=c+o;N=n;if(r.y>0.&&abs(n.y)>.5)N=normalize(vec3(0,n.y,n.y*r.y));N.xy=R*N.xy;I=m;Hh=h;gl_Position=VP*vec4(P,1.);}`;
  // m: material, colour (hue number), seed, on
  const F_BOX = HEAD + `in vec3 P,N,L;flat in vec4 I;flat in vec3 Hh;out vec4 o;uniform float side,dim;uniform vec3 tint[8];` + LIGHT + NOISE + SKY + `
vec3 room(vec2 uv,vec2 sz,vec3 rd,float sd,float on,float shop){ // a real room behind the glass: uv from its lower left corner in metres
 float D=shop>.5?3.2:2.4;vec3 p=vec3(uv,0.),k=(step(0.,rd)*vec3(sz,0.)+(1.-step(0.,rd))*vec3(0.,0.,-D)-p)/rd;k.z=-D/min(rd.z,-1e-3);float a=min(min(max(k.x,0.),max(k.y,0.)),k.z);vec3 h=p+rd*a;vec3 w=mix(vec3(1.,.55,.24),vec3(1.,.72,.42),hs(vec2(sd,3.)));if(hs(vec2(sd,8.))>.8)w=vec3(.35,.6,1.);vec3 c;
 vec3 lp=vec3(sz.x*(.3+.4*hs(vec2(sd,1.))),sz.y*.86,-D*.5);float li=1.1/(.35+dot(h-lp,h-lp));
 if(a==k.z){c=vec3(.62,.5,.4)*(.6+.4*hs(vec2(sd,5.)));vec2 g=h.xy;if(shop>.5){float sh=smoothstep(.03,.0,abs(fract(g.y*1.9)-.5)-.44);vec2 q=vec2(floor(g.x*7.),floor(g.y*1.9));float it=step(.16,abs(fract(g.x*7.)-.5)*-1.+.62)*step(fract(g.y*1.9),.25+.55*hs(q+sd));c=mix(c*.5,.25+.75*vec3(hs(q),hs(q+3.),hs(q+7.)),it*.75);c*=.55+.45*sh;}else{vec2 f=(g-vec2(sz.x*(.35+.3*hs(vec2(sd,2.))),sz.y*.62))/vec2(.28,.2);c=mix(c,vec3(.36,.30,.24),step(max(abs(f.x),abs(f.y)),1.));}}
 else if(a==k.y)c=rd.y>0.?vec3(.8,.72,.62):vec3(.25,.14,.08);else c=vec3(.5,.36,.28);
 c*=w*li*on;c+=w*on*.55*smoothstep(.13,.05,length((h-lp).xy*vec2(1.,1.4))*step(abs(h.z+D*.5),D));
 return c;}
void main(){vec3 n=normalize(N);if(side*P.y<0.&&side<0.)discard;int m=int(I.x+.5);vec3 rd=normalize(P-eye);float sd=I.z,D=distance(P,eye);vec3 al=vec3(.1),em=vec3(0);float sp=24.,ks=.15;
 vec2 u=abs(n.z)>.5?vec2(P.x,P.y):abs(n.x)>.5?vec2(P.z,P.y):P.xz;float g=fb(u*vec2(1.7,.5)+sd*9.),fw=fwidth(u.y)+fwidth(u.x);
 vec3 T=tint[int(I.y+.5)&7];
 if(m==0){vec2 b=u/vec2(.30,.10);float rw=floor(b.y);b.x+=.5*mod(rw,2.);vec2 id=vec2(floor(b.x),rw),f=fract(b);vec2 e=min(f,1.-f)*vec2(.30,.10);float mo=1.-smoothstep(.004,.012+fw*.5,min(e.x,e.y));mo*=smoothstep(.09,.02,fw);float r=hs(id+sd);al=T*(.55+.75*r)*(.6+.75*g);al=mix(al,vec3(.10,.09,.085),mo*.7);n=normalize(n+vec3((hs(id+1.7)-.5)*.22,(hs(id+4.1)-.5)*.22,0.)*smoothstep(.09,.02,fw));ks=.30*(1.-mo);sp=18.;}
 else if(m==1){al=T*(.65+.55*g)*(.9+.1*vn(u*30.));ks=.2;}
 else if(m==2||m==6){vec2 p=L.xy+Hh.xy,z=Hh.xy*2.;vec3 r=normalize(vec3(rd.xy,min(rd.z,-.12)));em=room(p,z,r,sd,I.w,m==6?1.:0.);if(m==2){float cu=smoothstep(.0,.03,abs(p.x-z.x*.5)-z.x*(.14+.22*hs(vec2(sd,4.))));vec3 cc=vec3(.75,.42,.22)*(.72+.28*sin(p.x*46.+sin(p.y*3.)))*I.w*.42*(.5+.7*p.y/z.y);em=mix(em,cc,cu*.88);if(hs(vec2(sd,6.))>.72)em=mix(em,cc*vec3(.9,.8,.7),step(z.y*(.35+.4*hs(vec2(sd,9.))),p.y));}
  al=vec3(.004);vec3 rr=reflect(rd,n);float fr=.05+.5*pow(1.-abs(dot(rd,n)),4.);em=em*.62+vec3(.05,.03,.09)*fr*2.;vec2 b=min(p,z-p);em*=smoothstep(.0,.07,min(b.x,b.y))*.8+.2;ks=1.4;sp=220.;}
 else if(m==3){al=T*(.8+.3*g);ks=.75;sp=60.;}
 else if(m==4){float s=sin(P.y*70.);al=T*(.5+.35*g);n=normalize(n+vec3(0,cos(P.y*70.)*.5,0));ks=.5;sp=30.;al*=.75+.25*s;}
 else if(m==5){float s=smoothstep(-.1,.1,sin((L.x+Hh.x)*3.14159/.28));al=mix(T,vec3(.72,.66,.58),s)*.55*(.8+.3*g);ks=.12;}
 else if(m==7){al=T*.8*(.7+.5*g);ks=.2;}
 else if(m==8){vec2 p=(L.xy+Hh.xy)/vec2(.62,.85),id=floor(p),f=fract(p);float w=step(.25,f.x)*step(f.x,.75)*step(.25,f.y)*step(f.y,.78)*step(.70,hs(id+sd*7.))*step(.5,n.z);em=mix(vec3(1.,.55,.25),vec3(.5,.7,1.),step(.8,hs(id+sd+4.)))*w*.16*(.4+hs(id+9.));al=vec3(.012,.012,.02);float k=1.-exp(-(-P.z)*.022);o=vec4(mix(em+vec3(.012,.010,.024),sky(normalize(vec3(rd.x,max(rd.y,.02),rd.z))),k*.86),1.);return;}
 else if(m==9){em=T*I.w;al=T*.1;}
 vec3 gl;vec3 E=lit(P,n,sp,gl);
 float ao=.45+.55*smoothstep(0.,1.4,P.y);vec3 amb=dim*vec3(.030,.024,.060)*(.55+.45*n.y)+vec3(.030,.014,.012)*smoothstep(5.,0.,P.y);
 vec3 c=al*(E+amb*2.4)*ao+gl*ks*(m==2||m==6?.35:.12)*(.5+.8*g)+em;
 o=vec4(c,1.);}`;
  const V_FULL = HEAD + `out vec2 uv;void main(){uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(uv*2.-1.,.99999,1.);}`;
  const F_SKY = HEAD + `in vec2 uv;out vec4 o;uniform mat4 iVP;uniform vec3 eye;` + NOISE + SKY + `void main(){vec4 a=iVP*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);o=vec4(sky(vec3(d.x,abs(d.y),d.z)),1.);}`;
  // ---- tubes: one quad per short piece, round ends, brightest wins, so joints never show
  const V_TUBE = HEAD + `layout(location=0) in vec2 q;layout(location=1) in vec4 A;layout(location=2) in vec4 B;layout(location=3) in vec3 C;uniform mat4 VP;uniform vec2 res;uniform float side;out vec2 X;flat out vec2 LR;flat out vec4 G;out float wy;
void main(){vec4 a=VP*vec4(A.xyz,1.),b=VP*vec4(B.xyz,1.);if(a.w<.15||b.w<.15||(side*A.y<-.3&&side*B.y<-.3)){gl_Position=vec4(2,2,2,1);return;}
 vec2 pa=a.xy/a.w*res*.5,pb=b.xy/b.w*res*.5,d=pb-pa;float l=length(d);d=l>1e-4?d/l:vec2(1,0);float k=VP[1][1]==0.?1.:length(vec3(VP[0][1],VP[1][1],VP[2][1]))*res.y*.5,R=A.w*k/mix(a.w,b.w,.5),g=B.w;if(R<1.05){g*=R/1.05;R=1.05;}
 float e=R+1.2;vec2 s=vec2(q.x>0.?l+e:-e,q.y*e);X=s;LR=vec2(l,R);G=vec4(C,g);float u=clamp(l>0.?s.x/l:0.,0.,1.);vec4 c=q.x>0.?b:a;wy=q.x>0.?B.y:A.y;vec2 p=pa+d*s.x+vec2(-d.y,d.x)*s.y;gl_Position=vec4(p/(res*.5)*c.w,c.zw);gl_Position.z-=.0006*c.w;}`;
  const F_TUBE = HEAD + `in vec2 X;flat in vec2 LR;flat in vec4 G;in float wy;out vec4 o;uniform float side,sink;void main(){if(wy*side<0.)discard;float d=length(vec2(X.x-clamp(X.x,0.,LR.x),X.y)),s=d/LR.y,c=clamp(LR.y-d+.6,0.,1.);if(c<=0.)discard;
 float core=smoothstep(.95,.1,s);vec3 k=G.rgb*(1.15+1.1*core)+(G.rgb*.35+.45)*core*core*1.25;k*=G.w;if(sink>0.){float z=max(-wy,0.);k*=exp(-z*vec3(.34,.24,.16))*.72;}o=vec4(k*c,1.);}`;
  // ---- the ground
  const V_GR = HEAD + `out vec3 P;uniform mat4 VP;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);P=vec3(mix(-60.,60.,q.x),0.,mix(-30.,26.,q.y));gl_Position=VP*vec4(P,1.);}`;
  const F_GR = HEAD + `in vec3 P;out vec4 o;uniform sampler2D mir,bel,wav;uniform vec2 px;uniform float hz;` + LIGHT + NOISE + SKY + `
void main(){vec2 w=vec2((P.x+16.)/32.,(P.z+1.)/18.);vec2 e=vec2(1./${GW}.,1./${GH}.);float D=distance(P,eye);vec3 rd=(P-eye)/D;
 float inn=smoothstep(0.,.04,w.x)*smoothstep(1.,.96,w.x)*smoothstep(0.,.02,w.y);vec4 h=texture(wav,w)*inn;vec2 g=vec2(texture(wav,w+vec2(e.x,0)).x-texture(wav,w-vec2(e.x,0)).x,texture(wav,w+vec2(0,e.y)).x-texture(wav,w-vec2(0,e.y)).x)*4.*inn;g/=1.+length(g)*1.1;
 float wet=clamp(h.z,0.,1.),fx=fwidth(P.z)+fwidth(P.x);
 vec2 s=vec2(0);{vec2 q=P.xz;float a=t;s+=vec2(cos(q.x*2.1+q.y*.7+a*1.7),cos(q.y*2.7-q.x*.9+a*1.3))*.020;s+=vec2(cos(q.x*4.7-q.y*2.3-a*2.6),cos(q.y*5.1+q.x*1.9+a*2.2))*.016;s+=(vec2(vn(q*6.+a*.8),vn(q*6.+9.-a*.7))-.5)*.05;}
 float pd=fb(P.xz*vec2(.34,.55)+3.1),pud=smoothstep(.42,.54,pd+.10*smoothstep(3.4,1.8,P.z)*step(1.9,P.z)),film=max(pud,smoothstep(.02,.5,wet));
 vec2 gr=(vec2(vn(P.xz*60.),vn(P.xz*60.+31.))-.5)*smoothstep(.05,.008,fx);
 vec2 n=g*(.35+.65*film)+s*wet+gr*.32*(1.-film);
 // tarmac: chippings, patches, a kerb, two yellow lines; under water they swim
 vec2 q=P.xz-n*.55*film;float a1=vn(q*vec2(48.)),a2=vn(q*21.),far=smoothstep(.09,.01,fx);vec3 al=vec3(.050,.050,.056)*(.55+.9*mix(.5,a1*a2*1.7,far))*(.65+.7*fb(q*.8));
 float yl=max(1.-smoothstep(.055,.055+fx,abs(q.y-6.55)),1.-smoothstep(.055,.055+fx,abs(q.y-6.85)));al=mix(al,vec3(.52,.34,.05)*(.55+.6*a2),yl*.85*smoothstep(.22,.5,vn(q*9.)+.25));
 float kb=1.-smoothstep(1.86,1.88,q.y);vec2 sl=abs(fract(q/vec2(1.5,1.88))-.5)*vec2(1.5,1.88);float jt=1.-smoothstep(.0,.02+fx,min(.75-sl.x,.94-sl.y));al=mix(al,vec3(.12,.115,.11)*(.6+.6*fb(q*2.))*(1.-.6*jt),kb);al=mix(al,vec3(.17),smoothstep(.09+fx,.07,abs(q.y-1.95))*.8);
 {float zc=smoothstep(.05,.03,abs(length(q-vec2(5.2,8.6))-.44))+step(length(q-vec2(5.2,8.6)),.41)*(.4+.6*step(.5,fract(q.x*7.))*step(.5,fract(q.y*7.)));al=mix(al,vec3(.10,.10,.11),clamp(zc,0.,1.)*.7);}
 al*=mix(1.,.55,film);vec3 nn=normalize(vec3(-n.x*2.4-gr.x*1.4,1.,-n.y*2.4-gr.y*1.4)),gl;vec3 E=lit(P,nn,70.,gl);vec3 c=al*(E*1.35+vec3(.02,.016,.045));c+=gl*.05*(1.-film*.7)*(.4+1.6*a1*a1);
 vec2 uv=gl_FragCoord.xy*px;float cosv=-rd.y,F=mix(.30,.50,film)+.50*pow(1.-cosv,4.)*mix(.55,1.,film);
 vec2 off=vec2(n.x*.55,n.y*.42+abs(n.x)*.05)*vec2(1./max(px.y/px.x,1e-3)*1.,1.)*min(1.,7./D+.25);off.x*=1.;
 float sp=mix(.085,.006,film)*(6./(D+2.)+.4),lod=mix(3.1,.0,film);vec3 r=vec3(0);float W=0.;float jj=hs(gl_FragCoord.xy)-.5;
 for(int i=-3;i<=3;i++){float k=(float(i)+jj*.9*(1.-film))/3.,ww=1.-.72*abs(k);r+=min(textureLod(mir,clamp(uv+off+vec2(0.,k*sp),.002,.998),lod).rgb,vec3(6.))*ww;W+=ww;}r/=W;
 // what is under it: sharp where water stands, a glow through dry tarmac
 vec2 bo=off*.42;vec3 b0=textureLod(bel,clamp(uv+bo,.002,.998),0.).rgb,b2=textureLod(bel,uv+bo,2.6).rgb,b4=textureLod(bel,uv+bo*.5,4.6).rgb;
 r*=1.-.72*clamp(dot(b2,vec3(.6))+dot(b0,vec3(.3)),0.,1.)*film;c=c*(1.-F*.6)+r*F*mix(.95,1.12,film);
 vec3 deep=vec3(.002,.016,.028)*(1.+1.2*vn(P.xz*1.3+t*.3))+E*vec3(.008,.013,.016);c=mix(c,c*.42+deep,wet*.62);
 c+=b0*mix(.10,1.05,film)+b2*mix(.40,.10,film)+b4*mix(.6,.34,film);
 // light caught on the backs of the waves
 float cr=clamp(h.x*2.2,0.,1.)*wet;c+=E*cr*.05;
 float k=1.-exp(-max(D-20.,0.)*.03);c=mix(c,sky(vec3(rd.x,.02,rd.z)),k);o=vec4(c,1.);}`;
  const F_SIM = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D wav;uniform vec4 S[${NS}];uniform vec4 Q[${NS}];uniform int ns;uniform float dt,keep;
void main(){vec2 e=vec2(1./${GW}.,1./${GH}.);vec4 c=texture(wav,uv),l=texture(wav,uv-vec2(e.x,0)),r=texture(wav,uv+vec2(e.x,0)),d=texture(wav,uv-vec2(0,e.y)),u=texture(wav,uv+vec2(0,e.y));
 float lap=l.x+r.x+d.x+u.x-4.*c.x;c.y+=lap*.26;c.y*=.986;c.x=(c.x+c.y)*.9975;c.x+=lap*.02;float m=max(max(l.z,r.z),max(d.z,u.z));c.z=max(c.z-dt*keep,min(m-.035,1.6));c.z=mix(c.z,(l.z+r.z+d.z+u.z)*.25,.15);if(c.z<.004)c.z=0.;
 vec2 P=vec2(uv.x*32.-16.,uv.y*18.-1.);for(int i=0;i<ns;i++){vec2 q=P-S[i].xy;float a=dot(q,q)/(S[i].z*S[i].z);if(a<9.){float g=exp(-a);c.x+=S[i].w*g*(1.-a*Q[i].y);c.z=max(c.z,Q[i].x*smoothstep(1.8,.6,sqrt(a)));}}
 float ed=min(min(uv.x,1.-uv.x)*18.,min(uv.y+.02,1.-uv.y)*14.);c.xy*=mix(.93,1.,clamp(ed,0.,1.));o=vec4(clamp(c.xy,-2.,2.),c.z,0.);}`;
  // ---- glow and the last step
  const F_DN = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 e;uniform float first;void main(){vec3 c=texture(a,uv).rgb*4.;c+=texture(a,uv+e*vec2(-1,-1)).rgb*2.+texture(a,uv+e*vec2(1,-1)).rgb*2.+texture(a,uv+e*vec2(-1,1)).rgb*2.+texture(a,uv+e*vec2(1,1)).rgb*2.;c+=texture(a,uv+e*vec2(-2,0)).rgb+texture(a,uv+e*vec2(2,0)).rgb+texture(a,uv+e*vec2(0,2)).rgb+texture(a,uv+e*vec2(0,-2)).rgb;c/=16.;if(first>0.)c=max(c-.03,0.);o=vec4(c,1.);}`;
  const F_UP = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D a;uniform vec2 e;uniform float g;void main(){vec3 c=texture(a,uv).rgb*4.;c+=(texture(a,uv+vec2(e.x,0)).rgb+texture(a,uv-vec2(e.x,0)).rgb+texture(a,uv+vec2(0,e.y)).rgb+texture(a,uv-vec2(0,e.y)).rgb)*2.;c+=texture(a,uv+e).rgb+texture(a,uv-e).rgb+texture(a,uv+vec2(e.x,-e.y)).rgb+texture(a,uv+vec2(-e.x,e.y)).rgb;o=vec4(c/16.*g,1.);}`;
  const F_END = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D a,b;uniform float glow,dark;uniform vec2 res;` + NOISE + `
void main(){vec3 c=texture(a,uv).rgb+texture(b,uv).rgb*glow;vec2 q=uv-.5;c*=1.-dot(q,q)*.55;c*=1.18;float l=max(c.r,max(c.g,c.b));c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),smoothstep(1.5,7.,l)*.45);c=1.-exp(-c*1.15);c=pow(c,vec3(1./2.15));c=mix(c,c*c*(3.-2.*c),.35);c+=(hs(gl_FragCoord.xy)-.5)/220.;o=vec4(c*(1.-dark),1.);}`;

  return (canvas) => {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl) return null;
    const small = !!gl.getExtension('EXT_color_buffer_float'); if (!small && !gl.getExtension('EXT_color_buffer_half_float')) return null; const HDR = small ? gl.R11F_G11F_B10F : gl.RGBA16F;
    // all programs are handed over at once and fetched when the driver has finished with them, so nothing freezes meanwhile
    const par = gl.getExtension('KHR_parallel_shader_compile'), pr = (v, f) => { const p = gl.createProgram(), s = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, q]) => { const s = gl.createShader(t); gl.shaderSource(s, '#version 300 es\n' + q); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); return { p, s, u: null }; };
    const ready = () => { for (const k in P) { const q = P[k]; if (q.u) continue; if (par && !gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR)) return false; if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(k + ' ' + gl.getProgramInfoLog(q.p) + q.s.map(s => gl.getShaderInfoLog(s)).join(' ')); q.u = {}; for (let i = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(q.p, i); q.u[a.name.replace('[0]', '')] = gl.getUniformLocation(q.p, a.name); } if (!par) return false; } return true; };
    const P = { box: pr(V_BOX, F_BOX), sky: pr(V_FULL, F_SKY), tube: pr(V_TUBE, F_TUBE), gr: pr(V_GR, F_GR), sim: pr(V_FULL, F_SIM), dn: pr(V_FULL, F_DN), up: pr(V_FULL, F_UP), end: pr(V_FULL, F_END) };
    const vao = () => { const v = gl.createVertexArray(); gl.bindVertexArray(v); return v; }, buf = (d, u = gl.STATIC_DRAW, T = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(T, b); gl.bufferData(T, d, u); return b; }, attr = (i, n, s, o, d = 0) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, s * 4, o * 4); gl.vertexAttribDivisor(i, d); };
    const none = vao();
    // unit box
    const bx = vao(), V = []; for (const [n, u, v] of [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) V.push(n[0] + u[0] * a + v[0] * b, n[1] + u[1] * a + v[1] * b, n[2] + u[2] * a + v[2] * b, ...n);
    buf(new Float32Array(V)); attr(0, 3, 6, 0); attr(1, 3, 6, 3); let nb = 0; const bb = buf(new Float32Array(12)); attr(2, 3, 12, 0, 1); attr(3, 3, 12, 3, 1); attr(4, 4, 12, 6, 1); attr(5, 2, 12, 10, 1);
    const tv = vao(); buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); attr(0, 2, 2, 0); const tb = buf(SEG * FS * 4, gl.DYNAMIC_DRAW); attr(1, 4, FS, 0, 1); attr(2, 4, FS, 4, 1); attr(3, 3, FS, 8, 1);
    const tex = (w, h, f, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? floorLog(max(w, h)) : 1, f, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }, max = Math.max, floorLog = n => Math.min(8, Math.floor(Math.log2(n)) + 1);
    const fbo = (t, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (d) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); return f; }, rb = (w, h, f, s) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, f, w, h); return r; };
    const sim = [0, 1].map(() => { const t = tex(GW, GH, gl.RGBA16F); return { t, f: fbo(t) }; }); let si = 0; for (const s of sim) { gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
    let R = null, W = 0, H = 0;
    function resize(w, h) {
      if (w === W && h === H) return; if (R) { R.T.forEach(t => gl.deleteTexture(t)); R.B.forEach(b => gl.deleteRenderbuffer(b)); R.F.forEach(f => gl.deleteFramebuffer(f)); } W = w; H = h; const T = [], B = [], F = [], t = (...a) => { const x = tex(...a); T.push(x); return x; }, b = (...a) => { const x = rb(...a); B.push(x); return x; }, f = (...a) => { const x = fbo(...a); F.push(x); return x; };
      const s = Math.min(4, (gl.getInternalformatParameter(gl.RENDERBUFFER, HDR, gl.SAMPLES) || [0])[0] || 0), hw = w >> 1, hh = h >> 1; R = { T, B, F };
      const c = b(w, h, HDR, s), d = b(w, h, gl.DEPTH_COMPONENT24, s); R.ms = f(null, d); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); R.st = t(w, h, HDR); R.sf = f(R.st);
      R.mw = Math.round(w * .66); R.mh = Math.round(h * .66); R.mt = t(R.mw, R.mh, HDR, 1); R.mf = f(R.mt, b(R.mw, R.mh, gl.DEPTH_COMPONENT16, 0)); R.bt = t(R.mw, R.mh, HDR, 1); R.bf = f(R.bt);
      R.g = []; let x = hw, y = hh; for (let i = 0; i < 6 && x > 6 && y > 6; i++) { const q = t(x, y, HDR); R.g.push({ t: q, f: f(q), w: x, h: y }); x >>= 1; y >>= 1; }
    }
    const use = p => { gl.useProgram(p.p); return p.u; }, bind = (i, t, l) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(l, i); }, full = () => { gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const lights = (u, o) => { gl.uniform4fv(u.Lp, o.Lp); gl.uniform3fv(u.Lc, o.Lc); gl.uniform1i(u.nl, o.nl); };
    const tint = new Float32Array([.20, .075, .055, .13, .10, .115, .06, .14, .15, .30, .26, .22, .045, .05, .07, .40, .05, .06, .06, .17, .13, .11, .075, .15]);
    return {
      gl, NL, NS, ready, resize, size: () => [W, H],
      boxes(a) { gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); nb = a.length / 12; },
      // one step of the water: S = x, z, size, push; Q = how wet, hollow ring
      sim(S, Q, n, dt, keep) { gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); const u = use(P.sim), a = sim[si], b = sim[si ^= 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, GW, GH); bind(0, a.t, u.wav); gl.uniform4fv(u.S, S); gl.uniform4fv(u.Q, Q); gl.uniform1i(u.ns, n); gl.uniform1f(u.dt, dt); gl.uniform1f(u.keep, keep); full(); },
      dry() { for (const s of sim) { gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } },
      draw(o) {
        gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, o.seg, 0, o.ns * FS);
        const world = (VP, iVP, eye, side, w, h, f) => {
          gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
          let u = use(P.box); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform3fv(u.eye, eye); gl.uniform1f(u.side, side); gl.uniform1f(u.dim, o.dim); gl.uniform1f(u.t, o.t); gl.uniform3fv(u.tint, tint); lights(u, o); gl.bindVertexArray(bx); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, nb);
          u = use(P.sky); gl.uniformMatrix4fv(u.iVP, false, iVP); gl.uniform3fv(u.eye, eye); gl.uniform1f(u.t, o.t); full();
        }, tubes = (VP, side, w, h, sink) => { const u = use(P.tube); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.uniformMatrix4fv(u.VP, false, VP); gl.uniform2f(u.res, w, h); gl.uniform1f(u.side, side); gl.uniform1f(u.sink, sink); gl.bindVertexArray(tv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.ns); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.depthMask(true); };
        // upside down
        world(o.MVP, o.iMVP, o.meye, 1, R.mw, R.mh, R.mf); tubes(o.MVP, 1, R.mw, R.mh, 0); gl.bindTexture(gl.TEXTURE_2D, R.mt); gl.generateMipmap(gl.TEXTURE_2D);
        // below
        gl.bindFramebuffer(gl.FRAMEBUFFER, R.bf); gl.viewport(0, 0, R.mw, R.mh); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); tubes(o.VP, -1, R.mw, R.mh, 1); gl.bindTexture(gl.TEXTURE_2D, R.bt); gl.generateMipmap(gl.TEXTURE_2D);
        // as it is
        world(o.VP, o.iVP, o.eye, 1, W, H, R.ms); let u = use(P.gr); gl.uniformMatrix4fv(u.VP, false, o.VP); gl.uniform3fv(u.eye, o.eye); gl.uniform1f(u.t, o.t); gl.uniform2f(u.px, 1 / W, 1 / H); lights(u, o); bind(0, R.mt, u.mir); bind(1, R.bt, u.bel); bind(2, sim[si].t, u.wav); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        tubes(o.VP, 1, W, H, 0);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.sf); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
        // glow: down six steps and up again
        gl.disable(gl.DEPTH_TEST); u = use(P.dn); let a = R.st, w = W, h = H; R.g.forEach((g, i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, g.f); gl.viewport(0, 0, g.w, g.h); bind(0, a, u.a); gl.uniform2f(u.e, 1 / w, 1 / h); gl.uniform1f(u.first, i ? 0 : 1); full(); a = g.t; w = g.w; h = g.h; });
        u = use(P.up); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = R.g.length - 1; i > 0; i--) { const s = R.g[i], d = R.g[i - 1]; gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.viewport(0, 0, d.w, d.h); bind(0, s.t, u.a); gl.uniform2f(u.e, 1 / s.w, 1 / s.h); gl.uniform1f(u.g, .88); full(); } gl.disable(gl.BLEND);
        u = use(P.end); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); bind(0, R.st, u.a); bind(1, R.g[0].t, u.b); gl.uniform1f(u.glow, o.glow); gl.uniform1f(u.dark, o.dark || 0); full();
      }
    };
  };
})();
