/* test-mechanics-b4.cjs — 力学·运动学第四批切片（WL-09 平抛 / WL-10 向心力 / WL-11 机械能守恒）端到端测试
 * 运行：node zones/lab/slices/test-mechanics-b4.cjs   输出 JSON，失败 exit 1。
 */
'use strict';
var K = require('../lab-kernel/lab-kernel.js'), KP = require('../lab-kernel/lab-kernel-persistence.js'), V = require('../lab-kernel/lab-kernel-views.js');
var Proj = require('./wl-projectile.js'), Circ = require('./wl-centripetal.js'), Mech = require('./wl-mechanical-energy.js');
var pass = 0, failures = [];
function check(ok, name) { if (ok) pass++; else failures.push(name); }
function throws(fn, name, re) { try { fn(); failures.push(name + '：未抛错'); } catch (e) { if (re && !re.test(e.message)) failures.push(name + '：错误信息不符：' + e.message); else pass++; } }
function metric(obs, id) { var m = obs.metrics.filter(function (x) { return x.id === id; })[0]; return m ? m.value : NaN; }
var clock = 1700000000000, now = function () { return ++clock; };

/* ---------- 0. 三切片合法性与证据边界 ---------- */
[[Proj, 'wl-projectile'], [Circ, 'wl-centripetal'], [Mech, 'wl-mechanical-energy']].forEach(function (pair) {
  var S = pair[0], n = pair[1];
  check(K.validateSlice(S).ok, '切片合法：' + n + ' ' + JSON.stringify(K.validateSlice(S).errors));
  check(S.definition.evidence.grade === 'B' && S.definition.evidence.kind === 'simulation' && S.definition.evidence.masteryEligible === false, 'B 类证据边界写进定义：' + n);
  check(S.definition.steps.length === 5 && S.definition.steps.map(function (s) { return s.phase; }).join(',') === 'orient,predict,operate,observe,explain', '五步相位顺序正确：' + n);
  check(/^wb-lab-slice-[a-z0-9-]+-v1$/.test(S.definition.persistence.key) && KP.storageKey(S.definition) === S.definition.persistence.key, '独立存储键命名合法：' + n);
});

/* ---------- 1. WL-09 探究平抛运动的特点 ---------- */
check(Math.abs(Proj.flightTime(0.20) - 0.2) < 1e-9 && Math.abs(Proj.flightTime(0.80) - 0.4) < 1e-9 && Math.abs(Proj.flightTime(1.80) - 0.6) < 1e-9, 'WL-09 模型：t=√(2h/g)（0.20→0.2 s、0.80→0.4 s、1.80→0.6 s）');
check(Math.abs(Proj.range(1.5, 0.80) - 0.6) < 1e-9 && Math.abs(Proj.range(2.0, 1.80) - 1.2) < 1e-9 && Math.abs(Proj.vy(0.80) - 4.0) < 1e-9, 'WL-09 模型：x=v₀t（1.5×0.4=0.6 m）、vy=gt（4.0 m/s）');
var storeP = KP.createStore(KP.memoryStorage(), KP.storageKey(Proj.definition));
var proj = K.mount(Proj, { store: storeP, now: now }); proj.reset();
check(proj.run().result.status === 'not-set' && proj.session().pendingRun.result.observationEligible === false, 'WL-09：未设高度/初速度时运行不可观测');
throws(function () { proj.observe(); }, 'WL-09：未设参数不能记录观测');
throws(function () { proj.dispatch({ type: 'proj/set-height', payload: { h: 0.3 } }); }, 'WL-09：非档位高度 0.3 m 拒绝', /只允许 0\.20/);
throws(function () { proj.dispatch({ type: 'proj/set-v0', payload: { v0: 3.0 } }); }, 'WL-09：非档位初速度 3.0 m/s 拒绝', /只允许 0\.5/);
throws(function () { proj.dispatch({ type: 'proj/set-compare', payload: { mode: 'x' } }); }, 'WL-09：非法对照方式拒绝', /freefall \/ none/);
throws(function () { proj.dispatch({ type: 'proj/nope', payload: {} }); }, 'WL-09：未声明动作拒绝');
proj.dispatch({ type: 'proj/set-height', payload: { h: 0.80 } });
check(proj.session().state.set === true && proj.session().state.h === 0.8, 'WL-09：设高度 0.80 m 后 set=true');
throws(function () { proj.predict({ metricId: 'proj.vx', value: 1.5, rationale: 'x' }); }, 'WL-09：水平分速度读数不开放预测', /不开放预测/);
proj.predict({ metricId: 'proj.t', value: 0.4, rationale: 't=√(2×0.8/10)' });
proj.run(); var p1 = proj.observe().observation;
check(Math.abs(metric(p1, 'proj.t') - 0.4) < 1e-9 && Math.abs(metric(p1, 'proj.x') - 0.6) < 1e-9 && Math.abs(metric(p1, 'proj.vy') - 4.0) < 1e-9 && Math.abs(metric(p1, 'proj.vx') - 1.5) < 1e-9, 'WL-09：h=0.80 m、v0=1.5 m/s 时 t=0.400 s、x=0.600 m、vy=4.00 m/s、vx=1.5 m/s');
check(proj.session().predictions[0].hit === true, 'WL-09：时间预测命中');
proj.predict({ metricId: 'proj.x', value: 0.6, rationale: 'x=v₀t=1.5×0.4' });
proj.run(); var p2 = proj.observe().observation;
check(proj.session().predictions[1].hit === true && proj.session().observations.length === 2, 'WL-09：射程预测命中，共 2 组观测');
proj.explain({ text: '同一高度平抛球与自由落体球同时落地；水平射程 x=v₀t=0.600 m，t 由高度决定、x 还随 v₀ 增大。', observationIds: ['o1', 'o2'] });
var pc = proj.complete();
check(pc.closure.verdict.code === 'same-time' && pc.closure.verdict.pass === true, 'WL-09：同时释放对照闭环判定 same-time');
check(proj.toLabDone().value.closureVerdict === 'same-time' && proj.toLabDone().value.masteryEligible === false, 'WL-09：lab_done 带闭环判定且不计掌握');
proj.save();
var projB = K.mount(Proj, { store: storeP, now: now });
check(projB.restore() && projB.session().observations.length === 2 && projB.session().state.h === 0.8 && projB.session().closure.verdict.code === 'same-time', 'WL-09：刷新后恢复观测、高度与闭环判定');
check(V.toolBridge(Proj, projB.session()).view === 'physics', 'WL-09：工具桥 view=physics');
var pg = V.graph(Proj, projB.session());
check(pg.points.length === 2 && Math.abs(pg.points[0].x - 0.4) < 1e-9, 'WL-09：曲线视图横轴为运动时间 t（0.4 s）');
/* 只研究平抛（无对照）分支 */
var pNone = K.mount(Proj, { now: now }); pNone.reset();
pNone.dispatch({ type: 'proj/set-height', payload: { h: 0.45 } }); pNone.dispatch({ type: 'proj/set-v0', payload: { v0: 1.0 } }); pNone.dispatch({ type: 'proj/set-compare', payload: { mode: 'none' } });
pNone.predict({ metricId: 'proj.t', value: 0.3, rationale: 't=√(2×0.45/10)' }); pNone.run(); pNone.observe();
pNone.predict({ metricId: 'proj.x', value: 0.3, rationale: 'x=1.0×0.3' }); pNone.run(); var pn2 = pNone.observe().observation;
check(Math.abs(metric(pn2, 'proj.vy') - 3.0) < 1e-9 && pNone.session().predictions[1].hit === true, 'WL-09：h=0.45 m 时 t=0.3 s、x=0.3 m、vy=3.0 m/s');
pNone.explain({ text: '无对照时只研究平抛：t=0.3 s、x=0.3 m、vy=3.0 m/s；水平位移等时间间隔相等说明水平匀速。', observationIds: ['o1', 'o2'] });
check(pNone.complete().closure.verdict.code === 'projectile-ok' && pNone.session().closure.verdict.pass === true, 'WL-09：无对照闭环判定 projectile-ok');
/* 极端档位 */
var pMax = K.mount(Proj, { now: now }); pMax.reset(); pMax.dispatch({ type: 'proj/set-height', payload: { h: 1.80 } }); pMax.dispatch({ type: 'proj/set-v0', payload: { v0: 2.0 } });
var pm = pMax.run().result;
check(Math.abs(metric({ metrics: pm.metrics }, 'proj.t') - 0.6) < 1e-9 && Math.abs(metric({ metrics: pm.metrics }, 'proj.x') - 1.2) < 1e-9 && Math.abs(metric({ metrics: pm.metrics }, 'proj.vy') - 6.0) < 1e-9, 'WL-09：最大档 h=1.80 m、v0=2.0 m/s 时 t=0.6 s、x=1.2 m、vy=6.0 m/s');

/* ---------- 2. WL-10 探究向心力大小的表达式 ---------- */
check(Math.abs(Circ.force(0.10, 0.20, 4) - 0.32) < 1e-9 && Math.abs(Circ.force(0.20, 0.30, 6) - 2.16) < 1e-9 && Math.abs(Circ.vlin(0.20, 4) - 0.8) < 1e-9 && Math.abs(Circ.accel(0.20, 4) - 3.2) < 1e-9, 'WL-10 模型：F=mω²r（0.1×16×0.2=0.32 N）、v=ωr=0.8 m/s、a=ω²r=3.2 m/s²');
var storeC = KP.createStore(KP.memoryStorage(), KP.storageKey(Circ.definition));
var circ = K.mount(Circ, { store: storeC, now: now }); circ.reset();
check(circ.run().result.status === 'not-set' && circ.session().pendingRun.result.observationEligible === false, 'WL-10：未设参数时运行不可观测');
throws(function () { circ.observe(); }, 'WL-10：未设参数不能记录观测');
throws(function () { circ.dispatch({ type: 'circ/set-mass', payload: { m: 0.15 } }); }, 'WL-10：非档位质量 0.15 kg 拒绝', /只允许 0\.05/);
throws(function () { circ.dispatch({ type: 'circ/set-radius', payload: { r: 0.25 } }); }, 'WL-10：非档位半径 0.25 m 拒绝', /只允许 0\.10/);
throws(function () { circ.dispatch({ type: 'circ/set-omega', payload: { omega: 3 } }); }, 'WL-10：非档位角速度 3 拒绝', /只允许 2 \/ 4 \/ 6/);
throws(function () { circ.dispatch({ type: 'circ/set-omega', payload: { omega: 4.5 } }); }, 'WL-10：非整数角速度拒绝', /整数/);
throws(function () { circ.dispatch({ type: 'circ/set-focus', payload: { focus: 'nope' } }); }, 'WL-10：非法研究关系拒绝', /omega-squared/);
throws(function () { circ.dispatch({ type: 'circ/nope', payload: {} }); }, 'WL-10：未声明动作拒绝');
circ.dispatch({ type: 'circ/set-mass', payload: { m: 0.10 } });
check(circ.session().state.set === true && circ.session().state.m === 0.1, 'WL-10：设质量 0.10 kg 后 set=true');
throws(function () { circ.predict({ metricId: 'circ.accel', value: 3.2, rationale: 'x' }); }, 'WL-10：向心加速度读数不开放预测', /不开放预测/);
circ.predict({ metricId: 'circ.force', value: 0.32, rationale: 'F=mω²r=0.1×16×0.2' });
circ.run(); var c1 = circ.observe().observation;
check(Math.abs(metric(c1, 'circ.force') - 0.32) < 1e-9 && Math.abs(metric(c1, 'circ.v') - 0.8) < 1e-9 && Math.abs(metric(c1, 'circ.accel') - 3.2) < 1e-9, 'WL-10：m=0.10 kg、r=0.20 m、ω=4 rad/s 时 F=0.32 N、v=0.80 m/s、a=3.2 m/s²');
check(circ.session().predictions[0].hit === true, 'WL-10：向心力预测命中');
circ.predict({ metricId: 'circ.v', value: 0.8, rationale: 'v=ωr=4×0.2' });
circ.run(); var c2 = circ.observe().observation;
check(circ.session().predictions[1].hit === true && circ.session().observations.length === 2, 'WL-10：线速度预测命中，共 2 组观测');
circ.explain({ text: 'm、r 一定时 ω 加倍向心力变为 4 倍（F∝ω²），综合得 F=mω²r，m=0.10 kg、r=0.20 m、ω=4 rad/s 时 F=0.32 N。', observationIds: ['o1', 'o2'] });
var cc = circ.complete();
check(cc.closure.verdict.code === 'omega-squared' && cc.closure.verdict.pass === true, 'WL-10：默认研究关系闭环判定 omega-squared');
check(circ.toLabDone().value.closureVerdict === 'omega-squared' && circ.toLabDone().value.masteryEligible === false, 'WL-10：lab_done 带闭环判定且不计掌握');
circ.save();
var circB = K.mount(Circ, { store: storeC, now: now });
check(circB.restore() && circB.session().observations.length === 2 && circB.session().state.m === 0.1 && circB.session().closure.verdict.code === 'omega-squared', 'WL-10：刷新后恢复观测、质量与闭环判定');
check(V.toolBridge(Circ, circB.session()).view === 'physics', 'WL-10：工具桥 view=physics');
var cg = V.graph(Circ, circB.session());
check(cg.points.length === 2 && cg.points[0].x === 4, 'WL-10：曲线视图横轴为角速度 ω（4 rad/s）');
/* radius-linear 分支 */
var cR = K.mount(Circ, { now: now }); cR.reset(); cR.dispatch({ type: 'circ/set-radius', payload: { r: 0.30 } }); cR.dispatch({ type: 'circ/set-focus', payload: { focus: 'radius-linear' } });
cR.predict({ metricId: 'circ.force', value: 0.48, rationale: '0.1×16×0.3' }); cR.run(); cR.observe();
cR.dispatch({ type: 'circ/set-omega', payload: { omega: 2 } });
cR.predict({ metricId: 'circ.force', value: 0.12, rationale: '0.1×4×0.3' }); cR.run(); var cr2 = cR.observe().observation;
check(Math.abs(metric(cr2, 'circ.force') - 0.12) < 1e-9 && Math.abs(metric(cr2, 'circ.accel') - 1.2) < 1e-9, 'WL-10：r=0.30 m、ω=2 rad/s 时 F=0.12 N、a=1.2 m/s²');
cR.explain({ text: '控制 m、ω 不变，r 由 0.20 增到 0.30 m，F 由 0.32 增到 0.48 N：F 与 r 成正比。', observationIds: ['o1', 'o2'] });
check(cR.complete().closure.verdict.code === 'radius-linear' && cR.session().closure.verdict.pass === true, 'WL-10：radius-linear 闭环判定');
/* mass-linear 分支 */
var cM = K.mount(Circ, { now: now }); cM.reset(); cM.dispatch({ type: 'circ/set-mass', payload: { m: 0.20 } }); cM.dispatch({ type: 'circ/set-focus', payload: { focus: 'mass-linear' } });
cM.predict({ metricId: 'circ.force', value: 0.64, rationale: '0.2×16×0.2' }); cM.run(); cM.observe();
cM.dispatch({ type: 'circ/set-mass', payload: { m: 0.05 } });
cM.predict({ metricId: 'circ.force', value: 0.16, rationale: '0.05×16×0.2' }); cM.run(); cM.observe();
cM.explain({ text: '控制 r、ω 不变，m 由 0.20 减到 0.05 kg，F 由 0.64 减到 0.16 N：F 与 m 成正比。', observationIds: ['o1', 'o2'] });
check(cM.complete().closure.verdict.code === 'mass-linear' && cM.session().closure.verdict.pass === true, 'WL-10：mass-linear 闭环判定');

/* ---------- 3. WL-11 验证机械能守恒定律 ---------- */
check(Math.abs(Mech.deltaEp(0.20, 0.30) - 0.588) < 1e-9 && Math.abs(Mech.deltaEk(0.20, 0.30, 0.02) - 0.57624) < 1e-9 && Math.abs(Mech.speed(0.30, 0) - Math.sqrt(5.88)) < 1e-9, 'WL-11 模型：ΔEp=mgh=0.588 J；f=2% 时 ΔEk=0.576 J；v=√(2gh)=2.425 m/s');
var storeM = KP.createStore(KP.memoryStorage(), KP.storageKey(Mech.definition));
var mech = K.mount(Mech, { store: storeM, now: now }); mech.reset();
check(mech.run().result.status === 'not-set' && mech.session().pendingRun.result.observationEligible === false, 'WL-11：未设参数时运行不可观测');
throws(function () { mech.observe(); }, 'WL-11：未设参数不能记录观测');
throws(function () { mech.dispatch({ type: 'mech/set-mass', payload: { m: 0.3 } }); }, 'WL-11：非档位质量 0.3 kg 拒绝', /只允许 0\.10/);
throws(function () { mech.dispatch({ type: 'mech/set-height', payload: { h: 0.25 } }); }, 'WL-11：非档位高度 0.25 m 拒绝', /只允许 0\.10/);
throws(function () { mech.dispatch({ type: 'mech/set-drag', payload: { drag: 0.5 } }); }, 'WL-11：非法阻力档 0.5 拒绝', /只允许 0 \/ 0\.02 \/ 0\.10/);
throws(function () { mech.dispatch({ type: 'mech/nope', payload: {} }); }, 'WL-11：未声明动作拒绝');
mech.dispatch({ type: 'mech/set-mass', payload: { m: 0.20 } });
check(mech.session().state.set === true && mech.session().state.m === 0.2, 'WL-11：设质量 0.20 kg 后 set=true');
throws(function () { mech.predict({ metricId: 'mech.relError', value: 0, rationale: 'x' }); }, 'WL-11：相对误差读数不开放预测', /不开放预测/);
mech.predict({ metricId: 'mech.deltaEp', value: 0.588, rationale: 'mgh=0.2×9.8×0.3' });
mech.run(); var m1 = mech.observe().observation;
check(Math.abs(metric(m1, 'mech.deltaEp') - 0.588) < 1e-9 && Math.abs(metric(m1, 'mech.deltaEk') - 0.588) < 1e-9 && Math.abs(metric(m1, 'mech.v') - Math.sqrt(5.88)) < 1e-9 && metric(m1, 'mech.relError') === 0, 'WL-11：m=0.20 kg、h=0.30 m、f=0 时 ΔEp=ΔEk=0.588 J、v=2.425 m/s、误差 0%');
check(mech.session().predictions[0].hit === true, 'WL-11：ΔEp 预测命中');
mech.predict({ metricId: 'mech.deltaEk', value: 0.588, rationale: '机械能守恒 ΔEk=ΔEp' });
mech.run(); var m2 = mech.observe().observation;
check(mech.session().predictions[1].hit === true && mech.session().observations.length === 2, 'WL-11：ΔEk 预测命中，共 2 组观测');
mech.explain({ text: '理想无阻力时 ΔEp=mgh=0.588 J 等于 ΔEk=½mv²=0.588 J，相对误差 0%，在允许范围内机械能守恒。', observationIds: ['o1', 'o2'] });
var mc = mech.complete();
check(mc.closure.verdict.code === 'energy-ok' && mc.closure.verdict.pass === true, 'WL-11：f=0 闭环判定 energy-ok');
check(mech.toLabDone().value.closureVerdict === 'energy-ok' && mech.toLabDone().value.masteryEligible === false, 'WL-11：lab_done 带闭环判定且不计掌握');
mech.save();
var mechB = K.mount(Mech, { store: storeM, now: now });
check(mechB.restore() && mechB.session().observations.length === 2 && mechB.session().state.m === 0.2 && mechB.session().closure.verdict.code === 'energy-ok', 'WL-11：刷新后恢复观测、质量与闭环判定');
check(V.toolBridge(Mech, mechB.session()).view === 'physics', 'WL-11：工具桥 view=physics');
var mg = V.graph(Mech, mechB.session());
check(mg.points.length === 2 && mg.points[0].x === 0.3, 'WL-11：曲线视图横轴为下落高度 h（0.3 m）');
/* 2% 阻力（误差允许范围内）→ energy-ok */
var m2p = K.mount(Mech, { now: now }); m2p.reset(); m2p.dispatch({ type: 'mech/set-height', payload: { h: 0.40 } }); m2p.dispatch({ type: 'mech/set-drag', payload: { drag: 0.02 } });
m2p.predict({ metricId: 'mech.deltaEp', value: 0.784, rationale: '0.2×9.8×0.4' }); m2p.run(); m2p.observe();
m2p.predict({ metricId: 'mech.deltaEk', value: 0.768, rationale: '0.784×0.98' }); m2p.run(); var m22 = m2p.observe().observation;
check(Math.abs(metric(m22, 'mech.deltaEk') - 0.76832) < 1e-9 && Math.abs(metric(m22, 'mech.relError') - 2) < 1e-9 && m2p.session().predictions[1].hit === true, 'WL-11：h=0.40 m、f=2% 时 ΔEk=0.768 J、误差 2%、预测命中');
m2p.explain({ text: '阻力损失 2% 时 ΔEp=0.784 J 与 ΔEk=0.768 J 相差约 2%，在实验误差允许范围（≤5%）内仍可验证机械能守恒。', observationIds: ['o1', 'o2'] });
check(m2p.complete().closure.verdict.code === 'energy-ok' && m2p.session().closure.verdict.pass === true, 'WL-11：f=2% 仍判 energy-ok');
/* 10% 阻力 → energy-deviation（pass=false，但证据齐备仍可完成） */
var mBad = K.mount(Mech, { now: now }); mBad.reset(); mBad.dispatch({ type: 'mech/set-drag', payload: { drag: 0.10 } });
mBad.predict({ metricId: 'mech.deltaEp', value: 0.588, rationale: 'mgh' }); mBad.run(); mBad.observe();
mBad.predict({ metricId: 'mech.deltaEk', value: 0.529, rationale: '0.588×0.9' }); mBad.run(); var mb2 = mBad.observe().observation;
check(Math.abs(metric(mb2, 'mech.deltaEk') - 0.5292) < 1e-9 && Math.abs(metric(mb2, 'mech.relError') - 10) < 1e-9 && mBad.session().predictions[1].hit === true, 'WL-11：f=10% 时 ΔEk=0.529 J、误差 10%、预测命中');
mBad.explain({ text: '阻力损失 10% 时 ΔEk 比 ΔEp 少 0.059 J（10%），误差超过 5%，说明阻力做功不可忽略或数据有误，不能据此验证守恒。', observationIds: ['o1', 'o2'] });
check(mBad.complete().closure.verdict.code === 'energy-deviation' && mBad.session().closure.verdict.pass === false, 'WL-11：f=10% 判 energy-deviation（pass=false），证据齐备仍可完成');

if (failures.length) {
  console.error('lab-mechanics-b4：PASS ' + pass + ' / FAIL ' + failures.length);
  failures.forEach(function (f) { console.error(' - ' + f); });
  process.exit(1);
}
console.log(JSON.stringify({ pass: pass, fail: 0, failures: [], suite: 'lab-mechanics-b4', slices: ['wl-projectile', 'wl-centripetal', 'wl-mechanical-energy'] }, null, 2));