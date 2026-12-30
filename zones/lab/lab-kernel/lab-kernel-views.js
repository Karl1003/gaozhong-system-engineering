/* lab-kernel-views.js — 多视图桥（会话 → 各视图的纯投影）
 * 原则：视图不保存第二份实验真值；表格、曲线、反馈、闭环、宿主工具目标都由同一 Session 投影得到。
 * 工具桥：构造宿主消息时 view 为必填，缺失即抛错，杜绝"桥丢 view"。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LabKernelViews = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var TOOL_VIEWS = ['math', 'physics', 'chemistry', 'biology'];
  function fail(message) { throw new TypeError(message); }
  function reading(def, id) { return def.readings.filter(function (r) { return r.metricId === id; })[0] || null; }
  function metricOf(observation, id) { return observation.metrics.filter(function (m) { return m.id === id; })[0] || null; }
  function fmt(v, digits) { return typeof v === 'number' && isFinite(v) ? v.toFixed(digits == null ? 4 : digits) : '—'; }

  function summary(slice, session) {
    var def = slice.definition, step = Math.min(session.stepIndex, 4);
    return { definitionId: def.id, title: def.title, subject: def.subject, unitRef: def.unitRef,
      phase: session.phase, stepIndex: session.stepIndex, stepTitle: def.steps[step].title, stepInstruction: def.steps[step].instruction,
      completed: !!session.completedAt, engineVersion: session.engineVersion,
      counts: { predictions: session.predictions.length, observations: session.observations.length, explanations: session.explanations.length },
      pendingRun: session.pendingRun ? { status: session.pendingRun.result.status, observationEligible: session.pendingRun.result.observationEligible } : null,
      evidence: { grade: 'B', kind: 'simulation', masteryEligible: false, text: (session.completedAt ? '已完成' : '进行中') + ' · B 类模拟证据 · 不计掌握' } };
  }
  /* 数据表：读数列 + 切片声明的状态列（状态列由 view.stateColumns 的取值函数从快照算出） */
  function table(slice, session) {
    var def = slice.definition, cols = (slice.view && slice.view.stateColumns) || [];
    return {
      columns: [{ key: 'index', label: '组', unit: '' }]
        .concat(cols.map(function (c) { return { key: 'state:' + c.key, label: c.label, unit: c.unit || '', digits: c.digits }; }))
        .concat(def.readings.map(function (r) { return { key: r.metricId, label: r.label, unit: r.unit, digits: r.digits }; })),
      rows: session.observations.map(function (o, i) {
        var cells = { index: i + 1 };
        cols.forEach(function (c) { var v = c.value(o.snapshot.state); cells['state:' + c.key] = typeof v === 'number' ? v : String(v); });
        def.readings.forEach(function (r) { var m = metricOf(o, r.metricId); cells[r.metricId] = m ? m.value : null; });
        return { id: o.id, at: o.at, cells: cells };
      })
    };
  }
  function renderTable(slice, session) {
    var t = table(slice, session);
    return { header: t.columns.map(function (c) { return c.label + (c.unit ? ' / ' + c.unit : ''); }),
      rows: t.rows.map(function (r) {
        return t.columns.map(function (c) {
          if (r.cells[c.key] === null || r.cells[c.key] === undefined) return '—';
          if (typeof r.cells[c.key] === 'number') return c.digits == null ? String(r.cells[c.key]) : fmt(r.cells[c.key], c.digits);
          return String(r.cells[c.key]);
        });
      }) };
  }
  /* 曲线：x/y 各取一个读数或一个状态列 */
  function graph(slice, session) {
    var g = slice.view && slice.view.graph;
    if (!g) return null;
    function axis(spec) {
      if (!spec) fail('曲线视图缺轴');
      if (spec.metricId) return { label: spec.label || reading(slice.definition, spec.metricId).label, unit: spec.unit || reading(slice.definition, spec.metricId).unit,
        get: function (o) { var m = metricOf(o, spec.metricId); return m ? m.value : null; } };
      var col = ((slice.view && slice.view.stateColumns) || []).filter(function (c) { return c.key === spec.stateKey; })[0];
      if (!col) fail('曲线视图引用了未声明的状态列：' + spec.stateKey);
      return { label: spec.label || col.label, unit: spec.unit || col.unit || '', get: function (o) { var v = col.value(o.snapshot.state); return typeof v === 'number' ? v : null; } };
    }
    var x = axis(g.x), y = axis(g.y);
    return { x: { label: x.label, unit: x.unit }, y: { label: y.label, unit: y.unit },
      points: session.observations.map(function (o) { return { observationId: o.id, x: x.get(o), y: y.get(o) }; }).filter(function (p) { return p.x !== null && p.y !== null; }) };
  }
  function feedback(slice, session) {
    return session.predictions.map(function (p) {
      var r = reading(slice.definition, p.metricId);
      return { id: p.id, metricId: p.metricId, label: r ? r.label : p.metricId, unit: r ? r.unit : '', predicted: p.value, observed: p.observed,
        hit: p.hit, status: p.observationId == null ? 'pending' : (p.hit ? 'hit' : 'miss'),
        text: p.observationId == null ? '待观测：' + p.value + ' ' + (r ? r.unit : '') : (p.hit ? '预测命中' : '预测未命中') + '：预测 ' + p.value + '，实测 ' + fmt(p.observed, r ? r.digits : 4) + ' ' + (r ? r.unit : '') };
    });
  }
  function closure(session) {
    var c = session.closure;
    if (!c) return { completed: !!session.completedAt, evidenceComplete: false, verdict: null, text: '尚未闭环' };
    return { completed: !!session.completedAt, evidenceComplete: c.evidenceComplete, verdict: c.verdict, counts: c.counts,
      text: c.verdict ? c.verdict.summary : '证据齐备（无领域判定）' };
  }
  /* 宿主工具目标：view 必填且在合法集合内；不提供则抛错而不是静默丢字段 */
  function toolBridge(slice, session) {
    var t = slice.view && slice.view.tool;
    if (!t || typeof t.id !== 'string' || !t.id) fail('切片未声明宿主工具目标');
    if (TOOL_VIEWS.indexOf(t.view) < 0) fail('宿主工具目标必须指定合法 view：' + t.view);
    return { type: 'wb-open-tool', id: t.id, view: t.view,
      source: { definitionId: session.definitionId, sessionId: session.id, observationIds: session.observations.map(function (o) { return o.id; }) } };
  }
  function project(slice, session, name) {
    switch (name) {
      case 'summary': return summary(slice, session);
      case 'table': return table(slice, session);
      case 'renderTable': return renderTable(slice, session);
      case 'graph': return graph(slice, session);
      case 'feedback': return feedback(slice, session);
      case 'closure': return closure(session);
      case 'tool': return toolBridge(slice, session);
      default: fail('未知视图：' + name);
    }
  }
  return { TOOL_VIEWS: TOOL_VIEWS, project: project, summary: summary, table: table, renderTable: renderTable, graph: graph, feedback: feedback, closure: closure, toolBridge: toolBridge };
});
