/* P-204 候选纯函数模块（草案，未并入产品）：错题回炉最小路径 + 统一 dueQueue 读模型
   边界：
   - 不新增第二个复习队列：只读 P-203 证据事件 + P-208 阶段包口径，输出可被 P-201 todayPlan 消费的任务。
   - 自评不计：self 事件不进入 objective attempt，不产生回炉、不写已过关。
   - 不伪造到期：到期只看 ReviewEngine 的复测队列；回炉只看最近一次客观作答是否答错。
   - 不改 应用/、content/；候选由主线/有写权者合入。 */

export const INTERVALS = [1, 3, 7, 14];

export const DUE_REASON = {
  EMPTY_SELF_ONLY: 'DQ_EMPTY_SELF_ONLY',
  EMPTY_NO_EVIDENCE: 'DQ_EMPTY_NO_OBJECTIVE_EVIDENCE',
  EMPTY_WAITING: 'DQ_EMPTY_WAITING_INTERVAL',
  EMPTY_INTERVAL_COMPLETE: 'DQ_EMPTY_INTERVAL_COMPLETE',
  EMPTY_NOT_PASSED_NO_PENDING: 'DQ_EMPTY_NOT_PASSED_NO_PENDING',
  HAS_RELEARN: 'DQ_HAS_RELEARN',
  HAS_DUE_REVIEW: 'DQ_HAS_DUE_REVIEW',
  HAS_BOTH: 'DQ_HAS_RELEARN_AND_DUE_REVIEW'
};

export const DUE_REASON_TEXT = {
  DQ_EMPTY_SELF_ONLY: '只有自评，无客观作答（自评不计掌握），不产生到期或回炉任务',
  DQ_EMPTY_NO_OBJECTIVE_EVIDENCE: '无客观作答，也没有已过关单元，不产生到期任务',
  DQ_EMPTY_WAITING_INTERVAL: '已过关，下一档到期日未到',
  DQ_EMPTY_INTERVAL_COMPLETE: '1/3/7/14 间隔已走完，进入 STALE 观察，无到期任务',
  DQ_EMPTY_NOT_PASSED_NO_PENDING: '证据积累中且无错题待回炉',
  DQ_HAS_RELEARN: '有客观错题待回炉，进 nextDay todayPlan（R2_RELEARN）',
  DQ_HAS_DUE_REVIEW: '有已过关单元到期，进 todayPlan（R1_DUE_REVIEW）',
  DQ_HAS_RELEARN_AND_DUE_REVIEW: '同时有回炉与到期复习'
};

export function pad2(n) { return String(n).length < 2 ? '0' + n : String(n); }

export function parseDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return null;
  return d;
}

export function fmtDay(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }

export function addDays(dayStr, n) {
  const d = parseDay(dayStr);
  if (!d) return '';
  d.setDate(d.getDate() + n);
  return fmtDay(d);
}

export function tsMs(ts) {
  if (typeof ts === 'number' && isFinite(ts)) return ts;
  if (typeof ts === 'string' && ts) {
    const t = Date.parse(ts);
    return isFinite(t) ? t : null;
  }
  return null;
}

export function dayOfTs(ts) {
  const ms = tsMs(ts);
  if (ms == null) return '';
  return fmtDay(new Date(ms));
}

/* P-203 G6 统一读侧门槛（与 回执/P-203/candidates/objective-attempt.mjs 一致）：
   kind==='quiz_attempt' && refs.questionId 非空 && refs.evidenceMode==='auto' && value.self===false。
   新事件只认此严格门槛；旧记录须先经 migrateLegacyAttemptEvent 显式迁移，迁移后再走本门槛。 */
export const G6_EVIDENCE_MODE = 'auto';
export const LEGACY_ATTEMPT_SHAPE = Object.freeze({
  QUIZ_VALUE_MODE: 'legacy_quiz_attempt_value_evidenceMode',
  OBJECTIVE_KIND: 'legacy_objective_attempt_kind'
});
export const LEGACY_REJECT = Object.freeze({
  NOT_OBJECT: 'LEGACY_NOT_OBJECT',
  MISSING_VALUE: 'LEGACY_MISSING_VALUE',
  SELF_EVENT: 'LEGACY_SELF_EVENT',
  MISSING_QUESTION_ID: 'LEGACY_MISSING_QUESTION_ID',
  MISSING_VERDICT: 'LEGACY_MISSING_VERDICT',
  MISSING_EVIDENCE_MODE: 'LEGACY_MISSING_EVIDENCE_MODE',
  NON_AUTO_EVIDENCE_MODE: 'LEGACY_NON_AUTO_EVIDENCE_MODE',
  SELF_NOT_FALSE: 'LEGACY_SELF_NOT_FALSE',
  UNSUPPORTED_KIND: 'LEGACY_UNSUPPORTED_KIND',
  NOT_LEGACY_SHAPE: 'LEGACY_NOT_LEGACY_SHAPE'
});

export function isG6ObjectiveAttempt(ev) {
  return !!(ev && ev.kind === 'quiz_attempt' && ev.refs && typeof ev.refs.questionId === 'string' && ev.refs.questionId.trim() && ev.refs.evidenceMode === 'auto' && ev.value && ev.value.self === false);
}

/* 读侧对外严格谓词：只认 G6 规范事件，不再兼容宽门槛。 */
export function isObjectiveAttempt(ev) {
  return isG6ObjectiveAttempt(ev);
}

function hasBooleanVerdict(v) {
  return !!(v && (v.correct === true || v.correct === false || v.result === 'correct' || v.result === 'wrong'));
}

/* Node 单测用：迁移结果只读；不修改入参，返回新事件对象。 */
export function migrateLegacyAttemptEvent(ev) {
  if (ev && ev.kind === 'quiz_attempt' && ev.refs && typeof ev.refs.questionId === 'string' && ev.refs.questionId.trim() && ev.refs.evidenceMode === 'auto' && ev.value && ev.value.self === false) {
    return { ok: true, migrated: false, shape: 'g6', reason: null, event: ev };
  }
  if (!ev || typeof ev !== 'object') return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.NOT_OBJECT, event: null };
  const v = ev.value && typeof ev.value === 'object' ? ev.value : null;
  if (!v) return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.MISSING_VALUE, event: null };
  const refs = ev.refs && typeof ev.refs === 'object' ? ev.refs : {};
  if (v.self === true || v.result === 'self') return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.SELF_EVENT, event: null };
  const qid = String((typeof refs.questionId === 'string' ? refs.questionId.trim() : '') || (typeof v.questionId === 'string' ? v.questionId.trim() : '')).trim();
  if (!qid) return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.MISSING_QUESTION_ID, event: null };
  if (!hasBooleanVerdict(v)) return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.MISSING_VERDICT, event: null };
  const refsMode = refs.evidenceMode;
  const valueMode = v.evidenceMode;
  const evMode = ev.evidenceMode;

  /* 旧 shape A：quiz_attempt 把 evidenceMode 写在 value（P-203 接口建议 §4.2 旧写法）；
     必须 refs.evidenceMode 缺省、value.evidenceMode==='auto'、value.self===false 显式，才迁移到 refs.evidenceMode。 */
  if (ev.kind === 'quiz_attempt') {
    if (refsMode !== undefined) {
      if (refsMode !== 'auto') return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.NON_AUTO_EVIDENCE_MODE, event: null };
      if (v.self !== false) return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.SELF_NOT_FALSE, event: null };
      return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.NOT_LEGACY_SHAPE, event: null };
    }
    if (valueMode !== undefined && valueMode !== 'auto') return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.NON_AUTO_EVIDENCE_MODE, event: null };
    if (valueMode !== 'auto' && evMode !== 'auto') return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.MISSING_EVIDENCE_MODE, event: null };
    if (v.self !== false) return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.SELF_NOT_FALSE, event: null };
    const nextRefs = Object.assign({}, refs, { questionId: qid, evidenceMode: 'auto' });
    const nextEvent = Object.assign({}, ev, { kind: 'quiz_attempt', refs: nextRefs, value: Object.assign({}, v) });
    if (!isG6ObjectiveAttempt(nextEvent)) return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.NOT_LEGACY_SHAPE, event: null };
    return { ok: true, migrated: true, shape: LEGACY_ATTEMPT_SHAPE.QUIZ_VALUE_MODE, reason: null, event: nextEvent };
  }

  /* 旧 shape B：kind='objective_attempt'（旧 adapter 临时 kind）；必须显式 evidenceMode==='auto'
     （refs/value/ev 任一处）且非 self，才归一为 quiz_attempt + refs.questionId + refs.evidenceMode='auto' + value.self=false。 */
  if (ev.kind === 'objective_attempt') {
    if (refsMode !== undefined && refsMode !== 'auto') return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.NON_AUTO_EVIDENCE_MODE, event: null };
    if (valueMode !== undefined && valueMode !== 'auto') return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.NON_AUTO_EVIDENCE_MODE, event: null };
    if (evMode !== undefined && evMode !== 'auto') return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.NON_AUTO_EVIDENCE_MODE, event: null };
    if (refsMode !== 'auto' && valueMode !== 'auto' && evMode !== 'auto') return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.MISSING_EVIDENCE_MODE, event: null };
    if (v.self !== undefined && v.self !== false) return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.SELF_NOT_FALSE, event: null };
    const nextRefs = Object.assign({}, refs, { questionId: qid, evidenceMode: 'auto' });
    const nextValue = Object.assign({}, v, { self: false });
    const nextEvent = Object.assign({}, ev, { kind: 'quiz_attempt', refs: nextRefs, value: nextValue });
    if (!isG6ObjectiveAttempt(nextEvent)) return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.NOT_LEGACY_SHAPE, event: null };
    return { ok: true, migrated: true, shape: LEGACY_ATTEMPT_SHAPE.OBJECTIVE_KIND, reason: null, event: nextEvent };
  }
  return { ok: false, migrated: false, shape: null, reason: LEGACY_REJECT.UNSUPPORTED_KIND, event: null };
}

/* 新读分层入口：G6 原样通过；明确旧 shape 一次性迁移后通过；其余拒绝（不计证据）。 */
export function normalizeAttemptForRead(ev) {
  const r = migrateLegacyAttemptEvent(ev);
  if (r.ok && isG6ObjectiveAttempt(r.event)) return { accepted: true, migrated: r.migrated, shape: r.shape, reason: null, event: r.event };
  return { accepted: false, migrated: false, shape: null, reason: r.reason || LEGACY_REJECT.NOT_LEGACY_SHAPE, event: null };
}

export function attemptVerdict(ev) {
  const norm = normalizeAttemptForRead(ev);
  if (!norm.accepted) return '';
  const v = norm.event.value || {};
  if (v.correct === true || v.result === 'correct') return 'correct';
  if (v.correct === false || v.result === 'wrong') return 'wrong';
  return '';
}

export function objectiveAttempts(events, unitId) {
  const out = [];
  (Array.isArray(events) ? events : []).forEach((ev, idx) => {
    const norm = normalizeAttemptForRead(ev);
    if (!norm.accepted) return;
    const evn = norm.event;
    const v = evn.value || {};
    const refs = evn.refs || {};
    const uid = refs.unitId || v.unitId || refs.secId || v.secId || '';
    if (unitId && uid !== unitId) return;
    const verdict = attemptVerdict(evn);
    if (!verdict) return;
    out.push({
      qid: refs.questionId || v.questionId,
      unitId: uid,
      ok: verdict === 'correct',
      wrong: verdict === 'wrong',
      mode: String(v.mode || ''),
      evidenceMode: 'auto',
      ms: tsMs(evn.ts),
      day: dayOfTs(evn.ts),
      eventId: String(evn.id || ''),
      idx
    });
  });
  out.sort((a, b) => {
    const ta = a.ms == null ? Infinity : a.ms, tb = b.ms == null ? Infinity : b.ms;
    if (ta !== tb) return ta - tb;
    if (a.eventId !== b.eventId) return a.eventId < b.eventId ? -1 : 1;
    return a.idx - b.idx;
  });
  return out;
}

/* 每题回炉状态机：未答 → 已过关(对) / 需回炉(错)；需回炉 → 已过关(回炉对)；已过关 → 需回炉(再错重开)。 */
export function questionStates(events, unitId) {
  const questions = {};
  objectiveAttempts(events, unitId).forEach((a) => {
    let cur = questions[a.qid];
    if (!cur) {
      cur = questions[a.qid] = { qid: a.qid, state: '未答', attempts: 0, okCount: 0, wrongCount: 0, clearedCount: 0, reopenedCount: 0, lastVerdict: '', lastMode: '', lastDay: '', lastTs: null };
    }
    cur.attempts += 1;
    if (a.wrong) {
      if (cur.state === '已过关') cur.reopenedCount += 1;
      cur.wrongCount += 1;
      cur.lastVerdict = 'wrong';
      cur.state = '需回炉';
    } else {
      if (cur.state === '需回炉') cur.clearedCount += 1;
      cur.okCount += 1;
      cur.lastVerdict = 'correct';
      cur.state = '已过关';
    }
    cur.lastMode = a.mode;
    cur.lastDay = a.day;
    cur.lastTs = a.ms;
  });
  const ids = Object.keys(questions);
  const pending = ids.filter((q) => questions[q].state === '需回炉');
  return {
    unitId: unitId || '',
    questions,
    total: ids.length,
    pending,
    pendingCount: pending.length,
    passedCount: ids.filter((q) => questions[q].state === '已过关').length
  };
}

export function relearnTask({ unitId, pending, today, slice }) {
  if (!pending || !pending.length) return null;
  return {
    taskId: unitId + '-relearn',
    unitId,
    kind: 'relearn',
    reasonCode: 'R2_RELEARN',
    reasonLabel: '错题回炉',
    title: '回炉：重做 ' + pending.length + ' 道客观错题（自动判分）',
    shortTitle: '错题回炉',
    minutes: Math.max(5, Math.min(20, pending.length * 3)),
    questionIds: pending.slice(),
    source: 'relearn',
    due: today || '',
    href: (slice && slice.href) || ''
  };
}

function reviewTaskOf(slice, dueEntry, today, stale) {
  const rv = slice.review || {};
  return {
    taskId: rv.id || (slice.unitId + '-review'),
    unitId: slice.unitId,
    kind: rv.kind || 'review',
    reasonCode: 'R1_DUE_REVIEW',
    reasonLabel: '到期复习',
    title: rv.title || ('到期复习：' + (slice.title || '')),
    shortTitle: rv.shortTitle || rv.title || '到期复习',
    minutes: rv.minutes != null ? rv.minutes : 5,
    source: 'reviewQueue',
    due: dueEntry && dueEntry.due || today || '',
    intervalIndex: dueEntry ? dueEntry.intervalIndex : 0,
    stale: !!stale,
    href: rv.href || slice.href || ''
  };
}

/* 统一 dueQueue 读模型（P-204 口径，不新增存储）：
   - kind='relearn'（有最近一次客观答错的题）→ R2_RELEARN，按天到期（due <= today 或 pending 即当日）
   - kind='due'（已过关 + ReviewEngine 复测队列 due <= today）→ R1_DUE_REVIEW
   - 空队列必须带 reasonCode + reasonText，不给假复习任务。 */
export function deriveDueQueue({ wb, unitId, events, judgement, stats, today, slice }) {
  const qs = questionStates(events, unitId);
  const passedAt = (stats && stats.passedAt) || (judgement && judgement.passedAt) || '';
  let reviewQueue = [];
  let stale = false;
  try {
    if (wb && wb.ReviewEngine && typeof wb.ReviewEngine.buildQueue === 'function') {
      const m = {};
      m[unitId] = { state: (judgement && judgement.state) || '未学', passedAt };
      const q = wb.ReviewEngine.buildQueue({ mastery: m, events, today, itemStatus: null }) || {};
      reviewQueue = Array.isArray(q.reviewQueue) ? q.reviewQueue : [];
      stale = Array.isArray(q.stale) && q.stale.some((s) => s.unitId === unitId);
    }
  } catch (e) { reviewQueue = []; }

  const items = [];
  const pending = qs.pending.slice();
  if (pending.length) items.push(relearnTask({ unitId, pending, today, slice }));

  const dueEntries = reviewQueue.filter((qe) => qe.unitId === unitId && qe.kind === 'due' && qe.due && (!today || qe.due <= today));
  dueEntries.forEach((qe) => { items.push(reviewTaskOf(slice, qe, today, false)); });

  const future = reviewQueue.find((qe) => qe.unitId === unitId && qe.kind === 'due' && qe.due && today && qe.due > today) || null;
  const nextDue = future ? future.due : '';

  let reasonCode = '';
  let reasonText = '';
  const hasRelearn = pending.length > 0;
  const hasDue = dueEntries.length > 0;
  if (hasRelearn && hasDue) reasonCode = DUE_REASON.HAS_BOTH;
  else if (hasRelearn) reasonCode = DUE_REASON.HAS_RELEARN;
  else if (hasDue) reasonCode = DUE_REASON.HAS_DUE_REVIEW;
  else if (qs.total === 0) {
    const selfCount = stats && stats.selfCount ? Number(stats.selfCount) : 0;
    reasonCode = selfCount > 0 ? DUE_REASON.EMPTY_SELF_ONLY : DUE_REASON.EMPTY_NO_EVIDENCE;
  } else if (stale) {
    reasonCode = DUE_REASON.EMPTY_INTERVAL_COMPLETE;
  } else if (nextDue) {
    reasonCode = DUE_REASON.EMPTY_WAITING;
  } else {
    reasonCode = DUE_REASON.EMPTY_NOT_PASSED_NO_PENDING;
  }
  reasonText = DUE_REASON_TEXT[reasonCode] || reasonCode;
  if (reasonCode === DUE_REASON.EMPTY_WAITING && nextDue) reasonText += '（下一档：' + nextDue + '）';

  return {
    schema: 'shouzhong/due-queue/v1',
    today: today || '',
    unitId,
    items,
    reasonCode,
    reasonText,
    nextDue,
    pendingQuestionIds: pending,
    reviewQueue,
    stale,
    judgementState: (judgement && judgement.state) || '',
    passedAt
  };
}

/* 现 ReviewEngine 行为观察：回炉通过当日（passedAt 日）的 mode='relearn' 事件会被 replay 当成首档复测，
   导致 due 从 passedAt+1 天跳到 passedAt+3 天。候选口径：间隔表固定 [1,3,7,14]，首档从 passedAt 次日起算。 */
export function intervalScheduleFromPass(passedDay) {
  const out = [];
  let cur = passedDay;
  for (let i = 0; i < INTERVALS.length; i += 1) {
    cur = addDays(cur, INTERVALS[i]);
    out.push({ step: i + 1, intervalDays: INTERVALS[i], due: cur });
  }
  return out;
}

/* 候选次日计划（供 P-201 todayPlan 消费的最小片段；不替换现有 ScheduleEngine，只给出应排什么）：
   1) 有客观错题 → R2_RELEARN（taskId=<unit>-relearn，带 questionIds）
   2) 仅自评（attempts=0, selfCount>0）→ R3 补客观题验证（taskId=<unit>-objective-check），不原地重复同节两件
   3) 已过关 → 到期 R1_DUE_REVIEW（due<=today）；未到期且 dueQueue 空：阶段包有完整 nextUnit（unitId≠当前节 且 firstTask 齐全）
      → R4_NEW_UNIT 下一单元起步 1 件（source=phasePack）；容量不足放 deferred 标 CAPACITY（不套用单件 R1 的 overflow 例外）；否则 NO_NEXT_UNIT_SINGLE_SLICE
   4) 证据积累中（0<attempts<20 且无错题）→ R3 继续补客观题至过关线 */
export function proposeNextDayPlan({ wb, pack, events, today, minutes, energy, capacityMin }) {
  const slice = pack.slice || {};
  const unitId = slice.unitId || '';
  const rule = pack.passLine && pack.passLine.section ? pack.passLine.section : null;
  const base = wb.StagePack.plan(pack, { events, minutes: minutes != null ? minutes : 120, energy: energy || 'mid', today: today || '' });
  const judgement = base.judgement;
  const stats = judgement.stats;
  const dq = deriveDueQueue({ wb, unitId, events, judgement, stats, today: today || '', slice });
  const items = [];
  const deferred = [];
  const notes = [];
  let nextUnitId = '';
  let noNextReason = '';

  const cap = capacityMin != null ? capacityMin : (base.capacityMin != null ? base.capacityMin : (minutes != null ? minutes : 25));

  if (dq.pendingCount > 0 || judgement.state === '需回炉') {
    const rt = relearnTask({ unitId, pending: dq.pendingQuestionIds, today: today || '', slice });
    if (rt) items.push(rt);
    else items.push({
      taskId: unitId + '-relearn', unitId, kind: 'relearn', reasonCode: 'R2_RELEARN', reasonLabel: '错题回炉',
      title: '回炉：重做本节客观错题（自动判分）', shortTitle: '错题回炉', minutes: 10, questionIds: [], source: 'relearn', due: today || '', href: slice.href || ''
    });
    notes.push('R2 由 P-204 回炉任务接管，不再把「读课本」冒充回炉（现 ScheduleEngine 会取 items[0]）');
  } else if (stats.attempts === 0) {
    if (stats.selfCount > 0) {
      items.push({
        taskId: unitId + '-objective-check', unitId, kind: 'objective-check', reasonCode: 'R3_NEXT_STEP', reasonLabel: '在学下一小步',
        title: '补 5 道客观题验证「' + (slice.title || unitId) + '」（自评不计掌握）', shortTitle: '补客观题验证', minutes: Math.min(10, cap),
        source: 'selfOnlyBridge', href: slice.href || ''
      });
      notes.push('自评仅证明看过：状态=在学/证据=未学(EVIDENCE_MISSING)；下一步只给补客观题，不重复同节两件');
    }
  } else if (judgement.state === '已过关' || judgement.reasonCode === 'STALE') {
    if (dq.items.length) {
      dq.items.forEach((it) => items.push(it));
    } else if (judgement.reasonCode === 'STALE') {
      items.push(reviewTaskOf(slice, { due: today || '' }, today || '', true));
      notes.push('STALE：已过关 >14 天未复测，进 R1 到期复习监控');
    } else {
      notes.push('已过关未到期：' + dq.reasonText + (dq.nextDue ? '（nextDue=' + dq.nextDue + '）' : ''));
      const nu = pack.nextUnit && typeof pack.nextUnit === 'object' ? pack.nextUnit : null;
      const ft = nu && nu.firstTask && typeof nu.firstTask === 'object' ? nu.firstTask : null;
      const validNext = !!(nu && typeof nu.unitId === 'string' && nu.unitId && nu.unitId !== unitId &&
        ft && typeof ft.taskId === 'string' && ft.taskId && typeof ft.title === 'string' && ft.title &&
        typeof ft.minutes === 'number' && isFinite(ft.minutes) && ft.minutes > 0);
      if (validNext) {
        const r4 = {
          taskId: ft.taskId, unitId: nu.unitId, kind: 'new-unit', reasonCode: 'R4_NEW_UNIT', reasonLabel: '新单元起步',
          title: ft.title, shortTitle: nu.title || ft.title, minutes: ft.minutes, source: 'phasePack',
          due: today || '', href: nu.href || ''
        };
        nextUnitId = nu.unitId;
        if (r4.minutes <= cap) {
          items.push(r4);
          notes.push('R4 下一单元起步：' + nu.unitId + '（' + ft.taskId + '，' + ft.minutes + 'min，source=phasePack；不改当前节掌握状态、不写回阶段包、不进 dueQueue、不写错题本）');
        } else {
          deferred.push(Object.assign({}, r4, { deferredReason: 'CAPACITY' }));
          notes.push('R4 装不下容量（' + r4.minutes + 'min > capacityMin ' + cap + '）：放 deferred 标 CAPACITY，不套用单件 R1 的 overflow 例外，顺延不记失败');
        }
      } else {
        noNextReason = 'NO_NEXT_UNIT_SINGLE_SLICE';
        notes.push('阶段包只有 1 个 slice（' + unitId + '），没有下一节可去；下一节/下一单元待 P-208 提供');
      }
    }
  } else if (judgement.state === '在学') {
    items.push({
      taskId: unitId + '-objective-check', unitId, kind: 'objective-check', reasonCode: 'R3_NEXT_STEP', reasonLabel: '在学下一小步',
      title: '继续补客观题至过关线（当前 ' + stats.attempts + '/' + (rule ? rule.minAttempts : 20) + '）', shortTitle: '补客观题', minutes: Math.min(10, cap),
      source: 'objectiveProgress', href: slice.href || ''
    });
  }

  return {
    schema: 'shouzhong/relearn-nextday/v1',
    today: today || '',
    unitId,
    judgement: { state: judgement.state, reasonCode: judgement.reasonCode, detail: judgement.detail, passedAt: judgement.passedAt || '', stats },
    dueQueue: { items: dq.items, reasonCode: dq.reasonCode, reasonText: dq.reasonText, nextDue: dq.nextDue, pendingQuestionIds: dq.pendingQuestionIds },
    items,
    deferred,
    capacityMin: cap,
    nextUnitId,
    noNextReason,
    notes,
    basePlanNow: { items: (base.items || []).map((it) => ({ taskId: it.taskId, title: it.title, reasonCode: it.reasonCode, minutes: it.minutes })) }
  };
}

/* P-201 v0.4 空窗日 emptyState（items=[] && deferred=[] 时必填；reason 仅合法枚举）。 */
export const EMPTY_STATE_REASONS = Object.freeze(['NO_NEXT_UNIT_SINGLE_SLICE', 'ALL_DONE', 'NO_ELIGIBLE_TASK']);
export const EMPTY_STATE_COPY = Object.freeze({
  NO_NEXT_UNIT_SINGLE_SLICE: Object.freeze({
    title: '今天没有可推进的学习任务',
    message: '当前阶段包只有这一节，下一节尚未就绪；今天不排任务，不算失败。',
    nextStep: '可以自由回看当前节，下一节就绪后再继续。'
  }),
  ALL_DONE: Object.freeze({
    title: '当前阶段任务已全部完成',
    message: '这一阶段的任务已经完成，下一阶段尚未开始；今天不排任务，不算失败。',
    nextStep: '可以自由复习已学内容，等下一阶段就绪。'
  }),
  NO_ELIGIBLE_TASK: Object.freeze({
    title: '今天暂时没有可排的学习任务',
    message: '当前没有到期复习、错题回炉或可推进的下一节；今天不排任务，不算失败。',
    nextStep: '可以自由回看已学内容，稍后再查看今日计划。'
  })
});

/* P-201 todayPlan 映射（候选层，按 todayPlan-contract-v0.4 对齐，只做字段换算，不重排、不落库）：
   R1_DUE_REVIEW → reasonCode 'R1' + source 'dueQueue'（到期复习）
   R2_RELEARN → reasonCode 'R2' + source 'dueQueue'（错题回炉，v0.2 映射口径：R1_DUE_REVIEW/R2_RELEARN → R1/R2 + dueQueue）
   R4_NEW_UNIT → reasonCode 'R4' + source 'phasePack'（阶段包下一单元起步）
   R3_NEXT_STEP → reasonCode 'R3' + source 'slice'
   同一 taskId 只出现一次；deferred 项保留 deferredReason；overflow:true 仅单件 R1（且非 deferred）可保留，
   其他任何项不泄漏 overflow 语义。 */
export function toTodayPlanItems(items) {
  const picked = [];
  const seen = new Set();
  (Array.isArray(items) ? items : []).forEach((it) => {
    if (!it || !it.taskId || seen.has(it.taskId)) return;
    seen.add(it.taskId);
    const dueTask = it.reasonCode === 'R1_DUE_REVIEW' || it.reasonCode === 'R2_RELEARN';
    const reasonCode = it.reasonCode === 'R1_DUE_REVIEW' ? 'R1'
      : it.reasonCode === 'R2_RELEARN' ? 'R2'
      : it.reasonCode === 'R4_NEW_UNIT' ? 'R4' : 'R3';
    const source = dueTask ? 'dueQueue' : (reasonCode === 'R4' ? 'phasePack' : 'slice');
    const mapped = { unitId: it.unitId || '', taskId: it.taskId, title: it.title || '', reasonCode, minutes: it.minutes, source };
    if (typeof it.deferredReason === 'string' && it.deferredReason) mapped.deferredReason = it.deferredReason;
    picked.push({ raw: it, mapped });
  });
  if (picked.length === 1) {
    const { raw, mapped } = picked[0];
    if (mapped.reasonCode === 'R1' && !mapped.deferredReason && raw.overflow === true) mapped.overflow = true;
  }
  return picked.map((x) => x.mapped);
}

/* P-204 → P-201 todayPlan 对象映射（只做字段换算 + 空窗日 emptyState；不写存储）。
   opts 传应用层元数据：date/capacityMin/subjectName/sliceTitle/source，
   及可选 emptyReason/emptyTitle/emptyMessage/emptyNextStep 覆盖默认文案。 */
export function toTodayPlan(proposal, opts = {}) {
  const p = proposal && typeof proposal === 'object' ? proposal : {};
  const items = toTodayPlanItems(p.items || []);
  const deferred = toTodayPlanItems(p.deferred || []);
  const plan = {
    schema: opts.schema || 'workbench/today-plan/v0',
    date: opts.date != null ? opts.date : (p.today || ''),
    capacityMin: opts.capacityMin != null ? opts.capacityMin : p.capacityMin,
    subjectName: opts.subjectName || '',
    sliceTitle: opts.sliceTitle || '',
    items,
    deferred,
    source: opts.source || null
  };
  if (items.length === 0 && deferred.length === 0) {
    const reason = opts.emptyReason !== undefined ? opts.emptyReason : (p.noNextReason || 'NO_ELIGIBLE_TASK');
    const copy = EMPTY_STATE_COPY[reason] || EMPTY_STATE_COPY.NO_ELIGIBLE_TASK;
    const es = { reason, title: opts.emptyTitle || copy.title, message: opts.emptyMessage || copy.message };
    const nextStep = opts.emptyNextStep !== undefined ? opts.emptyNextStep : copy.nextStep;
    if (nextStep) es.nextStep = nextStep;
    plan.emptyState = es;
  }
  return plan;
}