#!/usr/bin/env node
/* check-shuli-lab.cjs · 数理深潜（ShuliLab / ShuliLabView）离线验收：模型、页面接入与前端布局规则 */
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const lab = path.join(root, 'zones', 'lab');
const L = require(path.join(lab, 'shuli-lab.js'));
let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; console.log('PASS ' + msg); }
  else { fail++; console.error('FAIL ' + msg); }
}
function near(a, b, tol) { return Math.abs(a - b) <= (tol == null ? 1e-9 : tol); }
function nonEmpty(v) { return typeof v === 'string' && v.trim().length > 0; }
function read(p) { return fs.readFileSync(p, 'utf8'); }

ok(L.VERSION === '1.1.0', '版本 1.1.0');
ok(L.FAMILY_ORDER.join(',') === 'linear,quadratic,inverse,power,exponential,logarithmic,trigonometric', '七族函数按教学顺序登记');
ok(L.FAMILY_ORDER.every(id => !!L.FAMILIES[id]), '七族函数对象齐全');

/* 定义、默认参数与滑条边界 */
let defsOk = true, orderOk = true;
L.FAMILY_ORDER.forEach((id, i) => {
  const f = L.FAMILIES[id];
  if (f.id !== id || f.order !== i + 1 || !nonEmpty(f.name) || !nonEmpty(f.stage) || !nonEmpty(f.form)) orderOk = false;
  if (!f.defs || !f.defs.length) defsOk = false;
  (f.defs || []).forEach(d => {
    if (!nonEmpty(d.key) || !nonEmpty(d.label) || !(d.max > d.min) || !(d.step > 0) || d.def < d.min || d.def > d.max) defsOk = false;
  });
  const defs = L.defaultParams(id);
  if (!defs || Object.keys(defs).length !== f.defs.length) defsOk = false;
});
ok(orderOk, '七族函数名称 / 学段 / 形式 / 顺序完整');
ok(defsOk, '每族参数滑条定义与默认值在范围内');

/* 归一化与求值 */
const lin = { k: 2, b: 1 };
ok(near(L.evalFamily('linear', 3, lin), 7), '一次函数 y=2x+1 在 x=3 时为 7');
ok(L.familyInfo('linear', lin).formula === 'y = 2x + 1', '一次函数公式字符串正确');
ok(near(L.evalFamily('quadratic', 2, { a: 1, h: 1, k: -1 }), 0), '二次函数 y=(x-1)²-1 在 x=2 时为 0');
const qInfo = L.familyInfo('quadratic', { a: 1, h: 1, k: -1 });
ok(qInfo.formula === 'y = (x - 1)² - 1', '二次函数顶点式显示正确');
ok(qInfo.standard === 'y = x² - 2x', '二次函数一般式展开正确');
ok(qInfo.properties.some(p => p[1].includes('(1, -1)')) && qInfo.properties.some(p => p[1].includes('x = 1')), '二次函数顶点与对称轴性质正确');
ok(near(L.evalFamily('inverse', 2, { k: 4 }), 2) && Number.isNaN(L.evalFamily('inverse', 0, { k: 4 })), '反比例函数 y=4/x 求值与 x=0 无定义');
ok(near(L.evalFamily('power', -3, { alpha: 2 }), 9) && near(L.evalFamily('power', 4, { alpha: 0.5 }), 2), '幂函数 α=2 与 α=1/2 求值');
ok(Number.isNaN(L.evalFamily('power', -1, { alpha: 0.5 })) && Number.isNaN(L.evalFamily('power', 0, { alpha: -1 })), '幂函数 α=1/2 负域与 α=-1 零点无定义');
ok(near(L.evalFamily('exponential', 3, { a: 2 }), 8) && near(L.evalFamily('logarithmic', 8, { a: 2 }), 3), '指数 2³=8 与对数 log₂8=3 互逆');
ok(Number.isNaN(L.evalFamily('logarithmic', 0, { a: 2 })) && Number.isNaN(L.evalFamily('logarithmic', -1, { a: 2 })), '对数真数 ≤ 0 无定义');
ok(near(L.evalFamily('trigonometric', Math.PI / 4, { A: 2, omega: 2, phi: 0 }), 2, 1e-9), '三角函数 A sin(ωx+φ) 求值正确');
const tInfo = L.familyInfo('trigonometric', { A: 2, omega: 2, phi: 0 });
ok(tInfo.properties.some(p => p[0] === '周期' && p[1].includes('3.14')), '三角函数周期 T=2π/ω 计算正确');

/* 退化提醒与反函数配对 */
ok(nonEmpty(L.familyInfo('linear', { k: 0, b: 2 }).warning), '一次函数 k=0 给出退化提醒');
ok(nonEmpty(L.familyInfo('quadratic', { a: 0, h: 1, k: 2 }).warning), '二次函数 a=0 给出退化提醒');
ok(nonEmpty(L.familyInfo('inverse', { k: 0 }).warning), '反比例函数 k=0 给出退化提醒');
ok(nonEmpty(L.familyInfo('exponential', { a: 1 }).warning), '指数函数 a=1 给出退化提醒');
ok(nonEmpty(L.familyInfo('logarithmic', { a: 1 }).warning), '对数函数 a=1 给出退化提醒');
ok(L.FAMILIES.exponential.pairWith === 'logarithmic' && L.FAMILIES.logarithmic.pairWith === 'exponential', '指数与对数互为反函数配对');
ok(L.FAMILY_ORDER.every(id => L.familyInfo(id).properties.length >= 5), '每族函数性质不少于 5 条');

/* 曲线采样与参数夹取 */
const pts = L.curvePoints('quadratic', { a: 1, h: 0, k: 0 }, 120, -3, 3);
ok(pts.length === 121 && pts.every(p => isFinite(p.x) && isFinite(p.y)), '二次函数曲线采样 121 点且有限');
ok(pts.some(p => near(p.x, 0, 1e-9) && p.y === 0) && pts.some(p => near(p.x, 3, 1e-9) && p.y === 9), '曲线采样覆盖关键点 (0,0) 与 (3,9)');
ok(L.normalizeParams('linear', { k: 99, b: -99 }).k === 4 && L.normalizeParams('linear', { k: 99, b: -99 }).b === -4, '超界参数按滑条范围夹取');
ok(L.normalizeParams('linear', { k: 'bad' }).k === 1, '非法参数回退默认值');

/* 运动模型 */
ok(L.MOTION_PRESETS.length === 3 && L.MOTION_PRESETS.every(p => !!p.params && !!p.label), '三类运动预设齐全');
const acc = { v0: 0, a: 2, tMax: 4 };
ok(near(L.motion(acc, 3).x, 9) && near(L.motion(acc, 3).v, 6) && L.motion(acc, 3).kind === 'accelerated', '匀加速 x(3)=9、v(3)=6');
const uni = { v0: 4, a: 0, tMax: 4 };
ok(near(L.motion(uni, 2).x, 8) && near(L.motion(uni, 2).v, 4) && L.motion(uni, 2).kind === 'uniform', '匀速 x(2)=8、v(2)=4');
const dec = { v0: 6, a: -2, tMax: 4 };
ok(near(L.motion(dec, 3).x, 9) && near(L.motion(dec, 3).v, 0), '先减速 x(3)=9、v(3)=0');
const decSum = L.motionSummary(dec);
ok(near(decSum.turnTime, 3) && near(decSum.turnX, 9), '先减速折返点 t=3 s、x=9 m');
ok(decSum.xtType === '二次函数' && decSum.vtType === '一次函数', '匀变速：x–t 二次、v–t 一次');
ok(L.motionSummary(uni).xtType.includes('一次函数') && L.motionSummary(uni).vtType === '常值函数', '匀速：x–t 一次、v–t 常值');
ok(near(L.areaUnderV(acc, 3), 9) && near(L.areaUnderV(dec, 3), 9), 'v–t 有向面积等于位移');
ok(near(L.slopeOfX(acc, 3), L.motion(acc, 3).v) && near(L.slopeOfX(dec, 3), 0), 'x–t 切线斜率等于瞬时速度');
ok(near(L.areaUnderV(acc, 4), 16) && near(L.slopeOfX(acc, 4), 8), 'tMax 端点位移与速度正确');
ok(L.motionSeries(acc, 80).length === 81 && near(L.motionSeries(acc, 80)[80].x, 16), '运动序列 81 点并抵达终点');
const xr = L.xRange(dec), vr = L.vRange(dec);
ok(near(xr.min, 0) && near(xr.max, 9), '先减速 x 范围 [0, 9]（t≥0 右半支）');
ok(near(vr.min, -2) && near(vr.max, 6), '先减速 v 范围 [-2, 6]');
ok(L.motionFormula(acc).x === 'x(t) = t²' && L.motionFormula(acc).v === 'v(t) = 2t', '匀加速化简公式正确');
ok(L.motionFormula(uni).x === 'x(t) = 4t' && L.motionFormula(uni).uniform === true, '匀速化简公式正确');
ok(L.motionFormula(dec).x === 'x(t) = 6t - t²' && L.motionFormula(dec).v === 'v(t) = 6 - 2t', '先减速公式按项化简正确');
ok(L.normalizeMotion({ v0: 99, a: -99, tMax: 99 }).v0 === 10 && L.normalizeMotion({ v0: 99, a: -99, tMax: 99 }).a === -4 && L.normalizeMotion({ v0: 99, a: -99, tMax: 99 }).tMax === 6, '运动参数夹取到滑条边界');

/* 数理互译卡 */
ok(L.BRIDGE_CARDS.length === 3 && L.BRIDGE_CARDS.every(c => nonEmpty(c.kicker) && nonEmpty(c.title) && nonEmpty(c.math) && nonEmpty(c.physics) && nonEmpty(c.insight)), '三张数理互译卡字段完整');
ok(L.BRIDGE_CARDS.some(c => c.math.includes('A = ½a') && c.physics.includes('右半支')), '二次函数与匀加速的系数对应卡存在');

/* 页面接线与布局规则（静态） */
const mathHtml = read(path.join(lab, '数学演示.html'));
const phyHtml = read(path.join(lab, '物理演示.html'));
const view = read(path.join(lab, 'shuli-lab-view.js'));
const css = read(path.join(lab, 'shuli-lab.css'));
const portal = read(path.join(lab, '演示总台.html'));
const labkit = read(path.join(root, 'src', 'modules', 'labkit.js'));
ok(mathHtml.includes('shuli-lab.css') && mathHtml.includes('shuli-lab.js') && mathHtml.includes('shuli-lab-draw.js') && mathHtml.includes('shuli-lab-view.js'), '数学页引入数理深潜样式与脚本（含绘制层）');
ok(phyHtml.includes('shuli-lab.css') && phyHtml.includes('shuli-lab.js') && phyHtml.includes('shuli-lab-draw.js') && phyHtml.includes('shuli-lab-view.js'), '物理页引入数理深潜样式与脚本（含绘制层）');
ok(mathHtml.indexOf('lab-data-bridge.js') < mathHtml.indexOf('shuli-lab-view.js'), '数学页先加载数据互通桥再加载数理深潜视图');
ok(mathHtml.indexOf('math-function-family.js') < mathHtml.indexOf('shuli-lab-view.js'), '数学页函数家族脚本先于数理深潜视图');
ok(view.includes("getElementById('view-math')") && view.includes("getElementById('view-phy')"), '视图自动识别数学页与物理页');
ok(view.includes('mathTabShuli') && view.includes('phyTabShuli') && view.includes("location.hash || '').replace(/^#/, '') === 'shuli'"), '双页标签注入与 #shuli 深链');
ok(view.includes('LabDataBridge.record3D') && view.includes('LabNotebook.add') && view.includes('updateBridgeStatus'), '接入记录本与全真实验室数据互通桥');
ok(view.includes('data-sl-focus') && view.includes('data-sl-family') && view.includes('data-sl-preset'), '布局聚焦、函数族与运动预设交互标记齐全');
ok(view.includes('pointermove') && view.includes('prefers-reduced-motion'), '画布悬停读数与减少动效适配');
ok(css.includes('.sl-grid{') && css.includes('grid-template-columns:minmax(0,1.06fr)') && css.includes('@media (max-width:980px)') && css.includes('@media (max-width:680px)'), '双栏网格与两档响应式断点');
ok(css.includes('.sl-root[data-sl-focus="math"]') && css.includes('.sl-root[data-sl-focus="phys"]'), '双栏 / 单台聚焦布局切换样式');
ok(css.includes('@keyframes slRise') && css.includes('@keyframes slPulse') && css.includes('prefers-reduced-motion:reduce'), '入场动效、脉冲指示与减少动效降级');
ok(css.includes('var(--r-card') && css.includes('var(--r-soft') && css.includes('var(--r-control'), '圆角统一使用基底令牌（同心圆角规则）');
ok(portal.includes('数学演示.html#shuli') && portal.includes('物理演示.html#shuli') && portal.includes('数理深潜'), '演示总台挂载数理深潜入口');
ok(labkit.includes('SHULI_MATH') && labkit.includes('SHULI_PHY') && labkit.includes('labkitShuliBtn') && labkit.includes("SX: '数'"), '工作台实验目录与交互台挂载数理深潜入口');

console.log('\ncheck-shuli-lab：' + (fail ? 'FAIL' : 'PASS') + '（pass ' + pass + ' / fail ' + fail + '）');
process.exit(fail ? 1 : 0);
