/* test-slices.cjs — 三科三条切片在同一个内核上端到端：预测→观测→闭环、本地持久化、刷新恢复、视图桥、三科差异 */
'use strict';
var fs = require('fs'), path = require('path');
var K = require('../lab-kernel/lab-kernel.js'), KP = require('../lab-kernel/lab-kernel-persistence.js'), V = require('../lab-kernel/lab-kernel-views.js');
var Ohm = require('./ohm-law.js'), Chem = require('./chem-titration.js'), Bio = require('./bio-plasmolysis.js');
var LegacyP = require('../ohm-law/lab-persistence.js');
var pass = 0, failures = [];
function check(ok, name) { if (ok) pass++; else failures.push(name); }
function throws(fn, name, re) { try { fn(); failures.push(name + '：未抛错'); } catch (e) { if (re && !re.test(e.message)) failures.push(name + '：错误信息不符：' + e.message); else pass++; } }
function clone(v) { return JSON.parse(JSON.stringify(v)); }
function metric(obs, id) { var m = obs.metrics.filter(function (x) { return x.id === id; })[0]; return m ? m.value : NaN; }
var clock = 1700000000000, now = function () { return ++clock; };

/* ---------- 0. 三切片合法性 ---------- */
var SLICES = { ohm: Ohm, chem: Chem, bio: Bio };
Object.keys(SLICES).forEach(function (k) {
  check(K.validateSlice(SLICES[k]).ok, '切片合法：' + k + ' ' + JSON.stringify(K.validateSlice(SLICES[k]).errors));
  check(SLICES[k].definition.evidence.masteryEligible === false && SLICES[k].definition.evidence.grade === 'B', 'B 类证据边界写进定义：' + k);
});

/* ---------- 1. 物理：欧姆定律（经切片，不经 v1 门面） ---------- */
var ohm = K.mount(Ohm, { store: KP.createStore(KP.memoryStorage(), KP.storageKey(Ohm.definition)), now: now });
check(KP.storageKey(Ohm.definition) === 'wb-lab-slice-ohm-v1', '欧姆切片沿用既有存储键，不新增第二套键');
ohm.reset();
throws(function () { ohm.dispatch({ type: 'gear/model', payload: { uid: 'nope', patch: { U: 1 } } }); }, '欧姆：改不存在的器材拒绝', /找不到器材/);
throws(function () { ohm.dispatch({ type: 'ohm/anything', payload: {} }); }, '欧姆：未声明动作拒绝');
throws(function () { ohm.observe(); }, '欧姆：未运行不能观测');
[[3, 10, 0.3], [4.5, 10, 0.45], [4.5, 5, 0.9]].forEach(function (row) {
  ohm.predict({ metricId: 'r1.main.current', value: row[2], rationale: 'I=U/R' });
  ohm.dispatch({ type: 'gear/model', payload: { uid: 'b1', patch: { U: row[0] } } });
  ohm.dispatch({ type: 'gear/model', payload: { uid: 'r1', patch: { R: row[1] } } });
  check(ohm.session().pendingRun === null, '欧姆：改参数后运行结果失效');
  ohm.run(); ohm.observe();
});
ohm.dispatch({ type: 'gear/model', payload: { uid: 's1', patch: { closed: false } } });
check(ohm.run().result.status === 'open' && ohm.session().pendingRun.result.observationEligible === false, '欧姆：断开开关后运行结果为开路、不可观测');
throws(function () { ohm.observe(); }, '欧姆：开路不能生成有效观测');
ohm.dispatch({ type: 'gear/model', payload: { uid: 's1', patch: { closed: true } } });
ohm.explain({ text: '电阻不变时电流与电压成正比；电压不变时电流与电阻成反比。', observationIds: ['o1', 'o2', 'o3'] });
var ohmClosure = ohm.complete().closure;
check(ohmClosure.verdict.code === 'both-varied' && ohmClosure.verdict.pass === true, '欧姆：闭环判定识别出双变量控制');
check(ohm.toLabDone().value.closureVerdict === 'both-varied' && ohm.toLabDone().value.masteryEligible === false, '欧姆：lab_done 带闭环判定且不计掌握');
ohm.save();
/* 刷新恢复：用同一块存储 */
var memOhm = KP.memoryStorage(), storeOhm = KP.createStore(memOhm, KP.storageKey(Ohm.definition));
var ohmA = K.mount(Ohm, { store: storeOhm, now: now }); ohmA.reset(); ohmA.predict({ metricId: 'r1.main.current', value: 0.3, rationale: 'x' }); ohmA.run(); ohmA.observe(); ohmA.save();
var ohmB = K.mount(Ohm, { store: storeOhm, now: now });
check(ohmB.restore() && ohmB.session().observations.length === 1 && ohmB.session().state.gear[0].model.U === 3, '欧姆：刷新后从 localStorage 适配器恢复同一会话');
check(V.toolBridge(Ohm, ohmB.session()).view === 'physics', '欧姆：工具桥 view=physics');

/* ---------- 2. 化学：中和滴定 ---------- */
Chem.runner.configure({ cNaOH: 0.1040 });
var memChem = KP.memoryStorage(), storeChem = KP.createStore(memChem, KP.storageKey(Chem.definition));
var chem = K.mount(Chem, { store: storeChem, now: now }); chem.reset();
/* 复用既有物理的证明：切片 pH 与 chem-titration.js 内联公式（此处按演示源码复刻为对照）逐点一致 */
function demoFormula(V) { var nOH = 0.1040 * 20 / 1000, nH = 0.1 * V / 1000, Vt = (20 + V) / 1000; if (Math.abs(nOH - nH) < 1e-10) return 7; if (nOH > nH) return 14 + Math.log10((nOH - nH) / Vt); return -Math.log10((nH - nOH) / Vt); }
[0, 5, 10, 19, 20, 20.8, 21, 25, 30].forEach(function (V) { check(Math.abs(Chem.pHAt(V) - demoFormula(V)) < 1e-9, '化学：pH 与演示公式一致 @' + V + ' mL（' + Chem.pHAt(V) + ' vs ' + demoFormula(V) + '）'); });
throws(function () { chem.dispatch({ type: 'titration/add', payload: { dV: 5 } }); }, '化学：未开始不能滴加', /先开始滴定/);
check(chem.run().result.status === 'not-started' && !chem.run().result.observationEligible, '化学：未开始时运行不可观测');
chem.dispatch({ type: 'titration/start' });
throws(function () { chem.dispatch({ type: 'titration/finish' }); }, '化学：未加酸不能判定终点');
chem.predict({ metricId: 'solution.pH', value: 12.56, rationale: '加入 10 mL HCl 后 n(OH⁻) 剩余，pH 仍大于 7' });
chem.dispatch({ type: 'titration/add', payload: { dV: 5 } }); chem.dispatch({ type: 'titration/add', payload: { dV: 5 } });
var r1 = chem.run().result;
check(r1.status === 'ok' && metric({ metrics: r1.metrics }, 'solution.pH') > 12 && metric({ metrics: r1.metrics }, 'solution.color') === 1, '化学：滴加 10 mL 后 pH≈12.56、仍为红色');
var co1 = chem.observe().observation;
check(co1.metrics.length === 3 && chem.session().predictions[0].hit === true, '化学：第一组观测绑定 pH 预测并命中');
chem.predict({ metricId: 'solution.color', value: 0, rationale: '超过等当点后酚酞褪色' });
chem.dispatch({ type: 'titration/add', payload: { dV: 10.8 } }); chem.run(); var co2 = chem.observe().observation;
check(metric(co2, 'solution.color') === 0 && metric(co2, 'solution.pH') < 8.2, '化学：20.80 mL 时溶液无色');
chem.dispatch({ type: 'titration/finish' });
throws(function () { chem.dispatch({ type: 'titration/add', payload: { dV: 1 } }); }, '化学：判定终点后不能继续滴加');
var r3 = chem.run().result;
check(metric({ metrics: r3.metrics }, 'endpoint.volume') === 20.8 && Math.abs(metric({ metrics: r3.metrics }, 'analyte.concentration') - 0.104) < 1e-9, '化学：判定终点后给出终点体积与反演浓度');
chem.predict({ metricId: 'analyte.concentration', value: 0.104, rationale: 'c=c(HCl)·V(HCl)/V(NaOH)=0.1×20.80/20.00' });
var co3 = chem.observe().observation;
check(chem.session().predictions[2].hit === true && co3.metrics.some(function (m) { return m.id === 'analyte.concentration'; }), '化学：反演浓度预测命中');
check(JSON.stringify(chem.session()).indexOf('cNaOH') < 0, '化学：待测真值不写入持久化会话');
chem.explain({ text: '由 c(HCl)V(HCl)=c(NaOH)V(NaOH)，终点体积 20.80 mL 对应浓度约 0.1040 mol·L⁻¹。', observationIds: ['o1', 'o2', 'o3'] });
var chemClosure = chem.complete().closure;
check(chemClosure.verdict.code === 'endpoint-accurate' && chemClosure.verdict.pass === true, '化学：闭环判定为终点准确');
chem.save();
var chemB = K.mount(Chem, { store: storeChem, now: now }); Chem.runner.configure({ cNaOH: 0.1040 });
check(chemB.restore() && chemB.session().observations.length === 3 && chemB.session().state.V === 20.8 && chemB.session().closure.verdict.code === 'endpoint-accurate', '化学：刷新后恢复三组观测与闭环判定');
check(V.toolBridge(Chem, chemB.session()).view === 'chemistry', '化学：工具桥 view=chemistry');
check(V.graph(Chem, chemB.session()).points.length === 3 && V.graph(Chem, chemB.session()).points[1].x === 20.8, '化学：曲线视图以体积为横轴、pH 为纵轴');
/* 过量滴定 → 判定不通过，但仍可完成并如实记录 */
var over = K.mount(Chem, { now: now }); over.reset(); over.dispatch({ type: 'titration/start' }); over.dispatch({ type: 'titration/add', payload: { dV: 22 } });
over.predict({ metricId: 'solution.pH', value: 2, rationale: 'x' }); over.run(); over.observe(); over.dispatch({ type: 'titration/finish' }); over.run();
over.predict({ metricId: 'analyte.concentration', value: 0.11, rationale: 'x' }); over.observe(); over.run(); over.predict({ metricId: 'titrant.volume', value: 22, rationale: 'x' }); over.observe();
over.explain({ text: '滴定过量使计算结果偏高，应重新滴定。', observationIds: ['o1', 'o2', 'o3'] });
check(over.complete().closure.verdict.code === 'endpoint-late' && over.session().completedAt, '化学：过量滴定记为 endpoint-late，证据齐备仍可完成');

/* ---------- 3. 生物：质壁分离与复原 ---------- */
var memBio = KP.memoryStorage(), storeBio = KP.createStore(memBio, KP.storageKey(Bio.definition));
var bio = K.mount(Bio, { store: storeBio, now: now }); bio.reset();
throws(function () { bio.dispatch({ type: 'plasmolysis/add-water' }); }, '生物：未分离不能加清水');
throws(function () { bio.dispatch({ type: 'plasmolysis/set-concentration', payload: { value: 0.4 } }); }, '生物：只支持 0.3 / 0.5 g·mL⁻¹');
check(bio.run().result.status === 'ok' && metric({ metrics: bio.run().result.metrics }, 'flow.direction') === 0, '生物：初始状态净流向为 0（动态平衡）');
bio.predict({ metricId: 'flow.direction', value: 1, rationale: '蔗糖浓度大于细胞液，水分子净流出' });
bio.dispatch({ type: 'plasmolysis/add-sucrose' });
check(bio.session().state.dead === false && bio.session().state.p === 1, '生物：0.3 g·mL⁻¹ 蔗糖后细胞存活、完全分离');
bio.run(); var bo1 = bio.observe().observation;
check(metric(bo1, 'flow.direction') === 1 && metric(bo1, 'cell.alive') === 1 && Math.abs(metric(bo1, 'vacuole.relativeVolume') - Bio.vacuoleVolume(1)) < 1e-9, '生物：分离观测含净流向、活性与液泡体积');
check(Math.abs(Bio.vacuoleVolume(1) - (0.58 * 0.54 * 100)) < 1e-9 && Math.abs(Bio.vacuoleVolume(0) - 100) < 1e-9, '生物：液泡相对体积公式与演示一致');
bio.predict({ metricId: 'flow.direction', value: -1, rationale: '清水浓度小于细胞液，水分子净流入' });
bio.dispatch({ type: 'plasmolysis/add-water' });
check(bio.session().state.recovered === true && bio.session().state.p === 0, '生物：加清水后复原');
bio.run(); var bo2 = bio.observe().observation;
check(metric(bo2, 'flow.direction') === -1 && metric(bo2, 'vacuole.relativeVolume') === 100, '生物：复原观测净流向为 −1、液泡恢复 100%');
check(!bio.canComplete().ok, '生物：无解释不能闭环');
bio.explain({ text: '原生质层相当于半透膜且具有选择透过性，细胞保持活性时既可分离也可复原。', observationIds: ['o1', 'o2'] });
check(bio.complete().closure.verdict.code === 'separation-recovery', '生物：闭环判定为分离且复原');
bio.save();
var bioB = K.mount(Bio, { store: storeBio, now: now });
check(bioB.restore() && bioB.session().observations.length === 2 && bioB.session().state.recovered === true, '生物：刷新后恢复观测与状态');
check(V.toolBridge(Bio, bioB.session()).view === 'biology', '生物：工具桥 view=biology');
/* 0.5 g·mL⁻¹ → 死亡 → 不能复原 */
var deadRun = K.mount(Bio, { now: now }); deadRun.reset(); deadRun.dispatch({ type: 'plasmolysis/set-concentration', payload: { value: 0.5 } }); deadRun.dispatch({ type: 'plasmolysis/add-sucrose' });
check(deadRun.session().state.dead === true, '生物：0.5 g·mL⁻¹ 蔗糖使细胞死亡');
deadRun.predict({ metricId: 'cell.alive', value: 0, rationale: '浓度过高，细胞失水过多死亡' }); deadRun.run(); var d1 = deadRun.observe().observation;
check(metric(d1, 'cell.alive') === 0 && d1.diagnostics.length === 1, '生物：死亡观测带诊断信息');
deadRun.dispatch({ type: 'plasmolysis/add-water' });
check(deadRun.session().state.p === 1 && deadRun.session().state.lastFlow === 0, '生物：死亡细胞加清水不复原、无净水流');
deadRun.predict({ metricId: 'flow.direction', value: 0, rationale: 'x' }); deadRun.run(); deadRun.observe();
deadRun.explain({ text: '细胞死亡后原生质层失去选择透过性，不能复原。', observationIds: ['o1', 'o2'] });
check(deadRun.complete().closure.verdict.code === 'cell-dead', '生物：闭环判定如实记为 cell-dead');

[ohm, chemB, bioB].forEach(function (k) {
  throws(function () { k.predict({ metricId: k.slice().definition.readings[0].metricId, value: 1, rationale: 'x' }); }, '三科：已完成会话不可再写（' + k.slice().definition.id + '）', /已完成/);
  throws(function () { k.run(); }, '三科：已完成会话不可再运行（' + k.slice().definition.id + '）', /已完成/);
});
/* ---------- 4. 三科差异：同一个内核承载三类异质实验 ---------- */
var defs = [Ohm.definition, Chem.definition, Bio.definition];
check(defs.map(function (d) { return d.subject; }).join() === 'WL,HX,SW', '三科 subject 各不相同');
check(new Set(defs.map(function (d) { return d.engine.type; })).size === 3, '三科引擎类型各不相同');
var keySets = defs.map(function (d) { return Object.keys(d.state); });
check(keySets[0].join() !== keySets[1].join() && keySets[1].join() !== keySets[2].join(), '三科状态字段互不相同');
var namespaces = defs.map(function (d) { return d.controls.map(function (c) { return c.action.split('/')[0]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(); });
check(new Set(namespaces).size === 3 && namespaces.join('|') === 'gear|titration|plasmolysis', '三科动作命名空间互不重叠：' + namespaces.join('|'));
check(new Set(defs.map(function (d) { return KP.storageKey(d); })).size === 3, '三科存储键互不相同');
var units = defs.map(function (d) { return d.readings.map(function (r) { return r.unit; }).join(); });
check(units[0].indexOf('A') >= 0 && units[1].indexOf('mol·L⁻¹') >= 0 && units[2].indexOf('%') >= 0, '三科读数单位各不相同：' + units.join(' | '));
var flows = [ohmB, chemB, bioB].map(function (k) { return k.session().events.filter(function (e) { return e.type; }).map(function (e) { return e.type; }).join(); });
check(flows.every(function (f) { return f.indexOf('prediction') >= 0 && f.indexOf('observation') >= 0; }), '三科事件流都由同一内核记录：' + flows.join(' | '));
/* 同一套规则在三科上都成立 */
[ohmB, chemB, bioB].forEach(function (k) {
  throws(function () { k.predict({ metricId: 'zzz.unknown', value: 1, rationale: 'x' }); }, '三科：预测未声明读数一律拒绝（' + k.slice().definition.id + '）');
  throws(function () { k.complete(); }, '三科：已完成/证据不足时不能再次闭环（' + k.slice().definition.id + '）');
  check(k.session().evidence.masteryEligible === false, '三科：会话证据边界一致');
});
var dones = [ohm, chemB, bioB].map(function (k) { return k.toLabDone().value; });
check(dones.map(function (v) { return v.subject; }).join() === 'WL,HX,SW', '三科 lab_done 各自带 subject');
check(dones.every(function (v) { return v.simulation === true && v.masteryEligible === false && v.evidenceGrade === 'B'; }), '三科 lab_done 都是 B 类仿真证据、不计掌握');

/* ---------- 5. 兼容与宿主桥 ---------- */
/* 升级前浏览器里的 v1 会话（器材在顶层）能被 v1 门面读出、迁移成 v2 并继续在同一存储键下工作 */
var v1Envelope = { schema: 'lab/saved-session/v1', storageKey: 'wb-lab-slice-ohm-v1', savedAt: '2026-12-27T00:00:00.000Z', session: {
  schema: 'lab/session/v1', definitionId: 'demo-ohm-law', engineVersion: 'dc-mna-1.0.0', unitRef: 'WL-DEMO-OHM', id: 's-legacy', phase: 'predict', stepIndex: 0,
  gear: clone(Ohm.definition.state.gear), wires: clone(Ohm.definition.state.wires), predictions: [{ id: 'p1', metricId: 'r1.main.current', value: 0.3, direction: '', rationale: 'I=U/R', at: 1 }],
  observations: [], explanations: [], events: [{ seq: 1, at: 1, type: 'prediction', payload: {} }], startedAt: 1, updatedAt: 1, completedAt: null,
  evidence: { grade: 'B', kind: 'simulation', masteryEligible: false } } };
var legacyMem = KP.memoryStorage(); legacyMem.setItem('wb-lab-slice-ohm-v1', JSON.stringify(v1Envelope));
var legacyStore = KP.createStore(legacyMem, 'wb-lab-slice-ohm-v1', LegacyP.MIGRATIONS);
var legacy = K.mount(Ohm, { store: legacyStore, now: now });
check(legacy.restore() && legacy.session().id === 's-legacy' && legacy.session().state.gear[0].model.U === 3 && legacy.session().predictions[0].rationale === 'I=U/R', '兼容：旧 v1 会话迁移后可继续使用');
legacy.run(); legacy.observe();
check(legacy.session().predictions[0].observationId === 'o1', '兼容：迁移后的待绑预测能绑定新观测');
legacy.save();
check(JSON.parse(legacyMem.getItem('wb-lab-slice-ohm-v1')).schema === 'lab/saved-session/v2' && JSON.parse(legacyMem.getItem('wb-lab-slice-ohm-v1')).storageKey === 'wb-lab-slice-ohm-v1', '兼容：保存回到同一存储键，信封升级为 v2');
throws(function () { LegacyP.decode(JSON.stringify({ schema: 'lab/saved-session/v1', session: { schema: 'lab/session/v1', id: 'x', definitionId: 'd', engineVersion: 'e', gear: [{ uid: 'a', model: {}, mod: {} }], wires: [], events: [] } })); }, '兼容：v1 不安全器材记录拒绝', /不可安全恢复/);
/* v1 门面仍可被旧调用方直接使用（与 test-core 相同的入口） */
var LegacyE = require('../ohm-law/lab-experiment.js');
check(LegacyE.validateDefinition(Ohm.definition).ok && LegacyE.PHASES.join() === K.PHASES.join(), '兼容：v1 门面 API 仍可用');
/* 宿主桥：精确 origin 才能回传；'*' 与缺省一律拒绝 */
var H = require('../ohm-law/lab-host-bridge.js'), posted = [];
throws(function () { H.createAdapter({ parentWindow: null }); }, '宿主桥：缺 origin 拒绝', /精确 origin/);
throws(function () { H.createAdapter({ parentWindow: null, targetOrigin: '*' }); }, '宿主桥：通配 * 拒绝', /精确 origin/);
throws(function () { H.createAdapter({ parentWindow: null, targetOrigin: 'null' }); }, '宿主桥：file:// 不透明来源拒绝', /精确 origin/);
var fakeParent = { postMessage: function (m, o) { posted.push({ m: m, o: o }); } };
H.createAdapter({ parentWindow: fakeParent, targetOrigin: 'https://example.test' }).post(ohm.toLabDone());
check(posted.length === 1 && posted[0].o === 'https://example.test' && posted[0].m.type === 'wb-lab-evidence', '宿主桥：按精确 origin 发送 wb-lab-evidence');
throws(function () { H.createAdapter({ parentWindow: fakeParent, targetOrigin: 'https://example.test' }).post({ kind: 'lab_done', id: 'x', value: { simulation: true, evidenceGrade: 'B', masteryEligible: true } }); }, '宿主桥：伪掌握证据拒绝', /不得计入掌握/);
check(fs.readFileSync(path.join(__dirname, '..', 'ohm-law', 'lab-host-bridge.js'), 'utf8').indexOf("|| '*'") < 0, '宿主桥：源码不再含 targetOrigin 兜底 *');
/* 内核目录（含面板）不含电学名词 */
var ELECTRIC = [/\bgear\b/i, /\bports?\b/i, /\bwires?\b/i, /\bbattery\b/i, /\bammeter\b/i, /\bvoltmeter\b/i, /\bresistor\b/i, /\brheostat\b/i, /\bcircuit\b/i, /器材/, /端口/, /导线/, /电路/];
fs.readdirSync(path.join(__dirname, '..', 'lab-kernel')).filter(function (f) { return /\.(js|css)$/.test(f); }).forEach(function (f) {
  var text = fs.readFileSync(path.join(__dirname, '..', 'lab-kernel', f), 'utf8'), hit = ELECTRIC.filter(function (re) { return re.test(text); }).map(String);
  check(hit.length === 0, '内核目录 ' + f + ' 不含电学名词：' + hit.join(','));
});

console.log(JSON.stringify({ pass: pass, fail: failures.length, failures: failures, slices: ['ohm-law', 'chem-titration', 'bio-plasmolysis'] }, null, 2));
process.exitCode = failures.length ? 1 : 0;
