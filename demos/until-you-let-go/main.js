/* main.js - joins the window, finger and keys to the shield. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q), canvas = $('#stage'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, body = document.body.classList; let metal = null; try { metal = Metal(canvas); } catch (e) { console.error(e); }
  if (!metal) { body.add('still'); $('#ear').hidden = true; return; }
  const music = Music(SCORE), sound = Sound(music), war = War(metal, sound, still), ear = $('#ear'), g = war.g; let live, rect, keys = {}; const draw = () => { war.draw(); metal.frame(war.s); };
  live = Live({ canvas, maxDpr: 2, maxPixels: metal.small ? 1.15e6 : 2.1e6,
    resize: (w, h) => { rect = canvas.getBoundingClientRect(); metal.resize(canvas.width, canvas.height, w / h); war.layout(w, h); g.px = war.s.span / canvas.height * 1.25; draw(); },
    fps: () => g.idle < 2 || Math.abs(g.w) > .02 || g.T < .02 || g.kept ? 60 : 30,
    frame: dt => { const k = (keys.ArrowRight || keys.ArrowDown ? 1 : 0) - (keys.ArrowLeft || keys.ArrowUp ? 1 : 0); g.keys = !!(k || keys[' ']); if (k) war.push(k * dt * 6); else if (keys[' ']) { g.w *= Math.exp(-dt * 8); g.idle = 0; } war.step(dt); draw(); const more = still ? g.held || g.idle < 2 || Math.abs(g.w) > .05 || g.kept > 0 && g.kept < 1 : !war.resting(); if (!more && sound.rest) sound.rest(); return more; },
    lost: () => body.add('still') });
  const at = e => [e.clientX - rect.left, e.clientY - rect.top], go = () => { body.add('touched'); sound.wake(); live.wake(); }; let down = false;
  canvas.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary) return; rect = canvas.getBoundingClientRect(); down = true; canvas.style.cursor = 'grabbing'; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} war.grab(...at(e)); go(); });
  canvas.addEventListener('pointermove', e => { if (down && e.isPrimary) { war.drag(...at(e)); live.wake(); } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (e.isPrimary) { down = false; canvas.style.cursor = ''; war.drop(); } });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  // left turns the war back, right lets it come, space holds the shield
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest && e.target.closest('a,button')) return; if (/^Arrow|^ $/.test(e.key)) { e.preventDefault(); keys[e.key] = 1; g.moved = 1; go(); } }); addEventListener('keyup', e => { keys[e.key] = 0; }); addEventListener('blur', () => { keys = {}; if (down) { down = false; war.drop(); } });
  music.button(ear); ear.addEventListener('click', () => { if (music.on) { sound.start(); live.wake(); } });
  live.wake(); window.__art = { music, sound, live, war, metal, draw, step: sec => { live.hold(true); for (let n = Math.max(1, Math.round(sec * 60)), i = 0; i < n; i++) war.step(sec / n); draw(); }, look: (T, t) => { live.hold(true); g.T = T; if (t !== undefined) g.t = t; draw(); }, go: () => live.hold(false) }; window.__demo = { engine: { live } };
})();
