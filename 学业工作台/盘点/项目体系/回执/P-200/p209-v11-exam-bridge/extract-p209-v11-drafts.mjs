export const SCHEMA = 'shouzhong/p200/p209-v11-exam-drafts/v0.1';
export const P209_V11_STORAGE_KEY = 'p209-v11-bio-exam-state-v1';
export const ACTIONABLE_REVIEW_STATUSES = new Set(['pending', 'failed']);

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

export function extractP209V11Drafts({ state, questions, examId = 'p209-v11-bio-exam-20261230', storageKey = P209_V11_STORAGE_KEY } = {}) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    fail('E_V11_STATE', '缺少 v11 localStorage 状态对象');
  }
  if (!Array.isArray(questions) || questions.length === 0) {
    fail('E_V11_QUESTIONS', '缺少 v11 questions 数组');
  }
  if (state.version !== 1) fail('E_V11_STATE_VERSION', `v11 state.version 必须为 1，收到 ${String(state.version)}`);
  const attempt = state.attempt;
  if (!attempt || typeof attempt !== 'object') fail('E_V11_ATTEMPT', 'v11 state 尚无 attempt（未交卷）');
  const submittedAt = attempt.submittedAt;
  if (typeof submittedAt !== 'string' || !Number.isFinite(Date.parse(submittedAt))) {
    fail('E_V11_SUBMITTED_AT', 'attempt.submittedAt 不是合法时间');
  }
  const results = asArray(attempt.results);
  if (results.length !== questions.length) {
    fail('E_V11_RESULTS', `attempt.results 数量 ${results.length} 与 questions ${questions.length} 不一致`);
  }
  const byId = new Map(questions.map((q) => [q.id, q]));
  const seen = new Set();
  const objectiveDrafts = [];
  const subjectiveSelfEval = [];
  const localOnlyAttempt = {
    examId,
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
    if (!r || typeof r.id !== 'string') fail('E_V11_RESULT_ID', 'attempt.results 存在缺 id 项');
    if (seen.has(r.id)) fail('E_V11_RESULT_DUP', `attempt.results 重复题号 ${r.id}`);
    seen.add(r.id);
    const q = byId.get(r.id);
    if (!q) fail('E_V11_RESULT_UNKNOWN', `attempt.results 出现未知题号 ${r.id}`);
    if (q.kind === 'choice') {
      if (r.auto !== true || typeof r.correct !== 'boolean') {
        fail('E_V11_OBJECTIVE_SHAPE', `${q.id} 为选择题但结果为非自动判分`);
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
          knowledge: q.knowledge ?? null
        }
      });
    } else {
      if (r.auto !== false) fail('E_V11_SUBJECTIVE_SHAPE', `${q.id} 为非选择题但结果标为自动判分`);
      const ev = state.selfEval && state.selfEval[q.id] ? state.selfEval[q.id] : null;
      subjectiveSelfEval.push({
        questionId: q.id,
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
    if (!seen.has(q.id)) fail('E_V11_RESULT_MISSING', `questions 中 ${q.id} 未出现在 attempt.results`);
  }

  const actionableReviewTasks = [];
  const heldReviewTasks = [];
  const rt = state.reviewTask;
  if (rt && typeof rt === 'object') {
    if (!Array.isArray(rt.questionIds) || rt.questionIds.length === 0) {
      fail('E_V11_REVIEW_IDS', 'reviewTask 缺 questionIds');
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
    storageKey,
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
  if (!localTask || typeof localTask !== 'object') fail('E_LOCAL_TASK', '缺少本地 reviewTask');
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
