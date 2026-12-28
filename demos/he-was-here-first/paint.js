/* paint.js - puts light on the outlines from shapes.js. WebGL2, no 3D: everything is flat pictures plus arithmetic about light.
   At load: noise tiles are made, and every sprite is turned into two small pictures (which way each spot faces, how near the edge it is).
   Every frame: storm sky (half size) -> titan, mountains, rider, bolts (brighter than white allowed) -> glow and sun beams -> film finish. */
(() => {
  'use strict';
  const NOISE = `
  float h21(vec2 p){ uvec2 q=uvec2(ivec2(p))*uvec2(1597334677u,3812015801u); uint n=(q.x^q.y)*1597334677u; n^=n>>15; n*=2246822519u; n^=n>>13; return float(n>>8)/16777215.; }
  float vn(vec2 p, float per, float seed){ vec2 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); vec2 a=mod(i,per)+seed*37., b=mod(i+1.,per)+seed*37.;
    return mix(mix(h21(a),h21(vec2(b.x,a.y)),f.x),mix(h21(vec2(a.x,b.y)),h21(b),f.x),f.y)*2.-1.; }
  float fbm(vec2 p, float per, float seed, int oct, float gain){ float s=0.,a=1.,t=0.; for(int i=0;i<oct;i++){ s+=vn(p*per,per,seed+float(i))*a; t+=a; a*=gain; per*=2.; } return s*1.7/t; }
  float ridged(vec2 p, float per, float seed, int oct, float gain){ float s=0.,a=1.,t=0.; for(int i=0;i<oct;i++){ s+=(1.-2.6*abs(vn(p*per,per,seed+float(i))))*a; t+=a; a*=gain; per*=2.; } return s*1.7/t; }`;
  const QUAD = `out vec2 uv; void main(){ uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(uv*2.-1.,0,1); }`;
  const HEAD = 'precision highp float; precision highp int; precision highp sampler2D;\n';
  // rg = slope of craggy rock, b = its height, a = distance to the nearest crack line
  const ROCK = HEAD + NOISE + `in vec2 uv; out vec4 o; uniform float uPx;
  float H(vec2 p){ return ridged(p,8.,1.,8,.52)*1.2; }
  void main(){ float e=uPx, u=e*480.; vec2 g=vec2(H(uv+vec2(e,0))-H(uv-vec2(e,0)),H(uv+vec2(0,e))-H(uv-vec2(0,e)))/(2.*u);
    vec2 w=uv+.018*vec2(fbm(uv,8.,31.,4,.5),fbm(uv,8.,41.,4,.5)); float c=min(abs(fbm(w,4.,51.,5,.5)),abs(fbm(w,6.,61.,5,.5))*1.35);
    o=vec4(g*3.+.5,H(uv)*.25+.5,clamp(c*2.,0.,1.)); }`;
  // r = big billows, g = small billows, b,a = slow warp
  const CLOUD = HEAD + NOISE + `in vec2 uv; out vec4 o;
  float bil(vec2 p,float per,float s,int n,float g){ float r=0.,a=1.,t=0.; for(int i=0;i<n;i++){ r+=abs(fbm(p,per,s+float(i)*7.,2,.4))*2.2*a; t+=a; a*=g; per*=2.; } return 1.-r/t; }
  void main(){ vec2 w=uv+.02*vec2(fbm(uv,6.,3.,4,.5),fbm(uv,6.,5.,4,.5)); o=vec4(bil(w,4.,11.,5,.5)*.3+.6,bil(uv,14.,17.,4,.55)*.3+.6,fbm(uv,4.,23.,4,.5)*.4+.5,fbm(uv,4.,29.,4,.5)*.4+.5); }`;

  // ---- baking sprites
  const SEED = HEAD + 'precision highp usampler2D; uniform sampler2D uT; layout(location=0) out uvec4 o; void main(){ ivec2 c=ivec2(gl_FragCoord.xy); bool q=texelFetch(uT,c,0).a>.5; uvec2 u=uvec2(c); o=q?uvec4(u,65535u,65535u):uvec4(65535u,65535u,u); }';
  const JUMP = HEAD + `precision highp usampler2D; uniform usampler2D uT; uniform int uS; layout(location=0) out uvec4 o;
  void main(){ ivec2 c=ivec2(gl_FragCoord.xy), z=textureSize(uT,0); float a=1e9,b=1e9; o=uvec4(65535u);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec2 p=c+ivec2(x,y)*uS; if(any(lessThan(p,ivec2(0)))||any(greaterThanEqual(p,z)))continue; uvec4 q=texelFetch(uT,p,0);
      if(q.x!=65535u){ float d=distance(vec2(q.xy),vec2(c)); if(d<a){a=d;o.xy=q.xy;} } if(q.z!=65535u){ float d=distance(vec2(q.zw),vec2(c)); if(d<b){b=d;o.zw=q.zw;} } } }`;
  const BAKEV = 'uniform vec4 uTo,uFrom; out vec2 p; void main(){ vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1); p=uFrom.xy+q*uFrom.zw; gl_Position=vec4((uTo.xy+q*uTo.zw)*2.-1.,0,1); }';
  const BAKE = HEAD + `precision highp usampler2D; in vec2 p; uniform sampler2D uMask; uniform usampler2D uD; uniform float uR,uPx,uRough,uHole,uDim; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
  float dist(vec2 q){ ivec2 c=ivec2(q); uvec4 s=texelFetch(uD,c,0); return s.z==65535u?1e4:max(0.,distance(vec2(s.zw),q-.5)-.5)/uPx; }
  float outd(vec2 q){ uvec4 s=texelFetch(uD,ivec2(q),0); return s.x==65535u?1e4:max(0.,distance(vec2(s.xy),q-.5)-.5)/uPx; }
  float z(vec2 q){ float d=min(dist(q),uR); return sqrt(max(0.,uR*uR-(uR-d)*(uR-d))); }
  void main(){ float m=texture(uMask,p/vec2(textureSize(uMask,0))).a; float r=max(1.1,uR*.07*uPx); vec2 g=vec2(0); float w=0.;
    for(int i=0;i<16;i++){ float a=float(i)*.3927; vec2 d=vec2(cos(a),sin(a)); for(float k=1.;k<3.;k++){ g+=d*z(p+d*r*k)*k; w+=k*k*.5; } }
    g/=w*r/uPx; float e=dist(p); vec3 n=normalize(vec3(-g,1.)); float edge=exp(-pow(e/(uR*.2+.8),2.)), wide=exp(-pow(e/(uR*.75+1.),2.));
    if(uHole>.5){ o0=vec4(.5,.5,0.,1.)*m; o1=vec4(0.,0.,0.,m); return; }
    o0=vec4(n.xy*.5+.5,edge,1.)*m; float shade=outd(p), k=exp(-shade/7.)*.8*step(shade,900.)*(1.-m);
    o1=vec4(uDim*m,wide*uDim*m,clamp(uRough/24.,0.,1.)*m,m+(1.-m)*k); }`;

  // ---- light shared by everything
  const LIGHT = `
  const vec3 WARM=vec3(2.3,.62,.13), ROSE=vec3(.62,.075,.12), NIGHT=vec3(.012,.017,.034), COLD=vec3(.75,.8,1.5);
  uniform vec4 uL[4]; uniform vec3 uLc[4]; uniform vec4 uSun; uniform float uT, uCalm;
  vec3 lamps(vec3 n, vec2 p, float keep){ vec3 c=vec3(0); for(int i=0;i<4;i++){ if(uL[i].w<.004)continue; vec2 d=uL[i].xy-p; float q=length(d)/uL[i].z; vec3 l=normalize(vec3(d,uL[i].z*.42)); float f=max(dot(n,l),0.);
     c+=uLc[i]*uL[i].w*(f*f*.6+pow(f,9.)*1.2)*keep/(1.+q*q*2.2+q*q*q*q); } return c; }`;
  const SKY = HEAD + LIGHT + `const vec4 CR=vec4(.55,3.4,.573,1.75);
in vec2 uv; out vec4 o; uniform vec4 uView; uniform sampler2D uCloud; uniform float uPx, uRage; uniform vec4 uFlash, uSpin;
  vec2 lp(vec2 p){ p.y*=1.55; float q=length(p)+1.; float L=log(q/300.+.13); return vec2((atan(p.y,p.x)+1.25*L)/6.28318,L/6.28318); }
  float field(vec2 s, float lod){ vec2 a=vec2(s.x*2.,s.y*2.5); vec4 w=textureLod(uCloud,a+vec2(uSpin.z,0),lod); vec2 k=(w.ba-.5)*.13;
    float r=textureLod(uCloud,a+uSpin.xy+k,lod).r, g=textureLod(uCloud,vec2(s.x*4.,s.y*4.6)+uSpin.zw+k*1.6,lod-.2).g; return (r-CR.x)*CR.y+(g-CR.z)*CR.w; }
  void main(){ vec2 P=uView.xy+vec2(uv.x,1.-uv.y)*uView.zw, p=P-uSun.xy; float r=length(p)+1e-3, q=length(p*vec2(1.,1.55))+1.; vec2 s=lp(p);
    float lod=max(0.,log2(1024.*uPx/(6.28318*q))), gap=exp(-pow(q/(235.+uCalm*420.),1.6));
    float d=field(s,lod), dens=smoothstep(-.62,.16,d-gap*1.15+.08-uCalm*.9);
    // walk a few steps towards the sun: what cloud stands in the way, and is this side facing the light
    float T=0., near1=0.; vec2 dir=-p/r; float st=26.; for(int i=1;i<=4;i++){ float k=st*float(i)*float(i)*.42; if(k>r)break; float e=field(lp(p+dir*k),lod+1.); if(i==1)near1=e; T+=smoothstep(-.62,.16,e-gap+.05)*clamp(e*.6+.5,0.,2.)*k*.5; }
    T=exp(-T*.017); float edge=clamp((d-near1)*.95+.30,0.,2.2);
    float a=exp(-r/190.), m=exp(-r/470.), f=exp(-r/1200.);
    vec3 back=WARM*(a*1.9+m*.22)+ROSE*(m*.7+f*.11)+NIGHT;
    vec3 col=(WARM*(a*2.+m*.32)+ROSE*(m*1.5+f*.42))*(T*edge)+NIGHT*(.7+1.5*clamp(edge,0.,1.));
    vec3 c=mix(back,col,dens);
    // lightning inside the cloud
    for(int i=0;i<4;i++){ if(uL[i].w<.004)continue; vec2 v=uL[i].xy-P; float k=length(v)/(uL[i].z*1.25); c+=uLc[i]*uL[i].w*(.03+.30*dens*(.25+edge*.95))*exp(-k*1.9); }
    { vec2 v=uFlash.xy-P; float k=length(v*vec2(1.,1.4))/uFlash.z; c+=COLD*uFlash.w*dens*(.25+edge*edge*1.3)*exp(-k*k*1.6); }
    float sun=exp(-pow(r/uSun.z,2.6)); c+=vec3(11.,6.2,2.4)*sun*uSun.w+vec3(2.6,.8,.2)*exp(-r/95.)*uSun.w;
    if(uCalm>0.){ float h=clamp((uSun.y+240.-P.y)/900.,0.,1.); vec3 day=mix(vec3(.46,.27,.24),vec3(.022,.070,.19),pow(h,.50))*(.55+.45*f)+vec3(1.7,.80,.27)*exp(-r/250.)+vec3(.30,.125,.06)*exp(-r/520.); float wisp=smoothstep(-.2,.9,d+.1); day=mix(day,day*.9+vec3(.60,.27,.17)*(.12+edge*.85)*(.18+m*1.2),wisp*.8); day+=vec3(11.,6.2,2.4)*sun*uSun.w; c=mix(c,day,smoothstep(0.,1.,uCalm)); }
    o=vec4(c,dens); }`;

  const SPRV = `uniform vec4 uView,uM,uRect,uUV; uniform vec2 uAt; uniform float uBreath; out vec2 lp,wp,uv;
  void main(){ const int N=14; int q=gl_VertexID/6, v=gl_VertexID%6; vec2 c=vec2(q%N,q/N)+vec2(v==1||v==2||v==4?1:0,v==2||v==4||v==5?1:0); c/=float(N); uv=uUV.xy+c*uUV.zw; lp=uRect.xy+c*uRect.zw;
    vec2 p=lp; if(uBreath!=0.){ float k=exp(-pow((p.y-250.)/230.,2.)); p.x*=1.+uBreath*.022*k; p.y-=uBreath*(10.*exp(-pow((p.y-150.)/190.,2.))+3.); }
    wp=uAt+vec2(uM.x*p.x+uM.z*p.y,uM.y*p.x+uM.w*p.y); vec2 z=(wp-uView.xy)/uView.zw; gl_Position=vec4(z.x*2.-1.,1.-z.y*2.,0,1); }`;
  const SPR = HEAD + LIGHT + `in vec2 lp,wp,uv; out vec4 o; uniform sampler2D uA,uB,uRock,uHeat; uniform vec4 uM; uniform float uHot,uChest,uAll,uFade; uniform vec4 uGlow,uShadow; uniform vec2 uOff;
  void main(){ vec4 a=texture(uA,uv); if(a.a<.01)discard; vec3 b=texture(uB,uv).rgb/a.a; a.rgb/=a.a; float rough=b.b*24.;
    vec4 k1=texture(uRock,lp/480.+uOff), k2=texture(uRock,lp.yx/173.+uOff.yx+.31);
    vec2 g=(k1.xy-.5)/3.*rough+(k2.yx-.5)/3.*rough*.28; vec2 s=a.xy*2.-1.; float nz=sqrt(max(.03,1.-dot(s,s))); s=s/nz-g; vec3 n=normalize(vec3(s,1.)); mat2 M=mat2(uM.xy/length(uM.xy),uM.zw/length(uM.zw)); n.xy=M*n.xy;
    vec2 v=uSun.xy-wp; float r=length(v)+1e-3; v/=r; float fall=exp(-r/620.)+.05, hz=exp(-r/420.), keep=.006+.05*b.g*exp(-r/170.)+.96*a.b;
    vec3 c=vec3(.007,.005,.009)*(.3+.7*n.z)+vec3(.014,.006,.012)*max(0.,-n.y*.7+n.z*.3);
    c+=vec3(17.,4.3,1.0)*uSun.w*keep*pow(max(0.,(dot(n.xy,v)-n.z*.12)/1.0072),2.2)*fall;
    c+=vec3(.9,.16,.03)*uSun.w*(.03+b.g*b.g*.55)*pow(max(0.,(dot(n.xy,v)+n.z*.06)),4.)*fall*.26;                       // light bouncing round inside the storm
    c+=COLD*.12*(.03+keep*.5)*pow(max(0.,dot(n,normalize(vec3(.75,-.66,.2)))),2.)*fall;
    float sh=uShadow.z>0.?1.-.90*exp(-dot((lp-uShadow.xy)/uShadow.zw,(lp-uShadow.xy)/uShadow.zw)):1.; b.r*=sh; c*=b.r*b.r; c+=lamps(n,wp,(.07+.34*b.g+.75*a.b)*b.r);
    { vec2 d=uGlow.xy-wp; float q=length(d)/uGlow.z; vec3 l=normalize(vec3(d,uGlow.z*.35)); c+=vec3(2.4,.36,.05)*uGlow.w*pow(max(dot(n,l),0.),1.6)*b.r/(1.+q*q*3.)*(uShadow.z>0.?.02+.30*b.g*b.g:.25+b.g); }
    c+=(WARM*.5+ROSE*.7)*hz*.02;
    // lava: cracks that open as wide as the heat allows
    vec4 h=texture(uHeat,uv); float ch=uChest*exp(-length(vec2(lp.x,(lp.y-290.)*.8))/135.)*smoothstep(120.,215.,lp.y)*1.25; float heat=ch+h.r+h.g*.42*(.75+.25*sin(uT*2.1+lp.x*.02))+uAll+uHot; heat*=step(.001,b.r);
    float w=clamp(heat,0.,.85)*.27, cr=k1.a, line=smoothstep(w,w*.12,cr)*step(.002,w); c*=1.-.75*smoothstep(.1,.02,cr)*clamp(h.g*2.,0.,1.);
    float e=clamp(heat,0.,2.2); c+=mix(vec3(6.,.62,.05),vec3(17.,4.3,1.9),clamp(e*.75+line*.2-.1,0.,1.))*line*line*(.25+e)+vec3(2.6,.33,.045)*exp(-cr*9./(.3+min(e,.7)))*min(e*e,.75)*.34; c+=vec3(6.,4.4,4.6)*pow(max(e-.95,0.),1.5)*line;
    if(uCalm>0.){ float q=max(0.,dot(n,normalize(vec3(v,.35)))); vec3 st=vec3(.036,.040,.060)*(.3+.7*n.z)+vec3(2.6,1.1,.42)*q*q*q*(.05+1.3*a.b)*fall*1.6+vec3(.05,.075,.14)*max(0.,-n.y); c=mix(c,st*b.r,uCalm*.85); }
    o=vec4(c,1.)*a.a*uFade; }`;

  // eyes and mouth: holes full of fire
  const FIREV = `uniform vec4 uView,uBox; uniform vec2 uRot; out vec2 q,wp; void main(){ q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.; vec2 p=q*uBox.zw; wp=uBox.xy+vec2(uRot.x*p.x-uRot.y*p.y,uRot.y*p.x+uRot.x*p.y); vec2 z=(wp-uView.xy)/uView.zw; gl_Position=vec4(z.x*2.-1.,1.-z.y*2.,0,1); }`;
  const FIRE = HEAD + `in vec2 q,wp; out vec4 o; uniform float uKind,uT,uPow,uOpen; uniform vec2 uGaze; uniform sampler2D uRock;
  void main(){ if(uKind<.5){ vec2 p=q*1.7; float h=(.62*uOpen)*(1.-p.x*p.x)*(1.+.35*p.x); float d=h-abs(p.y-.12*p.x), in_=smoothstep(-.05,.07,d)*step(abs(p.x),1.); float g=exp(-length((p-uGaze*vec2(.55,.3))*vec2(1.5,1.9))*1.6);
      vec3 c=mix(vec3(9.,1.15,.12),vec3(26.,11.,3.4),clamp(g*1.5,0.,1.))*in_; float a=length(p*vec2(.8,1.6)); c+=vec3(5.,.42,.06)*exp(-a*a*2.6)*(1.-in_)*.34*smoothstep(1.7,.9,length(p)); o=vec4(c*uPow,in_*min(1.,uPow*3.)); }
    else { float x=abs(q.x), y=q.y*.5+.5; float w=mix(.93,.62,y); float in_=smoothstep(w,w-.12,x)*smoothstep(0.,.05,y)*smoothstep(1.,.93,y); float n=texture(uRock,wp/210.+vec2(0,uT*.22)).b, n2=texture(uRock,wp/96.+vec2(.3,uT*.41)).b;
      float t=clamp(y*.9+(n-.5)*1.1+(n2-.5)*.7,0.,1.4); vec3 c=mix(vec3(1.6,.07,.01),vec3(15.,3.6,.5),t*t)*uPow; c+=vec3(9.,6.,3.)*pow(max(0.,uPow-1.1),1.4)*t; o=vec4(c*in_,in_); } }`;

  const RIDV = `layout(location=0) in vec4 a; uniform vec4 uView; out vec2 wp; out float dep,al; void main(){ wp=a.xy; dep=a.z; al=a.w; vec2 z=(wp-uView.xy)/uView.zw; gl_Position=vec4(z.x*2.-1.,1.-z.y*2.,0,1); }`;
  const RID = HEAD + LIGHT + `in vec2 wp; in float dep,al; out vec4 o; uniform sampler2D uRock,uCloud; uniform vec3 uBase; uniform vec4 uK, uGlow; uniform float uOffs,uHand; uniform vec4 uShade;   // uK: sun strength, haze depth, haze amount, cool
  void main(){ vec4 a=texture(uRock,mat2(.94,.34,-.34,.94)*wp/vec2(620.,980.)+uOffs), b=texture(uRock,mat2(.9,-.43,.43,.9)*wp/vec2(230.,330.)+uOffs*2.7); vec2 g=(a.xy-.5)*vec2(8.,4.6)+(b.xy-.5)*vec2(4.,3.4); float d0=max(dep,0.), crestv=exp(-d0/120.);
    vec2 v=uSun.xy-wp; float r=length(v)+1e-3; v/=r; float gully=smoothstep(.52,.8,b.b*.45+a.b*.62), f=pow(clamp(-dot(g,v)*.62-.42,0.,1.4),1.5)*(.25+1.2*gully)*(.10+1.0*crestv)+1.9*exp(-d0/3.)*mix(1.,exp(-pow(abs(uSun.x-wp.x)/430.,1.5))+.05,uK.w); vec3 n=normalize(vec3(-g*.8+vec2(0,-.25),1.));
    vec3 c=uBase*(.6+.8*a.b)+WARM*f*uK.x*exp(-r/(520.+uCalm*500.))*uSun.w; c+=lamps(n,wp,.6*uK.w+1.1*exp(-d0/5.)*uK.w);
    { vec2 d=uGlow.xy-wp; float q=length(d)/(uGlow.z*2.2); c+=vec3(2.4,.33,.045)*uGlow.w*.30*(clamp(-dot(g,d/(length(d)+1.))*.6-.2,0.,1.2)+1.2*exp(-d0/5.))/(1.+q*q*3.); }
    float h=clamp(dep/uK.y,0.,1.); vec3 hz=(WARM*.2+ROSE*.42)*exp(-r/700.)*(.55+.45*uSun.w)+NIGHT*.6; hz=mix(hz,vec3(.150,.165,.235)*(.4+.6*exp(-r/1500.))+vec3(.30,.13,.05)*exp(-r/480.),uCalm); c=mix(c,hz,h*uK.z);
    if(uCalm>0.) c+=vec3(.05,.045,.05)*(clamp(-dot(g,v)*.7+.3,0.,1.))*uCalm*(1.-h*.7);
    vec2 sh=(wp-uShade.xy)/uShade.zw; c*=1.-uHand*exp(-dot(sh,sh)); o=vec4(c,1.)*al; }`;
  const FOG = HEAD + LIGHT + `in vec2 q,wp; out vec4 o; uniform sampler2D uCloud; uniform vec4 uBox,uGlow; uniform float uAmt,uOffs;
  void main(){ float t=q.y*.5+.5; vec4 k=texture(uCloud,wp/vec2(2300.,900.)+vec2(uT*.0035+uOffs,uT*.0012)), j=texture(uCloud,wp/vec2(1100.,460.)+vec2(-uT*.006,uOffs)+(k.ba-.5)*.2); float n=(k.r-.6)*2.3+(j.g-.6)*1.6;
    float f=clamp(smoothstep(-.45,.7,n+1.7*t-.75),0.,1.)*smoothstep(0.,.35,t)*smoothstep(1.,.86,t)*uAmt; float r=length(wp-uSun.xy);
    vec3 c=(WARM*exp(-r/380.)*.5+ROSE*exp(-r/650.)*.75)*(.35+.65*uSun.w)+NIGHT; c=mix(c,vec3(.24,.24,.32)*exp(-r/1300.)+vec3(.62,.30,.13)*exp(-r/480.),uCalm);
    float g=length((wp-uGlow.xy)/vec2(1.,.7))/(uGlow.z*1.5); c+=vec3(2.4,.30,.045)*uGlow.w*.22*exp(-g*g); for(int i=0;i<4;i++){ if(uL[i].w<.004)continue; float d=length(uL[i].xy-wp)/uL[i].z; c+=uLc[i]*uL[i].w*.12*exp(-d*1.7); } o=vec4(c*f,f); }`;

  const RIDERV = `uniform vec4 uView,uBox; out vec2 q,wp; void main(){ q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1); wp=uBox.xy+q*uBox.zw; vec2 z=(wp-uView.xy)/uView.zw; gl_Position=vec4(z.x*2.-1.,1.-z.y*2.,0,1); }`;
  // r = red cloth, g = which part is in front, b = burning, a = cover. The rim of light comes from looking past the edge towards each light.
  const RIDER = HEAD + LIGHT + `in vec2 q,wp; out vec4 o; uniform sampler2D uTx; uniform vec4 uGlow; uniform float uU,uHand;
  float rim(vec4 a, vec2 d, float w){ float s=0.; vec2 z=d*uU*w; for(int i=1;i<=4;i++){ vec4 b=texture(uTx,q+z*float(i)*.25); s+=max(1.-b.a,step(b.g+.03,a.g)*.42*b.a); } return s*.25; }
  void main(){ vec4 a=texture(uTx,q); if(a.a<.01)discard; vec2 v=normalize(uSun.xy-wp); float r=length(uSun.xy-wp); vec3 base=mix(vec3(.0035,.003,.005),vec3(.30,.006,.010),a.r); vec3 c=base;
    float s=rim(a,v,1.5); c+=mix(vec3(8.5,2.1,.40),vec3(7.,.6,.12),a.r)*pow(s,3.4)*uSun.w*(.3+exp(-r/700.)); c+=mix(vec3(.05,.014,.006),vec3(.5,.02,.01),a.r)*rim(a,v,6.)*uSun.w;
    for(int i=0;i<4;i++){ if(uL[i].w<.004)continue; vec2 d=uL[i].xy-wp; float k=length(d)/uL[i].z; float e=rim(a,d/(length(d)+1.),1.3); c+=uLc[i]*uL[i].w*(pow(e,2.)*1.7+.02+a.r*.12)/(1.+k*k*3.); }
    if(uCalm>0.) c+=vec3(.9,.55,.3)*pow(s,1.6)*uCalm*.5;
    c=mix(c,vec3(9.,.55,.14)*(1.-uCalm*.8),a.b); o=vec4(c*uHand,1.)*a.a; }`;

  const HALO = HEAD + 'in vec2 q; out vec4 o; uniform vec3 uCore; void main(){ float d=dot(q,q); o=vec4(uCore*exp(-d*3.4)*smoothstep(1.,.55,d),0.); }';

  // glowing lines: distance to the segment itself, joined with MAX so that corners never double up
  const LINEV = `layout(location=0) in vec4 s; layout(location=1) in vec4 k; uniform vec4 uView; uniform float uGrow; out vec2 wp; flat out vec4 S,K; void main(){ vec2 d=s.zw-s.xy; float L=length(d)+1e-4; d/=L; vec2 n=vec2(-d.y,d.x); float w=max(k.x,k.y)*uGrow+1.; float e=float(gl_VertexID&1), f=float((gl_VertexID>>1)&1)*2.-1.;
    wp=mix(s.xy-d*w,s.zw+d*w,e)+n*w*f; S=s; K=k; vec2 z=(wp-uView.xy)/uView.zw; gl_Position=vec4(z.x*2.-1.,1.-z.y*2.,0,1); }`;
  const LINE = HEAD + `in vec2 wp; flat in vec4 S,K; out vec4 o; uniform float uPx,uGrow; uniform vec3 uHalo,uCore;
  void main(){ vec2 d=S.zw-S.xy; float t=clamp(dot(wp-S.xy,d)/(dot(d,d)+1e-4),0.,1.), r=length(wp-S.xy-d*t), w=mix(K.x,K.y,t), c=smoothstep(w+uPx,w-uPx*.6,r)*min(1.,w/uPx*1.6); float h=max(0.,1.-r/(w*uGrow)); o=vec4((uCore*c+uHalo*h*h*h)*K.z,1.); }`;
  const EMBV = `layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform vec4 uView; out vec2 q; flat out vec4 k; flat out vec2 z2; void main(){ vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.; float g=b.w>.5?1.:3.2; vec2 h=vec2(a.w+b.x*g,b.x*g); q=c*h; z2=vec2(a.w,b.x); vec2 u=vec2(cos(a.z),sin(a.z)); vec2 p=a.xy+u*q.x+vec2(-u.y,u.x)*q.y; k=b; vec2 z=(p-uView.xy)/uView.zw; gl_Position=vec4(z.x*2.-1.,1.-z.y*2.,0,1); }`;
  const EMB = HEAD + `in vec2 q; flat in vec4 k; flat in vec2 z2; out vec4 o; uniform float uPx;
  void main(){ if(k.w>.5){ vec2 u=q/(z2+vec2(z2.y,0.)); float m=smoothstep(1.,1.-uPx/z2.y,abs(u.y)+u.x*u.x*.75); o=vec4(mix(vec3(.006,.004,.006),vec3(9.,2.,.3),k.z*smoothstep(-.2,1.,u.x+u.y*.6)),1.)*m*min(1.,z2.y/uPx*1.2); return; }
    vec2 d=vec2(max(abs(q.x)-z2.x,0.),q.y)/z2.y; float r=length(d), t=q.x/(z2.x+z2.y); float w=mix(.35,1.,smoothstep(-1.,1.,t)); float g=smoothstep(.62*w+.2,.62*w-.3,r)*1.15+.16*exp(-r*r*.8)*smoothstep(3.2,1.6,r); o=vec4(mix(vec3(7.,1.7,.3),vec3(8.,8.,14.),k.z)*g*k.y*(.35+.65*w),0.); }`;

  // ---- after the painting: glow, beams, film
  const DOWN = HEAD + 'in vec2 uv; out vec4 o; uniform sampler2D uTx; uniform vec2 uD; uniform float uCut; void main(){ vec3 c=texture(uTx,uv).rgb*4.+texture(uTx,uv+uD).rgb+texture(uTx,uv-uD).rgb+texture(uTx,uv+vec2(uD.x,-uD.y)).rgb+texture(uTx,uv+vec2(-uD.x,uD.y)).rgb; c/=8.; if(uCut>0.){ c=max(c-uCut,0.); c/=1.+c*.12; } o=vec4(min(c,60.),1.); }';
  const UP = HEAD + 'in vec2 uv; out vec4 o; uniform sampler2D uTx; uniform vec2 uD; uniform float uG; void main(){ vec3 c=vec3(0); c+=texture(uTx,uv+vec2(-uD.x*2.,0)).rgb+texture(uTx,uv+vec2(uD.x*2.,0)).rgb+texture(uTx,uv+vec2(0,uD.y*2.)).rgb+texture(uTx,uv-vec2(0,uD.y*2.)).rgb; c+=2.*(texture(uTx,uv+uD).rgb+texture(uTx,uv-uD).rgb+texture(uTx,uv+vec2(uD.x,-uD.y)).rgb+texture(uTx,uv+vec2(-uD.x,uD.y)).rgb); o=vec4(c/12.*uG,1.); }';
  const RAYS = HEAD + 'in vec2 uv; out vec4 o; uniform sampler2D uTx; uniform vec2 uS; uniform float uK,uFirst; void main(){ vec2 d=(uS-uv)*uK; vec3 c=vec3(0); float w=1.,t=0.; vec2 p=uv; for(int i=0;i<8;i++){ vec3 s=texture(uTx,p).rgb; if(uFirst>.5){ float l=max(s.r-s.b*1.35,0.); s=vec3(1.,.50,.16)*min(l,10.)*smoothstep(1.4,4.5,l); } c+=s*w; t+=w; w*=.92; p+=d; } o=vec4(c/t,1.); }';
  const FILM = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uTx,uBloom,uRay; uniform vec4 uWave; uniform vec2 uSz; uniform float uT,uRay_,uDark,uWhite,uCalm; uniform vec4 uHole;
  float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  void main(){ vec2 a=vec2(uSz.x/uSz.y,1.), p=uv; vec2 d=(uv-uWave.xy)*a; float r=length(d), k=(r-uWave.z)/.055; p-=d/(r+1e-3)/a*exp(-k*k)*uWave.w*.03;
    vec3 c=max(texture(uTx,p).rgb,0.); c=pow(c,vec3(1.16)); float lum=dot(c,vec3(.4,.4,.2)); c+=texture(uBloom,p).rgb*.13*(.45+.55*smoothstep(0.,.25,lum))+texture(uRay,p).rgb*uRay_*(.12+.88*smoothstep(.02,.4,lum));
    if(uDark>0.){ vec2 z=(uv-uHole.xy)*a; float em=smoothstep(2.,7.,max(c.r,c.b)); c*=mix(1.,max(.05+.40*exp(-dot(z,z)/(uHole.z*uHole.z)),em),uDark); }
    c*=1.-.42*smoothstep(.75,1.5,length((uv-.5)*2.)); float g=dot(c,vec3(.333)); c=max(vec3(0),g+(c-g)*1.1); c=c*(1.+uWhite*vec3(5.,5.2,6.))+uWhite*uWhite*vec3(.10,.10,.13); c=clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.); c=pow(c,vec3(1./2.2)); c+=(h(gl_FragCoord.xy+fract(uT*7.)*311.)-.5)*.026; o=vec4(c,1.); }`;

  window.Paint = canvas => {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return null;
    const full = gl.getExtension('EXT_color_buffer_float'); if (!full && !gl.getExtension('EXT_color_buffer_half_float')) return null;
    const HDR = full ? gl.R11F_G11F_B10F : gl.RGBA16F;                  // half the memory traffic where the phone allows it
    gl.getExtension('OES_texture_float_linear');
    const P = Live.program, small = Math.min(screen.width, screen.height) < 600, pr = {}, prog = (n, v, f) => pr[n] = P(gl, v, f);
    let cur;
    const use = (n, u) => { cur = pr[n]; gl.useProgram(cur.p); if (u) set(u); };
    const set = u => { for (const k in u) { const l = cur.u[k], v = u[k]; if (l == null) continue; if (typeof v === 'number') gl.uniform1f(l, v); else if (k === 'uL') gl.uniform4fv(l, v); else if (k === 'uLc') gl.uniform3fv(l, v); else gl['uniform' + v.length + 'fv'](l, v); } };
    const bind = (n, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); if (cur.u[n] != null) gl.uniform1i(cur.u[n], unit); };
    const tex = (w, h, i, f, t, filt = gl.LINEAR, wrap = gl.CLAMP_TO_EDGE, mips) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, i, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return x; };
    const target = (...t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };
    const buf = (w, h, f = HDR) => { const t = tex(w, h, f); return { t, f: target(t), w, h }; }, drop = b => { if (b) { gl.deleteTexture(b.t); gl.deleteFramebuffer(b.f); } };
    const to = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); };
    const vao = gl.createVertexArray(); const tri = () => { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }, quad = () => { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    gl.disable(gl.DITHER);

    // ---- noise tiles
    const tile = (n, fs, size, u) => { prog(n, QUAD, fs); const t = tex(size, size, gl.RGBA8, 0, 0, gl.LINEAR, gl.REPEAT, true), f = target(t); use(n, u); to(f, size, size); tri(); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteFramebuffer(f); return t; };
    const RS = small ? 512 : 1024, rock = tile('rock', ROCK, RS, { uPx: 1 / RS }), cloud = tile('cloud', CLOUD, 512);

    // ---- sprites: pack, draw the outlines once with canvas 2D, measure distances on the GPU, paint the parts over one another
    const A = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), small ? 1536 : 2048), density = { body: .8, upper: .8, fore: 1, skull: 1.2, horn: 1, stump: 1, face: 1.7, jaw: 1.5, lowteeth: 1.9, palm: 1.35, bone: 1.6, claw: 1.6 }, spr = {};
    const box = polys => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of polys) for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
    const pack = (items, size) => { let x = 0, y = 0, row = 0; for (const it of [...items].sort((p, q) => q.h - p.h)) { if (x + it.w > size) { x = 0; y += row; row = 0; } if (it.w > size || y + it.h > size) return false; it.x = x; it.y = y; x += it.w; row = Math.max(row, it.h); } return true; };
    let scale = 1.5, parts, sheets;
    for (; ; scale *= .96) {
      parts = []; sheets = [];
      for (const [name, list] of Object.entries(Shapes.sprites)) {
        const k = density[name] * scale, b = box(list.flatMap(p => p.polys)), m = 6; const s = { name, k, bx: b[0] - m / k, by: b[1] - m / k, w: Math.ceil((b[2] - b[0]) * k + 2 * m), h: Math.ceil((b[3] - b[1]) * k + 2 * m) }; sheets.push(s);
        for (const p of list) { const c = box(p.polys), g = Math.min(10, 9 * k); parts.push({ p, s, bx: c[0] - (g + 1) / k, by: c[1] - (g + 1) / k, w: Math.ceil((c[2] - c[0]) * k + 2 * g + 3), h: Math.ceil((c[3] - c[1]) * k + 2 * g + 3) }); }
      }
      if (pack(sheets, A) && pack(parts, A)) break;
    }
    {
      const cv = document.createElement('canvas'); cv.width = cv.height = A; const g = cv.getContext('2d', { willReadFrequently: false }); g.fillStyle = '#fff';
      for (const { p, s, bx, by, x, y } of parts) for (const poly of p.polys) { g.beginPath(); for (const [u, v] of poly) g.lineTo(x + (u - bx) * s.k, y + (v - by) * s.k); g.closePath(); g.fill(); }
      const mask = tex(A, A, gl.RGBA8); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, cv); cv.width = cv.height = 1;
      const mk = () => { const t = tex(A, A, gl.RGBA16UI, 0, 0, gl.NEAREST); return { t, f: target(t) }; }; let a = mk(), b = mk();
      prog('seed', QUAD, SEED); prog('jump', QUAD, JUMP); prog('bake', BAKEV, BAKE); gl.disable(gl.BLEND);
      use('seed'); bind('uT', 0, mask); to(a.f, A, A); tri(); use('jump');
      for (let s = 64; s >= 1; s >>= 1) { bind('uT', 0, a.t); gl.uniform1i(cur.u.uS, s); to(b.f, A, A); tri(); [a, b] = [b, a]; }
      const t0 = tex(A, A, gl.RGBA8), t1 = tex(A, A, gl.RGBA8), f = target(t0, t1); to(f, A, A); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      use('bake'); bind('uMask', 0, mask); bind('uD', 1, a.t);
      for (const q of parts) { const s = q.s; set({ uTo: [(s.x + (q.bx - s.bx) * s.k) / A, (s.y + (q.by - s.by) * s.k) / A, q.w / A, q.h / A], uFrom: [q.x, q.y, q.w, q.h], uR: q.p.R, uPx: s.k, uRough: q.p.rough, uHole: q.p.hole || 0, uDim: q.p.dim || 1 }); quad(); }
      for (const s of sheets) spr[s.name] = { rect: [s.bx, s.by, s.w / s.k, s.h / s.k], uv: [s.x / A, s.y / A, s.w / A, s.h / A], k: s.k };
      spr.A = t0; spr.B = t1; for (const z of [a, b]) { gl.deleteTexture(z.t); gl.deleteFramebuffer(z.f); } gl.deleteTexture(mask); gl.deleteFramebuffer(f);
    }
    // heat: how hot each spot of the titan is, kept on his own skin. r cools quickly, g is the scar that stays.
    const HS = 512, heat = buf(HS, HS, gl.RGBA16F); to(heat.f, HS, HS); gl.clear(gl.COLOR_BUFFER_BIT);
    prog('splat', 'uniform vec4 uTo; out vec2 q; void main(){ q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.; gl_Position=vec4((uTo.xy+q*uTo.zw)*2.-1.,0,1); }', HEAD + 'in vec2 q; out vec4 o; uniform vec2 uV; void main(){ float d=dot(q,q); o=vec4(uV*exp(-d*3.2)*smoothstep(1.,.7,d),0,0); }');
    prog('plain', QUAD, HEAD + 'out vec4 o; uniform vec4 uC; void main(){ o=uC; }');
    prog('sky', QUAD, SKY); prog('spr', SPRV, SPR); prog('fire', FIREV, FIRE); prog('rid', RIDV, RID); prog('fog', FIREV, FOG); prog('rider', RIDERV, RIDER); prog('line', LINEV, LINE); prog('halo', FIREV, HALO); prog('emb', EMBV, EMB);
    prog('down', QUAD, DOWN); prog('up', QUAD, UP); prog('rays', QUAD, RAYS); prog('film', QUAD, FILM);
    const dyn = (n, attr) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, n * 32, gl.DYNAMIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); return { v, b, n }; };
    const lines = dyn(1400), embers = dyn(900);
    const riderTex = gl.createTexture(); let riderSize = 0;

    let W = 0, H = 0, sky, scene, mips = [], ray = [], px = 1, ridges = [];
    const resize = (w, h) => {
      W = w; H = h; [sky, scene, ...mips, ...ray].forEach(drop); mips = []; ray = [];
      const s = small ? .5 : .5; sky = buf(Math.ceil(w * s), Math.ceil(h * s)); scene = buf(w, h); let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); mips.push(buf(a, b)); }
      ray = [0, 1].map(() => buf(Math.max(2, w >> 2), Math.max(2, h >> 2)));
    };
    // a mountain ridge as a ribbon: feathered lip, then down
    const ridge = (top, x0, x1, n, bottom, feather) => {
      const d = new Float32Array((n + 1) * 3 * 4), idx = new Uint16Array(n * 12); let k = 0;
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = top(x); d.set([x, y - feather, -feather, 0, x, y, 0, 1, x, bottom, bottom - y, 1], i * 12); }
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.set([a, a + 1, a + 3, a + 3, a + 1, a + 4], k); k += 6; }
      const v = gl.createVertexArray(), b = gl.createBuffer(), e = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
      return { v, b, e, n: idx.length };
    };
    const setRidges = list => { for (const r of ridges) { gl.deleteVertexArray(r.v); gl.deleteBuffer(r.b); gl.deleteBuffer(r.e); } ridges = list.map(r => ridge(...r)); };

    const coolDown = (dt) => { if (!dt) return; to(heat.f, HS, HS); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); use('plain', { uC: [Math.exp(-dt * .85), Math.exp(-dt * .018), 1, 1] }); tri(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
    const splat = (name, x, y, r, hot, scar) => { const s = spr[name], R = s.rect, U = s.uv, u = U[0] + (x - R[0]) / R[2] * U[2], v = U[1] + (y - R[1]) / R[3] * U[3]; to(heat.f, HS, HS); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(U[0] * HS), Math.floor(U[1] * HS), Math.ceil(U[2] * HS), Math.ceil(U[3] * HS)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use('splat', { uTo: [u, v, r / R[2] * U[2], r / R[3] * U[3]], uV: [hot, scar] }); quad(); gl.disable(gl.SCISSOR_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
    const wipe = k => { to(heat.f, HS, HS); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); use('plain', { uC: [k, k, 1, 1] }); tri(); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };

    /* s: everything the fight says is true right now. See fight.js. */
    const frame = (s, mark = () => {}) => {                            // mark: a test may time each stage
      const V = s.view, view = d => [V[0] + s.cam[0] * d, V[1] + s.cam[1] * d, V[2], V[3]]; px = V[2] / W;
      const L = { uL: s.L, uLc: s.Lc, uSun: s.sun, uT: s.t, uCalm: s.calm, uGlow: s.glow };
      gl.disable(gl.BLEND); to(sky.f, sky.w, sky.h); use('sky', { ...L, uView: view(.1), uPx: V[2] / sky.w, uFlash: s.flash, uSpin: s.spin, uRage: s.rage }); bind('uCloud', 0, cloud); tri();
      mark('sky'); to(scene.f, W, H); use('up', { uD: [0, 0], uG: 1 }); bind('uTx', 0, sky.t); tri();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const drawLines = (list, d, core, halo, grow) => { const n = Math.min(lines.n, list.length / 8); if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, lines.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(list.slice(0, n * 8))); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); use('line', { uView: view(d), uPx: px, uCore: core, uHalo: halo, uGrow: grow }); gl.bindVertexArray(lines.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
      const drawEmbers = (list, d) => { const n = Math.min(embers.n, list.length / 8); if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, embers.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, list instanceof Float32Array ? list : new Float32Array(list), 0, n * 8); use('emb', { uView: view(d), uPx: px }); gl.bindVertexArray(embers.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
      const mountain = (i, d, u) => { use('rid', { ...L, uView: view(d), uHand: 0, uShade: [0, 0, 1, 1], ...u }); bind('uRock', 0, rock); gl.bindVertexArray(ridges[i].v); gl.drawElements(gl.TRIANGLES, ridges[i].n, gl.UNSIGNED_SHORT, 0); };
      const fog = (y0, y1, amt, off, d) => { use('fog', { ...L, uView: view(d), uBox: [V[0] + V[2] / 2, (y0 + y1) / 2, V[2] * .56, (y1 - y0) / 2], uRot: [1, 0], uAmt: amt, uOffs: off }); bind('uCloud', 0, cloud); quad(); };
      const sprite = q => { const p = spr[q.s]; set({ uRect: p.rect, uUV: p.uv, uM: q.m, uAt: q.at, uBreath: q.breath || 0, uHot: q.hot || 0, uChest: q.chest || 0, uOff: q.off || [0, 0], uFade: 1, uShadow: q.shadow || [0, 0, 0, 1] }); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 14 * 14 * 6); };
      const group = (list, d) => { if (!list.length) return; let on = 0; for (const q of list) { if (q.fire) { use('fire', { uView: view(d), uT: s.t, uKind: q.fire - 1, uBox: q.box, uRot: q.rot, uPow: q.pow, uOpen: q.open || 1, uGaze: q.gaze || [0, 0] }); bind('uRock', 0, rock); quad(); on = 0; continue; } if (!on) { use('spr', { ...L, uView: view(d), uAll: s.all }); bind('uA', 0, spr.A); bind('uB', 1, spr.B); bind('uRock', 2, rock); bind('uHeat', 3, heat.t); on = 1; } sprite(q); } };

      mark('copy'); drawLines(s.farBolts, .12, [10, 10, 15], [2.2, 2.4, 4.4], 9);
      mountain(0, .16, { uBase: [.03, .018, .034], uK: [.8, 170, .82, .25], uOffs: .13 });
      drawEmbers(s.backEmbers, .2);
      mark('ridge0+embers'); group(s.titan, .28); mark('titan'); fog(...s.fog[0], .85, .1, .34);
      mountain(1, .42, { uBase: [.016, .010, .018], uK: [.95, 230, .75, .55], uOffs: .37 }); fog(...s.fog[1], .7, .45, .5);
      mountain(2, .56, { uBase: [.008, .006, .011], uK: [.7, 260, .7, .7], uOffs: .71 }); fog(...s.fog[2], .55, .8, .62);
      for (const h of s.halos) { use('halo', { uView: view(.8), uBox: h.slice(0, 4), uRot: [1, 0], uCore: h.slice(4) }); quad(); }
      mark('fog+ridges'); group(s.arm, .72); mark('arm');
      mountain(3, 1, { uBase: [.0035, .003, .006], uK: [.42, 420, .35, 1], uOffs: .52, uHand: s.shade[4], uShade: s.shade.slice(0, 4) });
      { // rider: the little canvas goes up fresh every time it was redrawn
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, riderTex);
        if (s.riderDirty) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const c = s.riderCanvas; if (riderSize !== c.width) { riderSize = c.width; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); }
        use('rider', { ...L, uView: view(1), uBox: s.riderBox, uU: 1 / 150, uHand: 1 - s.shade[4] * .8 }); bind('uTx', 0, riderTex); quad();
      }
      mark('crag+rider'); group(s.front, .8);
      drawLines(s.bolts, .9, [16, 16.5, 22], [1.1, 1.25, 2.9], 8); drawEmbers(s.embers, 1.05);
      mark('front+bolts'); // glow
      gl.disable(gl.BLEND); use('down'); let src = scene; for (let i = 0; i < mips.length; i++) { const m = mips[i]; to(m.f, m.w, m.h); set({ uD: [1 / src.w, 1 / src.h], uCut: i ? 0 : .9 }); bind('uTx', 0, src.t); tri(); src = m; }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use('up'); for (let i = mips.length - 1; i > 0; i--) { const m = mips[i - 1], b = mips[i]; to(m.f, m.w, m.h); set({ uD: [.5 / b.w, .5 / b.h], uG: [1, .95, .95, .9, .8, .8][i] }); bind('uTx', 0, b.t); tri(); }
      mark('bloom'); gl.disable(gl.BLEND); const V1 = view(.1), sx = (s.sun[0] - V1[0]) / V[2], sy = 1 - (s.sun[1] - V1[1]) / V[3]; use('rays'); set({ uS: [sx, sy], uK: .012, uFirst: 1 }); bind('uTx', 0, scene.t); to(ray[0].f, ray[0].w, ray[0].h); tri(); set({ uK: .092, uFirst: 0 }); bind('uTx', 0, ray[0].t); to(ray[1].f, ray[1].w, ray[1].h); tri();
      mark('rays'); to(null, W, H); const uvp = (p, d) => { const v = view(d); return [(p[0] - v[0]) / v[2], 1 - (p[1] - v[1]) / v[3]]; }, w = uvp(s.wave, .5), hole = uvp(s.hole, 1);
      use('film', { uSz: [W, H], uT: s.t, uWave: [w[0], w[1], s.wave[2] / V[3], s.wave[3]], uRay_: s.rays, uDark: s.dark, uHole: [hole[0], hole[1], s.hole[2] / V[3], 0], uWhite: s.white, uCalm: s.calm }); bind('uTx', 0, scene.t); bind('uBloom', 1, mips[0].t); bind('uRay', 2, ray[1].t); tri(); mark('film');
    };
    return { gl, rock, cloud, frame, resize, setRidges, splat, coolDown, wipe, spr, scale, small };
  };
})();
