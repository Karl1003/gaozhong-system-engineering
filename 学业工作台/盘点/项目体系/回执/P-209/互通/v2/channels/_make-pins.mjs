#!/usr/bin/env node
/* P-209 互通 v2 · 基线 pins 刷新器
 * 只对 channels/_基线-pins.json 已列的 32 条路径重算 exists/bytes/sha256（不增删、不改路径）；
 * 用于正式源按其自身原生构建链整体重建后（D1 等）重定基线。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..', '..', '..', '..', '..');
const PINS = path.join(HERE, '_基线-pins.json');
const pins = JSON.parse(fs.readFileSync(PINS, 'utf8'));
if (pins.schema !== 'p209/interop-v2/pins') throw new Error('schema 不符: ' + pins.schema);
if (!Array.isArray(pins.files) || pins.files.length !== 32) throw new Error('files 应为 32 条: ' + (pins.files && pins.files.length));

let changed = 0;
const drift = [];
const out = pins.files.map((f) => {
  const abs = path.join(ROOT, f.path);
  if (!fs.existsSync(abs)) throw new Error('缺基线文件: ' + f.path);
  const b = fs.readFileSync(abs);
  const sha = crypto.createHash('sha256').update(b).digest('hex');
  if (f.bytes !== b.length || f.sha256 !== sha) { changed += 1; drift.push({ path: f.path, from: [f.bytes, f.sha256.slice(0, 12)], to: [b.length, sha.slice(0, 12)] }); }
  return { path: f.path, exists: true, bytes: b.length, sha256: sha };
});
const next = { ...pins, generatedAt: '2027-01-02T17:55:00+08:00', files: out };
fs.writeFileSync(PINS, JSON.stringify(next, null, 2) + '\n', 'utf8');
console.log('P209_V2_PINS_REFRESH_OK files=32 changed=' + changed + ' generatedAt=' + next.generatedAt);
for (const d of drift) console.log('  ' + d.path + ' ' + d.from.join('/') + ' -> ' + d.to.join('/'));
