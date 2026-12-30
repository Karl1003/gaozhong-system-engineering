(function (WB) {
  'use strict';

  var SCHEMA = 'workbench/content-factory/v1';
  var VERSION = '1.0.0';
  var STATES = ['raw', 'drafted', 'needs-repair', 'active', 'quarantined', 'retired'];
  var TRANSITIONS = {
    raw: ['drafted', 'quarantined', 'retired'],
    drafted: ['needs-repair', 'active', 'quarantined', 'retired'],
    'needs-repair': ['drafted', 'active', 'quarantined', 'retired'],
    active: ['needs-repair', 'quarantined', 'retired'],
    quarantined: ['drafted', 'retired'],
    retired: []
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function isRealSource(item) {
    var x = item || {};
    var c = x.card || x.admissionCard || x;
    var src = String(c.sourceRef || x.sourceRef || x.source || '').trim();
    var origin = String(x.sourceKind || x.origin || c.sourceKind || c.origin || '').toLowerCase();
    if (origin === 'self' || origin === 'self-generated' || origin === 'self-produced' || origin === 'generated' || origin === 'ai') return false;
    return src.length > 0;
  }

  function canTransition(from, to, item) {
    if (!(TRANSITIONS[from] && TRANSITIONS[from].indexOf(to) >= 0)) return false;
    if (from === 'quarantined' && to === 'drafted') return isRealSource(item);
    return true;
  }

  function validateCard(item) {
    var x = item || {};
    var c = x.card || x.admissionCard || x;
    var defects = [];
    if (!x.id) defects.push('missing-id');
    if (c.readable !== true) defects.push('missing-readable');
    if (c.hasAnswer !== true) defects.push('missing-answer');
    if (c.hasSolution !== true) defects.push('missing-solution');
    if (c.attached !== true && !c.sourceRef) defects.push('missing-attachment');
    if (!c.sourceRef) defects.push('missing-source-ref');
    if (!c.ruleId || !c.version) defects.push('missing-rule-version');
    return { ok: defects.length === 0, defects: defects };
  }

  function admit(item) {
    var v = validateCard(item);
    var out = {};
    Object.keys(item || {}).forEach(function (k) { out[k] = item[k]; });
    out.state = v.ok ? 'active' : 'needs-repair';
    out.admissionDefects = v.defects;
    return out;
  }

  function summarize(model) {
    var m = model || getModel() || {};
    var items = Array.isArray(m.items) ? m.items : [];
    var legacy = m.legacy || {};
    var active = items.filter(function (x) { return x && x.state === 'active'; }).length;
    var needs = items.filter(function (x) { return x && x.state === 'needs-repair'; }).length;
    var stateCounts = { raw: 0, drafted: 0, 'needs-repair': Number(legacy.needsRepair || 0) + needs, active: active, quarantined: Number(legacy.quarantined || 0), retired: 0 };
    var audit = m.audit || {};
    return {
      schema: SCHEMA,
      version: VERSION,
      batchId: m.batchId || '',
      activeStock: active,
      repairQueue: Number(legacy.needsRepair || 0),
      weeklyActiveDelta: Number((m.week && m.week.activeDelta) || 0),
      stateCounts: stateCounts,
      legacy: { total: Number(legacy.total || 0), active: Number(legacy.active || 0), needsRepair: Number(legacy.needsRepair || 0), quarantined: Number(legacy.quarantined || 0) },
      audit: { sampleSize: Number(audit.sampleSize || 0), passed: Number(audit.passed || 0), failed: Number(audit.failed || 0) },
      digest: m.digest || ''
    };
  }

  function getModel() {
    return typeof globalThis !== 'undefined' && globalThis.WB_CONTENT_FACTORY ? globalThis.WB_CONTENT_FACTORY : null;
  }

  function renderPanel() {
    var m = getModel();
    if (!m || m.schema !== SCHEMA) return '';
    var s = summarize(m);
    var items = Array.isArray(m.items) ? m.items : [];
    var subjects = {};
    items.forEach(function (x) { subjects[x.subjectName || x.subject] = (subjects[x.subjectName || x.subject] || 0) + 1; });
    var subjectText = Object.keys(subjects).map(function (k) { return k + ' ' + subjects[k]; }).join(' · ');
    var flow = STATES.map(function (st) {
      return '<span class="cf-state" data-cf-state="' + st + '"><b>' + esc(st) + '</b><i>' + s.stateCounts[st] + '</i></span>';
    }).join('<span class="cf-arrow" aria-hidden="true">→</span>');
    var rows = items.slice(0, 6).map(function (x, idx) {
      return '<li class="cf-item" data-cf-item="' + esc(x.id) + '"><b>题 ' + ('0' + (idx + 1)).slice(-2) + '</b><span>' + esc(x.subjectName) + ' · ' + esc(x.knowledge) + '</span><em>' + esc(x.stemBrief) + '</em><i>答案 ' + esc(x.answerBrief) + ' · 解析 ' + x.solutionChars + ' 字</i></li>';
    }).join('');
    return '<div class="card cf-panel" data-cf-panel data-cf-batch="' + esc(s.batchId) + '" data-cf-active="' + s.activeStock + '" data-cf-repair="' + s.repairQueue + '" data-cf-week="' + s.weeklyActiveDelta + '" data-cf-audit="' + s.audit.passed + '/' + s.audit.sampleSize + '">' +
      '<div class="cf-head"><div><span class="kicker">法依程式 · 内容工厂</span><h2>内容工厂 · 第一批 50 题准入 <span class="pill teal">' + esc(s.batchId) + '</span></h2>' +
      '<p>状态机 raw → drafted → needs-repair → active → quarantined → retired；准入卡＝来源可溯＋答案/解析非空＋异源校验（生成与验收分离）＋抽检记录。</p></div>' +
      '<div class="cf-metrics"><div><span>activeStock</span><b data-cf-metric="activeStock">' + s.activeStock + '</b><small>本批已准入</small></div>' +
      '<div><span>repairQueue</span><b data-cf-metric="repairQueue">' + s.repairQueue + '</b><small>存量缺答案待修</small></div>' +
      '<div><span>weeklyActiveDelta</span><b data-cf-metric="weeklyActiveDelta">+' + s.weeklyActiveDelta + '</b><small>本周 active 增量</small></div>' +
      '<div><span>抽检</span><b data-cf-metric="audit">' + s.audit.passed + '/' + s.audit.sampleSize + '</b><small>每 5 题抽 1 题</small></div></div></div>' +
      '<div class="cf-flow" aria-label="内容工厂六态">' + flow + '</div>' +
      '<div class="cf-meta"><span>批次：' + esc(m.title || s.batchId) + '（' + esc(subjectText) + '）</span><span>存量挂节题 ' + s.legacy.total + '：active ' + s.legacy.active + ' / needs-repair ' + s.legacy.needsRepair + ' / quarantined ' + s.legacy.quarantined + '</span><span>digest ' + esc(s.digest) + '</span></div>' +
      '<ul class="cf-list">' + rows + '</ul>' +
      '<p class="cf-foot">抽检 10 题全过（按每 5 题抽 1 题可复核）；原 800 道教材 needs-repair 缺答案缺解析，未伪造答案、不批量激活。</p>' +
    '</div>';
  }

  var api = {
    SCHEMA: SCHEMA,
    VERSION: VERSION,
    STATES: STATES,
    TRANSITIONS: TRANSITIONS,
    isRealSource: isRealSource,
    canTransition: canTransition,
    validateCard: validateCard,
    admit: admit,
    summarize: summarize,
    getModel: getModel,
    renderPanel: renderPanel
  };
  WB.ContentFactory = api;
})(window.WB = window.WB || {});