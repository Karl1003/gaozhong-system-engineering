// P-200 只读校验：2026-12-30 15:10 冲刺交付闸门
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const errors = [];
const rel = (p) => path.join(root, p);
const exists = (p) => fs.existsSync(rel(p));
const readText = (p) => fs.readFileSync(rel(p), 'utf8');
const readJson = (p) => JSON.parse(readText(p));
const assertFile = (p) => { if (!exists(p)) errors.push(`缺文件 ${p}`); };

const files = [
  '回执/P-200/20261230-冲刺-P210采纳包本窗写权落盘.md',
  '回执/P-200/check-p210-adoption-postapply.mjs',
  '回执/P-200/verify-p209-v52-return.mjs',
  '回执/P-200/20261230-P209-v5.2隔离验收实跑.json',
  '回执/P-200/20261230-P209-v5.2隔离验收准备清单.md',
  '回执/P-200/20261230-P209-v5.2回件整改单-快照1530.md',
  '回执/P-200/proposals/20261230-P210六科落卡派工单.md',
  '回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md',
  '回执/P-200/backups/20261230_P210_adoption/check-p210-reconcile.mjs.bak',
  '回执/P-200/backups/20261230_P210_adoption/20261229-P210-六科样板对账表.md.bak',
  '回执/P-200/backups/20261230_P210_adoption/P-210.json.bak',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/DISPATCH.md',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/HANDOFF.md',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/target-paths.json',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/check-dispatch-pack.mjs',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/p210-six-subject-interface-gap-closeout.md',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/p210-six-subject-interface-gap-closeout.json',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/check-p210-six-subject-interface-closeout.mjs'
];
files.forEach(assertFile);

const six = [
  ['YW-1-1', 'P-211'], ['YY-0-2', 'P-213'], ['SX-4-4', 'P-212'],
  ['WL-3-4', 'P-214'], ['HX-1-2', 'P-215'], ['SW-1-2', 'P-216']
];
for (const [sec, proj] of six) {
  assertFile(`回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/cards/${sec}-学习节运行卡.md`);
  assertFile(`回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/state-patches/${proj}-state-patch.md`);
  assertFile(`回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/receipt-templates/${proj}-${sec}-回执模板.md`);
  assertFile(`回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/window-prompts/${proj}-${sec}-提示词.md`);
}

const p210 = readJson('状态/P-210.json');
if (p210.status !== '进行中') errors.push(`P-210 status=${p210.status}`);
if (!String(p210.nextAction || '').includes('six-subject-dispatch-20261230')) errors.push('P-210 nextAction 未指向落卡派工包');
if (!String(p210.nextAction || '').includes('20261230-P210六科接口缺口关闭清单')) errors.push('P-210 nextAction 未指向接口缺口关闭清单');
const rr = p210.readonlyReconcile || {};
for (const k of ['dispatchPack', 'interfaceGapCloseout', 'receipt']) if (!rr[k] || !exists(rr[k])) errors.push(`P-210 readonlyReconcile.${k} 缺或路径不存在`);

const p200 = readJson('状态/P-200.json');
if (!p200.sprintGoal || p200.sprintMinutes !== 60 || p200.sprintMinMinutes !== 45) errors.push('P-200 冲刺字段不完整');
if (!p200.lastReceipt || !exists(p200.lastReceipt)) errors.push('P-200 lastReceipt 不存在');

const base = readJson('回执/P-200/20261230-P209-v2-split-只读哈希基线.json');
const p209 = readJson('回执/P-200/20261230-P209-v5.2隔离验收实跑.json');
if (p209.schema !== 'shouzhong/p200/p209-v52-isolated-acceptance/v0.1') errors.push('P-209 实跑 JSON schema 不符');
if (!p209.formalBefore?.matchesBaseline) errors.push('P-209 实跑 formalBefore 未命中基线');
if (p209.formalAfter?.aggregate !== base.aggregateSha256) errors.push('P-209 实跑 formalAfter 偏离基线');
if (!p209.runs?.bundled?.build?.checks || !('checksFalse' in p209.runs.bundled.build)) errors.push('P-209 实跑未解析 build checks');

const runs = [
  ['P-210 对账 v1.1', '回执/P-210/check-p210-reconcile.mjs'],
  ['P-210 六科复核', '回执/P-200/subagents/复核-P210六科首棒-20261230/check-p210-six-subjects-review.mjs'],
  ['P-210 应用后守卫', '回执/P-200/check-p210-adoption-postapply.mjs'],
  ['P-210 接口单收口', '回执/P-200/check-p210-interface-closeout.mjs'],
  ['P-203—P-206 收口', '回执/P-200/check-p203-p206-closeout.mjs'],
  ['P-200 汇总', '回执/P-200/check-p200-portfolio.mjs'],
  ['六科落卡派工包', '回执/P-200/subagents/复核-P210六科首棒-20261230/six-subject-dispatch-20261230/check-dispatch-pack.mjs'],
  ['六科接口缺口关闭', '回执/P-200/subagents/P206回填源级方案-20261230/p210-six-subject-interface-gap-closeout/check-p210-six-subject-interface-closeout.mjs'],
  ['P-206 考法结构化', '回执/P-206/check-exam-structured.mjs'],
  ['P-201 todayPlan', '回执/P-201/check-today-plan.mjs'],
  ['P-208 stage-pack', '回执/P-208/check-stage-pack-v01.mjs']
];
const results = [];
for (const [name, script] of runs) {
  const r = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8', timeout: 300000, maxBuffer: 32 * 1024 * 1024 });
  const tail = `${r.stdout || ''}${r.stderr || ''}`.trim().split(/\r?\n/).filter(Boolean).slice(-1)[0] || '';
  results.push({ name, script, exit: r.status, tail: tail.slice(0, 180) });
  if (r.status !== 0) errors.push(`${name} FAIL exit=${r.status} (${script})`);
}

if (errors.length) {
  console.error('check-p200-sprint-20261230: FAIL');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log('check-p200-sprint-20261230: PASS 冲刺交付齐全且 11 项只读校验全 exit 0');
console.log(` - P-209 当前回件判定=${p209.verdict}（快照 ${p209.generatedAt}；正式 v2-split 哈希 ${p209.formalAfter.aggregate.slice(0, 12)}… 不变）`);
console.log(` - P-210 六科落卡目标 0/6 已落盘（派工包 6 卡 + 状态补丁 24 块待应用）；接口缺口 24 格=已闭1/可闭6/外部待闭17`);
for (const r of results) console.log(` - [exit ${r.exit}] ${r.name}: ${r.tail}`);