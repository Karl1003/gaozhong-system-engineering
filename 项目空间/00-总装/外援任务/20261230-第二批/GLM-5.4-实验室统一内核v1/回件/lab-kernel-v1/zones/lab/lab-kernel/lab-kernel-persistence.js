/* lab-kernel-persistence.js — 内核持久化（唯一存储键方案）
 * 责任：把 Session 编解码到任意 Storage 适配器；只认一套键名 wb-lab-slice-<切片>-v1；旧格式通过显式注册的迁移函数读入。
 * 不管：LearningStore（宿主的学习记录语义，内核不读不写）、DOM、任何旧会话的具体字段（迁移由拥有旧格式的切片提供）。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LabKernelPersistence = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var SAVED = 'lab/saved-session/v2', SESSION = 'lab/session/v2';
  var KEY_PATTERN = /^wb-lab-slice-(?:[a-z0-9-]+-)?v1$/;   /* 末尾允许空切片名：兼容 v1 时代的默认键 wb-lab-slice-v1 */
  function fail(message) { throw new TypeError(message); }
  function isPlainObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }

  /* 单一键方案：定义可显式指定 persistence.key，否则由 id 派生；两者都必须落在 wb-lab-slice-…-v1 命名空间内 */
  function storageKey(def) {
    var key = def && def.persistence && def.persistence.key;
    if (!key && def && typeof def.id === 'string') key = 'wb-lab-slice-' + def.id.replace(/^(demo|wl|hx|sw)-/, '') + '-v1';
    if (typeof key !== 'string' || !KEY_PATTERN.test(key)) fail('存储键必须形如 wb-lab-slice-<切片>-v1：' + key);
    return key;
  }
  function validSession(s) {
    return !!s && s.schema === SESSION && typeof s.id === 'string' && !!s.id && isPlainObject(s.state) && Array.isArray(s.events) &&
      !!s.evidence && s.evidence.masteryEligible === false && s.evidence.grade === 'B';
  }
  function encode(session, storageKeyValue) {
    if (!validSession(session)) fail('会话结构不完整或证据边界被破坏');
    var key = storageKeyValue || storageKey({ id: session.definitionId });
    if (!KEY_PATTERN.test(key)) fail('存储键必须形如 wb-lab-slice-<切片>-v1：' + key);
    return JSON.stringify({ schema: SAVED, storageKey: key, savedAt: new Date().toISOString(), session: session });
  }
  /* migrations：{ '<旧信封或会话 schema>': function(oldSession) → v2 Session }，由拥有旧格式的切片注册 */
  function decode(raw, migrations) {
    var v = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!v || typeof v !== 'object') fail('不是受支持的实验会话');
    var m = migrations || {}, s = null;
    if (v.schema === SAVED && v.session) s = v.session;
    else if (v.schema === SESSION) s = v;
    var migrate = m[v.schema] || (v.session && m[v.session.schema]);
    if (!s && migrate) s = migrate(v.session || v);
    if (!s) fail('不是受支持的实验会话：' + (v.schema || '无 schema'));
    if (s.schema !== SESSION && m[s.schema]) s = m[s.schema](s);
    if (!validSession(s)) fail('迁移结果不是合法的 v2 会话');
    return JSON.parse(JSON.stringify(s));
  }
  function memoryStorage() {
    var data = {};
    return { getItem: function (k) { return data[k] == null ? null : data[k]; },
      setItem: function (k, v) { data[k] = String(v); }, removeItem: function (k) { delete data[k]; } };
  }
  function createStore(storage, key, migrations) {
    var s = storage || memoryStorage(), k = key;
    if (typeof k !== 'string' || !KEY_PATTERN.test(k)) fail('存储键必须形如 wb-lab-slice-<切片>-v1：' + k);
    return {
      key: function () { return k; },
      save: function (session) { var raw = encode(session, k); s.setItem(k, raw); return raw; },
      load: function () { var raw = s.getItem(k); return raw == null ? null : decode(raw, migrations); },
      clear: function () { s.removeItem(k); }
    };
  }
  return { SCHEMA: SAVED, SESSION_SCHEMA: SESSION, KEY_PATTERN: KEY_PATTERN, storageKey: storageKey,
    encode: encode, decode: decode, createStore: createStore, memoryStorage: memoryStorage };
});
