/* stage-pack.js — 阶段包最小切片引擎（WP-0；RC-3 P0-1 ＋ BA-1 复核收口）
   纯函数：evidenceStats / judge / plan / daysUntil 不读 DOM、不读 localStorage；
   todayPlan 只做只读适配（WB_STAGE_PACK + WB.LS 事件与偏好）。
   口径：03-四台机器规格 §1.3—§1.6（DR-01 分类、retry48 回炉通过）；状态＝未学／在学／已过关／需回炉。
   BA-1 收口：
   - L9 passedAt＝首次满足过关线之日（前缀重放），不再随后续练习漂移（F-A）。
   - L7 STALE：已过关∧today−anchor>14 天∧期间无复测→reasonCode=STALE，state 不降级（D2）。
   - 回炉通过后若再错则重开（F-C）；显式复测对含 mode='review'（真机桥，闭 relearn 死路）。
   - plan 消费 kind='relearn'→R2（F-F）；STALE→R1（F-D）；exam.label 由 examDate 派生（F-G）。 */
(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var STATE = { UNLEARNED: '未学', LEARNING: '在学', PASSED: '已过关', RELEARN: '需回炉' };
  var STATE_ALIAS = { '会': '已过关', '不会': '未学', '要回炉': '需回炉', '未测': '未学' };
  var REASON_LABEL = {
    R1_DUE_REVIEW: '到期复习',
    R2_RELEARN: '错题回炉',
    R3_NEXT_STEP: '在学下一小步',
    R4_NEW_UNIT: '新单元',
    R5_MIN_LOOP: '低容量最小闭环'
  };
  var WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  var STALE_IDLE_DAYS = 14; /* 规格 L7/C3：>14 天无复测进 STALE 监控（试点校准） */

  function num(v, d) {
    var n = Number(v);
    return isFinite(n) ? n : d;
  }

  function clamp(v, lo, hi) {
    v = num(v, lo);
    return Math.max(lo, Math.min(hi, v));
  }

  function pad2(n) {
    return String(n).length < 2 ? '0' + n : String(n);
  }

  function parseTs(ts) {
    if (typeof ts === 'number' && isFinite(ts)) return ts;
    if (typeof ts === 'string' && ts) {
      var t = Date.parse(ts);
      return isFinite(t) ? t : NaN;
    }
    return NaN;
  }

  function isoDay(ms) {
    if (ms == null || !isFinite(ms)) return '';
    var d = new Date(ms);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function normalizeState(s) {
    return STATE_ALIAS[s] || s || STATE.UNLEARNED;
  }

  function isPassedState(s) {
    return s === '已过关' || s === '会';
  }

  function isRelearnState(s) {
    return s === '需回炉' || s === '要回炉';
  }

  function packOf() {
    return root.WB_STAGE_PACK || null;
  }

  function isSelfAttempt(ev) {
    var v = ev && ev.value;
    return !!(v && v.self === true);
  }

  function isCorrectVerdict(v) {
    return v && (v.correct === true || v.result === 'correct');
  }

  function isWrongVerdict(v) {
    return v && (v.correct === false || v.result === 'wrong');
  }

  function laterOf(a, b) {
    if (a.t != null && b.t != null) {
      if (a.t !== b.t) return a.t > b.t;
      if (a.id !== b.id) return a.id > b.id;
      return a.idx > b.idx;
    }
    if (a.t != null) return true;
    if (b.t != null) return false;
    if (a.id !== b.id) return a.id > b.id;
    return a.idx > b.idx;
  }

  /* 回炉通过判据（DR-07 retry48 ＋ 显式复测对）。
     BA-1 F-C：清除后若再出现更晚的错，则回炉重开（不再永久 cleared）。
     显式复测对含 mode='review'/'relearn' 或 value.relearn===true（真机 review 即复测）。 */
  function relearnPassedOf(list, windowMs) {
    var i, firstWrongT = null;
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      if (!e.ok && e.t != null && (firstWrongT == null || e.t < firstWrongT)) firstWrongT = e.t;
    }
    var clearT = null, clearNoTs = false;
    for (i = 0; i < list.length; i++) {
      var c = list[i];
      if (!c.ok) continue;
      var explicit = (c.mode === 'relearn' || c.mode === 'review' || c.relearnFlag);
      var inWindow = firstWrongT != null && c.t != null && c.t > firstWrongT && c.t <= firstWrongT + windowMs;
      if (explicit || inWindow) {
        if (c.t == null) clearNoTs = true;
        else if (clearT == null || c.t < clearT) clearT = c.t;
      }
    }
    if (clearT == null && !clearNoTs) return false;
    if (clearT != null) {
      for (i = 0; i < list.length; i++) {
        if (!list[i].ok && list[i].t != null && list[i].t > clearT) return false;
      }
    }
    return true;
  }

  /* 由 byQ 聚合当前判定量（供 evidenceStats 与首次过关重放共用）。 */
  function aggregateByQ(byQ, windowMs) {
    var qids = Object.keys(byQ);
    var correct = 0, wrong = 0, pending = 0, cleared = 0, evidenceRefs = [], lastMs = null;
    qids.forEach(function (qid) {
      var list = byQ[qid];
      var latest = list[0];
      for (var i = 1; i < list.length; i++) if (laterOf(list[i], latest)) latest = list[i];
      if (latest.ok) correct += 1;
      else wrong += 1;
      if (latest.id) evidenceRefs.push(latest.id);
      if (latest.t != null && (lastMs == null || latest.t > lastMs)) lastMs = latest.t;
      if (!latest.ok) {
        if (relearnPassedOf(list, windowMs)) cleared += 1;
        else pending += 1;
      }
    });
    evidenceRefs.sort();
    var attempts = qids.length;
    return {
      attempts: attempts, correct: correct, wrong: wrong,
      ratio: attempts ? correct / attempts : 0,
      pending: pending, cleared: cleared, evidenceRefs: evidenceRefs, lastMs: lastMs
    };
  }

  function evidenceStats(events, unitId, opts) {
    opts = opts || {};
    var itemStatus = opts.itemStatus || null;
    var windowHours = num(opts.relearnWindowHours, 48);
    var windowMs = windowHours * 3600000;
    var minAttempts = Math.max(1, num(opts.minAttempts, 20));
    var minRatio = clamp(opts.minRatio != null ? opts.minRatio : 0.8, 0, 1);
    var requireRelearnPass = !(opts.requireRelearnPass === false);
    var byQ = {};
    var selfCount = 0, selfPassCount = 0, anonCount = 0, inactiveCount = 0;
    var all = [];
    (Array.isArray(events) ? events : []).forEach(function (ev, idx) {
      if (!ev || ev.kind !== 'quiz_attempt') return;
      var refs = ev.refs || {};
      var v = ev.value || {};
      var secId = refs.secId || v.secId || '';
      if (secId !== unitId) return;
      if (isSelfAttempt(ev)) {
        selfCount += 1;
        if (v.selfVerdict === 'pass' || v.correct === true) selfPassCount += 1;
        return;
      }
      var qid = typeof refs.questionId === 'string' ? refs.questionId.trim() : '';
      if (!qid) { anonCount += 1; return; }
      if (itemStatus) {
        var st = typeof itemStatus === 'function' ? itemStatus(qid) : itemStatus[qid];
        if (st !== 'active') { inactiveCount += 1; return; }
      }
      var ok = isCorrectVerdict(v);
      var bad = isWrongVerdict(v);
      if (!ok && !bad) return;
      var ts = parseTs(ev.ts);
      var entry = { t: isFinite(ts) ? ts : null, idx: idx, id: String(ev.id || ''), ok: ok, mode: String(v.mode || ''), relearnFlag: v.relearn === true, qid: qid };
      if (!byQ[qid]) byQ[qid] = [];
      byQ[qid].push(entry);
      all.push(entry);
    });
    var agg = aggregateByQ(byQ, windowMs);
    /* L9：首次满足过关线之日（按 ts 升序前缀重放；同 ts 按 id 字典序，确定性）。 */
    var firstPassTs = null;
    var order = all.slice().sort(function (a, b) {
      var ta = a.t == null ? Infinity : a.t, tb = b.t == null ? Infinity : b.t;
      if (ta !== tb) return ta - tb;
      if (a.id !== b.id) return a.id < b.id ? -1 : 1;
      return a.idx - b.idx;
    });
    var rq = {};
    for (var k = 0; k < order.length; k++) {
      var en = order[k];
      if (!rq[en.qid]) rq[en.qid] = [];
      rq[en.qid].push(en);
      var a2 = aggregateByQ(rq, windowMs);
      if (a2.attempts >= minAttempts && a2.ratio >= minRatio && (!requireRelearnPass || a2.pending === 0)) {
        if (en.t != null) firstPassTs = en.t;
        break;
      }
    }
    return {
      unitId: unitId,
      attempts: agg.attempts,
      correct: agg.correct,
      wrong: agg.wrong,
      ratio: agg.ratio,
      uniqueQuestions: agg.attempts,
      selfCount: selfCount,
      selfPassCount: selfPassCount,
      anonCount: anonCount,
      inactiveCount: inactiveCount,
      relearnPending: agg.pending,
      relearnPassed: agg.cleared,
      passedAt: firstPassTs != null ? isoDay(firstPassTs) : '',
      lastEvidenceDay: isoDay(agg.lastMs),
      evidenceRefs: agg.evidenceRefs
    };
  }

  /* ctx 可选：{today, lastReviewedAt}。已过关且 idle>14 天→STALE（state 不降级，D2/L7）。 */
  function judge(stats, rule, ctx) {
    stats = stats || { unitId: '', attempts: 0, correct: 0, wrong: 0, ratio: 0, selfCount: 0 };
    var minAttempts = Math.max(1, num(rule && rule.minAttempts, 20));
    var minRatio = clamp(rule && rule.minRatio != null ? rule.minRatio : 0.8, 0, 1);
    var requireRelearnPass = !(rule && rule.requireRelearnPass === false);
    var relearnWindowHours = num(rule && rule.relearnWindowHours, 48);
    var attempts = num(stats.attempts, 0);
    var correct = num(stats.correct, 0);
    var wrong = num(stats.wrong, 0);
    var ratio = attempts ? correct / attempts : 0;
    var pct = Math.round(ratio * 100);
    var pending = num(stats.relearnPending, 0);
    var outRule = { minAttempts: minAttempts, minRatio: minRatio, requireRelearnPass: requireRelearnPass, relearnWindowHours: relearnWindowHours };
    var refs = Array.isArray(stats.evidenceRefs) ? stats.evidenceRefs.slice() : [];
    var passedAt = stats.passedAt || '';
    function ret(state, reasonCode, detail) {
      return { state: state, reasonCode: reasonCode, detail: detail, stats: stats, rule: outRule, passedAt: passedAt, evidenceRefs: refs };
    }
    if (!attempts) {
      var missingDetail = stats.selfCount
        ? ('仅自评 ' + stats.selfCount + ' 条，不计过关；尚无客观作答')
        : '无客观作答；自评不计';
      return ret(STATE.UNLEARNED, 'EVIDENCE_MISSING', missingDetail);
    }
    if (attempts >= minAttempts && ratio >= minRatio && (!requireRelearnPass || pending === 0)) {
      var passDetail = '客观作答 ' + correct + '/' + attempts + '（' + pct + '%）';
      if (wrong > 0 && pending === 0) passDetail += '，错题均已回炉通过';
      if (ctx && ctx.today && passedAt) {
        var anchor = (ctx.lastReviewedAt && ctx.lastReviewedAt > passedAt) ? ctx.lastReviewedAt : passedAt;
        var idle = daysUntil(ctx.today, anchor);
        if (idle != null && idle > STALE_IDLE_DAYS) {
          return ret(STATE.PASSED, 'STALE', '已过关 ' + idle + ' 天未复测（>' + STALE_IDLE_DAYS + ' 天），进到期复习监控');
        }
      }
      return ret(STATE.PASSED, 'PASS_OBJECTIVE', passDetail);
    }
    if (ratio < minRatio || (requireRelearnPass && pending > 0)) {
      var relearnDetail = '客观作答 ' + correct + '/' + attempts + '（' + pct + '%）';
      if (pending > 0) relearnDetail += '，错题待回炉 ' + pending + ' 题';
      else relearnDetail += '，未达过关线';
      return ret(STATE.RELEARN, 'KEEP_RELEARN', relearnDetail);
    }
    return ret(STATE.LEARNING, 'IN_PROGRESS', '客观证据积累中 ' + attempts + '/' + minAttempts + '（' + correct + ' 对 ' + wrong + ' 错；自评不计）');
  }

  function parseDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return null;
    return d;
  }

  function daysUntil(dateStr, fromDay) {
    var target = parseDay(dateStr);
    var from = parseDay(fromDay);
    if (!target || !from) return null;
    return Math.round((target.getTime() - from.getTime()) / 86400000);
  }

  /* F-G：考试日展示标签由 examDate 派生（单一源），不再读包内静态 label。 */
  function examLabelOf(dateStr) {
    var d = parseDay(dateStr);
    if (!d) return String(dateStr || '');
    return dateStr + '（周' + WEEK[d.getDay()] + '）';
  }

  function plan(pack, opts) {
    if (!pack || !pack.slice) return null;
    if (!WB.ScheduleEngine || typeof WB.ScheduleEngine.todayPlan !== 'function') return null;
    opts = opts || {};
    var slice = pack.slice;
    var rule = pack.passLine && pack.passLine.section ? pack.passLine.section : null;
    var events = Array.isArray(opts.events) ? opts.events : [];
    var itemStatus = opts.itemStatus || root.WB_ASSIST_ADMISSION || null;
    var windowHours = num(rule && rule.relearnWindowHours, 48);
    var stats = evidenceStats(events, slice.unitId, {
      itemStatus: itemStatus,
      relearnWindowHours: windowHours,
      minAttempts: rule && rule.minAttempts,
      minRatio: rule && rule.minRatio,
      requireRelearnPass: rule && rule.requireRelearnPass
    });
    var judgement = judge(stats, rule);
    var mastery = {};
    mastery[slice.unitId] = {
      state: judgement.state,
      reasonCode: judgement.reasonCode,
      detail: judgement.detail,
      stats: stats,
      rule: judgement.rule,
      passedAt: judgement.passedAt,
      evidenceRefs: judgement.evidenceRefs
    };
    var today = opts.today || '';
    var review = { due: [], errors: [] };
    var queueState = null;
    if (WB.ReviewEngine && typeof WB.ReviewEngine.buildQueue === 'function') {
      queueState = WB.ReviewEngine.buildQueue({ mastery: mastery, events: events, today: today, itemStatus: itemStatus });
      var entries = queueState && Array.isArray(queueState.reviewQueue) ? queueState.reviewQueue : [];
      var staleList = queueState && Array.isArray(queueState.stale) ? queueState.stale : [];
      /* 取本 unit 最近复测日（队列或末档 stale），供 STALE 锚点。 */
      var lastReviewedAt = '';
      entries.forEach(function (qe) {
        if (qe.unitId === slice.unitId && qe.lastReviewedAt && qe.lastReviewedAt > lastReviewedAt) lastReviewedAt = qe.lastReviewedAt;
      });
      staleList.forEach(function (s) {
        if (s.unitId === slice.unitId && s.lastPassedAt && s.lastPassedAt > lastReviewedAt) lastReviewedAt = s.lastPassedAt;
      });
      /* 两阶段：以复测锚点重判 STALE（judge 仍是 reasonCode 唯一主人）。 */
      judgement = judge(stats, rule, { today: today, lastReviewedAt: lastReviewedAt });
      mastery[slice.unitId].reasonCode = judgement.reasonCode;
      mastery[slice.unitId].detail = judgement.detail;
      mastery[slice.unitId].passedAt = judgement.passedAt;
      mastery[slice.unitId].evidenceRefs = judgement.evidenceRefs;
      var hit = null;
      for (var qi = 0; qi < entries.length; qi++) {
        var qe = entries[qi];
        if (qe.unitId !== slice.unitId || qe.kind !== 'due') continue;
        if (today && qe.due && qe.due <= today) hit = qe;
        break;
      }
      /* F-F：复测错（kind='relearn'）→错题回炉 R2，即使 judge 因 secId 桥未降级也兜底。 */
      entries.forEach(function (qe) {
        if (qe.unitId === slice.unitId && qe.kind === 'relearn') {
          review.errors.push({ unitId: slice.unitId, source: 'review-engine', due: qe.due });
        }
      });
      /* F-D：STALE（含末档完成后超期）→进 R1 监控，不因队列除名而消失。 */
      if (!hit && judgement.reasonCode === 'STALE' && slice.review) {
        hit = { unitId: slice.unitId, due: today, kind: 'due', stale: true };
      }
      if (hit && slice.review) {
        review.due.push({
          unitId: slice.unitId,
          taskId: slice.review.id,
          title: slice.review.title,
          shortTitle: slice.review.shortTitle,
          kind: slice.review.kind || 'review',
          minutes: slice.review.minutes,
          href: slice.review.href || slice.href || '',
          stale: !!hit.stale
        });
      }
    }
    if (opts.review && Array.isArray(opts.review.due)) review.due = review.due.concat(opts.review.due);
    if (opts.review && Array.isArray(opts.review.errors)) review.errors = review.errors.concat(opts.review.errors);
    var eng = WB.ScheduleEngine.todayPlan({
      stage: { id: pack.id || '', version: pack.version || '', currentUnitId: slice.unitId, units: [slice] },
      mastery: mastery,
      review: review,
      capacity: {
        minutes: opts.minutes != null ? opts.minutes : (pack.budget && pack.budget.defaultMin),
        energy: opts.energy
      },
      today: today
    });
    if (!eng) return null;
    var exam = pack.window || {};
    return {
      packId: pack.id || '',
      packVersion: pack.version || '',
      engineSchema: eng.engineSchema,
      engineVersion: eng.engineVersion,
      unitId: slice.unitId || '',
      focusUnitId: eng.focusUnitId || slice.unitId || '',
      subjectCode: slice.subjectCode || '',
      subjectName: slice.subjectName || slice.subjectCode || '',
      sliceTitle: slice.title || '',
      range: slice.range || '',
      href: slice.href || '',
      exam: {
        date: exam.examDate || '',
        label: examLabelOf(exam.examDate),
        status: exam.examDateStatus || 'estimate',
        note: exam.note || exam.examDateNote || '估算',
        range: Array.isArray(exam.expectedRange) ? exam.expectedRange.slice() : []
      },
      examDays: today ? daysUntil(exam.examDate, today) : null,
      today: today,
      capacityMin: eng.capacityMin,
      energy: eng.energy,
      itemLimit: eng.itemLimit,
      judgement: judgement,
      passLine: {
        unitId: slice.unitId || '',
        text: rule && rule.text || '',
        minAttempts: judgement.rule.minAttempts,
        minRatio: judgement.rule.minRatio,
        requireRelearnPass: judgement.rule.requireRelearnPass,
        relearnWindowHours: judgement.rule.relearnWindowHours,
        objectiveOnly: true
      },
      reviewQueue: queueState ? queueState.reviewQueue : [],
      stale: queueState ? queueState.stale : [],
      items: eng.items,
      deferred: eng.deferred,
      reasonSummary: eng.reasonSummary
    };
  }

  function readLsEvents() {
    try {
      if (WB.LS && WB.LS.events && typeof WB.LS.events.list === 'function') return WB.LS.events.list();
    } catch (e) {}
    return [];
  }

  function readLsPrefs() {
    try {
      var st = WB.LS && WB.LS.store && WB.LS.store();
      if (st && typeof st.readPrefs === 'function') return st.readPrefs();
    } catch (e) {}
    return null;
  }

  function todayPlan(opts) {
    opts = opts || {};
    var pack = packOf();
    if (!pack) return null;
    var events = Array.isArray(opts.events) ? opts.events : readLsEvents();
    var prefs = readLsPrefs() || {};
    var minutes = opts.minutes != null ? opts.minutes : prefs.minutes;
    var energy = opts.energy != null ? opts.energy : prefs.energy;
    return plan(pack, {
      events: events,
      minutes: minutes,
      energy: energy,
      today: opts.today || '',
      review: opts.review
    });
  }

  WB.StagePack = {
    schema: 'workbench/stage-pack-engine/v1',
    STATE: STATE,
    REASON_LABEL: REASON_LABEL,
    STALE_IDLE_DAYS: STALE_IDLE_DAYS,
    pack: packOf,
    normalizeState: normalizeState,
    isPassedState: isPassedState,
    isRelearnState: isRelearnState,
    evidenceStats: evidenceStats,
    judge: judge,
    plan: plan,
    todayPlan: todayPlan,
    daysUntil: daysUntil,
    examLabelOf: examLabelOf
  };
})(typeof window !== 'undefined' ? window : globalThis);
