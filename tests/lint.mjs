#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const gameDirs = fs.readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.') && !['docs', 'tests'].includes(entry.name)
    && fs.existsSync(path.join(root, entry.name, 'index.html')))
  .map((entry) => entry.name).sort();
const failures = [];
const warnings = []; // printed, never failing

function filesUnder(dir) {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...filesUnder(full));
    else if (entry.isFile()) found.push(full);
  }
  return found;
}

function report(file, line, rule, message) {
  failures.push({ file: path.relative(root, file).split(path.sep).join('/'), line, rule, message });
}

function checkText(file, text, game) {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const source = lines[i];
    const ignored = (rule) => new RegExp(`lint-ok:\\s*${rule}\\b`).test(source);
    const flag = (rule, message, regex) => {
      if (!ignored(rule) && regex.test(source)) report(file, i + 1, rule, message);
    };
    flag('L1', 'network API in game code', /\bfetch\s*\(|\bXMLHttpRequest\b|\bsendBeacon\b|\bWebSocket\b|\bEventSource\b|\bimport\s*\(\s*['"](?:https?:)?\/\//);
    flag('L2', 'external asset or stylesheet URL', /(?:\bsrc\s*=\s*['"]|<link\b[^>]*\bhref\s*=\s*['"]|\burl\(\s*['"]?|@import\s+['"])(?:https?:)?\/\//i);
    flag('L3', 'absolute site path; use a relative path', /(?:\bsrc\s*=\s*['"]\/|\bhref\s*=\s*['"]\/|\burl\(\s*['"]?\/)/i);
    if (game && /\blocalStorage\s*\.\s*(?:getItem|setItem|removeItem)\s*\(\s*(['"])([^'"]+)\1/.test(source)) {
      const m = source.match(/\blocalStorage\s*\.\s*(?:getItem|setItem|removeItem)\s*\(\s*(['"])([^'"]+)\1/);
      if (!m[2].startsWith(`${game}:`) && !ignored('L5')) report(file, i + 1, 'L5', `storage key must start with ${game}:`);
    }
    if (game && /\b(?:const|let|var)\s+(?:KEY|[A-Z0-9_]*_KEY)\s*=/.test(source)) {
      for (const match of source.matchAll(/(['"])([^'"]+)\1/g)) {
        if (!match[2].startsWith(`${game}:`) && !ignored('L5')) report(file, i + 1, 'L5', `storage key must start with ${game}:`);
      }
    }
  }
}

function hasExactPath(base, relative) {
  let current = base;
  for (const segment of relative.split(/[\\/]+/)) {
    if (!segment || segment === '.') continue;
    if (segment === '..') { current = path.dirname(current); continue; }
    let names;
    try { names = fs.readdirSync(current); } catch { return false; }
    if (!names.includes(segment)) return false;
    current = path.join(current, segment);
  }
  return fs.existsSync(current);
}

function checkReferences(file, text) {
  const refs = [];
  for (const match of text.matchAll(/\b(?:src|href)\s*=\s*(['"])(.*?)\1/gi)) refs.push(match[2]);
  for (const match of text.matchAll(/\burl\(\s*(['"]?)(.*?)\1\s*\)/gi)) refs.push(match[2]);
  for (const ref of refs) {
    if (!ref || /^(?:#|data:|mailto:|https?:|\/\/)/i.test(ref) || ref === '../index.html') continue;
    const local = ref.split(/[?#]/, 1)[0];
    if (!local) continue;
    if (!hasExactPath(path.dirname(file), local)) {
      const at = text.slice(0, text.indexOf(ref)).split(/\r?\n/).length;
      report(file, at, 'L4', `referenced file does not exist with exact case: ${local}`);
    }
  }
}

function elementContents(html, id) {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const start = new RegExp(`<([a-z][\\w:-]*)\\b[^>]*\\bid=["']${escaped}["'][^>]*>`, 'i').exec(html);
  if (!start) return null;
  const tag = start[1];
  const tags = new RegExp(`<\\/?${tag}\\b[^>]*>`, 'gi');
  tags.lastIndex = start.index + start[0].length;
  let depth = 1, match;
  while ((match = tags.exec(html))) {
    if (/^<\//.test(match[0])) depth--;
    else if (!/\/>$/.test(match[0])) depth++;
    if (depth === 0) return html.slice(start.index, tags.lastIndex);
  }
  return html.slice(start.index);
}

function hasHouseLink(html, inline = false) {
  const classNeedle = inline ? /\bhome-btn\b[^"']*\binline\b|\binline\b[^"']*\bhome-btn\b/i : /\bhome-btn\b/i;
  return [...html.matchAll(/<a\b[^>]*>/gi)].some(([tag]) => classNeedle.test(tag.match(/\bclass=["']([^"']*)["']/i)?.[1] || '')
    && /\bhref=["']\.\.\/index\.html["']/i.test(tag)
    && /\baria-label=["']All games["']/i.test(tag));
}

function checkStorageGuard(file, text) {
  const braces = [];
  const closeAt = new Map();
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '{') braces.push(i);
    else if (text[i] === '}' && braces.length) closeAt.set(braces.pop(), i);
  }
  for (const match of text.matchAll(/\b(?:window\s*\.\s*)?localStorage\b/g)) {
    const position = match.index;
    const lineStart = text.lastIndexOf('\n', position - 1) + 1;
    if (/^\s*(?:\/\/|\/\*|\*)/.test(text.slice(lineStart, position))) continue;
    const ancestors = [...closeAt.entries()].filter(([open, close]) => open < position && close > position);
    if (!ancestors.some(([open, close]) => /\btry\b/.test(text.slice(open, close)))) {
      const line = text.slice(0, position).split(/\r?\n/).length;
      report(file, line, 'L6', 'localStorage must be inside a function body guarded by try/catch');
    }
  }
}

function checkShell(game, index, html) {
  const usesStorage = /\blocalStorage\b/.test(html)
    || filesUnder(path.join(root, game)).some((file) => path.extname(file) === '.js' && /\blocalStorage\b/.test(fs.readFileSync(file, 'utf8')));
  if (usesStorage && !/\bid=["'][^"']*reset[^"']*["']|>[^<]*reset[^<]*</i.test(html)) report(index, 1, 'L7', 'storage is used but the page has no reset control');

  const splashId = /id=["']splash["']/i.test(html) ? 'splash' : 'title';
  const splash = elementContents(html, splashId);
  if (!splash || !hasHouseLink(splash)) report(index, 1, 'L8', `splash #${splashId} needs an All games home button`);

  const over = elementContents(html, 'over');
  if (!over || !hasHouseLink(over, true) || !/\.home-btn\.inline\s*\{[^}]*position\s*:\s*static\s*;/i.test(html)) {
    report(index, 1, 'L9', 'game-over card needs an inline All games home button and static positioning');
  }

  const style = html.match(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/i)?.[1] || '';
  const titleRules = [...style.matchAll(/(?:^|})\s*[^{}]*\bh1\b[^{}]*\{([^{}]*)\}/g)].map((match) => match[1]).join('\n');
  if (!/-webkit-text-stroke\s*:/i.test(titleRules) || !/paint-order\s*:\s*stroke\s+fill/i.test(titleRules)) report(index, 1, 'L10', 'splash h1 needs a dark outline and paint-order: stroke fill');

  const cover = path.join(root, game, 'cover.svg');
  if (!fs.existsSync(cover)) report(cover, 1, 'L11', 'cover.svg is missing');
  else {
    const svg = fs.readFileSync(cover, 'utf8');
    if (!svg.split(/\r?\n/, 1)[0].startsWith('<!-- ARTWORK: (c)')) report(cover, 1, 'L11', 'first line must start with <!-- ARTWORK: (c)');
    if (!/viewBox=["']0 0 400 260["']/.test(svg)) report(cover, 1, 'L11', 'cover viewBox must be 0 0 400 260');
    if (/\bhref\s*=\s*["'](?:https?:)?\/\//i.test(svg)) report(cover, 1, 'L11', 'cover must not reference external hrefs');
  }
}

for (const game of gameDirs) {
  const dir = path.join(root, game);
  for (const file of filesUnder(dir)) {
    const ext = path.extname(file).toLowerCase();
    if (ext === '.js') {
      const source = fs.readFileSync(file, 'utf8');
      checkText(file, source, game);
      checkStorageGuard(file, source);
    }
  }
  const index = path.join(dir, 'index.html');
  const html = fs.readFileSync(index, 'utf8');
  checkText(index, html, game);
  checkReferences(index, html);
  checkStorageGuard(index, html);
  checkShell(game, index, html);
  if (!fs.existsSync(path.join(dir, 'test', 'smoke.cjs'))) warnings.push(`${game}/test/smoke.cjs: WARN L14 no browser smoke test settings for this game`);
}

const build = spawnSync('bash', ['build.sh'], { cwd: root, encoding: 'utf8' });
if (build.status !== 0) report(path.join(root, 'build.sh'), 1, 'L13', `build failed: ${(build.stderr || build.stdout).trim().split(/\r?\n/)[0]}`);
else {
  const docs = path.join(root, 'docs');
  const home = path.join(docs, 'index.html');
  const builtHtml = fs.existsSync(home) ? fs.readFileSync(home, 'utf8') : '';
  const cards = [...builtHtml.matchAll(/<a\s+class="card"\s+href="([^"]+\/index\.html)"/g)].map((m) => m[1]);
  const expectedCards = gameDirs.map((game) => `${game}/index.html`).sort();
  if (cards.length !== gameDirs.length || [...cards].sort().some((card, i) => card !== expectedCards[i])) report(home, 1, 'L13', 'docs home page must contain exactly one card per game');
  if (fs.existsSync(docs)) for (const file of filesUnder(docs)) {
    const rel = path.relative(docs, file).split(path.sep).join('/');
    if (rel.endsWith('.md') || rel.split('/').includes('test')) report(file, 1, 'L13', 'generated docs must not contain Markdown files or test directories');
    if (rel.split('/').some((part) => part.startsWith('.')) && rel !== '.nojekyll') report(file, 1, 'L13', 'generated docs must not contain dotfiles except .nojekyll');
  }
  const sw = fs.readFileSync(path.join(root, 'site/sw.js'), 'utf8');
  const core = sw.match(/\bCORE\s*=\s*\[([^\]]*)\]/)?.[1] || '';
  for (const [, item] of core.matchAll(/["']([^"']+)["']/g)) {
    const rel = item === './' ? 'index.html' : item.replace(/^\.\//, '');
    if (!fs.existsSync(path.join(docs, rel))) report(path.join(root, 'site/sw.js'), 1, 'L13', `service worker CORE entry is missing from docs: ${item}`);
  }
}

// node --check prints "<absolute path>:<line>", the source line, a caret, then "SyntaxError: ...".
// Report the line number and the error itself, never the absolute path.
function checkSyntax(file) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status === 0) return;
  const output = (result.stderr || result.stdout).trim();
  const line = Number(output.split(/\r?\n/, 1)[0].match(/:(\d+)$/)?.[1]) || 1;
  const error = output.split(/\r?\n/).find((text) => /^\w*Error\b/.test(text)) || 'does not parse';
  report(file, line, 'L12', error);
}
for (const dir of ['site', 'tests', ...gameDirs]) {
  const full = path.join(root, dir);
  if (fs.existsSync(full)) for (const file of filesUnder(full)) {
    if (path.extname(file).toLowerCase() === '.js') checkSyntax(file);
  }
}

let known = [];
const knownFile = path.join(root, 'tests', 'lint-known.json');
if (fs.existsSync(knownFile)) {
  try { known = JSON.parse(fs.readFileSync(knownFile, 'utf8')); }
  catch (error) { report(knownFile, 1, 'L0', `invalid JSON: ${error.message}`); }
}
let unexpected = 0;
const usedKnown = new Set();
for (const item of failures) {
  const knownIndex = known.findIndex((entry) => entry.rule === item.rule && item.file.startsWith(`${entry.game}/`));
  if (knownIndex >= 0) { usedKnown.add(knownIndex); console.log(`${item.file}:${item.line}: KNOWN ${item.rule} ${item.message}`); }
  else { console.error(`${item.file}:${item.line}: ${item.rule} ${item.message}`); unexpected++; }
}
known.forEach((entry, index) => {
  if (!usedKnown.has(index)) console.log(`NOTE: known ${entry.rule} failure for ${entry.game} no longer occurs; remove its tests/lint-known.json entry`);
});
for (const warning of warnings) console.log(warning);
if (!failures.length) console.log('Lint passed.');
process.exitCode = unexpected ? 1 : 0;
