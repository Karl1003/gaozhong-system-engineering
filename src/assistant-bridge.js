(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  function install(opts) {
    var o = opts || {};
    var A = WB.assistantActions;
    var C = WB.assistantContext;
    if (!A || !C) return { ok: false, reason: 'core-not-loaded' };
    if (WB.assistantCore && typeof WB.assistantCore.boot === 'function') WB.assistantCore.boot();
    var nb = WB.nextBest || null;
    var undoOffer = typeof o.undoOffer === 'function' ? o.undoOffer : (typeof WB.WBUndo === 'object' && WB.WBUndo ? WB.WBUndo.offer : null);
    if (typeof undoOffer === 'function') A.setUndoBridge(undoOffer);
    if (nb) {
      if (typeof nb.run === 'function' && !A.get('act.start')) A.register({ id: 'act.start', verb: 'start', scope: 'workbench-internal', risk: 'low', requiresConfirm: true });
      if (typeof nb.cycle === 'function' && !A.get('act.alternate')) A.register({ id: 'act.alternate', verb: 'alternate', scope: 'workbench-internal', risk: 'none', requiresConfirm: false });
      if (typeof nb.dismiss === 'function' && !A.get('act.dismiss')) A.register({ id: 'act.dismiss', verb: 'dismiss', scope: 'workbench-internal', risk: 'low', requiresConfirm: true });
    }
    var boundMemory = false;
    var assist = root.WBAssist;
    if (assist) {
      assist.memories = function () { return C.readMemories(); };
      assist.removeMemory = function (id) { return C.removeMemory(id); };
      if (typeof C.addMemory === 'function') assist.addMemory = C.addMemory;
      if (typeof C.updateMemory === 'function') assist.updateMemory = C.updateMemory;
      if (typeof C.clearMemories === 'function') assist.clearMemories = C.clearMemories;
      boundMemory = true;
    }
    return {
      ok: true,
      nextBest: !!nb,
      alternate: !!(nb && typeof nb.cycle === 'function'),
      dismiss: !!(nb && typeof nb.dismiss === 'function'),
      undoBridge: typeof undoOffer === 'function',
      memoryBound: boundMemory,
      auditKey: A.AUDIT_KEY
    };
  }
  WB.assistantBridge = { version: '0.1.0', install: install };
})(typeof window !== 'undefined' ? window : globalThis);
