(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var MEM_KEY = 'sz-prefs-assist-memory-v1';
  var MAX_MEM = 80;

  function store() { return root.localStorage || null; }
  function readMemories() {
    var s = store();
    if (!s) return [];
    try {
      var arr = JSON.parse(s.getItem(MEM_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function writeMemories(arr) {
    var s = store();
    if (!s) return;
    s.setItem(MEM_KEY, JSON.stringify(arr || []));
    try {
      if (root.dispatchEvent) root.dispatchEvent(new root.CustomEvent('wb:assist-memory'));
    } catch (e) {}
  }
  function memoryId() {
    return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function audit(actionId, before, after, inverseOp, sourceRefs) {
    var A = WB.assistantActions;
    if (!A) return { ok: true, undo: { token: '', undoable: false } };
    if (WB.assistantCore && typeof WB.assistantCore.boot === 'function') WB.assistantCore.boot();
    var p = A.preview('act.memory', { title: '助手记忆', beforeAfter: { before: before, after: after } }, sourceRefs || ['memory:' + MEM_KEY]);
    A.confirm(p.id, true);
    return A.execute(p.id, function () { return { inverseOp: inverseOp }; });
  }
  function addMemory(text, subject) {
    var s = String(text || '').trim();
    if (!s) return null;
    var before = readMemories();
    var item = { id: memoryId(), text: s, subject: subject || 'ALL', at: Date.now() };
    var after = [item].concat(before).slice(0, MAX_MEM);
    writeMemories(after);
    audit('memory', before, after, function () { writeMemories(before); });
    return item;
  }
  function updateMemory(id, text, subject) {
    var before = readMemories();
    var after = before.map(function (it) {
      if (it.id !== id) return it;
      return {
        id: it.id,
        text: String(text || '').trim() || it.text,
        subject: subject || it.subject || 'ALL',
        at: Date.now()
      };
    });
    writeMemories(after);
    audit('memory', before, after, function () { writeMemories(before); });
    return after.filter(function (it) { return it.id === id; })[0] || null;
  }
  function removeMemory(id) {
    var before = readMemories();
    var after = before.filter(function (it) { return it.id !== id; });
    writeMemories(after);
    audit('memory', before, after, function () { writeMemories(before); });
    return after.length !== before.length;
  }
  function clearMemories() {
    var before = readMemories();
    writeMemories([]);
    audit('memory', before, [], function () { writeMemories(before); });
    var eventsKey = WB.LearningStore && WB.LearningStore.KEYS && WB.LearningStore.KEYS.events;
    return {
      cleared: before.length,
      learningEventsIntact: !eventsKey || !!(store() && store().getItem(eventsKey))
    };
  }
  function snapshot() {
    var r = WB.router && typeof WB.router.resolve === 'function'
      ? WB.router.resolve(root.location ? root.location.hash : '') : { view: 'today' };
    var LS = WB.LearningStore || {};
    var events = typeof LS.readEvents === 'function' ? LS.readEvents() : [];
    var recentErrors = events.filter(function (e) {
      if (!e || e.kind !== 'quiz_attempt') return false;
      if (e.value && e.value.self === true) return false;
      return e.value && e.value.correct === false;
    }).slice(-10).reverse();
    var refs = ['route:' + (r.view || 'today')];
    if (r.subject) refs.push('subject:' + r.subject);
    if (r.sec) refs.push('section:' + r.sec);
    return {
      hash: root.location ? root.location.hash : '',
      view: r.view || 'today',
      subject: r.subject || '',
      section: r.sec || '',
      block: typeof LS.getActiveBlock === 'function' ? LS.getActiveBlock() : null,
      session: typeof LS.readSession === 'function' ? LS.readSession() : null,
      todayPlan: (root.WB && WB.tasks && WB.tasks.list) ? WB.tasks.list() : [],
      recentErrors: recentErrors,
      prefs: typeof LS.readPrefs === 'function' ? LS.readPrefs() : {},
      memoryRefs: readMemories().map(function (m) { return m.id; }),
      sourceRefs: refs
    };
  }
  WB.assistantContext = {
    MEM_KEY: MEM_KEY,
    MAX_MEM: MAX_MEM,
    isFactSource: false,
    snapshot: snapshot,
    readMemories: readMemories,
    addMemory: addMemory,
    updateMemory: updateMemory,
    removeMemory: removeMemory,
    clearMemories: clearMemories
  };
})(typeof window !== 'undefined' ? window : globalThis);
