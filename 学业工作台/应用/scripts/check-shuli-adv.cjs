#!/usr/bin/env node
/* check-shuli-adv.cjs · 数理进阶（ShuliLab v1.1 + ShuliLabAdvDraw + ShuliLabAdvView）离线验收 */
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
function lineCount(p) { return read(p).split(/\r?\n/).length; }

/* ---------- 模型版本与变换工坊 ---------- */
ok(L.VERSION === '1.1.0', 'ShuliLab 版本升至 1.1.0');
ok(L.FAMILY_ORDER.length === 7, '原 7 族函数保留');
const td = L.normalizeTransform(L.TRANSFORM_DEFAULTS);
ok(td.A === 1 && td.B === 1 && td.h === 0 && td.k === 0, '变换默认恒等 A=1、B=1、h=0、k=0');
const tc = L.normalizeTransform({ A: 99, B: 0.1, h: -99, k: 99 });
ok(tc.A === 2 && tc.h === -3 && tc.k === 3, '变换参数按滑条夹取');
ok(tc.B === 0.5 && L.normalizeTransform({ B: -0.1 }).B === -0.5 && L.normalizeTransform({ B: -99 }).B === -2, 'B 接近 0 时取 ±0.5 且保留翻折符号');
ok(L.TRANSFORM_DEFS.length === 4 && L.TRANSFORM_DEFS.every(d => d.max > d.min && d.step > 0 && d.def >= d.min && d.def <= d.max), '变换四个参数滑条定义完整');
ok(L.FAMILY_ORDER.every(id => !!L.transformBase(id) && nonEmpty(L.transformBase(id).formula)), '7 族母函数基准齐全');
const baseSamples = { linear: 1.5, quadratic: 1.2, inverse: 2, power: 1.5, exponential: 2, logarithmic: 4, trigonometric: Math.PI / 3 };
ok(L.FAMILY_ORDER.every(id => near(L.transformEval(id, L.TRANSFORM_DEFAULTS, baseSamples[id]), L.transformBase(id).eval(baseSamples[id]), 1e-9)), '恒等变换逐族与原函数求值一致');
const qt = { A: 2, B: 2, h: 1, k: -1 };
ok(near(L.transformEval('quadratic', qt, 2), 7) && near(L.transformEval('quadratic', qt, 3), 31), 'A·f(B(x−h))+k 二次函数复合求值正确');
ok(L.transformFormula('quadratic', qt) === 'y = 2f(2(x - 1)) - 1', '复合变换公式字符串正确');
ok(L.transformFormula('quadratic', L.TRANSFORM_DEFAULTS) === 'y = f(x)', '恒等变换公式为 y = f(x)');
ok(near(L.transformEval('quadratic', { A: -1, B: 1, h: 0, k: 0 }, 2), -4), 'A=-1 关于 x 轴翻折');
ok(near(L.transformEval('quadratic', { A: 1, B: -1, h: 0, k: 0 }, 2), 4), 'B=-1 关于 y 轴翻折');
ok(near(L.transformEval('quadratic', { A: 1, B: 1, h: 2, k: 0 }, 3), 1) && near(L.transformEval('quadratic', { A: 1, B: 1, h: 0, k: 3 }, 2), 7), '水平平移 h 与竖直平移 k 正确（左加右减/上加下减）');
ok(near(L.transformEval('quadratic', { A: 1, B: 2, h: 0, k: 0 }, 3), 36) && near(L.transformEval('quadratic', { A: 1, B: 0.5, h: 0, k: 0 }, 4), 4), '横向伸缩 B=2 压缩、B=0.5 拉伸');
ok(L.transformFormula('quadratic', { A: -1, B: -1, h: 2, k: -1 }) === 'y = -f(-(x - 2)) - 1', '翻折 + 平移组合公式正确');
ok(L.transformFormula('linear', { A: 1, B: 1, h: -2, k: 0 }) === 'y = f(x + 2)', '负平移显示为 x + 2');
const qZero = L.transformInfo('quadratic', { A: 0, B: 1, h: 0, k: 2 });
ok(qZero.warning.includes('A = 0') && qZero.formula.includes('退化为常函数'), 'A=0 给出退化提醒与常函数公式');
const qInfo = L.transformInfo('quadratic', qt);
ok(qInfo.identity === false && qInfo.properties.length >= 6 && qInfo.properties.some(p => p[0] === '对应点' && p[1].includes('x / B + h')) && qInfo.properties.some(p => p[1].includes('左加右减')), '变换性质含对应点、平移口诀与至少 6 条');
ok(L.transformInfo('linear', L.TRANSFORM_DEFAULTS).identity === true, '恒等变换标记 identity=true');
ok(L.FAMILY_ORDER.every(id => L.transformBase(id).eval(-1) !== undefined), '7 族母函数均可调用');
const tpts = L.transformCurve('quadratic', qt, 100, -3, 3);
ok(tpts.length === 101 && tpts.every(p => isFinite(p.x) && isFinite(p.base) && isFinite(p.y)), '变换曲线采样 101 点全部有限');
ok(near(tpts[100].y, L.transformEval('quadratic', qt, 3)), '变换曲线末点与模型求值一致');
ok(L.transformCurve('trigonometric', { A: 2, B: 2, h: 0.5, k: 1 }, 60, -6, 6).every(p => isFinite(p.y)), '三角函数变换曲线（缩小采样域后）全部有限');

/* ---------- 追及相遇模型 ---------- */
const pd = L.normalizePursuit(L.PURSUIT_DEFAULTS);
ok(pd.vA0 === 0 && pd.aA === 2 && pd.xB0 === 4 && pd.vB0 === 4 && pd.aB === 0 && pd.tMax === 6, '追及默认参数为“A 匀加速追 B 匀速”预设');
const pc = L.normalizePursuit({ vA0: 99, aA: -99, xB0: 99, vB0: 99, aB: 99, tMax: 99 });
ok(pc.vA0 === 10 && pc.aA === -2 && pc.xB0 === 12 && pc.vB0 === 10 && pc.aB === 4 && pc.tMax === 6, '追及参数按滑条夹取');
ok(L.normalizePursuit({ vA0: 'bad' }).vA0 === 0 && L.PURSUIT_DEFS.length === 6, '追及 6 个参数定义齐全且非法值回退默认');
ok(L.PURSUIT_PRESETS.length === 3 && L.PURSUIT_PRESETS.map(p => p.id).join(',') === 'catchup,two-meet,no-meet', '三类追及预设齐全且顺序正确');
ok(L.PURSUIT_PRESETS.every(p => nonEmpty(p.label) && !!p.params), '追及预设字段完整');
const s0 = L.pursuitState(pd, 2);
ok(near(s0.a.x, 4) && near(s0.a.v, 4) && near(s0.b.x, 12) && near(s0.b.v, 4) && near(s0.gap, 8) && near(s0.relV, 0), 't=2 s 时 xA=4、xB=12、Δx=8、相对速度 0');
ok(near(L.pursuitState(pd, 99).t, 6), '追及时间夹取到 tMax');
const sum0 = L.pursuitSummary(pd);
ok(sum0.code === 'meet-once' && sum0.meetCount === 1 && near(sum0.meetTimes[0], 2 + 2 * Math.SQRT2, 1e-9), '默认追及 t=2+2√2≈4.828 s 相遇一次');
ok(sum0.gapFormula === 'Δx(t) = 4 + 4t - t²' && sum0.xAFormula === 'xA(t) = t²' && sum0.xBFormula === 'xB(t) = 4 + 4t', '间距与位移公式化简正确');
ok(sum0.vAFormula === 'vA(t) = 2t' && sum0.vBFormula === 'vB(t) = 4', '速度公式化简正确');
ok(near(sum0.minGap, 0, 1e-9) && near(sum0.minGapTime, sum0.meetTimes[0], 1e-9), '最小间距 0 出现在相遇时刻');
ok(near(sum0.finalGap, -8) && sum0.properties.length >= 6, '末态间距 -8 m（A 反超）且性质不少于 6 条');
ok(near(L.pursuitState(pd, sum0.meetTimes[0]).gap, 0, 1e-7), '相遇时刻 Δx = 0');
const two = L.pursuitSummary(L.PURSUIT_PRESETS[1].params);
ok(two.code === 'meet-twice' && two.meetCount === 2, '两次相遇预设分类正确');
ok(near(two.meetTimes[0], 3 - Math.sqrt(6), 1e-9) && near(two.meetTimes[1], 3 + Math.sqrt(6), 1e-9), '两次相遇时刻 t=3±√6 正确');
ok(two.gapFormula === 'Δx(t) = 3 - 6t + t²' && near(two.minGap, 0, 1e-9) && near(two.maxGap, 6, 1e-9) && near(two.maxGapSigned, -6, 1e-9) && near(two.maxGapTime, 3, 1e-9), '两次相遇：最小 |Δx|=0，最大 |Δx|=6 m（t=3 s，Δx=-6 m）');
ok(near(two.finalGap, 3) && two.label.includes('相遇两次'), '两次相遇末态 Δx=3 m 且结论文案正确');
const no = L.pursuitSummary(L.PURSUIT_PRESETS[2].params);
ok(no.code === 'no-meet' && no.meetCount === 0 && no.label.includes('未相遇'), '追不上预设分类正确');
ok(no.gapFormula === 'Δx(t) = 10 + 6t - 2t²' && near(no.finalGap, 2) && near(no.minGap, 2) && near(no.minGapTime, 4), '追不上预设末态 Δx=2 m、最小 |Δx|=2 m（t=4 s）');
const tan = L.pursuitSummary({ vA0: 4, aA: 0, xB0: 8, vB0: 0, aB: 1, tMax: 6 });
ok(tan.code === 'meet-tangent' && tan.tangent === true && tan.meetCount === 1 && near(tan.meetTimes[0], 4), '判别式 Δ=0 判为恰好追上（一次相遇）');
const cg = L.pursuitSummary({ vA0: 2, aA: 1, xB0: 5, vB0: 2, aB: 1, tMax: 4 });
ok(cg.code === 'constant-gap' && cg.meetCount === 0 && cg.gapFormula === 'Δx(t) = 5', '同速同加速判为间距恒定');
const linSm = L.pursuitSummary({ vA0: 6, aA: 0, xB0: 2, vB0: 2, aB: 0, tMax: 4 });
ok(linSm.code === 'meet-once' && near(linSm.meetTimes[0], 0.5) && linSm.gapFormula === 'Δx(t) = 2 - 4t', '一次函数间距 Δx=2-4t 零点 t=0.5 s');
const series = L.pursuitSeries(pd, 50);
ok(series.length === 51 && near(series[0].gap, 4) && near(series[50].t, 6), '追及序列 51 点覆盖 0～tMax');
ok(L.pursuitSeries(pd, 80).every(s => isFinite(s.a.x) && isFinite(s.b.x) && isFinite(s.gap)), '追及序列各点读数有限');

/* ---------- 文件与页面接线（静态） ---------- */
const advDrawPath = path.join(lab, 'shuli-lab-adv-draw.js');
const advViewPath = path.join(lab, 'shuli-lab-adv.js');
const modelPath = path.join(lab, 'shuli-lab.js');
ok(fs.existsSync(advDrawPath) && fs.existsSync(advViewPath), '数理进阶绘制层与视图文件存在');
ok(lineCount(modelPath) <= 800 && lineCount(advDrawPath) <= 800 && lineCount(advViewPath) <= 800, '三个脚本均不超过 800 行契约上限');
const mathHtml = read(path.join(lab, '数学演示.html'));
const phyHtml = read(path.join(lab, '物理演示.html'));
const view = read(advViewPath);
const draw = read(advDrawPath);
const css = read(path.join(lab, 'shuli-lab.css'));
const portal = read(path.join(lab, '演示总台.html'));
const labkit = read(path.join(root, 'src', 'modules', 'labkit.js'));
ok(mathHtml.includes('shuli-lab-adv-draw.js') && mathHtml.includes('shuli-lab-adv.js') && mathHtml.indexOf('shuli-lab-view.js') < mathHtml.indexOf('shuli-lab-adv.js'), '数学页在数理深潜后加载数理进阶绘制层与视图');
ok(phyHtml.includes('shuli-lab-adv-draw.js') && phyHtml.includes('shuli-lab-adv.js') && phyHtml.indexOf('shuli-lab-view.js') < phyHtml.indexOf('shuli-lab-adv.js'), '物理页在数理深潜后加载数理进阶绘制层与视图');
ok(view.includes("getElementById('view-math')") && view.includes("getElementById('view-phy')"), '进阶视图自动识别数学页与物理页');
ok(view.includes('mathTabAdv') && view.includes('phyTabAdv') && view.includes("=== 'shuli-adv'"), '双页注入“数理进阶”标签支持 #shuli-adv 深链');
ok(view.includes('ShuliLabView.deactivate') && view.includes('MathFunctionFamily.view.deactivate'), '激活进阶视图时让位原数理深潜与函数家族');
ok(view.includes('data-sla-family') && view.includes('data-sla-tr-param') && view.includes('data-sla-mv-param') && view.includes('data-sla-preset'), '变换母函数/变换参数/追及参数/追及预设交互标记齐全');
ok(view.includes('LabDataBridge.record3D') && view.includes('LabNotebook.add') && view.includes("source: 'shuli-adv'") && view.includes('updateBridgeStatus'), '接入记录本与全真实验室数据互通桥（source=shuli-adv）');
ok(view.includes('prefers-reduced-motion') && view.includes("pointermove") && view.includes('pointerdown'), '支持减少动效、悬停读点与画布拖动时间');
ok(draw.includes('ShuliLabAdvDraw') && draw.includes('drawFn') && draw.includes('drawPursuit'), '绘制层导出函数变换与追及两套画布');
ok(draw.includes('--stage-') && draw.includes('Δx–t'), '画布使用舞台令牌并绘制 Δx–t 图像');
ok(css.includes('.sl-controls-2') && css.includes('@media (max-width:680px)') && css.includes('prefers-reduced-motion:reduce'), '样式新增双列滑条、窄屏断点与减少动效');
ok(portal.includes('数学演示.html#shuli-adv') && portal.includes('物理演示.html#shuli-adv') && portal.includes('数理进阶'), '演示总台挂载数理进阶数学/物理入口');
ok(labkit.includes('ADV_MATH') && labkit.includes('ADV_PHY') && labkit.includes('labkitShuliAdvBtn') && labkit.includes('shuli-adv-math'), '工作台实验目录与交互台挂载数理进阶入口与搜索项');
const contract = JSON.parse(read(path.join(root, 'contracts', 'lab-modules.json')));
ok(contract.suites['lab-shuli-adv'] === 'scripts/check-shuli-adv.cjs', '契约登记 lab-shuli-adv 套件');
const advSupport = contract.support.filter(s => s.id === 'shuli-lab-adv' || s.id === 'shuli-lab-adv-draw');
ok(advSupport.length === 2 && advSupport.some(s => s.api === 'ShuliLabAdvView') && advSupport.some(s => s.api === 'ShuliLabAdvDraw'), '契约登记进阶视图与绘制层两条 support');
ok(advSupport.every(s => s.pages && s.pages.includes('数学演示.html') && s.pages.includes('物理演示.html')), '进阶 support 均绑定数学页与物理页');

console.log('\ncheck-shuli-adv：' + (fail ? 'FAIL' : 'PASS') + '（pass ' + pass + ' / fail ' + fail + '）');
process.exit(fail ? 1 : 0);
