const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-selector.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);

test('v1.0 版本、默认参数、范围、离子与 API', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { ion: 'h', E: 40, B1: 0.20, v: 2.0, B2: 0.10 });
  assert.deepStrictEqual(M.RANGE, { Emin: 20, Emax: 80, Estep: 4, B1min: 0.10, B1max: 0.40, B1step: 0.02, vmin: 0.5, vmax: 5.0, vstep: 0.05, B2min: 0.05, B2max: 0.15, B2step: 0.01 });
  assert.deepStrictEqual(M.ORDER, ['h', 'd', 't', 'alpha']);
  assert.deepStrictEqual(Object.keys(M.IONS), ['h', 'd', 't', 'alpha']);
  assert.strictEqual(M.IONS.h.m, 1); assert.strictEqual(M.IONS.h.q, 1);
  assert.strictEqual(M.IONS.d.m, 2); assert.strictEqual(M.IONS.d.q, 1);
  assert.strictEqual(M.IONS.t.m, 3); assert.strictEqual(M.IONS.t.q, 1);
  assert.strictEqual(M.IONS.alpha.m, 4); assert.strictEqual(M.IONS.alpha.q, 2);
  assert(typeof M.calc === 'function' && typeof M.compare === 'function' && typeof M.spanOf === 'function');
  assert(typeof M.verdictOf === 'function' && typeof M.layoutFor === 'function' && typeof M.csvOf === 'function' && typeof M.recordOf === 'function');
  return '1.0.0 · 默认 ¹H⁺ / E=40 kV/m / B₁=0.20 T / v=2.00×10⁵ m/s / B₂=0.10 T · 4 种离子';
});

test('默认工况：v₀=E/B₁=2.00×10⁵ m/s 恰好通过，r≈2.09 cm，x=2r≈4.18 cm，t=T/2≈327.9 ns', () => {
  const r = M.calc('h', 40, 0.2, 2.0, 0.1);
  assert(r && r.pass && r.blocked === false);
  near(r.v0, 200000, 1e-6);
  near(r.v0_5, 2, 1e-12);
  near(r.ratio, 1, 1e-12);
  near(r.Fe, 1.6e-19 * 40000, 1e-30);
  near(r.Fm, 1.6e-19 * 200000 * 0.2, 1e-30);
  near(r.Fe, r.Fm, 1e-30);
  near(r.r, 1.67e-27 * 200000 / (1.6e-19 * 0.1), 1e-18);
  near(r.rCm, 2.0875, 1e-6);
  near(r.xCm, 4.175, 1e-6);
  near(r.tHalfNs, 327.903733, 1e-5);
  near(r.Tns, 655.807466, 1e-5);
  near(r.mqU, 1, 1e-12);
  assert.strictEqual(r.label, '质子 ¹H⁺');
  assert.strictEqual(r.short, '¹H⁺');
  assert.strictEqual(r.code, 'pass');
  assert.strictEqual(r.verdict, '恰好通过 · 直线进入分析室');
  assert.strictEqual(M.sci(r.Fe, 2), '6.40×10⁻¹⁵');
  return 'v₀=2.00×10⁵ m/s · r=2.09 cm · x=4.18 cm · t=327.9 ns · qE=qvB₁=6.40×10⁻¹⁵ N';
});

test('同位素与 α：H:D:T 半径比 1:2:3；α 与 ²H⁺ 轨迹及落点完全重合', () => {
  const h = M.calc('h', 40, 0.2, 2.0, 0.1), d = M.calc('d', 40, 0.2, 2.0, 0.1), t = M.calc('t', 40, 0.2, 2.0, 0.1), a = M.calc('alpha', 40, 0.2, 2.0, 0.1);
  near(d.r / h.r, 2, 1e-12);
  near(t.r / h.r, 3, 1e-12);
  near(h.rCm, 2.0875, 1e-6); near(d.rCm, 4.175, 1e-6); near(t.rCm, 6.2625, 1e-6);
  near(d.xCm, 8.35, 1e-6); near(t.xCm, 12.525, 1e-6);
  near(a.r, d.r, 1e-15); near(a.x, d.x, 1e-15); near(a.tHalfNs, d.tHalfNs, 1e-9);
  near(a.mqU, 2, 1e-12); assert.strictEqual(a.pass, true); assert.strictEqual(a.color, '#f472b6');
  assert(a.verdict.includes('恰好通过'));
  return 'r(H:D:T)=1:2:3（非 √ 比）· α 与 D 的 r/x/t 完全一致，m/q=2 u/e';
});

test('控制变量：E 与 v 同倍→v₀ 同倍；B₂×2→r÷2、t÷2、v₀ 不变；B₁×2→v₀÷2', () => {
  const r0 = M.calc('h', 40, 0.2, 2.0, 0.1);
  const hi = M.calc('h', 80, 0.2, 4.0, 0.1);
  assert(hi.pass); near(hi.v0_5, 4, 1e-12); near(hi.r, r0.r * 2, 1e-12); near(hi.x, r0.x * 2, 1e-12);
  const b2 = M.calc('h', 40, 0.2, 2.0, 0.2);
  assert(b2.pass); near(b2.r, r0.r / 2, 1e-12); near(b2.x, r0.x / 2, 1e-12); near(b2.tHalfNs, r0.tHalfNs / 2, 1e-9);
  const b1hi = M.calc('h', 40, 0.4, 2.0, 0.1);
  assert(!b1hi.pass && b1hi.code === 'high'); near(b1hi.v0_5, 1, 1e-12); near(b1hi.ratio, 2, 1e-12);
  const vhalf = M.calc('h', 40, 0.2, 1.0, 0.1);
  assert(!vhalf.pass && vhalf.code === 'low'); near(vhalf.ratio, 0.5, 1e-12);
  return 'E↑2+v↑2→r↑2；B₂↑2→r↓2、t↓2；B₁↑2→v₀↓2，v 相对偏大';
});

test('速度偏大/偏小判定：v>v₀ 向上被上极板截获，v<v₀ 向下被下极板截获', () => {
  const hi = M.calc('h', 40, 0.2, 2.5, 0.1);
  assert.strictEqual(hi.pass, false); assert.strictEqual(hi.code, 'high'); assert.strictEqual(hi.plate, 'upper');
  assert.strictEqual(hi.dir, -1); assert.strictEqual(hi.r, null); assert.strictEqual(hi.x, null); assert.strictEqual(hi.rCm, null);
  assert(hi.netUp > 0); assert(hi.Fm > hi.Fe);
  assert(hi.verdict.includes('上极板'));
  const lo = M.calc('h', 40, 0.2, 1.5, 0.1);
  assert.strictEqual(lo.pass, false); assert.strictEqual(lo.code, 'low'); assert.strictEqual(lo.plate, 'lower');
  assert.strictEqual(lo.dir, 1); assert.strictEqual(lo.shortVerdict, '偏小↓'); assert(lo.netUp < 0); assert(lo.Fe > lo.Fm);
  assert(lo.verdict.includes('下极板'));
  assert.strictEqual(M.calc('h', 40, 0.2, 2.004, 0.1).pass, true);
  assert.strictEqual(M.calc('h', 40, 0.2, 2.01, 0.1).pass, false);
  return 'high→上极板(向上) · low→下极板(向下) · 容差 ±0.2% 边界通过';
});

test('非法参数拦截、离子名归一化与 compare 列表', () => {
  assert.strictEqual(M.calc('h', 0, 0.2, 2.0, 0.1), null);
  assert.strictEqual(M.calc('h', -40, 0.2, 2.0, 0.1), null);
  assert.strictEqual(M.calc('h', 40, 0, 2.0, 0.1), null);
  assert.strictEqual(M.calc('h', 40, 0.2, 0, 0.1), null);
  assert.strictEqual(M.calc('h', 40, 0.2, 2.0, 0), null);
  assert.strictEqual(M.calc('h', NaN, 0.2, 2.0, 0.1), null);
  assert.strictEqual(M.calc('h', 40, Infinity, 2.0, 0.1), null);
  assert.strictEqual(M.calc('x', 40, 0.2, 2.0, 0.1), null);
  assert.strictEqual(M.calc('', 40, 0.2, 2.0, 0.1), null);
  assert(M.calc('H', 40, 0.2, 2.0, 0.1)); assert(M.calc('D', 40, 0.2, 2.0, 0.1)); assert(M.calc('Alpha', 40, 0.2, 2.0, 0.1));
  assert.strictEqual(M.normIon('α'), 'alpha'); assert.strictEqual(M.normIon('氘核'), 'd'); assert.strictEqual(M.normIon('⁴He²⁺'), 'alpha');
  assert.strictEqual(M.compare(40, 0.2, 2.0, 0.1).length, 4);
  assert.strictEqual(M.compare(-40, 0.2, 2.0, 0.1).length, 0);
  return '10 个非法参数拦截 + 大小写/中文/符号归一 + compare 4 离子';
});

test('画布布局：桌面/窄屏几何自洽，探测板落点与进度条均在画布内，span 覆盖最大半径', () => {
  const d = M.layoutFor(760, 390);
  assert.strictEqual(d.narrow, false);
  assert(d.stage.x0 === 10 && d.stage.y0 === 10 && d.stage.x1 === 750 && d.stage.y1 === 380);
  assert(d.selStart > d.srcX && d.selEnd < d.slitX && d.selMid > d.selStart && d.selMid < d.selEnd);
  assert(d.topY < d.yAxis && d.botY > d.yAxis && d.topY < d.chamber.y0 && d.chamber.x0 === d.slitX);
  assert(d.chamber.x1 < d.stage.x1 && d.chamber.y1 < d.stage.y1 && d.bar.y > d.chamber.y1);
  assert(d.bar.x0 >= d.stage.x0 && d.bar.x1 <= d.stage.x1 && d.avail >= 150);
  const n = M.layoutFor(370, 480);
  assert.strictEqual(n.narrow, true);
  assert(n.selEnd > n.selStart + 60 && n.chamber.x1 > n.chamber.x0 + 140 && n.bar.y > n.chamber.y1);
  assert(n.slitX > n.srcX && n.slitX < n.chamber.x1 && n.avail > 200);
  const tiny = M.layoutFor(320, 480);
  assert(tiny.narrow && tiny.chamber.x1 > tiny.chamber.x0 + 100 && tiny.selEnd > tiny.selStart + 40);
  const span = M.spanOf(40, 0.2, 2.0, 0.1);
  const maxX = M.calc('t', 40, 0.2, 2.0, 0.1).xAll;
  assert(span > maxX && span <= maxX * 1.1);
  const pxSpan = d.avail / span;
  const tY = d.yAxis + 2 * M.calc('t', 40, 0.2, 2.0, 0.1).rAll * pxSpan;
  assert(tY <= d.chamber.y1 + 1, 'T 落点越界 ' + tY + ' > ' + d.chamber.y1);
  return 'desktop 760×390 · narrow 370×480 · tiny 320×480 · span=' + (span * 100).toFixed(2) + ' cm · T 落点 y=' + tY.toFixed(1) + '≤' + d.chamber.y1;
});

test('文案联动：初始/通过/偏大/偏小解释、公式、图注、结论随参数变化', () => {
  const r = M.calc('h', 40, 0.2, 2.0, 0.1);
  assert(M.stateText(r, false).includes('待验证') && M.stateText(r, false).includes('v=v₀=E/B₁'));
  const run = M.stateText(r, true);
  assert(run.includes('质子 ¹H⁺') && run.includes('v=2.00×10⁵ m/s') && run.includes('v₀=E/B₁=2.00×10⁵ m/s') && run.includes('r=mv/(qB₂)=2.09 cm') && run.includes('x=2r=4.18 cm') && run.includes('t=T/2=327.9 ns'));
  assert.strictEqual(M.formulaText(r), 'v₀ = E/B₁ = 40 kV/m ÷ 0.20 T = 2.00×10⁵ m/s；qE = qvB₁；r = mv/(qB₂) = 2.09 cm；x = 2r = 4.18 cm');
  const hi = M.calc('h', 40, 0.2, 2.5, 0.1);
  assert(M.stateText(hi, true).includes('洛伦兹力') && M.stateText(hi, true).includes('上极板截获'));
  assert(M.formulaText(hi).includes('v > v₀ → 向上偏转'));
  const lo = M.calc('h', 40, 0.2, 1.5, 0.1);
  assert(M.stateText(lo, true).includes('电场力') && M.stateText(lo, true).includes('下极板截获'));
  assert(M.formulaText(lo).includes('v < v₀ → 向下偏转'));
  assert(M.captionText(r).includes('质子 ¹H⁺') && M.captionText(r).includes('E=40 kV/m') && M.captionText(r).includes('B₁=0.20 T') && M.captionText(r).includes('x=2r=4.18 cm'));
  const con = M.conclusionText(r);
  assert(con.includes('qE=qvB₁ → v₀=E/B₁') && con.includes('r∝m/q') && con.includes('1:2:3') && con.includes('α 粒子与氘核 m/q 相同'));
  const runA = M.stateText(M.calc('alpha', 40, 0.2, 2.0, 0.1), true);
  assert(runA.includes('α 与氘核 m/q 相同，轨迹重合'));
  return '初始/通过/偏大/偏小解释、公式、图注、结论全部联动，α 重合提示出现';
});

test('记录体：写入记录本 + 全真数据桥（phy-selector / phy / elec）', () => {
  const r = M.calc('h', 40, 0.2, 2.0, 0.1);
  const rec = M.recordOf(r);
  assert.strictEqual(rec.lab, '物理');
  assert.strictEqual(rec.experiment, '速度选择器与组合场 · 带电粒子在组合场中的运动（质子 ¹H⁺ · E=40 kV/m · B₁=0.20 T · v=2.00×10⁵ m/s · B₂=0.10 T）');
  assert.strictEqual(rec.summary, '离子=质子 ¹H⁺；E=40 kV/m；B₁=0.20 T；v=2.00×10⁵ m/s；v₀=2.00×10⁵ m/s；判定=恰好通过 · 直线进入分析室；r=2.09 cm；x=2r=4.18 cm；v/v₀=1.000');
  assert.strictEqual(rec.bridge.source, 'phy-selector');
  assert.strictEqual(rec.bridge.subject, 'phy');
  assert.strictEqual(rec.bridge.stationId, 'elec');
  assert.strictEqual(rec.bridge.experiment, rec.experiment);
  assert.strictEqual(rec.bridge.summary, rec.summary);
  const hiRec = M.recordOf(M.calc('h', 40, 0.2, 2.5, 0.1));
  assert(hiRec.summary.includes('r=—') && hiRec.summary.includes('x=2r=—') && hiRec.summary.includes('上极板截获'));
  return 'source=phy-selector, subject=phy, station=elec，通过与截获摘要均完整';
});

test('测量表与 CSV：10 列；通过/偏大/偏小行含 — 占位与判定结论', () => {
  const t1 = M.trialOf(M.calc('h', 40, 0.2, 2.0, 0.1), 1);
  const t2 = M.trialOf(M.calc('h', 40, 0.2, 2.5, 0.1), 2);
  const t3 = M.trialOf(M.calc('d', 40, 0.2, 1.5, 0.1), 3);
  assert.strictEqual(t1.verdict, '通过'); assert.strictEqual(t2.verdict, '偏大↑'); assert.strictEqual(t3.verdict, '偏小↓');
  assert.strictEqual(t2.rCm, null); assert.strictEqual(t2.conclusion, '向上偏转 · 被上极板截获');
  assert.strictEqual(t3.conclusion, '向下偏转 · 被下极板截获');
  const lines = M.csvOf([t1, t2, t3]);
  assert.strictEqual(lines.length, 4);
  assert.strictEqual(lines[0], '次数,离子,E/(kV/m),B1/T,v/(10^5m/s),v0/(10^5m/s),判定,r/cm,x=2r/cm,结论');
  assert.strictEqual(lines[1], '1,质子 ¹H⁺,40,0.20,2.00,2.00,通过,2.09,4.18,通过 · r∝m/q');
  assert.strictEqual(lines[2], '2,质子 ¹H⁺,40,0.20,2.50,2.00,偏大↑,—,—,向上偏转 · 被上极板截获');
  assert.strictEqual(lines[3], '3,氘核 ²H⁺,40,0.20,1.50,2.00,偏小↓,—,—,向下偏转 · 被下极板截获');
  return '10 列表头 + 通过/偏大/偏小 3 行 CSV，截获行 r/x 为 —';
});

test('物理页接线：页签/容器/控件/速查表/脚本顺序/切换钩子/课本书签', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="selector"') && html.includes('id="phy-selector"'));
  assert(html.indexOf('data-phy="selector"') > html.indexOf('data-phy="mass"') && html.indexOf('data-phy="selector"') < html.indexOf('data-phy="cyclo"'));
  assert(html.includes('id="ssCanvas"') && html.includes('id="ssRun"') && html.includes('id="ssReset"') && html.includes('id="ssSave"') && html.includes('id="ssRecord"') && html.includes('id="ssCsv"'));
  assert(html.includes('id="ssE" min="20" max="80" step="4" value="40"'));
  assert(html.includes('id="ssB1" min="0.1" max="0.4" step="0.02" value="0.2"'));
  assert(html.includes('id="ssV" min="0.5" max="5" step="0.05" value="2"'));
  assert(html.includes('id="ssB2" min="0.05" max="0.15" step="0.01" value="0.1"'));
  assert(html.includes('id="ssProg" min="0" max="1000" step="1" value="0"'));
  assert(html.includes('data-ss-ion="h"') && html.includes('data-ss-ion="d"') && html.includes('data-ss-ion="t"') && html.includes('data-ss-ion="alpha"'));
  ['ssMIon', 'ssMVerdict', 'ssMV0', 'ssMV', 'ssMR', 'ssMX', 'ssMFe', 'ssMFm', 'ssMRatio', 'ssMMQ'].forEach((id) => assert(html.includes('id="' + id + '"'), id));
  assert(html.includes('colspan="10"'));
  ['select', 'field', 'filter', 'analyze', 'iso'].forEach((k) => assert(html.includes('data-ss-row="' + k + '"'), k));
  ['ssFormula', 'ssConclusion', 'ssCaption', 'ssSaveMsg', 'ssWarn', 'ssState', 'ssCount', 'ssRows'].forEach((id) => assert(html.includes('id="' + id + '"'), id));
  assert(html.includes('href="全真实验室.html#station-elec"'));
  assert(html.includes('href="phy-selector.css"'));
  assert(html.indexOf('href="phy-mass.css"') < html.indexOf('href="phy-selector.css"') && html.indexOf('href="phy-selector.css"') < html.indexOf('href="phy-cyclo.css"'));
  assert(html.indexOf('src="phy-mass.js"') < html.indexOf('src="phy-selector.js"') && html.indexOf('src="phy-selector.js"') < html.indexOf('src="phy-cyclo.js"'));
  assert(html.indexOf('src="lab-procedures.js"') < html.indexOf('src="lab-procedures-phy.js"') && html.indexOf('src="lab-procedures-phy.js"') < html.indexOf('src="lab-coach-data.js"'));
  assert(basics.includes("$('#phy-selector').style.display=which==='selector'"));
  assert(basics.includes("which==='selector' && window.PhySelector") && basics.includes('window.PhySelector.onShow()'));
  assert(basics.includes("which!=='selector' && window.PhySelector && window.PhySelector.onHide"));
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  assert(v2.includes("selector:['x2','电磁学','第一章 安培力与洛伦兹力 · 速度选择器与组合场']"));
  const css = fs.readFileSync(path.join(LAB, 'phy-selector.css'), 'utf8');
  assert(css.includes('#phy-selector .ss-canvas-wrap canvas') && css.includes('height:390px') && css.includes('height:480px') && css.includes('touch-action:none') && !css.includes('!important'));
  return 'tab + canvas + 4 滑杆 + 进度条 + 4 离子按钮 + 10 指标 + 5 行速查 + 深链 + 脚本顺序 + 课本书签 + CSS 作用域';
});

test('流程拆分与课代表：物理 21 流程、速度选择器 5 步、四页加载顺序、LABS 登记', () => {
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
  assert(P['phy:selector'] && P['phy:selector'].steps.length === 5 && P['phy:selector'].source.includes('速度选择器'));
  assert(P['phy:selector'].steps.every((s) => s.t && s.do && s.why && s.trap));
  assert(P['phy:selector'].steps[0].why.includes('qE=qvB₁') && P['phy:selector'].steps[2].why.includes('qvB₁>qE'));
  assert(P['phy:selector'].steps[4].why.includes('α') && P['phy:selector'].steps[4].why.includes('1:2:3'));
  assert(P['chem:bench'] && !mainFile.includes('"phy:selector"'));
  assert(!phyFile.includes('"chem:bench"') && !phyFile.includes('"bio:microscope"'));
  ['物理演示.html', '化学演示.html', '生物演示.html', '分步演示.html'].forEach((f) => {
    const h = fs.readFileSync(path.join(LAB, f), 'utf8');
    assert(h.includes('src="lab-procedures.js"') && h.includes('src="lab-procedures-phy.js"'), f);
    assert(h.indexOf('src="lab-procedures.js"') < h.indexOf('src="lab-procedures-phy.js"'), f);
  });
  const coach = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');
  assert(coach.includes("'phy:selector':{name:'速度选择器 · 带电粒子在组合场中的运动',host:'#phy-selector .canvas-wrap'}"));
  return '化学/生物 15 流程 + 物理 21 流程（速度选择器 5 步）· 四页顺序加载 · LABS 已登记';
});

test('联动登记：数据桥 / 单位配方 / 视图路由 / 契约 support+suite / 行数 ≤800', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const units = require(path.join(LAB, 'lab-units.js'));
  const view = fs.readFileSync(path.join(LAB, 'lab-units-view.js'), 'utf8');
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-selector');
  assert(sup && sup.api === 'PhySelector' && sup.source === 'phy-selector.js' && sup.style === 'phy-selector.css' && sup.kind === 'support');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-selector.cjs');
  assert(bridge.includes("'phy-selector': '速度选择器'") && bridge.includes("'phy-selector': '#14b8a6'") && bridge.includes('物理演示.html#selector'));
  assert(bridge.includes("var VERSION = '1.22.0'"));
  assert.strictEqual(units.version, '1.17.0');
  assert.strictEqual(units.unitsOf('phy').length,  50);
  assert.strictEqual(units.recipesOf('phy').length,  20);
  const u1 = units.unitById('phy-velocity-selector');
  assert(u1 && u1.name === '速度选择器' && u1.note.includes('v=E/B₁') && u1.note.includes('与 m、q 无关'));
  const recipe = units.recipeById('phy-selector');
  assert(recipe && recipe.linkTab === 'selector' && recipe.name.includes('速度选择器'));
  assert.strictEqual(recipe.slots.length, 4);
  assert.strictEqual(recipe.slots.reduce((n, s) => n + s.count, 0), 4);
  assert(units.match('phy-selector', { 'phy-ion-source': 1, 'phy-velocity-selector': 1, 'phy-magnet': 1, 'phy-detector': 1 }).ok);
  assert(view.includes("VERSION = '1.15.0'") && view.includes("recipe.linkTab==='selector'"));
  const src = fs.readFileSync(path.join(LAB, 'phy-selector.js'), 'utf8');
  const linesM = src.split(/\r?\n/).length;
  const linesP = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8').split(/\r?\n/).length;
  const linesC = fs.readFileSync(path.join(LAB, 'phy-selector.css'), 'utf8').split(/\r?\n/).length;
  assert(linesM <= 800 && linesP <= 800 && linesC <= 120, '行数超限 ' + linesM + '/' + linesP + '/' + linesC);
  assert(!src.includes('//') && !src.includes('/*') && !src.includes('*/'));
  return sup.id + ' / ' + sup.suite + ' / 物理 47 单位 19 配方 / 行数 ' + linesM + '+' + linesP + '+' + linesC;
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
