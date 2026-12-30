/* lab-experiment.js — v1 实验契约兼容门面（物理欧姆定律切片专用）
 * 角色：把旧的 LabExperiment API（gear/wires 在顶层）映射到统一内核 v2（状态在 session.state）。
 * 目的：既有调用方与 ohm-law/test-core.cjs 不改一行即可继续通过；会话规则只在 lab-kernel 维护一份。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../lab-kernel/lab-kernel.js'), require('../slices/ohm-law.js'));
  else root.LabExperiment = factory(root.LabKernel, root.LabSlices && root.LabSlices.ohmLaw);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (K, OhmSlice) {
  'use strict';
  var SCHEMA = K.SCHEMAS.definition;
  var PHASES = K.PHASES;
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function fail(message) { throw new TypeError(message); }

  function validateDefinition(def) { return K.validateDefinition(def); }
  function requireDefinition(def) {
    var v = validateDefinition(def);
    if (!v.ok) fail('实验定义不合法：' + v.errors.join(','));
    return def;
  }
  function createSession(def, options) { requireDefinition(def); return K.createSession({ definition: def, runner: OhmSlice.runner }, options); }
  function setGearModel(session, uid, patch, now) {
    var state = K.dispatch(OhmSlice, session, { type: 'gear/model', payload: { uid: uid, patch: patch || {} } }, now || Date.now);
    return state.gear.filter(function (g) { return g.uid === uid; })[0];
  }
  function predict(session, input, now) { return K.predict(OhmSlice, session, input, now || Date.now); }
  /* v1 观测对象 → 内核 pendingRun：快照里的器材与导线必须是会话当前状态本身，不能由调用方另造一份 */
  function observe(session, observation, now) {
    now = now || Date.now;
    if (!observation || observation.engineVersion !== session.engineVersion) fail('观测与引擎版本不一致');
    if (observation.status !== 'ok' || observation.observationEligible !== true) fail('异常或开路不能生成有效观测');
    if (!observation.snapshot || observation.snapshot.definitionId !== session.definitionId || observation.snapshot.engineVersion !== session.engineVersion) fail('观测缺同定义、同引擎快照');
    if (JSON.stringify(observation.snapshot.gear) !== JSON.stringify(session.state.gear) || JSON.stringify(observation.snapshot.wires) !== JSON.stringify(session.state.wires)) fail('观测快照与会话当前状态不一致，请用同一会话的 snapshot()');
    if (!Array.isArray(observation.metrics) || !observation.metrics.length) fail('观测缺 metrics');
    session.pendingRun = { schema: K.SCHEMAS.run, at: now(), state: clone(session.state),
      result: { engineVersion: observation.engineVersion, status: 'ok', observationEligible: true, metrics: clone(observation.metrics),
        diagnostics: Array.isArray(observation.diagnostics) ? clone(observation.diagnostics) : [],
        residual: typeof observation.residual === 'number' ? observation.residual : undefined } };
    return K.observe(OhmSlice, session, now);
  }
  function explain(session, input, now) { return K.explain(OhmSlice, session, input, now || Date.now); }
  function advance(session, now) { return K.advance(session, now || Date.now); }
  function snapshot(session) {
    return { schema: 'lab/snapshot/v1', definitionId: session.definitionId, engineVersion: session.engineVersion,
      gear: clone(session.state.gear), wires: clone(session.state.wires) };
  }
  function toLabDone(session, now) { return K.toLabDone(session, now); }
  return { SCHEMA: SCHEMA, SCHEMA_V1: 'lab/experiment-definition/v1', PHASES: PHASES, validateDefinition: validateDefinition,
    createSession: createSession, setGearModel: setGearModel, predict: predict,
    observe: observe, explain: explain, advance: advance, snapshot: snapshot, toLabDone: toLabDone };
});
