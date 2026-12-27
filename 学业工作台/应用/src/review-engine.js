/* review-engine.js — 巩固引擎 v0.1 小包（RC-3 P0-2 落草；规格＝EXT-A 03 §3）
   纯函数：buildQueue({mastery, events, today}) → {reviewQueue, stale}；
   today 注入、不读系统时钟；只读 Mastery 与复测事件，不写 Mastery（降级由定位引擎写）。
   间隔 v1＝1/3/7/14 天；复测事件形状（案 A）：quiz_attempt + value.mode='review'|'relearn' + refs.unitId。
   与卡片盒队列（1/3/7/21/60，Material 级）并存，口径不混算。 */
(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var INTERVALS = [1, 3, 7, 14];
  var PASSED = { '已过关': 1, '会': 1 };
  var RELEARN = { '需回炉': 1, '要回炉': 1 };

  function pad2(n) {
    return String(n).length < 2 ? '0' + n : String(n);
  }

  function parseDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (d.getFullYear() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return null;
    return d;
  }

  function fmtDay(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function addDays(dayStr, n) {
    var d = parseDay(dayStr);
    if (!d) return '';
    d.setDate(d.getDate() + n);
    return fmtDay(d);
  }

  function tsMs(ts) {
    if (typeof ts === 'number' && isFinite(ts)) return ts;
    if (typeof ts === 'string' && ts) {
      var t = Date.parse(ts);
      return isFinite(t) ? t : null;
    }
    return null;
  }

  function dayOfTs(ts) {
    var ms = tsMs(ts);
    if (ms == null) return '';
    var d = new Date(ms);
    return fmtDay(d);
  }

  function reviewEventsOf(events, unitId) {
    var out = [];
    (Array.isArray(events) ? events : []).forEach(function (ev, idx) {
      if (!ev || ev.kind !== 'quiz_attempt') return;
      var v = ev.value || {};
      var refs = ev.refs || {};
      if (v.self === true) return;
      if (v.mode !== 'review' && v.mode !== 'relearn') return;
      var uid = refs.unitId || v.unitId || '';
      if (uid !== unitId) return;
      var day = dayOfTs(ev.ts);
      if (!day) return;
      var ok = v.correct === true || v.result === 'correct';
      var bad = v.correct === false || v.result === 'wrong';
      if (!ok && !bad) return;
      out.push({ day: day, ms: tsMs(ev.ts), ok: ok, id: String(ev.id || ''), idx: idx, mode: String(v.mode) });
    });
    out.sort(function (a, b) {
      if (a.ms !== b.ms) return a.ms - b.ms;
      if (a.id !== b.id) return a.id < b.id ? -1 : 1;
      return a.idx - b.idx;
    });
    return out;
  }

  function replay(passedAt, list) {
    var st = { kind: 'due', intervalIndex: 0, times: 0, due: addDays(passedAt, INTERVALS[0]), last: passedAt, stale: false };
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (st.kind === 'due') {
        if (e.ok) {
          st.times += 1;
          st.intervalIndex += 1;
          st.last = e.day;
          if (st.intervalIndex >= INTERVALS.length) {
            st.stale = true;
            return st;
          }
          st.due = addDays(e.day, INTERVALS[st.intervalIndex]);
        } else {
          st.kind = 'relearn';
          st.last = e.day;
          st.due = e.day;
        }
      } else if (e.ok) {
        st.times += 1;
        st.intervalIndex = 0;
        st.kind = 'due';
        st.last = e.day;
        st.due = addDays(e.day, INTERVALS[0]);
      } else {
        st.last = e.day;
        st.due = e.day;
      }
    }
    return st;
  }

  function buildQueue(input) {
    input = input || {};
    var mastery = input.mastery || {};
    var events = input.events || [];
    var today = input.today || '';
    var ids = Array.isArray(mastery)
      ? mastery.map(function (m) { return m && m.unitId; }).filter(Boolean)
      : Object.keys(mastery);
    var byId = {};
    if (Array.isArray(mastery)) mastery.forEach(function (m) { if (m && m.unitId) byId[m.unitId] = m; });
    else byId = mastery;
    var reviewQueue = [];
    var stale = [];
    ids.forEach(function (unitId) {
      var m = byId[unitId] || {};
      var state = m.state || '';
      var passedAt = m.passedAt || '';
      if (!parseDay(passedAt)) return;
      if (!(PASSED[state] || RELEARN[state])) return;
      var st = replay(passedAt, reviewEventsOf(events, unitId));
      if (st.stale) {
        stale.push({ unitId: unitId, lastPassedAt: st.last, reason: 'INTERVAL_COMPLETE' });
        return;
      }
      reviewQueue.push({
        unitId: unitId, due: st.due, kind: st.kind, times: st.times,
        intervalIndex: st.intervalIndex, lastReviewedAt: st.last
      });
    });
    reviewQueue.sort(function (a, b) {
      if (a.due !== b.due) return a.due < b.due ? -1 : 1;
      return a.unitId < b.unitId ? -1 : (a.unitId > b.unitId ? 1 : 0);
    });
    return {
      schema: 'workbench/review-engine/v1',
      today: today,
      intervals: INTERVALS.slice(),
      reviewQueue: reviewQueue,
      stale: stale
    };
  }

  WB.ReviewEngine = {
    schema: 'workbench/review-engine/v1',
    version: '0.1.0',
    INTERVALS: INTERVALS.slice(),
    buildQueue: buildQueue
  };
})(typeof window !== 'undefined' ? window : globalThis);