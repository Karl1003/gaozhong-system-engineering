import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../..');
const errors = [];
const files = [
  '状态/P-203.json',
  '回执/P-201/三处账本差异.md', '回执/P-201/todayPlan-contract-v0.md', '回执/P-201/todayPlan.example.json', '回执/P-201/接口字段表.md', '回执/P-201/check-today-plan.mjs',
  '回执/P-208/字段散落点.md', '回执/P-208/stage-pack.schema.v0.json', '回执/P-208/stage-pack.example.v0.json', '回执/P-208/接口字段表.md', '回执/P-208/check-stage-pack.mjs',
  '回执/P-212/数学学习节样板-SX-4-4.md', '回执/P-212/check-math-sample.mjs',
  '回执/P-214/物理学习节样板-WL-3-4.md', '回执/P-214/check-physics-sample.mjs',
  '回执/P-200/20261229-课堂复述纠错接力卡草案.md',
  '回执/P-200/20261229-P205待修待接接口单.md', '回执/P-200/20261229-P200-E01-E05现状表.md', '回执/P-200/20261229-P203候选25道格式来源编号复核.md',
  '回执/P-210/20261229-第二波四科学习节样板.md', '回执/P-210/check-four-subjects.mjs', '提案/P-200-20261229.md'
];
for (const f of files) if (!fs.existsSync(path.join(root, f))) errors.push(`缺文件 ${f}`);
const s = JSON.parse(fs.readFileSync(path.join(root, '状态/P-203.json'), 'utf8'));
if (s.independentVerify !== true) errors.push('P-203 independentVerify 非 true');
if (!s.independentReason || !s.independentReason.includes('第 3 条')) errors.push('P-203 independentReason 缺失或不含第 3 条');
const scripts = [
  ['回执/P-201/check-today-plan.mjs'],
  ['回执/P-208/check-stage-pack.mjs'],
  ['回执/P-212/check-math-sample.mjs'],
  ['回执/P-214/check-physics-sample.mjs'],
  ['回执/P-210/check-four-subjects.mjs'],
  ['回执/P-200/audit-p203-candidates.mjs']
];
for (const [rel] of scripts) {
  const r = spawnSync(process.execPath, [path.join(root, rel)], { encoding: 'utf8' });
  if (r.status !== 0) errors.push(`${rel} exit=${r.status}: ${(r.stderr || r.stdout || '').slice(0, 160)}`);
}
if (errors.length) { console.error('FAIL\n' + errors.join('\n')); process.exit(1); }
console.log(`PASS P-200 交付物巡检：${files.length} 个文件齐全，P-203 independentVerify=true，${scripts.length} 个校验脚本全部 exit 0`);