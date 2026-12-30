import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SCHEMA,
  ENVELOPE_KEYS,
  AdapterError,
  validateP203Event,
  adaptAttemptToP203,
  groupWrongQuestionsByUnit,
  toP204RelearnTask,
  toP201TodayPlanItem,
  projectP209ReviewTask
} from './adapter-p209-interface.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const results = [];
let passed = 0;
let failed = 0;
const test = (label, fn) => {
  try {
    fn();
    passed += 1;
    results.push({ label, ok: true });
    console.log(`PASS ${label}`);
  } catch (e) {
    failed += 1;
    results.push({ label, ok: false, error: `${e.code || ''} ${e.message}`.trim() });
    console.log(`FAIL ${label} | ${e.code || ''} ${e.message}`);
  }
};
const eq = (a, b, msg = '') => {
  const sa = JSON.stringify(a);
  const sb = JSON.stringify(b);
  if (sa !== sb) throw new Error(`${msg} 期望 ${sb}，实际 ${sa}`);
};
const ok = (cond, msg) => {
  if (!cond) throw new Error(msg || '断言失败');
};
const expectCode = (fn, code) => {
  try {
    fn();
  } catch (e) {
    if (e.code !== code) throw new Error(`期望错误码 ${code}，实际 ${e.code || ''} ${e.message}`);
    return;
  }
  throw new Error(`期望抛出 ${code}，实际未抛错`);
};

const fixtureRelations = {
  'GK2026-SX-03': { questionId: 'GK2026-SX-03', subject: 'SX', secId: 'SX-4-4', typeId: 'SX-4-4-T1', level: 'A', unitId: 'SX-4-4' },
  'GK2026-SX-04': { questionId: 'GK2026-SX-04', subject: 'SX', secId: 'SX-4-5', typeId: 'SX-4-5-T1', level: 'A', unitId: 'SX-4-5' },
  'GK2026-SX-05': { questionId: 'GK2026-SX-05', subject: 'SX', secId: 'SX-4-5', typeId: 'SX-4-5-T2', level: 'B', unitId: 'SX-4-5' }
};
const draft = {
  kind: 'quiz_attempt',
  evidenceMode: 'auto',
  value: { self: false, correct: false, score: 36, maxScore: 41 },
  refs: { questionId: 'GK2026-SX-03', examId: 'GK2026-SX' },
  at: '2026-12-30T20:30:00+08:00'
};
const ctx = {
  id: 'evt_fixture_0001',
  sessionId: 'sess_fixture_0001',
  questionRelations: fixtureRelations,
  response: 'A',
  answerRuleVersion: 'single-choice-v1'
};
const out = adaptAttemptToP203(draft, ctx);

test('适配输出 kind=quiz_attempt', () => eq(out.event.kind, 'quiz_attempt'));
test('适配输出信封六键齐全且顺序固定', () => eq(Object.keys(out.event), ENVELOPE_KEYS));
test('顶层 at 映射为信封 ts', () => eq(out.event.ts, '2026-12-30T20:30:00+08:00'));
test('顶层 evidenceMode 迁入 refs.evidenceMode=auto 且顶层不再保留', () => {
  eq(out.event.refs.evidenceMode, 'auto');
  ok(!('evidenceMode' in out.event), '顶层不应有 evidenceMode');
  ok(!('at' in out.event), '顶层不应有 at');
});
test('refs 派生字段来自 P-401 题关系（subject/secId/typeId/level/unitId）', () => {
  eq(out.event.refs.questionId, 'GK2026-SX-03');
  eq(out.event.refs.subject, 'SX');
  eq(out.event.refs.secId, 'SX-4-4');
  eq(out.event.refs.typeId, 'SX-4-4-T1');
  eq(out.event.refs.level, 'A');
  eq(out.event.refs.unitId, 'SX-4-4');
});
test('value 补齐 mode/self/correct/result 且一致', () => {
  eq(out.event.value.mode, 'practice');
  eq(out.event.value.self, false);
  eq(out.event.value.correct, false);
  eq(out.event.value.result, 'wrong');
});
test('value 带 gradedBy/response/answerRuleVersion', () => {
  eq(out.event.value.gradedBy, 'auto');
  eq(out.event.value.response, 'A');
  eq(out.event.value.answerRuleVersion, 'single-choice-v1');
});
test('未登记 examId/score/maxScore 留在 localOnly，不进 canonical 事件体', () => {
  eq(out.localOnly.examId, 'GK2026-SX');
  eq(out.localOnly.score, 36);
  eq(out.localOnly.maxScore, 41);
  ok(!('examId' in out.event.refs), 'event.refs 不应含 examId');
  ok(!('score' in out.event.value), 'event.value 不应含 score');
  ok(!('maxScore' in out.event.value), 'event.value 不应含 maxScore');
});
test('适配结果通过 validateP203Event', () => eq(validateP203Event(out.event).ok, true));
test('旧 P-209 草约直接过校验会被拒绝并指出缺字段/错位', () => {
  const v = validateP203Event({ ...draft });
  eq(v.ok, false);
  for (const code of ['E_MISSING_TS', 'E_MISSING_ID', 'E_REF_EVIDENCEMODE', 'E_TOP_LEVEL_EVIDENCEMODE', 'E_TOP_LEVEL_AT', 'E_VALUE_RESULT', 'E_VALUE_MODE']) {
    ok(v.errors.includes(code), `应包含 ${code}，实际 ${v.errors.join(',')}`);
  }
});
test('校验器拒绝 correct/result 矛盾', () => {
  const bad = structuredClone(out.event);
  bad.value.correct = true;
  bad.value.result = 'wrong';
  ok(validateP203Event(bad).errors.includes('E_VALUE_CONSISTENCY'));
});
test('校验器拒绝 evidenceMode 非 auto', () => {
  const bad = structuredClone(out.event);
  bad.refs.evidenceMode = 'self';
  ok(validateP203Event(bad).errors.includes('E_REF_EVIDENCEMODE'));
});
test('适配器拒绝缺题关系（不伪造 secId/typeId）', () => {
  expectCode(() => adaptAttemptToP203(draft, { ...ctx, questionRelations: {} }), 'E_QUESTION_RELATION');
});
test('适配器拒绝 value.self=true', () => {
  expectCode(() => adaptAttemptToP203({ ...draft, value: { ...draft.value, self: true } }, ctx), 'E_SELF_FALSE');
});
test('适配器拒绝 evidenceMode=self 自评事件', () => {
  expectCode(() => adaptAttemptToP203({ ...draft, evidenceMode: 'self' }, ctx), 'E_SELF_EVENT_NOT_SUPPORTED');
});
test('适配器拒绝非 quiz_attempt kind', () => {
  expectCode(() => adaptAttemptToP203({ ...draft, kind: 'objective_attempt' }, ctx), 'E_KIND');
});
test('适配器拒绝缺 id/sessionId 上下文', () => {
  expectCode(() => adaptAttemptToP203(draft, { ...ctx, id: '' }), 'E_ID');
  expectCode(() => adaptAttemptToP203(draft, { ...ctx, sessionId: '' }), 'E_SESSION');
});
test('适配器拒绝非法时间 at', () => {
  expectCode(() => adaptAttemptToP203({ ...draft, at: '2026-12-30 20:30' }, ctx), 'E_TS');
});
test('整卷错题按 unitId 分组并去重（2 单元 3 题）', () => {
  const groups = groupWrongQuestionsByUnit({ wrongQuestionIds: ['GK2026-SX-03', 'GK2026-SX-04', 'GK2026-SX-04', 'GK2026-SX-05'], questionRelations: fixtureRelations });
  eq(groups, [
    { unitId: 'SX-4-4', questionIds: ['GK2026-SX-03'] },
    { unitId: 'SX-4-5', questionIds: ['GK2026-SX-04', 'GK2026-SX-05'] }
  ]);
});
test('P-204 relearnTask 字段与 P-204 候选一致（1 题）', () => {
  const task = toP204RelearnTask({ unitId: 'SX-4-4', pendingQuestionIds: ['GK2026-SX-03'], today: '2026-12-31', href: 'index.html#relearn' });
  eq(task, {
    taskId: 'SX-4-4-relearn',
    unitId: 'SX-4-4',
    kind: 'relearn',
    reasonCode: 'R2_RELEARN',
    reasonLabel: '错题回炉',
    title: '回炉：重做 1 道客观错题（自动判分）',
    shortTitle: '错题回炉',
    minutes: 5,
    questionIds: ['GK2026-SX-03'],
    source: 'relearn',
    due: '2026-12-31',
    href: 'index.html#relearn'
  });
});
test('P-204 minutes 公式 min(20, n×3) 与空题返 null', () => {
  eq(toP204RelearnTask({ unitId: 'U', pendingQuestionIds: ['a', 'b'], today: '2026-12-31' }).minutes, 6);
  eq(toP204RelearnTask({ unitId: 'U', pendingQuestionIds: Array.from({ length: 10 }, (_, i) => `q${i}`), today: '2026-12-31' }).minutes, 20);
  eq(toP204RelearnTask({ unitId: 'U', pendingQuestionIds: [], today: '2026-12-31' }), null);
});
test('P-201 todayPlan 投影为 R2 + dueQueue 且只含契约字段', () => {
  const task = toP204RelearnTask({ unitId: 'SX-4-4', pendingQuestionIds: ['a', 'b'], today: '2026-12-31' });
  const item = toP201TodayPlanItem(task);
  eq(item, {
    unitId: 'SX-4-4',
    taskId: 'SX-4-4-relearn',
    title: '回炉：重做 2 道客观错题（自动判分）',
    reasonCode: 'R2',
    minutes: 6,
    source: 'dueQueue'
  });
  ok(!('questionIds' in item) && !('dueDate' in item) && !('status' in item), 'P-201 item 不应带本地字段');
});
test('P-201 投影拒绝非 R2_RELEARN', () => {
  expectCode(() => toP201TodayPlanItem({ reasonCode: 'R1_DUE_REVIEW', taskId: 'x', unitId: 'u', title: 't', minutes: 5 }), 'E_TASK_REASON');
});
test('P-209 整卷 reviewTask 投影为 2 个单元任务，不泄漏本地字段', () => {
  const localTask = {
    id: 'p209-v6-review-2026-12-31',
    dueDate: '2026-12-31',
    questionIds: ['GK2026-SX-03', 'GK2026-SX-04', 'GK2026-SX-05'],
    reasonCode: 'R2_RELEARN',
    source: 'p209-v6-exam',
    status: 'pending',
    passedAt: null,
    nextDue: null
  };
  const projected = projectP209ReviewTask(localTask, { today: '2026-12-31', questionRelations: fixtureRelations });
  eq(projected.tasks.length, 2);
  eq(projected.tasks.map((t) => t.p204Task.taskId), ['SX-4-4-relearn', 'SX-4-5-relearn']);
  eq(projected.tasks.map((t) => t.p201Item.reasonCode), ['R2', 'R2']);
  eq(projected.tasks.map((t) => t.p201Item.source), ['dueQueue', 'dueQueue']);
  ok(projected.tasks.every((t) => t.p204Task.source === 'relearn' && t.p204Task.due === '2026-12-31'));
  ok(projected.tasks.every((t) => !('dueDate' in t.p204Task) && !('status' in t.p204Task) && !('nextDue' in t.p204Task)));
  eq(projected.localOnly.status, 'pending');
  eq(projected.localOnly.dueDate, '2026-12-31');
  eq(projected.localOnly.source, 'p209-v6-exam');
});
test('P-209 本地 reviewTask 缺题关系时拒绝而不是生成错误 taskId', () => {
  const localTask = { reasonCode: 'R2_RELEARN', questionIds: ['UNKNOWN-Q'], status: 'pending' };
  expectCode(() => projectP209ReviewTask(localTask, { today: '2026-12-31', questionRelations: fixtureRelations }), 'E_QUESTION_RELATION');
});
test('P-209 本地 reviewTask reasonCode 非 R2_RELEARN 时拒绝', () => {
  expectCode(() => projectP209ReviewTask({ reasonCode: 'R1_DUE_REVIEW', questionIds: ['GK2026-SX-03'] }, { today: '2026-12-31', questionRelations: fixtureRelations }), 'E_LOCAL_REASON');
});
test('已 passed / 非 pending/failed 的 reviewTask 拒绝，failed 仍可投影', () => {
  const base = { questionIds: ['GK2026-SX-03', 'GK2026-SX-04'], reasonCode: 'R2_RELEARN' };
  expectCode(() => projectP209ReviewTask({ ...base, status: 'passed', passedAt: '2026-12-30', nextDue: '2027-01-02' }, { today: '2026-12-30', questionRelations: fixtureRelations }), 'E_REVIEW_STATUS');
  expectCode(() => projectP209ReviewTask({ ...base, status: 'done' }, { today: '2026-12-30', questionRelations: fixtureRelations }), 'E_REVIEW_STATUS');
  expectCode(() => projectP209ReviewTask(base, { today: '2026-12-30', questionRelations: fixtureRelations }), 'E_REVIEW_STATUS');
  const failed = projectP209ReviewTask({ ...base, status: 'failed' }, { today: '2026-12-30', questionRelations: fixtureRelations });
  ok(failed.tasks.length === 2 && failed.localOnly.status === 'failed');
});
test('AdapterError 带错误码', () => {
  let err = null;
  try { toP204RelearnTask({ unitId: '' }); } catch (e) { err = e; }
  ok(err instanceof AdapterError && err.code === 'E_UNIT_ID');
});
test('schema 声明固定', () => eq(SCHEMA, 'shouzhong/p200/p209-adapter-reference/v0.1'));

const total = passed + failed;
console.log(`RESULT ${failed === 0 ? 'PASS' : 'FAIL'} ${passed}/${total}`);
if (process.argv.includes('--write-report')) {
  const report = {
    schema: 'shouzhong/p200/p209-adapter-selftest/v0.1',
    adapterSchema: SCHEMA,
    result: failed === 0 ? 'PASS' : 'FAIL',
    passed,
    total,
    assertions: results,
    fixtureNotice: 'fixture-only：fixtureRelations 的 GK2026-SX-* → secId/typeId/level/unitId 仅用于隔离自检，不是 P-401 正式题关系；正式运行必须由 P-401 题关系表注入。',
    boundary: 'P-200 侧参考适配器自检；不写 P-209/P-203/P-204/P-201，不改 content/应用/契约。'
  };
  fs.writeFileSync(path.join(here, 'selftest-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('WROTE selftest-report.json');
}
process.exit(failed === 0 ? 0 : 1);
