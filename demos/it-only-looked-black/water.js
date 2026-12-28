/* water.js - the graphics card's part. Ink is never painted: it only takes light away, so colours that cross mix by themselves.
   ink    the fish, as "how much red, green and blue is swallowed here", on an upright sheet through the middle of the glass
   dye    what comes off them, carried by a small real current
   caus   sunlight followed through the water down to the paper
   view   one ray per pixel: glass, water, sheet of ink, glass, desk */
(() => {
  'use strict';
  const { N, ROWS, FINS } = InkFish, GEO = `
const float R=1.3,H=1.40,W=1.08,DX=1.3,DY=1.2;const vec3 L=normalize(vec3(-.56,.45,-.70));
uniform vec4 ring[5];uniform float t;
vec2 inkuv(vec2 p){return vec2((p.x+DX)/(2.*DX),p.y/DY);}
vec3 waves(vec2 p){vec2 g=.006*vec2(cos(p.x*5.+t*1.3+p.y*2.),cos(p.y*6.-t*1.1+p.x*3.));for(int i=0;i<5;i++){vec4 q=ring[i];if(q.w<=0.)continue;vec2 e=p-q.xy;float d=length(e)+1e-4;for(int k=0;k<2;k++){float dd=k==0?d:2.*R-d;float x=(dd-q.z*.85)/(.10+q.z*.16);g+=e/d*(k==0?1.:-.6)*q.w*exp(-q.z*1.5-x*x)*cos((dd-q.z*.85)*26.);}}return normalize(vec3(-g.x,1.,-g.y));}`,
    CR = `
uniform highp sampler2D D;uniform int base;
vec3 P(int r,int j){return texelFetch(D,ivec2(clamp(j,0,${N - 1}),base+r),0).xyz;}
vec4 cr(float x){return .5*vec4(-x+2.*x*x-x*x*x,2.-5.*x*x+3.*x*x*x,x+4.*x*x-3.*x*x*x,-x*x+x*x*x);}
vec4 dc(float x){return .5*vec4(-1.+4.*x-3.*x*x,-10.*x+9.*x*x,1.+8.*x-9.*x*x,-2.*x+3.*x*x);}
vec4 put(vec3 p){float k=1.+.20*p.z;vec2 q=vec2(p.x*k,.62+(p.y-.62)*k);return vec4(q.x/1.3,q.y/1.2*2.-1.,0.,1.);}`,
    FULL = `precision highp float;out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;

  const SRC = {
    fin: [`precision highp float;layout(location=0)in vec4 a;${CR}out vec3 n;out vec4 q;out vec3 wp;
void main(){float r0=min(floor(a.x),a.w-1.),tr=a.x-r0,j=a.y*${N - 1}.,j0=min(floor(j),${N - 2}.),tj=j-j0;vec4 wr=cr(tr),dr=dc(tr),wj=cr(tj),dj=dc(tj);vec3 p=vec3(0),du=vec3(0),dv=vec3(0);
for(int i=0;i<4;i++){int r=int(clamp(r0+float(i)-1.,a.z,a.w));vec3 s=vec3(0),d=vec3(0);for(int k=0;k<4;k++){vec3 v=P(r,int(j0)+k-1);s+=wj[k]*v;d+=dj[k]*v;}p+=wr[i]*s;du+=dr[i]*s;dv+=wr[i]*d;}
n=cross(du,dv);n=length(n)>1e-9?normalize(n):vec3(0,0,1);q=vec4(a.x-a.z,a.y,a.w-a.z,a.z);wp=p;gl_Position=put(p);}`,
      `precision highp float;in vec3 n;in vec4 q;in vec3 wp;uniform vec3 tau;uniform float dye,ft,amt;uniform sampler2D noi;out vec4 o;
void main(){float u=q.x,v=q.y,U=q.x/max(q.z,1.),nz=abs(normalize(n).z),th=pow(1./max(nz,.13),.85);bool foot=q.z<1.5,hand=q.w>50.;
float a=texture(noi,vec2(u*.085+q.w*.13,v*.10-ft*.012)).z,b=texture(noi,vec2(u*.23+q.w*.31,v*.16+.3-ft*.02)).z,c=texture(noi,vec2(u*.05+q.w*.1,v*.35-ft*.05)).x;
float ray=pow(abs(cos(3.14159*u)),14.)*(1.-.75*v),fil=.35+1.5*a*a+.9*b*b;
float tip=v+(.34*(a-.45)+.22*(c-.5)+.10*(b-.5))*smoothstep(.2,1.,v),edge=1.-smoothstep(.80,1.0,tip),side=foot?1.:smoothstep(0.,.05,U)*smoothstep(0.,.05,1.-U);
float band=.55+.75*exp(-v*4.5)+.55*exp(-pow((tip-.80)/.10,2.));
float d=(foot?1.2:hand?.40:.62)*band*(fil*.85+ray*.9)*edge*mix(.35,1.,side)*(foot?mix(1.4,th,.3):th)*amt;
if(dye>0.){float w=smoothstep(.45,1.,v);o=vec4(tau*d*w*dye,0.);return;}
float sh=pow(max(dot(normalize(n)*sign(n.z),normalize(vec3(-.5,.62,.6))),0.),18.)*(hand?.02:.10)*edge*fil*smoothstep(.03,.2,v);o=vec4(tau*d,sh);}`],
    body: [`precision highp float;layout(location=0)in vec2 a;${CR}uniform float g;out float z;out vec3 n;out vec2 q;
float hg(float s){return .086*(s<.38?pow(sin(1.5708*clamp(s/.38,0.,1.)),.74):.25+.75*pow(cos(1.5707*clamp((s-.38)/.62,0.,1.)),1.7))+.003;}
void main(){float s=a.x,j=s*${N - 1}.,j0=min(floor(j),${N - 2}.);vec4 w=cr(j-j0),d=dc(j-j0);vec3 c=vec3(0),T=vec3(0);for(int k=0;k<4;k++){vec3 v=P(0,int(j0)+k-1);c+=w[k]*v;T-=d[k]*v;}
T=normalize(T+1e-6);vec3 U=normalize(vec3(0,1,0)-T*T.y+vec3(1e-4,0,0)),S=cross(T,U);float h=hg(s)*g,b=h*mix(.60,.34,s),f=a.y*6.28318,e=smoothstep(0.,.012,s);h*=e;b*=e;
vec3 o=U*sin(f)*h+S*cos(f)*b;n=normalize(U*sin(f)*b+S*cos(f)*h+1e-6);vec3 p=c+o+U*(.010*(1.-smoothstep(0.,.25,s)))*g;z=p.z-c.z;q=vec2(s,sin(f));gl_Position=put(p);}`,
      `precision highp float;in float z;in vec3 n;in vec2 q;uniform vec3 tau;uniform float g;uniform sampler2D noi;out vec4 o;
void main(){float s=gl_FrontFacing?1.:-1.;vec3 m=normalize(n);bool f=m.z>0.;float k=(f?1.:-1.)*z*15.;vec2 c=vec2(q.x*30.,q.y*7.);c.x+=.5*mod(floor(c.y),2.);vec2 e=fract(c)-vec2(.5,.35);float sc=smoothstep(.38,.62,length(e*vec2(.9,1.)))*smoothstep(.20,.32,q.x)*(1.-.6*smoothstep(.8,1.,q.x)),gill=exp(-pow((q.x-.235-.035*(1.-q.y*q.y))/.008,2.))*step(-.75,q.y)*step(q.y,.6);
float x=f?.22+.55*sc+.9*gill+1.1*exp(-pow((q.y+.12+(q.x-.03)*5.)/.13,2.))*smoothstep(.075,.05,q.x)+.35*texture(noi,q*vec2(1.5,.4)).x:0.;float hi=f?pow(max(dot(m,normalize(vec3(-.45,.70,.55))),0.),14.)*(.55+.45*(1.-sc))*(1.-smoothstep(.78,.92,q.x)):0.;o=vec4(tau*(k+x),hi*.42);}`],
    eye: [`precision highp float;uniform vec4 e;uniform float g;out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float k=1.+.20*e.z;vec2 p=vec2(e.x*k,.62+(e.y-.62)*k)+q*vec2(max(.35,e.w),1.)*.0225*g;gl_Position=vec4(p.x/1.3,p.y/1.2*2.-1.,0.,1.);}`,
      `precision highp float;in vec2 q;uniform float look;uniform vec3 tau;out vec4 o;void main(){float d=length(q),a=1.-smoothstep(.84,1.,d);float pu=1.-smoothstep(.46,.58,length(q-vec2(look*.12,.03))),gl=1.-smoothstep(.10,.22,length(q-vec2(-.22,.28)));o=vec4(mix(vec3(.05,.16,.55),vec3(5.),pu)*(1.-gl),gl*.7)*a;o.a=a;}`],
    // ---- the current
    adv: [FULL, `precision highp float;in vec2 uv;uniform sampler2D v,s;uniform float dt,keep;uniform vec3 sink;out vec4 o;const vec2 K=vec2(1./2.6,1./1.2);
void main(){vec2 p=uv-dt*texture(v,uv).xy*K;o=texture(s,p)*keep;vec2 e=(uv-sink.xy)/K;o*=1.-min(.9,sink.z*.25)*exp(-dot(e,e)/.012);}`],
    force: [FULL, `precision highp float;in vec2 uv;uniform sampler2D v,noi;uniform vec4 sp[18];uniform float rad[18];uniform int ns;uniform float t,dt;out vec4 o;
void main(){vec2 u=texture(v,uv).xy,p=vec2(uv.x*2.6-1.3,uv.y*1.2);for(int i=0;i<ns;i++){vec2 e=p-sp[i].xy;float w=exp(-dot(e,e)/(rad[i]*rad[i]));u+=(sp[i].zw-u)*w*min(1.,dt*22.);}
vec2 q=p*.32;float e=.02,a=texture(noi,q+vec2(t*.006,0)).x,b=texture(noi,q+vec2(t*.006+e,0)).x,c=texture(noi,q+vec2(t*.006,e)).x;u+=vec2(c-a,a-b)/e*.030*dt;
float m=smoothstep(1.3,1.18,abs(p.x));u.x*=m;u.y*=smoothstep(0.,.07,p.y)*smoothstep(1.12,1.02,p.y);o=vec4(u,0,0);}`],
    div: [FULL, `precision highp float;in vec2 uv;uniform sampler2D v;uniform vec2 px;uniform vec3 sink;out vec4 o;void main(){float a=texture(v,uv+vec2(px.x,0)).x-texture(v,uv-vec2(px.x,0)).x,b=texture(v,uv+vec2(0,px.y)).y-texture(v,uv-vec2(0,px.y)).y;vec2 e=(uv-sink.xy)*vec2(2.6,1.2);o=vec4(.5*(a+b)+sink.z*.10*exp(-dot(e,e)/.006),0,0,0);}`],
    jac: [FULL, `precision highp float;in vec2 uv;uniform sampler2D p,d;uniform vec2 px;out vec4 o;void main(){o=vec4(.25*(texture(p,uv+vec2(px.x,0)).x+texture(p,uv-vec2(px.x,0)).x+texture(p,uv+vec2(0,px.y)).x+texture(p,uv-vec2(0,px.y)).x-texture(d,uv).x),0,0,0);}`],
    grad: [FULL, `precision highp float;in vec2 uv;uniform sampler2D v,p;uniform vec2 px;out vec4 o;void main(){vec2 u=texture(v,uv).xy-.5*vec2(texture(p,uv+vec2(px.x,0)).x-texture(p,uv-vec2(px.x,0)).x,texture(p,uv+vec2(0,px.y)).x-texture(p,uv-vec2(0,px.y)).x);o=vec4(u*.994,0,0);}`],
    blob: [`precision highp float;uniform vec4 b;out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec2 p=b.xy+q*b.z*2.2;gl_Position=vec4(p.x/1.3,p.y/1.2*2.-1.,0.,1.);}`, `precision highp float;in vec2 q;uniform vec3 tau;uniform vec4 b;out vec4 o;void main(){o=vec4(tau*b.w*exp(-dot(q,q)*4.8),0.);}`],
    // ---- sunlight through the water. mode 0 comes in by the surface, mode 1 by the wall that faces the sun
    caus: [`precision highp float;layout(location=0)in vec2 a;uniform int mode;${GEO}out vec2 q;out vec3 k;out float ok;
void main(){vec3 p,n;if(mode==0){float r=sqrt(a.y)*R*.999,f=a.x*6.28318;p=vec3(cos(f)*r,W,sin(f)*r);n=waves(p.xz);}else{float f=atan(L.z,L.x)+(a.x-.5)*3.1;n=vec3(cos(f),0,sin(f));p=n*R;p.y=a.y*W;}
vec3 e1=normalize(cross(L,vec3(0,1,0))),e2=cross(L,e1);q=vec2(dot(p,e1),dot(p,e2));vec3 d=refract(-L,n,1./1.33);float A=dot(d.xz,d.xz),B=dot(p.xz,d.xz),C=dot(p.xz,p.xz)-R*R,ts=(-B+sqrt(max(B*B-A*C,0.)))/A,tb=p.y/-d.y,te=min(ts,tb);
float tz=-p.z/d.z;vec3 z=p+d*tz;k=vec3(inkuv(z.xy),tz>0.&&tz<te&&z.y<W?1.:0.);ok=1.;vec3 h=p+d*te;if(ts<tb){vec3 m=-normalize(vec3(h.x,0,h.z));vec3 e=refract(d,m,1.33);if(dot(e,e)<.5){ok=0.;e=vec3(0,-1,0);}h+=e*(h.y/max(-e.y,.05));}
gl_Position=vec4((h.x+1.7)/5.4*2.-1.,(h.z+1.7)/5.4*2.-1.,0.,1.);}`,
      `precision highp float;in vec2 q;in vec3 k;in float ok;uniform sampler2D ink,dye;uniform float px;const vec3 L=normalize(vec3(-.56,.45,-.70));out vec4 o;void main(){if(ok<.999)discard;vec2 a=dFdx(q),b=dFdy(q);float j=abs(a.x*b.y-a.y*b.x)/(px*px*L.y);vec3 tau=(textureLod(ink,k.xy,2.).rgb+texture(dye,k.xy).rgb)*k.z;o=vec4(min(j,9.)*.92*exp(-max(tau,0.)*.80),1.);}`],
    // ---- the picture
    view: [FULL, `precision highp float;in vec2 uv;out vec4 o;${GEO}
uniform vec3 eye;uniform mat3 cam;uniform vec2 fov;uniform sampler2D ink,dye,caus,noi;uniform vec3 penA,penB;uniform vec4 air;uniform float px,fade;
vec3 wall(vec3 d){float x=d.x/max(.2,-d.z),y=d.y/max(.2,-d.z);vec3 c=mix(vec3(.205,.285,.315),vec3(.40,.475,.475),smoothstep(-.35,.55,y+.35*x));c*=1.-.30*smoothstep(.1,1.1,x);vec2 w=vec2(x+.30+y*.35,y-.02);float a=smoothstep(.26,.20,abs(w.x))*smoothstep(-.20,-.12,w.y)*smoothstep(.42,.30,w.y)*(1.-.45*smoothstep(.030,.010,abs(w.x)))*(1.-.45*smoothstep(.030,.010,abs(w.y-.13)));return c+vec3(.95,.66,.36)*a*.80;}
float seg(vec2 p,vec2 a,vec2 b,out float h){vec2 e=b-a;h=clamp(dot(p-a,e)/max(dot(e,e),1e-6),0.,1.);return length(p-a-e*h);}
vec3 desk(vec3 p){float far=smoothstep(1.2,5.,length(p.xz-vec2(0.,1.)));vec2 g=p.xz;
  float a=texture(noi,g*vec2(.10,1.1)).x,b=texture(noi,g*vec2(.35,4.3)+.4).x,w=texture(noi,g*vec2(.03,.21)+.7).x;vec3 wood=mix(vec3(.080,.034,.016),vec3(.40,.195,.090),clamp(w*1.15+.5*(a-.5)+.30*(b-.5)*(1.-far),0.,1.));
  vec2 s=mat2(.9976,.0699,-.0699,.9976)*(g-vec2(.10,.15)),e=abs(s)-vec2(2.35,5.25);float q=max(e.x,e.y),soft=.004+far*.05,pap=smoothstep(soft,-soft,q);float sh=smoothstep(.0,.10,max(abs(s.x-.03)-2.35,abs(s.y-.035)-5.25));wood*=mix(.62,1.,sh);
  float f=texture(noi,s*1.7).x-.5+.6*(texture(noi,s*5.3).y-.5);vec3 paper=vec3(.90,.875,.82)*(1.+.045*f*(1.-far));vec3 alb=mix(wood,paper,pap);
  float r=length(g),ao=1.-.42*exp(-max(r-R,0.)*7.)*step(R,r);
  // is the glass between here and the sun?
  float A=dot(L.xz,L.xz),B=dot(g,L.xz),C=dot(g,g)-R*R,D=B*B-A*C,sun=1.;if(D>0.){float sq=sqrt(D)/A,t0=max(-B/A-sq,0.),t1=-B/A+sq;if(t1>0.){float y0=t0*L.y,y1=t1*L.y,m=smoothstep(0.,.05,sq),k=smoothstep(W-.012,W+.012,y0)*mix(.80,1.,smoothstep(H-.01,H+.015,y0));k*=mix(.86,1.,smoothstep(H-.01,H+.015,y1));k*=1.-.35*smoothstep(.03,.0,abs(y0-H));sun=mix(1.,k,m);sun*=1.-.45*m*(1.-smoothstep(.05,.22,sq))*step(y0,H);}}
  vec2 c=(g+1.7)/5.4;vec3 ca=vec3(0);if(c.x>0.&&c.y>0.&&c.x<1.&&c.y<1.){ca=texture(caus,c).rgb*.4+.15*(texture(caus,c+vec2(.0022,0)).rgb+texture(caus,c-vec2(.0022,0)).rgb+texture(caus,c+vec2(0,.0022)).rgb+texture(caus,c-vec2(0,.0022)).rgb);}
  ca*=smoothstep(.004,.035,abs(r-R));
  float hh,ds=seg(g,penA.xz-L.xz/L.y*penA.y,penB.xz-L.xz/L.y*penB.y,hh),ph=mix(penA.y,penB.y,hh);sun*=mix(1.,smoothstep(.0,.05+.10*ph,ds-mix(.012,.075,smoothstep(0.,.25,hh))),step(-5.,penA.y)*exp(-ph*.35));
  vec2 af=g-(air.xz-L.xz/L.y*air.y);sun*=1.-air.w*exp(-dot(af,af)/(.05+.10*max(air.y,0.)));
  float leaf=texture(noi,g*vec2(.062,.075)+vec2(.33+.004*sin(t*.5),.12+.003*sin(t*.37))).y,gob=mix(.40,1.,smoothstep(.37,.50,leaf+.42*smoothstep(3.3,1.4,length(g-vec2(.5,.7)))));
  return alb*(vec3(.205,.255,.335)*ao+vec3(1.24,1.02,.74)*gob*(sun+ca*1.25));}
vec3 look(vec3 p,vec3 d){vec3 w=wall(d);if(d.y>-.004)return w;float s=p.y/-d.y;vec3 q=p+d*s;if(q.z<-9.)return w;return mix(desk(q),w,smoothstep(-4.2,-8.5,q.z));}
vec3 lamp(vec3 r){vec3 c=wall(vec3(r.xy,-abs(r.z)-.3))*.8;float f=atan(r.x,r.z),v=r.y/length(r.xz);float w=smoothstep(.17,.13,abs(f+1.05))*smoothstep(.62,.55,abs(v-.35))*(1.-.8*smoothstep(.022,.012,abs(f+1.05)))*(1.-.8*smoothstep(.03,.015,abs(v-.35)));float u=smoothstep(.05,.03,abs(f-1.25))*smoothstep(.8,.6,abs(v-.2));return c+vec3(3.4,3.3,3.1)*w+vec3(1.1)*u;}
float fr(float c){return .02+.98*pow(1.-clamp(c,0.,1.),5.);}
vec3 water(vec3 p,vec3 d){float A=dot(d.xz,d.xz),B=dot(p.xz,d.xz),C=dot(p.xz,p.xz)-R*R,ts=(-B+sqrt(max(B*B-A*C,0.)))/A,tb=d.y<0.?p.y/-d.y:1e3,te=min(ts,tb),tz=-p.z/d.z;vec3 tau=vec3(0);float hi=0.;
  if(tz>0.&&tz<te){vec2 z=(p+d*tz).xy;if(z.y<W){vec2 u=inkuv(z);vec4 k=texture(ink,u);tau=max(k.rgb,0.)+max(texture(dye,u).rgb,0.);hi=k.a*smoothstep(W,W-.02,z.y);}}
  vec3 q=p+d*te,c;if(tb<ts)c=desk(vec3(q.x,0.,q.z)*min(1.,(R-.035)/length(q.xz)))*mix(1.,.72,smoothstep(R-.10,R,length(q.xz)));else{vec3 n=normalize(vec3(q.x,0,q.z)),e=refract(d,-n,1.33);if(dot(e,e)<.5){e=reflect(d,-n);c=desk(vec3((q+e*(q.y/max(-e.y,.08))).x,0.,(q+e*(q.y/max(-e.y,.08))).z))*.8;}else c=look(q,e);c*=mix(.80,1.,smoothstep(.0,.05,abs(q.y-.02)));}
  c=c*vec3(.955,.985,.985)*exp(-vec3(.035,.012,.010)*te);vec3 k=exp(-tau);c*=k;return c+vec3(1.,.97,.9)*hi+(1.-k)*vec3(.020,.018,.030);}
vec3 wallof(vec3 p,vec3 n,vec3 d,vec3 c){float k=abs(dot(n,d));c*=mix(vec3(.62,.70,.70),vec3(.975),smoothstep(0.,.42,k));return mix(c,lamp(reflect(d,n)),fr(k)*.8+.012);}
void main(){vec2 s=(uv*2.-1.)*fov;vec3 d=normalize(cam*vec3(s,-1.)),p=eye,col;
  float A=dot(d.xz,d.xz),B=dot(p.xz,d.xz),C=dot(p.xz,p.xz)-R*R,D=B*B-A*C;bool hit=false;
  if(D>0.){float q=sqrt(D),t0=(-B-q)/A,t1=(-B+q)/A;vec3 a=p+d*t0,b=p+d*t1;vec3 na=normalize(vec3(a.x,0,a.z)),nb=normalize(vec3(b.x,0,b.z));
    if(a.y>0.&&b.y<H||a.y<H&&a.y>0.){hit=true;float e=px*t0;
      if(a.y<W&&a.y>=0.){col=water(a,refract(d,na,1./1.33));float m=smoothstep(.030,.0,abs(a.y-W+.012));col*=1.-.38*m;col+=.55*smoothstep(.007,.0,abs(a.y-W+.028))*(.3+.7*smoothstep(-.2,.9,dot(na,normalize(vec3(-.6,0,.7)))));col*=1.-.30*smoothstep(.05,.0,abs(a.y-.015));col=wallof(a,na,d,col);}
      else{vec3 i=p+d*((W-p.y)/d.y);if(d.y<0.&&dot(i.xz,i.xz)<R*R){vec3 n=waves(i.xz);col=water(i,refract(d,n,1./1.33));vec3 r=reflect(d,n);float g=fr(dot(-d,n));col=mix(col,wall(vec3(r.xy,-abs(r.z)))*1.05,g);col+=vec3(3.,2.8,2.4)*pow(max(dot(r,normalize(vec3(-.30,.42,-.85))),0.),900.);float m=length(i.xz);col*=1.-.30*smoothstep(R-.035,R-.004,m);col+=.30*smoothstep(.012,.0,abs(m-R+.040));}
        else{col=look(b,d);col=wallof(b,-nb,d,col);}
        if(a.y<H)col=wallof(a,na,d,col);}
      // the rim
      vec3 h=p+d*((H-p.y)/d.y);float m=length(h.xz);float w=smoothstep(R-.052-e,R-.052+e,m)*smoothstep(R+e,R-e,m);if(w>0.){float f=atan(h.z,h.x),x=(m-R+.026)/.026;vec3 gl=mix(col*.80,vec3(.78,.86,.87),.30)+vec3(1.3)*pow(max(0.,cos(f-2.25)),40.)*exp(-pow((x-.2)*3.,2.))+vec3(.55)*exp(-pow((x+.35)*4.,2.))*(.35+.65*pow(abs(cos(f*.5+.6)),6.));gl*=1.-.40*smoothstep(.55,1.,abs(x));col=mix(col,gl,w);}
    }}
  if(!hit)col=look(p,d);
  vec2 v=uv-.5;col*=1.-.42*dot(v,v);col=1.-exp(-col*1.42);col=pow(col,vec3(1.08));col=mix(col,col*col*(3.-2.*col),.22);col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.16);col=pow(clamp(col,0.,1.),vec3(1./2.2));col+=(texture(noi,gl_FragCoord.xy/256.+fract(t*7.)).w-.5)*.010;o=vec4(col*fade,1.);}`]
  };

  window.Water = function (canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.FILM }); if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null; gl.getExtension('OES_texture_float_linear');
    const pr = {}, big = window.FILM ? 1.7 : 1, IW = Math.round(1216 * big), IH = Math.round(560 * big), DW = Math.round(576 * big), DH = Math.round(266 * big), VW = 208, VH = 96, CS = window.FILM ? 1024 : 512;
    for (const k in SRC) pr[k] = null; const names = Object.keys(SRC);
    const tex = (w, h, f, i, ty, data = null, lin = true, rep = false, mip = false) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, i, ty, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : lin ? gl.LINEAR : gl.NEAREST); const e = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, e); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, e); return x; };
    const rt = (w, h, mip) => { const x = tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, true, false, mip); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return { x, f, w, h }; };
    const ink = rt(IW, IH, true), caus = rt(CS, CS); let dye = [rt(DW, DH), rt(DW, DH)], vel = [rt(VW, VH), rt(VW, VH)], prs = [rt(VW, VH), rt(VW, VH)]; const dv = rt(VW, VH);
    // noise: two clouds, one with long fibres, one of single grains
    let more; const noi = (() => { const n = 256, d = new Uint8Array(n * n * 4); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, lat = (a, b) => { const q = Float32Array.from({ length: a * b }, rnd); return (x, y) => { x = x * a; y = y * b; const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (p, r) => q[((r % b) + b) % b * a + ((p % a) + a) % a]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; }; }, sum = L => { const f = L.map(([a, b, w]) => [lat(a, b), w]), t = L.reduce((x, y) => x + y[2], 0); return (x, y) => { let r = 0; for (const [g, w] of f) r += g(x, y) * w; return r / t; }; };
      const A = sum([[4, 4, 1], [9, 9, .55], [19, 19, .3], [41, 41, .17], [83, 83, .1]]), B = sum([[5, 5, 1], [11, 11, .5], [23, 23, .28], [128, 128, .22]]), C = sum([[29, 3, 1], [61, 4, .8], [128, 6, .55]]); const row = j => { for (let i = 0; i < n; i++) { const x = i / n, y = j / n, k = (j * n + i) * 4, c = (v, m) => Math.max(0, Math.min(255, ((v - .5) * m + .5) * 255)); d[k] = c(A(x, y), 1.7); d[k + 1] = c(B(x, y), 1.7); d[k + 2] = c(C(x, y), 1.6); d[k + 3] = rnd() * 255; } };
      const x = tex(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, d, true, true, true); let j = 0; more = () => { const t = performance.now(); while (j < n && performance.now() - t < 9) { row(j); j++; } if (j < n) return true; gl.bindTexture(gl.TEXTURE_2D, x); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); return false; }; return x; })();
    const data = new Float32Array(3 * ROWS * N * 4), dtx = tex(N, 3 * ROWS, gl.RGBA32F, gl.RGBA, gl.FLOAT, null, false);
    // nets
    const mesh = (n, v, ix) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: ix.length }; };
    const grid = (nu, nv, f, v = [], ix = []) => { const b = v.length / f(0, 0).length; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) v.push(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = b + j * (nu + 1) + i; ix.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } return [v, ix]; };
    const fv = [], fi = []; for (const f of FINS) grid((f.b - f.a) * (f.b - f.a < 2 ? 3 : 4), 34, (u, v) => [f.a + u * (f.b - f.a), v, f.a, f.b], fv, fi);
    const M = { fin: mesh(4, fv, fi), body: mesh(2, ...grid(56, 28, (u, v) => [u, v])), sun: mesh(2, ...grid(window.FILM ? 320 : 240, window.FILM ? 140 : 56, (u, v) => [u, v])), none: gl.createVertexArray() };
    const G = { gl, ready: false, noi, rings: [], splats: [], blobs: [], sink: [0, 0, 0], names };
    // all programs are handed over at once and built beside the page; nobody asks for them before they are ready
    const ext = gl.getExtension('KHR_parallel_shader_compile'); G.more = () => more(); G.begin = (src) => { const p = gl.createProgram(); for (const [ty, s] of [[gl.VERTEX_SHADER, src[0]], [gl.FRAGMENT_SHADER, src[1]]]) { const x = gl.createShader(ty); gl.shaderSource(x, '#version 300 es\n' + s); gl.compileShader(x); gl.attachShader(p, x); } gl.linkProgram(p); return p; };
    G.built = p => !ext || gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR); G.finish = p => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join(' ')); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } return { p, u }; };
    G.programs = [SRC, pr];
    let P; const use = k => { P = pr[k]; gl.useProgram(P.p); return P.u; }, bind = (u, i, x) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); if (P.u[u]) gl.uniform1i(P.u[u], i); }, to = r => { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : canvas.width, r ? r.h : canvas.height); }, full = () => { gl.bindVertexArray(M.none); gl.drawArrays(gl.TRIANGLES, 0, 3); }, quad = () => { gl.bindVertexArray(M.none); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }, draw = m => { gl.bindVertexArray(m.a); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); };
    const SP = new Float32Array(72), SR = new Float32Array(18), RG = new Float32Array(20);
    const upload = fish => { fish.forEach((f, i) => data.set(f.D, i * ROWS * N * 4)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dtx); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 3 * ROWS, gl.RGBA, gl.FLOAT, data); };
    // one step of the current: called sixty times a second at most
    G.step = (dt, t, fish) => {
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); const swap = a => { const x = a[0]; a[0] = a[1]; a[1] = x; }, S = G.sink, sk = u => gl.uniform3f(u.sink, (S[0] + 1.3) / 2.6, S[1] / 1.2, S[2]); let u;
      u = use('adv'); to(vel[1]); bind('v', 0, vel[0].x); bind('s', 1, vel[0].x); gl.uniform1f(u.dt, dt); gl.uniform1f(u.keep, 1); gl.uniform3f(u.sink, 0, 0, 0); full(); swap(vel);
      const s = G.splats.splice(0).slice(0, 18); s.forEach((q, i) => { SP.set(q.slice(0, 4), i * 4); SR[i] = q[4]; }); u = use('force'); to(vel[1]); bind('v', 0, vel[0].x); bind('noi', 1, noi); gl.uniform4fv(u.sp, SP); gl.uniform1fv(u.rad, SR); gl.uniform1i(u.ns, s.length); gl.uniform1f(u.t, t); gl.uniform1f(u.dt, dt); full(); swap(vel);
      u = use('div'); to(dv); bind('v', 0, vel[0].x); gl.uniform2f(u.px, 1 / VW, 1 / VH); sk(u); full(); u = use('jac'); bind('d', 1, dv.x); gl.uniform2f(u.px, 1 / VW, 1 / VH); for (let i = 0; i < 16; i++) { to(prs[1]); bind('p', 0, prs[0].x); full(); swap(prs); }
      u = use('grad'); to(vel[1]); bind('v', 0, vel[0].x); bind('p', 1, prs[0].x); gl.uniform2f(u.px, 1 / VW, 1 / VH); full(); swap(vel);
      u = use('adv'); to(dye[1]); bind('v', 0, vel[0].x); bind('s', 1, dye[0].x); gl.uniform1f(u.dt, dt); gl.uniform1f(u.keep, Math.exp(-dt * (G.clear || .95))); sk(u); full(); swap(dye);
      upload(fish); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); to(dye[0]); u = use('fin'); bind('D', 0, dtx); bind('noi', 1, noi); gl.uniform1f(u.ft, t); fish.forEach((f, i) => { if (f.g < .02) return; gl.uniform1i(u.base, i * ROWS); gl.uniform3fv(u.tau, f.tau); gl.uniform1f(u.amt, 1); gl.uniform1f(u.dye, dt * (.55 + Math.min(1.6, f.sp * 1.3)) * (f.shed || 1)); draw(M.fin); });
      for (const b of G.blobs.splice(0)) { u = use('blob'); gl.uniform4f(u.b, b[0], b[1], b[2], b[3]); gl.uniform3fv(u.tau, b[4]); quad(); } gl.disable(gl.BLEND);
    };
    G.calm = () => { for (const r of [...dye, ...vel, ...prs]) { to(r); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } };
    G.draw = (t, c, fish, o) => {
      let u; upload(fish); gl.disable(gl.DEPTH_TEST); to(ink); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      fish.forEach((f, i) => { if (f.g < .02) return; u = use('fin'); bind('D', 0, dtx); bind('noi', 1, noi); gl.uniform1f(u.ft, t); gl.uniform1i(u.base, i * ROWS); gl.uniform3fv(u.tau, f.tau); gl.uniform1f(u.amt, f.amt ?? 1); gl.uniform1f(u.dye, 0); draw(M.fin); u = use('body'); bind('D', 0, dtx); bind('noi', 1, noi); gl.uniform1i(u.base, i * ROWS); gl.uniform1f(u.g, f.g); gl.uniform3fv(u.tau, f.tau); draw(M.body); });
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); fish.forEach(f => { if (f.g < .3 || f.noeye) return; const e = f.eye(); if (e[3] < .12) return; u = use('eye'); gl.uniform4f(u.e, ...e); gl.uniform1f(u.g, f.g); gl.uniform1f(u.look, Math.cos(f.yaw)); quad(); });
      gl.bindTexture(gl.TEXTURE_2D, ink.x); gl.generateMipmap(gl.TEXTURE_2D);
      RG.fill(0); G.rings = G.rings.filter(r => t - r[2] < 4.5).slice(-5); G.rings.forEach((r, i) => RG.set([r[0], r[1], t - r[2], r[3]], i * 4)); const geo = () => { gl.uniform4fv(P.u.ring, RG); gl.uniform1f(P.u.t, t); };
      to(caus); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE); u = use('caus'); geo(); bind('ink', 0, ink.x); bind('dye', 1, dye[0].x); gl.uniform1f(u.px, 5.4 / CS); for (const m of [0, 1]) { gl.uniform1i(u.mode, m); draw(M.sun); } gl.disable(gl.BLEND);
      to(null); u = use('view'); geo(); gl.uniform3fv(u.eye, c.eye); gl.uniformMatrix3fv(u.cam, false, c.M); gl.uniform2f(u.fov, c.tx, c.ty); gl.uniform1f(u.px, c.ty * 2 / canvas.height); gl.uniform1f(u.fade, o.fade ?? 1); gl.uniform3fv(u.penA, o.penA); gl.uniform3fv(u.penB, o.penB); gl.uniform4fv(u.air, o.air); bind('ink', 0, ink.x); bind('dye', 1, dye[0].x); bind('caus', 2, caus.x); bind('noi', 3, noi); full();
    };
    return G;
  };
})();
