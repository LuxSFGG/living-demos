/* main.js - joins the window, finger and keys to the deep. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q), canvas = $('#stage'), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let sea = null; try { sea = Sea(canvas); } catch (e) { console.error(e); }
  if (!sea) { document.body.classList.add('still'); $('#ear').hidden = true; return; }
  const music = Music(SCORE), sound = Sound(music), deep = Deep(sea, sound), ear = $('#ear'); let live, ready = false, pid = null, keys = null;
  const draw = () => sea.frame(deep.s), dir = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' };
  live = Live({ canvas, maxDpr: 2, maxPixels: sea.small ? 9.5e5 : 1.8e6,
    resize: (w, h) => { sea.resize(canvas.width, canvas.height, [1000 * w / h, 1000]); deep.layout(w, h); if (!ready) { ready = true; for (let i = 0; i < 90; i++) deep.step(1 / 30); } else deep.step(0); draw(); },
    fps: () => deep.g.held || deep.g.idle < 3 || deep.g.mood !== 'away' || deep.g.dark ? 60 : 30,
    frame: dt => { if (keys) { const v = 260 * dt; keys.x += ((keys.r ? 1 : 0) - (keys.l ? 1 : 0)) * v; keys.y += ((keys.d ? 1 : 0) - (keys.u ? 1 : 0)) * v; keys.x = Math.min(deep.W - 20, Math.max(20, keys.x)); keys.y = Math.min(940, Math.max(60, keys.y)); deep.move(keys.x, keys.y); }
      deep.step(dt); draw(); const more = still ? deep.g.held || deep.g.idle < 6 || deep.g.dark > 0 : !deep.resting(); if (!more) sound.rest(); return more; },
    lost: () => document.body.classList.add('still') });
  const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * deep.W, (e.clientY - r.top) / r.height * 1000]; }, begin = () => { document.body.classList.add('touched'); sound.wake(); live.wake(); };
  canvas.addEventListener('pointerdown', e => { if (e.button || pid !== null) return; pid = e.pointerId; canvas.setPointerCapture(pid); deep.touch = e.pointerType !== 'mouse'; deep.hold(...at(e)); begin(); });
  canvas.addEventListener('pointermove', e => { if (e.pointerId === pid) deep.move(...at(e)); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (e.pointerId !== pid) return; pid = null; deep.drop(); live.wake(); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  const onUi = e => e.target.closest && e.target.closest('a,button');
  addEventListener('keydown', e => { if (onUi(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = dir[e.key]; if (!k && e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!keys) { const L = deep.lamp, y = L[1] + deep.lift(); keys = { x: L[0], y }; deep.hold(L[0], y); begin(); } if (k) keys[k] = 1; else keys.hold = 1; });
  addEventListener('keyup', e => { if (!keys) return; const k = dir[e.key]; if (k) keys[k] = 0; else if (e.key === ' ' || e.key === 'Enter') keys.hold = 0; if (!keys.hold && !keys.l && !keys.r && !keys.u && !keys.d) { keys = null; deep.drop(); } });
  addEventListener('blur', () => { if (keys) { keys = null; deep.drop(); } });
  music.button(ear); ear.addEventListener('click', () => { sound.wake(); live.wake(); });
  live.wake(); window.__art = { music, live, deep, sea, step: dt => { live.hold(true); for (let n = Math.max(1, Math.round(dt * 60)), i = 0; i < n; i++) deep.step(dt / n); draw(); }, draw, go: () => live.hold(false) }; window.__demo = { engine: { live } };
})();
