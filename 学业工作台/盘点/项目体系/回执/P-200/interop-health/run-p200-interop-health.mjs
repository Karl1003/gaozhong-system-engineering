import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../..');
export const SCHEMA = 'shouzhong/p200/interop-health/v0.1';
const BASE = '学业工作台/盘点/项目体系/回执';
const OUT_JSON = '20261230-P200跨专题互通健康巡检.json';
const OUT_MD = '20261230-P200跨专题互通健康巡检.md';
const cstNow = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 19) + '+08:00';

const items = [
  { id: 'p209-collab', group: 'owned', script: BASE + '/P-200/p209-collab/check-p200-p209-collab.mjs', expected: 'PASS', re: /RESULT PASS 93\/93/ },
  { id: 'p209-patch-review', group: 'owned', script: BASE + '/P-200/p209-patch-review/check-p200-p209-v2split-patch-review.mjs', expected: 'PASS', re: /RESULT PASS 43\/43/ },
  { id: 'p209-v2split-precheck-selftest', group: 'owned', script: BASE + '/P-200/p209-patch-review/precheck-p200-p209-v2split-patch.mjs', args: ['--selftest'], expected: 'PASS', re: /SELFTEST READY_FOR_REVIEW required=8\/8 advisory=3\/3/ },
  { id: 'topic-interop-console', group: 'owned', script: BASE + '/P-200/topic-interop-console/check-p200-topic-interop-console.mjs', expected: 'PASS', re: /RESULT PASS 54\/54/ },
  { id: 'p209-v15-v16-exam-bridge', group: 'owned', script: BASE + '/P-200/p209-v15-v16-exam-bridge/check-p200-p209-v15-v16-exam.mjs', expected: 'PASS', re: /RESULT PASS 44\/44/ },
  { id: 'p501-icd-alignment', group: 'owned', script: BASE + '/P-200/p501-icd-alignment/check-p200-p501-icd-alignment.mjs', expected: 'PASS', re: /RESULT PASS 25\/25/ },
  { id: 'p209-v7-review-bridge', group: 'owned', script: BASE + '/P-200/p209-v7-review-bridge/check-p200-p209-v7-review.mjs', expected: 'PASS', re: /RESULT PASS 16\/16/ },
  { id: 'p209-v7-review-projector-selftest', group: 'owned', script: BASE + '/P-200/p209-v7-review-bridge/selftest-v7-review-projector.mjs', expected: 'PASS', re: /RESULT PASS 20\/20/ },
  { id: 'p209-v9-review-probe', group: 'owned', script: BASE + '/P-200/p209-v7-review-bridge/check-p200-p209-v9-review.mjs', expected: 'PASS', re: /RESULT PASS 17\/17/ },
  { id: 'p209-v10-review-probe', group: 'owned', script: BASE + '/P-200/p209-v7-review-bridge/check-p200-p209-v10-review.mjs', expected: 'PASS', re: /RESULT PASS 17\/17/ },
  { id: 'p209-v11-exam-probe', group: 'owned', script: BASE + '/P-200/p209-v11-exam-bridge/check-p200-p209-v11-exam.mjs', expected: 'PASS', re: /RESULT PASS 31\/31/ },
  { id: 'p209-v11-safe-projector', group: 'owned', script: BASE + '/P-200/p209-v11-exam-bridge/check-project-v11-safe.mjs', expected: 'PASS', re: /RESULT PASS 13\/13/ },
  { id: 'p209-v12-exam-probe', group: 'owned', script: BASE + '/P-200/p209-v12-exam-bridge/check-p200-p209-v12-exam.mjs', expected: 'PASS', re: /RESULT PASS 31\/31/ },
  { id: 'p209-method-cards-matrix', group: 'owned', script: BASE + '/P-200/p209-method-cards-bridge/check-p200-p209-method-cards-matrix.mjs', expected: 'PASS', re: /RESULT PASS 31\/31/ },
  { id: 'p209-p401-relation-coverage', group: 'owned', script: BASE + '/P-200/p209-p401-relation-coverage/check-p200-p209-p401-relation-coverage.mjs', expected: 'PASS', re: /RESULT PASS 46\/46/ },
  { id: 'p401-schema-gap-triage', group: 'owned', script: BASE + '/P-200/p401-schema-gap-triage/check-p200-p401-schema-gap-triage.mjs', expected: 'PASS', re: /RESULT PASS 27\/27/ },
  { id: 'p401-five-priority-proposal', group: 'owned', script: BASE + '/P-200/p401-schema-gap-triage/check-p200-p401-five-priority-proposal.mjs', expected: 'PASS', re: /RESULT PASS 13\/13/ },
  { id: 'p401-expansion-schema-draft', group: 'owned', script: BASE + '/P-200/p401-schema-gap-triage/check-p200-p401-expansion-schema-draft.mjs', expected: 'PASS', re: /RESULT PASS 15\/15/ },
  { id: 'p401-partial-decision-sheet', group: 'owned', script: BASE + '/P-200/p401-schema-gap-triage/check-p200-p401-partial-decision-sheet.mjs', expected: 'PASS', re: /RESULT PASS 12\/12/ },
  { id: 'p401-ywyy-schema-design', group: 'owned', script: BASE + '/P-200/p401-schema-gap-triage/check-p200-p401-ywyy-schema-design.mjs', expected: 'PASS', re: /CHECK PASS 15\/15/ },
  { id: 'p401-ywyy-option-a-sim', group: 'owned', script: BASE + '/P-200/p401-schema-gap-triage/check-p200-p401-ywyy-option-a-simulation.mjs', expected: 'PASS', re: /CHECK PASS 10\/10/ },
  { id: 'p401-owner-decision-board', group: 'owned', script: BASE + '/P-200/p401-schema-gap-triage/check-p200-p401-owner-decision-board.mjs', expected: 'PASS', re: /CHECK PASS 15\/15/ },
  { id: 'p301-map-exam-sections-proposal', group: 'owned', script: BASE + '/P-200/p401-schema-gap-triage/check-p200-p301-map-exam-sections-proposal.mjs', expected: 'PASS', re: /RESULT PASS 14\/14/ },
  { id: 'p210-release-board', group: 'owned', script: BASE + '/P-200/p210-release-board/check-p210-release-board.mjs', expected: 'PASS', re: /PASS 63\/63/ },
  { id: 'p209-adapter-selftest', group: 'owned', script: BASE + '/P-200/p209-interface-adapter/selftest-p209-adapter.mjs', expected: 'PASS', re: /RESULT PASS 29\/29/ },
  { id: 'p200-portfolio', group: 'owned', script: BASE + '/P-200/check-p200-portfolio.mjs', expected: 'PASS', re: /check-p200-portfolio: PASS/ },
  { id: 'p210-six-subject-acceptance', group: 'expected-pending', script: BASE + '/P-200/p210-acceptance-gate/check-p210-six-subject-acceptance.mjs', expected: 'EXPECTED_NOT_READY' },
  { id: 'p206-exam-structured', group: 'external-blocked', script: BASE + '/P-206/check-exam-structured.mjs', expected: 'EXTERNAL_BLOCKED', re: /FAIL（通过 59 \/ 共 60，失败 1）/ },
  { id: 'topic-interop-matrix', group: 'external-blocked', script: BASE + '/P-200/topic-interop-matrix/check-p200-topic-interop-matrix.mjs', expected: 'EXTERNAL_BLOCKED', re: /FAIL 94\/96/ }
];

function hashScript(relScript) {
  const p = path.join(root, relScript);
  return fs.existsSync(p) ? crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') : null;
}

function runItem(item) {
  const start = Date.now();
  const r = spawnSync(process.execPath, [path.join(root, item.script), ...(item.args || [])], { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  const stdout = r.stdout || '';
  const stderr = r.stderr || '';
  const lastLine = (stdout.trim().split(/\r?\n/).filter(Boolean).pop() || stderr.trim().split(/\r?\n/).filter(Boolean).pop() || '');
  const allLines = (stdout + '\n' + stderr).split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
  const matchedLine = item.re ? (allLines.find((l) => item.re.test(l)) || '') : '';
  const exit = r.status;
  let observed = 'UNKNOWN';
  if (item.group === 'owned') observed = exit === 0 && (!item.re || item.re.test(stdout + stderr)) ? 'PASS' : 'FAIL';
  else if (item.group === 'expected-pending') observed = exit === 2 ? 'EXPECTED_NOT_READY' : (exit === 0 ? 'CHANGED_READY' : 'UNEXPECTED');
  else if (item.group === 'external-blocked') observed = exit !== 0 && (!item.re || item.re.test(stdout + stderr)) ? 'EXTERNAL_BLOCKED' : (exit === 0 ? 'EXTERNAL_FIXED' : 'UNEXPECTED');
  return { id: item.id, group: item.group, script: item.script, args: item.args || [], expected: item.expected, observed, exit, ok: observed === item.expected, ms: Date.now() - start, lastLine: lastLine.slice(0, 300), summaryLine: (matchedLine || lastLine).slice(0, 300), scriptSha256: hashScript(item.script) };
}

const results = items.map(runItem);
const owned = results.filter((x) => x.group === 'owned');
const pending = results.filter((x) => x.group === 'expected-pending');
const external = results.filter((x) => x.group === 'external-blocked');
const output = {
  schema: SCHEMA,
  generatedAt: cstNow(),
  title: '2026-12-30 P-200 跨专题互通健康巡检（单命令）',
  boundary: '只读巡检：只运行检查脚本/自测；不改各专题正式状态/回执/产品；P-206 与矩阵为外部阻塞如实标 EXTERNAL_BLOCKED，不算 P-200 失败；六科验收为 EXPECTED_NOT_READY（0/6 待落卡）',
  summary: {
    total: results.length,
    ownedTotal: owned.length,
    ownedPass: owned.filter((x) => x.observed === 'PASS').length,
    ownedFail: owned.filter((x) => x.observed !== 'PASS').length,
    expectedPending: pending.filter((x) => x.observed === 'EXPECTED_NOT_READY').length,
    externalBlocked: external.filter((x) => x.observed === 'EXTERNAL_BLOCKED').length,
    externalFixed: external.filter((x) => x.observed === 'EXTERNAL_FIXED').length,
    overall: owned.every((x) => x.observed === 'PASS') ? (external.some((x) => x.observed === 'EXTERNAL_BLOCKED') ? 'OWNED_GREEN_WITH_EXTERNAL_BLOCKERS' : 'OWNED_GREEN') : 'OWNED_RED'
  },
  results
};

function renderMd(o) {
  const lines = [];
  lines.push(`# ${o.title}`);
  lines.push('');
  lines.push(`- 生成：${o.generatedAt}（Asia/Shanghai）；总评：**${o.summary.overall}**`);
  lines.push(`- 计数：owned ${o.summary.ownedPass}/${o.summary.ownedTotal} PASS；expected-pending ${o.summary.expectedPending}；external-blocked ${o.summary.externalBlocked}（external-fixed ${o.summary.externalFixed}）`);
  lines.push(`- ${o.boundary}`);
  lines.push('');
  lines.push('| 项 | 分组 | 期望 | 实测 | exit | 耗时ms | 末行 |');
  lines.push('| --- | --- | --- | --- | ---: | ---: | --- |');
  for (const r of o.results) lines.push(`| ${r.id} | ${r.group} | ${r.expected} | ${r.observed} | ${r.exit} | ${r.ms} | ${r.summaryLine.replace(/\|/g, '\\|')} |`);
  lines.push('');
  lines.push('## 使用');
  lines.push('');
  lines.push('- 单命令：`node 学业工作台/盘点/项目体系/回执/P-200/interop-health/run-p200-interop-health.mjs`');
  lines.push('- 只读巡检，不替代各专项正式验收；出现 owned FAIL 时先修对应 P-200 产物，再提交本轮回执。');
  lines.push('');
  return lines.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(here, OUT_JSON), JSON.stringify(output, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(here, OUT_MD), renderMd(output), 'utf8');
  console.log(`HEALTH ${output.summary.overall} owned=${output.summary.ownedPass}/${output.summary.ownedTotal} pending=${output.summary.expectedPending} externalBlocked=${output.summary.externalBlocked} externalFixed=${output.summary.externalFixed}`);
  for (const r of output.results) console.log(`${r.ok ? 'OK' : 'DIFF'} ${r.id} ${r.observed} exit=${r.exit}`);
  process.exit(output.summary.ownedFail === 0 ? 0 : 1);
}
