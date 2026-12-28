/* almanac.js - the real sun and moon for any night, seen from the south of England. Short standard formulas, good to a few minutes and about a degree. */
(() => {
  'use strict';
  const R = Math.PI / 180, LAT = 50.4 * R, LON = -3.6, sin = Math.sin, cos = Math.cos, OB = 23.44 * R;
  const days = t => t / 864e5 + 2440587.5 - 2451545;
  const place = (lon, lat, t) => {                                   // sky position -> height and compass direction
    const ra = Math.atan2(sin(lon) * cos(OB) - Math.tan(lat) * sin(OB), cos(lon)), de = Math.asin(sin(lat) * cos(OB) + cos(lat) * sin(OB) * sin(lon)), th = (280.46062 + 360.98564737 * days(t) + LON) * R, H = th - ra;
    return { alt: Math.asin(sin(LAT) * sin(de) + cos(LAT) * cos(de) * cos(H)), az: Math.atan2(sin(H), cos(H) * sin(LAT) - Math.tan(de) * cos(LAT)) + Math.PI }; };
  const sunLon = d => { const m = (357.529 + .98560028 * d) * R; return (280.459 + .98564736 * d + 1.915 * sin(m) + .02 * sin(2 * m)) * R; };
  const moonEcl = d => { const m = (134.963 + 13.064993 * d) * R, f = (93.272 + 13.22935 * d) * R, e = (297.85 + 12.190749 * d) * R; return [(218.316 + 13.176396 * d + 6.289 * sin(m) + 1.274 * sin(2 * e - m) + .658 * sin(2 * e)) * R, 5.128 * sin(f) * R]; };
  const lastSunday = (y, m) => { const d = new Date(Date.UTC(y, m + 1, 0)); return Date.UTC(y, m, d.getUTCDate() - d.getUTCDay(), 1); };
  window.almanac = (y, m, d) => {                                    // m from 0
    const noon = Date.UTC(y, m, d, 12); let dark = null, set = null;
    for (let i = 0; i < 14 * 60; i += 2) { const t = noon + i * 6e4, a = place(sunLon(days(t)), 0, t).alt / R; if (set === null && a < -.83) set = t; if (a < -9) { dark = t; break; } }
    const late = dark === null; if (late) { let best = 99; for (let i = 300; i < 900; i += 4) { const t = noon + i * 6e4, a = place(sunLon(days(t)), 0, t).alt; if (a < best) { best = a; dark = t; } } }
    const fire = dark, e = moonEcl(days(fire)), p = place(e[0], e[1], fire), el = ((e[0] - sunLon(days(fire))) / R % 360 + 360) % 360, summer = fire > lastSunday(y, 2) && fire < lastSunday(y, 9);
    const clock = t => { const q = new Date(Math.round((t + (summer ? 36e5 : 0)) / 3e5) * 3e5); return String(q.getUTCHours()).padStart(2, '0') + ':' + String(q.getUTCMinutes()).padStart(2, '0'); };
    return { dark: clock(fire), set: clock(set), phase: el * R, lit: (1 - cos(el * R)) / 2, alt: p.alt / R, az: (p.az / R + 360) % 360, waxing: el < 180 };
  };
})();
