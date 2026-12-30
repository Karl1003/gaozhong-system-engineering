import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { extractP209V11Drafts, makePendingReviewTask } from './extract-p209-v11-drafts.mjs';
import { projectV11ExamSafe, loadStateForProjection, SCHEMA } from './project-v11-safe.mjs';
import { projectP209ReviewTask, validateP203Event } from '../p209-interface-adapter/adapter-p209-interface.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(here, '..', '..', '..');
const v11 = path.join(project, '回执', 'P-209', '隔离试跑', 'v11-生物22题整卷闭环');
const evidencePath = path.join(v11, 'evidence', 'runtime-evidence.json');
const questionsPath = path.join(v11, 'questions.json');

const evidence = JSON.parse(fs.readFileSync(evidencePath, 'utf8'));
const state = loadStateForProjection(evidence);
const questions = JSON.parse(fs.readFileSync(questionsPath, 'utf8'));
const extracted = extractP209V11Drafts({ state, questions: questions.questions });

let pass = 0;
let total = 0;
const failures = [];
function check(name, cond, detail = '') {
  total += 1;
  if (cond) { pass += 1; console.log(`PASS ${name}`); }
  else { failures.push(name); console.log(`FAIL ${name} :: ${detail}`); }
}

const sw01 = 'GK2026-SW-01';
const swFixture = {
  [sw01]: { subject: 'SW', secId: 'FIXTURE-SW-01-SEC', unitId: 'FIXTURE-SW-01-UNIT', typeId: 'FIXTURE-SW-01-TYPE', level: 'A' }
};
const allFixture = {};
for (const d of extracted.objectiveDrafts) {
  const qid = d.refs.questionId;
  allFixture[qid] = { subject: 'SW', secId: `FIXTURE-${qid}-SEC`, unitId: `FIXTURE-${qid}-UNIT`, typeId: `FIXTURE-${qid}-TYPE`, level: 'A' };
}

const r0 = projectV11ExamSafe({ state, questions, questionRelations: {}, today: '2026-12-30', sessionId: 'dry-session', eventIdPrefix: 'dry' });
check('schema/boundary/dryRun', r0.schema === SCHEMA && /不写 P-203\/P-204\/P-201/.test(r0.boundary) && r0.dryRun === true);
check('空关系：18 条客观全部 E_QUESTION_RELATION，verdict=BLOCKED_ON_P401_RELATIONS', r0.verdict === 'BLOCKED_ON_P401_RELATIONS' && r0.objective.attempted === 18 && r0.objective.adapted === 0 && r0.objective.rejected === 18 && r0.objective.rejectedByCode.E_QUESTION_RELATION === 18);
check('4 条主观自评只留本地、p203Eligible=0', r0.subjectiveSelfEval.count === 4 && r0.subjectiveSelfEval.p203Eligible === 0 && r0.subjectiveSelfEval.items.every((i) => i.evidenceMode === 'self' && i.p203Eligible === false && i.self === true));
check('已 passed 回炉 held=1、actionable=0、projected=0', r0.review.actionable === 0 && r0.review.held === 1 && r0.review.projected === 0 && r0.review.heldReasons[0].heldReason === 'passed_review_must_not_requeue');
check('整卷本地快照保留 34/36 与唯一错题 SW-01', r0.localOnlyAttempt.objectiveScore === 34 && r0.localOnlyAttempt.objectiveMax === 36 && r0.localOnlyAttempt.wrongIds.length === 1 && r0.localOnlyAttempt.wrongIds[0] === sw01);

const r1 = projectV11ExamSafe({ state, questions, questionRelations: swFixture, today: '2026-12-30', sessionId: 'dry-session', eventIdPrefix: 'dry' });
const swEvent = r1.objective.events[0];
check('SW-01 单条 fixture：1/18 适配，17/18 E_QUESTION_RELATION', r1.objective.adapted === 1 && r1.objective.rejected === 17 && swEvent?.questionId === sw01 && swEvent?.event?.id === `dry-01-${sw01}`);
check('SW-01 事件 refs/value 正确、score 只在 localOnly=0/2、P-203 校验通过', swEvent?.event?.refs?.subject === 'SW' && swEvent.event.refs.secId === 'FIXTURE-SW-01-SEC' && swEvent.event.refs.evidenceMode === 'auto' && swEvent.event.value.gradedBy === 'auto' && swEvent.event.value.correct === false && swEvent.event.value.result === 'wrong' && !('score' in swEvent.event.value) && swEvent.localOnly.score === 0 && swEvent.localOnly.maxScore === 2 && swEvent.localOnly.examId === 'p209-v11-bio-exam-20261230' && swEvent.droppedUnregistered.includes('value.score') && validateP203Event(swEvent.event).ok === true);

const rAll = projectV11ExamSafe({ state, questions, questionRelations: allFixture, today: '2026-12-30', sessionId: 'dry-session', eventIdPrefix: 'dry' });
const ids = rAll.objective.events.map((e) => e.event.id);
check('18 条全 fixture：18/18 适配、verdict=OBJECTIVE_PROJECTION_OK、id 唯一且全部过 P-203 校验', rAll.verdict === 'OBJECTIVE_PROJECTION_OK' && rAll.objective.adapted === 18 && rAll.objective.rejected === 0 && new Set(ids).size === 18 && rAll.objective.events.every((e) => e.event.sessionId === 'dry-session' && validateP203Event(e.event).ok === true));

let rawPassedCode = null;
try { projectP209ReviewTask(state.reviewTask, { today: '2026-12-30', questionRelations: allFixture }); } catch (e) { rawPassedCode = e.code; }
check('适配器对原始 passed 任务抛 E_REVIEW_STATUS', rawPassedCode === 'E_REVIEW_STATUS');
check('全关系下 passed 任务仍不投影（held=1/projected=0）', rAll.review.actionable === 0 && rAll.review.held === 1 && rAll.review.projected === 0);

const pendingState = { ...state, reviewTask: makePendingReviewTask(state.reviewTask) };
const rPending = projectV11ExamSafe({ state: pendingState, questions, questionRelations: allFixture, today: '2026-12-30', sessionId: 'dry-session', eventIdPrefix: 'dry' });
check('pending 形状：actionable=1、held=0、projected>=1 且为 P-204 relearn + P-201 R2/dueQueue', rPending.review.actionable === 1 && rPending.review.held === 0 && rPending.review.projected >= 1 && rPending.review.tasks[0].p204Task.due === '2026-12-30' && rPending.review.tasks[0].p204Task.source === 'relearn' && rPending.review.tasks[0].p204Task.reasonCode === 'R2_RELEARN' && rPending.review.tasks[0].p201Item.reasonCode === 'R2' && rPending.review.tasks[0].p201Item.source === 'dueQueue' && rPending.review.rejected.length === 0);

let todayCode = null;
try { projectV11ExamSafe({ state, questions, questionRelations: {}, today: '2026/12/30' }); } catch (e) { todayCode = e.code; }
check('today 非法抛 E_TODAY', todayCode === 'E_TODAY');

const cli = spawnSync(process.execPath, [path.join(here, 'project-v11-safe.mjs'), '--state', evidencePath, '--questions', questionsPath, '--today', '2026-12-30'], { cwd: project, encoding: 'utf8' });
check('CLI 只读跑 live v11：exit 0、verdict=BLOCKED_ON_P401_RELATIONS、0/18、held=1', cli.status === 0 && /V11_SAFE_PROJECTION verdict=BLOCKED_ON_P401_RELATIONS objective=0\/18 rejected=18 reviewActionable=0 reviewHeld=1/.test(cli.stdout), `${cli.status} ${cli.stdout} ${cli.stderr}`);

console.log(`RESULT ${failures.length === 0 ? 'PASS' : 'FAIL'} ${pass}/${total}`);
if (failures.length > 0) process.exitCode = 1;
