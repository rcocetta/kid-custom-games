/* Wizard Batt-Oli — game code (browser only; load after assets.js, spells.js, arena.js, audio.js).
 *
 * Oli duels 7 wizards in a row (robe colour = level) and wins the golden fox.  Everyone has 100 health.
 * The duel engine is the prototype from Assets.html (movement, jump, duck, turn, spell heights, zap/frizz,
 * blind, block), plus a CPU wizard that casts faster, blocks and dodges more as the levels go up.
 *
 * Saved in localStorage (never required): wizardbattoli:level (next level, 0..6), wizardbattoli:trophies,
 * wizardbattoli:mute.  "Reset progress" on the title clears them.
 *
 * Part 1: createDuel(), the duel rules with no DOM (loads in Node: module.exports = { createDuel }).
 * Part 2: the browser shell (screens, input, rendering, storage, sound), which makes one createDuel() per duel.
 * window.WizGame exposes the state for headless checks.
 */
(function () {
  'use strict';
  const SC = 0.6, SPEED = 260, JUMP_V = -1100, GRAV = 2500, TURN_TIME = 0.34, BODY = 90;
  const INTRO = 2.4, END_WAIT = 2.6, LUMI_CD = 8, BUFFER = 0.25;
  const INK = '#2E2A36';
  if (typeof module !== 'undefined' && module.exports) module.exports = { createDuel };
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const W = window, A = W.WizAssets, SPL = W.WizSpells, AR = W.WizArena;
  const $ = (id) => document.getElementById(id);
  const LEVELS = A.levels, P = A.poses;
  const WORLD_W = AR.width || 1200, WORLD_H = AR.height || 520, FY = AR.floorY, MINX = AR.minX, MAXX = AR.maxX;
  const KEY = { level: 'wizardbattoli:level', trophies: 'wizardbattoli:trophies', mute: 'wizardbattoli:mute' };
  const SP = {};
  SPL.SPELLS.forEach((s) => { SP[s.key] = s; });
  const SPELL_KEYS = ['fulminatrix', 'vortex', 'defendo', 'lumi'];
  // Keys go by their POSITION on the keyboard (event.code), so AZERTY players use the same fingers as QWERTY ones;
  // LABEL holds the letter printed on each key, learned from the keyboard layout (or the first key presses).
  const CODEMAP = { KeyA: 'fulminatrix', KeyS: 'vortex', KeyZ: 'defendo', KeyX: 'lumi',
    Digit1: 'fulminatrix', Digit2: 'vortex', Digit3: 'defendo', Digit4: 'lumi' };
  const SPELL_CODE = { fulminatrix: 'KeyA', vortex: 'KeyS', defendo: 'KeyZ', lumi: 'KeyX' };
  const LABEL = { KeyA: 'A', KeyS: 'S', KeyZ: 'Z', KeyX: 'X', KeyT: 'T', KeyP: 'P' };

  // ---------- storage (never throws) ----------
  function sget(k) { try { return W.localStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { W.localStorage.setItem(k, v); } catch (e) { /* blocked */ } }
  function sdel(k) { try { W.localStorage.removeItem(k); } catch (e) { /* blocked */ } }
  function loadInt(k, max) { const n = parseInt(sget(k), 10); return n >= 0 && n <= max ? n : 0; }

  // ---------- state ----------
  const G = {
    screen: 'title', level: loadInt(KEY.level, LEVELS.length - 1), trophies: loadInt(KEY.trophies, 1e6),
    foeLook: null, foeLevel: -1, paused: false, overlay: null, onYes: null, confirmFrom: null,
    clock: 0, shake: 0, cardT: 0, avT: [0, 0], overShown: false,
  };
  let D = null; // the duel
  const kd = {};
  const touch = { left: false, right: false, up: false, down: false };

  function sfx(name, o) { try { if (W.WizAudio) W.WizAudio.play(name, o); } catch (e) { /* ignore */ } }
  function unlockAudio() { try { if (W.WizAudio) W.WizAudio.unlock(); } catch (e) { /* ignore */ } }
  function blurActive() { try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) { /* ignore */ } }
  function focus(id) { try { $(id).focus({ preventScroll: true }); } catch (e) { /* ignore */ } }

  // ---------- duel core (from the Assets.html prototype) ----------
  // createDuel(cfg) holds the rules: fighters, spells, Defendo blocking, hits, the CPU wizard, and the poses the hit
  // checks measure. It touches no DOM: page effects go through cfg.on { sfx, avatar, card, shake, ended, later },
  // and cfg.rand stands in for Math.random. cfg: { assets, spells, arena, level, foeLook, rand, on }.
  function createDuel(cfg) {
    const A = cfg.assets, SPL = cfg.spells, AR = cfg.arena, P = A.poses, LEVELS = A.levels;
    const FY = AR.floorY, MINX = AR.minX, MAXX = AR.maxX;
    const SP = {};
    SPL.SPELLS.forEach((s) => { SP[s.key] = s; });
    const rand = cfg.rand || Math.random;
    const on = Object.assign({ sfx() {}, avatar() {}, card() {}, shake() {}, ended() {}, later() {} }, cfg.on);
    const sfx = (name, o) => on.sfx(name, o), setAvatar = (i, e, t) => on.avatar(i, e, t), setCard = (t, c, d) => on.card(t, c, d);
    let D = null;

    const ease = (t) => t * t * (3 - 2 * t);
    function track(keys, t) {
      if (t <= keys[0][0]) return keys[0][1];
      for (let i = 1; i < keys.length; i++) {
        if (t <= keys[i][0]) {
          const [t0, a] = keys[i - 1], [t1, b] = keys[i];
          return A.lerpPose(a, b, ease((t - t0) / (t1 - t0)));
        }
      }
      return keys[keys.length - 1][1];
    }
    const ACTIONS = {
      fulminatrix: { len: 1.2, keys: [[0, P.stance], [0.18, P.windup], [0.28, P.cast], [0.9, P.cast], [1.2, P.stance]] },
      vortex: { len: 1.2, keys: [[0, P.stance], [0.3, P.windup], [0.42, P.cast], [0.85, P.cast], [1.2, P.stance]] },
      defendo: { len: 0.8, keys: [[0, P.stance], [0.1, P.shield], [0.65, P.shield], [0.8, P.stance]] },
      lumi: { len: 1.2, keys: [[0, P.stance], [0.25, P.lumi], [0.85, P.lumi], [1.2, P.stance]] },
    };

    function fighter(look, x, facing, isHero) {
      return { look, x, y: 0, vy: 0, facing, hp: 100, act: null, actT: 0, walkT: 0, moving: 0, landT: 9,
        turnT: 9, turnFlipped: true, hurtT: 9, blindT: 0, zapT: 9, duck: false, duckT: 0, ko: false, won: false, done: {},
        lumiCd: 0, castN: 0, offT: 9, queued: null, inDir: 0, inDuck: false, hero: isHero };
    }
    function newDuel() {
      const L = cfg.level;
      D = {
        hero: fighter(A.looks.oli, 330, 1, true), foe: fighter(cfg.foeLook, 870, -1, false),
        fx: [], labels: [], pend: [], state: 'intro', stateT: 0, time: 0, winner: null,
        cpu: cpuFor(L),
      };
    }
    const other = (f) => (f === D.hero ? D.foe : D.hero);
    const live = (f) => !f.ko && !f.won && D.state === 'fight';
    function canAct(f) { return live(f) && !f.act && f.hurtT > 0.35 && f.zapT > 0.5 && f.blindT <= 0; }
    function jump(f) {
      if (f.y === 0 && live(f) && f.blindT <= 0 && f.zapT > 0.5 && !f.duck) { f.vy = JUMP_V; f.landT = 9; if (f.hero) sfx('jump'); }
    }
    function turn(f) { if (f.turnT >= TURN_TIME && !f.ko && !f.won) { f.turnT = 0; f.turnFlipped = false; } }
    function cast(f, k) {
      if (k === 'lumi' && f.lumiCd > 0) return false;
      if (live(f) && sustaining(f)) {
        if (k === 'fulminatrix') {
          const charged = chargeBolt(f);
          if (charged) addLabel('Tempesto', f.x, FY + f.y - 290, '#FFE53B', true);
          return charged;
        }
        if (k === 'vortex') { poofVortex(ownVortex(f)); f.act = null; } // the old one goes away, a new one starts
      }
      if (!canAct(f)) { if (f.hero && live(f)) f.queued = { k, t: BUFFER }; return false; }
      f.act = k; f.actT = 0; f.done = {}; f.castN++; f.queued = null;
      addLabel(SP[k].name, f.x, FY + f.y - 270, SP[k].color, true);
      if (k === 'lumi') f.lumiCd = LUMI_CD;
      if (k === 'defendo') sfx('shield', { volume: 0.8 });
      return true;
    }
    const target = (f) => { const o = other(f); return (o.x - f.x) * f.facing > 0 ? o : null; };
    const chest = (f) => [f.x, FY + f.y - 120];
    function span(f) {
      const sk = A.skeleton(f.look, poseOf(f, 0, true), opts(f));
      return [sk.head[1] - sk.headR, FY + f.y];
    }
    const overlaps = (f, y0, y1) => { const [t, b] = span(f); return y1 > t && y0 < b; };

    function addLabel(text, x, y, color, bubble) { D.labels.push({ text, x, y, color, t: 0, bubble: !!bubble }); }
    function hit(f, dmg, color, from, kind) {
      if (f.ko || D.state !== 'fight') return;
      const blocking = f.act === 'defendo' && f.actT < ACTIONS.defendo.len - 0.1 && (from.x - f.x) * f.facing > 0;
      const d = Math.round(blocking ? dmg * SP.defendo.takes : dmg);
      f.hp = Math.max(0, f.hp - d);
      addLabel(blocking ? 'BLOCKED! -' + d : '-' + d, f.x, FY + f.y - 250, blocking ? '#8FD8FF' : color);
      if (blocking) {
        sfx('block');
        D.fx.push({ kind: 'sparks', x: f.x + f.facing * 110, y: FY + f.y - 130, color: '#8FD8FF', t: 0 });
      } else {
        sfx('hit', { pitch: f.hero ? 0.9 : 1.1 });
        f.hurtT = kind === 'zap' ? 9 : 0; f.act = null; f.queued = null;
        if (kind === 'zap') f.zapT = 0;
        if (kind === 'lumi') f.blindT = SP.lumi.blind;
        D.fx.push({ kind: 'sparks', x: chest(f)[0], y: chest(f)[1], color, t: 0 });
        on.shake(f.hero ? 0.25 : 0.15);
        setAvatar(f.hero ? 0 : 1, 'hurt', 0.7);
      }
      if (f.hp <= 0) {
        f.ko = true; f.act = null; f.blindT = 0;
        const w = other(f); w.won = true; w.act = null;
        D.state = 'end'; D.stateT = 0; D.winner = w;
        on.ended();
        sfx('ko');
        setAvatar(f.hero ? 0 : 1, 'ko', 99); setAvatar(f.hero ? 1 : 0, 'happy', 99);
        setCard(w.hero ? 'Oli wins!' : w.look.name + ' wins!', w.hero ? 'win' : 'ko', 2.4);
        on.later(() => sfx(w.hero ? 'win' : 'lose'), 700);
      }
    }

    function update(f, dt) {
      const o = other(f);
      f.turnT += dt; f.hurtT += dt; f.landT += dt; f.zapT += dt; f.offT += dt;
      if (f.duckT > 0) f.duckT -= dt;
      if (f.lumiCd > 0) f.lumiCd = Math.max(0, f.lumiCd - dt);
      f.duck = f.y === 0 && live(f) && f.blindT <= 0 && f.zapT > 0.5 && (f.hero ? f.inDuck : f.duckT > 0);
      if (f.turnT >= TURN_TIME / 2 && !f.turnFlipped) { f.facing = -f.facing; f.turnFlipped = true; }
      if (f.blindT > 0) f.blindT = Math.max(0, f.blindT - dt);
      let dir = 0;
      if (live(f) && !f.duck && f.zapT > 0.5 && (!f.act || f.y < 0)) dir = f.inDir;
      if (f.blindT > 0) dir = Math.sin(f.blindT * 3.1) > 0 ? 0.35 : -0.35; // blind: stumbles about
      if (f.hurtT < 0.3) dir = -f.facing * 0.8;                              // knocked back a little
      f.moving = dir;
      f.x = Math.max(MINX, Math.min(MAXX, f.x + dir * SPEED * dt));
      if (dir) f.walkT += dt;
      if (f.y < 0 || f.vy < 0) {
        f.vy += GRAV * dt; f.y += f.vy * dt;
        if (f.y >= 0) { f.y = 0; f.vy = 0; f.landT = 0; }
      }
      // always face the other wizard when standing (turn round after a jump-over)
      if (f.y === 0 && f.turnT >= TURN_TIME && (o.x - f.x) * f.facing < -20 && !f.ko) turn(f);
      if (f.queued) { f.queued.t -= dt; if (f.queued.t <= 0) f.queued = null; else if (canAct(f)) cast(f, f.queued.k); }
      if (f.act) {
        f.actT += dt;
        const t = f.actT, k = f.act, tg = target(f);
        const low = f.duck, headY = FY + f.y - 154;
        if (k === 'fulminatrix' && t > SP.fulminatrix.castAt && !f.done.bolt) {
          f.done.bolt = true;
          D.fx.push({ kind: 'bolt', owner: f, t: 0, len: 0.6, y: low ? FY - 40 : headY, dir: f.facing, endX: null });
          sfx('zap');
        }
        if (k === 'vortex' && t > SP.vortex.castAt && !f.done.tw) {
          f.done.tw = true;
          const old = ownVortex(f);
          if (old) poofVortex(old); // only one Vortex each: a new one makes the old one vanish
          const floor = f.y === 0;
          D.fx.push({ kind: 'tornado', owner: f, x: f.x + f.facing * 90, dir: f.facing, t: 0, foot: floor ? FY + 4 : FY - 134, h: floor ? 104 : 124, low: floor });
          sfx('wind');
        }
        if (k === 'lumi' && t > 0.3 && !f.done.flash) {
          f.done.flash = true;
          D.fx.push({ kind: 'flash', owner: f, t: 0 });
          sfx('lumi');
          if (tg && Math.abs(tg.x - f.x) < 800) D.pend.push({ t: 0.15, fn: () => hit(tg, SP.lumi.damage, '#FFFFFF', f, 'lumi') });
        }
        if (f.act && t >= ACTIONS[k].len) f.act = null;
      }
    }
    // ---------- Vortex helpers ----------
    const CHARGE_TIME = 0.5, CHARGE_BONUS = 2;
    const ownVortex = (f) => D.fx.find((e) => e.kind === 'tornado' && e.owner === f && !e.gone) || null;
    const shieldUp = (f) => f.act === 'defendo' && f.actT < ACTIONS.defendo.len - 0.1;
    function poofVortex(e) {
      if (e.gone) return;
      e.gone = true;
      D.fx.push({ kind: 'poof', x: e.x, y: e.foot - e.h * 0.5, r: e.h * 0.6, t: 0 });
      sfx('poof');
    }
    // Fulminatrix while holding a Vortex: a bolt leaps at once from the other hand into the Vortex and charges it
    // (+2 damage for 0.5 s).  Once per Vortex, so it can't be kept charged all the way.
    function chargeBolt(f) {
      const tw = ownVortex(f);
      if (!tw || tw.chargeUsed) return false;
      tw.chargeUsed = true; tw.charged = CHARGE_TIME; f.offT = 0;
      D.fx.push({ kind: 'bolt', owner: f, offhand: true, vortex: tw, hit: true, t: 0, len: 0.5, dir: f.facing, endX: tw.x, y: tw.foot - tw.h * 0.55 });
      sfx('zap'); sfx('zap', { pitch: 1.6, volume: 0.6 });
      return true;
    }
    // the wizard keeps the wand pointed at his Vortex while it flies (unless busy with something else)
    function sustaining(f) {
      if (f.ko || f.won || f.zapT < 0.5 || f.hurtT < 0.5 || f.blindT > 0 || f.turnT < TURN_TIME) return false;
      if (f.act && !(f.act === 'vortex' && f.done.tw)) return false;
      return !!ownVortex(f);
    }

    // keep the two wizards from standing inside each other (you can still jump over)
    function separate() {
      const a = D.hero, b = D.foe;
      if (a.y < -60 || b.y < -60 || a.ko || b.ko) return;
      const gap = Math.abs(b.x - a.x);
      if (gap >= BODY) return;
      const lo = a.x <= b.x ? a : b, hi = lo === a ? b : a, push = (BODY - gap) / 2;
      lo.x = Math.max(MINX, lo.x - push); hi.x = Math.min(MAXX, hi.x + push);
      if (hi.x - lo.x < BODY) { if (lo.x <= MINX) hi.x = lo.x + BODY; else lo.x = hi.x - BODY; }
    }

    // spells in flight: movement + hits (drawing is in render)
    function stepFx(dt) {
      const cur = D.fx;
      D.fx = []; // effects started while stepping (sparks, poofs) land here and are kept below
      const keep = cur.filter((e) => {
        e.t += dt;
        const f = e.owner, tg = f ? other(f) : null;
        if (e.kind === 'bolt') {
          if (e.vortex) { if (!e.vortex.gone) e.endX = e.vortex.x; return e.t <= e.len; }
          if (!e.hit && e.t < 0.25 && (tg.x - f.x) * e.dir > 0 && overlaps(tg, e.y - 14, e.y + 14)) {
            e.hit = true; e.endX = tg.x;
            // blocked by Defendo: the bolt stops on the front of the shield (never behind the caster's wand)
            if (shieldUp(tg) && (f.x - tg.x) * tg.facing > 0) {
              e.endX = tg.x + tg.facing * 160;
              if ((e.endX - f.x) * e.dir < 70) e.endX = f.x + e.dir * 70;
            }
            hit(tg, SP.fulminatrix.damage, '#FFE53B', f, 'zap');
          }
          return e.t <= e.len;
        }
        if (e.kind === 'tornado') {
          if (e.gone) return false;
          e.x += e.dir * SP.vortex.speed * dt;
          if (e.charged > 0) e.charged = Math.max(0, e.charged - dt);
          const dmg = SP.vortex.damage + (e.charged > 0 ? CHARGE_BONUS : 0), col = e.charged > 0 ? '#FFE53B' : '#FFFFFF';
          // runs into the other wizard's Defendo: a little damage gets through, the Vortex vanishes
          if (shieldUp(tg) && (e.x - tg.x) * tg.facing > 0 && Math.abs(e.x - (tg.x + tg.facing * 115)) < 45) {
            hit(tg, dmg, col, { x: e.x }, 'vortex'); poofVortex(e); return false;
          }
          // meets the other wizard's Vortex at the same height: both vanish
          const o = cur.find((v) => v !== e && v.kind === 'tornado' && !v.gone && v.owner !== f && Math.abs(v.x - e.x) < 60 &&
            v.foot - v.h < e.foot && e.foot - e.h < v.foot);
          if (o) { poofVortex(e); poofVortex(o); return false; }
          if (Math.abs(e.x - tg.x) < 50 && overlaps(tg, e.foot - e.h, e.foot)) {
            hit(tg, dmg, col, { x: e.x - e.dir * 20 }, 'vortex'); poofVortex(e); return false;
          }
          if (e.x < MINX - 90 || e.x > MAXX + 90 || e.t > 6) { poofVortex(e); return false; } // missed: vanishes at the wall
          return true;
        }
        if (e.kind === 'flash') return e.t <= 0.9;
        if (e.kind === 'sparks') return e.t <= 0.35;
        if (e.kind === 'poof') return e.t <= 0.4;
        return false;
      });
      D.fx = keep.concat(D.fx);
      D.pend = D.pend.filter((p) => { p.t -= dt; if (p.t <= 0) { p.fn(); return false; } return true; });
      D.labels = D.labels.filter((l) => { l.t += dt; return l.t < 1.1; });
    }

    // ---------- CPU wizard ----------
    // d = 0 (level 1) .. 1 (final): casts more often, answers more of Oli's spells (block or dodge), reacts faster,
    // picks the right height more often, walks faster.
    function cpuFor(L) {
      const d = L / (LEVELS.length - 1);
      return {
        gap: 3.6 - 2.3 * d, react: 0.12 + 0.6 * d, delay: 0.26 - 0.14 * d, block: 0.35 + 0.25 * d,
        smart: 0.3 + 0.65 * d, combo: L < 2 ? 0 : 0.15 + 0.55 * d, lumi: L === 0 ? 0 : 0.1 + 0.12 * d, airVortex: 0.4 * d, low: 0.3 + 0.15 * d, walk: 0.6 + 0.4 * d,
        castT: 2.2, seen: 0, todo: [], wander: 0, wanderT: 0,
      };
    }
    function cpuThink(dt) {
      const f = D.foe, h = D.hero, c = D.cpu;
      f.inDir = 0;
      if (D.state !== 'fight' || f.ko || h.ko) return;
      c.todo = c.todo.filter((t) => { if (D.time >= t.at) { t.fn(); return false; } return true; });
      const facingMe = (h.x - f.x) * h.facing < 0;
      // Oli just started a spell: maybe block it or dodge it
      if (h.castN !== c.seen) {
        c.seen = h.castN;
        const k = h.act;
        if ((k === 'fulminatrix' || k === 'lumi') && facingMe && rand() < c.react) {
          c.todo.push({ at: D.time + c.delay * (0.7 + 0.6 * rand()), fn: () => {
            if (k === 'lumi' || rand() < c.block) { if (canAct(f)) { cast(f, 'defendo'); return; } if (k === 'lumi') return; }
            const low = h.duck;
            const right = rand() < c.smart;
            if (low === right) jump(f); else f.duckT = 0.75; // low bolt: jump over it; head-high: duck under it
          } });
        }
      }
      // Vortex rolling or flying towards me
      D.fx.forEach((e) => {
        if (e.kind !== 'tornado' || e.owner !== h || e.hit) return;
        const dist = (f.x - e.x) * e.dir;
        if (dist < 0) return;
        if (!e.plan && dist < 340) {
          e.plan = { type: 'none' };
          if (rand() < c.react) {
            const right = rand() < c.smart;
            if (canAct(f) && rand() < c.block) e.plan = { type: 'block', at: 175 };
            else e.plan = (e.low === right) ? { type: 'jump', at: 130 + rand() * 20 } : { type: 'duck', at: 170 };
          }
        }
        if (e.plan && !e.plan.done && e.plan.type !== 'none' && dist <= e.plan.at) {
          e.plan.done = true;
          if (e.plan.type === 'block') cast(f, 'defendo');
          else if (e.plan.type === 'jump') jump(f);
          else f.duckT = 0.9;
        }
      });
      // my Vortex is about to reach Oli: maybe charge it with a Fulminatrix
      const mine = ownVortex(f);
      if (mine && !mine.comboTried) {
        const gap = (h.x - mine.x) * mine.dir;
        if (gap > 40 && gap < 180) {
          mine.comboTried = true;
          if (rand() < c.combo && canAct(f) && target(f)) { f.duckT = 0; cast(f, 'fulminatrix'); }
        }
      }
      // walk: keep a good casting distance, wander a little
      const dist = Math.abs(h.x - f.x), toward = h.x > f.x ? 1 : -1;
      let dir;
      if (dist > 640) dir = toward;
      else if (dist < 260 && f.x > MINX + 20 && f.x < MAXX - 20) dir = -toward;
      else {
        c.wanderT -= dt;
        if (c.wanderT <= 0) { c.wander = [-1, 0, 0, 1][Math.floor(rand() * 4)] * toward; c.wanderT = 0.5 + rand(); }
        dir = c.wander;
      }
      f.inDir = dir * c.walk;
      // cast
      c.castT -= dt;
      if (h.blindT > 0) c.castT = Math.min(c.castT, 0.8);
      if (c.castT <= 0 && canAct(f) && f.y === 0 && target(f) && f.turnT >= TURN_TIME) {
        let k;
        if (f.lumiCd <= 0 && h.blindT <= 0 && rand() < c.lumi) k = 'lumi';
        else k = rand() < 0.6 || ownVortex(f) ? 'fulminatrix' : 'vortex';
        if (k === 'vortex' && rand() < c.airVortex) { jump(f); cast(f, k); }
        else {
          let low = rand() < c.low;
          if (h.duck && rand() < c.smart) low = true;
          if (k === 'fulminatrix' && h.y < -40) low = false;
          if (low && k !== 'lumi') f.duckT = ACTIONS[k].len;
          f.duck = f.duckT > 0;
          cast(f, k);
        }
        c.castT = c.gap * (0.6 + 0.8 * rand());
      }
    }

    // ---------- poses ----------
    const DUCK_KEYS = ['rot', 'torso', 'head', 'fHip', 'fKnee', 'fAnkle', 'bHip', 'bKnee', 'bAnkle'];
    function duckWith(a) {
      const p = Object.assign({}, a), lean = P.duck.torso - (a.torso || 0);
      DUCK_KEYS.forEach((k) => { p[k] = P.duck[k] || 0; });
      p.fShoulder = (a.fShoulder || 0) - lean;
      p.bShoulder = (a.bShoulder || 0) - lean;
      p.head = Math.max(-60, -lean + (a.head || 0) - 10);
      return p;
    }
    const ARM_KEYS = ['fShoulder', 'fElbow', 'wand', 'bShoulder', 'bElbow', 'bHand'];
    function poseOf(f, now, still) {
      let p;
      const sus = sustaining(f);
      if (D.state === 'intro' && D.stateT < 1.6) p = track([[0, P.stance], [0.4, P.bow], [1.1, P.bow], [1.6, P.stance]], D.stateT);
      else if (f.ko) p = track([[0, P.hurt], [0.4, P.ko]], Math.min(f.hurtT, f.zapT, D.stateT));
      else if (f.zapT < 0.5) {
        p = Object.assign({}, P.zap);
        if (!still) ['fShoulder', 'bShoulder', 'fElbow', 'bElbow', 'torso', 'head'].forEach((k) => { p[k] += (rand() - 0.5) * 16; });
      }
      else if (f.won) p = P.win;
      else if (f.act === 'vortex' && sus) p = f.duck ? P.duck : P.stance;
      else if (f.act && f.duck) p = duckWith(track(ACTIONS[f.act].keys, f.actT));
      else if (f.act) p = track(ACTIONS[f.act].keys, f.actT);
      else if (f.duck) p = P.duck;
      else if (f.hurtT < 0.5) p = track([[0, P.hurt], [0.3, P.hurt], [0.5, P.stance]], f.hurtT);
      else if (f.blindT > 0) p = P.blind;
      else if (f.y < 0) p = A.lerpPose(P.jump, P.fall, Math.max(0, Math.min(1, (f.vy + 300) / 900)));
      else if (f.landT < 0.16) p = A.lerpPose(P.land, P.stance, f.landT / 0.16);
      else if (f.moving) {
        const frames = f.moving * f.facing > 0 ? P.walkFwd : P.walkBack;
        const u = f.walkT / 0.14, i = Math.floor(u) % 3;
        p = A.lerpPose(frames[i], frames[(i + 1) % 3], u % 1);
      } else {
        const u = (now + (f.hero ? 0 : 0.4)) / 0.26, i = Math.floor(u) % 3;
        p = A.lerpPose(P.idle[i], P.idle[(i + 1) % 3], u % 1);
      }
      p = Object.assign({}, p);
      if (sus) { // wand held out towards the Vortex, wobbling a little with the effort
        const arms = f.duck ? duckWith(P.lumi) : P.lumi;
        ARM_KEYS.forEach((k) => { p[k] = arms[k] || 0; });
        if (f.offT < 0.5) { // the other hand shoots the lightning
          const lean = f.duck ? P.duck.torso - (P.cast.torso || 0) : 0;
          p.bShoulder = P.cast.fShoulder - 6 - lean; p.bElbow = 4; p.bHand = 1;
        }
        if (!still) { p.fShoulder += Math.sin(now * 13) * 3; p.wand = (p.wand || 0) + Math.sin(now * 17) * 4; }
      }
      p.y = (p.y || 0) + f.y;
      if (f.turnT < TURN_TIME) {
        const u = f.turnT / TURN_TIME;
        p.turn = (u < 0.5 ? u * 2 : (1 - u) * 2) * 90;
        p.open = Math.max(p.open || 0, 0.5);
      }
      return p;
    }
    const exprOf = (f) => f.ko ? 'ko' : f.zapT < 1.5 ? 'hurt' : f.won ? 'happy' : f.blindT > 0 ? 'blind' : f.hurtT < 0.5 ? 'hurt'
      : (D.state === 'intro' && D.stateT < 1.6) ? 'normal' : f.act === 'lumi' ? 'happy' : f.act ? 'fierce' : f.hero ? 'normal' : 'fierce';
    const opts = (f) => ({ x: f.x, y: FY, scale: SC, facing: f.facing, expression: exprOf(f),
      frizz: f.zapT < 1.5 ? 1 : f.zapT < 1.65 ? (1.65 - f.zapT) / 0.15 : 0 });

    // One frame of the duel. input = the hero's { dir, duck, jump }, used only while the duel is on.
    function tick(dt, input) {
      D.time += dt; D.stateT += dt;
      if (D.state === 'intro' && D.stateT >= INTRO) {
        D.state = 'fight'; D.stateT = 0; setCard('Duel!', 'fight', 0.9); sfx('bell', { pitch: 1.5 });
      }
      const h = D.hero;
      if (D.state === 'fight') { h.inDir = input.dir; h.inDuck = input.duck; if (input.jump) jump(h); }
      else { h.inDir = 0; h.inDuck = false; }
      cpuThink(dt);
      update(D.hero, dt); update(D.foe, dt);
      separate();
      stepFx(dt);
    }

    newDuel();
    return { D, tick, cast, jump, turn, hit, live, canAct, sustaining, poseOf, opts, ACTIONS, SP, cpu: D.cpu };
  }

  // ---------- this page's duel ----------
  let E = null; // the createDuel() of the current duel; D is its state
  function newDuel() {
    E = createDuel({ assets: A, spells: SPL, arena: AR, level: G.level, foeLook: G.foeLook, on: {
      sfx, avatar: setAvatar, card: setCard, shake: (v) => { G.shake = v; },
      ended: () => document.body.classList.add('ended'), later: (fn, ms) => setTimeout(fn, ms),
    } });
    D = E.D;
  }
  const cast = (f, k) => E.cast(f, k), jump = (f) => E.jump(f), turn = (f) => E.turn(f), live = (f) => E.live(f);
  const sustaining = (f) => E.sustaining(f), poseOf = (f, now, still) => E.poseOf(f, now, still), opts = (f) => E.opts(f);

  // ---------- input ----------
  function heroInput() {
    const left = kd.ArrowLeft || touch.left, right = kd.ArrowRight || touch.right;
    return { dir: (right ? 1 : 0) - (left ? 1 : 0), duck: !!(kd.ArrowDown || touch.down), jump: !!(kd.ArrowUp || kd.Space || touch.up) };
  }
  function pressSpell(k) {
    if (G.screen !== 'fight' || G.paused || !D) return;
    cast(D.hero, k);
  }
  function onKeyDown(e) {
    learnKey(e.code, e.key);
    if (e.code === 'Escape' || e.key === 'Escape') { e.preventDefault(); onEscape(); return; }
    if (G.screen !== 'fight') return;
    if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
    const arrows = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'];
    if (arrows.includes(e.code) || CODEMAP[e.code] || e.code === 'KeyT') e.preventDefault(); else return;
    if (G.paused) return;
    if (arrows.includes(e.code)) { kd[e.code] = true; return; }
    if (e.repeat) return;
    if (e.code === 'KeyT' && D && live(D.hero)) turn(D.hero);
    if (CODEMAP[e.code]) pressSpell(CODEMAP[e.code]);
  }
  function onKeyUp(e) { kd[e.code] = false; }
  function clearKeys() { Object.keys(kd).forEach((k) => { kd[k] = false; }); touch.left = touch.right = touch.up = touch.down = false; }

  // ---------- screens ----------
  const SCREENS = ['title', 'ladder', 'over', 'trophy', 'pause', 'confirm'];
  function showOnly(name) { SCREENS.forEach((n) => { $(n).hidden = n !== name; }); }
  function hide(name) { $(name).hidden = true; }
  function setScreen(s) { G.screen = s; document.body.setAttribute('data-screen', s); }
  function lvl() { return LEVELS[G.level]; }
  function ensureFoe() { if (G.foeLevel !== G.level || !G.foeLook) { G.foeLook = A.randomOpponent(lvl().key); G.foeLevel = G.level; } }

  function goTitle() {
    D = null; G.paused = false; G.overlay = null;
    setScreen('title'); showOnly('title');
    $('hud').hidden = true; setCard('', '', 0);
    const cont = G.level > 0;
    $('btnPlay').textContent = cont ? 'Continue: ' + lvl().title : 'Play';
    $('btnRestart').hidden = !cont;
    $('titleInfo').textContent = G.trophies > 0 ? 'Golden foxes won: ' + G.trophies : 'Beat 7 wizards to win the golden fox!';
    focus('btnPlay');
  }
  function goLadder() {
    ensureFoe();
    setScreen('ladder'); showOnly('ladder'); $('hud').hidden = true;
    $('hats').innerHTML = LEVELS.map((l, i) =>
      '<div class="hat' + (i === G.level ? ' cur' : '') + (i < G.level ? ' done' : '') + '">' + A.levelBadge(l.key) + '<div>' + (i + 1) + '</div></div>').join('');
    $('vsTitle').textContent = lvl().title + ': ' + lvl().name + ' robe';
    $('ladMe').innerHTML = A.portrait(A.looks.oli, 'happy');
    $('ladOpp').innerHTML = A.portrait(G.foeLook, 'fierce');
    $('ladOppName').textContent = G.foeLook.name;
    focus('btnDuel');
  }
  function startDuel() {
    ensureFoe(); newDuel(); clearKeys();
    document.body.classList.remove('ended');
    G.paused = false; G.overlay = null; G.overShown = false;
    setScreen('fight'); showOnly(null); $('hud').hidden = false;
    $('lvl').textContent = lvl().title;
    $('nameR').textContent = G.foeLook.name;
    $('hatR').innerHTML = A.levelBadge(lvl().key);
    setAvatar(0, 'normal', 0); setAvatar(1, 'fierce', 0);
    $('barR').style.background = A.robes[G.foeLook.robe] ? A.robes[G.foeLook.robe].main : '';
    setCard(lvl().title + '<small>vs ' + G.foeLook.name + '</small>', '', 1.4);
    sfx('bell');
    blurActive();
  }
  function showOver() {
    G.overShown = true;
    const won = D.winner && D.winner.hero;
    if (won && G.level === LEVELS.length - 1) { goTrophy(); return; }
    $('over').hidden = false;
    if (won) {
      $('overTitle').textContent = 'You beat ' + G.foeLook.name + '!';
      $('overSub').textContent = 'Next: ' + LEVELS[G.level + 1].title + ', ' + LEVELS[G.level + 1].name + ' robe';
      $('overMain').textContent = 'Next level';
      G.level++; sset(KEY.level, String(G.level));
      $('overMain').onclick = () => { hide('over'); goLadder(); };
    } else {
      $('overTitle').textContent = G.foeLook.name + ' wins this time';
      $('overSub').textContent = 'Use Defendo to block, duck or jump to dodge!';
      $('overMain').textContent = 'Try again';
      $('overMain').onclick = () => { hide('over'); startDuel(); };
    }
    focus('overMain');
  }
  function goTrophy() {
    G.trophies++; sset(KEY.trophies, String(G.trophies));
    G.level = 0; sdel(KEY.level); G.foeLook = null;
    D = null; setScreen('trophy'); showOnly('trophy'); $('hud').hidden = true; setCard('', '', 0);
    $('trophyArt').innerHTML = AR.trophy();
    $('trophyFace').innerHTML = A.portrait(A.looks.oli, 'happy');
    $('trophyCount').textContent = G.trophies === 1 ? 'You won the golden fox!' : 'Golden foxes won: ' + G.trophies;
    const cols = ['#FFD34E', '#4FA0FF', '#FF5C5C', '#2DC653', '#FF9AA2', '#FFFFFF'];
    let s = '';
    for (let i = 0; i < 40; i++) {
      s += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[i % cols.length] +
        ';animation-duration:' + (2.5 + Math.random() * 3).toFixed(2) + 's;animation-delay:-' + (Math.random() * 5).toFixed(2) + 's"></i>';
    }
    $('confetti').innerHTML = s;
    sfx('trophy');
    focus('trophyBtn');
  }

  // ---------- pause / confirm ----------
  function onEscape() {
    if (G.overlay === 'confirm') { confirmNo(); return; }
    if (G.screen === 'fight') { togglePause(); return; }
    if (G.screen === 'ladder') goTitle();
  }
  function pauseGame() {
    if (G.screen !== 'fight' || G.paused || !D || D.state === 'end') return;
    G.paused = true; G.overlay = 'pause'; clearKeys();
    $('pause').hidden = false; focus('btnResume');
  }
  function resumeGame() { G.paused = false; G.overlay = null; hide('pause'); hide('confirm'); blurActive(); }
  function togglePause() { if (G.paused) resumeGame(); else pauseGame(); }
  function openConfirm(title, onYes, from) {
    G.onYes = onYes; G.confirmFrom = from || null; G.overlay = 'confirm';
    $('confirmTitle').textContent = title;
    if (from) hide(from);
    $('confirm').hidden = false; focus('confirmNo');
  }
  function confirmNo() {
    hide('confirm');
    if (G.confirmFrom) { $(G.confirmFrom).hidden = false; G.overlay = G.confirmFrom; } else G.overlay = null;
  }
  function confirmYes() { hide('confirm'); G.overlay = null; const f = G.onYes; G.onYes = null; if (f) f(); }

  function checkOrientation() {
    const portrait = W.innerHeight > W.innerWidth && W.matchMedia && W.matchMedia('(pointer: coarse)').matches;
    $('rotate').classList.toggle('show', !!portrait);
    if (portrait) pauseGame();
  }

  // ---------- mute ----------
  const ICON = {
    soundOn: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="#2E2A36"/><path d="M16 8q3 4 0 8M19 5q6 7 0 14" fill="none" stroke="#2E2A36" stroke-width="2" stroke-linecap="round"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z" fill="#2E2A36"/><path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="#2E2A36" stroke-width="2.4" stroke-linecap="round"/></svg>',
  };
  function isMuted() { try { return W.WizAudio ? !!W.WizAudio.isMuted() : sget(KEY.mute) === '1'; } catch (e) { return false; } }
  function updateMute() { $('btnMute').innerHTML = (isMuted() ? ICON.soundOff : ICON.soundOn) + (isMuted() ? 'Sound off' : 'Sound on'); }
  function toggleMute() {
    const m = !isMuted();
    try { if (W.WizAudio) W.WizAudio.setMuted(m); } catch (e) { /* ignore */ }
    sset(KEY.mute, m ? '1' : '0');
    updateMute();
  }

  const kb = (code) => '<kbd>' + LABEL[code] + '</kbd>';
  const legend = () =>
    '<span class="kbonly"><kbd>←</kbd><kbd>→</kbd> walk</span><span class="kbonly"><kbd>↑</kbd> jump</span><span class="kbonly"><kbd>↓</kbd> duck</span>' +
    '<span class="kbonly">' + kb('KeyA') + ' Fulminatrix</span><span class="kbonly">' + kb('KeyS') + ' Vortex</span>' +
    '<span class="kbonly">' + kb('KeyZ') + ' Defendo</span><span class="kbonly">' + kb('KeyX') + ' Lumi</span>' +
    '<span class="kbonly">' + kb('KeyT') + ' turn round</span><span class="kbonly">' + kb('KeyP') + ' pause</span>' +
    '<span class="touchonly">Joystick: walk, jump, duck. 4 spell buttons.</span>';
  function refreshLabels() {
    $('titleLegend').innerHTML = legend(); $('pauseLegend').innerHTML = legend();
    tbtns.forEach((b) => { const k = b.el.querySelector('kbd'); if (k) k.textContent = LABEL[SPELL_CODE[b.k]]; });
  }
  // the letter a key types tells us the layout (e.g. AZERTY: the key in the "A" place types Q)
  function learnKey(code, key) {
    if (!LABEL[code] || !key || key.length !== 1 || !/[a-z]/i.test(key)) return;
    const k = key.toUpperCase();
    if (LABEL[code] !== k) { LABEL[code] = k; refreshLabels(); }
  }
  function readLayout() {
    try {
      if (!navigator.keyboard || !navigator.keyboard.getLayoutMap) return;
      navigator.keyboard.getLayoutMap().then((m) => {
        Object.keys(LABEL).forEach((c) => { const v = m.get(c); if (v && v.length === 1 && /[a-z]/i.test(v)) LABEL[c] = v.toUpperCase(); });
        refreshLabels();
      }).catch(() => {});
    } catch (e) { /* not available */ }
  }

  // ---------- HUD ----------
  function setAvatar(i, expr, secs) {
    const look = i === 0 ? A.looks.oli : G.foeLook;
    if (!look) return;
    $(i === 0 ? 'avL' : 'avR').innerHTML = A.portrait(look, expr);
    G.avT[i] = secs;
  }
  function setCard(html, cls, secs) {
    const c = $('card');
    if (!secs) { c.className = ''; c.innerHTML = ''; G.cardT = 0; return; }
    c.innerHTML = html; c.className = ''; void c.offsetWidth; c.className = 'show ' + (cls || ''); G.cardT = secs;
  }
  const barColor = (hp) => hp > 50 ? '#2DC653' : hp > 25 ? '#FFC93C' : '#FF5C5C';
  function hudUpdate() {
    const L = $('barL'), R = $('barR');
    const wl = D.hero.hp.toFixed(1) + '%', wr = D.foe.hp.toFixed(1) + '%';
    if (L.style.width !== wl) { L.style.width = wl; L.style.background = barColor(D.hero.hp); }
    if (R.style.width !== wr) R.style.width = wr;
    tbtns.forEach((b) => {
      const cd = b.k === 'lumi' ? D.hero.lumiCd / LUMI_CD : 0;
      const v = cd > 0 ? (cd * 100).toFixed(0) + '%' : '0%';
      if (b.cd !== v) { b.cd = v; b.el.style.setProperty('--cd', v); }
    });
  }

  // ---------- main step ----------
  function step(dt) {
    G.clock += dt;
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt);
    if (G.cardT > 0) { G.cardT -= dt; if (G.cardT <= 0) setCard('', '', 0); }
    if (G.screen !== 'fight' || !D || G.paused) return;
    for (let i = 0; i < 2; i++) {
      if (G.avT[i] > 0 && G.avT[i] < 50) { G.avT[i] -= dt; if (G.avT[i] <= 0) setAvatar(i, i === 0 ? 'normal' : 'fierce', 0); }
    }
    E.tick(dt, heroInput());
    hudUpdate();
    if (D.state === 'end' && D.stateT >= END_WAIT && !G.overShown) showOver();
  }

  // ---------- rendering ----------
  const canvas = $('game'), ctx = canvas.getContext('2d');
  let dpr = 1, sc = 1, offX = 0, offY = 0, cw = 0, ch = 0, bg = null, bgImgs = null;
  function loadBg() {
    const keys = ['hall', 'stands', 'floor'], imgs = {};
    let left = keys.length;
    keys.forEach((k) => {
      const im = new Image();
      const done = () => { if (--left === 0) { bgImgs = imgs; buildBg(); } };
      im.onload = () => { imgs[k] = im; done(); };
      im.onerror = done;
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(AR.layers[k].replace('<svg ', '<svg width="' + WORLD_W + '" height="' + WORLD_H + '" '));
    });
  }
  function buildBg() {
    if (!bgImgs) return;
    bg = document.createElement('canvas');
    bg.width = Math.max(1, Math.round(WORLD_W * sc * dpr)); bg.height = Math.max(1, Math.round(WORLD_H * sc * dpr));
    const g = bg.getContext('2d');
    ['hall', 'stands', 'floor'].forEach((k) => { if (bgImgs[k]) g.drawImage(bgImgs[k], 0, 0, bg.width, bg.height); });
  }
  function resize() {
    const w = W.innerWidth, h = W.innerHeight;
    dpr = Math.min(2, W.devicePixelRatio || 1);
    cw = Math.max(1, Math.round(w * dpr)); ch = Math.max(1, Math.round(h * dpr));
    canvas.width = cw; canvas.height = ch; canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    sc = Math.min(w / WORLD_W, h / WORLD_H);
    offX = Math.round((w - WORLD_W * sc) / 2 * dpr); offY = Math.round((h - WORLD_H * sc) / 2 * dpr);
    buildBg();
    checkOrientation();
  }
  function text(str, x, y, color, size) {
    ctx.font = '700 ' + (size || 44) + 'px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.lineWidth = (size || 44) / 5; ctx.strokeStyle = INK; ctx.strokeText(str, x, y);
    ctx.fillStyle = color; ctx.fillText(str, x, y);
  }
  // a wavy stream of wind from the wand to the Vortex it is holding
  function wisp(a, b, now) {
    const n = 14, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, w = Math.sin(Math.PI * u) * 9 * Math.sin(u * 9 - now * 12);
      pts.push((a[0] + dx * u + nx * w).toFixed(1) + ' ' + (a[1] + dy * u + ny * w).toFixed(1));
    }
    const d = 'M' + pts.join(' L');
    return [{ d, stroke: '#9AA1AE', width: 6, opacity: 0.35 }, { d, stroke: '#FFFFFF', width: 2.5, opacity: 0.7 }];
  }
  function render() {
    const k = sc * dpr, now = G.clock;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = AR.palette.stoneDark || '#4A3F70'; ctx.fillRect(0, 0, cw, ch);
    let sx = 0, sy = 0;
    if (G.shake > 0 && !G.paused) { const a = 10 * dpr * G.shake / 0.25; sx = (Math.random() - 0.5) * a; sy = (Math.random() - 0.5) * a; }
    if (bg) {
      ctx.drawImage(bg, offX + sx, offY + sy);
      ctx.fillStyle = AR.palette.floorDark || '#8D919A';
      ctx.fillRect(0, offY + sy + bg.height - 1, cw, ch);
    }
    if (!D) return;
    // Zoom out on the wizards (not the arena) when the HUD would cover their hats (short phone screens).
    let z = 1;
    const hudEl = $('hud');
    if (!hudEl.hidden) {
      const hb = (hudEl.getBoundingClientRect().bottom + Math.max(6, W.innerHeight * 0.03)) * dpr;
      const top = FY - 290; // hat tip of a standing wizard + a jump
      if (offY + top * k < hb) z = Math.max(0.6, (offY + FY * k - hb) / ((FY - top) * k));
    }
    const kz = k * z;
    ctx.setTransform(kz, 0, 0, kz, offX + sx + (1 - z) * (WORLD_W / 2) * k, offY + sy + (1 - z) * FY * k);
    const H = D.hero, F = D.foe;
    const po = poseOf(H, now), pf = poseOf(F, now);
    [H, F].forEach((f) => {
      ctx.fillStyle = 'rgba(46,42,54,0.22)';
      ctx.beginPath(); ctx.ellipse(f.x, FY + 4, Math.max(20, 70 * (1 + f.y / 600)), 12, 0, 0, 7); ctx.fill();
    });
    const paint = (f, p) => {
      const xr = f.zapT < 0.5 && Math.floor(f.zapT * 14) % 2 === 0; // electrified flicker: skeleton / normal
      A.drawToCanvas(ctx, xr ? A.xray(f.look, p, opts(f)) : A.drawFighter(f.look, p, opts(f)));
    };
    paint(F, pf); paint(H, po);
    const out = [];
    [H, F].forEach((f) => {
      const pose = f === H ? po : pf;
      if (f.act === 'defendo') out.push(...SPL.shield(f.x + f.facing * 115, FY + f.y - 130, 125, now));
      if (f.zapT < 1.5 && !f.ko) {
        const sk = A.skeleton(f.look, pose, opts(f));
        for (let i = 0; i < 3; i++) {
          const a = now * 9 + i * 2.1, r = sk.headR * (1.4 + 0.3 * Math.sin(now * 20 + i));
          out.push(SPL.twinkle(sk.head[0] + Math.cos(a) * r, sk.head[1] - sk.headR * 0.4 + Math.sin(a) * r * 0.6, 7 + 3 * Math.sin(now * 30 + i), i % 2 ? '#FFE53B' : '#8FB0FF'));
        }
      }
      if (f.blindT > 0) { const sk = A.skeleton(f.look, pose, opts(f)); out.push(...SPL.blinded(sk.head, sk.headR, now)); }
    });
    D.fx.forEach((e) => {
      const f = e.owner, pose = f === H ? po : pf;
      if (e.kind === 'bolt') {
        const sk = A.skeleton(f.look, pose, opts(f)), tip = e.offhand ? sk.bFist : sk.wandTip;
        const endY = e.vortex ? e.vortex.foot - e.vortex.h * 0.55 : e.y;
        out.push(...SPL.lightning(tip, [e.endX != null ? e.endX : f.x + e.dir * 1400, endY], Math.floor(now * 16), now));
      } else if (e.kind === 'tornado') {
        if (e.gone) return;
        if (sustaining(f)) out.push(...wisp(A.skeleton(f.look, pose, opts(f)).wandTip, [e.x, e.foot - e.h * 0.65], now));
        out.push(...SPL.tornado(e.x, e.foot, e.h, now, !e.low));
        if (e.charged > 0) out.push(...SPL.charged(e.x, e.foot, e.h, now));
      } else if (e.kind === 'poof') out.push(...SPL.poof(e.x, e.y, e.r, e.t / 0.4));
      else if (e.kind === 'flash') {
        const tip = A.skeleton(f.look, pose, opts(f)).wandTip;
        out.push(...SPL.flash(tip[0], tip[1], 150, e.t / 0.9));
      } else if (e.kind === 'sparks') out.push(...SPL.sparks(e.x, e.y, e.color, e.t / 0.35));
    });
    A.drawToCanvas(ctx, out);
    D.labels.forEach((l) => {
      const x = Math.max(170, Math.min(WORLD_W - 170, l.x)), y = l.y - l.t * 50;
      if (!l.bubble) { text(l.text, x, y, l.color, 40); return; }
      ctx.save(); ctx.translate(x, y - 10); ctx.rotate(-0.09);
      ctx.font = '700 31px Fredoka, system-ui, sans-serif';
      const w = ctx.measureText(l.text).width + 34, h = 48, left = -w / 2, right = w / 2, top = -h / 2, bottom = h / 2;
      ctx.beginPath();
      const pts = [[left,top],[left+w*.22,top-5],[left+w*.42,top],[left+w*.64,top-4],[right,top],[right-3,top+14],[right+5,top+25],[right-3,top+31],[right,bottom],[left+w*.62,bottom+4],[left+w*.38,bottom],[left,bottom],[left+3,top+25]];
      pts.forEach((p,i)=> i ? ctx.lineTo(p[0],p[1]) : ctx.moveTo(p[0],p[1])); ctx.closePath();
      ctx.fillStyle = '#FFFDF5'; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.fill(); ctx.stroke();
      ctx.font = '700 31px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = l.color; ctx.fillText(l.text, 0, 0); ctx.restore();
    });
  }

  let last = 0;
  function frame(ts) {
    W.requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
    last = ts;
    step(dt); render();
  }

  // ---------- touch controls + spell buttons ----------
  const tbtns = [];
  function buildControls() {
    const box = $('btns');
    SPELL_KEYS.forEach((k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tbtn'; b.setAttribute('aria-label', SP[k].name);
      b.innerHTML = SPL.icon(k) + '<i></i><b class="kbonly"><kbd>' + LABEL[SPELL_CODE[k]] + '</kbd></b>';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); b.classList.add('down'); pressSpell(k); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => { b.addEventListener(n, () => { b.classList.remove('down'); }); });
      box.appendChild(b);
      tbtns.push({ k, el: b, cd: '' });
    });
    const joy = $('joy'), knob = $('knob');
    let pid = null;
    function upd(e) {
      const r = joy.getBoundingClientRect(), hw = r.width / 2;
      let dx = (e.clientX - (r.left + hw)) / hw, dy = (e.clientY - (r.top + r.height / 2)) / hw;
      const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
      touch.left = dx < -0.3; touch.right = dx > 0.3; touch.up = dy < -0.45; touch.down = dy > 0.45;
      knob.style.transform = 'translate(' + (dx * 45).toFixed(0) + '%,' + (dy * 45).toFixed(0) + '%)';
    }
    function rel() { pid = null; touch.left = touch.right = touch.up = touch.down = false; knob.style.transform = ''; }
    joy.addEventListener('pointerdown', (e) => {
      e.preventDefault(); unlockAudio(); if (pid !== null) return; pid = e.pointerId;
      try { joy.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      upd(e);
    });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === pid) { e.preventDefault(); upd(e); } });
    ['pointerup', 'pointercancel'].forEach((n) => { joy.addEventListener(n, (e) => { if (e.pointerId === pid) rel(); }); });
  }

  // ---------- boot ----------
  function boot() {
    try { if (W.WizAudio && sget(KEY.mute) === '1') W.WizAudio.setMuted(true); } catch (e) { /* ignore */ }
    $('titleOli').innerHTML = A.portrait(A.looks.oli, 'happy');
    $('titleFox').innerHTML = AR.trophy();
    $('titleLegend').innerHTML = legend(); $('pauseLegend').innerHTML = legend();
    updateMute();
    $('btnPlay').onclick = goLadder;
    $('btnRestart').onclick = () => { G.level = 0; sdel(KEY.level); goLadder(); };
    $('btnMute').onclick = toggleMute;
    $('btnReset').onclick = () => openConfirm('Reset progress?', () => {
      sdel(KEY.level); sdel(KEY.trophies); G.level = 0; G.trophies = 0; G.foeLook = null; goTitle();
    });
    $('btnDuel').onclick = startDuel;
    $('ladBack').onclick = goTitle;
    $('overQuit').onclick = () => { hide('over'); goTitle(); };
    $('trophyBtn').onclick = goTitle;
    $('pauseBtn').onclick = () => { blurActive(); togglePause(); };
    $('btnResume').onclick = resumeGame;
    $('btnQuit').onclick = () => openConfirm('Leave the duel?', () => { resumeGame(); goTitle(); }, 'pause');
    $('confirmYes').onclick = confirmYes; $('confirmNo').onclick = confirmNo;
    document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('button') && !e.target.closest('.tbtn')) sfx('blip'); });
    document.addEventListener('pointerdown', unlockAudio);
    document.addEventListener('keydown', (e) => { unlockAudio(); onKeyDown(e); });
    document.addEventListener('keyup', onKeyUp);
    W.addEventListener('blur', clearKeys);
    W.addEventListener('resize', resize); W.addEventListener('orientationchange', resize);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });
    document.addEventListener('contextmenu', (e) => { e.preventDefault(); });
    buildControls(); readLayout();
    loadBg(); resize(); goTitle();
    W.requestAnimationFrame(frame);
  }

  W.WizGame = { G, get D() { return D; }, step, cast, jump, startDuel, goLadder, goTitle, KEY, createDuel,
    get phase() { return $('over').hidden ? G.screen : 'over'; }, // test hook
    gameOver() { // test hook: the foe knocks Oli out (the over card follows END_WAIT later, as in a real duel)
      if (G.screen !== 'fight' || !D || D.state === 'end') return;
      D.state = 'fight'; E.hit(D.hero, D.hero.hp, '#fff', D.foe, 'zap');
    } };
  boot();
})();
