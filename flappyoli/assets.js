/*
 * ARTWORK: (c) 2026 Riccardo Cocetta. All rights reserved; personal, non-commercial use only.
 * The drawings in this file are NOT covered by the repository's MIT License (see LICENSE).
 * Oli's head/body, the food, the book, kidFace(), the popup and the Antibes background are
 * copied/adapted from jumpnduck/assets.js.
 * "Nomade" (background.nomade) depicts a sculpture by Jaume Plensa; it is shown non-commercially
 * under French freedom of panorama (CPI art. L122-5 11°). No rights in it are granted.
 */
/*
 * Flappy Oli — drawing assets. Every sprite is an SVG string drawn in code, in the jumpnduck style
 * (#2E2A36 outline width 4, outlined round-capped limbs, friendly faces with pink cheeks).
 * Plain script, no dependencies, works from file://. Everything is on window.FlappyAssets.
 *
 * Canvas use:  const img = new Image(); img.src = FlappyAssets.toDataUrl(FlappyAssets.oli('up'));
 *
 * ================================ API ================================
 * oli(pose, {strong})     pose: 'up' | 'mid' | 'down' (flap cycle, flapFrames) | 'hurt' | 'gameover'.
 *                         Oli flying upright with strapped-on feathery wings, flapping his arms too.
 *                         All poses share oliViewBox {x:-40, y:-16, w:216, h:252}; body centre ~(100,120).
 *                         strong = muscly power-up look (flap frames only).
 * pine(h, variant)        ground obstacle, exactly h tall; variant 'fir' (default) | 'umbrella'. 120 wide.
 * mountain(h)             ground obstacle, snowy peak, exactly h tall, 140 wide.
 *                         Ground obstacles: viewBox "-4 -4 (w+8) (h+4)"; bottom edge of the viewBox = ground.
 * icicle(h)               ceiling obstacle: icicles hanging from a snowy ledge, longest tip at y = h, 120 wide.
 *                         viewBox "-4 0 128 (h+4)"; top edge of the viewBox = top of the screen.
 * obstacleWidth           { fir, umbrella, mountain, icicle } widths in the same units as h.
 * food(kind)              foodKinds: chicken, broccoli, carrot, steak (+100). viewBox '4 0 96 100'.
 * book()                  red book collectible (+200, "LEARN!"), same framing as food.
 * scorePopup(points, label, ribbon)   "+100 EAT WELL!" popup, viewBox 220 x 130.
 * ouch()                  "OUCH!" burst for a bump, viewBox 170 x 110.
 * feather()               one loose feather (hit particles), viewBox '-20 -20 40 40'.
 * heart(full)             life heart (5 of them in the HUD); full = red, false = grey. viewBox 60 x 54.
 * kidFace()               front-facing portrait for the HUD/splash, viewBox '0 -6 120 126'.
 * cloud()                 soft sky cloud, viewBox 160 x 80.
 * background.sea() / .ground()       tileable strips (tiles: sea 800x60, ground 400x60), sky = CSS gradient
 *                                     #BFE6FF -> #EAF7FF. Ground top line: groundRideLine (6 of 60).
 * background.oldTown() / .boat() / .sun() / .nomade() / .ferrisWheel()   single sprites, as in jumpnduck.
 * toDataUrl(svg)          SVG string -> image URL.
 */
(function () {
  // ===== copied from jumpnduck/assets.js: palette + helpers =====
  // ---------- Palette ----------
  const C = {
    outline: '#2E2A36',
    skin: '#FFDCC2',
    skinShade: '#F2B996',
    cheek: '#FF9AA2',
    hair: '#FFD34E',
    hairShade: '#E5A82A',
    brow: '#B07A1E',      // eyebrows: darker golden-brown so they read on the front face
    eyeGreen: '#3FAE5A',
    shirt: '#52C25A',
    shirtShade: '#3E9C47',
    jeans: '#4A7BD0',
    jeansShade: '#3A62A8',
    shoe: '#FFFFFF',
    sole: '#D5D9E2',
    wheel: '#FF8A1F',
    mouth: '#8E2F3C',
    tongue: '#FF7F8E',
    tear: '#7FD0FF',
    star: '#FFD34E',
  };
  const O = C.outline;
  const SW = 4; // outline width

  // ---------- Drawing helpers ----------
  // A limb drawn as a thick rounded stroke with an outline around it.
  function limb(points, color, width) {
    const d = 'M' + points.map((p) => p.join(' ')).join(' L');
    const common = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
    return (
      `<path d="${d}" ${common} stroke="${O}" stroke-width="${width + SW * 2}"/>` +
      `<path d="${d}" ${common} stroke="${color}" stroke-width="${width}"/>`
    );
  }

  // Shoe pointing right; (x, y) is roughly the heel-top. Sole bottom = y + 6.
  function shoe(x, y) {
    return (
      `<path d="M${x - 9} ${y + 3} Q${x - 10} ${y - 7} ${x} ${y - 7} Q${x + 12} ${y - 6} ${x + 15} ${y + 2} ` +
      `Q${x + 15} ${y + 6} ${x + 9} ${y + 6} L${x - 5} ${y + 6} Q${x - 9} ${y + 6} ${x - 9} ${y + 3} Z" ` +
      `fill="${C.shoe}" stroke="${O}" stroke-width="3.5" stroke-linejoin="round"/>` +
      `<path d="M${x - 6} ${y + 2.5} L${x + 11} ${y + 2.5}" stroke="${C.sole}" stroke-width="2.5" stroke-linecap="round"/>`
    );
  }

  function torso(strong = false) {
    if (strong) {
      // broad shoulders tapering to the waist, with a hint of chest muscles
      return (
        `<path d="M81 148 L120 148 L120 160 Q120 167 113 167 L88 167 Q81 167 81 160 Z" fill="${C.jeans}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
        `<path d="M72 118 Q72 102 89 102 L113 102 Q131 102 131 118 L121 150 Q120 157 113 157 L89 157 Q82 157 82 150 Z" fill="${C.shirt}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
        `<path d="M88 125 Q95 132 101 125 M104 125 Q111 132 117 125" fill="none" stroke="${C.shirtShade}" stroke-width="3" stroke-linecap="round"/>` +
        `<path d="M86 136 L85 150" stroke="${C.shirtShade}" stroke-width="5" stroke-linecap="round" opacity="0.6"/>`
      );
    }
    return (
      // jeans waist
      `<path d="M81 148 L120 148 L120 160 Q120 167 113 167 L88 167 Q81 167 81 160 Z" fill="${C.jeans}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      // t-shirt
      `<path d="M83 118 Q83 106 95 106 L107 106 Q119 106 119 118 L121 150 Q121 157 114 157 L88 157 Q81 157 81 150 Z" fill="${C.shirt}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<path d="M89 120 L88 150" stroke="${C.shirtShade}" stroke-width="5" stroke-linecap="round" opacity="0.6"/>`
    );
  }

  // Muscly arm: thicker, a big rounded bicep, sleeve rolled up to show it off.
  function strongArm(shoulder, elbow, hand, back, bulgeDown = false) {
    const skin = back ? C.skinShade : C.skin;
    const shirt = back ? C.shirtShade : C.shirt;
    const dx = elbow[0] - shoulder[0], dy = elbow[1] - shoulder[1], len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len, ny = dx / len;
    if ((ny > 0) !== bulgeDown) { nx = -nx; ny = -ny; } // bulge on the upper side (or underside when lying down)
    const bx = shoulder[0] + dx * 0.5 + nx * 7, by = shoulder[1] + dy * 0.5 + ny * 7;
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
    const d = `M${shoulder.join(' ')} L${elbow.join(' ')} L${hand.join(' ')}`;
    const common = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
    const bicep = (fill, extra) => `<ellipse cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" rx="13.5" ry="10" transform="rotate(${ang.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)})" fill="${fill}" ${extra}/>`;
    const ux = dx / len, uy = dy / len;                    // along the upper arm
    const fl = Math.hypot(hand[0] - elbow[0], hand[1] - elbow[1]) || 1;
    const fx = (hand[0] - elbow[0]) / fl, fy = (hand[1] - elbow[1]) / fl;   // along the forearm
    const P = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    // dark crease from the bottom of the bicep running a little into the forearm
    const crease =
      `<path d="M${P(bx + nx * 9 - ux * 3, by + ny * 9 - uy * 3)} Q${P(bx + nx * 12 + ux * 9, by + ny * 12 + uy * 9)} ${P(elbow[0] + fx * 20 - nx * 2, elbow[1] + fy * 20 - ny * 2)}" ` +
      `fill="none" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`;
    // big round shoulder in the t-shirt sleeve
    const sx = shoulder[0] + nx * 2, sy = shoulder[1] + ny * 2;
    const shoulderCap =
      `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="12.5" fill="${shirt}" stroke="${O}" stroke-width="${SW}"/>` +
      `<path d="M${P(sx - 6, sy - 5)} Q${P(sx, sy - 9)} ${P(sx + 6, sy - 5)}" fill="none" stroke="#8BE08F" stroke-width="2.5" stroke-linecap="round" opacity="${back ? 0.4 : 0.8}"/>`;
    return (
      // outlines first, then fills, so arm + bicep read as one shape
      `<path d="${d}" ${common} stroke="${O}" stroke-width="${12 + SW * 2}"/>` + bicep(O, `stroke="${O}" stroke-width="${SW * 2}"`) +
      `<path d="${d}" ${common} stroke="${skin}" stroke-width="12"/>` + bicep(skin, '') +
      `<path d="M${(bx + nx * 4 - dx / len * 5).toFixed(1)} ${(by + ny * 4 - dy / len * 5).toFixed(1)} Q${(bx + nx * 7).toFixed(1)} ${(by + ny * 7).toFixed(1)} ${(bx + nx * 4 + dx / len * 5).toFixed(1)} ${(by + ny * 4 + dy / len * 5).toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>` +
      crease +
      shoulderCap +
      `<circle cx="${hand[0]}" cy="${hand[1]}" r="7.5" fill="${skin}" stroke="${O}" stroke-width="3.5"/>`
    );
  }

  function arm(shoulder, elbow, hand, back, strong = false, bulgeDown = false) {
    if (strong) return strongArm(shoulder, elbow, hand, back, bulgeDown);
    const skin = back ? C.skinShade : C.skin;
    const shirt = back ? C.shirtShade : C.shirt;
    const sleeveEnd = [
      shoulder[0] + (elbow[0] - shoulder[0]) * 0.55,
      shoulder[1] + (elbow[1] - shoulder[1]) * 0.55,
    ];
    return (
      limb([shoulder, elbow, hand], skin, 9) +
      limb([shoulder, sleeveEnd], shirt, 14) +
      `<circle cx="${hand[0]}" cy="${hand[1]}" r="6.5" fill="${skin}" stroke="${O}" stroke-width="3.5"/>`
    );
  }

  function xEye(cx, cy) {
    return `<path d="M${cx - 6} ${cy - 6} L${cx + 6} ${cy + 6} M${cx + 6} ${cy - 6} L${cx - 6} ${cy + 6}" stroke="${O}" stroke-width="4" stroke-linecap="round"/>`;
  }

  function eye(cx, cy) {
    return (
      `<ellipse cx="${cx}" cy="${cy}" rx="7.5" ry="9.5" fill="#FFFFFF" stroke="${O}" stroke-width="3"/>` +
      `<circle cx="${cx + 1.5}" cy="${cy + 1}" r="5.5" fill="${C.eyeGreen}"/>` +
      `<circle cx="${cx + 1.8}" cy="${cy + 1.3}" r="2.8" fill="${O}"/>` +
      `<circle cx="${cx - 0.5}" cy="${cy - 2}" r="1.9" fill="#FFFFFF"/>`
    );
  }

  // mode: 'happy' | 'strong' (determined brows) | 'hurt' (squeezed eyes, "O" mouth) | 'ko' (X eyes, tear).
  function head(mode = 'happy') {
    const ko = mode === 'ko', strong = mode === 'strong', hurt = mode === 'hurt';
    return (
      // head
      `<circle cx="98" cy="64" r="44" fill="${C.skin}" stroke="${O}" stroke-width="${SW}"/>` +
      // hair (back + fringe)
      `<path d="M56 76 C44 40 66 13 100 15 C131 15 151 34 144 60 C136 48 126 46 118 51 C113 42 103 40 96 49 C89 42 79 45 73 55 C69 61 66 68 64 76 Z" ` +
      `fill="${C.hair}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      // top tuft
      `<path d="M92 18 C86 4 99 -4 110 3 C103 7 102 11 107 17" fill="${C.hair}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"/>` +
      // hair shine
      `<path d="M72 34 Q84 24 98 24" fill="none" stroke="#FFF1B8" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M120 26 Q132 32 137 42" fill="none" stroke="${C.hairShade}" stroke-width="3.5" stroke-linecap="round"/>` +
      // ear
      `<circle cx="62" cy="72" r="10" fill="${C.skin}" stroke="${O}" stroke-width="${SW}"/>` +
      `<path d="M60 67 Q66 72 61 77" fill="none" stroke="${C.skinShade}" stroke-width="2.5" stroke-linecap="round"/>` +
      // eyebrows
      (ko
        ? `<path d="M99 52 Q105 52 112 47" fill="none" stroke="${C.brow}" stroke-width="3.5" stroke-linecap="round"/>` +
          `<path d="M122 46 Q128 51 134 52" fill="none" stroke="${C.brow}" stroke-width="3.5" stroke-linecap="round"/>` +
          xEye(106, 68) +
          xEye(128, 66)
        : hurt
        ? `<path d="M98 50 Q105 46 112 50" fill="none" stroke="${C.brow}" stroke-width="3.5" stroke-linecap="round"/>` +
          `<path d="M121 48 Q128 44 135 48" fill="none" stroke="${C.brow}" stroke-width="3.5" stroke-linecap="round"/>` +
          `<path d="M100 61 L111 67 L100 73 M134 59 L123 65 L134 71" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
        : strong
        ? `<path d="M98 53 Q105 54 112 57" fill="none" stroke="${C.brow}" stroke-width="4.5" stroke-linecap="round"/>` +
          `<path d="M121 55 Q128 51 135 50" fill="none" stroke="${C.brow}" stroke-width="4.5" stroke-linecap="round"/>`
        : `<path d="M99 55 Q105 51 112 54" fill="none" stroke="${C.brow}" stroke-width="3.5" stroke-linecap="round"/>` +
          `<path d="M122 53 Q128 50 134 53" fill="none" stroke="${C.brow}" stroke-width="3.5" stroke-linecap="round"/>`) +
      (ko || hurt ? '' :
          eye(106, 68) +
          eye(128, 66)) +
      // cheeks
      `<ellipse cx="98" cy="84" rx="7" ry="4.5" fill="${C.cheek}" opacity="0.55"/>` +
      `<ellipse cx="131" cy="82" rx="4.5" ry="4" fill="${C.cheek}" opacity="0.55"/>` +
      // nose
      `<path d="M136 74 Q141 78 135 82" fill="none" stroke="${C.skinShade}" stroke-width="3" stroke-linecap="round"/>` +
      (hurt
        ? // round "ouch" mouth
          `<ellipse cx="121" cy="93" rx="7" ry="8.5" fill="${C.mouth}" stroke="${O}" stroke-width="3"/>` +
          `<ellipse cx="121" cy="97" rx="4" ry="2.5" fill="${C.tongue}"/>`
        : ko
        ? // wobbly frown + a big tear rolling down
          `<path d="M110 96 Q114 88 120 91 Q126 94 132 89 Q128 99 120 98 Q114 97 110 96 Z" fill="${C.mouth}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>` +
          `<path d="M104 77 Q98 86 98 90 A6 6 0 0 0 110 90 Q110 86 104 77 Z" fill="${C.tear}" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>` +
          `<circle cx="102" cy="88" r="1.6" fill="#FFFFFF"/>`
        : // big smile
          `<path d="M108 88 Q120 106 135 86 Q121 93 108 88 Z" fill="${C.mouth}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>` +
          `<ellipse cx="121" cy="96" rx="5" ry="2.4" fill="${C.tongue}"/>`)
    );
  }

  function star(cx, cy, r) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rr = i % 2 ? r * 0.48 : r;
      pts.push(`${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`);
    }
    return `<path d="M${pts.join(' L')} Z" fill="${C.star}" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>`;
  }

  // Power-up sparkles: little yellow stars + twinkles around the kid
  function powerSparkles(list) {
    return list
      .map(([x, y, r], i) =>
        i % 2
          ? `<path d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z" fill="#FFF1B8" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>`
          : star(x, y, r))
      .join('');
  }


  // ---------- Collectibles: yummy food ----------
  const F = {
    meat: '#D98A3D', meatShade: '#B86A28', meatShine: '#F5BC72', bone: '#FFF4DC',
    broc: '#4CAF50', brocShade: '#3A8F3E', brocShine: '#7FD17F', stem: '#A8D86E',
    carrot: '#FF8A2A', carrotShade: '#E0680F', leaf: '#5DBB63',
    steak: '#B5482E', steakShade: '#8E3320', fat: '#FFE3C8', grill: '#6E2416',
  };
  Object.assign(C, { chicken: F.meat, broccoli: F.broc, carrot: F.carrot, steak: F.steak });

  // Little happy face shared by all foods; (x, y) is between the eyes.
  function foodFace(x, y) {
    return (
      `<circle cx="${x - 7}" cy="${y}" r="2.8" fill="${O}"/><circle cx="${x + 7}" cy="${y}" r="2.8" fill="${O}"/>` +
      `<circle cx="${x - 7.8}" cy="${y - 1}" r="1" fill="#FFFFFF"/><circle cx="${x + 6.2}" cy="${y - 1}" r="1" fill="#FFFFFF"/>` +
      `<path d="M${x - 5} ${y + 5} Q${x} ${y + 10} ${x + 5} ${y + 5}" fill="none" stroke="${O}" stroke-width="2.5" stroke-linecap="round"/>` +
      `<ellipse cx="${x - 12}" cy="${y + 5}" rx="3.5" ry="2.2" fill="${C.cheek}" opacity="0.6"/>` +
      `<ellipse cx="${x + 12}" cy="${y + 5}" rx="3.5" ry="2.2" fill="${C.cheek}" opacity="0.6"/>`
    );
  }

  // Draw several shapes as one silhouette: outlines first, then fills.
  function blob(shapes, fill) {
    return (
      `<g fill="${O}" stroke="${O}" stroke-width="${SW * 2}" stroke-linejoin="round">${shapes}</g>` +
      `<g fill="${fill}">${shapes}</g>`
    );
  }

  const FOODS = {
    chicken: () =>
      // bone with two knobs
      limb([[56, 62], [78, 84]], F.bone, 10) +
      `<circle cx="84" cy="80" r="6.5" fill="${F.bone}" stroke="${O}" stroke-width="3.5"/>` +
      `<circle cx="78" cy="90" r="6.5" fill="${F.bone}" stroke="${O}" stroke-width="3.5"/>` +
      // meat
      `<path d="M30 16 C52 6 78 20 76 44 C75 58 66 64 58 68 C48 74 26 72 18 58 C10 42 14 24 30 16 Z" fill="${F.meat}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<path d="M22 56 Q36 70 58 64" fill="none" stroke="${F.meatShade}" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M26 26 Q34 18 46 17" fill="none" stroke="${F.meatShine}" stroke-width="4" stroke-linecap="round"/>` +
      `<circle cx="64" cy="30" r="2.2" fill="${F.meatShade}"/><circle cx="22" cy="42" r="2" fill="${F.meatShade}"/><circle cx="68" cy="52" r="1.8" fill="${F.meatShade}"/>` +
      foodFace(44, 40),

    broccoli: () =>
      limb([[50, 86], [50, 60]], F.stem, 18) +
      blob(
        '<circle cx="32" cy="42" r="15"/><circle cx="50" cy="30" r="17"/><circle cx="68" cy="42" r="15"/>' +
          '<circle cx="40" cy="54" r="12"/><circle cx="60" cy="54" r="12"/><circle cx="50" cy="46" r="14"/>',
        F.broc
      ) +
      `<path d="M24 50 Q32 58 40 56 M60 58 Q70 58 76 48" fill="none" stroke="${F.brocShade}" stroke-width="3.5" stroke-linecap="round"/>` +
      `<circle cx="42" cy="22" r="3" fill="${F.brocShine}"/><circle cx="26" cy="36" r="2.5" fill="${F.brocShine}"/><circle cx="64" cy="32" r="2.5" fill="${F.brocShine}"/>` +
      `<path d="M44 78 L44 86" stroke="#8FC257" stroke-width="3" stroke-linecap="round"/>` +
      foodFace(50, 42),

    carrot: () =>
      // leaves
      `<g fill="${F.leaf}" stroke="${O}" stroke-width="3.5" stroke-linejoin="round">` +
      `<ellipse cx="40" cy="18" rx="6" ry="13" transform="rotate(-30 40 18)"/>` +
      `<ellipse cx="60" cy="18" rx="6" ry="13" transform="rotate(30 60 18)"/>` +
      `<ellipse cx="50" cy="13" rx="6.5" ry="14"/></g>` +
      // body
      `<path d="M30 32 Q50 20 70 32 Q68 62 54 90 Q50 96 46 90 Q32 62 30 32 Z" fill="${F.carrot}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<path d="M54 56 L60 55 M50 72 L55 71 M40 60 L45 62 M47 80 L51 80" stroke="${F.carrotShade}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M36 36 Q38 46 40 52" fill="none" stroke="#FFB673" stroke-width="3.5" stroke-linecap="round"/>` +
      foodFace(50, 42),

    steak: () =>
      // fat rim + meat: wide end on the left, narrow tail on the right
      `<path d="M20 26 C34 10 62 14 70 30 C74 38 82 42 90 50 C96 57 92 68 82 67 C72 66 64 70 56 76 C42 88 14 82 11 60 C9 46 12 34 20 26 Z" fill="${F.fat}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<path d="M25 32 C37 20 58 22 63 35 C67 43 75 48 82 54 C85 58 83 61 79 61 C70 61 62 65 54 70 C42 79 21 75 18 58 C17 48 19 39 25 32 Z" fill="${F.steak}"/>` +
      // marbling
      `<path d="M66 44 Q70 50 76 52" fill="none" stroke="${F.fat}" stroke-width="3" stroke-linecap="round" opacity="0.8"/>` +
      // grill marks
      `<path d="M24 46 L40 34 M24 62 L52 40 M36 70 L58 52 M58 62 L72 52" stroke="${F.grill}" stroke-width="4" stroke-linecap="round" opacity="0.85"/>` +
      `<path d="M28 28 Q40 18 54 20" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.7"/>` +
      foodFace(38, 50),
  };

  /** Food collectible. kind: 'chicken' | 'broccoli' | 'carrot' | 'steak'. Returns an SVG string. */
  function food(kind = 'chicken') {
    const draw = FOODS[kind] || FOODS.chicken;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 0 96 100" class="sprite food food-${kind}">${draw()}</svg>`;
  }

  // ---------- Front-facing portrait (for the score / HUD) ----------
  function frontEye(cx, cy) {
    return (
      `<ellipse cx="${cx}" cy="${cy}" rx="8" ry="10" fill="#FFFFFF" stroke="${O}" stroke-width="3"/>` +
      `<circle cx="${cx}" cy="${cy + 1}" r="6" fill="${C.eyeGreen}"/>` +
      `<circle cx="${cx}" cy="${cy + 1.3}" r="3" fill="${O}"/>` +
      `<circle cx="${cx - 2}" cy="${cy - 1.8}" r="2" fill="#FFFFFF"/>`
    );
  }

  /** Kid's face looking at the player. Returns an SVG string. */
  function kidFace() {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -6 120 126" class="sprite kid-face">` +
      // shoulders in the green t-shirt + neck
      `<path d="M20 122 Q22 98 44 93 L76 93 Q98 98 100 122 Z" fill="${C.shirt}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<rect x="51" y="86" width="18" height="14" rx="5" fill="${C.skinShade}" stroke="${O}" stroke-width="3"/>` +
      `<path d="M48 94 Q60 104 72 94" fill="none" stroke="${C.shirtShade}" stroke-width="4" stroke-linecap="round"/>` +
      // ears
      `<circle cx="21" cy="62" r="9" fill="${C.skin}" stroke="${O}" stroke-width="${SW}"/>` +
      `<circle cx="99" cy="62" r="9" fill="${C.skin}" stroke="${O}" stroke-width="${SW}"/>` +
      // head
      `<circle cx="60" cy="56" r="40" fill="${C.skin}" stroke="${O}" stroke-width="${SW}"/>` +
      // hair: cap + fringe, and the top tuft
      `<path d="M20 60 C14 24 40 8 60 10 C82 8 106 24 100 60 C96 48 90 41 82 39 C78 32 70 30 62 37 C56 30 46 31 40 39 C31 41 24 49 20 60 Z" ` +
      `fill="${C.hair}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<path d="M55 12 C51 0 63 -6 72 0 C66 3 65 7 68 12" fill="${C.hair}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="M30 30 Q40 20 54 18" fill="none" stroke="#FFF1B8" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M84 20 Q94 28 97 40" fill="none" stroke="${C.hairShade}" stroke-width="3.5" stroke-linecap="round"/>` +
      // eyebrows + eyes
      `<path d="M38 48 Q45 44 52 47" fill="none" stroke="${C.brow}" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M68 47 Q75 44 82 48" fill="none" stroke="${C.brow}" stroke-width="4" stroke-linecap="round"/>` +
      frontEye(45, 60) +
      frontEye(75, 60) +
      // nose, cheeks, big smile
      `<path d="M57 70 Q60 73 63 70" fill="none" stroke="${C.skinShade}" stroke-width="3" stroke-linecap="round"/>` +
      `<ellipse cx="34" cy="75" rx="6.5" ry="4.2" fill="${C.cheek}" opacity="0.55"/>` +
      `<ellipse cx="86" cy="75" rx="6.5" ry="4.2" fill="${C.cheek}" opacity="0.55"/>` +
      `<path d="M46 77 Q60 96 74 77 Q60 83 46 77 Z" fill="${C.mouth}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>` +
      `<ellipse cx="60" cy="86" rx="5.5" ry="2.6" fill="${C.tongue}"/>` +
      `</svg>`
    );
  }

  // ---------- Background: Antibes seafront (tileable layers for parallax) ----------
  // Each layer's left and right edges match, so it can repeat horizontally forever.
  const BG = {
    sky: '#BFE6FF', skyLow: '#EAF7FF',
    mountFar: '#B8C5E0', mountNear: '#8FA3C8', mountLine: '#6F80A6', snow: '#FFFFFF', snowShade: '#DCE6F5',
    sea: '#3FA2DE', seaDeep: '#2C88C9', seaLight: '#8FD3F5',
    curb: '#C5C9D0', curbLine: '#A9AEB7', curbFace: '#9DA2AC', asphalt: '#7E838D', asphaltDot: '#727780', lane: '#F4F4F4', groundLine: '#5E636D',
    hull: '#FFFFFF', sail: '#FFFFFF', boatStripe: '#2C88C9', mast: '#5E636D',
  };
  Object.assign(C, { sky: BG.sky, mountains: BG.mountNear, snow: BG.snow, sea: BG.sea, sidewalk: BG.curb, asphalt: BG.asphalt });

  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const f1 = (n) => n.toFixed(1);

  /** The Mediterranean: calm bands, little waves and sparkles. Tile: 800 x 60. */
  function bgSea() {
    const waves = [[60, 20], [210, 38], [330, 16], [470, 44], [560, 26], [700, 40], [130, 50], [400, 30], [640, 12]]
      .map(([x, y]) => `<path d="M${x} ${y} q6 -5 12 0 q6 5 12 0" fill="none" stroke="${BG.seaLight}" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>`)
      .join('');
    const sparkles = [[160, 14], [520, 22], [740, 30], [290, 46]]
      .map(([x, y]) => `<path d="M${x} ${y - 4} L${x + 1.2} ${y - 1.2} L${x + 4} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 4} L${x - 1.2} ${y + 1.2} L${x - 4} ${y} L${x - 1.2} ${y - 1.2} Z" fill="#FFFFFF"/>`)
      .join('');
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 60" preserveAspectRatio="none" class="bg bg-sea">` +
      `<rect width="800" height="60" fill="${BG.sea}"/>` +
      `<rect y="34" width="800" height="26" fill="${BG.seaDeep}" opacity="0.5"/>` +
      `<rect width="800" height="5" fill="${BG.seaLight}"/>` +
      `<path d="M0 1.5 L800 1.5" stroke="${BG.mountLine}" stroke-width="3"/>` +
      waves + sparkles +
      `</svg>`
    );
  }

  /** Grey city ground: sidewalk/promenade on top (the riding line), curb, asphalt with lane dashes. Tile: 400 x 60. */
  function bgGround() {
    let joints = '', dashes = '', dots = '';
    for (let x = 0; x < 400; x += 50) {
      joints += `M${x + 25} 4 L${x + 25} 20 `;
      dashes += `M${x + 12} 44 L${x + 38} 44 `;
    }
    [[30, 34], [95, 52], [160, 38], [230, 56], [290, 33], [350, 50], [70, 56], [200, 48], [380, 37]].forEach(([x, y]) => {
      dots += `<circle cx="${x}" cy="${y}" r="1.6" fill="${BG.asphaltDot}"/>`;
    });
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 60" preserveAspectRatio="none" class="bg bg-ground">` +
      `<rect width="400" height="60" fill="${BG.asphalt}"/>` +
      `<rect width="400" height="22" fill="${BG.curb}"/>` +
      `<path d="${joints}" stroke="${BG.curbLine}" stroke-width="2"/>` +
      `<path d="M0 8 L400 8" stroke="#D6D9DF" stroke-width="2"/>` +
      `<rect y="22" width="400" height="6" fill="${BG.curbFace}"/>` +
      `<path d="M0 22 L400 22 M0 28 L400 28" stroke="${BG.groundLine}" stroke-width="1.5"/>` +
      `<path d="${dashes}" stroke="${BG.lane}" stroke-width="3.5" stroke-linecap="round"/>` +
      dots +
      `<path d="M0 1.5 L400 1.5" stroke="${BG.groundLine}" stroke-width="3"/>` +
      `</svg>`
    );
  }

  /** Little sailboat that drifts on the sea. */
  function boat() {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 70" class="sprite boat">` +
      `<path d="M38 8 L38 52" stroke="${BG.mast}" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M41 10 Q62 30 64 48 L41 48 Z" fill="${BG.sail}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M35 16 Q22 34 18 48 L35 48 Z" fill="${BG.sail}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M8 52 L72 52 Q66 64 56 64 L22 64 Q12 64 8 52 Z" fill="${BG.hull}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M14 57 L67 57" stroke="${BG.boatStripe}" stroke-width="3" stroke-linecap="round"/>` +
      `</svg>`
    );
  }

  /** Antibes old town on the water: ramparts, rocks, pastel houses, two stone towers, jetty + lighthouse.
   *  A single landmark (not a tile): base sits on the sea surface at y = 160. viewBox 420 x 170. */
  function oldTown() {
    const line = '#8A6A4A';
    const stone = '#E3C99A', stoneShade = '#CDAE7C', tower = '#D9B98A', towerShade = '#BF9E6C';
    const roof = '#D4693F', win = '#4D5E80', rock = '#B08F6E', rockShade = '#957457';
    const st = `stroke="${line}" stroke-width="2.5" stroke-linejoin="round"`;
    let s = '';

    // Towers first (houses overlap their bases)
    s += `<rect x="62" y="44" width="22" height="80" fill="${tower}" ${st}/>` +
      `<path d="M60 46 L86 46" stroke="${line}" stroke-width="3" stroke-linecap="round"/>` +
      `<rect x="68" y="54" width="4" height="8" rx="1.5" fill="${win}"/><rect x="74" y="54" width="4" height="8" rx="1.5" fill="${win}"/>` +
      `<rect x="78" y="46" width="5" height="78" fill="${towerShade}" opacity="0.5"/>`;
    // Tall castle tower with battlements + flag
    s += `<path d="M161 26 L161 8" stroke="${line}" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M161 9 L172 12 L161 15 Z" fill="${C.wheel}" ${st}/>` +
      `<path d="M146 124 L146 22 L150 22 L150 27 L156 27 L156 22 L160 22 L160 27 L166 27 L166 22 L170 22 L170 27 L176 27 L176 22 L180 22 L180 124 Z" fill="${tower}" ${st}/>` +
      `<rect x="172" y="30" width="7" height="94" fill="${towerShade}" opacity="0.5"/>` +
      `<rect x="158" y="44" width="6" height="10" rx="3" fill="${win}"/>`;

    // Houses: [x, width, top, colour]; back row then front row
    const houses = [
      [8, 30, 78, '#F6DDB0'], [36, 26, 72, '#F2C27B'], [90, 50, 64, '#E9C08A'], [184, 30, 84, '#F2A9A0'], [212, 26, 96, '#F6DDB0'],
      [0, 26, 96, '#E9967A'], [24, 30, 90, '#F2C27B'], [52, 26, 100, '#F6DDB0'], [76, 34, 92, '#F2A9A0'],
      [108, 30, 98, '#F2C27B'], [136, 24, 106, '#E9967A'], [178, 32, 102, '#F6DDB0'], [226, 28, 106, '#F2C27B'],
    ];
    for (const [x, w, top, col] of houses) {
      s += `<rect x="${x}" y="${top}" width="${w}" height="${122 - top}" fill="${col}" ${st}/>`;
      s += `<rect x="${x - 2}" y="${top - 5}" width="${w + 4}" height="7" rx="2.5" fill="${roof}" ${st}/>`;
      for (let y = top + 8; y < 114; y += 12) {
        for (let wx = x + 5; wx + 4 < x + w - 2; wx += 10) s += `<rect x="${wx}" y="${y}" width="4" height="6" rx="1" fill="${win}"/>`;
      }
    }

    // Ramparts: high wall on the left, lower wall to the right
    s += `<path d="M-2 118 L152 118 L152 124 L252 124 L252 162 L-2 162 Z" fill="${stone}" ${st}/>` +
      `<path d="M0 132 L150 132 M0 146 L150 146 M152 138 L250 138 M40 118 L40 132 M96 132 L96 146 M128 118 L128 132 M20 146 L20 160 M190 124 L190 138 M224 138 L224 152" stroke="${stoneShade}" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M0 121 L152 121" stroke="#F3DDB4" stroke-width="2"/>`;

    // Rocks at the foot of the walls
    s += `<path d="M150 162 Q152 144 166 142 Q172 132 186 136 Q196 128 210 136 Q224 132 232 142 Q248 138 256 148 Q272 146 284 162 Z" fill="${rock}" ${st}/>` +
      `<path d="M170 150 Q180 146 188 150 M214 146 Q222 144 228 150 M248 154 Q256 152 262 156" fill="none" stroke="${rockShade}" stroke-width="2" stroke-linecap="round"/>`;

    // Jetty with a little red lighthouse
    s += `<rect x="250" y="152" width="166" height="9" rx="3" fill="${stoneShade}" ${st}/>` +
      `<rect x="296" y="132" width="8" height="21" rx="2" fill="#E04848" ${st}/>` +
      `<path d="M294 133 L306 133 L300 126 Z" fill="#E04848" ${st}/>` +
      `<rect x="297" y="140" width="6" height="3" fill="#FFFFFF"/>`;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 4 424 160" class="sprite oldtown">${s}</svg>`;
  }

  /** "Nomade" — the white letter-sculpture on the Antibes bastion: a crouching figure hugging its knees,
   *  made of steel letters, on a stepped pedestal. Its own sprite (a landmark, not an obstacle).
   *  viewBox 200 x 230; the pedestal bottom (y = 226) is the ground line. */
  function nomade() {
    const body =
      'M50 198 C20 170 22 122 48 102 C56 96 60 90 60 82 C48 72 48 42 64 28 C80 14 106 16 115 34 ' +
      'C122 46 118 58 108 62 C102 66 96 72 92 80 C96 90 104 98 112 104 C118 92 138 88 152 98 ' +
      'C168 110 170 150 162 198 Z';
    // Steel letters filling the figure (clipped to the body shape)
    const phrase = 'ANTIBESNOMADEMERSOLEILJOUERRIRESCOOTERAMISPLAGEVAGUEMONTAGNEPORTBATEAU';
    let letters = '', k = 0;
    for (let y = 26, row = 0; y < 200; y += 11, row++) {
      for (let x = 28 + (row % 2) * 5; x < 172; x += 10) {
        const ch = phrase[k++ % phrase.length];
        const rot = ((k * 37) % 30) - 15;
        letters += `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y - 3})">${ch}</text>`;
      }
    }
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 6 200 224" class="sprite nomade">` +
      `<defs><clipPath id="nomade-body"><path d="${body}"/></clipPath></defs>` +
      // pedestal: two beige steps
      `<rect x="14" y="204" width="172" height="12" rx="3" fill="#F0DCCB" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>` +
      `<rect x="4" y="214" width="192" height="12" rx="3" fill="#E6CDB8" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M20 208 L180 208" stroke="#FBEFE5" stroke-width="2" stroke-linecap="round"/>` +
      // shadow of the open mesh on the pedestal
      `<ellipse cx="100" cy="205" rx="66" ry="4" fill="#9FB0C8" opacity="0.6"/>` +
      // figure: pale see-through body, white letters, outline
      `<path d="${body}" fill="#DCE6F4"/>` +
      `<g clip-path="url(#nomade-body)" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="11" ` +
      `fill="#FFFFFF" stroke="#A9B8CE" stroke-width="1.6" paint-order="stroke" text-anchor="middle">${letters}</g>` +
      // the curve where the knees meet the chest, and the arm hugging them
      `<path d="M112 104 C108 132 112 170 118 198" fill="none" stroke="#8D9DB6" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="${body}" fill="none" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      // a soft shine
      `<path d="M70 34 Q80 24 94 24" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>` +
      `</svg>`
    );
  }

  /** Ferris wheel (like the one at the port). White frame, colourful gondolas, little lights.
   *  The wheel is <g class="ferris-wheel"> (rotate around 100,96) and each gondola is <g class="gondola">
   *  with its own transform-origin, so CSS can spin the wheel and counter-spin gondolas to keep them upright.
   *  viewBox 200 x 230; base bottom (y = 226) is the ground line. */
  function ferrisWheel() {
    const cx = 100, cy = 96, R = 78;
    const frame = '#F4F6FA', spoke = '#9AA3B5';
    const cols = ['#FF5D5D', '#FFC93C', '#4A9BE8', '#5DBB63', '#FF8AC4', '#FF8A1F', '#9B6FC0', '#3CC6C0'];
    let spokes = '', lights = '', gondolas = '';
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      spokes += `M${cx} ${cy} L${f1(cx + Math.cos(a) * R)} ${f1(cy + Math.sin(a) * R)} `;
    }
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 * (i + 0.5)) / 24;
      lights += `<circle cx="${f1(cx + Math.cos(a) * R)}" cy="${f1(cy + Math.sin(a) * R)}" r="2.3" fill="#FFE27A"/>`;
    }
    cols.forEach((col, i) => {
      const a = (Math.PI * 2 * i) / cols.length - Math.PI / 2;
      const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      gondolas +=
        `<g class="gondola" style="transform-origin:${f1(x)}px ${f1(y)}px">` +
        `<path d="M${f1(x)} ${f1(y)} L${f1(x)} ${f1(y + 6)}" stroke="${O}" stroke-width="2.5" stroke-linecap="round"/>` +
        `<path d="M${f1(x - 11)} ${f1(y + 8)} Q${f1(x)} ${f1(y + 2)} ${f1(x + 11)} ${f1(y + 8)} Z" fill="${col}" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>` +
        `<rect x="${f1(x - 10)}" y="${f1(y + 8)}" width="20" height="14" rx="5" fill="${col}" stroke="${O}" stroke-width="2.5"/>` +
        `<rect x="${f1(x - 6)}" y="${f1(y + 11)}" width="12" height="5" rx="2" fill="#FFFFFF" opacity="0.85"/>` +
        `</g>`;
    });
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" class="sprite ferris">` +
      `<g class="ferris-wheel" style="transform-origin:${cx}px ${cy}px">` +
      `<path d="${spokes}" stroke="${spoke}" stroke-width="2.5"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${O}" stroke-width="11"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${frame}" stroke-width="5"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${R - 14}" fill="none" stroke="${spoke}" stroke-width="2.5"/>` +
      lights +
      gondolas +
      `</g>` +
      // A-frame legs, hub and base
      limb([[cx, cy], [64, 216]], frame, 7) +
      limb([[cx, cy], [136, 216]], frame, 7) +
      limb([[72, 202], [128, 202]], frame, 5) +
      `<circle cx="${cx}" cy="${cy}" r="10" fill="${C.wheel}" stroke="${O}" stroke-width="3.5"/>` +
      `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${O}"/>` +
      `<rect x="46" y="212" width="108" height="14" rx="5" fill="#E3C99A" stroke="${O}" stroke-width="3.5"/>` +
      `<path d="M54 217 L146 217" stroke="#F3DDB4" stroke-width="2" stroke-linecap="round"/>` +
      `</svg>`
    );
  }

  // ---------- Effects ----------
  /** "+100 EAT WELL!" bonus popup, shown when a food collectible is caught.
   *  points / label are customisable. viewBox 220 x 130. Uses the page font (Fredoka) when available. */
  function scorePopup(points = 100, label = 'EAT WELL!', ribbon = C.shirt) {
    const font = `font-family="Fredoka, 'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif" font-weight="700" text-anchor="middle"`;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 130" class="sprite popup">` +
      star(24, 30, 10) + star(198, 22, 8) + star(204, 92, 9) + star(16, 96, 7) +
      `<path d="M30 54 l6 -6 M190 50 l-6 -6 M40 16 l3 8 M178 112 l-4 -6" stroke="${C.wheel}" stroke-width="3.5" stroke-linecap="round"/>` +
      // big +100
      `<text x="110" y="70" ${font} font-size="58" fill="${C.star}" stroke="${O}" stroke-width="9" stroke-linejoin="round" paint-order="stroke">+${points}</text>` +
      // green ribbon with the label
      `<g transform="rotate(-4 110 98)">` +
      `<rect x="44" y="80" width="132" height="34" rx="17" fill="${ribbon}" stroke="${O}" stroke-width="4"/>` +
      `<path d="M58 86 L162 86" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.45"/>` +
      `<text x="110" y="105" ${font} font-size="20" fill="#FFFFFF" stroke="${O}" stroke-width="4" stroke-linejoin="round" paint-order="stroke" letter-spacing="1">${label}</text>` +
      `</g></svg>`
    );
  }

  /** Cartoon sun for the sky: soft glow, rounded rays, gentle happy face. viewBox 120 x 120. */
  function sun() {
    let rays = '';
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      const r1 = 36, r2 = i % 2 ? 50 : 55;
      rays += `M${f1(60 + Math.cos(a) * r1)} ${f1(60 + Math.sin(a) * r1)} L${f1(60 + Math.cos(a) * r2)} ${f1(60 + Math.sin(a) * r2)} `;
    }
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="sprite sun">` +
      `<defs><radialGradient id="sun-glow"><stop offset="0.45" stop-color="#FFF6C8" stop-opacity="0.85"/><stop offset="1" stop-color="#FFF6C8" stop-opacity="0"/></radialGradient></defs>` +
      `<circle cx="60" cy="60" r="60" fill="url(#sun-glow)"/>` +
      `<path d="${rays}" stroke="#E0A21C" stroke-width="9" stroke-linecap="round"/>` +
      `<path d="${rays}" stroke="#FFC93C" stroke-width="5" stroke-linecap="round"/>` +
      `<circle cx="60" cy="60" r="32" fill="#FFD34E" stroke="#E0A21C" stroke-width="3.5"/>` +
      `<path d="M42 50 Q52 38 66 38" fill="none" stroke="#FFF1B8" stroke-width="4" stroke-linecap="round"/>` +
      // closed happy eyes + smile + cheeks
      `<path d="M47 60 Q51 55 55 60 M65 60 Q69 55 73 60" fill="none" stroke="#C47A12" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M50 68 Q60 77 70 68" fill="none" stroke="#C47A12" stroke-width="3" stroke-linecap="round"/>` +
      `<ellipse cx="44" cy="67" rx="4.5" ry="3" fill="#FF9A6A" opacity="0.6"/><ellipse cx="76" cy="67" rx="4.5" ry="3" fill="#FF9A6A" opacity="0.6"/>` +
      `</svg>`
    );
  }

  /** Red book collectible ("LEARN!", worth more than food). Same size/framing as food: viewBox 4 0 96 100. */
  function book() {
    const red = '#E04848', spine = '#B0302F', pages = '#FFF4DC', gold = '#FFD34E';
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 0 96 100" class="sprite food book">` +
      `<g transform="rotate(-8 50 50)">` +
      // bookmark ribbon peeking out at the top
      `<path d="M60 18 L60 6 L66 10 L72 6 L72 18" fill="${C.shirt}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>` +
      // page block (visible on the right) + page lines
      `<rect x="32" y="16" width="48" height="68" rx="5" fill="${pages}" stroke="${O}" stroke-width="${SW}"/>` +
      `<path d="M73 26 L79 26 M73 36 L79 36 M73 46 L79 46 M73 56 L79 56 M73 66 L79 66 M73 76 L79 76" stroke="#D9C9A6" stroke-width="2" stroke-linecap="round"/>` +
      // cover + spine
      `<rect x="20" y="12" width="52" height="74" rx="7" fill="${red}" stroke="${O}" stroke-width="${SW}"/>` +
      `<path d="M30 14 L30 84" stroke="${spine}" stroke-width="6"/>` +
      `<path d="M33 13 L33 85" stroke="${O}" stroke-width="2.5" opacity="0.5"/>` +
      // gold bands
      `<rect x="38" y="20" width="28" height="5" rx="2.5" fill="${gold}" stroke="${O}" stroke-width="2"/>` +
      `<rect x="38" y="73" width="28" height="5" rx="2.5" fill="${gold}" stroke="${O}" stroke-width="2"/>` +
      // shine
      `<path d="M40 32 Q44 28 52 28" fill="none" stroke="#FF9A9A" stroke-width="3.5" stroke-linecap="round"/>` +
      foodFace(52, 48) +
      `</g></svg>`
    );
  }


  function toDataUrl(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // =====================================================================
  //  Flappy Oli: new drawings
  // =====================================================================
  let uid = 0; // unique ids for clipPaths (several sprites can share one page)

  // ---------- Wings (white feathers, strapped on with a brown harness) ----------
  const W = {
    feather: '#FFFFFF', featherShade: '#DCE6F2', prim: '#EEF3FA', primShade: '#B3C1D6',
    far: '#CBD6E6', farPrim: '#AFBDD2',
    strap: '#9A6234', strapHi: '#C48A52', buckle: '#FFD34E',
  };
  Object.assign(C, { wing: W.feather, strap: W.strap });

  // One wing, pointing LEFT from its root at (0, 0); leading edge on top, feathers below.
  const WING = {
    all: 'M4 -8 C-28 -32 -80 -32 -116 -16 C-126 -6 -114 4 -102 0 C-108 12 -96 20 -86 12 C-90 24 -76 30 -68 22 ' +
      'C-70 34 -56 38 -48 28 C-48 38 -34 38 -28 28 C-26 34 -12 32 -8 22 C-2 18 8 6 4 -8 Z',
    coverts: 'M4 -8 C-28 -32 -80 -32 -104 -18 C-88 -4 -62 6 -32 8 C-16 9 0 6 6 -2 Z',
    lines: 'M-102 0 L-88 -8 M-86 12 L-74 -2 M-68 22 L-58 4 M-48 28 L-42 8 M-28 28 L-24 8',
    // one silly feather sticking up out of place
    stray: 'M-58 -26 C-66 -40 -60 -52 -48 -56 C-49 -46 -51 -36 -48 -25 Z',
  };

  function wing(angle, x, y, far) {
    const prim = far ? W.farPrim : W.prim, cov = far ? W.far : W.feather;
    return (
      `<g transform="translate(${x} ${y}) rotate(${angle})">` +
      (far ? '' : `<path d="${WING.stray}" fill="${cov}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>`) +
      `<path d="${WING.all}" fill="${prim}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<path d="${WING.lines}" stroke="${W.primShade}" stroke-width="2.5" stroke-linecap="round"/>` +
      `<path d="${WING.coverts}" fill="${cov}" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M-18 -14 Q-44 -22 -72 -20" fill="none" stroke="${far ? W.farPrim : W.featherShade}" stroke-width="3" stroke-linecap="round"/>` +
      `</g>`
    );
  }

  // Harness: chest belt + shoulder strap + gold buckle, over the t-shirt.
  function harness(strong) {
    const l = strong ? 79 : 84, r = strong ? 124 : 119;
    return (
      limb([[100, 108], [108, 126], [116, 140]], W.strap, 5) +
      limb([[l, 140], [r, 140]], W.strap, 6) +
      `<rect x="${r - 10}" y="134" width="11" height="12" rx="3" fill="${W.buckle}" stroke="${O}" stroke-width="2.5"/>`
    );
  }

  // Loose feather (hurt effect). (x, y) = centre.
  function featherShape(x, y, rot = 0, s = 1) {
    return (
      `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">` +
      `<path d="M0 -14 C8 -10 9 4 2 13 L-1 13 C-8 4 -7 -10 0 -14 Z" fill="${W.feather}" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<path d="M0.5 -9 Q1 3 0.5 17" fill="none" stroke="${W.primShade}" stroke-width="2" stroke-linecap="round"/>` +
      `</g>`
    );
  }

  function sweatDrop(x, y) {
    return (
      `<path d="M${x} ${y - 9} Q${x + 7} ${y + 1} ${x} ${y + 5} Q${x - 7} ${y + 1} ${x} ${y - 9} Z" fill="${C.tear}" stroke="${O}" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<circle cx="${x - 1.5}" cy="${y + 0.5}" r="1.3" fill="#FFFFFF"/>`
    );
  }

  // Flying poses: wing angle (near wing; the far wing lags 12 degrees behind),
  // arms [back, front] and dangling legs [back, front] as [hip, knee, foot].
  // Oli flaps his arms together with the wings.
  const FLY = {
    up: {
      wing: 46,
      arms: [[[94, 120], [112, 106], [124, 90]], [[110, 120], [132, 108], [148, 94]]],
      legs: [[[92, 162], [82, 182], [78, 202]], [[110, 162], [120, 180], [116, 202]]],
    },
    mid: {
      wing: 6,
      arms: [[[94, 120], [114, 128], [134, 124]], [[110, 120], [132, 128], [154, 122]]],
      legs: [[[92, 162], [88, 184], [82, 204]], [[110, 162], [116, 184], [112, 206]]],
    },
    down: {
      wing: -38,
      arms: [[[94, 120], [108, 142], [122, 156]], [[110, 120], [126, 144], [142, 156]]],
      legs: [[[92, 162], [84, 186], [86, 208]], [[110, 162], [122, 182], [120, 204]]],
    },
    // bumped into something: wings flung up, arms and legs everywhere, feathers flying
    hurt: {
      wing: 72,
      arms: [[[94, 120], [84, 100], [80, 82]], [[110, 120], [132, 104], [150, 90]]],
      legs: [[[92, 162], [74, 176], [60, 188]], [[110, 162], [128, 178], [140, 196]]],
      extra: () =>
        featherShape(-14, 150, -40) + featherShape(14, 196, 30, 0.85) + featherShape(162, 24, 20, 0.9) + featherShape(10, 40, 70, 0.8) +
        sweatDrop(150, 30) + star(40, 18, 8) + star(160, 66, 7),
    },
    // out of hearts: X eyes, droopy wings, dizzy stars, tumbling down
    gameover: {
      wing: 24,
      arms: [[[94, 120], [76, 110], [60, 100]], [[110, 120], [136, 116], [158, 104]]],
      legs: [[[92, 162], [92, 186], [90, 208]], [[110, 162], [112, 186], [110, 208]]],
      tilt: -16,
      extra: () => star(50, 20, 9) + star(96, -2, 7) + star(146, 20, 8) + featherShape(0, 60, 60, 0.8) + featherShape(170, 120, -30, 0.8),
    },
  };
  const FLAP_FRAMES = ['up', 'mid', 'down'];
  const OLI_VIEWBOX = { x: -40, y: -16, w: 216, h: 252 };

  function dangleLeg(pts, back) {
    const foot = pts[pts.length - 1];
    return limb(pts, back ? C.jeansShade : C.jeans, 12) + shoe(foot[0], foot[1] + 2);
  }

  /** Oli flying with strapped-on wings. pose: 'up' | 'mid' | 'down' (flap cycle) | 'hurt' | 'gameover'.
   *  opts.strong = true -> muscly power-up look (flap poses only). All poses share OLI_VIEWBOX;
   *  his body centre is about (100, 120). Returns an SVG string. */
  function oli(pose = 'mid', opts = {}) {
    const p = FLY[pose] || FLY.mid;
    const flap = FLAP_FRAMES.includes(pose);
    const strong = !!opts.strong && flap;
    const face = pose === 'hurt' ? 'hurt' : pose === 'gameover' ? 'ko' : strong ? 'strong' : 'happy';
    const [backArm, frontArm] = p.arms;
    const body =
      wing(p.wing + 12, 98, 116, true) +
      wing(p.wing, 86, 122, false) +
      dangleLeg(p.legs[0], true) +
      arm(...backArm, true, strong) +
      dangleLeg(p.legs[1], false) +
      torso(strong) +
      harness(strong) +
      head(face) +
      arm(...frontArm, false, strong) +
      (p.extra ? p.extra() : '') +
      (strong ? powerSparkles([[-6, 150, 7], [168, 60, 5], [162, 180, 6], [40, 214, 5]]) : '');
    const v = OLI_VIEWBOX;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.x} ${v.y} ${v.w} ${v.h}" class="sprite oli oli-${pose}${strong ? ' oli-strong' : ''}">` +
      `<g transform="rotate(${p.tilt || 0} 100 120)">${body}</g></svg>`
    );
  }

  // ---------- Obstacles ----------
  // Every obstacle is drawn for an exact height h (in the same units as its width).
  // Ground obstacles: viewBox "-4 -4 (w+8) (h+4)": the obstacle spans x 0..w, its top is y = 0,
  // and the BOTTOM edge of the viewBox (y = h) is the ground. Ceiling obstacles: viewBox
  // "-4 0 (w+8) (h+4)": the TOP edge (y = 0) is the top of the screen, the tip is at y = h.
  const PN = {
    needle: '#3E9E5A', needleShade: '#2C7E45', needleShine: '#76CC8F',
    trunk: '#9A6234', trunkShade: '#7A4A24',
    crown: '#5AA34F', crownShade: '#41853A', crownShine: '#8ACB7C',
  };
  const MT = { rock: '#8FA3C8', rockShade: '#6F80A6', line: '#56658A', snow: '#FFFFFF', snowShade: '#DCE6F5' };
  const ICE = { ice: '#BDEBFF', iceShade: '#86CFF0', shine: '#FFFFFF', snow: '#FFFFFF', snowShade: '#D6E9F7', cheek: '#9FD8FF' };
  Object.assign(C, { pine: PN.needle, trunk: PN.trunk, mountain: MT.rock, ice: ICE.ice });

  const OBSTACLE_W = { fir: 120, umbrella: 120, mountain: 140, icicle: 120 };

  // Friendly face (same as on the food), scaled; (x, y) = between the eyes.
  const face = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${foodFace(0, 0)}</g>`;

  function firTree(h) {
    const cx = 60, trunkH = 24, foot = h - trunkH + 6; // bottom of the branches
    const n = Math.max(2, Math.round(foot / 50));
    const s = foot / (n + 0.6), tH = s * 1.6;
    let tiers = '';
    for (let i = n - 1; i >= 0; i--) {         // bottom tier first, upper tiers hang over it
      const yt = i * s, yb = yt + tH;
      const w = 26 + 30 * Math.min(1, (i + 1) / 3);
      tiers +=
        `<path d="M${cx} ${f1(yt)} C${f1(cx + w * 0.3)} ${f1(yt + tH * 0.3)} ${f1(cx + w * 0.75)} ${f1(yb - tH * 0.35)} ${f1(cx + w)} ${f1(yb - 6)} ` +
        `Q${f1(cx + w + 3)} ${f1(yb + 2)} ${f1(cx + w * 0.55)} ${f1(yb + 1)} Q${f1(cx + w * 0.28)} ${f1(yb + 7)} ${cx} ${f1(yb + 2)} ` +
        `Q${f1(cx - w * 0.28)} ${f1(yb + 7)} ${f1(cx - w * 0.55)} ${f1(yb + 1)} Q${f1(cx - w - 3)} ${f1(yb + 2)} ${f1(cx - w)} ${f1(yb - 6)} ` +
        `C${f1(cx - w * 0.75)} ${f1(yb - tH * 0.35)} ${f1(cx - w * 0.3)} ${f1(yt + tH * 0.3)} ${cx} ${f1(yt)} Z" ` +
        `fill="${PN.needle}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
        `<path d="M${f1(cx + w * 0.5)} ${f1(yb - 4)} Q${f1(cx + w * 0.25)} ${f1(yb)} ${cx} ${f1(yb - 3)}" fill="none" stroke="${PN.needleShade}" stroke-width="4" stroke-linecap="round"/>` +
        `<path d="M${f1(cx - 6)} ${f1(yt + 12)} Q${f1(cx - w * 0.35)} ${f1(yt + tH * 0.45)} ${f1(cx - w * 0.6)} ${f1(yb - tH * 0.2)}" fill="none" stroke="${PN.needleShine}" stroke-width="3.5" stroke-linecap="round"/>`;
    }
    const trunk =
      `<rect x="${cx - 11}" y="${f1(foot - 10)}" width="22" height="${f1(h - foot + 14)}" rx="4" fill="${PN.trunk}" stroke="${O}" stroke-width="${SW}"/>` +
      `<path d="M${cx + 4} ${f1(foot + 2)} L${cx + 4} ${h - 2}" stroke="${PN.trunkShade}" stroke-width="3" stroke-linecap="round"/>`;
    const fy = (n - 1) * s + tH * 0.55;
    return trunk + tiers + face(cx, f1(fy), 1.35);
  }

  // Umbrella pine (the parasol pines of Cap d'Antibes): bendy trunk, wide flat crown on top.
  function umbrellaPine(h) {
    const top = 46; // crown bottom
    const trunk =
      limb([[58, h + 4], [52, h * 0.62 + top * 0.38], [64, top - 6]], PN.trunk, 16) +
      limb([[60, top + 6], [34, top - 4]], PN.trunk, 9) +
      limb([[62, top + 4], [90, top - 6]], PN.trunk, 9) +
      `<path d="M${58 + 4} ${f1(h - 8)} Q${56 + 3} ${f1(h * 0.7)} ${60 + 3} ${top + 14}" fill="none" stroke="${PN.trunkShade}" stroke-width="3" stroke-linecap="round"/>`;
    const crown =
      'M6 34 C-4 18 14 4 28 10 C36 -2 56 -2 64 6 C74 -2 96 0 100 10 C114 6 128 20 116 34 ' +
      'C110 46 92 46 84 40 C72 48 50 48 38 41 C26 47 10 44 6 34 Z';
    return (
      trunk +
      `<path d="${crown}" fill="${PN.crown}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<path d="M16 36 Q30 42 40 36 M76 38 Q92 42 106 34" fill="none" stroke="${PN.crownShade}" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M22 16 Q30 10 40 12 M70 8 Q80 4 90 8" fill="none" stroke="${PN.crownShine}" stroke-width="3.5" stroke-linecap="round"/>` +
      face(60, 22, 1.2)
    );
  }

  /** Pine tree standing on the ground, exactly h tall. variant: 'fir' (pointy, default) | 'umbrella'. */
  function pine(h = 200, variant = 'fir') {
    if (variant !== 'umbrella') variant = 'fir';
    h = Math.max(70, Math.round(h));
    const w = OBSTACLE_W[variant];
    const body = variant === 'umbrella' ? umbrellaPine(h) : firTree(h);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${w + 8} ${h + 4}" class="sprite obstacle pine pine-${variant}">${body}</svg>`;
  }

  /** Snowy mountain peak standing on the ground, exactly h tall, 140 wide. */
  function mountain(h = 200) {
    h = Math.max(70, Math.round(h));
    const w = 140, cx = 70, id = `mt${++uid}`;
    const outline =
      `M0 ${h} C8 ${f1(h * 0.55)} ${cx - 30} ${f1(h * 0.28)} ${cx - 9} 9 Q${cx} -3 ${cx + 9} 9 ` +
      `C${cx + 30} ${f1(h * 0.28)} ${w - 8} ${f1(h * 0.55)} ${w} ${h} Z`;
    const d = Math.min(58, h * 0.34); // snowline
    const snow =
      `M-10 -10 L${w + 10} -10 L${w + 10} ${f1(d)} Q${cx + 40} ${f1(d - 10)} ${cx + 26} ${f1(d + 4)} Q${cx + 14} ${f1(d + 14)} ${cx} ${f1(d)} ` +
      `Q${cx - 14} ${f1(d + 12)} ${cx - 26} ${f1(d + 2)} Q${cx - 40} ${f1(d - 10)} -10 ${f1(d)} Z`;
    const shade =
      `M${cx + 3} 2 C${cx + 30} ${f1(h * 0.28)} ${w - 8} ${f1(h * 0.55)} ${w} ${h} L${cx + 22} ${h} ` +
      `C${cx + 18} ${f1(h * 0.6)} ${cx + 10} ${f1(h * 0.3)} ${cx + 3} 2 Z`;
    const cracks = h > 120
      ? `<path d="M${cx - 34} ${f1(h * 0.82)} l10 -8 l6 4 M${cx + 30} ${f1(h * 0.88)} l-8 -6" fill="none" stroke="${MT.line}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`
      : '';
    const fy = Math.max(d + 22, h * 0.6);
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 ${w + 8} ${h + 4}" class="sprite obstacle mountain">` +
      `<defs><clipPath id="${id}"><path d="${outline}"/></clipPath></defs>` +
      `<path d="${outline}" fill="${MT.rock}"/>` +
      `<g clip-path="url(#${id})">` +
      `<path d="${shade}" fill="${MT.rockShade}" opacity="0.55"/>` +
      `<path d="${snow}" fill="${MT.snow}" stroke="${MT.line}" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<path d="M${cx + 6} ${f1(d * 0.3)} Q${cx + 14} ${f1(d * 0.6)} ${cx + 22} ${f1(d * 0.8)}" fill="none" stroke="${MT.snowShade}" stroke-width="4" stroke-linecap="round"/>` +
      `</g>` +
      cracks +
      `<path d="${outline}" fill="none" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      (h >= 90 ? face(cx, f1(fy), 1.4) : '') +
      `</svg>`
    );
  }

  // Shivering face for the ice: dot eyes, zig-zag "brrr" mouth, icy-blue cheeks.
  function coldFace(x, y, s = 1) {
    return (
      `<g transform="translate(${x} ${y}) scale(${s})">` +
      `<circle cx="-7" cy="0" r="2.8" fill="${O}"/><circle cx="7" cy="0" r="2.8" fill="${O}"/>` +
      `<circle cx="-7.8" cy="-1" r="1" fill="#FFFFFF"/><circle cx="6.2" cy="-1" r="1" fill="#FFFFFF"/>` +
      `<path d="M-6 7 L-3 5 L0 8 L3 5 L6 7" fill="none" stroke="${O}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<ellipse cx="-12" cy="5" rx="3.5" ry="2.2" fill="${ICE.cheek}"/><ellipse cx="12" cy="5" rx="3.5" ry="2.2" fill="${ICE.cheek}"/>` +
      `</g>`
    );
  }

  /** Icicles hanging from a snowy ledge at the top of the screen; the longest tip is at y = h. 120 wide. */
  function icicle(h = 160) {
    const ledge = 30;
    h = Math.max(ledge + 40, Math.round(h));
    const L = h - ledge;
    // [x, half width, tip y]; small ones first (they sit behind)
    const spikes = [
      [38, 10, ledge + L * 0.3], [84, 11, ledge + L * 0.4], [18, 14, ledge + L * 0.52], [100, 16, ledge + L * 0.68], [60, 26, h],
    ];
    let s = '';
    for (const [x, w, tip] of spikes) {
      const mid = ledge + (tip - ledge) * 0.45;
      s +=
        `<path d="M${x - w} ${ledge - 8} L${x + w} ${ledge - 8} C${x + w} ${f1(mid)} ${x + 4} ${f1(tip - 16)} ${x + 1.5} ${f1(tip - 2)} ` +
        `Q${x} ${f1(tip + 1.5)} ${x - 1.5} ${f1(tip - 2)} C${x - 4} ${f1(tip - 16)} ${x - w} ${f1(mid)} ${x - w} ${ledge - 8} Z" ` +
        `fill="${ICE.ice}" stroke="${O}" stroke-width="${w > 20 ? SW : 3}" stroke-linejoin="round"/>` +
        `<path d="M${f1(x + w * 0.45)} ${ledge} C${f1(x + w * 0.45)} ${f1(mid)} ${x + 2} ${f1(tip - 22)} ${x + 1} ${f1(tip - 10)}" fill="none" stroke="${ICE.iceShade}" stroke-width="${w > 20 ? 5 : 3}" stroke-linecap="round"/>` +
        `<path d="M${f1(x - w * 0.5)} ${ledge + 4} C${f1(x - w * 0.5)} ${f1(mid - 6)} ${f1(x - w * 0.25)} ${f1(mid + 10)} ${f1(x - w * 0.15)} ${f1(mid + 18)}" fill="none" stroke="${ICE.shine}" stroke-width="${w > 20 ? 4 : 2.5}" stroke-linecap="round"/>`;
    }
    const snow =
      `M-4 -20 L124 -20 L124 ${ledge - 6} Q112 ${ledge + 6} 100 ${ledge - 2} Q88 ${ledge + 8} 74 ${ledge} ` +
      `Q60 ${ledge + 10} 46 ${ledge} Q32 ${ledge + 8} 20 ${ledge - 2} Q8 ${ledge + 6} -4 ${ledge - 6} Z`;
    s +=
      `<path d="${snow}" fill="${ICE.snow}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<path d="M10 ${ledge - 10} Q30 ${ledge - 4} 50 ${ledge - 8} M70 ${ledge - 8} Q90 ${ledge - 3} 112 ${ledge - 10}" fill="none" stroke="${ICE.snowShade}" stroke-width="4" stroke-linecap="round"/>`;
    if (L >= 60) s += coldFace(60, ledge + Math.min(28, L * 0.25), 1.25);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 0 128 ${h + 4}" class="sprite obstacle icicle">${s}</svg>`;
  }

  // ---------- HUD + effects ----------
  /** Heart for the 5 lives. full = true (red) or false (lost, grey). viewBox 0 0 60 54. */
  function heart(full = true) {
    const fill = full ? '#FF5D6C' : '#D9DDE5', shade = full ? '#D93A4C' : '#B9BFCB';
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 54" class="sprite heart heart-${full ? 'full' : 'empty'}">` +
      `<path d="M30 50 C10 36 2 27 4 16 C6 5 21 2 30 14 C39 2 54 5 56 16 C58 27 50 36 30 50 Z" fill="${fill}" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<path d="M42 36 Q48 30 50 22" fill="none" stroke="${shade}" stroke-width="4" stroke-linecap="round"/>` +
      (full ? `<path d="M12 18 Q14 11 21 11" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.85"/>` : '') +
      `</svg>`
    );
  }

  /** A single loose white feather (flies off when Oli bumps into something). viewBox -20 -20 40 40. */
  function feather() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 40 40" class="sprite feather">${featherShape(0, 0, 0)}</svg>`;
  }

  /** "OUCH!" burst shown where Oli bumps. viewBox 0 0 170 110. */
  function ouch() {
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 * i) / 24, r = i % 2 ? 0.74 : 1;
      pts.push(`${f1(85 + Math.cos(a) * 80 * r)} ${f1(55 + Math.sin(a) * 50 * r)}`);
    }
    const font = `font-family="Fredoka, 'Arial Rounded MT Bold', 'Arial Black', Arial, sans-serif" font-weight="700" text-anchor="middle"`;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 110" class="sprite ouch">` +
      `<path d="M${pts.join(' L')} Z" fill="#FFE27A" stroke="${O}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      `<text x="85" y="68" ${font} font-size="38" fill="#FF5D6C" stroke="${O}" stroke-width="7" stroke-linejoin="round" paint-order="stroke">OUCH!</text>` +
      `</svg>`
    );
  }

  /** Puffy cloud for the sky (no dark outline, so it stays in the background). viewBox 0 0 160 80. */
  function cloud() {
    const puffs = '<circle cx="44" cy="48" r="24"/><circle cx="76" cy="34" r="30"/><circle cx="112" cy="46" r="24"/><rect x="24" y="46" width="112" height="26" rx="13"/>';
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 80" class="sprite cloud">` +
      `<g fill="#D6E9F7" stroke="#D6E9F7" stroke-width="6">${puffs}</g><g fill="#FFFFFF">${puffs}</g>` +
      `<path d="M58 26 Q68 14 82 14" fill="none" stroke="#EAF4FC" stroke-width="5" stroke-linecap="round"/>` +
      `</svg>`
    );
  }

  window.FlappyAssets = {
    palette: C,
    oli,
    oliPoses: Object.keys(FLY),
    flapFrames: FLAP_FRAMES,
    oliViewBox: OLI_VIEWBOX,
    kidFace,
    pine,
    pineVariants: ['fir', 'umbrella'],
    mountain,
    icicle,
    obstacleWidth: OBSTACLE_W,
    food,
    foodKinds: ['chicken', 'broccoli', 'carrot', 'steak'],
    book,
    scorePopup,
    ouch,
    feather,
    heart,
    cloud,
    background: { sea: bgSea, ground: bgGround, boat, oldTown, nomade, ferrisWheel, sun, tiles: { sea: [800, 60], ground: [400, 60] }, groundRideLine: 6 },
    toDataUrl,
  };
})();
