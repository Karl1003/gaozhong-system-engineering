/* check-lab-csv.cjs — LAB CSV 比对与平面模型产品回归（自 WB 候选 _test.js 迁入，T-055）\n * 覆盖：csv-compare RFC4180 解析/序列化/比对、planar-models 三模型同源读数。\n */
/* _test.js — 平面模型交互 + CSV 解析/比对/历史审计回归测试（Node 直跑：node _test.js） */
'use strict';
var path = require('path');
var M = require(path.join(__dirname, '../zones/lab/planar-models.js'));
var C = require(path.join(__dirname, '../zones/lab/csv-compare.js'));

var pass = 0, fails = [];
function chk(c, m) { if (c) pass++; else fails.push(m); }
function near(a, b, e, m) { chk(a !== null && isFinite(a) && Math.abs(a - b) <= (e || 1e-9), m + '（期望 ' + b + '，实得 ' + a + '）'); }

/* A. RFC 4180 解析与序列化往返 */
var raw1 = '﻿量,数值,单位\r\n"当前组,[2, 4)",5,"个/次"\r\n"多行""引号""\n第二行","0.5","mol/(L·s)"';
var p1 = C.parseCsv(raw1);
chk(p1.hadBom === true, '解析器识别并剥离 UTF-8 BOM');
chk(p1.rows.length === 3 && p1.rows[1][0] === '当前组,[2, 4)' && p1.rows[1].length === 3, '引号内 ASCII 逗号不被切列');
chk(p1.rows[2][0] === '多行"引号"\n第二行' && p1.rows[2][2] === 'mol/(L·s)', '引号内换行与双引号转义正确还原');
// 序列化往返（不含 BOM 头）
var rt2 = C.parseCsv(C.serializeCsv(p1.rows)).rows;
chk(JSON.stringify(rt2) === JSON.stringify(p1.rows), 'serializeCsv→parseCsv 往返逐格一致');

/* B. 历史 CSV 问题回归审计（样本模式均来自真实源码行） */
// 1. math-lab.js:999 / :1001 未加引号区间（ASCII 逗号）导致列撑破
var badHist = '项目,数值\n当前组,[2, 4)\n当前组频数,5\n频率分布,[0, 2]: 0.2；[2, 4]: 0.3；[4, 6): 0.5';
var ah = C.auditCsv(badHist);
chk(ah.expectedCols === 2 && ah.ragged.length === 2 && ah.error >= 2, '抓出 math-lab 当前组/频率分布两行被 ASCII 逗号撑破（ERROR 行数=' + ah.error + '）');
chk(ah.ragged[0].actual === 3, '「当前组,[2, 4)」实际解析为 3 列而非表头的 2 列（实得 ' + (ah.ragged[0] && ah.ragged[0].actual) + '）');
// 2. 加引号修复后列数回到 2 且数值原样保留
var fixedHist = '项目,数值\n当前组,"[2, 4)"\n当前组频数,5\n频率分布,"[0, 2]: 0.2；[2, 4]: 0.3；[4, 6): 0.5"';
var af = C.auditCsv(fixedHist);
chk(af.error === 0 && C.parseCsv(fixedHist).rows[1][1] === '[2, 4)', '双引号包裹区间文本后恢复 2 列且区间内容不丢字');
// 3. phy-graph 旧表头第 4 列 vs 标准六列
var hdrOld = '模块,量,精确值,近似值/读数,参数,时间\nA,x,1,1,{},t';
var hdrNew = '模块,量,精确值,近似值,参数,时间\nA,x,1,1,{},t';
chk(C.auditCsv(hdrOld).schema !== '标准六列(exact-6col)', '旧表头「近似值/读数」不被误认为标准六列');
chk(C.auditCsv(hdrNew).schema === '标准六列(exact-6col)' && C.auditCsv(hdrNew).error === 0, '对齐后「近似值」表头识别为标准六列且无错');
// 4. 数值列混入单位（math-lab trig '30°' 模式）
var aUnit = C.auditCsv('项目,数值\nθ,30°\ncos θ,0.866');
chk(aUnit.unitInValue.length === 1 && aUnit.warn >= 1 && aUnit.error === 0, '「30°」进数值列被判 WARN（单位混入）而非静默当纯数');
// 5. 非矩形混排（phy-problem 标题单行模式）
var aRag = C.auditCsv('题图转模拟力学分析记录\n标题,斜面小车\n状态,静止');
chk(aRag.schema.indexOf('非矩形混排') === 0 && aRag.error >= 1, '首行单格标题、后续键值混排被判结构 ERROR');

/* C. 读数表 ↔ CSV 逐项一致性比对（精度差 WARN vs 数值错 ERROR） */
var pairs = [{ label: '干路电流 I', text: '0.33 A', num: 1 / 3, unit: 'A' }];
var cmpSame = C.compareViewToCsv(pairs, '量,数值,单位\r\n干路电流 I,0.33,A');
chk(cmpSame.pass === 1 && cmpSame.fail === 0 && cmpSame.warn === 0, '完全一致时 PASS=1、WARN=0、ERROR=0');
var cmpPrec = C.compareViewToCsv(pairs, '量,数值,单位\r\n干路电流 I,0.333,A');
chk(cmpPrec.fail === 0 && cmpPrec.warn >= 1, '图 2 位小数 vs CSV 3 位小数：数值相容（不误报数值错）但给出精度位数 WARN');
var cmpWrong = C.compareViewToCsv(pairs, '量,数值,单位\r\n干路电流 I,0.5,A');
chk(cmpWrong.fail >= 1, 'CSV 写成 0.5（真值 0.333）超出舍入容差 → 判 ERROR');
var cmpRag = C.compareViewToCsv(pairs, '量,数值\r\n干路电流 I,0.33\r\n干扰行,[1, 2)');
chk(cmpRag.fail >= 1, '出现未转义逗号错列行时，整体比对 fail > 0 不被漏掉');

/* D. 平面模型 1：可逆反应 v–t */
var sCr = M.defaultState('cr'), vCr = M.compute('cr', sCr);
var pAt2 = vCr.evalAt(2), pAt8 = vCr.evalAt(8);
chk(pAt2[0].value > pAt2[1].value, 'cr：平衡前（t=2 < t平=6）v正 > v逆');
near(pAt8[0].value, pAt8[1].value, 1e-12, 'cr：平衡示意段（t=8 ≥ t平）v正 = v逆');
chk(pAt8[0].value > 0, 'cr：动态平衡时速率不为 0（v平 = 0.4 mol/(L·s)）');
near(M.compute('cr', (function () { var s = M.defaultState('cr'); s.ranges.read = 6; return s; })()).rows[0].num, 0.4, 1e-9, 'cr：t=teq=6 s 处 v正 连续过渡到 veq=0.4');
chk(vCr.rows.some(function (r) { return r.text.indexOf('v正 > v逆') >= 0; }), 'cr：默认 t₀=4（平衡前）读数文字明确写出 v正 > v逆');
var sCrEq = M.defaultState('cr'); sCrEq.ranges.read = 8;
chk(M.compute('cr', sCrEq).rows.some(function (r) { return r.text.indexOf('v正 = v逆') >= 0; }), 'cr：平衡段（t₀=8 ≥ t平）读数文字明确写出 v正 = v逆');

/* E. 平面模型 2：c–t 与平均反应速率（教材取正值） */
var sCc = M.defaultState('cc'), vCc = M.compute('cc', sCc);
var rVA = vCc.rows.filter(function (r) { return r.label.indexOf('反应物平均速率') >= 0; })[0];
var rVP = vCc.rows.filter(function (r) { return r.label.indexOf('生成物平均速率') >= 0; })[0];
chk(rVA.num > 0 && rVP.num > 0, 'cc：反应物平均速率与生成物平均速率均取正值（教材 L18）');
near(rVA.num, rVP.num, 1e-12, 'cc：1:1 计量下 v(A) = v(P)');
near(rVA.num, (1.0 - 1.0 * Math.exp(-4 / 3)) / 4, 1e-12, 'cc：v(A) 数值等于 −(c(4)−c(0))/(4−0) 解析期望值');
chk(rVA.unit === 'mol/(L·s)' && rVA.text.indexOf('mol/(L·s)') >= 0, 'cc：速率单位 mol/(L·s) 明确');

/* F. 平面模型 3：酶活性（最适峰值、胃蛋白酶 1.5、低温可逆 vs 高温/过酸过碱失活） */
var sE = M.defaultState('enz'), vE = M.compute('enz', sE);
near(vE.evalAt(7)[0].value, 100, 1e-9, 'enz(pH)：默认最适 pH 7 活性峰值 100%');
sE.params.optPh = 1.5; sE.ranges.read = 1.5;
chk(Math.abs(M.compute('enz', sE).evalAt(1.5)[0].value - 100) < 1e-9, 'enz(pH)：胃蛋白酶最适 pH 1.5 可设且峰值 100%（18:369–371）');
sE = M.defaultState('enz'); sE.factor = 'temp'; sE.ranges.read = 2; sE.params.opt = 37;
var vCold = M.compute('enz', sE);
chk(vCold.rows.some(function (r) { return r.text.indexOf('恢复') >= 0 && r.text.indexOf('低温') >= 0; }), 'enz(temp)：2 ℃ 低温判据为「低温抑制、结构稳定、回升可恢复」（非永久失活）');
sE.ranges.read = 75;
var vHot = M.compute('enz', sE);
chk(vHot.rows.some(function (r) { return r.text.indexOf('永久失活') >= 0; }), 'enz(temp)：75 ℃ 高温判据为「永久失活」（18:384–385）');
var sPhLim = M.defaultState('enz'); sPhLim.ranges.read = 99; M.effectiveRanges('enz', sPhLim);
chk(sPhLim.ranges.read >= 1 && sPhLim.ranges.read <= 13, 'enz：超限读数在 effectiveRanges 中被拉回合法区间');

/* G. 三模型 UI 同源 CSV 与读数表比对（wide 与 std6 双格式都一致） */
['cr', 'cc', 'enz'].forEach(function (k) {
  var s = M.defaultState(k), v = M.compute(k, s);
  ['wide', 'std6'].forEach(function (fmt) {
    var csv = C.buildFromView(v.rows, s, fmt, v.model.title);
    var cmp = C.compareViewToCsv(v.rows, csv), au = C.auditCsv(csv);
    chk(cmp.fail === 0 && au.error === 0 && cmp.pass >= 3, '模型 ' + k + '（' + fmt + ' 格式）：CSV 与读数零误差且无结构错（pass=' + cmp.pass + '）');
  });
});

console.log('PASS ' + pass + ' / FAIL ' + fails.length);
fails.forEach(function (f) { console.log('FAIL: ' + f); });
process.exit(fails.length ? 1 : 0);
