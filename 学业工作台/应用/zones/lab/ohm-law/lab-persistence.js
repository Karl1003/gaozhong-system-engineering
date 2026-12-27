(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LabPersistence = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var SCHEMA = 'lab/saved-session/v1';
  function fail(message) { throw new TypeError(message); }
  function encode(session, storageKey) {
    if (!session || session.schema !== 'lab/session/v1' || !session.id || !Array.isArray(session.events)) fail('会话结构不完整');
    return JSON.stringify({ schema: SCHEMA, storageKey: storageKey || 'wb-lab-slice-v1', savedAt: new Date().toISOString(), session: session });
  }
  function decode(raw) {
    var v = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!v || v.schema !== SCHEMA || !v.session || v.session.schema !== 'lab/session/v1') fail('不是受支持的实验会话');
    var s = v.session;
    if (!s.id || !s.definitionId || !s.engineVersion || !Array.isArray(s.gear) || !Array.isArray(s.wires) || !Array.isArray(s.events)) fail('会话缺字段');
    var uids = {};
    s.gear.forEach(function (g) {
      if (!g.uid || uids[g.uid] || typeof g.mod === 'object' || typeof g.model !== 'object') fail('会话器材不可安全恢复');
      uids[g.uid] = true;
    });
    return JSON.parse(JSON.stringify(s));
  }
  function memoryStorage() {
    var data = {};
    return { getItem: function (k) { return data[k] == null ? null : data[k]; },
      setItem: function (k, v) { data[k] = String(v); }, removeItem: function (k) { delete data[k]; } };
  }
  function createStore(storage, key) {
    var s = storage || memoryStorage(), k = key || 'wb-lab-slice-v1';
    return {
      save: function (session) { var raw = encode(session, k); s.setItem(k, raw); return raw; },
      load: function () { var raw = s.getItem(k); return raw == null ? null : decode(raw); },
      clear: function () { s.removeItem(k); }
    };
  }
  return { SCHEMA: SCHEMA, encode: encode, decode: decode, createStore: createStore, memoryStorage: memoryStorage };
});
