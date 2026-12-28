/* reel.js - recorded sounds, all in one small file (music/touch.webm, or .m4a for browsers that cannot read it). Nothing is loaded before the visitor asks for sound. S.touch says where on the reel each one lies: [start, length, note]. */
window.Reel = S => {
  'use strict';
  let buf = null, job = null; const last = {}, kinds = ['webm', 'm4a'], rnd = (a, b) => a + (b - a) * Math.random();
  const decode = (c, b) => new Promise((ok, no) => { const p = c.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); });
  const disk = () => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'music/local.js'; s.onload = () => { const b = atob(window.MUSIC.touch), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); ok(u.buffer); }; s.onerror = no; document.head.appendChild(s); });
  const get = async c => { if (location.protocol === 'file:') return decode(c, await disk()); for (let i = 0; ; i++) try { const r = await fetch('music/touch.' + kinds[i]); if (!r.ok) throw new Error('no sound file'); return await decode(c, await r.arrayBuffer()); } catch (e) { if (i) throw e; } };
  return {
    get ready() { return !!buf; }, load: c => job = job || get(c).then(b => { buf = b; }).catch(e => { job = null; throw e; }),
    // one recording to the node `to`. o: note (MIDI number; the nearest recording is moved there), v how loud, t when, pan, len (then let go), soft (a lowpass in Hz), in (seconds to fade in). Never the same recording twice running where there is a choice
    play(c, to, name, o = {}) {
      if (!buf) return null; const L = S.touch[name], t = Math.max(o.t || 0, c.currentTime), pick = L.map((e, i) => [(o.note === undefined ? 0 : Math.abs(e[2] - o.note)) + (i === last[name] ? 2.5 : 0) + rnd(0, 1), i]).sort((a, b) => a[0] - b[0])[0][1], [at, d, n] = L[pick]; last[name] = pick;
      const s = c.createBufferSource(), g = c.createGain(), v = (o.v === undefined ? 1 : o.v) * rnd(.88, 1.06), r = o.note === undefined ? rnd(.97, 1.03) : Math.pow(2, (o.note - n) / 12) * rnd(.999, 1.001); let end = g; s.buffer = buf; s.playbackRate.value = r;
      if (o.soft) { const f = c.createBiquadFilter(); f.frequency.value = o.soft; f.Q.value = .4; s.connect(f); f.connect(g); } else s.connect(g); if (o.pan && c.createStereoPanner) { end = c.createStereoPanner(); end.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(end); } end.connect(to);
      if (o.in) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + o.in); } else g.gain.setValueAtTime(v, t); if (o.len && o.len < d / r) g.gain.setTargetAtTime(0, t + o.len, o.fade || .07); s.start(t, at, d); return { s, g, rate: r, end };
    }
  };
};
