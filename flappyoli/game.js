/*
 * Flappy Oli — game logic + browser shell.
 * createGame() is DOM-free (testable in node); the shell at the bottom wires it to index.html.
 * Exposed as window.FlappyOli = { createGame, loadImages, CONST }.
 */
(function () {
  'use strict';

  // ---------- Tuning ----------
  const H = 400;                 // world height (units); world width follows the screen aspect
  const GROUND_Y = 352;          // top of the promenade: ground obstacles stand here
  const SEA_TOP = 300;
  const OLI_X = 150;             // Oli's x on screen (world units from the left edge)
  const OLI_S = 0.36;            // world units per Oli sprite unit
  const GRAVITY = 1250, FLAP_V = -400, MAX_FALL = 560;
  const FLOOR_Y = GROUND_Y - 40; // Oli's centre when his skate wheels touch the promenade (skating costs no heart)
  const SPEED_START = 150, SPEED_ACCEL = 1.8, SPEED_MAX = 800, ATTRACT_SPEED = 90;
  const SCORE_PER_UNIT = 0.05, FOOD_POINTS = 100, BOOK_POINTS = 200, BOOK_EVERY = 5;
  const HEARTS = 5, INVULN = 1.6, HURT_TIME = 0.5, KNOCK_V = -220;
  const STRONG_TIME = 3;         // muscly look after eating (visual only; 0 turns it off)
  const OVER_DELAY = 1.0;        // seconds on the ground before the game-over card
  // Difficulty, by obstacle "slot" number k:
  const EASY_SLOTS = 6;          // k < 6: one SHORT obstacle at a time (top or bottom), to learn
  const STAGGER_SLOTS = 16;      // k < 16: a top and a bottom one, staggered, getting closer
  const PAIR_RAMP = 30;          // then pairs; gap and spacing shrink over 30 more slots
  const MIN_H = 50, MAX_H = 300, STEP = 10;
  const W_OF = { pine: 120, mountain: 140, icicle: 120 };

  const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const snap = (h) => clamp(Math.round(h / STEP) * STEP, MIN_H, MAX_H);

  // ---------- Hit shapes (polygons in the obstacle's own box: x 0..w, y 0..h from its top) ----------
  function shapesFor(type, h) {
    if (type === 'icicle') {
      const L = h - 30;
      return [
        [[0, 0], [120, 0], [120, 24], [0, 24]],
        [[38, 22], [82, 22], [60, h - 2]],
        [[6, 22], [30, 22], [18, 30 + L * 0.52 - 4]],
        [[86, 22], [114, 22], [100, 30 + L * 0.68 - 4]],
      ];
    }
    if (type === 'mountain') {
      return [[[2, h], [22, h * 0.8], [48, h * 0.4], [64, 10], [70, 3], [76, 10], [92, h * 0.4], [118, h * 0.8], [138, h]]];
    }
    // parasol pine: wide crown + trunk
    return [
      [[2, 24], [20, 6], [60, 0], [100, 4], [118, 22], [110, 42], [60, 46], [10, 42]],
      [[50, 40], [68, 40], [66, h], [52, h]],
    ];
  }

  function pointInPoly(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function segDist2(px, py, [ax, ay], [bx, by]) {
    const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1);
    const qx = ax + dx * t - px, qy = ay + dy * t - py;
    return qx * qx + qy * qy;
  }
  function circleHitsPoly(cx, cy, r, poly) {
    if (pointInPoly(cx, cy, poly)) return true;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (segDist2(cx, cy, poly[j], poly[i]) < r * r) return true;
    return false;
  }

  // ---------- Core ----------
  function createGame(opts = {}) {
    const rand = opts.rand || Math.random;
    let viewW = 800;
    let state = 'attract';   // attract | ready | playing | falling | over
    let t = 0, camX = 0, speed = ATTRACT_SPEED, dist = 0, bonus = 0;
    let best = opts.best || 0, newBest = false;
    let events = [];
    const oli = { y: 170, vy: 0, flapT: 1, hurtT: 0, inv: 0, strongT: 0, tilt: 0, groundT: 0, onGround: false };
    let hearts = HEARTS, obstacles = [], foods = [], parts = [], pops = [];
    let slot = 0, nextX = 0, lastCenter = 176, foodAt = 0, eaten = 0;

    function reset() {
      t = 0; camX = 0; dist = 0; bonus = 0; newBest = false; speed = SPEED_START;
      Object.assign(oli, { y: 170, vy: 0, flapT: 1, hurtT: 0, inv: 0, strongT: 0, tilt: 0, groundT: 0, onGround: false });
      hearts = HEARTS; obstacles = []; foods = []; parts = []; pops = [];
      slot = 0; lastCenter = 176; eaten = 0;
      nextX = viewW + 80;                                // first obstacle comes in from the right
      foodAt = nextX + viewW * (1.5 + rand());
      events = [];
    }

    const groundType = () => (rand() < 0.6 ? 'pine' : 'mountain');
    function addObstacle(type, h, x) {
      h = snap(h);
      const top = type === 'icicle';
      const o = { type, h, x, w: W_OF[type], top, shapes: shapesFor(type, h) };
      obstacles.push(o);
      return o;
    }
    function pickCenter(gap) {
      // keep room for both an icicle above and a pine/mountain below the gap
      const lo = gap / 2 + MIN_H + 6, hi = Math.max(lo, GROUND_Y - gap / 2 - MIN_H - 6);
      lastCenter = clamp(lastCenter + (rand() * 2 - 1) * 120, lo, hi);
      return lastCenter;
    }
    // A gap of `gap` around `center`: icicle above, pine/mountain below (left out if it would be tiny).
    function addGap(center, gap, xTop, xBottom) {
      const topH = center - gap / 2, botH = GROUND_Y - (center + gap / 2);
      if (topH >= MIN_H - 4) addObstacle('icicle', topH, xTop);
      if (botH >= MIN_H - 4) addObstacle(groundType(), botH, xBottom);
    }

    // One "slot" of obstacles at nextX; returns where food could float in it.
    function spawnSlot() {
      const k = slot++;
      const x = nextX;
      let foodY, spacing, width = 140;
      if (k < EASY_SLOTS) {
        // learning: a single short obstacle, top or bottom
        const top = k === 0 ? false : rand() < 0.5;
        const h = lerp(60, 140, k / EASY_SLOTS) + rand() * 30;
        const o = addObstacle(top ? 'icicle' : groundType(), h, x);
        width = o.w;
        foodY = top ? o.h + 110 : GROUND_Y - o.h - 110;
        spacing = 330;
      } else if (k < STAGGER_SLOTS) {
        // a top and a bottom obstacle, staggered; the offset shrinks so they slowly become pairs
        const u = (k - EASY_SLOTS) / (STAGGER_SLOTS - EASY_SLOTS);
        const gap = lerp(220, 190, u), off = Math.round(lerp(200, 90, u));
        const center = pickCenter(gap);
        if (rand() < 0.5) addGap(center, gap, x, x + off); else addGap(center, gap, x + off, x);
        width = off + 140;
        foodY = center;
        spacing = lerp(320, 300, u);
      } else {
        // pairs: the gap and the space between pairs shrink; now and then still a little staggered
        const u = (k - STAGGER_SLOTS) / PAIR_RAMP;
        const gap = lerp(190, 150, u);
        const off = rand() < 0.25 ? 70 : 0;
        const center = pickCenter(gap);
        addGap(center, gap, x, x + off);
        width = off + 140;
        foodY = center;
        spacing = lerp(320, 220, u);
      }
      nextX = x + width + spacing;
      return { x: x + width / 2, y: clamp(foodY, 60, GROUND_Y - 50), gapEnd: nextX };
    }

    function spawnAhead() {
      while (nextX < camX + viewW + 160) {
        const s = spawnSlot();
        if (nextX > foodAt) {
          // food floats in the middle of this slot (inside the gap), every 3-4 screen widths
          const book = (eaten + foods.length + 1) % BOOK_EVERY === 0;
          foods.push({ x: s.x, y: s.y, kind: book ? 'book' : ['chicken', 'broccoli', 'carrot', 'steak'][Math.floor(rand() * 4)], phase: rand() * 6 });
          foodAt = nextX + viewW * (3 + rand());
        }
      }
    }

    // Oli's hit circles (head + body), rotated with his tilt. Legs and wings don't count: be kind.
    function oliCircles() {
      const c = Math.cos(oli.tilt), s = Math.sin(oli.tilt);
      const at = (ox, oy, r) => [camX + OLI_X + ox * c - oy * s, oli.y + ox * s + oy * c, r];
      return [at(-0.7, -20, 14), at(0.7, 7, 9)];
    }
    function hits(o, [cx, cy, r]) {
      const oy = o.top ? 0 : GROUND_Y - o.h;
      if (cx + r < o.x || cx - r > o.x + o.w || cy + r < oy || cy - r > oy + o.h) return false;
      return o.shapes.some((p) => circleHitsPoly(cx - o.x, cy - oy, r, p));
    }

    function feathers(x, y, n) {
      for (let i = 0; i < n; i++) {
        const a = rand() * Math.PI * 2;
        parts.push({ x, y, vx: Math.cos(a) * 120 - 40, vy: Math.sin(a) * 120 - 90, r: rand() * 6, vr: (rand() - 0.5) * 8, t: 0 });
      }
    }

    function bump() {
      hearts--;
      oli.hurtT = HURT_TIME;
      oli.vy = KNOCK_V;
      const [cx, cy] = oliCircles()[0];
      feathers(cx, cy, 6);
      pops.push({ key: 'ouch', x: cx + 46, y: cy - 40, t: 0, w: 110 });
      events.push({ type: 'hit', hearts });
      if (hearts <= 0) {
        state = 'falling';
        oli.inv = 0;
        oli.vy = -260;
        events.push({ type: 'out' });
      } else {
        oli.inv = INVULN;
      }
    }

    function update(dt, input = {}) {
      t += dt;
      oli.flapT += dt;
      oli.hurtT = Math.max(0, oli.hurtT - dt);
      oli.strongT = Math.max(0, oli.strongT - dt);
      oli.inv = Math.max(0, oli.inv - dt);
      const flap = !!input.flap;

      if (state === 'attract' || state === 'ready') {
        // hovering, waiting for the first flap
        camX += (state === 'attract' ? ATTRACT_SPEED : SPEED_START * 0.6) * dt;
        oli.y = 170 + Math.sin(t * 3) * 10;
        oli.vy = 0; oli.tilt = 0;
        if (oli.flapT > 0.33) oli.flapT = 0;              // keep flapping gently while hovering
        if (state === 'ready' && flap) { state = 'playing'; nextX = camX + viewW + 80; foodAt = nextX + viewW * (1.5 + rand()); doFlap(); }
        stepEffects(dt, 0);
        return;
      }

      if (state === 'playing') {
        speed = Math.min(SPEED_MAX, speed + SPEED_ACCEL * dt);
        const dx = speed * dt;
        camX += dx; dist += dx;
        if (flap) doFlap();
        spawnAhead();
      }

      // physics (also while falling)
      oli.vy = Math.min(MAX_FALL, oli.vy + GRAVITY * dt);
      oli.y += oli.vy * dt;
      if (oli.y < 46) { oli.y = 46; oli.vy = Math.max(0, oli.vy); }
      const floor = FLOOR_Y;
      oli.onGround = oli.y >= floor;
      if (oli.onGround) { oli.y = floor; oli.vy = 0; }   // lands on his roller skates and skates along
      oli.tilt = state === 'falling' ? oli.tilt + dt * (oli.onGround ? 0 : 5) : oli.onGround ? 0 : clamp(oli.vy / 900, -0.35, 0.6);

      if (state === 'playing') {
        if (!oli.inv) for (const o of obstacles) { if (oliCircles().some((c) => hits(o, c))) { bump(); break; } }
        const [hx, hy] = oliCircles()[0];
        for (const f of foods) {
          if (!f.got && Math.hypot(f.x - hx, f.y + Math.sin(t * 4 + f.phase) * 5 - (hy + 12)) < 44) {
            f.got = true;
            eaten++;
            const book = f.kind === 'book';
            bonus += book ? BOOK_POINTS : FOOD_POINTS;
            oli.strongT = book ? oli.strongT : STRONG_TIME;
            pops.push({ key: book ? 'popBook' : 'pop', x: hx, y: hy - 70, t: 0, w: 150 });
            events.push({ type: book ? 'book' : 'food' });
          }
        }
        obstacles = obstacles.filter((o) => o.x + o.w > camX - 40);
        foods = foods.filter((f) => !f.got && f.x > camX - 60);
      }
      if (state === 'falling' && oli.y >= floor) {
        oli.groundT += dt;
        if (oli.groundT > OVER_DELAY) {
          state = 'over';
          const sc = score();
          if (sc > best) { best = sc; newBest = true; }
          events.push({ type: 'over', score: sc });
        }
      }
      stepEffects(dt, 0);
    }

    function doFlap() {
      oli.vy = FLAP_V;
      oli.flapT = 0;
      events.push({ type: 'flap' });
    }

    function stepEffects(dt) {
      for (const p of parts) { p.t += dt; p.vy += 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; }
      parts = parts.filter((p) => p.t < 1.4);
      for (const p of pops) p.t += dt;
      pops = pops.filter((p) => p.t < 1.2);
    }

    const score = () => Math.floor(dist * SCORE_PER_UNIT) + bonus;

    function pose() {
      if (state === 'falling' || state === 'over') return 'gameover';
      if (oli.hurtT > 0) return 'hurt';
      if (oli.onGround && oli.flapT >= 0.33) return Math.floor(t * 3.5) % 2 ? 'rollB' : 'rollA'; // skating strides
      if (oli.flapT < 0.33) return ['down', 'mid', 'up', 'mid'][Math.min(3, Math.floor((oli.flapT / 0.33) * 4))];
      return 'mid';
    }

    // ---------- Render ----------
    function render(ctx, img) {
      if (!img) { ctx.fillStyle = '#BFE6FF'; ctx.fillRect(0, 0, viewW, H); return; }
      const W = viewW;
      const draw = (i, x, y, w, h) => { if (i) ctx.drawImage(i, x, y, w, h); };
      const wrap = (v, period) => ((v % period) + period) % period;

      const g = ctx.createLinearGradient(0, 0, 0, SEA_TOP);
      g.addColorStop(0, '#BFE6FF'); g.addColorStop(1, '#EAF7FF');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, SEA_TOP + 2);
      draw(img.sun, W + 60 - wrap(camX * 0.03 + W * 0.3, W + 220), 22, 84, 84);
      for (const [cx, cy, s] of [[120, 70, 1], [470, 120, 0.7], [780, 40, 0.85], [1050, 95, 0.75]]) {
        draw(img.cloud, wrap(cx - camX * 0.1, W + 260) - 170, cy, 160 * s, 80 * s);
      }
      draw(img.town, wrap(900 - camX * 0.2, 1800) - 300, SEA_TOP - 92, 254, 96);
      const tiles = (i, y, h, tw, k) => { for (let x = -wrap(camX * k, tw); x < W; x += tw) draw(i, x, y, tw + 0.5, h); };
      tiles(img.sea, SEA_TOP, GROUND_Y - SEA_TOP, 640, 0.2);
      draw(img.boat, wrap(500 - camX * 0.25, 1400) - 100, SEA_TOP - 22, 40, 35);
      tiles(img.ground, GROUND_Y - 3, H - GROUND_Y + 3, 320, 1);

      ctx.save();
      ctx.translate(-camX, 0);
      for (const o of obstacles) {
        const i = img[o.type + o.h];
        if (o.top) draw(i, o.x - 4, 0, o.w + 8, o.h + 4);
        else draw(i, o.x - 4, GROUND_Y - o.h - 4, o.w + 8, o.h + 4);
      }
      for (const f of foods) {
        const bob = Math.sin(t * 4 + f.phase) * 5;
        draw(f.kind === 'book' ? img.book : img['food-' + f.kind], f.x - 30, f.y - 30 + bob, 60, 62);
      }
      ctx.restore();

      // Oli (screen space)
      const blink = oli.inv > 0 && oli.hurtT <= 0 && Math.floor(t * 12) % 2;
      if (!blink) {
        const p = pose();
        const strong = oli.strongT > 0 && ['up', 'mid', 'down', 'rollA', 'rollB'].includes(p) && !(oli.strongT < 0.6 && Math.floor(t * 10) % 2);
        const vb = img.oliViewBox;
        ctx.save();
        ctx.translate(OLI_X, oli.y);
        ctx.rotate(oli.tilt);
        draw(img[(strong ? 'oliS-' : 'oli-') + p], (vb.x - 100) * OLI_S, (vb.y - 120) * OLI_S, vb.w * OLI_S, vb.h * OLI_S);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(-camX, 0);
      for (const p of parts) {
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - p.t / 1.4); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        draw(img.feather, -12, -12, 24, 24); ctx.restore();
      }
      ctx.restore();
      for (const p of pops) {
        const k = p.t < 0.15 ? (p.t / 0.15) * 1.15 : 1;
        const w = p.w * k, h = w * (p.key === 'ouch' ? 110 / 170 : 130 / 220);
        ctx.save(); ctx.globalAlpha = p.t > 0.8 ? (1.2 - p.t) / 0.4 : 1;
        draw(img[p.key], p.x - camX - w / 2, p.y - h / 2 - p.t * 40, w, h); ctx.restore();
      }

      if (state === 'ready') {
        const s = 'Tap or press Space to flap!';
        ctx.font = "700 30px Fredoka, 'Arial Rounded MT Bold', sans-serif";
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        const y = 260 + Math.sin(t * 4) * 4;
        ctx.lineWidth = 9; ctx.strokeStyle = '#2E2A36'; ctx.strokeText(s, W / 2, y);
        ctx.fillStyle = '#FFD34E'; ctx.fillText(s, W / 2, y);
      }
    }

    reset();
    return {
      update, render, reset,
      resize(aspect) { viewW = H * aspect; },
      ready() { reset(); state = 'ready'; },      // after Play: hover until the first flap
      get state() { return state; },
      get score() { return score(); },
      get speed() { return speed; },
      get best() { return best; }, set best(v) { best = v; },
      get newBest() { return newBest; },
      get hearts() { return hearts; },
      get events() { const e = events; events = []; return e; },
      // for tests
      get obstacles() { return obstacles; }, get foods() { return foods; }, get oli() { return oli; },
      get camX() { return camX; }, get viewW() { return viewW; },
      oliCircles, hits,
    };
  }

  // ---------- Images ----------
  // Rasterise each SVG at res x its viewBox size, so sprites stay sharp when drawn big (as in whackamoli).
  function loadImages(A, res = 2) {
    const img = { oliViewBox: A.oliViewBox };
    const jobs = [];
    const load = (key, svg, r = res) => {
      const m = /viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(svg);
      if (m && !/^<svg[^>]*\swidth=/.test(svg)) svg = svg.replace('<svg ', `<svg width="${Math.round(m[1] * r)}" height="${Math.round(m[2] * r)}" `);
      jobs.push(new Promise((done) => {
        const i = new Image();
        i.onload = () => { img[key] = i; done(); };
        i.onerror = () => done();
        i.src = A.toDataUrl(svg);
      }));
    };
    for (const p of A.oliPoses) load('oli-' + p, A.oli(p), 2.5);
    for (const p of [...A.flapFrames, ...A.skateFrames]) load('oliS-' + p, A.oli(p, { strong: true }), 2.5);
    for (let h = MIN_H; h <= MAX_H; h += STEP) {
      load('pine' + h, A.pine(h)); load('mountain' + h, A.mountain(h)); load('icicle' + h, A.icicle(h));
    }
    for (const k of A.foodKinds) load('food-' + k, A.food(k), 1.5);
    load('book', A.book(), 1.5);
    load('feather', A.feather());
    load('ouch', A.ouch()); load('pop', A.scorePopup()); load('popBook', A.scorePopup(BOOK_POINTS, 'LEARN!', '#E04848'));
    const bg = A.background;
    load('sea', bg.sea(), 1); load('ground', bg.ground(), 1.5); load('town', bg.oldTown(), 1.5); load('boat', bg.boat());
    load('sun', bg.sun()); load('cloud', A.cloud());
    return Promise.all(jobs).then(() => img);
  }

  const CONST = { H, GROUND_Y, OLI_X, HEARTS, EASY_SLOTS, STAGGER_SLOTS, MIN_H, FOOD_POINTS, BOOK_POINTS, BOOK_EVERY };
  const api = { createGame, loadImages, CONST };
  if (typeof window !== 'undefined') window.FlappyOli = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  // ---------- Browser shell ----------
  function startShell() {
    const $ = (id) => document.getElementById(id);
    const A = window.FlappyAssets;
    const canvas = $('game'), ctx = canvas.getContext('2d');
    const body = document.body;
    const el = {
      score: $('score'), speed: $('speed'), slot: $('avatarSlot'), hearts: $('hearts'), hud: $('hud'),
      splash: $('splash'), oli: $('splashOli'), play: $('playBtn'), splashBest: $('splashBest'), reset: $('resetBest'),
      over: $('over'), overScore: $('overScore'), overBest: $('overBest'), overNew: $('overNew'), again: $('againBtn'),
      rotate: $('rotate'),
    };
    const KEY = 'flappyoli:best';
    const readBest = () => { try { return Math.max(0, parseInt(localStorage.getItem(KEY), 10) || 0); } catch (e) { return 0; } };
    const writeBest = (v) => { try { localStorage.setItem(KEY, String(v)); } catch (e) { /* storage blocked */ } };
    const clearBest = () => { try { localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ } };

    const game = createGame({ best: readBest() });
    let images = null;
    let phase = 'loading';           // loading | splash | playing | over
    let paused = false, last = performance.now(), overAt = 0, shownScore = -1, shownSpeed = -1, shownHearts = -1;
    let flapQueued = false;

    function setPhase(p) { phase = p; body.dataset.phase = p; }
    function showBest() {
      el.splashBest.textContent = game.best > 0 ? 'Best: ' + game.best : '';
      el.reset.hidden = game.best <= 0;
    }
    function bumpNode(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }
    function drawHearts(n) {
      let s = '';
      for (let i = 0; i < HEARTS; i++) s += A.heart(i < n);
      el.hearts.innerHTML = s;
    }

    el.slot.innerHTML = A.kidFace();
    drawHearts(HEARTS);
    // splash Oli flaps (frame swap)
    const cyc = ['up', 'mid', 'down', 'mid'];
    const frames = cyc.map((p) => A.oli(p));
    let fi = 0;
    el.oli.innerHTML = frames[0];
    setInterval(() => { if (phase === 'splash' || phase === 'loading') { fi = (fi + 1) % 4; el.oli.innerHTML = frames[fi]; } }, 140);

    // ----- sizing -----
    function resizeCanvas() {
      const vw = window.innerWidth, vh = window.innerHeight;
      const a = Math.min(2.6, Math.max(1.3, vw / vh));
      const cssW = Math.min(vw, vh * a), cssH = cssW / a;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px';
      canvas.style.left = (vw - cssW) / 2 + 'px'; canvas.style.top = (vh - cssH) / 2 + 'px';
      canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
      game.resize(a);
    }
    function checkPause() {
      const portrait = window.innerHeight > window.innerWidth;
      el.rotate.classList.toggle('show', portrait);
      paused = portrait || document.hidden;
      if (!paused) last = performance.now();
      flapQueued = false;
    }
    function onResize() { resizeCanvas(); checkPause(); }

    // ----- flow -----
    function startPlay() {
      if (phase !== 'splash') return;
      el.play.blur();
      el.splash.hidden = true;
      el.hud.classList.add('show');
      game.ready();
      flapQueued = false; shownScore = -1; shownHearts = -1;
      setPhase('playing');
    }
    function restart() {
      if (phase !== 'over' || performance.now() - overAt < 700) return;
      el.over.classList.remove('show');
      el.again.blur();
      game.ready();
      flapQueued = false; shownScore = -1; shownHearts = -1;
      setPhase('playing');
    }
    function onOver() {
      setPhase('over');
      overAt = performance.now();
      if (game.newBest) writeBest(game.best);
      el.overScore.textContent = game.score;
      el.overBest.textContent = 'Best ' + game.best;
      el.overNew.hidden = !game.newBest;
      el.over.classList.add('show');
      showBest();
    }

    // ----- input: Space / Up / W / Enter, or a tap anywhere -----
    const FLAP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW', 'Enter']);
    window.addEventListener('keydown', (e) => {
      if (!FLAP_KEYS.has(e.code)) return;
      // Let Enter/Space work normally on the focused home button and reset button.
      const t = e.target;
      if (t.closest && (t.closest('#resetBest') || t.closest('.home-btn'))) return;
      e.preventDefault();
      if (e.repeat) return;
      if (phase === 'splash') { startPlay(); return; }
      if (phase === 'over') { restart(); return; }
      if (phase === 'playing' && !paused) flapQueued = true;
    });
    document.addEventListener('pointerdown', (e) => {
      const t = e.target;
      if (t.closest && (t.closest('#resetBest') || t.closest('.home-btn'))) return;
      if (phase === 'splash') { startPlay(); return; }
      if (phase === 'over') { restart(); return; }
      if (phase !== 'playing' || paused) return;
      e.preventDefault();
      flapQueued = true;
    });
    el.play.addEventListener('click', startPlay);
    el.again.addEventListener('click', restart);
    el.reset.addEventListener('click', () => {
      if (window.confirm('Reset your best score?')) { clearBest(); game.best = 0; showBest(); }
    });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    document.addEventListener('visibilitychange', checkPause);

    // ----- loop -----
    function frame(now) {
      requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (paused) return;
      game.update(dt, { flap: flapQueued });
      flapQueued = false;
      for (const ev of game.events) {
        if (ev.type === 'food' || ev.type === 'book') bumpNode(el.score, 'pop');
        else if (ev.type === 'hit') bumpNode(el.hearts, 'shake');
        else if (ev.type === 'over') onOver();
      }
      const sc = game.score;
      if (sc !== shownScore) { shownScore = sc; el.score.textContent = sc; }
      const sp = Math.round(game.speed);
      if (sp !== shownSpeed) { shownSpeed = sp; el.speed.textContent = 'speed ' + sp; }
      if (game.hearts !== shownHearts) { shownHearts = game.hearts; drawHearts(Math.max(0, shownHearts)); }
      const scale = canvas.height / H;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.imageSmoothingQuality = 'high';
      game.render(ctx, images);
    }

    showBest();
    onResize();
    setPhase('loading');
    requestAnimationFrame(frame);
    loadImages(A).then((m) => {
      images = m;
      el.play.disabled = false;
      el.play.querySelector('b').textContent = 'Play';
      setPhase('splash');
    });
    window.FlappyOli.shell = { game, get phase() { return phase; }, gameOver() { if (phase === 'playing') onOver(); } }; // test hook
  }

  if (typeof document !== 'undefined' && typeof window !== 'undefined' && window.FlappyAssets) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startShell);
    else startShell();
  }
})();
