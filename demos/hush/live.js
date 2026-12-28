/* live.js - the small engine room shared by the demos (each demo keeps its own copy).
   Runs a drawing loop only while something is moving, stops when hidden or off-screen,
   and lowers the canvas resolution if the device cannot hold 60 frames a second. */
(() => {
  'use strict';
  window.Live = function Live(o) {
    const canvas = o.canvas, stats = { frames: 0, running: false, quality: 1, cost: 0, w: 0, h: 0 };
    let q = 1, was = 1, tries = 0, sum = 0, n = 0, before = 0, frozen = false, good = 0, raises = 0;
    let running = false, visible = true, dead = false, last = 0, cssW = 0, cssH = 0;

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
      if (frozen || ms > 600) return;                            // longer than that is a pause, not a slow frame
      sum += ms; if (++n < 50 && sum < 900) return;
      const avg = sum / n; if (n < 3) return; sum = n = 0;
      if (stats.frames < 90) return;                             // the first second is spent opening the page, not drawing it
      if (before && avg > before * .9) { q = was; frozen = true; fit(true); }
      else if (avg > 19.5 && tries < 4 && q > .36) { before = avg; was = q; tries++; good = 0; q = Math.max(.35, q * Math.max(.55, Math.min(.85, Math.sqrt(17 / avg)))); fit(true); }
      // Fast for a good while after a drop: something else was busy then. Try sharper again, twice at most.
      else { before = 0; good = avg < 17.4 ? good + 1 : 0; if (q < 1 && good > 5 && raises < 2) { raises++; good = 0; was = q; q = Math.min(1, q / .8); fit(true); } }
      stats.quality = q;
    }
    function tick(now) {
      if (!running) return;
      if (dead || !visible || document.hidden) { running = stats.running = false; return; }
      const ms = now - last;
      if (ms < 10) { requestAnimationFrame(tick); return; }      // 120 Hz screens: 60 is enough
      last = now; watch(ms);
      const t = performance.now();
      const more = o.frame(Math.min(ms / 1000, 1 / 24), now / 1000);
      stats.cost = performance.now() - t; stats.frames++;
      if (more) requestAnimationFrame(tick); else running = stats.running = false;
    }
    function wake() {
      if (running || dead || !visible || document.hidden || !cssW) return;
      running = stats.running = true; last = performance.now() - 16; sum = n = 0; requestAnimationFrame(tick);
    }
    new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) wake(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
    new ResizeObserver(() => { fit(); wake(); }).observe(canvas);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; if (o.lost) o.lost(); });
    fit(true);
    return { wake, fit, stats };
  };
  /* Compiling is slow, and asking whether it worked makes the page wait. So: begin() them all, let the graphics chip work, and ask at the end. */
  window.Live.begin = (gl, vs, fs) => {
    const p = gl.createProgram(), ext = gl.getExtension('KHR_parallel_shader_compile'), S = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\n' + src); gl.compileShader(s); gl.attachShader(p, s); return [s, src]; });
    gl.linkProgram(p);
    return {
      done: () => !ext || gl.isContextLost() || gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR),
      get() {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { for (const [s, src] of S) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + src.slice(0, 80)); throw new Error('link ' + gl.getProgramInfoLog(p)); }
        const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
        return { p, u };
      },
    };
  };
})();
