/* test-thermal-b8.cjs — 热学与传感第八批切片（WL-22 传感器与自动控制 / WL-24 气体定律与 p–V 图）端到端测试
 * 运行：node zones/lab/slices/test-thermal-b8.cjs   输出 JSON，失败 exit 1。
 */
'use strict';
var K = require('../lab-kernel/lab-kernel.js'), KP = require('../lab-kernel/lab-kernel-persistence.js'), V = require('../lab-kernel/lab-kernel-views.js');
var Sen = require('./wl-sensor-control.js'), Gas = require('./wl-gas-law.js');
var pass = 0, failures = [], perSlice = {}, cur = '';
function check(ok, name) { if (ok) { pass++; perSlice[cur] = (perSlice[cur] || 0) + 1; } else failures.push(name); }
function throws(fn, name, re) { try { fn(); failures.push(name + '：未抛错'); } catch (e) { if (re && !re.test(e.message)) failures.push(name + '：错误信息不符：' + e.message); else { pass++; perSlice[cur] = (perSlice[cur] || 0) + 1; } } }
function metric(obs, id) { var m = obs.metrics.filter(function (x) { return x.id === id; })[0]; return m ? m.value : NaN; }
function near(a, b, eps) { return Math.abs(a - b) <= (eps || 1e-9); }
var clock = 1700000000000, now = function () { return ++clock; };

/* ---------- 0. 切片合法性与证据边界（每条切片 4 项） ---------- */
[[Sen, 'wl-sensor-control'], [Gas, 'wl-gas-law']].forEach(function (pair) {
  var S = pair[0], n = pair[1]; cur = n;
  check(K.validateSlice(S).ok, '切片合法：' + n + ' ' + JSON.stringify(K.validateSlice(S).errors));
  check(S.definition.evidence.grade === 'B' && S.definition.evidence.kind === 'simulation' && S.definition.evidence.masteryEligible === false, 'B 类证据边界写进定义：' + n);
  check(S.definition.steps.length === 5 && S.definition.steps.map(function (s) { return s.phase; }).join(',') === 'orient,predict,operate,observe,explain', '五步相位顺序正确：' + n);
  check(/^wb-lab-slice-[a-z0-9-]+-v1$/.test(S.definition.persistence.key) && KP.storageKey(S.definition) === S.definition.persistence.key, '独立存储键命名合法：' + n);
});

/* ============================================================
 * 1. WL-22 利用传感器制作简单的自动控制装置（NTC/光敏电阻分压·继电器阈值）
 * ============================================================ */
cur = 'wl-sensor-control';
check(Sen.sensorR('ntc', 20) === 12540 && Sen.sensorR('ntc', 30) === 8040 && Sen.sensorR('ntc', 40) === 5300 && Sen.sensorR('ntc', 50) === 3590 && Sen.sensorR('ntc', 60) === 2490 && Sen.sensorR('ntc', 70) === 1760 && Sen.sensorR('ntc', 80) === 1270, 'WL-22 模型：NTC 阻值表 20/30/40/50/60/70/80 °C → 12.54/8.04/5.30/3.59/2.49/1.76/1.27 kΩ');
check(Sen.sensorR('ldr', 5) === 15160 && Sen.sensorR('ldr', 20) === 6600 && Sen.sensorR('ldr', 50) === 3810 && Sen.sensorR('ldr', 100) === 2510 && Sen.sensorR('ldr', 200) === 1660 && Sen.sensorR('ldr', 500) === 960, 'WL-22 模型：光敏电阻阻值表 5/20/50/100/200/500 lx → 15.16/6.60/3.81/2.51/1.66/0.96 kΩ');
check(Sen.NTC[20] > Sen.NTC[30] && Sen.NTC[30] > Sen.NTC[40] && Sen.NTC[40] > Sen.NTC[50] && Sen.NTC[70] > Sen.NTC[80], 'WL-22 模型：NTC 阻值随温度升高单调减小（负温度系数）');
check(Sen.LDR[5] > Sen.LDR[20] && Sen.LDR[20] > Sen.LDR[50] && Sen.LDR[50] > Sen.LDR[100] && Sen.LDR[200] > Sen.LDR[500], 'WL-22 模型：光敏电阻阻值随光照增强单调减小');
check(near(Sen.dividerU(8040, 5000), 2.3006, 1e-3) && near(Sen.dividerU(12540, 10000), 2.6619, 1e-3) && near(Sen.dividerU(3590, 5000), 3.4924, 1e-3), 'WL-22 模型：U_p=6·Rp/(R+Rp)：NTC 30 °C/Rp=5k → 2.30 V；20 °C/Rp=10k → 2.66 V；50 °C/Rp=5k → 3.49 V');
check(near(Sen.dividerU(8040, 10000), 3.3269, 1e-3) && near(Sen.dividerU(960, 2000), 4.0541, 1e-3) && near(Sen.dividerU(15160, 10000), 2.3847, 1e-3), 'WL-22 模型：NTC 30 °C/Rp=10k → 3.33 V；LDR 500 lx/Rp=2k → 4.05 V；LDR 5 lx/Rp=10k → 2.38 V');
check(Sen.relayOn(3.0) === 1 && Sen.relayOn(2.99) === 0 && Sen.relayOn(4.5) === 1 && Sen.lampOn(3.0) === 1 && Sen.lampOn(2.99) === 0, 'WL-22 模型：继电器吸合判据 U_p ≥ 3.0 V 取等号，灯泡与继电器同步');
check(Sen.relayOn(Sen.dividerU(Sen.sensorR('ntc', 40), 5000)) === 0 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ntc', 50), 5000)) === 1 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ntc', 60), 3000)) === 1 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ntc', 50), 3000)) === 0, 'WL-22 模型：NTC 动作阈值随 Rp 移动：Rp=5k 在 40–50 °C 间动作，Rp=3k 在 50–60 °C 间动作');
check(Sen.relayOn(Sen.dividerU(Sen.sensorR('ntc', 20), 10000)) === 0 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ntc', 30), 10000)) === 1 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ntc', 60), 2000)) === 0 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ntc', 70), 2000)) === 1, 'WL-22 模型：Rp=10k 在 20–30 °C 间动作、Rp=2k 在 60–70 °C 间动作');
check(Sen.relayOn(Sen.dividerU(Sen.sensorR('ldr', 20), 5000)) === 0 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ldr', 50), 5000)) === 1 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ldr', 5), 10000)) === 0 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ldr', 20), 10000)) === 1, 'WL-22 模型：光敏电阻 Rp=5k 在 20–50 lx 间动作，Rp=10k 在 5–20 lx 间动作');
check(Sen.relayOn(Sen.dividerU(Sen.sensorR('ldr', 50), 3000)) === 0 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ldr', 100), 3000)) === 1 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ldr', 100), 2000)) === 0 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ldr', 200), 2000)) === 1, 'WL-22 模型：光敏电阻 Rp=3k 在 50–100 lx 间动作，Rp=2k 在 100–200 lx 间动作');
check(Sen.dividerU(Sen.sensorR('ntc', 30), 10000) > Sen.dividerU(Sen.sensorR('ntc', 30), 5000) && Sen.relayOn(Sen.dividerU(Sen.sensorR('ntc', 30), 5000)) === 0 && Sen.relayOn(Sen.dividerU(Sen.sensorR('ntc', 30), 10000)) === 1, 'WL-22 反例：同一 30 °C 下 Rp 从 5k 增到 10k，U_p 升高跨过阈值——调电位器可改变控制阈值');
check(Sen.valid({ sensor: 'ntc', level: 30, rp: 5000 }) === true && Sen.valid({ sensor: 'ntc', level: 35, rp: 5000 }) === false && Sen.valid({ sensor: 'ldr', level: 30, rp: 5000 }) === false && Sen.valid({ sensor: 'ntc', level: 30, rp: 4000 }) === false, 'WL-22：valid 枚举校验（非档位输入量 / 跨传感器档位 / 非档位 Rp 均为 false）');
check(Sen.runner.closure({ sensor: 'ntc', level: 30, rp: 5000, set: false }, { observations: [] }).code === 'not-set' && Sen.runner.closure({ sensor: 'ntc', level: 35, rp: 5000, set: true }, { observations: [] }).code === 'bad-state', 'WL-22：closure 未设参数判 not-set、非法参数判 bad-state');

var storeSen = KP.createStore(KP.memoryStorage(), KP.storageKey(Sen.definition));
var sen = K.mount(Sen, { store: storeSen, now: now }); sen.reset();
check(sen.run().result.status === 'not-set' && sen.session().pendingRun.result.observationEligible === false, 'WL-22：未设参数时运行不可观测');
throws(function () { sen.observe(); }, 'WL-22：未设参数不能记录观测');
throws(function () { sen.dispatch({ type: 'sensor/set-sensor', payload: { sensor: 'thermocouple' } }); }, 'WL-22：未列传感器 thermocouple 拒绝', /只允许 ntc \/ ldr/);
throws(function () { sen.dispatch({ type: 'sensor/set-level', payload: { level: 35 } }); }, 'WL-22：非档位 NTC 温度 35 °C 拒绝', /只允许 20 \/ 30 \/ 40 \/ 50 \/ 60 \/ 70 \/ 80/);
throws(function () { sen.dispatch({ type: 'sensor/set-level', payload: { level: 30.5 } }); }, 'WL-22：非整数输入量 30.5 拒绝', /必须是整数/);
throws(function () { sen.dispatch({ type: 'sensor/set-rp', payload: { rp: 4000 } }); }, 'WL-22：非档位电位器 4000 Ω 拒绝', /只允许 2000 \/ 3000 \/ 5000 \/ 10000/);
throws(function () { sen.dispatch({ type: 'sensor/nope', payload: {} }); }, 'WL-22：未声明动作拒绝', /未声明的动作/);
throws(function () { Sen.runner.apply({ sensor: 'ntc', level: 30, rp: 5000, set: false }, { type: 'sensor/nope', payload: {} }); }, 'WL-22：runner.apply 兜底拒绝未知动作', /不支持的动作/);
sen.dispatch({ type: 'sensor/set-level', payload: { level: 30 } });
check(sen.session().state.set === true && sen.session().state.level === 30 && sen.session().state.sensor === 'ntc', 'WL-22：设 NTC 30 °C 后 set=true');
sen.dispatch({ type: 'sensor/set-sensor', payload: { sensor: 'ldr' } });
check(sen.session().state.sensor === 'ldr' && sen.session().state.level === 50, 'WL-22：切换到光敏电阻后输入量自动回默认档 50 lx');
throws(function () { sen.dispatch({ type: 'sensor/set-level', payload: { level: 30 } }); }, 'WL-22：光敏电阻下 30 lx 非档位拒绝', /只允许 5 \/ 20 \/ 50 \/ 100 \/ 200 \/ 500/);
sen.dispatch({ type: 'sensor/set-sensor', payload: { sensor: 'ntc' } });
check(sen.session().state.sensor === 'ntc' && sen.session().state.level === 30, 'WL-22：切回 NTC 后输入量回默认档 30 °C');
throws(function () { sen.predict({ metricId: 'sensor.lamp', value: 0, rationale: 'x' }); }, 'WL-22：灯泡读数不开放预测', /不开放预测/);
sen.predict({ metricId: 'sensor.u', value: 2.30, rationale: 'U_p=6×5000/(8040+5000)=2.30 V，低于 3.0 V 不吸合' });
sen.run(); var s1 = sen.observe().observation;
check(near(metric(s1, 'sensor.r'), 8.04, 1e-9) && near(metric(s1, 'sensor.u'), 2.3006, 1e-3) && metric(s1, 'sensor.relay') === 0 && metric(s1, 'sensor.lamp') === 0 && sen.session().predictions[0].hit === true, 'WL-22：默认 NTC 30 °C、Rp=5k → R=8.04 kΩ、U_p=2.30 V、继电器释放、灯灭，预测命中');
sen.dispatch({ type: 'sensor/set-rp', payload: { rp: 10000 } });
sen.predict({ metricId: 'sensor.relay', value: 1, rationale: 'Rp 增到 10k，U_p=6×10000/18040=3.33 V ≥ 3.0 V，继电器吸合' });
sen.run(); var s2 = sen.observe().observation;
check(near(metric(s2, 'sensor.u'), 3.3269, 1e-3) && metric(s2, 'sensor.relay') === 1 && metric(s2, 'sensor.lamp') === 1 && sen.session().predictions[1].hit === true, 'WL-22：同 30 °C、Rp=10k → U_p=3.33 V、继电器吸合、灯亮，预测命中（2 组观测）');
sen.explain({ text: 'NTC 30 °C 时 Rp 从 5k 增到 10k：U_p 从 2.30 V 升到 3.33 V，跨过 3.0 V 阈值后继电器由释放变为吸合、灯亮，说明调电位器可改变动作阈值。', observationIds: ['o1', 'o2'] });
var scA = sen.complete().closure.verdict;
check(scA.code === 'threshold-shifted' && scA.pass === true && scA.details.sawOn === true && scA.details.sawOff === true && scA.details.sameRpSwitch === false, 'WL-22：不同 Rp 下继电器由释放到吸合闭环判定 threshold-shifted（pass）');
check(sen.toLabDone().value.closureVerdict === 'threshold-shifted' && sen.toLabDone().value.masteryEligible === false, 'WL-22：lab_done 带闭环判定且不计掌握');
sen.save();
var senB = K.mount(Sen, { store: storeSen, now: now });
check(senB.restore() && senB.session().observations.length === 2 && senB.session().state.rp === 10000 && senB.session().state.level === 30 && senB.session().closure.verdict.code === 'threshold-shifted', 'WL-22：刷新后恢复观测、Rp 与输入量、闭环判定');
check(V.toolBridge(Sen, senB.session()).view === 'physics', 'WL-22：工具桥 view=physics');
var sg = V.graph(Sen, senB.session());
check(sg.points.length === 2 && near(sg.points[0].x, 30, 1e-9) && near(sg.points[0].y, 2.3006, 1e-3) && near(sg.points[1].x, 30, 1e-9) && near(sg.points[1].y, 3.3269, 1e-3), 'WL-22：曲线视图横轴为输入量（30 °C）、纵轴为分压 U_p（2.30 V → 3.33 V）');
/* 同一 Rp 下改变输入量跨过阈值 → threshold-crossing-ok */
var senS = K.mount(Sen, { now: now }); senS.reset();
senS.dispatch({ type: 'sensor/set-level', payload: { level: 40 } });
senS.predict({ metricId: 'sensor.u', value: 2.91, rationale: '40 °C：R=5.30 kΩ，U_p=6×5/(5.3+5)=2.91 V < 3.0 V' }); senS.run(); var ss1 = senS.observe().observation;
check(near(metric(ss1, 'sensor.u'), 2.9126, 1e-3) && metric(ss1, 'sensor.relay') === 0 && senS.session().predictions[0].hit === true, 'WL-22：NTC 40 °C、Rp=5k → R=5.30 kΩ、U_p=2.91 V、继电器释放');
senS.dispatch({ type: 'sensor/set-level', payload: { level: 50 } });
senS.predict({ metricId: 'sensor.u', value: 3.49, rationale: '50 °C：R=3.59 kΩ，U_p=6×5/(3.59+5)=3.49 V ≥ 3.0 V' }); senS.run(); var ss2 = senS.observe().observation;
check(near(metric(ss2, 'sensor.u'), 3.4924, 1e-3) && metric(ss2, 'sensor.relay') === 1 && metric(ss2, 'sensor.lamp') === 1 && senS.session().predictions[1].hit === true, 'WL-22：NTC 50 °C、Rp=5k → R=3.59 kΩ、U_p=3.49 V、继电器吸合、灯亮，预测命中');
senS.explain({ text: 'Rp=5k 不变，NTC 温度从 40 °C 升到 50 °C：R 从 5.30 kΩ 降到 3.59 kΩ，U_p 从 2.91 V 升到 3.49 V，跨过 3.0 V 后继电器吸合、灯亮。', observationIds: ['o1', 'o2'] });
var scS = senS.complete().closure.verdict;
check(scS.code === 'threshold-crossing-ok' && scS.pass === true && scS.details.sameRpSwitch === true && scS.details.relay === 1 && scS.details.rKohm === 3.59, 'WL-22：同一 Rp 下跨阈值闭环判定 threshold-crossing-ok（pass，details 带当前 R 3.59 kΩ）');
/* 光敏电阻：同一 Rp 跨阈值，含预测不命中仍可完成 */
var senL = K.mount(Sen, { now: now }); senL.reset();
senL.dispatch({ type: 'sensor/set-sensor', payload: { sensor: 'ldr' } });
check(senL.session().state.level === 50, 'WL-22：光敏电阻默认输入量 50 lx');
senL.predict({ metricId: 'sensor.relay', value: 0, rationale: '故意猜错（以为 50 lx 还不到阈值）' }); senL.run(); var sl1 = senL.observe().observation;
check(near(metric(sl1, 'sensor.r'), 3.81, 1e-9) && near(metric(sl1, 'sensor.u'), 3.4052, 1e-3) && metric(sl1, 'sensor.relay') === 1 && senL.session().predictions[0].hit === false, 'WL-22：光敏 50 lx、Rp=5k → R=3.81 kΩ、U_p=3.41 V、吸合，预测 0 不命中');
senL.dispatch({ type: 'sensor/set-level', payload: { level: 20 } });
senL.predict({ metricId: 'sensor.u', value: 2.59, rationale: '20 lx：R=6.60 kΩ，U_p=6×5/(6.6+5)=2.59 V < 3.0 V' }); senL.run(); var sl2 = senL.observe().observation;
check(near(metric(sl2, 'sensor.r'), 6.60, 1e-9) && near(metric(sl2, 'sensor.u'), 2.5862, 1e-3) && metric(sl2, 'sensor.relay') === 0 && senL.session().predictions[1].hit === true, 'WL-22：光敏 20 lx、Rp=5k → R=6.60 kΩ、U_p=2.59 V、释放，预测命中');
senL.explain({ text: '光敏电阻 Rp=5k 不变：光照从 50 lx 减到 20 lx，R 从 3.81 kΩ 增到 6.60 kΩ，U_p 从 3.41 V 降到 2.59 V，继电器由吸合变为释放。', observationIds: ['o1', 'o2'] });
var scL = senL.complete().closure.verdict;
check(scL.code === 'threshold-crossing-ok' && scL.pass === true && scL.details.sensor === 'ldr' && scL.details.sameRpSwitch === true, 'WL-22：光敏电阻同 Rp 跨阈值判定 threshold-crossing-ok（预测不命中仍可完成）');
/* 同一设置两组观测 → single-setting（不通过） */
var senX = K.mount(Sen, { now: now }); senX.reset();
senX.dispatch({ type: 'sensor/set-level', payload: { level: 30 } });
senX.predict({ metricId: 'sensor.r', value: 8.04, rationale: 'NTC 30 °C：R=8.04 kΩ' }); senX.run(); senX.observe();
senX.predict({ metricId: 'sensor.u', value: 2.30, rationale: 'U_p=6×5/(8.04+5)=2.30 V' }); senX.run(); senX.observe();
senX.explain({ text: '两次都是 NTC 30 °C、Rp=5k 的同一设置，输入量和电位器都没变，不能说明阈值控制。', observationIds: ['o1', 'o2'] });
var scX = senX.complete().closure.verdict;
check(scX.code === 'single-setting' && scX.pass === false && scX.details.statesSeen === 1, 'WL-22：两组相同设置闭环判定 single-setting（不通过）');
/* 全部吸合 → always-on（不通过） */
var senOn = K.mount(Sen, { now: now }); senOn.reset();
senOn.dispatch({ type: 'sensor/set-rp', payload: { rp: 10000 } });
senOn.dispatch({ type: 'sensor/set-level', payload: { level: 30 } });
senOn.predict({ metricId: 'sensor.relay', value: 1, rationale: '30 °C、Rp=10k：U_p=3.33 V ≥ 3.0 V 吸合' }); senOn.run(); senOn.observe();
senOn.dispatch({ type: 'sensor/set-level', payload: { level: 70 } });
senOn.predict({ metricId: 'sensor.relay', value: 1, rationale: '70 °C、Rp=10k：U_p=6×10/(1.76+10)=5.10 V 仍吸合' }); senOn.run(); senOn.observe();
senOn.explain({ text: 'Rp=10k 时 30 °C 与 70 °C 下 U_p 都超过 3.0 V，继电器始终吸合，看不出释放的对照组。', observationIds: ['o1', 'o2'] });
var scOn = senOn.complete().closure.verdict;
check(scOn.code === 'always-on' && scOn.pass === false && scOn.details.sawOn === true && scOn.details.sawOff === false, 'WL-22：所有观测都吸合闭环判定 always-on（不通过）');
/* 全部未吸合 → never-on（不通过） */
var senOff = K.mount(Sen, { now: now }); senOff.reset();
senOff.dispatch({ type: 'sensor/set-rp', payload: { rp: 2000 } });
senOff.dispatch({ type: 'sensor/set-level', payload: { level: 30 } });
senOff.predict({ metricId: 'sensor.u', value: 1.20, rationale: '30 °C、Rp=2k：U_p=6×2/(8.04+2)=1.20 V' }); senOff.run(); senOff.observe();
senOff.dispatch({ type: 'sensor/set-level', payload: { level: 60 } });
senOff.predict({ metricId: 'sensor.u', value: 2.67, rationale: '60 °C、Rp=2k：U_p=6×2/(2.49+2)=2.67 V' }); senOff.run(); senOff.observe();
senOff.explain({ text: 'Rp=2k 时 30 °C 与 60 °C 下 U_p 分别为 1.20 V 与 2.67 V，都小于 3.0 V，继电器始终不吸合。', observationIds: ['o1', 'o2'] });
var scOff = senOff.complete().closure.verdict;
check(scOff.code === 'never-on' && scOff.pass === false && scOff.details.sawOn === false && scOff.details.sawOff === true, 'WL-22：所有观测都不吸合闭环判定 never-on（不通过）');

/* ============================================================
 * 2. WL-24 探究气体等温变化的规律（玻意耳定律 pV=C · p–V 图）
 * ============================================================ */
cur = 'wl-gas-law';
check(near(Gas.constOf(20), 600, 1e-9) && near(Gas.constOf(40), 640.9556, 1e-3) && near(Gas.constOf(60), 681.9113, 1e-3), 'WL-24 模型：pV = C₂₀·(273+T)/293：20 °C → 600、40 °C → 641.0、60 °C → 681.9 kPa·mL');
check(near(Gas.pTrue(20, 3), 200, 1e-9) && near(Gas.pTrue(20, 4), 150, 1e-9) && near(Gas.pTrue(20, 5), 120, 1e-9) && near(Gas.pTrue(20, 6), 100, 1e-9) && near(Gas.pTrue(20, 8), 75, 1e-9) && near(Gas.pTrue(20, 10), 60, 1e-9), 'WL-24 模型：20 °C 时 V=3/4/5/6/8/10 mL → p=200/150/120/100/75/60 kPa（p∝1/V）');
check(near(Gas.pTrue(40, 4), 160.2389, 1e-3) && near(Gas.pTrue(40, 10), 64.0956, 1e-3) && near(Gas.pTrue(60, 3), 227.3038, 1e-3) && near(Gas.pTrue(60, 6), 113.6519, 1e-3), 'WL-24 模型：40 °C V=4/10 mL → 160.24/64.10 kPa；60 °C V=3/6 mL → 227.30/113.65 kPa');
check(near(Gas.pTrue(20, 3) / Gas.pTrue(20, 6), 2, 1e-9) && near(Gas.pTrue(20, 10) / Gas.pTrue(20, 5), 0.5, 1e-9), 'WL-24 模型：同温下体积减半（6→3 mL）压强加倍（100→200 kPa），体积加倍（5→10 mL）压强减半（120→60 kPa）');
check(Gas.VOLS.every(function (v) { return near(Gas.pvMeasured(20, v, 0), 600, 1e-9); }), 'WL-24 模型：20 °C 时 6 个体积档 p·V 乘积恒为 600 kPa·mL（玻意耳定律）');
check(near(Gas.pMeasured(20, 6, 0.03), 103, 1e-9) && near(Gas.pvMeasured(20, 6, 0.03), 618, 1e-9) && near(Gas.pMeasured(20, 6, 0.12), 112, 1e-9) && near(Gas.pvMeasured(20, 6, 0.12), 672, 1e-9), 'WL-24 模型：读数偏差 3% → p测=103 kPa、pV=618；12% → p测=112 kPa、pV=672');
check(Gas.relError(0) === 0 && Gas.relError(0.03) === 3 && Gas.relError(0.12) === 12, 'WL-24 模型：相对误差读数 0% / 3% / 12%');
check(near(Gas.pvMeasured(40, 6, 0) / Gas.pvMeasured(20, 6, 0), 313 / 293, 1e-9) && near(Gas.pvMeasured(60, 6, 0) / Gas.pvMeasured(20, 6, 0), 333 / 293, 1e-9), 'WL-24 模型：升温 20→40→60 °C 时 pV 乘积增为 313/293 ≈ 1.068 倍与 333/293 ≈ 1.137 倍（pV∝T，等温线上移）');
check(near(Gas.pTrue(20, 3) * 3, 600, 1e-9) && near(Gas.pTrue(20, 10) * 10, 600, 1e-9) && near(Gas.pTrue(20, 3) / Gas.pTrue(20, 6), 2, 1e-9), 'WL-24 模型：p–1/V 图为过原点直线，斜率 p/(1/V) = p·V = C = 600 kPa·mL');
check(Gas.valid({ T: 20, V: 6, err: 0 }) === true && Gas.valid({ T: 30, V: 6, err: 0 }) === false && Gas.valid({ T: 20, V: 7, err: 0 }) === false && Gas.valid({ T: 20, V: 6, err: 0.05 }) === false, 'WL-24：valid 枚举校验（非档位温度 / 体积 / 偏差档均为 false）');
check(Gas.runner.closure({ T: 20, V: 6, err: 0, set: false }, { observations: [] }).code === 'not-set' && Gas.runner.closure({ T: 30, V: 6, err: 0, set: true }, { observations: [] }).code === 'bad-state', 'WL-24：closure 未设参数判 not-set、非法参数判 bad-state');

var storeGas = KP.createStore(KP.memoryStorage(), KP.storageKey(Gas.definition));
var gas = K.mount(Gas, { store: storeGas, now: now }); gas.reset();
check(gas.run().result.status === 'not-set' && gas.session().pendingRun.result.observationEligible === false, 'WL-24：未设参数时运行不可观测');
throws(function () { gas.observe(); }, 'WL-24：未设参数不能记录观测');
throws(function () { gas.dispatch({ type: 'gas/set-temp', payload: { T: 30 } }); }, 'WL-24：非档位温度 30 °C 拒绝', /只允许 20 \/ 40 \/ 60/);
throws(function () { gas.dispatch({ type: 'gas/set-temp', payload: { T: 20.5 } }); }, 'WL-24：非整数温度 20.5 °C 拒绝', /必须是整数/);
throws(function () { gas.dispatch({ type: 'gas/set-volume', payload: { V: 7 } }); }, 'WL-24：非档位体积 7 mL 拒绝', /只允许 3 \/ 4 \/ 5 \/ 6 \/ 8 \/ 10/);
throws(function () { gas.dispatch({ type: 'gas/set-error', payload: { err: 0.05 } }); }, 'WL-24：非档位读数偏差 0.05 拒绝', /只允许 0 \/ 0\.03 \/ 0\.12/);
throws(function () { gas.dispatch({ type: 'gas/nope', payload: {} }); }, 'WL-24：未声明动作拒绝', /未声明的动作/);
throws(function () { Gas.runner.apply({ T: 20, V: 6, err: 0, set: false }, { type: 'gas/nope', payload: {} }); }, 'WL-24：runner.apply 兜底拒绝未知动作', /不支持的动作/);
gas.dispatch({ type: 'gas/set-volume', payload: { V: 6 } });
check(gas.session().state.set === true && gas.session().state.V === 6 && gas.session().state.T === 20, 'WL-24：设体积 V=6 mL 后 set=true（默认 20 °C、偏差 0%）');
throws(function () { gas.predict({ metricId: 'gas.relError', value: 0, rationale: 'x' }); }, 'WL-24：相对误差读数不开放预测', /不开放预测/);
gas.predict({ metricId: 'gas.p', value: 100, rationale: '20 °C：p=C/V=600/6=100 kPa' });
gas.run(); var g1 = gas.observe().observation;
check(near(metric(g1, 'gas.p'), 100, 1e-9) && near(metric(g1, 'gas.pv'), 600, 1e-9) && near(metric(g1, 'gas.relError'), 0, 1e-9) && gas.session().predictions[0].hit === true, 'WL-24：默认 20 °C、V=6 mL + 偏差 0% → p测=100 kPa、pV=600 kPa·mL、误差 0%，预测命中');
gas.dispatch({ type: 'gas/set-volume', payload: { V: 3 } });
gas.predict({ metricId: 'gas.p', value: 200, rationale: 'V 减半到 3 mL：p=600/3=200 kPa，pV 不变' });
gas.run(); var g2 = gas.observe().observation;
check(near(metric(g2, 'gas.p'), 200, 1e-9) && near(metric(g2, 'gas.pv'), 600, 1e-9) && gas.session().predictions[1].hit === true, 'WL-24：V=3 mL 时 p测=200 kPa、pV 仍为 600 kPa·mL，预测命中（2 组观测）');
gas.explain({ text: '20 °C 不变：V 从 6 mL 减到 3 mL，p 从 100 kPa 增到 200 kPa，两次 pV 乘积都是 600 kPa·mL，p 与 V 成反比。', observationIds: ['o1', 'o2'] });
var gcA = gas.complete().closure.verdict;
check(gcA.code === 'isotherm-verified' && gcA.pass === true && gcA.details.pv === 600 && gcA.details.cTheo === 600 && gcA.details.volumes === 2 && gcA.details.temperatures === 1, 'WL-24：同温多体积闭环判定 isotherm-verified（pV=C=600，pass）');
check(gas.toLabDone().value.closureVerdict === 'isotherm-verified' && gas.toLabDone().value.masteryEligible === false, 'WL-24：lab_done 带闭环判定且不计掌握');
gas.save();
var gasB = K.mount(Gas, { store: storeGas, now: now });
check(gasB.restore() && gasB.session().observations.length === 2 && gasB.session().state.V === 3 && gasB.session().closure.verdict.code === 'isotherm-verified', 'WL-24：刷新后恢复观测、体积与闭环判定');
check(V.toolBridge(Gas, gasB.session()).view === 'physics', 'WL-24：工具桥 view=physics');
var gg = V.graph(Gas, gasB.session());
check(gg.points.length === 2 && near(gg.points[0].x, 6, 1e-9) && near(gg.points[0].y, 100, 1e-9) && near(gg.points[1].x, 3, 1e-9) && near(gg.points[1].y, 200, 1e-9) && gg.x.unit === 'mL' && gg.y.unit === 'kPa', 'WL-24：p–V 图横轴为体积 V（mL）、纵轴为压强 p（kPa）：(6, 100) 与 (3, 200)');
var gt = V.table(Gas, gasB.session());
var invCol = gt.columns.filter(function (c) { return c.key === 'state:invV'; })[0];
check(!!invCol && near(gt.rows[0].cells['state:invV'], 0.1667, 1e-6) && near(gt.rows[1].cells['state:invV'], 0.3333, 1e-6), 'WL-24：数据表含 1/V 状态列（V=6 → 0.167 mL⁻¹、V=3 → 0.333 mL⁻¹），供 p–1/V 图读数');
/* 同一体积两组观测 → single-volume（不通过） */
var gasS = K.mount(Gas, { now: now }); gasS.reset();
gasS.dispatch({ type: 'gas/set-volume', payload: { V: 6 } });
gasS.predict({ metricId: 'gas.p', value: 100, rationale: '20 °C、V=6 mL：p=600/6' }); gasS.run(); gasS.observe();
gasS.predict({ metricId: 'gas.pv', value: 600, rationale: 'pV=p·V=100×6' }); gasS.run(); gasS.observe();
gasS.explain({ text: '两次观测都在 20 °C、V=6 mL，体积没变，只测一个体积不能判断 p 与 V 是否成反比。', observationIds: ['o1', 'o2'] });
var gcS = gasS.complete().closure.verdict;
check(gcS.code === 'single-volume' && gcS.pass === false && gcS.details.volumes === 1, 'WL-24：两组同一体积闭环判定 single-volume（不通过）');
/* 读数偏差 12% → pv-deviation（含预测不命中） */
var gasD = K.mount(Gas, { now: now }); gasD.reset();
gasD.dispatch({ type: 'gas/set-error', payload: { err: 0.12 } });
gasD.dispatch({ type: 'gas/set-volume', payload: { V: 6 } });
gasD.predict({ metricId: 'gas.p', value: 112, rationale: '读数偏大 12%：p测=100×1.12=112 kPa' }); gasD.run(); var gd1 = gasD.observe().observation;
check(near(metric(gd1, 'gas.p'), 112, 1e-9) && near(metric(gd1, 'gas.pv'), 672, 1e-9) && near(metric(gd1, 'gas.relError'), 12, 1e-9) && gasD.session().predictions[0].hit === true, 'WL-24：偏差 12% 时 V=6 mL → p测=112 kPa、pV=672 kPa·mL、误差 12%');
gasD.dispatch({ type: 'gas/set-volume', payload: { V: 3 } });
gasD.predict({ metricId: 'gas.p', value: 200, rationale: '故意猜错（忽略 12% 偏差）' }); gasD.run(); var gd2 = gasD.observe().observation;
check(near(metric(gd2, 'gas.p'), 224, 1e-9) && near(metric(gd2, 'gas.pv'), 672, 1e-9) && gasD.session().predictions[1].hit === false, 'WL-24：偏差 12% 时 V=3 mL → p测=224 kPa，预测 200 不命中');
gasD.explain({ text: '读数偏差 12% 时 20 °C 两个体积的 p测 都偏大 12%，pV=672 kPa·mL 与理论 600 相差 12% > 5%，不能作为验证依据。', observationIds: ['o1', 'o2'] });
var gcD = gasD.complete().closure.verdict;
check(gcD.code === 'pv-deviation' && gcD.pass === false && gcD.details.relErrorPct === 12 && gcD.details.pv === 672, 'WL-24：偏差 12% 闭环判定 pv-deviation（不通过，预测不命中仍可完成）');
/* 读数偏差 3% 仍在 5% 内 → 通过 */
var gasT = K.mount(Gas, { now: now }); gasT.reset();
gasT.dispatch({ type: 'gas/set-error', payload: { err: 0.03 } });
gasT.dispatch({ type: 'gas/set-volume', payload: { V: 6 } });
gasT.predict({ metricId: 'gas.pv', value: 618, rationale: 'pV=600×1.03=618 kPa·mL' }); gasT.run(); var gt1 = gasT.observe().observation;
check(near(metric(gt1, 'gas.p'), 103, 1e-9) && near(metric(gt1, 'gas.pv'), 618, 1e-9) && gasT.session().predictions[0].hit === true, 'WL-24：偏差 3% 时 V=6 mL → p测=103 kPa、pV=618 kPa·mL，预测命中');
gasT.dispatch({ type: 'gas/set-volume', payload: { V: 3 } });
gasT.predict({ metricId: 'gas.p', value: 206, rationale: 'V=3 mL：p测=200×1.03=206 kPa' }); gasT.run(); var gt2 = gasT.observe().observation;
check(near(metric(gt2, 'gas.p'), 206, 1e-9) && near(metric(gt2, 'gas.pv'), 618, 1e-9) && gasT.session().predictions[1].hit === true, 'WL-24：偏差 3% 时 V=3 mL → p测=206 kPa、pV=618 kPa·mL，预测命中');
gasT.explain({ text: '读数偏差 3% 时 20 °C 下 V=6 mL 与 3 mL 的 p测·V 同为 618 kPa·mL，相对误差 3% ≤ 5%，仍验证 pV=C。', observationIds: ['o1', 'o2'] });
var gcT = gasT.complete().closure.verdict;
check(gcT.code === 'isotherm-verified' && gcT.pass === true && gcT.details.relErrorPct === 3 && gcT.details.pv === 618, 'WL-24：偏差 3% 闭环仍判定 isotherm-verified（相对误差 3% ≤ 5%）');
/* 跨温度档：同温多体积 + 升温多体积 → isotherms-shifted（等温线上移） */
var gasM = K.mount(Gas, { now: now }); gasM.reset();
gasM.dispatch({ type: 'gas/set-temp', payload: { T: 20 } });
gasM.dispatch({ type: 'gas/set-volume', payload: { V: 6 } });
gasM.predict({ metricId: 'gas.p', value: 100, rationale: '20 °C、V=6 mL：p=600/6' }); gasM.run(); gasM.observe();
gasM.dispatch({ type: 'gas/set-volume', payload: { V: 3 } });
gasM.predict({ metricId: 'gas.p', value: 200, rationale: '20 °C、V=3 mL：p=600/3' }); gasM.run(); gasM.observe();
gasM.dispatch({ type: 'gas/set-temp', payload: { T: 40 } });
gasM.dispatch({ type: 'gas/set-volume', payload: { V: 6 } });
gasM.predict({ metricId: 'gas.p', value: 106.83, rationale: '40 °C：p=641.0/6=106.83 kPa，比 20 °C 同体积高' }); gasM.run(); var gm3 = gasM.observe().observation;
check(near(metric(gm3, 'gas.p'), 106.8259, 1e-3) && gasM.session().predictions[2].hit === true, 'WL-24：40 °C、V=6 mL → p测=106.83 kPa（同体积升温压强增大），预测命中');
gasM.dispatch({ type: 'gas/set-volume', payload: { V: 3 } });
gasM.predict({ metricId: 'gas.pv', value: 641, rationale: '40 °C：pV=600×313/293≈641 kPa·mL' }); gasM.run(); var gm4 = gasM.observe().observation;
check(near(metric(gm4, 'gas.p'), 213.6519, 1e-3) && near(metric(gm4, 'gas.pv'), 640.9556, 1e-3) && gasM.session().predictions[3].hit === true, 'WL-24：40 °C、V=3 mL → p测=213.65 kPa、pV≈641.0 kPa·mL，预测命中');
gasM.explain({ text: '20 °C 与 40 °C 各测 6 mL、3 mL：同温下 pV 恒定（600 与 641），40 °C 的等温线整体高于 20 °C，说明 pV=C 只在温度不变时成立。', observationIds: ['o1', 'o2', 'o3', 'o4'] });
var gcM = gasM.complete().closure.verdict;
check(gcM.code === 'isotherms-shifted' && gcM.pass === true && gcM.details.temperatures === 2 && gcM.details.volumes === 2 && near(gcM.details.pv, 641, 0.1) && near(gcM.details.cTheo, 641, 0.1), 'WL-24：跨温度档多体积闭环判定 isotherms-shifted（等温线上移，pass）');
/* 60 °C 档补充模型核对 */
var gasH = K.mount(Gas, { now: now }); gasH.reset();
gasH.dispatch({ type: 'gas/set-temp', payload: { T: 60 } });
gasH.dispatch({ type: 'gas/set-volume', payload: { V: 6 } });
gasH.predict({ metricId: 'gas.p', value: 113.65, rationale: '60 °C：p=681.9/6=113.65 kPa' }); gasH.run(); var gh1 = gasH.observe().observation;
gasH.dispatch({ type: 'gas/set-volume', payload: { V: 3 } });
gasH.predict({ metricId: 'gas.p', value: 227.3, rationale: '60 °C、V=3 mL：p=681.9/3=227.3 kPa' }); gasH.run(); var gh2 = gasH.observe().observation;
check(near(metric(gh1, 'gas.p'), 113.6519, 1e-3) && near(metric(gh2, 'gas.p'), 227.3038, 1e-3) && near(metric(gh2, 'gas.pv'), 681.9113, 1e-3), 'WL-24：60 °C 档 6 mL → 113.65 kPa、3 mL → 227.30 kPa，pV≈681.9 kPa·mL');
gasH.explain({ text: '60 °C 同温下 V 从 6 mL 减到 3 mL，p 从 113.65 kPa 增到 227.30 kPa，pV 乘积为 682 kPa·mL。', observationIds: ['o1', 'o2'] });
check(gasH.complete().closure.verdict.code === 'isotherm-verified' && gasH.session().closure.verdict.details.T === 60, 'WL-24：60 °C 单温多体积闭环判定 isotherm-verified（details.T=60）');

var out = { suite: 'lab-thermal-b8', pass: pass, fail: failures.length, failures: failures, perSlice: perSlice };
console.log(JSON.stringify(out, null, 2));
process.exit(failures.length ? 1 : 0);
