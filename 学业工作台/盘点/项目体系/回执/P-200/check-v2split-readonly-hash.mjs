// P-200 只读校验：v2-split 目录哈希与 2026-12-30 基线一致（本窗未写）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const base = JSON.parse(fs.readFileSync(path.join(here, '20261230-P209-v2-split-只读哈希基线.json'), 'utf8'));
const dir = path.join(root, base.dir);
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else files.push(p);
  }
})(dir);
files.sort();
const rows = files.map((f) => ({
  path: path.relative(dir, f).replace(/\\/g, '/'),
  size: fs.statSync(f).size,
  mtime: fs.statSync(f).mtime.toISOString(),
  sha256: crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
}));
const expected = base.rows.map((r) => ({ ...r, path: r.path.replace(/\\/g, '/') }));
const h = crypto.createHash('sha256');
for (const r of rows) h.update(`${r.path}\0${r.sha256}\n`);
const agg = h.digest('hex');
const errors = [];
if (rows.length !== expected.length) errors.push(`file count ${rows.length} != ${expected.length}`);
const expMap = new Map(expected.map((r) => [r.path, r.sha256]));
for (const r of rows) if (expMap.get(r.path) !== r.sha256) errors.push(`changed ${r.path}`);
for (const e of expected) if (!rows.some((r) => r.path === e.path)) errors.push(`missing ${e.path}`);
if (agg !== base.aggregateSha256) errors.push(`aggregate ${agg} != ${base.aggregateSha256}`);
if (errors.length) { console.error('FAIL: ' + errors.join(' ; ')); process.exit(1); }
console.log(`check-v2split-readonly-hash: PASS files=${rows.length} aggregate=${agg} newestMtime=${rows.slice().sort((a,b)=>b.mtime.localeCompare(a.mtime))[0].mtime}`);