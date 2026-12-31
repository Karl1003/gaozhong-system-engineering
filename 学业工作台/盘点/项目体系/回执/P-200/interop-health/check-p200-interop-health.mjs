import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../../..');
const jp = path.join(here, '20261230-P200跨专题互通健康巡检.json');
const mp = path.join(here, '20261230-P200跨专题互通健康巡检.md');
const j = JSON.parse(fs.readFileSync(jp, 'utf8'));
const md = fs.readFileSync(mp, 'utf8');
let pass = 0;
let fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) { pass += 1; console.log(`PASS ${name}`); }
  else { fail += 1; console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`); }
};
const expected = [
  ['p209-collab', 'owned', 'PASS', 0],
  ['p209-patch-review', 'owned', 'PASS', 0],
  ['p209-v2split-precheck-selftest', 'owned', 'PASS', 0],
  ['topic-interop-console', 'owned', 'PASS', 0],
  ['p209-v15-v16-exam-bridge', 'owned', 'PASS', 0],
  ['p501-icd-alignment', 'owned', 'PASS', 0],
  ['p209-v7-review-bridge', 'owned', 'PASS', 0],
  ['p209-v7-review-projector-selftest', 'owned', 'PASS', 0],
  ['p209-v9-review-probe', 'owned', 'PASS', 0],
  ['p209-v10-review-probe', 'owned', 'PASS', 0],
  ['p209-v11-exam-probe', 'owned', 'PASS', 0],
  ['p209-v11-safe-projector', 'owned', 'PASS', 0],
  ['p209-v12-exam-probe', 'owned', 'PASS', 0],
  ['p209-method-cards-matrix', 'owned', 'PASS', 0],
  ['p209-p401-relation-coverage', 'owned', 'PASS', 0],
  ['p401-schema-gap-triage', 'owned', 'PASS', 0],
  ['p401-five-priority-proposal', 'owned', 'PASS', 0],
  ['p401-expansion-schema-draft', 'owned', 'PASS', 0],
  ['p401-partial-decision-sheet', 'owned', 'PASS', 0],
  ['p401-ywyy-schema-design', 'owned', 'PASS', 0],
  ['p401-ywyy-option-a-sim', 'owned', 'PASS', 0],
  ['p401-owner-decision-board', 'owned', 'PASS', 0],
  ['p301-map-exam-sections-proposal', 'owned', 'PASS', 0],
  ['p210-release-board', 'owned', 'PASS', 0],
  ['p209-adapter-selftest', 'owned', 'PASS', 0],
  ['p200-portfolio', 'owned', 'PASS', 0],
  ['p210-six-subject-acceptance', 'expected-pending', 'EXPECTED_NOT_READY', 2],
  ['p206-exam-structured', 'external-blocked', 'EXTERNAL_BLOCKED', 1],
  ['topic-interop-matrix', 'external-blocked', 'EXTERNAL_BLOCKED', 1]
];
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex');
const summaryOf = (id) => (j.results.find((r) => r.id === id) || {}).summaryLine || '';
check('schema v0.1 + generatedAt ISO', j.schema === 'shouzhong/p200/interop-health/v0.1' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\+08:00$/.test(j.generatedAt || ''), j.schema);
check('边界：只读巡检、不改专题、外部阻塞忠实标注、六科 expected pending', /只读巡检/.test(j.boundary) && /EXTERNAL_BLOCKED/.test(j.boundary) && /EXPECTED_NOT_READY/.test(j.boundary));
check('总评 OWNED_GREEN_WITH_EXTERNAL_BLOCKERS；owned 26/26、pending 1、externalBlocked 2、externalFixed 0、ownedFail 0', j.summary.overall === 'OWNED_GREEN_WITH_EXTERNAL_BLOCKERS' && j.summary.total === 29 && j.summary.ownedTotal === 26 && j.summary.ownedPass === 26 && j.summary.ownedFail === 0 && j.summary.expectedPending === 1 && j.summary.externalBlocked === 2 && j.summary.externalFixed === 0, JSON.stringify(j.summary));
check('29 项顺序/分组/实测/exit 全符合预期', j.results.length === 29 && expected.every(([id, group, observed, exit], i) => j.results[i].id === id && j.results[i].group === group && j.results[i].observed === observed && j.results[i].exit === exit && j.results[i].ok === true), JSON.stringify(j.results.map((r) => [r.id, r.observed, r.exit])));
check('所有巡检脚本存在且 sha256 与运行记录 live 一致', j.results.every((r) => fs.existsSync(path.join(root, r.script)) && sha(r.script) === r.scriptSha256));
check('owned 摘要行保留各自 PASS 计数：93/43/8+3/51/25/16/20/17/17/31/13/31/31/46/27/13/15/12/15/10/15/14/63/29/portfolio', [
  ['p209-collab', /93\/93/],
  ['p209-patch-review', /43\/43/],
  ['p209-v2split-precheck-selftest', /required=8\/8 advisory=3\/3/],
  ['topic-interop-console', /53\/53/],
  ['p209-v15-v16-exam-bridge', /44\/44/],
  ['p501-icd-alignment', /25\/25/],
  ['p209-v7-review-bridge', /16\/16/],
  ['p209-v7-review-projector-selftest', /20\/20/],
  ['p209-v9-review-probe', /17\/17/],
  ['p209-v10-review-probe', /17\/17/],
  ['p209-v11-exam-probe', /31\/31/],
  ['p209-v11-safe-projector', /13\/13/],
  ['p209-v12-exam-probe', /31\/31/],
  ['p209-method-cards-matrix', /31\/31/],
  ['p209-p401-relation-coverage', /46\/46/],
  ['p401-schema-gap-triage', /27\/27/],
  ['p401-five-priority-proposal', /13\/13/],
  ['p401-expansion-schema-draft', /15\/15/],
  ['p401-partial-decision-sheet', /12\/12/],
  ['p401-ywyy-schema-design', /15\/15/],
  ['p401-ywyy-option-a-sim', /10\/10/],
  ['p401-owner-decision-board', /15\/15/],
  ['p301-map-exam-sections-proposal', /14\/14/],
  ['p210-release-board', /63\/63/],
  ['p209-adapter-selftest', /29\/29/],
  ['p200-portfolio', /check-p200-portfolio: PASS/]
].every(([id, re]) => summaryOf(id) && re.test(summaryOf(id))), j.results.map((r) => r.summaryLine).join(' | '));
check('外部阻塞摘要行保留 P-206 59/60 与矩阵 94/96', /FAIL（通过 59 \/ 共 60，失败 1）/.test(summaryOf('p206-exam-structured')) && /FAIL 94\/96/.test(summaryOf('topic-interop-matrix')), summaryOf('p206-exam-structured') + ' | ' + summaryOf('topic-interop-matrix'));
for (const phrase of ['总评：**OWNED_GREEN_WITH_EXTERNAL_BLOCKERS**', 'owned 26/26 PASS', 'external-blocked 2', '| p209-v15-v16-exam-bridge | owned | PASS | PASS | 0 |', '| p206-exam-structured | external-blocked | EXTERNAL_BLOCKED | EXTERNAL_BLOCKED | 1 |', '| p209-p401-relation-coverage | owned | PASS | PASS | 0 |', '| p401-schema-gap-triage | owned | PASS | PASS | 0 |', '| p401-five-priority-proposal | owned | PASS | PASS | 0 |', '| p401-expansion-schema-draft | owned | PASS | PASS | 0 |', '| p401-partial-decision-sheet | owned | PASS | PASS | 0 |', '| p401-ywyy-schema-design | owned | PASS | PASS | 0 |', '| p401-ywyy-option-a-sim | owned | PASS | PASS | 0 |', '| p401-owner-decision-board | owned | PASS | PASS | 0 |', '| p301-map-exam-sections-proposal | owned | PASS | PASS | 0 |', 'run-p200-interop-health.mjs']) {
  check(`MD 含关键口径「${phrase}」`, md.includes(phrase));
}
check('MD 结果表 29 行', (md.match(/^\| (p209-|topic-interop-|p501-|p210-|p200-|p206-|p401-|p301-)/gm) || []).length === 29, String((md.match(/^\| (p209-|topic-interop-|p501-|p210-|p200-|p206-|p401-|p301-)/gm) || []).length));

console.log(`RESULT ${fail === 0 ? 'PASS' : 'FAIL'} ${pass}/${pass + fail}`);
process.exit(fail === 0 ? 0 : 1);
