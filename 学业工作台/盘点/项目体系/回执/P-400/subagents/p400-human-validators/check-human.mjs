// 人的系统 / P-406 校验汇总（p400-human-validators）——只读：依次跑 9 个只读校验并汇总。
// 用法：node check-human.mjs ；写本目录 result.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../../'); // 学业工作台
const deliv = path.join(root, '盘点/项目体系/回执/P-400/deliverables');
const jobs = [
  { name: '计划/心理卡校验', script: path.join(deliv, '计划心理卡-内容契约-20261229/validate-plan-psych.mjs'), args: [] },
  { name: '方法卡校验', script: path.join(deliv, 'P-406-迷茫入口-20261230/validate-method-cards.mjs'), args: [] },
  { name: '交叉引用校验', script: path.join(deliv, 'P-406-迷茫入口-20261230/validate-cross-links.mjs'), args: [] },
  { name: '推荐函数自测', script: path.join(deliv, 'P-406-迷茫入口-20261230/recommend.mjs'), args: ['--selftest'] },
  { name: '落盘存储自测', script: path.join(deliv, '人的系统-落位与接入-20261229/selftest-human-store.mjs'), args: [] },
  { name: '信号/周报联调自测', script: path.join(deliv, '人的系统-落位与接入-20261229/selftest-human-pipeline.mjs'), args: [] },
  { name: '迷茫入口原型校验', script: path.join(deliv, 'P-406-迷茫入口-20261230/validate-entry-prototype.mjs'), args: [] },
  { name: '案例台账校验', script: path.join(deliv, 'P-406-迷茫入口-20261230/validate-case-ledger.mjs'), args: [] },
  { name: '多设备合并自测', script: path.join(deliv, '人的系统-落位与接入-20261229/selftest-human-merge.mjs'), args: [] },
];
const rows = [];
for (const j of jobs) {
  if (!fs.existsSync(j.script)) { rows.push({ name: j.name, ok: false, exit: null, note: '脚本缺失' }); continue; }
  const r = spawnSync(process.execPath, [j.script, ...j.args], { cwd: root, encoding: 'utf8', timeout: 120000 });
  const last = (r.stdout || '').trim().split(/\r?\n/).pop() || '';
  let summary = {};
  try { const o = JSON.parse(last); summary = { ok: o.ok, passed: o.passed, total: o.total, cards: o.cards, psychCards: o.psychCards, rows: o.rows }; } catch { summary = { raw: last.slice(0, 120) }; }
  rows.push({ name: j.name, ok: r.status === 0, exit: r.status, summary });
}
const out = { date: new Date().toISOString().slice(0, 10), scope: '人的系统 / P-406 校验（9 个只读脚本）', ok: rows.every((r) => r.ok), rows };
console.log(JSON.stringify({ ok: out.ok, passed: rows.filter((r) => r.ok).length, total: rows.length }));
fs.writeFileSync(path.join(here, 'result.json'), JSON.stringify(out, null, 2));
process.exit(out.ok ? 0 : 1);
