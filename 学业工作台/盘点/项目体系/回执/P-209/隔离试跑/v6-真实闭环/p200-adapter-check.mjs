import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateP203Event,
  adaptAttemptToP203,
  projectP209ReviewTask,
  AdapterError
} from '../../../P-200/p209-interface-adapter/adapter-p209-interface.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const qpack = read(path.join(here, 'questions.json'));
const runtime = read(path.join(here, 'evidence/runtime-evidence.json'));
const wrongIds = runtime.dom?.result?.wrongItems ?? runtime.result?.wrongItems ?? [];
const objective = qpack.questions.filter(q => q.kind !== 'subjective');
const assertions = [];
const add = (label, cond, observed) => assertions.push({ label, ok: Boolean(cond), observed });

// fixture-only：与 P-200 参考适配器自检相同的 3 条占位题关系，不是 P-401 正式题关系。
const fixtureRelations = {
  'GK2026-SX-03': { questionId: 'GK2026-SX-03', subject: 'SX', secId: 'SX-4-4', typeId: 'SX-4-4-T1', level: 'A', unitId: 'SX-4-4' },
  'GK2026-SX-04': { questionId: 'GK2026-SX-04', subject: 'SX', secId: 'SX-4-5', typeId: 'SX-4-5-T1', level: 'A', unitId: 'SX-4-5' },
  'GK2026-SX-05': { questionId: 'GK2026-SX-05', subject: 'SX', secId: 'SX-4-5', typeId: 'SX-4-5-T2', level: 'B', unitId: 'SX-4-5' }
};
const AT = '2026-12-30T20:30:00+08:00';
const SESSION = 'sess_p209_v6_20261230';

const adapted = [];
const rejected = [];
let seq = 0;
for (const q of objective) {
  const correct = !wrongIds.includes(q.id);
  const draft = {
    kind: 'quiz_attempt',
    evidenceMode: 'auto',
    refs: { questionId: q.id, examId: 'GK2026-SX' },
    value: { self: false, correct, result: correct ? 'correct' : 'wrong', score: correct ? q.maxScore : 0, maxScore: q.maxScore },
    at: AT
  };
  const hasFixtureRelation = Boolean(fixtureRelations[q.id]);
  const context = {
    id: 'evt_v6_' + String(++seq).padStart(4, '0'),
    sessionId: SESSION,
    questionRelations: hasFixtureRelation ? fixtureRelations : {},
    response: q.answer,
    answerRuleVersion: q.type === '多选题' ? 'multi-partial-v1' : q.type === '填空题' ? 'fill-normalized-v1' : 'single-exact-v1'
  };
  if (hasFixtureRelation) {
    const out = adaptAttemptToP203(draft, context);
    const check = validateP203Event(out.event);
    adapted.push({ questionId: q.id, correct, out, valid: check.ok, errors: check.errors });
  } else {
    try {
      adaptAttemptToP203(draft, context);
      rejected.push({ questionId: q.id, expected: 'E_QUESTION_RELATION', observed: 'NO_ERROR' });
    } catch (e) {
      rejected.push({ questionId: q.id, expected: 'E_QUESTION_RELATION', observed: e instanceof AdapterError ? e.code : String(e) });
    }
  }
}

add('v6 客观题共 8 题', objective.length === 8, objective.length);
add('v6 运行时错题读自 evidence/runtime-evidence.json 且为 GK2026-SX-03', wrongIds.length === 1 && wrongIds[0] === 'GK2026-SX-03', wrongIds);
add('3 条 fixture 题关系全部适配并通过 validateP203Event', adapted.length === 3 && adapted.every(a => a.valid && a.errors.length === 0), adapted.map(a => ({ id: a.questionId, valid: a.valid, errors: a.errors })));
add('3 条适配事件信封六键齐全且无顶层 evidenceMode/at', adapted.every(a => JSON.stringify(Object.keys(a.out.event)) === JSON.stringify(['id', 'ts', 'kind', 'refs', 'value', 'sessionId']) && !('evidenceMode' in a.out.event) && !('at' in a.out.event)), adapted.map(a => Object.keys(a.out.event)));
add('3 条适配事件 refs.evidenceMode=auto 且 refs 含 subject/secId/typeId/level/unitId', adapted.every(a => a.out.event.refs.evidenceMode === 'auto' && a.out.event.refs.subject === 'SX' && a.out.event.refs.secId && a.out.event.refs.typeId && a.out.event.refs.unitId && a.out.event.refs.level), adapted.map(a => a.out.event.refs));
add('3 条适配事件 value.mode=practice/self=false/result 与 correct 一致', adapted.every(a => a.out.event.value.mode === 'practice' && a.out.event.value.self === false && (a.out.event.value.result === 'correct') === a.out.event.value.correct), adapted.map(a => a.out.event.value));
add('未登记 examId/score/maxScore 仅进 localOnly，不进 canonical 事件体', adapted.every(a => a.out.localOnly.examId === 'GK2026-SX' && typeof a.out.localOnly.score === 'number' && !('examId' in a.out.event.refs) && !('score' in a.out.event.value) && !('maxScore' in a.out.event.value)), adapted.map(a => ({ id: a.questionId, localOnly: a.out.localOnly })));
add('无 P-401 正式题关系的 5 题全部以 E_QUESTION_RELATION 拒绝，不伪造字段', rejected.length === 5 && rejected.every(r => r.observed === 'E_QUESTION_RELATION'), rejected);

const localTask = {
  id: 'p209-v6-review-2026-12-31',
  dueDate: '2026-12-31',
  questionIds: wrongIds,
  reasonCode: 'R2_RELEARN',
  source: 'p209-v6-exam',
  status: 'pending',
  passedAt: null,
  nextDue: null
};
const projected = projectP209ReviewTask(localTask, { today: '2026-12-31', questionRelations: fixtureRelations, href: 'index.html#relearn' });
add('v6 本地 reviewTask 投影为 1 个 P-204 单元任务 SX-4-4-relearn', projected.tasks.length === 1 && projected.tasks[0].p204Task.taskId === 'SX-4-4-relearn', projected.tasks.map(t => t.p204Task.taskId));
add('P-201 投影 reasonCode=R2/source=dueQueue 且不带本地字段', projected.tasks[0].p201Item.reasonCode === 'R2' && projected.tasks[0].p201Item.source === 'dueQueue' && !('questionIds' in projected.tasks[0].p201Item) && !('status' in projected.tasks[0].p201Item), projected.tasks[0].p201Item);
add('本地 source=p209-v6-exam 只留 localOnly，不泄漏到 P-204/P-201', projected.localOnly.source === 'p209-v6-exam' && projected.tasks[0].p204Task.source === 'relearn' && projected.tasks[0].p201Item.source === 'dueQueue', { local: projected.localOnly.source, p204: projected.tasks[0].p204Task.source, p201: projected.tasks[0].p201Item.source });
add('P-204 任务 status/nextDue/dueDate 不外写；due=today', !('status' in projected.tasks[0].p204Task) && !('nextDue' in projected.tasks[0].p204Task) && !('dueDate' in projected.tasks[0].p204Task) && projected.tasks[0].p204Task.due === '2026-12-31', projected.tasks[0].p204Task);

const failed = assertions.filter(a => !a.ok);
const report = {
  schema: 'p209/v6-p200-adapter-check/v0.1',
  generatedAt: '2026-12-30T20:55:00+08:00',
  adapterSchemaPath: '回执/P-200/p209-interface-adapter/adapter-p209-interface.mjs',
  fixtureNotice: 'fixture-only：fixtureRelations 沿用 P-200 参考适配器自检占位（仅 GK2026-SX-03/04/05），不是 P-401 正式题关系；未给关系的题一律要求拒绝，不伪造。',
  source: { questions: 'v6-真实闭环/questions.json', runtime: 'v6-真实闭环/evidence/runtime-evidence.json' },
  objectiveCount: objective.length,
  wrongIds,
  adapted: adapted.map(a => ({ questionId: a.questionId, correct: a.correct, event: a.out.event, localOnly: a.out.localOnly, droppedUnregistered: a.out.droppedUnregistered, pendingRegistrationUsed: a.out.pendingRegistrationUsed })),
  rejected,
  reviewProjection: projected,
  assertions,
  passed: assertions.length - failed.length,
  total: assertions.length,
  verdict: failed.length === 0 ? 'P209_V6_P200_ADAPTER_PASS' : 'P209_V6_P200_ADAPTER_FAIL'
};
fs.writeFileSync(path.join(here, 'evidence/p200-adapter-check.json'), JSON.stringify(report, null, 2) + '\n');
for (const a of assertions) console.log(`${a.ok ? 'PASS' : 'FAIL'} ${a.label}`);
console.log(`RESULT ${report.verdict} ${report.passed}/${report.total}`);
process.exit(failed.length === 0 ? 0 : 1);
