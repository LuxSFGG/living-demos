/* main.js - joins the window, finger, keys and microphone to the cave. */
(() => {
  'use strict';
  const $ = q => document.querySelector(q), canvas = $('#stage'), still = matchMedia('(prefers-reduced-motion: reduce)').matches; let wall = null; try { wall = Wall(canvas); } catch (e) { console.error(e); }
  if (!wall) { document.body.classList.add('still'); $('#ear').hidden = true; return; }
  const music = Music(SCORE), sound = Sound(music), cave = Cave(wall, sound), ear = $('#ear'), mic = $('#mic'); let live, ready = false, fan = null, pid = null, listen = null, keyBlow = false, act = -9, told = 0; cave.calm = still;
  const draw = () => wall.frame(cave.s);
  live = Live({ canvas, maxDpr: 2, maxPixels: wall.small ? 1.0e6 : 1.9e6,
    resize: (w, h) => { wall.resize(canvas.width, canvas.height, [1000 * w / h, 1000]); cave.layout(w, h); if (!ready) { ready = true; for (let i = 0; i < 50; i++) cave.step(1 / 30); } else cave.step(0); draw(); },
    fps: () => cave.g.idle < 4 || cave.g.fire > .3 || cave.palm ? 60 : 30,
    frame: dt => { let b = fan || keyBlow ? 1 : 0; if (listen) b = Math.max(b, listen()); cave.blow(b); cave.step(dt); draw(); if (cave.g.peak > .4 && !told && !cave.g.placed) { told = 1; const h = $('.hint'); h.textContent = 'Now put your hand on the wall.'; document.body.classList.add('second'); setTimeout(() => document.body.classList.remove('second'), 9000); } if (b > .1 || cave.palm || cave.palms.length) act = cave.s.t; const more = still ? cave.s.t - act < .8 : !(cave.resting() && !listen); if (!more) sound.rest(); return more || !!listen; },
    lost: () => document.body.classList.add('still') });
  const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cave.W, (e.clientY - r.top) / r.height * 1000]; }, seen = () => document.body.classList.add('touched');
  canvas.addEventListener('pointerdown', e => { if (e.button) return; canvas.setPointerCapture(e.pointerId); const p = at(e); sound.wake(); live.wake(); if (cave.near(...p)) { fan = p; seen(); } else if (!cave.touchHand(...p)) { pid = e.pointerId; cave.g.placed = 1; document.body.classList.remove('second'); cave.press(...p, !!listen && false); } });
  canvas.addEventListener('pointermove', e => { if (e.pointerId === pid) cave.move(...at(e)); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { fan = null; if (e.pointerId === pid) { pid = null; cave.lift(); } live.wake(); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  const onUi = e => e.target.closest && e.target.closest('a,button'); addEventListener('keydown', e => { if (onUi(e) || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) { keyBlow = true; sound.wake(); seen(); live.wake(); } } else if (/^h$/i.test(e.key) && !e.repeat && !cave.palm) { cave.press(cave.W * (.25 + .5 * Math.random()), 560 + 200 * Math.random()); live.wake(); } });
  addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') keyBlow = false; else if (/^h$/i.test(e.key)) cave.lift(); }); addEventListener('blur', () => { keyBlow = false; cave.lift(); });
  // breath through the microphone: asked for only when the visitor presses the button, never recorded, never sent
  mic.addEventListener('click', async () => { if (listen) { listen.stop(); listen = null; mic.setAttribute('aria-pressed', 'false'); return; }
    try { const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }), A = window.AudioContext || window.webkitAudioContext, c = new A(), an = c.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = .5; c.createMediaStreamSource(st).connect(an); const d = new Float32Array(an.fftSize), f = new Uint8Array(an.frequencyBinCount); let floor = .012;
      listen = () => { an.getFloatTimeDomainData(d); an.getByteFrequencyData(f); let e = 0; for (const v of d) e += v * v; e = Math.sqrt(e / d.length); let lo = 0, all = 1; const hz = c.sampleRate / an.fftSize; for (let i = 1; i < f.length; i++) { all += f[i]; if (i * hz < 500) lo += f[i]; } floor = Math.min(.05, Math.max(.004, e < floor ? floor + (e - floor) * .1 : floor + (e - floor) * .0012)); const v = (e - floor * 2.6) / .10; return Math.min(1, Math.max(0, v)) * Math.min(1, lo / all * 4 + .35); };
      listen.stop = () => { st.getTracks().forEach(t => t.stop()); c.close(); }; mic.setAttribute('aria-pressed', 'true'); document.body.classList.add('listening'); seen(); live.wake();
    } catch (e) { document.body.classList.add('nomic'); mic.hidden = true; } });
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) mic.hidden = true;
  music.button(ear); ear.addEventListener('click', () => { sound.wake(); live.wake(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && listen) mic.click(); });
  live.wake(); window.__art = { music, live, cave, wall, step: dt => { live.hold(true); for (let n = Math.max(1, Math.round(dt * 60)), i = 0; i < n; i++) cave.step(dt / n); draw(); }, draw, go: () => live.hold(false) }; window.__demo = { engine: { live } };
})();
