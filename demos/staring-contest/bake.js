/* bake.js - grows the skins, irises and reflections of the animals, once, into textures.
   Every skin is two pictures: the face round the eye, and the closed eye itself (the two lids, which slide out from under the face).
   Scales, beads and wrinkles are worked out per point; feathers and fur are laid one by one, back to front, like the real thing. */
(() => {
  'use strict';
  const NOISE = `precision highp float;precision highp int;
  uint pcg(uint v){uint s=v*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return (w>>22u)^w;}
  float h1(ivec2 p){return float(pcg(uint(p.x+20011)+pcg(uint(p.y+30011))))/4294967295.;}
  vec2 h2(ivec2 p){uint a=pcg(uint(p.x+20011)+pcg(uint(p.y+30011)));return vec2(float(a),float(pcg(a)))/4294967295.;}
  float n2(vec2 p){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+ivec2(1,0)),f.x),mix(h1(i+ivec2(0,1)),h1(i+ivec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.62,1.18,-1.18,1.62)*p+7.3;a*=.5;}return s;}
  // nearest and second nearest cell: x distance to the wall between them, y distance to the own centre, zw the cell. Period wraps x (0 = none)
  vec4 cells(vec2 p,float per,float jit){ivec2 c=ivec2(floor(p));vec2 f=fract(p);float d1=9.;vec2 r1=vec2(0);ivec2 id=c;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 g=c+ivec2(x,y);ivec2 w=g;if(per>0.)w.x=int(mod(float(g.x),per));vec2 r=vec2(x,y)+.5+(h2(w)-.5)*jit-f;float d=dot(r,r);if(d<d1){d1=d;r1=r;id=w;}}
    float e=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 g=c+ivec2(x,y);ivec2 w=g;if(per>0.)w.x=int(mod(float(g.x),per));vec2 r=vec2(x,y)+.5+(h2(w)-.5)*jit-f;vec2 q=r-r1;if(dot(q,q)>1e-4)e=min(e,dot(.5*(r+r1),normalize(q)));}
    return vec4(e,sqrt(d1),vec2(id));}
  `;
  const VS = `precision highp float;out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;

  // p: eye units (the ball has radius 1). layer 0: the face, layer 1: the closed eye, y counted from the lid's edge.
  const SKIN = n => NOISE + `in vec2 uv;uniform vec2 ext,hole;uniform float layer,tilt;uniform int want;out vec4 o_;vec4 oc,oh;
  #define SP ${n}
  vec2 polar(vec2 p,float k){float e=length(p/hole);return vec2(atan(p.y,p.x)/6.2831853*k+k,log(max(e,.2))*k/6.2831853);}
  void main(){
    vec2 q=uv*2.-1.;bool face=layer<.5;vec2 p=face?mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*(q*ext):q*vec2(1.2,1.7);float e=length(p/hole);vec3 c=vec3(.5);float h=0.,aux=.5;
    vec2 w=p+.12*(vec2(fbm(p*2.1+3.),fbm(p*2.1+19.))-.5);
  #if SP==0            // tree frog: wet, leaf green, grained like orange peel
    float big=fbm(p*3.),g=n2(p*70.);vec4 a=cells((face?w:p)*15.,0.,1.),b=cells(w*40.+5.,0.,1.);
    h=.020*pow(smoothstep(.52,.0,a.y),1.4)*(.2+.8*h1(ivec2(a.zw)))+.0042*smoothstep(.6,.0,b.y)+.05*big;
    c=mix(vec3(.012,.13,.008),vec3(.085,.40,.012),smoothstep(.25,.75,big+.25*(h1(ivec2(a.zw))-.5)));c=mix(c,vec3(.20,.50,.02),.5*smoothstep(.5,.1,a.y)*n2(p*5.));
    float rim=face?smoothstep(1.32,1.,e):smoothstep(.5,.0,abs(p.y));c=mix(c,vec3(.34,.50,.02),.6*rim);
    if(face){float side=smoothstep(.25,-.9,p.y+.35*p.x+.25*(fbm(p*2.6)-.5))*smoothstep(1.35,1.9,e);c=mix(c,vec3(.008,.045,.26),side);}
    vec4 s=cells(p*4.3+11.,0.,1.);float sp=smoothstep(.10,.05,s.y+.02*n2(p*40.))*step(.80,h1(ivec2(s.zw)+7));c=mix(c,vec3(.95,.93,.62),sp*.9);h+=.012*sp;
    aux=.85+.1*g;
  #elif SP==2          // crocodile: plates that grow with the distance from the eye
    vec2 v=face?polar(w,30.)+vec2(0,.3*fbm(p*3.)):p*vec2(9.,13.);vec4 a=cells(v,face?30.:0.,.72);vec2 v2=face?polar(w,96.):p*vec2(30.,36.);vec4 b=cells(v2,face?96.:0.,.8);
    float id=h1(ivec2(a.zw)),pl=smoothstep(.015,.20,a.x),d=1.-a.y*a.y*1.1,sz=face?.55+.6*min(e,2.6):.45;
    float cr=smoothstep(.0,.035,abs(fbm(p*vec2(5.,8.)+id*30.)-.5)),ed=smoothstep(0.,.42,a.x);pl=smoothstep(.03,.12,a.x);
    float rd=smoothstep(.0,.17,a.x),ke=smoothstep(.16,.0,abs(dot(fract(v)-.5,vec2(.3,1.))+.1*(id-.5)));h=sz*(.075*rd*(2.-rd)*(.6+.5*id)+.11*pl*max(0.,1.-1.7*a.y*a.y)*(.35+.65*id)-.008*pl*(1.-cr))+sz*.030*(1.-pl)*smoothstep(0.,.3,b.x)+.006*fbm(p*24.)*pl;
    c=mix(vec3(.055,.060,.020),vec3(.27,.235,.085),clamp(.15+.75*id+.5*(fbm(p*3.4)-.5),0.,1.));c=mix(c,vec3(.44,.37,.17),.5*pl*smoothstep(.5,1.,d)*id);c*=mix(.42,1.,pl);c=mix(c,vec3(.05,.10,.03),.45*smoothstep(.52,.75,fbm(p*4.+40.)));c*=.75+.5*fbm(p*30.);
    float rim=face?smoothstep(1.22,1.,e):smoothstep(.35,.0,abs(p.y));c=mix(c,vec3(.50,.40,.13),.4*rim);aux=.42+.2*pl;
  #elif SP==3          // blue-ringed octopus: soft skin, little sacks of colour, and the rings that light up as a warning
    float f=fbm(w*2.6);vec4 b=cells(w*34.,0.,1.),b2=cells(w*62.+31.,0.,1.);vec2 rq=(face?w:p)*vec2(2.05)+vec2(.33,.71);vec4 a=cells(rq,0.,.62);float rid=h1(ivec2(a.zw)+3),rad=.20+.12*rid,rr=a.y+.05*(fbm(p*7.+rid*9.)-.5);
    float ring=smoothstep(.075,.03,abs(rr-rad)),in1=smoothstep(rad+.10,rad-.02,rr),dot1=smoothstep(.07,.03,rr);if(face){float cl=smoothstep(1.12,1.3,e);ring*=cl;in1*=cl;dot1*=cl;}
    vec4 k=cells(w*7.+4.,0.,1.);float pa=smoothstep(.5,.0,k.y)*step(.5,h1(ivec2(k.zw)))*(1.-in1);h=.05*in1+.035*ring+.07*pa*pa+.10*f+.020*fbm(p*12.)+.004*n2(p*48.);
    c=mix(vec3(.60,.31,.075),vec3(.86,.60,.24),smoothstep(.3,.7,f));float s1=smoothstep(.40,.22,b.y)*step(.30,h1(ivec2(b.zw))),s2=smoothstep(.40,.25,b2.y)*step(.35,h1(ivec2(b2.zw)));float pat=smoothstep(.42,.62,fbm(w*3.1+17.));
    c=mix(c,vec3(.26,.055,.012),max(s1,s2*.6)*(.35+.65*pat));c=mix(c,vec3(.13,.030,.010),.80*in1);c=mix(c,vec3(.16,.035,.012),.55*pat);c=mix(c,vec3(.01,.22,.75),ring);aux=max(ring,.8*dot1*0.);
  #elif SP==4          // chameleon: beads in rings, every one its own colour
    vec2 v=face?polar(p,64.):p*vec2(15.,17.);vec4 a=cells(v,face?64.:0.,.78);vec2 v2=face?polar(p,150.):p*vec2(40.,44.);vec4 b=cells(v2,face?150.:0.,.6);float id=h1(ivec2(a.zw)),pl=smoothstep(.02,.13,a.x);
    float ring=face?log(max(e,.3))*3.2:abs(p.y)*2.6,ang=atan(p.y,p.x);float band=.5+.5*sin(ang*7.+2.2*sin(ring*1.7)+1.5*(fbm(p*1.7)-.5));
    h=(face?.5+.45*min(e,2.4):.55)*(.10*pl*max(.0,1.-a.y*a.y*1.9)*(.75+.5*id)+.009*(1.-pl)*smoothstep(0.,.3,b.x));
    vec3 teal=vec3(.015,.36,.36),lime=vec3(.34,.60,.035),org=vec3(.90,.24,.02),blu=vec3(.03,.14,.52);c=mix(teal,lime,smoothstep(.35,.7,band+.35*(id-.5)));c=mix(c,org,smoothstep(.74,.92,.5+.5*sin(ang*7.+1.9+2.2*sin(ring*1.7))+.3*(id-.5)));c=mix(c,blu,smoothstep(.62,.85,fbm(p*2.+20.)+.25*(id-.5)));
    if(h1(ivec2(a.zw)+9)>.93)c=vec3(.95,.82,.30);c*=mix(.20,1.,pl)*(.72+.5*id);aux=id;
  #elif SP==6          // elephant: a map of dry rivers
    vec2 v=w+.10*vec2(fbm(p*6.),fbm(p*6.+9.));float ang=atan(p.y,p.x);vec2 r=face?vec2(ang*1.6,log(max(e,.2))*5.2)+.55*vec2(fbm(p*2.2),fbm(p*2.2+4.)):p*vec2(2.2,9.)+.5*vec2(fbm(p*3.),fbm(p*3.+4.));
    vec4 a=cells(r*1.35,0.,.9),b=cells(v*8.5,0.,.95),d=cells(v*23.,0.,.95);float A=smoothstep(.0,.16,a.x),B=smoothstep(.0,.20,b.x),D=smoothstep(.0,.3,d.x);
    h=.105*pow(A,.7)+.036*B+.010*D+.05*fbm(p*4.);c=mix(vec3(.115,.098,.088),vec3(.35,.305,.27),fbm(p*2.4)*.75+.25*B);c*=mix(.42,1.,A)*mix(.68,1.,B)*mix(.85,1.,D);c=mix(c,vec3(.42,.27,.20),.30*smoothstep(.5,.75,fbm(p*1.3+50.)));aux=.32;
  #elif SP==7          // the night itself
    float f=fbm(w*1.8),r=pow(1.-abs(2.*fbm(w*1.3+4.)-1.),6.);h=.05*f+.012*r;c=mix(vec3(.006,.008,.020),vec3(.03,.035,.12),f)+vec3(.07,.02,.13)*r;aux=0.;
    vec4 s=cells(p*13.,0.,1.),t=cells(p*31.,0.,1.);aux=max(smoothstep(.11,.02,s.y)*step(.55,h1(ivec2(s.zw))),.7*smoothstep(.12,.03,t.y)*step(.6,h1(ivec2(t.zw))));
  #else                // the ground under feathers and fur
    h=-.06+.02*fbm(p*20.);c=vec3(.03,.022,.016);aux=.2;
  #endif
    oc=vec4(c,aux);oh=vec4(h,0,0,1);o_=want==0?oc:oh;
  }`;

  // One feather, one hair. a: place, angle, width; b: length, height, seed, kind; c: colour, second colour's strength
  const PLUME_V = `precision highp float;layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;uniform vec2 dom;out vec2 q;flat out vec4 vb,vc;flat out float asp,wd;
  void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1);q=vec2(k.x*2.-1.,k.y);vb=b;vc=c;asp=b.x/a.w;wd=a.w;float s=sin(a.z),o=cos(a.z);vec2 l=vec2(q.x*a.w*1.6,q.y*b.x);l.x+=0.;vec2 p=a.xy+vec2(o*l.y-s*l.x,s*l.y+o*l.x);gl_Position=vec4(p/dom,0,1);}`;
  const PLUME_F = NOISE + `in vec2 q;flat in vec4 vb,vc;flat in float asp,wd;uniform int want;out vec4 o_;vec4 oc,oh;
  void main(){float y=q.y,sd=vb.z,x=q.x*1.6;vec3 c=vc.rgb;float h=vb.y;
    if(vb.w<.5){                       // feather: a shaft, barbs that leave it slantwise, a tip that lifts
      float bend=.5*(sd-.5)*y*y;x-=bend;float ed=.06*(n2(vec2(y*34.+x*9.,sd*99.))-.5)*2.,w=pow(clamp(1.-pow(y,3.2),0.,1.),.5)*(.35+.65*smoothstep(0.,.4,y));float s=abs(x)/max(w+ed,1e-3);if(s>1.)discard;
      float bp=(y*asp-abs(x)*1.3)*17.,barb=.5+.5*sin(bp+2.5*n2(vec2(bp*.2,sd*50.))),gap=smoothstep(.74,.86,n2(vec2(bp*.16+sd*70.,sign(x)*3.+sd*9.)))*smoothstep(.35,1.,s);if(gap>.55)discard;
      float shaft=smoothstep(.10,.03,abs(x));h+=wd*asp*.075*y+wd*.30*(1.-s*s)+.0011*barb+wd*.10*shaft*(1.-y);
      float bar=vc.a;float dark=smoothstep(.42,.10,s+.10*n2(vec2(y*9.,sd*31.)))*smoothstep(.25,.6,y)*bar;float cross=smoothstep(.0,.7,sin(y*13.+sd*6.+3.*s*s))*bar*.42;
      c=mix(c,vec3(.022,.013,.008),clamp(max(dark*.92,cross),0.,1.));c=mix(c,vec3(.93,.84,.68),.35*smoothstep(.80,1.,y)*(1.-bar*.6));c*=.90+.12*barb;c*=.80+.4*n2(vec2(abs(x)*9.-y*asp*2.,sd*77.+y*3.));c*=.45+.55*smoothstep(0.,.45,y);c=mix(c,c*1.5+.03,shaft*.5);
      oc=vec4(c,.25);
    }else{                             // hair
      float k=(sd-.5)*2.4*y*y;x-=k;float w=.52*pow(1.-y,.55)*smoothstep(-.02,.06,y);float s=abs(x)/max(w,1e-3);if(s>1.)discard;h+=.030*y+wd*.75*sqrt(1.-s*s);
      c*=.35+.95*y;c=mix(c,c*2.6+.022,vc.a*smoothstep(.35,.95,y));oc=vec4(c,.6);
    }
    oh=vec4(h,0,0,1);o_=want==0?oc:oh;}`;

  // height -> slope, hollows
  const FIN = `precision highp float;precision highp sampler2DArray;in vec2 uv;uniform sampler2D C,H;uniform vec2 dom;uniform int want;out vec4 o_;vec4 oc,on;
  void main(){vec2 px=1./vec2(textureSize(H,0)),u=2.*dom*px;float h=texture(H,uv).r;
    float l=texture(H,uv-vec2(px.x,0)).r,r=texture(H,uv+vec2(px.x,0)).r,d=texture(H,uv-vec2(0,px.y)).r,t=texture(H,uv+vec2(0,px.y)).r;
    vec2 g=vec2(r-l,t-d)/(2.*u);g/=(1.+.35*length(g));float ao=0.;for(int i=1;i<6;i++)ao+=max(0.,textureLod(H,uv,float(i)+.5).r-h)*(9./float(i));
    vec4 c=texture(C,uv);oc=vec4(sqrt(clamp(c.rgb,0.,1.)),c.a);on=vec4(clamp(g*.2+.5,0.,1.),clamp(h*2.5+.25,0.,1.),exp(-ao*1.5));o_=want==0?oc:on;}`;

  // The iris, unrolled: x goes round, y from the pupil to the rim. rgb colour, a height
  const IRIS = NOISE + `in vec2 uv;uniform int sp;layout(location=0)out vec4 oc;
  float wr(vec2 p,float per){ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);int P=int(per);ivec2 a=ivec2(((i.x%P)+P)%P,i.y),b=ivec2((a.x+1)%P,i.y);return mix(mix(h1(a),h1(b),f.x),mix(h1(a+ivec2(0,1)),h1(b+ivec2(0,1)),f.x),f.y);}
  float fib(vec2 p,float per){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*wr(p,per);p*=vec2(2.,1.6);per*=2.;p.y+=3.7;a*=.55;}return s;}
  void main(){float x=uv.x,r=uv.y;vec3 c;float h;
    float wob=.05*(fib(vec2(x*24.,r*2.5),24.)-.5);float f1=fib(vec2((x+wob*.35)*96.,r*2.2),96.),f2=fib(vec2((x-wob*.25)*220.,r*3.5+9.),220.);float str=pow(smoothstep(.25,.8,f1),1.3),fine=smoothstep(.3,.75,f2);
    vec4 cr=cells(vec2(x*26.,r*2.1+.35*wob*20.),26.,.95);float crypt=smoothstep(.02,.22,cr.x);float col=.42+.07*(fib(vec2(x*18.,1.),18.)-.5)*2.,colr=smoothstep(.10,.0,abs(r-col));
    h=.5*str+.25*fine+.25*crypt+.3*colr;
    if(sp==0){vec4 m=cells(vec2(x*46.,r*5.+wob*9.),46.,1.),m2=cells(vec2(x*120.,r*13.),120.,1.);float net=smoothstep(.0,.16,m.x)*(.6+.4*smoothstep(0.,.2,m2.x));c=mix(vec3(.30,.004,.004),vec3(.98,.055,.012),net*(.45+.65*str));c=mix(c,vec3(1.,.30,.03),.55*smoothstep(.35,.0,r)*net);c*=mix(1.,.38,smoothstep(.72,1.,r));h=.7*net+.3*fine;}
    else if(sp==1){c=mix(vec3(.80,.20,.004),vec3(1.,.50,.015),str);c=mix(c,vec3(1.,.70,.07),smoothstep(.45,.0,r)*.75);c*=.55+.6*fine;c=mix(c,vec3(.42,.07,.0),.5*(1.-crypt)*smoothstep(.2,.6,r));c*=mix(1.,.10,smoothstep(.80,1.,r));}
    else if(sp==2){float v=fib(vec2((x+wob)*40.,r*3.2),40.),vein=mix(smoothstep(.0,.035,abs(v-.5)),1.,.35+.5*smoothstep(.55,.1,r));c=mix(vec3(.30,.24,.02),vec3(.90,.66,.08),str*.7+.4*fine);c=mix(c,vec3(.42,.52,.10),.5*smoothstep(.5,1.,r));c*=mix(.10,1.,vein);c=mix(c,vec3(1.,.83,.32),.6*smoothstep(.16,.0,r));c*=mix(1.,.25,smoothstep(.8,1.,r));h=.6*vein+.4*str;}
    else if(sp==3){vec4 m=cells(vec2(x*150.,r*12.),150.,1.);float sp1=smoothstep(.40,.22,m.y)*step(.55,h1(ivec2(m.zw)));c=mix(vec3(.62,.44,.20),vec3(.98,.88,.62),fine*.6+.4*str);c=mix(c,vec3(.20,.07,.03),sp1*.8);c=mix(c,vec3(.45,.75,.72),.35*smoothstep(.55,.8,f1));c*=mix(1.,.5,smoothstep(.8,1.,r));h=.4*fine+.2*sp1;}
    else if(sp==4){c=mix(vec3(.55,.25,.02),vec3(1.,.72,.20),str);c=mix(c,vec3(1.,.9,.55),smoothstep(.3,.0,r));c*=mix(1.,.12,smoothstep(.55,1.,r));}
    else if(sp==5){c=mix(vec3(.10,.26,.03),vec3(.62,.78,.12),str*.8+.2*fine);c=mix(c,vec3(.96,.72,.10),smoothstep(.42,.02,r)*.85);c=mix(c,vec3(.03,.22,.12),.6*(1.-crypt)*smoothstep(.15,.5,r));c*=mix(1.,.12,smoothstep(.78,1.,r));c+=.10*colr;}
    else if(sp==6){c=mix(vec3(.16,.055,.012),vec3(.72,.33,.075),str*.75+.25*fine);c=mix(c,vec3(.93,.58,.20),.45*colr+.35*smoothstep(.25,.0,r)*fine);c*=mix(.5,1.,crypt);c*=mix(1.,.12,smoothstep(.75,1.,r));}
    else{float big=pow(.5+.5*sin(x*6.2831853*3.+2.*fib(vec2(x*8.,0.),8.)),1.5),s1=fib(vec2((x+wob*.5)*70.,r*.7),70.),s2=fib(vec2((x-wob*.4)*190.,r*.9+4.),190.);float st=smoothstep(.34,.80,s1)*(.35+.9*smoothstep(.3,.75,s2));
      float k=(.95*exp(-r*(11.-7.4*big))*(.25+1.1*st)+.55*exp(-r*42.));c=mix(vec3(.55,.62,1.),vec3(1.,.84,.62),exp(-r*5.))*k*.62;c+=vec3(1.,.10,.12)*.55*exp(-pow((r-.035)/.03,2.))*smoothstep(.52,.62,fib(vec2(x*26.,4.),26.));h=.2;}
    oc=vec4(sqrt(clamp(c,0.,1.)),clamp(h,0.,1.));}`;

  // What it sees: its own country, wrapped round it (sphere map). It is mirrored, small and bright, in the wet of the eye
  const ENV = NOISE + `in vec2 uv;uniform int sp;out vec4 oc;
  void main(){vec2 m=uv*2.-1.;float rr=dot(m,m);if(rr>1.)m/=sqrt(rr),rr=1.;float k=sqrt(max(0.,1.-rr));vec3 d=vec3(2.*m*k,1.-2.*rr);     // z towards the watcher
    float az=atan(d.x,d.z+1e-4),el=d.y;vec3 c;float hz;
    if(sp==0){float up=smoothstep(-.1,1.,el);c=mix(vec3(.02,.07,.03),vec3(.55,.75,.72),pow(up,1.5));vec2 q=d.xy/(1.25+d.z)*4.2;for(int i=0;i<4;i++){vec2 t=q*(1.1+float(i)*.55)+float(i)*vec2(3.1,1.7);vec4 a=cells(t,0.,1.);vec2 g=fract(t)-.5;float leaf=smoothstep(.40,.34,a.y+.10*sin(t.x*3.+t.y*5.))*step(.45,h1(ivec2(a.zw)+i));c=mix(c,vec3(.008,.035,.010)*(1.+float(i)),leaf*smoothstep(-.6,.1,el));}c+=vec3(3.4,3.5,3.0)*smoothstep(.16,.10,length(vec2(az+.55,(el-.62)*1.2)));c=mix(c,vec3(.01,.025,.012),smoothstep(-.02,-.35,el));}
    else if(sp==1||sp==5){c=mix(vec3(.10,.14,.26),vec3(.012,.02,.055),smoothstep(-.05,.9,el));float mo=length(vec2(az+.5,(el-.55)));c+=vec3(3.6,3.8,4.2)*smoothstep(.17,.145,mo)*(.72+.5*fbm(vec2(az,el)*9.))+vec3(.16,.2,.32)*exp(-mo*3.);hz=.10+.18*fbm(vec2(az*3.,1.))+.10*abs(fract(az*5.)-.5)*step(.3,n2(vec2(az*5.,2.)));c=mix(c,vec3(.004,.006,.010),smoothstep(hz+.02,hz-.02,el));float br=abs(el-.30-.22*az-.07*fbm(vec2(az*4.,7.)));c=mix(c,vec3(.003),smoothstep(.030,.018,br));}
    else if(sp==2){c=mix(vec3(2.6,1.05,.22),vec3(.16,.22,.42),smoothstep(-.02,.75,el));c+=vec3(3.8,2.4,1.0)*smoothstep(.15,.11,length(vec2(az+.45,(el-.16))));c+=vec3(1.,.4,.1)*.7*smoothstep(.55,.75,fbm(vec2(az*2.,el*9.)));hz=.02+.10*fbm(vec2(az*7.,3.));c=mix(c,vec3(.02,.012,.01),smoothstep(hz+.02,hz,el)*step(-.03,el));if(el<-.03){float w=n2(vec2(az*6.,60./(.06-el)));c=mix(vec3(.05,.05,.05),vec3(1.9,.85,.22),w*w*exp(el*2.4)*smoothstep(1.3,.0,abs(az+.4)));}}
    else if(sp==3){float s=smoothstep(.0,1.,el);vec2 q=vec2(d.x,d.z)/max(el+.25,.12);float ca=pow(1.-abs(2.*fbm(q*1.6)-1.),6.);c=mix(vec3(.004,.05,.09),vec3(.10,.62,.78),s*s)+vec3(1.9,2.8,2.7)*ca*s*1.5+vec3(3.,3.6,3.5)*smoothstep(.55,.9,s)*smoothstep(.6,.1,length(q+vec2(.4,.1)));}
    else if(sp==4){c=mix(vec3(.95,.92,.62),vec3(.25,.50,.90),smoothstep(-.05,.8,el));c+=3.4*smoothstep(.17,.12,length(vec2(az+.5,(el-.55))));vec2 q=d.xy/(1.25+d.z)*5.;for(int i=0;i<4;i++){vec2 t=mat2(.8,.6,-.6,.8)*q*(1.2+float(i)*.5)+float(i)*vec2(4.1,2.7);t.x*=.62;vec4 a=cells(t,0.,1.);float leaf=smoothstep(.36,.30,a.y+.12*sin(t.x*4.+t.y*6.))*step(.42+.3*smoothstep(.9,.0,el),h1(ivec2(a.zw)+i));c=mix(c,vec3(.018,.05,.008)*(1.+float(i)*1.2),leaf);}float br=abs(el-.12-.35*az-.10*sin(az*3.));c=mix(c,vec3(.02,.014,.006),smoothstep(.055,.04,br));c=mix(c,vec3(.05,.055,.02),smoothstep(.0,-.2,el));}
    else if(sp==6){c=mix(vec3(1.7,1.15,.62),vec3(.35,.55,.85),smoothstep(.0,.8,el));c+=vec3(3.6,3.,2.1)*smoothstep(.17,.12,length(vec2(az+.5,(el-.42))));float t=length(vec2(az-.55,(el-.20)*2.6));c=mix(c,vec3(.03,.025,.012),max(smoothstep(.36,.31,t+.05*fbm(vec2(az,el)*14.)),smoothstep(.03,.02,abs(az-.55))*step(el,.2)));c=mix(c,vec3(.20,.12,.045),smoothstep(.02,-.01,el));}
    else{c=vec3(.005,.006,.02)+vec3(.35,.15,.6)*pow(fbm(vec2(az*1.4+el,el*2.)),3.);vec4 s=cells(vec2(az*9.,el*9.),0.,1.);c+=3.*smoothstep(.10,.03,s.y)*step(.5,h1(ivec2(s.zw)));}
    oc=vec4(sqrt(clamp(c/4.,0.,1.)),1);}`;

  const TAU = Math.PI * 2; let seed = 1; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // where the feathers and hairs grow, farthest first
  function plumes(sp, layer, dom, hole) {
    seed = 77 + sp * 13 + layer; let F = new Float32Array(12 * 16384), n12 = 0;
    const put = (x, y, ang, w, l, h, kind, c, k) => { if (n12 + 12 > F.length) { const G = new Float32Array(F.length * 2); G.set(F); F = G; } F[n12] = x; F[n12 + 1] = y; F[n12 + 2] = ang; F[n12 + 3] = w; F[n12 + 4] = l; F[n12 + 5] = h; F[n12 + 6] = R(); F[n12 + 7] = kind; F[n12 + 8] = c[0]; F[n12 + 9] = c[1]; F[n12 + 10] = c[2]; F[n12 + 11] = k; n12 += 12; };
    if (sp === 1) {
      const pale = [.52, .36, .19], buff = [.42, .20, .06], brown = [.13, .055, .02], white = [.74, .68, .58];
      if (layer === 0) for (let r = 4.6; r > 1.02; ) {                      // rings, from outside to the rim of the eye
        const sz = mix(.11, .56, ss(1.02, 2.7, r)), n = Math.ceil(TAU * r / (sz * mix(.17, .34, ss(1.1, 2, r))));
        for (let i = 0; i < n; i++) { const a = (i + R()) / n * TAU, rr = r + (R() - .5) * sz * .7, x = Math.cos(a) * rr * hole[0], y = Math.sin(a) * rr * hole[1]; if (Math.abs(x) > dom[0] + .6 || Math.abs(y) > dom[1] + .6) continue;
          const white1 = ss(.62, .95, Math.sin(a - .55)) * ss(1.25, 1.6, r) * ss(2.6, 1.9, r), t = R(); let c = mix3(mix3(buff, pale, t), brown, ss(.62, 1, R()) * .8); c = mix3(c, white, white1 * .85); c = mix3(c, brown, .8 * ss(.45, .9, .5 + .5 * Math.sin(a * 11 + 2.2 * Math.sin(r * 4) + 1.7 * Math.sin(a * 3))) * ss(1.3, 1.9, r)); c = mix3(c, [.035, .018, .010], ss(1.28, 1.04, r) * .9 + ss(.13, .02, Math.abs(r - 2.05 - .1 * Math.sin(a * 5))) * .7);
          put(x, y, Math.atan2(y, x) + (R() - .5) * .34 - .10, sz * mix(.13, .30, ss(1.15, 2.3, r)) * (.8 + .4 * R()), sz * (1.15 + .6 * R()), .02, 0, c, ss(1.25, 1.7, r) * (1 - white1 * .8) * (.45 + .55 * R()), r); }
        r -= sz * .24;
      } else for (let s = 1.75; s > .02; s -= .022) for (const up of [1, -1]) { const n = 74; for (let i = 0; i < n; i++) { const x = ((i + R()) / n * 2 - 1) * 1.2, t = R(); put(x, up * (s + R() * .02), up * Math.PI / 2 + (R() - .5) * .45 + x * -.35 * up, .016 + .008 * R(), .10 + .05 * R(), .0, 0, mix3(mix3(pale, white, .5 * t), brown, .35 * R()), 0, s); } }
    }
    if (sp === 5) {
      const black = [.016, .015, .019], warm = [.050, .030, .019];
      if (layer === 0) for (let r = 4.8; r > 1.03;) { const sz = mix(.13, .52, ss(1.03, 2.4, r)), n = Math.ceil(TAU * r / mix(.013, .026, ss(1, 2.4, r)));
        for (let i = 0; i < n; i++) { const a = (i + R()) / n * TAU, rr = r + (R() - .5) * sz * .6, x = Math.cos(a) * rr * hole[0], y = Math.sin(a) * rr * hole[1]; if (Math.abs(x) > dom[0] + .5 || Math.abs(y) > dom[1] + .5) continue;
          const spot = ss(.55, .75, .5 + .25 * Math.sin(x * 6.1 + 2 * Math.sin(y * 4.2)) + .25 * Math.sin(y * 7.3 + 2 * Math.sin(x * 3.7))), sweep = Math.atan2(y, x + .35) + .35 * Math.sin(x * 2.1 + y * 1.3); put(x, y, sweep + (R() - .5) * .30, mix(.009, .021, ss(1.05, 2.2, r)) * (.6 + .8 * R()), sz * (.8 + .6 * R()), .01 * R(), 1, mix3(black, warm, (1 - spot) * (.35 + .65 * R())), .5 * R(), r); }
        r -= sz * .17; }
      else for (let s = 1.75; s > .03; s -= .016) for (const up of [1, -1]) { const n = 170; for (let i = 0; i < n; i++) { const x = ((i + R()) / n * 2 - 1) * 1.2; put(x, up * (s + R() * .02), up * Math.PI / 2 + (R() - .5) * .4 - x * .5 * up, .006, .09 + .05 * R(), 0, 1, mix3(black, warm, R()), .4 * R(), s); } }
    }
    if (sp === 6 && layer === 0) for (let i = 0; i < 240; i++) { const a = R() * TAU, r = 1.15 + R() * 2.4, x = Math.cos(a) * r * hole[0], y = Math.sin(a) * r * hole[1]; put(x, y, a + (R() - .5) * 1.4, .006, .22 + .3 * R(), .11, 1, [.10, .08, .07], .3, -i); }
    return F.subarray(0, n12);
  }

  window.Bake = function (gl) {
    const par = gl.getExtension('KHR_parallel_shader_compile'), progs = {}, half = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    // a program that is compiled beside the picture: done() asks without waiting, get() waits
    const compile = (vs, fs) => {
      const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); let r = null, asked = 0;
      return { done: () => !!r || (par ? gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR) : asked++ > 3), get() { if (r) return r; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error((gl.getProgramInfoLog(p) || '') + sh.map(s => gl.getShaderInfoLog(s) || '').join(' ')); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } sh.forEach(s => gl.deleteShader(s)); return r = { p, u }; } };
    };
    const start = (k, v, f) => progs[k] || (progs[k] = compile(v, f)), prog = (k, v, f) => start(k, v, f).get(), vao = gl.createVertexArray();
    const tex = (w, h, fmt, type, internal) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, fmt, type, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const fb = gl.createFramebuffer();
    const array = (w, h, n, wrap) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h, n); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D_ARRAY, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
    const mips = (...a) => { for (const t of a) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } };
    let tmp = null; const free = () => { if (tmp) { gl.deleteTexture(tmp.c); gl.deleteTexture(tmp.h); tmp = null; } };
    const full = () => { gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    /* one skin into layers at, at+1 of the two arrays */
    function* grow(sp, dom, hole, tilt, w0, h0, A, B, at) {
      const more = Math.max(1, Math.min(2, Math.sqrt((window.BAKE_PX || 3.6e6) / (w0 * h0)))), w = Math.round(w0 * more), h = Math.round(h0 * more);
      gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); if (!tmp || tmp.w !== w || tmp.hh !== h) { free(); tmp = { w, hh: h, c: tex(w, h, gl.RGBA, gl.UNSIGNED_BYTE, gl.RGBA8), h: half ? tex(w, h, gl.RED, gl.HALF_FLOAT, gl.R16F) : tex(w, h, gl.RGBA, gl.UNSIGNED_BYTE, gl.RGBA8) }; gl.bindTexture(gl.TEXTURE_2D, tmp.h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
      for (let layer = 0; layer < 2; layer++) {
        const d = layer ? [1.2, 1.7] : dom;
        // colour and height are drawn one after the other: a program with one output is compiled in the background, one with two is not (Windows)
        const both = (p, go) => { gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); for (let i = 0; i < 2; i++) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, i ? tmp.h : tmp.c, 0); gl.uniform1i(p.u.want, i); go(); } };
        let p = prog('skin' + sp, VS, SKIN(sp)); gl.useProgram(p.p); gl.uniform2fv(p.u.ext, dom); gl.uniform2fv(p.u.hole, hole); gl.uniform1f(p.u.layer, layer); gl.uniform1f(p.u.tilt, tilt); both(p, full);
        off(); yield; const L = plumes(sp, layer, dom, hole); if (!layer) for (let i = 0; i < L.length; i += 12) { const c = Math.cos(tilt), n = Math.sin(tilt), x = L[i], y = L[i + 1]; L[i] = c * x - n * y; L[i + 1] = n * x + c * y; L[i + 2] += tilt; }
        if (L.length) { yield; p = prog('plume', PLUME_V, PLUME_F); gl.useProgram(p.p); gl.uniform2fv(p.u.dom, d); const va = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, L, gl.STATIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } both(p, () => gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.length / 12)); gl.bindVertexArray(null); gl.deleteBuffer(b); gl.deleteVertexArray(va); off(); yield; }
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.bindTexture(gl.TEXTURE_2D, tmp.h); gl.generateMipmap(gl.TEXTURE_2D);
        gl.viewport(0, 0, w0, h0); p = prog('fin', VS, FIN); gl.useProgram(p.p); gl.uniform2fv(p.u.dom, d); gl.uniform1i(p.u.C, 0); gl.uniform1i(p.u.H, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tmp.h); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tmp.c); for (let i = 0; i < 2; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, i ? B : A, 0, at + layer); gl.uniform1i(p.u.want, i); full(); } off(); yield;
      }
    }
    const off = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
    function flat(k, src, sp, w, h, T, at) { gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, 0, at); gl.drawBuffers([gl.COLOR_ATTACHMENT0]); const p = prog(k, VS, src); gl.useProgram(p.p); gl.uniform1i(p.u.sp, sp); full(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
    const warm = sp => sp < 0 ? (start('plume', PLUME_V, PLUME_F), start('fin', VS, FIN), start('iris', VS, IRIS), start('env', VS, ENV)) : start('skin' + sp, VS, SKIN(sp));
    return { compile, warm, has: sp => !!progs['skin' + sp] && progs['skin' + sp].done(), array, mips, grow, free, iris: (...a) => flat('iris', IRIS, ...a), env: (...a) => flat('env', ENV, ...a) };
  };
})();
