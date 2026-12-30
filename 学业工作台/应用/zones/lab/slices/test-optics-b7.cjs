/* test-optics-b7.cjs — 光学与电磁第七批切片（WL-18 玻璃折射率 / WL-19 双缝干涉测波长 / WL-20 电磁感应方向 / WL-21 变压器电压比）端到端测试
 * 运行：node zones/lab/slices/test-optics-b7.cjs   输出 JSON，失败 exit 1。
 */
'use strict';
var K = require('../lab-kernel/lab-kernel.js'), KP = require('../lab-kernel/lab-kernel-persistence.js'), V = require('../lab-kernel/lab-kernel-views.js');
var Ref = require('./wl-optics-refraction.js'), Dbl = require('./wl-optics-doubleslit.js'), Ind = require('./wl-electromag-induction.js'), Trf = require('./wl-electromag-transformer.js');
var pass = 0, failures = [], perSlice = {}, cur = '';
function check(ok, name) { if (ok) { pass++; perSlice[cur] = (perSlice[cur] || 0) + 1; } else failures.push(name); }
function throws(fn, name, re) { try { fn(); failures.push(name + '：未抛错'); } catch (e) { if (re && !re.test(e.message)) failures.push(name + '：错误信息不符：' + e.message); else { pass++; perSlice[cur] = (perSlice[cur] || 0) + 1; } } }
function metric(obs, id) { var m = obs.metrics.filter(function (x) { return x.id === id; })[0]; return m ? m.value : NaN; }
function near(a, b, eps) { return Math.abs(a - b) <= (eps || 1e-9); }
var clock = 1700000000000, now = function () { return ++clock; };

/* ---------- 0. 切片合法性与证据边界（每条切片 4 项） ---------- */
[[Ref, 'wl-optics-refraction'], [Dbl, 'wl-optics-doubleslit'], [Ind, 'wl-electromag-induction'], [Trf, 'wl-electromag-transformer']].forEach(function (pair) {
  var S = pair[0], n = pair[1]; cur = n;
  check(K.validateSlice(S).ok, '切片合法：' + n + ' ' + JSON.stringify(K.validateSlice(S).errors));
  check(S.definition.evidence.grade === 'B' && S.definition.evidence.kind === 'simulation' && S.definition.evidence.masteryEligible === false, 'B 类证据边界写进定义：' + n);
  check(S.definition.steps.length === 5 && S.definition.steps.map(function (s) { return s.phase; }).join(',') === 'orient,predict,operate,observe,explain', '五步相位顺序正确：' + n);
  check(/^wb-lab-slice-[a-z0-9-]+-v1$/.test(S.definition.persistence.key) && KP.storageKey(S.definition) === S.definition.persistence.key, '独立存储键命名合法：' + n);
});

/* ============================================================
 * 1. WL-18 测量玻璃的折射率（插针法·n = sin i / sin r）
 * ============================================================ */
cur = 'wl-optics-refraction';
check(near(Ref.measR(30, 'crown', 0), 19.20, 0.01) && near(Ref.nMeasured(30, 'crown', 0), 1.52, 1e-9), 'WL-18 模型：冕牌玻璃 i=30° → r=19.20°、n=sin i/sin r=1.520');
check(near(Ref.measR(60, 'crown', 0), 34.73, 0.01) && near(Ref.measR(45, 'acrylic', 0), 28.33, 0.01), 'WL-18 模型：冕牌玻璃 i=60° → r=34.73°；有机玻璃 i=45° → r=28.33°');
check(near(Ref.measR(30, 'flint', 0), 17.64, 0.01) && near(Ref.nMeasured(45, 'acrylic', 0), 1.49, 1e-9), 'WL-18 模型：火石玻璃 i=30° → r=17.64°；有机玻璃 n=1.490');
check(near(Ref.criticalAngle('crown'), 41.14, 0.01) && near(Ref.criticalAngle('flint'), 37.31, 0.01) && near(Ref.criticalAngle('acrylic'), 42.16, 0.01), 'WL-18 模型：全反射临界角 C=arcsin(1/n₀)：冕牌 41.14°、火石 37.31°、有机玻璃 42.16°');
check(near(Ref.measR(15, 'crown', 0.5), 10.30, 0.02) && near(Ref.nMeasured(15, 'crown', 0.5), 1.448, 0.002) && near(Ref.relError(15, 'crown', 0.5), 4.80, 0.05), 'WL-18 模型：插针偏差 0.5°、i=15° → r测=10.30°、n测=1.448、相对误差 4.80%');
check(near(Ref.measR(60, 'crown', 0.5), 35.23, 0.02) && near(Ref.nMeasured(60, 'crown', 0.5), 1.501, 0.002) && near(Ref.relError(60, 'crown', 0.5), 1.24, 0.03), 'WL-18 模型：插针偏差 0.5°、i=60° → r测=35.23°、n测=1.501、相对误差 1.24%');
check(near(Ref.nMeasured(15, 'crown', 3), 1.168, 0.002) && near(Ref.relError(15, 'crown', 3), 23.17, 0.1), 'WL-18 模型：插针偏差 3°、i=15° → n测=1.168、相对误差 23.17%');
check(near(Ref.measR(60, 'crown', 3), 37.73, 0.02) && near(Ref.nMeasured(60, 'crown', 3), 1.415, 0.002) && near(Ref.relError(60, 'crown', 3), 6.90, 0.05), 'WL-18 模型：插针偏差 3°、i=60° → r测=37.73°、n测=1.415、相对误差 6.90% > 5%');
check(near(Ref.nMeasured(60, 'flint', 3), 1.523, 0.002) && near(Ref.relError(60, 'flint', 3), 7.71, 0.05), 'WL-18 反例：火石玻璃同样 3° 偏差时 n测=1.523，相对误差 7.71% 超过 5%');
check(Ref.relError(15, 'crown', 0.5) > Ref.relError(60, 'crown', 0.5) * 3, 'WL-18 反例：同样的 0.5° 插针偏差在 i=15° 时误差 4.80% 约为 i=60° 时 1.24% 的 3.9 倍——入射角过小会放大误差');
check(Ref.runner.closure({ glass: 'crown', i: 30, dr: 0, set: false }, { observations: [] }).code === 'not-set' && Ref.runner.closure({ glass: 'diamond', i: 30, dr: 0, set: true }, { observations: [] }).code === 'bad-state', 'WL-18：closure 未设参数判 not-set、非法参数判 bad-state');

var storeRef = KP.createStore(KP.memoryStorage(), KP.storageKey(Ref.definition));
var ref = K.mount(Ref, { store: storeRef, now: now }); ref.reset();
check(ref.run().result.status === 'not-set' && ref.session().pendingRun.result.observationEligible === false, 'WL-18：未设参数时运行不可观测');
throws(function () { ref.observe(); }, 'WL-18：未设参数不能记录观测');
throws(function () { ref.dispatch({ type: 'optic/set-glass', payload: { glass: 'diamond' } }); }, 'WL-18：未列玻璃 diamond 拒绝', /crown \/ flint \/ acrylic/);
throws(function () { ref.dispatch({ type: 'optic/set-angle', payload: { i: 20 } }); }, 'WL-18：非档位入射角 20° 拒绝', /只允许 15 \/ 30 \/ 45 \/ 60/);
throws(function () { ref.dispatch({ type: 'optic/set-angle', payload: { i: 30.5 } }); }, 'WL-18：非整数入射角 30.5° 拒绝', /必须是整数/);
throws(function () { ref.dispatch({ type: 'optic/set-error', payload: { dr: 1 } }); }, 'WL-18：非档位插针偏差 1° 拒绝', /只允许 0 \/ 0\.5 \/ 3/);
throws(function () { ref.dispatch({ type: 'optic/nope', payload: {} }); }, 'WL-18：未声明动作拒绝');
ref.dispatch({ type: 'optic/set-angle', payload: { i: 30 } });
check(ref.session().state.set === true && ref.session().state.i === 30, 'WL-18：设入射角 30° 后 set=true');
throws(function () { ref.predict({ metricId: 'optic.C', value: 41, rationale: 'x' }); }, 'WL-18：全反射临界角 C 不开放预测', /不开放预测/);
ref.predict({ metricId: 'optic.r', value: 19.20, rationale: 'sin i = n sin r → r=arcsin(sin30°/1.52)' });
ref.run(); var rf1 = ref.observe().observation;
check(near(metric(rf1, 'optic.r'), 19.20, 0.01) && near(metric(rf1, 'optic.n'), 1.52, 1e-9) && near(metric(rf1, 'optic.C'), 41.14, 0.01), 'WL-18：默认冕牌玻璃、i=30°、偏差 0° 时 r测=19.20°、n测=1.520、C=41.14°');
check(ref.session().predictions[0].hit === true, 'WL-18：折射角预测 19.20 命中');
ref.dispatch({ type: 'optic/set-angle', payload: { i: 60 } });
ref.predict({ metricId: 'optic.n', value: 1.52, rationale: 'n=sin i/sin r 不随入射角变化' });
ref.run(); var rf2 = ref.observe().observation;
check(near(metric(rf2, 'optic.r'), 34.73, 0.01) && near(metric(rf2, 'optic.n'), 1.52, 1e-9) && ref.session().predictions[1].hit === true, 'WL-18：i=60° 时 r测=34.73°、n测 仍为 1.520，预测命中（2 组观测）');
ref.explain({ text: 'i 从 30° 增到 60°：r测 从 19.20° 增到 34.73°，而 n=sin i/sin r 保持 1.520 不变，说明折射率由玻璃本身决定。', observationIds: ['o1', 'o2'] });
var rcA = ref.complete().closure.verdict;
check(rcA.code === 'refraction-ok' && rcA.pass === true && rcA.details.relErrorPct === 0, 'WL-18：多个入射角、理想对准闭环判定 refraction-ok');
check(ref.toLabDone().value.closureVerdict === 'refraction-ok' && ref.toLabDone().value.masteryEligible === false, 'WL-18：lab_done 带闭环判定且不计掌握');
ref.save();
var refB = K.mount(Ref, { store: storeRef, now: now });
check(refB.restore() && refB.session().observations.length === 2 && refB.session().state.i === 60 && refB.session().closure.verdict.code === 'refraction-ok', 'WL-18：刷新后恢复观测、入射角与闭环判定');
check(V.toolBridge(Ref, refB.session()).view === 'physics', 'WL-18：工具桥 view=physics');
var rg = V.graph(Ref, refB.session());
check(rg.points.length === 2 && near(rg.points[0].x, 30, 1e-9) && near(rg.points[0].y, 19.20, 0.01) && near(rg.points[1].x, 60, 1e-9) && near(rg.points[1].y, 34.73, 0.01), 'WL-18：曲线视图横轴为入射角 i、纵轴为折射角 r（30°→19.20°、60°→34.73°）');
/* 单一入射角 → single-angle（不通过） */
var refS = K.mount(Ref, { now: now }); refS.reset();
refS.dispatch({ type: 'optic/set-angle', payload: { i: 30 } });
refS.predict({ metricId: 'optic.r', value: 19.20, rationale: 'sin30/sin r' }); refS.run(); var rs1 = refS.observe().observation;
check(near(metric(rs1, 'optic.r'), 19.20, 0.01), 'WL-18：单一入射角 30° 时 r测=19.20°');
refS.predict({ metricId: 'optic.n', value: 1.52, rationale: 'n=sin i/sin r' }); refS.run(); refS.observe();
refS.explain({ text: '两次都用入射角 30° 测同一块玻璃，只测了一个入射角，还不能说明 n 与入射角无关。', observationIds: ['o1', 'o2'] });
check(refS.complete().closure.verdict.code === 'single-angle' && refS.session().closure.verdict.pass === false, 'WL-18：同一入射角两组观测闭环判定 single-angle（不通过）');
/* 0.5° 偏差、入射角 15°→30°：误差仍在 5% 内 → refraction-ok */
var refT = K.mount(Ref, { now: now }); refT.reset();
refT.dispatch({ type: 'optic/set-error', payload: { dr: 0.5 } });
refT.dispatch({ type: 'optic/set-angle', payload: { i: 15 } });
refT.predict({ metricId: 'optic.r', value: 10.30, rationale: 'i=15°+插针偏差 0.5°' }); refT.run(); var rt1 = refT.observe().observation;
check(near(metric(rt1, 'optic.r'), 10.30, 0.02) && near(metric(rt1, 'optic.n'), 1.448, 0.002), 'WL-18：偏差 0.5°、i=15° 时 r测=10.30°、n测=1.448');
refT.dispatch({ type: 'optic/set-angle', payload: { i: 30 } });
refT.predict({ metricId: 'optic.n', value: 1.483, rationale: '偏差 0.5° 时 n测≈1.483' }); refT.run(); var rt2 = refT.observe().observation;
check(near(metric(rt2, 'optic.n'), 1.483, 0.002) && refT.session().predictions[1].hit === true, 'WL-18：偏差 0.5°、i=30° 时 n测=1.483，预测命中');
refT.explain({ text: '插针偏差 0.5° 时 i 从 15° 到 30°，n测 分别为 1.448 与 1.483，相对误差 4.80% 与 2.44% 均在 5% 以内。', observationIds: ['o1', 'o2'] });
var rtC = refT.complete().closure.verdict;
check(rtC.code === 'refraction-ok' && rtC.pass === true && near(rtC.details.relErrorPct, 2.44, 0.05), 'WL-18：0.5° 偏差闭环判定 refraction-ok（当前 i=30° 相对误差 2.44% ≤ 5%）');
/* 3° 偏差 → refraction-deviation（含预测不命中） */
var refD = K.mount(Ref, { now: now }); refD.reset();
refD.dispatch({ type: 'optic/set-error', payload: { dr: 3 } });
refD.predict({ metricId: 'optic.r', value: 30, rationale: '故意猜错（以为仍是 19.20°）' }); refD.run(); var rd1 = refD.observe().observation;
check(near(metric(rd1, 'optic.r'), 22.20, 0.02) && near(metric(rd1, 'optic.n'), 1.323, 0.002) && refD.session().predictions[0].hit === false, 'WL-18：偏差 3°、i=30° 时 r测=22.20°、n测=1.323，预测 30° 不命中');
refD.dispatch({ type: 'optic/set-angle', payload: { i: 45 } });
refD.predict({ metricId: 'optic.n', value: 1.384, rationale: 'i=45°+偏差 3°' }); refD.run(); refD.observe();
refD.explain({ text: '插针偏差 3°：i=30° 时 n测=1.323，i=45° 时 n测=1.384，相对误差 8.94% 超过 5%，不能作为折射率测量结果。', observationIds: ['o1', 'o2'] });
var rdC = refD.complete().closure.verdict;
check(rdC.code === 'refraction-deviation' && rdC.pass === false && near(rdC.details.relErrorPct, 8.94, 0.05), 'WL-18：偏差 3° 闭环判定 refraction-deviation（当前 i=45° 相对误差 8.94% > 5%，不通过）');
check(rdC.details.n === 1.384 && rdC.details.criticalAngle === 41.14, 'WL-18：闭环 details 带 n测=1.384 与临界角 41.14°');
/* 换火石玻璃：n=1.65、C=37.31° */
var refF = K.mount(Ref, { now: now }); refF.reset();
refF.dispatch({ type: 'optic/set-glass', payload: { glass: 'flint' } });
refF.dispatch({ type: 'optic/set-angle', payload: { i: 45 } });
refF.predict({ metricId: 'optic.n', value: 1.65, rationale: '火石玻璃 n₀=1.65' }); refF.run(); var rfF1 = refF.observe().observation;
check(near(metric(rfF1, 'optic.n'), 1.65, 1e-9) && near(metric(rfF1, 'optic.C'), 37.31, 0.01), 'WL-18：火石玻璃 i=45° 时 n测=1.650、C=37.31°');
refF.dispatch({ type: 'optic/set-angle', payload: { i: 60 } });
refF.predict({ metricId: 'optic.r', value: 31.66, rationale: 'sin60/sin r = 1.65' }); refF.run(); var rfF2 = refF.observe().observation;
check(near(metric(rfF2, 'optic.r'), 31.66, 0.02) && near(metric(rfF2, 'optic.n'), 1.65, 1e-9), 'WL-18：火石玻璃 i=60° 时 r测=31.66°、n测=1.650');
refF.explain({ text: '火石玻璃 n₀=1.65：i=45° 与 60° 时 n测 都是 1.650，且临界角 C=arcsin(1/1.65)=37.31° 比冕牌玻璃小。', observationIds: ['o1', 'o2'] });
check(refF.complete().closure.verdict.code === 'refraction-ok' && refF.session().closure.verdict.details.glass === 'flint', 'WL-18：火石玻璃多入射角闭环判定 refraction-ok');

/* ============================================================
 * 2. WL-19 用双缝干涉测量光的波长（Δy = λL/d）
 * ============================================================ */
cur = 'wl-optics-doubleslit';
check(near(Dbl.dy(550, 0.20, 0.80), 2.2, 1e-9) && near(Dbl.dy(650, 0.20, 0.80), 2.6, 1e-9) && near(Dbl.dy(450, 0.20, 0.80), 1.8, 1e-9), 'WL-19 模型：d=0.20 mm、L=0.80 m 时 Δy=λL/d：红 2.60 mm、绿 2.20 mm、蓝 1.80 mm');
check(near(Dbl.dy(550, 0.10, 0.80), 4.4, 1e-9) && near(Dbl.dy(550, 0.30, 0.80), 1.4667, 1e-4), 'WL-19 模型：d=0.10 mm → Δy=4.40 mm；d=0.30 mm → Δy=1.467 mm（Δy∝1/d）');
check(near(Dbl.dy(550, 0.20, 1.00), 2.75, 1e-9) && near(Dbl.dy(550, 0.20, 0.50), 1.375, 1e-9), 'WL-19 模型：L=1.00 m → Δy=2.75 mm；L=0.50 m → Δy=1.375 mm（Δy∝L）');
check(near(Dbl.dy(650, 0.10, 1.00), 6.5, 1e-9) && near(Dbl.dy(450, 0.30, 0.50), 0.75, 1e-9), 'WL-19 模型：红 650 nm、d=0.10 mm、L=1.00 m → 6.50 mm；蓝 450 nm、d=0.30 mm、L=0.50 m → 0.750 mm');
check(near(Dbl.measuredDy(550, 0.20, 0.80, 0.03), 2.266, 1e-6) && near(Dbl.measuredLambda(550, 0.20, 0.80, 0.03), 566.5, 1e-6) && near(Dbl.relError(0.03), 3, 1e-9), 'WL-19 模型：误差 3% 时 Δy测=2.266 mm、λ测=566.5 nm、相对误差 3%');
check(near(Dbl.measuredDy(550, 0.20, 0.80, 0.12), 2.464, 1e-6) && near(Dbl.measuredLambda(550, 0.20, 0.80, 0.12), 616.0, 1e-6) && near(Dbl.relError(0.12), 12, 1e-9), 'WL-19 模型：误差 12% 时 Δy测=2.464 mm、λ测=616.0 nm、相对误差 12%');
check(near(Dbl.measuredLambda(650, 0.20, 0.80, 0.12), 728.0, 1e-6) && near(Dbl.measuredDy(650, 0.20, 0.80, 0.12), 2.912, 1e-6), 'WL-19 模型：红光 650 nm、误差 12% 时 Δy测=2.912 mm、λ测=728.0 nm');
check(near(Dbl.measuredLambda(550, 0.20, 0.80, 0) / Dbl.measuredLambda(550, 0.20, 0.80, 0.03), 1 / 1.03, 1e-9), 'WL-19 反例：误差档只把 λ测 整体放大 1+δ 倍，不改变 Δy∝λ、∝L、∝1/d 的比例关系');
check(Dbl.runner.closure({ lam: 550, d: 0.2, L: 0.8, err: 0, set: false }, { observations: [] }).code === 'not-set' && Dbl.runner.closure({ lam: 500, d: 0.2, L: 0.8, err: 0, set: true }, { observations: [] }).code === 'bad-state', 'WL-19：closure 未设参数判 not-set、非法参数判 bad-state');

var storeDbl = KP.createStore(KP.memoryStorage(), KP.storageKey(Dbl.definition));
var dbl = K.mount(Dbl, { store: storeDbl, now: now }); dbl.reset();
check(dbl.run().result.status === 'not-set' && dbl.session().pendingRun.result.observationEligible === false, 'WL-19：未设参数时运行不可观测');
throws(function () { dbl.observe(); }, 'WL-19：未设参数不能记录观测');
throws(function () { dbl.dispatch({ type: 'fringe/set-wavelength', payload: { lam: 500 } }); }, 'WL-19：未列波长 500 nm 拒绝', /只允许 650 \/ 550 \/ 450/);
throws(function () { dbl.dispatch({ type: 'fringe/set-separation', payload: { d: 0.25 } }); }, 'WL-19：非档位双缝间距 0.25 mm 拒绝', /只允许 0\.10/);
throws(function () { dbl.dispatch({ type: 'fringe/set-screen', payload: { L: 0.60 } }); }, 'WL-19：非档位屏距 0.60 m 拒绝', /只允许 0\.50/);
throws(function () { dbl.dispatch({ type: 'fringe/set-error', payload: { err: 0.05 } }); }, 'WL-19：非档位误差 0.05 拒绝', /只允许 0 \/ 0\.03/);
throws(function () { dbl.dispatch({ type: 'fringe/nope', payload: {} }); }, 'WL-19：未声明动作拒绝');
dbl.dispatch({ type: 'fringe/set-wavelength', payload: { lam: 550 } });
check(dbl.session().state.set === true && dbl.session().state.lam === 550, 'WL-19：设绿光 550 nm 后 set=true');
throws(function () { dbl.predict({ metricId: 'fringe.relError', value: 0, rationale: 'x' }); }, 'WL-19：相对误差读数不开放预测', /不开放预测/);
dbl.predict({ metricId: 'fringe.dy', value: 2.20, rationale: 'Δy=λL/d=550×0.8/0.20×10⁻³' });
dbl.run(); var db1 = dbl.observe().observation;
check(near(metric(db1, 'fringe.dy'), 2.2, 1e-9) && near(metric(db1, 'fringe.lambda'), 550, 1e-6) && near(metric(db1, 'fringe.relError'), 0, 1e-9), 'WL-19：默认绿光 550 nm、d=0.20 mm、L=0.80 m、误差 0% 时 Δy测=2.20 mm、λ测=550.0 nm、误差 0%');
check(dbl.session().predictions[0].hit === true, 'WL-19：条纹间距预测 2.20 命中');
dbl.dispatch({ type: 'fringe/set-wavelength', payload: { lam: 650 } });
dbl.predict({ metricId: 'fringe.dy', value: 2.60, rationale: '红光 650 nm：Δy=650×0.8/0.20×10⁻³' });
dbl.run(); var db2 = dbl.observe().observation;
check(near(metric(db2, 'fringe.dy'), 2.6, 1e-9) && near(metric(db2, 'fringe.lambda'), 650, 1e-6) && dbl.session().predictions[1].hit === true, 'WL-19：换 650 nm 后 Δy测=2.60 mm、λ测=650.0 nm，预测命中');
dbl.explain({ text: 'd 与 L 不变只换单色光：λ 从 550 nm 到 650 nm，Δy测 从 2.20 mm 到 2.60 mm，Δy 与波长成正比。', observationIds: ['o1', 'o2'] });
var dcA = dbl.complete().closure.verdict;
check(dcA.code === 'dy-proportional-to-wavelength' && dcA.pass === true, 'WL-19：只改变波长闭环判定 dy-proportional-to-wavelength');
check(dbl.toLabDone().value.closureVerdict === 'dy-proportional-to-wavelength' && dbl.toLabDone().value.masteryEligible === false, 'WL-19：lab_done 带闭环判定且不计掌握');
dbl.save();
var dblB = K.mount(Dbl, { store: storeDbl, now: now });
check(dblB.restore() && dblB.session().observations.length === 2 && dblB.session().state.lam === 650 && dblB.session().closure.verdict.code === 'dy-proportional-to-wavelength', 'WL-19：刷新后恢复观测、波长与闭环判定');
check(V.toolBridge(Dbl, dblB.session()).view === 'physics', 'WL-19：工具桥 view=physics');
var dg = V.graph(Dbl, dblB.session());
check(dg.points.length === 2 && near(dg.points[0].x, 550, 1e-9) && near(dg.points[0].y, 2.2, 1e-9) && near(dg.points[1].x, 650, 1e-9) && near(dg.points[1].y, 2.6, 1e-9), 'WL-19：曲线视图横轴为波长 λ、纵轴为条纹间距 Δy（550 nm→2.20 mm、650 nm→2.60 mm）');
/* 单一设置 → single-setting（不通过） */
var dblS = K.mount(Dbl, { now: now }); dblS.reset();
dblS.dispatch({ type: 'fringe/set-wavelength', payload: { lam: 550 } });
dblS.predict({ metricId: 'fringe.dy', value: 2.20, rationale: 'Δy=λL/d' }); dblS.run(); dblS.observe();
dblS.predict({ metricId: 'fringe.lambda', value: 550, rationale: 'λ=Δy·d/L' }); dblS.run(); dblS.observe();
dblS.explain({ text: '两次观测的波长、双缝间距与屏距完全相同，没有做控制变量对比，不能说明 Δy 与 λ、d、L 的关系。', observationIds: ['o1', 'o2'] });
check(dblS.complete().closure.verdict.code === 'single-setting' && dblS.session().closure.verdict.pass === false, 'WL-19：两组相同设置闭环判定 single-setting（不通过）');
/* 只改变双缝间距 d → dy-inversely-proportional-to-d */
var dblD = K.mount(Dbl, { now: now }); dblD.reset();
dblD.dispatch({ type: 'fringe/set-separation', payload: { d: 0.10 } });
dblD.predict({ metricId: 'fringe.dy', value: 4.40, rationale: 'd 减半 Δy 加倍：550×0.8/0.10×10⁻³' }); dblD.run(); var dd1 = dblD.observe().observation;
check(near(metric(dd1, 'fringe.dy'), 4.4, 1e-9) && near(metric(dd1, 'fringe.lambda'), 550, 1e-6), 'WL-19：d=0.10 mm 时 Δy测=4.40 mm、λ测=550.0 nm');
dblD.dispatch({ type: 'fringe/set-separation', payload: { d: 0.30 } });
dblD.predict({ metricId: 'fringe.dy', value: 1.467, rationale: 'd=0.30 mm：Δy=550×0.8/0.30×10⁻³' }); dblD.run(); var dd2 = dblD.observe().observation;
check(near(metric(dd2, 'fringe.dy'), 1.4667, 1e-4) && dblD.session().predictions[1].hit === true, 'WL-19：d=0.30 mm 时 Δy测=1.467 mm，预测命中');
dblD.explain({ text: 'λ 与 L 不变只改变双缝间距 d：d 从 0.10 mm 到 0.30 mm，Δy测 从 4.40 mm 到 1.467 mm，Δy 与 d 成反比。', observationIds: ['o1', 'o2'] });
check(dblD.complete().closure.verdict.code === 'dy-inversely-proportional-to-d' && dblD.session().closure.verdict.pass === true, 'WL-19：只改变双缝间距闭环判定 dy-inversely-proportional-to-d');
/* 只改变屏距 L → dy-proportional-to-L */
var dblL = K.mount(Dbl, { now: now }); dblL.reset();
dblL.dispatch({ type: 'fringe/set-screen', payload: { L: 0.50 } });
dblL.predict({ metricId: 'fringe.dy', value: 1.375, rationale: 'L=0.50 m：Δy=550×0.50/0.20×10⁻³' }); dblL.run(); var dl1 = dblL.observe().observation;
check(near(metric(dl1, 'fringe.dy'), 1.375, 1e-9), 'WL-19：L=0.50 m 时 Δy测=1.375 mm');
dblL.dispatch({ type: 'fringe/set-screen', payload: { L: 1.00 } });
dblL.predict({ metricId: 'fringe.dy', value: 2.75, rationale: 'L=1.00 m：Δy=550×1.00/0.20×10⁻³' }); dblL.run(); dblL.observe();
dblL.explain({ text: 'λ 与 d 不变只改变屏距 L：L 从 0.50 m 到 1.00 m，Δy测 从 1.375 mm 到 2.75 mm，Δy 与 L 成正比。', observationIds: ['o1', 'o2'] });
check(dblL.complete().closure.verdict.code === 'dy-proportional-to-L' && dblL.session().closure.verdict.pass === true, 'WL-19：只改变屏距闭环判定 dy-proportional-to-L');
/* 同时改变波长与屏距 → fringe-relations-verified */
var dblM = K.mount(Dbl, { now: now }); dblM.reset();
dblM.dispatch({ type: 'fringe/set-wavelength', payload: { lam: 450 } });
dblM.predict({ metricId: 'fringe.dy', value: 1.80, rationale: '蓝光 450 nm：Δy=450×0.8/0.20×10⁻³' }); dblM.run(); dblM.observe();
dblM.dispatch({ type: 'fringe/set-wavelength', payload: { lam: 650 } });
dblM.dispatch({ type: 'fringe/set-screen', payload: { L: 1.00 } });
dblM.predict({ metricId: 'fringe.dy', value: 3.25, rationale: '红光 650 nm、L=1.00 m：Δy=650×1.00/0.20×10⁻³' }); dblM.run(); var dm2 = dblM.observe().observation;
check(near(metric(dm2, 'fringe.dy'), 3.25, 1e-9) && near(metric(dm2, 'fringe.lambda'), 650, 1e-6), 'WL-19：红 650 nm、L=1.00 m 时 Δy测=3.25 mm、λ测=650.0 nm');
dblM.explain({ text: '同时改变波长与屏距：蓝光 450 nm、L=0.8 m 时 Δy=1.80 mm；红光 650 nm、L=1.0 m 时 Δy=3.25 mm，符合 Δy=λL/d。', observationIds: ['o1', 'o2'] });
check(dblM.complete().closure.verdict.code === 'fringe-relations-verified' && dblM.session().closure.verdict.pass === true, 'WL-19：同时改变波长与屏距闭环判定 fringe-relations-verified');
/* 误差 12% → wavelength-deviation（含预测不命中） */
var dblE = K.mount(Dbl, { now: now }); dblE.reset();
dblE.dispatch({ type: 'fringe/set-error', payload: { err: 0.12 } });
dblE.predict({ metricId: 'fringe.dy', value: 2.464, rationale: 'Δy测=2.20×1.12' }); dblE.run(); var de1 = dblE.observe().observation;
check(near(metric(de1, 'fringe.dy'), 2.464, 1e-6) && near(metric(de1, 'fringe.lambda'), 616.0, 1e-6) && near(metric(de1, 'fringe.relError'), 12, 1e-9) && dblE.session().predictions[0].hit === true, 'WL-19：误差 12% 时 Δy测=2.464 mm、λ测=616.0 nm、相对误差 12%');
dblE.dispatch({ type: 'fringe/set-wavelength', payload: { lam: 650 } });
dblE.predict({ metricId: 'fringe.lambda', value: 650, rationale: '故意猜错（忽略 12% 偏差）' }); dblE.run(); var de2 = dblE.observe().observation;
check(near(metric(de2, 'fringe.lambda'), 728.0, 1e-6) && dblE.session().predictions[1].hit === false, 'WL-19：误差 12% 下红光 λ测=728.0 nm，预测 650 不命中');
dblE.explain({ text: '读数偏差 12% 时 λ测=616.0 nm（绿）与 728.0 nm（红），相对误差 12% 超过 5%，不能作为波长测量结果。', observationIds: ['o1', 'o2'] });
var dec = dblE.complete().closure.verdict;
check(dec.code === 'wavelength-deviation' && dec.pass === false && dec.details.relErrorPct === 12, 'WL-19：误差 12% 闭环判定 wavelength-deviation（不通过）');
/* 误差 3% 仍在 5% 内 → 通过 */
var dblT = K.mount(Dbl, { now: now }); dblT.reset();
dblT.dispatch({ type: 'fringe/set-error', payload: { err: 0.03 } });
dblT.predict({ metricId: 'fringe.lambda', value: 566.5, rationale: 'λ测=550×1.03' }); dblT.run(); var dt1 = dblT.observe().observation;
check(near(metric(dt1, 'fringe.dy'), 2.266, 1e-6) && near(metric(dt1, 'fringe.lambda'), 566.5, 1e-6) && dblT.session().predictions[0].hit === true, 'WL-19：误差 3% 时 Δy测=2.266 mm、λ测=566.5 nm，预测命中');
dblT.dispatch({ type: 'fringe/set-wavelength', payload: { lam: 650 } });
dblT.predict({ metricId: 'fringe.lambda', value: 669.5, rationale: 'λ测=650×1.03' }); dblT.run(); dblT.observe();
dblT.explain({ text: '误差 3% 时绿光 λ测=566.5 nm、红光 λ测=669.5 nm，相对误差 3% ≤ 5%，仍可认为测出了波长。', observationIds: ['o1', 'o2'] });
var dtc = dblT.complete().closure.verdict;
check(dtc.code === 'dy-proportional-to-wavelength' && dtc.pass === true && near(dtc.details.relErrorPct, 3, 1e-9), 'WL-19：误差 3% 闭环仍判定通过（相对误差 3% ≤ 5%）');

/* ============================================================
 * 3. WL-20 探究电磁感应产生条件与感应电流方向（楞次定律）
 * ============================================================ */
cur = 'wl-electromag-induction';
check(near(Ind.fluxDelta('N', 'insert'), 8e-5, 1e-12) && near(Ind.fluxDelta('N', 'pull'), -8e-5, 1e-12) && near(Ind.fluxDelta('S', 'insert'), -8e-5, 1e-12) && near(Ind.fluxDelta('S', 'pull'), 8e-5, 1e-12) && Ind.fluxDelta('N', 'rest') === 0, 'WL-20 模型：ΔΦ：N 插入 +8×10⁻⁵ Wb、N 拔出 −8×10⁻⁵、S 插入 −8×10⁻⁵、S 拔出 +8×10⁻⁵、静止 0（向右为正）');
check(near(Ind.fluxRate('N', 'insert', 'fast') * 1e5, 80, 1e-9) && near(Ind.fluxRate('N', 'insert', 'slow') * 1e5, 20, 1e-9) && near(Ind.fluxRate('N', 'pull', 'fast') * 1e5, -80, 1e-9), 'WL-20 模型：ΔΦ/Δt：N 插入快 +80、慢 +20；N 拔出快 −80（×10⁻⁵ Wb/s）');
check(near(Ind.emf('N', 'insert', 'fast') * 1000, 160, 1e-9) && near(Ind.emf('N', 'insert', 'slow') * 1000, 40, 1e-9) && near(Ind.emf('N', 'rest', 'fast'), 0, 1e-12), 'WL-20 模型：|E|=N|ΔΦ/Δt|：快 160 mV、慢 40 mV、静止 0');
check(near(Ind.current('N', 'insert', 'fast') * 1000, 8, 1e-9) && near(Ind.current('N', 'insert', 'slow') * 1000, 2, 1e-9) && near(Ind.current('N', 'rest', 'fast'), 0, 1e-12), 'WL-20 模型：|I|=|E|/R总：快 8.00 mA、慢 2.00 mA、静止 0');
check(Ind.circulation('N', 'insert') === 1 && Ind.circulation('N', 'pull') === -1 && Ind.circulation('S', 'insert') === -1 && Ind.circulation('S', 'pull') === 1 && Ind.circulation('N', 'rest') === 0, 'WL-20 模型（楞次定律）：N 插入 +1 逆时针、N 拔出 −1 顺时针、S 插入 −1、S 拔出 +1、静止 0');
check(Ind.outTerminal('cw', 1) === 'A' && Ind.galvo('cw', 1) === 'left' && Ind.outTerminal('cw', -1) === 'B' && Ind.galvo('cw', -1) === 'right', 'WL-20 模型：顺时针绕向 cw 时逆时针电流由 A 端流出（指针左偏）、顺时针电流由 B 端流出（指针右偏）');
check(Ind.outTerminal('ccw', 1) === 'B' && Ind.galvo('ccw', 1) === 'right' && Ind.outTerminal('ccw', -1) === 'A' && Ind.galvo('ccw', -1) === 'left' && Ind.galvo('cw', 0) === 'none', 'WL-20 模型：逆时针绕向 ccw 时指针偏转方向相反；无电流时指针不偏（none）');
check(Ind.circulation('S', 'insert') === -Ind.circulation('N', 'insert') && Ind.circulation('N', 'pull') === -Ind.circulation('N', 'insert'), 'WL-20 反例：只换磁极或把插入改为拔出，感应电流环绕方向都反向——“增反减同”');
check(Ind.circulation('N', 'insert') === Ind.circulation('N', 'insert') && near(Ind.current('N', 'insert', 'fast') / Ind.current('N', 'insert', 'slow'), 4, 1e-9), 'WL-20 反例：改变快慢只让 |I| 变为 4 倍（8.00 vs 2.00 mA），环绕方向不变');
check(Ind.runner.closure({ pole: 'N', motion: 'insert', winding: 'cw', speed: 'fast', set: false }, { observations: [] }).code === 'not-set' && Ind.runner.closure({ pole: 'X', motion: 'insert', winding: 'cw', speed: 'fast', set: true }, { observations: [] }).code === 'bad-state', 'WL-20：closure 未设参数判 not-set、非法参数判 bad-state');

var storeInd = KP.createStore(KP.memoryStorage(), KP.storageKey(Ind.definition));
var ind = K.mount(Ind, { store: storeInd, now: now }); ind.reset();
check(ind.run().result.status === 'not-set' && ind.session().pendingRun.result.observationEligible === false, 'WL-20：未设参数时运行不可观测');
throws(function () { ind.observe(); }, 'WL-20：未设参数不能记录观测');
throws(function () { ind.dispatch({ type: 'ind/set-pole', payload: { pole: 'X' } }); }, 'WL-20：非法磁极 X 拒绝', /只允许 N \/ S/);
throws(function () { ind.dispatch({ type: 'ind/set-motion', payload: { motion: 'shake' } }); }, 'WL-20：非法运动 shake 拒绝', /只允许 insert \/ pull \/ rest/);
throws(function () { ind.dispatch({ type: 'ind/set-winding', payload: { winding: 'left' } }); }, 'WL-20：非法绕向 left 拒绝', /只允许 cw \/ ccw/);
throws(function () { ind.dispatch({ type: 'ind/set-speed', payload: { speed: 'medium' } }); }, 'WL-20：非法快慢 medium 拒绝', /只允许 slow \/ fast/);
throws(function () { ind.dispatch({ type: 'ind/nope', payload: {} }); }, 'WL-20：未声明动作拒绝');
ind.dispatch({ type: 'ind/set-pole', payload: { pole: 'N' } });
check(ind.session().state.set === true && ind.session().state.pole === 'N', 'WL-20：设 N 极朝线圈后 set=true');
ind.predict({ metricId: 'ind.dir', value: 1, rationale: 'N 极插入：磁通向右增大，感应磁场向左，从磁铁侧看逆时针' });
ind.run(); var i1 = ind.observe().observation;
check(near(metric(i1, 'ind.fluxRate'), 80, 1e-9) && near(metric(i1, 'ind.emf'), 160, 1e-9) && near(metric(i1, 'ind.current'), 8, 1e-9) && metric(i1, 'ind.dir') === 1, 'WL-20：默认 N/插入/cw/快：ΔΦ/Δt=+80×10⁻⁵ Wb/s、|E|=160 mV、|I|=8.00 mA、环绕方向 +1（逆时针）');
check(ind.session().predictions[0].hit === true, 'WL-20：N 插入环绕方向 +1 预测命中');
ind.predict({ metricId: 'ind.current', value: 8, rationale: '|I|=|E|/R总=0.16 V/20 Ω' });
ind.run(); ind.observe();
check(ind.session().predictions[1].hit === true && ind.session().observations.length === 2, 'WL-20：感应电流预测 8.00 mA 命中，共 2 组观测');
ind.explain({ text: 'N 极插入：磁通向右且增大，感应电流磁场向左（阻碍增大、排斥磁铁），从磁铁侧看电流逆时针；|E|=160 mV、|I|=8.00 mA。', observationIds: ['o1', 'o2'] });
var icA = ind.complete().closure.verdict;
check(icA.code === 'induced-ccw' && icA.pass === true && icA.details.outTerminal === 'A' && icA.details.galvo === 'left', 'WL-20：N 插入/cw 闭环判定 induced-ccw（电流由 A 端流出、指针左偏）');
check(ind.toLabDone().value.closureVerdict === 'induced-ccw' && ind.toLabDone().value.masteryEligible === false, 'WL-20：lab_done 带闭环判定且不计掌握');
ind.save();
var indB = K.mount(Ind, { store: storeInd, now: now });
check(indB.restore() && indB.session().observations.length === 2 && indB.session().state.motion === 'insert' && indB.session().closure.verdict.code === 'induced-ccw', 'WL-20：刷新后恢复观测、运动状态与闭环判定');
check(V.toolBridge(Ind, indB.session()).view === 'physics', 'WL-20：工具桥 view=physics');
var ig = V.graph(Ind, indB.session());
check(ig.points.length === 2 && near(ig.points[0].x, 0.5, 1e-9) && near(ig.points[0].y, 8, 1e-9), 'WL-20：曲线视图横轴为磁铁速度 v（0.5 m/s）、纵轴为感应电流 |I|（8.00 mA）');
/* 静止 → no-change（不通过，无电流） */
var indR = K.mount(Ind, { now: now }); indR.reset();
indR.dispatch({ type: 'ind/set-motion', payload: { motion: 'rest' } });
indR.predict({ metricId: 'ind.current', value: 0, rationale: '磁铁静止：磁通不变，无感应电流' }); indR.run(); var ir1 = indR.observe().observation;
check(near(metric(ir1, 'ind.fluxRate'), 0, 1e-12) && near(metric(ir1, 'ind.emf'), 0, 1e-12) && near(metric(ir1, 'ind.current'), 0, 1e-12) && metric(ir1, 'ind.dir') === 0 && indR.session().predictions[0].hit === true, 'WL-20：静止不动时 ΔΦ/Δt=0、|E|=0、|I|=0、环绕方向 0，预测命中');
indR.predict({ metricId: 'ind.dir', value: 0, rationale: '无磁通变化则无感应电流' }); indR.run(); indR.observe();
indR.explain({ text: '磁铁静止不动：穿过线圈的磁通不变，ΔΦ/Δt=0，感应电动势与感应电流都为 0，指针不偏转。', observationIds: ['o1', 'o2'] });
check(indR.complete().closure.verdict.code === 'no-change' && indR.session().closure.verdict.pass === false, 'WL-20：静止无磁通变化闭环判定 no-change（不通过）');
/* N 拔出 → induced-cw（指针右偏） */
var indP = K.mount(Ind, { now: now }); indP.reset();
indP.dispatch({ type: 'ind/set-motion', payload: { motion: 'pull' } });
indP.predict({ metricId: 'ind.fluxRate', value: -80, rationale: 'N 拔出：磁通向右减小，ΔΦ/Δt 为负' }); indP.run(); var ip1 = indP.observe().observation;
check(near(metric(ip1, 'ind.fluxRate'), -80, 1e-9) && near(metric(ip1, 'ind.emf'), 160, 1e-9) && near(metric(ip1, 'ind.current'), 8, 1e-9) && metric(ip1, 'ind.dir') === -1 && indP.session().predictions[0].hit === true, 'WL-20：N 拔出（快）时 ΔΦ/Δt=−80、|E|=160 mV、|I|=8.00 mA、环绕方向 −1（顺时针）');
indP.predict({ metricId: 'ind.dir', value: -1, rationale: '减同：感应磁场向右，从磁铁侧看顺时针' }); indP.run(); indP.observe();
indP.explain({ text: 'N 极拔出：磁通向右减小，感应磁场向右（阻碍减小、吸引磁铁），从磁铁侧看电流顺时针，与插入方向相反。', observationIds: ['o1', 'o2'] });
var ipc = indP.complete().closure.verdict;
check(ipc.code === 'induced-cw' && ipc.pass === true && ipc.details.outTerminal === 'B' && ipc.details.galvo === 'right', 'WL-20：N 拔出/cw 闭环判定 induced-cw（电流由 B 端流出、指针右偏）');
/* 绕向改为逆时针 ccw：环绕方向不变，指针偏转相反 */
var indW = K.mount(Ind, { now: now }); indW.reset();
indW.dispatch({ type: 'ind/set-winding', payload: { winding: 'ccw' } });
indW.predict({ metricId: 'ind.dir', value: 1, rationale: '绕向不改变楞次定律决定的环绕方向' }); indW.run(); var iw1 = indW.observe().observation;
check(metric(iw1, 'ind.dir') === 1 && indW.session().predictions[0].hit === true, 'WL-20：N 插入时改逆时针绕向，环绕方向仍为 +1');
indW.predict({ metricId: 'ind.current', value: 8, rationale: '|I|=8.00 mA' }); indW.run(); indW.observe();
indW.explain({ text: '绕向改成逆时针 ccw：N 插入的环绕方向仍是逆时针，但电流现在由 B 端流出，指针改为右偏。', observationIds: ['o1', 'o2'] });
var iwc = indW.complete().closure.verdict;
check(iwc.code === 'induced-ccw' && iwc.pass === true && iwc.details.outTerminal === 'B' && iwc.details.galvo === 'right', 'WL-20：ccw 绕向闭环判定 induced-ccw，电流由 B 端流出、指针右偏（绕向相反指针偏转相反）');
/* 慢速：大小变小、方向不变 */
var indS = K.mount(Ind, { now: now }); indS.reset();
indS.dispatch({ type: 'ind/set-speed', payload: { speed: 'slow' } });
indS.predict({ metricId: 'ind.fluxRate', value: 20, rationale: '慢速 0.125 m/s：ΔΦ/Δt=8×10⁻⁵/0.4' }); indS.run(); var is1 = indS.observe().observation;
check(near(metric(is1, 'ind.fluxRate'), 20, 1e-9) && near(metric(is1, 'ind.emf'), 40, 1e-9) && near(metric(is1, 'ind.current'), 2, 1e-9) && metric(is1, 'ind.dir') === 1 && indS.session().predictions[0].hit === true, 'WL-20：慢速 N 插入时 ΔΦ/Δt=+20、|E|=40 mV、|I|=2.00 mA、环绕方向仍为 +1');
indS.predict({ metricId: 'ind.emf', value: 40, rationale: '慢速 |E|=200×2×10⁻⁴=40 mV' }); indS.run(); indS.observe();
indS.explain({ text: '慢速插入 N 极：|E|=40 mV、|I|=2.00 mA，是快速时的 1/4，但感应电流环绕方向仍为逆时针。', observationIds: ['o1', 'o2'] });
check(indS.complete().closure.verdict.code === 'induced-ccw' && indS.session().closure.verdict.details.currentMa === 2, 'WL-20：慢速闭环判定 induced-ccw（|I|=2.00 mA）');
/* S 极插入 → induced-cw，含预测不命中 */
var indM = K.mount(Ind, { now: now }); indM.reset();
indM.dispatch({ type: 'ind/set-pole', payload: { pole: 'S' } });
indM.predict({ metricId: 'ind.dir', value: 1, rationale: '故意猜错（照搬 N 极插入的方向）' }); indM.run(); var im1 = indM.observe().observation;
check(metric(im1, 'ind.dir') === -1 && near(metric(im1, 'ind.fluxRate'), -80, 1e-9) && indM.session().predictions[0].hit === false, 'WL-20：S 极插入时磁通向左增大（ΔΦ/Δt=−80），环绕方向 −1，预测 +1 不命中');
indM.predict({ metricId: 'ind.emf', value: 160, rationale: '|E|=N|ΔΦ/Δt|=160 mV' }); indM.run(); indM.observe();
indM.explain({ text: 'S 极插入：磁通向左增大（ΔΦ<0），感应磁场向右（阻碍增大、排斥磁铁），从磁铁侧看电流顺时针，与 N 极插入相反。', observationIds: ['o1', 'o2'] });
check(indM.complete().closure.verdict.code === 'induced-cw' && indM.session().closure.verdict.pass === true, 'WL-20：预测不命中仍可完成并判定 induced-cw');

/* ============================================================
 * 4. WL-21 变压器电压比与能量守恒（理想变压器）
 * ============================================================ */
cur = 'wl-electromag-transformer';
check(near(Trf.u2Of(200, 100, 12), 6, 1e-9) && near(Trf.i2Of(200, 100, 12, 20), 0.3, 1e-9) && near(Trf.i1Of(200, 100, 12, 20), 0.15, 1e-9) && near(Trf.p2Of(200, 100, 12, 20), 1.8, 1e-9) && near(Trf.p1Of(200, 100, 12, 20), 1.8, 1e-9), 'WL-21 模型：n1=200、n2=100、U1=12 V、R=20 Ω → U2=6 V、I2=0.30 A、I1=0.15 A、P1=P2=1.80 W');
check(near(Trf.u2Of(100, 200, 12), 24, 1e-9) && near(Trf.i2Of(100, 200, 12, 20), 1.2, 1e-9) && near(Trf.i1Of(100, 200, 12, 20), 2.4, 1e-9) && near(Trf.p1Of(100, 200, 12, 20), 28.8, 1e-9), 'WL-21 模型：n1=100、n2=200（升压）、U1=12 V、R=20 Ω → U2=24 V、I2=1.20 A、I1=2.40 A、P1=P2=28.8 W');
check(near(Trf.u2Of(400, 100, 24), 6, 1e-9) && near(Trf.i2Of(400, 100, 24, 10), 0.6, 1e-9) && near(Trf.i1Of(400, 100, 24, 10), 0.15, 1e-9) && near(Trf.p1Of(400, 100, 24, 10), 3.6, 1e-9), 'WL-21 模型：n1=400、n2=100、U1=24 V、R=10 Ω → U2=6 V、I2=0.60 A、I1=0.15 A、P1=P2=3.60 W');
check(near(Trf.u2Of(200, 200, 12), 12, 1e-9) && near(Trf.i2Of(200, 200, 12, 20), 0.6, 1e-9) && near(Trf.i1Of(200, 200, 12, 20), 0.6, 1e-9), 'WL-21 模型：n1=n2=200（等匝）时 U2=U1=12 V、I1=I2=0.60 A');
check(Trf.kindOf(100, 200) === 'step-up' && Trf.kindOf(400, 100) === 'step-down' && Trf.kindOf(200, 200) === 'isolation', 'WL-21 模型：n2>n1 升压、n2<n1 降压、n2=n1 等匝（隔离）');
check(near(Trf.u2Of(200, 100, 24), 12, 1e-9) && near(Trf.i2Of(200, 100, 24, 20), 0.6, 1e-9) && near(Trf.i1Of(200, 100, 24, 20), 0.3, 1e-9) && near(Trf.p1Of(200, 100, 24, 20), 7.2, 1e-9), 'WL-21 模型：只改变原线圈电压 U1=24 V → U2=12 V、I2=0.60 A、I1=0.30 A、P1=P2=7.20 W（U2∝U1）');
check(near(Trf.u2Of(200, 100, 12), 6, 1e-9) && near(Trf.i2Of(200, 100, 12, 40), 0.15, 1e-9) && near(Trf.i1Of(200, 100, 12, 40), 0.075, 1e-9) && near(Trf.p1Of(200, 100, 12, 40), 0.9, 1e-9), 'WL-21 模型：只改变负载 R=40 Ω → U2 仍 6 V、I2=0.15 A、I1=0.075 A、P1=P2=0.90 W');
check(near(Trf.u2Of(200, 50, 12), 3, 1e-9) && near(Trf.u2Of(200, 200, 12), 12, 1e-9) && near(Trf.u2Of(200, 200, 12) / Trf.u2Of(200, 50, 12), 4, 1e-9), 'WL-21 模型：n2=50→200 时 U2 从 3 V 到 12 V 变为 4 倍（U2∝n2）');
check(near(Trf.p1Of(200, 100, 12, 20), Trf.p2Of(200, 100, 12, 20), 1e-12) && near(Trf.p1Of(400, 100, 24, 10), Trf.p2Of(400, 100, 24, 10), 1e-12) && near(Trf.p1Of(100, 200, 12, 20), Trf.p2Of(100, 200, 12, 20), 1e-12), 'WL-21 反例/守恒：不同匝数、电压与负载下 P1=U1I1 恒等于 P2=U2I2（能量守恒）');
check(Trf.runner.closure({ n1: 200, n2: 100, U1: 12, R: 20, set: false }, { observations: [] }).code === 'not-set' && Trf.runner.closure({ n1: 150, n2: 100, U1: 12, R: 20, set: true }, { observations: [] }).code === 'bad-state', 'WL-21：closure 未设参数判 not-set、非法参数判 bad-state');

var storeTrf = KP.createStore(KP.memoryStorage(), KP.storageKey(Trf.definition));
var trf = K.mount(Trf, { store: storeTrf, now: now }); trf.reset();
check(trf.run().result.status === 'not-set' && trf.session().pendingRun.result.observationEligible === false, 'WL-21：未设参数时运行不可观测');
throws(function () { trf.observe(); }, 'WL-21：未设参数不能记录观测');
throws(function () { trf.dispatch({ type: 'trans/set-n1', payload: { n1: 150 } }); }, 'WL-21：非档位原线圈匝数 150 拒绝', /只允许 100 \/ 200 \/ 400/);
throws(function () { trf.dispatch({ type: 'trans/set-n2', payload: { n2: 60 } }); }, 'WL-21：非档位副线圈匝数 60 拒绝', /只允许 50 \/ 100 \/ 200/);
throws(function () { trf.dispatch({ type: 'trans/set-u1', payload: { U1: 5 } }); }, 'WL-21：非档位电压 5 V 拒绝', /只允许 6 \/ 12 \/ 24/);
throws(function () { trf.dispatch({ type: 'trans/set-load', payload: { R: 30 } }); }, 'WL-21：非档位负载电阻 30 Ω 拒绝', /只允许 10 \/ 20 \/ 40/);
throws(function () { trf.dispatch({ type: 'trans/nope', payload: {} }); }, 'WL-21：未声明动作拒绝');
trf.dispatch({ type: 'trans/set-n2', payload: { n2: 100 } });
check(trf.session().state.set === true && trf.session().state.n2 === 100, 'WL-21：设副线圈匝数 n2=100 后 set=true');
throws(function () { trf.predict({ metricId: 'trans.P2', value: 1.8, rationale: 'x' }); }, 'WL-21：输出功率 P2 不开放预测', /不开放预测/);
throws(function () { trf.predict({ metricId: 'trans.P1', value: 1.8, rationale: 'x' }); }, 'WL-21：输入功率 P1 不开放预测', /不开放预测/);
trf.predict({ metricId: 'trans.U2', value: 6, rationale: 'U2=U1·n2/n1=12×100/200' });
trf.run(); var t1 = trf.observe().observation;
check(near(metric(t1, 'trans.U2'), 6, 1e-9) && near(metric(t1, 'trans.I2'), 0.3, 1e-9) && near(metric(t1, 'trans.I1'), 0.15, 1e-9) && near(metric(t1, 'trans.P2'), 1.8, 1e-9) && near(metric(t1, 'trans.P1'), 1.8, 1e-9), 'WL-21：默认 n1=200、n2=100、U1=12 V、R=20 Ω 时 U2=6.00 V、I2=0.300 A、I1=0.150 A、P2=P1=1.80 W');
check(trf.session().predictions[0].hit === true, 'WL-21：副线圈电压预测 6 V 命中');
trf.dispatch({ type: 'trans/set-n2', payload: { n2: 200 } });
trf.predict({ metricId: 'trans.U2', value: 12, rationale: 'n2 加倍 U2 加倍：12×200/200' });
trf.run(); var t2 = trf.observe().observation;
check(near(metric(t2, 'trans.U2'), 12, 1e-9) && near(metric(t2, 'trans.I2'), 0.6, 1e-9) && near(metric(t2, 'trans.I1'), 0.6, 1e-9) && near(metric(t2, 'trans.P1'), 7.2, 1e-9) && trf.session().predictions[1].hit === true, 'WL-21：n2=200 时 U2=12.00 V、I2=0.600 A、I1=0.600 A、P1=P2=7.20 W，预测命中');
trf.explain({ text: 'n1、U1 与 R 不变只改变 n2：n2 从 100 到 200，U2 从 6.00 V 到 12.00 V 成正比，且 P1=U1I1=7.20 W=P2=U2I2。', observationIds: ['o1', 'o2'] });
var tcA = trf.complete().closure.verdict;
check(tcA.code === 'u2-proportional-to-n2' && tcA.pass === true, 'WL-21：只改变副线圈匝数闭环判定 u2-proportional-to-n2');
check(trf.toLabDone().value.closureVerdict === 'u2-proportional-to-n2' && trf.toLabDone().value.masteryEligible === false, 'WL-21：lab_done 带闭环判定且不计掌握');
trf.save();
var trfB = K.mount(Trf, { store: storeTrf, now: now });
check(trfB.restore() && trfB.session().observations.length === 2 && trfB.session().state.n2 === 200 && trfB.session().closure.verdict.code === 'u2-proportional-to-n2', 'WL-21：刷新后恢复观测、匝数与闭环判定');
check(V.toolBridge(Trf, trfB.session()).view === 'physics', 'WL-21：工具桥 view=physics');
var tg = V.graph(Trf, trfB.session());
check(tg.points.length === 2 && near(tg.points[0].x, 100, 1e-9) && near(tg.points[0].y, 6, 1e-9) && near(tg.points[1].x, 200, 1e-9) && near(tg.points[1].y, 12, 1e-9), 'WL-21：曲线视图横轴为副线圈匝数 n2、纵轴为 U2（100→6.00 V、200→12.00 V）');
/* 单一设置 → single-setting（不通过） */
var trfS = K.mount(Trf, { now: now }); trfS.reset();
trfS.dispatch({ type: 'trans/set-n2', payload: { n2: 100 } });
trfS.predict({ metricId: 'trans.U2', value: 6, rationale: 'U2=U1·n2/n1' }); trfS.run(); trfS.observe();
trfS.predict({ metricId: 'trans.I2', value: 0.3, rationale: 'I2=U2/R' }); trfS.run(); trfS.observe();
trfS.explain({ text: '两次观测的匝数、电压与负载电阻都相同，未做控制变量对比，不能说明 U2 与 n1、n2、U1 的关系。', observationIds: ['o1', 'o2'] });
check(trfS.complete().closure.verdict.code === 'single-setting' && trfS.session().closure.verdict.pass === false, 'WL-21：两组相同设置闭环判定 single-setting（不通过）');
/* 只改变原线圈匝数 n1 → u2-inversely-proportional-to-n1 */
var trfN = K.mount(Trf, { now: now }); trfN.reset();
trfN.dispatch({ type: 'trans/set-n1', payload: { n1: 100 } });
trfN.predict({ metricId: 'trans.U2', value: 12, rationale: 'n1=100：U2=12×100/100' }); trfN.run(); var tn1 = trfN.observe().observation;
check(near(metric(tn1, 'trans.U2'), 12, 1e-9) && near(metric(tn1, 'trans.I1'), 0.6, 1e-9), 'WL-21：n1=100 时 U2=12.00 V、I1=0.600 A');
trfN.dispatch({ type: 'trans/set-n1', payload: { n1: 400 } });
trfN.predict({ metricId: 'trans.U2', value: 3, rationale: 'n1=400：U2=12×100/400' }); trfN.run(); var tn2 = trfN.observe().observation;
check(near(metric(tn2, 'trans.U2'), 3, 1e-9) && near(metric(tn2, 'trans.I2'), 0.15, 1e-9) && near(metric(tn2, 'trans.I1'), 0.0375, 1e-6) && trfN.session().predictions[1].hit === true, 'WL-21：n1=400 时 U2=3.00 V、I2=0.150 A、I1=0.0375 A，预测命中');
trfN.explain({ text: 'n2、U1 与 R 不变只改变 n1：n1 从 100 到 400，U2 从 12.00 V 到 3.00 V 成反比，I1/I2=n2/n1。', observationIds: ['o1', 'o2'] });
check(trfN.complete().closure.verdict.code === 'u2-inversely-proportional-to-n1' && trfN.session().closure.verdict.pass === true, 'WL-21：只改变原线圈匝数闭环判定 u2-inversely-proportional-to-n1');
/* 只改变原线圈电压 U1 → u2-proportional-to-u1 */
var trfU = K.mount(Trf, { now: now }); trfU.reset();
trfU.dispatch({ type: 'trans/set-u1', payload: { U1: 24 } });
trfU.predict({ metricId: 'trans.U2', value: 12, rationale: 'U1=24 V：U2=24×100/200' }); trfU.run(); var tu1 = trfU.observe().observation;
check(near(metric(tu1, 'trans.U2'), 12, 1e-9) && near(metric(tu1, 'trans.I1'), 0.3, 1e-9), 'WL-21：U1=24 V 时 U2=12.00 V、I1=0.300 A、P1=P2=7.20 W');
trfU.dispatch({ type: 'trans/set-u1', payload: { U1: 6 } });
trfU.predict({ metricId: 'trans.U2', value: 3, rationale: 'U1=6 V：U2=6×100/200' }); trfU.run(); var tu2 = trfU.observe().observation;
check(near(metric(tu2, 'trans.U2'), 3, 1e-9) && near(metric(tu2, 'trans.I2'), 0.15, 1e-9) && trfU.session().predictions[1].hit === true, 'WL-21：U1=6 V 时 U2=3.00 V、I2=0.150 A，预测命中');
trfU.explain({ text: '匝数与负载不变只改变 U1：U1 从 24 V 到 6 V，U2 从 12.00 V 到 3.00 V 成正比，U1/U2=n1/n2 不变。', observationIds: ['o1', 'o2'] });
check(trfU.complete().closure.verdict.code === 'u2-proportional-to-u1' && trfU.session().closure.verdict.pass === true, 'WL-21：只改变原线圈电压闭环判定 u2-proportional-to-u1');
/* 只改变负载电阻 R → load-current-only（U2 不变、能量守恒） */
var trfR = K.mount(Trf, { now: now }); trfR.reset();
trfR.dispatch({ type: 'trans/set-load', payload: { R: 40 } });
trfR.predict({ metricId: 'trans.I2', value: 0.15, rationale: 'R=40 Ω：I2=U2/R=6/40' }); trfR.run(); var tr1 = trfR.observe().observation;
check(near(metric(tr1, 'trans.U2'), 6, 1e-9) && near(metric(tr1, 'trans.I2'), 0.15, 1e-9) && near(metric(tr1, 'trans.I1'), 0.075, 1e-9) && near(metric(tr1, 'trans.P1'), 0.9, 1e-9), 'WL-21：R=40 Ω 时 U2 仍为 6.00 V、I2=0.150 A、I1=0.075 A、P1=P2=0.90 W');
trfR.dispatch({ type: 'trans/set-load', payload: { R: 10 } });
trfR.predict({ metricId: 'trans.I2', value: 0.6, rationale: 'R=10 Ω：I2=U2/R=6/10' }); trfR.run(); var tr2 = trfR.observe().observation;
check(near(metric(tr2, 'trans.U2'), 6, 1e-9) && near(metric(tr2, 'trans.I2'), 0.6, 1e-9) && near(metric(tr2, 'trans.I1'), 0.3, 1e-9) && near(metric(tr2, 'trans.P1'), 3.6, 1e-9), 'WL-21：R=10 Ω 时 U2 仍为 6.00 V、I2=0.600 A、I1=0.300 A、P1=P2=3.60 W');
trfR.explain({ text: '只改变负载 R：U2=6.00 V 不变，R 从 40 Ω 到 10 Ω，I2 从 0.150 A 到 0.600 A，P1=U1I1 始终等于 P2=U2I2。', observationIds: ['o1', 'o2'] });
var trc = trfR.complete().closure.verdict;
check(trc.code === 'load-current-only' && trc.pass === true && trc.details.P1 === trc.details.P2 && trc.details.U2 === 6, 'WL-21：只改变负载闭环判定 load-current-only（U2 不变，P1=P2=3.60 W）');
/* 同时改变 n1、n2 → voltage-ratio-verified */
var trfV = K.mount(Trf, { now: now }); trfV.reset();
trfV.dispatch({ type: 'trans/set-n1', payload: { n1: 100 } });
trfV.dispatch({ type: 'trans/set-n2', payload: { n2: 200 } });
trfV.predict({ metricId: 'trans.U2', value: 24, rationale: 'n1=100、n2=200 升压 2 倍：U2=12×200/100' }); trfV.run(); var tv1 = trfV.observe().observation;
check(near(metric(tv1, 'trans.U2'), 24, 1e-9) && near(metric(tv1, 'trans.P1'), 28.8, 1e-9) && trfV.session().predictions[0].hit === true, 'WL-21：n1=100、n2=200 升压时 U2=24.00 V、P1=P2=28.8 W');
trfV.dispatch({ type: 'trans/set-n1', payload: { n1: 200 } });
trfV.dispatch({ type: 'trans/set-n2', payload: { n2: 100 } });
trfV.predict({ metricId: 'trans.U2', value: 6, rationale: 'n1=200、n2=100 降压 2 倍：U2=12×100/200' }); trfV.run(); var tv2 = trfV.observe().observation;
check(near(metric(tv2, 'trans.U2'), 6, 1e-9) && near(metric(tv2, 'trans.I1'), 0.15, 1e-9), 'WL-21：n1=200、n2=100 降压时 U2=6.00 V、I1=0.150 A');
trfV.explain({ text: 'U1 与 R 不变同时改变 n1、n2：100/200 时 U2=24.00 V、200/100 时 U2=6.00 V，U1/U2 始终等于 n1/n2。', observationIds: ['o1', 'o2'] });
var tvc = trfV.complete().closure.verdict;
check(tvc.code === 'voltage-ratio-verified' && tvc.pass === true && tvc.details.kind === 'step-down', 'WL-21：同时改变 n1、n2 闭环判定 voltage-ratio-verified（当前为降压变压器）');
/* 混合改变（U1 与 n2）→ transformer-relations-verified，含预测不命中 */
var trfM = K.mount(Trf, { now: now }); trfM.reset();
trfM.dispatch({ type: 'trans/set-u1', payload: { U1: 24 } });
trfM.predict({ metricId: 'trans.U2', value: 99, rationale: '故意猜错' }); trfM.run(); var tm1 = trfM.observe().observation;
check(near(metric(tm1, 'trans.U2'), 12, 1e-9) && trfM.session().predictions[0].hit === false, 'WL-21：U1=24 V、n2=100 时 U2=12.00 V，预测 99 不命中');
trfM.dispatch({ type: 'trans/set-u1', payload: { U1: 12 } });
trfM.dispatch({ type: 'trans/set-n2', payload: { n2: 200 } });
trfM.predict({ metricId: 'trans.I1', value: 0.6, rationale: 'U2=12 V、R=20 Ω → I2=0.6 A，I1=I2·n2/n1=0.6' }); trfM.run(); var tm2 = trfM.observe().observation;
check(near(metric(tm2, 'trans.U2'), 12, 1e-9) && near(metric(tm2, 'trans.I2'), 0.6, 1e-9) && near(metric(tm2, 'trans.I1'), 0.6, 1e-9) && near(metric(tm2, 'trans.P1'), 7.2, 1e-9), 'WL-21：U1=12 V、n2=200、n1=200 时 U2=12.00 V、I2=I1=0.600 A、P1=P2=7.20 W');
trfM.explain({ text: '同时改变 U1 与 n2：U1=24 V/n2=100 与 U1=12 V/n2=200 都使 U2=12.00 V，U1/U2=n1/n2 与 P1=P2=7.20 W 同时成立。', observationIds: ['o1', 'o2'] });
var tmc = trfM.complete().closure.verdict;
check(tmc.code === 'transformer-relations-verified' && tmc.pass === true && tmc.details.P1 === tmc.details.P2, 'WL-21：预测不命中仍可完成并判定 transformer-relations-verified（P1=P2）');

var out = { suite: 'lab-optics-b7', pass: pass, fail: failures.length, failures: failures, perSlice: perSlice };
console.log(JSON.stringify(out, null, 2));
process.exit(failures.length ? 1 : 0);
