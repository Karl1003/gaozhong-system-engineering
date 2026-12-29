#!/usr/bin/env node
// P-316 第二棒草案：只读断言 plugin.json 的 entry / pages 指向的文件是否存在。
// 用法：node check-plugin-pages.draft.mjs            → 当前状态（期望：缺失 10 项）
//       node check-plugin-pages.draft.mjs --proposed → 方案 A（去 dist/ 前缀）后的预期输出
// 只读，不改任何文件。P-300 主对话代写（子智能体 p316-dist 未写盘）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const lab = path.resolve(here, '../../../../应用/zones/lab');
const pj = JSON.parse(fs.readFileSync(path.join(lab, 'plugin.json'), 'utf8'));
const proposed = process.argv.includes('--proposed');
const norm = (p) => (proposed ? p.replace(/^dist\//, '') : p);
const targets = [['entry', norm(pj.entry)], ...Object.entries(pj.pages || {}).map(([k, v]) => ['pages.' + k, norm(v)])];
let missing = 0;
for (const [k, rel] of targets) {
  const ok = fs.existsSync(path.join(lab, rel));
  if (!ok) missing++;
  console.log((ok ? 'OK   ' : 'MISS ') + k + ' → ' + rel);
}
console.log((proposed ? '[方案A预期] ' : '[当前] ') + '目标 ' + targets.length + ' 项，缺失 ' + missing + ' 项；lab 目录=' + lab);
process.exit(missing === 0 ? 0 : 1);
