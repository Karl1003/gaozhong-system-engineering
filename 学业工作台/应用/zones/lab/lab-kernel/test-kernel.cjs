/* test-kernel.cjs — 内核单测：定义校验 / 唯一会话 / 预测→运行→观测→解释→闭环 / 持久化与 v1 迁移 / 多视图桥 / 内核无电学名词 */
'use strict';
var fs = require('fs'), path = require('path');
var K = require('./lab-kernel.js'), P = require('./lab-kernel-persistence.js'), V = require('./lab-kernel-views.js');
var pass = 0, failures = [];
function check(ok, name) { if (ok) pass++; else failures.push(name); }
function near(a, b, name, eps) { check(Math.abs(a - b) <= (eps || 1e-9), name + '：' + a + ' ≠ ' + b); }
function throws(fn, name, re) { try { fn(); failures.push(name + '：未抛错'); } catch (e) { if (re && !re.test(e.message)) failures.push(name + '：错误信息不符：' + e.message); else pass++; } }
function clone(v) { return JSON.parse(JSON.stringify(v)); }

/* ---------- 0. 内核源码不得写死电学器材、端口、导线、gear ---------- */
var KERNEL_FILES = ['lab-kernel.js', 'lab-kernel-persistence.js', 'lab-kernel-views.js'];
var ELECTRIC = [/\bgear\b/i, /\bports?\b/i, /\bwires?\b/i, /\bbattery\b/i, /\bammeter\b/i, /\bvoltmeter\b/i, /\bresistor\b/i, /\brheostat\b/i, /\bcircuit\b/i, /器材/, /端口/, /导线/, /电表/, /电路/];
KERNEL_FILES.forEach(function (f) {
  var text = fs.readFileSync(path.join(__dirname, f), 'utf8');
  var hit = ELECTRIC.filter(function (re) { return re.test(text); }).map(String);
  check(hit.length === 0, '内核 ' + f + ' 不含电学名词：' + hit.join(','));
});

/* ---------- 1. 定义校验（用非电学的力学切片做样例） ---------- */
var DEF = {
  schema: 'lab/experiment-definition/v2', id: 'demo-wl-fall', title: '测自由落体时间', subject: 'WL', unitRef: 'WL-DEMO-FALL', contentStatus: 'demo-not-curriculum',
  sourceBasis: { formula: 't = sqrt(2h/g)', reference: '理想自由落体；教材册次待核' },
  evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
  engine: { type: 'kinematics', version: 'kinematics-1.0.0' },
  steps: ['orient', 'predict', 'operate', 'observe', 'explain'].map(function (ph) { return { id: ph, phase: ph, title: ph, instruction: ph }; }),
  state: { h: 20, g: 9.8 },
  readings: [{ metricId: 'fall.time', label: '下落时间', unit: 's', digits: 4 }, { metricId: 'fall.height', label: '下落高度', unit: 'm', digits: 2, predictable: false }],
  controls: [{ action: 'fall/set-height', label: '高度', unit: 'm', min: 1, max: 50, step: 1 }],
  completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
  limitations: ['忽略空气阻力']
};
var RUNNER = {
  VERSION: 'kinematics-1.0.0',
  run: function (s) {
    if (!(s.h > 0) || !(s.g > 0)) return { engineVersion: this.VERSION, status: 'invalid', observationEligible: false, metrics: [], diagnostics: [{ code: 'bad_state', message: '高度或 g 非法' }] };
    return { engineVersion: this.VERSION, status: 'ok', observationEligible: true, diagnostics: [], residual: 0,
      metrics: [{ id: 'fall.time', value: Math.sqrt(2 * s.h / s.g), unit: 's' }, { id: 'fall.height', value: s.h, unit: 'm' }, { id: 'extra.unused', value: 1, unit: '' }] };
  },
  apply: function (s, a) { if (a.type !== 'fall/set-height') throw new Error('unexpected'); s.h = a.payload.h; return s; },
  closure: function (s, session) { var hs = {}; session.observations.forEach(function (o) { hs[o.snapshot.state.h] = true; }); var varied = Object.keys(hs).length >= 2; return { code: varied ? 'height-varied' : 'single-height', summary: varied ? '改变了高度' : '只测了一个高度', pass: varied }; }
};
var SLICE = { definition: DEF, runner: RUNNER };
check(K.validateDefinition(DEF).ok, '通用定义通过校验');
check(K.validateSlice(SLICE).ok, '切片通过校验');
var bad;
bad = clone(DEF); bad.evidence.masteryEligible = true; check(!K.validateDefinition(bad).ok, '定义不得自授掌握资格');
bad = clone(DEF); bad.evidence.grade = 'A'; check(!K.validateDefinition(bad).ok, '证据等级只能是 B');
bad = clone(DEF); delete bad.readings; check(!K.validateDefinition(bad).ok, '缺 readings 拒绝');
bad = clone(DEF); bad.steps.pop(); check(!K.validateDefinition(bad).ok, '步骤必须 5 段');
bad = clone(DEF); bad.state = { f: function () {} }; check(!K.validateDefinition(bad).ok, 'state 含函数拒绝');
bad = clone(DEF); bad.controls[0].action = 'no-slash'; check(!K.validateDefinition(bad).ok, '动作 id 必须是 domain/op 形式');
bad = clone(DEF); bad.completion.minValidObservations = 0; check(!K.validateDefinition(bad).ok, '最少观测数须 ≥1');
bad = clone(DEF); bad.completion.requireExplanation = false; check(!K.validateDefinition(bad).ok, '解释不可关闭');
check(!K.validateSlice({ definition: DEF, runner: { VERSION: 'x', run: function () {} } }).ok, 'runner 版本与定义不一致拒绝');
check(!K.validateSlice({ definition: DEF, runner: { VERSION: 'kinematics-1.0.0', run: function () {} } }).ok, '声明了 controls 却无 apply 拒绝');
var noCtl = clone(DEF); delete noCtl.controls;
check(K.validateSlice({ definition: noCtl, runner: { VERSION: 'kinematics-1.0.0', run: function () {} } }).ok, '无控件切片无需 apply');

/* ---------- 2. 唯一会话与动作 ---------- */
var clock = 1700000000000, now = function () { return ++clock; };
var s = K.createSession(SLICE, { id: 's-k', now: now });
check(s.schema === 'lab/session/v2' && s.state.h === 20 && s.pendingRun === null && s.evidence.masteryEligible === false, '会话初始形态');
s.state.h = 99; check(DEF.state.h === 20, '会话状态与定义初始状态隔离');
throws(function () { K.dispatch(SLICE, s, { type: 'fall/unknown', payload: { h: 1 } }, now); }, '未声明动作拒绝');
throws(function () { K.dispatch(SLICE, s, { type: 'fall/set-height', payload: { f: function () {} } }, now); }, '不可序列化 payload 拒绝');
K.dispatch(SLICE, s, { type: 'fall/set-height', payload: { h: 5 } }, now);
check(s.state.h === 5 && s.events[s.events.length - 1].type === 'action', '动作改变状态并记事件');
throws(function () { K.run({ definition: DEF, runner: { VERSION: 'kinematics-1.0.0', run: function () { return { engineVersion: 'other', status: 'ok', observationEligible: true, metrics: [], diagnostics: [] }; } } }, s, now); }, '运行结果引擎版本不一致拒绝');
throws(function () { K.run({ definition: DEF, runner: { VERSION: 'kinematics-1.0.0', run: function () { return { engineVersion: 'kinematics-1.0.0', status: 'ok', observationEligible: true, metrics: [{ id: 'fall.time', value: 'x', unit: 's' }], diagnostics: [] }; } } }, s, now); }, '运行结果读数非数值拒绝');
var r = K.run(SLICE, s, now);
near(r.metrics[0].value, Math.sqrt(10 / 9.8), '运行读数由 runner 计算');
check(s.pendingRun && s.pendingRun.state.h === 5 && s.stepIndex >= 2, '运行结果绑定当时状态快照并进入操作阶段');
K.dispatch(SLICE, s, { type: 'fall/set-height', payload: { h: 5 } }, now);
check(s.pendingRun === null, '状态变化后上次运行失效');

/* ---------- 3. 预测 → 观测 → 解释 → 闭环 ---------- */
throws(function () { K.predict(SLICE, s, { metricId: 'nope.metric', value: 1, rationale: 'x' }, now); }, '预测须指向声明读数');
throws(function () { K.predict(SLICE, s, { metricId: 'fall.height', value: 5, rationale: 'x' }, now); }, '不开放预测的读数拒绝');
throws(function () { K.predict(SLICE, s, { metricId: 'fall.time', value: 1.01, rationale: '' }, now); }, '预测须写依据');
throws(function () { K.observe(SLICE, s, now); }, '无运行结果不能观测');
var p1 = K.predict(SLICE, s, { metricId: 'fall.time', value: 1.01, rationale: 't=√(2h/g)≈1.01 s' }, now);
K.run(SLICE, s, now);
var o1 = K.observe(SLICE, s, now);
check(o1.id === 'o1' && p1.observationId === 'o1' && p1.hit === true, '观测绑定预测并按容差判命中');
check(o1.metrics.length === 2 && !o1.metrics.some(function (m) { return m.id === 'extra.unused'; }), '观测只记录定义声明的读数');
check(o1.snapshot.state.h === 5 && o1.engineVersion === 'kinematics-1.0.0', '观测快照含状态与引擎版本');
throws(function () { K.observe(SLICE, s, now); }, '观测后运行结果被消费，不可重复观测');
/* 不可观测的运行不能生成观测 */
K.dispatch(SLICE, s, { type: 'fall/set-height', payload: { h: -1 } }, now);
K.run(SLICE, s, now);
throws(function () { K.observe(SLICE, s, now); }, '无效运行不能生成观测');
K.dispatch(SLICE, s, { type: 'fall/set-height', payload: { h: 20 } }, now);
/* 同一指标两个待绑预测：一次观测只绑最早一个，另一个保持待观测并阻止闭环 */
K.predict(SLICE, s, { metricId: 'fall.time', value: 2, rationale: 'h 增大则 t 增大' }, now);
K.predict(SLICE, s, { metricId: 'fall.time', value: 2.1, rationale: '再猜一个' }, now);
K.run(SLICE, s, now);
var o2 = K.observe(SLICE, s, now);
near(o2.metrics[0].value, Math.sqrt(40 / 9.8), '第二组观测值');
check(s.predictions[1].observationId === 'o2' && s.predictions[1].hit === false && s.predictions[2].observationId === null, '一次观测只绑定最早的待绑预测');
check(!K.canComplete(SLICE, s).ok && K.canComplete(SLICE, s).reasons.join().indexOf('尚未绑定观测') >= 0, '仍有待绑预测时不能闭环');
K.run(SLICE, s, now);
var o3 = K.observe(SLICE, s, now);
check(o3.id === 'o3' && s.predictions.every(function (p) { return p.observationId != null; }), '再次运行观测后全部预测已绑定');
/* 不同指标各有待绑预测时，一次观测不能同时绑定两个 */
var DEF2 = clone(DEF); DEF2.readings[1].predictable = true; var S2 = { definition: DEF2, runner: RUNNER };
var s3 = K.createSession(S2, { id: 's-two', now: now });
K.predict(S2, s3, { metricId: 'fall.time', value: 1, rationale: 'a' }, now); K.predict(S2, s3, { metricId: 'fall.height', value: 20, rationale: 'b' }, now);
K.run(S2, s3, now);
throws(function () { K.observe(S2, s3, now); }, '两个指标各待绑一次时观测拒绝');
check(s3.observations.length === 0, '拒绝的观测未写入');
/* 解释 */
throws(function () { K.explain(SLICE, s, { text: '短' }, now); }, '解释过短拒绝');
throws(function () { K.explain(SLICE, s, { text: '这里是一段足够长的解释', observationIds: ['o99'] }, now); }, '解释引用不存在的观测拒绝');
K.explain(SLICE, s, { text: '高度增大时下落时间按 t=√(2h/g) 增大。', observationIds: ['o1', 'o2'] }, now);
/* 闭环 */
check(K.canComplete(SLICE, s).ok, '证据齐备可闭环');
var c = K.complete(SLICE, s, now);
check(c.schema === 'lab/closure-run/v1' && c.evidenceComplete === true && c.verdict.pass === true && c.verdict.code === 'height-varied', '闭环记录含领域判定');
check(s.completedAt && s.stepIndex === 5 && s.closure === c, '闭环后会话完成');
var done = K.toLabDone(s, function () { return 1700000005000; });
check(done.kind === 'lab_done' && done.value.simulation === true && done.value.masteryEligible === false && done.value.evidenceGrade === 'B' && done.value.closureVerdict === 'height-varied', 'lab_done 保持 B 类边界并带闭环判定');
/* 已完成会话只读 */
throws(function () { K.predict(SLICE, s, { metricId: 'fall.time', value: 1, rationale: 'x' }, now); }, '已完成会话不能再预测', /已完成/);
throws(function () { K.dispatch(SLICE, s, { type: 'fall/set-height', payload: { h: 1 } }, now); }, '已完成会话不能再操作', /已完成/);
throws(function () { K.complete(SLICE, s, now); }, '已完成会话不能再次闭环', /已完成/);
/* 证据不足不能闭环 */
var s2 = K.createSession(SLICE, { id: 's-short', now: now });
throws(function () { K.complete(SLICE, s2, now); }, '无证据不能闭环');
K.predict(SLICE, s2, { metricId: 'fall.time', value: 1, rationale: 'x' }, now);
check(K.canComplete(SLICE, s2).reasons.join().indexOf('尚未绑定观测') >= 0, '未绑定观测的预测阻止闭环');

/* ---------- 4. 持久化：单一键方案 + v1 迁移 ---------- */
check(P.storageKey(DEF) === 'wb-lab-slice-wl-fall-v1', '键由定义 id 派生');
check(P.storageKey({ id: 'demo-ohm-law', persistence: { key: 'wb-lab-slice-ohm-v1' } }) === 'wb-lab-slice-ohm-v1', '切片可显式沿用既有键 wb-lab-slice-ohm-v1');
check(P.storageKey({ id: 'demo-ohm-law' }) === 'wb-lab-slice-ohm-law-v1', '未显式指定时键由 id 派生');
throws(function () { P.storageKey({ id: 'demo-ohm-law', persistence: { key: 'wb-learning-store' } }); }, '自定义键必须落在 wb-lab-slice 命名空间');
throws(function () { P.createStore(P.memoryStorage(), 'anything'); }, '存储键模式校验');
var raw = P.encode(s, 'wb-lab-slice-wl-fall-v1'), back = P.decode(raw);
check(JSON.stringify(back) === JSON.stringify(s), '会话保存恢复无损');
check(JSON.parse(raw).schema === 'lab/saved-session/v2', '保存信封 v2');
var store = P.createStore(P.memoryStorage(), P.storageKey(DEF)); store.save(s);
check(store.load().id === 's-k', '存储适配器往返');
/* 旧格式通过显式注册的迁移函数读入；内核自身不认识任何旧字段 */
var legacy = { schema: 'lab/saved-session/v0', session: { schema: 'lab/session/v0', id: 's-old', definitionId: 'demo-wl-fall', engineVersion: 'kinematics-1.0.0', h: 7 } };
var migrations = { 'lab/session/v0': function (old) { return { schema: 'lab/session/v2', id: old.id, definitionId: old.definitionId, engineVersion: old.engineVersion, subject: 'WL', unitRef: 'WL-DEMO-FALL', phase: 'orient', stepIndex: 0, state: { h: old.h }, pendingRun: null, closure: null, predictions: [], observations: [], explanations: [], events: [], startedAt: 1, updatedAt: 1, completedAt: null, evidence: { grade: 'B', kind: 'simulation', masteryEligible: false } }; } };
var mig = P.decode(JSON.stringify(legacy), migrations);
check(mig.schema === 'lab/session/v2' && mig.state.h === 7 && mig.id === 's-old', '注册迁移函数后旧会话可读入为 v2');
throws(function () { P.decode(JSON.stringify(legacy)); }, '未注册迁移的旧格式拒绝');
throws(function () { P.decode(JSON.stringify({ schema: 'lab/saved-session/v0', session: { schema: 'lab/session/v0', id: 'x' } }), { 'lab/session/v0': function () { return { schema: 'lab/session/v2', id: 'x' }; } }); }, '迁移结果不合法拒绝');
throws(function () { P.decode('{"schema":"wrong"}'); }, '未知存储 schema 拒绝');
/* restore：只接受同定义同引擎 */
check(K.restore(SLICE, raw) !== null && K.restore(SLICE, raw).id === 's-k', 'restore 接受同定义会话');
check(K.restore(SLICE, raw).pendingRun === null, 'restore 后运行结果清空');
check(K.restore({ definition: Object.assign({}, DEF, { engine: { type: 'kinematics', version: 'kinematics-2.0.0' } }), runner: RUNNER }, raw) === null, '引擎版本不同的会话不恢复');
check(K.restore(SLICE, JSON.stringify({ schema: 'lab/saved-session/v2', session: Object.assign({}, s, { evidence: { grade: 'B', kind: 'simulation', masteryEligible: true } }) })) === null, '证据边界被破坏的会话不恢复');

/* ---------- 5. 多视图桥 ---------- */
var VS = { definition: DEF, runner: RUNNER, view: { stateColumns: [{ key: 'h', label: '高度', unit: 'm', digits: 2, value: function (st) { return st.h; } }],
  graph: { x: { stateKey: 'h' }, y: { metricId: 'fall.time' } }, tool: { id: 'graph', view: 'physics' } } };
var sum = V.summary(VS, s);
check(sum.counts.observations === 3 && sum.completed === true && sum.evidence.masteryEligible === false, '摘要视图');
var tb = V.table(VS, s);
check(tb.columns.map(function (c) { return c.key; }).join() === 'index,state:h,fall.time,fall.height' && tb.rows[0].cells['state:h'] === 5, '表格视图含读数列与状态列');
var rt = V.renderTable(VS, s);
check(rt.header[0] === '组' && rt.rows[0][1] === '5.00' && rt.rows[1][1] === '20.00', '表格渲染：' + JSON.stringify(rt.rows));
var g = V.graph(VS, s);
check(g.points.length === 3 && g.points[0].x === 5 && Math.abs(g.points[1].y - o2.metrics[0].value) < 1e-12, '曲线视图点来自观测');
var fb = V.feedback(VS, s);
check(fb[0].status === 'hit' && fb[1].status === 'miss', '反馈视图');
var cl = V.closure(s);
check(cl.verdict.code === 'height-varied' && cl.evidenceComplete === true, '闭环视图');
var tool = V.toolBridge(VS, s);
check(tool.type === 'wb-open-tool' && tool.view === 'physics' && tool.id === 'graph', '工具桥保留 view 字段');
throws(function () { V.toolBridge({ definition: DEF, runner: RUNNER }, s); }, '未声明工具目标拒绝');
throws(function () { V.toolBridge({ definition: DEF, runner: RUNNER, view: { tool: { id: 'graph' } } }, s); }, '工具目标缺 view 抛错而不是静默丢失');
throws(function () { V.toolBridge({ definition: DEF, runner: RUNNER, view: { tool: { id: 'graph', view: 'bogus' } } }, s); }, '非法 view 拒绝');
check(V.graph({ definition: DEF, runner: RUNNER }, s) === null, '未声明曲线的切片返回 null');

/* ---------- 6. mount：刷新恢复后继续同一会话 ---------- */
var mem = P.memoryStorage(), mstore = P.createStore(mem, P.storageKey(DEF));
var mk = K.mount(SLICE, { store: mstore, now: now });
throws(function () { mk.predict({ metricId: 'fall.time', value: 1, rationale: 'x' }); }, '无会话时操作报错');
mk.reset(); mk.predict({ metricId: 'fall.time', value: 1.01, rationale: 'h=5' }); mk.dispatch({ type: 'fall/set-height', payload: { h: 5 } }); mk.run(); mk.observe(); mk.save();
var mk2 = K.mount(SLICE, { store: mstore, now: now });
check(mk2.restore() && mk2.session().observations.length === 1 && mk2.session().predictions[0].observationId === 'o1', '刷新后从同一存储键恢复会话');
mk2.clear(); check(mk2.session() === null && mem.getItem(P.storageKey(DEF)) === null, 'clear 清空会话与存储');
var mk3 = K.mount(SLICE, { store: mstore, now: now, session: K.createSession(SLICE, { now: now }) });
check(mk3.session().schema === 'lab/session/v2', '可注入已有会话');
var withEnv = K.mount({ definition: DEF, runner: { VERSION: 'kinematics-1.0.0', apply: RUNNER.apply, run: function (st, env) { return { engineVersion: 'kinematics-1.0.0', status: env && env.ok ? 'ok' : 'invalid', observationEligible: !!(env && env.ok), metrics: [{ id: 'fall.time', value: 1, unit: 's' }], diagnostics: [] }; } } }, { env: { ok: true }, session: K.createSession(SLICE, { now: now }) });
check(withEnv.run().result.status === 'ok', 'mount 透传 env 给 runner');
withEnv.slice().env.ok = false; check(withEnv.run().result.status === 'invalid', 'env 变化影响运行');

console.log(JSON.stringify({ pass: pass, fail: failures.length, failures: failures, kernel: K.VERSION }, null, 2));
process.exitCode = failures.length ? 1 : 0;
