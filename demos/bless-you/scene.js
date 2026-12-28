/* scene.js - the graphics card: sky, ground, grass, three animals and the coats that fly between them. No picture is stored anywhere. */
window.Scene = (canvas, small) => {
  'use strict';
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const lean = small && !window.FILM, film = Film(gl, { small: lean, samples: lean ? 2 : 4, shafts: 1, dof: 1, sharp: .2 }); if (!film) return null;
  const par = gl.getExtension('KHR_parallel_shader_compile'), wait = ms => new Promise(r => setTimeout(r, ms)), { sin, cos, PI, hypot, max, min } = Math;
  const P = (vs, fs) => { const p = gl.createProgram(), S = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const q = gl.createShader(t); gl.shaderSource(q, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n' + s); gl.compileShader(q); gl.attachShader(p, q); return q; }); 'aP aN aB aW aX aF aI aG aH'.split(' ').forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return { p, S, u: {} }; };
  const done = async o => { while (par && !gl.isContextLost() && !gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)) await wait(20); if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw new Error(o.S.map(q => gl.getShaderInfoLog(q)).join('') + gl.getProgramInfoLog(o.p)); for (let i = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(o.p, i); o.u[a.name.replace('[0]', '')] = gl.getUniformLocation(o.p, a.name); } };
  const nor = v => { const l = hypot(...v); return v.map(q => q / l); }, SUN = nor([.20, .62, -1]);

  const NOISE = `float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
  // everything that lights: day 1..0, the sun swallowed glows at uG (w = strength)
  const LIGHT = NOISE + `uniform vec3 uEye,uL;uniform float uDay,uT;uniform vec4 uG,uFlash;uniform mat4 uSM;uniform sampler2DShadow uSh;uniform vec2 uRes;
uniform sampler2D uSk,uPa;const vec3 HOR=vec3(1.45,.74,.165),TOP=vec3(.60,.185,.022);
vec3 horizon(){return mix(vec3(.010,.017,.070),HOR*1.05,uDay);}
float shade(vec3 p,vec3 n){vec4 q=uSM*vec4(p+n*.035,1.);vec3 s=q.xyz*.5+.5;if(s.x<.002||s.y<.002||s.x>.998||s.y>.998||s.z>1.)return 1.;float a=0.,t=1./float(textureSize(uSh,0).x);float g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28;for(int i=0;i<9;i++){float r=sqrt((float(i)+.5)/9.)*2.6,q=g+float(i)*2.4;a+=texture(uSh,vec3(s.xy+vec2(cos(q),sin(q))*r*t,s.z-.0012));}return a/9.;}
vec3 light(vec3 p,vec3 n,vec3 v,vec3 alb,float ao,float sh,float gloss){
 float nl=dot(n,uL),up=n.y*.5+.5;vec3 c=vec3(0.);
 c+=uDay*sh*max(nl*.88+.12,0.)*vec3(1.,.70,.36)*4.6;
 c+=uDay*mix(vec3(.80,.36,.085),vec3(.56,.44,.36),up)*(ao*.85+.15)*.92;
 float k=max(0.,dot(n,normalize(vec3(-.62,.42,.66)))*.60+.40);c+=uDay*k*k*vec3(.86,.90,1.02)*1.05*(ao*.8+.2);
 c+=(1.-uDay)*(mix(vec3(.010,.014,.045),vec3(.022,.032,.095),up)+k*k*vec3(.022,.031,.080))*(ao*.8+.2)*1.7;
 vec3 g=uG.xyz-p;float d2=dot(g,g);g/=sqrt(d2);c+=uG.w*vec3(1.,.36,.05)*max(0.,dot(n,g)*.75+.25)*(ao*.6+.4)*14./(1.+d2*.42);
 c*=alb;
 float f=pow(1.-max(dot(n,v),0.),3.);vec3 h=normalize(uL+v);
 c+=uDay*sh*f*vec3(1.,.66,.28)*(.35+2.6*max(0.,-dot(uL,v)))*(.30+.70*sqrt(alb))*ao;
 c+=gloss*uDay*(pow(max(dot(n,h),0.),18.)*vec3(1.,.72,.40)*.8*sh+pow(max(dot(n,normalize(normalize(vec3(-.5,.7,.6))+v)),0.),42.)*.22)*ao;
 return c;}
vec3 fin(vec3 c,vec3 p){float d=length(p-uEye);c=mix(horizon()*vec3(.95,.90,.86),c,exp(-max(0.,d-15.)*.0125));return c;}
vec4 tone(vec3 c){return vec4(clamp(c*(1.+uFlash.x),0.,24.),1.);}
`;
  const SKIN = `uniform sampler2D uD;uniform int uRow;uniform vec4 uPuff;uniform float uWag,uT;
in vec3 aP;in vec4 aN;in vec4 aB;in vec4 aW;in vec4 aX;
mat4x3 bone(float b){int i=int(b*255.+.5)*3;vec4 a=texelFetch(uD,ivec2(i,uRow),0),c=texelFetch(uD,ivec2(i+1,uRow),0),d=texelFetch(uD,ivec2(i+2,uRow),0);return mat4x3(a.x,c.x,d.x,a.y,c.y,d.y,a.z,c.z,d.z,a.w,c.w,d.w);}
mat3 gM;
void skin(out vec3 p,out vec3 n){vec3 r=aP,m=normalize(aN.xyz);
 float g=exp(-pow((aX.y-uPuff.y)*9.,2.))*step(.004,aX.y);r+=m*(uPuff.x*aX.w*(.4+.6*smoothstep(1.0,2.2,aP.y))+uPuff.z*g*.13);r+=m*aX.z*uWag*sin(aP.y*5.+aP.x*3.-uT*12.959)*.05;
 mat4x3 M=bone(aB.x)*aW.x;if(aW.y>0.)M+=bone(aB.y)*aW.y;if(aW.z>0.)M+=bone(aB.z)*aW.z;if(aW.w>0.)M+=bone(aB.w)*aW.w;gM=mat3(M);p=M*vec4(r,1.);n=normalize(gM*m);}
`;
  // k: 0 = worn, 1 = at the tip of the trunk. Going in, a piece is drawn out like a noodle; coming out, it tumbles through the air
  const FLY = `uniform int uPR;uniform vec4 uTip,uTipD;uniform float uLift;in float aF;in float aI;
vec3 rotA(vec3 v,vec3 a,float t){return v*cos(t)+cross(a,v)*sin(t)+a*dot(a,v)*(1.-cos(t));}
void fly(inout vec3 p,inout vec3 n,out float k){int i=int(aI+.5)*2;vec4 A=texelFetch(uD,ivec2(i,uPR),0),B=texelFetch(uD,ivec2(i+1,uPR),0);k=A.w;p+=n*uLift;if(k<=0.)return;
 vec3 T=uTip.xyz;float s=B.y;
 if(B.x<.5){float r=max(B.z,.05),rank=clamp((distance(p,T)-distance(A.xyz,T))/r*.5+.5,0.,1.),q=clamp(k*1.75-.75*rank,0.,1.);
  vec3 X=p+n*.30*r*sin(3.1416*min(q*1.6,1.));float e=q*q*(1.6-.6*q),w=e*(1.-e)*4.;vec3 d=normalize(T-A.xyz),a=normalize(cross(d,vec3(.2,1.,.3))),b=cross(d,a);float ph=q*7.+s*6.28;
  X=mix(X,T,e);X+=(a*cos(ph)+b*sin(ph))*w*(.10+.16*fract(s*7.3))+uTipD.xyz*w*.34*(.4+fract(s*3.7));p=X;n=normalize(mix(n,a*cos(ph)+b*sin(ph),w*.6));}
 else{float u=1.-k,e=1.-pow(1.-u,1.7);vec3 ax=normalize(vec3(fract(s*13.1)-.5,fract(s*5.7)-.5,fract(s*9.3)-.5)+.001),c=mix(T,A.xyz,e);float w=4.*u*(1.-u);
  c+=uTipD.xyz*w*uTipD.w*(.35+.65*fract(s*21.7))+vec3(fract(s*31.)-.5,fract(s*17.)-.15,fract(s*47.)-.4)*w*1.7;float z=smoothstep(0.,.22,u)*(1.+.25*w),t=(1.-smoothstep(0.,.94,u))*(5.+9.*fract(s*3.1))+.0;
  p=c+rotA((p-A.xyz)*z,ax,t);p.y=max(p.y,.03);n=rotA(n,ax,t);}}
`;
  const animalF = `in vec3 vP,vN,vR,vM,vBx,vBy;in vec4 vX;in float vA;uniform vec3 uBase,uMark;uniform int uMat;uniform float uBlush,uGlow;uniform vec3 uCheek;out vec4 o;
float rid(vec3 p){return abs(n3(p)*2.-1.);}
void main(){vec3 n=normalize(vN),v=normalize(uEye-vP);float ao=vA,m=smoothstep(.42,.58,vX.x),gl=.5;vec3 b=uBase;
 vec3 q4=pow(abs(vM),vec3(4.));q4/=q4.x+q4.y+q4.z;mat3 B=mat3(normalize(vBx),normalize(vBy),normalize(cross(vBx,vBy)));vec3 r=vR;
 if(uMat==2){vec4 A1=texture(uSk,r.zy*2.0),A2=texture(uSk,r.xz*2.0),A3=texture(uSk,r.xy*2.0),C1=texture(uSk,r.zy*.62+.4),C2=texture(uSk,r.xz*.62+.4),C3=texture(uSk,r.xy*.62+.4),F1=texture(uSk,r.zy*4.7),F3=texture(uSk,r.xy*4.7);
  float hh=(A1.b*q4.x+A2.b*q4.y+A3.b*q4.z),hc=(C1.b*q4.x+C2.b*q4.y+C3.b*q4.z),hf=mix(F3.b,F1.b,q4.x);
  vec3 d=vec3(0.,A1.g-.5,A1.r-.5)*q4.x+vec3(A2.r-.5,0.,A2.g-.5)*q4.y+vec3(A3.r-.5,A3.g-.5,0.)*q4.z;d+=1.1*(vec3(0.,C1.g-.5,C1.r-.5)*q4.x+vec3(C2.r-.5,0.,C2.g-.5)*q4.y+vec3(C3.r-.5,C3.g-.5,0.)*q4.z)+.5*(vec3(F3.r-.5,F3.g-.5,0.)*q4.z+vec3(0.,F1.g-.5,F1.r-.5)*q4.x);
  float rg=0.;if(vX.y>.02){float a=vX.y*58.+n3(r*7.)*1.3;rg=sin(a*3.1416);d*=.55;d.x+=cos(a*3.1416)*.42;hh*=.50+.50*smoothstep(-.95,.0,rg);}
  float vz=(1.-m);n=normalize(n+B*d*.95*vz);b*=mix(1.,(.66+.42*hh)*(.80+.26*hc)*(.84+.22*hf),vz);float du=n3(r*2.1)*.6+n3(r*5.3)*.4;b=mix(b,vec3(.40,.205,.082)*(.5+.6*hh),vz*(.08*smoothstep(.45,.80,du)+.42*smoothstep(1.0,.05,vP.y)*smoothstep(.2,.7,du+.15)+.16*smoothstep(.55,1.,vN.y)*smoothstep(.25,.7,du)));ao*=mix(1.,.55+.45*hh,vz);gl=.30;}
 else if(uMat<2){float h=texture(uSk,r.zy*vec2(3.2,1.5)).a*q4.x+texture(uSk,r.xz*vec2(1.5,3.2)).a*q4.y+texture(uSk,r.xy*vec2(2.6,1.9)).a*q4.z,h2=texture(uSk,r.xy*.5+r.z*.3).a;b*=.74+.44*h;b*=.88+.22*h2;b=mix(b,b*vec3(1.04,.92,.78),smoothstep(.9,.1,r.y/(uMat==0?1.4:2.4))*.5);n=normalize(n+B*vec3(h-.5,.3*(h-.5),(h2-.5)*.4)*.55);gl=.22;b=mix(b,b*vec3(1.,.55,.52),uBlush*smoothstep(.34,.0,length(vR-uCheek)));}
 b=mix(b,uMark,m);
 if(uMat==3){float h=n3(vR*vec3(11.,17.,11.)),h2=n3(vR*31.);if(vX.x<.5&&h*.6+h2*.55<mix(.62,.30,smoothstep(.05,.55,dot(n,v))))discard;b*=.30+.75*h+.6*h2;n=normalize(n+(vec3(h2,h,n3(vR*27.+11.))-.5)*1.3);gl=0.;if(vX.x>.5)b*=.5+.8*n3(vR*vec3(30.,6.,30.));}
 float sh=shade(vP,normalize(vN));vec3 c=light(vP,n,v,b,ao,sh,gl);
 if(uMat==2){ // thin ears let the sun through, and what he swallowed shines through his skin
  c+=uDay*vX.z*max(0.,-dot(n,uL))*sh*vec3(.95,.21,.06)*1.0;float d=length(vP-uG.xyz);float t=exp(-d*d*.50),t2=exp(-d*d*1.5),th=1.-m;c+=uGlow*th*(vec3(.75,.085,.004)*t*2.3+vec3(1.15,.42,.035)*t2*2.6+vec3(1.,.55,.10)*exp(-d*d*4.)*1.4)*(.35+.65*max(dot(n,v),0.))*pow(dot(b,vec3(.33))/max(.001,dot(uBase,vec3(.33))),1.8)*1.1;c+=uGlow*vX.z*vec3(.5,.09,.015);}
 o=tone(fin(c,vP));}
`;
  const progs = {
    animal: () => P(SKIN + `uniform mat4 uVP;out vec3 vP,vN,vR,vM,vBx,vBy;out vec4 vX;out float vA;void main(){skin(vP,vN);vR=aP;vM=aN.xyz;vBx=gM[0];vBy=gM[1];vX=aX;vA=aN.w;gl_Position=uVP*vec4(vP,1.);}`, LIGHT + animalF),
    coat: () => P(SKIN + FLY + `uniform mat4 uVP;out vec3 vP,vN,vR;out float vF,vA,vK;void main(){vec3 p,n;skin(p,n);fly(p,n,vK);vP=p;vN=n;vR=aP;vF=aF;vA=mix(aN.w,1.,min(vK*4.,1.));gl_Position=uVP*vec4(p,1.);}`,
      LIGHT + `in vec3 vP,vN,vR;in float vF,vA,vK;uniform int uCoat;uniform float uGlow;out vec4 o;void main(){float w=max(fwidth(vF),1e-4),a=clamp(vF/w+.5,0.,1.);if(a<.02)discard;vec3 v=normalize(uEye-vP),n=normalize(vN);if(vK>0.&&!gl_FrontFacing)n=-n;float h=texture(uSk,vR.xy*vec2(2.6,1.9)+vR.z*.7).a;vec3 b=uCoat==0?vec3(.016,.014,.017)*(.7+.9*h):mix(vec3(.34,.095,.022),vec3(.22,.052,.012),smoothstep(.12,.0,vF)+.35*n3(vR*6.))*(.85+.3*h);n=normalize(n+vec3(h-.5,.3*(h-.5),.2*(h-.5))*.5);float sh=shade(vP,n);vec3 c=light(vP,n,v,b,vA,sh,.55);if(uCoat==0)c+=vec3(.012,.012,.016)*uDay;float d=length(vP-uG.xyz);c+=uGlow*b*vec3(1.,.35,.05)*exp(-d*d*.4)*3.;o=tone(fin(c,vP));o.a=a;}`),
    depth: () => P(SKIN + `uniform mat4 uVP;void main(){vec3 p,n;skin(p,n);gl_Position=uVP*vec4(p,1.);}`, `void main(){}`),
    dcoat: () => P(SKIN + FLY + `uniform mat4 uVP;out float vF;void main(){vec3 p,n;float k;skin(p,n);fly(p,n,k);vF=k>0.?aF:-1.;gl_Position=uVP*vec4(p,1.);}`, `in float vF;void main(){if(vF<0.)discard;}`),
    eye: () => P(`in vec3 aP;uniform mat4 uVP;uniform vec4 uC;out vec3 vP,vN;void main(){vN=aP;vP=uC.xyz+aP*uC.w;gl_Position=uVP*vec4(vP,1.);}`,
      LIGHT + `in vec3 vP,vN;uniform vec3 uGz,uUp,uLid,uIris;uniform vec2 uOpen;uniform float uPup;out vec4 o;void main(){vec3 n=normalize(vN),v=normalize(uEye-vP);float a=acos(clamp(dot(n,uGz),-1.,1.)),w=fwidth(a)+.002,h=dot(n,uUp);
 vec3 b=vec3(.88,.86,.80);float I=.80;b=mix(b,uIris*(.55+.8*smoothstep(.25,I,a)),smoothstep(I+w,I-w,a));b=mix(b,vec3(.02,.01,.008),smoothstep(I-.10,I,a)*smoothstep(I+w,I,a)*.8);b=mix(b,vec3(.006),smoothstep(uPup+w,uPup-w,a));
 float sh=shade(vP,n);vec3 c=light(vP,n,v,b,1.,sh,0.);vec3 r=reflect(-v,n);float s=smoothstep(.955,.975,dot(r,normalize(vec3(-.45,.62,.64))))+.35*smoothstep(.985,.993,dot(r,normalize(vec3(.35,.25,.9))));c+=s*(uDay*2.2+.12+uG.w*vec3(.9,.45,.1));
 float t=mix(-1.05,.98,uOpen.x),lo=mix(-.2,-1.1,uOpen.y),e=fwidth(h)+.004,k=max(smoothstep(t-e,t+e,h),smoothstep(lo+e,lo-e,h));vec3 l=light(vP,n,v,uLid,.85,sh,.2);l*=mix(.18,1.,smoothstep(.0,.13,min(abs(h-t),abs(h-lo))));c=mix(c*(1.-.5*smoothstep(t-.35,t,h)),l,k);o=tone(fin(c,vP));}`),
    ground: () => P(`in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP,1.);}`,
      LIGHT + `in vec3 vP;uniform vec4 uBlob[3];out vec4 o;void main(){vec2 q=vP.xz;float a=n2(q*.55),b=n2(q*2.3+7.),d=n2(q*9.),d2=n2(q*31.);vec3 c=mix(vec3(.25,.095,.022),vec3(.50,.235,.060),a*.6+b*.4);c*=.55+.45*d+.35*d2;float ao=1.;for(int i=0;i<3;i++){vec2 e=(q-uBlob[i].xy)/uBlob[i].zw;ao*=1.-.62*exp(-dot(e,e)*1.3);}
 vec3 n=normalize(vec3((d-.5)*.35+(d2-.5)*.25,1.,(b-.5)*.25)),v=normalize(uEye-vP);float s=shade(vP,vec3(0,1,0));vec3 k=light(vP,n,v,c,ao,s,0.);o=tone(fin(k,vP));}`),
    grass: () => P(NOISE + `in vec3 aP;in vec4 aG;in vec4 aH;uniform mat4 uVP;uniform float uT;uniform vec4 uBl,uSu;uniform vec3 uTipG;out vec3 vP;out vec4 vC;void main(){float c=cos(aG.w),s=sin(aG.w);vec3 l=aP;l.xz=mat2(c,s,-s,c)*l.xz;float h=aG.z,y=l.y;vec3 g=vec3(aG.x,0.,aG.y);
 float w=n2(g.xz*.45-2.4*vec2(cos(uT*.7854),sin(uT*.7854)))-.35,w2=sin(uT*2.7489+aG.x*3.+aG.w*4.)*.12;vec2 b=vec2(.55,.12)*w+w2*vec2(.5,.3);
 vec2 e=g.xz-uBl.xy;float r=length(e)+.01,f=uBl.z*13.-r;b+=e/r*uBl.w*smoothstep(-.6,.6,f)*exp(-max(f,0.)*.20)*(1.+.35*sin(uT*31.+r*5.))/(1.+r*.09);
 vec2 z=uSu.xy-g.xz;float q=length(z)+.01;b+=z/q*uSu.w*exp(-q*q*.35);
 float L=length(b);b*=1./(1.+L*.55);l*=vec3(h*.95,h,h*.95);l.xz+=b*y*y*h*1.5;l.y*=1./(1.+dot(b,b)*y*1.4);vP=g+l;vC=vec4(aH.xyz,y);gl_Position=uVP*vec4(vP,1.);}`,
      LIGHT + `in vec3 vP;in vec4 vC;out vec4 o;void main(){float y=vC.w;vec3 v=normalize(uEye-vP),n=normalize(vec3(vC.x*.5,.9,.45)),b=mix(vec3(.105,.048,.010),mix(vec3(.62,.36,.105),vec3(.44,.34,.075),step(.72,vC.z)),clamp(y*1.05-.04+vC.y*.12,0.,1.));b*=.72+.5*vC.y;float s=shade(vP,vec3(0,1,0));vec3 c=light(vP,n,v,b,.35+.65*y,s,0.);c+=uDay*(.25+.75*s)*y*y*vec3(1.,.56,.13)*1.05*(.25+1.5*pow(max(0.,-dot(uL,v)),2.));o=tone(fin(c,vP));}`),
    sky: () => P(`in vec3 aP;out vec2 q;void main(){q=aP.xy;gl_Position=vec4(aP.xy,.99999,1.);}`,
      LIGHT + `in vec2 q;out vec4 o;uniform mat3 uCam;uniform vec4 uSun,uStr;uniform vec3 uTip2,uSunC;uniform vec2 uAsp;
float seg(vec2 p,vec2 a,vec2 b,out float h){vec2 d=b-a;h=clamp(dot(p-a,d)/max(dot(d,d),1e-6),0.,1.);return length(p-a-d*h);}
void main(){vec3 r=normalize(uCam*vec3(q*uAsp,-1.));vec2 p=q*vec2(uAsp.x/uAsp.y,1.);float y=r.y,az=atan(r.x,-r.z);
 vec2 pu=vec2(az/1.3+.5,clamp(y/.46,.003,.997));vec4 pa=texture(uPa,pu);float up_=smoothstep(0.,.44,y);vec3 d=mix(HOR*1.05,mix(vec3(1.12,.44,.055),TOP,smoothstep(.25,1.,up_)),smoothstep(0.,.45,up_));d=mix(d,mix(vec3(.62,.25,.085),vec3(2.1,1.25,.46),pa.r),pa.g*.80);
 vec3 N=mix(vec3(.012,.020,.080),vec3(.002,.004,.024),smoothstep(0.,.5,y));{vec2 g=vec2(az,y)*95.,i=floor(g);float h=h21(i);if(h>.93){vec2 f=fract(g)-.5-(vec2(h21(i+3.),h21(i+9.))-.5)*.7;float m=pow(h21(i+5.),4.);N+=exp(-dot(f,f)*mix(260.,60.,m))*(.25+1.5*m)*mix(vec3(.6,.75,1.),vec3(1.,.8,.6),h21(i+7.))*smoothstep(.02,.12,y);}}
 vec3 col=mix(N,d,uDay);
 float R=uSun.z,e=length(p-uSun.xy)-R;vec2 sp=(p-uSun.xy)/max(R,.001);vec3 hot=vec3(11.,7.6,3.2);
 if(R>.002){col+=uDay*vec3(1.4,.72,.20)*(.60*exp(-max(e,0.)*7.)+.26*exp(-max(e,0.)*2.1));vec3 disc=hot*mix(vec3(1.),vec3(.62,.42,.20),smoothstep(.45,1.,length(sp)));if(uSunC.x>0.){float w=0.;if(uSunC.y<.5){float s=sp.x*3.2+.9*sin(sp.y*2.3)+.5*n2(sp*2.2);w=smoothstep(.10,.16,.28+.05*sin(sp.y*3.)-abs(fract(s)-.5));}else{vec2 g=sp*2.3;vec2 i=floor(g),bb;float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int z=-1;z<=1;z++){vec2 k=i+vec2(x,z),w2=k+.2+.6*vec2(h21(k),h21(k+7.));float l=length(g-w2);if(l<a){b=a;a=l;}else if(l<b)b=l;}w=smoothstep(.10,.16,b-a);}disc=mix(disc,uSunC.y<.5?vec3(.02,.018,.02):vec3(.42,.12,.02),w*step(length(sp),uSunC.x*1.1));}float w=fwidth(e);col=mix(col,disc,smoothstep(w,-w,e));}
 // hills and one far mountain
 vec3 hz=horizon();float hk=clamp(pa.b*2.,0.,1.),far=clamp(pa.b*2.-1.,0.,1.);vec3 hc=mix(hz*vec3(.36,.24,.26),hz*vec3(.74,.60,.54),far);hk*=smoothstep(.0005,.006,y);hc+=pa.a*hz*vec3(.85,.90,1.15)*.75*(.25+.75*uDay);col=mix(col,hc,hk);
 // the sun on its way through the air: molten, drawn out into a string
 if(uStr.z>0.){vec2 A=uStr.xy,B=uTip2.xy,M=mix(A,B,.45)+vec2(0.,.22);float best=9.,near=9.;vec2 a=A;for(int i=1;i<=22;i++){float u=float(i)/22.;vec2 b=mix(mix(A,M,u),mix(M,B,u),u);float h,l=seg(p,a,b,h);float t=(float(i-1)+h)/22.,wd=uStr.z*mix(1.,.10,pow(t,.55))*smoothstep(uStr.w-.02,uStr.w+.22,t)*(1.-smoothstep(uTip2.z-.12,uTip2.z,t))*(1.+.22*sin(t*24.-uT*22.));if(wd>.001){best=min(best,l-wd);}a=b;}
  if(best<8.){float f=fwidth(best);col+=vec3(1.,.55,.12)*exp(-max(best,0.)*16.)*.9;col=mix(col,hot,smoothstep(f,-f,best));}}
 o=tone(col);}`),
    paint: () => P(`in vec3 aP;out vec2 u;void main(){u=aP.xy*.5+.5;gl_Position=vec4(aP.xy,0.,1.);}`, `in vec2 u;out vec4 o;uniform int nO,uWhat;
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float pn(vec2 p,float n){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h22(mod(i,n)).x,h22(mod(i+vec2(1,0),n)).x,f.x),mix(h22(mod(i+vec2(0,1),n)).x,h22(mod(i+vec2(1,1),n)).x,f.x),f.y);}
float pf(vec2 p,float n){float a=.5,s=0.;for(int i=0;i<nO;i++){s+=a*pn(p,n);p=p*2.;n*=2.;a*=.5;}return s;}
float vo(vec2 p,float n){vec2 g=floor(p),f=p-g;float a=9.,b=9.;for(int k=0;k<nO+3;k++){vec2 c=vec2(k%3-1,k/3-1);vec2 h=h22(mod(g+c,n)+n*3.),d=c+h*.92-f;float l=dot(d,d);if(l<a){b=a;a=l;}else if(l<b)b=l;}return sqrt(b)-sqrt(a);}
float H(vec2 u){vec2 w=vec2(pf(u*6.,6.),pf(u*6.+3.,6.))-.5;vec2 p=u+w*.075;float a=smoothstep(.0,.30,vo(p*vec2(7.,11.),77.)),b=smoothstep(.0,.42,vo((p+w*.03)*vec2(20.,28.),140.)),c=smoothstep(.0,.6,vo(p*vec2(56.,64.),448.));return (a*.50+b*.34*(.4+.6*a)+c*.16)*(.86+.28*pf(u*9.,9.));}
void main(){if(uWhat==0){float e=1./1024.,h=H(u),x=H(u+vec2(e,0)),y=H(u+vec2(0,e));vec2 g=vec2(h-x,h-y)*7.;float f=pn(u*vec2(150.,22.)+pf(u*5.,5.)*3.,1100.)*.55+pn(u*vec2(330.,60.),1980.)*.45;o=vec4(clamp(g*.5+.5,0.,1.),h,f);return;}
 float az=(u.x-.5)*1.3,y=u.y*.46;vec2 q=vec2(az*2.6+3.,y*8.);float w=pf(q*.8+5.,999.),s=pf(q*vec2(1.,1.5)+w*vec2(1.7,.6),999.),l=pf((q+vec2(-.02,.16))*vec2(1.,1.5)+w*vec2(1.7,.6),999.);float bd=smoothstep(.05,.13,y)*smoothstep(.44,.22,y);float cv=smoothstep(.52,.74,s+.10*bd-.03)*bd;float ci=smoothstep(.50,.85,pf(vec2(az*2.+7.,y*26.),999.)+.12)*.45*smoothstep(.02,.08,y);float li=clamp(.55+(s-l)*4.2,0.,1.);
 float hz=0.,sn=0.;float x=az-.09;float cr=.090*(1.-pow(smoothstep(.0,.40,abs(x)),.62))+.004;cr=min(cr,.0815+.004*pf(vec2(az*60.,1.),999.));cr+=.010*(pf(vec2(az*20.,3.),999.)-.5);float a=smoothstep(-.0006,.0006,cr-y);float gu=pf(vec2(az*70.+y*30.*sign(x),y*60.),999.);if(a>0.){hz=mix(hz,.5+.5*(1.-.35*smoothstep(.02,.09,y)),a);sn=smoothstep(.058,.072,y+.030*(gu-.5))*(.45+1.1*gu)*a;}
 for(int j=0;j<nO-3;j++){float J=float(j),k=.016-.007*J+(.026-.006*J)*(pf(vec2(az*(7.+5.*J)+J*4.,J+2.),999.)-.35);float tr=step(.80,h22(vec2(floor(az*(150.+60.*J)),J)).x)*(.0035+.0045*h22(vec2(floor(az*(150.+60.*J)),J+5.)).x);float t=fract(az*(150.+60.*J))-.5;float cn=tr*.42*sqrt(max(0.,1.-t*t*5.))*(.7+.6*pn(vec2(az*2600.,J),9999.));k+=cn;float b=smoothstep(-.0005,.0005,k-y);hz=mix(hz,.5+.5*(.78-.30*J),b);sn*=1.-b;}
 o=vec4(li,max(cv,ci),hz,sn);}`),
    bits: () => P(NOISE + `in vec3 aP;in vec4 aG;uniform mat4 uVP;uniform vec3 uR,uU;uniform vec4 uO,uDir;out vec4 vC;out vec3 vP;void main(){float a=uO.w,s=aG.w,d=step(.55,s),l=mix(1.5,1.1,d);float t=clamp(a/l,0.,1.);vec3 v=normalize(uDir.xyz+(aG.xyz-.5)*mix(1.5,1.1,d));float sp=mix(2.6,5.5,d)*(.35+aG.x);vec3 c=uO.xyz+v*sp*(1.-exp(-a*mix(3.,1.7,d)))*mix(1.,1.2,d)+vec3(0.,mix(.25*a,-3.2*a*a,d),0.);float z=mix(.10+.75*t*(.5+aG.y),.016+.026*aG.y,d)*step(a,l)*step(0.,a);c.y=max(c.y,.02);vC=vec4(aP.xy,mix(.30*(1.-t)*(1.-t),1.-t,d),d);vP=c+(uR*aP.x+uU*aP.y)*z;gl_Position=uVP*vec4(vP,1.);}`,
      LIGHT + `in vec4 vC;in vec3 vP;out vec4 o;void main(){float r=dot(vC.xy,vC.xy);if(r>1.)discard;float a=mix(exp(-r*3.)-.05,1.,vC.w)*vC.z;vec3 b=mix(vec3(1.,.72,.34),vec3(1.4,1.3,1.1),vC.w)*(uDay*.95+.06)+uG.w*vec3(.8,.35,.06)*.4;a=max(a,0.);o=vec4(tone(b*1.3).rgb*a,a*mix(.35,.8,vC.w));}`)
  };

  // ---- things
  const vao = () => { const v = gl.createVertexArray(); gl.bindVertexArray(v); return v; }, vb = (data, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, data, gl.STATIC_DRAW); return b; }, at = (i, n, type, norm, stride, off, div) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, stride, off); if (div) gl.vertexAttribDivisor(i, div); };
  const body = st => { at(0, 3, gl.FLOAT, false, st, 0); at(1, 4, gl.BYTE, true, st, 12); at(2, 4, gl.UNSIGNED_BYTE, true, st, 16); at(3, 4, gl.UNSIGNED_BYTE, true, st, 20); at(4, 4, gl.UNSIGNED_BYTE, true, st, 24); };
  const small16 = ix => ix.length && Math.max.apply(null, Array.from({ length: Math.ceil(ix.length / 8192) }, (_, i) => Math.max(...ix.subarray(i * 8192, i * 8192 + 8192)))) < 65535 ? new Uint16Array(ix) : ix;
  const A = {}, quad = (() => { const v = vao(); vb(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0])); at(0, 3, gl.FLOAT, false, 12, 0); return v; })();
  const plane = (() => { const v = vao(), S = 260; vb(new Float32Array([-S, 0, 14, S, 0, 14, -S, 0, -S, S, 0, -S])); at(0, 3, gl.FLOAT, false, 12, 0); return v; })();
  const ball = (() => { const X = [], I = [], U = 28, V = 18; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const a = i / U * 2 * PI, b = j / V * PI; X.push(sin(b) * cos(a), cos(b), sin(b) * sin(a)); if (i < U && j < V) { const q = j * (U + 1) + i; I.push(q, q + 1, q + U + 1, q + 1, q + U + 2, q + U + 1); } } const v = vao(); vb(new Float32Array(X)); at(0, 3, gl.FLOAT, false, 12, 0); vb(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); return { v, n: I.length }; })();
  let sd = 77; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const grass = (() => {
    const X = [], I = [], BL = small ? 8 : 13; for (let b = 0; b < BL; b++) { const a = b / BL * 2 * PI + rnd(), h = .42 + .62 * rnd() ** 1.5, l = .10 + .46 * rnd(), w = .015 + .009 * rnd(), q = X.length / 3, c = cos(a), s = sin(a), r = .10 * rnd(); for (let k = 0; k < 3; k++) { const t = k / 3, W = w * [.42, 1, .75][k], d = r + l * t * t; X.push(c * d - s * W, h * t, s * d + c * W, c * d + s * W, h * t, s * d - c * W); } X.push(c * (r + l), h, s * (r + l)); I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2, q + 2, q + 3, q + 4, q + 3, q + 5, q + 4, q + 4, q + 5, q + 6); }
    const n = small ? 3400 : 9000, G = new Float32Array(n * 7); for (let i = 0; i < n; i++) { const u = rnd(), z = 5.4 - 34 * u ** 1.55, sp = 7.5 + (6 - z) * .62; let x = (rnd() * 2 - 1) * sp; const cl = Math.sin(x * 1.1 + z * .7) + Math.sin(z * 1.9 - x * .6); const h = (.13 + .26 * rnd() ** 1.6 + .09 * max(0, cl)) * (z > 2.4 ? 1.15 : 1) * (z < -6 ? 1.35 : 1); G.set([x, z, h, rnd() * 6.283, rnd() * 2 - 1, rnd(), rnd()], i * 7); }
    const v = vao(); vb(new Float32Array(X)); at(0, 3, gl.FLOAT, false, 12, 0); vb(G); at(7, 4, gl.FLOAT, false, 28, 0, 1); at(8, 3, gl.FLOAT, false, 28, 16, 1); vb(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); return { v, n, k: I.length };
  })();
  const bits = (() => { const n = small ? 130 : 260, G = new Float32Array(n * 4).map(rnd), v = vao(); vb(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0])); at(0, 3, gl.FLOAT, false, 12, 0); vb(G); at(7, 4, gl.FLOAT, false, 16, 0, 1); return { v, n }; })();
  const DW = 512, DH = 10, data = new Float32Array(DW * DH * 4), dt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, dt); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, DW, DH); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
  const SZ = small ? 1024 : 2048, st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, st); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SZ, SZ); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // ---- sums
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; };
  const view = (e, a, u = [0, 1, 0]) => { const z = nor(sub(e, a)), x = nor(cross(u, z)), y = cross(z, x); return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]), x, y, z }; };
  const SV = view([SUN[0] * 14 + .2, SUN[1] * 14 + 1.6, SUN[2] * 14], [.2, 1.6, 0]), SO = new Float32Array([1 / 6.4, 0, 0, 0, 0, 1 / 4.6, 0, 0, 0, 0, -2 / 24, 0, 0, 0, -26 / 24, 1]), SM = mul(SO, SV.m);
  let W = 1, Hh = 1, uSkT, uPaT;
  const self = {
    ready: false, data, DW, A,
    async load(growing) {
      // the programs first, one at a time with a breath between them, while the workers grow the animals
      for (const k in progs) { progs[k] = progs[k](); await wait(4); } for (const k in progs) { await done(progs[k]); await wait(0); }
      uSkT = gl.createTexture(); uPaT = gl.createTexture(); { const o = progs.paint; gl.useProgram(o.p); gl.uniform1i(o.u.nO, 6); gl.bindVertexArray(quad); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); for (const [k, t, w, h] of [[0, uSkT, lean ? 512 : 1024, lean ? 512 : 1024], [1, uPaT, lean ? 1024 : 2048, lean ? 512 : 1024]]) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, k ? 1 : 9, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, k ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, k ? gl.MIRRORED_REPEAT : gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, k ? gl.CLAMP_TO_EDGE : gl.REPEAT); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h); gl.uniform1i(o.u.uWhat, k); gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < 8; i++) { gl.scissor(0, i * h / 8, w, h / 8); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.flush(); await wait(0); gl.useProgram(o.p); gl.bindVertexArray(quad); gl.bindFramebuffer(gl.FRAMEBUFFER, f); } gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); if (!k) gl.generateMipmap(gl.TEXTURE_2D); } }
      const got = await growing;
      for (const k in got) {
        const g = got[k], m = A[k] = { ...g, v: vao(), coats: [] }; vb(g.buf); body(28); const ix = small16(g.idx); vb(ix, gl.ELEMENT_ARRAY_BUFFER); m.c = ix.length; m.ty = ix instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT;
        for (const c of g.coats) { const v = vao(); vb(c.buf); body(36); at(5, 1, gl.FLOAT, false, 36, 28); at(6, 1, gl.FLOAT, false, 36, 32); const i2 = small16(c.idx); vb(i2, gl.ELEMENT_ARRAY_BUFFER); m.coats.push({ v, c: i2.length, ty: i2 instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, pieces: c.pieces.map(p => ({ c: p.c, r: p.r, b: p.b })) }); } m.buf = m.idx = null; await wait(0);
      }
      gl.bindVertexArray(null); self.ready = true;
    },
    size(w, h) { W = w; Hh = h; film.size(w, h); },
    camera(c) { const V = view(c.eye, c.at, [sin(c.roll || 0), 1, 0]), f = 1 / c.h, a = W / Hh, n = .3, F = 300; const Pm = new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, -(F + n) / (F - n), -1, 0, 0, -2 * F * n / (F - n), 0]); return { V, VP: mul(Pm, V.m), a }; },
    project(cm, p) { const m = cm.VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w]; },
    draw(cam, S) {
      const cm = self.camera(cam), names = ['elephant', 'zebra', 'giraffe'];
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dt); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, DW, DH, gl.RGBA, gl.FLOAT, data);
      const use = (p, VP) => { const o = progs[p], u = o.u; gl.useProgram(o.p); const f1 = (n, v) => u[n] !== undefined && gl.uniform1f(u[n], v), i1 = (n, v) => u[n] !== undefined && gl.uniform1i(u[n], v), f3 = (n, v) => u[n] !== undefined && gl.uniform3fv(u[n], v), f4 = (n, v) => u[n] !== undefined && gl.uniform4fv(u[n], v), f2 = (n, a, b) => u[n] !== undefined && gl.uniform2f(u[n], a, b); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, VP); i1('uD', 0); i1('uSh', 1); i1('uSk', 2); i1('uPa', 3); f1('uT', S.t); f1('uDay', S.day); f3('uEye', cam.eye); f3('uL', SUN); f4('uG', S.glow); f4('uFlash', [S.flash || 0, 0, 0, 0]); f2('uRes', W, Hh); if (u.uSM) gl.uniformMatrix4fv(u.uSM, false, SM); f4('uTip', [...S.tip, 0]); f4('uTipD', S.tipD); return { u, f1, i1, f2, f3, f4 }; };
      const mesh = m => { gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES, m.c, m.ty, 0); }, cast = (o, k) => { const q = names.indexOf(k); o.i1('uRow', q); o.f4('uPuff', k === 'elephant' ? S.puff : [0, 0, 0, 0]); o.f1('uWag', k === 'elephant' ? S.wag : 0); };
      const from = (o, i) => { const v = S.via[i]; o.f4('uTip', v ? [...v, 0] : [...S.tip, 0]); o.f4('uTipD', v ? [0, 1, 0, .5] : S.tipD); };
      const worn = f => { names.forEach((k, a) => A[k].coats.forEach((c, i) => { const w = S.coats[a][i]; if (w) f(k, a, c, i, w); })); };
      // shadows
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SZ, SZ); gl.colorMask(false, false, false, false); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 3); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
      if (S.day > .02) { let o = use('depth', SM); for (const k of names) { cast(o, k); mesh(A[k]); } if (S.fly) { o = use('dcoat', SM); worn((k, a, c, i, w) => { if (w < 2) return; cast(o, k); o.i1('uPR', 3 + a * 2 + i); o.f1('uLift', .005); from(o, a * 2 + i); mesh(c); }); } }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); film.begin(); gl.clear(gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, uSkT); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, uPaT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, st); gl.enable(gl.CULL_FACE);
      const V = cm.V; let o = use('animal', cm.VP); const COL = { elephant: [[.225, .245, .300], [.93, .84, .66]], zebra: [[.93, .90, .84], [.085, .070, .072]], giraffe: [[.90, .66, .34], [.17, .065, .025]] };
      for (const k of names) { cast(o, k); o.i1('uMat', { elephant: 2, zebra: 0, giraffe: 1 }[k]); o.f3('uBase', COL[k][0]); o.f3('uMark', COL[k][1]); o.f1('uGlow', k === 'elephant' ? S.glow[3] : 0); o.f1('uBlush', k === 'zebra' ? S.blush[0] : S.blush[1]); o.f3('uCheek', k === 'zebra' ? [1.14, 1.60, .12] : [1.46, 4.06, .12]); mesh(A[k]); }
      // far trees share the shader: each gets a row of its own in the bone table
      o.i1('uMat', 3); o.i1('uRow', 9); o.f4('uPuff', [0, 0, 0, 0]); o.f1('uWag', 0); o.f1('uGlow', 0); o.f3('uBase', [.52, .24, .014]); o.f3('uMark', [.26, .11, .02]); gl.bindVertexArray(A.acacia.v); for (let i = 0; i < 6; i++) { const T = [[-9.5, -13, 1.35, .3], [8.6, -17, 1.5, 2.1], [-2.9, -34, 1.5, 1.2], [18, -36, 1.8, 4], [-24, -40, 2, 5], [5.2, -52, 1.7, 0]][i]; const c = cos(T[3]) * T[2], s = sin(T[3]) * T[2]; data.set([c, 0, s, T[0], 0, T[2], 0, 0, -s, 0, c, T[1]], DW * 9 * 4); gl.activeTexture(gl.TEXTURE0); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 9, 3, 1, gl.RGBA, gl.FLOAT, data, DW * 9 * 4); gl.drawElements(gl.TRIANGLES, A.acacia.c, A.acacia.ty, 0); }
      gl.disable(gl.CULL_FACE); o = use('eye', cm.VP); gl.bindVertexArray(ball.v); for (const e of S.eyes) { if (!e) continue; o.f4('uC', e.c); o.f3('uGz', e.g); o.f3('uUp', e.u); o.f3('uLid', e.lid); o.f3('uIris', e.iris); o.f2('uOpen', e.open, e.low); o.f1('uPup', e.pup); gl.drawElements(gl.TRIANGLES, ball.n, gl.UNSIGNED_SHORT, 0); }
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.CULL_FACE); o = use('coat', cm.VP); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -1); worn((k, a, c, i, w) => { cast(o, k); o.i1('uPR', 3 + a * 2 + i); o.i1('uCoat', i); o.f1('uLift', [.010, .0035, .0045][a] + i * .002); o.f1('uGlow', a === 0 ? S.glow[3] : 0); from(o, a * 2 + i); mesh(c); }); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      o = use('grass', cm.VP); o.f4('uBl', S.blast); o.f4('uSu', S.suck); gl.bindVertexArray(grass.v); gl.drawElementsInstanced(gl.TRIANGLES, grass.k, gl.UNSIGNED_SHORT, 0, grass.n);
      o = use('ground', cm.VP); if (o.u.uBlob) gl.uniform4fv(o.u.uBlob, S.blob); gl.bindVertexArray(plane); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      o = use('sky'); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); const R = V; gl.uniformMatrix3fv(o.u.uCam, false, [...R.x, ...R.y, ...R.z]); o.f2('uAsp', cam.h * cm.a, cam.h); const sp = self.project(cm, [cam.eye[0] + S.sunD[0] * 100, cam.eye[1] + S.sunD[1] * 100, cam.eye[2] + S.sunD[2] * 100]), tp = self.project(cm, S.tip), k = 1 / cam.h, c0 = [sp[0] * cm.a, sp[1]], t0 = [tp[0] * cm.a, tp[1]]; let sc = c0; if (S.sunAt > 0) { const u = S.sunAt, m = [(c0[0] * .55 + t0[0] * .45), c0[1] * .55 + t0[1] * .45 + .22]; sc = [0, 1].map(i => (1 - u) * (1 - u) * c0[i] + 2 * u * (1 - u) * m[i] + u * u * t0[i]); } o.f4('uSun', [...sc, S.sunR * k, 0]); o.f4('uStr', [...c0, S.stream[0] * k, S.stream[1]]); o.f3('uTip2', [...t0, S.stream[2]]); o.f3('uSunC', [S.sunCoat[0], S.sunCoat[1], 0]); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthFunc(gl.LESS); self.sunNdc = [sc[0] / cm.a, sc[1], S.sunR * k];
      if (S.puffAt[3] >= 0 && S.puffAt[3] < 1.6) { o = use('bits', cm.VP); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); o.f3('uR', V.x); o.f3('uU', V.y); o.f4('uO', S.puffAt); o.f4('uDir', S.puffDir); gl.bindVertexArray(bits.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bits.n); gl.disable(gl.BLEND); }
      gl.depthMask(true); gl.bindVertexArray(null); self.cm = cm;
      const sN = self.sunNdc, on = S.day * (S.sunR > .02 ? 1 : 0) * max(0, min(1, 1.9 - hypot(sN[0], sN[1]) * .7));
      film.end({ near: .3, far: 300, tan: cam.h, t: S.t, ao: { r: .42, k: 1.1, p: 1.25, far: 60, tint: [.10, .04, .02] }, bloom: .045, sun: on > .02 ? [sN[0] * .5 + .5, sN[1] * .5 + .5, on] : null, shaft: .045, shaftTint: [1, .66, .30], dof: { z: hypot(cam.eye[0] - cam.at[0], cam.eye[2] - cam.at[2]), k: .016, near: .003, far: .0015 + .0045 * S.day }, expo: .69, sat: 1.25, con: .80, vig: .42, grain: .015 });
    }
  };
  return self;
};
