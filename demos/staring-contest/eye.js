/* eye.js - draws one eye, close up, or a whole darkness full of them. A ball, a cornea that bends the light, an iris that lies deeper, two lids that turn about the ball, a face round it. */
(() => {
  'use strict';
  const A = window.ANIMALS, N = A.length, EPS = 'precision highp float;precision highp int;precision highp sampler2DArray;';
  const f = v => { const s = String(+v.toFixed(4)); return /[.e]/.test(s) ? s : s + '.'; }, v4 = (...a) => `vec4(${a.map(f).join(',')})`;
  const table = (n, g) => `const vec4 ${n}[${N}]=vec4[${N}](${A.map(a => v4(...g(a))).join(',')});`;
  const COMMON = EPS + table('S0', a => [...a.hole, a.tilt, a.iris]) + table('S1', a => [a.pupil, ...a.slit, a.rim]) + table('S2', a => [...a.lip, a.wet]) + table('S3', a => [...a.white, a.lids[0]]) + table('S4', a => [...a.sss, a.lids[1]]) + table('S5', a => [...a.shine, 0]) + table('S6', a => [...a.key, 0]) + table('S7', a => [...a.sky, 0]) + `
  uniform sampler2DArray tA,tB,tI,tE;uniform float time,day,glowAll;uniform vec3 flyCol;
  struct Eye{int sp;float base;float ib;float eb;vec2 dom;vec4 gaze;vec4 lid;vec3 fly;float life;float hue;vec2 hole;};    // gaze: xy direction, z pupil 0..1, w tremble; lid: upper and lower opening 0..1, squint, -
  vec3 sq(vec3 c){return c*c;}
  float hash(float n){return fract(sin(n*91.7)*4371.3);}
  mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  vec3 envAt(vec3 r,float ib,float lod){float m=2.*sqrt(max(1e-4,r.x*r.x+r.y*r.y+(r.z+1.)*(r.z+1.)));vec3 c=textureLod(tE,vec3(r.xy/m+.5,ib),lod).rgb;return c*c*4.;}
  // light on a skin
  vec3 lit(vec3 n,vec3 pos,vec3 alb,float ao,float cav,float wet,int sp,vec3 fly,float ib,float shK,float shF){
    vec3 V=vec3(0,0,1),K=normalize(vec3(-.55,.66,.62)),key=S6[sp].rgb*day,sky=S7[sp].rgb*day,sss=S4[sp].rgb;float nk=dot(n,K);
    vec3 d=key*1.45*shK*mix(vec3(max(nk,0.)),pow(vec3(max((nk+.45)/1.45,0.)),1.6-.9*sss),.55);
    d+=sky*(.16+.30*n.y+.08*n.z)*ao;d+=sky*vec3(.8,.9,1.2)*.9*pow(max(dot(n,normalize(vec3(.92,-.12,.18))),0.),2.)*ao;
    vec3 l=fly-pos;float dd=dot(l,l);l/=sqrt(dd);float at=1./(.10+dd*1.7),nf=dot(n,l);d+=flyCol*at*shF*mix(max(nf,0.),max((nf+.4)/1.4,0.),.5)*1.05;
    vec3 c=alb*d*mix(.35,1.,cav);
    float g=mix(12.,260.,wet*wet),sp1=pow(max(dot(n,normalize(K+V)),0.),g)*(g+8.)*.030,spf=pow(max(dot(n,normalize(l+V)),0.),g)*(g+8.)*.030,F=.03+.45*pow(1.-max(n.z,0.),4.);
    float s=mix(.18,1.15,wet)*cav*(sp==0?.55:1.);c+=(key*sp1*shK*1.5+flyCol*at*spf*shF)*s*(.4+2.*F);
    c+=envAt(reflect(-V,n),ib,mix(6.5,3.2,wet))*day*F*ao*cav*mix(.25,1.3,wet);
    return c;}

  vec4 eye(vec2 p0,Eye E,float bias,out float hollow){
    hollow=0.;int sp=E.sp;vec4 s0=S0[sp],s1=S1[sp],s2=S2[sp],s3=S3[sp],s4=S4[sp];vec2 p=rot(-s0.z)*p0;vec3 fly=vec3(rot(-s0.z)*E.fly.xy,E.fly.z);
    float sqz=E.lid.z;vec2 hole=E.hole*vec2(1.+.03*sqz,1.-.30*sqz),hs=hole;
    float r2=dot(p,p),e=length(p/hs),mn=min(hs.x,hs.y),d=(e-1.)*mn,px=fwidth(d)+1e-4;
    vec3 col=vec3(0);
    float a1=mix(-.16,s3.w,E.lid.x),a2=mix(-.16,s4.w,E.lid.y);
    // ---- the ball and the lids
    if(d<px*1.5){
      float R1=1.045,zz=R1*R1-r2;vec3 c=vec3(0);float zl=sqrt(max(zz,.0004)),al=atan(p.y,zl);float aw=fwidth(al)+.002;
      a1+=.05*(1.-E.lid.x)*0.-.10*p.x*p.x*(E.lid.x-.5);
      float up=smoothstep(a1-aw,a1+aw,al),lo=smoothstep(a2+aw,a2-aw,al);float under=clamp(-d/.34,0.,1.);
      if(up+lo<.999){
        float r=sqrt(r2);vec3 P=vec3(p,sqrt(max(1.-r2,.0)));vec3 G;{vec2 g=E.gaze.xy;float cy=cos(g.x),sy=sin(g.x),cx=cos(g.y),sx=sin(g.y);G=vec3(cy*P.x-sy*P.z,P.y,sy*P.x+cy*P.z);G=vec3(G.x,cx*G.y-sx*G.z,sx*G.y+cx*G.z);}
        float Ri=s0.w,Rc=min(Ri*1.06,.97),rho=length(G.xy);float dome=smoothstep(Rc+.05,Rc-.12,rho);vec3 Ng=normalize(vec3(G.xy*mix(1.,1.42,dome),G.z)),Vg;
        {vec2 g=E.gaze.xy;float cy=cos(g.x),sy=sin(g.x),cx=cos(g.y),sx=sin(g.y);vec3 v=vec3(-sy,0.,cy);Vg=vec3(v.x,cx*v.y-sx*v.z,sx*v.y+cx*v.z);
        // back to the world for the mirror image
        }
        vec3 Nw;{vec2 g=E.gaze.xy;float cy=cos(g.x),sy=sin(g.x),cx=cos(g.y),sx=sin(g.y);vec3 t=vec3(Ng.x,cx*Ng.y+sx*Ng.z,-sx*Ng.y+cx*Ng.z);Nw=vec3(cy*t.x+sy*t.z,t.y,-sy*t.x+cy*t.z);}
        float zi=sqrt(max(0.,1.-Ri*Ri))-.05;vec3 Q=G+vec3(0,0,.20*(1.-min(1.,rho*rho/(Rc*Rc))));vec3 T=refract(-Vg,Ng,.72);float tt=(Q.z-zi)/max(-T.z,.2);vec2 I=(Q.xy+T.xy*tt)/Ri;
        float ri=length(I);float th=atan(I.y,I.x),pt=s1.x,w=mix(s1.y,s1.z,E.gaze.z);vec2 J=I;float pn=2.,pb=w;
        if(pt<.5){pb=.80+.08*E.gaze.z;pn=mix(1.35,2.,E.gaze.z);}else if(pt>1.5){J.y+=.30*J.x*J.x-.05;pb=w;w=.74;pn=3.2;th=atan(J.y,J.x);}
        float rj=length(J);vec2 cs=abs(J)/max(rj,1e-4);float rp=pow(pow(cs.x/w,pn)+pow(cs.y/pb,pn),-1./pn);
        rp*=1.+.006*sin(th*17.+3.*sin(th*3.))+.004*sin(th*41.+2.*sin(th*7.));float yi=(rj-rp)/max(1.-rp,.05);
        vec2 iu=vec2(th/6.2831853,clamp(yi,.004,.996));vec2 gx=vec2(dFdx(I.x),dFdy(I.x)),gy=vec2(dFdx(I.y),dFdy(I.y));float ip=length(vec2(length(gx),length(gy)));vec2 isz=vec2(textureSize(tI,0).xy);float lod=log2(max(ip*isz.y/max(1.-rp,.1)*.75,1.));lod=max(lod,log2(max(ip/max(ri,.1)/6.2831853*isz.x*.6,1.)));
        vec4 it=textureLod(tI,vec3(iu,E.ib),lod);float hx=textureLod(tI,vec3(iu+vec2(1.5/isz.x*exp2(lod),0),E.ib),lod).a-it.a,hy=textureLod(tI,vec3(iu+vec2(0,2./isz.y*exp2(lod)),E.ib),lod).a-it.a;
        vec2 er=I/max(ri,1e-3),et=vec2(-er.y,er.x);vec3 ni=normalize(vec3(-(et*hx*3.2+er*hy*2.)*1.6-er*.22,1.));
        vec3 K=normalize(vec3(-.55,.66,.75)),key=S6[sp].rgb*day,sky=S7[sp].rgb*day;vec3 ia=sq(it.rgb);
        // light that has come through the cornea gathers on the far side of the iris
        float ck=.35+1.9*pow(clamp(.5-.5*dot(I,normalize(K.xy))*1.15,0.,1.),2.2)*smoothstep(.15,.9,ri);
        vec3 lf=fly-vec3(p,.8);float dl=dot(lf,lf);vec2 fd=fly.xy/max(length(fly.xy),.25);float atf=1./(.16+dot(fly-vec3(0,0,.7),fly-vec3(0,0,.7))*.9);float cf=.30+2.*pow(clamp(.5-.5*dot(I,fd),0.,1.),2.)*smoothstep(.1,.9,ri);
        float dif=max(dot(ni,K),0.),dff=max(dot(ni,normalize(vec3(fly.xy-I*.6,.8))),0.);
        vec3 ic=ia*(key*(dif*1.55*ck+.10)+sky*.42+flyCol*atf*cf*dff*.95);
        ic+=ia*ia*pow(max(dot(ni,normalize(K+vec3(0,0,1))),0.),18.)*key*.9;
        if(sp==7)ic=ia*(1.9+.4*sin(time*.7+th*3.))*(.25+.75*max(day,glowAll));
        float pe=fwidth(yi)+.006,pu=smoothstep(pe,-pe*.4,yi);ic*=mix(1.,smoothstep(-.02,.12,yi),.75);
        // the dark inside: a mirror far back answers the light
        vec3 back=S5[sp].rgb*glowAll*(2.6-1.9*smoothstep(.0,.9,length(I-E.gaze.xy*.8)))*(sp==7?.0:1.);
        ic=mix(ic,back*.95+vec3(.0015),pu);ic+=S5[sp].rgb*glowAll*(1.-pu)*(ia*.55+.012)*exp(-max(yi,0.)*1.6);hollow=pu;
        float lim=smoothstep(.90,1.03,ri);vec3 wh=s3.rgb*(key*max(dot(P,K),0.)*1.4+sky*.6+flyCol*.5/(.3+dl))*(.75+.25*sin(p.x*3.));ic=mix(ic,mix(vec3(.004),wh,smoothstep(1.02,1.24,ri)),lim);
        float shU=smoothstep(-.02,.34,a1-al)*smoothstep(0.,.16,under*.34),shL=smoothstep(-.01,.12,al-a2);ic*=mix(.10,1.,shU)*mix(.45,1.,shL);
        // the wet surface
        vec3 rf=reflect(vec3(0,0,-1),Nw);float F=.026+.974*pow(1.-clamp(Nw.z,0.,1.),5.);vec3 en=envAt(rf,E.eb,1.0+bias);
        float occ=smoothstep(.04,.42,a1-al+.10)*smoothstep(-.02,.2,al-a2)*smoothstep(0.,.10,-d);ic+=en*day*(F*1.6+.030)*occ;
        vec3 lh=normalize(normalize(fly-P)+vec3(0,0,1));float hl=max(dot(Nw,lh),0.);ic+=flyCol*(pow(hl,5200.)*26.+pow(hl,900.)*2.2+pow(hl,60.)*.045)*mix(.4,1.,occ);
        float men=smoothstep(.055,.012,al-a2)*smoothstep(.0,.012,al-a2)+.6*smoothstep(.03,.01,a1-al)*smoothstep(.0,.008,a1-al);ic+=men*(key*.5+sky*.35+flyCol*.35/(.3+dl))*(.25+.75*pow(.5+.5*sin(p.x*9.+time*.2),4.))*.8;
        ic*=mix(.12,1.,smoothstep(0.,.09,-d));c=ic;
      }
      float L=max(up,lo);
      if(L>.001){                                                      // lids
        bool U=up>=lo;float s=U?al-a1:al-a2;float sg=U?1.:-1.,as=abs(s);vec3 Ns=normalize(vec3(p,zl));vec2 tu=vec2(p.x/1.2,s/1.7)*.5+.5;vec4 ta=textureGrad(tA,vec3(tu,E.base+1.),dFdx(vec2(p.x/2.4,p.y/3.4))*exp2(bias),dFdy(vec2(p.x/2.4,p.y/3.4))*exp2(bias)),tb=textureGrad(tB,vec3(tu,E.base+1.),dFdx(vec2(p.x/2.4,p.y/3.4))*exp2(bias),dFdy(vec2(p.x/2.4,p.y/3.4))*exp2(bias));
        vec2 g=(tb.rg-.5)*5.;float lp=.075;float edge=1.-clamp(as/lp,0.,1.);vec3 Tx=normalize(vec3(zl,0,-p.x)),Ty=cross(Ns,Tx);vec3 n=normalize(Ns-Tx*g.x*(1.-edge)-Ty*(g.y*(1.-edge)+sg*edge*edge*1.7));
        vec3 alb=mix(sq(ta.rgb),s2.rgb,smoothstep(.35,.9,edge));float wet=mix(s2.w,.92,smoothstep(.2,.8,edge));
        float rimsh=smoothstep(.0,.30,-d);float cre=smoothstep(.0,.05,as);
        vec3 lc=lit(n,vec3(p,zl),alb,mix(.25,1.,rimsh),tb.a,wet,sp,fly,E.eb,mix(.22,1.,rimsh),mix(.45,1.,rimsh));float lum=min(1.,day*1.3+.25*flyCol.r);if(sp==7)lc+=lum*vec3(.7,.8,1.)*ta.a*2.*(.6+.4*sin(time*2.+p.x*40.));c=mix(c,lc,L);hollow*=1.-L;
      }
      col=c;
    }
    // ---- the face
    float fa=smoothstep(-px,px,d);
    if(fa>.001){
      vec2 own=S0[sp].xy,k=mix(own/hs,vec2(1),smoothstep(1.,2.2,e));mat2 back=rot(s0.z);vec2 q=back*(p*k);vec2 uv=q/E.dom*.5+.5;
      float W=.10;
      #define ZM(P) zface(P,hs,mn,s1.w,W)
      float z0=zface(p,hs,mn,s1.w,W);vec2 gm=vec2(zface(p+vec2(.012,0),hs,mn,s1.w,W)-z0,zface(p+vec2(0,.012),hs,mn,s1.w,W)-z0)/.012;
      float blur=bias+2.6*smoothstep(1.7,3.4,e);vec2 dx=dFdx(q/E.dom*.5)*exp2(blur),dy=dFdy(q/E.dom*.5)*exp2(blur);
      vec4 ta=textureGrad(tA,vec3(uv,E.base),dx,dy),tb=textureGrad(tB,vec3(uv,E.base),dx,dy);vec3 alb=sq(ta.rgb);
      vec2 g=(tb.rg-.5)*5.*back;vec3 n=normalize(vec3(-(gm+g*(sp==0?.50:sp==7?.5:sp==5?.6:1.05)),1.));
      if(sp==3)alb=mix(alb,vec3(.005,.30,1.),ta.a*(.3+.7*E.hue));
      if(sp==4){float w=E.hue;vec3 al2=mix(vec3(.95,.13,.02),vec3(1.,.62,.04),ta.a)*(.25+1.1*dot(alb,vec3(.4)));alb=mix(alb,al2,smoothstep(0.,.5,w*1.6-ta.a));}
      // shadows inside the relief
      float hs0=tb.b,shK=1.,shF=1.;vec2 kd=normalize(vec2(-.55,.66)),fd=normalize(fly.xy-p+1e-4);float fl=length(fly.xy-p);
      for(int i=1;i<6;i++){float t=float(i)*.016;float hk=textureGrad(tB,vec3(uv+back*kd*t/E.dom*.5,E.base),dx,dy).b,hf=textureGrad(tB,vec3(uv+back*fd*t/E.dom*.5,E.base),dx,dy).b;shK=min(shK,1.-clamp((hk-hs0-t*1.7)*7.,0.,1.));shF=min(shF,1.-clamp((hf-hs0-t*2.2/max(fl,.35)*.8)*7.,0.,1.));}
      float in1=smoothstep(0.,W*.9,d);vec3 fc=lit(n,vec3(p,z0),alb,mix(.35,1.,in1)*mix(.6,1.,tb.a),tb.a,sp==0?s2.w*ta.a:sp==3?.8:s2.w*(.6+.4*ta.a),sp,fly,E.eb,shK*mix(.4,1.,in1),shF);
      float lum=min(1.,day*1.3+.25*flyCol.r);if(sp==3)fc+=lum*vec3(.01,.42,1.5)*ta.a*(.10+2.4*E.hue)*(.6+.4*sin(time*3.-e*5.));
      if(sp==7)fc+=lum*vec3(.65,.75,1.)*ta.a*2.4*(.55+.45*sin(time*1.7+ta.r*300.+p.x*17.));
      col=mix(col,fc,fa);hollow*=1.-fa;
    }
    return vec4(col,1);}
  `;
  const ZF = `float zface(vec2 p,vec2 h,float mn,float rim,float W){float e=length(p/h),d=max(0.,(e-1.)*mn);float r=1.-min(d/W,1.);float t=d/.42;return .30+rim*exp(-t*t)*.75-.30*d-.02*d*d-W*.85*(1.-sqrt(max(0.,1.-r*r)))+.05*exp(-pow((d-.62)/.10,2.))*0.;}`;
  const SRC = COMMON.replace('vec4 eye(vec2 p0', ZF + 'vec4 eye(vec2 p0');

  const HERO_V = `precision highp float;out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p*2.-1.;gl_Position=vec4(uv,0,1);}`;
  const HERO_F = SRC + `in vec2 uv;uniform vec2 view,dom,pan;uniform vec4 gaze,lid,lidB;uniform vec3 fly;uniform int spA,spB;uniform float baseA,baseB,wave,hue,open,fade,mask;out vec4 o;
  void main(){vec2 p=uv*view+pan;float ho,h2;Eye E;E.sp=spA;E.base=baseA;E.ib=baseA*.5;E.eb=baseA*.5;E.dom=dom;E.gaze=gaze;E.lid=lid;E.fly=fly;E.hue=hue;E.life=1.;
    float w=clamp(wave,0.,1.);E.hole=mix(S0[spA].xy,S0[spB].xy,w);float e=length(p/E.hole);float m=wave<=0.?0.:wave>=1.?1.:smoothstep(.0,.22,wave*4.2-e-.5*fract(sin(dot(floor(p*7.),vec2(12.9,78.2)))*43758.5)*.0-.25*sin(p.x*9.)*sin(p.y*11.));vec4 c=vec4(0);
    if(m<1.){c=eye(p,E,0.,ho);}
    if(m>0.){E.sp=spB;E.base=baseB;E.ib=baseB*.5;E.eb=baseB*.5;vec4 d=eye(p,E,0.,h2);c=mix(c,d,m);ho=mix(ho,h2,m);}
    o=vec4(c.rgb,1.-ho*open);o.rgb*=o.a;if(mask<8.){vec2 k=abs(p)/dom;k*=k;k*=k;float a=1.-smoothstep(mask*.55,mask,pow(k.x+k.y,.25)+.05*sin(atan(p.y,p.x)*5.));o*=a;o.rgb*=a;}o*=fade;}`;
  const MANY_V = EPS + `layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;layout(location=3)in vec4 d;uniform vec2 view;out vec2 q;flat out vec4 vb,vc,vd;
  void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=k*1.95;vb=b;vc=c;vd=d;gl_Position=vec4((a.xy+q*a.z*vec2(1,1))/view,0,1);q.x*=a.w;}`;
  const MANY_F = SRC + `in vec2 q;flat in vec4 vb,vc,vd;uniform float skin;out vec4 o;
  void main(){float r=length(q*vec2(.92,1.))+.10*sin(atan(q.y,q.x)*5.+vd.w*40.);float a=smoothstep(1.90,1.50,r),body=smoothstep(1.80,.95,r);if(a<=0.)discard;Eye E;E.sp=int(vb.x+.5);E.base=2.*vb.x;E.ib=vb.x;E.eb=vb.x;E.dom=vec2(1.95);E.gaze=vec4(vb.yz,vb.w,0);E.lid=vec4(vc.x,vc.x,vc.y,0);E.fly=vd.xyz;E.hue=vc.z;E.life=1.;E.hole=S0[E.sp].xy;float ho;vec4 c=eye(q,E,0.,ho);o=vec4(c.rgb*vc.w*body*body,1.)*a;}`;
  const POST = `precision highp float;in vec2 uv;uniform sampler2D src,glow;uniform vec2 view;uniform vec4 fly;uniform vec3 flyCol;uniform float time,exposure,black;out vec4 o;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 tone(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 u=uv*.5+.5;vec3 c=texture(src,u).rgb;vec3 g=texture(glow,u).rgb;c+=g*.55;
    vec2 p=uv*view-fly.xy;float d=length(p)/fly.w;                       // the firefly: a small body, two blurred wings, its lamp
    float lamp=fly.z;vec2 b=p/fly.w;float body=smoothstep(1.05,.8,length((b-vec2(0,.55))*vec2(1.7,.85)));float wing=smoothstep(1.,.2,length((b-vec2(1.05,.95))*vec2(.75,1.5)))+smoothstep(1.,.2,length((b-vec2(-1.05,.95))*vec2(.75,1.5)));
    c=mix(c,vec3(.012,.008,.004),body*lamp*.9);c+=flyCol*wing*.10*lamp*(.6+.4*sin(time*90.));float core=exp(-pow(length(b*vec2(1.,.85)+vec2(0,.30))*1.35,2.4));c+=(flyCol*2.6+1.2)*core*lamp;c+=flyCol*lamp*(.16*exp(-d*.42)+.030/(1.+d*d*.05));
    c*=1.-.34*smoothstep(.5,1.5,length(uv*vec2(.95,.95)));c=tone(c*exposure);c=pow(c,vec3(1./2.2));c+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)*.012;o=vec4(c*(1.-black),1);}`;
  const BRIGHT = `precision highp float;in vec2 uv;uniform sampler2D src;uniform vec2 px;out vec4 o;void main(){vec2 u=uv*.5+.5;vec3 s=vec3(0);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=min(texture(src,u+vec2(x,y)*px*1.6).rgb,vec3(12.));s+=c*smoothstep(1.1,2.6,max(c.r,max(c.g,c.b)));}o=vec4(s/9.,1);}`;
  const BLUR = `precision highp float;in vec2 uv;uniform sampler2D src;uniform vec2 px;out vec4 o;void main(){vec2 u=uv*.5+.5;vec3 s=texture(src,u).rgb*.2;float w[4]=float[4](.17,.12,.075,.035);for(int i=0;i<4;i++){vec2 d=px*(float(i)*1.6+1.3);s+=(texture(src,u+d).rgb+texture(src,u-d).rgb)*w[i];}o=vec4(s,1);}`;
  window.EYE = { HERO_V, HERO_F, MANY_V, MANY_F, POST, BRIGHT, BLUR };
})();
