/* main.js - joins the window, finger and keys to the drum. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q), canvas = $('#stage'), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let plate = null; try { plate = Plate(canvas); } catch (e) { console.error(e); }
  if (!plate) { document.body.classList.add('still'); $('#ear').hidden = true; return; }
  const music = Music(SCORE), sound = Sound(music), crew = Crew(plate, sound), ear = $('#ear'); let live, ready = false; const draw = () => plate.frame(crew.s);
  live = Live({ canvas, maxDpr: 2, maxPixels: plate.small ? 1.35e6 : 2.3e6,
    resize: (w, h) => { plate.resize(canvas.width, canvas.height, [1000 * w / h, 1000]); crew.layout(w, h); if (!ready) { ready = true; for (let i = 0; i < 40; i++) crew.step(1 / 30); } else crew.step(0); draw(); },
    fps: () => crew.g.idle < 6 ? 60 : 30,
    frame: dt => { crew.step(dt); draw(); const more = still ? crew.g.idle < 3 : !crew.resting(); if (!more) sound.rest(); return more; },
    lost: () => document.body.classList.add('still') });
  const beat = x => { document.body.classList.add('touched'); sound.wake(); crew.hit(x); live.wake(); };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; const r = canvas.getBoundingClientRect(); beat((e.clientX - r.left) / r.width * crew.W); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest && e.target.closest('a,button')) return; if (e.key === ' ' || e.key === 'Enter' || /^Arrow|^[a-z]$/i.test(e.key)) { e.preventDefault(); beat(e.key === 'ArrowLeft' ? 0 : e.key === 'ArrowRight' ? crew.W : null); } });
  music.button(ear); ear.addEventListener('click', () => { sound.wake(); live.wake(); });
  live.wake(); window.__art = { music, live, crew, plate, step: dt => { live.hold(true); for (let n = Math.max(1, Math.round(dt * 60)), i = 0; i < n; i++) crew.step(dt / n); draw(); }, draw, go: () => live.hold(false), play: (n, T = .9, w = 0) => { live.hold(true); for (let i = 0; i < n; i++) { crew.hit(null); const m = Math.round(T * 60 * (1 + (Math.random() - .5) * w)); for (let j = 0; j < m; j++) crew.step(1 / 60); } draw(); } }; window.__demo = { engine: { live } };
})();
