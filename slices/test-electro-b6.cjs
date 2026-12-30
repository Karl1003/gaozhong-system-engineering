/* test-electro-b6.cjs — 电学第六批切片（WL-12 电容器与电容 / WL-13 导体电阻率测量 / WL-14 多用电表 / WL-15 电池电动势与内阻）端到端测试
 * 运行：node zones/lab/slices/test-electro-b6.cjs   输出 JSON，失败 exit 1。
 */
'use strict';
var K = require('../lab-kernel/lab-kernel.js'), KP = require('../lab-kernel/lab-kernel-persistence.js'), V = require('../lab-kernel/lab-kernel-views.js');
var Cap = require('./wl-capacitor.js'), Res = require('./wl-resistivity.js'), Met = require('./wl-multimeter.js'), Emf = require('./wl-emf-internal.js');
var pass = 0, failures = [];
function check(ok, name) { if (ok) pass++; else failures.push(name); }
function throws(fn, name, re) { try { fn(); failures.push(name + '：未抛错'); } catch (e) { if (re && !re.test(e.message)) failures.push(name + '：错误信息不符：' + e.message); else pass++; } }
function metric(obs, id) { var m = obs.metrics.filter(function (x) { return x.id === id; })[0]; return m ? m.value : NaN; }
function near(a, b, eps) { return Math.abs(a - b) <= (eps || 1e-9); }
var clock = 1700000000000, now = function () { return ++clock; };

/* ---------- 0. 切片合法性与证据边界（每条切片 4 项） ---------- */
[[Cap, 'wl-capacitor'], [Res, 'wl-resistivity'], [Met, 'wl-multimeter'], [Emf, 'wl-emf-internal']].forEach(function (pair) {
  var S = pair[0], n = pair[1];
  check(K.validateSlice(S).ok, '切片合法：' + n + ' ' + JSON.stringify(K.validateSlice(S).errors));
  check(S.definition.evidence.grade === 'B' && S.definition.evidence.kind === 'simulation' && S.definition.evidence.masteryEligible === false, 'B 类证据边界写进定义：' + n);
  check(S.definition.steps.length === 5 && S.definition.steps.map(function (s) { return s.phase; }).join(',') === 'orient,predict,operate,observe,explain', '五步相位顺序正确：' + n);
  check(/^wb-lab-slice-[a-z0-9-]+-v1$/.test(S.definition.persistence.key) && KP.storageKey(S.definition) === S.definition.persistence.key, '独立存储键命名合法：' + n);
});

/* ============================================================
 * 1. WL-12 电容器的电容（平行板电容器）
 * ============================================================ */
check(near(Cap.capacitance(0.01, 0.002, 'air') * 1e12, 44.27, 0.01), 'WL-12 模型：C=εrε0S/d（空气、S=0.01 m²、d=0.002 m → 44.27 pF）');
check(near(Cap.capacitance(0.01, 0.002, 'glass') * 1e12, 177.08, 0.01) && near(Cap.capacitance(0.01, 0.002, 'mica') * 1e12, 265.62, 0.01), 'WL-12 模型：玻璃 εr=4 → 177.08 pF、云母 εr=6 → 265.62 pF（×εr）');
check(near(Cap.charge(0.01, 0.002, 'air', 20) * 1e9, 0.8854, 1e-6) && near(Cap.field(20, 0.002) / 1000, 10, 1e-9), 'WL-12 模型：Q=CU=0.8854 nC（U=20 V）、E=U/d=10 kV/m');
check(near(Cap.charge(0.01, 0.002, 'air', 50) * 1e9, 2.2135, 1e-6) && near(Cap.charge(0.01, 0.002, 'air', 10) * 1e9, 0.4427, 1e-6), 'WL-12 反例：只改 U（10→50 V）Q 成正比 0.4427→2.2135 nC，而 C 仍是 44.27 pF（电容与电压无关）');
check(near(Cap.capacitance(0.02, 0.002, 'air') * 1e12 / (Cap.capacitance(0.01, 0.002, 'air') * 1e12), 2, 1e-9) && near(Cap.capacitance(0.01, 0.004, 'air') * 1e12 / (Cap.capacitance(0.01, 0.002, 'air') * 1e12), 0.5, 1e-9), 'WL-12 模型：S 加倍 C 加倍（C∝S）、d 加倍 C 减半（C∝1/d）');

var storeC = KP.createStore(KP.memoryStorage(), KP.storageKey(Cap.definition));
var cap = K.mount(Cap, { store: storeC, now: now }); cap.reset();
check(cap.run().result.status === 'not-set' && cap.session().pendingRun.result.observationEligible === false, 'WL-12：未设参数时运行不可观测');
throws(function () { cap.observe(); }, 'WL-12：未设参数不能记录观测');
throws(function () { cap.dispatch({ type: 'cap/set-area', payload: { S: 0.015 } }); }, 'WL-12：非档位正对面积 0.015 m² 拒绝', /只允许 0\.005/);
throws(function () { cap.dispatch({ type: 'cap/set-distance', payload: { d: 0.003 } }); }, 'WL-12：非档位板间距 0.003 m 拒绝', /只允许 0\.001/);
throws(function () { cap.dispatch({ type: 'cap/set-dielectric', payload: { diel: 'oil' } }); }, 'WL-12：非法电介质 oil 拒绝', /air \/ glass \/ mica/);
throws(function () { cap.dispatch({ type: 'cap/set-voltage', payload: { U: 30 } }); }, 'WL-12：非档位电压 30 V 拒绝', /只允许 10 \/ 20 \/ 50/);
throws(function () { cap.dispatch({ type: 'cap/nope', payload: {} }); }, 'WL-12：未声明动作拒绝');
cap.dispatch({ type: 'cap/set-area', payload: { S: 0.01 } });
check(cap.session().state.set === true && cap.session().state.S === 0.01, 'WL-12：设正对面积 0.01 m² 后 set=true');
throws(function () { cap.predict({ metricId: 'cap.E', value: 10, rationale: 'x' }); }, 'WL-12：板间场强 E 不开放预测', /不开放预测/);
cap.predict({ metricId: 'cap.C', value: 44.27, rationale: 'C=εrε0S/d=8.854e-12×0.01/0.002' });
cap.run(); var c1 = cap.observe().observation;
check(near(metric(c1, 'cap.C'), 44.27, 0.01) && near(metric(c1, 'cap.Q'), 0.8854, 1e-6) && near(metric(c1, 'cap.E'), 10, 1e-9), 'WL-12：默认空气、S=0.01、d=0.002、U=20 时 C=44.27 pF、Q=0.8854 nC、E=10 kV/m');
check(cap.session().predictions[0].hit === true, 'WL-12：电容预测 44.27 命中');
cap.dispatch({ type: 'cap/set-dielectric', payload: { diel: 'glass' } });
cap.predict({ metricId: 'cap.C', value: 177.08, rationale: '玻璃 εr=4，C 变为 4 倍' });
cap.run(); var c2 = cap.observe().observation;
check(near(metric(c2, 'cap.C'), 177.08, 0.01) && near(metric(c2, 'cap.Q'), 3.5416, 1e-3) && cap.session().predictions[1].hit === true, 'WL-12：换玻璃后 C=177.08 pF、Q=3.5416 nC，预测命中');
cap.explain({ text: 'S、d、U 不变，电介质从空气换成玻璃（εr 1→4），C 从 44.27 pF 变为 177.08 pF，成正比。', observationIds: ['o1', 'o2'] });
var ccA = cap.complete().closure.verdict;
check(ccA.code === 'c-proportional-to-dielectric' && ccA.pass === true, 'WL-12：换电介质闭环判定 c-proportional-to-dielectric');
check(cap.toLabDone().value.closureVerdict === 'c-proportional-to-dielectric' && cap.toLabDone().value.masteryEligible === false, 'WL-12：lab_done 带闭环判定且不计掌握');
cap.save();
var capB = K.mount(Cap, { store: storeC, now: now });
check(capB.restore() && capB.session().observations.length === 2 && capB.session().state.diel === 'glass' && capB.session().closure.verdict.code === 'c-proportional-to-dielectric', 'WL-12：刷新后恢复观测、电介质与闭环判定');
check(V.toolBridge(Cap, capB.session()).view === 'physics', 'WL-12：工具桥 view=physics');
var cg = V.graph(Cap, capB.session());
check(cg.points.length === 2 && near(cg.points[0].x, 0.01, 1e-9) && near(cg.points[0].y, 44.27, 0.01), 'WL-12：曲线视图横轴为正对面积 S、纵轴为电容 C（0.01 m² → 44.27 pF）');
/* 只改电压：C 不变、Q 成正比（反例：推翻“电容随电压增大”） */
var capV = K.mount(Cap, { now: now }); capV.reset();
capV.dispatch({ type: 'cap/set-voltage', payload: { U: 50 } });
capV.predict({ metricId: 'cap.Q', value: 2.2135, rationale: 'Q=CU=44.27 pF×50 V' }); capV.run(); capV.observe();
capV.dispatch({ type: 'cap/set-voltage', payload: { U: 10 } });
capV.predict({ metricId: 'cap.C', value: 44.27, rationale: '只改电压，电容不变' }); capV.run(); var cv2 = capV.observe().observation;
check(near(metric(cv2, 'cap.C'), 44.27, 0.01) && near(metric(cv2, 'cap.Q'), 0.4427, 1e-6) && capV.session().predictions[1].hit === true, 'WL-12：U=50→10 V 时 C 仍为 44.27 pF、Q=0.4427 nC');
capV.explain({ text: '只改变电压 U：C 保持 44.27 pF 不变，Q 随 U 成正比变化，电容由电容器本身决定。', observationIds: ['o1', 'o2'] });
check(capV.complete().closure.verdict.code === 'c-independent-of-voltage' && capV.session().closure.verdict.pass === true, 'WL-12：只改电压闭环判定 c-independent-of-voltage');
/* 单一设置（未做控制变量） */
var capS = K.mount(Cap, { now: now }); capS.reset();
capS.dispatch({ type: 'cap/set-area', payload: { S: 0.01 } });
capS.predict({ metricId: 'cap.C', value: 44.27, rationale: 'C=εrε0S/d' }); capS.run(); capS.observe();
capS.predict({ metricId: 'cap.Q', value: 0.8854, rationale: 'Q=CU' }); capS.run(); capS.observe();
capS.explain({ text: '两次观测参数完全相同，没有做控制变量对比，不能说明电容由什么决定。', observationIds: ['o1', 'o2'] });
var ccS = capS.complete().closure.verdict;
check(ccS.code === 'single-setting' && ccS.pass === false, 'WL-12：两组相同设置闭环判定 single-setting（不通过）');
/* 改变面积 / 改变板间距 / 两项都变 */
var capA = K.mount(Cap, { now: now }); capA.reset();
capA.dispatch({ type: 'cap/set-area', payload: { S: 0.005 } });
capA.predict({ metricId: 'cap.C', value: 22.135, rationale: 'S 减半 C 减半' }); capA.run(); capA.observe();
capA.dispatch({ type: 'cap/set-area', payload: { S: 0.02 } });
capA.predict({ metricId: 'cap.C', value: 88.54, rationale: 'S 翻倍 C 翻倍' }); capA.run(); capA.observe();
capA.explain({ text: 'd、εr、U 不变，只改变正对面积 S：S 从 0.005 到 0.02 m²，C 从 22.135 到 88.54 pF，C∝S。', observationIds: ['o1', 'o2'] });
check(capA.complete().closure.verdict.code === 'c-proportional-to-area' && capA.session().closure.verdict.pass === true, 'WL-12：只改面积闭环判定 c-proportional-to-area');

var capD = K.mount(Cap, { now: now }); capD.reset();
capD.dispatch({ type: 'cap/set-distance', payload: { d: 0.001 } });
capD.predict({ metricId: 'cap.C', value: 88.54, rationale: 'd 减半 C 翻倍' }); capD.run(); capD.observe();
capD.dispatch({ type: 'cap/set-distance', payload: { d: 0.004 } });
capD.predict({ metricId: 'cap.C', value: 22.135, rationale: 'd 加倍 C 减半' }); capD.run(); capD.observe();
capD.explain({ text: 'S、εr、U 不变，只改变板间距 d：d 从 0.001 到 0.004 m，C 从 88.54 到 22.135 pF，C∝1/d。', observationIds: ['o1', 'o2'] });
check(capD.complete().closure.verdict.code === 'c-inversely-proportional-to-distance' && capD.session().closure.verdict.pass === true, 'WL-12：只改板间距闭环判定 c-inversely-proportional-to-distance');

var capM = K.mount(Cap, { now: now }); capM.reset();
capM.dispatch({ type: 'cap/set-area', payload: { S: 0.01 } });
capM.predict({ metricId: 'cap.C', value: 44.27, rationale: 'C=εrε0S/d' }); capM.run(); capM.observe();
capM.dispatch({ type: 'cap/set-area', payload: { S: 0.02 } });
capM.dispatch({ type: 'cap/set-distance', payload: { d: 0.004 } });
capM.predict({ metricId: 'cap.C', value: 44.27, rationale: 'S 加倍、d 加倍，C 不变' }); capM.run(); capM.observe();
capM.explain({ text: 'S 加倍同时 d 加倍：C=εrε0S/d 分子分母都变，C 保持 44.27 pF，验证了决定式。', observationIds: ['o1', 'o2'] });
check(capM.complete().closure.verdict.code === 'control-variables-verified' && capM.session().closure.verdict.pass === true, 'WL-12：同时改面积与间距闭环判定 control-variables-verified');
/* 预测不命中仍可完成 */
var capMiss = K.mount(Cap, { now: now }); capMiss.reset();
capMiss.dispatch({ type: 'cap/set-dielectric', payload: { diel: 'mica' } });
capMiss.predict({ metricId: 'cap.C', value: 100, rationale: '故意猜错' }); capMiss.run(); var cm1 = capMiss.observe().observation;
check(near(metric(cm1, 'cap.C'), 265.62, 0.01) && capMiss.session().predictions[0].hit === false, 'WL-12：云母时 C=265.62 pF，预测 100 不命中');
capMiss.dispatch({ type: 'cap/set-dielectric', payload: { diel: 'air' } });
capMiss.predict({ metricId: 'cap.C', value: 44.27, rationale: '空气 εr=1' }); capMiss.run(); capMiss.observe();
capMiss.explain({ text: '云母 C=265.62 pF、空气 C=44.27 pF，比值 6 等于 εr 之比，预测不命中仍可完成。', observationIds: ['o1', 'o2'] });
check(capMiss.complete().closure.verdict.code === 'c-proportional-to-dielectric', 'WL-12：预测不命中仍可完成并判定 c-proportional-to-dielectric');

/* ============================================================
 * 2. WL-13 导体电阻率的测量
 * ============================================================ */
check(near(Res.area(0.40) * 1e6, 0.125664, 1e-6) && near(Res.resistance('nichrome', 0.40, 0.40), 3.5014, 1e-3), 'WL-13 模型：S=πd²/4=0.1257 mm²、R=ρL/S=3.501 Ω（镍铬、L=0.40 m、d=0.40 mm）');
check(near(Res.measuredRho('nichrome', 0.40, 0.40, 0) * 1e6, 1.1, 1e-6), 'WL-13 模型：ρ=RS/L=1.10 μΩ·m（无误差时等于标准值）');
check(near(Res.resistance('constantan', 0.40, 0.40), 1.5597, 1e-3) && near(Res.resistance('manganin', 0.40, 0.40), 1.4006, 1e-3), 'WL-13 模型：康铜 R=1.560 Ω、锰铜 R=1.401 Ω（同 L、d）');
check(near(Res.area(0.20) * 1e6, 0.031416, 1e-6) && near(Res.resistance('nichrome', 0.40, 0.20), 14.006, 1e-2), 'WL-13 模型：d=0.20 mm 时 S=0.0314 mm²、R=14.01 Ω');
check(near(Res.resistance('nichrome', 0.40, 0.60), 1.5562, 1e-3) && near(Res.resistance('nichrome', 0.60, 0.40), 5.2521, 1e-3), 'WL-13 模型：d=0.60 mm 时 R=1.556 Ω；L=0.60 m 时 R=5.252 Ω');
check(near(Res.resistance('nichrome', 0.40, 0.20) / Res.resistance('nichrome', 0.40, 0.40), 4, 1e-9) && near(Res.measuredRho('nichrome', 0.40, 0.20, 0), Res.measuredRho('nichrome', 0.40, 0.40, 0), 1e-12), 'WL-13 反例：直径减半 R 变为 4 倍（14.006 vs 3.501 Ω），而 ρ 不变（1.1 μΩ·m）——电阻大不等于电阻率大');
check(near(Res.measuredR('nichrome', 0.40, 0.40, 0.02), 3.5714, 1e-3) && near(Res.measuredRho('nichrome', 0.40, 0.40, 0.02) * 1e6, 1.122, 1e-6) && near(Res.relError(0.02), 2, 1e-9), 'WL-13 模型：误差 2% 时 R测=3.571 Ω、ρ测=1.122 μΩ·m、相对误差 2%');
check(near(Res.measuredR('nichrome', 0.40, 0.40, 0.10), 3.8515, 1e-3) && near(Res.measuredRho('nichrome', 0.40, 0.40, 0.10) * 1e6, 1.21, 1e-6) && near(Res.relError(0.10), 10, 1e-9), 'WL-13 模型：误差 10% 时 R测=3.852 Ω、ρ测=1.21 μΩ·m、相对误差 10%');

var storeR = KP.createStore(KP.memoryStorage(), KP.storageKey(Res.definition));
var res = K.mount(Res, { store: storeR, now: now }); res.reset();
check(res.run().result.status === 'not-set' && res.session().pendingRun.result.observationEligible === false, 'WL-13：未设参数时运行不可观测');
throws(function () { res.observe(); }, 'WL-13：未设参数不能记录观测');
throws(function () { res.dispatch({ type: 'wire/set-material', payload: { mat: 'copper' } }); }, 'WL-13：未列材料 copper 拒绝', /nichrome \/ constantan \/ manganin/);
throws(function () { res.dispatch({ type: 'wire/set-length', payload: { L: 0.50 } }); }, 'WL-13：非档位长度 0.50 m 拒绝', /只允许 0\.20/);
throws(function () { res.dispatch({ type: 'wire/set-diameter', payload: { d: 0.50 } }); }, 'WL-13：非档位直径 0.50 mm 拒绝', /只允许 0\.20/);
throws(function () { res.dispatch({ type: 'wire/set-error', payload: { err: 0.05 } }); }, 'WL-13：非档位误差 0.05 拒绝', /只允许 0 \/ 0\.02/);
throws(function () { res.dispatch({ type: 'wire/nope', payload: {} }); }, 'WL-13：未声明动作拒绝');
res.dispatch({ type: 'wire/set-length', payload: { L: 0.40 } });
check(res.session().state.set === true && res.session().state.L === 0.4, 'WL-13：设长度 0.40 m 后 set=true');
throws(function () { res.predict({ metricId: 'wire.relError', value: 0, rationale: 'x' }); }, 'WL-13：相对误差读数不开放预测', /不开放预测/);
res.predict({ metricId: 'wire.R', value: 3.50, rationale: 'R=ρL/S=1.1e-6×0.4/1.2566e-7' });
res.run(); var r1 = res.observe().observation;
check(near(metric(r1, 'wire.area'), 0.125664, 1e-6) && near(metric(r1, 'wire.R'), 3.5014, 1e-3) && near(metric(r1, 'wire.rho'), 1.1, 1e-6) && near(metric(r1, 'wire.relError'), 0, 1e-9), 'WL-13：默认镍铬、L=0.40、d=0.40、误差 0 时 S=0.1257 mm²、R=3.501 Ω、ρ=1.10 μΩ·m、误差 0%');
check(res.session().predictions[0].hit === true, 'WL-13：电阻预测 3.50 命中');
res.predict({ metricId: 'wire.rho', value: 1.10, rationale: 'ρ=RS/L' });
res.run(); res.observe();
check(res.session().predictions[1].hit === true && res.session().observations.length === 2, 'WL-13：电阻率预测 1.10 命中，共 2 组观测');
res.explain({ text: '镍铬丝 L=0.40 m、d=0.40 mm：S=0.1257 mm²，R=3.501 Ω，ρ=RS/L=1.10 μΩ·m，与标准值一致。', observationIds: ['o1', 'o2'] });
check(res.complete().closure.verdict.code === 'resistivity-ok' && res.session().closure.verdict.pass === true, 'WL-13：理想档闭环判定 resistivity-ok');
check(res.toLabDone().value.closureVerdict === 'resistivity-ok' && res.toLabDone().value.masteryEligible === false, 'WL-13：lab_done 带闭环判定且不计掌握');
res.save();
var resB = K.mount(Res, { store: storeR, now: now });
check(resB.restore() && resB.session().observations.length === 2 && resB.session().state.L === 0.4 && resB.session().closure.verdict.code === 'resistivity-ok', 'WL-13：刷新后恢复观测、长度与闭环判定');
check(V.toolBridge(Res, resB.session()).view === 'physics', 'WL-13：工具桥 view=physics');
var rg = V.graph(Res, resB.session());
check(rg.points.length === 2 && near(rg.points[0].x, 0.4, 1e-9) && near(rg.points[0].y, 3.5014, 1e-3), 'WL-13：曲线视图横轴为直径 d、纵轴为电阻 R（0.40 mm → 3.501 Ω）');
/* 误差 2% 仍通过 */
var resT = K.mount(Res, { now: now }); resT.reset();
resT.dispatch({ type: 'wire/set-error', payload: { err: 0.02 } });
resT.predict({ metricId: 'wire.R', value: 3.571, rationale: 'R测=R(1+2%)' }); resT.run(); resT.observe();
resT.predict({ metricId: 'wire.rho', value: 1.122, rationale: 'ρ测=ρ(1+2%)' }); resT.run(); resT.observe();
resT.explain({ text: '测量误差 2% 时 ρ测=1.122 μΩ·m，相对误差 2% 小于 5%，仍可认为测出了电阻率。', observationIds: ['o1', 'o2'] });
var rt = resT.complete().closure.verdict;
check(rt.code === 'resistivity-ok' && rt.pass === true && near(rt.details.rho, 1.122, 1e-3), 'WL-13：误差 2% 闭环判定 resistivity-ok（相对误差 2% ≤ 5%）');
/* 误差 10% 偏差分支 */
var resD = K.mount(Res, { now: now }); resD.reset();
resD.dispatch({ type: 'wire/set-error', payload: { err: 0.10 } });
resD.predict({ metricId: 'wire.rho', value: 1.21, rationale: 'ρ测=1.1×1.1' }); resD.run(); var rd1 = resD.observe().observation;
check(near(metric(rd1, 'wire.rho'), 1.21, 1e-6) && near(metric(rd1, 'wire.relError'), 10, 1e-9) && near(metric(rd1, 'wire.R'), 3.8515, 1e-3), 'WL-13：误差 10% 时 ρ测=1.21 μΩ·m、R测=3.852 Ω、相对误差 10%');
resD.predict({ metricId: 'wire.R', value: 3.50, rationale: 'R=ρL/S' }); resD.run(); resD.observe();
resD.explain({ text: '测量误差 10% 时 ρ测=1.21 μΩ·m，相对误差 10% 超过 5%，不能作为电阻率测量结果。', observationIds: ['o1', 'o2'] });
check(resD.complete().closure.verdict.code === 'resistivity-deviation' && resD.session().closure.verdict.pass === false, 'WL-13：误差 10% 闭环判定 resistivity-deviation（不通过）');
/* 换直径后 ρ 不变 + 预测不命中 */
var resX = K.mount(Res, { now: now }); resX.reset();
resX.dispatch({ type: 'wire/set-diameter', payload: { d: 0.20 } });
resX.predict({ metricId: 'wire.R', value: 9.99, rationale: '故意猜错' }); resX.run(); var rx1 = resX.observe().observation;
check(near(metric(rx1, 'wire.area'), 0.031416, 1e-6) && near(metric(rx1, 'wire.R'), 14.0056, 1e-2) && near(metric(rx1, 'wire.rho'), 1.1, 1e-6) && resX.session().predictions[0].hit === false, 'WL-13：d=0.20 mm 时 S=0.0314 mm²、R=14.01 Ω、ρ 仍为 1.10 μΩ·m，预测 9.99 不命中');
resX.dispatch({ type: 'wire/set-diameter', payload: { d: 0.40 } });
resX.predict({ metricId: 'wire.R', value: 3.50, rationale: 'd=0.40 时 R=3.50' }); resX.run(); resX.observe();
resX.explain({ text: '同一镍铬丝换直径：d 从 0.20 到 0.40 mm，R 从 14.01 变为 3.501 Ω，ρ 始终 1.10 μΩ·m。', observationIds: ['o1', 'o2'] });
check(resX.complete().closure.verdict.code === 'resistivity-ok' && resX.session().closure.verdict.pass === true, 'WL-13：预测不命中仍可完成并判定 resistivity-ok');

/* ============================================================
 * 3. WL-14 练习使用多用电表（欧姆挡）
 * ============================================================ */
check(near(Met.fraction('x10', 1500, true), 0.5, 1e-9) && near(Met.meterCurrent('x10', 1500, true), 0.5, 1e-9) && near(Met.reading('x10', 1500, true), 1500, 1e-9) && near(Met.relError('x10', 1500, true), 0, 1e-9), 'WL-14 模型：×10 已调零测 1500 Ω，f=0.5（中值）、I=0.5 mA、R测=1500 Ω');
check(near(Met.fraction('x10', 1500, false), 0.5556, 1e-4) && near(Met.meterCurrent('x10', 1500, false), 0.4444, 1e-4) && near(Met.reading('x10', 1500, false), 1200, 1e-6) && near(Met.relError('x10', 1500, false), -20, 1e-6), 'WL-14 模型：未调零时内阻偏大 25%，f=0.5556、I=0.4444 mA、R测=1200 Ω（偏小 20%）');
check(near(Met.fraction('x1', 15, true), 0.9091, 1e-4) && near(Met.reading('x1', 15, true), 15, 1e-9), 'WL-14 模型：×1 测 15 Ω 时 f=0.909（偏转太大，应换更小倍率）');
check(near(Met.fraction('x1', 1500, true), 0.0909, 1e-4) && near(Met.fraction('x100', 15000, true), 0.5, 1e-9) && near(Met.meterCurrent('x100', 15000, true), 0.05, 1e-9), 'WL-14 反例：同一 1500 Ω 在 ×1 偏转 f=0.0909 太小、在 ×100 测 15000 Ω f=0.5 合适（I=0.05 mA）');
check(near(Met.fraction('x10', 5000, true), 0.2308, 1e-4) && near(Met.reading('x10', 5000, true), 5000, 1e-6) && near(Met.fraction('x100', 150, true), 0.9901, 1e-4), 'WL-14 模型：×10 测 5000 Ω f=0.2308 在中央区；×100 测 150 Ω f=0.9901 偏转太大');

var storeM = KP.createStore(KP.memoryStorage(), KP.storageKey(Met.definition));
var met = K.mount(Met, { store: storeM, now: now }); met.reset();
check(met.run().result.status === 'not-set' && met.session().pendingRun.result.observationEligible === false, 'WL-14：未设参数时运行不可观测');
throws(function () { met.observe(); }, 'WL-14：未设参数不能记录观测');
throws(function () { met.dispatch({ type: 'meter/set-range', payload: { range: 'x1000' } }); }, 'WL-14：非法倍率 x1000 拒绝', /只允许 x1 \/ x10 \/ x100/);
throws(function () { met.dispatch({ type: 'meter/set-rx', payload: { Rx: 100 } }); }, 'WL-14：非档位待测电阻 100 Ω 拒绝', /只允许 15 \/ 50 \/ 150/);
throws(function () { met.dispatch({ type: 'meter/set-rx', payload: { Rx: 'big' } }); }, 'WL-14：非数值待测电阻拒绝', /只允许 15/);
throws(function () { met.dispatch({ type: 'meter/nope', payload: {} }); }, 'WL-14：未声明动作拒绝');
met.dispatch({ type: 'meter/set-rx', payload: { Rx: 1500 } });
check(met.session().state.set === true && met.session().state.Rx === 1500 && met.session().state.zeroed === false, 'WL-14：设 Rx=1500 Ω 后 set=true、默认未调零');
throws(function () { met.predict({ metricId: 'meter.relError', value: 0, rationale: 'x' }); }, 'WL-14：相对误差读数不开放预测', /不开放预测/);
met.predict({ metricId: 'meter.f', value: 0.556, rationale: '未调零内阻偏大，f=1875/(1875+1500)' });
met.run(); var m1 = met.observe().observation;
check(near(metric(m1, 'meter.f'), 0.5556, 1e-4) && near(metric(m1, 'meter.I'), 0.4444, 1e-4) && near(metric(m1, 'meter.reading'), 1200, 1e-6) && near(metric(m1, 'meter.relError'), -20, 1e-6), 'WL-14：未调零时 f=0.5556、I=0.4444 mA、R测=1200 Ω、误差 −20%');
check(met.session().predictions[0].hit === true, 'WL-14：未调零 f 预测 0.556 命中');
met.predict({ metricId: 'meter.reading', value: 1200, rationale: '未调零读数偏小 20%' });
met.run(); met.observe();
check(met.session().predictions[1].hit === true && met.session().observations.length === 2, 'WL-14：未调零读数预测 1200 命中，共 2 组观测');
met.explain({ text: '未短接调零时欧姆表内阻偏大 25%，测 1500 Ω 时读数只有 1200 Ω，偏小 20%，不可信。', observationIds: ['o1', 'o2'] });
var mcA = met.complete().closure.verdict;
check(mcA.code === 'not-zeroed' && mcA.pass === false, 'WL-14：未调零闭环判定 not-zeroed（不通过）');
check(met.toLabDone().value.closureVerdict === 'not-zeroed' && met.toLabDone().value.masteryEligible === false, 'WL-14：lab_done 带闭环判定且不计掌握');
/* 调零后 ×10 测 1500 Ω 合适 */
var metB = K.mount(Met, { store: storeM, now: now }); metB.reset();
metB.dispatch({ type: 'meter/set-range', payload: { range: 'x10' } });
check(metB.session().state.zeroed === false, 'WL-14：换倍率后自动取消调零标志（须重新调零）');
metB.dispatch({ type: 'meter/zero' });
check(metB.session().state.zeroed === true, 'WL-14：短接调零后 zeroed=true');
metB.predict({ metricId: 'meter.f', value: 0.5, rationale: '调零后 f=R内/(R内+Rx)=1500/3000' });
metB.run(); var mb1 = metB.observe().observation;
check(near(metric(mb1, 'meter.f'), 0.5, 1e-9) && near(metric(mb1, 'meter.I'), 0.5, 1e-9) && near(metric(mb1, 'meter.reading'), 1500, 1e-6) && near(metric(mb1, 'meter.relError'), 0, 1e-9), 'WL-14：调零后 ×10 测 1500 Ω：f=0.5、I=0.5 mA、R测=1500 Ω、误差 0%');
metB.predict({ metricId: 'meter.reading', value: 1500, rationale: '表盘读数×倍率' });
metB.run(); metB.observe();
metB.explain({ text: '×10 档调零后测 1500 Ω，指针偏转 f=0.5 落在中央区域，读数 1500 Ω 准确。', observationIds: ['o1', 'o2'] });
check(metB.complete().closure.verdict.code === 'range-suitable' && metB.session().closure.verdict.pass === true, 'WL-14：调零且中央区域闭环判定 range-suitable');
metB.save();
var metB2 = K.mount(Met, { store: storeM, now: now });
check(metB2.restore() && metB2.session().observations.length === 2 && metB2.session().state.zeroed === true && metB2.session().closure.verdict.code === 'range-suitable', 'WL-14：刷新后恢复观测、调零状态与闭环判定');
check(V.toolBridge(Met, metB2.session()).view === 'physics', 'WL-14：工具桥 view=physics');
var mg = V.graph(Met, metB2.session());
check(mg.points.length === 2 && near(mg.points[0].x, 1500, 1e-9) && near(mg.points[0].y, 0.5, 1e-9), 'WL-14：曲线视图横轴为待测电阻 Rx、纵轴为偏转比例 f（1500 Ω → 0.5）');
/* 偏转太大 → 换更小倍率 */
var metL = K.mount(Met, { now: now }); metL.reset();
metL.dispatch({ type: 'meter/set-rx', payload: { Rx: 15 } });
metL.dispatch({ type: 'meter/set-range', payload: { range: 'x1' } });
metL.dispatch({ type: 'meter/zero' });
metL.predict({ metricId: 'meter.f', value: 0.91, rationale: 'f=150/(150+15)' }); metL.run(); var ml1 = metL.observe().observation;
check(near(metric(ml1, 'meter.f'), 0.9091, 1e-4) && near(metric(ml1, 'meter.reading'), 15, 1e-6), 'WL-14：×1 测 15 Ω 时 f=0.909、R测=15 Ω（已调零，读数对但偏转太大）');
metL.predict({ metricId: 'meter.I', value: 9.09, rationale: 'I=E/(R内+Rx)=1.5/165' }); metL.run(); metL.observe();
metL.explain({ text: '×1 档测 15 Ω，指针偏转 f=0.909 太大靠近 0 Ω 端，应换更小倍率。', observationIds: ['o1', 'o2'] });
check(metL.complete().closure.verdict.code === 'pointer-too-large' && metL.session().closure.verdict.pass === false, 'WL-14：×1 测 15 Ω 闭环判定 pointer-too-large（不通过）');
/* 偏转太小 → 换更大倍率 */
var metS = K.mount(Met, { now: now }); metS.reset();
metS.dispatch({ type: 'meter/set-rx', payload: { Rx: 15000 } });
metS.dispatch({ type: 'meter/set-range', payload: { range: 'x1' } });
metS.dispatch({ type: 'meter/zero' });
metS.predict({ metricId: 'meter.f', value: 0.0099, rationale: 'f=150/(150+15000)' }); metS.run(); var ms1 = metS.observe().observation;
check(near(metric(ms1, 'meter.f'), 0.0099, 1e-4) && near(metric(ms1, 'meter.reading'), 15000, 1e-3), 'WL-14：×1 测 15000 Ω 时 f=0.0099（读数 15000 Ω 但偏转太小）');
metS.predict({ metricId: 'meter.I', value: 0.099, rationale: 'I=1.5/15150' }); metS.run(); metS.observe();
metS.explain({ text: '×1 档测 15000 Ω，指针偏转 f=0.0099 太小靠近 ∞ 端，应换更大倍率档。', observationIds: ['o1', 'o2'] });
check(metS.complete().closure.verdict.code === 'pointer-too-small' && metS.session().closure.verdict.pass === false, 'WL-14：×1 测 15000 Ω 闭环判定 pointer-too-small（不通过）');

/* ============================================================
 * 4. WL-15 测量电池的电动势和内阻
 * ============================================================ */
check(near(Emf.current(1, 2), 0.5, 1e-9) && near(Emf.terminalVoltage(1, 2), 1.0, 1e-9) && near(Emf.measuredU(1, 2, 0), 1.0, 1e-9) && near(Emf.power(1, 2), 0.5, 1e-9), 'WL-15 模型：r=1 Ω、R=2 Ω 时 I=0.50 A、U=1.00 V、P=0.50 W');
check(near(Emf.current(1, 10), 0.13636, 1e-5) && near(Emf.terminalVoltage(1, 10), 1.36364, 1e-5), 'WL-15 模型：R=10 Ω 时 I=0.1364 A、U=1.364 V（U=E−Ir）');
check(near(Emf.current(2, 1), 0.5, 1e-9) && near(Emf.terminalVoltage(2, 1), 0.5, 1e-9) && near(Emf.current(0.5, 10), 0.142857, 1e-5) && near(Emf.terminalVoltage(0.5, 10), 1.42857, 1e-5), 'WL-15 模型：r=2 Ω、R=1 Ω 时 I=0.5 A、U=0.5 V；r=0.5 Ω、R=10 Ω 时 U=1.429 V');
check(near(Emf.measuredU(1, 2, 0.03), 1.03, 1e-9) && near(Emf.measuredU(1, 10, 0.03), 1.40455, 1e-4) && near(Emf.measuredU(1, 2, 0.12), 1.12, 1e-9), 'WL-15 模型：电压表误差 3% 时 U测=1.03/1.4045 V；误差 12% 时 U测=1.12 V');
var f0 = Emf.fitLine([{ I: 0.5, U: 1.0 }, { I: Emf.current(1, 10), U: Emf.terminalVoltage(1, 10) }]);
check(f0 && near(f0.E, 1.5, 1e-6) && near(f0.r, 1.0, 1e-6), 'WL-15 模型：两点 (0.5,1.0) 与 (0.1364,1.3636) 最小二乘拟合得 E=1.500 V、r=1.000 Ω');
var f3 = Emf.fitLine([{ I: 0.5, U: 1.03 }, { I: Emf.current(1, 10), U: Emf.measuredU(1, 10, 0.03) }]);
check(f3 && near(f3.E, 1.545, 1e-6) && near(f3.r, 1.03, 1e-6), 'WL-15 模型：误差 3% 拟合得 E测=1.545 V、r测=1.03 Ω（均偏大 3%）');
var f12 = Emf.fitLine([{ I: 0.5, U: Emf.measuredU(1, 2, 0.12) }, { I: Emf.current(1, 10), U: Emf.measuredU(1, 10, 0.12) }]);
check(f12 && near(f12.E, 1.68, 1e-6) && near(f12.r, 1.12, 1e-6), 'WL-15 反例：误差 12% 拟合得 E测=1.68 V、r测=1.12 Ω（均偏大 12%）');
check(Emf.fitLine([{ I: 0.5, U: 1.0 }]) === null && Emf.fitLine([{ I: 0.5, U: 1.0 }, { I: 0.5, U: 1.0 }]) === null, 'WL-15 模型：少于 2 点或电流全相同（同一工作点）时无法拟合，返回 null');

var storeE = KP.createStore(KP.memoryStorage(), KP.storageKey(Emf.definition));
var emf = K.mount(Emf, { store: storeE, now: now }); emf.reset();
check(emf.run().result.status === 'not-set' && emf.session().pendingRun.result.observationEligible === false, 'WL-15：未设参数时运行不可观测');
throws(function () { emf.observe(); }, 'WL-15：未设参数不能记录观测');
throws(function () { emf.dispatch({ type: 'emf/set-r', payload: { r: 1.5 } }); }, 'WL-15：非档位内阻 1.5 Ω 拒绝', /只允许 0\.5 \/ 1\.0 \/ 2\.0/);
throws(function () { emf.dispatch({ type: 'emf/set-load', payload: { R: 20 } }); }, 'WL-15：非档位外电阻 20 Ω 拒绝', /只允许 1\.0 \/ 2\.0/);
throws(function () { emf.dispatch({ type: 'emf/set-error', payload: { err: 0.05 } }); }, 'WL-15：非档位误差 0.05 拒绝', /只允许 0 \/ 0\.03/);
throws(function () { emf.dispatch({ type: 'emf/nope', payload: {} }); }, 'WL-15：未声明动作拒绝');
emf.dispatch({ type: 'emf/set-r', payload: { r: 1.0 } });
check(emf.session().state.set === true && emf.session().state.r === 1.0, 'WL-15：设内阻档 r=1.0 Ω 后 set=true');
throws(function () { emf.predict({ metricId: 'circuit.P', value: 0.5, rationale: 'x' }); }, 'WL-15：外电路功率 P 不开放预测', /不开放预测/);
emf.predict({ metricId: 'circuit.I', value: 0.50, rationale: 'I=E/(R+r)=1.5/3' });
emf.run(); var e1 = emf.observe().observation;
check(near(metric(e1, 'circuit.I'), 0.5, 1e-9) && near(metric(e1, 'circuit.U'), 1.0, 1e-9) && near(metric(e1, 'circuit.P'), 0.5, 1e-9), 'WL-15：默认 r=1.0、R=2.0、误差 0 时 I=0.50 A、U=1.00 V、P=0.50 W');
check(emf.session().predictions[0].hit === true, 'WL-15：电流预测 0.50 命中');
emf.dispatch({ type: 'emf/set-load', payload: { R: 10 } });
emf.predict({ metricId: 'circuit.U', value: 1.364, rationale: 'U=1.5−1.5/11' });
emf.run(); var e2 = emf.observe().observation;
check(near(metric(e2, 'circuit.I'), 0.13636, 1e-5) && near(metric(e2, 'circuit.U'), 1.36364, 1e-5) && emf.session().predictions[1].hit === true, 'WL-15：R=10 Ω 时 I=0.1364 A、U=1.364 V，预测命中');
emf.explain({ text: '改变外电阻 R 得到两组 (I,U)：R=2 Ω 时 0.50 A/1.00 V，R=10 Ω 时 0.136 A/1.364 V；U-I 图截距 1.50 V、斜率绝对值 1.0 Ω。', observationIds: ['o1', 'o2'] });
var ecA = emf.complete().closure.verdict;
check(ecA.code === 'emf-internal-ok' && ecA.pass === true && near(ecA.details.Efit, 1.5, 1e-3) && near(ecA.details.rfit, 1.0, 1e-3), 'WL-15：理想档闭环判定 emf-internal-ok（E测=1.500 V、r测=1.000 Ω）');
check(emf.toLabDone().value.closureVerdict === 'emf-internal-ok' && emf.toLabDone().value.masteryEligible === false, 'WL-15：lab_done 带闭环判定且不计掌握');
emf.save();
var emfB = K.mount(Emf, { store: storeE, now: now });
check(emfB.restore() && emfB.session().observations.length === 2 && emfB.session().state.R === 10 && emfB.session().closure.verdict.code === 'emf-internal-ok', 'WL-15：刷新后恢复观测、外电阻与闭环判定');
check(V.toolBridge(Emf, emfB.session()).view === 'physics', 'WL-15：工具桥 view=physics');
var eg = V.graph(Emf, emfB.session());
check(eg.points.length === 2 && near(eg.points[0].x, 0.5, 1e-9) && near(eg.points[0].y, 1.0, 1e-9), 'WL-15：曲线视图横轴为电流 I、纵轴为路端电压 U（0.5 A → 1.0 V）');
/* 误差 3% 仍通过 */
var emfT = K.mount(Emf, { now: now }); emfT.reset();
emfT.dispatch({ type: 'emf/set-error', payload: { err: 0.03 } });
emfT.predict({ metricId: 'circuit.U', value: 1.03, rationale: 'U测=U×1.03' }); emfT.run(); emfT.observe();
emfT.dispatch({ type: 'emf/set-load', payload: { R: 10 } });
emfT.predict({ metricId: 'circuit.U', value: 1.405, rationale: 'U测=1.364×1.03' }); emfT.run(); emfT.observe();
emfT.explain({ text: '误差 3% 时两组 U测 为 1.03 V 和 1.405 V，拟合 E测=1.545 V、r测=1.03 Ω，相对误差 3% ≤ 5%。', observationIds: ['o1', 'o2'] });
var et = emfT.complete().closure.verdict;
check(et.code === 'emf-internal-ok' && et.pass === true && near(et.details.relE, 3, 1e-2) && near(et.details.relR, 3, 1e-2), 'WL-15：误差 3% 闭环判定 emf-internal-ok（E测、r测 均偏大 3% ≤ 5%）');
/* 误差 12% 偏差分支 */
var emfD = K.mount(Emf, { now: now }); emfD.reset();
emfD.dispatch({ type: 'emf/set-error', payload: { err: 0.12 } });
emfD.predict({ metricId: 'circuit.U', value: 1.12, rationale: 'U测=1.0×1.12' }); emfD.run(); var ed1 = emfD.observe().observation;
check(near(metric(ed1, 'circuit.U'), 1.12, 1e-9) && near(metric(ed1, 'circuit.I'), 0.5, 1e-9), 'WL-15：误差 12% 时 U测=1.12 V（I=0.50 A 不变）');
emfD.dispatch({ type: 'emf/set-load', payload: { R: 10 } });
emfD.predict({ metricId: 'circuit.U', value: 1.527, rationale: 'U测=1.364×1.12' }); emfD.run(); emfD.observe();
emfD.explain({ text: '电压表读数偏大 12%：拟合 E测=1.68 V、r测=1.12 Ω，均偏大 12% 超过 5%，不能作为测量结果。', observationIds: ['o1', 'o2'] });
var edc = emfD.complete().closure.verdict;
check(edc.code === 'emf-internal-deviation' && edc.pass === false && near(edc.details.Efit, 1.68, 1e-3) && near(edc.details.rfit, 1.12, 1e-3), 'WL-15：误差 12% 闭环判定 emf-internal-deviation（E测=1.680 V、r测=1.120 Ω，不通过）');
/* 同一工作点两组观测 → insufficient-variation */
var emfS = K.mount(Emf, { now: now }); emfS.reset();
emfS.dispatch({ type: 'emf/set-load', payload: { R: 2.0 } });
emfS.predict({ metricId: 'circuit.I', value: 0.5, rationale: 'I=1.5/3' }); emfS.run(); emfS.observe();
emfS.predict({ metricId: 'circuit.U', value: 1.0, rationale: 'U=I×R' }); emfS.run(); emfS.observe();
emfS.explain({ text: '两组观测外电阻都是 2.0 Ω，电流相同，只有一个方程，无法同时确定 E 和 r。', observationIds: ['o1', 'o2'] });
check(emfS.complete().closure.verdict.code === 'insufficient-variation' && emfS.session().closure.verdict.pass === false, 'WL-15：同一工作点闭环判定 insufficient-variation（不通过）');
/* 预测不命中仍可完成 */
var emfM = K.mount(Emf, { now: now }); emfM.reset();
emfM.dispatch({ type: 'emf/set-r', payload: { r: 2.0 } });
emfM.dispatch({ type: 'emf/set-load', payload: { R: 1.0 } });
emfM.predict({ metricId: 'circuit.I', value: 0.9, rationale: '故意猜错' }); emfM.run(); var em1 = emfM.observe().observation;
check(near(metric(em1, 'circuit.I'), 0.5, 1e-9) && near(metric(em1, 'circuit.U'), 0.5, 1e-9) && emfM.session().predictions[0].hit === false, 'WL-15：r=2.0、R=1.0 时 I=0.50 A、U=0.50 V，预测 0.9 不命中');
emfM.dispatch({ type: 'emf/set-load', payload: { R: 10.0 } });
emfM.predict({ metricId: 'circuit.U', value: 1.25, rationale: 'U=1.5×10/(10+2)' }); emfM.run(); emfM.observe();
emfM.explain({ text: 'r=2.0 Ω 时两组数据 (0.50,0.50) 与 (0.125,1.25) 拟合得 E=1.50 V、r=2.00 Ω，预测不命中仍可完成。', observationIds: ['o1', 'o2'] });
check(emfM.complete().closure.verdict.code === 'emf-internal-ok' && emfM.session().closure.verdict.pass === true, 'WL-15：预测不命中仍可完成并判定 emf-internal-ok');

var out = { suite: 'lab-electro-b6', pass: pass, fail: failures.length, failures: failures };
console.log(JSON.stringify(out, null, 2));
process.exit(failures.length ? 1 : 0);
