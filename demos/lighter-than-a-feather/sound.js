/* sound.js - real things only: a harp, a lute-like string, a flute, skin, wood and metal, all recorded, on one small reel (music/touch.webm). Nothing hums, nothing plays by itself.
   Silent, and nothing is loaded, until the loudspeaker is pressed. Every burden that comes out plays the next few notes of one tune; at the end you hear the whole of it. */
window.Sound = () => {
  'use strict';
  const T = window.SCORE, AC = window.AudioContext || window.webkitAudioContext, me = { on: false, ready: false }, last = {}, rnd = (a, b) => a + (b - a) * Math.random(); let A = null, out, end, reel = null, load = null, timer = 0, away = false, tuneAt = 0;
  // from a folder on disk a page may not fetch, so there the reel comes as a script
  const local = () => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'music/local.js'; s.onload = () => { const b = atob(window.MUSIC.touch), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); window.MUSIC = null; ok(u.buffer); }; s.onerror = no; document.head.appendChild(s); });
  const get = async k => { const r = await fetch('music/touch.' + k); if (!r.ok) throw new Error('sound ' + r.status); return r.arrayBuffer(); }, decode = b => new Promise((ok, no) => { const p = A.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); });
  const fetchAll = async () => { if (location.protocol === 'file:') return decode(await local()); try { return await decode(await get('webm')); } catch (e) { return decode(await get('m4a')); } };          // m4a for browsers that cannot read the first
  const fade = (v, t) => out.gain.setTargetAtTime(v, A.currentTime, t);
  const build = () => { try { A = new AC({ sampleRate: 32000 }); } catch (e) { A = new AC(); } const lim = A.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 10; lim.attack.value = .002; lim.release.value = .2; end = A.createGain(); end.gain.value = .9; lim.connect(end); end.connect(A.destination); out = A.createGain(); out.gain.value = 0; out.connect(lim); };
  me.play = () => { if (!AC) return Promise.resolve(false); if (!A) build(); me.on = true; clearTimeout(timer); A.resume(); if (!load) load = fetchAll().then(b => { reel = b; me.ready = true; }).catch(e => { console.error(e); load = null; me.on = false; }); return load.then(() => { if (me.on) fade(1, .05); return me.on; }); };
  const nap = ms => { clearTimeout(timer); timer = setTimeout(() => { if (A && (!me.on || away)) A.suspend(); }, ms); };
  me.stop = () => { me.on = false; if (A) { fade(0, .05); nap(400); } };
  // the picture sleeps: what is ringing rings out, then the sound sleeps too
  me.rest = r => { if (!A || r === away) return; away = r; if (r) { if (document.hidden) fade(0, .03); nap(document.hidden ? 200 : 2500); } else if (me.on) { clearTimeout(timer); A.resume(); fade(1, .05); } };
  me.wake = () => { if (!document.hidden) me.rest(false); if (A && me.on && A.state !== 'running') A.resume(); };
  // one recording, never the same one twice running, never quite the same
  const hit = (name, v, o = {}) => { if (!me.on || !reel || away) return null; const L = T[name]; let k = o.k === undefined ? Math.random() * L.length | 0 : o.k; if (o.k === undefined && L.length > 1 && k === last[name]) k = (k + 1) % L.length; last[name] = k; const s = A.createBufferSource(), g = A.createGain(), t = A.currentTime + .01 + (o.wait || 0); s.buffer = reel; s.playbackRate.value = o.pitched ? 1 : rnd(.95, 1.06); g.gain.value = v * rnd(.86, 1.08); s.connect(g); let to = g; if (A.createStereoPanner && o.pan) { const p = A.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, o.pan)); g.connect(p); to = p; } to.connect(out); s.start(t, L[k][0], L[k][1]); return g; };
  let song = null;
  me.beat = v => hit('beat', .9 * v, { pan: -.3 }); me.tear = (k, n) => { hit(k, .8, { pan: -.25 }); hit('tune', .95, { k: Math.min(5, n), pitched: true, wait: .10 }); };
  me.snap = x => hit('snap', .95, { pan: x }); me.plop = (v, x) => hit('splash', .8 * v, { pan: x }); me.clink = x => hit('clink', .7, { pan: x }); me.glare = () => hit('glare', 1, { pitched: true }); me.level2 = () => hit('level', .9, { pitched: true });
  me.bird = () => hit('bird', .9, { pitched: true, pan: -.2 }); me.end = () => { song = hit('end', 1, { pitched: true }); }; me.begin = () => { if (song) song = null; };
  me.level = () => { if (!A) return null; if (!me.an) { me.an = A.createAnalyser(); me.an.fftSize = 8192; end.connect(me.an); me.d = new Float32Array(8192); return [0, 0]; } me.an.getFloatTimeDomainData(me.d); let p = 0, e = 0; for (const v of me.d) { p = Math.max(p, Math.abs(v)); e += v * v; } return [p, Math.sqrt(e / 8192)]; }; me.state = () => A ? A.state : 'none';      // for tests
  me.button = b => { const show = () => { b.setAttribute('aria-pressed', me.on); b.setAttribute('aria-label', me.on ? 'Turn the sound off' : 'Turn the sound on'); }; show(); b.addEventListener('click', () => { if (me.on) me.stop(); else me.play().then(show); show(); }); };
  return me;
};
