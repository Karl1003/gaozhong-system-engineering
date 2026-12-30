/* test-mechanics-b5.cjs — 力学·运动学第五批切片（WL-16 验证动量守恒 / WL-17 用单摆测 g）端到端测试
 * 运行：node zones/lab/slices/test-mechanics-b5.cjs   输出 JSON，失败 exit 1。
 */
'use strict';
var K = require('../lab-kernel/lab-kernel.js'), KP = require('../lab-kernel/lab-kernel-persistence.js'), V = require('../lab-kernel/lab-kernel-views.js');
var Mom = require('./wl-momentum-conservation.js'), Pend = require('./wl-pendulum-g.js');
var pass = 0, failures = [];
function check(ok, name) { if (ok) pass++; else failures.push(name); }
function throws(fn, name, re) { try { fn(); failures.push(name + '：未抛错'); } catch (e) { if (re && !re.test(e.message)) failures.push(name + '：错误信息不符：' + e.message); else pass++; } }
function metric(obs, id) { var m = obs.metrics.filter(function (x) { return x.id === id; })[0]; return m ? m.value : NaN; }
function near(a, b, eps) { return Math.abs(a - b) <= (eps || 1e-9); }
var clock = 1700000000000, now = function () { return ++clock; };

/* ---------- 0. 切片合法性与证据边界 ---------- */
[[Mom, 'wl-momentum-conservation'], [Pend, 'wl-pendulum-g']].forEach(function (pair) {
  var S = pair[0], n = pair[1];
  check(K.validateSlice(S).ok, '切片合法：' + n + ' ' + JSON.stringify(K.validateSlice(S).errors));
  check(S.definition.evidence.grade === 'B' && S.definition.evidence.kind === 'simulation' && S.definition.evidence.masteryEligible === false, 'B 类证据边界写进定义：' + n);
  check(S.definition.steps.length === 5 && S.definition.steps.map(function (s) { return s.phase; }).join(',') === 'orient,predict,operate,observe,explain', '五步相位顺序正确：' + n);
  check(/^wb-lab-slice-[a-z0-9-]+-v1$/.test(S.definition.persistence.key) && KP.storageKey(S.definition) === S.definition.persistence.key, '独立存储键命名合法：' + n);
});

/* ---------- 1. WL-16 验证动量守恒定律 ---------- */
check(near(Mom.before(0.30, 0.60), 0.18, 1e-9) && near(Mom.before(0.40, 0.80), 0.32, 1e-9), 'WL-16 模型：p前=m1v1（0.30×0.60=0.18、0.40×0.80=0.32）');
var sv = Mom.afterVelocities(0.30, 0.20, 0.60, 'stick', 0);
check(near(sv.va, 0.36, 1e-9) && near(sv.vb, 0.36, 1e-9), 'WL-16 模型：粘合碰后 vA\'=vB\'=m1v1/(m1+m2)=0.36 m/s');
var ev = Mom.afterVelocities(0.30, 0.20, 0.60, 'elastic', 0);
check(near(ev.va, 0.12, 1e-9) && near(ev.vb, 0.72, 1e-9), 'WL-16 模型：弹性碰后 vA\'=(m1−m2)/(m1+m2)v1=0.12、vB\'=2m1/(m1+m2)v1=0.72 m/s');
check(near(Mom.after(0.30, 0.20, 0.60, 'stick', 0) - 0.18, 0, 1e-9) && near(Mom.after(0.30, 0.20, 0.60, 'elastic', 0) - 0.18, 0, 1e-9), 'WL-16 模型：两种碰撞理想时 p后=p前=0.18 kg·m/s');
check(near(Mom.after(0.30, 0.20, 0.60, 'stick', 0.10) - 0.162, 0, 1e-9) && near(Mom.after(0.30, 0.20, 0.60, 'elastic', 0.03) - 0.1746, 0, 1e-9), 'WL-16 模型：p后=m1v1(1−f)（f=10%→0.162；f=3%→0.1746）');
var storeM = KP.createStore(KP.memoryStorage(), KP.storageKey(Mom.definition));
var mom = K.mount(Mom, { store: storeM, now: now }); mom.reset();
check(mom.run().result.status === 'not-set' && mom.session().pendingRun.result.observationEligible === false, 'WL-16：未设参数时运行不可观测');
throws(function () { mom.observe(); }, 'WL-16：未设参数不能记录观测');
throws(function () { mom.dispatch({ type: 'momentum/set-m1', payload: { m1: 0.25 } }); }, 'WL-16：非档位质量 m1=0.25 kg 拒绝', /只允许 0\.20/);
throws(function () { mom.dispatch({ type: 'momentum/set-m2', payload: { m2: 0.15 } }); }, 'WL-16：非档位质量 m2=0.15 kg 拒绝', /只允许 0\.10/);
throws(function () { mom.dispatch({ type: 'momentum/set-v1', payload: { v1: 0.50 } }); }, 'WL-16：非档位速度 v1=0.50 m/s 拒绝', /只允许 0\.40/);
throws(function () { mom.dispatch({ type: 'momentum/set-mode', payload: { mode: 'bounce' } }); }, 'WL-16：非法碰撞类型拒绝', /stick \/ elastic/);
throws(function () { mom.dispatch({ type: 'momentum/set-loss', payload: { loss: 0.05 } }); }, 'WL-16：非档位阻力损失档拒绝', /只允许 0 \/ 0\.03/);
throws(function () { mom.dispatch({ type: 'momentum/nope', payload: {} }); }, 'WL-16：未声明动作拒绝');
mom.dispatch({ type: 'momentum/set-m1', payload: { m1: 0.30 } });
check(mom.session().state.set === true && mom.session().state.m1 === 0.3, 'WL-16：设 m1=0.30 kg 后 set=true');
throws(function () { mom.predict({ metricId: 'momentum.relError', value: 0, rationale: 'x' }); }, 'WL-16：相对误差读数不开放预测', /不开放预测/);
mom.predict({ metricId: 'momentum.before', value: 0.18, rationale: 'p前=m1v1=0.30×0.60' });
mom.run(); var m1 = mom.observe().observation;
check(near(metric(m1, 'momentum.before'), 0.18, 1e-9) && near(metric(m1, 'momentum.after'), 0.18, 1e-9) && near(metric(m1, 'momentum.va'), 0.36, 1e-9) && near(metric(m1, 'momentum.vb'), 0.36, 1e-9) && near(metric(m1, 'momentum.relError'), 0, 1e-9), 'WL-16：默认 m1=0.30、m2=0.20、v1=0.60、粘合时 p前=0.180、p后=0.180、vA\'=vB\'=0.36、误差 0%');
check(mom.session().predictions[0].hit === true, 'WL-16：碰前动量预测命中');
mom.predict({ metricId: 'momentum.after', value: 0.18, rationale: 'p后=p前=0.18' });
mom.run(); mom.observe();
check(mom.session().predictions[1].hit === true && mom.session().observations.length === 2, 'WL-16：碰后动量预测命中，共 2 组观测');
mom.explain({ text: 'm1=0.30 kg、m2=0.20 kg、v1=0.60 m/s 粘合碰撞：p前=0.180 kg·m/s，p后=0.180 kg·m/s，误差 0%，总动量守恒。', observationIds: ['o1', 'o2'] });
check(mom.complete().closure.verdict.code === 'stick-ok' && mom.session().closure.verdict.pass === true, 'WL-16：粘合碰撞闭环判定 stick-ok');
check(mom.toLabDone().value.closureVerdict === 'stick-ok' && mom.toLabDone().value.masteryEligible === false, 'WL-16：lab_done 带闭环判定且不计掌握');
mom.save();
var momB = K.mount(Mom, { store: storeM, now: now });
check(momB.restore() && momB.session().observations.length === 2 && momB.session().state.m1 === 0.3 && momB.session().closure.verdict.code === 'stick-ok', 'WL-16：刷新后恢复观测、m1 与闭环判定');
check(V.toolBridge(Mom, momB.session()).view === 'physics', 'WL-16：工具桥 view=physics');
var mg = V.graph(Mom, momB.session());
check(mg.points.length === 2 && near(mg.points[0].x, 0.6, 1e-9), 'WL-16：曲线视图横轴为碰前速度 v1（0.6 m/s）');
/* 弹性碰撞分支 + 预测不命中仍可完成 */
var elast = K.mount(Mom, { now: now }); elast.reset();
elast.dispatch({ type: 'momentum/set-mode', payload: { mode: 'elastic' } });
elast.predict({ metricId: 'momentum.va', value: 0.50, rationale: '故意猜错' });
elast.run(); var e1 = elast.observe().observation;
check(near(metric(e1, 'momentum.va'), 0.12, 1e-9) && near(metric(e1, 'momentum.vb'), 0.72, 1e-9) && near(metric(e1, 'momentum.after'), 0.18, 1e-9), 'WL-16：弹性碰撞 m1=0.30、m2=0.20、v1=0.60 时 vA\'=0.12、vB\'=0.72、p后=0.180 kg·m/s');
check(elast.session().predictions[0].hit === false, 'WL-16：预测 0.50 不命中（实际 0.12）');
elast.predict({ metricId: 'momentum.before', value: 0.18, rationale: 'p前=0.30×0.60' });
elast.run(); elast.observe();
elast.explain({ text: '弹性碰撞分开：vA\'=0.12 m/s、vB\'=0.72 m/s，p后=0.30×0.12+0.20×0.72=0.180 kg·m/s=p前。', observationIds: ['o1', 'o2'] });
check(elast.complete().closure.verdict.code === 'elastic-ok' && elast.session().closure.verdict.pass === true, 'WL-16：弹性碰撞闭环判定 elastic-ok（预测不命中仍可完成）');
/* 阻力损失 10% 偏差分支 */
var dev = K.mount(Mom, { now: now }); dev.reset();
dev.dispatch({ type: 'momentum/set-loss', payload: { loss: 0.10 } });
var dv = dev.run().result;
check(near(metric({ metrics: dv.metrics }, 'momentum.after'), 0.162, 1e-9) && near(metric({ metrics: dv.metrics }, 'momentum.relError'), 10, 1e-9), 'WL-16：阻力损失 10% 时 p后=0.162 kg·m/s、相对误差 10%');
var dev2 = K.mount(Mom, { now: now }); dev2.reset(); dev2.dispatch({ type: 'momentum/set-loss', payload: { loss: 0.10 } });
dev2.predict({ metricId: 'momentum.before', value: 0.18, rationale: 'p前=0.18' }); dev2.run(); dev2.observe();
dev2.predict({ metricId: 'momentum.after', value: 0.162, rationale: 'p后=0.18×0.9' }); dev2.run(); dev2.observe();
dev2.explain({ text: '阻力损失 10% 时 p后=0.162 kg·m/s 比 p前 少 10%，误差超过 5%，不能据此验证动量守恒。', observationIds: ['o1', 'o2'] });
var dvClose = dev2.complete().closure.verdict;
check(dvClose.code === 'momentum-deviation' && dvClose.pass === false, 'WL-16：阻力损失 10% 闭环判定 momentum-deviation（不通过）');
/* 极端档位 */
var mMax = K.mount(Mom, { now: now }); mMax.reset();
mMax.dispatch({ type: 'momentum/set-m1', payload: { m1: 0.40 } }); mMax.dispatch({ type: 'momentum/set-m2', payload: { m2: 0.10 } }); mMax.dispatch({ type: 'momentum/set-v1', payload: { v1: 0.80 } });
var mm = mMax.run().result.metrics;
check(near(metric({ metrics: mm }, 'momentum.before'), 0.32, 1e-9) && near(metric({ metrics: mm }, 'momentum.after'), 0.32, 1e-9) && near(metric({ metrics: mm }, 'momentum.va'), 0.64, 1e-9), 'WL-16：最大档 m1=0.40、m2=0.10、v1=0.80 时 p前=p后=0.320、vA\'=vB\'=0.64 m/s');

/* ---------- 2. WL-17 用单摆测量重力加速度 ---------- */
check(near(Pend.period(0.80), 2 * Math.PI * Math.sqrt(0.80 / 9.8), 1e-9) && Math.abs(Pend.period(0.80) - 1.7952) < 0.001 && Math.abs(Pend.period(1.00) - 2.0071) < 0.001 && Math.abs(Pend.period(0.50) - 1.4192) < 0.001, 'WL-17 模型：T=2π√(L/g)（L=0.80→1.795 s、1.00→2.007 s、0.50→1.419 s）');
check(Math.abs(Pend.totalTime(0.80, 30, 0) - 53.8559) < 0.001 && Math.abs(Pend.totalTime(0.80, 30, 0.02) - 54.9330) < 0.001, 'WL-17 模型：总时间 t=nT(1+δ)（n=30、δ=0→53.86 s；δ=2%→54.93 s）');
check(Math.abs(Pend.measuredG(0.80, 30, 0) - 9.8) < 1e-9 && Math.abs(Pend.measuredG(0.80, 30, 0.02) - 9.4192) < 0.001 && Math.abs(Pend.measuredG(0.80, 30, 0.10) - 8.0992) < 0.001, 'WL-17 模型：g测=g₀/(1+δ)²（δ=0→9.80、2%→9.419、10%→8.099 m/s²）');
check(Math.abs(Pend.relError(0) - 0) < 1e-9 && Math.abs(Pend.relError(0.02) - 3.883) < 0.01 && Math.abs(Pend.relError(0.10) - 17.355) < 0.01, 'WL-17 模型：相对误差 δ=0→0%、2%→3.88%、10%→17.36%');
var storeP = KP.createStore(KP.memoryStorage(), KP.storageKey(Pend.definition));
var pend = K.mount(Pend, { store: storeP, now: now }); pend.reset();
check(pend.run().result.status === 'not-set' && pend.session().pendingRun.result.observationEligible === false, 'WL-17：未设参数时运行不可观测');
throws(function () { pend.observe(); }, 'WL-17：未设参数不能记录观测');
throws(function () { pend.dispatch({ type: 'pendulum/set-length', payload: { L: 0.60 } }); }, 'WL-17：非档位摆长 0.60 m 拒绝', /只允许 0\.50/);
throws(function () { pend.dispatch({ type: 'pendulum/set-count', payload: { n: 25 } }); }, 'WL-17：非档位次数 25 拒绝', /只允许 20 \/ 30 \/ 40/);
throws(function () { pend.dispatch({ type: 'pendulum/set-count', payload: { n: 20.5 } }); }, 'WL-17：非整数次数 20.5 拒绝', /整数/);
throws(function () { pend.dispatch({ type: 'pendulum/set-error', payload: { err: 0.05 } }); }, 'WL-17：非档位误差档 0.05 拒绝', /只允许 0 \/ 0\.02/);
throws(function () { pend.dispatch({ type: 'pendulum/nope', payload: {} }); }, 'WL-17：未声明动作拒绝');
pend.dispatch({ type: 'pendulum/set-length', payload: { L: 0.80 } });
check(pend.session().state.set === true && pend.session().state.L === 0.8, 'WL-17：设摆长 0.80 m 后 set=true');
throws(function () { pend.predict({ metricId: 'pendulum.time', value: 53.86, rationale: 'x' }); }, 'WL-17：总时间读数不开放预测', /不开放预测/);
throws(function () { pend.predict({ metricId: 'pendulum.relError', value: 0, rationale: 'x' }); }, 'WL-17：相对误差读数不开放预测', /不开放预测/);
pend.predict({ metricId: 'pendulum.T', value: 1.795, rationale: 'T=2π√(0.8/9.8)' });
pend.run(); var p1 = pend.observe().observation;
check(Math.abs(metric(p1, 'pendulum.T') - 1.7952) < 0.001 && Math.abs(metric(p1, 'pendulum.time') - 53.8559) < 0.01 && Math.abs(metric(p1, 'pendulum.g') - 9.8) < 1e-9 && Math.abs(metric(p1, 'pendulum.relError')) < 1e-9, 'WL-17：L=0.80 m、n=30、δ=0 时 T=1.795 s、t=53.86 s、g=9.80 m/s²、误差 0%');
check(pend.session().predictions[0].hit === true, 'WL-17：周期预测命中');
pend.predict({ metricId: 'pendulum.g', value: 9.8, rationale: 'g=4π²L/T²=9.8' });
pend.run(); pend.observe();
check(pend.session().predictions[1].hit === true && pend.session().observations.length === 2, 'WL-17：g 预测命中，共 2 组观测');
pend.explain({ text: 'L=0.80 m、n=30 次全振动 t=53.86 s，T=1.795 s，g=4π²L/T²=9.80 m/s²，误差 0%，测得重力加速度。', observationIds: ['o1', 'o2'] });
check(pend.complete().closure.verdict.code === 'g-measured' && pend.session().closure.verdict.pass === true, 'WL-17：理想档闭环判定 g-measured');
check(pend.toLabDone().value.closureVerdict === 'g-measured' && pend.toLabDone().value.masteryEligible === false, 'WL-17：lab_done 带闭环判定且不计掌握');
pend.save();
var pendB = K.mount(Pend, { store: storeP, now: now });
check(pendB.restore() && pendB.session().observations.length === 2 && pendB.session().state.L === 0.8 && pendB.session().closure.verdict.code === 'g-measured', 'WL-17：刷新后恢复观测、摆长与闭环判定');
check(V.toolBridge(Pend, pendB.session()).view === 'physics', 'WL-17：工具桥 view=physics');
var pg = V.graph(Pend, pendB.session());
check(pg.points.length === 2 && near(pg.points[0].x, 0.8, 1e-9), 'WL-17：曲线视图横轴为摆长 L（0.8 m）');
/* 正常误差 2% 仍通过（g≈9.42、误差 3.88%） */
var tol = K.mount(Pend, { now: now }); tol.reset();
tol.dispatch({ type: 'pendulum/set-error', payload: { err: 0.02 } });
tol.predict({ metricId: 'pendulum.T', value: 1.795, rationale: 'T=2π√(L/g)' }); tol.run(); tol.observe();
tol.predict({ metricId: 'pendulum.g', value: 9.42, rationale: 'g测=4π²L/T测²' }); tol.run(); tol.observe();
tol.explain({ text: '计时误差 2% 时 T测 偏大，g测=9.42 m/s²，相对误差 3.88% 仍小于 5%，可认为测得重力加速度。', observationIds: ['o1', 'o2'] });
var tc = tol.complete().closure.verdict;
check(tc.code === 'g-measured' && tc.pass === true, 'WL-17：计时误差 2% 闭环判定 g-measured（误差 3.88% ≤ 5%）');
/* 误差 10% 偏差分支 */
var bad = K.mount(Pend, { now: now }); bad.reset();
bad.dispatch({ type: 'pendulum/set-error', payload: { err: 0.10 } });
bad.predict({ metricId: 'pendulum.g', value: 8.10, rationale: 'g测=9.8/1.1²' }); bad.run(); var b1 = bad.observe().observation;
check(Math.abs(metric(b1, 'pendulum.g') - 8.0992) < 0.001 && Math.abs(metric(b1, 'pendulum.relError') - 17.355) < 0.01, 'WL-17：误差 10% 时 g测=8.10 m/s²、相对误差 17.36%');
bad.predict({ metricId: 'pendulum.T', value: 1.795, rationale: 'T=2π√(L/g)' }); bad.run(); bad.observe();
bad.explain({ text: '计时误差 10% 时 g测=8.10 m/s²，相对误差 17.36% 超过 5%，不能作为测量结果。', observationIds: ['o1', 'o2'] });
var bc = bad.complete().closure.verdict;
check(bc.code === 'g-deviation' && bc.pass === false, 'WL-17：误差 10% 闭环判定 g-deviation（不通过）');
/* 极端档位 + 预测不命中仍可完成 */
var pMax = K.mount(Pend, { now: now }); pMax.reset();
pMax.dispatch({ type: 'pendulum/set-length', payload: { L: 1.00 } }); pMax.dispatch({ type: 'pendulum/set-count', payload: { n: 40 } });
pMax.predict({ metricId: 'pendulum.T', value: 1.500, rationale: '故意猜错' });
pMax.run(); var pm = pMax.observe().observation;
check(Math.abs(metric(pm, 'pendulum.T') - 2.0071) < 0.001 && Math.abs(metric(pm, 'pendulum.time') - 80.2836) < 0.01 && Math.abs(metric(pm, 'pendulum.g') - 9.8) < 1e-9 && pMax.session().predictions[0].hit === false, 'WL-17：L=1.00 m、n=40 时 T=2.007 s、t=80.28 s、g=9.80 m/s²；预测 1.500 不命中');
pMax.predict({ metricId: 'pendulum.g', value: 9.8, rationale: 'g=9.8' }); pMax.run(); pMax.observe();
pMax.explain({ text: 'L=1.00 m、n=40 次全振动 t=80.28 s，T=2.007 s，g=4π²L/T²=9.80 m/s²，预测不命中仍可完成。', observationIds: ['o1', 'o2'] });
check(pMax.complete().closure.verdict.code === 'g-measured', 'WL-17：预测不命中仍可完成并判定 g-measured');

var out = { suite: 'lab-mechanics-b5', pass: pass, fail: failures.length, failures: failures };
console.log(JSON.stringify(out, null, 2));
process.exit(failures.length ? 1 : 0);
