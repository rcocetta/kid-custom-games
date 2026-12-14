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

for (const game of gameDirs) {
  const dir = path.join(root, game);
  for (const file of filesUnder(dir)) {
    const ext = path.extname(file).toLowerCase();
    if (ext === '.js') checkText(file, fs.readFileSync(file, 'utf8'), game);
  }
  const index = path.join(dir, 'index.html');
  const html = fs.readFileSync(index, 'utf8');
  checkText(index, html, game);
  checkReferences(index, html);
  for (const [match] of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    const script = match.match(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/i)?.[1] ?? '';
    if (script.trim()) checkText(index, script, game);
  }
}

for (const dir of ['site', 'tests']) {
  const full = path.join(root, dir);
  if (fs.existsSync(full)) for (const file of filesUnder(full)) {
    if (path.extname(file).toLowerCase() === '.js') {
      const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
      if (result.status !== 0) report(file, 1, 'L12', (result.stderr || result.stdout).trim().split(/\r?\n/)[0]);
    }
  }
}
for (const game of gameDirs) for (const file of filesUnder(path.join(root, game))) {
  if (path.extname(file).toLowerCase() === '.js') {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.status !== 0) report(file, 1, 'L12', (result.stderr || result.stdout).trim().split(/\r?\n/)[0]);
  }
}

let known = [];
const knownFile = path.join(root, 'tests', 'lint-known.json');
if (fs.existsSync(knownFile)) {
  try { known = JSON.parse(fs.readFileSync(knownFile, 'utf8')); }
  catch (error) { report(knownFile, 1, 'L0', `invalid JSON: ${error.message}`); }
}
let unexpected = 0;
for (const item of failures) {
  const knownIndex = known.findIndex((entry) => entry.rule === item.rule && item.file.startsWith(`${entry.game}/`));
  if (knownIndex >= 0) console.log(`${item.file}:${item.line}: KNOWN ${item.rule} ${item.message}`);
  else { console.error(`${item.file}:${item.line}: ${item.rule} ${item.message}`); unexpected++; }
}
if (!failures.length) console.log('Lint passed.');
process.exitCode = unexpected ? 1 : 0;
