/* check-lab-gear.cjs — LAB 器材建模产品回归（自专项候选 _test.js 迁入，T-054）\n * 覆盖：24 件器材注册、12 件读数纯函数、端口与装配校验、4 套装置。\n */
/* _test.js — 器材几何与读数断言（只跑纯函数，不需要浏览器） */
'use strict';
var G = require('../zones/lab/lab-gear-geom.js');
var D = require('../zones/lab/lab-gear-draw.js');

var ok = 0, fails = [];
function eq(n, got, want) { if (String(got) === String(want)) ok++; else fails.push(n + ' → got ' + JSON.stringify(got) + ' want ' + JSON.stringify(want)); }
function close(n, got, want, eps) { if (Math.abs(got - want) <= (eps || 1e-9)) ok++; else fails.push(n + ' → got ' + got + ' want≈' + want); }
function has(n, got, part) { if (String(got).indexOf(part) >= 0) ok++; else fails.push(n + ' → ' + JSON.stringify(got) + ' 未含 ' + JSON.stringify(part)); }
function throws(n, fn) { try { fn(); fails.push(n + ' → 期望抛错但没有'); } catch (e) { ok++; } }

/* ---------- 一、器材清单 ---------- */
eq('器材 12 件', G.list().length, 12);
eq('画法覆盖同一批 id', D.ids.length, 12);
eq('清单与画法 id 一致', G.list().map(function (x) { return x.id; }).sort().join(','), D.ids.slice().sort().join(','));
eq('化学 7 件', G.list().filter(function (x) { return x.subject === 'chem'; }).length, 7);
eq('物理 4 件', G.list().filter(function (x) { return x.subject === 'phys'; }).length, 4);
eq('生物 1 件', G.list().filter(function (x) { return x.subject === 'bio'; }).length, 1);
has('引用次数来自实验卡统计', G.META.dropper.refs, 34);

/* ---------- 二、托盘天平 ---------- */
var b = G.balance([100, 20, 2], 1.4);
close('砝码 122 g + 游码 1.4 g', b.total, 123.4, 1e-9);
eq('读数按 0.2 g 取整', b.readable, 123.4);
has('读数文字含「读到 0.2 g」', b.text, '读到 0.2 g');
eq('砝码降序排列', b.weights.join('+'), '100+20+2');
throws('游码超 5 g 抛错', function () { G.balance([10], 6); });
throws('负砝码抛错', function () { G.balance([-1], 0); });
eq('游码居中时指针不偏', G.balance([10], 2.5).tilt, 0);

/* ---------- 三、量筒与视差 ---------- */
eq('平视读数不变', G.cylinder(42, 'level').read, 42);
eq('仰视读数偏小', G.cylinder(42, 'up').read, 41);
eq('俯视读数偏大', G.cylinder(42, 'down').read, 43);
has('仰视写明偏小', G.cylinder(42, 'up').text, '偏小');
throws('量筒超 100 mL 抛错', function () { G.cylinder(101); });
throws('未知视线方向抛错', function () { G.cylinder(10, 'side'); });

/* ---------- 四、滴定管 ---------- */
eq('滴定管读到 0.01', G.burette(21.35).read, 21.35);
close('仰视 0.05 偏小', G.burette(21.35, 'up').read, 21.3, 1e-9);
close('俯视 0.05 偏大', G.burette(21.35, 'down').read, 21.4, 1e-9);
eq('滴定管 0 在上：液面 0 时 pct 为 0', G.burette(0).pct, 0);
throws('滴定管超 50 mL 抛错', function () { G.burette(50.1); });

/* ---------- 五、容量瓶 ---------- */
eq('正好到刻度偏差 0', G.flask(100, 100).dev, 0);
eq('多 5 mL 偏差 +5%', G.flask(105, 100).dev, 5);
has('偏多写 +', G.flask(105, 100).text, '+5.00%');

/* ---------- 六、酒精灯与试管 ---------- */
eq('酒精不足不点火', G.lamp(0.04).flame, 0);
eq('酒精充足点火', G.lamp(0.6).flame, 1);
eq('外焰为最高温', G.lamp(0.6).zones[0].id, 'outer');
eq('液体 30% 可加热', G.tube(0.3).ok, true);
eq('液体 50% 不可加热', G.tube(0.5).ok, false);
has('超 1/3 给出警告', G.tube(0.5).text, '超过 1/3');

/* ---------- 七、胶头滴管 ---------- */
eq('1 mL ≈ 20 滴', G.dropper(1).drops, 20);
eq('0.5 mL ≈ 10 滴', G.dropper(0.5).drops, 10);
throws('滴管超 5 mL 抛错', function () { G.dropper(6); });

/* ---------- 八、打点计时器 ---------- */
var t = G.ticker(0.5, 50, 5);
close('50 Hz → T = 0.02 s', t.T, 0.02, 1e-9);
close('每 5 间隔 → 0.1 s', t.Tc, 0.1, 1e-9);
close('第 8 点时间 0.7 s', t.dots[7].t, 0.7, 1e-9);
close('第 4 点位移 0.2 m', t.dots[4].x, 0.2, 1e-9);
has('写明点距 5 cm', t.text, '5 cm');

/* ---------- 九、斜面小车 ---------- */
close('30° 无摩擦 a = 4.9', G.incline(30, 0).a, 4.9, 1e-6);
eq('30° 无摩擦会下滑', G.incline(30, 0).moving, true);
eq('μ = 0.577 ≈ tan30° 不下滑', G.incline(30, 0.577).moving, false);
eq('10° 大摩擦不下滑', G.incline(10, 0.5).moving, false);
throws('倾角超 60° 抛错', function () { G.incline(70, 0); });
throws('μ 超 1 抛错', function () { G.incline(20, 1.2); });

/* ---------- 十、弹簧测力计 ---------- */
eq('3.24 N 读到 3.2', G.spring(3.24).read, 3.2);
eq('超量程判无效', G.spring(5.4).over, true);
eq('超量程无读数', G.spring(5.4).read, null);
has('超量程写明无效', G.spring(5.4).text, '无效');
close('指针位置按 5 N 归一', G.spring(2.5).pct, 0.5, 1e-9);

/* ---------- 十一、温度计与显微镜 ---------- */
eq('23.4 ℃ 读到 23', G.thermo(23.4).read, 23);
throws('超 110 ℃ 抛错', function () { G.thermo(120); });
eq('10×40 = 400 倍', G.micro(10, 40).mag, 400);
eq('100 倍视野 1800 μm', G.micro(10, 10).field_um, 1800);
eq('400 倍视野 450 μm', G.micro(10, 40).field_um, 450);
has('写明放大倍数', G.micro(16, 40).text, '640×');

/* ---------- 十二、误差口径与边界 ---------- */
eq('三种视线口径', G.ERRORS.length, 3);
eq('仰视偏小', G.ERRORS[1].bias, '读数偏小');
eq('俯视偏大', G.ERRORS[2].bias, '读数偏大');
throws('NaN 抛错', function () { G.cylinder(NaN); });
throws('字符串抛错', function () { G.thermo('23'); });


/* ---------- 十三、注册表与装配（24 件、端口、装置） ---------- */
var Reg = require('../zones/lab/lab-gear-registry.js');
Reg.adopt(G, D);
require('../zones/lab/lab-gear-glass.js').install(Reg);
require('../zones/lab/lab-gear-tool.js').install(Reg);
var App = require('../zones/lab/lab-apparatus.js');
eq('注册 24 件', Reg.list().length, 24);
eq('每件都有端口', Reg.list().filter(function (x) { return x.ports === 0; }).length, 0);
eq('端口角色兼容：颈接颈', Reg.roleOk('neck', 'neck'), true);
eq('端口角色兼容：颈接导管', Reg.roleOk('neck', 'tube-end'), true);
eq('端口角色不兼容：漏斗颈接焰口', Reg.roleOk('funnel-stem', 'heat'), false);
var A1 = App.build(Reg, 'heatTube'), A2 = App.build(Reg, 'gasCollect');
var A3 = App.build(Reg, 'filter'), A4 = App.build(Reg, 'wrongLink');
eq('加热试管装配通过', A1.result.ok, true);
eq('制气收集装配通过', A2.result.ok, true);
eq('过滤装配通过', A3.result.ok, true);
eq('错误接法被拦下', A4.result.ok, false);
has('错误信息写明角色', A4.result.errors[0], '接不上');
eq('装配不丢成员', A1.members.length, 3);

console.log('PASS ' + ok + ' / FAIL ' + fails.length);
fails.forEach(function (f) { console.log('FAIL: ' + f); });
process.exit(fails.length ? 1 : 0);

