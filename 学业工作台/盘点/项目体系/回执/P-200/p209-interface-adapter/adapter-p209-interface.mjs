export const SCHEMA = 'shouzhong/p200/p209-adapter-reference/v0.1';
export const ENVELOPE_KEYS = ['id', 'ts', 'kind', 'refs', 'value', 'sessionId'];
export const SUBJECTS = new Set(['SX', 'WL', 'HX', 'SW', 'YW', 'YY', '']);
export const ACTIONABLE_REVIEW_STATUSES = new Set(['pending', 'failed']);
const TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;

export class AdapterError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
const fail = (code, message) => {
  throw new AdapterError(code, message);
};

export function validateP203Event(event) {
  const errors = [];
  if (!event || typeof event !== 'object' || Array.isArray(event)) return { ok: false, errors: ['E_EVENT_OBJECT'] };
  for (const key of ENVELOPE_KEYS) if (!(key in event)) errors.push(`E_MISSING_${key.toUpperCase()}`);
  if (event.kind !== 'quiz_attempt') errors.push('E_KIND');
  if (!nonEmpty(event.id)) errors.push('E_ID');
  if (!nonEmpty(event.sessionId)) errors.push('E_SESSION');
  if (!nonEmpty(event.ts) || !TS_RE.test(event.ts)) errors.push('E_TS');
  if ('evidenceMode' in event) errors.push('E_TOP_LEVEL_EVIDENCEMODE');
  if ('at' in event) errors.push('E_TOP_LEVEL_AT');
  const refs = event.refs && typeof event.refs === 'object' ? event.refs : {};
  const value = event.value && typeof event.value === 'object' ? event.value : {};
  if (!nonEmpty(refs.questionId)) errors.push('E_REF_QUESTIONID');
  if (!SUBJECTS.has(refs.subject)) errors.push('E_REF_SUBJECT');
  if (!nonEmpty(refs.secId)) errors.push('E_REF_SECID');
  if (!nonEmpty(refs.typeId)) errors.push('E_REF_TYPEID');
  if (refs.evidenceMode !== 'auto') errors.push('E_REF_EVIDENCEMODE');
  if (!nonEmpty(value.mode)) errors.push('E_VALUE_MODE');
  if (value.self !== false) errors.push('E_VALUE_SELF');
  if (typeof value.correct !== 'boolean') errors.push('E_VALUE_CORRECT');
  if (value.result !== 'correct' && value.result !== 'wrong') errors.push('E_VALUE_RESULT');
  if (typeof value.correct === 'boolean' && (value.result === 'correct' || value.result === 'wrong')
    && ((value.result === 'correct') !== (value.correct === true))) errors.push('E_VALUE_CONSISTENCY');
  return { ok: errors.length === 0, errors };
}

export function adaptAttemptToP203(draft, context = {}) {
  if (!draft || typeof draft !== 'object' || Array.isArray(draft)) fail('E_DRAFT', 'P-209 草约事件必须是对象');
  if (draft.kind !== 'quiz_attempt') fail('E_KIND', `事件 kind 必须为 quiz_attempt，收到：${String(draft.kind)}`);
  const declaredMode = draft.evidenceMode ?? draft.refs?.evidenceMode;
  if (declaredMode === 'self') fail('E_SELF_EVENT_NOT_SUPPORTED', '自评事件不走客观题适配器；请按 self 事件形状单独处理');
  if (declaredMode !== 'auto') fail('E_EVIDENCE_MODE', "客观题事件 evidenceMode 必须为 'auto'");
  const questionId = draft.refs?.questionId;
  if (!nonEmpty(questionId)) fail('E_QUESTION_ID', '缺少 refs.questionId');
  if (draft.value?.self !== false) fail('E_SELF_FALSE', '客观题事件 value.self 必须为 false');
  const correct = draft.value?.correct;
  if (typeof correct !== 'boolean') fail('E_CORRECT', 'value.correct 必须为 boolean');
  const result = draft.value?.result ?? (correct ? 'correct' : 'wrong');
  if (result !== 'correct' && result !== 'wrong') fail('E_RESULT', "value.result 必须为 'correct' 或 'wrong'");
  if ((result === 'correct') !== (correct === true)) fail('E_RESULT_MISMATCH', 'value.result 与 value.correct 不一致');
  const ts = draft.ts ?? context.ts ?? draft.at ?? context.at;
  if (!nonEmpty(ts) || !TS_RE.test(ts)) fail('E_TS', '缺少合法 ISO 8601 带时区时间（ts 或 at）');
  if (!nonEmpty(context.id)) fail('E_ID', '缺少上下文 id（由事件存储 append 提供或调用方传入）');
  if (!nonEmpty(context.sessionId)) fail('E_SESSION', '缺少上下文 sessionId');
  const relation = context.questionRelations?.[questionId]
    || (context.questionRelation && context.questionRelation.questionId === questionId ? context.questionRelation : null);
  if (!relation) fail('E_QUESTION_RELATION', `缺少 ${questionId} 的 P-401 题关系映射（subject/secId/typeId）`);
  if (relation.questionId && relation.questionId !== questionId) fail('E_QUESTION_RELATION', '题关系映射 questionId 不一致');
  if (!SUBJECTS.has(relation.subject)) fail('E_SUBJECT', '题关系映射 subject 非法');
  if (!nonEmpty(relation.secId)) fail('E_SEC_ID', '题关系映射缺 secId');
  if (!nonEmpty(relation.typeId)) fail('E_TYPE_ID', '题关系映射缺 typeId');
  const unitId = nonEmpty(relation.unitId) ? relation.unitId : relation.secId;
  const valueMode = draft.value?.mode ?? context.mode ?? 'practice';
  if (!nonEmpty(valueMode)) fail('E_VALUE_MODE', 'value.mode 必须为非空字符串');
  const refs = {
    questionId,
    subject: relation.subject,
    secId: relation.secId,
    typeId: relation.typeId
  };
  if (nonEmpty(relation.level)) refs.level = relation.level;
  refs.unitId = unitId;
  refs.evidenceMode = 'auto';
  const value = {
    mode: valueMode,
    self: false,
    correct,
    result,
    gradedBy: 'auto'
  };
  const answerRuleVersion = context.answerRuleVersion ?? relation.answerRuleVersion;
  if (nonEmpty(answerRuleVersion)) value.answerRuleVersion = answerRuleVersion;
  const response = draft.value?.response ?? context.response;
  if (typeof response === 'string' && response.length > 0) value.response = response;
  else if (Array.isArray(response) && response.length > 0) value.response = response.slice();
  const event = {
    id: context.id,
    ts,
    kind: 'quiz_attempt',
    refs,
    value,
    sessionId: context.sessionId
  };
  const checked = validateP203Event(event);
  if (!checked.ok) fail('E_VALIDATION', `适配结果未通过 P-203 校验：${checked.errors.join(',')}`);
  return {
    event,
    localOnly: {
      examId: draft.refs?.examId ?? null,
      score: draft.value?.score ?? null,
      maxScore: draft.value?.maxScore ?? null,
      at: draft.at ?? null
    },
    droppedUnregistered: ['refs.examId', 'value.score', 'value.maxScore'],
    pendingRegistrationUsed: ['refs.evidenceMode', 'value.gradedBy']
  };
}

export function groupWrongQuestionsByUnit({ wrongQuestionIds, questionRelations } = {}) {
  if (!Array.isArray(wrongQuestionIds) || wrongQuestionIds.length === 0) fail('E_WRONG_IDS', 'wrongQuestionIds 必须为非空数组');
  if (!questionRelations || typeof questionRelations !== 'object') fail('E_QUESTION_RELATION', '缺少 questionRelations');
  const grouped = new Map();
  for (const qid of wrongQuestionIds) {
    if (!nonEmpty(qid)) fail('E_QUESTION_ID', '错题题号必须为非空字符串');
    const relation = questionRelations[qid];
    if (!relation) fail('E_QUESTION_RELATION', `缺少 ${qid} 的 P-401 题关系映射`);
    const unitId = nonEmpty(relation.unitId) ? relation.unitId : relation.secId;
    if (!nonEmpty(unitId)) fail('E_UNIT_ID', `${qid} 题关系缺 unitId/secId`);
    if (!grouped.has(unitId)) grouped.set(unitId, []);
    const list = grouped.get(unitId);
    if (!list.includes(qid)) list.push(qid);
  }
  return Array.from(grouped.entries()).map(([unitId, questionIds]) => ({ unitId, questionIds }));
}

export function toP204RelearnTask({ unitId, pendingQuestionIds, today, href } = {}) {
  if (!nonEmpty(unitId)) fail('E_UNIT_ID', 'unitId 必须为非空字符串');
  if (!Array.isArray(pendingQuestionIds) || pendingQuestionIds.length === 0) return null;
  const pending = pendingQuestionIds.slice();
  for (const qid of pending) if (!nonEmpty(qid)) fail('E_QUESTION_ID', '待回炉题号必须为非空字符串');
  const minutes = Math.max(5, Math.min(20, pending.length * 3));
  return {
    taskId: unitId + '-relearn',
    unitId,
    kind: 'relearn',
    reasonCode: 'R2_RELEARN',
    reasonLabel: '错题回炉',
    title: '回炉：重做 ' + pending.length + ' 道客观错题（自动判分）',
    shortTitle: '错题回炉',
    minutes,
    questionIds: pending,
    source: 'relearn',
    due: today || '',
    href: href || ''
  };
}

export function toP201TodayPlanItem(task) {
  if (!task || typeof task !== 'object') fail('E_TASK', '缺少 P-204 relearnTask');
  if (task.reasonCode !== 'R2_RELEARN') fail('E_TASK_REASON', `只投影 R2_RELEARN，收到：${String(task.reasonCode)}`);
  if (!nonEmpty(task.taskId) || !nonEmpty(task.unitId) || !nonEmpty(task.title) || typeof task.minutes !== 'number') {
    fail('E_TASK_FIELDS', 'P-204 relearnTask 缺少 taskId/unitId/title/minutes');
  }
  return {
    unitId: task.unitId,
    taskId: task.taskId,
    title: task.title,
    reasonCode: 'R2',
    minutes: task.minutes,
    source: 'dueQueue'
  };
}

export function projectP209ReviewTask(localTask, context = {}) {
  if (!localTask || typeof localTask !== 'object') fail('E_LOCAL_TASK', '缺少 P-209 本地 reviewTask');
  if (localTask.reasonCode !== 'R2_RELEARN') fail('E_LOCAL_REASON', 'P-209 本地 reviewTask 必须为 R2_RELEARN');
  if (!Array.isArray(localTask.questionIds) || localTask.questionIds.length === 0) fail('E_LOCAL_QUESTION_IDS', 'P-209 本地 reviewTask 缺 questionIds');
  if (!ACTIONABLE_REVIEW_STATUSES.has(localTask.status)) {
    fail('E_REVIEW_STATUS', `P-209 本地 reviewTask.status 必须为 pending/failed，收到：${String(localTask.status)}；已 passed 的任务不得重复投影回炉`);
  }
  if (!nonEmpty(context.today)) fail('E_TODAY', '缺少 today（P-204 任务的 due 取任务出现当天）');
  const groups = groupWrongQuestionsByUnit({ wrongQuestionIds: localTask.questionIds, questionRelations: context.questionRelations });
  const tasks = groups.map((g) => {
    const p204Task = toP204RelearnTask({
      unitId: g.unitId,
      pendingQuestionIds: g.questionIds,
      today: context.today,
      href: context.href || ''
    });
    return { p204Task, p201Item: toP201TodayPlanItem(p204Task) };
  });
  return {
    tasks,
    localOnly: {
      id: localTask.id ?? null,
      taskId: localTask.taskId ?? null,
      dueDate: localTask.dueDate ?? null,
      status: localTask.status ?? null,
      passedAt: localTask.passedAt ?? null,
      nextDue: localTask.nextDue ?? null,
      source: localTask.source ?? null
    },
    contractNotes: {
      dueDate: 'P-204 relearnTask 的 due 取任务出现当天 today；本地 dueDate 仅 UI 显示',
      status: 'P-204 不接收外部 status 写入；状态由客观证据/判定派生',
      nextDue: '由 ReviewEngine 计算，本地 nextDue 不外写',
      source: 'P-204 用 relearn，P-201 投影用 dueQueue；p209-v6-exam 仅留本地层'
    }
  };
}
