/* lab-persistence.js — v1 存储契约兼容门面（物理欧姆定律切片专用）
 * 角色：保持旧 API（encode/decode/createStore/memoryStorage）不变；编解码交给内核持久化（同一套键方案）。
 * 迁移：旧 v1 会话（器材/导线在顶层）由本文件注册的迁移函数读入并转成 v2；旧格式知识留在切片，不进内核。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LabPersistence = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var KP = typeof module === 'object' && module.exports ? require('../lab-kernel/lab-kernel-persistence.js') : (typeof window !== 'undefined' ? window.LabKernelPersistence : null);
  var SCHEMA = KP.SCHEMA;
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function fail(message) { throw new TypeError(message); }
  /* 旧 v1 会话 → v2：把顶层的 gear/wires 原样放进 state，其余字段按 v1 语义补齐 */
  function migrateV1(s) {
    if (!s || s.schema !== 'lab/session/v1' || !s.id || !s.definitionId || !s.engineVersion) fail('会话缺字段');
    if (!Array.isArray(s.gear) || !Array.isArray(s.wires) || !Array.isArray(s.events)) fail('会话缺字段');
    var uids = {};
    s.gear.forEach(function (g) {
      if (!g || !g.uid || uids[g.uid] || typeof g.mod === 'object' || typeof g.model !== 'object') fail('会话器材不可安全恢复');
      uids[g.uid] = true;
    });
    return {
      schema: 'lab/session/v2', id: s.id, definitionId: s.definitionId, title: '', subject: 'WL', unitRef: s.unitRef,
      contentStatus: s.contentStatus || 'demo-not-curriculum', engineVersion: s.engineVersion, phase: s.phase, stepIndex: s.stepIndex,
      state: { gear: clone(s.gear), wires: clone(s.wires) }, pendingRun: null, closure: null,
      predictions: clone(s.predictions || []), observations: clone(s.observations || []), explanations: clone(s.explanations || []),
      events: clone(s.events), startedAt: s.startedAt, updatedAt: s.updatedAt, completedAt: s.completedAt == null ? null : s.completedAt,
      evidence: clone(s.evidence)
    };
  }
  var MIGRATIONS = { 'lab/session/v1': migrateV1 };
  function encode(session, storageKey) {
    var s = session && session.schema === 'lab/session/v1' ? migrateV1(session) : session;
    return KP.encode(s, storageKey || 'wb-lab-slice-v1');
  }
  function decode(raw) { return KP.decode(raw, MIGRATIONS); }
  function memoryStorage() { return KP.memoryStorage(); }
  /* 与 v1 一致：任意键名都可用（内存/测试场景）；真正落 localStorage 时请使用 wb-lab-slice-<切片>-v1 */
  function createStore(storage, key) {
    var s = storage || memoryStorage(), k = key || 'wb-lab-slice-v1';
    return {
      save: function (session) { var raw = KP.KEY_PATTERN.test(k) ? encode(session, k) : encode(session); s.setItem(k, raw); return raw; },
      load: function () { var raw = s.getItem(k); return raw == null ? null : decode(raw); },
      clear: function () { s.removeItem(k); }
    };
  }
  return { SCHEMA: SCHEMA, SCHEMA_V1: 'lab/saved-session/v1', MIGRATIONS: MIGRATIONS, migrateV1: migrateV1,
    encode: encode, decode: decode, createStore: createStore, memoryStorage: memoryStorage };
});
