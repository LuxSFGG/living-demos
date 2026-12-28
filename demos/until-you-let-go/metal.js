/* metal.js - embossed bronze. Everything is a bump: capsules, plates, round shields. They are drawn into one picture of heights (highest wins),
   fine lines are cut into it, and one low light rakes across. No models, no pictures loaded. */
(() => {
  'use strict';
  const HEAD = 'precision highp float; precision highp int; precision highp sampler2D;\n', QUAD = 'out vec2 uv; void main(){ uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(uv*2.-1.,0,1); }';
  const LIB = `
  uniform vec2 uCam,uAsp; uniform float uSpan,uPhi,uT,uPx,uStill;
  float h21(vec2 p){ uvec2 q=uvec2(ivec2(floor(p)))*uvec2(1597334677u,3812015801u); uint n=(q.x^q.y)*1597334677u; n^=n>>15; n*=2246822519u; n^=n>>13; return float(n>>8)/16777215.; }
  float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
  float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=vn(p)*a; p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s/.94; }
  vec2 place(vec2 uv){ return uCam+(uv-.5)*uAsp*uSpan; }
  mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }`;
  // the bare shield: ridges, the river Ocean round the rim, the rope at the very edge, hammer marks
  const GROUND = HEAD + 'in vec2 uv; out vec4 o;' + LIB + `
  float ridge(float r,float c,float w,float h){ float d=(r-c)/w; return h*sqrt(max(0.,1.-d*d)); }
  void main(){ vec2 p=place(uv); float r=length(p), a=atan(p.x,p.y); vec2 q=r<.515?p:rot(-uPhi)*p; float b=a-uPhi, h=.004;
    h+=(vn(q*46.)*.6+vn(q*23.+9.)-.8)*.0011;                                                        // hammer marks
    h+=ridge(r,.516,.013,.013)+ridge(r,.540,.006,.006)+ridge(r,.822,.010,.011)+ridge(r,.842,.0045,.005);
    if(r>.846&&r<.94){ float k=smoothstep(.846,.862,r)*smoothstep(.94,.925,r), w=sin(b*48.+sin(b*7.)*.8); h+=k*.0062*(.5+.5*sin((r+.0085*w)*330.)); }
    float rope=ridge(r,.966,.022,.016); h+=rope*(.80+.20*sin(b*150.+(r-.966)*150.));
    float edge=smoothstep(.992,.986,r); o=vec4(h*edge,0.,0.,0.); gl_FragDepth=clamp(h*4.*edge,0.,1.); }`;
  // one bump. A = ends, B = radii, base, rise; C = kind, red, glow, polish
  const BUMPV = HEAD + `layout(location=0) in vec4 A; layout(location=1) in vec4 B; layout(location=2) in vec4 C; uniform vec2 uCam,uAsp; uniform float uSpan; out vec2 p; flat out vec4 a,b,c;
  void main(){ a=A; b=B; c=C; vec2 q=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.); vec2 d=A.zw-A.xy; float l=length(d); vec2 u=l>1e-6?d/l:vec2(1,0), v=vec2(-u.y,u.x); float m=.004;
    if(C.x>.5&&C.x<1.5){ p=A.xy+u*q.x*(l+m)+v*q.y*(B.x+m); } else { float R=(C.x>2.5?1.6:1.)*max(B.x,B.y)+m; vec2 mid=(A.xy+A.zw)*.5; p=mid+u*q.x*(l*.5+R)+v*q.y*R; }
    gl_Position=vec4((p-uCam)/(uAsp*uSpan)*2.,0.,1.); }`;
  const BUMPF = HEAD + `in vec2 p; flat in vec4 a,b,c; out vec4 o; uniform float uPx,uT; uniform int uMode;
  float h21(vec2 p){ uvec2 q=uvec2(ivec2(floor(p)))*uvec2(1597334677u,3812015801u); uint n=(q.x^q.y)*1597334677u; n^=n>>15; n*=2246822519u; n^=n>>13; return float(n>>8)/16777215.; }
  float vn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
  void main(){ vec2 d=a.zw-a.xy; float l2=max(dot(d,d),1e-9), k=c.x, h; 
    if(k<.5){ float t=clamp(dot(p-a.xy,d)/l2,0.,1.), r=mix(b.x,b.y,t), q=length(p-a.xy-d*t)/r; if(c.w<-.9) q+=(vn(p*46.+a.xy*31.)-.42)*.62+(vn(p*120.)-.5)*.24; if(q>1.) discard; q=max(q,0.); h=b.z*smoothstep(0.,uPx*1.6,(1.-q)*r)+b.w*sqrt(1.-q*q)*min(1.,r/max(b.x,b.y)*.6+.4); }
    else if(k<1.5){ float l=sqrt(l2); vec2 u=d/l, w=vec2(dot(p-a.xy,u),dot(p-a.xy,vec2(-u.y,u.x))), e=vec2(l,b.x)-abs(w); float m=min(e.x,e.y); if(m<0.) discard; h=b.z*smoothstep(0.,uPx*1.6,m)+b.w*smoothstep(0.,b.y,m); }                 // a block
    else if(k<2.5){ float r=length(p-a.xy)/b.x; if(r>1.) discard; h=b.z*smoothstep(0.,uPx*1.6,(1.-r)*b.x)+b.w*(.62*sqrt(1.-r*r)+.38*smoothstep(1.,.95,r)*smoothstep(.76,.81,r)+.30*smoothstep(.22,.12,r)); }      // a round shield with a rim and a boss
    else if(k<3.5){ float l=sqrt(l2); vec2 u=d/l; float y=dot(p-a.xy,u)/l, x=dot(p-a.xy,vec2(-u.y,u.x)); float s=a.x*91.+a.y*37.; x+=(vn(vec2(y*2.4-uT*1.7+s,s))-.5)*b.x*2.*y; x+=(vn(vec2(y*6.-uT*3.1,s+4.))-.5)*b.x*.9*y; float w=b.x*(y<.18?sqrt(max(y,0.)/.18):pow(max(0.,1.-(y-.18)/.82),.8)), q=abs(x)/max(w,1e-5); if(y<0.||q>1.) discard; float f=(1.-q*q)*(1.-y*.75); o=vec4(0.,0.,c.z*f*(.75+.5*vn(vec2(uT*5.,s))),0.); gl_FragDepth=.052; return; }   // a flame, light only
    else { float l=sqrt(l2); vec2 u=d/l; float y=dot(p-a.xy,u)/l, x=abs(dot(p-a.xy,vec2(-u.y,u.x)))/b.x, m=(1.-y-x)*b.x*.7; if(y<0.||m<0.) discard; h=b.z*smoothstep(0.,uPx*1.6,min(m,y*l))+b.w*smoothstep(0.,b.y,min(m,y*l)); }        // a gable, a ray
    if(uMode==1){ float t=clamp(dot(p-a.xy,d)/l2,0.,1.), r=mix(b.x,b.y,t), q=length(p-a.xy-d*t)/r; o=vec4(b.w*(1.-q*q),0.,0.,0.); gl_FragDepth=clamp((b.z+.004)*4.,0.,1.); return; }                               // a cut line
    o=vec4(h,c.y,c.z,c.w); gl_FragDepth=clamp(h*4.,0.,1.); }`;
  const LIGHT = HEAD + 'in vec2 uv; out vec4 o; uniform sampler2D uH;' + LIB + `
  uniform vec3 uL,uLc,uSky; uniform vec4 uF,uSun,uEmb; uniform float uCold,uWar,uGold;
  float H(vec2 p){ return texture(uH,(p-uCam)/(uAsp*uSpan)+.5).r; }
  void main(){ vec2 p=place(uv); float r=length(p); vec4 t=texture(uH,uv); float h=t.r, e=uPx*1.1;
    if(r>.994){ float g=exp(-(r-.99)*7.); o=vec4(uLc*.010*g*g*smoothstep(-.6,1.,dot(p/r,normalize(uL.xy))),1.); return; }
    float soot=clamp(-t.a,0.,1.); t.a=max(t.a,0.); vec2 g=vec2(H(p+vec2(e,0))-H(p-vec2(e,0)),H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e); vec3 N=normalize(vec3(-g*1.05+p*.34,1.));
    vec3 to=uL-vec3(p,h); float dist=length(to.xy); vec3 L=normalize(to); vec2 u=to.xy/dist; float sl=L.z/length(L.xy), sh=1., j=h21(gl_FragCoord.xy)*.6+.4;
    for(int i=0;i<14;i++){ float s=(float(i)+j)*.0016*(1.+float(i)*.34), lod=max(0.,log2(s*.34*(1.+float(i)*.1)/uPx)-.6); float q=textureLod(uH,(p+u*s-uCam)/(uAsp*uSpan)+.5,lod).r-h-s*sl; sh=min(sh,1.-clamp(q/(s*.26+.0016),0.,1.)); }
    float a1=textureLod(uH,uv,3.).r-h, a2=textureLod(uH,uv,5.).r-h, ao=clamp(1.-max(a1,0.)*52.-max(a2,0.)*36.,.12,1.), high=clamp(-a2*60.+.10,0.,1.);
    vec2 q=r<.515?p:rot(-uPhi)*p; float worn=fbm(q*17.), green=clamp((1.-ao)*1.5+smoothstep(.52,.78,worn)*.55-high*.7,0.,1.)*(1.-uGold*.65), red=t.g;
    float rough=mix(.30,.52,worn)+green*.30-t.a*.06; vec3 F=mix(vec3(.96,.55,.24),vec3(1.,.70,.34),clamp(t.a+uGold*.5,0.,1.)); F=mix(F,vec3(.72,.60,.50),uCold*.55); float low=1.-smoothstep(.0052,.0105,h); F*=1.-green*.80; F=mix(F,F*vec3(.060,.058,.068),low*.96); rough=mix(rough,.40+.16*worn,low); F=mix(F,vec3(.30,.035,.02),red);
    F*=mix(1.,.10,soot); rough=mix(rough,.62,max(0.,soot*1.6-.6)); green*=1.-soot; vec3 V=vec3(0,0,1), hv=normalize(L+V); float nl=max(dot(N,L),0.), nh=max(dot(N,hv),0.), al=rough*rough, dd=nh*nh*(al*al-1.)+1., D=al*al/(3.1416*dd*dd), G=.25/(mix(1.,nl,.6)*mix(1.,N.z,.5)+.05), fr=pow(1.-max(dot(hv,V),0.),5.);
    float far=1./(1.+dist*dist*.75); vec3 Lc=uLc*far*1.9; vec3 c=(F+(1.-F)*fr*.5)*D*G*nl*sh*Lc*2.1;
    c+=(mix(F*.09,vec3(.030,.105,.085)*(1.-low*.72),green*.8)+red*vec3(.46,.012,.008))*nl*sh*Lc*(.35+.65*ao);                                                            // dull parts: patina, enamel
    vec3 R=reflect(-V,N); c+=F*ao*(Lc*.20*pow(max(dot(R,normalize(vec3(uL.xy*.8,.55))),0.),5.)*mix(.35,1.,sh)+uSky*(.05+.55*pow(max(dot(R,normalize(vec3(-uL.xy*.7,.35))),0.),4.)));
    if(uF.w>.002){ vec3 f=uF.xyz-vec3(p,h); float d2=dot(f,f); f/=sqrt(d2); float n=max(dot(N,f),0.); vec3 k=normalize(f+V); c+=(F*(pow(max(dot(N,k),0.),40.)*2.6+n*.12))*vec3(1.,.62,.28)*uF.w*.012/(d2+.006)*ao; }   // the warmth of a finger
    if(uEmb.w>.002){ vec3 f=vec3(uEmb.xy-p,uEmb.z-h); float d2=dot(f,f); f/=sqrt(d2); float n=max(dot(N,f),0.), sp=pow(max(dot(N,normalize(f+V)),0.),14.); c+=(F*(sp*3.2+n*.35)+red*vec3(.5,.02,.01)*n)*vec3(1.,.36,.10)*uEmb.w*.03/(d2+.02)*(.4+.6*ao); }    // embers behind her
    float hot=t.b; c+=vec3(1.,.13,.012)*hot*1.35+vec3(1.,.42,.07)*hot*hot*1.15;
    float fire=textureLod(uH,uv,4.).b*.8+textureLod(uH,uv,6.).b*1.6; c+=(F*.5+.02)*vec3(1.,.27,.05)*fire*ao*(.6+.8*max(0.,N.y))+soot*soot*vec3(1.,.20,.03)*(fire+textureLod(uH,uv+vec2(0.,-.05),6.).b*1.3)*pow(max(0.,-N.y*1.2+.1),2.)*.55;                          // fire lights the metal round it
    if(uSun.w>.002){ vec2 s=p-uSun.xy; float d=length(s); c+=vec3(1.,.62,.22)*uSun.w*(smoothstep(uSun.z,uSun.z*.6,d)*2.2*(.7+.3*ao)+.35*exp(-d*7.)*ao*(.4+.6*max(0.,dot(N.xy,-s/(d+.01))+.4))); }
    o=vec4(max(c,0.),1.); }`;
  const DOWN = HEAD + 'in vec2 uv; out vec4 o; uniform sampler2D uT0; uniform vec2 uP; uniform float uFirst; vec3 s(vec2 d){ vec3 c=texture(uT0,uv+d*uP).rgb; return uFirst>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c; } void main(){ o=vec4((s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.25,1.); }';
  const UP = HEAD + 'in vec2 uv; out vec4 o; uniform sampler2D uT0; uniform vec2 uP; uniform float uK; void main(){ vec3 c=vec3(0.); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++) c+=texture(uT0,uv+vec2(x,y)*uP).rgb*float((2-abs(x))*(2-abs(y))); o=vec4(c/16.*uK,1.); }';
  const FILM = HEAD + 'in vec2 uv; out vec4 o; uniform sampler2D uS,uB; uniform float uExpo; void main(){ vec3 c=texture(uS,uv).rgb+texture(uB,uv).rgb*.075; vec2 z=uv-.5; c*=uExpo; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2)); c*=1.-.42*smoothstep(.32,.80,length(z)); float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)/150.; o=vec4(c,1.); }';

  window.Metal = canvas => {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
    const small = Math.min(screen.width, screen.height) < 600, pr = {}; let cur, W = 1, H = 1, asp = [1, 1]; for (const [n, v, f] of [['ground', QUAD, GROUND], ['bump', BUMPV, BUMPF], ['light', QUAD, LIGHT], ['down', QUAD, DOWN], ['up', QUAD, UP], ['film', QUAD, FILM]]) pr[n] = Live.program(gl, v, f);
    const use = (n, u) => { cur = pr[n]; gl.useProgram(cur.p); for (const k in u) { const l = cur.u[k], v = u[k]; if (l == null) continue; if (typeof v === 'number') gl.uniform1f(l, v); else gl['uniform' + v.length + 'fv'](l, v); } }, samp = o => { let i = 0; for (const k in o) { if (cur.u[k] == null) continue; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, o[k]); gl.uniform1i(cur.u[k], i++); } };
    const buf = (w, h, i, f, deep) => { w = Math.max(1, w | 0); h = Math.max(1, h | 0); const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); if (deep) gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(w, h))) + 1, i, w, h); else gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, gl.HALF_FLOAT, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, deep ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); let z = null; if (deep) { z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); } return { t: x, f: fb, w, h, z }; }, kill = b => { gl.deleteTexture(b.t); gl.deleteFramebuffer(b.f); if (b.z) gl.deleteRenderbuffer(b.z); };
    let S = null, R = null, bl = []; const vao = gl.createVertexArray(), tri = () => { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); }, to = b => { gl.bindFramebuffer(gl.FRAMEBUFFER, b ? b.f : null); gl.viewport(0, 0, b ? b.w : W, b ? b.h : H); }; gl.disable(gl.DITHER);
    const MAX = 3400, data = new Float32Array(MAX * 12), va = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    const lists = { bump: [], cut: [], fire: [] }, many = (l, mode) => { if (!l.length) return; const n = Math.min(MAX, l.length / 12); data.set(n * 12 < l.length ? l.slice(0, n * 12) : l); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * 12); for (let i = 0; i < 3; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.uniform1i(cur.u.uMode, mode); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); };
    return { gl, small, lists, clear: () => { lists.bump.length = lists.cut.length = lists.fire.length = 0; }, resize: (w, h, a) => { W = w; H = h; asp = [a, 1]; if (S) { kill(S); kill(R); } bl.forEach(kill); S = buf(w, h, gl.R11F_G11F_B10F, gl.RGB); R = buf(w, h, gl.RGBA16F, gl.RGBA, true); bl = []; for (let i = 1; i < 7; i++) bl.push(buf(w >> i, h >> i, gl.R11F_G11F_B10F, gl.RGB)); },
      frame: s => { const g = { uCam: s.cam, uAsp: asp, uSpan: s.span, uPhi: s.phi % (Math.PI * 2), uT: s.t, uPx: s.span / H, uL: s.L, uLc: s.Lc, uSky: s.sky, uF: s.finger, uSun: s.sun, uEmb: s.emb, uCold: s.cold, uWar: s.war, uGold: s.gold };
        to(R); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.ALWAYS); use('ground', g); tri(); gl.depthFunc(gl.GREATER); use('bump', g); many(lists.bump, 0);
        gl.depthMask(false); gl.depthFunc(gl.GEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.colorMask(true, false, false, false); gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT); many(lists.cut, 1); gl.blendEquation(gl.FUNC_ADD); gl.colorMask(false, false, true, false); many(lists.fire, 0); gl.disable(gl.DEPTH_TEST); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.depthMask(true);
        gl.bindTexture(gl.TEXTURE_2D, R.t); gl.generateMipmap(gl.TEXTURE_2D); to(S); use('light', g); samp({ uH: R.t }); tri();
        let src = S; for (let i = 0; i < bl.length; i++) { to(bl[i]); use('down', { uP: [1 / src.w, 1 / src.h], uFirst: i ? 0 : 1 }); samp({ uT0: src.t }); tri(); src = bl[i]; } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = bl.length - 1; i; i--) { to(bl[i - 1]); use('up', { uP: [1 / bl[i].w, 1 / bl[i].h], uK: .85 }); samp({ uT0: bl[i].t }); tri(); } gl.disable(gl.BLEND);
        to(null); use('film', { uExpo: s.expo }); samp({ uS: S.t, uB: bl[0].t }); tri(); } };
  };
})();
