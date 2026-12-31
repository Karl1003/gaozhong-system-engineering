export const SCHEMA = 'shouzhong/p200/p209-v15v16-exam-drafts/v0.1';
export const ACTIONABLE_REVIEW_STATUSES = new Set(['pending', 'failed']);
export const PROFILES = {
  v15: {
    examId: 'p209-v15-en-exam-20261231',
    storageKey: 'p209-v15-en-exam-state-v1',
    subject: 'YY'
  },
  v16: {
    examId: 'p209-v16-yw-exam-20261231',
    storageKey: 'p209-v16-yw-exam-state-v1',
    subject: 'YW'
  }
};

const asArray = (v) => (Array.isArray(v) ? v : []);

function fail(code, message) {
  const e = new Error(message);
  e.code = code;
  throw e;
}

function normalizeAnswer(raw) {
  if (raw && typeof raw === 'object' && 'text' in raw) return String(raw.text || '');
  return raw == null ? '' : String(raw);
}

export function extractP209V15V16Drafts({ state, questions, profile = 'v15', examId, storageKey } = {}) {
  const cfg = PROFILES[profile] || PROFILES.v15;
  const resolvedExamId = examId || cfg.examId;
  const resolvedStorageKey = storageKey || cfg.storageKey;
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    fail('E_P200_EXAM_STATE', `缺少 ${profile} localStorage 状态对象`);
  }
  if (!Array.isArray(questions) || questions.length === 0) {
    fail('E_P200_EXAM_QUESTIONS', `缺少 ${profile} questions 数组`);
  }
  if (state.version !== 1) fail('E_P200_EXAM_STATE_VERSION', `${profile} state.version 必须为 1，收到 ${String(state.version)}`);
  const attempt = state.attempt;
  if (!attempt || typeof attempt !== 'object') fail('E_P200_EXAM_ATTEMPT', `${profile} state 尚无 attempt（未交卷）`);
  const submittedAt = attempt.submittedAt;
  if (typeof submittedAt !== 'string' || !Number.isFinite(Date.parse(submittedAt))) {
    fail('E_P200_EXAM_SUBMITTED_AT', `${profile} attempt.submittedAt 不是合法时间`);
  }
  const results = asArray(attempt.results);
  if (results.length !== questions.length) {
    fail('E_P200_EXAM_RESULTS', `${profile} attempt.results 数量 ${results.length} 与 questions ${questions.length} 不一致`);
  }
  const byId = new Map(questions.map((q) => [q.id, q]));
  const seen = new Set();
  const objectiveDrafts = [];
  const subjectiveSelfEval = [];
  const localOnlyAttempt = {
    examId: resolvedExamId,
    submittedAt,
    elapsedSeconds: attempt.elapsedSeconds ?? null,
    autoSubmitted: attempt.autoSubmitted === true,
    objectiveScore: attempt.objectiveScore ?? null,
    objectiveMax: attempt.objectiveMax ?? null,
    wrongIds: asArray(attempt.wrongIds).slice(),
    diagnosis: attempt.diagnosis || null,
    errorTypes: state.errorTypes && typeof state.errorTypes === 'object' ? { ...state.errorTypes } : {},
    reflection: state.reflection && typeof state.reflection === 'object' ? { ...state.reflection } : null
  };

  for (const r of results) {
    if (!r || typeof r.id !== 'string') fail('E_P200_EXAM_RESULT_ID', `${profile} attempt.results 存在缺 id 项`);
    if (seen.has(r.id)) fail('E_P200_EXAM_RESULT_DUP', `${profile} attempt.results 重复题号 ${r.id}`);
    seen.add(r.id);
    const q = byId.get(r.id);
    if (!q) fail('E_P200_EXAM_RESULT_UNKNOWN', `${profile} attempt.results 出现未知题号 ${r.id}`);
    if (r.auto === true) {
      if (typeof r.correct !== 'boolean') {
        fail('E_P200_EXAM_OBJECTIVE_SHAPE', `${q.id} 标为自动判分但 correct 不是 boolean`);
      }
      if (!['choice', 'fill', 'duanju'].includes(q.kind)) {
        fail('E_P200_EXAM_OBJECTIVE_KIND', `${q.id} 标为自动判分但 kind=${String(q.kind)} 不在 choice/fill/duanju`);
      }
      const response = normalizeAnswer(r.yours);
      const value = {
        self: false,
        mode: 'exam',
        correct: r.correct,
        result: r.correct ? 'correct' : 'wrong',
        score: r.points ?? null,
        maxScore: q.maxScore ?? null
      };
      if (response) value.response = response;
      objectiveDrafts.push({
        kind: 'quiz_attempt',
        evidenceMode: 'auto',
        at: submittedAt,
        refs: { questionId: q.id, examId: localOnlyAttempt.examId },
        value,
        localOnly: {
          score: r.points ?? null,
          maxScore: q.maxScore ?? null,
          correctAnswer: r.correctAnswer ?? q.answer ?? null,
          knowledge: q.knowledge ?? null,
          questionKind: q.kind
        }
      });
    } else {
      if (r.auto !== false) fail('E_P200_EXAM_RESULT_AUTO', `${q.id} 的 auto 必须为 boolean`);
      if (!['short', 'essay'].includes(q.kind)) {
        fail('E_P200_EXAM_SUBJECTIVE_KIND', `${q.id} 标为非自动判分但 kind=${String(q.kind)} 不在 short/essay`);
      }
      const ev = state.selfEval && state.selfEval[q.id] ? state.selfEval[q.id] : null;
      subjectiveSelfEval.push({
        questionId: q.id,
        kind: q.kind,
        knowledge: q.knowledge ?? null,
        maxScore: q.maxScore ?? null,
        evidenceMode: 'self',
        self: true,
        rating: ev && ev.rating ? ev.rating : 'unrated',
        parts: ev && Array.isArray(ev.parts) ? ev.parts.slice() : null,
        responseCharacters: normalizeAnswer(r.yours).length,
        localOnly: true,
        p203Eligible: false
      });
    }
  }

  for (const q of questions) {
    if (!seen.has(q.id)) fail('E_P200_EXAM_RESULT_MISSING', `${profile} questions 中 ${q.id} 未出现在 attempt.results`);
  }

  const actionableReviewTasks = [];
  const heldReviewTasks = [];
  const rt = state.reviewTask;
  if (rt && typeof rt === 'object') {
    if (!Array.isArray(rt.questionIds) || rt.questionIds.length === 0) {
      fail('E_P200_EXAM_REVIEW_IDS', `${profile} reviewTask 缺 questionIds`);
    }
    const status = typeof rt.status === 'string' ? rt.status : '';
    if (ACTIONABLE_REVIEW_STATUSES.has(status)) {
      actionableReviewTasks.push({
        id: rt.id ?? null,
        dueDate: rt.dueDate ?? null,
        questionIds: rt.questionIds.slice(),
        reasonCode: rt.reasonCode ?? null,
        source: rt.source ?? null,
        status,
        createdAt: rt.createdAt ?? null,
        reviewAttemptsCount: asArray(rt.reviewAttempts).length
      });
    } else {
      heldReviewTasks.push({
        id: rt.id ?? null,
        dueDate: rt.dueDate ?? null,
        questionIds: rt.questionIds.slice(),
        reasonCode: rt.reasonCode ?? null,
        source: rt.source ?? null,
        status,
        passedAt: rt.passedAt ?? null,
        nextDue: rt.nextDue ?? null,
        reviewAttemptsCount: asArray(rt.reviewAttempts).length,
        heldReason: status === 'passed' ? 'passed_review_must_not_requeue' : 'status_not_actionable'
      });
    }
  }

  return {
    schema: SCHEMA,
    profile,
    examId: resolvedExamId,
    storageKey: resolvedStorageKey,
    baseDate: state.baseDate ?? null,
    attempt: localOnlyAttempt,
    objectiveDrafts,
    subjectiveSelfEval,
    actionableReviewTasks,
    heldReviewTasks,
    counts: {
      objectiveDrafts: objectiveDrafts.length,
      objectiveCorrect: objectiveDrafts.filter((d) => d.value.correct === true).length,
      objectiveWrong: objectiveDrafts.filter((d) => d.value.correct === false).length,
      subjectiveSelfEval: subjectiveSelfEval.length,
      subjectiveRated: subjectiveSelfEval.filter((s) => ['full', 'partial', 'none'].includes(s.rating)).length,
      actionableReviewTasks: actionableReviewTasks.length,
      heldReviewTasks: heldReviewTasks.length
    }
  };
}

export function makePendingReviewTask(localTask) {
  if (!localTask || typeof localTask !== 'object') fail('E_P200_EXAM_LOCAL_TASK', '缺少本地 reviewTask');
  return {
    id: localTask.id,
    dueDate: localTask.dueDate,
    questionIds: Array.isArray(localTask.questionIds) ? localTask.questionIds.slice() : [],
    reasonCode: localTask.reasonCode,
    source: localTask.source,
    status: 'pending',
    createdAt: localTask.createdAt,
    reviewAttempts: [],
    passedAt: null,
    nextDue: null
  };
}
