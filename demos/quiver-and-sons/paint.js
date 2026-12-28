/* paint.js - pictures the page paints for itself when it opens: the garden behind the table, the leaf shadows, and jelly letters. */
(() => {
  'use strict';
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })]; };
  const dice = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Out of focus: shrink in halves, then stretch back. Works in every browser, unlike canvas filters.
  function soft(g, c, times) { let w = c.width, h = c.height, from = c; const list = []; for (let i = 0; i < times; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); const [s, q] = sheet(w, h); q.imageSmoothingQuality = 'high'; q.drawImage(from, 0, 0, w, h); list.push(s); from = s; } for (let i = times - 2; i >= 0; i--) { const q = list[i].getContext('2d'); q.clearRect(0, 0, list[i].width, list[i].height); q.drawImage(list[i + 1], 0, 0, list[i].width, list[i].height); } g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(list[0], 0, 0, c.width, c.height); }

  const HZ = .6 / .95;                                        // where the horizon sits, as a part of the height
  function garden() {                                      // the soft layers are painted at half size; only the points of light need more
    const W = 1536, H = 768, hz = H * HZ, r = dice(11), layer = () => { const k = sheet(W / 2, H / 2); k[1].scale(.5, .5); return k; }, [c0, g0] = layer(), blob = (q, x, y, a, b, f) => { q.fillStyle = f; q.beginPath(); q.ellipse(x, y, a, b, 0, 0, 7); q.fill(); };
    let k = g0.createLinearGradient(0, 0, 0, hz); k.addColorStop(0, '#4fa9ea'); k.addColorStop(.5, '#93cef5'); k.addColorStop(1, '#eef6ee'); g0.fillStyle = k; g0.fillRect(0, 0, W, H);
    // clouds: heaps of light, shaded underneath
    for (const [x, y, s] of [[180, 120, 1.1], [560, 66, .8], [905, 150, 1.25], [1330, 90, 1], [1130, 235, .6], [420, 245, .65]]) for (const pass of [0, 1, 2]) for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()); blob(g0, x + Math.cos(a) * d * 118 * s, y + Math.sin(a) * d * 26 * s - pass * 9 * s - (1 - d) * 24 * s, (20 + r() * 26) * s, (15 + r() * 20) * s, ['rgba(150,185,215,.35)', 'rgba(228,238,246,.5)', 'rgba(255,255,255,.6)'][pass]); }
    soft(g0, c0, 2);
    // hills and far trees, paler with distance
    const [m, q] = layer(); const ridge = (y, a, f, s) => { q.fillStyle = f; q.beginPath(); q.moveTo(0, H); for (let x = 0; x <= W; x += 16) q.lineTo(x, y + Math.sin(x / 210 + s) * a + Math.sin(x / 83 + s * 3) * a * .3); q.lineTo(W, H); q.fill(); };
    ridge(hz - 62, 24, '#a9cfc4', 1); ridge(hz - 38, 20, '#8dc092', 3.4); for (let i = 0; i < 90; i++) { const x = r() * W; blob(q, x, hz - 40 + r() * 16, 10 + r() * 16, 14 + r() * 16, ['#6fae7b', '#5c9e6c', '#83bd84'][i % 3]); }
    ridge(hz - 10, 7, '#a6cf5c', 5);
    // the marquee, striped, with pennants
    const tent = (x, w, h, a, b) => { const y = hz + 22; for (let i = 0; i < 10; i++) { q.fillStyle = i % 2 ? a : b; q.beginPath(); q.moveTo(x, y - h * 1.75); q.lineTo(x - w / 2 + w * i / 10, y - h); q.lineTo(x - w / 2 + w * (i + 1) / 10, y - h); q.fill(); q.fillRect(x - w / 2 + w * i / 10, y - h, w / 10 + .5, h); } q.fillStyle = 'rgba(30,20,60,.16)'; q.fillRect(x - w / 2, y - h, w, h); q.fillStyle = 'rgba(60,20,30,.45)'; q.beginPath(); q.moveTo(x - w * .13, y); q.lineTo(x - w * .05, y - h * .85); q.lineTo(x + w * .05, y - h * .85); q.lineTo(x + w * .13, y); q.fill(); for (let i = 0; i < 10; i++) { q.fillStyle = i % 2 ? b : a; q.beginPath(); q.arc(x - w / 2 + w * (i + .5) / 10, y - h, w / 20, 0, 3.15); q.fill(); } q.fillStyle = '#d8203f'; q.fillRect(x - 1.5, y - h * 1.75 - 26, 3, 28); q.beginPath(); q.moveTo(x, y - h * 1.75 - 26); q.lineTo(x + 26, y - h * 1.75 - 18); q.lineTo(x, y - h * 1.75 - 10); q.fill(); };
    tent(618, 178, 66, '#e23b4e', '#fff6ea'); tent(1010, 128, 48, '#2f77c9', '#fff6ea'); tent(210, 120, 46, '#f0a81e', '#fff6ea');
    // big trees at the sides and between
    const tree = (x, y, s, tones) => { q.fillStyle = '#5d4630'; q.fillRect(x - 6 * s, y - 30 * s, 12 * s, 70 * s); for (let p = 0; p < 3; p++) for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = Math.sqrt(r()); blob(q, x + Math.cos(a) * d * 78 * s - p * 9 * s, y - 92 * s + Math.sin(a) * d * 66 * s - p * 12 * s, (13 + r() * 16) * s, (11 + r() * 14) * s, tones[p]); } };
    const green = ['rgba(38,92,48,.9)', 'rgba(76,143,58,.7)', 'rgba(170,205,82,.55)'], olive = ['rgba(52,98,40,.9)', 'rgba(112,156,52,.7)', 'rgba(214,218,96,.5)'];
    tree(410, hz + 10, 1.25, green); tree(842, hz + 6, 1.02, olive); tree(1200, hz + 20, 1.6, green); tree(40, hz + 24, 1.7, olive); tree(1480, hz + 14, 1.4, olive);
    // hedge, roses, lawn with long shadows
    k = q.createLinearGradient(0, hz, 0, H); k.addColorStop(0, '#9ccb4a'); k.addColorStop(.35, '#7cb63c'); k.addColorStop(1, '#4d8a34'); q.fillStyle = k; q.fillRect(0, hz + 20, W, H); for (let i = 0; i < 26; i++) blob(q, r() * W, hz + 40 + r() * 190, 50 + r() * 130, 5 + r() * 9, i % 2 ? 'rgba(36,86,30,.35)' : 'rgba(220,235,110,.35)');
    for (let i = 0; i < 260; i++) { const x = r() * W; blob(q, x, hz + 20 + r() * 16, 9 + r() * 10, 9 + r() * 8, ['#3f7d3a', '#4f9140', '#2f6a35'][i % 3]); } for (let i = 0; i < 130; i++) blob(q, r() * W, hz + 12 + r() * 20, 3 + r() * 4, 3 + r() * 4, ['#ff6d8d', '#fff2f2', '#ff3f5f', '#ffd45c'][i % 4]);
    // guests, a long way off
    for (let i = 0; i < 34; i++) { const x = 90 + r() * (W - 180), y = hz + 34 + r() * 34, s = 1 + (y - hz) / 90; q.fillStyle = ['#e8473f', '#fff4e0', '#3a72c4', '#f4b22c', '#e88fb0', '#6a3a8c', '#1d9a86'][i % 7]; q.beginPath(); q.ellipse(x, y, 7 * s, 16 * s, 0, 0, 7); q.fill(); blob(q, x, y - 20 * s, 5 * s, 6 * s, ['#e9b994', '#8d5a3a', '#f3cfae', '#c98d62'][i % 4]); if (i % 3 === 0) blob(q, x, y - 24 * s, 10 * s, 3 * s, '#fbeab8'); }
    soft(q, m, 2); const [c, g] = sheet(W, H); g.drawImage(c0, 0, 0, W, H); g.drawImage(m, 0, 0, W, H);
    // points of light thrown out of focus into discs
    for (let i = 0; i < 150; i++) { const x = r() * W, top = Math.abs(((x + 200) % 420) - 210) < 120, y = hz + (top ? -10 - r() * 190 : 10 + r() * 70), a = 5 + r() * r() * 17, w = .05 + r() * .20; g.fillStyle = `rgba(${['255,252,214', '236,255,170', '255,240,190', '255,255,255'][i % 4]},${w})`; g.beginPath(); g.arc(x, y, a, 0, 7); g.fill(); g.strokeStyle = `rgba(255,255,235,${w * .35})`; g.lineWidth = 1.4; g.stroke(); }
    // haze towards the horizon
    k = g.createLinearGradient(0, hz - 150, 0, hz + 90); k.addColorStop(0, 'rgba(255,250,225,0)'); k.addColorStop(.62, 'rgba(255,248,215,.34)'); k.addColorStop(1, 'rgba(255,248,215,0)'); g.fillStyle = k; g.fillRect(0, 0, W, H);
    return c;
  }

  // Light through leaves: every gap throws a round picture of the sun. Repeats without a seam.
  function leaves() {
    const S = 256, r = dice(5), [c, g] = sheet(S, S); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 120; i++) { const x = r() * S, y = r() * S, a = 9 + r() * 19, k = .14 + r() * .32; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -40 || x + ox > S + 40 || y + oy < -40 || y + oy > S + 40) continue; const f = g.createRadialGradient(x + ox, y + oy, a * .55, x + ox, y + oy, a); f.addColorStop(0, `rgba(255,255,255,${k})`); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.beginPath(); g.arc(x + ox, y + oy, a, 0, 7); g.fill(); } }
    return c;
  }

  /* Jelly letters. Each letter is blown up like a cushion: solve for a stretched skin over its outline, and keep the slope at every
     point, so the light can roll over it. Red and green: slope. Blue: height. Alpha: the outline. */
  function letters(text, font, size) {
    const [m, q] = sheet(8, 8); q.font = `400 ${size}px ${font}`; const box = q.measureText('Hx'), up = box.fontBoundingBoxAscent || size, down = box.fontBoundingBoxDescent || size * .4;
    const pad = Math.round(size * .07), cells = {}, chars = [...new Set(text.replace(/\s/g, ''))], W = 1024; let x = 0, y = 0, tall = 0;
    for (const ch of chars) { const b = q.measureText(ch), l = Math.ceil(b.actualBoundingBoxLeft) + pad, r = Math.ceil(b.actualBoundingBoxRight) + pad, a = Math.ceil(b.actualBoundingBoxAscent) + pad, d = Math.ceil(b.actualBoundingBoxDescent) + pad, w = (l + r + 3) & ~3, h = (a + d + 3) & ~3; if (x + w > W) { x = 0; y += tall; tall = 0; } cells[ch] = { x, y, w, h, l, a, adv: b.width }; x += w; tall = Math.max(tall, h); }
    const H = Math.min(4096, y + tall), [c, g] = sheet(W, H); g.font = `400 ${size}px ${font}`; g.fillStyle = '#fff'; for (const ch of chars) { const k = cells[ch]; g.save(); g.beginPath(); g.rect(k.x, k.y, k.w, k.h); g.clip(); g.fillText(ch, k.x + k.l, k.y + k.a); g.restore(); }
    const src = g.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4);
    for (const ch of chars) {
      const k = cells[ch], S = 4, w = k.w / S, h = k.h / S, mask = new Float32Array(w * h), f = new Float32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0; for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) s += src[((k.y + j * S + b) * W + k.x + i * S + a) * 4 + 3]; mask[j * w + i] = s / (255 * S * S); }
      for (let n = 0; n < 90; n++) for (let j = 1; j < h - 1; j++) for (let i = 1 + ((j + n) & 1); i < w - 1; i += 2) { const p = j * w + i; if (mask[p] > .5) f[p] += 1.86 * ((f[p - 1] + f[p + 1] + f[p - w] + f[p + w] + 1) * .25 - f[p]); else f[p] = 0; }
      let max = .01, z = f.map(v => Math.sqrt(Math.max(0, v))); for (let n = 0; n < 2; n++) { const q = z.slice(); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const p = j * w + i; q[p] = (z[p] * 4 + (z[p - 1] + z[p + 1] + z[p - w] + z[p + w]) * 2 + z[p - w - 1] + z[p - w + 1] + z[p + w - 1] + z[p + w + 1]) / 16; } z = q; } for (const v of z) if (v > max) max = v;
      const at = (i, j) => z[Math.max(0, Math.min(h - 1, j)) * w + Math.max(0, Math.min(w - 1, i))], read = (u, v) => { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
      for (let j = 0; j < k.h; j++) for (let i = 0; i < k.w; i++) { const u = (i + .5) / S - .5, v = (j + .5) / S - .5, gx = (read(u - .9, v) - read(u + .9, v)) / 1.8, gy = (read(u, v + .9) - read(u, v - .9)) / 1.8, l = Math.hypot(gx, gy, .82), p = ((k.y + j) * W + k.x + i) * 4; out[p] = 127.5 + 127.5 * gx / l; out[p + 1] = 127.5 + 127.5 * gy / l; out[p + 2] = 255 * Math.min(1, read(u, v) / max); out[p + 3] = src[p + 3]; }
    }
    return { W, H, data: out, cells, up, down, size };
  }
  window.Paint = { garden, leaves, letters, sheet, dice };
})();
