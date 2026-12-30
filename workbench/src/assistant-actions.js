(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var AUDIT_KEY = 'sz-assist-audit-v1';
  var MAX_AUDIT = 2000;
  var SCOPE = 'workbench-internal';
  var VERBS = ['open', 'start', 'filter', 'note', 'plan', 'memory', 'take', 'export', 'undo', 'alternate', 'dismiss'];
  var registry = Object.create(null);
  var pending = Object.create(null);
  var undos = Object.create(null);
  var undoBridge = null;
  var seq = 0;

  function uid(prefix) {
    seq += 1;
    return prefix + '_' + Date.now().toString(36) + '_' + seq.toString(36);
  }
  function store() {
    return root.localStorage || null;
  }
  function readAudit() {
    var s = store();
    if (!s) return [];
    try {
      var arr = JSON.parse(s.getItem(AUDIT_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function writeAudit(list) {
    var s = store();
    if (!s) return;
    var trimmed = list.length > MAX_AUDIT ? list.slice(list.length - MAX_AUDIT) : list;
    s.setItem(AUDIT_KEY, JSON.stringify(trimmed));
  }
  function appendAudit(rec) {
    var list = readAudit();
    list.push(rec);
    writeAudit(list);
    return rec;
  }
  function register(action) {
    var a = action || {};
    if (!a.id || VERBS.indexOf(a.verb) < 0) throw new Error('非法动作定义：' + (a.id || ''));
    if (a.scope !== SCOPE) throw new Error('动作越界：' + a.id);
    registry[a.id] = {
      id: a.id,
      verb: a.verb,
      targetRef: a.targetRef || '',
      scope: SCOPE,
      risk: a.risk || 'low',
      requiresConfirm: a.requiresConfirm !== false
    };
    return registry[a.id];
  }
  function get(id) { return registry[id] || null; }
  function list() { return Object.keys(registry).map(function (k) { return registry[k]; }); }
  function preview(actionId, fields, sourceRefs, intentId) {
    var a = registry[actionId];
    if (!a) throw new Error('未注册动作：' + actionId);
    var p = {
      id: uid('prv'),
      actionId: actionId,
      intentId: intentId || '',
      title: (fields && fields.title) || actionId,
      fields: fields || {},
      beforeAfter: (fields && fields.beforeAfter) || {},
      sourceRefs: Array.isArray(sourceRefs) ? sourceRefs.slice() : [],
      confirm: null
    };
    pending[p.id] = p;
    return p;
  }
  function confirm(previewId, accepted) {
    var p = pending[previewId];
    if (!p) throw new Error('预览不存在或已过期：' + previewId);
    p.confirm = {
      id: uid('cfm'),
      accepted: accepted !== false,
      at: new Date().toISOString(),
      by: 'user'
    };
    return p.confirm;
  }
  function execute(previewId, executor) {
    var p = pending[previewId];
    if (!p) throw new Error('预览不存在或已过期：' + previewId);
    var a = registry[p.actionId];
    if (!a) throw new Error('未注册动作：' + p.actionId);
    if (a.requiresConfirm && !(p.confirm && p.confirm.accepted === true && p.confirm.by === 'user')) {
      appendAudit({ id: uid('aud'), ts: new Date().toISOString(), intentId: p.intentId, actionId: p.actionId, previewId: p.id, confirmAt: null, result: 'refused', undoAt: null, sourceRefs: p.sourceRefs });
      throw new Error('无静默写：动作未经用户确认');
    }
    var result;
    try { result = typeof executor === 'function' ? executor(p) : null; }
    catch (e) {
      appendAudit({ id: uid('aud'), ts: new Date().toISOString(), intentId: p.intentId, actionId: p.actionId, previewId: p.id, confirmAt: p.confirm ? p.confirm.at : null, result: 'error', undoAt: null, sourceRefs: p.sourceRefs });
      throw e;
    }
    var inverseOp = result && result.inverseOp ? result.inverseOp : null;
    var token = inverseOp ? uid('undo') : '';
    if (token) {
      undos[token] = {
        inverseOp: inverseOp,
        expiresAt: Date.now() + 7200000,
        previewId: p.id
      };
    }
    var audit = appendAudit({
      id: uid('aud'),
      ts: new Date().toISOString(),
      intentId: p.intentId,
      actionId: p.actionId,
      previewId: p.id,
      confirmAt: p.confirm ? p.confirm.at : null,
      result: 'ok',
      undoAt: null,
      sourceRefs: p.sourceRefs
    });
    delete pending[previewId];
    return {
      ok: true,
      auditId: audit.id,
      undo: { token: token, inverseOp: inverseOp || '', expiresAt: token ? undos[token].expiresAt : 0, undoable: !!token }
    };
  }
  function undo(token) {
    var rec = undos[token];
    if (!rec) return { ok: false, reason: 'not-found' };
    if (Date.now() > rec.expiresAt) { delete undos[token]; return { ok: false, reason: 'expired' }; }
    var inverse = rec.inverseOp;
    if (typeof inverse === 'function') inverse();
    else if (inverse && typeof inverse.run === 'function') inverse.run();
    delete undos[token];
    if (typeof undoBridge === 'function') undoBridge('已撤回助手动作');
    var list = readAudit();
    for (var i = list.length - 1; i >= 0; i -= 1) {
      if (list[i].previewId === rec.previewId) {
        list[i].result = 'undone';
        list[i].undoAt = new Date().toISOString();
        break;
      }
    }
    writeAudit(list);
    return { ok: true, previewId: rec.previewId };
  }
  function refuse(intentId, reason, sourceRefs) {
    return appendAudit({
      id: uid('aud'),
      ts: new Date().toISOString(),
      intentId: intentId || '',
      actionId: 'REFUSE',
      previewId: '',
      confirmAt: null,
      result: 'refused',
      undoAt: null,
      sourceRefs: Array.isArray(sourceRefs) ? sourceRefs.slice() : [],
      reason: reason || ''
    });
  }
  function diagnose() {
    var list = readAudit();
    var refused = 0, undone = 0, last = null;
    list.forEach(function (a) {
      if (a.result === 'refused') refused += 1;
      if (a.result === 'undone') undone += 1;
      last = a;
    });
    return {
      auditKey: AUDIT_KEY,
      scope: SCOPE,
      auditCount: list.length,
      refusedCount: refused,
      undoneCount: undone,
      lastAuditAt: last ? last.ts : '',
      undoBridgeRegistered: typeof undoBridge === 'function',
      activeUndoTokens: Object.keys(undos).length,
      pendingPreviews: Object.keys(pending).length
    };
  }
  function exportAudit() {
    return JSON.stringify({ schema: 'workbench/assistant-audit/v1', exportedAt: new Date().toISOString(), records: readAudit() }, null, 2);
  }
  function clearAudit(explicit) {
    if (explicit !== true) return { ok: false, reason: 'must-confirm-explicit' };
    var n = readAudit().length;
    writeAudit([]);
    return { ok: true, cleared: n };
  }
  WB.assistantActions = {
    AUDIT_KEY: AUDIT_KEY,
    SCOPE: SCOPE,
    VERBS: VERBS,
    register: register,
    get: get,
    list: list,
    preview: preview,
    confirm: confirm,
    execute: execute,
    undo: undo,
    refuse: refuse,
    readAudit: readAudit,
    setUndoBridge: function (fn) { undoBridge = typeof fn === 'function' ? fn : null; },
    diagnose: diagnose,
    exportAudit: exportAudit,
    clearAudit: clearAudit
  };
})(typeof window !== 'undefined' ? window : globalThis);
