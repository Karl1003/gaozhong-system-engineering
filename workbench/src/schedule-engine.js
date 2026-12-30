/* schedule-engine.js — 调度引擎 v1（WP-3）
   纯函数：Stage + Mastery + Review + Capacity → todayPlan。
   不读 DOM、不读 localStorage、不读时间；同输入同输出；顺延只进 deferred，不改掌握。 */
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
  var REASON_ORDER = ['R1_DUE_REVIEW', 'R2_RELEARN', 'R3_NEXT_STEP', 'R4_NEW_UNIT', 'R5_MIN_LOOP'];

  function num(v, d) {
    var n = Number(v);
    return isFinite(n) ? n : d;
  }

  function clamp(v, lo, hi) {
    v = num(v, lo);
    return Math.max(lo, Math.min(hi, v));
  }

  function isPassedState(s) {
    return s === '已过关' || s === '会';
  }

  function isRelearnState(s) {
    return s === '需回炉' || s === '要回炉';
  }

  function normalizeStage(stage) {
    stage = stage || {};
    var list = Array.isArray(stage.units) && stage.units.length ? stage.units.slice() : (stage.slice ? [stage.slice] : []);
    var units = list.filter(function (u) { return u && typeof u === 'object'; }).map(function (u) { return u; });
    var cur = stage.currentUnitId || (units[0] && units[0].unitId) || '';
    return {
      id: stage.id || '',
      version: stage.version || '',
      units: units,
      currentUnitId: cur,
      passLine: stage.passLine || null
    };
  }

  function normalizeMastery(mastery) {
    var out = {};
    var src = mastery && typeof mastery === 'object' ? mastery : {};
    Object.keys(src).forEach(function (unitId) {
      var v = src[unitId];
      if (typeof v === 'string') {
        out[unitId] = { state: v, reasonCode: '', detail: '', stats: null, rule: null };
      } else if (v && typeof v === 'object') {
        out[unitId] = {
          state: v.state || '未学',
          reasonCode: v.reasonCode || '',
          detail: v.detail || '',
          stats: v.stats && typeof v.stats === 'object' ? JSON.parse(JSON.stringify(v.stats)) : null,
          rule: v.rule && typeof v.rule === 'object' ? JSON.parse(JSON.stringify(v.rule)) : null
        };
      }
    });
    return out;
  }

  function masteryFor(mastery, unitId) {
    return mastery && mastery[unitId] ? mastery[unitId] : {
      state: '未学',
      reasonCode: 'EVIDENCE_MISSING',
      detail: '无客观作答；自评不计',
      stats: null,
      rule: null
    };
  }

  function findUnit(units, unitId) {
    for (var i = 0; i < units.length; i++) if (units[i] && units[i].unitId === unitId) return units[i];
    return null;
  }

  function unitTask(unit, item, reasonCode, opts) {
    if (!unit || !item) return null;
    opts = opts || {};
    return {
      taskId: item.id || item.taskId || opts.taskId || (unit.unitId + '-task'),
      unitId: unit.unitId || '',
      subjectCode: unit.subjectCode || '',
      subjectName: unit.subjectName || unit.subjectCode || '',
      sliceTitle: unit.title || '',
      kind: item.kind || 'learn',
      title: opts.title || item.title || item.id || unit.title || '',
      shortTitle: item.shortTitle || item.title || item.id || unit.title || '',
      minutes: Math.max(1, Math.round(num(item.minutes, 5))),
      reasonCode: reasonCode,
      reasonLabel: REASON_LABEL[reasonCode] || reasonCode,
      href: opts.href || item.href || unit.href || ''
    };
  }

  function dueTask(due, units, focusUnit) {
    if (!due || typeof due !== 'object') return null;
    var uid = due.unitId || (focusUnit && focusUnit.unitId) || '';
    var unit = findUnit(units, uid) || {
      unitId: uid || 'review', subjectCode: due.subjectCode || '', subjectName: due.subjectName || '复习',
      title: due.title || '到期复习', href: due.href || ''
    };
    var tid = due.taskId || due.id || (uid + '-review');
    return unitTask(unit, {
      id: tid, kind: due.kind || 'review', title: due.title || ('到期复习：' + (unit.title || '')),
      shortTitle: due.shortTitle || due.title || '到期复习', minutes: due.minutes != null ? due.minutes : 10, href: due.href || unit.href
    }, 'R1_DUE_REVIEW');
  }

  function minLoopTask(unit, cap) {
    unit = unit || {};
    var m = unit.minLoop || {
      id: (unit.unitId || 'unit') + '-min',
      title: '最小闭环：看 1 道例题，合书说出 1 条规则',
      shortTitle: '5 分钟最小闭环',
      kind: 'min-loop',
      minutes: 5
    };
    var t = unitTask(unit, m, 'R5_MIN_LOOP');
    t.minutes = Math.min(t.minutes, cap);
    return t;
  }

  function errorUnitIds(review) {
    var out = [];
    var list = review && Array.isArray(review.errors) ? review.errors : [];
    list.forEach(function (e) {
      var uid = typeof e === 'string' ? e : (e && (e.unitId || e.secId) ? (e.unitId || e.secId) : '');
      if (uid && out.indexOf(uid) < 0) out.push(uid);
    });
    return out;
  }

  function candidatesOf(stage, mastery, review, focusUnit) {
    var candidates = [];
    var seen = {};
    var r2First = {};
    function add(it) {
      if (!it) return;
      var key = it.unitId + '|' + it.taskId + '|' + it.reasonCode;
      if (seen[key]) return;
      seen[key] = true;
      candidates.push(it);
    }

    var dues = review && Array.isArray(review.due) ? review.due : [];
    dues.forEach(function (d) { add(dueTask(d, stage.units, focusUnit)); });

    var errIds = errorUnitIds(review);
    errIds.forEach(function (uid) {
      var u = findUnit(stage.units, uid);
      if (!u) return;
      var first = u.relearn || (Array.isArray(u.items) && u.items[0]);
      add(unitTask(u, first, 'R2_RELEARN', { title: '错题回炉：' + ((first && first.title) || u.title || '') }));
      r2First[uid] = true;
    });

    if (!focusUnit) return candidates;
    var fm = masteryFor(mastery, focusUnit.unitId);
    var baseItems = Array.isArray(focusUnit.items) ? focusUnit.items : [];
    var first = baseItems[0];

    if (isRelearnState(fm.state) && first) {
      add(unitTask(focusUnit, first, 'R2_RELEARN', { title: '回炉：' + (first.title || '') }));
      r2First[focusUnit.unitId] = true;
    }

    if (!isPassedState(fm.state)) {
      baseItems.slice(0, 2).forEach(function (it, idx) {
        if (!it) return;
        if (idx === 0 && r2First[focusUnit.unitId]) return;
        add(unitTask(focusUnit, it, 'R3_NEXT_STEP'));
      });
    } else {
      var idx0 = stage.units.indexOf(focusUnit);
      for (var i = idx0 + 1; i < stage.units.length; i++) {
        var next = stage.units[i];
        if (!next || !Array.isArray(next.items) || !next.items.length) continue;
        if (isPassedState(masteryFor(mastery, next.unitId).state)) continue;
        add(unitTask(next, next.items[0], 'R4_NEW_UNIT'));
        break;
      }
    }
    return candidates;
  }

  function reasonSummary(items) {
    var out = {};
    REASON_ORDER.forEach(function (c) { out[c] = 0; });
    (items || []).forEach(function (it) { if (it && it.reasonCode && out[it.reasonCode] != null) out[it.reasonCode] += 1; });
    return out;
  }

  function todayPlan(input) {
    input = input || {};
    var stage = normalizeStage(input.stage || input.pack);
    var mastery = normalizeMastery(input.mastery);
    var review = input.review && typeof input.review === 'object' ? input.review : {};
    var capInput = input.capacity || {};
    var rawMinutes = capInput.minutes != null ? capInput.minutes : (input.minutes != null ? input.minutes : 25);
    var cap = Math.round(clamp(rawMinutes, 5, 120));
    var energy = ['low', 'mid', 'high'].indexOf(capInput.energy) >= 0 ? capInput.energy : 'mid';
    var lowMode = energy === 'low' || cap <= 5;
    var limit = (lowMode || cap < 25) ? 1 : 2;
    var focusUnit = findUnit(stage.units, stage.currentUnitId) || stage.units[0] || null;
    var focusId = focusUnit ? focusUnit.unitId : '';
    var judgement = focusUnit ? masteryFor(mastery, focusId) : {
      state: '未学', reasonCode: 'EVIDENCE_MISSING', detail: '阶段包未加载', stats: null, rule: null
    };
    var candidates = candidatesOf(stage, mastery, review, focusUnit);
    var r1s = candidates.filter(function (c) { return c.reasonCode === 'R1_DUE_REVIEW'; });
    var items = [];
    var deferred = [];

    function defer(it) {
      if (!it) return;
      deferred.push({
        taskId: it.taskId,
        unitId: it.unitId,
        title: it.title,
        minutes: it.minutes,
        reasonCode: it.reasonCode,
        reason: 'CAPACITY_FULL'
      });
    }

    function push(it, minutes) {
      var copy = {
        taskId: it.taskId, unitId: it.unitId, subjectCode: it.subjectCode, subjectName: it.subjectName,
        sliceTitle: it.sliceTitle, kind: it.kind, title: it.title, shortTitle: it.shortTitle,
        minutes: minutes != null ? minutes : it.minutes, reasonCode: it.reasonCode,
        reasonLabel: it.reasonLabel, href: it.href
      };
      items.push(copy);
    }

    function pushR1Trimmed(it) {
      push(it, Math.min(it.minutes, cap));
    }

    function fallbackMinLoop() {
      if (!focusUnit) return;
      push(minLoopTask(focusUnit, cap));
      candidates.forEach(function (c) { defer(c); });
    }

    if (lowMode) {
      if (r1s.length) {
        pushR1Trimmed(r1s[0]);
        candidates.forEach(function (c) { if (c !== r1s[0]) defer(c); });
      } else {
        fallbackMinLoop();
      }
    } else if (cap < 25) {
      if (r1s.length) {
        pushR1Trimmed(r1s[0]);
        candidates.forEach(function (c) { if (c !== r1s[0]) defer(c); });
      } else {
        var picked = null;
        for (var i = 0; i < candidates.length; i++) {
          if (candidates[i].reasonCode !== 'R1_DUE_REVIEW' && candidates[i].minutes <= cap) { picked = candidates[i]; break; }
        }
        if (picked) {
          push(picked);
          candidates.forEach(function (c) { if (c !== picked) defer(c); });
        } else {
          fallbackMinLoop();
        }
      }
    } else {
      var used = 0;
      candidates.forEach(function (c) {
        if (items.length >= limit) { defer(c); return; }
        if (used + c.minutes <= cap) { push(c); used += c.minutes; return; }
        if (c.reasonCode === 'R1_DUE_REVIEW' && !items.length) { pushR1Trimmed(c); used = cap; return; }
        defer(c);
      });
      if (!items.length) {
        if (focusUnit) push(minLoopTask(focusUnit, cap));
        candidates.forEach(function (c) {
          if (!deferred.some(function (d) { return d.taskId === c.taskId && d.unitId === c.unitId && d.reasonCode === c.reasonCode; })) defer(c);
        });
      }
    }

    return {
      engineSchema: 'workbench/schedule-engine/v1',
      engineVersion: '1.0.0',
      stageId: stage.id || '',
      stageVersion: stage.version || '',
      focusUnitId: focusId,
      unitId: focusId,
      subjectCode: focusUnit && focusUnit.subjectCode || '',
      subjectName: focusUnit && focusUnit.subjectName || '',
      sliceTitle: focusUnit && focusUnit.title || '',
      range: focusUnit && focusUnit.range || '',
      href: focusUnit && focusUnit.href || '',
      today: input.today || '',
      capacityMin: cap,
      energy: energy,
      itemLimit: limit,
      judgement: judgement,
      items: items,
      deferred: deferred,
      reasonSummary: reasonSummary(items)
    };
  }

  WB.ScheduleEngine = {
    schema: 'workbench/schedule-engine/v1',
    version: '1.0.0',
    REASON_LABEL: REASON_LABEL,
    REASON_ORDER: REASON_ORDER,
    normalizeStage: normalizeStage,
    normalizeMastery: normalizeMastery,
    todayPlan: todayPlan
  };
})(typeof window !== 'undefined' ? window : globalThis);