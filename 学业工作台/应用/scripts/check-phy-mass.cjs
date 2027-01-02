const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-mass.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);

test('v1.0 版本、默认参数、范围、离子与 API', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { ion: 'h', U: 2000, B: 0.50 });
  assert.deepStrictEqual(M.RANGE, { UMin: 500, UMax: 2500, UStep: 100, BMin: 0.2, BMax: 1.0, BStep: 0.05 });
  assert.deepStrictEqual(M.ORDER, ['h', 'd', 't', 'alpha']);
  assert.deepStrictEqual(Object.keys(M.IONS), ['h', 'd', 't', 'alpha']);
  assert.strictEqual(M.IONS.h.m, 1); assert.strictEqual(M.IONS.h.q, 1);
  assert.strictEqual(M.IONS.d.m, 2); assert.strictEqual(M.IONS.d.q, 1);
  assert.strictEqual(M.IONS.t.m, 3); assert.strictEqual(M.IONS.t.q, 1);
  assert.strictEqual(M.IONS.alpha.m, 4); assert.strictEqual(M.IONS.alpha.q, 2);
  assert(typeof M.calc === 'function' && typeof M.compare === 'function' && typeof M.spanOf === 'function');
  assert(typeof M.pointOnArc === 'function' && typeof M.layoutFor === 'function' && typeof M.csvOf === 'function' && typeof M.recordOf === 'function');
  return '1.0.0 · 默认 ¹H⁺ / U=2000 V / B=0.50 T · 4 种离子';
});

test('默认工况：v≈6.19×10⁵ m/s、r≈1.29 cm、x=2r≈2.58 cm、T≈131.2 ns、t=T/2≈65.6 ns', () => {
  const r = M.calc('h', 2000, 0.5);
  assert(r);
  near(r.v, Math.sqrt(2 * 1.6e-19 * 2000 / (1.67e-27)), 1e-6);
  near(r.v, 619058.586, 1e-2);
  near(r.rCm, 1.2922848, 1e-6);
  near(r.xCm, 2.5845696, 1e-6);
  near(r.Tns, 131.161493, 1e-5);
  near(r.tHalfNs, 65.5807466, 1e-5);
  near(r.mqU, 1, 1e-12);
  near(r.EkKeV, 2, 1e-12);
  assert.strictEqual(r.label, '质子 ¹H⁺');
  assert.strictEqual(r.overlapD, false);
  near(r.fMHz, 7.6242, 1e-4);
  return 'v=6.19×10⁵ m/s · r=1.29 cm · x=2.58 cm · T=131.2 ns · t=65.6 ns';
});

test('同位素与 α：¹H⁺:²H⁺:³H⁺ 半径比 1:√2:√3；α 与 ²H⁺ 轨迹及探测位置重合', () => {
  const h = M.calc('h', 2000, 0.5), d = M.calc('d', 2000, 0.5), t = M.calc('t', 2000, 0.5), a = M.calc('alpha', 2000, 0.5);
  near(d.r / h.r, Math.SQRT2, 1e-12);
  near(t.r / h.r, Math.sqrt(3), 1e-12);
  near(h.rCm, 1.2923, 1e-4); near(d.rCm, 1.8276, 1e-4); near(t.rCm, 2.2383, 1e-4);
  near(d.xCm, d.rCm * 2, 1e-12); near(t.xCm, t.rCm * 2, 1e-12);
  near(a.rCm, d.rCm, 1e-12); near(a.xCm, d.xCm, 1e-12); near(a.Tns, d.Tns, 1e-12); near(a.tHalfNs, d.tHalfNs, 1e-12);
  near(a.mqU, 2, 1e-12); near(a.xRatio, Math.SQRT2, 1e-12);
  assert.strictEqual(a.overlapD, true);
  assert.strictEqual(M.calc('d', 2000, 0.5).overlapD, false);
  near(a.q, 2 * 1.6e-19, 1e-30);
  near(a.EkKeV, 4, 1e-12);
  return 'r(H:D:T)=1:1.414:1.732；α 与 D 的 r/x/T/t 完全一致，m/q=2 u/e';
});

test('控制变量：U×4→v×2、r×2、T 不变；B×2→r÷2、T÷2、v 不变', () => {
  const r0 = M.calc('h', 2000, 0.5);
  const u4 = M.calc('h', 8000, 0.5);
  near(u4.v, r0.v * 2, 1e-9);
  near(u4.r, r0.r * 2, 1e-12);
  near(u4.x, r0.x * 2, 1e-12);
  near(u4.T, r0.T, 1e-15);
  near(u4.tHalf, r0.tHalf, 1e-15);
  const b2 = M.calc('h', 2000, 1.0);
  near(b2.v, r0.v, 1e-9);
  near(b2.r, r0.r / 2, 1e-12);
  near(b2.x, r0.x / 2, 1e-12);
  near(b2.T, r0.T / 2, 1e-15);
  near(b2.tHalf, r0.tHalf / 2, 1e-15);
  const t2 = M.calc('t', 2000, 0.5);
  near(t2.T, r0.T * 3, 1e-15);
  near(t2.f, r0.f / 3, 1e-15);
  return 'U↑4 倍 → v↑2、r↑2、T 不变；B↑2 倍 → r↓2、T↓2、v 不变';
});

test('非法参数拦截与离子名归一化', () => {
  assert.strictEqual(M.calc('h', 0, 0.5), null);
  assert.strictEqual(M.calc('h', -1, 0.5), null);
  assert.strictEqual(M.calc('h', 2000, 0), null);
  assert.strictEqual(M.calc('h', 2000, -0.5), null);
  assert.strictEqual(M.calc('h', NaN, 0.5), null);
  assert.strictEqual(M.calc('h', 2000, Infinity), null);
  assert.strictEqual(M.calc('x', 2000, 0.5), null);
  assert.strictEqual(M.calc('', 2000, 0.5), null);
  assert(M.calc('H', 2000, 0.5)); assert(M.calc('D', 2000, 0.5)); assert(M.calc('Alpha', 2000, 0.5));
  assert.strictEqual(M.compare(2000, 0.5).length, 4);
  assert.strictEqual(M.compare(-1, 0.5).length, 0);
  return '8 个非法参数拦截 + 大小写归一 + compare 4 离子';
});

test('半圆轨迹参数方程：p=0 在狭缝、p=0.5 在 (r,r)、p=1 落在探测板 x=2r', () => {
  const r = M.calc('h', 2000, 0.5);
  const p0 = M.pointOnArc(r, 0), pm = M.pointOnArc(r, 0.5), p1 = M.pointOnArc(r, 1);
  near(p0.x, 0, 1e-15); near(p0.y, 0, 1e-15);
  near(pm.x, r.r, 1e-12); near(pm.y, r.r, 1e-12);
  near(p1.x, 0, 1e-12); near(p1.y, 2 * r.r, 1e-12);
  near(p1.y, r.x, 1e-12);
  assert.strictEqual(M.pointOnArc(null, 0.5), null);
  near(M.pointOnArc(r, -3).y, 0, 1e-15);
  near(M.pointOnArc(r, 9).x, 0, 1e-12);
  near(M.pointOnArc(r, 9).y, r.x, 1e-12);
  return 'p=0→(0,0) · p=0.5→(r,r) · p=1→(0,2r)';
});

test('文案联动：初始/运行解释、公式、图注、结论随离子与参数变化', () => {
  const r = M.calc('h', 2000, 0.5);
  assert(M.stateText(r, false).includes('尚未启动') && M.stateText(r, false).includes('开始偏转演示') && M.stateText(r, false).includes('拖动粒子'));
  const run = M.stateText(r, true);
  assert(run.includes('质子 ¹H⁺') && run.includes('U=2000 V') && run.includes('B=0.50 T') && run.includes('6.19×10⁵ m/s') && run.includes('r=mv/(qB)=1.29 cm') && run.includes('x=2r=2.58 cm') && run.includes('t=T/2=65.6 ns'));
  assert.strictEqual(M.formulaText(r), 'v = √(2qU/m) = 6.19×10⁵ m/s；r = mv/(qB) = √(2mU/q)/B = 1.29 cm；x = 2r = 2.58 cm；T = 2πm/(qB) = 131.2 ns；m/q = B²x²/(8U) = 1.00 u/e');
  assert(M.formulaText(M.calc('alpha', 2000, 0.5)).includes('m/q = B²x²/(8U) = 2.00 u/e'));
  assert(M.captionText(r).includes('质子 ¹H⁺') && M.captionText(r).includes('U=2000 V') && M.captionText(r).includes('B=0.50 T') && M.captionText(r).includes('x=2r=2.58 cm'));
  const con = M.conclusionText(r);
  assert(con.includes('qU=½mv²') && con.includes('qvB=mv²/r') && con.includes('1:√2:√3') && con.includes('α 粒子与氘核 m/q 相同'));
  const runA = M.stateText(M.calc('alpha', 2000, 0.5), true);
  assert(runA.includes('α 与氘核 m/q 相同，轨迹重合'));
  return '初始/运行解释、公式、图注、结论全部联动，α 轨迹重合提示出现';
});

test('记录体：写入记录本 + 全真数据桥（phy-mass / phy / elec）', () => {
  const r = M.calc('h', 2000, 0.5);
  const rec = M.recordOf(r);
  assert.strictEqual(rec.lab, '物理');
  assert.strictEqual(rec.experiment, '质谱仪 · 带电粒子在匀强磁场中的运动（质子 ¹H⁺ · U=2000 V · B=0.50 T）');
  assert.strictEqual(rec.summary, '离子=质子 ¹H⁺；U=2000 V；B=0.50 T；v=6.19×10⁵ m/s；r=1.29 cm；x=2r=2.58 cm；T=131.2 ns；t半圆=65.6 ns；m/q=1.00 u/e');
  assert.strictEqual(rec.bridge.source, 'phy-mass');
  assert.strictEqual(rec.bridge.subject, 'phy');
  assert.strictEqual(rec.bridge.stationId, 'elec');
  assert.strictEqual(rec.bridge.experiment, rec.experiment);
  assert.strictEqual(rec.bridge.summary, rec.summary);
  assert(M.recordOf(M.calc('alpha', 2000, 0.5)).summary.includes('α 粒子'));
  return 'source=phy-mass, subject=phy, station=elec';
});

test('测量表与 CSV：10 列、H/D/T/α 结论与数值格式', () => {
  const t1 = M.trialOf(M.calc('h', 2000, 0.5), 1);
  const t2 = M.trialOf(M.calc('d', 2000, 0.5), 2);
  const t3 = M.trialOf(M.calc('t', 2000, 0.5), 3);
  const t4 = M.trialOf(M.calc('alpha', 2000, 0.5), 4);
  assert.strictEqual(t1.verdict, 'r/r(¹H⁺)=1.000');
  assert.strictEqual(t2.verdict, 'r/r(¹H⁺)=1.414');
  assert.strictEqual(t3.verdict, 'r/r(¹H⁺)=1.732');
  assert.strictEqual(t4.verdict, 'm/q 同氘核·轨迹重合');
  assert.strictEqual(t1.mqU, 1); assert.strictEqual(t2.mqU, 2); assert.strictEqual(t4.mqU, 2);
  const lines = M.csvOf([t1, t2, t3, t4]);
  assert.strictEqual(lines.length, 5);
  assert.strictEqual(lines[0], '次数,离子,m/q(u/e),U/V,B/T,v/(m/s),r/cm,x/cm,t半圆/ns,结论');
  assert.strictEqual(lines[1], '1,质子 ¹H⁺,1.00,2000,0.50,6.19×10⁵,1.29,2.58,65.6,r/r(¹H⁺)=1.000');
  assert.strictEqual(lines[2], '2,氘核 ²H⁺,2.00,2000,0.50,4.38×10⁵,1.83,3.66,131.2,r/r(¹H⁺)=1.414');
  assert.strictEqual(lines[3], '3,氚核 ³H⁺,3.00,2000,0.50,3.57×10⁵,2.24,4.48,196.7,r/r(¹H⁺)=1.732');
  assert.strictEqual(lines[4], '4,α 粒子 ⁴He²⁺,2.00,2000,0.50,4.38×10⁵,1.83,3.66,131.2,m/q 同氘核·轨迹重合');
  return '10 列表头 + 4 行 CSV + 4 类结论通过';
});

test('画布布局：桌面/窄屏阴影外不越界，探测板 x=2r 落在磁场腔内', () => {
  const d = M.layoutFor(700, 390, M.spanOf(0.5, 2000));
  assert.strictEqual(d.narrow, false);
  assert(d.stage.x0 === 10 && d.stage.y0 === 10 && d.stage.y1 === 380 && d.stage.x1 < d.info.x0 && d.info.x1 === 690);
  assert(d.chamber.x0 > d.stage.x0 && d.chamber.y0 > d.stage.y0 && d.chamber.x1 < d.stage.x1 && d.chamber.y1 < d.stage.y1);
  assert(d.bar.y > d.chamber.y1 && d.bar.x0 >= d.stage.x0 && d.bar.x1 <= d.stage.x1);
  assert(d.x0 > d.stage.x0 + 40 && d.yEntry > d.stage.y0 + 40);
  assert(d.pxPerM > 0 && d.spanM > 0.025);
  const n = M.layoutFor(360, 480, M.spanOf(0.5, 2000));
  assert.strictEqual(n.narrow, true);
  assert(n.stage.y1 < n.info.y0 && n.info.y1 === 470 && n.stage.x1 === 350);
  assert(n.chamber.x0 > n.stage.x0 && n.chamber.x1 < n.stage.x1 && n.bar.y > n.chamber.y1);
  assert(n.x0 > n.stage.x0 && n.yEntry > n.stage.y0);
  const tiny = M.layoutFor(320, 480, 0.05);
  assert(tiny.narrow && tiny.chamber.x1 > tiny.chamber.x0 + 100 && tiny.x0 < tiny.chamber.x1);
  const span = M.spanOf(0.5, 2000);
  const maxX = M.calc('t', 2000, 0.5).x;
  assert(span > maxX && span <= maxX * 1.1);
  return 'desktop 700×390 · narrow 360×480 · 320×480 几何自洽 · span=' + (span * 100).toFixed(2) + ' cm';
});

test('物理页接线：页签/容器/控件/速查表/脚本顺序/切换钩子/课本书签', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="mass"') && html.includes('id="phy-mass"'));
  assert(html.indexOf('data-phy="mass"') > html.indexOf('data-phy="ampere"') && html.indexOf('data-phy="mass"') < html.indexOf('data-phy="cyclo"'));
  assert(html.includes('id="msCanvas"') && html.includes('id="msRun"') && html.includes('id="msScan"') && html.includes('id="msReset"') && html.includes('id="msSave"'));
  assert(html.includes('id="msU" min="500" max="2500" step="100" value="2000"'));
  assert(html.includes('id="msB" min="0.2" max="1" step="0.05" value="0.5"'));
  assert(html.includes('data-ms-ion="h"') && html.includes('data-ms-ion="d"') && html.includes('data-ms-ion="t"') && html.includes('data-ms-ion="alpha"'));
  ['msMIon','msMV','msMR','msMX','msMT','msMP','msMEk','msMMQ','msMField','msMRatio'].forEach((id) => assert(html.includes('id="' + id + '"'), id));
  assert(html.includes('id="msRecord"') && html.includes('id="msCsv"') && html.includes('id="msRows"') && html.includes('id="msCount"') && html.includes('colspan="10"'));
  ['accel','force','period','detect','iso'].forEach((k) => assert(html.includes('data-ms-row="' + k + '"'), k));
  assert(html.includes('id="msFormula"') && html.includes('id="msConclusion"') && html.includes('id="msCaption"') && html.includes('id="msSaveMsg"') && html.includes('id="msWarn"'));
  assert(html.includes('href="全真实验室.html#station-elec"'));
  assert(html.includes('href="phy-mass.css"'));
  assert(html.indexOf('src="phy-ampere.js"') < html.indexOf('src="phy-mass.js"') && html.indexOf('src="phy-mass.js"') < html.indexOf('src="phy-cyclo.js"'));
  assert(html.indexOf('src="lab-procedures.js"') < html.indexOf('src="lab-procedures-phy.js"') && html.indexOf('src="lab-procedures-phy.js"') < html.indexOf('src="lab-coach-data.js"'));
  assert(basics.includes("$('#phy-mass').style.display=which==='mass'"));
  assert(basics.includes("which==='mass' && window.PhyMass") && basics.includes('window.PhyMass.onShow()'));
  assert(basics.includes("which!=='mass' && window.PhyMass && window.PhyMass.onHide"));
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  assert(v2.includes("mass:['x2','电磁学','第一章 安培力与洛伦兹力 · 质谱仪与带电粒子偏转']"));
  assert(v2.includes('安培力与洛伦兹力、电磁感应、交变电流与电磁波'));
  const css = fs.readFileSync(path.join(LAB, 'phy-mass.css'), 'utf8');
  assert(css.includes('#phy-mass .ms-canvas-wrap canvas') && css.includes('height:390px') && css.includes('height:480px') && css.includes('touch-action:none') && !css.includes('!important'));
  return 'tab + canvas + 2 滑杆 + 4 离子按钮 + 10 指标 + 5 行速查 + 深链 + 脚本顺序 + 课本书签 + CSS 作用域';
});

test('流程拆分与课代表：物理 21 流程、质谱仪 5 步、四页加载顺序、LABS 登记', () => {
  const mainFile = fs.readFileSync(path.join(LAB, 'lab-procedures.js'), 'utf8');
  const phyFile = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8');
  const ctx = { window: {} };
  vm.runInNewContext(mainFile, ctx);
  vm.runInNewContext(phyFile, ctx);
  const P = ctx.window.LabProcedures;
  const mainKeys = Object.keys(P).filter((k) => k.indexOf('chem:') === 0 || k.indexOf('bio:') === 0);
  const phyKeys = Object.keys(P).filter((k) => k.indexOf('phy:') === 0);
  assert.strictEqual(mainKeys.length, 15);
  assert.strictEqual(phyKeys.length, 22);
  assert(P['phy:mass'] && P['phy:mass'].steps.length === 5 && P['phy:mass'].source.includes('质谱仪'));
  assert(P['phy:mass'].steps.every((s) => s.t && s.do && s.why && s.trap));
  assert(P['phy:mass'].steps[2].why.includes('qvB=mv²/r') && P['phy:mass'].steps[3].why.includes('α 粒子'));
  assert(P['chem:bench'] && P['bio:microscope'] && !mainFile.includes('"phy:mass"'));
  assert(!phyFile.includes('"chem:bench"') && !phyFile.includes('"bio:microscope"'));
  ['物理演示.html', '化学演示.html', '生物演示.html', '分步演示.html'].forEach((f) => {
    const h = fs.readFileSync(path.join(LAB, f), 'utf8');
    assert(h.includes('src="lab-procedures.js"') && h.includes('src="lab-procedures-phy.js"'), f);
    assert(h.indexOf('src="lab-procedures.js"') < h.indexOf('src="lab-procedures-phy.js"'), f);
  });
  const coach = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');
  assert(coach.includes("'phy:mass':{name:'质谱仪 · 带电粒子在匀强磁场中的运动',host:'#phy-mass .canvas-wrap'}"));
  return '化学/生物 15 流程 + 物理 21 流程（质谱仪 5 步）· 四页顺序加载 · LABS 已登记';
});

test('联动登记：数据桥 / 单位配方 / 视图路由 / 契约 support+suite / 行数 ≤800', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const units = require(path.join(LAB, 'lab-units.js'));
  const view = fs.readFileSync(path.join(LAB, 'lab-units-view.js'), 'utf8');
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-mass');
  assert(sup && sup.api === 'PhyMass' && sup.source === 'phy-mass.js' && sup.style === 'phy-mass.css' && sup.kind === 'support');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-mass.cjs');
  const psup = contract.support.find((x) => x.id === 'lab-procedures-phy' || x.source === 'lab-procedures-phy.js');
  assert(psup && psup.source === 'lab-procedures-phy.js');
  assert(bridge.includes("'phy-mass': '质谱仪'") && bridge.includes("'phy-mass': '#60a5fa'") && bridge.includes('物理演示.html#mass'));
  assert(bridge.includes("var VERSION = '1.22.0'"));
  assert.strictEqual(units.version, '1.17.0');
  assert.strictEqual(units.unitsOf('phy').length,  50);
  assert.strictEqual(units.recipesOf('phy').length,  20);
  const u1 = units.unitById('phy-accelerator-plate'), u2 = units.unitById('phy-detector');
  assert(u1 && u1.name === '加速电极板' && u1.note.includes('qU=½mv²'));
  assert(u2 && u2.name === '探测板' && u2.note.includes('x=2r'));
  const recipe = units.recipeById('phy-mass');
  assert(recipe && recipe.linkTab === 'mass' && recipe.name.includes('质谱仪'));
  assert.strictEqual(recipe.slots.length, 4);
  assert.strictEqual(recipe.slots.reduce((n, s) => n + s.count, 0), 4);
  assert(units.match('phy-mass', { 'phy-ion-source': 1, 'phy-accelerator-plate': 1, 'phy-detector': 1, 'phy-magnet': 1 }).ok);
  assert(view.includes("VERSION = '1.15.0'") && view.includes("recipe.linkTab==='mass'"));
  const linesM = fs.readFileSync(path.join(LAB, 'phy-mass.js'), 'utf8').split(/\r?\n/).length;
  const linesP = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8').split(/\r?\n/).length;
  const linesC = fs.readFileSync(path.join(LAB, 'phy-mass.css'), 'utf8').split(/\r?\n/).length;
  const linesCode = fs.readFileSync(path.join(LAB, 'phy-mass.js'), 'utf8');
  assert(linesM <= 800 && linesP <= 800 && linesC <= 120, '行数超限 ' + linesM + '/' + linesP + '/' + linesC);
  assert(!linesCode.includes('//') && !linesCode.includes('/*') && !linesCode.includes('*/'));
  return sup.id + ' / ' + sup.suite + ' / 物理 47 单位 19 配方 / 行数 ' + linesM + '+' + linesP + '+' + linesC;
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
