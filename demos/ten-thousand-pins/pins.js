/* Ten Thousand Pins: every dot is a small weight on a spring, moved on the graphics chip. The first 10,000 are the drawing;
   the rest of the pot writes the headlines. skin.js draws the body they are on. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id), root = document.documentElement, all = s => [...document.querySelectorAll(s)];
  const stage = $('stage'), hint = $('hint'), ruler = $('ruler'), PIECE = 10000, LET = 2800, N = PIECE + LET, RATE = 80, MINE = 600;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  // name, number, where its skin lies (pan), its mole, what the mole says
  const PIECES = { moth: { name: 'Moth', max: 20, k: 0, on: 'Between the shoulder blades', pan: [0, 0], mole: [.70, .70] }, snake: { name: 'Knot', max: 14, k: 1, on: 'Left forearm', pan: [3.1, -4.2], mole: [-.72, .52] }, ammonite: { name: 'Ammonite', max: 16, k: 2, on: 'Right shoulder', pan: [-3.4, 1.6], mole: [.80, -.52] }, dahlia: { name: 'Dahlia', max: 14, k: 3, on: 'Elbow', pan: [5.0, -1.5], mole: [.74, .66] } };
  // skin, text on the page, ink as it sits in that skin, dot weight, share of dots kept
  const TONES = [
    ['#ecc8ac', '#1b0f0a', '#17100f', 1.00, 1.00], ['#d6a27c', '#170c07', '#140d0c', 1.00, 1.00], ['#b9805c', '#120804', '#120b0a', 1.04, 1.00],
    ['#8a5638', '#fff0e4', '#0f0908', 1.10, .95], ['#633a26', '#f9e8da', '#0b0605', 1.17, .90], ['#4d2c1c', '#f3dcc9', '#060303', 1.24, .85]];
  const S = { piece: 'moth', cm: 20, tone: 2, heal: 2, scene: 'open', mine: 0 };
  let engine = null; const most = () => PIECES[S.piece].max;                 // every piece has its own largest size

  // ---------- designs: packed dots, loaded when wanted ----------
  const decoded = {};
  function dots(name) {
    if (decoded[name]) return Promise.resolve(decoded[name]);
    const ready = () => { const b = atob(INK[name]), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); INK[name] = 0; return decoded[name] = new Uint32Array(a.buffer); };
    if (window.INK && INK[name]) return Promise.resolve(ready());
    return new Promise((yes, no) => { const s = document.createElement('script'); s.src = `ink/${name}.js`; s.onload = () => yes(ready()); s.onerror = no; document.head.append(s); });
  }
  const count = () => Math.round(PIECE * (S.cm / most()) ** 2 * TONES[S.tone][4] / 50) * 50;
  const col = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

  // ---------- a word, or a headline as the browser has laid it out, turned into dots ----------
  function letters(el, text, width, height, tight) {
    const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true }), k = 1.5; let w, h;
    if (el) { const r = el.getBoundingClientRect(), st = getComputedStyle(el); w = r.width + 8; h = r.height + 8; cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); x.scale(k, k); x.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; const m = x.measureText('Hg'), up = m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent), g = document.createRange(), tw = document.createTreeWalker(el, 4);
      for (let n; n = tw.nextNode();) for (let i = 0; i < n.data.length; i++) { if (!n.data[i].trim()) continue; g.setStart(n, i); g.setEnd(n, i + 1); const b = g.getBoundingClientRect(); x.fillText(n.data[i], b.left - r.left + 4, b.top - r.top + 4 + b.height * up); }
    } else { x.font = '700 100px Gotisch, serif'; const s = Math.min(100, height, 100 * width / x.measureText(text).width); w = tight ? x.measureText(text).width * s / 100 + 6 : width; h = s * 1.25; cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); x.scale(k, k); x.font = `700 ${s}px Gotisch, serif`; x.textAlign = 'center'; x.fillText(text, w / 2, s * .92); }
    const W = cv.width, H = cv.height, d = x.getImageData(0, 0, W, H).data; let area = 0; for (let i = 3; i < d.length; i += 4) area += d[i] > 110; cv.width = 0; const out = [], gap = Math.max(1.6, Math.sqrt(area / LET * 1.18)); let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let y = gap * .5, row = 0; y < H; y += gap * .866, row++) for (let X = (row % 2) * gap * .5; X < W; X += gap) { const a = X + (rnd() - .5) * gap * .35, b = y + (rnd() - .5) * gap * .35; if (d[(Math.min(H - 1, b | 0) * W + Math.min(W - 1, a | 0)) * 4 + 3] > 110) out.push([a / W, b / H]); }
    for (let i = out.length; i-- > 1;) { const j = rnd() * (i + 1) | 0; [out[i], out[j]] = [out[j], out[i]]; } if (!out.length) out.push([.5, .5]);
    const data = new Uint32Array(LET); for (let i = 0; i < LET; i++) { const p = out[i % out.length]; data[i] = Math.round(p[0] * 4095) | Math.round(p[1] * 4095) << 12; } return { data, hw: w / 2, hh: h / 2, r: gap / k * .66 };
  }

  // ---------- the moving version ----------
  function moving(still) {                             // still: reduced motion. Same body, same dots, but everything is simply there
    const canvas = $('ink'), gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) return null;
    root.classList.add('live'); const K = Skin(gl), T2 = K.T2;
    const HOME = `precision highp float; ${K.HASH} ${K.BODY}
      uniform float uScale, uLife, uCount, uFly; uniform vec3 uAway; uniform int uFrom, uTo; uniform vec4 uHead, uHeadOld; uniform vec3 uPot;
      vec2 at(uint d){ return vec2(float(d & 4095u), float((d >> 12) & 4095u)) / 2047.5 - 1.0; }
      vec2 place(uint d, int k, float id){                      // where a dot belongs, and how each drawing moves when it is woken
        if (id >= ${PIECE}.0) return vec2(0); if (id >= uCount) { float a = hash(id) * 6.283, r = sqrt(hash(id + 7.0)); return uPot.xy + vec2(cos(a), sin(a)) * r * uPot.z; }
        vec2 q = at(d); float part = float(d >> 28) / 15.0;
        if (k == 0) { if (part > .1) { float a = uLife * (.55 - .55 * cos(uTime * (7.0 + 9.0 * uFly) - part * .9)); float z = abs(q.x) * sin(a); q.x *= cos(a); q = vec2(q.x, q.y + .1) * (1.0 + z * .16) - vec2(0, .1 + z * .10); } }
        else if (k == 1) q += uLife * (.030 + .05 * uFly) * vec2(sin(part * 19.0 - uTime * 5.0), cos(part * 23.0 - uTime * 4.2));
        else if (k == 2) { vec2 c = vec2(.09, .03); float a = uLife * .30 * sin(uTime * 2.2) * (1.35 - part) + uFly * 9.0; q = c + mat2(cos(a), sin(a), -sin(a), cos(a)) * (q - c); }
        else q *= 1.0 + uLife * .13 * sin(uTime * 4.0 - part * 5.0) * (.35 + part) + uFly * part * .5;
        if (uFly < .001) return uMid + wrap(q * uScale) * uHalf; float c = cos(uAway.z), s = sin(uAway.z); return uMid + uAway.xy + mat2(c, s, -s, c) * q * (uScale + .22 * uFly) * uHalf; }`;
    const move = Live.program(gl, HOME + `
      layout(location=0) in vec4 aS; layout(location=1) in uint aOld; layout(location=2) in uint aNew;
      uniform float uDt, uSnap, uSwap, uSwapH, uReach, uOn, uSlideP, uSlideH; uniform vec2 uP, uV; uniform vec3 uTap; out vec4 vS;
      void main(){
        float id = float(gl_VertexID), h = hash(id); bool word = id >= ${PIECE}.0; vec2 p = aS.xy + vec2(0, word ? uSlideH : uSlideP), v = aS.zw, dest; float loose, stiff = 1.0;
        if (word) { vec2 to = at(aNew); bool drop = uHeadOld.w < 12.0; float turn = drop ? (to.x * .39 + to.y * .11 + .5) * .74 + h * .05 : h * .45;      // out of a drop of ink, left to right, or out of the word before
          dest = uSwapH > turn ? uHead.xy + to * uHead.zw : drop ? uHeadOld.xy + vec2(cos(h * 6283.0), sin(h * 6283.0)) * sqrt(hash(id + 5.0)) * uHeadOld.w : uHeadOld.xy + at(aOld) * uHeadOld.zw; loose = drop ? 0.0 : max(0.0, 1.0 - uSwapH * 1.4) * step(.0001, uSwapH); stiff = drop ? 3.4 : 1.6; }
        else { dest = uSwap > h * .12 + .28 * (1.0 + sin(atan(aS.y - uMid.y, aS.x - uMid.x) + 1.0)) ? place(aNew, uTo, id) : place(aOld, uFrom, id); loose = max(0.0, 1.0 - uSwap) * step(.0001, uSwap); if (id >= uCount) stiff = .22 + .5 * h; }
        float k = (46.0 + 46.0 * h) * stiff; vec2 a = k * (dest - p) - 1.15 * sqrt(k) * v;
        vec2 w = p / uHalf * 5.0; a += loose * uHalf * 13.0 * vec2(sin(w.y * 1.7 + uTime * 2.0) + .5 * cos(w.y * 3.1 + w.x), sin(w.x * 1.5 - uTime * 2.0) + .5 * cos(w.x * 2.9 - w.y));
        float reach = word ? min(uReach, 34.0) : uReach; vec2 d = p - uP; float r = length(d) + .01, g = uOn * exp(-r * r / (reach * reach)) * (id >= uCount && !word ? .3 : 1.0);
        a += d / r * g * reach * 150.0 * (.55 + h) + uV * g * 13.0;
        d = p - uTap.xy; r = length(d) + .01; v += d / r * uTap.z * exp(-r * r / (reach * reach * 4.0)) * reach * (8.0 + 14.0 * h);
        v += a * uDt; v *= min(1.0, 5200.0 / (length(v) + 1.0)); p += v * uDt; if (uSnap > .5) { p = dest; v = vec2(0); } vS = vec4(p, v);
      }`, `precision highp float; out vec4 o; void main(){ o = vec4(0); }`, ['vS']);
    const PAINT = `uniform vec4 uBlack; uniform vec3 uInk, uPale, uLight; uniform float uDpr, uSoft; float inBlack(vec2 p){ return smoothstep(.50, .80, (p.y - uBlack.x) / uBlack.y); }
      vec3 tint(vec2 p, float raise){ vec2 n = slope((p - uMid) / uHalf); vec3 L = normalize(uLight); float l = clamp(dot(normalize(vec3(-n, 1)), L) / L.z, .3, 1.6); return mix(uInk * (.75 + .3 * l) + vec3(.050, .045, .045) * max(0.0, l - .75) * (1.0 - raise), uPale, inBlack(p)); }`;
    const DOT = `precision highp float; in float vR; in vec4 vC; uniform float uSoft; out vec4 o; void main(){ float d = length(gl_PointCoord - .5) * (2.0 * vR + 1.5 + 2.0 * uSoft); float a = clamp((vR + .5 + uSoft - d) / (1.0 + 2.0 * uSoft), 0.0, 1.0) * vC.a; o = vec4(vC.rgb * a, a); }`;
    const show = Live.program(gl, HOME + PAINT + `
      layout(location=0) in vec4 aS; layout(location=1) in uint aOld; layout(location=2) in uint aNew;
      uniform float uDot, uDotH, uWordA, uSwap, uCover, uPass, uHeal, uAge, uBand; out float vR; out vec4 vC;
      void main(){ float id = float(gl_VertexID); bool word = id >= ${PIECE}.0; vec2 p = aS.xy; float a = .96, r;
        float lift = clamp(length(aS.zw) / 1100.0, 0.0, 1.0); if (!word) lift = max(lift, uFly * 1.6);
        if (word) { r = uDotH; a *= uWordA * (uCover < 0.0 ? smoothstep(uBand - 6.0, uBand + 20.0, p.y) : smoothstep(uCover - 14.0, uCover + 6.0, p.y)); }
        else { if (uFly < .001 && uBand > 0.0 && abs(uBand - 72.0) > 1.0) a *= mix(1.0, smoothstep(uBand - 4.0, uBand + 30.0, p.y), inBlack(p)); float size = mix(float((aOld >> 24) & 15u), float((aNew >> 24) & 15u), smoothstep(.2, 1.0, uSwap)) / 15.0; r = uDot * (.95 + .95 * size) * (1.0 + .38 * uAge + .5 * uFly); if (uAge > 0.0) { a *= 1.0 - .20 * uAge; p += (vec2(hash(id), hash(id + 3.0)) - .5) * uAge * uDot * 1.6; } if (id >= uCount) { r = mix(r, uPot.z * .11, smoothstep(uPot.z * 3.0, uPot.z, distance(p, uPot.xy))); a *= .9; }
          if (uHeal > .01) { vec2 q = at(aNew) * 3.4; float flake = hash(floor(q.x + sin(q.y * 1.7)) * 7.0 + floor(q.y + sin(q.x * 1.3)) * 31.0); a *= 1.0 - uHeal * .55 * smoothstep(.55, .75, flake); } }
        r *= uDpr; if (uPass < .5) { p += vec2(.55, .85) * lift * min(uHalf * .34, 70.0); a = .22 * lift * uWordA * step(.02, lift); if (!word) a = .24 * smoothstep(.03, .3, lift) * (1.0 - .74 * min(uFly, 1.0)); r *= 1.3 + lift; vC = vec4(.05, .02, .01, a * (1.0 - inBlack(p))); } else vC = vec4(tint(p, lift), a);
        vR = r; gl_PointSize = r > .05 && a > .004 ? 2.0 * r + 1.5 + 2.0 * uSoft : 0.0; gl_Position = r > .05 && a > .004 ? vec4(p / uView * 2.0 * vec2(1, -1) + vec2(-1, 1), 0, 1) : vec4(2, 2, 0, 1); }`, DOT);
    const own = Live.program(gl, `precision highp float; ${K.HASH} ${K.BODY} ${PAINT} layout(location=0) in vec3 aM; uniform vec3 uAway; uniform float uScale, uDot, uAge, uShown; out float vR; out vec4 vC; void main(){ float c = cos(uAway.z), s = sin(uAway.z); vec2 p = uMid + uAway.xy + mat2(c, s, -s, c) * aM.xy * uScale * uHalf; float r = uDot * aM.z * (1.0 + .38 * uAge) * uDpr; vR = r; vC = vec4(tint(p, 0.0), .96 * uShown); gl_PointSize = 2.0 * r + 1.5 + 2.0 * uSoft; gl_Position = vec4(p / uView * 2.0 * vec2(1, -1) + vec2(-1, 1), 0, 1); }`, DOT);

    const old = gl.createBuffer(), now = gl.createBuffer(), state = [gl.createBuffer(), gl.createBuffer()], vao = [], tf = [], mineB = gl.createBuffer(), mineV = gl.createVertexArray(), mine = new Float32Array(MINE * 3);
    for (const b of [old, now]) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, N * 4, gl.STATIC_DRAW); }
    for (let i = 0; i < 2; i++) {
      gl.bindBuffer(gl.ARRAY_BUFFER, state[i]); gl.bufferData(gl.ARRAY_BUFFER, N * 16, gl.DYNAMIC_COPY); vao[i] = gl.createVertexArray(); gl.bindVertexArray(vao[i]); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      [old, now].forEach((b, j) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(j + 1); gl.vertexAttribIPointer(j + 1, 1, gl.UNSIGNED_INT, 0, 0); });
      tf[i] = gl.createTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf[i]); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, state[i]);
    }
    gl.bindVertexArray(mineV); gl.bindBuffer(gl.ARRAY_BUFFER, mineB); gl.bufferData(gl.ARRAY_BUFFER, mine.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.bindBuffer(gl.ARRAY_BUFFER, null);

    let away = [0, 0, 0], wasNeedle = 0, inBlack = false, W = 1, H = 1, dpr = 1, wide = false, cur = 0, from = 0, to = 0, data = null, swap = 1, life = 0, lifeTo = 0, scale = 1, shown = PIECE, energy = 7, clock = 0, seeded = false, breath = 0, lastY = scrollY, fly = 0, flyTo = 0, flyT = 0, heal = 1, flake = 0, age = 0, night = 0, potShow = 0, needleShow = 0, dip = 0, strand = 1;
    const mid = [0, 0], w4 = [1, 0, 0, 0], pan = [0, 0]; let half = 1, light = [-.62, -.46, .60], lightTo = [-.62, -.46, .60], atDeal = false;
    const P = { x: 0, y: 0, vx: 0, vy: 0, on: 0, target: 0, moved: 0, keys: -1e4, tap: 0 }, chill = { x: 0, y: 0, r: 0, a: 0 }, poke = { x: -99, y: -99, z: 0 }, sore = Array.from({ length: 8 }, () => ({ x: 0, y: 0, a: 0 })); let soreNo = 0;
    let skin = col(TONES[S.tone][0]), ink = col(TONES[S.tone][2]), pale = col(TONES[S.tone][0]), weight = TONES[S.tone][3], scene = null;
    const box = {}, heads = all('[data-ink]').map(el => ({ el, state: still ? 'solid' : 'blank' })); if (!still) heads.forEach(h => h.el.classList.add('blank'));

    // ---------- where things are on the page; measured on a change of size, not while scrolling ----------
    const rect = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height }; };
    function measure() {
      wide = getComputedStyle(document.querySelector('.spread')).display === 'grid'; box.spread = rect(document.querySelector('.spread')); box.stageH = stage.offsetHeight; box.stageW = stage.offsetWidth; const dl = $('deal'); dl.style.position = 'static'; box.deal = rect(dl); dl.style.position = ''; box.mark = document.querySelector('.top div').getBoundingClientRect().right; box.book = rect($('book')); box.plate = rect($('plate')); box.lead = parseFloat(getComputedStyle($('book')).paddingTop); box.wide = W >= 860 && H > 480;
      box.scenes = all('[data-scene]').map(e => ({ n: e.dataset.scene, ...rect(e) })); for (const h of heads) h.box = rect(h.el);
    }
    const word = { box: [0, 0, 1, 1], old: [0, 0, 1, 1], swap: 1, r: 1, a: 0, aTo: 0, h: null, t: 0, el: null, name: false };
    function write(t, h) {                              // send the lettering dots to a new word
      gl.bindBuffer(gl.ARRAY_BUFFER, old); if (word.data) gl.bufferSubData(gl.ARRAY_BUFFER, PIECE * 4, word.data); else gl.bufferSubData(gl.ARRAY_BUFFER, PIECE * 4, t.data); gl.bindBuffer(gl.ARRAY_BUFFER, now); gl.bufferSubData(gl.ARRAY_BUFFER, PIECE * 4, t.data); gl.bindBuffer(gl.ARRAY_BUFFER, null);
      const drop = h && h.state === 'writing' && P.first; if (drop) { const b = h.box, r = 10; word.old = [b.x + r * .5, b.y - scrollY + b.h * .3, r, r]; spill(word.old, r, [PIECE, LET]); word.a = 0; } else word.old = word.box; if (h) P.first = true; word.data = t.data; word.swap = .0002; word.r = t.r; word.aTo = 1; word.t = 0; word.at = performance.now(); word.h = h; word.dims = [t.hw, t.hh]; settle(3);
    }
    function spill(centre, spread, only) {             // put dots somewhere at once: [first, how many]
      const [a, n] = only, s = new Float32Array(n * 4); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < n; i++) { const b = rnd() * 6.283, q = spread * Math.sqrt(rnd()); s[i * 4] = centre[0] + Math.cos(b) * q; s[i * 4 + 1] = centre[1] + Math.sin(b) * q; s[i * 4 + 2] = -Math.sin(b) * q * 2; s[i * 4 + 3] = Math.cos(b) * q * 2; } gl.bindBuffer(gl.ARRAY_BUFFER, state[cur]); gl.bufferSubData(gl.ARRAY_BUFFER, a * 16, s); gl.bindBuffer(gl.ARRAY_BUFFER, null);
    }
    const solid = h => { h.state = 'solid'; h.el.classList.remove('blank', 'loose'); };
    function loosen(h) {                              // a finished headline turns back into dots under the hand
      if (still || h.state !== 'solid' || word.h && word.h.state === 'writing') return; if (word.h && word.h.state === 'loose') solid(word.h); const t = letters(h.el), s = new Float32Array(LET * 4), cx = h.box.x + h.box.w / 2, cy = h.box.y - scrollY + h.box.h / 2; for (let i = 0; i < LET; i++) { s[i * 4] = cx + ((t.data[i] & 4095) / 2047.5 - 1) * t.hw; s[i * 4 + 1] = cy + (((t.data[i] >> 12) & 4095) / 2047.5 - 1) * t.hh; }
      word.name = false; write(t, h); word.swap = 1; word.a = 1; gl.bindBuffer(gl.ARRAY_BUFFER, state[cur]); gl.bufferSubData(gl.ARRAY_BUFFER, PIECE * 16, s); gl.bindBuffer(gl.ARRAY_BUFFER, null); h.state = 'loose'; h.el.classList.add('loose'); word.t = -.6; wake(3);
    }
    function headlines(dt, y) {
      word.t += dt; const h = word.h, late = performance.now() - word.at > 2200; if (h) { const hold = h.state === 'loose' && P.on > .05; if (hold) word.t = Math.min(word.t, 0); if ((h.state === 'writing' && (word.t > 1.0 || late)) || (h.state === 'loose' && word.t > .9)) { solid(h); word.aTo = 0; if (kept && S.scene === 'book') name(...kept); } }
      const busy = h && h.state !== 'solid' || word.name && S.scene === 'book' && word.t < 1.4, top = wide ? 0 : scene.cover;
      for (const q of heads) { if (q.state !== 'blank') continue; const a = q.box.y - y, b = a + q.box.h; if (b < top - 40) solid(q); else if (a + q.box.h * .4 < H * .97 && !busy) { q.state = 'writing'; try { write(letters(q.el), q); } catch (err) { solid(q); } break; } }
    }

    // ---------- everything that follows from the scroll position ----------
    const seat = () => { const d = { ...box.deal }; if (wide && !box.wide) d.y += clamp(scrollY + 40 - d.y, 0, Math.max(0, box.book.y + box.book.h - 30 - d.h - d.y)); return d; };      // sideways phones: the drawing stays beside the form
    function look() {
      const y = scrollY, vh = innerHeight, s = {}; s.y = y; s.top = Math.min(Math.max(box.spread.y - y, 0), box.spread.y + box.spread.h - box.stageH - y); s.cover = wide ? -1 : Math.max(.5, s.top + box.stageH); s.black = [box.book.y - y, box.lead];
      const line = y + vh * (wide ? .5 : .74); let n = 'open'; for (const q of box.scenes) if (line >= q.y + (q.n === 'book' ? box.lead * .7 : 0)) n = q.n; s.name = n;
      const head = box.wide ? 64 : wide ? 34 : W < 380 ? 72 : 56, foot = wide ? 34 : n === 'size' ? 62 : 48, hs = box.stageH; let hf = Math.max(40, Math.min(box.stageW * (wide ? .43 : .47), (hs - head - foot) * .5)), mx = box.spread.x + box.stageW / 2, my = s.top + head + (hs - head - foot) / 2;
      if (n === 'book') { const d = seat(); const nm = word.name === 'deal' ? (wide ? .24 : .36) : .06; hf = Math.min(d.w * .44, d.h * (1 - nm) * .5); mx = d.x + d.w / 2; my = Math.max(d.y - y + hf + 4, box.wide && word.name === false ? Math.min(78 + hf, d.y - y + d.h) : -1e4); } s.half = hf; s.mid = [mx, my]; return s;
    }
    const settle = s => { energy = Math.max(energy, still ? .02 : s); }, wake = (s = 4) => { settle(s); live.wake(); };

    const live = Live({ canvas, maxDpr: 2, maxPixels: touch ? 1.7e6 : 2.6e6, resize(a, b, d) { W = a; H = b; dpr = d; if (!scene || Math.abs(W - box.W) > 1 || !live_) { measure(); box.W = W; scene = look(); mid[0] = scene.mid[0]; mid[1] = scene.mid[1]; half = scene.half; } settle(1.5); if (data) paint(); }, frame, lost: fallback }); var live_ = live;

    function common(p) { const u = p.u; gl.useProgram(p.p); gl.uniform2f(u.uView, W, H); if (u.uMid) gl.uniform2f(u.uMid, ...mid); if (u.uHalf) gl.uniform1f(u.uHalf, half); if (u.uTime) gl.uniform1f(u.uTime, clock); if (u.uBreath) gl.uniform1f(u.uBreath, breath * Math.sin(clock * 1.5)); if (u.uW) gl.uniform4f(u.uW, ...w4.map(v => v * (1 - night))); if (u.uPoke) gl.uniform3f(u.uPoke, poke.x, poke.y, poke.z); if (u.uPan) gl.uniform2f(u.uPan, ...pan); if (u.uLight) gl.uniform3f(u.uLight, ...light); if (u.uBlack) gl.uniform4f(u.uBlack, ...scene.black, 0, 0); return u; }
    function homes(u) { gl.uniform1f(u.uScale, scale); gl.uniform1f(u.uLife, life); gl.uniform1f(u.uCount, shown); gl.uniform1f(u.uFly, fly); gl.uniform3f(u.uAway, ...away); gl.uniform1i(u.uFrom, from); gl.uniform1i(u.uTo, to); gl.uniform1f(u.uSwap, swap); const p = potAt(); gl.uniform3f(u.uPot, p[0], p[1], p[2]); }
    const potAt = () => { const r = box.wide ? 23 : 17; return [box.spread.x + box.stageW - (box.wide ? 86 : 44), scene.top + box.stageH - (box.wide ? 80 : 40), r]; };
    function step(dt, slideP, slideH) {
      const u = common(move); homes(u); gl.uniform4f(u.uHead, ...word.box); gl.uniform4f(u.uHeadOld, ...word.old); gl.uniform1f(u.uSwapH, word.swap); gl.uniform1f(u.uSlideP, slideP); gl.uniform1f(u.uSlideH, slideH);
      gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uSnap, still ? 1 : 0); gl.uniform1f(u.uReach, Math.max(38, half * .23)); gl.uniform1f(u.uOn, P.on); gl.uniform2f(u.uP, P.x, P.y); gl.uniform2f(u.uV, P.vx, P.vy); gl.uniform3f(u.uTap, P.x, P.y, P.tap); P.tap = 0;
      gl.bindVertexArray(vao[cur]); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf[1 - cur]); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, N); gl.endTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); cur = 1 - cur;
    }
    function paint() {
      const s = scene; gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      { const u = common(K.skin); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T2, K.micro); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(T2, K.hair); gl.uniform1i(u.uGrain, 0); gl.uniform1i(u.uHair, 1); gl.uniform3f(u.uSkin, ...skin); gl.uniform4f(u.uChill, chill.x, chill.y, chill.r, chill.a);
        gl.uniform4fv(u.uRed, new Float32Array(sore.flatMap(q => [q.x, q.y, q.a, 0]))); gl.uniform1f(u.uCover, s.cover); gl.uniform1f(u.uCalmX, wide ? box.spread.x + box.stageW + 4 : -1); gl.uniform1f(u.uBand, box.wide ? 72 : wide ? 40 : W < 380 ? 76 : 58); gl.uniform1f(u.uMark, box.mark); gl.uniform1f(u.uHeal, heal); gl.uniform1f(u.uAge, age); gl.uniform1f(u.uNight, 0); const m = moleAt(); gl.uniform2f(u.uMole, ...m); gl.uniform1f(u.uStrand, strand * w4[0] * (S.scene === 'book' || !box.wide ? 0 : 1)); K.full(); }
      if (potShow > .01) { const u = common(K.pot), p = potAt(); gl.uniform4f(u.uBox, p[0], p[1], p[2] * 1.75, p[2] * 1.75); gl.uniform1f(u.uLevel, .30 + .28 * clamp((PIECE - shown) / 6000, 0, 1)); gl.uniform1f(u.uShow, potShow); K.full(); }
      const size = half * .0043 * weight * (.42 + .58 * scale);
      if (S.mine) { const u = common(own); gl.uniform3f(u.uInk, ...ink); gl.uniform3f(u.uPale, ...pale); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uSoft, age * dpr * .8); gl.uniform1f(u.uDot, half * .0043 * weight * 1.5); gl.uniform1f(u.uAge, age); gl.uniform1f(u.uShown, 1); gl.uniform1f(u.uScale, scale + .22 * fly); gl.uniform3f(u.uAway, ...away); gl.bindVertexArray(mineV); gl.drawArrays(gl.POINTS, 0, S.mine); }
      for (const pass of swap < 1 || fly > .001 || word.a > .02 || P.on > .02 || energy > 0 ? [0, 1] : [1]) { const u = common(show); homes(u); gl.uniform1f(u.uPass, pass); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uSoft, pass ? age * dpr * .8 : 3 * dpr); gl.uniform1f(u.uDot, size); gl.uniform1f(u.uDotH, word.r); gl.uniform1f(u.uWordA, word.a); gl.uniform1f(u.uCover, word.swap < .7 ? -1 : s.cover); gl.uniform1f(u.uHeal, flake); gl.uniform1f(u.uAge, age); gl.uniform1f(u.uBand, box.wide ? (word.name ? -99 : 72) : wide ? 40 : W < 380 ? 76 : 58); gl.uniform3f(u.uInk, ...ink); gl.uniform3f(u.uPale, ...pale); gl.bindVertexArray(vao[cur]); gl.drawArrays(gl.POINTS, 0, word.a > .004 ? N : PIECE); }
      if (needleShow > .01) { const u = common(K.needle), z = box.wide ? 210 : 130; gl.uniform4f(u.uBox, needle.x + z, needle.y - z, z, z); gl.uniform1f(u.uDip, dip); gl.uniform1f(u.uShow, needleShow); K.full(); }
      gl.bindVertexArray(null);
    }
    const needle = { x: 0, y: 0, down: false, next: 0, wait: 0 }, moleAt = () => { const m = PIECES[S.piece].mole; return [mid[0] + m[0] * half, mid[1] + m[1] * half]; };

    function frame(dt) {
      if (!data) return false; clock += dt; energy -= dt; const y = scrollY, dy = y - lastY; lastY = y; const k = r => still ? 1 : 1 - Math.exp(-dt * r), t = TONES[S.tone], e = k(7), goal = count();
      scene = look(); if (S.scene !== scene.name) enter(scene.name); const dark = scene.black[0] + scene.black[1] * .43 < 32; if (dark !== inBlack) root.classList.toggle('inblack', inBlack = dark);
      const deal = scene.name === 'book', jump = deal !== atDeal; atDeal = deal; const slideP = deal ? -dy : scene.top < 0 ? -dy : 0; mid[1] += slideP; const mk = k(jump ? 5 : 7); mid[0] = mix(mid[0], scene.mid[0], mk); mid[1] = mix(mid[1], scene.mid[1], mk); half = mix(half, scene.half, mk); let moving = Math.abs(mid[0] - scene.mid[0]) + Math.abs(mid[1] - scene.mid[1]) + Math.abs(half - scene.half) > .3;
      const target = col(t[0]); skin = skin.map((c, i) => mix(c, target[i], e)); ink = col(t[2]).map((c, i) => mix(ink[i], c, e)); pale = col(S.tone < 3 ? t[0] : t[1]).map((c, i) => mix(pale[i], c, e)); weight = mix(weight, t[3], e);
      scale = mix(scale, S.cm / most(), e); shown = Math.abs(goal - shown) < 3 ? goal : mix(shown, goal, k(5)); if (swap < 1) swap = still ? 1 : Math.min(1, swap + dt / 1.1); if (word.swap < 1) word.swap = still ? 1 : Math.min(1, word.swap + dt / .8);
      const pc = PIECES[S.piece]; for (let i = 0; i < 4; i++) w4[i] = mix(w4[i], pc.k === i ? 1 : 0, k(2.6)); pan[0] = mix(pan[0], pc.pan[0], k(2.6)); pan[1] = mix(pan[1], pc.pan[1], k(2.6));
      const alive = clamp(energy / 2.5, 0, 1); breath = mix(breath, alive, k(1.5)); const sweep = clock * .8, g = S.scene === 'skin' && !still ? [Math.cos(sweep + 2.6) * .8 * alive + lightTo[0] * (1 - alive), -.45, .55] : lightTo; light = light.map((v, i) => mix(v, g[i], k(3)));
      const idle = (performance.now() - P.moved) / 1000; P.target = P.held || idle < (P.moved - P.keys < 40 ? .5 : .12) ? 1 : 0; if (S.scene === 'day' || still) P.target = 0; P.on = mix(P.on, P.target, k(P.target ? 20 : 9)); if (P.on < .002) P.on = 0; const drag = Math.exp(-dt * 14); P.vx *= drag; P.vy *= drag;
      lifeTo = still ? 0 : Math.max(0, lifeTo - dt / 2.6); life = mix(life, Math.min(1, lifeTo * 1.6), k(5)); if (life < .004 && lifeTo === 0) life = 0;
      if (flyTo) { flyT += dt; fly = ease(flyT / .8) * ease((5.6 - flyT) / .9); lifeTo = 1;
        const u = ease(flyT / 5.6) * .7 + .3 * clamp(flyT / 5.6, 0, 1), a = 6.283 * u, right = Math.max(W * .16, W * .97 - half * 1.05 - scene.mid[0]), left = Math.max(half * .3, scene.mid[0] - half * .95), up = Math.max(half * .5, scene.mid[1] - half * .75), sx = Math.sin(a);     // once round the page, over the form and home
        away = [sx * (sx > 0 ? right : left), -up * (1 - Math.cos(a)) / 2 - Math.sin(flyT * 9) * half * .07 * fly, Math.cos(a) * .42 * fly * Math.sin(Math.min(1, flyT) * 1.57)]; if (flyT > 5.6) { fly = 0; away = [0, 0, 0]; flyTo = 0; lifeTo = .5; landed(); } moving = true; }
      if (chill.a > 0) { chill.r += dt * 520; if (chill.r > 260) chill.a = Math.max(0, chill.a - dt * .55); moving = true; }
      const hh = S.heal, hl = hh < 1 ? .72 * hh : Math.min(1, .72 + .28 * (hh - 1)), fk = Math.max(0, 1 - Math.abs(hh - 1)), ag = Math.max(0, hh - 2); heal = mix(heal, hl, k(3)); flake = mix(flake, fk, k(3)); age = mix(age, ag, k(2.2)); if (Math.abs(heal - hl) + Math.abs(flake - fk) + Math.abs(age - ag) > .01) moving = true;
      const pot = shown < PIECE - 30 && !deal || S.scene === 'size' ? 1 : 0; potShow = mix(potShow, pot, k(6)); if (Math.abs(pot - potShow) > .01) moving = true; const nd = S.scene === 'day' && scene.black[0] > scene.top + box.stageH * .87 ? 1 : 0; if (nd !== wasNeedle) { wasNeedle = nd; hinting(); } needleShow = mix(needleShow, nd, k(5)); if (Math.abs(nd - needleShow) > .01) moving = true;
      poking(dt); for (const q of sore) if (q.a > 0) { q.a = Math.max(0, q.a - dt * .22); moving = true; }
      // the headline's own place moves with the page
      word.box = [word.box[0], word.box[1] - dy, word.box[2], word.box[3]]; word.old = [word.old[0], word.old[1] - dy, word.old[2], word.old[3]]; headlines(dt, y);
      if (word.h && word.h.state !== 'solid') { const b = word.h.box; word.box = [b.x + b.w / 2, b.y - y + b.h / 2, word.dims[0], word.dims[1]]; } else if (word.name) { const d = seat(), q = box.plate; word.box = word.name === 'plate' ? [q.x + word.dims[0], q.y - y + q.h - word.dims[1] + 6, word.dims[0], word.dims[1]] : [d.x + d.w / 2, d.y - y + d.h - word.dims[1] - (wide ? 0 : 44), word.dims[0], word.dims[1]]; }
      word.a = mix(word.a, word.aTo, k(word.aTo ? 14 : 8)); if (Math.abs(word.a - word.aTo) > .01) moving = true;
      const steps = dt > .022 ? 2 : 1; for (let i = 0; i < steps; i++) step(dt / steps, i ? 0 : slideP, i ? 0 : -dy);
      const m = moleAt(), r = -scene.top; $('mole').style.transform = `translate(${m[0] - box.spread.x}px,${m[1] + r}px)`; paint();
      return moving || P.held || P.on > 0 || life > 0 || swap < 1 || word.swap < 1 || needle.down || energy > 0;
    }
    const hinting = () => { hint.style.opacity = S.scene === 'open' && !P.used && !still || S.scene === 'day' && !S.mine && wasNeedle ? 1 : 0; };
    let kept = null;
    function name(t, thanks) {
      kept = t ? [t, thanks] : null; if (!t) { word.name = false; word.aTo = 0; return wake(); } for (const h of heads) if (h.state !== 'solid') solid(h);
      const d = box.deal, plate = !wide && !thanks; word.name = plate ? 'plate' : 'deal'; write(plate ? letters(null, t, box.plate.w - 8, 46, true) : letters(null, t, Math.min(d.w * .92, 620), d.h * (thanks && !wide ? .16 : .20)), null); wake(4);
    }
    function enter(n) { S.scene = n; ruler.classList.toggle('on', n === 'size'); if (n === 'day') { needle.x = box.spread.x + box.stageW * .64; needle.y = scene.mid[1] + half * .35; } hinting(); hint.textContent = n === 'day' ? 'Press and hold' : touch ? 'Push the ink' : 'Push the ink about'; $('aside').classList.remove('on'); lifeTo = Math.max(lifeTo, .5); settle(4); }

    // ---------- the needle ----------
    function poking(dt) {
      if (needle.wait > 0) { needle.wait -= dt; settle(.5); if (needle.wait <= 0) { needle.down = true; needle.next = 0; } }
      if (needle.down) { needle.next -= dt; if (needle.next <= 0) { prick(needle.x, needle.y); needle.next = 1.5; } settle(3); }
      const k = 1 - Math.exp(-dt * 12); dip = Math.max(0, dip - dt * 4); poke.z = dip; poke.x = needle.x; poke.y = needle.y; if (dip > 0) settle(.3);
    }
    function prick(x, y) {
      if (S.mine >= MINE) return; const q = [(x - mid[0]) / half / scale, (y - mid[1]) / half / scale]; mine.set([q[0] + (Math.random() - .5) * .012, q[1] + (Math.random() - .5) * .012, .85 + Math.random() * .5], S.mine * 3); gl.bindBuffer(gl.ARRAY_BUFFER, mineB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, mine); gl.bindBuffer(gl.ARRAY_BUFFER, null); S.mine++; dip = 1; Object.assign(sore[soreNo++ % 8], { x, y, a: 1 }); hint.style.opacity = 0; words(); wake(3);
    }

    // ---------- hands ----------
    const own_ = e => { const y = e.clientY; return y; };
    function at(x, y, quiet) { const t = performance.now(), dt = Math.max(.008, (t - P.moved) / 1000); if (!quiet && dt < .2) { P.vx = mix(P.vx, clamp((x - P.x) / dt, -2600, 2600), .5); P.vy = mix(P.vy, clamp((y - P.y) / dt, -2600, 2600), .5); } else P.vx = P.vy = 0; P.x = x; P.y = y; P.moved = t; wake(3.2); }
    const used = () => { P.used = true; if (S.scene !== 'day') hint.style.opacity = 0; };
    // stroking bare skin, away from the drawing, brings it out in goosebumps
    function shiver(x, y) { if (still) return; const d = Math.hypot(x - mid[0], y - mid[1]) / half; if (chill.a > .35 || d < .62) return; Object.assign(chill, { x, y, r: 10, a: 1 }); wake(4); }
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || still) return; lightTo = [-.62 + (e.clientX / W - .35) * .75, -.46 + (e.clientY / H - .5) * .45, .60]; wake(1.5); }, { passive: true });
    for (const area of [stage, $('deal')]) {
      area.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; if (S.scene === 'day') { needle.x = e.clientX; needle.y = e.clientY; wake(2); return; } at(e.clientX, e.clientY); lifeTo = Math.max(lifeTo, .35); if (Math.hypot(P.vx, P.vy) > 260) shiver(e.clientX, e.clientY); used(); });
      area.addEventListener('pointerdown', e => { if (e.target.id === 'mole') return; if (S.scene === 'day') { needle.x = needle.x0 = e.clientX; needle.y = needle.y0 = e.clientY; if (e.pointerType === 'mouse') { needle.down = true; needle.next = 0; } else needle.wait = .18; wake(); return; } at(e.clientX, e.clientY, true); P.tap = 1; P.held = e.pointerType !== 'mouse'; lifeTo = 1; shiver(e.clientX, e.clientY); used(); });
      // Touch events carry on while a finger is also scrolling the page, so the ink keeps following it.
      area.addEventListener('touchmove', e => { const t = e.touches[0]; if (S.scene === 'day') { if (Math.hypot(t.clientX - needle.x0, t.clientY - needle.y0) > 9) needle.wait = 0; needle.x = t.clientX; needle.y = t.clientY; wake(2); return; } at(t.clientX, t.clientY); lifeTo = Math.max(lifeTo, .8); shiver(t.clientX, t.clientY); }, { passive: true });
      area.addEventListener('contextmenu', e => e.preventDefault());
    }
    for (const n of ['touchend', 'touchcancel', 'pointerup', 'blur']) addEventListener(n, () => { if (needle.down) tell(); P.held = needle.down = false; needle.wait = 0; wake(3); });
    addEventListener('pointercancel', () => { needle.down = false; needle.wait = 0; });
    stage.addEventListener('keydown', e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || S.scene === 'day' || still) return; e.preventDefault(); const st = half * .22; if (performance.now() - P.moved > 1500) { P.x = mid[0] - d[0] * st * 3; P.y = mid[1] - d[1] * st * 3; } P.keys = performance.now(); P.vx = d[0] * 900; P.vy = d[1] * 900; at(clamp(P.x + d[0] * st, mid[0] - half, mid[0] + half), clamp(P.y + d[1] * st, mid[1] - half, mid[1] + half), true); lifeTo = .6; used(); });
    for (const h of heads) { h.el.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; loosen(h); at(e.clientX, e.clientY); }); h.el.addEventListener('pointerdown', e => { loosen(h); at(e.clientX, e.clientY, true); P.tap = .8; }); h.el.addEventListener('touchmove', e => { const t = e.touches[0]; at(t.clientX, t.clientY); }, { passive: true }); }
    if (window.DeviceOrientationEvent && touch && !still) addEventListener('deviceorientation', e => { if (e.gamma == null) return; const a = [-.62 + clamp(e.gamma / 45, -1, 1) * .7, -.46 + clamp((e.beta - 45) / 60, -1, 1) * .3, .60]; if (Math.abs(a[0] - lightTo[0]) + Math.abs(a[1] - lightTo[1]) > .05) { lightTo = a; wake(1); } });
    const bump = () => wake(2.6); addEventListener('scroll', bump, { passive: true });
    let landed = () => {}; document.fonts.ready.then(() => { measure(); wake(); }); new ResizeObserver(() => { measure(); wake(1); }).observe(document.body);

    return {
      dot() { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * half * scale * .55; needle.x = mid[0] + Math.cos(a) * r; needle.y = mid[1] + Math.sin(a) * r; prick(needle.x, needle.y); tell(); }, clearMine() { S.mine = 0; }, still, live, S, chill, word, heads, needle, piece(d, k) {
        gl.bindBuffer(gl.ARRAY_BUFFER, old); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data || d); gl.bindBuffer(gl.ARRAY_BUFFER, now); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); gl.bindBuffer(gl.ARRAY_BUFFER, null);
        if (!seeded) { seeded = true; if (!scene) scene = look(); const p = [mid[0], mid[1]]; spill(p, half * 1.25, [0, PIECE]); spill(p, half * .8, [PIECE, LET]); word.box = word.old = [mid[0], mid[1], half * .5, half * .5]; from = k; swap = 1; lifeTo = .9; } else { from = to; swap = .0002; lifeTo = .9; } data = d; to = k; wake(4);
      },
      change() { wake(3); }, wake, prick,
      name,
      fly(done) { if (still) return; flyTo = 1; flyT = 0; landed = done || (() => {}); wake(6); }, get flying() { return !!flyTo; }, get scene() { return scene; }, tickle: shiver
    };
  }

  // ---------- the still version: the same dots, drawn once with no graphics chip ----------
  function sketch(c, d, w, h, half, cx, cy, n, t, size) { const x = c.getContext('2d'); x.fillStyle = t; x.beginPath(); for (let i = 0; i < n; i++) { const v = d[i], a = cx + ((v & 4095) / 2047.5 - 1) * half, b = cy + (((v >> 12) & 4095) / 2047.5 - 1) * half, q = size * (.95 + .95 * ((v >> 24) & 15) / 15); x.moveTo(a + q, b); x.arc(a, b, q, 0, 6.284); } x.fill(); }
  function drawnOnce() {
    const canvas = $('flat'); let d = null;
    function draw() { if (!d) return; const w = stage.clientWidth, h = stage.clientHeight, r = Math.min(devicePixelRatio || 1, 2), t = TONES[S.tone], top = w > 700 ? 40 : 56; canvas.width = w * r; canvas.height = h * r; const half = Math.min(w * .47, (h - top - 14) * .5), x = canvas.getContext('2d'), s = S.cm / most(), cy = top + (h - top - 14) / 2, old = Math.max(0, S.heal - 2), red = Math.max(0, 1 - S.heal); x.scale(r, r); if (red) { const g = x.createRadialGradient(w / 2, cy, 0, w / 2, cy, half * s * 1.15); g.addColorStop(0, `rgba(190,30,20,${.42 * red})`); g.addColorStop(.7, `rgba(190,30,20,${.34 * red})`); g.addColorStop(1, 'rgba(190,30,20,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } x.globalAlpha = 1 - .22 * old; sketch(canvas, d, w, h, half * s, w / 2, cy, count(), t[2], half * .0043 * t[3] * (.42 + .58 * s) * (1 + .4 * old)); }
    new ResizeObserver(draw).observe(stage); hint.hidden = $('push').hidden = $('try').hidden = $('mk').hidden = true; return { piece(a) { d = a; draw(); }, change: draw };
  }
  function fallback() { root.classList.remove('live', 'inblack'); all('.blank,.loose').forEach(e => e.classList.remove('blank', 'loose')); engine = drawnOnce(); if (decoded[S.piece]) engine.piece(decoded[S.piece]); }

  // ---------- the page ----------
  const two = n => String(n).padStart(2, '0'), num = n => n.toLocaleString('en-GB');
  const spell = min => min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${two(min % 60)}`;
  function words() {
    const n = count(), time = spell(Math.round(n / 40 / 5) * 5); $('o-cm').textContent = S.cm + ' cm'; $('o-dots').textContent = num(n); $('o-time').textContent = time; const cost = '£' + num(Math.round(n / 40 / 60 * RATE / 5) * 5); $('o-cost').textContent = cost; const two_ = n / 40 > 180 ? ', in two visits' : '';
    $('order').textContent = `${PIECES[S.piece].name}, ${S.cm} cm wide, ${num(n)} dots, ${time} in the chair${two_}: ${cost}.` + (S.mine ? ` ${S.mine === 1 ? 'One dot is' : num(S.mine) + ' of the dots are'} yours.` : ''); const sl = $('size'); sl.min = most() / 2; sl.max = most(); sl.value = S.cm; sl.setAttribute('aria-valuetext', `${S.cm} centimetres, ${num(n)} dots, ${time}, ${cost}`); $('place').placeholder = PIECES[S.piece].on;
    $('yours').textContent = S.mine ? `${S.mine === 1 ? 'One dot is' : num(S.mine) + ' dots are'} yours. ${num(Math.max(0, n - S.mine))} to go, which is ${spell(Math.max(5, Math.round((n - S.mine) / 40 / 5) * 5))}.` : '';
    const s = engine && engine.scene, full = s ? s.half * 2 : Math.min(stage.clientWidth * .9, stage.clientHeight - 70); ruler.style.width = full * S.cm / most() * .92 + 'px'; ruler.lastElementChild.textContent = S.cm + ' cm';
  }
  const HEAL = ['Red, tight and a little wet. It feels like sunburn. Wash it, leave it alone.', 'It flakes, and it looks as if we made a mess of it. Do not pick.', 'Settled. If a dot has fallen out, we put it back for nothing.', 'Every dot has spread a little into its neighbours. This is why we leave the gaps.'];
  function tone() {
    const t = TONES[S.tone], st = root.style; st.setProperty('--skin', t[0]); st.setProperty('--text', t[1]); st.setProperty('--pale', S.tone < 3 ? t[0] : t[1]); document.querySelector('meta[name=theme-color]').content = t[0]; st.colorScheme = S.tone > 2 ? 'dark' : 'light';
  }
  function flash() { for (const l of all('.wall label')) { const k = l.firstElementChild.value; dots(k).then(d => { const c = l.querySelector('canvas'), x = c.getContext('2d'); x.clearRect(0, 0, 184, 184); sketch(c, d, 184, 184, 90, 92, 92, 2600, getComputedStyle(root).getPropertyValue('--text'), 1.05); }); } }
  const tones = $('tones');
  TONES.forEach((t, i) => { const l = document.createElement('label'); l.style.background = t[0]; l.innerHTML = `<input type="radio" name="tone" value="${i}" aria-label="Skin tone ${i + 1} of ${TONES.length}, light to dark"${i === S.tone ? ' checked' : ''}><i></i>`; tones.append(l); });
  tones.addEventListener('change', e => { S.tone = +e.target.value; tone(); words(); flash(); engine.change(); });
  let onSkin = 'moth';
  document.querySelector('.wall').addEventListener('change', e => {
    const k = e.target.value; $('aside').classList.remove('on');
    dots(k).then(d => { if (!document.querySelector(`.wall [value=${k}]`).checked) return; const share = S.cm / most(); S.piece = onSkin = k; S.cm = Math.round(share * most()); if (engine.clearMine) engine.clearMine(); words(); engine.piece(d, PIECES[k].k); })
      .catch(() => { document.querySelector(`.wall [value=${onSkin}]`).checked = true; say('That drawing did not arrive. Try it again.'); });
  });
  $('size').addEventListener('input', e => { S.cm = +e.target.value; words(); engine.change(); });
  const stops = all('#stops button');
  function healing(v) { S.heal = v; const n = Math.round(v); $('heal').value = v; stops.forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-pressed', i === n); }); if ($('healsay').textContent !== HEAL[n]) $('healsay').textContent = HEAL[n]; $('heal').setAttribute('aria-valuetext', stops[n].textContent); }
  $('heal').addEventListener('input', e => { healing(+e.target.value); engine.change(); }); stops.forEach((b, i) => b.addEventListener('click', () => { healing(i); engine.change(); })); healing(2);
  const tell = () => { $('tell').textContent = $('yours').textContent; };
  $('dot').onclick = () => engine.dot && engine.dot();
  let offAside;
  function say(t) { const a = $('aside'), m = $('mole').getBoundingClientRect(), s = stage.getBoundingClientRect(); a.textContent = t; a.style.transform = s.width < 700 ? `translate(${(s.width - a.offsetWidth) / 2}px,${s.height - a.offsetHeight - (s.height < 420 ? 8 : 28)}px)` : `translate(${clamp(m.left - s.left + 24 - a.offsetWidth / 2, 10, s.width - a.offsetWidth - 10)}px,${m.top - s.top + 40}px)`; a.classList.add('on'); clearTimeout(offAside); offAside = setTimeout(() => a.classList.remove('on'), 3600); }
  $('mole').onclick = () => { const m = $('mole').getBoundingClientRect(); say('That one is a mole. We go round it.'); if (engine.tickle) { engine.tickle(m.left + 24, m.top + 24); engine.wake(4); } };
  let typing, sending = false; $('name').addEventListener('input', e => { clearTimeout(typing); $('note').classList.remove('on'); typing = setTimeout(() => engine.name && engine.name(e.target.value.trim()), 260); });
  $('form').addEventListener('submit', e => {
    e.preventDefault(); if (sending) return; const n = $('name').value.trim(), mail = $('form').elements.email.value.trim();
    if (!n) { $('said').textContent = 'Tell us your name first: the ink would like to write it.'; $('name').focus(); return; }
    $('said').textContent = 'This is a concept site, so nothing was sent and nothing is booked.' + (mail ? '' : ' A real studio would need your email too.'); if (!engine.fly) return; clearTimeout(typing); $('note').classList.add('on');
    if ($('note').offsetWidth) $('deal').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); engine.name('Thank you, ' + n, true); if (engine.still) return; sending = true; setTimeout(() => engine.fly(() => { sending = false; engine.name(n, true); }), 700);
  });
  new ResizeObserver(words).observe(stage);
  // Fetch the other drawings only once somebody heads for the wall.
  new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); flash(); } }, { rootMargin: '300px' }).observe($('wall'));
  tone(); words();
  try { engine = moving(calm); } catch (err) { console.warn(err); }
  if (!engine) fallback(); else if (calm) { $('push').hidden = true; hint.style.opacity = 0; }
  document.fonts.ready.then(() => dots('moth')).then(d => { engine.piece(d, 0); words(); });
  window.__demo = { S, get engine() { return engine; } };
})();
