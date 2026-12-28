/* main.js - joins the window, the finger and the keys to the fight. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q), canvas = $('#stage'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paint = null; try { paint = Paint(canvas); } catch (e) { console.error(e); }
  if (!paint) { document.body.classList.add('still'); $('#ear').hidden = true; return; }
  const music = Music(SCORE), sound = Sound(music), fight = Fight(paint, sound, still); const ear = $('#ear'); let live, hinted = false, keys = null, ready = false, held = 0;
  const draw = () => paint.frame(fight.s);
  live = Live({
    canvas, maxDpr: 2, maxPixels: paint.small ? 1.0e6 : 1.9e6,
    resize: (w, h, d) => { paint.resize(canvas.width, canvas.height); fight.layout(w, h); if (!ready) { ready = true; for (let i = 0; i < 40; i++) fight.step(1 / 30); } else fight.step(0); draw(); },
    fps: () => fight.finger.on || fight.g.idle < 3 || fight.g.caught || fight.g.mode === 'dying' ? 60 : 30,
    frame: dt => { if (keys) steer(dt); fight.step(dt); draw(); held = fight.finger.on ? .7 : held - dt; const more = still ? held > 0 : !fight.resting(); if (!more) sound.rest(); return more; },
    lost: () => document.body.classList.add('still'),
  });
  const at = e => { const r = canvas.getBoundingClientRect(); return fight.place((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
  const press = (x, y) => { sound.wake(); fight.press(x, y); live.wake(); if (!hinted) { hinted = true; document.body.classList.add('touched'); } };
  canvas.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary) return; canvas.setPointerCapture(e.pointerId); keys = null; press(...at(e)); });
  canvas.addEventListener('pointermove', e => { if (!e.isPrimary) return; const p = at(e); if (fight.finger.on) fight.move(...p); else if (e.pointerType === 'mouse') { fight.hover(...p); if (fight.g.mode !== 'held') live.wake(); } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (e.isPrimary) fight.lift(); live.wake(); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  music.button(ear); ear.addEventListener('click', () => { sound.wake(); live.wake(); });
  // keyboard: space or enter calls the lightning, arrows steer it
  const steer = dt => { const V = fight.s.view, v = V[3] * .7 * dt; keys.x = Math.min(V[0] + V[2], Math.max(V[0], keys.x + ((keys.r | 0) - (keys.l | 0)) * v)); keys.y = Math.min(V[1] + V[3], Math.max(V[1], keys.y + ((keys.d | 0) - (keys.u | 0)) * v)); fight.move(keys.x, keys.y); };
  const map = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' };
  const onUi = e => e.target.closest && e.target.closest('a,button'); addEventListener('keydown', e => { if (onUi(e) || e.ctrlKey || e.metaKey || e.altKey) return; if (map[e.key] || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!keys) keys = { x: 0, y: 60 }; if (map[e.key]) keys[map[e.key]] = 1; if (!fight.finger.on && !e.repeat) press(keys.x, keys.y); } });
  addEventListener('keyup', e => { if (!keys) return; if (map[e.key]) keys[map[e.key]] = 0; if (!keys.l && !keys.r && !keys.u && !keys.d && (map[e.key] || e.key === ' ' || e.key === 'Enter')) fight.lift(); });
  live.wake();
  window.__art = { music, live, fight, paint, step: dt => { live.hold(true); for (let n = Math.max(1, Math.round(dt * 60)), i = 0; i < n; i++) fight.step(dt / n); draw(); }, go: () => live.hold(false) };
  window.__demo = { engine: { live } };
})();
