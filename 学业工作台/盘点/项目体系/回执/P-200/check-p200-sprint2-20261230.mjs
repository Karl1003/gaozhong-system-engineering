import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const rel = (p) => path.join(root, p);
const errors = [];
const readJson = (p) => JSON.parse(fs.readFileSync(rel(p), 'utf8'));
const must = (p) => { if (!fs.existsSync(rel(p))) errors.push(`缺文件 ${p}`); };

const files = [
  '回执/P-200/20261230-P209-v5.2正式content兼容补丁-隔离试跑.md',
  '回执/P-200/20261230-P209-v5.2正式content兼容补丁-隔离试跑.json',
  '回执/P-200/20261230-P209-v5.2外援补丁回交单.md',
  '回执/P-200/verify-p209-v52-formal-patch.mjs',
  '回执/P-200/simulate-p209-v52-patched-return.mjs',
  '回执/P-200/20261230-P209-v5.2补丁回件模拟验收.json',
  '回执/P-200/20261230-16点冲刺收口回执.md',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-external-gap-owner-requests/p210-external-gap-owner-requests.md',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-external-gap-owner-requests/p210-external-gap-owner-requests.json',
  '回执/P-200/subagents/P206回填源级方案-20261230/p210-external-gap-owner-requests/check-p210-external-gap-owner-requests.mjs',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-return-zip-audit/AUDIT.md',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-return-zip-audit/audit.json',
  '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-return-zip-audit/audit-return.mjs'
];
files.forEach(must);

const base = readJson('回执/P-200/20261230-P209-v2-split-只读哈希基线.json');
const compat = readJson('回执/P-200/20261230-P209-v5.2正式content兼容补丁-隔离试跑.json');
if (compat.verdict !== 'PASS' || (compat.reasons || []).length) errors.push('兼容补丁试跑 verdict 非 PASS 或有 reasons');
if (compat.patchAnchors?.statsBlock !== true || compat.patchAnchors?.textReplacementLine !== true) errors.push('兼容补丁锚点未命中');
if (compat.bundledBeforePatch?.exit !== 0 || compat.bundledBeforePatch?.passCount !== '44' && compat.bundledBeforePatch?.passCount !== 44) errors.push('旧 content 补丁前非 44 PASS');
if (compat.bundledAfterPatch?.exit !== 0 || String(compat.bundledAfterPatch?.passCount) !== '44') errors.push('旧 content 补丁后非 44 PASS');
if (compat.beforePatch?.exit !== 1 || String(compat.beforePatch?.failCount) !== '2') errors.push('正式 content 补丁前失败数非 2');
if (compat.afterPatch?.exit !== 0 || String(compat.afterPatch?.passCount) !== '44') errors.push('正式 content 补丁后非 44 PASS');
if (compat.formalBefore?.matchesBaseline !== true) errors.push('兼容试跑前正式哈希未命中基线');
if (compat.formalBefore?.aggregate !== base.aggregateSha256 || compat.formalAfter?.aggregate !== base.aggregateSha256) errors.push('兼容试跑前后正式哈希偏离基线');

const sim = readJson('回执/P-200/20261230-P209-v5.2补丁回件模拟验收.json');
const a = sim.acceptance || {};
if (sim.verdict !== 'PASS' || a.verdict !== 'PASS' || sim.patchApplied !== true) errors.push('补丁回件模拟验收非 PASS');
if (a.runs?.bundled?.build?.exit !== 0 || a.runs?.bundled?.check?.exit !== 0) errors.push('模拟验收 bundled 未全 exit 0');
if (a.runs?.currentContent?.build?.exit !== 0 || a.runs?.currentContent?.check?.exit !== 0) errors.push('模拟验收 currentContent 未全 exit 0');
if (a.generatedQrV52 !== true) errors.push('模拟验收未生成 qrV52');
if (!a.featureEvidence || Object.values(a.featureEvidence).some((v) => v !== true)) errors.push('模拟验收 A/B/C/D 非全 true');
if (a.formalBefore?.matchesBaseline !== true || a.formalAfter?.aggregate !== base.aggregateSha256) errors.push('模拟验收正式哈希偏离基线');
if (a.returnV2?.files !== 46) errors.push('模拟回件文件数非 46');

const audit = readJson('回执/P-200/subagents/复核-P210六科首棒-20261230/p209-return-zip-audit/audit.json');
if (audit.verdict !== 'PASS' || audit.errorCount !== 0) errors.push('zip 自洽审计非 PASS 或 errorCount 非 0');
if (audit.warningCount !== 1) errors.push('zip 自洽审计 warningCount 非 1');
if (audit.zipVsDir?.identical !== true || audit.zipVsDir?.identicalCount !== 46 || (audit.zipVsDir?.mismatches || []).length) errors.push('zip 自洽审计未见 46/46 逐文件一致');

const owner = readJson('回执/P-200/subagents/P206回填源级方案-20261230/p210-external-gap-owner-requests/p210-external-gap-owner-requests.json');
if (owner.summary?.externalPendingCells !== 17 || owner.summary?.pendingVerificationCells !== 17) errors.push('owner 催办单 17 格或待核数不符');
if (owner.summary?.byDimension?.today !== 5 || owner.summary?.byDimension?.evidence !== 6 || owner.summary?.byDimension?.review !== 6) errors.push('owner 催办单维度计数不符');
if (owner.ownerGroups?.length !== 4) errors.push('owner 催办单分组数非 4');

const p210 = readJson('状态/P-210.json');
if (!p210.readonlyReconcile?.ownerRequests || !fs.existsSync(rel(p210.readonlyReconcile.ownerRequests))) errors.push('P-210 readonlyReconcile.ownerRequests 缺或路径不存在');
if (!String(p210.notes || '').includes('17 格按 owner 催办单')) errors.push('P-210 notes 未记 owner 催办单');
const proposal = fs.readFileSync(rel('回执/P-200/proposals/20261230-P210六科接口缺口关闭清单.md'), 'utf8');
if (!proposal.includes('## 8. 外部 17 格按 owner 催办单')) errors.push('正式缺口清单未附第 8 节 owner 催办单');
const p200 = readJson('状态/P-200.json');
if (p200.lastReceipt !== '回执/P-200/20261230-16点冲刺收口回执.md') errors.push('P-200 lastReceipt 未指向 16 点冲刺回执');
if (!String(p200.nextAction || '').includes('16:04 冲刺已收口')) errors.push('P-200 nextAction 未记 16:04 冲刺收口');
if (!String(p200.notes || '').includes('第五十六接续十九')) errors.push('P-200 notes 未记第五十六接续十九');
const rectify = fs.readFileSync(rel('回执/P-200/20261230-P209-v5.2回件整改单-快照1530.md'), 'utf8');
if (!rectify.includes('16:17 隔离试跑补记') || !rectify.includes('补丁回件模拟全链')) errors.push('整改单未记 16:17 补丁试跑或模拟验收');

const runs = [
  ['15:10 冲刺总闸门', '回执/P-200/check-p200-sprint-20261230.mjs'],
  ['P-210 外部17格 owner 催办单', '回执/P-200/subagents/P206回填源级方案-20261230/p210-external-gap-owner-requests/check-p210-external-gap-owner-requests.mjs'],
  ['P-209 回件 zip 自洽审计', '回执/P-200/subagents/复核-P210六科首棒-20261230/p209-return-zip-audit/audit-return.mjs']
];
const results = [];
for (const [name, script] of runs) {
  const r = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8', timeout: 300000, maxBuffer: 64 * 1024 * 1024 });
  const lines = `${r.stdout || ''}${r.stderr || ''}`.trim().split(/\r?\n/).filter(Boolean);
  const tail = lines.slice(-1)[0] || '';
  results.push({ name, script, exit: r.status, tail });
  if (r.status !== 0) errors.push(`${name} FAIL exit=${r.status} (${script})`);
}

if (errors.length) {
  console.error('check-p200-sprint2-20261230: FAIL');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log('check-p200-sprint2-20261230: PASS 追加交付齐全且 3 项只读校验全 exit 0');
console.log(` - P-209 兼容补丁隔离试跑=${compat.verdict}（旧 content 44/44；正式 content 补丁前 42/2 → 补丁后 44/0；正式哈希 ${String(compat.formalAfter.aggregate).slice(0, 12)}… 前后不变）`);
console.log(` - P-209 补丁回件模拟验收=${sim.verdict}（两套 build/check exit 0、44 PASS；A/B/C/D ${Object.values(a.featureEvidence).filter(Boolean).length}/${Object.keys(a.featureEvidence).length}；qrV52=${a.qualityReviewV52?.schema}/${a.qualityReviewV52?.summary?.factChecked}/${a.qualityReviewV52?.summary?.structuralOnly}/${a.qualityReviewV52?.summary?.defects}/${a.qualityReviewV52?.twelfthBatch}）`);
console.log(` - P-210 外部催办单 17 格（今日/证据/回炉=${owner.summary.byDimension.today}/${owner.summary.byDimension.evidence}/${owner.summary.byDimension.review}），owner 分组=${owner.ownerGroups.length}，17/17 待核；zip 自洽审计=${audit.verdict}（errors=${audit.errorCount}，warnings=${audit.warningCount}）`);
for (const r of results) console.log(` - [exit ${r.exit}] ${r.name}: ${r.tail.slice(0, 220)}`);
