/* main.js - joins the window, finger and keys to the labyrinth. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q), canvas = $('#stage'), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let stone = null; try { stone = Stone(canvas); } catch (e) { console.error(e); }
  if (!stone) { document.body.classList.add('still'); $('#ear').hidden = true; return; }
  const music = Music(SCORE), sound = Sound(music), story = Story(stone, sound, +new URLSearchParams(location.search).get('seed') || 0), ear = $('#ear'), told = $('#told'), body = document.body.classList; let live, rect, keys = {}; const draw = () => stone.frame(story.s);
  live = Live({ canvas, maxDpr: 2, maxPixels: stone.small ? 9e5 : 1.6e6,
    resize: (w, h) => { rect = canvas.getBoundingClientRect(); stone.resize(canvas.width, canvas.height, [1000 * w / h, 1000]); story.layout(w, h); story.step(0); draw(); },
    fps: () => story.g.idle < 4 || !['in', 'over'].includes(story.g.mode) ? 60 : 30,
    frame: dt => { push(dt); story.step(dt); draw(); const g = story.g; told.classList.toggle('now', (g.mode === 'kneel' && g.tm > 1 || g.mode === 'home' && g.tm < 5)); const more = still ? g.idle < 2 || !['in', 'home', 'over'].includes(g.mode) : !story.resting(); if (!more) sound.rest(); return more; },
    lost: () => body.add('still') });
  const at = e => [(e.clientX - rect.left) / rect.height * 1000, (e.clientY - rect.top) / rect.height * 1000], go = () => { body.add('touched'); sound.wake(); live.wake(); }; let down = false;
  canvas.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary) return; rect = canvas.getBoundingClientRect(); down = true; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} story.grab(...at(e)); go(); });
  canvas.addEventListener('pointermove', e => { if (down && e.isPrimary) { story.drag(...at(e)); live.wake(); } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (e.isPrimary) { down = false; story.drop(); } });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  // arrows pull the thread
  const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, push = () => { let x = 0, y = 0, n = 0; for (const k in keys) if (keys[k]) { x += DIR[k][0]; y += DIR[k][1]; n++; } if (n) story.lead([story.tip.x + x * .5, story.tip.y + y * .5]); else if (keys.was) story.lead(null); Object.defineProperty(keys, 'was', { value: n, writable: true, enumerable: false, configurable: true }); };
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest && e.target.closest('a,button')) return; if (DIR[e.key]) { e.preventDefault(); keys[e.key] = 1; go(); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (story.g.mode === 'over') story.grab(0, 0); go(); } }); addEventListener('keyup', e => { if (DIR[e.key]) keys[e.key] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  music.button(ear); ear.addEventListener('click', () => { sound.wake(); live.wake(); });
  // for tests: walk(sec) lets the thread find its own way, inwards or back to the gate
  const run = sec => { live.hold(true); for (let n = Math.max(1, Math.round(sec * 60)), i = 0; i < n; i++) story.step(1 / 60); draw(); }, walk = sec => { live.hold(true); let f = null, m = ''; for (let i = 0; i < sec * 60; i++) { const g = story.g, M = story.M; if (g.mode !== m) { m = g.mode; f = M.flow(...(m === 'home' ? [M.gate[0] * 1.13, M.gate[1] * 1.13] : [0, 0]), .2); } if (m === 'in' || m === 'home') { const d = f.dir(story.tip.x, story.tip.y); story.lead([story.tip.x + d[0] * .4, story.tip.y + d[1] * .4]); } else story.lead(null); story.step(1 / 60); } story.lead(null); draw(); return story.g.mode; };
  live.wake(); window.__art = { music, live, story, stone, step: run, walk, draw, go: () => live.hold(false) }; window.__demo = { engine: { live } };
})();
