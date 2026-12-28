/* pen.js - what is in front of the glass: the fountain pen (turned on a lathe of numbers), the drawn line that gets up and leaves, and the drops */
(() => {
  'use strict';
  const { sin, cos, PI, hypot } = Math, CAM = `uniform vec3 eye;uniform mat3 cam;uniform vec2 fov;vec4 see(vec3 p){vec3 v=(p-eye)*cam;return vec4(v.x/fov.x,v.y/fov.y,-v.z*1.142857-4.285714,-v.z);}`;
  const SRC = {
    pen: [`precision highp float;layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec2 c;${CAM}uniform vec3 tip;uniform mat3 F;out vec3 n,wp;out vec2 m;out vec3 lo;void main(){lo=a;wp=tip+F*a;n=F*b;m=c;gl_Position=see(wp);}`,
      `precision highp float;in vec3 n,wp,lo;in vec2 m;uniform vec3 eye;uniform float level,t,wet;uniform sampler2D noi;out vec4 o;
vec3 room(vec3 r){vec3 c=mix(vec3(.56,.47,.36),vec3(.55,.60,.61),smoothstep(-.35,.25,r.y));c=mix(c,vec3(.9,.92,.92),smoothstep(.3,1.,r.y));float f=atan(r.x,r.z);c+=vec3(3.6,3.5,3.2)*smoothstep(.34,.24,abs(f+1.15))*smoothstep(.95,.7,abs(r.y-.15))*(1.-.7*smoothstep(.05,.02,abs(f+1.15)));c+=vec3(2.)*smoothstep(.12,.05,abs(f-1.7));return c*mix(.25,1.,smoothstep(3.1,2.2,abs(f)));}
void main(){vec3 N=normalize(n),V=normalize(eye-wp);if(dot(N,V)<0.)N=-N;vec3 r=reflect(-V,N);float c=max(dot(N,V),0.),F0=.04+.96*pow(1.-c,5.);vec3 e=room(r),col;float al=1.;
if(m.x<.5){float s=smoothstep(.0045,.0015,abs(lo.x))*step(.02,lo.y)*step(lo.y,.235),h=smoothstep(.020,.015,length(vec2(lo.x,lo.y-.24)));vec3 g=mix(vec3(1.,.70,.30),vec3(.93,.92,.90),smoothstep(.007,.0,abs(abs(lo.x)-(.022+.20*max(0.,.27-lo.y)*(1.-lo.y*2.))))*.8);col=e*g*.95+g*.10;col*=1.-.93*max(s,h);float k=smoothstep(.10+.05*texture(noi,lo.xy*4.).x,.04,lo.y)*wet;col=mix(col,vec3(.018,.014,.03)+e*.05,k);}
else if(m.x<1.5)col=vec3(.012,.012,.016)+e*F0*1.5;
else if(m.x<2.5)col=e*vec3(1.,.70,.32)*.95+vec3(.08,.05,.02);
else{float a=(lo.y-.72)/1.18,w=.010*sin(lo.x*60.+t*3.);bool f=a<level+w;float side=1.-c;if(f){vec2 q=vec2(lo.x*5.+atan(N.x,N.z)*.3,lo.y*2.2);float x=texture(noi,q*.5+vec2(t*.05,-t*.11)).x,y=texture(noi,q*.6+vec2(-t*.06,t*.09)+.5).x;col=vec3(.015,.012,.024)+.55*(vec3(.0,.35,.55)*smoothstep(.62,.80,x)+vec3(.6,.03,.25)*smoothstep(.62,.8,y)+vec3(.6,.42,.02)*smoothstep(.66,.8,x*.5+(1.-y)*.5))*(.4+.6*c);col+=e*F0*1.4;al=.985;}else{col=e*F0*1.6+vec3(.75,.80,.80)*.16+vec3(.25)*pow(side,3.);al=.26+.55*pow(side,2.5);}}
col=1.-exp(-col*1.42);col=pow(col,vec3(1.10/2.2));o=vec4(col*al,al);}`],
    line: [`precision highp float;layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec4 c;${CAM}uniform float px;out vec4 q;out vec3 wp;void main(){vec3 v=normalize(eye-a);v=mix(v,vec3(0,1,0),c.w);vec3 s=normalize(cross(normalize(b+1e-6),v));float w=c.y+px*length(eye-a)*1.5;q=vec4(c.x*w/c.y,c.y,c.z,c.w);wp=a+s*c.x*w;gl_Position=see(wp);}`,
      `precision highp float;in vec4 q;in vec3 wp;uniform sampler2D noi;uniform float px,sh;out vec4 o;void main(){if(wp.y<1.075&&dot(wp.xz,wp.xz)<1.69&&sh<.5)discard;if(sh>.5){float x=abs(q.x);float k=exp(-x*x*2.2)*.20*q.z;o=vec4(vec3(.16,.17,.26)*k,k);return;}
float n=texture(noi,wp.xz*2.6+wp.y).y-.5,e=px*7./q.y,x=abs(q.x)+n*.30*q.w,a=1.-smoothstep(1.-e,1.+e*.6,x);vec3 c=vec3(.050,.040,.075);c+=q.w*smoothstep(.55,1.,x)*vec3(.02,.05,.16);c+=(1.-q.w)*.35*smoothstep(.75,.15,abs(q.x+.35))*vec3(.35,.38,.45);a*=q.z;o=vec4(c*a,a);}`],
    drop: [`precision highp float;layout(location=0)in vec4 a;layout(location=1)in vec3 b;${CAM}uniform float h;out vec3 k;void main(){k=b;gl_Position=see(a.xyz);gl_PointSize=max(1.,a.w/fov.y/gl_Position.w*h);}`,
      `precision highp float;in vec3 k;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);if(d>1.)discard;float a=smoothstep(1.,.8,d);vec3 c=mix(k,k*.45,smoothstep(.3,1.,d))+vec3(1.)*smoothstep(.34,.12,length(p-vec2(-.32,-.38)));o=vec4(c*a,a)*.94;}`]
  };
  window.Front = function (W) {
    const gl = W.gl, pr = {}, buf = (loc, n, st, off) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, st * 4, off * 4); };
    // the pen: x across, y along the axis from the tip, z towards the eye
    const v = [], ix = [], net = (nu, nv, f) => { const b = v.length / 8; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i / nu, j / nv), a = f(Math.min(1, i / nu + .002), j / nv), a0 = f(Math.max(0, i / nu - .002), j / nv), c = f(i / nu, Math.min(1, j / nv + .002)), c0 = f(i / nu, Math.max(0, j / nv - .002)), d = [0, 1, 2].map(k => a[k] - a0[k]), e = [0, 1, 2].map(k => c[k] - c0[k]); let n = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; const l = hypot(...n) || 1; v.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, p[3], 0); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = b + j * (nu + 1) + i; ix.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } };
    const lathe = (m, pts) => { for (let q = 0; q < pts.length - 1; q++) { const [y0, r0] = pts[q], [y1, r1] = pts[q + 1]; net(40, 5, (a, b) => { const r = r0 + (r1 - r0) * b, f = a * 2 * PI; return [sin(f) * r, y0 + (y1 - y0) * b, cos(f) * r, m]; }); } };
    net(28, 30, (a, b) => { const w = b < .62 ? .006 + .074 * Math.pow(b / .62, 1.25) : .080 - .012 * Math.pow((b - .62) / .38, 2), f = (a - .5) * 2.1; return [sin(f) / sin(1.05) * w, b * .43, .030 * b + (cos(f) - .5) * w * .72, 0]; });
    lathe(1, [[.14, .012], [.36, .040], [.37, .058], [.42, .068], [.66, .077], [.665, .085]]); lathe(2, [[.66, .080], [.665, .090], [.715, .090], [.72, .083]]); const solid = ix.length;
    lathe(3, [[.72, .086], [1.90, .092]]); const clear = ix.length; lathe(2, [[1.90, .092], [1.905, .098], [1.95, .098], [1.955, .092]]); lathe(1, [[1.955, .092], [2.55, .080], [2.62, .066], [2.65, .03], [2.655, 0]]); lathe(2, [[2.38, .0835], [2.385, .089], [2.40, .089], [2.405, .083]]);
    const PV = gl.createVertexArray(); gl.bindVertexArray(PV); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); buf(0, 3, 8, 0); buf(1, 3, 8, 3); buf(2, 2, 8, 6); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW);
    const MAX = 2400, LA = new Float32Array(MAX * 20), LV = gl.createVertexArray(), LB = gl.createBuffer(); gl.bindVertexArray(LV); gl.bindBuffer(gl.ARRAY_BUFFER, LB); gl.bufferData(gl.ARRAY_BUFFER, LA.byteLength, gl.DYNAMIC_DRAW); buf(0, 3, 10, 0); buf(1, 3, 10, 3); buf(2, 4, 10, 6);
    const DA = new Float32Array(160 * 7), DV = gl.createVertexArray(), DB = gl.createBuffer(); gl.bindVertexArray(DV); gl.bindBuffer(gl.ARRAY_BUFFER, DB); gl.bufferData(gl.ARRAY_BUFFER, DA.byteLength, gl.DYNAMIC_DRAW); buf(0, 4, 7, 0); buf(1, 3, 7, 4); gl.bindVertexArray(null);
    const F = { programs: [SRC, pr] }; let P;
    const use = (k, c) => { P = pr[k]; gl.useProgram(P.p); gl.uniform3fv(P.u.eye, c.eye); gl.uniformMatrix3fv(P.u.cam, false, c.M); gl.uniform2f(P.u.fov, c.tx, c.ty); if (P.u.noi) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, W.noi); gl.uniform1i(P.u.noi, 0); } return P.u; };
    /* pts: {p:[x,y,z], w, a, flat, e}. e = last point of a stroke */
    F.line = (pts, c, h, shadow) => {
      if (pts.length < 2) return; let n = 0; const add = (q, d, s, a) => { LA.set([q.p[0], q.p[1], q.p[2], d[0], d[1], d[2], s, q.w, a, q.flat], n * 10); n++; };
      for (let i = 0; i < pts.length && n < MAX * 2 - 4; i++) { const q = pts[i], a = i && !pts[i - 1].e ? pts[i - 1] : q, b = !q.e && pts[i + 1] ? pts[i + 1] : q, d = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], first = i > 0 && pts[i - 1].e; if (first) add(q, d, -1, 0); add(q, d, -1, q.a); add(q, d, 1, q.a); if (q.e) add(q, d, 1, 0); }
      const u = use('line', c); gl.uniform1f(u.px, c.ty * 2 / h); gl.uniform1f(u.sh, shadow ? 1 : 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(LV); gl.bindBuffer(gl.ARRAY_BUFFER, LB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, LA.subarray(0, n * 10)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, n); gl.disable(gl.BLEND);
    };
    F.drops = (d, c, h) => { if (!d.length) return; d = d.slice(0, 160); d.forEach((q, i) => DA.set([...q.p, q.r, ...q.c], i * 7)); const u = use('drop', c); gl.uniform1f(u.h, h); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(DV); gl.bindBuffer(gl.ARRAY_BUFFER, DB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, DA.subarray(0, d.length * 7)); gl.drawArrays(gl.POINTS, 0, d.length); gl.disable(gl.BLEND); };
    F.pen = (o, c, t) => {
      const u = use('pen', c); gl.uniform3fv(u.tip, o.tip); gl.uniformMatrix3fv(u.F, false, o.F); gl.uniform1f(u.level, o.level); gl.uniform1f(u.wet, o.wet); gl.uniform1f(u.t, t); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(PV);
      gl.drawElements(gl.TRIANGLES, solid, gl.UNSIGNED_INT, 0); gl.drawElements(gl.TRIANGLES, ix.length - clear, gl.UNSIGNED_INT, clear * 4); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.drawElements(gl.TRIANGLES, clear - solid, gl.UNSIGNED_INT, solid * 4); gl.cullFace(gl.BACK); gl.drawElements(gl.TRIANGLES, clear - solid, gl.UNSIGNED_INT, solid * 4); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    };
    return F;
  };
})();
