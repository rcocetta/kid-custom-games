/*
 * Wizard Batt-Oli — spell effects and spell icons, drawn in code.
 * Plain script, works from file://.  Load after assets.js.  Everything is on window.WizSpells.
 *
 * Effects return PRIMITIVES (same format as WizAssets.drawFighter: { d, fill?, stroke?, width?, opacity? }),
 * in world coordinates, so the game paints them with WizAssets.drawToCanvas and the review page with toSvg.
 * Every effect takes a time/phase argument so it can animate.
 *
 *   SPELLS                       data for the 4 spells (name, damage, colours, key; castAt = seconds from the key press
 *                                to the spell leaving the wand; Vortex speed in scene px/s, 30% slower than the first draft)
 *   lightning(a, b, seed, t)     Fulminatrix bolt from point a to point b: dark blue + bright yellow, forks
 *   tornado(x, floorY, h, t, floating)   Vortex: grey + white funnel with its foot at (x, floorY), h tall; t spins it;
 *                                floating = no dust (a high tornado flying at head height)
 *   shield(x, y, r, t)           Defendo: light blue bubble wall centred at (x, y), r = half height; t shimmers
 *   flash(x, y, r, t)            Lumi: dash of white light, t 0..1 = grows then fades
 *   blinded(head, r, t)          Lumi after-effect on the enemy: white sparkles circling the eyes
 *   sparks(x, y, color, t)       hit burst, t 0..1
 *   poof(x, y, r, t)             a spell vanishing: grey-white puffs drifting out and fading, t 0..1
 *   charged(x, floorY, h, t)     crackles of Fulminatrix lightning round a Vortex (same x/floorY/h as tornado)
 *   icon(key)                    SVG string (viewBox 0 0 120 120): round spell button picture
 */
(function () {
  'use strict';
  const O = '#2E2A36';
  const A = window.WizAssets;

  const SPELLS = [
    { key: 'fulminatrix', name: 'Fulminatrix', what: 'Lightning', damage: 6, castAt: 0.28, color: '#2341B8', glow: '#FFE53B' },
    { key: 'vortex', name: 'Vortex', what: 'Tornado', damage: 8, castAt: 0.42, speed: 392, color: '#8E95A3', glow: '#FFFFFF' },
    { key: 'defendo', name: 'Defendo', what: 'Shield', damage: 0, takes: 0.2, color: '#5EC4F5', glow: '#CFF0FF' },
    { key: 'lumi', name: 'Lumi', what: 'Light', damage: 4, blind: 5, color: '#FFE9A8', glow: '#FFFFFF' },
  ];
  const BOLT = { glow: '#4C6BFF', ink: O, dark: '#2341B8', yellow: '#FFE53B', white: '#FFFFFF' };

  const f1 = (n) => (Math.round(n * 10) / 10).toString();
  const pathOf = (pts) => 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L');
  // small seeded random (mulberry32)
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Zig-zag points from a to b.
  function zigzag(a, b, n, amp, r) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const pts = [a];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const off = (r() * 2 - 1) * amp * (i % 2 ? 1 : -0.7);
      pts.push([a[0] + dx * t + nx * off, a[1] + dy * t + ny * off]);
    }
    pts.push(b);
    return pts;
  }

  /** Fulminatrix: dark blue + bright yellow lightning.  seed changes the shape (re-roll every ~60 ms to crackle). */
  function lightning(a, b, seed, t) {
    const r = rng(seed || 1);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const main = zigzag(a, b, Math.max(4, Math.round(len / 34)), 22, r);
    const forks = [];
    for (let i = 1; i < main.length - 1; i++) {
      if (r() < 0.45) {
        const p = main[i];
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6);
        const fl = 30 + r() * 50;
        forks.push(zigzag(p, [p[0] + Math.cos(ang) * fl, p[1] + Math.sin(ang) * fl], 3, 8, r));
      }
    }
    const all = [main].concat(forks);
    const out = [];
    const flick = t == null ? 1 : 0.8 + 0.2 * Math.sin(t * 40);
    all.forEach((pts, i) => out.push({ d: pathOf(pts), stroke: BOLT.glow, width: i ? 14 : 30, opacity: 0.28 * flick }));
    all.forEach((pts, i) => out.push({ d: pathOf(pts), stroke: BOLT.ink, width: i ? 9 : 16 }));
    all.forEach((pts, i) => out.push({ d: pathOf(pts), stroke: BOLT.dark, width: i ? 6 : 11 }));
    all.forEach((pts, i) => out.push({ d: pathOf(pts), stroke: BOLT.yellow, width: i ? 2.5 : 5.5 }));
    out.push({ d: pathOf(main), stroke: BOLT.white, width: 1.8, opacity: 0.9 });
    // crackle balls at both ends
    out.push({ d: circle(b[0], b[1], 16), fill: BOLT.yellow, stroke: BOLT.dark, width: 5 });
    out.push({ d: circle(b[0], b[1], 7), fill: BOLT.white });
    out.push({ d: circle(a[0], a[1], 9), fill: BOLT.yellow, stroke: BOLT.dark, width: 4 });
    return out;
  }

  function circle(cx, cy, r) {
    return A._ell(cx, cy, r, r);
  }

  /** Vortex: grey + white tornado standing at (x, floorY), h tall.  t (seconds) spins the stripes. */
  function tornado(x, floorY, h, t, floating) {
    t = t || 0;
    const out = [];
    const top = floorY - h, wTop = h * 0.42, wBot = h * 0.07;
    const sway = (y) => Math.sin((y - floorY) / h * 3.2 + t * 6) * h * 0.06; // the funnel wobbles
    const half = (y) => wBot + (wTop - wBot) * Math.pow((floorY - y) / h, 1.25);
    // silhouette: left edge up, top lip, right edge down
    const N = 10, L = [], R = [];
    for (let i = 0; i <= N; i++) {
      const y = floorY - (h * i) / N;
      L.push([x + sway(y) - half(y), y]);
      R.push([x + sway(y) + half(y), y]);
    }
    let d = 'M' + f1(L[0][0]) + ' ' + f1(L[0][1]);
    for (let i = 1; i <= N; i++) d += ' L' + f1(L[i][0]) + ' ' + f1(L[i][1]);
    const tc = [x + sway(top), top];
    d += ' Q' + f1(tc[0]) + ' ' + f1(top - h * 0.1) + ' ' + f1(R[N][0]) + ' ' + f1(R[N][1]);
    for (let i = N - 1; i >= 0; i--) d += ' L' + f1(R[i][0]) + ' ' + f1(R[i][1]);
    d += ' Z';
    // dust cloud at the foot
    if (!floating) [-1, 1].forEach((s) => out.push({ d: A._ell(x + s * h * 0.12, floorY - 4, h * 0.11, h * 0.05), fill: '#C9CED6', stroke: O, width: 3.5 }));
    out.push({ d, fill: '#B5BAC4', stroke: O, width: 4.5 });
    // spinning stripes: white and darker grey bands that slide around the funnel
    for (let i = 0; i < 9; i++) {
      const y = floorY - h * (0.08 + i * 0.105);
      const hw = half(y), cx = x + sway(y);
      const ph = (t * 3 + i * 0.37) % 1; // where the stripe is on its way round
      const x0 = cx - hw * 0.92, x1 = cx - hw * 0.92 + hw * 1.84 * Math.min(1, ph * 1.6 + 0.25);
      const bend = h * 0.035;
      out.push({ d: `M${f1(x0)} ${f1(y - bend)} Q${f1((x0 + x1) / 2)} ${f1(y + bend * 1.6)} ${f1(x1)} ${f1(y - bend)}`, stroke: i % 2 ? '#7D8492' : '#FFFFFF', width: Math.max(3, h * 0.035), opacity: 0.95 });
    }
    // open top lip
    out.push({ d: A._ell(tc[0], top + 2, wTop * 0.92, h * 0.06), fill: '#E6E9EE', stroke: O, width: 3.5 });
    out.push({ d: A._ell(tc[0], top + 2, wTop * 0.55, h * 0.03), fill: '#8E95A3' });
    // flying bits
    for (let i = 0; i < 4; i++) {
      const a = t * 7 + i * 1.6;
      const y = floorY - h * (0.25 + 0.18 * i);
      const hx = half(y) * 1.25;
      out.push({ d: A._ell(x + sway(y) + Math.cos(a) * hx, y + Math.sin(a) * 6, 5, 3.5, a * 50), fill: i % 2 ? '#FFFFFF' : '#7D8492', stroke: O, width: 2.5 });
    }
    return out;
  }

  /** Defendo: light blue shield bubble (a tall oval wall) centred at (x, y), r = half its height. */
  function shield(x, y, r, t) {
    t = t || 0;
    const rx = r * 0.42, out = [];
    const pulse = 1 + Math.sin(t * 8) * 0.02;
    out.push({ d: A._ell(x, y, rx * 1.18 * pulse, r * 1.08 * pulse), fill: '#BFEAFF', opacity: 0.25 });
    out.push({ d: A._ell(x, y, rx * pulse, r * pulse), fill: '#8FD8FF', stroke: '#2E8FD6', width: 6, opacity: 0.55 });
    out.push({ d: A._ell(x, y, rx * pulse, r * pulse), stroke: O, width: 3, opacity: 0.7 });
    // honeycomb shimmer
    const hex = [];
    const s = r * 0.16;
    for (let row = -5; row <= 5; row++) {
      for (let col = -2; col <= 2; col++) {
        const cx = x + col * s * 1.5, cy = y + row * s * 0.87 * 2 + (col % 2 ? s * 0.87 : 0);
        const nx = (cx - x) / (rx * 0.85), ny = (cy - y) / (r * 0.85);
        if (nx * nx + ny * ny > 1) continue;
        let d = '';
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k;
          d += (k ? ' L' : 'M') + f1(cx + Math.cos(a) * s * 0.92) + ' ' + f1(cy + Math.sin(a) * s * 0.92);
        }
        hex.push(d + ' Z');
      }
    }
    out.push({ d: hex.join(' '), stroke: '#FFFFFF', width: 2, opacity: 0.35 + 0.2 * Math.sin(t * 5) });
    // shine
    out.push({ d: `M${f1(x - rx * 0.55)} ${f1(y - r * 0.55)} Q${f1(x - rx * 0.2)} ${f1(y - r * 0.9)} ${f1(x + rx * 0.3)} ${f1(y - r * 0.82)}`, stroke: '#FFFFFF', width: 6, opacity: 0.85 });
    out.push({ d: `M${f1(x - rx * 0.7)} ${f1(y - r * 0.2)} L${f1(x - rx * 0.72)} ${f1(y - r * 0.05)}`, stroke: '#FFFFFF', width: 6, opacity: 0.85 });
    return out;
  }

  // 4-point twinkle star
  function twinkle(x, y, r, fill, opacity) {
    const k = 0.2;
    return { d: `M${f1(x)} ${f1(y - r)} Q${f1(x + r * k)} ${f1(y - r * k)} ${f1(x + r)} ${f1(y)} Q${f1(x + r * k)} ${f1(y + r * k)} ${f1(x)} ${f1(y + r)} Q${f1(x - r * k)} ${f1(y + r * k)} ${f1(x - r)} ${f1(y)} Q${f1(x - r * k)} ${f1(y - r * k)} ${f1(x)} ${f1(y - r)} Z`, fill, stroke: O, width: 2.5, opacity };
  }

  /** Lumi: a dash of white light at (x, y).  t 0..1: flashes big, then fades. */
  function flash(x, y, r, t) {
    t = t == null ? 0.3 : t;
    const grow = Math.min(1, t / 0.25), fade = t < 0.4 ? 1 : Math.max(0, 1 - (t - 0.4) / 0.6);
    const R = r * (0.4 + 0.6 * grow);
    const out = [];
    out.push({ d: circle(x, y, R * 1.25), fill: '#FFF8D6', opacity: 0.35 * fade });
    // rays
    const rays = [];
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI / 6) * i + t * 0.8;
      const l = R * (i % 2 ? 0.9 : 1.2);
      const w = 0.09;
      rays.push(`M${f1(x + Math.cos(a - w) * R * 0.3)} ${f1(y + Math.sin(a - w) * R * 0.3)} L${f1(x + Math.cos(a) * l)} ${f1(y + Math.sin(a) * l)} L${f1(x + Math.cos(a + w) * R * 0.3)} ${f1(y + Math.sin(a + w) * R * 0.3)} Z`);
    }
    out.push({ d: rays.join(' '), fill: '#FFFFFF', stroke: '#FFE9A8', width: 3, opacity: fade });
    out.push({ d: circle(x, y, R * 0.45), fill: '#FFFFFF', stroke: '#FFE9A8', width: 5, opacity: fade });
    out.push(twinkle(x - R * 0.7, y - R * 0.5, R * 0.16, '#FFFFFF', fade));
    out.push(twinkle(x + R * 0.6, y + R * 0.6, R * 0.12, '#FFFFFF', fade));
    return out;
  }

  /** After Lumi: white/yellow sparkles circling the enemy's head (head = [x, y], r = head radius). */
  function blinded(head, r, t) {
    t = t || 0;
    const out = [];
    out.push({ d: A._ell(head[0], head[1] + r * 0.05, r * 1.05, r * 0.32), fill: '#FFFFFF', opacity: 0.45 + 0.15 * Math.sin(t * 6) });
    for (let i = 0; i < 4; i++) {
      const a = t * 3 + (Math.PI / 2) * i;
      out.push(twinkle(head[0] + Math.cos(a) * r * 1.35, head[1] + Math.sin(a) * r * 0.45, r * (i % 2 ? 0.28 : 0.36), i % 2 ? '#FFE9A8' : '#FFFFFF'));
    }
    return out;
  }

  /** Hit burst at (x, y) in a colour.  t 0..1. */
  function sparks(x, y, color, t) {
    t = t == null ? 0.3 : t;
    const out = [], fade = 1 - t;
    const R = 20 + 50 * t;
    const pts = [];
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI / 8) * i;
      const rr = i % 2 ? R * 0.5 : R;
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    out.push({ d: pathOf(pts) + ' Z', fill: color, stroke: O, width: 4, opacity: fade });
    out.push({ d: circle(x, y, R * 0.3), fill: '#FFFFFF', opacity: fade });
    return out;
  }

  function poof(x, y, r, t) {
    t = t == null ? 0.3 : t;
    const out = [], fade = Math.max(0, 1 - t * t);
    for (let i = 0; i < 7; i++) {
      const a = (Math.PI * 2 / 7) * i + 0.4, d = r * (0.25 + 0.75 * t), pr = r * (0.42 - 0.22 * t) * (i % 2 ? 0.8 : 1);
      out.push({ d: circle(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, pr), fill: i % 2 ? '#C9CED8' : '#F2F4F8', stroke: O, width: 3, opacity: fade });
    }
    out.push({ d: circle(x, y, r * 0.45 * (1 - t)), fill: '#FFFFFF', opacity: fade });
    return out;
  }

  function charged(x, floorY, h, t) {
    const r = rng(Math.floor(t * 20) + 7);
    const out = [{ d: circle(x, floorY - h * 0.5, h * (0.55 + 0.06 * Math.sin(t * 40))), fill: BOLT.yellow, opacity: 0.3 }];
    for (let i = 0; i < 4; i++) {
      const y0 = floorY - h * (0.1 + 0.8 * r()), y1 = floorY - h * (0.1 + 0.8 * r());
      const w0 = h * (0.2 + 0.35 * (floorY - y0) / h), w1 = h * (0.2 + 0.35 * (floorY - y1) / h);
      const pts = i % 2 ? zigzag([x + w0, y0], [x - w1, y1], 5, 14, r) : zigzag([x - w0, y0], [x + w1, y1], 5, 14, r);
      out.push({ d: pathOf(pts), stroke: BOLT.dark, width: 8 });
      out.push({ d: pathOf(pts), stroke: BOLT.yellow, width: 4 });
    }
    return out;
  }

  // ---------- Spell icons (round buttons) ----------
  function prims(list) {
    return list.map((p) => {
      let a = `d="${p.d}" fill="${p.fill || 'none'}"`;
      if (p.stroke) a += ` stroke="${p.stroke}" stroke-width="${p.width}" stroke-linecap="round" stroke-linejoin="round"`;
      if (p.opacity != null) a += ` opacity="${p.opacity}"`;
      return `<path ${a}/>`;
    }).join('');
  }
  const ICON_BG = { fulminatrix: '#FFE53B', vortex: '#DDE2EA', defendo: '#BFEAFF', lumi: '#7E6BC4' };
  /** icon(key) -> SVG string (viewBox 0 0 120 120). */
  function icon(key) {
    let body;
    if (key === 'fulminatrix') {
      body = prims([
        { d: 'M66 12 L34 64 L56 64 L44 108 L88 48 L64 48 L78 12 Z', fill: '#2341B8', stroke: O, width: 5 },
        { d: 'M64 22 L46 56 L66 56 L58 86 L78 56 L56 56 Z', fill: '#FFE53B' },
      ]);
    } else if (key === 'vortex') {
      body = prims(tornado(60, 104, 90, 0.15));
    } else if (key === 'defendo') {
      body = prims(shield(60, 60, 46, 0));
    } else {
      body = prims(flash(60, 60, 50, 0.3));
    }
    const id = 'wizclip-' + key;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><clipPath id="${id}"><circle cx="60" cy="60" r="54"/></clipPath></defs>` +
      `<circle cx="60" cy="60" r="56" fill="${ICON_BG[key] || '#FFF'}"/><g clip-path="url(#${id})">${body}</g>` +
      `<circle cx="60" cy="60" r="56" fill="none" stroke="${O}" stroke-width="6"/></svg>`;
  }

  window.WizSpells = { SPELLS, lightning, tornado, shield, flash, blinded, sparks, poof, charged, twinkle, icon };
})();
