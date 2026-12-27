(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LabHostBridge = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function createAdapter(options) {
    var o = options || {}, parent = o.parentWindow, origin = o.targetOrigin || '*';
    var sent = [];
    return {
      post: function (event) {
        if (!event || ['lab_seen', 'lab_done'].indexOf(event.kind) < 0) throw new TypeError('只允许 lab_seen/lab_done');
        if (event.kind === 'lab_done') {
          var v = event.value || {};
          if (v.masteryEligible !== false || v.simulation !== true || v.evidenceGrade !== 'B') throw new TypeError('仿真证据不得计入掌握');
        }
        var message = { type: 'wb-lab-evidence', event: event };
        sent.push(message);
        if (parent && typeof parent.postMessage === 'function') parent.postMessage(message, origin);
        return message;
      },
      sent: sent
    };
  }
  function acceptMessage(data, options) {
    var o = options || {}, store = o.store;
    if (!data || data.type !== 'wb-lab-evidence' || o.fromKnownFrame !== true) return { ok: false, reason: 'untrusted-message' };
    var e = data.event || {};
    if (['lab_seen', 'lab_done'].indexOf(e.kind) < 0 || typeof e.id !== 'string' || !/^[a-zA-Z0-9._:-]{1,160}$/.test(e.id)) return { ok: false, reason: 'invalid-event' };
    if (e.kind === 'lab_done' && (!e.value || e.value.simulation !== true || e.value.masteryEligible !== false || e.value.evidenceGrade !== 'B')) return { ok: false, reason: 'invalid-evidence' };
    if (!store || typeof store.append !== 'function') return { ok: false, reason: 'no-store' };
    if (typeof store.readEvents === 'function' && store.readEvents().some(function (x) { return x.id === e.id; })) return { ok: true, duplicate: true };
    store.append(e); return { ok: true, duplicate: false };
  }
  return { createAdapter: createAdapter, acceptMessage: acceptMessage };
});
