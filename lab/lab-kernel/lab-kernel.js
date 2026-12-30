/* lab-kernel.js — 实验室统一内核 v1（通用层，不含任何学科名词）
 * 责任：ExperimentDefinition 校验 / 唯一 Session（可序列化实验状态）/ 预测→运行→观测→解释→闭环 / B 类仿真证据边界。
 * 不管：DOM、存储介质、学科物理（由各切片的 runner 与 view mapping 提供）。
 * 架构方向：视图 → 切片(definition+runner+view) → 内核；内核不反向依赖任何切片。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LabKernel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var DEFINITION_SCHEMA = 'lab/experiment-definition/v2';
  var SESSION_SCHEMA = 'lab/session/v2';
  var RUN_SCHEMA = 'lab/run-result/v1';
  var OBSERVATION_SCHEMA = 'lab/observation/v2';
  var CLOSURE_SCHEMA = 'lab/closure-run/v1';
  var PHASES = ['orient', 'predict', 'operate', 'observe', 'explain'];
  var SUBJECTS = ['WL', 'HX', 'SW', 'SX'];
  var METRIC_ID = /^[a-z][a-zA-Z0-9]*(?:\.[a-zA-Z][a-zA-Z0-9]*)*$/;
  var ACTION_ID = /^[a-z][a-z0-9]*(?:\/[a-z][a-z0-9-]*)+$/;
  var EVIDENCE = { grade: 'B', kind: 'simulation', masteryEligible: false };

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function fail(message) { throw new TypeError(message); }
  function isPlainObject(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  /* 可序列化：深检——函数、undefined、symbol、非有限数、DOM 节点、非普通对象都算不可序列化 */
  function serializable(v) {
    if (v === null) return true;
    var t = typeof v;
    if (t === 'string' || t === 'boolean') return true;
    if (t === 'number') return isFinite(v);
    if (t !== 'object') return false;
    if (v.nodeType !== undefined || typeof v.getItem === 'function') return false;
    var proto = Object.getPrototypeOf(v);
    if (proto !== Object.prototype && proto !== null && !Array.isArray(v)) return false;
    var keys = Object.keys(v);
    for (var i = 0; i < keys.length; i++) if (!serializable(v[keys[i]])) return false;
    return true;
  }
  function requireSerializable(value, what) {
    if (!serializable(value)) fail(what + '必须是可序列化数据（不含函数、DOM、NaN）');
    return value;
  }
  function nowFn(now) { return typeof now === 'function' ? now : Date.now; }

  /* ---------- ExperimentDefinition ---------- */
  function validateDefinition(def) {
    var errors = [];
    function need(ok, key) { if (!ok) errors.push(key); }
    need(def && def.schema === DEFINITION_SCHEMA, 'schema');
    need(def && /^(demo|wl|hx|sw)-[a-z0-9-]+$/.test(def.id || ''), 'id');
    need(def && typeof def.title === 'string' && def.title.trim(), 'title');
    need(def && SUBJECTS.indexOf(def.subject) >= 0, 'subject');
    need(def && typeof def.unitRef === 'string' && def.unitRef.trim(), 'unitRef');
    need(def && ['demo-not-curriculum', 'needs-repair', 'active'].indexOf(def.contentStatus) >= 0, 'contentStatus');
    need(def && isPlainObject(def.sourceBasis) && def.sourceBasis.formula && def.sourceBasis.reference, 'sourceBasis');
    /* 证据边界为硬规则：定义不得自授掌握资格 */
    need(def && def.evidence && def.evidence.grade === 'B' && def.evidence.kind === 'simulation' && def.evidence.masteryEligible === false, 'evidence');
    need(def && isPlainObject(def.engine) && def.engine.type && def.engine.version, 'engine');
    need(def && Array.isArray(def.steps) && def.steps.length === 5, 'steps');
    (def && def.steps || []).forEach(function (s, i) {
      need(s && s.id && s.phase === PHASES[i] && s.title && s.instruction, 'step:' + i);
    });
    need(def && isPlainObject(def.state) && serializable(def.state), 'state');
    need(def && Array.isArray(def.readings) && def.readings.length > 0, 'readings');
    var ids = {};
    (def && def.readings || []).forEach(function (r) {
      need(r && METRIC_ID.test(r.metricId || '') && r.label && typeof r.unit === 'string', 'reading:' + (r && r.metricId));
      need(r && !ids[r.metricId], 'reading-duplicate:' + (r && r.metricId));
      ids[r.metricId] = true;
    });
    var actions = {};
    (def && def.controls || []).forEach(function (c) {
      need(c && ACTION_ID.test(c.action || '') && c.label, 'control:' + (c && c.action));
      actions[c && c.action] = true;
    });
    (def && def.actions || []).forEach(function (a) {
      need(typeof a === 'string' && ACTION_ID.test(a), 'action:' + a);
      actions[a] = true;
    });
    need(def && isPlainObject(def.completion), 'completion');
    var c = (def && def.completion) || {};
    need(Number.isInteger(c.minValidObservations) && c.minValidObservations >= 1, 'completion.minValidObservations');
    need(c.requireExplanation === true, 'completion.requireExplanation');
    need(c.requirePrediction === true, 'completion.requirePrediction');
    need(def && Array.isArray(def.limitations) && def.limitations.length > 0, 'limitations');
    need(!def || def.persistence === undefined || (isPlainObject(def.persistence) && typeof def.persistence.key === 'string'), 'persistence');
    return { ok: errors.length === 0, errors: errors };
  }
  function requireDefinition(def) {
    var v = validateDefinition(def);
    if (!v.ok) fail('实验定义不合法：' + v.errors.join(','));
    return def;
  }
  function declaredActions(def) {
    var set = {};
    (def.controls || []).forEach(function (c) { set[c.action] = true; });
    (def.actions || []).forEach(function (a) { set[a] = true; });
    return set;
  }
  function reading(def, metricId) {
    return def.readings.filter(function (r) { return r.metricId === metricId; })[0] || null;
  }
  function toleranceOf(r, value) {
    var t = (r && r.tolerance) || {}, tol = 0;
    if (typeof t.absolute === 'number') tol = t.absolute;
    if (typeof t.relative === 'number') tol = Math.max(tol, Math.abs(value) * t.relative);
    return tol > 0 ? tol : Math.max(1e-9, Math.abs(value) * 0.005);
  }

  /* ---------- 切片：definition + runner(+apply/closure) + view mapping ---------- */
  function validateSlice(slice) {
    var errors = validateDefinition(slice && slice.definition).errors.map(function (e) { return 'definition.' + e; });
    var r = slice && slice.runner;
    if (!r || typeof r.VERSION !== 'string' || !r.VERSION) errors.push('runner.VERSION');
    else if (slice.definition && slice.definition.engine && r.VERSION !== slice.definition.engine.version) errors.push('runner.VERSION ≠ definition.engine.version');
    if (!r || typeof r.run !== 'function') errors.push('runner.run');
    var needsApply = !!(slice && slice.definition && declaredActions(slice.definition) && Object.keys(declaredActions(slice.definition)).length);
    if (needsApply && (!r || typeof r.apply !== 'function')) errors.push('runner.apply（定义声明了 controls/actions 就必须实现）');
    if (r && r.closure !== undefined && typeof r.closure !== 'function') errors.push('runner.closure');
    return { ok: errors.length === 0, errors: errors };
  }
  function requireSlice(slice) {
    var v = validateSlice(slice);
    if (!v.ok) fail('实验切片不合法：' + v.errors.join(','));
    return slice;
  }

  /* ---------- 唯一 Session ---------- */
  function createSession(slice, options) {
    requireSlice(slice);
    var def = slice.definition, o = options || {}, now = nowFn(o.now);
    var s = {
      schema: SESSION_SCHEMA, id: o.id || ('lab-' + now()), definitionId: def.id, title: def.title,
      subject: def.subject, unitRef: def.unitRef, contentStatus: def.contentStatus, engineVersion: def.engine.version,
      phase: 'orient', stepIndex: 0, state: clone(def.state), pendingRun: null, closure: null,
      predictions: [], observations: [], explanations: [], events: [],
      startedAt: now(), updatedAt: now(), completedAt: null, evidence: clone(EVIDENCE)
    };
    validateSessionShape(slice, s);
    return s;
  }
  function validateSessionShape(slice, s) {
    var def = slice.definition;
    if (!s || s.schema !== SESSION_SCHEMA || s.definitionId !== def.id || s.engineVersion !== def.engine.version) fail('会话与实验定义或引擎版本不匹配');
    if (!s.id || !isPlainObject(s.state) || !serializable(s.state)) fail('会话状态不可安全恢复');
    ['predictions', 'observations', 'explanations', 'events'].forEach(function (k) { if (!Array.isArray(s[k])) fail('会话缺字段 ' + k); });
    if (!s.evidence || s.evidence.masteryEligible !== false || s.evidence.grade !== 'B') fail('会话证据边界被破坏');
    return s;
  }
  /* 已完成的会话只读：除导出外的一切写操作都拒绝，避免闭环记录被事后改写 */
  function requireOpen(session) { if (session.completedAt) fail('实验已完成，请新建会话后再操作'); return session; }
  function event(session, type, payload, now) {
    session.events.push({ seq: session.events.length + 1, at: now(), type: type, payload: payload === undefined ? {} : clone(payload) });
    session.updatedAt = now();
  }
  function setPhase(session, stepIndex, now) {
    if (session.stepIndex < stepIndex) { session.stepIndex = stepIndex; session.phase = PHASES[stepIndex]; }
  }

  /* ---------- 操作：内核只转发已声明动作，不解释其含义 ---------- */
  function dispatch(slice, session, action, now) {
    now = nowFn(now);
    requireOpen(validateSessionShape(slice, session));
    if (!action || !ACTION_ID.test(action.type || '')) fail('动作须形如 domain/operation');
    if (!declaredActions(slice.definition)[action.type]) fail('未声明的动作：' + action.type);
    if (action.payload !== undefined) requireSerializable(action.payload, '动作 payload');
    if (typeof slice.runner.apply !== 'function') fail('切片未实现 runner.apply');
    var next = slice.runner.apply(clone(session.state), { type: action.type, payload: action.payload === undefined ? null : clone(action.payload) });
    requireSerializable(next, '动作后的状态');
    if (!isPlainObject(next)) fail('动作后的状态必须是对象');
    session.state = clone(next);
    session.pendingRun = null;   /* 状态一变，上次运行结果即失效 */
    event(session, 'action', action, now);
    return session.state;
  }

  /* ---------- 运行：runner 把状态算成读数；结果与当时状态绑定 ---------- */
  function validateRunResult(result, session) {
    if (!result || result.engineVersion !== session.engineVersion) fail('运行结果与引擎版本不一致');
    if (typeof result.status !== 'string' || !result.status) fail('运行结果缺 status');
    if (typeof result.observationEligible !== 'boolean') fail('运行结果缺 observationEligible');
    if (!Array.isArray(result.metrics) || !Array.isArray(result.diagnostics)) fail('运行结果缺 metrics/diagnostics');
    result.metrics.forEach(function (m) {
      if (!m || !METRIC_ID.test(m.id || '') || typeof m.value !== 'number' || !isFinite(m.value) || typeof m.unit !== 'string') fail('读数须含合法 id、有限数值与单位');
    });
    if (result.residual !== undefined && (typeof result.residual !== 'number' || !isFinite(result.residual))) fail('residual 须为有限数');
    return result;
  }
  function run(slice, session, now) {
    now = nowFn(now);
    requireOpen(validateSessionShape(slice, session));
    var result = validateRunResult(slice.runner.run(clone(session.state), slice.env || null), session);
    session.pendingRun = { schema: RUN_SCHEMA, at: now(), state: clone(session.state), result: clone(result) };
    setPhase(session, 2, now);
    event(session, 'run', { status: result.status, observationEligible: result.observationEligible }, now);
    return session.pendingRun.result;
  }

  /* ---------- 预测 / 观测 / 解释 ---------- */
  function predict(slice, session, input, now) {
    now = nowFn(now);
    requireOpen(validateSessionShape(slice, session));
    var r = reading(slice.definition, input && input.metricId);
    if (!r) fail('预测须指向定义中声明的读数');
    if (r.predictable === false) fail('该读数不开放预测');
    if (!input || typeof input.value !== 'number' || !isFinite(input.value)) fail('预测值必须是有限数');
    var p = { id: 'p' + (session.predictions.length + 1), metricId: input.metricId, value: input.value,
      direction: typeof input.direction === 'string' ? input.direction : '', rationale: String(input.rationale || '').trim(), at: now(),
      observationId: null, observed: null, absoluteError: null, hit: null };
    if (!p.rationale) fail('预测须写依据');
    session.predictions.push(p);
    session.phase = 'predict';
    event(session, 'prediction', p, now);
    return p;
  }
  function observe(slice, session, now) {
    now = nowFn(now);
    requireOpen(validateSessionShape(slice, session));
    var pending = session.pendingRun;
    if (!pending) fail('请先运行；状态变化后须重新运行');
    if (pending.result.observationEligible !== true || pending.result.status !== 'ok') fail('异常或未就绪的运行不能生成有效观测');
    var metrics = pending.result.metrics.filter(function (m) { return !!reading(slice.definition, m.id); });
    if (!metrics.length) fail('运行结果不含定义声明的读数，不能生成观测');
    var o = { schema: OBSERVATION_SCHEMA, id: 'o' + (session.observations.length + 1), at: now(), engineVersion: session.engineVersion,
      runStatus: pending.result.status, diagnostics: clone(pending.result.diagnostics),
      residual: pending.result.residual === undefined ? null : pending.result.residual,
      snapshot: { definitionId: session.definitionId, engineVersion: session.engineVersion, state: clone(pending.state) },
      metrics: clone(metrics) };
    var boundCount = 0;
    metrics.forEach(function (m) {
      var open = session.predictions.filter(function (p) { return p.metricId === m.id && p.observationId == null; })[0];
      if (open) {
        if (boundCount > 0) fail('一个观测只能绑定一个新预测');
        open.observationId = o.id; open.observed = m.value; open.absoluteError = m.value - open.value;
        open.hit = Math.abs(open.absoluteError) <= toleranceOf(reading(slice.definition, m.id), m.value);
        boundCount += 1;
      }
    });
    if (!boundCount) fail('观测必须绑定一个新的预测');
    session.observations.push(o);
    session.pendingRun = null;
    setPhase(session, 3, now);
    event(session, 'observation', o, now);
    return o;
  }
  function explain(slice, session, input, now) {
    now = nowFn(now);
    requireOpen(validateSessionShape(slice, session));
    var text = String(input && input.text || '').trim();
    if (text.length < 8) fail('解释至少 8 个字符，且须说明变量关系');
    var ids = (input && input.observationIds || []).slice();
    if (!ids.length || ids.some(function (id) { return !session.observations.some(function (o) { return o.id === id; }); })) fail('解释须引用已记录观测');
    var x = { id: 'x' + (session.explanations.length + 1), text: text, observationIds: ids, at: now() };
    session.explanations.push(x);
    session.phase = 'explain';
    event(session, 'explanation', x, now);
    return x;
  }
  function advance(session, now) {
    now = nowFn(now);
    if (session.stepIndex >= 4 && (!session.observations.length || !session.explanations.length)) fail('没有观测与解释，不能完成实验');
    session.stepIndex = Math.min(5, session.stepIndex + 1);
    session.phase = PHASES[Math.min(4, session.stepIndex)];
    if (session.stepIndex === 5) session.completedAt = now();
    event(session, 'step', { stepIndex: session.stepIndex, phase: session.phase }, now);
    return session;
  }

  /* ---------- 闭环：证据是否齐备 + 领域判定（领域判定不影响"能否完成"，只记录结论） ---------- */
  function canComplete(slice, session) {
    var c = slice.definition.completion, reasons = [];
    if (session.observations.length < c.minValidObservations) reasons.push('有效观测不足 ' + c.minValidObservations + ' 组');
    if (!session.explanations.length) reasons.push('尚无解释');
    if (c.requirePrediction && !session.predictions.length) reasons.push('尚无预测');
    if (c.requirePrediction && session.predictions.some(function (p) { return p.observationId == null; })) reasons.push('有预测尚未绑定观测');
    return { ok: reasons.length === 0, reasons: reasons };
  }
  function complete(slice, session, now) {
    now = nowFn(now);
    requireOpen(validateSessionShape(slice, session));
    var gate = canComplete(slice, session);
    if (!gate.ok) fail(gate.reasons.join('；'));
    var verdict = null;
    if (typeof slice.runner.closure === 'function') {
      verdict = slice.runner.closure(clone(session.state), session, slice.env || null);
      if (!verdict || typeof verdict.code !== 'string' || typeof verdict.summary !== 'string' || typeof verdict.pass !== 'boolean') fail('闭环判定须含 code/summary/pass');
    }
    var closure = {
      schema: CLOSURE_SCHEMA, id: 'c' + (session.completedAt ? 2 : 1), at: now(), sessionId: session.id,
      definitionId: session.definitionId, engineVersion: session.engineVersion,
      evidenceComplete: true, evidence: clone(EVIDENCE),
      checks: { minObservations: true, explanation: true, prediction: true, domainVerdict: verdict ? verdict.pass : null },
      counts: { predictions: session.predictions.length, observations: session.observations.length, explanations: session.explanations.length,
        predictionHits: session.predictions.filter(function (p) { return p.hit === true; }).length, minValidObservations: slice.definition.completion.minValidObservations },
      verdict: verdict ? clone(verdict) : null, state: clone(session.state)
    };
    session.closure = closure;
    event(session, 'closure', { id: closure.id, verdict: closure.verdict && closure.verdict.code }, now);
    while (session.stepIndex < 5) advance(session, now);
    return closure;
  }
  function toLabDone(session, now) {
    if (!session.completedAt || !session.explanations.length) fail('实验尚未完成');
    var hits = session.predictions.filter(function (p) { return p.hit === true; }).length;
    return { kind: 'lab_done', id: 'lab-' + session.id + '-done', ts: new Date(nowFn(now)()).toISOString(),
      sessionId: session.id, refs: { labId: session.definitionId, secId: session.unitRef || '' },
      value: { simulation: true, evidenceGrade: 'B', masteryEligible: false, subject: session.subject,
        observations: session.observations.length, predictions: session.predictions.length, predictionHits: hits,
        explanations: session.explanations.length, engineVersion: session.engineVersion,
        closureVerdict: session.closure && session.closure.verdict ? session.closure.verdict.code : null } };
  }

  /* ---------- 恢复：只接受同定义、同引擎的会话 ---------- */
  function restore(slice, raw, options) {
    var s = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (s && s.schema === 'lab/saved-session/v2') s = s.session;
    if (!s || s.schema !== SESSION_SCHEMA || s.definitionId !== slice.definition.id || s.engineVersion !== slice.definition.engine.version) return null;
    try { validateSessionShape(slice, s); } catch (e) { return null; }
    s.pendingRun = null;
    return s;
  }

  /* ---------- mount：把纯函数绑到一个切片与一个存储适配器上（页面用） ---------- */
  function mount(slice, options) {
    requireSlice(slice);
    var o = options || {};
    if (o.env) slice = Object.assign({}, slice, { env: o.env });
    var now = nowFn(o.now), store = o.store || null, session = o.session || null;
    function current() { if (!session) fail('尚无会话：先 reset() 或 restore()'); return session; }
    return {
      slice: function () { return slice; },
      session: function () { return session; },
      reset: function () { session = createSession(slice, { now: now, id: o.id }); return session; },
      restore: function (raw) { session = restore(slice, raw === undefined && store ? store.load() : raw, o); return session; },
      save: function () { if (store) store.save(current()); return session; },
      clear: function () { if (store) store.clear(); session = null; },
      dispatch: function (action) { var s = current(); var r = dispatch(slice, s, action, now); return { session: s, state: r }; },
      predict: function (input) { var s = current(); var r = predict(slice, s, input, now); return { session: s, prediction: r }; },
      run: function () { var s = current(); var r = run(slice, s, now); return { session: s, result: r }; },
      observe: function () { var s = current(); var r = observe(slice, s, now); return { session: s, observation: r }; },
      explain: function (input) { var s = current(); var r = explain(slice, s, input, now); return { session: s, explanation: r }; },
      canComplete: function () { return canComplete(slice, current()); },
      complete: function () { var s = current(); var r = complete(slice, s, now); return { session: s, closure: r }; },
      toLabDone: function () { return toLabDone(current(), now); }
    };
  }

  return { VERSION: 'lab-kernel-1.0.0', SCHEMAS: { definition: DEFINITION_SCHEMA, session: SESSION_SCHEMA, run: RUN_SCHEMA, observation: OBSERVATION_SCHEMA, closure: CLOSURE_SCHEMA },
    PHASES: PHASES, SUBJECTS: SUBJECTS, EVIDENCE: EVIDENCE,
    validateDefinition: validateDefinition, requireDefinition: requireDefinition, validateSlice: validateSlice, requireSlice: requireSlice,
    createSession: createSession, validateSessionShape: validateSessionShape, dispatch: dispatch, run: run, predict: predict, observe: observe,
    explain: explain, advance: advance, canComplete: canComplete, complete: complete, toLabDone: toLabDone, restore: restore, mount: mount,
    _toleranceOf: toleranceOf };
});
