/* test-mechanics-b3.cjs — 力学·运动学第三批切片（WL-06 力的合成 / WL-07 牛顿第二定律 / WL-08 超重与失重）端到端测试
 * 运行：node zones/lab/slices/test-mechanics-b3.cjs   输出 JSON，失败 exit 1。
 */
'use strict';
var K = require('../lab-kernel/lab-kernel.js'), KP = require('../lab-kernel/lab-kernel-persistence.js'), V = require('../lab-kernel/lab-kernel-views.js');
var Force = require('./wl-force-composition.js'), Newton = require('./wl-newton-second.js'), Over = require('./wl-overweight.js');
var pass = 0, failures = [];
function check(ok, name) { if (ok) pass++; else failures.push(name); }
function throws(fn, name, re) { try { fn(); failures.push(name + '：未抛错'); } catch (e) { if (re && !re.test(e.message)) failures.push(name + '：错误信息不符：' + e.message); else pass++; } }
function metric(obs, id) { var m = obs.metrics.filter(function (x) { return x.id === id; })[0]; return m ? m.value : NaN; }
var clock = 1700000000000, now = function () { return ++clock; };

/* ---------- 0. 三切片合法性与证据边界 ---------- */
[[Force, 'wl-force-composition'], [Newton, 'wl-newton-second'], [Over, 'wl-overweight']].forEach(function (pair) {
  var S = pair[0], n = pair[1];
  check(K.validateSlice(S).ok, '切片合法：' + n + ' ' + JSON.stringify(K.validateSlice(S).errors));
  check(S.definition.evidence.grade === 'B' && S.definition.evidence.kind === 'simulation' && S.definition.evidence.masteryEligible === false, 'B 类证据边界写进定义：' + n);
  check(S.definition.steps.length === 5 && S.definition.steps.map(function (s) { return s.phase; }).join(',') === 'orient,predict,operate,observe,explain', '五步相位顺序正确：' + n);
  check(/^wb-lab-slice-[a-z0-9-]+-v1$/.test(S.definition.persistence.key) && KP.storageKey(S.definition) === S.definition.persistence.key, '独立存储键命名合法：' + n);
});

/* ---------- 1. WL-06 两个互成角度的力的合成 ---------- */
check(Math.abs(Force.resultant(3, 4, 90) - 5) < 1e-9 && Math.abs(Force.resultant(3, 4, 0) - 7) < 1e-9 && Math.abs(Force.resultant(3, 4, 180) - 1) < 1e-9, 'WL-06 模型：90°→5 N、0°→7 N、180°→1 N');
check(Math.abs(Force.alphaDeg(3, 4, 90) - 53.13010235) < 1e-6 && Math.abs(Force.alphaDeg(3, 4, 0)) < 1e-9, 'WL-06 模型：α(90°)=53.13°、α(0°)=0°');
var storeF = KP.createStore(KP.memoryStorage(), KP.storageKey(Force.definition));
var force = K.mount(Force, { store: storeF, now: now }); force.reset();
check(force.run().result.status === 'not-chosen' && force.session().pendingRun.result.observationEligible === false, 'WL-06：未选夹角时运行不可观测');
throws(function () { force.observe(); }, 'WL-06：未选夹角不能记录观测');
throws(function () { force.dispatch({ type: 'force/set-theta', payload: { theta: 45 } }); }, 'WL-06：非列表角 45° 拒绝', /只允许 0 \/ 30 \/ 60 \/ 90 \/ 120 \/ 180°/);
throws(function () { force.dispatch({ type: 'force/set-theta', payload: { theta: 90.5 } }); }, 'WL-06：非整数角拒绝', /整数/);
throws(function () { force.dispatch({ type: 'force/nope', payload: {} }); }, 'WL-06：未声明动作拒绝');
force.dispatch({ type: 'force/set-theta', payload: { theta: 90 } });
check(force.session().state.chosen === true && force.session().state.theta === 90, 'WL-06：选 90° 后 chosen=true');
throws(function () { force.predict({ metricId: 'force.scalarSum', value: 7, rationale: 'x' }); }, 'WL-06：代数和读数不开放预测', /不开放预测/);
force.predict({ metricId: 'force.resultant', value: 5.0, rationale: '勾股 3-4-5' });
force.run(); var f1 = force.observe().observation;
check(Math.abs(metric(f1, 'force.resultant') - 5) < 1e-9 && Math.abs(metric(f1, 'force.alpha') - 53.13010235) < 1e-6 && Math.abs(metric(f1, 'force.scalarSum') - 7) < 1e-9, 'WL-06：90° 时 F=5.00 N、α=53.13°、代数和 7.0 N');
check(force.session().predictions[0].hit === true, 'WL-06：合力预测命中');
force.predict({ metricId: 'force.alpha', value: 53.1, rationale: 'tanα=4/3' });
force.run(); var f2 = force.observe().observation;
check(force.session().predictions[1].hit === true && force.session().observations.length === 2, 'WL-06：方向预测命中，共 2 组观测');
force.explain({ text: '两力垂直时用勾股定理得 5.00 N，比代数和 7.0 N 小：合力不是分力大小直接相加。', observationIds: ['o1', 'o2'] });
var fc = force.complete();
check(fc.closure.verdict.code === 'right-angle' && fc.closure.verdict.pass === true, 'WL-06：90° 闭环判定 right-angle');
check(force.toLabDone().value.closureVerdict === 'right-angle' && force.toLabDone().value.masteryEligible === false, 'WL-06：lab_done 带闭环判定且不计掌握');
force.save();
var forceB = K.mount(Force, { store: storeF, now: now });
check(forceB.restore() && forceB.session().observations.length === 2 && forceB.session().state.theta === 90 && forceB.session().closure.verdict.code === 'right-angle', 'WL-06：刷新后恢复观测、夹角与闭环判定');
check(V.toolBridge(Force, forceB.session()).view === 'physics', 'WL-06：工具桥 view=physics');
var fg = V.graph(Force, forceB.session());
check(fg.points.length === 2 && fg.points[0].x === 90, 'WL-06：曲线视图横轴为夹角 θ（90°）');
/* 同向 / 反向 / 一般角分支 */
var f0 = K.mount(Force, { now: now }); f0.reset(); f0.dispatch({ type: 'force/set-theta', payload: { theta: 0 } });
f0.predict({ metricId: 'force.resultant', value: 7, rationale: '同向相加' }); f0.run(); f0.observe();
f0.predict({ metricId: 'force.alpha', value: 0, rationale: '同向 α=0' }); f0.run(); f0.observe();
f0.explain({ text: '两力同向时合力最大，等于两力大小之和 7.0 N。', observationIds: ['o1', 'o2'] });
check(f0.complete().closure.verdict.code === 'same-direction' && f0.session().closure.verdict.pass === true, 'WL-06：0° 闭环判定 same-direction');
var f180 = K.mount(Force, { now: now }); f180.reset(); f180.dispatch({ type: 'force/set-theta', payload: { theta: 180 } });
f180.predict({ metricId: 'force.resultant', value: 1, rationale: '反向相减' }); f180.run(); f180.observe();
f180.predict({ metricId: 'force.alpha', value: 180, rationale: '反向 α=180°' }); f180.run(); f180.observe();
f180.explain({ text: '两力反向时合力最小，大小等于两力之差 1.0 N，方向与较大的 F2 相同。', observationIds: ['o1', 'o2'] });
check(f180.complete().closure.verdict.code === 'opposite-direction' && f180.session().closure.verdict.pass === true, 'WL-06：180° 闭环判定 opposite-direction');
var f60 = K.mount(Force, { now: now }); f60.reset(); f60.dispatch({ type: 'force/set-theta', payload: { theta: 60 } });
var r60 = f60.run().result;
check(Math.abs(metric({ metrics: r60.metrics }, 'force.resultant') - Math.sqrt(37)) < 1e-9 && Math.abs(metric({ metrics: r60.metrics }, 'force.alpha') - 34.715) < 0.01, 'WL-06：60° 时 F=√37≈6.083 N、α≈34.72°');
f60.predict({ metricId: 'force.resultant', value: 6.08, rationale: '余弦定理' }); f60.observe();
f60.predict({ metricId: 'force.alpha', value: 34.7, rationale: 'tanα=4sin60/(3+4cos60)' }); f60.run(); f60.observe();
f60.explain({ text: '60° 时用余弦定理得合力约 6.08 N，介于最小值 1.0 N 与最大值 7.0 N 之间。', observationIds: ['o1', 'o2'] });
check(f60.complete().closure.verdict.code === 'parallelogram' && f60.session().closure.verdict.pass === true, 'WL-06：60° 闭环判定 parallelogram');

/* ---------- 2. WL-07 探究加速度与力、质量的关系 ---------- */
check(Math.abs(Newton.accel(0.8, 1.0) - 0.8) < 1e-9 && Math.abs(Newton.accel(0.8, 0.5) - 1.6) < 1e-9 && Newton.accel(0, 1) === 0, 'WL-07 模型：a=F/m（0.8/1.0→0.8；0.8/0.5→1.6；F=0→0）');
var storeN = KP.createStore(KP.memoryStorage(), KP.storageKey(Newton.definition));
var newton = K.mount(Newton, { store: storeN, now: now }); newton.reset();
check(newton.run().result.status === 'not-set' && newton.session().pendingRun.result.observationEligible === false, 'WL-07：未设参数时运行不可观测');
throws(function () { newton.observe(); }, 'WL-07：未设参数不能记录观测');
throws(function () { newton.dispatch({ type: 'newton/set-force', payload: { F: 0.3 } }); }, 'WL-07：拉力非档位 0.3 N 拒绝', /只允许 0 \/ 0.2/);
throws(function () { newton.dispatch({ type: 'newton/set-mass', payload: { m: 3 } }); }, 'WL-07：质量 3 kg 拒绝', /0.5 \/ 1.0 \/ 2.0/);
throws(function () { newton.dispatch({ type: 'newton/nope', payload: {} }); }, 'WL-07：未声明动作拒绝');
newton.dispatch({ type: 'newton/set-force', payload: { F: 0.8 } });
check(newton.session().state.set === true && newton.session().state.F === 0.8, 'WL-07：设拉力 0.8 N 后 set=true');
throws(function () { newton.predict({ metricId: 'newton.force', value: 0.8, rationale: 'x' }); }, 'WL-07：拉力读数不开放预测', /不开放预测/);
newton.predict({ metricId: 'newton.accel', value: 0.8, rationale: 'a=F/m=0.8/1.0' });
newton.run(); var n1 = newton.observe().observation;
check(Math.abs(metric(n1, 'newton.accel') - 0.8) < 1e-9 && Math.abs(metric(n1, 'newton.force') - 0.8) < 1e-9 && Math.abs(metric(n1, 'newton.mass') - 1.0) < 1e-9, 'WL-07：F=0.8 N、m=1.0 kg 时 a=0.800 m/s²');
check(newton.session().predictions[0].hit === true, 'WL-07：加速度预测命中');
newton.dispatch({ type: 'newton/set-mass', payload: { m: 0.5 } });
check(newton.session().pendingRun === null && newton.session().state.m === 0.5, 'WL-07：改质量后旧运行失效');
newton.predict({ metricId: 'newton.accel', value: 1.6, rationale: 'F 不变 m 减半 a 加倍' });
newton.run(); var n2 = newton.observe().observation;
check(Math.abs(metric(n2, 'newton.accel') - 1.6) < 1e-9 && newton.session().predictions[1].hit === true && newton.session().observations.length === 2, 'WL-07：m=0.5 kg 时 a=1.600 m/s²，预测命中，共 2 组观测');
newton.explain({ text: '拉力 0.8 N 不变，质量从 1.0 kg 减到 0.5 kg，加速度从 0.80 变为 1.60 m/s²：F 一定时 a 与 m 成反比。', observationIds: ['o1', 'o2'] });
var nc = newton.complete();
check(nc.closure.verdict.code === 'newton-second' && nc.closure.verdict.pass === true, 'WL-07：闭环判定 newton-second');
check(newton.toLabDone().value.closureVerdict === 'newton-second' && newton.toLabDone().value.masteryEligible === false, 'WL-07：lab_done 带闭环判定且不计掌握');
newton.save();
var newtonB = K.mount(Newton, { store: storeN, now: now });
check(newtonB.restore() && newtonB.session().observations.length === 2 && newtonB.session().state.m === 0.5 && newtonB.session().closure.verdict.code === 'newton-second', 'WL-07：刷新后恢复观测、质量与闭环判定');
check(V.toolBridge(Newton, newtonB.session()).view === 'physics' && V.graph(Newton, newtonB.session()).points.length === 2, 'WL-07：工具桥 view=physics、曲线视图 2 个点');
/* F=0 分支：no-force（pass=false，证据齐备仍可完成） */
var nZero = K.mount(Newton, { now: now }); nZero.reset(); nZero.dispatch({ type: 'newton/set-force', payload: { F: 0 } });
nZero.predict({ metricId: 'newton.accel', value: 0, rationale: 'F=0 → a=0' }); nZero.run(); nZero.observe();
nZero.dispatch({ type: 'newton/set-mass', payload: { m: 2.0 } });
nZero.predict({ metricId: 'newton.accel', value: 0, rationale: 'F=0 → a=0 与 m 无关' }); nZero.run(); nZero.observe();
nZero.explain({ text: '拉力为 0 时无论质量多大加速度都为 0：没有合外力就没有加速度。', observationIds: ['o1', 'o2'] });
check(nZero.complete().closure.verdict.code === 'no-force' && nZero.session().closure.verdict.pass === false, 'WL-07：F=0 判 no-force（pass=false），证据齐备仍可完成');
var nMax = K.mount(Newton, { now: now }); nMax.reset(); nMax.dispatch({ type: 'newton/set-force', payload: { F: 1.2 } }); nMax.dispatch({ type: 'newton/set-mass', payload: { m: 2.0 } });
check(Math.abs(metric({ metrics: nMax.run().result.metrics }, 'newton.accel') - 0.6) < 1e-9, 'WL-07：F=1.2 N、m=2.0 kg 时 a=0.600 m/s²');

/* ---------- 3. WL-08 超重与失重 ---------- */
check(Math.abs(Over.apparent({ mode: 'rest', a: 3 }) - 490) < 1e-9 && Math.abs(Over.apparent({ mode: 'up-accel', a: 2 }) - 590) < 1e-9 && Math.abs(Over.apparent({ mode: 'down-accel', a: 2 }) - 390) < 1e-9, 'WL-08 模型：视重 N（静止 490 / 向上加速 590 / 向下加速 390 N）');
check(Over.effA({ mode: 'down-accel', a: 3 }) === -3 && Over.effA({ mode: 'rest', a: 4 }) === 0, 'WL-08 模型：等效向上加速度（下加为负、静止为 0）');
var storeO = KP.createStore(KP.memoryStorage(), KP.storageKey(Over.definition));
var over = K.mount(Over, { store: storeO, now: now }); over.reset();
check(over.run().result.status === 'not-set' && over.session().pendingRun.result.observationEligible === false, 'WL-08：未选电梯状态时运行不可观测');
throws(function () { over.observe(); }, 'WL-08：未选状态不能记录观测');
throws(function () { over.dispatch({ type: 'elevator/set-mode', payload: { mode: 'flying' } }); }, 'WL-08：非法状态拒绝', /rest \/ up-accel \/ down-accel/);
throws(function () { over.dispatch({ type: 'elevator/set-a', payload: { a: 2.5 } }); }, 'WL-08：非整数加速度拒绝', /整数/);
throws(function () { over.dispatch({ type: 'elevator/set-a', payload: { a: 5 } }); }, 'WL-08：a=5 越界拒绝', /0 \/ 1 \/ 2 \/ 3 \/ 4/);
throws(function () { over.dispatch({ type: 'elevator/nope', payload: {} }); }, 'WL-08：未声明动作拒绝');
over.dispatch({ type: 'elevator/set-mode', payload: { mode: 'up-accel' } });
throws(function () { over.predict({ metricId: 'elevator.realWeight', value: 490, rationale: 'x' }); }, 'WL-08：实重读数不开放预测', /不开放预测/);
over.predict({ metricId: 'elevator.apparentWeight', value: 590, rationale: 'N=m(g+a)=50×11.8' });
over.run(); var o1 = over.observe().observation;
check(Math.abs(metric(o1, 'elevator.apparentWeight') - 590) < 1e-9 && Math.abs(metric(o1, 'elevator.realWeight') - 490) < 1e-9 && Math.abs(metric(o1, 'elevator.netForce') - 100) < 1e-9, 'WL-08：向上加速 a=2 时 N=590 N、mg=490 N、ma=100 N');
check(over.session().predictions[0].hit === true, 'WL-08：视重预测命中');
over.dispatch({ type: 'elevator/set-mode', payload: { mode: 'down-accel' } });
check(over.session().pendingRun === null && over.session().state.mode === 'down-accel', 'WL-08：改电梯状态后旧运行失效');
over.predict({ metricId: 'elevator.apparentWeight', value: 390, rationale: 'N=m(g−a)=50×7.8' });
over.run(); var o2 = over.observe().observation;
check(Math.abs(metric(o2, 'elevator.apparentWeight') - 390) < 1e-9 && over.session().predictions[1].hit === true && over.session().observations.length === 2, 'WL-08：向下加速 a=2 时 N=390 N，预测命中，共 2 组观测');
over.explain({ text: '向上加速时 N=590 N 大于实重 490 N（超重），向下加速时 N=390 N 小于实重（失重）：取决于加速度方向。', observationIds: ['o1', 'o2'] });
var oc = over.complete();
check(oc.closure.verdict.code === 'weightless' && oc.closure.verdict.pass === true, 'WL-08：向下加速闭环判定 weightless');
check(over.toLabDone().value.closureVerdict === 'weightless' && over.toLabDone().value.masteryEligible === false, 'WL-08：lab_done 带闭环判定且不计掌握');
over.save();
var overB = K.mount(Over, { store: storeO, now: now });
check(overB.restore() && overB.session().observations.length === 2 && overB.session().state.mode === 'down-accel' && overB.session().closure.verdict.code === 'weightless', 'WL-08：刷新后恢复观测、状态与闭环判定');
check(V.toolBridge(Over, overB.session()).view === 'physics', 'WL-08：工具桥 view=physics');
var og = V.graph(Over, overB.session());
check(og.points.length === 2 && og.points[0].x === 2 && og.points[1].x === -2, 'WL-08：曲线视图横轴为等效向上加速度（+2、−2）');
/* 超重分支 */
var oUp = K.mount(Over, { now: now }); oUp.reset(); oUp.dispatch({ type: 'elevator/set-mode', payload: { mode: 'up-accel' } }); oUp.dispatch({ type: 'elevator/set-a', payload: { a: 3 } });
check(Math.abs(metric({ metrics: oUp.run().result.metrics }, 'elevator.apparentWeight') - 640) < 1e-9, 'WL-08：向上加速 a=3 时 N=640 N');
oUp.predict({ metricId: 'elevator.apparentWeight', value: 640, rationale: '50×(9.8+3)' }); oUp.observe();
oUp.dispatch({ type: 'elevator/set-a', payload: { a: 4 } });
oUp.predict({ metricId: 'elevator.apparentWeight', value: 690, rationale: '50×(9.8+4)' }); oUp.run(); oUp.observe();
oUp.explain({ text: '向上加速且 a 越大，视重 N=m(g+a) 越大（640 N、690 N 都大于 490 N），都是超重。', observationIds: ['o1', 'o2'] });
check(oUp.complete().closure.verdict.code === 'overweight' && oUp.session().closure.verdict.pass === true, 'WL-08：向上加速闭环判定 overweight');
/* 平衡分支（a=0） */
var oBal = K.mount(Over, { now: now }); oBal.reset(); oBal.dispatch({ type: 'elevator/set-mode', payload: { mode: 'rest' } });
oBal.predict({ metricId: 'elevator.apparentWeight', value: 490, rationale: 'N=mg' }); oBal.run(); oBal.observe();
oBal.dispatch({ type: 'elevator/set-mode', payload: { mode: 'up-accel' } }); oBal.dispatch({ type: 'elevator/set-a', payload: { a: 0 } });
oBal.predict({ metricId: 'elevator.apparentWeight', value: 490, rationale: 'a=0 → N=mg' }); oBal.run(); oBal.observe();
oBal.explain({ text: '静止或加速度为 0（匀速）时 N=mg=490 N，不超重也不失重。', observationIds: ['o1', 'o2'] });
check(oBal.complete().closure.verdict.code === 'balanced' && oBal.session().closure.verdict.pass === true, 'WL-08：a=0 闭环判定 balanced');

if (failures.length) {
  console.error('lab-mechanics-b3：PASS ' + pass + ' / FAIL ' + failures.length);
  failures.forEach(function (f) { console.error(' - ' + f); });
  process.exit(1);
}
console.log(JSON.stringify({ pass: pass, fail: 0, failures: [], suite: 'lab-mechanics-b3', slices: ['wl-force-composition', 'wl-newton-second', 'wl-overweight'] }, null, 2));