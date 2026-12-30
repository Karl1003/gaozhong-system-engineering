'use strict';
var D = require('./lab-dc-engine.js'), E = require('./lab-experiment.js'), Def = require('./ohm.definition.js');
var P = require('./lab-persistence.js'), H = require('./lab-host-bridge.js');
var pass = 0, failures = [];
function check(ok, name) { if (ok) pass++; else failures.push(name); }
function near(a, b, name, eps) { check(Math.abs(a - b) <= (eps || 1e-8), name + '：' + a + ' ≠ ' + b); }
function throws(fn, name) { try { fn(); failures.push(name + '：未抛错'); } catch (e) { pass++; } }
function clone(v) { return JSON.parse(JSON.stringify(v)); }
function metric(r, id) { var m = D.metric(r, id); check(!!m, '存在读数 ' + id); return m ? m.value : NaN; }
function g(uid, type, model, ids) { return { uid: uid, type: type, model: model || {}, ports: ids.map(function (id) { return { id: id, role: 'lead' }; }) }; }
function w(a, ap, b, bp) { return { a: { item: a, port: ap }, b: { item: b, port: bp } }; }
function ring(extraGear, extraWires, source) {
  var gear = [g('b', 'battery', { U: source == null ? 4.5 : source, maxI: 3 }, ['pos', 'neg']), g('r', 'resistor', { R: 10 }, ['a', 'b'])];
  return { gear: gear.concat(extraGear || []), wires: [w('b', 'pos', 'r', 'a'), w('r', 'b', 'b', 'neg')].concat(extraWires || []) };
}
var base = D.solve(ring());
check(base.ok && base.status === 'ok', '简单串联可观测');
near(metric(base, 'r.main.current'), 0.45, 'I=U/R');
near(metric(base, 'r.main.voltage'), 4.5, '电阻电压=电源电压');
near(metric(base, 'b.external.current'), 0.45, '电源输出电流');
var parallel = D.solve(ring([g('r2', 'resistor', { R: 20 }, ['a', 'b'])], [w('b', 'pos', 'r2', 'a'), w('r2', 'b', 'b', 'neg')]));
near(metric(parallel, 'r.main.current'), 0.45, '并联支路 1 独立电流');
near(metric(parallel, 'r2.main.current'), 0.225, '并联支路 2 独立电流');
near(metric(parallel, 'b.external.current'), 0.675, '并联总电流');
var bypass = D.solve(ring([g('wire', 'lead', {}, ['a', 'b'])], [w('b', 'pos', 'wire', 'a'), w('wire', 'b', 'b', 'neg')]));
check(bypass.status === 'invalid' && bypass.diagnostics.some(function (d) { return d.code === 'source_short'; }), '器件旁路导致电源短路，拒绝正常读数');
near(metric(bypass, 'r.main.current'), 0.45, '电源直接短路时并联电阻仍保持端电压，不允许伪造零读数');
var componentBypass = D.solve({ gear: [g('b', 'battery', { U: 3, maxI: 3 }, ['pos', 'neg']), g('limit', 'resistor', { R: 1 }, ['a', 'b']), g('load', 'resistor', { R: 10 }, ['a', 'b']), g('wire', 'lead', {}, ['a', 'b'])], wires: [w('b', 'pos', 'limit', 'a'), w('limit', 'b', 'load', 'a'), w('load', 'b', 'b', 'neg'), w('limit', 'b', 'wire', 'a'), w('wire', 'b', 'b', 'neg')] });
check(componentBypass.status === 'ok' && !componentBypass.diagnostics.some(function (d) { return d.code === 'source_short'; }), '有限流电阻的器件旁路不误报电源过流');
near(metric(componentBypass, 'load.main.current'), 0, '被导线旁路的负载不载流');
var spare = D.solve(ring([g('spare', 'resistor', { R: 10 }, ['a', 'b'])]));
near(metric(spare, 'spare.main.current'), 0, '悬空支路无虚构电流');
var sources = [g('b1', 'battery', { U: 3, maxI: 3 }, ['pos', 'neg']), g('b2', 'battery', { U: 3, maxI: 3 }, ['pos', 'neg']), g('r', 'resistor', { R: 10 }, ['a', 'b'])];
var seriesWires = [w('b1', 'pos', 'r', 'a'), w('r', 'b', 'b2', 'neg'), w('b2', 'pos', 'b1', 'neg')];
var series = D.solve({ gear: sources, wires: seriesWires });
near(metric(series, 'r.main.current'), 0.6, '同向串联电源相加且方向与电阻参考一致');
var opposedWires = [w('b1', 'pos', 'r', 'a'), w('r', 'b', 'b2', 'pos'), w('b2', 'neg', 'b1', 'neg')];
var opposed = D.solve({ gear: clone(sources), wires: opposedWires });
near(metric(opposed, 'r.main.current'), 0, '反向电源抵消');
var directShort = D.solve({ gear: [g('b1', 'battery', { U: 3 }, ['pos', 'neg']), g('l', 'lead', {}, ['a', 'b'])], wires: [w('b1', 'pos', 'l', 'a'), w('l', 'b', 'b1', 'neg')] });
check(directShort.status === 'invalid' && directShort.diagnostics.some(function (d) { return d.code === 'source_short'; }), '零负载回路显式短路');
var meterGear = [g('b', 'battery', { U: 3 }, ['pos', 'neg']), g('am', 'ammeter', { range: 0.6, internalR: 0.01 }, ['pos', 'neg']), g('vm', 'voltmeter', { range: 3, internalR: 1000000 }, ['pos', 'neg']), g('r', 'resistor', { R: 2 }, ['a', 'b'])];
var meterWires = [w('b', 'pos', 'am', 'neg'), w('am', 'pos', 'r', 'a'), w('r', 'b', 'b', 'neg'), w('r', 'a', 'vm', 'neg'), w('r', 'b', 'vm', 'pos')];
var meters = D.solve({ gear: meterGear, wires: meterWires });
var am = D.metric(meters, 'am.main.current'), vm = D.metric(meters, 'vm.main.voltage');
check(am.reversed && am.overRange && vm.reversed, '电流表和电压表反接、过流均保留诊断');
near(metric(meters, 'r.main.voltage') - metric(meters, 'am.main.voltage'), 3, 'U_R - U_A = 3 V，反接仪表仍满足有符号分压守恒', 1e-7);
check(meters.residual < 1e-9, 'MNA 线性系统残差有界');
var invalidPort = D.solve(ring([], [w('b', 'pos', 'r', 'missing')]));
check(!invalidPort.ok && invalidPort.diagnostics[0].code === 'invalid_port', '非法端口不进入求解');
var duplicateUid = ring(); duplicateUid.gear.push(clone(duplicateUid.gear[0]));
check(!D.solve(duplicateUid).ok, '重复 UID 拒绝');
var closedAliasSnap = ring([g('s', 'switch', { closed: true }, ['a', 'b'])], [w('b', 'pos', 's', 'a'), w('s', 'b', 'r', 'a')]);
closedAliasSnap.wires = [closedAliasSnap.wires[2], closedAliasSnap.wires[3], closedAliasSnap.wires[1]];
var closedAliasResult = D.solve(closedAliasSnap);
near(metric(closedAliasResult, 'r.main.current'), 0.45, 'closed=true 与绘制语义一致');
check(E.validateDefinition(Def).ok, '欧姆定义满足实验契约');
var invalidDef = clone(Def); invalidDef.evidence.masteryEligible = true;
check(!E.validateDefinition(invalidDef).ok, '实验定义不得自授掌握资格');
var clock = 1700000000000, opts = { id: 's-test', now: function () { return ++clock; } };
var s = E.createSession(Def, opts);
throws(function () { E.predict(s, { metricId: 'r1.main.current', value: 0.2, rationale: '' }); }, '预测必须有依据');
throws(function () { E.predict(s, { metricId: 'r1.main.current', value: '0.2', rationale: '类型混淆' }); }, '预测数字字符串不隐式转换');
throws(function () { E.predict(s, { metricId: 'r1..current', value: 0.2, rationale: '非法空段' }); }, 'metricId 禁止空段');
E.predict(s, { metricId: 'r1.main.current', value: 0.3, rationale: 'R 不变时 U 与 I 同向' });
E.advance(s); E.advance(s); E.advance(s);
var observed = D.solve(E.snapshot(s));
throws(function () { E.observe(s, { engineVersion: D.VERSION, observationEligible: false, status: 'open', snapshot: E.snapshot(s), metrics: observed.metrics }); }, '开路不能生成有效观测');
throws(function () { E.observe(s, { engineVersion: D.VERSION, observationEligible: true, status: 'ok', snapshot: E.snapshot(s), metrics: [] }); }, '无读数不能绑定预测');
E.observe(s, { engineVersion: D.VERSION, observationEligible: true, status: 'ok', snapshot: E.snapshot(s), diagnostics: observed.diagnostics, residual: observed.residual, metrics: observed.metrics });
E.advance(s);
throws(function () { E.explain(s, { text: '这里有一段足够长的解释', observationIds: ['missing'] }); }, '解释不能引用不存在的观测');
throws(function () { E.advance(s); }, '无解释不能完成');
E.explain(s, { text: '在电阻不变时，电压与电流按欧姆定律同向变化。', observationIds: ['o1'] });
E.advance(s);
check(s.completedAt && s.predictions[0].observationId === 'o1', '完成需预测、观测、解释且预测绑定观测');
var raw = P.encode(s), restored = P.decode(raw);
check(JSON.stringify(restored) === JSON.stringify(s), '会话保存恢复无损');
var store = P.createStore(P.memoryStorage(), 'test'); store.save(s);
check(store.load().id === 's-test', '存储适配器往返');
var done = E.toLabDone(restored, function () { return 1700000005000; });
check(done.kind === 'lab_done' && done.refs.secId === Def.unitRef && done.value.masteryEligible === false && done.value.simulation === true, 'lab_done 携带 Unit 与模拟证据边界');
var memoryEvents = [], fakeStore = { append: function (e) { memoryEvents.push(e); }, readEvents: function () { return memoryEvents; } };
check(H.acceptMessage({ type: 'wb-lab-evidence', event: done }, { fromKnownFrame: true, store: fakeStore }).ok, '宿主接受合法 lab_done');
check(H.acceptMessage({ type: 'wb-lab-evidence', event: done }, { fromKnownFrame: true, store: fakeStore }).duplicate, '事件 ID 幂等去重');
check(!H.acceptMessage({ type: 'wb-lab-evidence', event: done }, { fromKnownFrame: false, store: fakeStore }).ok, '未知来源拒绝');
var fakeDone = clone(done); fakeDone.value.masteryEligible = true;
check(!H.acceptMessage({ type: 'wb-lab-evidence', event: fakeDone }, { fromKnownFrame: true, store: fakeStore }).ok, '伪掌握证据拒绝');
check(memoryEvents.length === 1, '拒绝与去重未写额外事件');
throws(function () { P.decode('{"schema":"wrong"}'); }, '未知存储 schema 拒绝');
console.log(JSON.stringify({ pass: pass, fail: failures.length, failures: failures, engineVersion: D.VERSION }, null, 2));
process.exitCode = failures.length ? 1 : 0;
