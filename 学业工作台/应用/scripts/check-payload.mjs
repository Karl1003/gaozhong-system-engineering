import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const budget = JSON.parse(fs.readFileSync(path.join(APP, 'contracts', 'payload-budget.json'), 'utf8').replace(/^\uFEFF/, ''));
const html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');

const tags = [...html.matchAll(/<script\b([^>]*)>/gi)]
  .map((m) => m[1])
  .filter((a) => /src=/.test(a) && !/\b(defer|async)\b/.test(a));

const rows = [];
const fails = [];
let total = 0;
for (const attrs of tags) {
  const m = attrs.match(/src="([^"]+)"/);
  if (!m) continue;
  const rel = m[1].split('?')[0];
  const full = path.join(APP, rel);
  if (!fs.existsSync(full)) {
    fails.push(`入口脚本缺失：${rel}`);
    continue;
  }
  const bytes = fs.statSync(full).size;
  total += bytes;
  rows.push({ rel, bytes });
}

const caps = budget.fileCapsBytes || {};
for (const [rel, max] of Object.entries(caps)) {
  const full = path.join(APP, rel);
  if (!fs.existsSync(full)) {
    fails.push(`受预算文件缺失：${rel}`);
    continue;
  }
  const bytes = fs.statSync(full).size;
  if (bytes > max) fails.push(`${rel} ${bytes} B 超单片上限 ${max} B`);
}
if (total > (budget.syncTotalMaxBytes || 0)) {
  fails.push(`入口同步脚本 ${total} B 超硬上限 ${budget.syncTotalMaxBytes} B`);
}

const top = [...rows].sort((a, b) => b.bytes - a.bytes).slice(0, 5);
const target = budget.syncTotalTargetBytes || 0;
console.log(`入口同步脚本：${rows.length} 个，合计 ${total} B（${(total / 1024).toFixed(1)} KiB），硬上限 ${budget.syncTotalMaxBytes} B`);
console.log('重块：' + top.map((r) => `${r.rel} ${(r.bytes / 1024).toFixed(1)} KiB`).join('、'));
for (const f of fails) console.log('FAIL ' + f);
if (target && total > target) {
  console.log(`WARN 未达 800 KiB 拆包目标：超出 ${total - target} B（${((total - target) / 1024).toFixed(1)} KiB）`);
} else if (target) {
  console.log(`PASS 已达 ${(target / 1024).toFixed(0)} KiB 目标`);
}
console.log(`check-payload：FAIL ${fails.length}`);
process.exit(fails.length ? 1 : 0);