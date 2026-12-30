/* check-lab-atom.cjs — LAB 原子模型产品回归（自专项候选 _test.js 迁入，T-056）\n * 覆盖：5 个历史模型数据、10 个元素电子排布、电子云采样确定性、5 种画法与校验。\n */
/* _test.js — 原子模型数据与投影断言 */
'use strict';
var M = require('../zones/lab/lab-atom-model.js'), D = require('../zones/lab/lab-atom-draw.js');
var ok = 0, fails = [];
function eq(n, got, want) { if (String(got) === String(want)) ok++; else fails.push(n + ' → ' + JSON.stringify(got) + ' ≠ ' + JSON.stringify(want)); }
function has(n, got, part) { if (String(got).indexOf(part) >= 0) ok++; else fails.push(n + ' → 未含 ' + part); }
function close(n, got, want, eps) { if (Math.abs(got - want) <= (eps || 1e-9)) ok++; else fails.push(n + ' → ' + got + ' ≠≈ ' + want); }
function throws(n, fn) { try { fn(); fails.push(n + ' → 应抛错'); } catch (e) { ok++; } }

eq('五个历史模型', M.MODELS.length, 5);
var yrs = M.MODELS.map(function (m) { return m.year; });
eq('年代升序', yrs.join('<'), '1803<1904<1911<1913<1926');
eq('每个模型都写了被谁取代', M.MODELS.filter(function (m) { return !m.killed; }).length, 0);
eq('每个模型都写了局限', M.MODELS.filter(function (m) { return !m.fail; }).length, 0);
eq('画法覆盖同一批模型', D.ids.slice().sort().join(','), M.MODELS.map(function (m) { return m.id; }).sort().join(','));

eq('钠排布 2,8,1', M.config(11), '2,8,1');
eq('钙排布 2,8,8,2', M.config(20), '2,8,8,2');
eq('氢 1 个电子', M.config(1), '1');
eq('氯 2,8,7', M.config(17), '2,8,7');
throws('z=21 超范围抛错', function () { M.shells(21); });
throws('z=0 抛错', function () { M.shells(0); });
eq('钠的符号', M.element(11).sym, 'Na');
throws('未收录元素抛错', function () { M.element(7); });

var c1 = M.cloud(11, 600), c2 = M.cloud(11, 600);
eq('电子云点数可复现', JSON.stringify(c1) === JSON.stringify(c2), true);
eq('电子云点数不为零', c1.length > 300, true);
eq('采样坐标有限', c1.filter(function (p) { return !isFinite(p.x + p.y + p.z); }).length, 0);
var o = M.orbits(11);
eq('钠三层轨道', o.length, 3);
eq('M 层 1 个电子', o[2].angles.length, 1);
eq('K 层半径最小', o[0].r < o[1].r && o[1].r < o[2].r, true);

var q = D.proj({ x: 0, y: 0, z: 0 }, 0.5, 0.3, 1, 100, 50);
close('原点投影落在中心 x', q.x, 100, 1e-6);
close('原点投影落在中心 y', q.y, 50, 1e-6);

console.log('PASS ' + ok + ' / FAIL ' + fails.length);
fails.forEach(function (f) { console.log('FAIL: ' + f); });
process.exit(fails.length ? 1 : 0);
