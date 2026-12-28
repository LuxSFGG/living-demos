/* family.js - the relatives. Each is a list of numbers for one formula (see sky.js), so any moment of any of them can be worked out.
   n sparks, v speed m/s, k air drag, g weight, life s, trail s of glow left hanging, tau how fast that glow dies, spread, shape,
   split s (cousins), crackle, change s (colour change), a and b the two colours, t the colour of the trail, w thickness, light how bright, boom pitch. */
(() => {
  'use strict';
  const red = [1.5, .13, .06], green = [.13, 1.15, .28], blue = [.13, .32, 1.7], gold = [1.25, .55, .13], amber = [1.4, .42, .06],
    silver = [1.15, 1.08, .95], violet = [.8, .2, 1.5], lemon = [1.35, 1.05, .22], sea = [.08, 1, .95], rose = [1.45, .3, .5];
  const K = {
    gran: { name: 'Grandmother', n: 150, v: 56, k: 1.3, g: 8, life: 3.7, trail: 3.3, tau: 1.35, spread: .3, shape: 0, split: 0, crackle: 0, change: 9, a: gold, b: gold, t: amber, mix: .9, w: .5, light: 1.05, last: 7.2, boom: .8, cost: 95, seen: 2.9 },
    nell: { name: 'Aunt Nell', n: 210, v: 74, k: 1.5, g: 5, life: 2.5, trail: .3, tau: .16, spread: .07, shape: 0, split: 0, crackle: 0, change: 1.15, a: red, b: blue, t: red, mix: .2, w: .8, light: 1, last: 3.1, boom: 1.1, cost: 60, seen: 1.0 },
    twins: { name: 'The twins', n: 120, v: 62, k: 1.3, g: 4.6, life: 2.9, trail: .55, tau: .3, spread: .02, shape: 1, split: 0, crackle: 0, change: 9, a: green, b: violet, t: silver, mix: .1, w: .85, light: .8, last: 3.6, boom: 1.3, cost: 70, seen: 1.35 },
    cousins: { name: 'The cousins', n: 128, v: 66, k: 1.25, g: 4.4, life: 2.7, trail: .75, tau: .42, spread: .04, shape: 2, split: .85, crackle: 0, change: .85, a: lemon, b: [1, .82, .5], t: gold, mix: .6, w: .6, light: .85, last: 3.5, boom: 1.4, cost: 85, seen: 1.6 },
    father: { name: 'Father', n: 280, v: 98, k: 1.35, g: 4.6, life: 3.4, trail: 1.25, tau: .55, spread: .1, shape: 0, split: 0, crackle: 0, change: 1.7, a: [.05, .66, .66], b: rose, t: [.42, .55, .6], mix: .6, w: .6, light: 1.4, last: 4.8, boom: .55, cost: 140, seen: 1.35 },
    fitz: { name: 'Uncle Fitz', n: 120, v: 60, k: 1.35, g: 5, life: 1.5, trail: .8, tau: .4, spread: .35, shape: 0, split: 0, crackle: 1, change: 9, a: amber, b: amber, t: gold, mix: .6, w: .55, light: .8, last: 4.4, boom: 1.2, cost: 75, seen: 2.05 },
    baby: { name: 'The baby', n: 26, v: 26, k: 1.6, g: 3, life: 2.2, trail: .2, tau: .1, spread: .5, shape: 0, split: 0, crackle: 0, change: 9, a: silver, b: silver, t: silver, mix: 0, w: .8, light: .3, last: 2.6, boom: 2.4, cost: 0, seen: .8, blink: 1 },
  };
  let c = 0; for (const k in K) K[k].id = k, K[k].index = c++;
  window.KIN = K;
  /* one firework. t = the moment it bursts on its own clock, up = seconds it takes to climb */
  let serial = 1;
  window.shell = (kin, x, y, z, t, size, o) => {
    const h = n => { const s = Math.sin((serial * 7.13 + n) * 91.7) * 4375.5; return s - Math.floor(s); };
    serial++;
    const two = kin === 'twins', a = two ? h(1) * .9 - .45 : h(1) * 6.283, b = (h(2) - .5) * (two ? .7 : 1.2), ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    return Object.assign({ kin: K[kin], x, y, z, t, size: size || 1, up: 1.15 + (y - 90) / 260, from: [(h(3) - .5) * 26, 2, z + 2], seed: 1 + h(4) * 40,
      rot: [ca, sa * cb, sa * sb, -sa, ca * cb, ca * sb, 0, -sb, cb], puffs: 11 }, o);
  };
  window.brightness = (s, age) => {                                // how much light it throws on the smoke, the water and the faces
    if (age < 0 || age > s.kin.last) return 0;
    const L = s.kin.life * Math.sqrt(s.size), q = age / L, body = q < 1 ? Math.pow(1 - q, .7) : 0, tail = s.kin.trail > 1 ? .35 * Math.exp(-Math.max(0, age - L * .5) / 1.6) : 0;
    const crack = s.kin.crackle && age > L * .8 && age < L + 1.9 ? .7 * (Math.sin(age * 91 + s.seed) > 0 ? 1 : .35) * (1 - (age - L * .8) / 2.6) : 0;
    return (2.6 * Math.exp(-age / .07) + body + tail + crack) * s.kin.light * s.size * s.size;
  };
})();
