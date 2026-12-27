(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LabExperiment = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var SCHEMA = 'lab/experiment-definition/v1';
  var PHASES = ['orient', 'predict', 'operate', 'observe', 'explain'];
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function fail(message) { throw new TypeError(message); }
  function validateDefinition(def) {
    var errors = [];
    if (!def || def.schema !== SCHEMA) errors.push('schema');
    if (!def || !/^demo-[a-z0-9-]+$/.test(def.id || '')) errors.push('id');
    if (!def || !def.title || !def.subject || !def.unitRef) errors.push('identity');
    if (!def || !def.engine || !def.engine.type || !def.engine.version) errors.push('engine');
    if (!def || !Array.isArray(def.gear) || !def.gear.length) errors.push('gear');
    if (!def || !Array.isArray(def.steps) || def.steps.length < 3) errors.push('steps');
    if (!def || !Array.isArray(def.readings) || !def.readings.length) errors.push('readings');
    if (!def || !def.evidence || def.evidence.grade !== 'B' || def.evidence.masteryEligible !== false) errors.push('evidence');
    (def && def.gear || []).forEach(function (g) {
      if (!g.uid || !g.type || !g.model || !Array.isArray(g.ports) || g.ports.length < 2) errors.push('gear:' + (g.uid || '?'));
      var ids = {};
      (g.ports || []).forEach(function (p) {
        if (!p.id || ids[p.id]) errors.push('port:' + g.uid);
        ids[p.id] = true;
      });
    });
    (def && def.steps || []).forEach(function (s, i) {
      if (!s.id || s.phase !== PHASES[i]) errors.push('step:' + i);
    });
    return { ok: errors.length === 0, errors: errors };
  }
  function requireDefinition(def) {
    var v = validateDefinition(def);
    if (!v.ok) fail('实验定义不合法：' + v.errors.join(','));
    return def;
  }
  function createSession(def, options) {
    requireDefinition(def);
    var o = options || {};
    var now = typeof o.now === 'function' ? o.now : Date.now;
    return {
      schema: 'lab/session/v1', definitionId: def.id, engineVersion: def.engine.version,
      unitRef: def.unitRef, id: o.id || ('lab-' + now()), phase: 'orient', stepIndex: 0,
      gear: clone(def.gear), wires: clone(def.wires || []),
      predictions: [], observations: [], explanations: [], events: [],
      startedAt: now(), updatedAt: now(), completedAt: null,
      evidence: { grade: 'B', kind: 'simulation', masteryEligible: false }
    };
  }
  function event(session, type, payload, now) {
    session.events.push({ seq: session.events.length + 1, at: now(), type: type, payload: clone(payload || {}) });
    session.updatedAt = now();
  }
  function setGearModel(session, uid, patch, now) {
    var item = session.gear.filter(function (g) { return g.uid === uid; })[0];
    if (!item) fail('找不到器材：' + uid);
    item.model = Object.assign({}, item.model, patch || {});
    event(session, 'gear_model', { uid: uid, model: item.model }, now || Date.now);
    return item;
  }
  function predict(session, input, now) {
    now = now || Date.now;
    if (!input || !/^[a-z][a-zA-Z0-9]*(?:\.[a-zA-Z][a-zA-Z0-9]*)*$/.test(input.metricId || '')) fail('预测缺合法 metricId');
    if (typeof input.value !== 'number' || !isFinite(input.value)) fail('预测值必须是有限数');
    var p = { id: 'p' + (session.predictions.length + 1), metricId: input.metricId,
      value: input.value, direction: input.direction || '', rationale: String(input.rationale || '').trim(), at: now() };
    if (!p.rationale) fail('预测须写依据');
    session.predictions.push(p); session.phase = 'predict';
    event(session, 'prediction', p, now); return p;
  }
  function observe(session, observation, now) {
    now = now || Date.now;
    if (!observation || observation.engineVersion !== session.engineVersion) fail('观测与引擎版本不一致');
    if (observation.status !== 'ok' || observation.observationEligible !== true) fail('异常或开路不能生成有效观测');
    if (!observation.snapshot || observation.snapshot.definitionId !== session.definitionId || observation.snapshot.engineVersion !== session.engineVersion) fail('观测缺同定义、同引擎快照');
    if (!Array.isArray(observation.diagnostics) || typeof observation.residual !== 'number' || !isFinite(observation.residual)) fail('观测须含 diagnostics 与有限 residual');
    if (!Array.isArray(observation.metrics) || !observation.metrics.length) fail('观测缺 metrics');
    observation.metrics.forEach(function (m) {
      if (typeof m.value !== 'number' || !isFinite(m.value) || !m.unit || !m.componentUid) fail('读数须含有限值、单位和 componentUid');
      if (!session.gear.some(function (g) { return g.uid === m.componentUid; })) fail('读数指向未知器材');
    });
    var boundCount = 0;
    function pBound() { return boundCount > 0; }
    var o = clone(observation);
    o.id = 'o' + (session.observations.length + 1); o.at = now();
    o.metrics.forEach(function (m) {
      var pending = session.predictions.filter(function (p) { return p.metricId === m.id && p.observationId == null; })[0];
      if (pending) {
        if (pBound()) fail('一个观测只能绑定一个新预测');
        var tolerance = Math.max(1e-9, Math.abs(m.value) * 0.005);
        pending.observationId = o.id; pending.observed = m.value;
        pending.absoluteError = m.value - pending.value;
        pending.hit = Math.abs(pending.absoluteError) <= tolerance;
        boundCount += 1;
      }
    });
    var bound = session.predictions.filter(function (p) { return p.observationId === o.id; });
    if (!bound.length) fail('观测必须绑定一个新的预测');
    if (bound.some(function (p) { return p.metricId !== bound[0].metricId; })) fail('一个观测只能绑定一个预测指标');
    session.observations.push(o); session.phase = 'observe';
    event(session, 'observation', o, now); return o;
  }
  function explain(session, input, now) {
    now = now || Date.now;
    var text = String(input && input.text || '').trim();
    if (text.length < 8) fail('解释至少 8 个字符，且须说明变量关系');
    var x = { id: 'x' + (session.explanations.length + 1), text: text,
      observationIds: (input.observationIds || []).slice(), at: now() };
    if (!x.observationIds.length || x.observationIds.some(function (id) { return !session.observations.some(function (o) { return o.id === id; }); })) fail('解释须引用已记录观测');
    session.explanations.push(x); session.phase = 'explain';
    event(session, 'explanation', x, now); return x;
  }
  function advance(session, now) {
    now = now || Date.now;
    if (session.stepIndex >= 4 && (!session.observations.length || !session.explanations.length)) fail('没有观测与解释，不能完成实验');
    session.stepIndex = Math.min(5, session.stepIndex + 1);
    session.phase = PHASES[Math.min(4, session.stepIndex)];
    if (session.stepIndex === 5) session.completedAt = now();
    event(session, 'step', { stepIndex: session.stepIndex, phase: session.phase }, now);
    return session;
  }
  function snapshot(session) {
    return { schema: 'lab/snapshot/v1', definitionId: session.definitionId,
      engineVersion: session.engineVersion, gear: clone(session.gear), wires: clone(session.wires) };
  }
  function toLabDone(session, now) {
    if (!session.completedAt || !session.explanations.length) fail('实验尚未完成');
    var hits = session.predictions.filter(function (p) { return p.hit === true; }).length;
    return { kind: 'lab_done', id: 'lab-' + session.id + '-done', ts: new Date((now || Date.now)()).toISOString(),
      sessionId: session.id, refs: { labId: session.definitionId, secId: session.unitRef || '' },
      value: { simulation: true, evidenceGrade: 'B', masteryEligible: false,
        observations: session.observations.length, predictions: session.predictions.length,
        predictionHits: hits, explanations: session.explanations.length, engineVersion: session.engineVersion } };
  }
  return { SCHEMA: SCHEMA, PHASES: PHASES, validateDefinition: validateDefinition,
    createSession: createSession, setGearModel: setGearModel, predict: predict,
    observe: observe, explain: explain, advance: advance, snapshot: snapshot, toLabDone: toLabDone };
});
