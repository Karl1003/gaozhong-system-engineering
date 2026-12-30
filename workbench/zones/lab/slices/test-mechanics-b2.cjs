/* test-mechanics-b2.cjs — 力学·第二批切片（WL-04 弹簧弹力与形变量 / WL-05 滑动摩擦力）在内核上端到端：
 * 合法性、B 类证据边界、五相位、存储键、未操作不可观测、动作拒绝、predictable:false 拒绝、预测命中、
 * 闭环各分支、刷新恢复、toolBridge、graph 轴。运行：node zones/lab/slices/test-mechanics-b2.cjs
 */
'use strict';
var K = require('../lab-kernel/lab-kernel.js'), KP = require('../lab-kernel/lab-kernel-persistence.js'), V = require('../lab-kernel/lab-kernel-views.js');
var Spring = require('./wl-spring-hooke.js'), Friction = require('./wl-friction.js');
var pass = 0, failures = [];
function check(ok, name) { if (ok) pass++; else failures.push(name); }
function throws(fn, name, re) { try { fn(); failures.push(name + '：未抛错'); } catch (e) { if (re && !re.test(e.message)) failures.push(name + '：错误信息不符：' + e.message); else pass++; } }
function metric(obs, id) { var m = obs.metrics.filter(function (x) { return x.id === id; })[0]; return m ? m.value : NaN; }
var clock = 1700000000000, now = function () { return ++clock; };

/* ---------- 0. 两切片合法性与证据边界 ---------- */
[Spring, Friction].forEach(function (S, i) {
  var n = i === 0 ? 'wl-spring-hooke' : 'wl-friction';
  check(K.validateSlice(S).ok, '切片合法：' + n + ' ' + JSON.stringify(K.validateSlice(S).errors));
  check(S.definition.evidence.grade === 'B' && S.definition.evidence.kind === 'simulation' && S.definition.evidence.masteryEligible === false, 'B 类证据边界写进定义：' + n);
  check(S.definition.steps.length === 5 && S.definition.steps.map(function (s) { return s.phase; }).join(',') === 'orient,predict,operate,observe,explain', '五步相位顺序正确：' + n);
  check(/^wb-lab-slice-[a-z0-9-]+-v1$/.test(S.definition.persistence.key) && KP.storageKey(S.definition) === S.definition.persistence.key, '独立存储键命名合法：' + n);
});

/* ---------- 1. WL-04 探究弹簧弹力与形变量的关系（胡克定律） ---------- */
check(Math.abs(Spring.force(2) - 1.0) < 1e-12, '弹簧模型：n=2 时弹力 F=1.00 N（F=n·m₀·g）');
check(Math.abs(Spring.extension(3) - 0.03) < 1e-12 && Math.abs(Spring.stiffness(3) - 50) < 1e-12, '弹簧模型：n=3 时 x=0.030 m、k=50 N/m');
check(Math.abs(Spring.extension(6) - 0.064) < 1e-12 && Math.abs(Spring.extension(8) - 0.116) < 1e-12, '弹簧模型：超弹性限度 n=6→x=0.064 m、n=8→x=0.116 m（非线性）');
var memS = KP.memoryStorage(), storeS = KP.createStore(memS, KP.storageKey(Spring.definition));
var spring = K.mount(Spring, { store: storeS, now: now }); spring.reset();
check(spring.run().result.status === 'no-setup' && spring.session().pendingRun.result.observationEligible === false, 'WL-04：未安装校零时运行不可观测');
throws(function () { spring.observe(); }, 'WL-04：未安装校零不能记录观测');
throws(function () { spring.dispatch({ type: 'spring/set-weight', payload: { n: 2 } }); }, 'WL-04：未安装校零不能挂钩码', /先安装弹簧/);
throws(function () { spring.dispatch({ type: 'spring/nope', payload: {} }); }, 'WL-04：未声明动作拒绝');
spring.dispatch({ type: 'spring/setup' });
check(spring.session().state.setup === true, 'WL-04：安装校零后 setup=true');
throws(function () { spring.dispatch({ type: 'spring/set-weight', payload: { n: 0 } }); }, 'WL-04：n=0 越界拒绝', /越界/);
throws(function () { spring.dispatch({ type: 'spring/set-weight', payload: { n: 9 } }); }, 'WL-04：n=9 越界拒绝', /越界/);
throws(function () { spring.dispatch({ type: 'spring/set-weight', payload: { n: 2.5 } }); }, 'WL-04：非整数钩码个数拒绝', /整数/);
spring.predict({ metricId: 'spring.force', value: 1.0, rationale: 'F=n·m₀·g=2×0.5' });
spring.dispatch({ type: 'spring/set-weight', payload: { n: 2 } });
check(spring.session().pendingRun === null, 'WL-04：状态变化后运行结果失效');
check(spring.run().result.status === 'ok' && spring.session().pendingRun.result.observationEligible === true, 'WL-04：挂钩码后运行可观测');
var s1 = spring.observe().observation;
check(Math.abs(metric(s1, 'spring.force') - 1.0) < 1e-9, 'WL-04：n=2 时弹力 F=1.00 N');
check(Math.abs(metric(s1, 'spring.extension') - 0.02) < 1e-9, 'WL-04：n=2 时形变量 x=0.020 m');
check(Math.abs(metric(s1, 'spring.k') - 50) < 1e-9, 'WL-04：n=2 时劲度系数 k=F/x=50 N/m');
check(Math.abs(metric(s1, 'spring.mass') - 0.10) < 1e-9, 'WL-04：n=2 时钩码总质量 m=0.10 kg');
check(spring.session().predictions[0].hit === true, 'WL-04：弹力预测命中');
throws(function () { spring.predict({ metricId: 'spring.mass', value: 0.10, rationale: 'x' }); }, 'WL-04：不可预测读数（质量）拒绝', /不开放预测/);
spring.predict({ metricId: 'spring.extension', value: 0.03, rationale: 'x=F/k=1.5/50' });
spring.dispatch({ type: 'spring/set-weight', payload: { n: 3 } });
spring.run(); var s2 = spring.observe().observation;
check(Math.abs(metric(s2, 'spring.extension') - 0.03) < 1e-9 && Math.abs(metric(s2, 'spring.k') - 50) < 1e-9 && spring.session().predictions[1].hit === true && spring.session().observations.length === 2, 'WL-04：n=3 时 x=0.030 m、k 仍 50，预测命中，共 2 组观测');
spring.explain({ text: '弹性限度内 n=2、3 两组数据的 F/x 都是 50 N/m，F 与 x 成正比，符合胡克定律 F=kx。', observationIds: ['o1', 'o2'] });
var sClosure = spring.complete();
check(sClosure.closure.verdict.code === 'hooke-ok' && sClosure.closure.verdict.pass === true, 'WL-04：闭环判定 hooke-ok（胡克定律成立）');
check(spring.toLabDone().value.closureVerdict === 'hooke-ok' && spring.toLabDone().value.masteryEligible === false, 'WL-04：lab_done 带闭环判定且不计掌握');
spring.save();
var springB = K.mount(Spring, { store: storeS, now: now });
check(springB.restore() && springB.session().observations.length === 2 && springB.session().state.n === 3 && springB.session().closure.verdict.code === 'hooke-ok', 'WL-04：刷新后恢复观测、钩码个数与闭环判定');
check(V.toolBridge(Spring, springB.session()).view === 'physics', 'WL-04：工具桥 view=physics');
var sGraph = V.graph(Spring, springB.session());
check(sGraph.points.length === 2 && Math.abs(sGraph.points[0].x - 2) < 1e-9 && Math.abs(sGraph.points[1].x - 3) < 1e-9 && sGraph.x.unit === 'cm' && sGraph.y.label === '弹力 F（钩码重力）', 'WL-04：曲线视图以形变量 x（cm）为横轴、弹力为纵轴，2 个点');
/* 超弹性限度：n=6 → 'beyond-elastic-limit'（pass=false，证据齐备仍可完成） */
var springOver = K.mount(Spring, { now: now }); springOver.reset(); springOver.dispatch({ type: 'spring/setup' });
springOver.dispatch({ type: 'spring/set-weight', payload: { n: 6 } });
var soRun = springOver.run().result;
check(soRun.status === 'ok' && Math.abs(metric({ metrics: soRun.metrics }, 'spring.force') - 3.0) < 1e-9 && Math.abs(metric({ metrics: soRun.metrics }, 'spring.extension') - 0.064) < 1e-9, 'WL-04：n=6 时 F=3.00 N、x=0.064 m（超弹性限度伸长加快）');
check(Math.abs(metric({ metrics: soRun.metrics }, 'spring.k') - 46.875) < 0.01, 'WL-04：n=6 时 F/x≈46.9 N/m 偏离 50 N/m');
springOver.predict({ metricId: 'spring.force', value: 3.0, rationale: 'F=6×0.5' }); springOver.observe();
springOver.predict({ metricId: 'spring.k', value: 50, rationale: '以为仍满足 F=kx' }); springOver.run(); springOver.observe();
check(springOver.session().predictions[1].hit === false && springOver.session().observations.length === 2, 'WL-04：n=6 时按 50 N/m 预测 k 不命中（超限非线性），共 2 组观测');
springOver.explain({ text: '挂 6 个钩码已超过弹性限度，形变量 6.4 cm 大于按 F=kx 算的 6.0 cm，F/x 只有 46.9 N/m。', observationIds: ['o1', 'o2'] });
check(springOver.complete().closure.verdict.code === 'beyond-elastic-limit' && springOver.session().closure.verdict.pass === false, 'WL-04：超弹性限度判 beyond-elastic-limit（pass=false），证据齐备仍可完成');
/* closure 其余分支（直接调纯函数） */
check(Spring.runner.closure({ setup: false, n: 2 }).code === 'no-setup' && Spring.runner.closure({ setup: false, n: 2 }).pass === false, 'WL-04：闭环分支 no-setup（pass=false）');
check(Spring.runner.closure({ setup: true, n: 0 }).code === 'bad-weight' && Spring.runner.closure({ setup: true, n: 9 }).code === 'bad-weight' && Spring.runner.closure({ setup: true, n: 9 }).pass === false, 'WL-04：闭环分支 bad-weight（越界，pass=false）');

/* ---------- 2. WL-05 探究滑动摩擦力的大小（f = μN） ---------- */
check(Math.abs(Friction.normal(2) - 1.0) < 1e-12 && Math.abs(Friction.friction({ surface: 'wood', n: 2 }) - 0.40) < 1e-12, '摩擦力模型：木板 n=2 时 N=1.00 N、f=0.40 N');
check(Math.abs(Friction.friction({ surface: 'glass', n: 4 }) - 0.50) < 1e-12 && Math.abs(Friction.friction({ surface: 'towel', n: 2 }) - 0.60) < 1e-12, '摩擦力模型：玻璃 n=4 → f=0.50 N；毛巾 n=2 → f=0.60 N');
check(Math.abs(Friction.scaleReading({ surface: 'wood', n: 2, pull: 'uniform' }) - 0.40) < 1e-12 && Math.abs(Friction.scaleReading({ surface: 'wood', n: 2, pull: 'accelerating' }) - 0.60) < 1e-12, '摩擦力模型：匀速示数 T=f=0.40 N，加速示数 T=0.60 N');
var memF = KP.memoryStorage(), storeF = KP.createStore(memF, KP.storageKey(Friction.definition));
var fr = K.mount(Friction, { store: storeF, now: now }); fr.reset();
check(fr.run().result.status === 'no-place' && fr.session().pendingRun.result.observationEligible === false, 'WL-05：未放木块校零时运行不可观测');
throws(function () { fr.observe(); }, 'WL-05：未放木块不能记录观测');
throws(function () { fr.dispatch({ type: 'friction/set-surface', payload: { surface: 'glass' } }); }, 'WL-05：未放木块不能换接触面', /先放上木块/);
throws(function () { fr.dispatch({ type: 'friction/nope', payload: {} }); }, 'WL-05：未声明动作拒绝');
fr.dispatch({ type: 'friction/place' });
check(fr.session().state.placed === true, 'WL-05：放木块校零后 placed=true');
throws(function () { fr.dispatch({ type: 'friction/set-surface', payload: { surface: 'ice' } }); }, 'WL-05：未允许接触面拒绝', /wood \/ glass \/ towel/);
throws(function () { fr.dispatch({ type: 'friction/set-normal', payload: { n: 0 } }); }, 'WL-05：n=0 越界拒绝', /越界/);
throws(function () { fr.dispatch({ type: 'friction/set-normal', payload: { n: 7 } }); }, 'WL-05：n=7 越界拒绝', /越界/);
throws(function () { fr.dispatch({ type: 'friction/set-normal', payload: { n: 2.5 } }); }, 'WL-05：非整数砝码个数拒绝', /整数/);
throws(function () { fr.dispatch({ type: 'friction/set-pull', payload: { pull: 'spin' } }); }, 'WL-05：未允许拉动方式拒绝', /uniform/);
fr.predict({ metricId: 'friction.f', value: 0.40, rationale: 'f=μN=0.40×1.0' });
fr.dispatch({ type: 'friction/set-normal', payload: { n: 2 } });
check(fr.session().pendingRun === null, 'WL-05：状态变化后运行结果失效');
check(fr.run().result.status === 'ok' && fr.session().pendingRun.result.observationEligible === true, 'WL-05：放木块后运行可观测');
var f1 = fr.observe().observation;
check(Math.abs(metric(f1, 'friction.normal') - 1.0) < 1e-9, 'WL-05：n=2 时正压力 N=1.00 N');
check(Math.abs(metric(f1, 'friction.f') - 0.40) < 1e-9, 'WL-05：木板 n=2 时滑动摩擦力 f=0.40 N');
check(Math.abs(metric(f1, 'friction.scale') - 0.40) < 1e-9, 'WL-05：匀速拉动测力计示数 T=f=0.40 N');
check(Math.abs(metric(f1, 'friction.mu') - 0.40) < 1e-9, 'WL-05：木板动摩擦因数 μ=0.40');
check(fr.session().predictions[0].hit === true, 'WL-05：滑动摩擦力预测命中');
throws(function () { fr.predict({ metricId: 'friction.mu', value: 0.4, rationale: 'x' }); }, 'WL-05：不可预测读数（μ）拒绝', /不开放预测/);
fr.predict({ metricId: 'friction.f', value: 0.50, rationale: 'f=μN=0.25×2.0' });
fr.dispatch({ type: 'friction/set-surface', payload: { surface: 'glass' } });
fr.dispatch({ type: 'friction/set-normal', payload: { n: 4 } });
fr.run(); var f2 = fr.observe().observation;
check(Math.abs(metric(f2, 'friction.normal') - 2.0) < 1e-9 && Math.abs(metric(f2, 'friction.f') - 0.50) < 1e-9 && Math.abs(metric(f2, 'friction.mu') - 0.25) < 1e-9, 'WL-05：玻璃 n=4 时 N=2.00 N、f=0.50 N、μ=0.25');
check(fr.session().predictions[1].hit === true && fr.session().observations.length === 2, 'WL-05：换接触面与正压力后预测命中，共 2 组观测');
fr.explain({ text: '木板 μ=0.40、n=2 时 f=0.40 N；玻璃 μ=0.25、n=4 时 N=2.0 N、f=0.50 N，都满足 f=μN。', observationIds: ['o1', 'o2'] });
var fClosure = fr.complete();
check(fClosure.closure.verdict.code === 'friction-ok' && fClosure.closure.verdict.pass === true, 'WL-05：闭环判定 friction-ok（匀速滑动 T=f=μN）');
check(fr.toLabDone().value.closureVerdict === 'friction-ok' && fr.toLabDone().value.masteryEligible === false, 'WL-05：lab_done 带闭环判定且不计掌握');
fr.save();
var frB = K.mount(Friction, { store: storeF, now: now });
check(frB.restore() && frB.session().observations.length === 2 && frB.session().state.surface === 'glass' && frB.session().state.n === 4 && frB.session().closure.verdict.code === 'friction-ok', 'WL-05：刷新后恢复观测、接触面/正压力与闭环判定');
check(V.toolBridge(Friction, frB.session()).view === 'physics', 'WL-05：工具桥 view=physics');
var fGraph = V.graph(Friction, frB.session());
check(fGraph.points.length === 2 && Math.abs(fGraph.points[0].x - 1) < 1e-9 && Math.abs(fGraph.points[1].x - 2) < 1e-9 && fGraph.x.unit === 'N' && fGraph.y.unit === 'N', 'WL-05：曲线视图以正压力 N 为横轴、滑动摩擦力为纵轴，2 个点');
/* 加速拉动：示数偏大 → 'non-uniform-pull'（pass=false，证据齐备仍可完成） */
var frAcc = K.mount(Friction, { now: now }); frAcc.reset(); frAcc.dispatch({ type: 'friction/place' });
frAcc.dispatch({ type: 'friction/set-pull', payload: { pull: 'accelerating' } });
var faRun = frAcc.run().result;
check(faRun.status === 'ok' && Math.abs(metric({ metrics: faRun.metrics }, 'friction.f') - 0.40) < 1e-9 && Math.abs(metric({ metrics: faRun.metrics }, 'friction.scale') - 0.60) < 1e-9, 'WL-05：加速拉动时 f 仍 0.40 N 而示数 T=0.60 N');
frAcc.predict({ metricId: 'friction.f', value: 0.40, rationale: 'f=μN' }); frAcc.observe();
frAcc.predict({ metricId: 'friction.scale', value: 0.60, rationale: 'T=f+0.20（加速）' }); frAcc.run(); frAcc.observe();
check(frAcc.session().predictions[1].hit === true && frAcc.session().observations.length === 2, 'WL-05：加速拉动示数预测命中，共 2 组观测');
frAcc.explain({ text: '加速拉动时拉力大于滑动摩擦力，测力计示数 0.60 N 大于 f=μN=0.40 N，不能把示数直接当摩擦力。', observationIds: ['o1', 'o2'] });
check(frAcc.complete().closure.verdict.code === 'non-uniform-pull' && frAcc.session().closure.verdict.pass === false, 'WL-05：加速拉动判 non-uniform-pull（pass=false），证据齐备仍可完成');
/* closure 其余分支（直接调纯函数） */
check(Friction.runner.closure({ placed: false, surface: 'wood', n: 2, pull: 'uniform' }).code === 'no-place' && Friction.runner.closure({ placed: false, surface: 'wood', n: 2, pull: 'uniform' }).pass === false, 'WL-05：闭环分支 no-place（pass=false）');
check(Friction.runner.closure({ placed: true, surface: 'ice', n: 2, pull: 'uniform' }).code === 'bad-surface', 'WL-05：闭环分支 bad-surface');
check(Friction.runner.closure({ placed: true, surface: 'wood', n: 9, pull: 'uniform' }).code === 'bad-normal', 'WL-05：闭环分支 bad-normal');
check(Friction.runner.closure({ placed: true, surface: 'wood', n: 2, pull: 'weird' }).code === 'bad-pull', 'WL-05：闭环分支 bad-pull');

if (failures.length) {
  console.error('lab-mechanics-b2：PASS ' + pass + ' / FAIL ' + failures.length);
  failures.forEach(function (f) { console.error(' - ' + f); });
  process.exit(1);
}
console.log(JSON.stringify({ pass: pass, fail: 0, failures: [], suite: 'lab-mechanics-b2', slices: ['wl-spring-hooke', 'wl-friction'] }, null, 2));