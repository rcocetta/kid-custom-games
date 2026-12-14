#!/usr/bin/env node
// Browser smoke tests, local only. Run through ./test.sh --browser (it builds docs/ first).
// Serves docs/ on 127.0.0.1, opens every game that has <game>/test/smoke.cjs in Chromium
// (phone landscape + desktop), checks the splash, start, game-over card and the way home.
// Screenshots + a contact sheet go to tests/browser/out/ (git-ignored).
// Usage: node smoke.mjs [game ...]   (no names = every game)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const here = import.meta.dirname;
const root = path.resolve(here, '../..');
const docs = path.join(root, 'docs');
const out = path.join(here, 'out');

const VIEWPORTS = [
  { name: '844x390', width: 844, height: 390, touch: true },
  { name: '667x320', width: 667, height: 320, touch: true },
  { name: '1280x800', width: 1280, height: 800, touch: false },
];
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.ico': 'image/x-icon',
};

// ---------- games (same rule as build.sh / tests/lint.mjs) ----------
const games = fs.readdirSync(root, { withFileTypes: true })
  .filter((e) => e.isDirectory() && !e.name.startsWith('.') && !['docs', 'tests'].includes(e.name)
    && fs.existsSync(path.join(root, e.name, 'index.html')))
  .map((e) => e.name).sort();

if (!fs.existsSync(path.join(docs, 'index.html'))) {
  console.error('docs/ is missing: run ./build.sh first (./test.sh --browser does it).');
  process.exit(1);
}

// ---------- Chromium ----------
function findChromium() {
  const candidates = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const cache = path.join(os.homedir(), '.cache', 'ms-playwright');
  if (fs.existsSync(cache)) {
    const shells = fs.readdirSync(cache).filter((d) => /^chromium_headless_shell-\d+$/.test(d))
      .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
    for (const d of shells) candidates.push(path.join(cache, d, 'chrome-headless-shell-linux64', 'chrome-headless-shell'));
  }
  return candidates.find((p) => p && fs.existsSync(p));
}
const executablePath = findChromium();
if (!executablePath) {
  console.error('No Chromium found. Set CHROMIUM_PATH to a Chromium or Chrome binary, e.g.\n  CHROMIUM_PATH=/path/to/chrome ./test.sh --browser');
  process.exit(2);
}

// ---------- static server for docs/ ----------
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(docs, rel);
  if (!file.startsWith(docs + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`;

// ---------- known failures ----------
const knownFile = path.join(here, 'known.json');
const known = fs.existsSync(knownFile) ? JSON.parse(fs.readFileSync(knownFile, 'utf8')) : [];
const usedKnown = new Set();
const isKnown = (game, viewport, check) => {
  const i = known.findIndex((k) => k.game === game && k.check === check && (!k.viewport || k.viewport === viewport));
  if (i >= 0) usedKnown.add(i);
  return i >= 0;
};

// ---------- helpers ----------
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const shots = [];
const browser = await chromium.launch({ executablePath });

async function newPage(vp, { blockStorage = false } = {}) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height }, isMobile: vp.touch, hasTouch: vp.touch,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  const problems = [];
  await context.route('**', (route) => {
    const url = route.request().url();
    if (url.startsWith(base)) return route.continue();
    problems.push({ check: 'network', msg: `request outside the local server: ${url.slice(0, 120)}` });
    return route.abort();
  });
  if (blockStorage) {
    await context.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new Error('localStorage blocked (smoke test)'); } });
    });
  }
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => problems.push({ check: 'error', msg: `page error: ${e.message.split('\n')[0]}` }));
  page.on('console', (m) => { if (m.type() === 'error') problems.push({ check: 'error', msg: `console.error: ${m.text().split('\n')[0]}` }); });
  return { context, page, problems };
}

// "Seen" = a person could see it: has a size, and no ancestor is display:none, visibility:hidden
// or (nearly) transparent. Playwright's own isVisible() counts opacity:0 as visible.
const SEEN = `(el) => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return false;
  let alpha = 1;
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    alpha *= Number(cs.opacity);
  }
  return alpha > 0.05;
}`;
const seenCount = (page, selector) => page.evaluate(`[...document.querySelectorAll(${JSON.stringify(selector)})].filter(${SEEN}).length`);
const waitSeen = (page, selector, seen = true) =>
  page.waitForFunction(`(${SEEN})(document.querySelector(${JSON.stringify(selector)})) === ${seen}`);
const box = async (page, selector) => {
  if (!(await page.evaluate(`(${SEEN})(document.querySelector(${JSON.stringify(selector)}))`))) return null;
  return page.locator(selector).first().boundingBox();
};
function layout(vp, boxes) {
  const errs = [];
  for (const [name, b] of Object.entries(boxes)) {
    if (!b) { errs.push(`${name} not visible`); continue; }
    if (b.x < -1 || b.y < -1 || b.x + b.width > vp.width + 1 || b.y + b.height > vp.height + 1) errs.push(`${name} outside the viewport`);
  }
  const named = Object.entries(boxes).filter(([, b]) => b);
  for (let i = 0; i < named.length; i++) for (let j = i + 1; j < named.length; j++) {
    const [an, a] = named[i], [bn, b] = named[j];
    if (a.x + 1 < b.x + b.width && b.x + 1 < a.x + a.width && a.y + 1 < b.y + b.height && b.y + 1 < a.y + a.height) errs.push(`${an} overlaps ${bn}`);
  }
  return errs;
}
async function shot(page, game, vp, what) {
  const file = `${game}-${vp.name}-${what}.png`;
  await page.screenshot({ path: path.join(out, file) });
  shots.push({ file, label: `${game} ${vp.name} ${what}` });
}
const phaseOf = (cfg) => `(() => { try { return (${cfg.phase})(); } catch (e) { return 'no-hook'; } })()`;

// Steps 1-4 (and 5-6 when full): returns a list of { check, msg }.
async function playThrough(game, cfg, vp, page, { full = true } = {}) {
  const fails = [];
  const fail = (check, msg) => { fails.push({ check, msg }); };
  const { splash, over, start, again } = cfg.screens;

  // 1. splash
  await page.goto(`${base}${game}/index.html`);
  try {
    await page.waitForFunction(`!['loading', 'no-hook', undefined].includes(${phaseOf(cfg)})`);
    await waitSeen(page, splash);
  } catch { fail('splash', `splash ${splash} not shown (phase ${await page.evaluate(phaseOf(cfg))})`); return fails; }
  await page.waitForTimeout(300);
  if (full) await shot(page, game, vp, 'splash');

  // 2. splash layout
  for (const e of layout(vp, {
    title: await box(page, `${splash} h1`), home: await box(page, `${splash} .home-btn`), start: await box(page, start),
  })) fail('splash-layout', e);

  // 3. start
  if (cfg.begin) await cfg.begin(page);
  else if (vp.touch) await page.tap(start, { force: true });
  else await page.keyboard.press(cfg.startKey);
  try { await waitSeen(page, splash, false); } catch { fail('start', 'splash still visible after starting'); return fails; }
  await page.waitForTimeout(200);
  if (await seenCount(page, '.home-btn')) fail('play-home', 'a .home-btn is visible during play');
  if (await seenCount(page, over)) fail('play-over', `game-over card ${over} is visible during play`);

  // 4. play ~2 s, then the game-over card
  await page.waitForTimeout(2000);
  await page.evaluate(`(${cfg.gameOver})()`);
  try { await waitSeen(page, over); } catch { fail('over', `game-over card ${over} not shown`); return fails; }
  await page.waitForTimeout(700);
  if (full) await shot(page, game, vp, 'over');
  const overHome = `${over} .home-btn`;
  const hasHome = (await page.locator(overHome).count()) > 0;
  if (!hasHome) fail('over-home', 'game-over card has no .home-btn');
  for (const e of layout(vp, { again: await box(page, again), ...(hasHome ? { home: await box(page, overHome) } : {}) })) fail('over-layout', e);
  if (!full || !hasHome) return fails;

  // 5. the house button goes home, without restarting the game first
  // The click comes after pointerdown/up, where a "tap anywhere to play again" handler would restart the game.
  // Its phase at that moment goes to sessionStorage, which survives the navigation to the home page.
  await page.evaluate(`addEventListener('click', () => { try { sessionStorage.setItem('smoke-exit-phase', ${phaseOf(cfg)}); } catch (e) {} })`);
  try {
    await Promise.all([page.waitForURL(`${base}index.html`), page.click(overHome, { force: true })]);
    const exitPhase = await page.evaluate(() => sessionStorage.getItem('smoke-exit-phase'));
    if (exitPhase !== 'over') fail('go-home', `the game restarted before going home (phase ${exitPhase})`);
  } catch { fail('go-home', `house button did not reach the home page (at ${page.url()})`); }

  // 6. game-specific extras
  if (cfg.extra) await cfg.extra(page);
  return fails;
}

// ---------- run ----------
let unexpected = 0;
function row(label, game, vp, fails) {
  const real = fails.filter((f) => !isKnown(game, vp, f.check));
  const knownOnes = fails.filter((f) => !real.includes(f));
  const why = (list) => [...new Set(list.map((f) => `${f.check}: ${f.msg}`))].join('; ');
  if (real.length) { unexpected++; console.log(`FAIL  ${label}  ${why(real)}`); }
  else if (knownOnes.length) console.log(`KNOWN ${label}  ${why(knownOnes)}`);
  else console.log(`PASS  ${label}`);
}

// home page
{
  const vp = VIEWPORTS[2];
  const { context, page, problems } = await newPage(vp);
  const fails = [];
  await page.goto(`${base}index.html`, { waitUntil: 'load' });
  const cards = await page.$$eval('a.card', (as) => as.map((a) => a.getAttribute('href')));
  if (cards.length !== games.length) fails.push({ check: 'home-cards', msg: `${cards.length} cards for ${games.length} games` });
  const broken = await page.$$eval('a.card img', (imgs) => imgs.filter((i) => !(i.complete && i.naturalWidth > 0)).map((i) => i.getAttribute('src')));
  for (const src of broken) fails.push({ check: 'home-cover', msg: `cover not loaded: ${src}` });
  await shot(page, 'home', vp, 'page');
  row('home page', 'home', vp.name, [...fails, ...problems]);
  await context.close();
}

const only = process.argv.slice(2); // optional: node smoke.mjs flappyoli wizardbattoli
for (const game of games.filter((g) => !only.length || only.includes(g))) {
  const cfgFile = path.join(root, game, 'test', 'smoke.cjs');
  if (!fs.existsSync(cfgFile)) { console.log(`NOT COVERED ${game} (no ${game}/test/smoke.cjs)`); continue; }
  const cfg = require(cfgFile);
  for (const vp of VIEWPORTS) {
    const { context, page, problems } = await newPage(vp);
    let fails;
    try { fails = await playThrough(game, cfg, vp, page); }
    catch (e) { fails = [{ check: 'crash', msg: e.message.split('\n')[0] }]; }
    row(`${game} ${vp.name}`, game, vp.name, [...fails, ...problems]);
    await context.close();
  }
  // localStorage blocked: steps 1-4 once, no uncaught errors
  const vp = VIEWPORTS[2];
  const { context, page, problems } = await newPage(vp, { blockStorage: true });
  let fails;
  try { fails = await playThrough(game, cfg, vp, page, { full: false }); }
  catch (e) { fails = [{ check: 'crash', msg: e.message.split('\n')[0] }]; }
  // the layout/house checks already ran above; here only the storage-blocked run matters
  fails = fails.filter((f) => !['over-home', 'over-layout', 'splash-layout'].includes(f.check));
  row(`${game} storage-blocked`, game, 'storage-blocked', [...fails, ...problems]);
  await context.close();
}

known.forEach((k, i) => {
  if (!usedKnown.has(i)) console.log(`NOTE: known ${k.check} failure for ${k.game}${k.viewport ? ' ' + k.viewport : ''} no longer occurs; remove its tests/browser/known.json entry`);
});

// contact sheet
fs.writeFileSync(path.join(out, 'index.html'), `<!DOCTYPE html><meta charset="utf-8"><title>Smoke test screenshots</title>
<style>body{font:14px system-ui;margin:16px;background:#f4f4f4}div{display:inline-block;margin:8px;vertical-align:top}img{max-width:420px;max-height:300px;border:1px solid #999;display:block}</style>
${shots.map((s) => `<div><img src="${s.file}" alt=""><div>${s.label}</div></div>`).join('\n')}\n`);
console.log(`Screenshots: tests/browser/out/index.html`);

await browser.close();
server.close();
process.exitCode = unexpected ? 1 : 0;
