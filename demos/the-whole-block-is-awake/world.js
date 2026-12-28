/* world.js - the courtyard. Everything solid was modelled and ray-traced beforehand; here its separate lights (lamp of a flat, sky, glow of the court) are switched and added up again,
   and pictures that know their own depth are looked into, so sills stand out and every window is a room one can look around in. */
(() => {
  'use strict';
  const CW = 3.6, CH = 3.0, GH = 3.8, LW0 = 18;
  const HEAD = `precision highp float;precision highp sampler2DArray;
uniform vec3 eye,Fw,Rt,Up;uniform vec4 lens;uniform float pix,X,LW,TOP,time,gain,open,hi,avg,gust;uniform vec3 grid;uniform vec4 focus;
uniform sampler2D LAMP,CELL,MEAN;
const float CW=3.6,CH=3.0,GH=3.8;const vec3 WARM=vec3(1.,.70,.42);
vec3 dec(vec3 c){return pow(c,vec3(2.2));}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float lampBlur(float s,float y,float lod){return textureLod(LAMP,vec2((s+X+grid.z*CW)/((grid.x+2.*grid.z)*CW),clamp((y-GH)/(grid.y*CH),0.,1.)),lod).r;}
vec3 sky(vec3 d){float h=max(d.y,0.);vec3 c=mix(vec3(.105,.120,.190),vec3(.030,.058,.125),smoothstep(0.,.20,h));c=mix(c,vec3(.010,.022,.058),smoothstep(.14,.75,h));c+=vec3(.16,.085,.055)*exp(-h*13.);return c;}`;
  const VS = `layout(location=0) in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,0,1);}`;
  const WORLD = (Q) => HEAD + `
uniform sampler2DArray FS,FF,RL,RA,RB;uniform sampler2D RAIL,SASH,ROOF0,ROOF1,HL,HA,HB;uniform vec4 moon;in vec2 q;out vec4 o;
const float RW=3.4,RH=2.8,RD=3.7,CAM=2.2,NR=2.0,FR=6.1;
ivec2 cellOf(float s,float y){return ivec2(floor((s+X)/CW)+grid.z,floor((y-GH)/CH));}
vec4 cellAt(ivec2 c){return texelFetch(CELL,clamp(c,ivec2(0),ivec2(int(grid.x+2.*grid.z)-1,int(grid.y)-1)),0);}
vec2 rp(vec3 p){float k=CAM/(p.z+CAM);return vec2(.5+p.x*k/RW,.5+(p.y-RH*.5)*k/RH);}
float dn(float y){return (1./(y+CAM)-1./FR)/(1./NR-1./FR);}
vec3 room(int id,float fl,vec3 P,vec3 V,float fp,float lamp,float amb,bool foc){ // look into a flat: P on the glass, V into the room
  P.x*=fl;V.x*=fl;{vec2 q0=vec2(P.x,P.y-RH*.5),v0=V.xy/max(V.z,.02);float D=fp/pix*V.z;vec2 sl=v0-q0/max(D,.05);float K=.50/(1.+1.2*length(sl));V=vec3(mix(q0/CAM,v0,mix(K,1./(1.+2.*length(sl)),smoothstep(3.6,2.3,D))),1.);} /* seen gently from the side it was painted from */ vec3 iv=1./(V+1e-5);float te=min(min(max((RW*.5-P.x)*iv.x,(-RW*.5-P.x)*iv.x),max((RH-P.y)*iv.y,-P.y*iv.y)),RD*iv.z);vec3 E=P+V*te;vec2 u;float lay=float(id),bare=0.;
  #define DZ(w) (foc&&hi>.5?textureLod(HA,vec2((w).x,1.-(w).y),0.).a:textureLod(RA,vec3(w,lay),0.).a)
  if(fp<${Q ? '.030' : '.022'}){float ye=E.z,a=0.,b=1.,lo=0.,dA=0.,dB=0.;const int N=${Q ? 22 : 13};float i0=1./CAM,i1=1./(ye+CAM);bool hit=false;dA=-1.;
    for(int i=1;i<=N;i++){a=float(i)/float(N);float y=1./mix(i0,i1,a)-CAM;vec3 r=P+V*(y*iv.z);vec2 w=rp(r);float z=DZ(w);dB=z-dn(y);if(dB>0.){hit=true;b=a;break;}lo=a;dA=dB;}
    if(hit)for(int i=0;i<4;i++){float m=(lo+b)*.5;float z=DZ(rp(P+V*((1./mix(i0,i1,m)-CAM)*iv.z))),e=z-dn(1./mix(i0,i1,m)-CAM);if(e>0.){b=m;dB=e;}else{lo=m;dA=e;}}
    float k=hit?mix(lo,b,clamp(dA/(dA-dB+1e-6),0.,1.)):1.;u=rp(P+V*((1./mix(i0,i1,k)-CAM)*iv.z));vec2 pa=rp(E)-rp(P),pd=pa/max(length(pa),1e-5)*min(length(pa)*.25,(foc&&hi>.5?.0058:.0075));float q1=.008+2.6*length(pd);bare=hit?smoothstep(q1,q1*2.,DZ(u+pd)-dn(1./mix(i0,i1,k)-CAM))*smoothstep(.005,.016,length(pa)):0.;}
  else u=rp(E);
  float lod=log2(max(fp*384./RW*1.1,1e-3))-.35;u=clamp(u,.004,.996);
  vec3 L=dec(textureLod(RL,vec3(u,lay),lod).rgb)*3.2,A=dec(textureLod(RA,vec3(u,lay),lod-1.).rgb);
  if(foc&&hi>0.){vec3 l=dec(textureLod(HL,vec2(u.x,1.-u.y),0.).rgb)*3.2,aa=dec(textureLod(HA,vec2(u.x,1.-u.y),0.).rgb);float m=hi*smoothstep(.0085,.0045,fp);L=mix(L,l,m);A=mix(A,aa,m);}
  if(bare>0.){vec2 e=clamp(rp(E),.004,.996);vec3 l=dec(textureLod(RB,vec3(e,lay),0.).rgb)*3.2,l2=dec(textureLod(RL,vec3(e,lay),0.).rgb)*3.2;if(foc&&hi>0.){l=mix(l,dec(textureLod(HB,vec2(e.x,1.-e.y),0.).rgb)*3.2,hi);l2=mix(l2,dec(textureLod(HL,vec2(e.x,1.-e.y),0.).rgb)*3.2,hi);}float see=smoothstep(.05,.02,DZ(e)-dn(E.z));vec3 a2=dec(textureLod(RA,vec3(e,lay),0.).rgb);if(foc&&hi>0.)a2=mix(a2,dec(textureLod(HA,vec2(e.x,1.-e.y),0.).rgb),hi);A=mix(A,mix(l*vec3(.010,.013,.022),a2,see),bare);L=mix(L,mix(l,l2,see),bare);} /* behind a figure: the wall as painted, or where the figure hid it, from the empty room */
  vec3 mc=texelFetch(MEAN,ivec2(id,0),0).rgb*2.;float far=smoothstep(.006,.03,fp);L*=mix(1.,clamp(.34/dot(mc,vec3(.3,.55,.15)),.8,2.2),far);A*=mix(1.,.30,far);{float g=dot(L,vec3(.3,.55,.15));L=mix(L,g*vec3(1.55,.95,.40),far*.72);}vec3 warm=mix(mix(vec3(1.05,.55,.26),vec3(1.05,.74,.44),far),vec3(1.),smoothstep(0.,.9,lamp));return L*lamp*warm*gain+A*amb*(1.+1.5*open);}
vec3 stars(vec3 d){vec2 g=vec2(atan(d.x,-d.z),d.y)*190.;vec2 i=floor(g);float h=h1(i);vec2 f=fract(g)-.5-(vec2(h1(i+3.),h1(i+7.))-.5)*.6;return vec3(.8,.9,1.)*smoothstep(.11,.0,length(f))*step(.955,h)*(h-.95)*20.*(.75+.25*sin(time*1.3+h*400.));}
vec3 heaven(vec3 d){vec3 c=sky(d);vec2 cl=vec2(d.x*2.2+time*.0012,d.y*5.5)/(.35+d.y);float f=fbm(cl*1.7+3.),f2=fbm(cl*4.+f*2.);float m=smoothstep(.42,.78,f*.75+f2*.35);
  vec3 M=normalize(moon.xyz);float a=acos(clamp(dot(d,M),-1.,1.)),r=moon.w;c+=stars(d)*(1.-m)*smoothstep(.05,.3,d.y);c=mix(c,vec3(.045,.062,.115)+vec3(.30,.37,.48)*exp(-a*7.),m*.55);
  vec2 mp=vec2(dot(d,normalize(cross(vec3(0,1,0),M))),d.y-M.y)/r;float disc=smoothstep(1.03,.97,length(mp));float mar=smoothstep(.35,.7,fbm(mp*1.7+7.))*.34+fbm(mp*5.)*.16;c=mix(c,vec3(1.02,.98,.86)*(1.75-mar*1.7)*sqrt(max(.12,1.-dot(mp,mp)*.75)),disc*(1.-m*.35));c+=vec3(.30,.36,.46)*(exp(-a*22.)*.55+exp(-a*5.)*.13);return c;}
vec4 roof(float s,float y,vec3 V,float fp){float u=(s+X)/14.4+40.,k=floor(u);bool one=mod(k,2.)<.5;vec2 w=vec2(u-k,(y-TOP+.6)/9.);if(w.y>.995||w.y<0.)return vec4(0);vec2 dx=vec2(fp/14.4,0.),dy=vec2(0.,fp/9.);vec4 t=one?textureGrad(ROOF0,w,dx,dy):textureGrad(ROOF1,w,dx,dy);vec3 c=dec(t.rgb)*1.2;return vec4(c*1.15+c*WARM*lampBlur(s,TOP-6.,3.5)*.9,t.a);}
vec3 facade(float s0,float y0,vec3 V,float t){
  float fp=t*pix,gz=V.z,sx=V.x/gz,sy=V.y/gz,fh=fp/max(gz,.18);sx/=1.+.5*abs(sx);sy/=1.+1.1*abs(sy);bool gr=y0<GH;float s=s0,y=y0,w=0.;vec4 C;ivec2 c;vec2 uv;float lay=0.;
  bool rel=fp<${Q ? '.075' : '.055'};float hh=gr?GH:CH;vec2 dx=vec2(fh/CW,0.),dy=vec2(0.,fp/hh);
  #define AT(ss,yy) c=cellOf(ss,yy);C=cellAt(c);uv=vec2(fract((ss+X)/CW),gr?clamp(yy/GH,.0,.999):fract((yy-GH)/CH));lay=gr?4.+floor(h1(vec2(float(c.x),7.))*3.999):floor(C.g*255./60.+.5);if(!gr&&c.x==int(focus.x)&&c.y==int(focus.y)&&lay==1.&&h1(gl_FragCoord.xy)<open)lay=3.;
  if(rel){const int N=${Q ? 18 : 10};float a=-.45,st=.72/float(N),pa=a,pz=0.;bool hit=false;AT(s0+sx*a,y0+sy*a)float z=textureGrad(FS,vec3(uv,lay),dx,dy).a*.8-.5;
    for(int i=0;i<N;i++){pa=a;pz=z;a+=st;AT(s0+sx*a,y0+sy*a)z=textureGrad(FS,vec3(uv,lay),dx,dy).a*.8-.5;if(a>=z){hit=true;break;}}if(hit&&fp<.02)for(int i=0;i<4;i++){float m=(pa+a)*.5;AT(s0+sx*m,y0+sy*m)float zm=textureGrad(FS,vec3(uv,lay),dx,dy).a*.8-.5;if(m>=zm){a=m;z=zm;}else{pa=m;pz=zm;}}
    w=hit?mix(pa,a,clamp((pz-pa)/((pz-pa)-(z-a)+1e-5),0.,1.)):.26;s=s0+sx*w;y=y0+sy*w;}
  AT(s,y)vec4 S=textureGrad(FS,vec3(uv,lay),dx,dy),F=textureGrad(FF,vec3(uv,lay),dx,dy);float sc=gr?2.:1.2;
  float l=gr?0.:texelFetch(LAMP,clamp(c,ivec2(0),ivec2(textureSize(LAMP,0))-1),0).r,nb=lampBlur(s,y,1.6),wide=lampBlur(s,y,4.);
  vec3 col=dec(S.rgb)*sc*mix(1.15,gr?.95:.70,smoothstep(.01,.05,fp))+dec(F.rgb)*.6*(nb*.42+wide*.75+avg*.35)+WARM*pow(F.a,2.2)*1.2*l*1.1;
  if(!gr){float g=smoothstep(.88,.93,S.a);if(g>0.){
      float si=s0+sx*.26,yi=y0+sy*.26;ivec2 c2=cellOf(si,yi);if(c2!=c){si=s;yi=y;}vec3 P=vec3(fract((si+X)/CW)*CW-CW*.5,yi-GH-float(c.y)*CH,0.);P.x=clamp(P.x,-1.65,1.65);bool foc=c.x==int(focus.x)&&c.y==int(focus.y);
      float am=1.+.22*(vn(vec2(time*3.1+float(c.x)*7.,float(c.y)*3.))-.5);vec3 r=room(int(C.r*255.+.5),C.b>.5?1.:-1.,P,V,fp,l,am,foc);
      float f=.03+.9*pow(1.-gz,5.);vec3 rd=vec3(V.x,V.y+.18,-gz);r+=f*(sky(normalize(rd+vec3(0.,.25,0.)))*1.6+WARM*wide*.30)*(1.-(foc?open:0.));
      float ss=s0+sx*.13,yy=y0+sy*.13;vec2 b=vec2(fract((ss+X)/CW),(yy-GH-float(c.y)*CH)/CH-(foc?open*.86:0.));if(b.y>.075){vec4 B=textureGrad(SASH,b,dx,dy);float a=clamp(B.b,0.,1.)*step(.05,b.x)*step(b.x,.95);r=mix(r,vec3(.80,.92,1.2)*pow(B.r,2.2)*.6*1.3+WARM*pow(B.g,2.2)*.6*(wide*.8+avg*.3)+vec3(.20,.12,.06)*l*.22,a);}
col=mix(col,r,g);}ivec2 c3=cellOf(s0-sx*.36,y0-sy*.36);vec4 C3=cellAt(c3);float ky=floor(C3.g*255./60.+.5);if(ky<1.5){float wd=ky<.5?.30:.36;float xs=s0-sx*wd,ys=y0-sy*wd;c3=cellOf(xs,ys);float kz=floor(cellAt(c3).g*255./60.+.5);if(ys>GH&&ys<TOP&&kz==ky){float vis=c3.x==int(focus.x)&&c3.y==int(focus.y)&&ky>.5?1.-open:1.;vec2 b=vec2((fract((xs+X)/CW)*.98+.01+(ky<.5?1.:0.))*.5,fract((ys-GH)/CH));vec4 B=textureGrad(RAIL,b,dx*.5,dy);vec3 bc=dec(B.rgb)*1.2;col=col*(1.-B.a*vis)+(bc*1.15+min(bc,vec3(.4))*WARM*(nb*2.+wide*2.5+avg*2.))*vis;}}col*=mix(1.,.50,open);}
  return col;}
float rwin(vec2 u,vec2 f){vec2 a=smoothstep(vec2(.11,.083)-f,vec2(.11,.083)+f,u)*smoothstep(vec2(.89,.867)+f,vec2(.89,.867)-f,u);return a.x*a.y;}
vec3 mirror(vec3 p,vec3 d,float rough){ // what the water sees: the walls again, simpler and softer
  float t=1e9;float s=0.;if(d.z<0.){t=-p.z/d.z;s=p.x+d.x*t;}float tx=d.x>0.?(X-p.x)/d.x:(-X-p.x)/d.x;if(tx<t){t=tx;float z=p.z+d.z*t;s=d.x>0.?X+z:-X-z;}float y=(p.y+d.y*t)*2.7;vec3 k=sky(d); /* a tall mirror: the pond shows the whole horse, not only the lowest floors */if(y>TOP+4.)return k;if(y>TOP)return mix(vec3(.10,.13,.19),k,smoothstep(3.,4.,y-TOP));
  if(y<GH)return vec3(.09,.07,.06)+vec3(.5,.30,.13)*step(.55,h1(vec2(floor((s+X)/CW)+grid.z,7.)))*.6;float r=rough*t;ivec2 c=cellOf(s,y);vec4 C=cellAt(c);vec2 u=vec2(fract((s+X)/CW),fract((y-GH)/CH));float m=mix(rwin(u,vec2(r*.10,r*.16)+.03),.55,smoothstep(.8,3.,r));float l=mix(texelFetch(LAMP,clamp(c,ivec2(0),ivec2(textureSize(LAMP,0))-1),0).r,lampBlur(s,y,1.+log2(1.+r)),smoothstep(.2,1.4,r));
  vec3 mc=texelFetch(MEAN,ivec2(int(C.r*255.+.5),0),0).rgb*2.;return vec3(.030,.034,.052)+m*(mix(mc,vec3(.42,.28,.15),.4)*l*gain*1.15+vec3(.010,.016,.030));}
vec3 ground(vec3 p,vec3 d,float t){
  float fp=t*pix;vec2 g=p.xz;float n=fbm(g*.16),n2=fbm(g*1.1+4.),fine=vn(g*7.)*smoothstep(.25,.02,fp);vec2 rc=(g-vec2(0.,focus.w))/vec2(focus.z,focus.z*.42);float e=length(rc)+(n2-.5)*.03;
  // light of all the windows falling on the garden
  float E=0.;for(int i=0;i<3;i++){float D=i==0?g.y:i==1?g.x+X:X-g.x;if(D<.5)D=.5;float s=i==0?g.x:i==1?-X-g.y:X+g.y;float lo=clamp(log2(D/CW)+.4,0.,6.);E+=(lampBlur(s,GH+D*.55,lo)*1.1+lampBlur(s,GH+D*1.4,min(lo+1.,6.))*.9)*(i==0?1.:.62)/(1.+D*.030);}
  float walk=max(smoothstep(.115,.095,abs(length(rc*vec2(1.,.94))-1.17+(n-.5)*.02)),smoothstep(2.6,2.2,min(abs(abs(g.x)-X*.86)+(n2-.5),abs(g.y-3.4)+(n2-.5)*.6)));
  float blade=vn(g*vec2(11.,6.))*smoothstep(.16,.02,fp)+.5*smoothstep(.02,.16,fp),peb=h1(floor(g*9.))*smoothstep(.12,.03,fp)+.5*smoothstep(.03,.12,fp);
  vec3 grass=mix(vec3(.040,.085,.030),vec3(.120,.175,.055),clamp(n2*.75+(blade-.4)*.7,0.,1.))*(.85+.3*smoothstep(.45,.55,fract((g.x+g.y*.35)/9.))),alb=mix(grass,vec3(.46,.38,.29)*(.72+.5*peb),walk);
  float da=h1(floor(g*3.1)+5.);vec2 df=fract(g*3.1)-.5;alb=mix(alb,vec3(.85,.82,.70),step(.965,da)*smoothstep(.20,.12,length(df))*(1.-walk)*smoothstep(.12,.04,fp));
  float rim=smoothstep(.995,1.0,e)*smoothstep(1.05,1.043,e);alb=mix(alb,vec3(.50,.45,.38)*(.8+.4*h1(vec2(floor(atan(rc.y,rc.x)*22.),3.))),rim);
  vec3 c=alb*(vec3(.045,.072,.125)*1.5+WARM*E*.62);c*=1.-.45*smoothstep(.05,0.,abs(e-1.055));
  if(e<1.0){vec2 wv=(vec2(vn(g*.9+time*.32),vn(g*.9+9.-time*.28))-.5)*.034+(vec2(vn(g*vec2(2.4,5.5)+time*.8),vn(g*vec2(5.5,2.4)-time*.7))-.5)*.030;vec3 N=normalize(vec3(wv.x,1.,wv.y*1.6));vec3 rf=reflect(d,N);rf.y=abs(rf.y);float fr=.46+.54*pow(1.-max(dot(-d,N),0.),3.2);
    vec3 m=mirror(vec3(p.x,0.02,p.z),rf,.010);vec3 wa=mix(vec3(.007,.017,.026)+WARM*E*.018,m*vec3(1.30,.95,.56),clamp(fr*1.05,0.,.94));
    vec2 pc=floor(g*.62),pf=fract(g*.62)-.5;float ph=h1(pc+2.);pf-=(vec2(h1(pc+9.),h1(pc+4.))-.5)*.4;float pr=length(pf*vec2(1.,1.)),pad=step(.80,ph)*smoothstep(.72,.80,length(rc)+(n-.5)*.35)*smoothstep(.27,.25,pr)*(1.-smoothstep(.12,.0,abs(atan(pf.y,pf.x)-1.2+ph))*step(.02,pr));wa=mix(wa,vec3(.075,.135,.055)*(vec3(.06,.09,.15)*1.6+WARM*E*.8)*(1.+pr*2.),pad);
    c=mix(c,wa,smoothstep(1.,.992,e));}
  // the lanterns
  for(int i=0;i<6;i++){vec2 L=vec2((i%2==0?-1.:1.)*(i<2?X*.40:i<4?X*.70:X*.36),i<2?focus.w-focus.z*.42-5.:i<4?focus.w:focus.w+focus.z*.42+6.);float D=dot(g-L,g-L);c+=(e<1.?vec3(.02):alb)*WARM*3.4*3.6/pow(D+22.,1.5)*22.*.33;c*=1.-.5*exp(-D*2.2);}
  return c;}
void main(){
  vec3 d=normalize(Fw+Rt*(q.x*lens.x+lens.z)+Up*(q.y*lens.y+lens.w));vec3 c;float T=1e9;bool done=false;
  float tg=d.y<0.?-eye.y/d.y:1e9;
  float tw=d.x>0.?(X-eye.x)/d.x:d.x<0.?(-X-eye.x)/d.x:1e9;vec3 pw=eye+d*tw;bool bl=false;vec4 rf=vec4(0);vec4 over=vec4(0.);
  if(tw>0.&&tw<tg&&pw.z>0.&&pw.z<LW){float s=d.x>0.?X+pw.z:-X-pw.z;vec3 V=d.x>0.?vec3(d.z,d.y,d.x):vec3(-d.z,d.y,-d.x);if(pw.y<TOP){c=facade(s,pw.y,V,tw);T=tw;done=true;}else{over=roof(s,pw.y,V,tw*pix/max(V.z,.2));if(over.a>.98){c=over.rgb;T=tw;done=true;}}}
  if(!done&&d.z<0.){float tb=-eye.z/d.z;vec3 p=eye+d*tb;if(tb<tg&&abs(p.x)<X+.01){vec3 V=vec3(d.x,d.y,-d.z);if(p.y<TOP){c=facade(p.x,p.y,V,tb);T=tb;done=true;}else{rf=roof(p.x,p.y,V,tb*pix);c=heaven(d)*(1.-rf.a)+rf.rgb;T=rf.a>.5?tb:1e9;done=true;}}}
  if(!done&&tg<1e8){vec3 p=eye+d*tg;c=ground(p,d,tg);T=tg;done=true;}
  if(!done){c=heaven(d);}
  if(T<1e8){float f=1.-exp(-T*.00055);c=mix(c,vec3(.040,.062,.115)+WARM*avg*.14,f);}
  if(over.a>0.&&over.a<=.98)c=c*(1.-over.a)+over.rgb;
  o=vec4(min(c,vec3(24.)),1.);}`;
  // ---- cards: trees, lanterns, people in boats
  const CARD_V = HEAD + `layout(location=0) in vec2 p;layout(location=1) in vec4 a;layout(location=2) in vec4 b;layout(location=3) in vec4 c;out vec2 uv;out vec4 k;out float wh;uniform vec2 dimA;
void main(){vec3 P=a.xyz;vec3 r=normalize(vec3(Rt.x,0.,Rt.z));float m=c.z;vec3 w=P+r*(p.x*.5*a.w)+vec3(0.,(m<0.?-1.:1.)*(p.y*.5+.5)*c.x,0.);vec3 e=w-eye;float z=dot(e,Fw);gl_Position=vec4((dot(e,Rt)-lens.z*z)/lens.x,(dot(e,Up)-lens.w*z)/lens.y,0.,z);if(z<.2)gl_Position=vec4(9.,9.,9.,1.);
 vec2 q=vec2((p.x*c.y*.5+.5),.5-p.y*.5);uv=(b.xy+q*b.zw)/dimA;float D=length(P-eye);wh=smoothstep(7.,14.,D);
 float E=lampBlur(P.x,GH+max(P.z,3.)*.6,clamp(log2(max(P.z,4.)/CW)+.8,0.,6.))*1.2/(1.+P.z*.018)+avg*.8;k=vec4(E,abs(m),1.-exp(-D*.0007),c.w);}`;
  const CARD_F = HEAD + `uniform sampler2D CS,CF;in vec2 uv;in vec4 k;in float wh;out vec4 o;void main(){vec4 s=texture(CS,uv);vec3 f=dec(texture(CF,uv).rgb)*.6;vec3 g=dec(s.rgb)*4.;float L=max(g.r,max(g.g,g.b));vec3 c=g*mix(1.35,k.w,smoothstep(.5,1.5,L))+f*k.x*2.6;c=mix(c,(vec3(.055,.075,.125)+WARM*avg*.16)*s.a,k.z);o=vec4(c,s.a)*k.y*wh;}`;
  // ---- little lights: round points, large and soft when they are close to the eye
  const DOT_F = `precision highp float;in vec4 k;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);float soft=exp(-r*r*3.5)*(1.-r),disc=smoothstep(1.,.90,r)*(.72+.42*smoothstep(.55,.95,r));o=vec4(k.rgb*mix(max(soft,0.)*1.6,disc,smoothstep(.45,.8,k.a)),0.);}`;
  const FLY_V = HEAD + `out vec4 k;uniform float H,foc,lim,cnt;uniform vec3 box;float r1(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){float i=float(gl_VertexID);vec3 s=vec3(r1(i+.1),r1(i+7.3),r1(i+3.7));vec3 p=vec3((s.x*2.-1.)*(X-5.),.7+s.y*s.y*box.y,4.+s.z*box.z);p.x+=sin(time*.23+s.y*40.)*2.6+sin(time*.61+s.z*20.)*.8;p.y+=sin(time*.41+s.x*30.)*.8;p.z+=cos(time*.19+s.x*50.)*2.4;vec3 e=p-eye;float z=dot(e,Fw);
 gl_Position=vec4((dot(e,Rt)-lens.z*z)/lens.x,(dot(e,Up)-lens.w*z)/lens.y,0.,z);if(z<2.)gl_Position=vec4(9.,9.,9.,1.);float px=H/lens.y*.5,r=.085/z*px,coc=abs(1./z-1./foc)*.055*px,R=r+coc;gl_PointSize=clamp(R*2.+2.5,2.5,lim);float b=pow(max(0.,sin(time*(.45+s.x*.5)+s.z*60.)),2.);k=vec4(vec3(1.,.80,.26)*2.6*b*(r*r+.45)/(R*R+.45),coc/(R+.5));}`;
  // ---- the last look
  const DOWN = `precision highp float;uniform sampler2D T;uniform vec4 s;in vec2 q;out vec4 o;void main(){vec2 u=q*.5+.5;vec3 c=texture(T,u+s.xy*vec2(-1,-1)).rgb+texture(T,u+s.xy*vec2(1,-1)).rgb+texture(T,u+s.xy*vec2(-1,1)).rgb+texture(T,u+s.xy).rgb;c*=.25;if(s.z>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(s.z*.35,s.z*1.7,l);c=min(c,vec3(7.));}o=vec4(c,1);}`;
  const UP = `precision highp float;uniform sampler2D T;uniform vec4 s;in vec2 q;out vec4 o;void main(){vec2 u=q*.5+.5;vec3 c=texture(T,u).rgb*4.;for(int i=0;i<4;i++){vec2 e=vec2(i<2?-1:1,i%2==0?-1:1);c+=texture(T,u+s.xy*e).rgb*2.+texture(T,u+s.xy*vec2(i<2?e.x*1.4:0.,i<2?0.:e.x*1.4)*vec2(i%2==0?1.:-1.)).rgb;}o=vec4(c/16.*s.w,1);}`;
  const LAST = `precision highp float;uniform sampler2D T,B;uniform vec4 s;uniform vec4 z;in vec2 q;out vec4 o;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){vec2 u=q*.5+.5;float r2=dot(q*vec2(.92,.80),q*vec2(.92,.80));vec2 ca=q*r2*.0011*z.y;vec3 c=vec3(texture(T,u+ca).r,texture(T,u).g,texture(T,u-ca).b);float ed=smoothstep(.45,1.5,r2)*z.w;if(ed>.01){vec3 a=vec3(0.);for(int i=0;i<10;i++){float g=float(i)*2.4,m=sqrt(float(i)+.5)*.0042*ed;a+=texture(T,u+vec2(cos(g)*s.y/s.x*1.,sin(g))*m).rgb;}c=mix(c,a*.1,min(1.,ed*1.6));}
 vec3 b=texture(B,u).rgb;c=c+b*z.z;c*=s.z*(1.-.30*smoothstep(.35,1.9,r2));c=mix(vec3(dot(c,vec3(.25,.6,.15))),c,1.06);vec3 x=c*.92;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);x=pow(x,vec3(1./2.2));x=mix(x,x*x*(3.-2.*x),.16);x+=(h(gl_FragCoord.xy+fract(s.w)*97.)-.5)*.018;o=vec4(x,1);}`;

  window.World = function World(gl, opt) {
    const small = opt.small, P = window.Live.program, F16 = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'), an = gl.getExtension('EXT_texture_filter_anisotropic'), W = { grid: null }; gl.getExtension('OES_texture_float_linear');
    const prog = { world: P(gl, VS, WORLD(!small)), card: P(gl, CARD_V, CARD_F), fly: P(gl, FLY_V, DOT_F), down: P(gl, VS, DOWN), up: P(gl, VS, UP), last: P(gl, VS, LAST) };
    const quad = gl.createBuffer(), vq = gl.createVertexArray(), none = gl.createVertexArray(); gl.bindVertexArray(vq); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); const T = {};
    const par = (t, min, mag, wrap, ws) => { gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(t, gl.TEXTURE_WRAP_S, ws || wrap); gl.texParameteri(t, gl.TEXTURE_WRAP_T, wrap); if (an && min === gl.LINEAR_MIPMAP_LINEAR) gl.texParameterf(t, an.TEXTURE_MAX_ANISOTROPY_EXT, small ? 4 : 8); };
    const flat = (w, h, f, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, f, w, h); par(gl.TEXTURE_2D, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); return t; };
    const array = (w, h, n) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h, n); par(gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); return t; };
    const pic = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i)); i.onerror = no; i.src = u; });
    const scr = document.createElement('canvas'), sx = scr.getContext('2d', { willReadFrequently: true });
    const px = (im, x, y, w, h, W2 = w, H2 = h) => { if (scr.width < W2 || scr.height < H2) { scr.width = Math.max(scr.width, W2); scr.height = Math.max(scr.height, H2); } sx.imageSmoothingQuality = 'high'; sx.globalCompositeOperation = 'copy'; sx.drawImage(im, x, y, w, h, 0, 0, W2, H2); return sx.getImageData(0, 0, W2, H2).data; };
    const flip = (d, w, h) => { const o = new Uint8Array(w * h * 4), r = w * 4; for (let y = 0; y < h; y++) o.set(d.subarray((h - 1 - y) * r, (h - y) * r), y * r); return o; };
    const join = (a, b, ch = 0) => { for (let i = 3; i < a.length; i += 4) a[i] = b[i - 3 + ch]; return a; };
    const breathe = () => new Promise(r => setTimeout(r, 0));
    async function layer(t, i, w, h, a, b) { const d = flip(join(a, b), w, h); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, d); await breathe(); }
    // ---- the finished pictures come in
    W.takeFac = async o => {
      const w = small ? 512 : 768, h = Math.round(w * .8333); T.FS = array(w, h, 8); T.FF = array(w, h, 8);
      for (let k = 0; k < 8; k++) { const g = k > 3 ? o.g : o.m, i = k % 4, [S, F, Z, O] = await Promise.all([pic(g.S[i]), pic(g.F[i]), pic(g.Z[i]), g.O ? pic(g.O[i]) : null]), all = m => px(m, 0, 0, m.width, m.height, w, h).slice(); await layer(T.FS, k, w, h, all(S), all(Z)); const f = all(F); await layer(T.FF, k, w, h, f, O ? all(O) : new Uint8Array(w * h * 4)); }
      for (const t of [T.FS, T.FF]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
      for (const [n, u, w, wrap] of [['SASH', o.sash, 512], ['RAIL', o.extra, small ? 1024 : 1536], ['ROOF0', o.roof0.S, small ? 800 : 1200], ['ROOF1', o.roof1.S, small ? 800 : 1200]]) { const m = await pic(u), h = Math.round(w * m.height / m.width), t = flat(w, h, gl.RGBA8, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, flip(px(m, 0, 0, m.width, m.height, w, h), w, h)); gl.generateMipmap(gl.TEXTURE_2D); T[n] = t; await breathe(); }
    };
    W.takeSmall = async o => {
      const n = o.names.length, w = o.w, h = o.h; W.names = o.names; T.RL = array(w, h, n); T.RA = array(w / 2, h / 2, n); T.RB = array(w / 2, h / 2, n); const BG = await pic(o.B); const [L, A, Z] = await Promise.all([pic(o.L), pic(o.A), pic(o.Z)]); const full = new Uint8Array(w * h * 4).fill(255);
      for (let i = 0; i < n; i++) { const x = i % o.cols, y = Math.floor(i / o.cols); await layer(T.RL, i, w, h, px(L, x * w, y * h, w, h).slice(), full); await layer(T.RA, i, w / 2, h / 2, px(A, x * w / 2, y * h / 2, w / 2, h / 2).slice(), px(Z, x * w / 2, y * h / 2, w / 2, h / 2)); await layer(T.RB, i, w / 2, h / 2, px(BG, x * w / 2, y * h / 2, w / 2, h / 2).slice(), full); }
      for (const t of [T.RL, T.RA, T.RB]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } const m = new Uint8Array(n * 4); o.mean.forEach((c, i) => m.set([...c.map(v => Math.min(255, v * 127)), 255], i * 4)); T.MEAN = flat(n, 1, gl.RGBA8); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, 1, gl.RGBA, gl.UNSIGNED_BYTE, m);
    };
    let atlas = null; W.takeCourt = async o => {
      atlas = o; const k = small ? .5 : 1, w = Math.round(o.w * k), h = Math.round(o.h * k); T.CS = flat(w, h, gl.RGBA8, true); let m = await pic(o.S); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, k === 1 ? m : new Uint8Array(px(m, 0, 0, o.w, o.h, w, h).buffer)); gl.generateMipmap(gl.TEXTURE_2D); await breathe(); m = await pic(o.F); const w2 = o.w / 2, h2 = o.h / 2; T.CF = flat(w2, h2, gl.RGBA8, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w2, h2, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px(m, 0, 0, o.w, o.h, w2, h2).buffer)); gl.generateMipmap(gl.TEXTURE_2D); scr.width = scr.height = 1; court();
    };
    // ---- one flat in full size, with everything its people do
    let big = null, bigW = 0; W.big = null;
    W.takeRoom = async (name, o) => {
      const k = small && o.w > 1200 ? .8 : 1, full = k === 1, lim = 1; const [L, A, Z, BG] = await Promise.all([pic(o.L), pic(o.A), pic(o.Z), pic(o.B)]), aw = A.width, ah = A.height, base = join(px(A, 0, 0, aw, ah).slice(), px(Z, 0, 0, o.w, o.h, aw, ah)), bx = o.box, fr = [null], bw = bx[2] / 2, bh = bx[3] / 2;
      const rec = { name, o, L, BG, aw, ah, base, at: -1, frames: o.frames, FL: [L], FA: [null] }; const n = o.frames.length;
      rec.need = i => { if (!i || rec.FL[i]) return; rec.FL[i] = 'soon'; Promise.all([pic(o.FL[i - 1]), pic(o.FA[i - 1]), pic(o.FZ[i - 1])]).then(([l, a, z]) => { rec.FA[i] = join(px(a, 0, 0, bw, bh).slice(), px(z, 0, 0, bw, bh)); rec.FL[i] = l; }); }; for (let i = 1; i < n; i++) { rec.need(i); if (i % 3 === 0) await breathe(); } W.rooms = W.rooms || new Map(); W.rooms.set(name, rec); if (W.rooms.size > 3) for (const q of W.rooms.keys()) if (q !== name && (!big || q !== big.name)) { W.rooms.delete(q); break; } return rec;
    };
    W.show = (name, i) => { // the picture i of the flat goes on the card; only the part that moves is replaced
      const r = W.rooms && W.rooms.get(name); if (!r) return false; const o = r.o; if (!T.HL || bigW !== o.w) { if (T.HL) { gl.deleteTexture(T.HL); gl.deleteTexture(T.HA); gl.deleteTexture(T.HB); T.HB = null; } T.HL = flat(o.w, o.h, gl.RGBA8); T.HA = flat(r.aw, r.ah, gl.RGBA8); bigW = o.w; big = null; }
      if (big !== r) { if (!T.HB) T.HB = flat(r.BG.width, r.BG.height, gl.RGBA8); gl.bindTexture(gl.TEXTURE_2D, T.HB); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, r.BG.width, r.BG.height, gl.RGBA, gl.UNSIGNED_BYTE, r.BG); gl.bindTexture(gl.TEXTURE_2D, T.HL); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, o.w, o.h, gl.RGBA, gl.UNSIGNED_BYTE, r.L); gl.bindTexture(gl.TEXTURE_2D, T.HA); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, r.aw, r.ah, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(r.base.buffer)); big = r; r.at = 0; }
      if (r.at === i || (i && (!r.FL[i] || r.FL[i] === 'soon'))) return true; const [x, y, w, h] = o.box; gl.bindTexture(gl.TEXTURE_2D, T.HL);
      if (i) { gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, r.FL[i]); gl.bindTexture(gl.TEXTURE_2D, T.HA); gl.texSubImage2D(gl.TEXTURE_2D, 0, x / 2, y / 2, w / 2, h / 2, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(r.FA[i].buffer)); }
      else { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, o.w, o.h, gl.RGBA, gl.UNSIGNED_BYTE, r.L); gl.bindTexture(gl.TEXTURE_2D, T.HA); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, r.aw, r.ah, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(r.base.buffer)); } r.at = i; return true; };
    // ---- how big the block is, and who lives where
    W.build = (cols, rows, wc, cells) => {
      const FW = cols + 2 * wc; W.grid = { cols, rows, wc, FW }; W.X = cols * CW / 2; W.LW = wc * CW; W.TOP = GH + rows * CH; W.RINK = [W.X * .58, W.X * .58 * .42 + 11]; for (const k of ['LAMP', 'CELL']) if (T[k]) gl.deleteTexture(T[k]);
      T.LAMP = flat(FW, rows, gl.R8, true); par(gl.TEXTURE_2D, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); T.CELL = flat(FW, rows, gl.RGBA8); par(gl.TEXTURE_2D, gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FW, rows, gl.RGBA, gl.UNSIGNED_BYTE, cells); if (atlas) court();
    };
    W.lamps = b => { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.bindTexture(gl.TEXTURE_2D, T.LAMP); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W.grid.FW, W.grid.rows, gl.RED, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); let s = 0; for (let i = 0; i < b.length; i++) s += b[i]; W.avg = s / b.length / 255; };
    // ---- cards
    let still = [], nCards = 0, vc = null, cb, cd; const MAXC = 90; function court() { const X = W.X, [R, zc] = W.RINK, k = X / 57.6; still = [];
      const add = (n, x, z, s = 1, f = 1, y = 0) => still.push([n, x, y, z, s, f]);
      const q = X / 86.4 * .5 + .5;
      for (const [n, x, z, s, f] of [['tree0', -.88, .20, 1.75, 1], ['tree1', -.92, .66, 2.1, -1], ['tree0', -.66, 1.34, 2.0, -1], ['tree0', .87, .24, 1.7, -1], ['tree1', .92, .74, 2.1, 1], ['tree1', .68, 1.36, 2.0, 1], ['tub', -.30, 1.32, 2.0, 1], ['tub', .24, 1.34, 2.0, -1], ['tub', -.52, .07, 1.7, 1], ['tub', .52, .07, 1.7, -1], ['tub', -.20, .07, 1.7, -1], ['tub', .20, .07, 1.7, 1]]) add(n, X * x, 5 + (zc + R * .42) * z, s * q, f);
      add('kiosk', X * .60, zc + R * .36, 2.0 * q); add('bench', -X * .52, zc + R * .40, 1.9 * q); add('tub', -X * .62, zc + R * .34, 1.8 * q); add('tub', X * .47, zc + R * .43, 1.8 * q, -1);
      for (let i = 0; i < 6; i++) add('post', (i % 2 ? 1 : -1) * X * (i < 2 ? .40 : i < 4 ? .70 : .36), i < 2 ? zc - R * .42 - 5 : i < 4 ? zc : zc + R * .42 + 6, 1.9 * q); }
    function cards(t) { if (!atlas) return; if (!vc) { vc = gl.createVertexArray(); gl.bindVertexArray(vc); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); cb = gl.createBuffer(); cd = new Float32Array(MAXC * 12); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, cd.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i + 1, 1); } }
      const [R, zc] = W.RINK, L = still.map(s => s.slice()); for (let i = 0; i < 4; i++) { const r = [.36, .62, .74, .50][i], a = t * [.075, .055, -.048, -.066][i] + [2.3, 5.4, 5.1, 2.9][i], sg = i > 1 ? -1 : 1, x = Math.cos(a) * R * r, z = zc + Math.sin(a) * R * .42 * r, yaw = Math.atan2(-Math.sin(a) * sg, Math.cos(a) * .42 * sg), f = ((Math.round(yaw / (Math.PI * 2) * 24) % 24) + 24) % 24; L.push([`bo${i % 2}_${String(f).padStart(2, '0')}`, x, .04 + .05 * Math.sin(t * 1.1 + i), z, 2.0 * (W.X / 86.4 * .5 + .5), 1, 1]); }
      L.sort((a, b) => a[3] - b[3]); let n = 0; const put = (s, m) => { const q = atlas.sp[s[0]]; if (!q || n >= MAXC) return; cd.set([s[1], s[2], s[3], q[4] * s[4], q[0], q[1], q[2], q[3], q[5] * s[4], s[5], m, 1], n * 12); n++; }; for (const s of L) if (s[6]) put(s, -.30); for (const s of L) put(s, 1); nCards = n; gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, cd.subarray(0, n * 12)); }
    // ---- canvases behind the canvas
    let B = null; function buffers(w, h) { if (B && B.w === w && B.h === h) return; if (B) for (const l of B.l) { gl.deleteTexture(l.t); gl.deleteFramebuffer(l.f); } B = { w, h, l: [] }; for (let i = 0, a = w, b = h; i < (small ? 6 : 7); i++) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const f16 = F16 ? (i || !gl.getExtension('EXT_color_buffer_float') ? gl.R11F_G11F_B10F : gl.RGBA16F) : gl.RGBA8; gl.texStorage2D(gl.TEXTURE_2D, 1, F16 && !gl.getExtension('EXT_color_buffer_float') ? gl.RGBA16F : f16, a, b); par(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); B.l.push({ t, f, w: a, h: b }); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); } }
    const bind = (p, o) => { let k = 0; for (const [n, t, kind] of o) { if (!p.u[n] || !t) continue; gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(kind || gl.TEXTURE_2D, t); gl.uniform1i(p.u[n], k++); } gl.activeTexture(gl.TEXTURE0); };
    const common = (p, c) => { gl.useProgram(p.p); const u = p.u, g = W.grid; gl.uniform3fv(u.eye, c.e); gl.uniform3fv(u.Fw, c.F); gl.uniform3fv(u.Rt, c.R); if (u.Up) gl.uniform3fv(u.Up, [0, 1, 0]); gl.uniform4f(u.lens, c.tx, c.ty, c.sx, c.sy); if (u.pix) gl.uniform1f(u.pix, 2 * c.ty / c.H); gl.uniform1f(u.X, W.X); if (u.LW) gl.uniform1f(u.LW, W.LW); if (u.TOP) gl.uniform1f(u.TOP, W.TOP); if (u.time) gl.uniform1f(u.time, c.time); if (u.gain) gl.uniform1f(u.gain, c.gain); if (u.open) gl.uniform1f(u.open, c.open); if (u.hi) gl.uniform1f(u.hi, big && T.HL ? c.hi : 0); if (u.avg) gl.uniform1f(u.avg, W.avg || 0); if (u.gust) gl.uniform1f(u.gust, 0); if (u.grid) gl.uniform3f(u.grid, g.cols, g.rows, g.wc); if (u.focus) gl.uniform4f(u.focus, c.cell[0], c.cell[1], W.RINK[0], W.RINK[1]); if (u.H) gl.uniform1f(u.H, c.H); if (u.foc) gl.uniform1f(u.foc, c.foc); if (u.lim) gl.uniform1f(u.lim, Math.min(gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1], c.H * .3)); };
    const lamp = () => [['LAMP', T.LAMP], ['CELL', T.CELL], ['MEAN', T.MEAN]];
    W.draw = c => {
      buffers(c.W, c.H); const l = B.l; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, l[0].f); gl.viewport(0, 0, c.W, c.H); let p = prog.world; common(p, c); gl.uniform4f(p.u.moon, ...c.moon); const D2 = gl.TEXTURE_2D_ARRAY; bind(p, [...lamp(), ['FS', T.FS, D2], ['FF', T.FF, D2], ['RL', T.RL, D2], ['RA', T.RA, D2], ['RB', T.RB, D2], ['HB', T.HB || T.MEAN], ['SASH', T.SASH], ['RAIL', T.RAIL], ['ROOF0', T.ROOF0], ['ROOF1', T.ROOF1], ['HL', T.HL || T.MEAN], ['HA', T.HA || T.MEAN]]); gl.bindVertexArray(vq); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND); if (atlas && c.p < .985) { cards(c.time); p = prog.card; common(p, c); bind(p, [...lamp(), ['CS', T.CS], ['CF', T.CF]]); gl.uniform2f(p.u.dimA, atlas.w, atlas.h); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vc); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nCards); }
      gl.blendFunc(gl.ONE, gl.ONE); 
      p = prog.fly; common(p, c); bind(p, lamp()); const n = c.p < .6 ? (small ? 90 : 170) : 0; gl.uniform3f(p.u.box, 0, 9, W.RINK[1] + W.RINK[0] * .5); gl.bindVertexArray(none); gl.drawArrays(gl.POINTS, 0, n); gl.disable(gl.BLEND);
      gl.bindVertexArray(vq); p = prog.down; gl.useProgram(p.p); for (let i = 1; i < l.length; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, l[i].f); gl.viewport(0, 0, l[i].w, l[i].h); bind(p, [['T', l[i - 1].t]]); gl.uniform4f(p.u.s, .75 / l[i - 1].w, .75 / l[i - 1].h, i === 1 ? c.thr : 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      p = prog.up; gl.useProgram(p.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = l.length - 1; i > 1; i--) { gl.bindFramebuffer(gl.FRAMEBUFFER, l[i - 1].f); gl.viewport(0, 0, l[i - 1].w, l[i - 1].h); bind(p, [['T', l[i].t]]); gl.uniform4f(p.u.s, 1.1 / l[i].w, 1.1 / l[i].h, 0, .95); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.W, c.H); p = prog.last; gl.useProgram(p.p); bind(p, [['T', l[0].t], ['B', l[1].t]]); gl.uniform4f(p.u.s, c.W, c.H, c.exposure, c.time * 7.13); gl.uniform4f(p.u.z, 0, 1, c.bloom, c.edge); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    W.compiled = () => { const e = gl.getExtension('KHR_parallel_shader_compile'); return !e || Object.values(prog).every(p => gl.getProgramParameter(p.raw, e.COMPLETION_STATUS_KHR)); };
    return W;
  };
  window.World.size = { CW, CH, GH, LW0 };
})();
