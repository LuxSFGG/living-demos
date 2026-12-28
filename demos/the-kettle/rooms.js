/* rooms.js - the tower cut open. The four rooms were calculated beforehand by following light (lamp, window and stove separately, with the depth of every point),
   so here each light can be turned up and down, the view can move, and the real sea shows through the window. */
(() => {
  'use strict';
  const K = 1.26, FLOOR = [34.2, 25.5, 16.8, 8.1];                                     // metres in the tower for a metre in the picture; height of each floor
  const V = `layout(location=0)in vec2 a;out vec2 vP;void main(){vP=a;gl_Position=uVP*vec4(a,0.,1.);}`;
  const F = `in vec2 vP;uniform sampler2D uA,uB;uniform float uRain,uFloor,uRoom,uWinOn,uFire,uFlood,uShow,uLook,uSteam,uRock,uFocus,uSeal;uniform vec4 uLampP;out vec4 o;
const vec2 SZ=vec2(5.24,3.3);
vec3 un(vec3 c){return pow(c,vec3(2.2));}
vec2 im(vec2 q){return vec2(q.x/SZ.x+.5,1.-q.y/SZ.y);}
float strip(vec2 uv,float k){return texture(uB,vec2(uv.x,(clamp(uv.y,.004,.996)+k)*.25)).r;}
float vault(float r){return 2.42+.88*sqrt(max(0.,1.-r*r/(6.8644*1.10)));}
float Rad(float y){return 4.55+2.7*exp(-(y-5.6)/8.5);}
void main(){gl_FragDepth=gl_FragCoord.z;float y=vP.y,x=vP.x,R=Rad(max(y,5.6));float rim=clamp((R-abs(x))/max(fwidth(x),1e-4)+.5,0.,1.);if(rim<=0.||y>40.1||y<5.0)discard;
 vec2 q=vec2(x,y-uFloor)/${K};float ins=max(abs(q.x)-2.62,max(-q.y,q.y-vault(abs(q.x))));vec3 amb=dome(vec3(0.,.5,.8))*1.1+uHor*.5;
 if(ins>0.){
  // cut stone: big blocks, let into one another
  float row=floor(y/1.15),bx=x/1.9+mod(row,2.)*.5+.21,bid=hash(vec2(floor(bx),row));vec2 f=vec2(fract(bx),fract(y/1.15));
  float dv=abs(f.x-.5+.014*sign(hash(vec2(floor(bx+.5),row))-.5)*step(abs(fract(y/1.15)-.5),.30));float jx=ss(.482,.496,dv),jy=ss(.468,.492,abs(f.y-.5));float j=max(jx,jy);
  float g=texture(uNoise,vP*.21).r,g2=texture(uNoise,vP*.9).g;vec3 al=vec3(.40,.385,.355)*(.62+.6*bid)*(.72+.5*g)*(.85+.3*g2);
  float skin=ss(.34,.26,R-abs(x));al=mix(al,vec3(.62,.61,.56),skin*.55);al*=1.-j*(.30+.25*g);
  // the stair that winds up through the wall
  float ce=3.3,up=8.7/${K},s=(q.x+2.45)/4.9,L=mix(ce+.10,up-1.95,s),st=floor((q.x+2.45)/.245);float Ls=mix(ce+.10,up-1.95,(st+1.)*.05);float hole=max(Ls-q.y,q.y-Ls-1.62);hole=max(hole,abs(q.x)-2.45);hole=max(hole,vault(abs(q.x))+.16-q.y);
  float near=exp(-ins*2.2);vec3 warm=vec3(1.,.60,.27);
  vec3 c=al*(amb*1.9+uBeamCol*.012+bolt(vec3(0.,.3,1.))+warm*uWinOn*uFocus*.30*near);
  if(hole<0.&&uFloor<30.){float d=ss(0.,-.5,hole);float tread=ss(.05,.0,q.y-Ls);c=vec3(.028,.024,.020)*(.35+.9*texture(uNoise,q*.4).r)+warm*.075*uWinOn*uFocus*ss(.95,.0,s)+warm*tread*.16*(.25+uWinOn*uFocus*(1.-s));
   // the back wall of the stair in its own courses, the risers, and an iron rail
   float cr=floor(q.y/.34),bk=fract(q.x/.62+cr*.5);c*=.72+.28*ss(.02,.06,min(bk,1.-bk))*ss(.03,.09,fract(q.y/.34))+.35*(hash(vec2(floor(q.x/.62+cr*.5),cr))-.5);
   c*=.55+.45*ss(0.,.42,q.y-Ls);float rl=q.y-L-.93,bl=abs(fract((q.x+2.45)/.245)-.5)*.245;vec3 iron=vec3(.010,.012,.013)+warm*.10*uWinOn*uFocus*(1.-s)+amb*.05;
   c=mix(c,iron,ss(.012,.007,bl)*step(rl,0.));c=mix(c,iron*2.2,ss(.030,.020,abs(rl)));}
  else c*=1.-.55*ss(.10,.0,hole)*step(uFloor,30.);
  c*=.55+.45*ss(.0,.10,ins);c=mix(c,vec3(.55,.50,.42)*(amb+warm*uWinOn*.5),ss(.05,.03,ins)*.8);
  o=vec4(c,rim);return;}
 // inside: walk along the line of sight until the picture's own depth agrees
 vec3 e=vec3(uEye.x,uEye.y-uFloor,uEye.z)/${K};e.y=mix(1.55,e.y,.42);vec2 dir=(q-e.xy)/e.z;float Z=1.6;vec2 uv=im(q);
 for(int i=0;i<6;i++){vec2 P=q+dir*Z;float k=11./(11.+Z);vec2 u=vec2(P.x*k,1.55+(P.y-1.55)*k);u.x=clamp(u.x,-2.60,2.60);u.y=clamp(u.y,.02,vault(abs(u.x))-.03);uv=im(u);Z=mix(Z,strip(uv,2.)*3.9,.75);}
 // small lives: the toy boat rocks, the cat breathes
 vec2 pq=vec2((uv.x-.5)*SZ.x,(1.-uv.y)*SZ.y);
 if(uRoom>.5&&uRoom<1.5){vec2 c=pq-vec2(1.515,.72);float w=ss(.34,.26,abs(c.x))*ss(.62,.52,c.y)*step(-.03,c.y);float a=uRock*w;pq=vec2(1.515,.72)+vec2(c.x*cos(a)-c.y*sin(a),c.x*sin(a)+c.y*cos(a));uv=im(pq);}
 if(uRoom>1.5&&uRoom<2.5){vec2 c=pq-vec2(-.60,.10);float w=exp(-dot(c*vec2(2.6,4.),c*vec2(2.6,4.)));pq.y-=c.y*w*.05*sin(uT*1.7);uv=im(pq);}
 vec3 lamp=un(texture(uA,uv).rgb)/.42,win=un(texture(uB,vec2(uv.x,clamp(uv.y,.004,.996)*.25)).rgb),fire=un(texture(uB,vec2(uv.x,(clamp(uv.y,.004,.996)+1.)*.25)).rgb)/.6;float m=strip(uv,3.);
 float fl=1.+.05*sin(uT*9.)*sin(uT*5.3)+.03*sin(uT*17.);
 vec3 sky=(dome(vec3(0.,.35,-1.))*3.4+uHor*1.6)*(1.+.7*(1.-uWinOn))+bolt(vec3(0.,.3,-1.))*3.+uBeamCol*(.05+.42*uBeam.w*(.25+.75*uStorm)*pow(abs(normalize(uBeam.xz+1e-4).y),26.));vec3 green=vec3(.05,1.,.42);
 vec3 c=lamp*uWinOn*fl*.62*mix(vec3(1.),vec3(.72,.98,.80),uFlood*.5)+win*sky*(1.-uFlood*.7)+win*green*uFlood*(.7+uWinOn*.7)*.42+fire*vec3(1.,.42,.12)*uFire*(.85+.25*texture(uNoise,vec2(uT*.7,.3)).r);
 // flame and its halo
 vec2 lp=pq-uLampP.xy;c+=vec3(1.,.55,.22)*uWinOn*(.05/(dot(lp,lp)*9.+.06))*fl*.5;
 if(uSteam>0.){vec2 k=pq-vec2(-1.13,1.20);float h=k.y;float sp=.03+h*.22;float n=texture(uNoise,vec2(k.x*.8-uT*.03,h*.55-uT*.22)).r;float a=ss(sp*2.,.0,abs(k.x-h*.10-.10*(n-.5)*h*2.))*ss(0.,.08,h)*ss(1.1*uSteam,.1,h)*ss(.35,.7,n);c+=(vec3(1.,.8,.6)*uWinOn*.28+sky*.12)*a*min(uSteam,1.3);}
 float a=1.;
 if(m>.02){vec4 W=uRoom<.5?vec4(.30,1.72,.56,.66):uRoom<1.5?vec4(1.08,1.82,.43,.43):uRoom<2.5?vec4(.02,1.78,.50,.60):vec4(-.12,1.80,.52,.52);float zk=11./14.2;vec2 w=(vec2(pq.x,1.55+(pq.y-1.55))-vec2(W.x*zk,1.55+(W.y-1.55)*zk))/(W.zw*zk);
  float dr=texture(uNoise,vec2(pq.x*2.3,pq.y*.35+uT*.05+texture(uNoise,vec2(pq.x*3.,.2)).r)).b;vec3 gl=(sky*.10+vec3(1.,.6,.27)*uWinOn*.035)+ss(.86,.99,dr)*uRain*(sky*.6+vec3(1.,.6,.3)*uWinOn*.07);float ga=.10+.3*ss(.86,.99,dr)*uRain;
  float lev=uFlood*2.5-1.2+w.x*.10*sin(uT*2.3)+.045*sin(w.x*4.+uT*4.)+.02*sin(w.x*9.-uT*6.);
  if(uFlood>.01){float wt=ss(.06,-.06,w.y-lev);float b=texture(uNoise,vec2(w.x*.35,w.y*.28-uT*.30)).b,b2=texture(uNoise,vec2(w.x*.9+.3,w.y*.7-uT*.55)).b;float cau=texture(uNoise,w*.16+vec2(uT*.03,-uT*.05)).b;vec3 wa=vec3(.004,.074,.034)*(.8+uWinOn*1.0)*(.30+.95*ss(-1.1,1.2,w.y)+.45*cau*cau)*(1.-.45*dot(w,w)*.8)+vec3(.35,.75,.52)*(ss(.70,1.,b)*.07+ss(.80,1.,b2)*.10)*(.4+uWinOn*.7);wa+=vec3(.6,.9,.75)*ss(.09,.0,abs(w.y-lev))*.35;if(uSeal>.001){vec2 d=w-vec2(mix(-2.1,.06,ss(0.,1.,uSeal)),-.12+.05*sin(uT*1.3));d*=1.12;float tu=(1.-uSeal)*.8;d=mat2(cos(tu),sin(tu),-sin(tu),cos(tu))*d;float hd=length(d*vec2(1.,1.12))-.60-.03*texture(uNoise,d*.3).r;float bo=max(length((d-vec2(-.25,-1.1))*vec2(.8,.6))-.62,-9.);float se=min(hd,bo);float dome1=sqrt(max(0.,1.-dot(d,d)*2.45));vec3 fur=vec3(.23,.27,.24)*(.22+.40*ss(-.7,.6,d.y)+.62*max(0.,dot(vec3(d.x*-1.1,d.y*.9,dome1),vec3(-.45,.42,.79))))*(1.-.5*ss(.55,.66,texture(uNoise,d*.55).r))*(.5+uWinOn*1.2);float mz=min(length((d-vec2(-.13,-.21))*vec2(1.,1.15)),length((d-vec2(.13,-.21))*vec2(1.,1.15)))-.17;fur=mix(fur,vec3(.42,.46,.40)*(.45+uWinOn),ss(.04,-.06,mz));
   vec2 e=vec2(abs(d.x)-.27,d.y-.10);float ey=length(e)-.115;fur=mix(fur,vec3(.006,.012,.010),ss(.02,-.01,ey));fur+=vec3(1.,.85,.6)*uWinOn*ss(.040,.010,length(vec2(d.x-sign(d.x)*.27+.035,d.y-.145)))*1.3;fur=mix(fur,vec3(.01),ss(.02,-.01,length((d-vec2(0.,-.115))*vec2(1.,1.5))-.055));
   for(int i=0;i<3;i++){float k=float(i)-1.;float wl=abs(d.y+.23+k*.045-(abs(d.x)-.2)*(-.10+k*.28)+.10*(abs(d.x)-.2)*(abs(d.x)-.2));fur+=vec3(.5,.55,.5)*ss(.010,.0,wl)*step(.20,abs(d.x))*step(abs(d.x),.56)*.6;}
   wa=mix(wa,mix(wa,fur*vec3(.66,1.05,.84),.86),ss(.03,-.02,se)*.96);}
  gl=mix(gl,wa,wt);ga=mix(ga,.97,wt);}
  float mm=ss(.35,.65,m);if(mm>.98&&ga<.02)discard;c=mix(c,gl/max(ga,.05),mm);a=mix(1.,ga,mm);}
 c*=mix(.10,1.,uFocus);o=vec4(c,a);if(a<.6)gl_FragDepth=.99999;else gl_FragDepth=gl_FragCoord.z;}`;
  const LAMPS = [[-1.155, 1.36], [.31, 1.98], [.79, 1.88], [-1.455, 1.19]];
  const T = [null, null, null, null], state = { asked: [false, false, false, false] }; let quad = null, blank = null;
  window.Rooms = {
    FLOOR, K, LAMPS,
    programs(program, P) { P.room = program(Shade.HEAD + V, Shade.HEAD + F); },
    load(world, i, then) { if (state.asked[i]) return; state.asked[i] = true; const got = []; ['', 'b'].forEach((s, k) => { const im = new Image(); im.decoding = 'async'; im.src = `rooms/room${i}${s}.webp`; im.decode().then(() => { got[k] = im; if (got[0] && got[1]) { T[i] = got.map(g => world.picture(g)); then(); } }).catch(() => { state.asked[i] = false; }); }); },
    ready: i => !!T[i],
    draw({ gl, P, k }) {
      if (!quad) { quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); const a = []; for (let i = 0; i < 4; i++) { const y0 = i === 3 ? 5.0 : FLOOR[i], y1 = i === 0 ? 40.1 : FLOOR[i - 1], X = 7.4; a.push(-X, y0, X, y0, -X, y1, X, y1); } gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); }
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); const r = k.rooms;
      for (let i = 0; i < 4; i++) { if (r.eyeY !== undefined && Math.abs(FLOOR[i] + 2 - r.eyeY) > r.reach) continue; const t = T[i] || [blank, blank]; P.room({ uA: t[0], uB: t[1], uFloor: FLOOR[i], uRoom: i, uWinOn: k.windows[i], uFire: i === 2 ? 1 : 0, uFlood: i === 3 ? r.flood : 0, uSteam: i === 2 ? r.steam : 0, uRock: r.rock, uFocus: r.focus[i], uSeal: i === 3 ? r.seal : 0, uLampP: [...LAMPS[i], 0, 0] }); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, i * 4, 4); }
      gl.disable(gl.BLEND);
    }
  };
})();
