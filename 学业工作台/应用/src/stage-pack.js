/* stage-pack.js — 阶段包最小切片引擎（WP-0；RC-3 P0-1：回炉通过＋统一掌握词表）
   纯函数：evidenceStats / judge / plan / daysUntil 不读 DOM、不读 localStorage；
   todayPlan 只做只读适配（WB_STAGE_PACK + WB.LS 事件与偏好）。
   口径：03-四台机器规格 §1.3—§1.6（DR-01 分类、retry48 回炉通过）；状态＝未学／在学／已过关／需回炉。 */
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

  function relearnPassedOf(list, windowMs) {
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].ok && (list[i].mode === 'relearn' || list[i].relearnFlag)) return true;
    }
    var firstWrongT = null;
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.ok || e.t == null) continue;
      if (firstWrongT == null || e.t < firstWrongT) firstWrongT = e.t;
    }
    if (firstWrongT == null) return false;
    for (i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.ok && c.t != null && c.t > firstWrongT && c.t <= firstWrongT + windowMs) return true;
    }
    return false;
  }

  function evidenceStats(events, unitId, opts) {
    opts = opts || {};
    var itemStatus = opts.itemStatus || null;
    var windowHours = num(opts.relearnWindowHours, 48);
    var windowMs = windowHours * 3600000;
    var byQ = {};
    var selfCount = 0;
    var selfPassCount = 0;
    var anonCount = 0;
    var inactiveCount = 0;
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
      if (!byQ[qid]) byQ[qid] = [];
      byQ[qid].push({ t: isFinite(ts) ? ts : null, idx: idx, id: String(ev.id || ''), ok: ok, mode: String(v.mode || ''), relearnFlag: v.relearn === true });
    });
    var qids = Object.keys(byQ);
    var correct = 0;
    var wrong = 0;
    var pending = 0;
    var cleared = 0;
    var evidenceRefs = [];
    var lastMs = null;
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
      unitId: unitId,
      attempts: attempts,
      correct: correct,
      wrong: wrong,
      ratio: attempts ? correct / attempts : 0,
      uniqueQuestions: attempts,
      selfCount: selfCount,
      selfPassCount: selfPassCount,
      anonCount: anonCount,
      inactiveCount: inactiveCount,
      relearnPending: pending,
      relearnPassed: cleared,
      passedAt: isoDay(lastMs),
      evidenceRefs: evidenceRefs
    };
  }

  function judge(stats, rule) {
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

  function plan(pack, opts) {
    if (!pack || !pack.slice) return null;
    if (!WB.ScheduleEngine || typeof WB.ScheduleEngine.todayPlan !== 'function') return null;
    opts = opts || {};
    var slice = pack.slice;
    var rule = pack.passLine && pack.passLine.section ? pack.passLine.section : null;
    var events = Array.isArray(opts.events) ? opts.events : [];
    var itemStatus = opts.itemStatus || root.WB_ASSIST_ADMISSION || null;
    var windowHours = num(rule && rule.relearnWindowHours, 48);
    var stats = evidenceStats(events, slice.unitId, { itemStatus: itemStatus, relearnWindowHours: windowHours });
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
      queueState = WB.ReviewEngine.buildQueue({ mastery: mastery, events: events, today: today });
      var entries = queueState && Array.isArray(queueState.reviewQueue) ? queueState.reviewQueue : [];
      var hit = null;
      for (var qi = 0; qi < entries.length; qi++) {
        var qe = entries[qi];
        if (qe.unitId !== slice.unitId || qe.kind !== 'due') continue;
        if (today && qe.due && qe.due <= today) hit = qe;
        break;
      }
      if (hit && slice.review) {
        review.due.push({
          unitId: slice.unitId,
          taskId: slice.review.id,
          title: slice.review.title,
          shortTitle: slice.review.shortTitle,
          kind: slice.review.kind || 'review',
          minutes: slice.review.minutes,
          href: slice.review.href || slice.href || ''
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
        label: exam.examDateLabel || exam.examDate || '',
        status: exam.examDateStatus || 'estimate',
        note: exam.examDateNote || '估算',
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
    pack: packOf,
    normalizeState: normalizeState,
    isPassedState: isPassedState,
    isRelearnState: isRelearnState,
    evidenceStats: evidenceStats,
    judge: judge,
    plan: plan,
    todayPlan: todayPlan,
    daysUntil: daysUntil
  };
})(typeof window !== 'undefined' ? window : globalThis);