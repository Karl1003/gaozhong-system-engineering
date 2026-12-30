/* test-mechanics.cjs — 力学·运动学第一批切片（WL-01 纸带测速度 / WL-02 小车速度随时间变化）在内核上端到端：
 * 预测→观测→闭环、持久化、刷新恢复、视图桥、动作拒绝。运行：node zones/lab/slices/test-mechanics.cjs
 */
'use strict';
var K = require('../lab-kernel/lab-kernel.js'), KP = require('../lab-kernel/lab-kernel-persistence.js'), V = require('../lab-kernel/lab-kernel-views.js');
var Tape = require('./wl-tape-speed.js'), Cart = require('./wl-cart-acceleration.js'), Fall = require('./wl-free-fall.js');
var pass = 0, failures = [];
function check(ok, name) { if (ok) pass++; else failures.push(name); }
function throws(fn, name, re) { try { fn(); failures.push(name + '：未抛错'); } catch (e) { if (re && !re.test(e.message)) failures.push(name + '：错误信息不符：' + e.message); else pass++; } }
function metric(obs, id) { var m = obs.metrics.filter(function (x) { return x.id === id; })[0]; return m ? m.value : NaN; }
var clock = 1700000000000, now = function () { return ++clock; };

/* ---------- 0. 两切片合法性与证据边界 ---------- */
[Tape, Cart].forEach(function (S, i) {
  var n = i === 0 ? 'wl-tape-speed' : 'wl-cart-acceleration';
  check(K.validateSlice(S).ok, '切片合法：' + n + ' ' + JSON.stringify(K.validateSlice(S).errors));
  check(S.definition.evidence.grade === 'B' && S.definition.evidence.kind === 'simulation' && S.definition.evidence.masteryEligible === false, 'B 类证据边界写进定义：' + n);
  check(S.definition.steps.length === 5 && S.definition.steps.map(function (s) { return s.phase; }).join(',') === 'orient,predict,operate,observe,explain', '五步相位顺序正确：' + n);
  check(/^wb-lab-slice-[a-z0-9-]+-v1$/.test(S.definition.persistence.key) && KP.storageKey(S.definition) === S.definition.persistence.key, '独立存储键命名合法：' + n);
});

/* ---------- 1. WL-01 测量纸带的平均速度和瞬时速度 ---------- */
check(Math.abs(Tape.dotX(11) - 0.0341) < 1e-12, '纸带模型：第 11 点位置 34.1 mm');
var memTape = KP.memoryStorage(), storeTape = KP.createStore(memTape, KP.storageKey(Tape.definition));
var tape = K.mount(Tape, { store: storeTape, now: now }); tape.reset();
check(tape.run().result.status === 'no-tape' && tape.session().pendingRun.result.observationEligible === false, 'WL-01：未拉纸带时运行不可观测');
throws(function () { tape.observe(); }, 'WL-01：未拉纸带不能记录观测');
throws(function () { tape.dispatch({ type: 'tape/set-segment', payload: { from: 2, to: 6, point: 4 } }); }, 'WL-01：未拉纸带不能选段', /先拉纸带/);
throws(function () { tape.dispatch({ type: 'tape/nope', payload: {} }); }, 'WL-01：未声明动作拒绝');
tape.dispatch({ type: 'tape/pull' });
check(tape.session().state.pulled === true, 'WL-01：拉纸带后 pulled=true');
throws(function () { tape.dispatch({ type: 'tape/set-segment', payload: { from: 2, to: 6, point: 2 } }); }, 'WL-01：point 不在段内拒绝', /from < point < to/);
throws(function () { tape.dispatch({ type: 'tape/set-segment', payload: { from: 0, to: 12, point: 4 } }); }, 'WL-01：点序号越界拒绝', /越界/);
throws(function () { tape.dispatch({ type: 'tape/set-segment', payload: { from: 2.5, to: 6, point: 4 } }); }, 'WL-01：非整数点序号拒绝', /整数/);
tape.predict({ metricId: 'tape.avgSpeed', value: 0.14, rationale: 'v̄=Δx/Δt' });
tape.dispatch({ type: 'tape/set-segment', payload: { from: 2, to: 6, point: 4 } });
check(tape.session().pendingRun === null, 'WL-01：状态变化后运行结果失效');
check(tape.run().result.status === 'ok' && tape.session().pendingRun.result.observationEligible === true, 'WL-01：选段合法后运行可观测');
var t1 = tape.observe().observation;
check(Math.abs(metric(t1, 'tape.avgSpeed') - 0.14) < 1e-9, 'WL-01：段 2→6 平均速度 0.140 m/s');
check(Math.abs(metric(t1, 'tape.instSpeed') - 0.14) < 1e-9, 'WL-01：点 4 瞬时速度 0.140 m/s（=中间时刻平均速度）');
check(Math.abs(metric(t1, 'tape.segTime') - 0.08) < 1e-9, 'WL-01：段 2→6 时间间隔 0.08 s');
check(tape.session().predictions[0].hit === true, 'WL-01：平均速度预测命中');
tape.predict({ metricId: 'tape.instSpeed', value: 0.14, rationale: 'v=(x5−x3)/(2T)' });
tape.run(); var t2 = tape.observe().observation;
check(tape.session().predictions[1].hit === true && tape.session().observations.length === 2, 'WL-01：瞬时速度预测命中，共 2 组观测');
throws(function () { tape.predict({ metricId: 'tape.segTime', value: 0.08, rationale: 'x' }); }, 'WL-01：不可预测读数拒绝', /不开放预测/);
tape.explain({ text: '点 4 是段 2→6 的中间时刻，匀变速下该段平均速度 0.140 m/s 等于点 4 的瞬时速度 0.140 m/s。', observationIds: ['o1', 'o2'] });
var tClosure = tape.complete();
check(tClosure.closure.verdict.code === 'midpoint-equal' && tClosure.closure.verdict.pass === true, 'WL-01：闭环判定 midpoint-equal（所选点为中间时刻）');
check(tape.toLabDone().value.closureVerdict === 'midpoint-equal' && tape.toLabDone().value.masteryEligible === false, 'WL-01：lab_done 带闭环判定且不计掌握');
tape.save();
var tapeB = K.mount(Tape, { store: storeTape, now: now });
check(tapeB.restore() && tapeB.session().observations.length === 2 && tapeB.session().state.point === 4 && tapeB.session().closure.verdict.code === 'midpoint-equal', 'WL-01：刷新后恢复观测、所选点与闭环判定');
check(V.toolBridge(Tape, tapeB.session()).view === 'physics', 'WL-01：工具桥 view=physics');
check(V.graph(Tape, tapeB.session()).points.length === 2 && V.graph(Tape, tapeB.session()).points[0].x === 4, 'WL-01：曲线视图以段间隔数为横轴');
/* 非中点：平均速度 ≠ 该点瞬时速度，判定不通过但仍可完整记录 */
var tapeOff = K.mount(Tape, { now: now }); tapeOff.reset(); tapeOff.dispatch({ type: 'tape/pull' });
tapeOff.dispatch({ type: 'tape/set-segment', payload: { from: 2, to: 8, point: 4 } });
tapeOff.predict({ metricId: 'tape.avgSpeed', value: 0.15, rationale: '六段 0.018 m / 0.12 s' });
var tOr = tapeOff.run().result;
check(Math.abs(metric({ metrics: tOr.metrics }, 'tape.avgSpeed') - 0.15) < 1e-9 && Math.abs(metric({ metrics: tOr.metrics }, 'tape.instSpeed') - 0.14) < 1e-9, 'WL-01：段 2→8 平均 0.150 而点 4 瞬时 0.140（不等）');
tapeOff.observe();
tapeOff.predict({ metricId: 'tape.instSpeed', value: 0.14, rationale: 'x' }); tapeOff.run(); tapeOff.observe();
tapeOff.explain({ text: '所选点不是该段中间时刻，平均速度 0.150 与瞬时速度 0.140 不相等。', observationIds: ['o1', 'o2'] });
check(tapeOff.complete().closure.verdict.code === 'not-midpoint' && tapeOff.session().closure.verdict.pass === false, 'WL-01：非中点判 not-midpoint（pass=false），证据齐备仍可完成');

/* ---------- 2. WL-02 探究小车速度随时间变化的规律 ---------- */
var memCart = KP.memoryStorage(), storeCart = KP.createStore(memCart, KP.storageKey(Cart.definition));
var cart = K.mount(Cart, { store: storeCart, now: now }); cart.reset();
check(cart.run().result.status === 'no-tape' && !cart.run().result.observationEligible, 'WL-02：未拉纸带不可观测');
throws(function () { cart.dispatch({ type: 'tape/set-count-interval', payload: { n: 5 } }); }, 'WL-02：未拉纸带不能选计数间隔', /先拉纸带/);
cart.dispatch({ type: 'tape/pull' });
throws(function () { cart.dispatch({ type: 'tape/set-count-interval', payload: { n: 3 } }); }, 'WL-02：只允许 n=1/2/5', /只允许 1 \/ 2 \/ 5/);
var cRun = cart.run().result;
check(cRun.status === 'ok' && cRun.observationEligible === true, 'WL-02：默认 n=5 时运行可观测');
check(Math.abs(metric({ metrics: cRun.metrics }, 'cart.v1') - 0.15) < 1e-9 && Math.abs(metric({ metrics: cRun.metrics }, 'cart.v2') - 0.20) < 1e-9, 'WL-02：n=5 时 v1=0.150、v2=0.200 m/s');
check(Math.abs(metric({ metrics: cRun.metrics }, 'cart.v3') - 0.25) < 1e-9 && Math.abs(metric({ metrics: cRun.metrics }, 'cart.v4') - 0.30) < 1e-9, 'WL-02：n=5 时 v3=0.250、v4=0.300 m/s');
check(Math.abs(metric({ metrics: cRun.metrics }, 'cart.accel') - 0.50) < 1e-9 && Math.abs(metric({ metrics: cRun.metrics }, 'cart.period') - 0.10) < 1e-9, 'WL-02：n=5 时 a=0.50 m/s²、T₀=0.10 s');
throws(function () { cart.predict({ metricId: 'cart.period', value: 0.1, rationale: 'x' }); }, 'WL-02：计数周期不开放预测', /不开放预测/);
cart.predict({ metricId: 'cart.v1', value: 0.15, rationale: 'v1=(x10−x0)/(2×0.10)' });
cart.run(); var c1 = cart.observe().observation;
check(cart.session().predictions[0].hit === true, 'WL-02：v1 预测命中');
cart.predict({ metricId: 'cart.accel', value: 0.50, rationale: 'Δv/Δt₀=(0.20−0.15)/0.10' });
cart.run(); var c2 = cart.observe().observation;
check(cart.session().predictions[1].hit === true && cart.session().observations.length === 2, 'WL-02：加速度预测命中');
/* 改计数间隔：n=2 → T₀=0.04 s，v1=0.120、v2=0.140 */
cart.dispatch({ type: 'tape/set-count-interval', payload: { n: 2 } });
check(cart.session().pendingRun === null && cart.session().state.step === 2, 'WL-02：改计数间隔后旧运行失效');
var c2Run = cart.run().result;
check(Math.abs(metric({ metrics: c2Run.metrics }, 'cart.v1') - 0.12) < 1e-9 && Math.abs(metric({ metrics: c2Run.metrics }, 'cart.v2') - 0.14) < 1e-9 && Math.abs(metric({ metrics: c2Run.metrics }, 'cart.accel') - 0.50) < 1e-9, 'WL-02：n=2 时 v1=0.120、v2=0.140、a 仍 0.50');
cart.predict({ metricId: 'cart.v1', value: 0.12, rationale: 'n=2 → T₀=0.04 s' });
var c3 = cart.observe().observation;
check(cart.session().predictions[2].hit === true && cart.session().observations.length === 3, 'WL-02：第三组观测（n=2 的 v1）命中');
cart.explain({ text: 'n=5 与 n=2 两种计数间隔下相邻速度差除以时间间隔都得 0.50 m/s²：v-t 图线是直线，斜率表示加速度。', observationIds: ['o1', 'o2', 'o3'] });
var cClosure = cart.complete();
check(cClosure.closure.verdict.code === 'uniform-acceleration' && cClosure.closure.verdict.pass === true, 'WL-02：闭环判定 uniform-acceleration（匀加速）');
check(cart.toLabDone().value.closureVerdict === 'uniform-acceleration' && cart.toLabDone().value.masteryEligible === false, 'WL-02：lab_done 带闭环判定且不计掌握');
cart.save();
var cartB = K.mount(Cart, { store: storeCart, now: now });
check(cartB.restore() && cartB.session().observations.length === 3 && cartB.session().state.step === 2 && cartB.session().closure.verdict.code === 'uniform-acceleration', 'WL-02：刷新后恢复 3 组观测、计数间隔与闭环判定');
check(V.toolBridge(Cart, cartB.session()).view === 'physics', 'WL-02：工具桥 view=physics');
check(V.graph(Cart, cartB.session()).points.length === 3, 'WL-02：曲线视图有 3 个点');
check(Math.abs(Cart.speedAt({ step: 1 }, 1) - 0.11) < 1e-9, 'WL-02：n=1 时 v1=0.110 m/s（中心差商）');

/* ---------- 3. WL-03 用打点计时器测自由落体加速度 ---------- */
check(K.validateSlice(Fall).ok, '切片合法：wl-free-fall ' + JSON.stringify(K.validateSlice(Fall).errors));
check(Fall.definition.evidence.grade === 'B' && Fall.definition.evidence.kind === 'simulation' && Fall.definition.evidence.masteryEligible === false, 'B 类证据边界写进定义：wl-free-fall');
check(Fall.definition.steps.length === 5 && Fall.definition.steps.map(function (s) { return s.phase; }).join(',') === 'orient,predict,operate,observe,explain', '五步相位顺序正确：wl-free-fall');
check(/^wb-lab-slice-[a-z0-9-]+-v1$/.test(Fall.definition.persistence.key) && KP.storageKey(Fall.definition) === Fall.definition.persistence.key, '独立存储键命名合法：wl-free-fall');
check(Math.abs(Fall.dotX(8) - 0.13824) < 1e-9, '自由落体模型：第 8 点位置 0.13824 m');
var memFall = KP.memoryStorage(), storeFall = KP.createStore(memFall, KP.storageKey(Fall.definition));
var fall = K.mount(Fall, { store: storeFall, now: now }); fall.reset();
check(fall.run().result.status === 'no-tape' && !fall.session().pendingRun.result.observationEligible, 'WL-03：未释放纸带不可观测');
throws(function () { fall.dispatch({ type: 'fall/set-point', payload: { k: 6 } }); }, 'WL-03：未释放纸带不能选点', /先释放纸带/);
fall.dispatch({ type: 'fall/drop' });
throws(function () { fall.dispatch({ type: 'fall/set-point', payload: { k: 0 } }); }, 'WL-03：k=0 越界拒绝', /越界/);
throws(function () { fall.dispatch({ type: 'fall/set-point', payload: { k: 14 } }); }, 'WL-03：k=14 越界拒绝', /越界/);
throws(function () { fall.dispatch({ type: 'fall/set-point', payload: { k: 2.5 } }); }, 'WL-03：非整数选点拒绝', /整数/);
throws(function () { fall.dispatch({ type: 'fall/set-frequency', payload: { hz: 55 } }); }, 'WL-03：频率只支持 50/60', /只支持 50 Hz 或 60 Hz/);
var fRun = fall.run().result;
check(fRun.status === 'ok' && fRun.observationEligible === true, 'WL-03：默认 k=6 时运行可观测');
check(Math.abs(metric({ metrics: fRun.metrics }, 'fall.g') - 9.80) < 1e-9, 'WL-03：k=6 时 g=9.80 m/s²');
check(Math.abs(metric({ metrics: fRun.metrics }, 'fall.vk') - 1.256) < 1e-9, 'WL-03：k=6 时瞬时速度 1.256 m/s');
check(Math.abs(metric({ metrics: fRun.metrics }, 'fall.dt') - 0.02) < 1e-9, 'WL-03：50 Hz 时 T=0.02 s');
throws(function () { fall.predict({ metricId: 'fall.dt', value: 0.02, rationale: 'x' }); }, 'WL-03：时间间隔不开放预测', /不开放预测/);
fall.dispatch({ type: 'fall/set-point', payload: { k: 4 } });
check(fall.session().pendingRun === null, 'WL-03：改选点后旧运行失效');
fall.predict({ metricId: 'fall.g', value: 9.8, rationale: 'Δs=gT²' });
fall.run(); var f1 = fall.observe().observation;
check(Math.abs(metric(f1, 'fall.g') - 9.80) < 1e-9 && fall.session().predictions[0].hit === true, 'WL-03：k=4 时 g 仍 9.80（Δs=gT² 与选点无关），预测命中');
fall.predict({ metricId: 'fall.vk', value: 0.864, rationale: 'v₄=(x₅−x₃)/(2T)' });
fall.run(); var f2 = fall.observe().observation;
check(Math.abs(metric(f2, 'fall.vk') - 0.864) < 1e-9 && fall.session().predictions[1].hit === true && fall.session().observations.length === 2, 'WL-03：k=4 时瞬时速度 0.864 m/s，预测命中，共 2 组观测');
fall.explain({ text: '连续相等时间内位移差 Δs = gT² 恒为 3.92 mm，选任意点都得 g=9.80 m/s²；T=1/f=0.02 s。', observationIds: ['o1', 'o2'] });
var fClosure = fall.complete();
check(fClosure.closure.verdict.code === 'g-measured' && fClosure.closure.verdict.pass === true, 'WL-03：闭环判定 g-measured（与 9.80 相符）');
check(fall.toLabDone().value.closureVerdict === 'g-measured' && fall.toLabDone().value.masteryEligible === false, 'WL-03：lab_done 带闭环判定且不计掌握');
fall.save();
var fallB = K.mount(Fall, { store: storeFall, now: now });
check(fallB.restore() && fallB.session().observations.length === 2 && fallB.session().state.k === 4 && fallB.session().closure.verdict.code === 'g-measured', 'WL-03：刷新后恢复观测、选点与闭环判定');
check(V.toolBridge(Fall, fallB.session()).view === 'physics' && V.graph(Fall, fallB.session()).points.length === 2, 'WL-03：工具桥 view=physics 且曲线视图 2 个点');
/* 频率误设为 60 Hz：T'=1/60 → g 算成 9.80×(60/50)² ≈ 14.11 → g-deviation（pass=false，证据齐备仍可完成） */
var fallOff = K.mount(Fall, { now: now }); fallOff.reset(); fallOff.dispatch({ type: 'fall/drop' });
fallOff.dispatch({ type: 'fall/set-frequency', payload: { hz: 60 } });
var fOr = fallOff.run().result;
check(Math.abs(metric({ metrics: fOr.metrics }, 'fall.g') - 14.112) < 0.01 && Math.abs(metric({ metrics: fOr.metrics }, 'fall.dt') - 1 / 60) < 1e-9, 'WL-03：60 Hz 误设时 g≈14.11、T≈0.0167 s');
fallOff.predict({ metricId: 'fall.g', value: 14.11, rationale: '误把频率当 60 Hz' }); fallOff.observe();
fallOff.predict({ metricId: 'fall.vk', value: 1.51, rationale: 'v=(x7−x5)/(2/60)' }); fallOff.run(); fallOff.observe();
fallOff.explain({ text: '把电源频率误当 60 Hz，周期变小，算出的 g 变成 14.11 m/s²，与 9.80 不符；应使用 50 Hz 即 T=0.02 s。', observationIds: ['o1', 'o2'] });
check(fallOff.complete().closure.verdict.code === 'g-deviation' && fallOff.session().closure.verdict.pass === false, 'WL-03：频率误设判 g-deviation（pass=false），证据齐备仍可完成');

if (failures.length) {
  console.error('lab-mechanics：PASS ' + pass + ' / FAIL ' + failures.length);
  failures.forEach(function (f) { console.error(' - ' + f); });
  process.exit(1);
}
console.log(JSON.stringify({ pass: pass, fail: 0, failures: [], suite: 'lab-mechanics', slices: ['wl-tape-speed', 'wl-cart-acceleration', 'wl-free-fall'] }, null, 2));