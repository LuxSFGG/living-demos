/* paint.js - a painter who never stops, on the graphics chip.
   GUIDE   a small rough image of the scene as it should be now, with a direction for the brush at every point.
   CANVAS  the paint itself: colour, and separately its thickness. It is never cleared. Each frame a few thousand places are compared
           with the guide, and a bristle stroke is laid only where they differ. A finger drags the paint that is there. */
(() => {
  'use strict';
  const HEAD = 'precision highp float;\n', FULL = HEAD + `out vec2 u; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); u=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  const NOISE = `uniform sampler2D N; float no(vec2 p){ return texture(N,p/64.).r*2.-1.; } float fb(vec2 p){ return (no(p)+.5*no(p*2.03+7.1)+.25*no(p*4.1+3.7)+.125*no(p*8.3+1.9))/1.4; }
  float sm(float t){ t=clamp(t,0.,1.); return t*t*(3.-2.*t); }`;
  // ---- the sky. X = world size, hor, time of day 0 gold .. 1 night. Z = sun x, y, radius, strength. Q = stars x, y, size, brightness
  const FS_SKY = HEAD + `in vec2 u; layout(location=0) out vec4 a; layout(location=1) out vec4 b; uniform vec4 X,Z; uniform float T,E; uniform vec4 Q[28]; uniform int NQ; ${NOISE}
  vec3 st(float t, vec3 a0, vec3 a1, vec3 a2, vec3 a3, vec3 a4, vec3 a5){ return t<.32?mix(a0,a1,t/.32): t<.58?mix(a1,a2,(t-.32)/.26): t<.78?mix(a2,a3,(t-.58)/.2): t<.93?mix(a3,a4,(t-.78)/.15): mix(a4,a5,(t-.93)/.07); }
  void main(){ vec2 p=vec2(u.x,1.-u.y)*X.xy; float t=clamp(p.y/X.z,0.,1.), k=X.z/790., dx=abs(p.x-Z.x)/(1400.*k); vec2 q=p/k;
    vec3 g=st(t,vec3(30,48,82),vec3(66,86,122),vec3(150,122,138),vec3(232,150,104),vec3(255,190,106),vec3(255,212,132));
    vec3 d=st(t,vec3(16,22,58),vec3(34,42,92),vec3(82,58,108),vec3(158,78,94),vec3(222,110,78),vec3(246,146,84));
    vec3 n=st(t,vec3(9,16,46),vec3(14,30,78),vec3(24,52,110),vec3(38,78,128),vec3(58,104,140),vec3(82,126,146));
    float s=smoothstep(0.,.5,T), v=smoothstep(.42,.95,T); vec3 c=mix(mix(g,d,s),n,v); c*=mix(vec3(1.),vec3(.62,.62,.86),sm(dx*1.35)*.8*(1.-v*.6));
    // bars of cloud, lit from underneath while there is a sun
    vec2 w=vec2(q.x*.9+E*5.,q.y+.16*(q.x-Z.x/k)*(1.-t)); w.y+=34.*fb(w/vec2(300.,90.)); float m=fb(w/vec2(560.,118.)), un=fb((w+vec2(0.,26.))/vec2(560.,118.));
    float cov=sm((m-.02)/.40)*sm((1.-t)*7.), rim=clamp(cov-sm((un-.02)/.40),0.,1.)*clamp(.62+fb(q/vec2(120.,26.)),0.,1.)*(.22+.78*sm(t*1.5-.15));
    vec3 dk=mix(vec3(44,52,82),vec3(136,84,98),sm(t*1.25)), lt=mix(vec3(214,128,118),vec3(255,176,92),sm(t*1.2)); dk=mix(dk,mix(vec3(14,20,50),vec3(60,40,84),t),s); dk=mix(dk,vec3(16,34,80),v); lt=mix(lt,vec3(236,96,70),s*.7); lt=mix(lt,vec3(64,104,150),v);
    c=mix(c,dk,cov*mix(.82,.45,v)); c=mix(c,lt,clamp(rim*1.9,0.,1.)*(1.-.75*sm(dx*1.5)));
    float r=length((p-Z.xy)*vec2(.74,1.))/k; c+=exp(-r*r/72900.)*vec3(74,50,24)*Z.w; c+=exp(-r*r/8100.)*vec3(60,40,14)*Z.w;
    float sd=length(p-Z.xy)/k-Z.z/k; c=mix(c,c*mix(vec3(1.),vec3(1.,.86,.62),step(0.,sd)*exp(-sd/26.)),Z.w); c=mix(c,mix(vec3(255,250,220),vec3(255,176,88),s),sm((4.-sd)/6.)*step(.02,Z.w));
    // which way the brush goes: along the clouds, and at night round every star
    vec2 e=vec2(6.,0.); float gx=fb((w+e.xy*4.)/vec2(560.,118.))-m, gy=fb((w+e.yx*3.)/vec2(560.,118.))-m; float A=atan(gx*.33,-gy+1e-4); A=atan(tan(A))*.45-.08;
    vec2 dir=vec2(cos(A),sin(A)); float gl=0.;
    vec2 sw=vec2(0.);
    for(int i=0;i<NQ;i++){ vec4 z=Q[i]; vec2 f=p-z.xy; float l=length(f), R=z.z; float on=z.w; if(l>R*9.) continue;
      float turn=atan(f.y,f.x); float band=.5+.5*cos(l/R*3.4-turn-E*.6); float fall=exp(-l/(R*2.3));
      c=mix(c,mix(vec3(74,122,172),vec3(226,206,140),fall),on*clamp(fall*1.35*(.35+.65*band),0.,1.)*.85); c=mix(c,vec3(255,238,176),on*sm((R*.62-l)/(R*.3)));
      sw+=vec2(-f.y,f.x)/max(l,1.)*on*exp(-l/(R*3.4))*2.6; gl=max(gl,on*sm((R*1.2-l)/R)); }
    dir+=sw; 
    dir=normalize(dir); a=vec4(c/255.,1.); b=vec4(vec2(dir.x*dir.x-dir.y*dir.y,2.*dir.x*dir.y)*.5+.5, max(.06+.5*gl,.55*Z.w*smoothstep(26.,4.,abs(sd))), gl*.5); }`;
  // ---- houses, boats, people: flat shapes with a sunny side and a shady side. s: 0 shade, 1 sun, 2 lights
  const VS_SHAPE = HEAD + `layout(location=0) in vec2 p; layout(location=1) in vec4 c; layout(location=2) in vec4 m; uniform vec4 X; uniform vec3 F,S,H; uniform float T; out vec4 vc; out vec4 vm;
  void main(){ float s=m.x*2.; vec3 k=s>1.5?vec3(1.):mix(F,S,s); vec3 q=c.rgb*k; q=s>1.5?q:mix(q,H,c.a*mix(.42,.30,s)); vc=vec4(q,1.); float a=m.y*6.2831853; vm=vec4(cos(2.*a)*.5+.5,sin(2.*a)*.5+.5,m.z,m.w); gl_Position=vec4(p.x/X.x*2.-1.,1.-p.y/X.y*2.,0.,1.); }`;
  const FS_SHAPE = HEAD + `in vec4 vc; in vec4 vm; layout(location=0) out vec4 a; layout(location=1) out vec4 b; void main(){ a=vec4(vc.rgb,1.); b=vm; }`;
  // ---- everything on land mirrored in moving water, lamplight in the air, the beam of the lighthouse. Y = quay line, end of quay, beam x, y. B = beam angle, strength
  const FS_SEA = HEAD + `in vec2 u; layout(location=0) out vec4 a; layout(location=1) out vec4 b; uniform sampler2D L,M; uniform vec4 X,Y,Z; uniform vec2 B; uniform vec3 MO; uniform float T,E,GL; ${NOISE}
  void main(){ vec2 p=vec2(u.x,1.-u.y)*X.xy; float k=X.w; vec4 l=textureLod(L,u,0.), m=textureLod(M,u,0.); float glow=0.; float roofs=m.b;
    if(p.y>=X.z && !(p.x<Y.y && p.y<Y.x) && m.b<.55 || p.y>=Y.x){
      float near=clamp((p.y-X.z)/(X.y-X.z),0.,1.); vec2 q=p/k; 
      float rip=fb(vec2(q.x/150.+E*.10,q.y/(9.+10.*near)-E*.26))*(.35+near)+fb(vec2(q.x/420.-E*.05,q.y/34.+E*.10))*near*1.5; vec2 o=rip*vec2(9.+34.*near,10.+50.*near)*k;
      float edge=Y.y+rip*34.*k, soft=(5.+max(0.,p.y-Y.x)*.62)*1., bay=smoothstep(-soft,min(soft,60.*k),p.x-edge);      // beside the quay the water shows the town, beyond it the open sky
      vec2 r=vec2(p.x+o.x,min(2.*Y.x-p.y+o.y,Y.x-3.*k)), r2=vec2(max(p.x+o.x,Y.y+34.*k),min(2.*X.z-p.y+o.y,X.z-3.*k));
      vec3 c=mix(textureLod(L,clamp(vec2(r.x/X.x,1.-r.y/X.y),.002,.998),0.).rgb,textureLod(L,clamp(vec2(r2.x/X.x,1.-r2.y/X.y),.002,.998),0.).rgb,bay)*255.; float dk=smoothstep(.0,.9,T);
      c=c*1.10+mix(vec3(14,20,34),vec3(8,18,38),dk); vec3 deep=mix(vec3(38,66,98),vec3(16,36,78),dk); float dx=(p.x-Z.x)/k, sunny=exp(-dx*dx/270400.)*(1.-near)*Z.w; vec3 body=mix(deep,vec3(116,62,84),sunny*.9);
      c=mix(c*vec3(.94,.90,.98),body,.10+.46*pow(near,1.3));
      float w=34.+240.*near, path=exp(-dx*dx/(w*w))*sm((rip+.22-.25*near)/.35); c=mix(c,mix(vec3(255,196,112),vec3(240,120,80),smoothstep(0.,.5,T)),path*(.92-.35*near)*min(1.,Z.w*1.2));
      c=mix(c,mix(vec3(150,140,160),vec3(58,92,140),dk),sm((rip-.42)/.3)*near*.30);
      // the moon lays its own road
      if(MO.z>.01){ float mx=(p.x-MO.x)/k, mw=26.+150.*near; c=mix(c,vec3(196,204,186),exp(-mx*mx/(mw*mw))*sm((rip+.10-.16*near)/.30)*MO.z*.62*smoothstep(0.,.10,near)); }
      // lamps draw long broken ladders on the water
      float ld=0.; for(int i=1;i<6;i++){ float f=float(i); vec2 g=vec2(p.x+o.x*1.6,2.*Y.x-p.y*1.0+(f-3.)*26.*k+o.y); ld+=textureLod(M,clamp(vec2(g.x/X.x,1.-g.y/X.y),.002,.998),2.2).a; } ld*=smoothstep(Y.y+60.*k,Y.y-30.*k,p.x); ld*=smoothstep(-.35,.35,rip);
      c=mix(c,vec3(255,180,82),clamp(ld*.62*GL,0.,.92)); glow=clamp(ld*.3,0.,.5);
      l.rgb=c/255.; float an=rip*.10; m=vec4(cos(2.*an)*.5+.5,sin(2.*an)*.5+.5,.34,glow*.3); }
    float h=textureLod(M,u,2.5).a*.9+textureLod(M,u,4.).a*1.5+textureLod(M,u,5.4).a*1.2; l.rgb=1.-(1.-l.rgb)*exp(-h*vec3(1.,.60,.20)*mix(.25,.95,smoothstep(.1,.7,T)));
    // the beam sweeps like a wide dry brush of light
    if(B.y>.01){ vec2 d=p-Y.zw; float r=length(d)/k, sx=cos(B.x), side=sign(sx)*d.x; float wd=mix(12.,230.,clamp(r/1100.,0.,1.))*k*(.45+.55*(1.-abs(sx))); float y=d.y+side*.10*sin(B.x); float be=exp(-y*y/(wd*wd*.30))*smoothstep(0.,30.,side/k)*abs(sx)*exp(-r/1500.)+exp(-r*r/900.)*.9+ (1.-abs(sx))*exp(-r*r/6400.)*step(0.,sin(B.x))*.8; if(p.y<X.z+30.*k) l.rgb+=vec3(.95,.80,.46)*be*B.y*mix(.80,.22,smoothstep(.55,.7,roofs)*smoothstep(40.,90.,r))*(1.-l.rgb*.5); }
    a=vec4(l.rgb,1.); b=m; }`;
  // ---- the painter. Five brushes, big to small. A stroke that is not needed never leaves the palette.
  const VS_STROKE = HEAD + `uniform sampler2D G,M,C,D; uniform vec4 X; uniform float FR,SC,NOW,GO,ST; uniform vec2 CL; uniform vec4 BX; out vec2 q; flat out vec4 col; flat out vec4 par; out vec2 uv;
  uint h(uint x){ x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16; return x; } float f(uint x){ return float(h(x)&0xffffffu)/16777216.; }
  void main(){ uint id=uint(gl_InstanceID)+uint(FR)*16384u; float cl=CL.x+floor(f(id*7u+1u)*(CL.y-CL.x+.999)); vec2 at=mix(BX.xy,BX.zw,vec2(f(id*7u+2u),f(id*7u+3u))); vec4 g=textureLod(G,at,0.), m=textureLod(M,at,0.), c=textureLod(C,at,0.), d=textureLod(D,at,0.);
    float len=cl<.5?.105:cl<1.5?.060:cl<2.5?.033:cl<3.5?.0185:cl<4.5?.0105:.0066; float wid=len*.25; if(m.b>.8) len*=.8;
    float e=length(g.rgb-c.rgb), age=mod(NOW-d.g*255.+256.,256.); bool wet=d.g>.002 && age<5.+f(id*17u+3u)*11.;     // a wet mark lasts 1 to 4 seconds: strokes nibble at it, not all at once
    float fine=m.b; bool fit=cl<.5?fine<.30:cl<1.5?fine<.45:cl<2.5?fine<.9:cl<3.5?fine>.20:cl<4.5?fine>.5:fine>.88;
    float want=clamp((e-ST)*7.,0.,1.); if(GO>.5) want=cl<1.5?1.:max(want,.5); 
    if(!fit||wet||f(id*7u+4u)>want){ gl_Position=vec4(9.); return; }
    vec2 z=m.xy*2.-1.; float a=.5*atan(z.y,z.x)+(f(id*7u+5u)-.5)*(cl<2.5?.55:.24); float co=cos(a), si=sin(a); if(f(id*7u+6u)<.5){ co=-co; si=-si; }
    vec2 k=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1); q=vec2(k.x*.5+.5,k.y*.62); vec2 p=at*X.xy*vec2(1.,-1.)+vec2(0.,X.y)+vec2(co,si)*k.x*len*SC*.5+vec2(-si,co)*k.y*wid*SC*.62;
    float quiet=1.-fine*.5, v=(f(id*11u+3u)-.5)*.075*quiet, w=(f(id*11u+5u)-.5)*.055*quiet; col=vec4(g.rgb+vec3(v+w,v,v-w),mix(.74,1.,f(id*11u+7u)));
    par=vec4(cl,f(id*13u+1u),f(id*13u+2u),len*SC/X.y); uv=vec2(p.x/X.x,1.-p.y/X.y); gl_Position=vec4(uv*2.-1.,0.,1.); }`;
  const FS_STROKE = HEAD + `in vec2 q; flat in vec4 col; flat in vec4 par; in vec2 uv; uniform sampler2D G,N,D; uniform float NOW; layout(location=0) out vec4 a; layout(location=1) out vec4 b;
  void main(){ float w=texture(D,uv).g; if(w>.002 && mod(NOW-w*255.+256.,256.)<3.+par.y*12.) discard;
    float bow=(par.z-.5)*.44, v=q.y+bow*(4.*(q.x-.5)*(q.x-.5)-.5); float ln=texture(N,vec2(par.y*7.+v*.16,par.z*3.+q.x*.012)).g; float e=fwidth(v)*1.1+.02;
    float head=.03+.12*4.*v*v+.05*ln, tail=.97-.10*4.*v*v-.34*ln*ln; float k=smoothstep(head-.02,head+.05,q.x)*smoothstep(tail+.02,tail-.07,q.x)*smoothstep(.48,.48-e-.04,abs(v)); k*=q.x>.55?clamp(1.25-(q.x-.55)*2.1*ln,0.,1.):1.;
    float d=length(texture(G,uv).rgb-col.rgb), tol=par.x<.5?.62:par.x<1.5?.36:par.x<2.5?.24:par.x<3.5?.17:.13; float s=d/tol; k*=col.a/(1.+s*s*s*s);
    float h=(.30+.62*ln+.40*smoothstep(.26,.46,abs(v))+.28*smoothstep(.2,0.,q.x))*mix(.80,.50,par.x/4.)*(.55+.6*dot(col.rgb,vec3(.33)));
    a=vec4(col.rgb*(.955+.09*ln),k); b=vec4(h,0.,0.,k); }`;
  // ---- the finger: paint under it moves along with it, piles up at the sides, and carries whatever it was dipped in
  const VS_FINGER = HEAD + `uniform vec4 X,A; uniform float R; out vec2 p; void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1); vec2 lo=min(A.xy,A.zw)-R*1.5, hi=max(A.xy,A.zw)+R*1.5; p=mix(lo,hi,k); gl_Position=vec4(p.x/X.x*2.-1.,1.-p.y/X.y*2.,0.,1.); }`;
  const FS_FINGER = HEAD + `in vec2 p; uniform vec4 X,A,P; uniform float R,NOW,SEED; uniform sampler2D C,D,N; layout(location=0) out vec4 a; layout(location=1) out vec4 b;
  void main(){ vec2 d=A.zw-A.xy; float l=length(d); vec2 t=l>.01?d/l:vec2(1.,0.); vec2 f=p-A.zw; float al=clamp(dot(f,t),-l,0.); vec2 near=f-t*al; float r=length(near)/R; float side=dot(f,vec2(-t.y,t.x))/R;
    vec2 uv=vec2(p.x/X.x,1.-p.y/X.y); vec4 c=texture(C,uv), h=texture(D,uv); float ln=texture(N,vec2(side*.17+SEED,SEED*3.+dot(p,t)/14000.)).g; float m=smoothstep(1.,.66,r+(ln-.5)*.72);
    if(m<.004){ a=c; b=h; return; }
    vec2 s=p-d*(.94+.10*ln); vec2 su=vec2(s.x/X.x,1.-s.y/X.y); vec4 c2=texture(C,su), h2=texture(D,su); float mv=m*(.60+.38*ln);
    vec3 q=mix(c.rgb,c2.rgb,mv); float dep=m*smoothstep(1.06-P.a,1.50-P.a,ln+.22)*step(.01,P.a); vec3 pg=mix(vec3(1.,.62,.20),mix(P.rgb,vec3(1.,.95,.76),smoothstep(.72,.98,P.a)),smoothstep(.12,.62,ln+P.a*.25)); q=mix(q,pg*(.84+.22*ln),dep*mix(.62,.92,ln));
    float ridge=smoothstep(.45,.82,abs(side))*smoothstep(1.12,.82,abs(side)); float hh=mix(h.r,h2.r*.80+.10+.55*ridge+.34*ln*(.4+P.a),m*.9);
    a=vec4(q,1.); b=vec4(min(hh,1.),m>.25?max(P.a>.01?mod(NOW+252.,255.):NOW,1.)/255.:h.g,0.,1.); }`;
  // ---- the varnish: light raking over the thickness of the paint, on canvas
  const FS_SHOW = HEAD + `in vec2 u; out vec4 o; uniform sampler2D C,D,M,N; uniform vec2 PX; uniform vec3 LI,FG; uniform vec4 X; uniform float T,DP;
  void main(){ vec3 c=texture(C,u).rgb; vec2 q=gl_FragCoord.xy/DP; float wv=sin(q.x*2.4)*sin(q.y*2.4); 
    #define H(v) texture(D,u+(v)*PX).r
    float h=H(vec2(0.)), gx=(H(vec2(1.,0.))-H(vec2(-1.,0.))), gy=(H(vec2(0.,1.))-H(vec2(0.,-1.))); vec2 g=vec2(gx,gy)*2.6; float th=exp(-h*2.2); g+=vec2(cos(q.x*2.4)*sin(q.y*2.4),sin(q.x*2.4)*cos(q.y*2.4))*.11*th;
    float nz=1./sqrt(1.+dot(g,g)); float dif=(-g.x*LI.x-g.y*LI.y+LI.z)*nz/LI.z; vec3 n=vec3(-g*nz,nz); vec3 hv=normalize(LI+vec3(0.,0.,1.)); float sp=pow(max(dot(n,hv),0.),26.)-pow(hv.z,26.);
    c*=1.+(clamp(dif,.3,1.9)-1.)*.44; c+=max(sp,0.)*vec3(.20,.19,.17)*(.35+h);
    float gl=textureLod(M,u,3.4).a+textureLod(M,u,5.2).a; c+=vec3(1.,.62,.24)*gl*.16*smoothstep(.2,.8,T);
    if(FG.z>.01){ vec2 fd=(u-FG.xy)*X.xy; float fr=length(fd); vec3 ad=(c*1.2+.05)*vec3(1.,.62,.26)*FG.z*(exp(-fr/90.)*.75+exp(-fr/260.)*.35); c=1.-(1.-c)*(1.-min(ad,vec3(.9))); }   // a finger full of light lights what it passes
    vec2 e=u-.5; c*=1.-.42*smoothstep(.10,.60,dot(e,e)*1.15); o=vec4(c,1.); }`;

  function noiseTex() { // r: smooth value noise that tiles at 64 cells, g: bristle lanes
    const n = 256, d = new Uint8Array(n * n * 4); let s = 5; const R = () => (s = (s * 48271) % 2147483647) / 2147483647, g = 64, a = new Float32Array(g * g).map(R), sm = t => t * t * (3 - 2 * t), b = new Float32Array(n * n).map(R);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / 4, Y = y / 4, i = X | 0, j = Y | 0, u = sm(X - i), v = sm(Y - j), q = (p, r) => a[(r % g) * g + p % g]; const o = (y * n + x) * 4; d[o] = 255 * ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v); d[o + 1] = 255 * (b[y * n + x] * .7 + b[y * n + (x + 1) % n] * .3); d[o + 2] = 255 * R(); d[o + 3] = 255; }
    return d;
  }

  window.Painter = function Painter(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false }); if (!gl) return null;
    const pr = Live.program, sky = pr(gl, FULL, FS_SKY), shape = pr(gl, VS_SHAPE, FS_SHAPE), sea = pr(gl, FULL, FS_SEA), stroke = pr(gl, VS_STROKE, FS_STROKE), finger = pr(gl, VS_FINGER, FS_FINGER), show = pr(gl, FULL, FS_SHOW);
    const mk = (w, h, mip, data) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data); else gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (!data) for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
    const pair = (w, h, mip) => { const a = mk(w, h, mip), b = mk(w, h, mip), f = gl.createFramebuffer(), one = [a, b].map(t => { const q = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, q); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return q; }); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); return { a, b, f, one, w, h, kill() { gl.deleteTexture(a); gl.deleteTexture(b); [f, ...one].forEach(q => gl.deleteFramebuffer(q)); } }; };
    const N = mk(256, 256, true, noiseTex()); gl.generateMipmap(gl.TEXTURE_2D); const empty = gl.createVertexArray();
    // shape buffers: x y | r g b haze | side angle detail glow, 16 bytes a corner
    const buffer = max => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, max * 16, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 16, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 16, 12); return { v, b, n: 0 }; };
    const town = buffer(30000), things = buffer(16000); let W = 0, H = 0, land, guide, paper, copy, small, frame = 0, fresh = true;
    const bind = (u, t, n) => { if (u === undefined) return; gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); };
    const blit = (a, b, r, s = r, f = gl.NEAREST) => { for (const i of [0, 1]) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a.one[i]); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, b.one[i]); gl.blitFramebuffer(r[0], r[1], r[2], r[3], s[0], s[1], s[2], s[3], gl.COLOR_BUFFER_BIT, i ? gl.NEAREST : f); } };
    function size(w, h) {
      if (w === W && h === H) return; const old = paper && { p: paper, W, H }; W = w; H = h; for (const p of [land, guide, copy, small]) p && p.kill(); const gw = Math.round(w / 2), gh = Math.round(h / 2);
      land = pair(gw, gh, true); guide = pair(gw, gh, true); paper = pair(w, h); copy = pair(w, h); small = pair(Math.ceil(w / 4), Math.ceil(h / 4));
      gl.bindFramebuffer(gl.FRAMEBUFFER, paper.f); gl.viewport(0, 0, w, h); gl.clearBufferfv(gl.COLOR, 0, [.44, .29, .225, 1]); gl.clearBufferfv(gl.COLOR, 1, [.12, 0, 0, 1]); if (old) { blit(old.p, paper, [0, 0, old.W, old.H], [0, 0, w, h], gl.LINEAR); old.p.kill(); }
    }
    const put = (b, d, n) => { gl.bindVertexArray(b.v); gl.bindBuffer(gl.ARRAY_BUFFER, b.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(d, 0, n * 16)); b.n = n; };
    function shapes(b, s) { gl.useProgram(shape.p); gl.uniform4fv(shape.u.X, s.X); gl.uniform3fv(shape.u.F, s.front); gl.uniform3fv(shape.u.S, s.side); gl.uniform3fv(shape.u.H, s.haze); gl.bindVertexArray(b.v); gl.drawArrays(gl.TRIANGLES, 0, b.n); }
    // s: X world size + horizon + scale, sun, T, E clock, stars, quay, beam ...
    function look(s) {
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, land.f); gl.viewport(0, 0, land.w, land.h); gl.useProgram(sky.p); gl.bindVertexArray(empty); let u = sky.u; bind(u.N, N, 0); gl.uniform4fv(u.X, s.X); gl.uniform4fv(u.Z, s.sun); gl.uniform1f(u.T, s.T); gl.uniform1f(u.E, s.E); gl.uniform1i(u.NQ, s.nq); gl.uniform4fv(u.Q, s.stars); gl.drawArrays(gl.TRIANGLES, 0, 3); shapes(town, s);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, land.b); gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, guide.f); gl.useProgram(sea.p); gl.bindVertexArray(empty); u = sea.u; bind(u.N, N, 0); bind(u.L, land.a, 1); bind(u.M, land.b, 2); gl.uniform4fv(u.X, s.X); gl.uniform4fv(u.Y, s.quay); gl.uniform4fv(u.Z, s.sun); gl.uniform2fv(u.B, s.beam); gl.uniform3fv(u.MO, s.moon); gl.uniform1f(u.T, s.T); gl.uniform1f(u.E, s.E); gl.uniform1f(u.GL, .25 + .75 * Math.min(1, s.T * 1.6)); gl.drawArrays(gl.TRIANGLES, 0, 3); shapes(things, s);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, guide.b); gl.generateMipmap(gl.TEXTURE_2D);
    }
    function brush(s, n, lo, hi, all, box) { // n possible strokes with brushes lo..hi
      blit(paper, small, [0, 0, W, H], [0, 0, small.w, small.h], gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, paper.f); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.useProgram(stroke.p); gl.bindVertexArray(empty); const u = stroke.u; bind(u.G, guide.a, 0); bind(u.M, guide.b, 1); bind(u.C, small.a, 2); bind(u.D, small.b, 3); bind(u.N, N, 4); gl.uniform4fv(u.X, s.X); gl.uniform1f(u.FR, frame++ % 65536); gl.uniform1f(u.SC, s.SC); gl.uniform1f(u.NOW, s.now); gl.uniform1f(u.GO, all ? 1 : 0); gl.uniform1f(u.ST, s.eye); gl.uniform2f(u.CL, lo, hi); gl.uniform4fv(u.BX, box || [0, 0, 1, 1]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND);
    }
    function smear(s, x0, y0, x1, y1, r, paint, seed) {
      const k = W / s.X[0], b = [Math.max(0, Math.floor((Math.min(x0, x1) * 2 - Math.max(x0, x1) - r * 2) * k)), 0, Math.min(W, Math.ceil((Math.max(x0, x1) + r * 2) * k)), 0], K = H / s.X[1], m = Math.abs(y1 - y0); b[1] = Math.max(0, Math.floor(H - (Math.max(y0, y1) + m + r * 2) * K)); b[3] = Math.min(H, Math.ceil(H - (Math.min(y0, y1) - m - r * 2) * K)); if (b[2] <= b[0] || b[3] <= b[1]) return;
      blit(paper, copy, b); gl.bindFramebuffer(gl.FRAMEBUFFER, paper.f); gl.viewport(0, 0, W, H); gl.useProgram(finger.p); gl.bindVertexArray(empty); const u = finger.u; bind(u.C, copy.a, 0); bind(u.D, copy.b, 1); bind(u.N, N, 2); gl.uniform4fv(u.X, s.X); gl.uniform4f(u.A, x0, y0, x1, y1); gl.uniform4fv(u.P, paint); gl.uniform1f(u.R, r); gl.uniform1f(u.NOW, s.now); gl.uniform1f(u.SEED, seed); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function hang(s) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(show.p); gl.bindVertexArray(empty); const u = show.u; bind(u.C, paper.a, 0); bind(u.D, paper.b, 1); bind(u.M, guide.b, 2); bind(u.N, N, 3); const px = Math.max(1, s.dpr * .62); gl.uniform2f(u.PX, px / W, px / H); gl.uniform3fv(u.LI, s.light); gl.uniform3fv(u.FG, s.finger); gl.uniform4fv(u.X, s.X); gl.uniform1f(u.T, s.T); gl.uniform1f(u.DP, s.dpr); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    return { gl, size, peek: (x, y, l) => { const p = l ? land : guide, d = new Uint8Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, p.one[0]); gl.readPixels(x * p.w, (1 - y) * p.h, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, d); return [...d].slice(0, 3).join(); }, look, brush, smear, hang, setTown: (d, n) => put(town, d, n), setThings: (d, n) => put(things, d, n) };
  };
})();
