// 规范化：为缺 handoffTo 的 pending 补「内容 owner（生物）/教师审定」（仅 CP-SW）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const f = path.join(HERE, 'edits/化学全层审定.json');
const v = JSON.parse(fs.readFileSync(f, 'utf8'));
let n = 0;
for (const p of v.pending || []) {
  if (!p.handoffTo) { p.handoffTo = '内容 owner（生物）/教师审定'; n += 1; }
}
fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n', 'utf8');
console.log('NORMALIZE_OK filled', n);
