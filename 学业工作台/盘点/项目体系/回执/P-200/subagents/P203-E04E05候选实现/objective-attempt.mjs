/* objective-attempt.mjs · P-203 E04/E05 候选参考实现（草案，纯函数 ES module，无外部依赖）
 * 口径依据（只读）：回执/P-203/objective-attempt-接口示例.md、E04-E05-验收向量.md、e04-e05-vectors.json、
 *   20261229-第五棒-合入交接单.md；G6 读侧门槛统一为 refs.evidenceMode==='auto' && value.self===false。
 * 边界：不读写 localStorage、不发起网络、不 import 应用代码；appendQuizAttempt 只操作传入的 store 对象。
 */

export const SCHEMA = 'shouzhong/p203/objective-attempt-impl/v0.1-draft';

export const REASON = Object.freeze({
  MISSING_QUESTION_ID: 'MISSING_QUESTION_ID',
  INVALID_EVIDENCE_MODE: 'INVALID_EVIDENCE_MODE',
  INVALID_SELF_VERDICT: 'INVALID_SELF_VERDICT',
  EVIDENCE_MODE_SELF_WITH_SELF_FALSE: 'EVIDENCE_MODE_SELF_WITH_SELF_FALSE',
  EVIDENCE_MODE_AUTO_WITH_SELF_TRUE: 'EVIDENCE_MODE_AUTO_WITH_SELF_TRUE',
  SELF_SHAPE_VIOLATION: 'SELF_SHAPE_VIOLATION',
  CORRECT_RESULT_MISMATCH: 'CORRECT_RESULT_MISMATCH',
  SELF_FLAG_MISSING: 'SELF_FLAG_MISSING',
  INVALID_EVENT: 'INVALID_EVENT',
  INVALID_EVENT_KIND: 'INVALID_EVENT_KIND',
  INVALID_CORRECT: 'INVALID_CORRECT',
  MISSING_EVENT_ID: 'MISSING_EVENT_ID',
  MISSING_TS: 'MISSING_TS',
  INVALID_TS: 'INVALID_TS',
  MISSING_SESSION_ID: 'MISSING_SESSION_ID',
  INVALID_KIND: 'INVALID_KIND',
  INVALID_ANSWER_RULE: 'INVALID_ANSWER_RULE',
  UNSUPPORTED_NORMALIZE_STEP: 'UNSUPPORTED_NORMALIZE_STEP',
  INVALID_STORE: 'INVALID_STORE',
  APPEND_FAILED: 'APPEND_FAILED',
  INTERNAL_ERROR: 'INTERNAL_ERROR'
});

/* 面向用户的错误文案映射：只给中文说明，不含裸错误码 / 英文堆栈（E05-10）。 */
export const ERROR_COPY = Object.freeze({
  MISSING_QUESTION_ID: '缺少题号，这次作答无法记录。',
  INVALID_EVIDENCE_MODE: '这道题的证据模式无法识别，这次作答未记录。',
  INVALID_SELF_VERDICT: '自评结果只能选“已掌握”或“待巩固”。',
  EVIDENCE_MODE_SELF_WITH_SELF_FALSE: '自评题不能按自动判分记录。',
  EVIDENCE_MODE_AUTO_WITH_SELF_TRUE: '自动判分题不能写成自评记录。',
  SELF_SHAPE_VIOLATION: '自评记录格式不符合规范，未记录。',
  CORRECT_RESULT_MISMATCH: '判分结果前后不一致，未记录。',
  SELF_FLAG_MISSING: '缺少自评标记，未记录。',
  INVALID_EVENT: '作答记录格式无效。',
  INVALID_EVENT_KIND: '不是作答类记录，未写入。',
  INVALID_CORRECT: '判分布尔值缺失或格式不对，未记录。',
  MISSING_EVENT_ID: '缺少记录编号，未记录。',
  MISSING_TS: '缺少作答时间，未记录。',
  INVALID_TS: '作答时间格式无法识别，未记录。',
  MISSING_SESSION_ID: '缺少练习场次，未记录。',
  INVALID_KIND: '题型无法识别，未判分。',
  INVALID_ANSWER_RULE: '这道题缺少可用的判分规则，未判分。',
  UNSUPPORTED_NORMALIZE_STEP: '判分归一化规则暂不支持，未判分。',
  INVALID_STORE: '作答存储不可用，这次作答未保存。',
  APPEND_FAILED: '作答保存失败，不影响继续练习。',
  INTERNAL_ERROR: '处理作答时出现异常，不影响继续练习。',
  DEFAULT: '作答未保存，不影响继续练习。'
});

/* E05-10 自评结果区文案（只显示自评档，不显示客观对错/答对率）。 */
export const SELF_RESULT_COPY = Object.freeze({
  label: '自评不计掌握',
  showsSelfVerdict: true,
  showsCorrectWrong: false,
  showsObjectiveRatio: false,
  verdictText: Object.freeze({ pass: '自评档：已掌握', keep: '自评档：待巩固' })
});

export const SELF_VERDICTS = Object.freeze(['pass', 'keep']);
export const EVIDENCE_MODES = Object.freeze(['auto', 'self', 'none']);

export function describeAttemptError(error) {
  const code = error && typeof error === 'object' ? error.code : error;
  return ERROR_COPY[code] || ERROR_COPY.DEFAULT;
}

export function describeAppendError(_error) {
  return '这次作答没有保存成功，不影响继续练习。';
}

export function resolveEvidenceMode(item) {
  if (!item || typeof item !== 'object') return null;
  const raw = item.evidenceMode !== undefined ? item.evidenceMode : (item.refs ? item.refs.evidenceMode : undefined);
  return EVIDENCE_MODES.includes(raw) ? raw : null;
}

/* E05-1 / E05-5：模式解析单一来源；auto 才显示提交并调用判分，self 归 self 桶，none 不产事件。 */
export function resolveAttemptUiMode(item) {
  const mode = resolveEvidenceMode(item);
  return {
    resolvedMode: mode,
    autoSubmitAllowed: mode === 'auto',
    autoSubmitVisible: mode === 'auto',
    gradingInvoked: mode === 'auto',
    statusBucket: mode === 'self' ? 'self' : (mode === 'auto' ? 'done' : 'none'),
    selfVerdictButtons: mode === 'self' ? ['pass', 'keep'] : []
  };
}

export function isSelfAttempt(event) {
  return !!(event && event.kind === 'quiz_attempt' && event.value && event.value.self === true);
}

/* G6 统一读侧门槛：quiz_attempt + questionId 非空 + refs.evidenceMode==='auto' + value.self===false */
export function isObjectiveAttempt(event) {
  return !!(event && event.kind === 'quiz_attempt' && event.refs && event.refs.questionId && event.refs.evidenceMode === 'auto' && event.value && event.value.self === false);
}

/* 只读分类（DR-01：旧 self 误写 correct/result 仍归一为 self_report；不改写入参）。 */
export function classifyQuizAttemptEvent(event) {
  if (isSelfAttempt(event)) return { derivedClass: 'self_report', isSelfAttempt: true, isObjectiveAttempt: false };
  if (isObjectiveAttempt(event)) return { derivedClass: 'objective_attempt', isSelfAttempt: false, isObjectiveAttempt: true };
  return { derivedClass: 'none', isSelfAttempt: false, isObjectiveAttempt: false };
}

function normalizeChoice(rule, response) {
  let s = Array.isArray(response) ? response[0] : response;
  s = String(s === null || s === undefined ? '' : s);
  const steps = Array.isArray(rule.normalize) && rule.normalize.length ? rule.normalize : ['trim', 'uppercase'];
  for (const step of steps) {
    if (step === 'trim') s = s.trim();
    else if (step === 'uppercase') s = s.toUpperCase();
    else if (step === 'lowercase') s = s.toLowerCase();
    else if (step === 'unicode-nfkc') s = s.normalize('NFKC');
    else if (step === 'remove-whitespace') s = s.replace(/\s+/g, '');
    else if (step === 'normalize-minus') s = s.replace(/[−－–—]/g, '-');
    else throw new Error('UNSUPPORTED:' + step);
  }
  const inSpace = Array.isArray(rule.answerSpace) ? rule.answerSpace.includes(s) : true;
  const correctKey = String(rule.correct === null || rule.correct === undefined ? '' : rule.correct);
  const correct = rule.unique !== false ? (s.length === 1 && inSpace && s === correctKey) : (s === correctKey);
  return { correct, ruleVersion: 'single-choice-v1', normalized: s };
}

function normalizeFill(rule, value) {
  let s = String(value === null || value === undefined ? '' : value);
  const steps = Array.isArray(rule.normalize) && rule.normalize.length
    ? rule.normalize
    : ['unicode-nfkc', 'remove-whitespace', 'lowercase', 'normalize-minus', 'strip-trailing-punctuation'];
  for (const step of steps) {
    if (step === 'unicode-nfkc') s = s.normalize('NFKC');
    else if (step === 'remove-whitespace') s = s.replace(/\s+/g, '');
    else if (step === 'lowercase') s = s.toLowerCase();
    else if (step === 'normalize-minus') s = s.replace(/[−－–—]/g, '-');
    else if (step === 'strip-leading-a-in') s = s.replace(/^a∈/, '');
    else if (step === 'strip-leading-point') s = s.replace(/^点/, '');
    else if (step === 'strip-trailing-punctuation') s = s.replace(/[.。,，；;]+$/g, '');
    else if (step === 'strip-unit-suffix') {
      const suffixes = [...(rule.unitSuffixes || [])].map((x) => String(x).toLowerCase()).sort((a, b) => b.length - a.length);
      const low = s.toLowerCase();
      for (const suffix of suffixes) {
        if (suffix && low.endsWith(suffix)) {
          s = s.slice(0, s.length - suffix.length);
          break;
        }
      }
    } else {
      throw new Error('UNSUPPORTED:' + step);
    }
  }
  return s;
}

function parseNumeric(s) {
  if (/^-?\d+(?:\.\d+)?$/.test(s)) return Number(s);
  const m = /^(-?\d+)\/(\d+)$/.exec(s);
  if (m && Number(m[2]) !== 0) return Number(m[1]) / Number(m[2]);
  return null;
}

function gradeFillSingle(rule, response) {
  const s = normalizeFill(rule, response);
  let correct = false;
  if (s !== '') {
    if (rule.numeric === true) {
      const got = parseNumeric(s);
      if (got !== null) {
        const canonical = Number(rule.canonical);
        const tol = rule.numericAbsTol === undefined ? 0 : Number(rule.numericAbsTol);
        if (Number.isFinite(canonical) && Math.abs(got - canonical) <= tol) correct = true;
      }
    }
    if (!correct) {
      for (const eq of [rule.canonical, ...(rule.equivalents || [])]) {
        if (eq === null || eq === undefined) continue;
        if (normalizeFill(rule, eq) === s) { correct = true; break; }
      }
    }
  }
  return { correct, ruleVersion: 'fill-v2', normalized: s };
}

function gradeFill(rule, response) {
  if (!Array.isArray(response)) return gradeFillSingle(rule, response);
  if (response.length === 1) return gradeFillSingle(rule, response[0]);
  const canonArr = Array.isArray(rule.canonical) ? rule.canonical : (Array.isArray(rule.canonicals) ? rule.canonicals : null);
  const normalized = response.map((v) => normalizeFill(rule, v));
  let correct = false;
  if (canonArr && canonArr.length === response.length) {
    correct = response.every((v, i) => normalizeFill(rule, v) === normalizeFill(rule, canonArr[i]));
  }
  return { correct, ruleVersion: 'fill-v2', normalized: normalized.join('|') };
}

/* gradeObjectiveAttempt(question, response)
 * - question.evidenceMode==='self' → 不判分，返回 outcome:'self'；'none' → outcome:'none'；缺省/auto → 判分。
 * - choice：normalize(trim/uppercase) + answerSpace + correct → single-choice-v1。
 * - fill：NFKC/去空白/小写/负号归一/去尾标点/去单位后缀 → 数值或分数容差或等价写法 → fill-v2。
 * - response 接受 string | string[]（单空数组与单空字符串等价，保留原答由调用方保存）。
 */
export function gradeObjectiveAttempt(question, response) {
  const q = question && typeof question === 'object' ? question : {};
  const rule = q.answerRule && typeof q.answerRule === 'object' ? q.answerRule : null;
  const kind = q.kind === 'choice' || q.kind === 'fill'
    ? q.kind
    : (rule ? (rule.type === 'fill' ? 'fill' : (rule.type === 'single-choice' || rule.type === 'choice' ? 'choice' : null)) : null);
  const rawMode = q.evidenceMode;
  if (rawMode === 'self') return { outcome: 'self', mode: 'self', kind, correct: null, result: 'self', ruleVersion: null, normalized: null };
  if (rawMode === 'none') return { outcome: 'none', mode: 'none', kind, correct: null, result: 'none', ruleVersion: null, normalized: null };
  if (rawMode !== undefined && rawMode !== 'auto') {
    return { outcome: 'invalid', mode: String(rawMode), kind, correct: null, result: null, ruleVersion: null, normalized: null, reason: REASON.INVALID_EVIDENCE_MODE };
  }
  if (!rule) return { outcome: 'invalid', mode: 'auto', kind, correct: null, result: null, ruleVersion: null, normalized: null, reason: REASON.INVALID_ANSWER_RULE };
  if (!kind) return { outcome: 'invalid', mode: 'auto', kind: null, correct: null, result: null, ruleVersion: null, normalized: null, reason: REASON.INVALID_KIND };
  try {
    const graded = kind === 'choice' ? normalizeChoice(rule, response) : gradeFill(rule, response);
    return {
      outcome: 'graded',
      mode: 'auto',
      kind,
      correct: graded.correct === true,
      result: graded.correct === true ? 'correct' : 'wrong',
      ruleVersion: graded.ruleVersion,
      normalized: graded.normalized === undefined ? null : graded.normalized
    };
  } catch (err) {
    const msg = err && err.message ? String(err.message) : '';
    const reason = msg.startsWith('UNSUPPORTED:') ? REASON.UNSUPPORTED_NORMALIZE_STEP : REASON.INVALID_ANSWER_RULE;
    return { outcome: 'invalid', mode: 'auto', kind, correct: null, result: null, ruleVersion: null, normalized: null, reason };
  }
}

function rejected(reason) {
  return { outcome: 'rejected', valid: false, derivedClass: 'none', reason, event: null };
}

/* validateQuizAttemptEvent(event)：事件结构/枚举/状态校验（不改入参、不抛）。 */
export function validateQuizAttemptEvent(event) {
  if (!event || typeof event !== 'object') return { valid: false, derivedClass: 'none', reason: REASON.INVALID_EVENT };
  if (event.kind !== 'quiz_attempt') return { valid: false, derivedClass: 'none', reason: REASON.INVALID_EVENT_KIND };
  if (!event.refs || typeof event.refs !== 'object' || !event.refs.questionId) return { valid: false, derivedClass: 'none', reason: REASON.MISSING_QUESTION_ID };
  const mode = event.refs.evidenceMode;
  if (mode !== 'auto' && mode !== 'self') return { valid: false, derivedClass: 'none', reason: REASON.INVALID_EVIDENCE_MODE };
  const value = event.value && typeof event.value === 'object' ? event.value : {};
  if (mode === 'self' && value.self !== true) return { valid: false, derivedClass: 'none', reason: REASON.EVIDENCE_MODE_SELF_WITH_SELF_FALSE };
  if (mode === 'auto' && value.self === true) return { valid: false, derivedClass: 'none', reason: REASON.EVIDENCE_MODE_AUTO_WITH_SELF_TRUE };
  if (value.self === true) {
    const allowed = ['correct', 'result', 'selfVerdict', 'mode', 'self'];
    const keysOk = Object.keys(value).every((k) => allowed.includes(k));
    const shapeOk = value.correct === null && value.result === 'self' && SELF_VERDICTS.includes(value.selfVerdict) && typeof value.mode === 'string' && value.self === true && keysOk;
    if (!shapeOk) return { valid: false, derivedClass: 'none', reason: REASON.SELF_SHAPE_VIOLATION };
    return { valid: true, derivedClass: 'self_report', reason: null };
  }
  if (value.self === false) {
    if (typeof value.correct !== 'boolean') return { valid: false, derivedClass: 'none', reason: REASON.INVALID_CORRECT };
    if (value.correct === true && value.result !== 'correct') return { valid: false, derivedClass: 'none', reason: REASON.CORRECT_RESULT_MISMATCH };
    if (value.correct === false && value.result !== 'wrong') return { valid: false, derivedClass: 'none', reason: REASON.CORRECT_RESULT_MISMATCH };
    return { valid: true, derivedClass: 'objective_attempt', reason: null };
  }
  return { valid: false, derivedClass: 'none', reason: REASON.SELF_FLAG_MISSING };
}

/* deriveEvidenceEvent(attempt)
 * attempt 形状（兼容接口示例 + 向量 request）：
 * { questionId, evidenceMode, kind, response, selfVerdict, mode, eventId|id, ts, sessionId,
 *   context|refs: { subject, source, secId, typeId, level, unitId, taskId?, nodeIds?, title? },
 *   question?: { kind, answerRule, answer } | answerRule? | answer? , self?: boolean }
 * 返回与 e04-e05-vectors.json construct expected 同形状：
 * { outcome:'event'|'none'|'rejected', valid, derivedClass:'objective_attempt'|'self_report'|'none', reason, event }
 * 不抛出；缺字段/非法枚举/非法状态均返回结构化 rejection。
 */
export function deriveEvidenceEvent(attempt) {
  try {
    const a = attempt && typeof attempt === 'object' ? attempt : {};
    const refsIn = a.refs && typeof a.refs === 'object' ? a.refs : {};
    const questionId = a.questionId !== undefined ? a.questionId : refsIn.questionId;
    if (typeof questionId !== 'string' || !questionId.trim()) return rejected(REASON.MISSING_QUESTION_ID);

    const evidenceMode = a.evidenceMode !== undefined ? a.evidenceMode : refsIn.evidenceMode;
    if (!EVIDENCE_MODES.includes(evidenceMode)) return rejected(REASON.INVALID_EVIDENCE_MODE);

    const explicitSelf = a.self !== undefined ? a.self : (a.value && typeof a.value === 'object' ? a.value.self : undefined);
    if (evidenceMode === 'self' && explicitSelf === false) return rejected(REASON.EVIDENCE_MODE_SELF_WITH_SELF_FALSE);
    if (evidenceMode === 'auto' && explicitSelf === true) return rejected(REASON.EVIDENCE_MODE_AUTO_WITH_SELF_TRUE);

    if (evidenceMode === 'none') {
      return { outcome: 'none', valid: true, derivedClass: 'none', reason: null, event: null };
    }

    const eventId = a.eventId !== undefined ? a.eventId : a.id;
    if (typeof eventId !== 'string' || !eventId.trim()) return rejected(REASON.MISSING_EVENT_ID);
    const ts = a.ts;
    if (typeof ts !== 'string' || !ts.trim()) return rejected(REASON.MISSING_TS);
    if (!/T/.test(ts) || Number.isNaN(Date.parse(ts))) return rejected(REASON.INVALID_TS);
    const sessionId = a.sessionId;
    if (typeof sessionId !== 'string' || !sessionId.trim()) return rejected(REASON.MISSING_SESSION_ID);
    const mode = typeof a.mode === 'string' && a.mode ? a.mode : 'follow';

    const ctx = a.context && typeof a.context === 'object' ? a.context : refsIn;
    const refs = { questionId };
    for (const key of ['subject', 'source', 'secId', 'typeId', 'level', 'unitId']) {
      if (ctx[key] !== undefined) refs[key] = ctx[key];
    }
    if (ctx.taskId !== undefined) refs.taskId = ctx.taskId;
    refs.evidenceMode = evidenceMode;
    if (Array.isArray(ctx.nodeIds)) refs.nodeIds = ctx.nodeIds.slice();
    refs.title = ctx.title !== undefined ? ctx.title : questionId;
    refs.errorTag = '';

    let value;
    let derivedClass;
    if (evidenceMode === 'self') {
      const selfVerdict = a.selfVerdict;
      if (!SELF_VERDICTS.includes(selfVerdict)) return rejected(REASON.INVALID_SELF_VERDICT);
      value = { correct: null, result: 'self', selfVerdict, mode, self: true };
      derivedClass = 'self_report';
    } else {
      const q = a.question && typeof a.question === 'object'
        ? a.question
        : { kind: a.kind, answerRule: a.answerRule, answer: a.answer };
      const kind = a.kind !== undefined ? a.kind : q.kind;
      if (kind !== undefined && kind !== 'choice' && kind !== 'fill') return rejected(REASON.INVALID_KIND);
      const grade = gradeObjectiveAttempt({ kind, answerRule: q.answerRule, answerRuleVersion: q.answerRuleVersion, evidenceMode: 'auto' }, a.response !== undefined ? a.response : (a.value && a.value.response));
      if (grade.outcome !== 'graded') return rejected(grade.reason || REASON.INVALID_ANSWER_RULE);
      value = {
        mode,
        self: false,
        correct: grade.correct,
        result: grade.result,
        gradedBy: 'auto',
        answerRuleVersion: grade.ruleVersion,
        response: a.response !== undefined ? a.response : (a.value && a.value.response)
      };
      refs.errorTag = grade.correct ? '' : '错因未标';
      derivedClass = 'objective_attempt';
    }

    const event = { id: eventId, ts, kind: 'quiz_attempt', refs, value, sessionId };
    const check = validateQuizAttemptEvent(event);
    if (!check.valid) return rejected(check.reason);
    return { outcome: 'event', valid: true, derivedClass, reason: null, event };
  } catch (_err) {
    return rejected(REASON.INTERNAL_ERROR);
  }
}

/* appendQuizAttempt(store, event)
 * store 形状（按 E05 示例适配，均为可选）：
 * { events?: [], append?: (event)=>void, storage?: {getItem,setItem}, storageKey?: 'sz_events',
 *   selfCount?, objectiveAttempts?, objectiveCorrectQuestions?, pendingQuestionIds?, dueQueue? }
 * 写入异常/非法事件必须捕获并返回 { ok:false, error:{code,message} }，不抛出；pendingQuestionIds/dueQueue 永不改写。
 * 成功返回 { ok:true, derivedClass, error:null }；self 只增 selfCount，不增客观计数。
 */
export function appendQuizAttempt(store, event) {
  const copyOf = (v) => ERROR_COPY[v] || ERROR_COPY.DEFAULT;
  try {
    if (!store || typeof store !== 'object') return { ok: false, derivedClass: 'none', error: { code: REASON.INVALID_STORE, message: copyOf(REASON.INVALID_STORE) } };
    const check = validateQuizAttemptEvent(event);
    if (!check.valid) return { ok: false, derivedClass: 'none', error: { code: check.reason, message: copyOf(check.reason) } };

    if (typeof store.append === 'function') {
      const r = store.append(event);
      if (r === false) throw new Error('append returned false');
    } else if (store.storage && typeof store.storage.setItem === 'function') {
      const key = store.storageKey || 'sz_events';
      const raw = typeof store.storage.getItem === 'function' ? store.storage.getItem(key) : null;
      const list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) throw new Error('event storage is not an array');
      list.push(event);
      store.storage.setItem(key, JSON.stringify(list));
    } else if (Array.isArray(store.events)) {
      store.events.push(event);
    } else if (store.events === undefined || store.events === null) {
      store.events = [event];
    } else {
      throw new Error('no append writer');
    }

    const cls = check.derivedClass;
    if (cls === 'self_report') {
      store.selfCount = (typeof store.selfCount === 'number' ? store.selfCount : 0) + 1;
    } else if (cls === 'objective_attempt') {
      store.objectiveAttempts = (typeof store.objectiveAttempts === 'number' ? store.objectiveAttempts : 0) + 1;
      if (event.value && event.value.correct === true) {
        store.objectiveCorrectQuestions = (typeof store.objectiveCorrectQuestions === 'number' ? store.objectiveCorrectQuestions : 0) + 1;
      }
    }
    return { ok: true, derivedClass: cls, error: null };
  } catch (err) {
    const code = err && err.code ? String(err.code) : REASON.APPEND_FAILED;
    const message = describeAppendError(err);
    return { ok: false, derivedClass: 'none', error: { code, message } };
  }
}