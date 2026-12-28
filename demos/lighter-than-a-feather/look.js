/* look.js - the light. One sun stands behind everything, the heart is a coal in front of it. The scene is drawn once, its bright parts are drawn out into rays from the sun,
   and the water at the bottom shows the same picture upside down. Positions are in units of half a phone, y down. */
window.Look = function Look(canvas) {
  'use strict';
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return null;
  const C = `precision highp float;float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  uniform vec2 O;uniform float U,t;uniform vec4 sun;uniform vec4 coal;uniform float day;`;
  const VQ = `in vec2 a;out vec2 q;void main(){q=a;gl_Position=vec4(a*2.-1.,0,1);}`;
  // sun: x, y, size, strength. coal: x, y, strength, how golden
  const FS_BG = C + `in vec2 q;out vec4 o;uniform vec2 W;void main(){vec2 p=(vec2(q.x,1.-q.y)*W-O)/U,d=p-sun.xy;float r=length(d)/sun.z,an=atan(d.y,d.x);
    vec3 c=vec3(.010,.006,.005)+vec3(.030,.010,.004)*exp(-r*.8)*sun.w;float px=1.5/(U*sun.z);
    float disc=smoothstep(1.+px,1.-px,r),lim=sqrt(max(1.-r*r,0.));vec3 sc=mix(vec3(1.,.36,.07),vec3(1.,.80,.42),pow(lim,.6));sc=mix(sc,mix(vec3(1.,.60,.20),vec3(1.,.88,.62),pow(lim,.7)),day*.8);float gr=vn(p*9.)*.5+vn(p*21.)*.3;sc*=.90+.16*gr;
    float ring=smoothstep(.022,.0,abs(r-1.055)-.008)*.75;
    c+=sun.w*(exp(-max(r-1.,0.)*2.6)*vec3(.62,.24,.06)*.62+exp(-max(r-1.,0.)*.75)*vec3(.34,.12,.035)*.42)*(1.-disc);c+=vec3(.15,.052,.015)*exp(-abs(p.y-1.0)*1.5)*exp(-abs(p.x)*.16)*sun.w*(1.-disc);c=mix(c,sc*mix(.55,1.,min(sun.w,1.)),disc);c+=ring*vec3(1.,.62,.24)*sun.w*(1.-disc);
    // a ceiling painted with stars, the way they did it
    {vec2 g=p*vec2(5.2,5.2)+vec2(0,.5);g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),f=fract(g)-.5;float a5=abs(mod(atan(f.x,-f.y)+.62832,1.25664)-.62832),l=length(f)*(cos(a5)+2.6*sin(a5)),e5=1.6*5.2/U;float st=1.-smoothstep(.20-e5,.20+e5,l);float up=smoothstep(-.55,-1.75,p.y)*smoothstep(1.35,2.4,r);c+=st*up*vec3(.95,.62,.24)*(.16+.22*h21(id)+.10*sin(t*.6+h21(id)*40.))*(.5+.6*sun.w);}
    o=vec4(c,1);}`;
  const VS_S = `in vec2 a;uniform vec4 R;uniform vec4 P;uniform vec2 K;uniform vec2 O,W;uniform float U;out vec2 uv,p;out mat2 B;void main(){uv=a;vec2 l=(R.xy+a*R.zw)*K;float c=cos(P.z),s=sin(P.z);p=P.xy+vec2(c*l.x-s*l.y,s*l.x+c*l.y);B=mat2(c,s,-s,c)*mat2(sign(K.x),0,0,sign(K.y));gl_Position=vec4((O+p*U)/W*vec2(2,-2)+vec2(-1,1),0,1);}`;
  const FS_S = C + `in vec2 uv,p;in mat2 B;out vec4 o;uniform sampler2D T;uniform vec4 emit;uniform vec4 S;void main(){vec4 v=texture(T,uv);float a=v.a*S.x;if(a<.004)discard;
    // S: how solid, how far away (haze), where water or ground cuts it off, own strength of light
    if(S.z<90.){float e=S.z+.006*sin(p.x*38.+t*2.2)+.004*sin(p.x*71.-t*3.1);a*=smoothstep(e+.012,e-.004,p.y);}
    vec2 sl=(v.rg-.49804)*2.008;vec2 n=B*(sl*abs(sl)*2.5);float len=length(n);n*=1.15*smoothstep(.0,.07,len)/(1.+.45*len);float g=v.b/max(v.a,.02);
    vec2 L=sun.xy-p;float ds=length(L)+1e-3;L/=ds;float lim=max(ds-sun.z,0.);vec3 warm=mix(vec3(1.,.56,.20),vec3(1.,.80,.50),exp(-lim*1.6));
    float d=dot(n,L),rim=pow(max(d,0.),1.35);vec3 c=warm*rim*(3.1*exp(-lim*1.25)+.42)*sun.w*S.w;
    vec2 H=coal.xy-p;float dh=length(H)+1e-3;H/=dh;vec3 ember=mix(vec3(1.,.17,.03),vec3(1.,.66,.26),coal.w);float near=1./(1.+dh*dh*9.);c+=ember*coal.z*near*(1.7*pow(max(dot(n,H),0.),1.2)+.10);
    c*=mix(1.,1.45,g);c+=g*vec3(.92,.50,.14)*((.05+.17*max(-n.y,0.)+.10*max(-n.x,0.))*(.35+.65*sun.w)*S.w+ember*coal.z*near*.42);
    c+=vec3(.0065,.0042,.0035);c=mix(c,vec3(.30,.11,.035)*exp(-lim*.9)*sun.w+c*.4,S.y);c+=emit.rgb*mix(1.,g,emit.w);
    c=1.-exp(-c*1.25);o=vec4(c,1.)*a;}`;
  const FS_RAY = C + `in vec2 q;out vec4 o;uniform sampler2D A;uniform vec2 W;void main(){vec2 s=(O+sun.xy*U)/W;s.y=1.-s.y;vec2 d=(s-q)*.62/44.,u=q+d*.5;vec3 c=vec3(0);float w=1.,n=0.;for(int i=0;i<44;i++){vec3 v=texture(A,u).rgb;c+=max(v-.36,0.)*w;n+=w;w*=.977;u+=d;}o=vec4(c/n*1.9*(1.-.55*day),1);}`;
  const FS_END = C + `in vec2 q;out vec4 o;uniform sampler2D A,Y;uniform vec2 W;uniform float hor,bank,path,flash,dark;uniform vec4 rip[4];void main(){vec2 p=(vec2(q.x,1.-q.y)*W-O)/U;vec3 c;vec2 y1=vec2(textureSize(Y,0));y1=1./y1;vec3 ray=.25*(texture(Y,q+y1*vec2(1.,.5)).rgb+texture(Y,q+y1*vec2(-.5,1.)).rgb+texture(Y,q+y1*vec2(-1.,-.5)).rgb+texture(Y,q+y1*vec2(.5,-1.)).rgb);
    if(p.y<hor){c=texture(A,q).rgb+ray*mix(1.05,.40,smoothstep(-.1,.6,p.y));}
    else{float z=p.y-hor,k=.07/(z+.05);float w=(vn(vec2(p.x*7.*k+t*.12,k*24.+t*.55))-.5)+.6*(vn(vec2(p.x*17.*k-t*.2,k*52.-t*.8))-.5);
      for(int i=0;i<4;i++){float a=t-rip[i].z;if(a<0.||a>4.||rip[i].w<=0.)continue;vec2 e=(p-rip[i].xy)*vec2(1.,3.2);float l=length(e);w+=rip[i].w*sin((l-a*.42)*46.)*exp(-pow((l-a*.42)*7.,2.))*exp(-a*1.1)*2.4;}
      vec2 m=vec2(p.x+w*.045*(.4+z*2.),hor-z*1.35-w*.10*(.3+z*2.2));vec2 s=(O+m*U)/W;s.y=1.-s.y;vec3 r=texture(A,clamp(s,.002,.998)).rgb+texture(Y,clamp(s,.002,.998)).rgb*.8;c=r*vec3(.62,.50,.46)*(.72-.45*smoothstep(0.,.6,z))+vec3(.004,.004,.006);
      c+=smoothstep(.10,.34,w)*vec3(1.,.55,.2)*.10*sun.w*exp(-abs(p.x-sun.x)*1.6);
      float pw=.05+.34*z+path*.10;c+=path*exp(-pow((p.x-sun.x)/pw,2.))*(.55+.9*smoothstep(-.2,.35,w))*vec3(1.,.70,.32)*.85;
      c+=vec3(1.,.6,.25)*.35*exp(-z*46.)*exp(-abs(p.x-sun.x)*.9)*sun.w;}
    // the bank you stand on
    {float e=bank+.05*(vn(vec2(p.x*2.3+3.,1.))-.5)+.018*(vn(vec2(p.x*11.,7.))-.5)+.035*p.x*p.x*.3;float b=smoothstep(e-.004,e+.006,p.y),in_=max(p.y-e,0.);vec3 g=vec3(.007,.005,.004)+vec3(1.,.55,.2)*(.40*exp(-in_*85.)+.05*exp(-in_*9.)*vn(p*vec2(40.,70.)))*exp(-abs(p.x-sun.x)*.9)*sun.w;g+=path*vec3(1.,.62,.26)*.32*exp(-pow((p.x-sun.x)/(.55),2.))*exp(-in_*4.)*(.6+.5*vn(p*vec2(30.,60.)));c=mix(c,g,b);}
    vec2 v=q-.5;c*=1.-dot(v,v)*.55;c=mix(c,vec3(1.,.90,.70),flash);c*=dark;c+=(h21(q*W+fract(t)*37.)-.5)*.012;o=vec4(c,1);}`;
  const P = Live.program, bg = P(gl, VQ, FS_BG), sp = P(gl, VS_S, FS_S), ray = P(gl, VQ, FS_RAY), end = P(gl, VQ, FS_END);
  const box = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, box); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const va = p => { const v = gl.createVertexArray(); gl.bindVertexArray(v); const l = gl.getAttribLocation(p.p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return v; }, vq = [bg, ray, end].map(va), vs = va(sp);
  const tex = (w, h, d, mip) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, mip ? 1 + Math.floor(Math.log2(Math.max(w, h))) : 1, gl.RGBA8, w, h); if (d) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d); if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); return x; };
  const me = { gl }, cut = {}; let w = 1, h = 1, A = null, Y = null, fA, fY, rw = 1, rh = 1;
  me.size = (a, b) => { w = a; h = b; for (const x of [A, Y]) if (x) gl.deleteTexture(x); for (const f of [fA, fY]) if (f) gl.deleteFramebuffer(f); rw = Math.max(1, w >> 2); rh = Math.max(1, h >> 2); A = tex(w, h); Y = tex(rw, rh); [fA, fY] = [A, Y].map(x => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return f; }); };
  me.cut = (name, c) => { if (cut[name]) gl.deleteTexture(cut[name].x); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); cut[name] = { x: tex(c.W, c.T, c.im.data, true), r: [c.x, c.y, c.w, c.h] }; };
  const set = (p, u) => { gl.useProgram(p.p); let n = 0; for (const k in u) { const l = p.u[k], v = u[k]; if (l === undefined) continue; if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, n++); } else if (typeof v === 'number') gl.uniform1f(l, v); else if (k === 'rip') gl.uniform4fv(l, v); else gl['uniform' + v.length + 'fv'](l, v); } };
  const NO = [0, 0, 0, 1];
  // a list of things: [name, x, y, turn, scale x, scale y, {emit, solid, haze, clip, own}]
  const things = (L, F) => { if (!L.length) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vs); set(sp, F); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(sp.u.T, 0); for (const [n, x, y, r, kx, ky, m] of L) { const c = cut[n]; if (!c) continue; gl.bindTexture(gl.TEXTURE_2D, c.x); gl.uniform4fv(sp.u.R, c.r); gl.uniform4f(sp.u.P, x, y, r, 0); gl.uniform2f(sp.u.K, kx, ky); gl.uniform4fv(sp.u.emit, m && m.emit || NO); gl.uniform4f(sp.u.S, m && m.solid !== undefined ? m.solid : 1, m && m.haze || 0, m && m.clip !== undefined ? m.clip : 99, m && m.own !== undefined ? m.own : 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND); };
  const quad = i => { gl.bindVertexArray(vq[i]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  me.draw = (F, far, front, E) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fA); gl.viewport(0, 0, w, h); set(bg, F); quad(0); things(far, F); gl.bindFramebuffer(gl.FRAMEBUFFER, fY); gl.viewport(0, 0, rw, rh); set(ray, { ...F, A }); quad(1); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); set(end, { ...F, ...E, A, Y }); quad(2); if (E.dark > .02 && E.flash < .98) things(front, F); };
  return me;
};
