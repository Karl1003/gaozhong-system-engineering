import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const jp = path.join(here, '20261230-P200-P209v12安全投影演练基线.json');
const j = JSON.parse(fs.readFileSync(jp, 'utf8'));
let pass = 0;
let fail = 0;
const check = (name, cond, detail = '') => {
  if (cond) { pass += 1; console.log(`PASS ${name}`); }
  else { fail += 1; console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`); }
};
check('schema + dryRun + today', j.schema === 'shouzhong/p200/p209-v11-safe-projection/v0.1' && j.dryRun === true && j.today === '2026-12-30');
check('verdict BLOCKED_ON_P401_RELATIONS', j.verdict === 'BLOCKED_ON_P401_RELATIONS');
check('15 客观全部拒绝：15/15 E_QUESTION_RELATION', j.objective.attempted === 15 && j.objective.adapted === 0 && j.objective.rejected === 15 && j.objective.rejectedByCode.E_QUESTION_RELATION === 15);
check('4 条主观自评仅本地', Array.isArray(j.subjectiveSelfEval.items) ? j.subjectiveSelfEval.items.length === 4 : j.subjectiveSelfEval.length === 4);
check('passed 回炉 held=1、可行动=0、tasks=0', j.review.held === 1 && j.review.actionable === 0 && j.review.projected === 0 && Array.isArray(j.review.tasks) && j.review.tasks.length === 0);
check('storageKey/examId 为 v12', j.storageKey === 'p209-v12-chem-exam-state-v1' && /p209-v12-chem-exam-20261230/.test(JSON.stringify(j)));
console.log(`RESULT ${fail === 0 ? 'PASS' : 'FAIL'} ${pass}/${pass + fail}`);
process.exit(fail === 0 ? 0 : 1);
