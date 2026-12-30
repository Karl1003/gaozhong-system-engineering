/* review-engine.js — 巩固引擎 v0.2（RC-3 P0-2 落草 ＋ BA-1 复核收口；规格＝EXT-A 03 §3）
   纯函数：buildQueue({mastery, events, today, itemStatus}) → {reviewQueue, stale}；
   today 注入、不读系统时钟；只读 Mastery 与复测事件，不写 Mastery（降级由定位引擎写）。
   间隔 v1＝1/3/7/14 天。
   BA-1 收口：
   - 真机桥（新 P0）：unit 键认 refs.unitId||v.unitId||refs.secId||v.secId（section unitId===secId），
     使 practice.js 真实 mode='review' 事件（只带 secId）能推进队列；不再真机空转。
   - C6/L2/L3：复测证据须 questionId 非空＋itemStatus active 过滤＋非 self（与定位同口径）。
   - C1：未过关（passedAt=''）不入队；RELEARN 强制 kind='relearn'（不伪装 due）。
   - F-E：末档完成后不提前 return，后续复测错重开回炉。
   与卡片盒队列（1/3/7/21/60，Material 级）并存，口径不混算（C8）。 */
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

  function reviewEventsOf(events, unitId, itemStatus) {
    var out = [];
    (Array.isArray(events) ? events : []).forEach(function (ev, idx) {
      if (!ev || ev.kind !== 'quiz_attempt') return;
      var v = ev.value || {};
      var refs = ev.refs || {};
      if (v.self === true) return;
      if (v.mode !== 'review' && v.mode !== 'relearn') return;
      var uid = refs.unitId || v.unitId || refs.secId || v.secId || '';
      if (uid !== unitId) return;
      var qid = typeof refs.questionId === 'string' ? refs.questionId.trim() : '';
      if (!qid) return; /* C6/L2：客观复测须 questionId，匿名不计 */
      if (itemStatus) {
        var st = typeof itemStatus === 'function' ? itemStatus(qid) : itemStatus[qid];
        if (st !== 'active') return; /* C6/L3：只计 active 题 */
      }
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
      if (e.day < passedAt) continue; /* 首次过关前的复测不推进 */
      if (st.kind === 'due') {
        if (e.ok) {
          st.times += 1;
          st.intervalIndex += 1;
          st.last = e.day;
          if (st.intervalIndex >= INTERVALS.length) {
            st.stale = true;
            st.due = '';
          } else {
            st.due = addDays(e.day, INTERVALS[st.intervalIndex]);
          }
        } else {
          st.kind = 'relearn';
          st.last = e.day;
          st.due = e.day;
          st.stale = false;
        }
      } else if (st.kind === 'relearn') {
        if (e.ok) {
          st.times += 1;
          st.intervalIndex = 0;
          st.kind = 'due';
          st.last = e.day;
          st.due = addDays(e.day, INTERVALS[0]);
          st.stale = false;
        } else {
          st.last = e.day;
          st.due = e.day;
        }
      } else {
        /* stale 监控态：继续处理后续事件（F-E），复测错重开回炉。 */
        if (e.ok) {
          st.last = e.day;
        } else {
          st.kind = 'relearn';
          st.stale = false;
          st.intervalIndex = 0;
          st.last = e.day;
          st.due = e.day;
        }
      }
    }
    return st;
  }

  function buildQueue(input) {
    input = input || {};
    var mastery = input.mastery || {};
    var events = input.events || [];
    var today = input.today || '';
    var itemStatus = input.itemStatus || null;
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
      if (!parseDay(passedAt)) return; /* C1：未过关（passedAt=''）不入间隔队列（F-B） */
      if (!(PASSED[state] || RELEARN[state])) return;
      var st = replay(passedAt, reviewEventsOf(events, unitId, itemStatus));
      if (RELEARN[state]) {
        /* 定位已降需回炉：队列同步 relearn，不伪装 due；末档后降级则重置档位。 */
        st.kind = 'relearn';
        st.stale = false;
        if (st.intervalIndex >= INTERVALS.length) st.intervalIndex = 0;
        if (!st.due) st.due = st.last;
      }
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
    version: '0.2.0',
    INTERVALS: INTERVALS.slice(),
    buildQueue: buildQueue
  };
})(typeof window !== 'undefined' ? window : globalThis);
