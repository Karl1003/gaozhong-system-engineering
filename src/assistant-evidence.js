(function (root) {
  'use strict';
  var WB = root.WB = root.WB || {};
  var LEARNABLE = { active: true };

  function statusOf(ref, admission) {
    var map = admission || (WB.assistantEvidence && WB.assistantEvidence.admission) || {};
    var globalMap = root.WB_ASSIST_ADMISSION || {};
    var key = String(ref || '');
    if (map[key]) return map[key];
    var id = key.split('/').pop();
    if (id.indexOf('question:') === 0) id = id.slice('question:'.length);
    if (map[id]) return map[id];
    if (globalMap[key]) return globalMap[key];
    if (globalMap[id]) return globalMap[id];
    if (WB.LEARNING_INDEX && WB.LEARNING_INDEX.byStatus) {
      var groups = WB.LEARNING_INDEX.byStatus;
      var statuses = Object.keys(groups);
      for (var i = 0; i < statuses.length; i += 1) {
        var list = groups[statuses[i]];
        if (Array.isArray(list) && list.indexOf(id) >= 0) return statuses[i];
      }
    }
    return 'unknown';
  }
  function isLearnable(status) {
    return LEARNABLE[status] === true;
  }
  function filterHits(hits, admission) {
    var list = Array.isArray(hits) ? hits : [];
    var allowed = [];
    var blocked = [];
    list.forEach(function (h) {
      var st = h && h.status ? h.status : statusOf(h && (h.ref || h.id), admission);
      if (h && h.kind === 'question' && !isLearnable(st)) {
        blocked.push(Object.assign({}, h, { status: st, reason: 'not-active' }));
      } else {
        allowed.push(h);
      }
    });
    return { allowed: allowed, blocked: blocked };
  }
  function answerWithSource(claim, sources, admission) {
    var refs = Array.isArray(sources) ? sources.filter(function (s) { return !!s; }) : [];
    if (!refs.length) {
      return { status: 'REFUSE_NO_SOURCE', text: '没找到可核来源，不编答案。', sourceRefs: [] };
    }
    var filtered = filterHits(refs.map(function (r) { return { ref: r, kind: 'question' }; }), admission);
    if (filtered.blocked.length === refs.length) {
      return { status: 'REFUSE_NOT_ACTIVE', text: '相关内容处于待修或隔离状态，不作为可学内容展示。', sourceRefs: [] };
    }
    return { status: 'OK', text: String(claim || ''), sourceRefs: refs };
  }
  WB.assistantEvidence = {
    LEARNABLE: LEARNABLE,
    admission: root.WB_ASSIST_ADMISSION || {},
    statusOf: statusOf,
    isLearnable: isLearnable,
    filterHits: filterHits,
    answerWithSource: answerWithSource
  };
})(typeof window !== 'undefined' ? window : globalThis);
