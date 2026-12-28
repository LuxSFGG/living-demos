/* shade.js - everything the graphics chip is told. All light is added up in plain (linear) amounts and turned into screen colour by film(). */
(() => {
  'use strict';
  const { BX, BY, LX, LY } = Body;
  const COMMON = `precision highp float; precision highp int; precision highp sampler2D;
    uniform vec3 uEye, uSun, uSunCol, uAmb; uniform mat3 uBasis; uniform vec4 uLens; uniform sampler2D uSky, uLeaf, uLight; uniform vec4 uPlot; uniform float uDusk, uGrey, uTime, uSway, uDrive, uSpeed, uDapple;
    vec3 sq(vec3 c){ return c * c; }
    vec3 lit(vec2 p){ return textureLod(uLight, (p - uPlot.xy) * uPlot.zw, 0.0).rgb; }     // all light falling on the table there
    vec3 film(vec3 c){ c *= 1.32; c = c * (1.0 + c * .12) / (1.0 + c * .50); return sqrt(clamp(c, 0.0, 1.0)); }
    vec3 rayOf(vec2 px){ return normalize(uBasis * vec3((px - uLens.xy) / uLens.z, -1)); }
    vec3 grade(vec3 c, float up){          // the same garden at noon, at dusk with the lamps lit, and under a grey sky
      float l = dot(c, vec3(.3, .55, .15)); c = mix(c, vec3(l) * vec3(.62, .70, .80) * .72, uGrey);
      vec3 d = mix(c, vec3(l), .45) * vec3(.075, .115, .26) * (.45 + .55 * smoothstep(-.05, .25, up)) + vec3(.95, .30, .13) * .34 * exp(-pow((up - .045) * 15.0, 2.0)) + mix(vec3(.030, .030, .085), vec3(.035, .070, .27), smoothstep(-.02, .30, up)) * smoothstep(-.12, .05, up); return mix(c, d, uDusk); }
    vec3 skyAt(vec2 q, float lod){ vec2 u = vec2(q.x / 1.9 + .5 + uDrive, (.6 - q.y) / .95); float w = uSpeed * .02; vec3 c;
      float v = clamp(u.y, .004, .996); if (w > .0005) c = (sq(textureLod(uSky, vec2(u.x - w * 1.5, v), lod).rgb) + sq(textureLod(uSky, vec2(u.x - w * .5, v), lod).rgb) + sq(textureLod(uSky, vec2(u.x + w * .5, v), lod).rgb) + sq(textureLod(uSky, vec2(u.x + w * 1.5, v), lod).rgb)) * .25; else c = sq(textureLod(uSky, vec2(u.x, v), lod).rgb);
      return grade(mix(c, vec3(.075, .36, .80), smoothstep(.02, -.5, u.y)), q.y); }
    vec4 drupe(vec3 n){                    // a raspberry: rows of round beads. xyz: how the surface leans, w: how deep the gap is
      float t = acos(clamp(n.y, -1.0, 1.0)) / 3.14159 * 6.0, r = floor(min(t, 5.99)), ft = t - r - .5, k = max(1.0, floor(11.0 * sin((r + .5) / 6.0 * 3.14159) + .5)), a = atan(n.z, n.x), f = fract(a / 6.28318 * k + r * .5) - .5; if (k < 1.5) f = 0.0;
      float q = max(length(n.xz), .05); vec3 u = vec3(-n.z, 0, n.x) / q, v = vec3(n.x * n.y / q, -q, n.z * n.y / q); return vec4(u * f + v * ft, smoothstep(.36, .56, length(vec2(f, ft)))); }
    vec3 env(vec3 r, float lod){           // what shiny things see
      vec3 low = mix(vec3(.80, .56, .22), vec3(.16, .10, .12), uDusk) * mix(1.0, .5, uGrey); vec2 q = r.xy / max(abs(r.z), .35); vec3 c = skyAt(vec2(q.x * .6, clamp(q.y * .5, -.05, 1.1)), lod);
      c = mix(low, c, smoothstep(-.10, .10, r.y)); return c; }`;

  // ---------- shadows, coloured light and leaf shade on anything lying flat ----------
  const GROUND = `uniform vec4 uJ[4], uProf; uniform vec3 uJsig[4], uJglow[4]; uniform vec2 uLean[4]; uniform vec4 uThing[6]; uniform float uLobes, uMelt;
    void ground(vec2 p, out vec3 through, out vec3 focus){
      through = vec3(1); focus = vec3(0); vec2 k = -uSun.xz / uSun.y; vec2 kn = normalize(k), kp = vec2(-kn.y, kn.x);
      for (int i = 0; i < 4; i++) { vec4 j = uJ[i]; if (j.w < .01) continue; vec2 q = (p - j.xy) / j.z; if (dot(q, q) > 16.0) continue; float d = 0.0;
        for (int h = 0; h < 4; h++) { float y = .16 + .37 * float(h), r = i == 0 ? uProf[h] : 1.0 - y * y * .42; vec2 e = q - k * y - uLean[i] * y * y * .5; d = max(d, smoothstep(r + .05 + y * .16, r - .12 - y * .16, length(e))); }
        vec3 T = exp(-uJsig[i] * .95) * .62 + .025; through *= mix(vec3(1), T, d * j.w);
        vec2 e = q - k * .80 - uLean[i] * .55; e = vec2(dot(e, kn), dot(e, kp)); float r = length(e * vec2(.80, 1.05)), a = atan(e.y, e.x), rip = i == 0 ? cos(a * max(uLobes, 5.0) + uLean[0].x * 9.0 + sin(r * 7.0 + uLean[0].y * 8.0)) : 0.0;
        focus += (uJglow[i] * 1.5 + .10) * j.w * (exp(-r * r * 5.0) * (1.0 + .35 * rip) + .75 * exp(-pow((r - .60 - .09 * rip) * 11.0, 2.0)) * smoothstep(-1.3, .5, e.x) + .5 * exp(-pow((r - .27 - .06 * rip) * 17.0, 2.0))); }
      for (int i = 0; i < 6; i++) { vec4 t = uThing[i]; if (t.z < .001) continue; vec2 q = p - t.xy; float s = dot(q, kn), w = t.z; vec2 e = q - kn * clamp(s, 0.0, t.w * length(k)); through *= 1.0 - .62 * smoothstep(w * 1.25, w * .75, length(e)) ; through *= 1.0 - .35 * smoothstep(w * 1.5, w * .8, length(q)); }
      float a = texture(uLeaf, p * .150 + vec2(uSway, uSway * .4)).r, b = texture(uLeaf, p * .105 + vec2(.37 - uSway * .7, uSway)).r; float leaf = smoothstep(.10, .62, a * .55 + b * .55); through *= mix(1.0, .34 + .78 * leaf, uDapple); focus *= .4 + .6 * smoothstep(.1, .6, a + b); }
    // lanterns: warm pools from above once the sun has gone
    vec3 lamps(vec2 p){ return uDusk * vec3(1.0, .53, .20) * (.05 + 1.05 * exp(-dot(p - vec2(-1.4, .3), p - vec2(-1.4, .3)) * .30) + .45 * exp(-dot(p - vec2(2.2, -.6), p - vec2(2.2, -.6)) * .35)); }`;

  const LIGHT = COMMON + GROUND + `uniform vec2 uRes; out vec4 o; void main(){ vec2 q = uPlot.xy + gl_FragCoord.xy / uRes / uPlot.zw; vec3 th, fo; ground(q, th, fo); o = vec4(uAmb + uSunCol * (th * 1.15 + fo) * uSun.y + lamps(q), 1); }`;
  const FULL = `layout(location=0) in vec2 a; void main(){ gl_Position = vec4(a, .9999, 1); }`;
  const BACK = COMMON + `out vec4 o;
    vec3 cloth(vec2 p, float w){ // gingham, filtered so that it never shimmers, soft where it is out of focus
      vec2 q = p * 2.1 + .25, s = abs(fract(q) - .5) - .25; float f = max(w * 2.1, .004); vec2 a = smoothstep(-f, f, s), th = p * 150.0; a = mix(a, vec2(.5), smoothstep(.45, 1.2, f));
      float fine = 1.0 - smoothstep(.0035, .016, w); vec2 weave = .5 + .5 * sin(th); vec3 c = mix(vec3(.84, .80, .72), vec3(.90, .47, .012), (a.x + a.y) * .5);
      float fold = sin(p.x * 1.7 + sin(p.y * 1.3) * 1.4) * .5 + sin(p.y * 2.3 - p.x * .9) * .5; return c * (1.0 - .16 * fine * weave.x * weave.y) * (1.0 + fold * .045); }
    void main(){
      vec3 d = rayOf(gl_FragCoord.xy); vec3 c = vec3(0); float t = d.y < -.0005 ? -uEye.y / d.y : 1e5; vec3 P = uEye + d * t; vec2 q = P.xz; float edge = -4.6 + .05 * abs(sin(q.x * 6.0));
      float w = t / uLens.z * .7 / max(-d.y, .12) , away = max(0.0, length(P - uEye) - 7.6), nearby = max(0.0, 5.2 - length(P - uEye)); float coc = .5 * w + away * away * .006 + away * .012 + nearby * .010; float e = .02 + away * .03;
      float on = d.y < -.0005 ? smoothstep(edge - e, edge + e, q.y) : 0.0;
      if (on < 1.0) c = skyAt(d.xy / -d.z, 0.0);
      if (on > 0.0) { vec3 s = cloth(q, coc) * lit(q);
        s = mix(s, grade(vec3(.92, .93, .80), .1), smoothstep(8.0, 13.0, t) * .30 * (1.0 - uGrey)); c = mix(c, s, on); }
      o = vec4(film(c), 1); }`;

  // ---------- jelly ----------
  const VERT = `precision highp float; precision highp int; precision highp sampler3D; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform sampler3D uLattice; uniform float uSlot; uniform mat4 uCam; uniform vec4 uDent, uPut, uBend; uniform vec3 uPush; uniform vec4 uBall; out vec3 vP, vN, vR;
    void main(){
      vec3 A = uBall.w > 0.0 ? uBall.xyz + aP * uBall.w : aP, P, X, Y, Z;
      if (uBend.w > .5) { float t = A.y / ${BY}, k = t * (.55 + .45 * t), d = (.55 + .9 * t) / ${BY}, w = 1.0 / sqrt(max(.3, 1.0 + uBend.y)); w = mix(1.0, w, min(t * 3.0, 1.0)); P = vec3(A.x * w + uBend.x * k, A.y * (1.0 + uBend.y) - dot(uBend.xz, uBend.xz) * k * .25, A.z * w + uBend.z * k); X = vec3(w, 0, 0); Y = vec3(uBend.x * d, 1.0 + uBend.y, uBend.z * d); Z = vec3(0, 0, w); }      // a small jelly: one leaning, squashing spring
      else { vec3 g = clamp(vec3(A.x / ${BX} * .5 + .5, A.y / ${BY}, A.z / ${BX} * .5 + .5), 0.0, 1.0); vec2 c = vec2((uSlot * ${LX}.0 + .5 + g.x * ${LX - 1}.0) / ${LX * 2}.0, (.5 + g.y * ${LY - 1}.0) / ${LY}.0); float z = .5 + g.z * ${LX - 1}.0;
        P = A + textureLod(uLattice, vec3(c, z / ${LX * 4}.0), 0.0).xyz; X = textureLod(uLattice, vec3(c, (z + ${LX}.0) / ${LX * 4}.0), 0.0).xyz; Y = textureLod(uLattice, vec3(c, (z + ${LX * 2}.0) / ${LX * 4}.0), 0.0).xyz; Z = textureLod(uLattice, vec3(c, (z + ${LX * 3}.0) / ${LX * 4}.0), 0.0).xyz; }
      mat3 co = mat3(cross(Y, Z), cross(Z, X), cross(X, Y)); vec3 nn = normalize(co * aN);
      vec3 e = A - uDent.xyz; float g = exp(-dot(e, e) * 11.0) * uDent.w * smoothstep(0.0, .15, A.y); P += uPush * g * (1.0 - dot(e, e) * 5.0); nn = normalize(nn - uPush * dot(e, nn) * g * 6.0 + e * g * 7.0 * -dot(nn, uPush));   // the dimple under a fingertip
      vP = P * uPut.w + uPut.xyz; vN = nn; vR = A; gl_Position = uCam * vec4(vP, 1); }`;
  const THICK = `precision highp float; in vec3 vP, vN, vR; uniform vec3 uEye; out vec4 o; void main(){ o = vec4(normalize(vN), length(vP - uEye)); }`;
  // inside the mould or not, from its outline: lets a spoon take clean bites
  const BITES = `uniform vec4 uBite[9]; uniform int uBites; uniform sampler2D uWide; uniform vec4 uFlute; uniform float uSquare;
    bool eaten(vec3 p, int but){ for (int i = 0; i < uBites; i++) { if (i == but) continue; vec3 e = p - uBite[i].xyz; if (dot(e, e) < uBite[i].w * uBite[i].w * .955) return true; } return false; }
    bool inMould(vec3 p){ if (p.y < .004 || p.y > ${BY}) return false; vec2 w = texture(uWide, vec2(p.y / ${BY}, .5)).rg; float r = length(p.xz), m = 1.0; if (uFlute.x > 0.0) { float a = atan(p.z, p.x), q = cos((a + uFlute.w * p.y) * uFlute.x * .5); m += uFlute.y * (sqrt(q * q + uFlute.z) - .64); } if (uSquare > 0.0) { vec2 n = abs(p.xz) / max(r, .001); m = pow(pow(n.x, 7.0) + pow(n.y, 7.0), -1.0 / 7.0) * .93; } return r < w.x * m + .022 && r > w.y; }`;
  const JELLY = COMMON + BITES + `in vec3 vP, vN, vR; uniform sampler2D uThick, uBehind; uniform vec2 uRes; uniform mat4 uCam; uniform vec3 uSig, uGlow, uFruitCol, uSigB, uGlowB, uFruitB; uniform float uFront, uBump, uFlat, uInner, uNight; uniform int uFruits, uBowl; uniform vec4 uFruit[8], uPut, uMap, uPlain; uniform vec3 uGaze; uniform float uFace; out vec4 o;
    float hash(vec3 p){ p = fract(p * .3183 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    vec3 seen(vec3 P, float lod){ vec4 q = uCam * vec4(P, 1); vec2 uv = clamp((q.xy / q.w * .5 + .5) * uMap.xy + uMap.zw, .002, .998); return mix(sq(textureLod(uBehind, uv, lod).rgb), uPlain.rgb, uPlain.w); }
    void main(){
      if (uBowl >= 0) { if (!inMould(vR) || eaten(vR, uBowl)) discard; } else if (uBites > 0 && eaten(vR, -1)) discard;
      vec3 V = normalize(vP - uEye), n = normalize(vN); if (uBowl >= 0) { n = -n; vec3 t = vR * 13.0 + float(uBowl) * 3.1; n = normalize(n + .17 * vec3(sin(t.y + 1.7 * sin(t.z)), sin(t.z + 1.4 * sin(t.x * .8)), sin(t.x + 1.6 * sin(t.y * .9))) + .07 * sin(t.zxy * 2.7 + t.yzx)); } if (dot(n, V) > 0.0) n = normalize(n - V * dot(n, V) * 1.02);
      float c = max(-dot(n, V), 0.0), fres = .03 + .97 * pow(1.0 - c, 5.0); vec2 uv = gl_FragCoord.xy / uRes;
      float near = length(vP - uEye), side, floor_ = 0.0; vec3 nb = vec3(0, 0, -1);
      if (uFlat > 0.0) side = uFlat * (.25 + c); else { vec4 b = texture(uThick, uv - n.xy * .012); if (b.w > 30.0) b = texture(uThick, uv); if (b.w > 30.0) side = .35 + 1.7 * c; else { side = max(b.w - near, .03); nb = -normalize(b.xyz + 1e-4); floor_ = step(b.y, -.55); } }
      vec3 R = refract(V, n, 1.0 / 1.33), R2 = refract(V, normalize(n - V * 1.3), 1.0 / 1.33);
      float down = R.y < -.01 ? max(vP.y - uPut.y, 0.0) / -R.y : 40.0, path = min(min(side, down), 2.7 * uPut.w);
      vec3 Q = vP + R * path, out_ = R; if (down > side && floor_ < .5) { out_ = refract(R, normalize(mix(nb, -R, .35)), 1.33); if (dot(out_, out_) < .01) out_ = R; Q += out_ * (out_.y < -.01 ? min(2.4, max(Q.y - .03, 0.0) / -out_.y) : 2.4); }
      float mixB = 1.0 - smoothstep(uFront - .05, uFront + .05, vR.y + .05 * sin(vR.x * 7.0 + vR.z * 5.0) + R.y * path * .25); vec3 sig = mix(uSigB, uSig, mixB), glow = mix(uGlowB, uGlow, mixB), fcol = mix(uFruitB, uFruitCol, mixB);
      vec3 bg = seen(Q, .6 + path * .55); path /= uPut.w; bg *= mix(vec3(1), exp(-sig * .85) * 1.1 + .02, max(max(floor_, smoothstep(.20, .08, vR.y)), smoothstep(.02, .50, side - down))); if (uBowl >= 0) path = path * .9 + .30;
      // fruit caught in the middle, seen through gently bent rays so that it stays whole
      bool eyes = false; float hit = 0.0, best = path * uPut.w; vec3 fn = vec3(0), fc = vec3(0);
      for (int i = 0; i < uFruits; i++) { vec4 F = uFruit[i]; vec3 e = vP - F.xyz; float B = dot(e, R2), D = B * B - dot(e, e) + F.w * F.w; if (D > 0.0) { float t = -B - sqrt(D); bool ey = uFace > .1 && i < 2; if (ey && abs((e.y + R2.y * t) / F.w + .12) > uFace * 1.2 - .1) continue; if ((t > -.02 || (ey && -B + sqrt(D) > 0.0)) && t < best) { eyes = ey; best = max(t, 0.0); fn = (e + R2 * t) / F.w; hit = smoothstep(0.0, .22, D / (F.w * F.w)); fc = ey ? mix(vec3(1.25, 1.12, 1.0), vec3(.004), smoothstep(.80, .84, dot(fn, uGaze))) : fcol; } } }
      if (uBowl >= 0) for (int i = 0; i < uFruits; i++) { vec4 F = uFruit[i]; vec3 e = vP - F.xyz; float r = length(e) / F.w; if (r < 1.0) { float a = atan(e.y, e.x), seeds = smoothstep(.12, .0, abs(r - .72) - .05) * (.5 + .5 * cos(a * 11.0)); fc = mix(mix(fcol * 1.5 + .05, vec3(1.0, .62, .55) * dot(fcol, vec3(.7)) + fcol * .5, smoothstep(.45, .1, r)), fcol * .55, seeds * .7); bg = fc * (uAmb * .75 + uSunCol * .55 + uDusk * vec3(1.0, .62, .34) * .7); path = .04; hit = 1.0; } }
      vec3 L = uSun; float lift = 1.0;
      if (hit > 0.0) { vec4 dr = uBump > .5 && !eyes ? drupe(fn) : vec4(0); vec3 nn = normalize(fn + dr.xyz * 1.25); float l = .26 + .95 * max(dot(nn, L), 0.0) + .30 * max(nn.y, 0.0); vec3 f = fc * l * (1.0 - .72 * dr.w) * (uSunCol * .8 + uAmb * .5 + uDusk * vec3(1.0, .62, .34) * .9) + (1.0 - uBump) * fc * pow(max(dot(fn, -L), 0.0), 2.0) * .9 + .40 * pow(max(dot(reflect(R2, nn), normalize(vec3(-.36, .72, .60))), 0.0), 30.0) * uAmb; bg = mix(bg, f, hit); path = mix(path, best / uPut.w, hit); }
      // how far sunlight has come through the jelly to the place we look at
      vec3 M = (vP + R * min(path, .8) * .45 * uPut.w - uPut.xyz) / uPut.w, el = vec3(1.02, 1.22, 1.02), a = M / el, b = L / el; float A = dot(b, b), B = dot(a, b), C = min(dot(a, a) - 1.0, -.02), sun = (-B + sqrt(max(B * B - A * C, 0.0))) / A;
      vec3 T = exp(-sig * path * 1.0), lit = exp(-sig * sun * .55); float thick = 1.0 - exp(-path * 1.15);
      float far = pow(max(dot(normalize(M - vec3(0, .55, 0)), -normalize(vec3(L.x, .25, L.z))), 0.0), 2.0);     // a clear jelly gathers the light on the side away from the sun
      vec3 deep = mix(vec3(1), exp(-sig * .60) * .9, thick); vec3 S = glow * (uAmb * .26 + uSunCol * lit * (.07 + .74 * far)) * thick * deep * mix(1.0, .62, thick); S += glow * uNight * vec3(1.0, .72, .42) * thick * mix(vec3(1), deep, .55) * (.16 + .62 * exp(-max(M.y, 0.0) * 1.9)) * (.55 + .45 * smoothstep(-.7, .7, dot(normalize(M.xz + 1e-4), vec2(.8, -.6))));
      // a few bubbles
      vec3 cell = (vR + (R * .22)) * 9.0, id = floor(cell), fr = fract(cell) - .5; float hs = hash(id); if (hs > .87) { float r = length(fr - (vec3(hash(id + 3.1), hash(id + 5.7), hash(id + 9.2)) - .5) * .6), z = .05 + .09 * fract(hs * 57.0); float w = fwidth(cell.x) + .02; S += (smoothstep(z + w, z, r) - .8 * smoothstep(z, z - w * 1.5 - .02, r)) * .32 * (uAmb + uSunCol) * glow * step(.02, vR.y); }
      vec3 col = bg * T + S; vec3 r = reflect(V, n); float foot = smoothstep(-.02, .20, vR.y); col *= .55 + .45 * foot; if (uBowl >= 0) col *= mix(.38, 1.16, smoothstep(-.75, .85, n.y));
      col = mix(col, env(r, 4.0) * 1.05, fres * (uBowl >= 0 ? .22 : .85)); 
      // wet highlights: the sun, a white cloud, and the bright horizon
      vec2 q = r.xy / max(abs(r.z), .2); float cloud = smoothstep(.70, .95, dot(r, normalize(vec3(-.42, .74, .52))));
      float spec = pow(max(dot(r, L), 0.0), 260.0) * 5.0 + pow(max(dot(r, normalize(vec3(-.36, .72, .60))), 0.0), 500.0) * 3.2 + cloud * .14; col += (spec * uSunCol * .7 + spec * uDusk * vec3(1.0, .6, .3)) * (1.0 - .35 * uGrey);
      col += glow * (uBowl >= 0 ? .04 : .30) * pow(1.0 - c, 2.5) * (uAmb + uSunCol * .5);
      o = vec4(film(col), 1); }`;

  // ---------- china, copper, silver, wax, fruit ----------
  const THING = `precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uCam, uM; out vec3 vP, vN, vR; void main(){ vec4 p = uM * vec4(aP, 1); vP = p.xyz; vN = mat3(uM) * aN; vR = aP; gl_Position = uCam * p; }`;
  const SOLID = COMMON + `in vec3 vP, vN, vR; uniform int uKind; uniform vec3 uTint, uTintB; uniform vec4 uBand; uniform float uFade, uStain; out vec4 o;
    void main(){
      vec3 V = normalize(vP - uEye), n = normalize(vN); if (dot(n, V) > 0.0) n = -n; float c = max(-dot(n, V), 0.0), f5 = pow(1.0 - c, 5.0); vec3 r = reflect(V, n), col;
      float nl = max(dot(n, uSun), 0.0), sky = .55 + .45 * n.y; vec3 warm = uDusk * vec3(1.0, .56, .22) * (.35 + .5 * max(n.y, 0.0)); float sp = pow(max(dot(r, uSun), 0.0), 180.0) + .6 * pow(max(dot(r, normalize(vec3(-.36, .72, .60))), 0.0), 300.0);
      if (uKind == 0) { vec3 k = uTint; float R = length(vR.xz); vec2 b = abs(vec2(uBand.w > .5 ? R : vR.y) - uBand.xy); float w = fwidth(uBand.w > .5 ? R : vR.y) + .001; k = mix(k, vec3(.025, .10, .42), (1.0 - smoothstep(uBand.z, uBand.z + w * 1.5, min(b.x, b.y)))); if (uBand.w > .5) { k *= 1.0 - .30 * (1.0 - uStain) * smoothstep(1.02, .80, R) * smoothstep(.0, .5, R); if (uStain > 0.0) { vec2 e = vR.xz; float a = atan(e.y, e.x), w1 = sin(e.x * 5.0 + sin(e.y * 4.0) * 1.6), lick = sin(R * 26.0 + a * 1.5 + w1 * 1.4) * .5 + .5, st = smoothstep(.98 + .06 * w1, .55, R) * (.25 + .75 * lick) * smoothstep(-.9, .7, w1 + .5 * sin(a * 3.0)); vec2 g = floor(e * 7.0), h = fract(sin(vec2(dot(g, vec2(127.1, 311.7)), dot(g, vec2(269.5, 183.3)))) * 4375.5); float dr = R < 1.02 ? smoothstep(.17 * h.x, .17 * h.x - .05, length(fract(e * 7.0) - .3 - .4 * h)) * step(.62, h.y) : 0.0; k *= mix(vec3(1), uTintB, clamp(st * .80 + dr, 0.0, 1.0) * uStain); } }
        vec3 own = uAmb * sky + uSunCol * (nl + .10) + warm; col = k * (vP.y < .22 ? lit(vP.xz) * (.50 + .50 * max(n.y, 0.0)) : own); col = mix(col, env(r, 3.0), .03 + .5 * f5) + sp * uSunCol * 1.3; }
      else if (uKind == 1 || uKind == 2) { vec3 F = uTint + (1.0 - uTint) * f5; vec3 e = mix(env(r, 4.0), vec3(.5), .25); float dark = smoothstep(-.6, .5, r.y); float strip = smoothstep(.35, .55, sin(r.x * 5.0 + r.y * 3.0) * .5 + .5); col = F * (e * (.35 + .75 * dark) + strip * .42 * (uAmb + uSunCol * .6 + uDusk * vec3(.9, .7, .5))) + F * sp * 3.0 * (uSunCol + uDusk); col += F * nl * uSunCol * .18 + F * warm * .3; }
      else if (uKind == 3) { float glow = uBand.x * smoothstep(-.25, .22, vR.y); col = uTint * (uAmb * sky + uSunCol * (.45 * nl + .25) + warm) + vec3(1.0, .52, .18) * glow * .9; }
      else { vec3 k = uTint; float seed = 0.0; if (uKind == 4) { float a = atan(vR.z, vR.x) / 6.2832; vec2 g = vec2(a * 13.0 + floor(vR.y * 34.0) * .5, vR.y * 34.0); vec2 e = fract(g) - .5; seed = smoothstep(.26, .12, length(e * vec2(1.0, .7))); k = mix(k, vec3(.95, .62, .16), seed * .8); k = mix(k, vec3(.10, .36, .04), smoothstep(.0, .012, vR.y - .222 - .022 * sin(atan(vR.z, vR.x) * 6.0))); } col = k * (uAmb * sky + uSunCol * (nl * .95 + .12) + warm) ; col = mix(col, env(r, 3.0), .035 + .4 * f5) + sp * uSunCol * .8 * (1.0 - seed); }
      if (uKind != 0) col *= .55 + .45 * smoothstep(0.0, .15, vP.y);
      o = vec4(film(col), 1) * uFade; }`;

  // ---------- bunting, lamps, ants, falling things, flames, the flag: small flat pictures in the world ----------
  const CARD = `precision highp float; layout(location=0) in vec2 a; uniform mat4 uCam; uniform vec4 uAt[48], uHow[48]; uniform vec3 uX, uY; uniform int uSort; out vec2 vU; flat out vec4 vH; out float vD; out vec3 vP;
    void main(){ vec4 p = uAt[gl_InstanceID], h = uHow[gl_InstanceID]; vec2 u = a; vU = u; vH = h; vec3 P;
      if (uSort == 0) { float s = sin(h.z), c = cos(h.z); P = p.xyz + vec3((u.x * c - (u.y - 1.0) * .5 * s * 2.0) * p.w, (u.y - 1.0) * p.w * 1.18 , sin(h.w + u.y) * .12 * p.w); P.y += u.x * s * p.w; }
      else if (uSort == 2) { float s = sin(h.z), c = cos(h.z); vec2 q = vec2(u.x * c - u.y * s, u.x * s + u.y * c) * p.w; P = p.xyz + vec3(q.x, 0, q.y); }
      else if (uSort == 3) { float s = sin(h.z), c = cos(h.z); vec2 q = vec2(u.x * c - u.y * s, (u.x * s + u.y * c)); q.x *= abs(cos(h.w)) * .85 + .15; P = p.xyz + (uX * q.x + uY * q.y) * p.w; }
      else P = p.xyz + uX * u.x * p.w + uY * u.y * p.w * (uSort == 4 ? 2.0 : 1.0);
      vP = P; vec4 q = uCam * vec4(P, 1); vD = q.w; gl_Position = q; }`;
  const CARDF = COMMON + `in vec2 vU; flat in vec4 vH; in float vD; in vec3 vP; uniform int uSort; uniform vec3 uPal[5]; out vec4 o;
    void main(){ vec3 lin = uPal[int(vH.x)]; float w = fwidth(vU.x) + fwidth(vU.y);
      if (uSort == 0) { vec2 u = vec2(abs(vU.x), vU.y * .5 + .5); float d = max(u.x - u.y * .98, u.y - 1.0) , b = .10 + w; float a = 1.0 - smoothstep(-b * .5, b * .5, d); vec3 k = lin * (uAmb * 1.1 + uSunCol * (.62 + .22 * sin(vU.x * 2.0 + vH.w))) ; k = mix(k, k * .6, smoothstep(.86, .98, u.y)); k += lin * uDusk * vec3(.17, .11, .07); o = vec4(film(mix(k, vec3(.9, .93, .85) * (1.0 - uDusk * .9), .16)), 1) * a; }
      else if (uSort == 1) { float r = length(vU), a = smoothstep(1.0, .86, r); vec3 k = vec3(1.0, .66, .26) * (.55 + .5 * smoothstep(.55, .95, r)); float halo = exp(-r * r * 2.0); o = vec4(k * a * vH.y, a * vH.y * .15) * uDusk; }
      else if (uSort == 2) { vec2 p = vU; float leg = abs(p.y - .16 * sign(p.y) * 0.0); vec2 q = p; float body = min(min(length((q - vec2(-.42, 0)) * vec2(1.0, 1.35)) - .27, length((q - vec2(.02, 0)) * vec2(1.0, 1.6)) - .17), length((q - vec2(.38, 0)) * vec2(1.0, 1.1)) - .17); float t = sin(vH.w * 24.0 + sign(p.y)) * .10; float legs = 1.0; for (int i = 0; i < 3; i++) { float x = -.16 + .17 * float(i); float s = i == 1 ? -1.0 : 1.0; vec2 e = vec2(q.x - x - (abs(q.y) * (float(i) - 1.0) * .5) - t * s * sign(q.y) * abs(q.y) * 2.0, 0); legs = min(legs, max(abs(e.x) - .028, abs(q.y) - .55)); } legs = min(legs, max(abs(abs(q.y) - (q.x - .45) * .7) - .02, max(.45 - q.x, q.x - .85)));
        float d = min(body, legs), a = 1.0 - smoothstep(-w * .5, w * .5, d); float sh = .35 * (1.0 - smoothstep(-.05, .35, min(length((q - vec2(.1, .22)) * vec2(.75, 1.3)) - .5, 1.0))); vec3 k = vec3(.055, .018, .012) + .16 * smoothstep(.05, -.12, length((q - vec2(-.46, -.08))) - .1); o = vec4(film(k) * a, max(a, sh)); o *= vH.y; }
      else if (uSort == 3) { float sh = vH.y, d; vec2 p = vU; if (sh < .5) d = max(abs(p.x) - .30, abs(p.y) - .85); else if (sh < 1.5) d = length(p * vec2(1.35, .85)) - .72; else if (sh < 2.5) d = length(p) - .55; else d = max(abs(p.x) - .06, abs(p.y) - 1.0); float a = 1.0 - smoothstep(-w, w, d); vec3 k = lin * (uAmb * 1.2 + uSunCol * (.5 + .4 * abs(sin(vH.w))) + uDusk * .5); if (sh > 2.5) { a *= .42; k = vec3(.75, .82, .9); } o = vec4(film(k), 1) * a; }
      else { vec2 p = vU; float y = p.y * .5 + .5, wob = sin(vH.w * 3.0 + y * 4.0) * .10 * y; p.x += wob + vH.z * y * y; float wd = .34 * sin(min(y * 1.28, 1.0) * 3.14159) * (1.15 - y * .75) + .02; float d = abs(p.x) / wd; float core = smoothstep(1.0, .15, d) * smoothstep(0.0, .06, y) * smoothstep(1.0, .8, y); vec3 k = mix(vec3(1.0, .42, .06), vec3(1.0, .93, .62), smoothstep(.25, .9, core)); k = mix(vec3(.15, .35, 1.0), k, smoothstep(.0, .22, y)); float halo = exp(-dot(vU * vec2(1.0, .7), vU * vec2(1.0, .7)) * 3.2) * .30; o = vec4(k * core * 1.1 + vec3(1.0, .55, .18) * halo, core * .55) * vH.y; } }`;

  window.Shade = { COMMON, LIGHT, FULL, BACK, VERT, THICK, JELLY, THING, SOLID, CARD, CARDF };
})();
