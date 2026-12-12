/*
 * Wizard Batt-Oli — arena art and the trophy, drawn as SVG strings in code
 * (cartoon style shared with the other games: thick #2E2A36 rounded outline, friendly colours).
 *
 * The duel is INDOORS, in a ROUND arena seen from the inside: grey stone floor, a short wall all round painted
 * in red / yellow / blue panels, and tiers of benches behind it full of spectators in green robes (a few in other
 * colours).  Above them, the stone hall: arched windows on a starry night, banners, floating candles.
 *
 * Load with <script src="arena.js"></script> (after assets.js, works from file://).  window.WizArena:
 *   arena()        one SVG string, every layer (viewBox 0 0 1200 520)
 *   layers         { hall, stands, floor }: full-size SVG strings drawn back to front (hall is opaque)
 *   floorY         y where the duellists' feet stand; minX / maxX: usable x range
 *   trophy()       the golden fox statue, SVG string (viewBox 0 0 240 300)
 *   spectator(x, y, s, look)   one spectator (SVG fragment).  look: { skin, hair, robe, hat, scarf, flag (colour keys), cheer, wand }
 *   palette
 */
(function () {
  'use strict';
  const W = 1200, H = 520;
  const O = '#2E2A36';
  const SW = 4;
  const f1 = (n) => (Math.round(n * 10) / 10).toString();

  const P = {
    stone: '#5E5287', stoneDark: '#4A3F70', stoneLine: '#433966', stoneHi: '#74689C',
    night: '#1F2B63', nightLow: '#33458A', star: '#FFF4C2', moon: '#FFF1B8',
    floor: '#A9ADB5', floorLight: '#BEC2C9', floorDark: '#8D919A', floorLine: '#7F838C',
    wall: ['#E5383B', '#FFD34E', '#3D6FD8'], wallShade: ['#B32528', '#E5A82A', '#2B52A8'], wallCap: '#D9DCE2',
    bench: '#9A6A44', benchDark: '#74492A', candle: '#FFF6E0', flame: '#FFB830', glow: '#FFE9A8',
    gold: '#F2C84B', goldShade: '#C9971E', goldHi: '#FFF1B8', goldDeep: '#A87A10',
  };

  // small seeded random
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

  // The round arena: floor ellipse (centre CX, CY), back edge at CY - RY.
  const CX = 600, CY = 470, RX = 820, RY = 190;
  const FLOOR_Y = 446;
  const WALL_H = 46;
  // point on an ellipse of radii (rx, ry) at angle th (0 = right, 90 = back, 180 = left), lifted by `lift`
  const ep = (rx, ry, th, lift) => [CX + rx * Math.cos(th * Math.PI / 180), CY - ry * Math.sin(th * Math.PI / 180) - (lift || 0)];
  const arcPts = (rx, ry, a0, a1, lift, n) => {
    const out = [];
    for (let i = 0; i <= n; i++) out.push(ep(rx, ry, a0 + (a1 - a0) * i / n, lift));
    return out;
  };
  const poly = (pts) => 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join(' L');

  function path(d, fill, stroke, w, extra) {
    return `<path d="${d}" fill="${fill || 'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${w || SW}" stroke-linecap="round" stroke-linejoin="round"` : ''}${extra || ''}/>`;
  }
  function limb(d, color, w) { return path(d, null, O, w + SW * 2) + path(d, null, color, w); }
  function star5(cx, cy, r, fill, w) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.48 : r;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return path(poly(pts) + ' Z', fill, O, w || 2.5);
  }
  function twinkle(x, y, r, fill, w) {
    const k = 0.2;
    return path(`M${f1(x)} ${f1(y - r)} Q${f1(x + r * k)} ${f1(y - r * k)} ${f1(x + r)} ${f1(y)} Q${f1(x + r * k)} ${f1(y + r * k)} ${f1(x)} ${f1(y + r)} Q${f1(x - r * k)} ${f1(y + r * k)} ${f1(x - r)} ${f1(y)} Q${f1(x - r * k)} ${f1(y - r * k)} ${f1(x)} ${f1(y - r)} Z`, fill, w === 0 ? null : O, w || 2);
  }

  // ---------- Hall (opaque back layer) ----------
  function window_(x, y, w, h, r) {
    // tall arched window, night sky with stars + optional moon
    const d = `M${x} ${y + h} L${x} ${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} L${x + w} ${y + h} Z`;
    let s = path(d, P.stoneHi, O, 14) + path(d, P.night);
    s += `<path d="M${x} ${y + h * 0.55} L${x + w} ${y + h * 0.55} L${x + w} ${y + h} L${x} ${y + h} Z" fill="${P.nightLow}" opacity="0.7"/>`;
    for (let i = 0; i < 7; i++) s += twinkle(x + 12 + r() * (w - 24), y + 14 + r() * (h - 30), 3 + r() * 4, P.star, 0);
    s += path(d, null, O, SW);
    // window bars
    s += path(`M${x + w / 2} ${y + 6} L${x + w / 2} ${y + h} M${x} ${y + h * 0.55} L${x + w} ${y + h * 0.55}`, null, P.stoneDark, 6);
    return s;
  }
  function banner(x, y, w, h, color, shade) {
    let s = path(`M${x - 8} ${y} L${x + w + 8} ${y}`, null, P.benchDark, 8);
    s += path(`M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x + w / 2} ${y + h - 26} L${x} ${y + h} Z`, color, O, SW);
    s += path(`M${x + 8} ${y + 4} L${x + 8} ${y + h - 14}`, null, shade, 5);
    s += star5(x + w / 2, y + h * 0.42, w * 0.28, '#FFF1B8', 3);
    return s;
  }
  function candle(x, y) {
    let s = `<circle cx="${x}" cy="${y - 20}" r="22" fill="${P.glow}" opacity="0.35"/>`;
    s += path(`M${x - 7} ${y} L${x - 7} ${y - 22} Q${x} ${y - 25} ${x + 7} ${y - 22} L${x + 7} ${y} Q${x} ${y + 3} ${x - 7} ${y} Z`, P.candle, O, 3);
    s += path(`M${x} ${y - 24} Q${x - 7} ${y - 33} ${x} ${y - 44} Q${x + 7} ${y - 33} ${x} ${y - 24} Z`, P.flame, O, 2.5);
    s += path(`M${x} ${y - 28} Q${x - 2.5} ${y - 32} ${x} ${y - 37} Q${x + 2.5} ${y - 32} ${x} ${y - 28} Z`, '#FFF6E0');
    return s;
  }
  function hall() {
    const r = rng(7);
    let s = `<rect width="${W}" height="${H}" fill="${P.stone}"/>`;
    // stone blocks
    let blocks = '';
    for (let row = 0; row < 12; row++) {
      const y = row * 30;
      blocks += `M0 ${y} L${W} ${y} `;
      for (let x = (row % 2) * 40; x < W; x += 80) blocks += `M${x} ${y} L${x} ${y + 30} `;
    }
    s += path(blocks, null, P.stoneLine, 3);
    // windows + banners in between (red, yellow, blue)
    [[70, 0], [330, 1], [800, 2], [1060, 3]].forEach(([x, i]) => { s += window_(x, 28, 76, 150, r); });
    s += `<circle cx="1098" cy="70" r="16" fill="${P.moon}" stroke="${O}" stroke-width="3"/><circle cx="1105" cy="64" r="14" fill="${P.night}"/>`;
    s += banner(205, 14, 64, 150, P.wall[0], P.wallShade[0]);
    s += banner(568, 6, 64, 140, P.wall[1], P.wallShade[1]);
    s += banner(935, 14, 64, 150, P.wall[2], P.wallShade[2]);
    // floating candles
    [[190, 132], [300, 112], [470, 92], [730, 92], [900, 112], [1010, 132], [560, 120], [640, 108]].forEach(([x, y]) => { s += candle(x, y); });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${s}</svg>`;
  }

  // ---------- Spectators ----------
  const SKIN = ['#FFDCC2', '#F8D9B8', '#94603F', '#FFE4D3', '#C68B5E'];
  const HAIR = ['#FFD34E', '#8A5530', '#2F2B33', '#55331F', '#D9692B', '#C08A4E'];
  const ROBE = {
    green: ['#5FBF6A', '#3C8A46'], red: ['#E5383B', '#A82225'], yellow: ['#FFD34E', '#E5A82A'], blue: ['#3D6FD8', '#26489A'],
    orange: ['#FF8A1F', '#C25F08'], purple: ['#9B6BE0', '#6C3FB0'], pink: ['#FF8CC6', '#D9649A'], teal: ['#2EC4B6', '#1E8A80'],
  };
  const FUN = ['red', 'yellow', 'blue', 'orange', 'purple', 'pink', 'teal'];

  /** spectator at (x, y) = bench point under the body, scale s.  look: {skin, hair, robe, cheer, hat, wand} */
  function spectator(x, y, s, look) {
    const sk = look.skin, hr = look.hair, rb = ROBE[look.robe] || ROBE.green;
    const t = (px, py) => f1(x + px * s) + ' ' + f1(y + py * s);
    let o = '';
    // arms up (cheering) behind the body
    if (look.cheer) {
      o += limb(`M${t(-14, -40)} L${t(-26, -70)} L${t(-24, -92)}`, rb[0], 10 * s);
      o += limb(`M${t(14, -40)} L${t(26, -70)} L${t(24, -92)}`, rb[0], 10 * s);
      [-24, 24].forEach((hx) => { o += `<circle cx="${f1(x + hx * s)}" cy="${f1(y - 96 * s)}" r="${f1(7 * s)}" fill="${sk}" stroke="${O}" stroke-width="3"/>`; });
    }
    // body (robe, seen from the front)
    o += path(`M${t(-24, 2)} Q${t(-26, -40)} ${t(-12, -48)} L${t(12, -48)} Q${t(26, -40)} ${t(24, 2)} Z`, rb[0], O, 3.5);
    o += path(`M${t(-6, -47)} L${t(-4, 0)} M${t(6, -47)} L${t(4, 0)}`, null, rb[1], 3);
    // scarf in another colour
    if (look.scarf) {
      const sc = ROBE[look.scarf][0];
      o += path(`M${t(-15, -46)} Q${t(0, -40)} ${t(15, -46)}`, null, O, 9 * s + 6) + path(`M${t(-15, -46)} Q${t(0, -40)} ${t(15, -46)}`, null, sc, 9 * s);
      o += path(`M${t(8, -44)} L${t(12, -24)} L${t(4, -24)} Z`, sc, O, 2.5);
    }
    // waving flag
    if (look.flag && !look.cheer) {
      const fc = ROBE[look.flag];
      o += limb(`M${t(18, -36)} L${t(30, -58)}`, rb[0], 9 * s);
      o += path(`M${t(30, -56)} L${t(30, -112)}`, null, O, 6 * s + 2) + path(`M${t(30, -56)} L${t(30, -112)}`, null, '#9A6A44', 4 * s);
      o += path(`M${t(30, -112)} Q${t(46, -108)} ${t(62, -100)} L${t(30, -86)} Z`, fc[0], O, 2.5);
      o += path(`M${t(34, -104)} L${t(48, -101)}`, null, fc[1], 2.5);
    }
    // wand raised with a sparkle
    if (look.wand && !look.cheer && !look.flag) {
      o += limb(`M${t(18, -36)} L${t(30, -58)}`, rb[0], 9 * s);
      o += path(`M${t(30, -60)} L${t(38, -92)}`, null, O, 7 * s) + path(`M${t(30, -60)} L${t(38, -92)}`, null, '#8A5A34', 4 * s);
      o += twinkle(x + 40 * s, y - 98 * s, 8 * s, '#FFF4C2', 2);
    }
    // head
    const hx = x, hy = y - 66 * s, hrr = 19 * s;
    o += `<circle cx="${f1(hx)}" cy="${f1(hy)}" r="${f1(hrr)}" fill="${sk}" stroke="${O}" stroke-width="3.5"/>`;
    if (look.hat) {
      const hc = ROBE[look.hat] || rb;
      o += path(`M${t(-17, -78)} Q${t(-8, -104)} ${t(2, -122)} Q${t(-4, -130)} ${t(-16, -132)} Q${t(4, -138)} ${t(10, -120)} Q${t(14, -100)} ${t(17, -78)} Z`, hc[0], O, 3);
      o += path(`M${t(-15, -86)} Q${t(0, -91)} ${t(15, -86)}`, null, hc[1], 4 * s + 1);
      o += path(`M${f1(hx - 28 * s)} ${f1(hy - 12 * s)} Q${f1(hx)} ${f1(hy - 4 * s)} ${f1(hx + 28 * s)} ${f1(hy - 12 * s)} Q${f1(hx)} ${f1(hy - 22 * s)} ${f1(hx - 28 * s)} ${f1(hy - 12 * s)} Z`, hc[0], O, 3);
      o += star5(hx - 2 * s, hy - 40 * s, 5 * s, '#FFF1B8', 1.6);
    } else {
      o += path(`M${t(-19, -62)} Q${t(-22, -92)} ${t(0, -88)} Q${t(22, -92)} ${t(19, -62)} Q${t(10, -76)} ${t(0, -72)} Q${t(-10, -76)} ${t(-19, -62)} Z`, hr, O, 3);
    }
    // face
    o += `<circle cx="${f1(hx - 7 * s)}" cy="${f1(hy + 2 * s)}" r="${f1(2.6 * s)}" fill="${O}"/><circle cx="${f1(hx + 7 * s)}" cy="${f1(hy + 2 * s)}" r="${f1(2.6 * s)}" fill="${O}"/>`;
    o += look.cheer
      ? path(`M${t(-6, -58)} Q${t(0, -50)} ${t(6, -58)} Z`, '#8E2F3C', O, 2)
      : path(`M${t(-5, -58)} Q${t(0, -54)} ${t(5, -58)}`, null, O, 2.2);
    o += `<ellipse cx="${f1(hx - 12 * s)}" cy="${f1(hy + 8 * s)}" rx="${f1(4 * s)}" ry="${f1(2.6 * s)}" fill="#FF9AA2" opacity="0.6"/>`;
    o += `<ellipse cx="${f1(hx + 12 * s)}" cy="${f1(hy + 8 * s)}" rx="${f1(4 * s)}" ry="${f1(2.6 * s)}" fill="#FF9AA2" opacity="0.6"/>`;
    return o;
  }

  // ---------- Stands (benches + crowd behind the wall) ----------
  const ROWS = [ // back row first: radii and lift above the floor ellipse
    { rx: 1010, ry: 290, lift: 88, s: 0.64 },
    { rx: 960, ry: 260, lift: 64, s: 0.72 },
    { rx: 910, ry: 232, lift: 40, s: 0.8 },
  ];
  function stands() {
    const r = rng(42);
    let s = '';
    ROWS.forEach((row, ri) => {
      // the tier: a dark stone step under the bench
      const top = arcPts(row.rx, row.ry, -8, 188, row.lift, 40);
      const bottom = arcPts(row.rx, row.ry, 188, -8, row.lift - 46, 40);
      s += path(poly(top.concat(bottom)) + ' Z', ri % 2 ? P.stoneDark : '#544878', O, SW);
      // spectators along the row
      const n = 22 + ri * 2;
      const people = [];
      for (let i = 0; i < n; i++) {
        const th = -2 + (184 * (i + 0.5 + (r() - 0.5) * 0.3)) / n;
        const [x, y] = ep(row.rx, row.ry, th, row.lift - 10);
        if (x < -40 || x > W + 40) continue;
        const robeR = r();
        people.push({ x, y, look: {
          skin: SKIN[Math.floor(r() * SKIN.length)], hair: HAIR[Math.floor(r() * HAIR.length)],
          robe: robeR < 0.62 ? 'green' : FUN[Math.floor(r() * FUN.length)],
          cheer: r() < 0.3, wand: r() < 0.25,
          hat: r() < 0.6 ? (r() < 0.35 ? 'green' : FUN[Math.floor(r() * FUN.length)]) : null,
          scarf: r() < 0.35 ? FUN[Math.floor(r() * FUN.length)] : null,
          flag: r() < 0.2 ? FUN[Math.floor(r() * FUN.length)] : null,
        } });
      }
      people.sort((a, b) => a.y - b.y).forEach((p) => { s += spectator(p.x, p.y, row.s, p.look); });
      // the bench in front of their knees
      s += limb(poly(arcPts(row.rx, row.ry, -8, 188, row.lift - 10, 40)), P.bench, 9);
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${s}</svg>`;
  }

  // ---------- Floor + the short round wall ----------
  function floor() {
    let s = '';
    // wall panels around the back half of the circle (red, yellow, blue)
    const step = 10;
    for (let a = -10, i = 0; a < 190; a += step, i++) {
      const bot = arcPts(RX, RY, a, a + step, 0, 4);
      const top = arcPts(RX, RY, a + step, a, WALL_H, 4);
      s += path(poly(bot.concat(top)) + ' Z', P.wall[i % 3], O, 3);
      // shading strip at the bottom of each panel
      s += path(poly(arcPts(RX, RY, a + 0.6, a + step - 0.6, 7, 4)), null, P.wallShade[i % 3], 6);
    }
    // wall cap
    s += limb(poly(arcPts(RX, RY, -10, 190, WALL_H, 60)), P.wallCap, 8);
    // floor: everything under the back edge of the ellipse
    const edge = arcPts(RX, RY, -10, 190, 0, 60);
    s += path(poly(edge) + ` L-20 ${H + 20} L${W + 20} ${H + 20} Z`, P.floor, O, SW);
    // stone rings + radial seams (a big round floor seen at a low angle)
    [0.85, 0.66, 0.46, 0.27].forEach((k, i) => {
      s += path(`M${CX - RX * k} ${CY} A${RX * k} ${RY * k} 0 0 1 ${CX + RX * k} ${CY}`, null, i % 2 ? P.floorLight : P.floorDark, 5);
    });
    let seams = '';
    for (let a = 15; a < 180; a += 15) {
      const p0 = ep(RX * 0.27, RY * 0.27, a), p1 = ep(RX * 0.98, RY * 0.98, a);
      seams += `M${f1(p0[0])} ${f1(p0[1])} L${f1(p1[0])} ${f1(p1[1])} `;
    }
    s += path(seams, null, P.floorLine, 2.5, ' opacity="0.55"');
    // centre emblem: a star in a circle (the near half is under the fighters)
    s += path(`M${CX - RX * 0.2} ${CY} A${RX * 0.2} ${RY * 0.2} 0 0 1 ${CX + RX * 0.2} ${CY}`, null, P.floorLight, 9);
    s += `<g transform="translate(${CX} ${CY - RY * 0.1}) scale(1 0.24)">${star5(0, 0, 95, P.floorLight, 4)}</g>`;
    // soft light pools from the candles
    s += `<ellipse cx="${CX}" cy="${FLOOR_Y + 8}" rx="460" ry="40" fill="#FFFFFF" opacity="0.12"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${s}</svg>`;
  }

  const strip = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  let cache = null;
  function layers() {
    if (!cache) cache = { hall: hall(), stands: stands(), floor: floor() };
    return cache;
  }
  function arena() {
    const L = layers();
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${strip(L.hall)}${strip(L.stands)}${strip(L.floor)}</svg>`;
  }

  // ---------- Trophy: golden fox statue on a pedestal ----------
  function trophy() {
    const g = P;
    let s = '';
    // glow + sparkles
    s += `<ellipse cx="120" cy="150" rx="110" ry="130" fill="${g.goldHi}" opacity="0.35"/>`;
    // pedestal
    s += path('M54 236 L186 236 L196 292 L44 292 Z', '#7A4A2A', O, SW);
    s += path('M46 226 L194 226 Q198 226 198 230 L198 238 Q198 242 194 242 L46 242 Q42 242 42 238 L42 230 Q42 226 46 226 Z', '#9A6A44', O, SW);
    s += path('M86 252 L154 252 L154 278 L86 278 Z', g.gold, O, 3.5);
    s += star5(120, 265, 9, g.goldHi, 2.5);
    // tail: big bushy curl round the back and the feet
    s += path('M92 224 C44 230 22 196 34 160 C42 136 66 132 74 148 C80 160 68 166 62 176 C54 194 70 214 104 216 Z', g.gold, O, SW);
    s += path('M40 168 C36 150 50 138 64 142 C56 146 52 154 54 164 Z', g.goldHi, null);
    s += path('M48 196 Q60 212 88 216', null, g.goldShade, 3.5);
    // body, sitting
    s += path('M78 228 C64 196 70 150 96 122 C112 104 142 106 152 124 C166 150 166 200 158 228 Z', g.gold, O, SW);
    s += path('M86 210 C80 180 84 150 98 132', null, g.goldShade, 6, ' opacity="0.8"');
    // chest fluff
    s += path('M136 118 Q158 146 146 182 Q140 172 132 176 Q126 150 120 128 Z', g.goldHi, O, 3);
    // front legs + paws
    s += limb('M122 176 L120 222', g.gold, 16);
    s += limb('M146 174 L150 222', g.gold, 16);
    s += path('M108 222 Q120 214 132 222 L132 228 L108 228 Z', g.gold, O, 3.5);
    s += path('M138 222 Q150 214 162 222 L162 228 L138 228 Z', g.gold, O, 3.5);
    // ears (behind the head)
    s += path('M114 76 L104 30 L140 62 Z', g.gold, O, SW);
    s += path('M114 68 L109 42 L130 62 Z', g.goldShade, null);
    s += path('M134 64 L148 20 L162 70 Z', g.gold, O, SW);
    s += path('M140 62 L148 34 L156 66 Z', g.goldShade, null);
    // head with a pointed snout to the right
    s += path('M110 106 C100 84 110 62 132 58 C148 56 158 62 166 74 L198 90 C204 94 200 100 192 102 L162 110 C146 120 122 120 110 106 Z', g.gold, O, SW);
    s += path('M122 104 Q140 116 162 108 L190 101', null, g.goldShade, 3.5);
    s += path('M118 70 Q126 62 140 62', null, g.goldHi, 5);
    // eye (closed, proud) + nose
    s += path('M146 80 Q154 74 162 80', null, O, 4);
    s += `<circle cx="197" cy="93" r="6" fill="${g.goldDeep}" stroke="${O}" stroke-width="3"/>`;
    // sparkles
    s += twinkle(40, 70, 12, '#FFFFFF') + twinkle(206, 150, 10, '#FFFFFF') + twinkle(184, 36, 7, '#FFFFFF') + twinkle(28, 228, 7, '#FFFFFF');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300">${s}</svg>`;
  }

  window.WizArena = {
    get layers() { return layers(); },
    arena, trophy, spectator,
    palette: P,
    width: W, height: H,
    floorY: FLOOR_Y,
    minX: 120, maxX: 1080,
  };
})();
