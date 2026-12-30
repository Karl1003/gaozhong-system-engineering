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
  ['p501-icd-alignment', 'owned', 'PASS', 0],
  ['p209-v7-review-bridge', 'owned', 'PASS', 0],
  ['p209-v7-review-projector-selftest', 'owned', 'PASS', 0],
  ['p209-v9-review-probe', 'owned', 'PASS', 0],
  ['p209-v10-review-probe', 'owned', 'PASS', 0],
  ['p209-v11-exam-probe', 'owned', 'PASS', 0],
  ['p209-v11-safe-projector', 'owned', 'PASS', 0],
  ['p209-v12-exam-probe', 'owned', 'PASS', 0],
  ['p210-release-board', 'owned', 'PASS', 0],
  ['p209-adapter-selftest', 'owned', 'PASS', 0],
  ['p200-portfolio', 'owned', 'PASS', 0],
  ['p210-six-subject-acceptance', 'expected-pending', 'EXPECTED_NOT_READY', 2],
  ['p206-exam-structured', 'external-blocked', 'EXTERNAL_BLOCKED', 1],
  ['topic-interop-matrix', 'external-blocked', 'EXTERNAL_BLOCKED', 1]
];
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex');
check('schema v0.1 + generatedAt ISO', j.schema === 'shouzhong/p200/interop-health/v0.1' && /^2026-12-30T\d{2}:\d{2}:\d{2}\+08:00$/.test(j.generatedAt || ''), j.schema);
check('边界：只读巡检、不改专题、外部阻塞忠实标注、六科 expected pending', /只读巡检/.test(j.boundary) && /EXTERNAL_BLOCKED/.test(j.boundary) && /EXPECTED_NOT_READY/.test(j.boundary));
check('总评 OWNED_GREEN_WITH_EXTERNAL_BLOCKERS；owned 15/15、pending 1、externalBlocked 2、externalFixed 0、ownedFail 0', j.summary.overall === 'OWNED_GREEN_WITH_EXTERNAL_BLOCKERS' && j.summary.total === 18 && j.summary.ownedTotal === 15 && j.summary.ownedPass === 15 && j.summary.ownedFail === 0 && j.summary.expectedPending === 1 && j.summary.externalBlocked === 2 && j.summary.externalFixed === 0, JSON.stringify(j.summary));
check('18 项顺序/分组/实测/exit 全符合预期', j.results.length === 18 && expected.every(([id, group, observed, exit], i) => j.results[i].id === id && j.results[i].group === group && j.results[i].observed === observed && j.results[i].exit === exit && j.results[i].ok === true), JSON.stringify(j.results.map((r) => [r.id, r.observed, r.exit])));
check('所有巡检脚本存在且 sha256 与运行记录 live 一致', j.results.every((r) => fs.existsSync(path.join(root, r.script)) && sha(r.script) === r.scriptSha256));
check('owned 摘要行保留各自 PASS 计数：93/43/8+3/34/25/16/20/17/17/31/13/31/63/29/portfolio', j.results.slice(0, 15).every((r) => r.summaryLine && r.summaryLine !== '' && r.summaryLine.length > 0) && /93\/93/.test(j.results[0].summaryLine) && /43\/43/.test(j.results[1].summaryLine) && /required=8\/8 advisory=3\/3/.test(j.results[2].summaryLine) && /34\/34/.test(j.results[3].summaryLine) && /25\/25/.test(j.results[4].summaryLine) && /16\/16/.test(j.results[5].summaryLine) && /20\/20/.test(j.results[6].summaryLine) && /17\/17/.test(j.results[7].summaryLine) && /17\/17/.test(j.results[8].summaryLine) && /31\/31/.test(j.results[9].summaryLine) && /13\/13/.test(j.results[10].summaryLine) && /31\/31/.test(j.results[11].summaryLine) && /63\/63/.test(j.results[12].summaryLine) && /29\/29/.test(j.results[13].summaryLine) && /check-p200-portfolio: PASS/.test(j.results[14].summaryLine), j.results.map((r) => r.summaryLine).join(' | '));
check('外部阻塞摘要行保留 P-206 59/60 与矩阵 94/96', /FAIL（通过 59 \/ 共 60，失败 1）/.test(j.results[16].summaryLine) && /FAIL 94\/96/.test(j.results[17].summaryLine), j.results[16].summaryLine + ' | ' + j.results[17].summaryLine);
for (const phrase of ['总评：**OWNED_GREEN_WITH_EXTERNAL_BLOCKERS**', 'owned 15/15 PASS', 'external-blocked 2', '| p206-exam-structured | external-blocked | EXTERNAL_BLOCKED | EXTERNAL_BLOCKED | 1 |', 'run-p200-interop-health.mjs']) {
  check(`MD 含关键口径「${phrase}」`, md.includes(phrase));
}
check('MD 结果表 18 行', (md.match(/^\| (p209-|topic-interop-|p501-|p210-|p200-|p206-)/gm) || []).length === 18, String((md.match(/^\| (p209-|topic-interop-|p501-|p210-|p200-|p206-)/gm) || []).length));

console.log(`RESULT ${fail === 0 ? 'PASS' : 'FAIL'} ${pass}/${pass + fail}`);
process.exit(fail === 0 ? 0 : 1);
