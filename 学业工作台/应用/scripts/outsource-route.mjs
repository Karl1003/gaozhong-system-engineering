#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(appRoot, '..', '..');
const files = [
  path.join(projectRoot, '本地AGENTS', 'AGENTS.md'),
  path.join(projectRoot, '本地AGENTS', '.skills', 'waibao-dispatch', 'SKILL.md')
];
const missing = files.filter((file) => {
  if (!fs.existsSync(file)) return true;
  const text = fs.readFileSync(file, 'utf8');
  return !text.includes('外包') || !text.includes('百度搭子');
});
if (missing.length) {
  console.error('外包规则未落盘：' + missing.map((file) => path.relative(projectRoot, file)).join('、'));
  process.exit(1);
}
console.log('外包优先：可判定、边界清楚、只读回稿的活先外包；百度搭子可频繁外包，其他模型能外包就外包；外包不了或涉主线产品代码由主线执行。');