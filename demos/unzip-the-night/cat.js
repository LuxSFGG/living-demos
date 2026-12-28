/* cat.js - who sits in the dark behind the last zip: two eyes, a face you only just see, and one long arm with a white sock. The arm is a bent tube with four toes, and thousands of hairs stand on it. */
(() => {
  'use strict';
  window.Cat = (gl, Z) => {
    const FV = Z.HEAD + `layout(location=0) in vec2 a;out vec2 s;void main(){s=vec2(a.x*uS.x,a.y);gl_Position=vec4(a,.998,1.);}`;
    const FF = Z.HEAD + Z.NOISE + `in vec2 s;out vec4 o;uniform vec4 uE,uC;uniform vec3 uIn;                                                       // uE: lids, look x, look y, pupil; uC: place, size, how near
    // hair: it grows away from the nose, so its place is an angle and a distance; the number of hairs doubles as the circle grows
    float vp(vec2 p,float n){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec2 a=vec2(mod(i.x,n),i.y),b=vec2(mod(i.x+1.,n),i.y);return mix(mix(h1(a),h1(b),f.x),mix(h1(a+vec2(0,1)),h1(b+vec2(0,1)),f.x),f.y);}
    float ring(vec2 a,float n,float m,float s){return vp(vec2(a.x*n,a.y*m+s*13.+1.7*sin(a.x*n*2.1)),n);}
    float hair(vec2 a,float den,float len,float s){float l=log2(max(a.y,.05)*den),f=floor(l);float n=exp2(f)*6.;return smoothstep(.22,.78,mix(ring(a,n,len,s),ring(a,n*2.,len,s),smoothstep(.2,.8,l-f)));}
    float g2(vec2 p,vec2 c,float s){p-=c;return exp(-dot(p,p)/s);}
    float form(vec2 p){vec2 q=vec2(abs(p.x),p.y);float h=.95*sqrt(max(0.,1.-dot(p*vec2(.78,.90)+vec2(0,.04),p*vec2(.78,.90)+vec2(0,.04))));h+=.17*g2(q,vec2(.155,-.42),.036)+.13*exp(-p.x*p.x/.012)*smoothstep(-.30,-.12,p.y)*smoothstep(.62,.0,p.y)+.09*g2(q,vec2(.36,.40),.030)-.13*g2(q,vec2(.40,.075),.055)+.11*g2(q,vec2(.66,-.34),.07)+.10*g2(p,vec2(0,-.66),.03);return h;}
    void main(){vec2 p=(s-uC.xy)/uC.z;vec3 c=vec3(.0004,.0007,.0016)*(1.+2.*exp(-dot(s,s)));vec2 q=vec2(abs(p.x),p.y);float t=uS.w;
     float head=length(p*vec2(.86,1.)-vec2(0,-.05))-.98;vec2 e=q-vec2(.60,.80);e=mat2(.90,.44,-.44,.90)*e;float ear=max(abs(e.x+.05*e.y)*1.55+e.y*.62-.32,-e.y-.35);float sh=min(head,ear);
     vec3 K=vec3(.80,.94,1.10),li=uIn*uIn*1.15;
     if(sh<.16&&uC.w>.001){
      vec2 dir=normalize(p-vec2(0,-.22)+vec2(1e-3));dir=normalize(mix(dir,vec2(sign(p.x)*.35,-.9),smoothstep(-.35,-.8,p.y)*.7));dir=mix(dir,normalize(vec2(sign(p.x)*.30,1.)),smoothstep(.08,-.05,ear)*smoothstep(.55,.75,p.y));
      vec2 o_=p-vec2(0,-.22);vec2 pa=vec2(atan(o_.x,o_.y)/6.2831853+.5+(.012*(vn(p*2.6+2.)-.5)+.0035*(vn(p*8.)-.5))*smoothstep(.05,.4,length(o_)),length(o_)+.02*vn(p*5.));
      float f=hair(pa,84.,6.,0.),f2=hair(pa+vec2(.0,.13),170.,9.,5.),f3=hair(pa+vec2(.0,.31),24.,4.,11.),fur=f*.42+f2*.30+f3*.28;float body=smoothstep(.05,-.05,sh+.12*(f3-.5)+.05*(f-.5));
      float z=.012;vec2 g=vec2(form(p+vec2(z,0))-form(p-vec2(z,0)),form(p+vec2(0,z))-form(p-vec2(0,z)))/(2.*z);vec3 n=normalize(vec3(-g,1.));vec3 T=normalize(vec3(dir,dot(g,dir)*.8+.25*(f-.5)));vec2 sd=vec2(-dir.y,dir.x);n=normalize(n+vec3(sd*(f-.5)*.8+sd*(f2-.5)*.5,0.));
      float muz=min(length((q-vec2(.17,-.40))*vec2(1.,1.12))-.215,length((p-vec2(0,-.60))*vec2(1.,1.2))-.17);muz=min(muz,max(abs(p.x)-.085*smoothstep(.62,-.15,p.y)-.004,abs(p.y-.10)-.50));muz=min(muz,length((p-vec2(0,-1.28))*vec2(.72,1.))-.46);float w=smoothstep(.035,-.035,muz+.13*(f3-.5)+.07*(f-.5));
      vec3 al=mix(vec3(.010,.0105,.014),vec3(.86,.81,.76),w);vec3 L=normalize(vec3(-.45,.62,.64)),L2=normalize(vec3(.30,-.35,.75)),V=vec3(0,0,1),H=normalize(L+V);float nl=max(0.,dot(n,L)*.8+.2),n2=max(0.,dot(n,L2)*.6+.4),tl=dot(T,H),sp=pow(sqrt(max(0.,1.-tl*tl)),34.),ao=mix(.35,1.,smoothstep(.25,.85,fur))*(1.-.55*g2(q,vec2(.40,.075),.075));
      vec3 fc=al*(K*nl*1.05+li*n2*.9+.02)*ao+mix(vec3(.062,.074,.100),vec3(.15),w)*(K*sp*nl*1.25+li*.45*sp)*(.3+fur*1.1)*ao;float ri=pow(1.-clamp(n.z,0.,1.),2.2);fc+=(li*.45+K*.10)*ri*(.15+1.2*fur*fur)*mix(.26,.32,w);fc+=(li*.9+K*.25)*smoothstep(-.12,.0,sh)*fur*.16;
      // inside the ears: skin, and long pale hairs across it
      float inn=smoothstep(.02,-.10,max(abs(e.x)*1.9+e.y*.75-.22,-e.y-.24));vec2 eu=vec2(e.x+.35*e.y+.05*sin(e.y*9.),e.y);float tu=vn(vec2(eu.x*95.+20.,eu.y*5.+4.*h1(vec2(floor(eu.x*95.+20.5),3.))))*.65+vn(vec2(eu.x*190.,eu.y*9.))*.35;fc=mix(fc,vec3(.30,.085,.075)*(K*.32+li*.35)*(.5+.6*smoothstep(-.2,.15,e.y)),inn*.9);fc+=vec3(.55,.52,.50)*(K*.30+li*.22)*smoothstep(.50,.85,tu)*smoothstep(.22,-.25,e.y)*smoothstep(.10,-.10,max(abs(e.x)*1.9+e.y*.75-.22,-e.y-.24))*.8;
      // nose: damp leather, two nostrils; the mouth under it
      vec2 m=p-vec2(0,-.265);float no=max(abs(m.x)*.95+max(-m.y,0.)*1.-.088,m.y-.030);no-=.012*exp(-m.x*m.x*300.)*step(m.y,0.);float nm=smoothstep(.010,-.004,no);vec3 nn=normalize(vec3(m.x*7.,(m.y+.010)*11.,.8)+.35*vec3(vn(p*170.)-.5,vn(p*170.+9.)-.5,0.));vec3 nc=vec3(.42,.115,.115)*(K*(.25+.9*max(0.,dot(nn,L)))+li*.7)+K*pow(max(0.,dot(nn,H)),30.)*.55;nc*=1.-.92*smoothstep(.024,.010,length((vec2(abs(m.x),m.y)-vec2(.038,-.012))*vec2(.72,1.)));fc*=1.-.65*smoothstep(.055,.0,abs(no))*(1.-nm);fc=mix(fc,nc,nm);
      float mo=min(max(abs(p.x)-.004,abs(p.y+.385)-.045),abs(length(q-vec2(.085,-.405))-.088)+step(-.415,p.y)*1.);fc*=1.-.88*smoothstep(.016,.002,mo);
      for(int i=0;i<6;i++){float k=float(i);vec2 a=vec2(.16+.035*mod(k,3.),-.395-.030*floor(k/3.)-.012*mod(k,3.));fc*=1.-.7*smoothstep(.010,.003,length(q-a))*w;}
      c=mix(c,fc,body*uC.w);}
     // whiskers
     for(int i=0;i<6;i++){float k=float(i);vec2 a=vec2(.17+.02*mod(k,2.),-.385-.020*k);float x=q.x-a.x;float y=a.y+(.24-.095*k)*x+.13*x*x*(k-2.6)*-.75+.014*sin(t*1.3+k*1.7+step(0.,p.x))*x*x;float th=mix(.0060,.0014,clamp(x/.95,0.,1.));c+=(K*.40+li*.8)*smoothstep(th,th*.25,abs(p.y-y))*smoothstep(0.,.03,x)*smoothstep(1.10-.06*k,.60,x)*.55*uC.w;}
     // the eyes: a clear dome over a coloured bowl
     for(int i=0;i<2;i++){float sd=i==0?-1.:1.;vec2 z=(p-vec2(sd*.40,.075));z.x*=sd;z=mat2(.985,-.17,.17,.985)*z;float R=.262;vec2 u=z/R;float op=uE.x;float up=.80*op*sqrt(max(0.,1.-u.x*u.x*.92))+.0,lo=-.72*op*sqrt(max(0.,1.-u.x*u.x*.96))+.16*u.x*op;float lid=min(min(up-u.y,u.y-lo),(1.-abs(u.x))*.8);float in_=smoothstep(-.012,.02,lid)*step(.01,op);float line=smoothstep(.17,.02,abs(lid))*step(.02,op);
      c=mix(c,vec3(.0010,.0011,.0014),line*.96);c+=K*.05*smoothstep(.022,.0,abs(lid+.035))*step(u.y,-.2)*step(.05,op);if(in_<=0.)continue;vec2 lk=vec2(uE.y*sd,uE.z)*.24;vec2 v=u-lk;float dome=sqrt(max(0.,1.-dot(u,u)*.80));vec2 vi=v*(1.-.10*dome);float r=length(vi);float an=atan(vi.y,vi.x);float fi=vn(vec2(an*23.,r*2.6))*.45+vn(vec2(an*57.,r*4.+4.))*.35+vn(vec2(an*120.,r*7.))*.20;
      vec3 ir=mix(vec3(.30,.62,.035),vec3(1.05,.46,.018),smoothstep(.92,.30,r));ir=mix(ir,vec3(.10,.42,.16),smoothstep(.70,.98,r)*.6);ir*=.28+1.55*fi*fi+.35*fi;ir*=1.-.92*smoothstep(.76,1.02,r);float ca=smoothstep(1.15,.15,length(vi-vec2(.20*sd,-.42)));ir*=.55+1.75*ca*ca;ir*=K*.9+li*.5;
      float pw=mix(.07,.60,uE.w),ph=mix(.80,.68,uE.w);float a=abs(vi.y)/ph;float slit=abs(vi.x)-pw*pow(max(0.,1.-a*a),mix(1.1,.5,uE.w));float pm=smoothstep(.022,-.014,slit)*step(a,1.);ir*=1.-.55*smoothstep(.10,.0,slit)*(1.-pm);ir=mix(ir,vec3(.0012,.0025,.0024)+vec3(.0015,.011,.008)*smoothstep(.7,.0,r),pm);
      ir*=mix(.22,1.,smoothstep(.0,.42,up-u.y))*mix(.55,1.,smoothstep(.0,.16,u.y-lo));
      // what the dome mirrors: the open zip as a bright wedge, the glow below, a wet edge
      vec2 rw=u-vec2(-.27,.38);rw+=vec2(.10*rw.y*rw.y,.35*rw.x*rw.x);float we=smoothstep(.05,-.05,abs(rw.x+.10*rw.y)*1.9-(rw.y+.19))*smoothstep(.20,.12,rw.y);we*=.35+.65*smoothstep(-.20,.16,rw.y);we*=1.-.75*smoothstep(.020,.0,abs(rw.x+.10*rw.y));ir+=(K*1.3+uIn*1.1)*we*1.5;ir+=(li*.6+.06)*smoothstep(.095,.05,length((u-vec2(.32,-.32))*vec2(1.,1.4)));ir+=(li*.45+K*.05)*pow(clamp(1.-dome,0.,1.),1.6)*.6;ir+=K*.35*smoothstep(.035,.0,u.y-lo)*smoothstep(-.02,.01,u.y-lo)*.5;
      c=mix(c,ir*1.15,in_);}
     o=vec4(max(c,0.)*1.15,1.);}`;
    // the arm. uA uB_ uCc: three points of its curve; it is thin in the dark and wide at the paw
    const ARM = `uniform vec3 uA,uB_,uCc;uniform vec4 uM;                                                                                             // uM: spread of the toes, size, curl, -
    vec3 bez(float v){return mix(mix(uA,uB_,v),mix(uB_,uCc,v),v);}vec3 tan_(float v){return normalize(mix(uB_-uA,uCc-uB_,v)+1e-5);}
    float rad(float v){return uM.y*(.112-.020*smoothstep(.2,.72,v)+.034*smoothstep(.74,.92,v))*sqrt(max(0.,1.-pow(max(0.,(v-.90)/.10),2.)*.93));}
    void frame(float v,out vec3 T,out vec3 S,out vec3 U){T=tan_(v);S=normalize(vec3(1,0,0)-T*T.x);U=cross(S,T);if(U.z<0.)U=U;}
    void arm(float v,float a,out vec3 p,out vec3 n,out vec3 T){vec3 S,U;frame(v,T,S,U);float r=rad(v);vec3 d=S*cos(a)*(1.+.16*smoothstep(.75,.95,v))+U*sin(a)*.86;p=bez(v)+d*r;n=normalize(S*cos(a)*.86+U*sin(a)+T*smoothstep(.92,1.,v)*1.2);}
    void toe(int k,vec2 h,out vec3 p,out vec3 n,out vec3 T){vec3 S,U;frame(1.,T,S,U);float x=(float(k)-1.5)/1.5;vec3 c=uCc+S*x*.112*uM.y*(1.+.22*uM.x)+T*(.070-.050*x*x)*uM.y+U*(.022-.020*x*x)*uM.y;vec3 T2=normalize(T+S*x*.34*(.4+uM.x)-U*uM.z*.5);float ph=h.y*3.14159,a=h.x*6.28318;vec3 S2=normalize(S-T2*dot(S,T2)),U2=cross(S2,T2);n=S2*cos(a)*sin(ph)+U2*sin(a)*sin(ph)+T2*cos(ph);p=c+(S2*cos(a)*sin(ph)*.046+U2*sin(a)*sin(ph)*.060+T2*cos(ph)*.080)*uM.y;T=normalize(T2*.8+n*.2);}`;
    const SHADE = `uniform vec3 uKey,uIn;vec3 coat(float w,vec3 n,vec3 v,float h){vec3 L=normalize(vec3(-.42,.5,.8));vec3 b=mix(vec3(.022,.024,.034),vec3(.93,.90,.86),w);float d=max(0.,dot(n,L)*.75+.25);float ri=pow(1.-max(dot(n,v),0.),2.);vec3 c=b*(uKey*.85*d+uIn*.30+.10);c+=(uKey*.35+uIn*.55)*ri*mix(.55,.20,w);c+=uKey*pow(max(dot(n,normalize(L+v)),0.),22.)*mix(.16,.04,w);return c*mix(mix(.45,.78,w),mix(1.12,1.42,w),h);}`;
    const MV = Z.HEAD + Z.PROJ + ARM + `uniform int uPart;out vec3 N,P;out float W,Sh;void main(){int q=gl_VertexID/6,c=gl_VertexID%6;ivec2 D=uPart<0?ivec2(28,40):ivec2(16,10);ivec2 e=ivec2(q%D.x,q/D.x)+ivec2(c==1||c==2||c==4?1:0,c==2||c==4||c==5?1:0);vec2 g=vec2(e)/vec2(D);vec3 p,n,T;if(uPart<0){arm(g.y,g.x*6.28318,p,n,T);W=smoothstep(.70,.76,g.y+.02*sin(g.x*40.));}else{toe(uPart,g,p,n,T);W=1.;}P=p;N=n;Sh=uPart<0?.12:mix(.55,.0,smoothstep(.2,.95,abs(cos(g.x*6.28318))));gl_Position=proj(p);}`;
    const MF = Z.HEAD + SHADE + `in vec3 N,P;in float W,Sh;out vec4 o;void main(){vec3 n=normalize(N);o=vec4(coat(W,n,normalize(vec3(-P.xy,3.2-P.z)),Sh),1.);o.rgb=pow(o.rgb,vec3(2.));}`;
    const HV = Z.HEAD + Z.PROJ + ARM + `out vec3 N,P;out float W,H;float h(float n){return fract(sin(n*12.9898)*43758.5453);}
    void main(){float i=float(gl_InstanceID);int k=gl_VertexID;float t=k==0||k==1?0.:k==2||k==3?.55:1.,sd=k==4?0.:(k%2==0?-1.:1.);float a=h(i+.1),b=h(i+7.3),c=h(i+3.7),d=h(i+11.9);vec3 p,n,T;float w;
     if(d<.70){float v=pow(b,.75)*.985;arm(v,a*6.28318,p,n,T);w=step(.735+.03*sin(a*40.)+.02*c,v);}else{int q=int(c*3.999);vec2 g=vec2(a,.10+.85*b);toe(q,g,p,n,T);w=1.;}
     vec3 v=normalize(vec3(-p.xy,3.2-p.z));vec3 j=vec3(h(i+1.),h(i+2.),h(i+4.))-.5;vec3 g=normalize(n*.42+T*.85+j*.55);float l=uM.y*mix(.070,(d<.70?.036:.020),w)*(.6+.8*h(i+5.));vec3 e=p+g*l*t-vec3(0,1,0)*l*t*t*.10;vec3 s=normalize(cross(g,v));P=e+s*sd*uM.y*.0021*(1.-t*.65);N=normalize(n+g*.25+j*.35);W=w;H=t*(.65+.5*c);if(d>=.70)H*=mix(.12,1.,smoothstep(.95,.35,abs(cos(a*6.28318))))*mix(1.,.55,smoothstep(.65,.95,.10+.85*b));gl_Position=proj(P);gl_Position.z-=.0008*gl_Position.w;}`;
    const HF = Z.HEAD + SHADE + `in vec3 N,P;in float W,H;out vec4 o;void main(){o=vec4(coat(W,normalize(N),normalize(vec3(-P.xy,3.2-P.z)),H),1.);o.rgb=pow(o.rgb,vec3(2.));}`;
    const srcs = { face: [FV, FF], skin: [MV, MF], hair: [HV, HF] }, pr = {};
    const base = (k, f) => { const p = pr[k]; gl.useProgram(p.p); gl.uniform4f(p.u.uS, f.A, f.sx, f.sy, f.t); return p.u; };
    let hairs = 9000;
    return { srcs, pr, set hairs(n) { hairs = n; },
      face(f, c) { const u = base('face', f); gl.uniform4f(u.uE, c.open, c.look[0], c.look[1], c.wide); gl.uniform4f(u.uC, c.x, c.y, c.size, c.near); gl.uniform3fv(u.uIn, c.light); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(Z.qv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); },
      arm(f, m) { for (const k of ['skin', 'hair']) { const u = base(k, f); gl.uniform3fv(u.uA, m.a); gl.uniform3fv(u.uB_, m.b); gl.uniform3fv(u.uCc, m.c); gl.uniform4f(u.uM, m.spread, m.size, m.curl, 0); gl.uniform3fv(u.uKey, m.key); gl.uniform3fv(u.uIn, m.inn); gl.bindVertexArray(Z.empty); if (k === 'skin') for (let i = -1; i < 4; i++) { gl.uniform1i(u.uPart, i); gl.drawArrays(gl.TRIANGLES, 0, i < 0 ? 28 * 40 * 6 : 960); } else gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 5, hairs); } } };
  };
})();
