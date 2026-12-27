/* stage-pack.js — 阶段包最小切片引擎（WP-0）
   纯函数：evidenceStats / judge / plan / daysUntil 不读 DOM、不读 localStorage；
   todayPlan 只做只读适配（WB_STAGE_PACK + WB.LS 事件与偏好）。 */
(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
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

  function packOf() {
    return root.WB_STAGE_PACK || null;
  }

  function isSelfAttempt(ev) {
    var v = ev && ev.value ? ev.value : {};
    return v.self === true || v.result === 'self' || v.selfVerdict != null;
  }

  function isCorrectVerdict(v) {
    return v && (v.correct === true || v.result === 'correct');
  }

  function isWrongVerdict(v) {
    return v && (v.correct === false || v.result === 'wrong');
  }

  function evidenceStats(events, unitId) {
    var latest = {};
    var selfCount = 0;
    var selfPassCount = 0;
    var order = 0;
    (Array.isArray(events) ? events : []).forEach(function (ev) {
      if (!ev || ev.kind !== 'quiz_attempt') return;
      var refs = ev.refs || {};
      var v = ev.value || {};
      var secId = refs.secId || v.secId || '';
      if (secId !== unitId) return;
      order += 1;
      if (isSelfAttempt(ev)) {
        selfCount += 1;
        if (v.selfVerdict === 'pass' || v.correct === true) selfPassCount += 1;
        return;
      }
      var ok = isCorrectVerdict(v);
      var bad = isWrongVerdict(v);
      if (!ok && !bad) return;
      var qid = String(refs.questionId || v.questionId || ev.id || ('anon-' + order));
      latest[qid] = ok;
    });
    var attempts = 0;
    var correct = 0;
    var wrong = 0;
    Object.keys(latest).forEach(function (qid) {
      attempts += 1;
      if (latest[qid]) correct += 1;
      else wrong += 1;
    });
    return {
      unitId: unitId,
      attempts: attempts,
      correct: correct,
      wrong: wrong,
      ratio: attempts ? correct / attempts : 0,
      uniqueQuestions: attempts,
      selfCount: selfCount,
      selfPassCount: selfPassCount
    };
  }

  function judge(stats, rule) {
    stats = stats || { unitId: '', attempts: 0, correct: 0, wrong: 0, ratio: 0, selfCount: 0 };
    var minAttempts = Math.max(1, num(rule && rule.minAttempts, 20));
    var minRatio = clamp(rule && rule.minRatio != null ? rule.minRatio : 0.8, 0, 1);
    var pct = Math.round((stats.attempts ? stats.correct / stats.attempts : 0) * 100);
    var levels = rule && Array.isArray(rule.levels) ? rule.levels.slice() : ['会', '不会', '要回炉'];
    if (!stats.attempts) {
      var missingDetail = stats.selfCount
        ? ('仅自评 ' + stats.selfCount + ' 条，不计过关；尚无客观作答')
        : '无客观作答；自评不计';
      return {
        state: levels[1] || '不会',
        reasonCode: 'EVIDENCE_MISSING',
        detail: missingDetail,
        stats: stats,
        rule: { minAttempts: minAttempts, minRatio: minRatio }
      };
    }
    if (stats.attempts >= minAttempts && stats.ratio >= minRatio) {
      return {
        state: levels[0] || '会',
        reasonCode: 'PASS_OBJECTIVE',
        detail: '客观作答 ' + stats.correct + '/' + stats.attempts + '（' + pct + '%）',
        stats: stats,
        rule: { minAttempts: minAttempts, minRatio: minRatio }
      };
    }
    if (stats.ratio < minRatio || stats.wrong > 0) {
      return {
        state: levels[2] || '要回炉',
        reasonCode: 'KEEP_RELEARN',
        detail: '客观作答 ' + stats.correct + '/' + stats.attempts + '（' + pct + '%），错 ' + stats.wrong + ' 题，未过线',
        stats: stats,
        rule: { minAttempts: minAttempts, minRatio: minRatio }
      };
    }
    return {
      state: levels[1] || '不会',
      reasonCode: 'EVIDENCE_MISSING',
      detail: '客观证据不足 ' + stats.attempts + '/' + minAttempts + '（全对但量不够；自评不计）',
      stats: stats,
      rule: { minAttempts: minAttempts, minRatio: minRatio }
    };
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

  function taskOf(slice, item, reasonCode, title) {
    if (!item) return null;
    return {
      taskId: item.id,
      unitId: slice.unitId,
      kind: item.kind || 'learn',
      title: title || item.title || item.id,
      shortTitle: item.shortTitle || item.title || item.id,
      minutes: num(item.minutes, 5),
      reasonCode: reasonCode,
      reasonLabel: REASON_LABEL[reasonCode] || reasonCode,
      href: slice.href || ''
    };
  }

  function plan(pack, opts) {
    if (!pack || !pack.slice) return null;
    opts = opts || {};
    var slice = pack.slice;
    var rule = pack.passLine && pack.passLine.section ? pack.passLine.section : null;
    var stats = evidenceStats(opts.events || [], slice.unitId);
    var judgement = judge(stats, rule);
    var rawCap = opts.minutes != null ? opts.minutes : (pack.budget && pack.budget.defaultMin);
    var cap = Math.round(clamp(rawCap, 5, 120));
    var energy = ['low', 'mid', 'high'].indexOf(opts.energy) >= 0 ? opts.energy : 'mid';
    var limit = (energy === 'low' || cap < 25) ? 1 : 2;
    var items = [];
    var deferred = [];
    var candidates = [];
    var minLoop = slice.minLoop || {
      id: slice.unitId + '-min',
      title: '最小闭环：看 1 道例题，合书说出 1 条规则',
      shortTitle: '5 分钟最小闭环',
      kind: 'min-loop',
      minutes: 5
    };
    var baseItems = Array.isArray(slice.items) ? slice.items : [];

    function defer(list) {
      list.forEach(function (it) {
        if (!it) return;
        deferred.push({
          taskId: it.taskId,
          title: it.title,
          minutes: it.minutes,
          reason: 'CAPACITY'
        });
      });
    }

    if (judgement.state === '会' && slice.review) {
      var reviewItem = taskOf(slice, slice.review, 'R1_DUE_REVIEW');
      reviewItem.minutes = Math.min(reviewItem.minutes, cap);
      items.push(reviewItem);
    } else if (energy === 'low' || cap <= 5) {
      var minItem = taskOf(slice, minLoop, 'R5_MIN_LOOP');
      minItem.minutes = Math.min(minItem.minutes, cap);
      items.push(minItem);
      baseItems.forEach(function (it) {
        candidates.push(taskOf(slice, it, judgement.state === '要回炉' && it === baseItems[0] ? 'R2_RELEARN' : 'R3_NEXT_STEP'));
      });
      defer(candidates);
    } else {
      if (baseItems[0]) {
        var firstTitle = judgement.state === '要回炉' ? '回炉：' + baseItems[0].title : baseItems[0].title;
        candidates.push(taskOf(slice, baseItems[0], judgement.state === '要回炉' ? 'R2_RELEARN' : 'R3_NEXT_STEP', firstTitle));
      }
      if (baseItems[1]) candidates.push(taskOf(slice, baseItems[1], 'R3_NEXT_STEP'));
      var used = 0;
      candidates.forEach(function (it) {
        if (!it) return;
        if (items.length < limit && used + it.minutes <= cap) {
          items.push(it);
          used += it.minutes;
        } else {
          deferred.push({ taskId: it.taskId, title: it.title, minutes: it.minutes, reason: 'CAPACITY' });
        }
      });
      if (!items.length) {
        var fallback = taskOf(slice, minLoop, 'R5_MIN_LOOP');
        fallback.minutes = Math.min(fallback.minutes, cap);
        items.push(fallback);
        defer(candidates);
      }
    }

    var exam = pack.window || {};
    return {
      packId: pack.id || '',
      packVersion: pack.version || '',
      unitId: slice.unitId || '',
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
      examDays: opts.today ? daysUntil(exam.examDate, opts.today) : null,
      today: opts.today || '',
      capacityMin: cap,
      energy: energy,
      itemLimit: limit,
      judgement: judgement,
      passLine: {
        unitId: rule && rule.unitId || slice.unitId || '',
        text: rule && rule.text || '',
        minAttempts: judgement.rule.minAttempts,
        minRatio: judgement.rule.minRatio,
        levels: rule && Array.isArray(rule.levels) ? rule.levels.slice() : ['会', '不会', '要回炉'],
        objectiveOnly: true
      },
      items: items,
      deferred: deferred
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
      today: opts.today || ''
    });
  }

  WB.StagePack = {
    schema: 'workbench/stage-pack-engine/v1',
    REASON_LABEL: REASON_LABEL,
    pack: packOf,
    evidenceStats: evidenceStats,
    judge: judge,
    plan: plan,
    todayPlan: todayPlan,
    daysUntil: daysUntil
  };
})(typeof window !== 'undefined' ? window : globalThis);