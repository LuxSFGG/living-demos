/* live.js - the small engine room shared by the demos (each demo keeps its own copy).
   Runs a drawing loop only while something is moving, stops when hidden or off-screen,
   and lowers the canvas resolution if the device cannot hold 60 frames a second. */
(() => {
  'use strict';
  window.Live = function Live(o) {
    const canvas = o.canvas, stats = { frames: 0, running: false, quality: 1, cost: 0, w: 0, h: 0 };
    let q = 1, was = 1, tries = 0, sum = 0, n = 0, top = 0, before = 0, frozen = false;
    let hold = false, running = false, visible = true, dead = false, last = 0, cssW = 0, cssH = 0;

    function fit(force) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h || (!force && Math.abs(w - cssW) < 1 && Math.abs(h - cssH) < 1)) return;
      cssW = w; cssH = h;
      let d = Math.min(devicePixelRatio || 1, o.maxDpr || 2) * q;
      const cap = o.maxPixels || 2.2e6; if (w * h * d * d > cap) d = Math.sqrt(cap / (w * h));
      canvas.width = stats.w = Math.max(1, Math.round(w * d)); canvas.height = stats.h = Math.max(1, Math.round(h * d));
      o.resize(w, h, d);
    }
    // Watch the real frame times. Too slow: draw fewer pixels. If that did not help
    // (a phone in low-power mode is simply capped at 30), put the pixels back and stop trying.
    function watch(ms) {
      if (frozen || ms > 600) return; if (o.busy && o.busy()) { sum = n = top = 0; return; }                            // longer than that is a pause, not a slow frame
      sum += ms; top = Math.max(top, ms); if (++n < 50 && sum - top < 900) return;
      if (n < 4) return; const avg = (sum - top) / (n - 1); sum = n = top = 0;                    // one single hiccup says nothing about the device
      if (before && avg > before * .9) { q = was; frozen = true; fit(true); }
      else if (avg > 19.5 && tries < 4 && q > .36) { before = avg; was = q; tries++; q = Math.max(.35, q * Math.max(.55, Math.min(.85, Math.sqrt(17 / avg)))); fit(true); }
      else before = 0;
      stats.quality = q;
    }
    function tick(now) {
      if (!running) return;
      if (dead || !visible || document.hidden) { running = stats.running = false; return; }
      const ms = now - last;
      if (hold) { requestAnimationFrame(tick); return; }           // a test is driving the clock by hand
      const slow = o.fps ? o.fps() : 60;                         // the piece may ask for fewer frames while it only breathes
      if (ms < (slow < 60 ? 1000 / slow - 4 : 10)) { requestAnimationFrame(tick); return; }      // 120 Hz screens: 60 is enough
      last = now; if (slow >= 60) watch(ms); else sum = n = top = 0;
      const t = performance.now();
      const more = o.frame(Math.min(ms / 1000, 1 / 18), now / 1000);
      stats.cost = performance.now() - t; stats.frames++;
      if (more) requestAnimationFrame(tick); else running = stats.running = false;
    }
    function wake() {
      if (running || dead || !visible || document.hidden || !cssW) return;
      running = stats.running = true; last = performance.now() - 16; sum = n = top = 0; requestAnimationFrame(tick);
    }
    new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) wake(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
    new ResizeObserver(() => { fit(); wake(); }).observe(canvas);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; if (o.lost) o.lost(); });
    fit(true);
    return { wake, fit, stats, hold: v => { hold = v; } };
  };
  window.Live.program = (gl, vs, fs, feedback) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s);
      gl.attachShader(p, s);
    }
    if (feedback) gl.transformFeedbackVaryings(p, feedback, gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(p);
    // all programs are handed over at once and asked for later, so the driver can prepare them side by side
    let u = null; const ask = () => { if (u) return; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error([...gl.getAttachedShaders(p)].map(s => gl.getShaderInfoLog(s)).join('') + gl.getProgramInfoLog(p) + fs.slice(0, 80)); u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); } };
    return { raw: p, get p() { ask(); return p; }, get u() { ask(); return u; } };
  };
})();
