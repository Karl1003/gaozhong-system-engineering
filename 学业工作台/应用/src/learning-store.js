(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var KEYS = {
    events: 'sz-learn-events-v1',
    blocks: 'sz-learn-blocks-v1',
    session: 'sz-learn-session-v1',
    prefs: 'sz-learn-prefs-v1',
    projection: 'sz-learn-projection-v1',
    corrupt: 'sz-learn-corrupt-v1'
  };
  var KINDS = [
    'session_start', 'session_end', 'block_start', 'block_step', 'block_end',
    'card_recall', 'quiz_attempt', 'quiz_error_tag', 'note', 'lab_seen', 'lab_done',
    'recite_done', 'preview_done', 'lesson_close'
  ];
  var MAX_EVENTS = 6000;
  var MAX_BLOCKS = 240;
  var EXAM_SUBJECTS = ['SX', 'WL', 'HX', 'SW', 'YW', 'YY'];
  var STAGE_VIEWS = ['overview', 'sections', 'yuwen', 'yingyu', 'today'];
  var DEFAULT_PREFS = {
    minutes: 25,
    energy: 'mid',
    mode: 'self',
    swap: 0,
    progressTab: 'status',
    progressSubject: 'SX',
    stageView: 'overview',
    dismissed: {},
    mainOrder: [],
    examOpen: false,
    examPlan: { date: '', subjects: EXAM_SUBJECTS.slice(), weights: {}, scope: 'required' },
    metricsOn: true,
    updatedAt: ''
  };
  function normalizeExamPlan(v) {
    v = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    var date = /^\d{4}-\d{2}-\d{2}$/.test(String(v.date || '')) ? String(v.date) : '';
    var subs = Array.isArray(v.subjects) ? v.subjects.filter(function (c, i, a) { return EXAM_SUBJECTS.indexOf(c) >= 0 && a.indexOf(c) === i; }) : EXAM_SUBJECTS.slice();
    if (!subs.length) subs = EXAM_SUBJECTS.slice();
    var weights = {};
    EXAM_SUBJECTS.forEach(function (c) {
      var w = Number(v.weights && v.weights[c]);
      weights[c] = w > 0 ? Math.max(0.5, Math.min(2, Math.round(w * 10) / 10)) : 1;
    });
    return { date: date, subjects: subs, weights: weights, scope: 'required' };
  }
  var REVIEW_INTERVALS = [1, 1, 3, 7, 21, 60];
  var memory = {};

  function lsGet(key) {
    try { return root.localStorage ? root.localStorage.getItem(key) : (memory[key] || null); }
    catch (e) { return memory[key] || null; }
  }
  function lsSet(key, value) {
    try {
      if (root.localStorage) { root.localStorage.setItem(key, value); return; }
    } catch (e) {}
    memory[key] = value;
  }
  function parse(raw, fallback) {
    if (raw == null || raw === '') return fallback;
    try {
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) {
      try { lsSet(KEYS.corrupt, JSON.stringify({ key: 'unknown', at: new Date().toISOString(), raw: String(raw).slice(0, 4000) })); } catch (e2) {}
      return fallback;
    }
  }
  function parseKey(key, fallback) {
    var raw = lsGet(key);
    if (raw == null || raw === '') return fallback;
    try {
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) {
      try { lsSet(KEYS.corrupt, JSON.stringify({ key: key, at: new Date().toISOString(), raw: String(raw).slice(0, 4000) })); } catch (e2) {}
      return fallback;
    }
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function localDateStr(d) {
    var x = new Date((d || new Date()).getTime() - (d || new Date()).getTimezoneOffset() * 60000);
    return x.toISOString().slice(0, 10);
  }
  function shiftDate(dateStr, days) {
    var d = new Date(dateStr + 'T12:00:00');
    d.setDate(d.getDate() + days);
    return localDateStr(d);
  }
  function isoNow() { return new Date().toISOString(); }
  function clone(v) { try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; } }

  function readPrefs() {
    var p = parseKey(KEYS.prefs, {});
    var out = clone(DEFAULT_PREFS);
    if (p && typeof p === 'object' && !Array.isArray(p)) {
      Object.keys(DEFAULT_PREFS).forEach(function (k) {
        if (p[k] != null) out[k] = p[k];
      });
    }
    out.minutes = Math.max(5, Math.min(120, Number(out.minutes) || 25));
    out.energy = ['low', 'mid', 'high'].indexOf(out.energy) >= 0 ? out.energy : 'mid';
    out.swap = Math.max(0, Number(out.swap) || 0);
    out.progressTab = out.progressTab === 'archive' ? 'archive' : 'status';
    out.progressSubject = typeof out.progressSubject === 'string' && out.progressSubject ? out.progressSubject : 'SX';
    out.stageView = STAGE_VIEWS.indexOf(out.stageView) >= 0 ? out.stageView : 'overview';
    out.dismissed = out.dismissed && typeof out.dismissed === 'object' && !Array.isArray(out.dismissed) ? clone(out.dismissed) : {};
    out.mainOrder = Array.isArray(out.mainOrder) ? out.mainOrder.slice(0, 12) : [];
    out.examOpen = !!out.examOpen;
    out.examPlan = normalizeExamPlan(out.examPlan);
    out.metricsOn = out.metricsOn !== false;
    return out;
  }
  function savePrefs(patch) {
    var cur = readPrefs();
    Object.keys(patch || {}).forEach(function (k) {
      if (patch[k] !== undefined) cur[k] = patch[k];
    });
    cur.minutes = Math.max(5, Math.min(120, Number(cur.minutes) || 25));
    cur.energy = ['low', 'mid', 'high'].indexOf(cur.energy) >= 0 ? cur.energy : 'mid';
    cur.swap = Math.max(0, Number(cur.swap) || 0);
    cur.progressTab = cur.progressTab === 'archive' ? 'archive' : 'status';
    cur.progressSubject = typeof cur.progressSubject === 'string' && cur.progressSubject ? cur.progressSubject : 'SX';
    cur.stageView = STAGE_VIEWS.indexOf(cur.stageView) >= 0 ? cur.stageView : 'overview';
    cur.metricsOn = cur.metricsOn !== false;
    cur.dismissed = cur.dismissed && typeof cur.dismissed === 'object' && !Array.isArray(cur.dismissed) ? clone(cur.dismissed) : {};
    cur.mainOrder = Array.isArray(cur.mainOrder) ? cur.mainOrder.slice(0, 12) : [];
    cur.examOpen = !!cur.examOpen;
    cur.examPlan = normalizeExamPlan(cur.examPlan);
    cur.updatedAt = isoNow();
    lsSet(KEYS.prefs, JSON.stringify(cur));
    return cur;
  }

  function readEvents() {
    var arr = parseKey(KEYS.events, []);
    return Array.isArray(arr) ? arr.filter(function (e) { return e && typeof e === 'object' && e.kind; }) : [];
  }
  function touchProjection(events) {
    var list = events || readEvents();
    var p = {
      schema: 'workbench/projection/v1',
      eventCount: list.length,
      lastEventId: list.length ? list[list.length - 1].id : '',
      updatedAt: isoNow()
    };
    lsSet(KEYS.projection, JSON.stringify(p));
    return p;
  }
  function emit(evt) {
    try {
      if (typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
        root.dispatchEvent(new root.CustomEvent('wb:learning-change', { detail: evt }));
      }
    } catch (e) {}
  }
  function append(evt) {
    var src = evt || {};
    if (KINDS.indexOf(src.kind) < 0) throw new Error('未知学习事件：' + src.kind);
    var events = readEvents();
    var now = Date.now();
    var session = readSession();
    var e = {
      id: src.id || ('evt_' + now + '_' + (events.length + 1)),
      ts: src.ts || new Date(now).toISOString(),
      kind: src.kind,
      refs: src.refs && typeof src.refs === 'object' ? clone(src.refs) : {},
      value: src.value === undefined ? null : src.value,
      sessionId: src.sessionId || (session && session.id) || ''
    };
    events.push(e);
    if (events.length > MAX_EVENTS) events.splice(0, events.length - MAX_EVENTS);
    lsSet(KEYS.events, JSON.stringify(events));
    touchProjection(events);
    emit(e);
    return e;
  }

  function readBlocks() {
    var arr = parseKey(KEYS.blocks, []);
    return Array.isArray(arr) ? arr.filter(function (b) { return b && b.id && b.status; }) : [];
  }
  function writeBlocks(blocks) {
    var list = Array.isArray(blocks) ? blocks.slice() : [];
    if (list.length > MAX_BLOCKS) {
      var active = list.filter(function (b) { return b.status === 'active' || b.status === 'paused'; });
      var rest = list.filter(function (b) { return b.status !== 'active' && b.status !== 'paused'; });
      list = rest.slice(rest.length - (MAX_BLOCKS - active.length)).concat(active);
    }
    lsSet(KEYS.blocks, JSON.stringify(list));
    return list;
  }
  function putBlock(block) {
    if (!block || !block.id) return null;
    var list = readBlocks();
    var i = list.findIndex(function (b) { return b.id === block.id; });
    if (i >= 0) list[i] = block; else list.push(block);
    writeBlocks(list);
    return block;
  }
  function readSession() {
    var s = parseKey(KEYS.session, null);
    return s && typeof s === 'object' && s.blockId ? s : null;
  }
  function saveSession(session) {
    if (!session) { try { if (root.localStorage) root.localStorage.removeItem(KEYS.session); else delete memory[KEYS.session]; } catch (e) { delete memory[KEYS.session]; } return null; }
    lsSet(KEYS.session, JSON.stringify(session));
    return session;
  }
  function getActiveBlock() {
    var blocks = readBlocks();
    var s = readSession();
    if (s) {
      var hit = blocks.find(function (b) { return b.id === s.blockId; });
      if (hit && (hit.status === 'active' || hit.status === 'paused')) return hit;
    }
    var live = blocks.filter(function (b) { return b.status === 'active' || b.status === 'paused'; });
    return live.length ? live[live.length - 1] : null;
  }
  function getBlock(id) {
    return readBlocks().find(function (b) { return b.id === id; }) || null;
  }

  function updateLegacyReview(cardId, result) {
    if (!cardId) return null;
    var review = parseKey('xy-v2-card-review-v1', {});
    if (!review || typeof review !== 'object' || Array.isArray(review)) review = {};
    var old = review[cardId] || { box: 0, due: '', seen: '' };
    var remembered = result === 'remembered' || result === 'known';
    var forgot = result === 'forgot' || result === 'stuck';
    var box = remembered ? Math.min(5, (Number(old.box) || 0) + 1) : (forgot ? 0 : Math.min(5, Number(old.box) || 0));
    var days = remembered ? REVIEW_INTERVALS[box] : 1;
    var today = localDateStr();
    review[cardId] = { box: box, due: shiftDate(today, days), seen: today, again: '' };
    lsSet('xy-v2-card-review-v1', JSON.stringify(review));
    return review[cardId];
  }
  function markLegacyTaskDone(id) {
    if (!id) return false;
    var tasks = parseKey('xy-v2-tasks-v1', []);
    if (!Array.isArray(tasks)) return false;
    var hit = false;
    tasks.forEach(function (t) {
      if (t && t.id === id) { t.done = true; t.doneAt = t.doneAt || new Date().toISOString(); hit = true; }
    });
    if (hit) lsSet('xy-v2-tasks-v1', JSON.stringify(tasks));
    return hit;
  }
  function markLegacyTaskStarted(id) {
    if (!id) return false;
    var tasks = parseKey('xy-v2-tasks-v1', []);
    if (!Array.isArray(tasks)) return false;
    var hit = false;
    tasks.forEach(function (t) {
      if (t && t.id === id) { t.startedAt = t.startedAt || new Date().toISOString(); hit = true; }
    });
    if (hit) lsSet('xy-v2-tasks-v1', JSON.stringify(tasks));
    return hit;
  }
  function readLegacy(key, fallback) { return parseKey(key, fallback); }

  WB.LearningStore = {
    KEYS: KEYS,
    KINDS: KINDS,
    DEFAULT_PREFS: DEFAULT_PREFS,
    localDateStr: localDateStr,
    shiftDate: shiftDate,
    readPrefs: readPrefs,
    savePrefs: savePrefs,
    readEvents: readEvents,
    append: append,
    readBlocks: readBlocks,
    writeBlocks: writeBlocks,
    putBlock: putBlock,
    getBlock: getBlock,
    getActiveBlock: getActiveBlock,
    readSession: readSession,
    saveSession: saveSession,
    touchProjection: touchProjection,
    updateLegacyReview: updateLegacyReview,
    markLegacyTaskDone: markLegacyTaskDone,
    markLegacyTaskStarted: markLegacyTaskStarted,
    readLegacy: readLegacy,
    exportAll: function () {
      return {
        schema: 'workbench/learning-export/v1',
        exportedAt: isoNow(),
        prefs: readPrefs(),
        session: readSession(),
        blocks: readBlocks(),
        events: readEvents(),
        projection: parseKey(KEYS.projection, null)
      };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);