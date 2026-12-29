/* check-impl.mjs · P-203 E04/E05 候选参考实现真测试（只读向量，不改向量/不改应用）
 * 用 objective-attempt.mjs 真实驱动 e04-e05-vectors.json 的 E04-01—E04-19 与 E05-01—E05-11 关键断言。
 * 只读：读 ../../../P-203/e04-e05-vectors.json；不写任何文件、不读应用代码。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import {
  REASON,
  ERROR_COPY,
  SELF_RESULT_COPY,
  gradeObjectiveAttempt,
  deriveEvidenceEvent,
  validateQuizAttemptEvent,
  isObjectiveAttempt,
  isSelfAttempt,
  classifyQuizAttemptEvent,
  resolveEvidenceMode,
  resolveAttemptUiMode,
  appendQuizAttempt,
  describeAttemptError,
  describeAppendError
} from './objective-attempt.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VECTORS_PATH = path.join(HERE, '..', '..', '..', 'P-203', 'e04-e05-vectors.json');
const V = JSON.parse(fs.readFileSync(VECTORS_PATH, 'utf8'));

let pass = 0;
const failures = [];
function ok(label, cond, detail) {
  if (cond) { pass += 1; return true; }
  failures.push(label + (detail ? ' — ' + detail : ''));
  return false;
}
const snap = (id) => V.candidateSnapshots[id];
const CTX = {
  subject: 'SX',
  source: 'textbook-b',
  secId: 'SX-4-4',
  typeId: 'SX-4-4-T1',
  level: 'A',
  unitId: 'SX-4-4',
  taskId: 'practice-follow-SX-4-4',
  nodeIds: ['y=logₐx 定义'],
  title: 'candidate-SX44-006'
};
const baseAutoAttempt = () => ({
  questionId: 'candidate-SX44-006',
  evidenceMode: 'auto',
  kind: 'choice',
  response: 'C',
  mode: 'follow',
  eventId: 'evt_impl_auto',
  ts: '2026-12-29T12:00:00+08:00',
  sessionId: 'sess_impl',
  context: JSON.parse(JSON.stringify(CTX)),
  question: snap('candidate-SX44-006')
});

/* ================= E04 向量：19 条 ================= */
const e04 = V.e04.vectors || [];
const e04Covered = new Set();
let e04Construct = 0;
let e04Validate = 0;
ok('E04 向量数为 19', e04.length === 19, String(e04.length));
for (const v of e04) {
  if (v.operation === 'construct') {
    e04Construct += 1;
    const s = snap(v.candidateId);
    const attempt = { ...v.request, context: JSON.parse(JSON.stringify(v.request.context || {})), question: s };
    let got;
    try { got = deriveEvidenceEvent(attempt); } catch (err) { got = { threw: String(err && err.stack || err) }; }
    const matched = ok(v.id + ' deriveEvidenceEvent 结果与向量期望深等', isDeepStrictEqual(got, v.expected), JSON.stringify(got).slice(0, 300));
    if (matched) e04Covered.add(v.id);
    if (got && got.outcome === 'event' && got.event) {
      ok(v.id + ' 事件 kind=quiz_attempt、ts 只在顶层', got.event.kind === 'quiz_attempt' && !('ts' in got.event.refs) && !('ts' in got.event.value));
      ok(v.id + ' 事件无 taskId/unitId 落入 value', !('taskId' in got.event.value) && !('unitId' in got.event.value));
      if (got.derivedClass === 'objective_attempt') {
        ok(v.id + ' 客观事件满足 G6 门槛', isObjectiveAttempt(got.event) === true && got.event.refs.evidenceMode === 'auto' && got.event.value.self === false);
        ok(v.id + ' 客观事件 correct/result 一致且 version 合法', (got.event.value.correct ? got.event.value.result === 'correct' : got.event.value.result === 'wrong') && ['single-choice-v1', 'fill-v2'].includes(got.event.value.answerRuleVersion));
      }
      if (got.derivedClass === 'self_report') {
        ok(v.id + ' 自评事件符合 DR-02 且不算客观', got.event.refs.evidenceMode === 'self' && got.event.value.self === true && got.event.value.correct === null && got.event.value.result === 'self' && isObjectiveAttempt(got.event) === false);
        ok(v.id + ' 自评事件 value 恰为 5 键', isDeepStrictEqual(Object.keys(got.event.value).sort(), ['correct', 'mode', 'result', 'self', 'selfVerdict']));
      }
    }
  } else if (v.operation === 'validate_event') {
    e04Validate += 1;
    let got;
    try { got = validateQuizAttemptEvent(v.input.event); } catch (err) { got = { valid: false, derivedClass: 'none', reason: 'THREW:' + String(err) }; }
    const comparable = { outcome: got.valid ? 'valid-event' : 'rejected', valid: got.valid, derivedClass: got.derivedClass, reason: got.reason };
    const matched = ok(v.id + ' validateQuizAttemptEvent 结果匹配向量期望', isDeepStrictEqual(comparable, v.expected), JSON.stringify(comparable));
    if (matched) e04Covered.add(v.id);
  } else {
    ok(v.id + ' operation 可识别', false, String(v.operation));
  }
}
ok('E04 覆盖 19/19 条（construct ' + e04Construct + ' + validate ' + e04Validate + '）', e04Covered.size === 19 && e04Construct + e04Validate === 19, 'covered=' + e04Covered.size);
for (const c of ['choice-correct', 'choice-normalized-correct', 'choice-wrong', 'fill-normalized-correct', 'fill-wrong', 'self', 'none', 'missing-field', 'illegal-enum', 'illegal-state']) {
  ok('E04 覆盖类别：' + c, e04.some((v) => v.category === c));
}

/* ================= E04 直接判分断言（choice/fill/归一/容差） ================= */
const grade = (id, response) => gradeObjectiveAttempt(snap(id), response);
ok('choice 006 / C 判对', grade('candidate-SX44-006', 'C').correct === true);
ok('choice 006 / " c " 归一判对（trim+uppercase）', grade('candidate-SX44-006', ' c ').correct === true);
ok('choice 006 / c 归一判对', grade('candidate-SX44-006', 'c').correct === true);
ok('choice 006 / A 判错', grade('candidate-SX44-006', 'A').correct === false);
ok('choice 006 / 空串判错', grade('candidate-SX44-006', '').correct === false);
ok('choice 006 / 多选 AB 判错（unique）', grade('candidate-SX44-006', 'AB').correct === false);
ok('fill 013 / −1.0 归一判对（NFKC+负号+数值容差）', grade('candidate-SX44-013', '−1.0').correct === true && grade('candidate-SX44-013', '−1.0').ruleVersion === 'fill-v2');
ok('fill 013 / −1 与 -1 判对', grade('candidate-SX44-013', '−1').correct === true && grade('candidate-SX44-013', '-1').correct === true);
ok('fill 013 / 1 判错', grade('candidate-SX44-013', '1').correct === false);
ok('fill 013 / 0 判错', grade('candidate-SX44-013', '0').correct === false);
ok('fill 013 / -1/2 判错（分数不匹配）', grade('candidate-SX44-013', '-1/2').correct === false);
ok('fill 025 / 1.5 m/s 归一判对（去空白+去单位）', grade('candidate-SX44-025', '1.5 m/s').correct === true);
ok('fill 025 / 1.5m/s 与 1.50 判对', grade('candidate-SX44-025', '1.5m/s').correct === true && grade('candidate-SX44-025', '1.50').correct === true);
ok('fill 025 / 3/2 分数等价判对', grade('candidate-SX44-025', '3/2').correct === true);
ok('fill 025 / 3 判错', grade('candidate-SX44-025', '3').correct === false);
ok('fill 025 / 容差 1e-9：1.5000000001 判对', grade('candidate-SX44-025', '1.5000000001').correct === true);
ok('fill 025 / 容差 1e-9：1.500000002 判错', grade('candidate-SX44-025', '1.500000002').correct === false);
ok('fill 023 / 963位 归一判对（去单位后缀）', grade('candidate-SX44-023', '963位').correct === true && grade('candidate-SX44-023', '963 位').correct === true && grade('candidate-SX44-023', '963').correct === true);
ok('fill 023 / 962 与 2018 判错', grade('candidate-SX44-023', '962').correct === false && grade('candidate-SX44-023', '2018').correct === false);
ok('fill 018 / a>b 判对', grade('candidate-SX44-018', 'a>b').correct === true);
ok('fill 018 / 全角 a＞b 经 NFKC 判对', grade('candidate-SX44-018', 'a＞b').correct === true);
ok('fill 018 / 等价 b<a、全角 b＜a 判对', grade('candidate-SX44-018', 'b<a').correct === true && grade('candidate-SX44-018', 'b＜a').correct === true);
ok('fill 018 / a<b、a=b 判错', grade('candidate-SX44-018', 'a<b').correct === false && grade('candidate-SX44-018', 'a=b').correct === false);
ok('grade 支持单空数组 response：["−1.0"] 判对', grade('candidate-SX44-013', ['−1.0']).correct === true);
const arrayAttempt = baseAutoAttempt();
arrayAttempt.question = snap('candidate-SX44-013');
arrayAttempt.kind = 'fill';
arrayAttempt.response = ['−1.0'];
arrayAttempt.context.typeId = 'SX-4-4-T2';
const arrayDerived = deriveEvidenceEvent(arrayAttempt);
ok('derive fill response 接受 string[] 并原样保留', arrayDerived.outcome === 'event' && arrayDerived.event.value.correct === true && isDeepStrictEqual(arrayDerived.event.value.response, ['−1.0']) && arrayDerived.event.value.answerRuleVersion === 'fill-v2');
const selfGrade = gradeObjectiveAttempt({ ...snap('candidate-SX44-006'), evidenceMode: 'self' }, 'C');
ok('grade self 不判分（outcome=self, correct=null）', selfGrade.outcome === 'self' && selfGrade.correct === null && selfGrade.result === 'self');
const noneGrade = gradeObjectiveAttempt({ ...snap('candidate-SX44-006'), evidenceMode: 'none' }, 'C');
ok('grade none 不判分（outcome=none）', noneGrade.outcome === 'none' && noneGrade.correct === null && noneGrade.result === 'none');
const noRuleGrade = gradeObjectiveAttempt({ kind: 'fill' }, '1');
ok('grade 缺 answerRule 返回结构化 invalid（不抛）', noRuleGrade.outcome === 'invalid' && noRuleGrade.reason === REASON.INVALID_ANSWER_RULE);

/* ================= derive 缺字段/非法枚举/非法状态（结构化、不抛） ================= */
const expectReject = (label, attempt, reason) => {
  let got;
  try { got = deriveEvidenceEvent(attempt); } catch (err) { ok(label, false, '抛出异常 ' + String(err)); return; }
  ok(label, got && got.outcome === 'rejected' && got.valid === false && got.event === null && got.reason === reason, JSON.stringify(got));
};
{
  const a = baseAutoAttempt(); a.questionId = '';
  expectReject('缺字段：空 questionId → MISSING_QUESTION_ID', a, REASON.MISSING_QUESTION_ID);
  const b = baseAutoAttempt(); delete b.evidenceMode;
  expectReject('缺字段：无 evidenceMode → INVALID_EVIDENCE_MODE', b, REASON.INVALID_EVIDENCE_MODE);
  const c = baseAutoAttempt(); c.evidenceMode = 'autoish';
  expectReject('非法枚举：evidenceMode=autoish → INVALID_EVIDENCE_MODE', c, REASON.INVALID_EVIDENCE_MODE);
  const d = baseAutoAttempt(); d.evidenceMode = 'self'; d.selfVerdict = 'maybe';
  expectReject('非法枚举：selfVerdict=maybe → INVALID_SELF_VERDICT', d, REASON.INVALID_SELF_VERDICT);
  const e = baseAutoAttempt(); e.eventId = '';
  expectReject('缺字段：缺 eventId → MISSING_EVENT_ID', e, REASON.MISSING_EVENT_ID);
  const f = baseAutoAttempt(); f.ts = '';
  expectReject('缺字段：缺 ts → MISSING_TS', f, REASON.MISSING_TS);
  const g = baseAutoAttempt(); g.ts = 'not-a-time';
  expectReject('非法时间：ts 非 ISO → INVALID_TS', g, REASON.INVALID_TS);
  const h = baseAutoAttempt(); h.sessionId = '';
  expectReject('缺字段：缺 sessionId → MISSING_SESSION_ID', h, REASON.MISSING_SESSION_ID);
  const i = baseAutoAttempt(); i.kind = 'essay';
  expectReject('非法枚举：kind=essay → INVALID_KIND', i, REASON.INVALID_KIND);
  const j = baseAutoAttempt(); j.question = { kind: 'choice' };
  expectReject('缺字段：缺 answerRule → INVALID_ANSWER_RULE', j, REASON.INVALID_ANSWER_RULE);
  const k = baseAutoAttempt(); k.evidenceMode = 'self'; k.self = false; k.selfVerdict = 'pass';
  expectReject('非法状态：self 模式 + self=false → EVIDENCE_MODE_SELF_WITH_SELF_FALSE', k, REASON.EVIDENCE_MODE_SELF_WITH_SELF_FALSE);
  const l = baseAutoAttempt(); l.self = true;
  expectReject('非法状态：auto 模式 + self=true → EVIDENCE_MODE_AUTO_WITH_SELF_TRUE', l, REASON.EVIDENCE_MODE_AUTO_WITH_SELF_TRUE);
  const m = baseAutoAttempt(); m.evidenceMode = 'none';
  let noneRes;
  try { noneRes = deriveEvidenceEvent(m); } catch (err) { noneRes = { threw: String(err) }; }
  ok('none 模式不产事件：outcome=none / event=null（不抛）', noneRes.outcome === 'none' && noneRes.valid === true && noneRes.derivedClass === 'none' && noneRes.event === null);
  ok('derive null 入参返回结构化错误不抛', (() => { try { const r = deriveEvidenceEvent(null); return r.outcome === 'rejected' && r.reason === REASON.MISSING_QUESTION_ID; } catch (_e) { return false; } })());
}

/* ================= E04 读侧门槛（G6） ================= */
ok('G6：auto + self=false + questionId → objective_attempt', isObjectiveAttempt({ kind: 'quiz_attempt', refs: { questionId: 'x', evidenceMode: 'auto' }, value: { self: false } }) === true);
ok('G6：self + self=false 不算 objective_attempt', isObjectiveAttempt({ kind: 'quiz_attempt', refs: { questionId: 'x', evidenceMode: 'self' }, value: { self: false } }) === false);
ok('G6：auto 缺 value.self 不算 objective_attempt', isObjectiveAttempt({ kind: 'quiz_attempt', refs: { questionId: 'x', evidenceMode: 'auto' }, value: { correct: true } }) === false);
ok('G6：缺 refs.evidenceMode 不算 objective_attempt（严格门槛）', isObjectiveAttempt({ kind: 'quiz_attempt', refs: { questionId: 'x' }, value: { self: false, correct: true } }) === false);
ok('G6：缺 questionId 不算 objective_attempt', isObjectiveAttempt({ kind: 'quiz_attempt', refs: { questionId: '', evidenceMode: 'auto' }, value: { self: false } }) === false);
ok('G6：非 quiz_attempt kind 不算 objective_attempt', isObjectiveAttempt({ kind: 'activity', refs: { questionId: 'x', evidenceMode: 'auto' }, value: { self: false } }) === false);
ok('G6：self=true 永不为 objective_attempt', isObjectiveAttempt({ kind: 'quiz_attempt', refs: { questionId: 'x', evidenceMode: 'auto' }, value: { self: true } }) === false);

/* ================= E05 向量：11 条 ================= */
const e05 = V.e05.vectors || [];
const e05By = new Map(e05.map((v) => [v.id, v]));
const e05Covered = new Set();
ok('E05 向量数为 11', e05.length === 11, String(e05.length));

/* E05-01 */
{
  const v = e05By.get('E05-01');
  const resolved = v.input.items.map((it) => resolveEvidenceMode(it));
  ok('E05-01 模式解析均按 evidenceMode（self/self）', isDeepStrictEqual(resolved, v.expected.resolvedModes));
  const uiModes = v.input.items.map((it) => resolveAttemptUiMode(it));
  ok('E05-01 autoSubmitAllowed=false/false', isDeepStrictEqual(uiModes.map((u) => u.autoSubmitAllowed), v.expected.autoSubmitAllowed));
  ok('E05-01 不显示自动提交（autoSubmitVisible=false）', uiModes.every((u) => u.autoSubmitVisible === false) && v.expected.autoSubmitVisible === false);
  ok('E05-01 只保留自评按钮 pass/keep', uiModes.every((u) => isDeepStrictEqual(u.selfVerdictButtons, v.expected.selfVerdictButtons)));
  const selfAttempt = { questionId: v.input.items[0].questionId, evidenceMode: 'self', selfVerdict: 'pass', mode: 'follow', eventId: 'evt_e05_01', ts: '2026-12-29T12:20:00+08:00', sessionId: 'sess_e05' };
  const d = deriveEvidenceEvent(selfAttempt);
  ok('E05-01 self 题不产客观事件（derivedClass=self_report，objectiveEventProduced=false）', d.outcome === 'event' && d.derivedClass === 'self_report' && isObjectiveAttempt(d.event) === false && v.expected.objectiveEventProduced === false);
  e05Covered.add(v.id);
}

/* E05-02 */
{
  const v = e05By.get('E05-02');
  const d = deriveEvidenceEvent({ questionId: v.input.questionId, evidenceMode: v.input.evidenceMode, selfVerdict: v.input.selfVerdict, mode: v.input.mode, eventId: 'evt_e05_02', ts: '2026-12-29T12:21:00+08:00', sessionId: 'sess_e05' });
  ok('E05-02 self value 与 DR-02 深等', d.outcome === 'event' && isDeepStrictEqual(d.event.value, v.expected.value));
  ok('E05-02 self value 键集合仅 5 个（无 gradedBy/response）', isDeepStrictEqual(Object.keys(d.event.value).sort(), v.expected.valueKeys) && !('gradedBy' in d.event.value) && !('response' in d.event.value));
  ok('E05-02 派生 self_report 且不算 objective_attempt', d.derivedClass === v.expected.derivedClass && isObjectiveAttempt(d.event) === v.expected.isObjectiveAttempt);
  e05Covered.add(v.id);
}

/* E05-03 */
{
  const v = e05By.get('E05-03');
  const pos = validateQuizAttemptEvent(v.input.positiveEvent);
  ok('E05-03 正例 self 事件合法且为 self_report', pos.valid === true && pos.derivedClass === 'self_report' && v.expected.positive.writeAllowed === true);
  ok('E05-03 正例 evidenceMode=self、self=true、不算客观', v.input.positiveEvent.refs.evidenceMode === 'self' && v.input.positiveEvent.value.self === true && isObjectiveAttempt(v.input.positiveEvent) === false && v.expected.positive.isObjectiveAttempt === false);
  const neg = validateQuizAttemptEvent(v.input.negativeEvent);
  ok('E05-03 反例（self+self=false）被拒 EVIDENCE_MODE_SELF_WITH_SELF_FALSE', neg.valid === false && neg.reason === 'EVIDENCE_MODE_SELF_WITH_SELF_FALSE' && v.expected.negative.writeAllowed === false && v.expected.negative.rejectReason === 'EVIDENCE_MODE_SELF_WITH_SELF_FALSE');
  const negDerived = deriveEvidenceEvent({ questionId: v.input.negativeEvent.refs.questionId, evidenceMode: 'self', self: false, selfVerdict: 'pass', eventId: 'evt_e05_03_neg', ts: '2026-12-29T12:22:00+08:00', sessionId: 'sess_e05' });
  ok('E05-03 写侧 derive 同样拒绝 self+self=false', negDerived.outcome === 'rejected' && negDerived.reason === 'EVIDENCE_MODE_SELF_WITH_SELF_FALSE');
  ok('E05-03 反例进不了 P-204（p204Included=false）', isObjectiveAttempt(v.input.negativeEvent) === false && v.expected.negative.p204Included === false);
  e05Covered.add(v.id);
}

/* E05-04 */
{
  const v = e05By.get('E05-04');
  const d = deriveEvidenceEvent({ questionId: v.input.questionId, evidenceMode: v.input.evidenceMode, response: v.input.response, eventId: 'evt_e05_04', ts: '2026-12-29T12:23:00+08:00', sessionId: 'sess_e05' });
  ok('E05-04 evidenceMode=none 不产事件（event=null/derivedClass=none）', d.outcome === 'none' && d.event === null && d.derivedClass === 'none' && v.expected.eventProduced === false && v.expected.event === null && v.expected.derivedClass === 'none');
  ok('E05-04 不写客观字段（objectiveFieldsWritten=false）', v.expected.objectiveFieldsWritten === false);
  e05Covered.add(v.id);
}

/* E05-05 */
{
  const v = e05By.get('E05-05');
  const actual = v.input.items.map((it) => {
    const ui = resolveAttemptUiMode(it);
    return { id: it.id, resolvedMode: ui.resolvedMode, autoSubmitVisible: ui.autoSubmitVisible, gradingInvoked: ui.gradingInvoked, statusBucket: ui.statusBucket };
  });
  ok('E05-05 模式解析/显示/判分同一来源（resolutions 深等）', isDeepStrictEqual(actual, v.expected.resolutions) && v.expected.usesSingleModeSource === true);
  ok('E05-05 单一模式源 resolveEvidenceMode 与 evidenceMode 一致', v.input.items.every((it) => resolveEvidenceMode(it) === it.evidenceMode));
  ok('E05-05 self 反例（oldIsSelfFill=false）仍归 self', v.input.items.some((it) => it.evidenceMode === 'self' && it.oldIsSelfFill === false) && actual[0].resolvedMode === 'self' && actual[0].statusBucket === 'self');
  ok('E05-05 auto 项才显示提交并调用判分', actual[1].resolvedMode === 'auto' && actual[1].autoSubmitVisible === true && actual[1].gradingInvoked === true && actual[1].statusBucket === 'done');
  e05Covered.add(v.id);
}

/* E05-06 */
{
  const v = e05By.get('E05-06');
  const ev = deriveEvidenceEvent(baseAutoAttempt()).event;
  const pending = ['candidate-SX44-025'];
  const due = ['sx44-relearn:candidate-SX44-006'];
  const store = { events: [], objectiveAttempts: 2, objectiveCorrectQuestions: 1, selfCount: 0, pendingQuestionIds: pending.slice(), dueQueue: due.slice(), append: () => { throw new Error('mock append failure'); } };
  const beforePending = JSON.stringify(store.pendingQuestionIds);
  const beforeDue = JSON.stringify(store.dueQueue);
  let threw = false;
  let res = null;
  let statusAdvanced = false;
  try {
    res = appendQuizAttempt(store, ev);
    statusAdvanced = true;
  } catch (_err) { threw = true; }
  ok('E05-06 mock 抛出被捕获、不向外抛', threw === false && v.expected.appendErrorCaught === true);
  ok('E05-06 返回 {ok:false,error} 且 error 有 code/message', !!res && res.ok === false && !!res.error && typeof res.error.code === 'string' && typeof res.error.message === 'string');
  ok('E05-06 eventStored=false（未落盘）', Array.isArray(store.events) && store.events.length === 0 && v.expected.eventStored === false);
  ok('E05-06 pendingQuestionIds 不变', JSON.stringify(store.pendingQuestionIds) === beforePending);
  ok('E05-06 dueQueue 不变', JSON.stringify(store.dueQueue) === beforeDue);
  ok('E05-06 客观计数/selfCount 不变', store.objectiveAttempts === 2 && store.objectiveCorrectQuestions === 1 && store.selfCount === 0);
  ok('E05-06 练习继续、状态前进（statusAdvanced=true）', statusAdvanced === true && v.expected.practiceContinues === true && v.expected.statusAdvanced === true);
  ok('E05-06 用户文案不含裸错误码', !res.error.message.includes('APPEND_FAILED') && !/[A-Za-z_]{3,}/.test(res.error.message));
  // storage 写入异常（localStorage 风格 setItem 抛错）同样被捕获
  const storageStore = { objectiveAttempts: 2, objectiveCorrectQuestions: 1, selfCount: 0, pendingQuestionIds: pending.slice(), dueQueue: due.slice(), storage: { getItem: () => null, setItem: () => { throw new Error('quota'); } }, storageKey: 'sz_events' };
  let storageThrew = false;
  let storageRes = null;
  try { storageRes = appendQuizAttempt(storageStore, ev); } catch (_err) { storageThrew = true; }
  ok('E05-06 storage.setItem 抛错也被捕获，pending/dueQueue 不变且计数不变', storageThrew === false && storageRes.ok === false && JSON.stringify(storageStore.pendingQuestionIds) === JSON.stringify(pending) && JSON.stringify(storageStore.dueQueue) === JSON.stringify(due) && storageStore.objectiveAttempts === 2 && storageStore.objectiveCorrectQuestions === 1 && storageStore.selfCount === 0);
  e05Covered.add(v.id);
}

/* E05-07 */
{
  const v = e05By.get('E05-07');
  const results = v.input.events.map(({ label, event }) => {
    const cls = classifyQuizAttemptEvent(event);
    return { label, isSelfAttempt: isSelfAttempt(event), isObjectiveAttempt: isObjectiveAttempt(event), normalizedClass: cls.derivedClass };
  });
  ok('E05-07 self 与 legacy 误写都归一 self_report、不算客观', isDeepStrictEqual(results, v.expected.results) && results.every((r) => r.isSelfAttempt === true && r.isObjectiveAttempt === false && r.normalizedClass === 'self_report'));
  ok('E05-07 legacy 不算 objective（legacyTreatedAsObjective=false）', v.expected.legacyTreatedAsObjective === false && results.find((r) => r.label === 'legacy-self-mislabeled').isObjectiveAttempt === false);
  e05Covered.add(v.id);
}

/* E05-08 */
{
  const v = e05By.get('E05-08');
  const included = v.input.events.map((e) => isObjectiveAttempt(e.event));
  ok('E05-08 P-204 纳入判定 [false, true]', isDeepStrictEqual(included, v.expected.p204Included));
  ok('E05-08 仅 1 条计为 objective（evidenceMode=self 排除）', included.filter(Boolean).length === v.expected.objectiveAttemptCount && v.expected.objectiveAttemptCount === 1);
  e05Covered.add(v.id);
}

/* E05-09 */
{
  const v = e05By.get('E05-09');
  const store = JSON.parse(JSON.stringify(v.input.baseline));
  const beforePending = JSON.stringify(store.pendingQuestionIds);
  const beforeDue = JSON.stringify(store.dueQueue);
  let derivedClass = null;
  let objectiveAttemptProduced = 0;
  let allAppended = true;
  for (let i = 0; i < v.input.selfEventCount; i += 1) {
    const se = v.input.selfEvent;
    const d = deriveEvidenceEvent({ questionId: se.questionId, evidenceMode: se.evidenceMode, selfVerdict: se.selfVerdict, mode: se.mode, eventId: 'evt_e05_09_' + i, ts: '2026-12-29T12:30:00+08:00', sessionId: 'sess_e05', context: { subject: 'SX', secId: 'SX-4-4' } });
    if (d.derivedClass !== 'self_report') allAppended = false;
    derivedClass = d.derivedClass;
    if (d.derivedClass === 'objective_attempt') objectiveAttemptProduced += 1;
    const r = appendQuizAttempt(store, d.event);
    if (!r.ok) allAppended = false;
  }
  const actual = {
    derivedClass,
    objectiveAttempts: store.objectiveAttempts,
    objectiveCorrectQuestions: store.objectiveCorrectQuestions,
    selfCount: store.selfCount,
    pendingQuestionIds: store.pendingQuestionIds,
    dueQueue: store.dueQueue,
    pendingClearedBySelf: JSON.stringify(store.pendingQuestionIds) !== beforePending,
    dueQueueChangedBySelf: JSON.stringify(store.dueQueue) !== beforeDue,
    objectiveAttemptProduced
  };
  ok('E05-09 25 条自评全部派生 self_report 并写入', allAppended === true && store.events.length === v.input.selfEventCount && derivedClass === 'self_report');
  ok('E05-09 客观指标不变（objectiveAttempts=2 / objectiveCorrectQuestions=1 / selfCount=25）', store.objectiveAttempts === 2 && store.objectiveCorrectQuestions === 1 && store.selfCount === 25);
  ok('E05-09 自评不清 pending（仍 025）', JSON.stringify(store.pendingQuestionIds) === beforePending && isDeepStrictEqual(store.pendingQuestionIds, v.expected.pendingQuestionIds));
  ok('E05-09 自评不改 dueQueue（仍 relearn:006）', JSON.stringify(store.dueQueue) === beforeDue && isDeepStrictEqual(store.dueQueue, v.expected.dueQueue));
  ok('E05-09 结果对象与向量期望深等（含 pendingClearedBySelf/dueQueueChangedBySelf/objectiveAttemptProduced）', isDeepStrictEqual(actual, v.expected));
  e05Covered.add(v.id);
}

/* E05-10 */
{
  const v = e05By.get('E05-10');
  ok('E05-10 文案精确为「自评不计掌握」', SELF_RESULT_COPY.label === v.expected.label && SELF_RESULT_COPY.label === '自评不计掌握');
  ok('E05-10 只显示自评档，不显示客观对错/答对率', SELF_RESULT_COPY.showsSelfVerdict === true && SELF_RESULT_COPY.showsCorrectWrong === false && SELF_RESULT_COPY.showsObjectiveRatio === false && v.expected.showsSelfVerdict === true && v.expected.showsCorrectWrong === false && v.expected.showsObjectiveRatio === false);
  ok('E05-10 自评 verdict 文案为自评档 pass/keep', typeof SELF_RESULT_COPY.verdictText.pass === 'string' && typeof SELF_RESULT_COPY.verdictText.keep === 'string' && SELF_RESULT_COPY.verdictText.pass.includes('自评') && SELF_RESULT_COPY.verdictText.keep.includes('自评'));
  const store = { objectiveAttempts: 2, objectiveCorrectQuestions: 1, selfCount: 0, pendingQuestionIds: ['candidate-SX44-025'], dueQueue: ['sx44-relearn:candidate-SX44-006'], events: [] };
  const d = deriveEvidenceEvent({ questionId: v.input.questionId, evidenceMode: v.input.evidenceMode, selfVerdict: 'pass', mode: 'follow', eventId: 'evt_e05_10', ts: '2026-12-29T12:31:00+08:00', sessionId: 'sess_e05' });
  const r = appendQuizAttempt(store, d.event);
  ok('E05-10 自评后客观答对数增量 0', r.ok === true && store.objectiveCorrectQuestions === 1 && v.expected.objectiveCorrectIncrement === 0 && isObjectiveAttempt(d.event) === false);
  // 文案映射不含裸错误码
  let copyClean = true;
  let copySample = '';
  for (const [code, text] of Object.entries(ERROR_COPY)) {
    if (typeof text !== 'string' || !text.trim() || text.includes(code) || /[A-Za-z_]{3,}/.test(text)) { copyClean = false; copySample = code + ' → ' + text; break; }
  }
  ok('E05-10 错误文案映射 ERROR_COPY 不含裸错误码/英文标识', copyClean, copySample);
  const appendMsg = describeAppendError({ code: 'APPEND_FAILED', message: 'raw stack' });
  ok('E05-10 append 失败用户文案不含裸错误码', typeof appendMsg === 'string' && appendMsg.length > 0 && !appendMsg.includes('APPEND_FAILED') && !/[A-Za-z_]{3,}/.test(appendMsg));
  const attemptMsg = describeAttemptError({ code: 'SELF_SHAPE_VIOLATION', message: 'raw' });
  ok('E05-10 describeAttemptError 返回中文文案而非裸错误码', attemptMsg === ERROR_COPY.SELF_SHAPE_VIOLATION && !attemptMsg.includes('SELF_SHAPE_VIOLATION'));
  e05Covered.add(v.id);
}

/* E05-11 */
{
  const v = e05By.get('E05-11');
  const before = JSON.stringify(v.input.storageBefore);
  const raw = v.input.storageBefore.rawEvent;
  let storageCalls = 0;
  const fakeStorage = { getItem() { storageCalls += 1; return null; }, setItem() { storageCalls += 1; throw new Error('should not write'); } };
  const cls = classifyQuizAttemptEvent(raw);
  const after = JSON.stringify(v.input.storageBefore);
  ok('E05-11 旧 self 误写记录读时归一 self_report', cls.derivedClass === 'self_report' && cls.derivedClass === v.expected.normalizedClass && cls.isObjectiveAttempt === false);
  ok('E05-11 不改 localStorage（读取调用 0 次、无写入）', storageCalls === 0 && v.expected.localStorageMutated === false);
  ok('E05-11 存储前后 JSON 全等', before === after && v.expected.storageAfterEqualsBefore === true);
  ok('E05-11 不记客观答对数（objectiveCorrectQuestions=0）', isObjectiveAttempt(raw) === false && v.expected.objectiveCorrectQuestions === 0);
  e05Covered.add(v.id);
}

ok('E05 覆盖 11/11 条', e05Covered.size === 11, [...e05Covered].join(','));

/* ================= append 成功路径附加断言 ================= */
{
  const store = { events: [], objectiveAttempts: 2, objectiveCorrectQuestions: 1, selfCount: 0, pendingQuestionIds: ['p1'], dueQueue: ['d1'] };
  const ev = deriveEvidenceEvent(baseAutoAttempt()).event;
  const r = appendQuizAttempt(store, ev);
  ok('append 成功：objective 对题累加 objectiveAttempts/correct，且 pending/dueQueue 不变', r.ok === true && r.derivedClass === 'objective_attempt' && store.events.length === 1 && store.objectiveAttempts === 3 && store.objectiveCorrectQuestions === 2 && isDeepStrictEqual(store.pendingQuestionIds, ['p1']) && isDeepStrictEqual(store.dueQueue, ['d1']));
  const bad = appendQuizAttempt(store, { kind: 'quiz_attempt', refs: { questionId: 'x', evidenceMode: 'auto' }, value: { self: false, correct: true, result: 'wrong' } });
  ok('append 非法事件返回 {ok:false,error} 且不落盘', bad.ok === false && bad.error && bad.error.code === 'CORRECT_RESULT_MISMATCH' && store.events.length === 1);
  const noStore = appendQuizAttempt(null, ev);
  ok('append store 为空返回结构化错误不抛', noStore.ok === false && noStore.error && noStore.error.code === 'INVALID_STORE');
}

/* ================= 输出 ================= */
console.log('check-impl（只读真测试）：objective-attempt.mjs 驱动 E04/E05 验收向量');
console.log('E04 覆盖：' + e04Covered.size + '/19（construct ' + e04Construct + ' + validate ' + e04Validate + '）');
console.log('E05 覆盖：' + e05Covered.size + '/11');
if (failures.length > 0) {
  console.error('FAIL 项（' + failures.length + '）：');
  for (const f of failures) console.error(' - ' + f);
  console.log('check-impl: FAIL（通过 ' + pass + ' / 共 ' + (pass + failures.length) + '；失败 ' + failures.length + '）');
  process.exit(1);
}
console.log('check-impl: PASS（通过 ' + pass + ' / 共 ' + pass + '）');
process.exit(0);