/* disc.js - the picture. One circle, printed in a few flat inks with halftone shading: a drink on its record, a loudspeaker, the round bar
   from above, or a record with a name on it. The drink is a real wave equation on a small grid. The big words are printed here too. */
(() => {
  'use strict';
  const G = 256, R = .925, N = 14;
  const VS = 'layout(location=0) in vec2 a; out vec2 v; void main(){ v = a; gl_Position = vec4(a, 0, 1); }';
  // Everything below measures in page pixels with y down; p is a place on the circle, 1 = its edge.
  const HEAD = `precision highp float; precision highp int; precision highp sampler2D;
    uniform vec2 uC, uLamp, uDot; uniform float uR, uK, uScroll, uFlood, uPhase, uEnergy, uTime; uniform vec4 uRip[6]; uniform float uDark; uniform vec3 uPal[${N * 2}];
    int pal = 0; vec3 C(int i){ return uPal[pal + i]; }
    vec3 pale(){ return dot(C(1), vec3(.3, .6, .1)) < .4 ? C(8) : C(1); }          // the ink that shows on vinyl
    // six rings at most, running out from where the page was touched
    vec2 shove(vec2 P){ vec2 o = vec2(0); for (int i = 0; i < 6; i++) { vec4 q = uRip[i]; if (q.w < .01) continue; vec2 d = P - q.xy; float l = length(d) + 1e-3, f = l - q.z * 640.0, g = exp(-f * f / 4200.0) * q.w * exp(-q.z * 1.9); o += d / l * g * cos(f * .055); }
      vec2 d = P - uC; float l = length(d) + 1e-3; return o + d / l * sin(l * .052 - uPhase) * uEnergy * 2.4 * smoothstep(0.0, uR, l); }
    // halftone: t is how much ink, q the place the dots are stuck to
    float ht(float t, vec2 q){ vec2 a = mat2(.927, .375, -.375, .927) * q * uDot.x; float s = .5 + .25 * (cos(a.x) + cos(a.y)); return smoothstep(s - uDot.y, s + uDot.y, t * 1.24 - .12); }`;
  const SHOW = HEAD + `out vec4 o; uniform vec2 uRes; uniform sampler2D uH, uRing, uLabel; uniform int uKind, uWas, uGarnish, uGarnishWas; uniform float uMorph, uSpin, uPush, uArm, uArmUp, uPair, uServe[18], uSit[18], uBob, uKeeper, uFizz, uFlat; uniform vec4 uFruit; uniform vec3 uGroove;
    float px; vec2 dots;                                                     // device pixels to one circle radius; where the dots sit
    float ink(float d){ return clamp(.5 - d * px, 0.0, 1.0); }
    void cut(inout vec3 c, vec3 n, float d){ c = mix(c, n, ink(d)); }
    void tint(inout vec3 c, vec3 n, float t, float d){ c = mix(c, n, ht(t, dots) * ink(d)); }
    mat2 rot(float a){ return mat2(cos(a), sin(a), -sin(a), cos(a)); }
    float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
    float cap(vec2 p, vec2 a, vec2 b){ vec2 e = b - a, q = p - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0.0, 1.0)); }
    float hash(float n){ return fract(sin(n * 91.7) * 4375.5); }
    float wave(vec2 q){ return texture(uH, q * .5 + .5).r; }
    // cubic smoothing in four reads keeps the printed edges clean when the small grid is stretched
    float smooth_(vec2 u){ u = u * ${G}.0 - .5; vec2 f = fract(u), i = u - f, a = f * f, b = a * f, w0 = (1.0 - 3.0 * f + 3.0 * a - b) / 6.0, w1 = (4.0 - 6.0 * a + 3.0 * b) / 6.0, w3 = b / 6.0, w2 = 1.0 - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, p0 = (i - .5 + w1 / g0) / ${G}.0, p1 = (i + 1.5 + w3 / g1) / ${G}.0;
      return g0.y * (g0.x * texture(uH, p0).r + g1.x * texture(uH, vec2(p1.x, p0.y)).r) + g1.y * (g0.x * texture(uH, vec2(p0.x, p1.y)).r + g1.x * texture(uH, p1).r); }

    // vinyl: grooves, the gaps between tracks, and two blades of lamplight that shiver as it turns
    vec3 vinyl(vec2 p, float named){
      float th = atan(p.y, p.x), r = length(p); r += .0035 * sin(th - uSpin); if (named > 0.0) r += .010 * named * (sin((th - uSpin) * uGroove.x) * .5 + sin((th - uSpin) * uGroove.y + 1.0) * .3 + sin((th - uSpin) * uGroove.z + 2.0) * .2) * smoothstep(.36, .5, r) * smoothstep(1.0, .9, r);
      float n = 62.0, id = floor(r * n), g = .5 + .5 * cos(r * n * 6.28318), gaps = min(min(abs(r - .84), abs(r - .56) + step(named, .5)), abs(r - .70) + step(named, .5)), flat_ = max(smoothstep(.010, .004, gaps), smoothstep(.955, .965, r)); g = mix(g, .75, flat_);
      float la = atan(uLamp.y, uLamp.x), a = th - la + .05 * sin(uSpin * 2.0 + id), h = pow(abs(cos(a)), 14.0) + .55 * pow(abs(cos(a - .62)), 60.0) + .35 * pow(abs(cos(a + .9)), 90.0);
      vec3 c = C(3); float fine = smoothstep(3.0, 6.0, px / n); c = mix(c, C(2), (1.0 - g) * .55 * fine); tint(c, C(9), h * (.42 + .5 * g * (.6 + .4 * hash(id))), -1.0);
      cut(c, C(9), abs(r - .985) - .0035); return c; }

    vec3 garnish(vec3 c, vec2 v, int kind){
      vec2 g = uFruit.xy, s = vec2(wave(g + vec2(.06, 0)) - wave(g - vec2(.06, 0)), wave(g + vec2(0, .06)) - wave(g - vec2(0, .06)));
      vec2 p = rot(uFruit.z + s.x * .12) * (v - g + clamp(s, -.6, .6) * .055), q = rot(uFruit.z) * (v - g - uLamp * .055); float a = atan(p.y, p.x), l = length(p);
      if (kind == 0) { cut(c, C(4), length(q) - .275); cut(c, vec3(.05, .33, .17), l - .27); cut(c, vec3(.80, .92, .60), l - .243); tint(c, vec3(.95, .99, .85), .5 - 2.6 * dot(v - g, uLamp), l - .243); cut(c, vec3(.66, .84, .45), l - .165); float b = 1.0472, k = mod(a, b) - b * .5; vec2 e = l * vec2(cos(k), sin(k)) - vec2(.112, 0); cut(c, vec3(.95, .98, .82), length(e * vec2(1, 2.1)) - .030); }
      else if (kind == 1) { cut(c, C(4), length(q) - .315); cut(c, vec3(1.0, .47, .13), l - .31); tint(c, vec3(1.0, .72, .3), .45 - 1.6 * dot(v - g, uLamp), l - .31); cut(c, vec3(1.0, .90, .78), l - .285); float b = .69813, k = mod(a, b) - b * .5; vec2 e = l * vec2(cos(k), sin(k)); float w = e.x * sin(b * .5) - abs(e.y) * cos(b * .5); cut(c, vec3(.86, .10, .13), max(l - .255, .016 - w)); tint(c, vec3(1.0, .36, .25), .62 - 1.8 * dot(v - g, uLamp), max(l - .255, .026 - w)); }
      else if (kind == 2) { cut(c, C(4), box(q, vec2(.295), .06)); cut(c, vec3(1.0, .86, .58), box(p, vec2(.29), .06)); cut(c, vec3(.93, .66, .28), box(p, vec2(.225), .04)); tint(c, vec3(1.0, .93, .74), .5 - 2.0 * dot(v - g, uLamp), box(p, vec2(.225), .04)); cut(c, vec3(1.0, .97, .86), max(box(p, vec2(.225), .04), abs(p.x + p.y * .9 - .10) - .035)); cut(c, vec3(1.0, .97, .86), max(box(p, vec2(.225), .04), abs(p.x + p.y * .9 + .02) - .012)); }
      else { cut(c, C(4), length(q) - .175); vec2 e = p * vec2(1, -1) - vec2(.17, .20); float st = abs(length(e - vec2(.12, -.16)) - .22) - .012; cut(c, vec3(.45, .80, .35), max(st, p.y + .06 + max(0.0, p.x - .25) * 9.0)); cut(c, vec3(.80, .02, .16), l - .17); tint(c, vec3(.42, .0, .12), .35 + 3.6 * dot(v - g, uLamp), l - .17); cut(c, vec3(1.0, .80, .80), length((p - vec2(-.06, -.07)) * vec2(1, 1.3)) - .034); }
      return c; }

    // the glass from above. v: 1 = its outer edge
    vec3 glass(vec3 c, vec2 v, int kind){
      float keep = px; px *= .60; float r = length(v); vec2 u = v * .5 + .5; float e = 1.6 / ${G}.0; vec2 s = vec2(texture(uH, u + vec2(e, 0)).r - texture(uH, u - vec2(e, 0)).r, texture(uH, u + vec2(0, e)).r - texture(uH, u - vec2(0, e)).r) * 5.0;
      float t = smooth_(u) * 1.5; vec3 k = C(6); 
      float fold = dot(s, uLamp);                                           // slopes that face the lamp are light, the others deep
      tint(k, C(5), .10 - t * .9 + fold * .55 + smoothstep(.45, .95, r) * .55, -1.0); tint(k, C(4), -.55 - t * .8 + fold * .3 + smoothstep(.72, .96, r) * .55, -1.0);
      vec2 b = v + s * .30 - uLamp * .05; float base = abs(length(b) - .66); k = mix(k, C(5), .55 * ink(base - .010)); tint(k, C(7), .42 * smoothstep(.66, .2, length(b)) , -1.0);
      tint(k, C(7), t * 1.1 - .12 - fold * .75, -1.0); cut(k, C(8), (.74 - t + fold * .25) / max(px * .012, 1.0) );
      if (uFizz > .0) for (int i = 0; i < 9; i++) { float f = float(i), life = fract(uTime * (.18 + .1 * hash(f)) + hash(f + 3.0)), a = hash(f + 7.0) * 6.283; vec2 q = vec2(cos(a), sin(a)) * (.2 + .62 * hash(f + 11.0)); float z = .045 * smoothstep(0.0, .5, life); cut(k, C(8), abs(length(v - q) - z) - .006 + step(.93, life)); }
      // the lamp, mirrored: a shade and its bulb. Waves break it.
      float g = 9.0 / ${G}.0; vec2 z = vec2(texture(uH, u + vec2(g, 0)).r - texture(uH, u - vec2(g, 0)).r, texture(uH, u + vec2(0, g)).r - texture(uH, u - vec2(0, g)).r), m = v + uLamp * .46 + clamp(z, -.5, .5) * .22; m = rot(-atan(uLamp.y, uLamp.x)) * m; float w = length(m); tint(k, C(7), .85 * smoothstep(.34, .10, w), -1.0); cut(k, C(8), length(m * vec2(1.25, .78)) - .098); cut(k, vec3(1), length(m * vec2(1.25, .78) + vec2(.012, 0)) - .062);
      k = garnish(k, v, kind);
      vec3 wall = mix(C(3), vec3(1), .36); cut(k, C(4), ${R} - .014 - r); cut(k, wall, ${R} - r); tint(k, vec3(1), .30 - .55 * dot(v, uLamp), ${R} - r); cut(k, mix(C(3), vec3(0), .3), .985 - r);
      vec2 n = v / max(r, .01), lit = -uLamp; float al = acos(clamp(dot(n, lit / length(lit)), -1.0, 1.0)), sideways = n.x * lit.y - n.y * lit.x; cut(k, vec3(1), max(abs(r - .955) - .013, al - .42)); cut(k, vec3(1), max(abs(r - .955) - .013, abs(al - .60 + step(0.0, sideways) * 9.0) - .05)); cut(k, C(8), max(abs(r - .955) - .009, 2.85 - al));
      cut(c, k, r - 1.0); px = keep; return c; }

    // light that has been through the drink, gathered into bright threads by its waves
    void pool(inout vec3 c, vec2 p){ vec2 v = p / .60, q = (v - uLamp * .62) / 1.05; float r = length(q); if (r > 1.0 || length(v) < .98) return; vec2 u = q * .5 + .5; float e = 5.0 / ${G}.0, m = texture(uH, u).r, lap = texture(uH, u + vec2(e, 0)).r + texture(uH, u - vec2(e, 0)).r + texture(uH, u + vec2(0, e)).r + texture(uH, u - vec2(0, e)).r - 4.0 * m;
      float soft = (1.0 - r * r) * 1.5; tint(c, C(4), min(soft, .78), -1.0); tint(c, C(6), (.34 - lap * 2.2) * min(soft, 1.0), -1.0); tint(c, C(8), (-.10 - lap * 2.6) * min(soft * 1.4, 1.0), -1.0); }

    void arm(inout vec3 c, vec2 p){ if (uArm > 1.5) return; vec2 at = vec2(1.0, -.99), d = vec2(-sin(uArm), cos(uArm)), n = vec2(d.y, -d.x), h = at + d * 1.33, h2 = h + (d * .92 - n * .39) * .16; vec2 lift = uLamp * (.045 + .06 * uArmUp);
      for (int i = 0; i < 2; i++) { vec2 q = i == 0 ? p - lift : p; float tube = min(cap(q, at, h) - .017, cap(q, at - d * .16, at - d * .30) - .050); vec2 f = q - mix(h, h2, .5); vec2 a = (h2 - h) / .16; float head = box(vec2(dot(f, a), dot(f, vec2(a.y, -a.x))), vec2(.105, .042), .012), base = length(q - at) - .115;
        if (i == 0) { c = mix(c, C(3) * .5, .75 * ink(min(min(tube, head), base))); } else { cut(c, C(2), base); cut(c, C(9), abs(length(q - at) - .085) - .008); cut(c, pale(), tube); cut(c, C(9), max(tube, dot(q - at, n) + .004)); cut(c, pale(), head); cut(c, C(2), box(vec2(dot(f, a), dot(f, vec2(a.y, -a.x))), vec2(.06, .012), .01)); } } }

    // a loudspeaker as wide as the window
    vec3 cone(vec2 p, out float cover){
      float r = length(p), push = uPush; vec2 n = p / max(r, .001); float to = dot(n, uLamp); cover = ink(r - 1.0); vec3 c = C(11);
      tint(c, C(10), .55 + .5 * to, -1.0); cut(c, C(10), abs(r - .985) - .006); float a = atan(p.y, p.x), b = .7854, q = mod(a + .39, b) - b * .5; vec2 sc = r * vec2(cos(q), sin(q)) - vec2(.955, 0); cut(c, C(10), length(sc) - .020); cut(c, C(11), max(length(sc) - .014, abs(sc.x + sc.y) - .004));
      cut(c, C(10), r - .915); float x = (r - .82) / .085, roll = -to * x; tint(c, C(11), .48 + .62 * roll + .25 * push, abs(x) * .085 - .085); cut(c, C(10), abs(r - .735) - .007);
      float rc = r * (1.0 - .055 * push * smoothstep(.75, .1, r)); float shade = to * .85 + .25 * sin(rc * 46.0) + push * .22 + .30 * uEnergy * sin(rc * 21.0 - uPhase * 2.0); vec3 k = C(10); tint(k, C(11), .34 + .42 * shade, -1.0); float ribs = abs(fract(a * 11.459) - .5) * r; k = mix(k, C(10), .35 * ink(ribs - .012)); cut(c, k, r - .728);
      vec2 cp = p - uLamp * (.05 + .06 * push); vec3 d = C(10); cut(c, d, length(cp) - .27 * (1.0 + .05 * push)); float rr = .26 * (1.0 + .07 * push), z = r / rr; k = C(11); tint(k, C(10), .22 + 1.0 * to * z * z + .3 * z * z, -1.0); cut(c, k, r - rr); cut(c, C(10), abs(r - rr) - .005);
      vec2 hl = p + uLamp * .11; cut(c, mix(C(11), vec3(1), .55), length(hl * vec2(1, 1.2)) - .030); return c; }

    // one person from above: shoulders, arms, head. Faces the middle.
    void person(inout vec3 c, vec2 q, vec3 coat, vec3 hair, float s){ vec2 e = q / s; float sh = length(e * vec2(1.0, 1.75)) - .60, ar = min(cap(e, vec2(.48, -.02), vec2(.30, -.42)), cap(e, vec2(-.48, -.02), vec2(-.30, -.42))) - .13, body = min(sh, ar); vec2 l = uLamp * .3; cut(c, C(2) * .7, (min(length((e - l) * vec2(1.0, 1.75)) - .60, length(e - l * 1.6) - .33)) * s); cut(c, coat, body * s); tint(c, C(3), .15 + 1.1 * dot(e, uLamp), body * s); cut(c, C(3), (length(e - vec2(0, -.02) - l * .35) - .33) * s); cut(c, hair, (length(e) - .32) * s); cut(c, mix(hair, vec3(1), .35), max(abs(length(e + uLamp * .05) - .20) - .022, dot(e, uLamp) + .06) * s); }

    // the round bar, its eighteen stools, the turntable in the middle and the barman
    vec3 bar(vec3 c, vec2 p, out float cover){
      float r = length(p), th = atan(p.y, p.x), step_ = .349066, k = floor(th / step_), a = (k + .5) * step_; int i = int(mod(k + 18.0, 18.0)); cover = 1.0; vec2 l = uLamp;
      cut(c, C(2), length(p - l * .06) - .745);                                                          // shadow of the counter
      vec2 q = rot(1.5708 - a) * (p - .885 * vec2(cos(a), sin(a))), sq = p - l * .05 - .885 * vec2(cos(a), sin(a));
      cut(c, C(2), length(sq) - .083); cut(c, C(3), length(q) - .083); cut(c, C(6), length(q) - .070); tint(c, C(7), .5 - 5.5 * dot(rot(a - 1.5708) * q, l), length(q) - .070); cut(c, C(4), abs(length(q) - .044) - .0025); cut(c, C(4), length(q) - .009);
      // the counter: lacquer with the lamp drawn out along it
      if (r < .76) { cut(c, C(3), r - .735); vec3 w = C(5); float n = dot(p / max(r, .01), l); tint(w, C(4), .42 + .55 * n, -1.0); float ang = abs(atan(p.x * -l.y + p.y * l.x, -dot(p, l))); cut(w, C(8), max(abs(r - .665) - .010, ang - .55 - .1 * uEnergy)); cut(w, C(7), max(abs(r - .640) - .005, ang - .30)); cut(w, C(7), max(abs(r - .665) - .004, abs(ang - 2.5) - .22)); cut(w, C(4), abs(r - .60) - .004); cut(c, w, r - .715);
        vec3 f = C(3); vec2 pl = p / .5; tint(f, C(2), .55 - .45 * dot(p - l * .1, l) * 3.0, -1.0); cut(c, C(3), r - .530); cut(c, f, r - .515); cut(c, C(3), length(p - l * .05) - .335); 
        cut(c, C(1), r - .325); tint(c, C(2), .2 + 1.4 * dot(p, l), r - .325); float keep = px; px *= .30; dots *= 1.0; vec3 v = vinyl(p / .30, 0.0); vec2 lb = p / .30; if (length(lb) < .60) v = texture(uLabel, lb / .60 * .5 + .5).rgb; cut(v, C(3), length(lb) - .03); cut(c, v, length(p / .30) - 1.0); px = keep; }
      if (r > .45 && r < .80) for (int j = 0; j < 18; j++) { if (uServe[j] < .01) continue; float b = (float(j) + .5) * step_; vec2 g = p - .625 * vec2(cos(b), sin(b)); float d = length(g), z = .052 * uServe[j]; if (d > .16) continue; cut(c, C(4), length(g - l * .035) - z); vec3 k = C(6); cut(k, C(7), abs(d / z - fract(uTime * 1.1 + float(j) * .37)) * z - .0035); cut(k, C(8), length(g + l * .020) - .010); cut(c, vec3(1), d - z); cut(c, k, d - z * .84); }
      if (uSit[i] > .01) { float up = 1.0 - uSit[i]; vec2 e = q + vec2(.012 * sin(uBob + float(i) * 2.1), -up * .30 + .010 * cos(uBob * 2.0 + float(i))); int w = (i * 3) % 5; person(c, e, w == 0 ? vec3(.96, .33, .24) : w == 1 ? vec3(.16, .36, .85) : w == 2 ? vec3(1.0, .82, .30) : w == 3 ? vec3(.98, .93, .86) : vec3(.10, .55, .50), w == 1 ? vec3(.95, .72, .36) : w == 0 ? vec3(.10, .05, .05) : w == 2 ? vec3(.45, .16, .07) : w == 3 ? vec3(.80, .30, .12) : vec3(.62, .60, .58), .165 * smoothstep(0.0, .3, uSit[i])); }
      { vec2 e = rot(-1.5708 - uKeeper) * (p - .420 * vec2(cos(uKeeper), sin(uKeeper))); person(c, e, vec3(.98, .96, .90), vec3(.13, .07, .06), .155); cut(c, vec3(.86, .10, .13), box(e - vec2(0, -.062), vec2(.020, .009), .003)); }
      return c; }

    void main(){
      vec2 P = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uK, Q = P - shove(P), e = Q - uC, p = e / uR; float l = length(e), r = l / uR; px = uR * uK; pal = l < uFlood ? 0 : ${N}; int kind = r < uMorph ? uKind : uWas; int gar = pal == 0 ? uGarnish : uGarnishWas;
      vec2 page = Q + vec2(0, uScroll); dots = page;
      // paper: the lamp's pool of light, and rings of sound going out from the circle
      float w = .5 + .5 * sin(l * .062 - uPhase), far = exp(-max(l - uR, 0.0) / 560.0) * uFlat; vec3 c = C(0); tint(c, C(12), w * w * w * (.34 + .55 * uEnergy) * far, -1.0); tint(c, C(13), (1.0 - w) * (1.0 - w) * (.20 + .5 * uEnergy) * far + .30 * smoothstep(1.55, .7, length(p + uLamp * .35)), -1.0);
      dots = e; bool hole = kind == 1;
      if (hole) { vec2 q = p; if (uPair > 0.0) q = vec2(abs(e.x) - uPair, e.y) / uR; float cover = 0.0; if (length(q) < 1.02) { vec3 k = cone(q, cover); c = mix(c, k, cover); } }
      else if (kind == 2) { float cover = 0.0; if (r < 1.12) c = bar(c, p, cover); }
      else { cut(c, C(2), cap(p, vec2(0), uLamp * .13) - 1.0);
        if (kind == 0) { if (r < 1.01) { vec3 k = vinyl(p, 0.0); cut(k, C(3) * .45, cap(p, vec2(0), uLamp * .16) - .60); pool(k, p); float a = atan(p.y, p.x) - uSpin; vec2 t = vec2(fract(a / 6.283185), (.775 - r) / .125); if (t.y > 0.0 && t.y < 1.0) { float m = textureGrad(uRing, vec2(t.x, t.y), vec2(1.0 / (6.283 * r * px), 0), vec2(0, 1.0 / (.125 * px))).r; k = mix(mix(k, C(3), .76 * smoothstep(0.0, .08, t.y) * smoothstep(1.0, .92, t.y)), pale(), m); } cut(c, k, r - 1.0); }
          if (r < .62) c = glass(c, p / .60, gar); }
        else { if (r < 1.01) { vec3 k = vinyl(p, 1.0); vec2 q = rot(-uSpin) * p; if (r < .42) { k = mix(k, texture(uLabel, q / .40 * .5 + .5).rgb, ink(r - .40)); } cut(k, C(0), r - .022); cut(k, C(3), abs(r - .024) - .004); cut(c, k, r - 1.0); } }
        arm(c, p); }
      // the edge of a change travels as a printed ring
      cut(c, C(1), (abs(l - uFlood) - 5.0) / uR); cut(c, C(8), (abs(r - uMorph) - .012));
      c *= 1.0 - uDark * (.42 + .40 * smoothstep(.35, 1.5, length(p + uLamp * .12)));
      o = vec4(c, 1); }`;
  // big words: a thick printed letter with its side falling away from the lamp
  const WORDV = HEAD + `layout(location=0) in vec2 a; uniform vec4 uRect; uniform vec2 uWin; out vec2 vP; out vec2 vQ; void main(){ vQ = uRect.xy + (a * .5 + .5) * uRect.zw; vP = vQ; gl_Position = vec4(vQ / uWin * vec2(2, -2) + vec2(-1, 1), 0, 1); }`;
  const WORDF = HEAD + `in vec2 vP, vQ; out vec4 o; uniform vec4 uRect, uCell; uniform sampler2D uType; uniform float uDeep, uLip;
    float at(vec2 P){ vec2 u = (P - uRect.xy) / uRect.zw; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return 0.0; return texture(uType, uCell.xy + u * uCell.zw).r; }
    void main(){ vec2 P = vP - shove(vP) * 1.5; pal = length(vP - uC) < uFlood ? 0 : ${N}; vec2 d = normalize(uLamp) * uDeep / 9.0; float s = 0.0; for (int i = 1; i < 10; i++) s = max(s, at(P - d * float(i))); float f = at(P); vec3 c = mix(C(2) * (1.0 - .6 * uDark), mix(C(1), pale(), uDark), f); float a = max(f, s);
      if (uLip > 0.0) a *= 1.0 - ht(1.15 - (vP.y - uLip) / 15.0, vP); if (a < .004) discard; o = vec4(c * a, a); }`;
  const WAVE = `precision highp float; precision highp sampler2D; in vec2 v; out vec4 o; uniform sampler2D uH; uniform vec4 uNote[4]; uniform vec4 uDip; uniform float uKeep; const float R = ${R};
    float at(vec2 p, float here){ return length(p) > R ? here : texture(uH, p * .5 + .5).r; }
    void main(){ float d = 2.0 / ${G}.0; vec2 s = texture(uH, v * .5 + .5).rg; float r = length(v); if (r > R + d) { o = vec4(0); return; }
      vec2 e1 = vec2(d, 0), e2 = vec2(0, d), e3 = vec2(d, d), e4 = vec2(d, -d);      // nine points, so waves run round rather than square
      float lap = (4.0 * (at(v + e1, s.r) + at(v - e1, s.r) + at(v + e2, s.r) + at(v - e2, s.r)) + at(v + e3, s.r) + at(v - e3, s.r) + at(v + e4, s.r) + at(v - e4, s.r) - 20.0 * s.r) / 6.0, f = 0.0, th = atan(v.y, v.x);
      for (int i = 0; i < 4; i++) { vec4 n = uNote[i]; if (n.x < .001) continue; float c = 6.2831853 / n.z, q = mod(th + n.w, c) - c * .5; vec2 e = r * vec2(cos(q), sin(q)) - vec2(.80, 0); f += n.x * sin(n.y) * exp(-dot(e, e) * 800.0); }   // strength, phase now, petals, turn
      vec2 e = v - uDip.xy; { float q = dot(e, e) / uDip.w; f += uDip.z * (1.0 - q) * exp(-q); }
      float h = s.r + (s.r - s.g) * uKeep * (1.0 - .16 * smoothstep(.82, R, r)) + .25 * lap - .0011 * s.r + f; o = vec4(clamp(h, -3.0, 3.0), s.r, 0, 1); }`;

  window.Disc = async function Disc(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'default' });
    if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
    // compile without holding the page up
    const par = gl.getExtension('KHR_parallel_shader_compile'), make = (vs, fs) => { const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); gl.attachShader(p, s); return s; }); gl.linkProgram(p); return { p, sh, u: {} }; };
    const wave = make(VS, WAVE), show = make(VS, SHOW), word = make(WORDV, WORDF), all = [wave, show, word];
    if (par) while (!all.every(q => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 16));
    const kinds = { [gl.FLOAT]: 'uniform1fv', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv', [gl.INT]: 'uniform1i', [gl.SAMPLER_2D]: 'uniform1i' };
    for (const q of all) { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(q.sh.map(s => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(q.p)); const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const f = gl.getActiveUniform(q.p, i), k = f.name.replace('[0]', ''), at = gl.getUniformLocation(q.p, f.name), fn = kinds[f.type]; q.u[k] = fn === 'uniform1i' ? v => gl.uniform1i(at, v) : v => gl[fn](at, typeof v === 'number' ? [v] : v); } q.set = o => { for (const k in o) if (q.u[k]) q.u[k](o[k]); }; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const texture = (unit, wrap, min) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
    const grid = [0, 1].map(() => { const t = texture(0), f = gl.createFramebuffer(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, G, G); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f }; });
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return null;
    texture(1, gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); texture(2, 0, gl.LINEAR_MIPMAP_LINEAR); texture(3, 0, gl.LINEAR_MIPMAP_LINEAR); for (const u of [1, 2, 3]) { gl.activeTexture(gl.TEXTURE0 + u); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0])); }
    const send = (unit, cv, mono) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, mono ? gl.R8 : gl.RGBA8, mono ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); };
    const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

    // what the picture needs to know; the director (bar.js) writes here
    const V = { w: 1, h: 1, dpr: 1, cx: 200, cy: 400, r: 200, lamp: [.62, .78], scroll: 0, flood: 1e5, phase: 0, energy: 0, time: 0, kind: 0, was: 0, morph: 9, garnish: 0, garnishWas: 0, spin: 0, push: 0, arm: 1.2, armUp: 0, pair: 0, serve: new Float32Array(18), sit: new Float32Array(18), bob: 0, keeper: 1.2, fizz: 0, flat: 1, dark: 0, fruit: [-.36, .34, .4, 0], groove: [5, 9, 14], pal: new Float32Array(N * 6), rip: [] };
    let cur = 0, words = [], lips = null;

    function step(notes, dip, keep) { gl.disable(gl.BLEND); gl.useProgram(wave.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grid[cur].t); gl.bindFramebuffer(gl.FRAMEBUFFER, grid[1 - cur].f); gl.viewport(0, 0, G, G); wave.set({ uH: 0, uNote: notes, uDip: dip, uKeep: keep }); quad(); cur = 1 - cur; }

    function ringText(s) { const w = 2048, h = 96, [c, g] = sheet(w, h); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; const one = s.toUpperCase() + '  ·  '; g.font = `400 62px Dela, 'Arial Black', sans-serif`; const l = g.measureText(one).width || 1, n = Math.max(1, Math.round(w * 1.9 / l)), k = w / (l * n); g.textBaseline = 'middle'; g.setTransform(k, 0, 0, 1, 0, 0); g.fillText(one.repeat(n), 0, h / 2 + 3); send(1, c, true); }
    // the label in the middle of a record
    function label(o) { const S = 512, [c, g] = sheet(S, S), F = (px, f) => `400 ${px}px ${f || 'Dela'}, 'Arial Black', sans-serif`; g.fillStyle = o.paper; g.fillRect(0, 0, S, S); g.fillStyle = o.band; g.fillRect(0, S * .5, S, S * .5); g.textAlign = 'center'; g.textBaseline = 'middle'; const fit = (t, y, px, w, col, f) => { g.fillStyle = col; let s = px; do { g.font = F(s, f); s -= 3; } while (g.measureText(t).width > w && s > 12); g.fillText(t, S / 2, y); };
      if (o.big) { fit(o.big, S * .33, 150, S * .80, o.ink); fit(o.small, S * .68, 56, S * .82, o.paper); } else { fit(o.name, S * .335, 108, S * .84, o.ink); fit(o.side, S * .62, 58, S * .74, o.paper); fit(o.drink, S * .745, 44, S * .66, o.paper); g.fillStyle = o.ink; fit('Standing Wave', S * .16, 32, S * .5, o.ink); }
      send(2, c, false); }

    // ---------- the big words: each printed once into a sheet, then laid where the page has them ----------
    // a drink's name stays under the record until its own words have gone by
    const head = (el, b) => { const h = el.closest('.row,.rules li'); if (!h) return {}; const r = h.getBoundingClientRect(), e = el.getBoundingClientRect(); return { off: b.top - e.top, tall: e.height, end: r.bottom + scrollY }; };
    function measure() {
      const list = []; for (const el of document.querySelectorAll('.ink')) { const cs = getComputedStyle(el), size = parseFloat(cs.fontSize), ls = parseFloat(cs.letterSpacing) || 0, n = el.firstChild; if (!n || n.nodeType !== 3) continue; for (const m of n.data.matchAll(/\S+/g)) { const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length); const b = r.getBoundingClientRect(); if (b.width < 2) continue; list.push({ t: m[0], size, ls, x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height, under: el.closest('.scene .under'), ...head(el, b) }); } }
      const [tc, tg] = sheet(8, 8); tg.font = '400 100px Dela'; const tm = tg.measureText('Hg'), asc = (tm.fontBoundingBoxAscent || 88) / 100, K = Math.min(2, Math.max(1, V.dpr)), W = 2048; let x = 0, y = 0, row = 0, k = K; const place = () => { x = y = row = 0; for (const q of list) { q.m = Math.ceil(q.size * .16) + 14; q.pw = Math.ceil((q.w + q.m * 2) * k); q.ph = Math.ceil((q.size * 1.36 + q.m * 2) * k); if (x + q.pw > W) { x = 0; y += row; row = 0; } q.px = x; q.py = y; x += q.pw; row = Math.max(row, q.ph); } return y + row; };
      let H = place(); while (H > 2048) { k *= .85; H = place(); } const [c, g] = sheet(W, Math.max(4, H)); g.fillStyle = '#000'; g.fillRect(0, 0, W, c.height); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
      for (const q of list) { g.font = `400 ${q.size * k}px Dela, 'Arial Black', sans-serif`; let nat = 0; const chars = [...q.t]; if ('letterSpacing' in g) { g.letterSpacing = q.ls * k + 'px'; nat = g.measureText(q.t).width; } const s = nat ? q.w * k / nat : 1, base = asc * q.size; g.save(); g.translate(q.px + q.m * k, q.py + q.m * k + base * k); g.scale(s, 1); if (nat) g.fillText(q.t, 0, 0); else { let cx = 0; for (const ch of chars) { g.fillText(ch, cx, 0); cx += g.measureText(ch).width + q.ls * k; } } g.restore(); q.cell = [q.px / W, q.py / c.height, q.pw / W, q.ph / c.height]; q.top = q.y + (q.h - q.h) - q.m; q.rw = q.pw / k; q.rh = q.ph / k; }
      send(3, c, true); words = list;
    }

    function draw() {
      const W = canvas.width, H = canvas.height, K = W / V.w, pitch = Math.max(4.4, 6.2 / K), rip = new Float32Array(24); V.rip.slice(-6).forEach((q, i) => rip.set(q, i * 4));
      const base = { uC: [V.cx, V.cy], uR: V.r, uK: K, uLamp: V.lamp, uDot: [6.28318 / pitch, Math.min(.30, 1.15 / (pitch * K))], uScroll: V.scroll % (pitch * 400), uFlood: V.flood, uPhase: V.phase, uEnergy: V.energy, uDark: V.dark, uTime: V.time, uRip: rip, uPal: V.pal };
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.useProgram(show.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grid[cur].t);
      show.set({ ...base, uRes: [W, H], uH: 0, uRing: 1, uLabel: 2, uKind: V.kind, uWas: V.was, uGarnish: V.garnish, uGarnishWas: V.garnishWas, uMorph: V.morph, uSpin: V.spin % 6.283185, uPush: V.push, uArm: V.arm, uArmUp: V.armUp, uPair: V.pair, uServe: V.serve, uSit: V.sit, uBob: V.bob, uKeeper: V.keeper, uFizz: V.fizz, uFlat: V.flat, uFruit: V.fruit, uGroove: V.groove }); quad();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(word.p); let set = false;
      for (const q of words) { const lip = q.under && q.under._lip || 0; let y = q.top - V.scroll; if (lip && q.end) y = Math.max(y, Math.min(lip + 20, q.end - V.scroll - q.tall - 62) + q.off - q.m); if (y > V.h + 20 || y + q.rh < -20 || (lip && y + q.rh < lip)) continue; if (!set) { word.set({ ...base, uWin: [V.w, V.h], uType: 3 }); set = true; } word.set({ uRect: [q.x - q.m, y, q.rw, q.rh], uCell: q.cell, uDeep: Math.min(13, 3 + q.size * .085), uLip: lip }); quad(); }
    }
    return { gl, V, step, draw, measure, ringText, label, N, resize(w, h, d) { V.w = w; V.h = h; V.dpr = d; }, get words() { return words; } };
  };
})();
