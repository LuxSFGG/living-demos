/* main.js - joins the window, finger and keys to the church. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q), canvas = $('#stage'), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let plate = null, panes; try { panes = Panes(); plate = Glass(canvas, panes); } catch (e) { console.error(e); }
  if (!plate) { document.body.classList.add('still'); $('#ear').hidden = true; return; }
  const music = Music(SCORE), sound = Sound(music), church = Church(plate, panes, sound); church.g.calm = still; const ear = $('#ear'), aim = $('#aim'); let live, ready = false, rect, key = null; const draw = () => plate.frame(church.s);
  live = Live({ canvas, maxDpr: 2, maxPixels: plate.small ? 1.1e6 : 1.9e6,
    resize: (w, h) => { rect = canvas.getBoundingClientRect(); plate.resize(canvas.width, canvas.height, [1000 * w / h, 1000]); church.layout(w, h); if (!ready) { ready = true; for (let i = 0; i < 20; i++) church.step(1 / 30); } else church.step(0); draw(); },
    fps: () => church.g.idle < 5 || church.g.mode !== 'held' && church.g.tm < 14 ? 60 : 30,
    frame: dt => { church.step(dt); draw(); const more = still ? church.g.idle < 2 || church.g.mode !== 'held' && church.g.tm < 14 : !church.resting(); if (!more) sound.rest(); return more; },
    lost: () => document.body.classList.add('still') });
  const place = e => [(e.clientX - rect.left) / rect.height * 1000, (e.clientY - rect.top) / rect.height * 1000], hit = (x, y, drag) => { document.body.classList.add('touched'); sound.wake(); church.strike(x, y, drag); live.wake(); }; let down = null;
  canvas.addEventListener('pointerdown', e => { if (e.button) return; rect = canvas.getBoundingClientRect(); const q = place(e); if (e.isPrimary) down = q; aim.hidden = true; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} hit(...q); });
  canvas.addEventListener('pointermove', e => { if (!down || !e.isPrimary) return; const p = place(e); if (Math.hypot(p[0] - down[0], p[1] - down[1]) > 30) { down = p; hit(...p, true); } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (e.isPrimary) down = null; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  // keys: arrows move a small ring of light, space strikes
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest && e.target.closest('a,button')) return; const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], w = church.s.win; if (!key) key = [w[0] - .55 * w[2], w[1] + 1.2 * w[2]]; if (m) { e.preventDefault(); key[0] = Math.min(w[0] + w[2], Math.max(w[0] - w[2], key[0] + m[0] * 24)); key[1] = Math.min(w[1] + 3.5 * w[2], Math.max(w[1], key[1] + m[1] * 24)); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; hit(...key); } else return; rect = canvas.getBoundingClientRect(); aim.hidden = false; aim.style.left = key[0] / 1000 * rect.height + 'px'; aim.style.top = key[1] / 1000 * rect.height + 'px'; });
  music.button(ear); ear.addEventListener('click', () => { sound.wake(); live.wake(); });
  live.wake(); const run = sec => { live.hold(true); for (let n = Math.max(1, Math.round(sec * 60)), i = 0; i < n; i++) church.step(sec / n); draw(); };
  window.__art = { music, live, church, plate, panes, step: run, draw, go: () => live.hold(false), blows: (n, gap = .35) => { live.hold(true); const w = church.s.win; for (let i = 0; i < n && church.g.mode === 'held'; i++) { const c = church.cage.filter(p => !church.gone[p.id]); if (!c.length) break; const p = c[(i * 37) % c.length]; church.strike(w[0] + p.c[0] * w[2], w[1] + p.c[1] * w[2]); run(gap); } } }; window.__demo = { engine: { live } };
})();
