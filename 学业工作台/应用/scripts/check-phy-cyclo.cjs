const fs = require('fs');
const path = require('path');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-cyclo.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);

test('v1.1 版本、默认参数、范围与 API', () => {
  assert.strictEqual(M.VERSION, '1.1.0');
  assert.deepStrictEqual(M.DEFAULT, { particle: 'proton', B: 1.0, R: 0.5, U: 100 });
  assert.deepStrictEqual(M.RANGE, { BMin: 0.4, BMax: 2.0, BStep: 0.1, RMin: 0.2, RMax: 1.0, RStep: 0.05, UMin: 20, UMax: 200, UStep: 10 });
  assert.strictEqual(M.E_CHARGE, 1.6e-19);
  assert.strictEqual(M.PROTON_MASS, 1.67e-27);
  assert.strictEqual(M.C_LIGHT, 3e8);
  assert.strictEqual(M.MAX_ARCS, 180);
  ['proton', 'deuteron', 'triton', 'alpha'].forEach((id) => assert(M.PARTICLES[id], id));
  assert(typeof M.calc === 'function' && typeof M.buildPath === 'function' && typeof M.progressAt === 'function' && typeof M.csvOf === 'function' && typeof M.recordOf === 'function');
  return '1.1.0 · 质子/B=1.0 T/R=0.5 m/U=100 kV · 4 粒子';
});

test('默认工况：f=15.25 MHz、T=65.6 ns、vmax=4.79×10⁷ m/s、Ekmax=11.96 MeV、N=119', () => {
  const r = M.calc('proton', 1, 0.5, 100);
  assert(r);
  near(r.fMHz, 15.24837778, 1e-6);
  near(r.Tns, 65.58074664, 1e-5);
  near(r.vmax, 47904191.6168, 1e-2);
  near(r.vmaxFrac, 0.159688, 1e-5);
  near(r.ekMaxMeV, 11.95977787, 1e-6);
  near(r.nCrossRaw, 119.760479, 1e-5);
  assert.strictEqual(r.nCross, 119);
  near(r.nTurns, 59.5, 1e-9);
  near(r.rFinal, 0.49840997, 1e-7);
  assert(r.rFinal <= r.R);
  near(r.ekFinalMeV, 11.88383328, 1e-5);
  return 'f=15.248 MHz · T=65.58 ns · vmax=4.790×10⁷ m/s · Ekmax=11.96 MeV · 119 次';
});

test('控制变量：B 加倍 f 加倍、Ek 4 倍；R 加倍 Ek 4 倍；U 加倍 Ek 不变、次数减半', () => {
  const r0 = M.calc('proton', 1, 0.5, 100);
  const b2 = M.calc('proton', 2, 0.5, 100);
  const r2 = M.calc('proton', 1, 1, 100);
  const u2 = M.calc('proton', 1, 0.5, 200);
  near(b2.fMHz, r0.fMHz * 2, 1e-9);
  near(b2.Tns, r0.Tns / 2, 1e-9);
  near(b2.vmax, r0.vmax * 2, 1e-4);
  near(b2.ekMaxMeV, r0.ekMaxMeV * 4, 1e-6);
  near(r2.fMHz, r0.fMHz, 1e-12);
  near(r2.vmax, r0.vmax * 2, 1e-4);
  near(r2.ekMaxMeV, r0.ekMaxMeV * 4, 1e-6);
  near(u2.fMHz, r0.fMHz, 1e-12);
  near(u2.vmax, r0.vmax, 1e-3);
  near(u2.ekMaxMeV, r0.ekMaxMeV, 1e-9);
  assert(u2.nCross < r0.nCross);
  assert.strictEqual(r0.nCross, 119);
  assert.strictEqual(u2.nCross, 59);
  near(u2.nCrossRaw, r0.nCrossRaw / 2, 1e-9);
  assert.strictEqual(u2.nCross, 59);
  return 'B×2 → f×2、Ek×4；R×2 → Ek×4；U×2 → Ek 不变、119→59 次';
});

test('粒子切换：氘核 f 减半、Ek 减半；α 粒子 f 减半、Ek 与质子相同；氚核 f=1/3、Ek=1/3；α 在 B=2 T 回到质子频率', () => {
  const p = M.calc('proton', 1, 0.5, 100);
  const d = M.calc('deuteron', 1, 0.5, 100);
  const t = M.calc('triton', 1, 0.5, 100);
  const a = M.calc('alpha', 1, 0.5, 100);
  const a2 = M.calc('alpha', 2, 0.5, 100);
  near(d.fMHz, p.fMHz / 2, 1e-9);
  near(d.Tns, p.Tns * 2, 1e-9);
  near(d.vmax, p.vmax / 2, 1e-4);
  near(d.ekMaxMeV, p.ekMaxMeV / 2, 1e-6);
  near(t.fMHz, p.fMHz / 3, 1e-9);
  near(t.Tns, p.Tns * 3, 1e-9);
  near(t.vmax, p.vmax / 3, 1e-4);
  near(t.ekMaxMeV, p.ekMaxMeV / 3, 1e-6);
  near(a.fMHz, p.fMHz / 2, 1e-9);
  near(a.vmax, p.vmax / 2, 1e-4);
  near(a.ekMaxMeV, p.ekMaxMeV, 1e-6);
  near(a2.fMHz, p.fMHz, 1e-9);
  near(a2.ekMaxMeV, p.ekMaxMeV * 4, 1e-6);
  assert(d.particleLabel.includes('氘核') && t.particleLabel.includes('氚核') && a.particleLabel.includes('α'));
  return '氘核 f=7.62 MHz / Ek=5.98 MeV；氚核 f=5.08 MHz / Ek=3.99 MeV；α f=7.62 MHz / Ek=11.96 MeV；α B=2 T → f=15.25 MHz';
});

test('轨迹模型：交替左右 D 形盒、半径递增、全部点位于 R 内、末半径=rFinal', () => {
  const r = M.calc('proton', 1, 0.5, 100);
  const p = M.buildPath(r);
  assert.strictEqual(p.nArcs, 119);
  assert.strictEqual(p.sampled, false);
  near(p.yShift, -0.0357804198, 1e-7);
  let prev = 0, maxR = 0;
  for (let i = 0; i < p.arcs.length; i++) {
    const a = p.arcs[i];
    assert(a.r >= prev);
    assert.strictEqual(a.side, i % 2 === 0 ? 1 : -1);
    prev = a.r;
    for (let j = 0; j <= 12; j++) { const q = M.pointOnArc(a, j / 12); maxR = Math.max(maxR, Math.hypot(q.x, q.y)); }
    const s = M.pointOnArc(a, 0), e = M.pointOnArc(a, 1);
    near(s.x, 0, 1e-9); near(e.x, 0, 1e-9);
  }
  near(prev, r.rFinal, 1e-9);
  assert(maxR <= r.R + 1e-9, '轨迹超出 R：' + maxR);
  return '119 个半圆 · 半径递增至 ' + prev.toFixed(4) + ' m ≤ R · maxR=' + maxR.toFixed(4);
});

test('进度映射：p=0 在中心、p=0.5 动能过半、p=1 到达边缘且动能=rFinal 对应值', () => {
  const r = M.calc('proton', 1, 0.5, 100);
  const p = M.buildPath(r);
  const s = M.progressAt(r, p, 0);
  assert.strictEqual(s.idx, 0); assert.strictEqual(s.frac, 0);
  near(s.pt.x, 0, 1e-9);
  near(s.pt.y, p.arcs[0].y0, 1e-9);
  near(s.ekMeV, 0, 1e-12);
  near(s.v, 0, 1e-12);
  const h = M.progressAt(r, p, 0.5);
  near(h.actualK, 59.5, 1e-9);
  near(h.ekMeV, r.ekFinalMeV / 2, 1e-7);
  near(h.rCur / r.rFinal, Math.SQRT1_2, 1e-7);
  const e = M.progressAt(r, p, 1);
  assert.strictEqual(e.idx, 118);
  near(e.pt.x, 0, 1e-9);
  near(e.pt.y, p.yEnd, 1e-9);
  near(e.ekMeV, r.ekFinalMeV, 1e-7);
  near(e.rCur, r.rFinal, 1e-9);
  near(e.v, Math.sqrt(2 * r.ekFinalMeV * M.MEV / r.m), 1e-9);
  return 'p=0.5 → Ek=' + h.ekMeV.toFixed(3) + ' MeV；p=1 → y=' + e.pt.y.toFixed(4) + '，与 D 形盒边缘相切';
});

test('加速次数超过 180 时轨迹抽稀显示：α、B=2 T 时 N=239 → 180 段，仍覆盖到 R', () => {
  const r = M.calc('alpha', 2, 0.5, 100);
  assert.strictEqual(r.nCross, 239);
  const p = M.buildPath(r);
  assert.strictEqual(p.nArcs, 180);
  assert.strictEqual(p.sampled, true);
  assert.strictEqual(p.arcs[0].k, 1);
  assert.strictEqual(p.arcs[179].k, 239);
  let maxR = 0;
  for (const a of p.arcs) for (let j = 0; j <= 8; j++) { const q = M.pointOnArc(a, j / 8); maxR = Math.max(maxR, Math.hypot(q.x, q.y)); }
  assert(maxR <= r.R + 1e-9);
  near(p.arcs[179].r, r.rFinal, 1e-5);
  return 'N=239 → 180 段抽稀 · 最大半径 ' + maxR.toFixed(4) + ' m';
});

test('文案联动：初始/回旋解释、公式、图注、结论随工况变化', () => {
  const r = M.calc('proton', 1, 0.5, 100);
  assert(M.stateText(r, false).includes('尚未启动') && M.stateText(r, false).includes('D 形盒'));
  const run = M.stateText(r, true);
  assert(run.includes('回旋频率') && run.includes('15.25 MHz') && run.includes('与 U 无关'));
  assert(M.formulaText(r).includes('f = qB/(2πm) = 15.25 MHz'));
  assert(M.formulaText(r).includes('T = 2πm/(qB) = 65.6 ns'));
  assert(M.formulaText(r).includes('Ekmax = q²B²R²/(2m) = 11.96 MeV'));
  assert(M.captionText(r).includes('质子 ¹H⁺') && M.captionText(r).includes('B=1.00 T') && M.captionText(r).includes('Ekmax=11.96 MeV'));
  const con = M.conclusionText(r);
  assert(con.includes('电场加速') && con.includes('回旋周期') && con.includes('增大 U') && con.includes('不改变 Ekmax'));
  const a = M.calc('alpha', 2, 0.5, 100);
  assert(M.captionText(a).includes('α 粒子') && M.captionText(a).includes('B=2.00 T'));
  assert(M.conclusionText(a).includes('47.84 MeV'));
  return '初始/运行解释、公式、图注、结论全部联动';
});

test('记录体：写入记录本 + 全真数据桥（phy-cyclo / phy / elec）', () => {
  const rec = M.recordOf(M.calc('proton', 1, 0.5, 100));
  assert.strictEqual(rec.lab, '物理');
  assert(rec.experiment.includes('回旋加速器') && rec.experiment.includes('质子') && rec.experiment.includes('B=1.00 T') && rec.experiment.includes('R=0.50 m'));
  assert(rec.summary.includes('B=1.00 T') && rec.summary.includes('f=15.25 MHz') && rec.summary.includes('Ekmax=11.96 MeV'));
  assert(rec.summary.includes('加速次数约 120 次'));
  assert.strictEqual(rec.bridge.source, 'phy-cyclo');
  assert.strictEqual(rec.bridge.subject, 'phy');
  assert.strictEqual(rec.bridge.stationId, 'elec');
  assert.strictEqual(rec.bridge.experiment, rec.experiment);
  assert.strictEqual(rec.bridge.summary, rec.summary);
  return 'source=phy-cyclo, subject=phy, station=elec';
});

test('测量表与 CSV：11 列、质子默认行与 α 高场行', () => {
  const t1 = M.trialOf(M.calc('proton', 1, 0.5, 100), 1);
  const t2 = M.trialOf(M.calc('alpha', 2, 0.5, 100), 2);
  const lines = M.csvOf([t1, t2]);
  assert.strictEqual(lines[0], '次数,粒子,B/T,R/m,U/kV,f/MHz,T/ns,Ekmax/MeV,加速次数,回旋圈数,结论');
  assert.strictEqual(lines[1], '1,质子 ¹H⁺,1.00,0.50,100,15.25,65.6,11.96,119,59.5,Ekmax 由 R、B 决定');
  assert.strictEqual(lines[2], '2,α 粒子 ⁴He²⁺,2.00,0.50,100,15.25,65.6,47.84,239,119.5,Ekmax 由 R、B 决定');
  return '2 行 CSV + 11 列表头通过';
});

test('非法参数拦截与粒子名归一化', () => {
  assert.strictEqual(M.calc('electron', 1, 0.5, 100), null);
  assert.strictEqual(M.calc('', 1, 0.5, 100), null);
  assert.strictEqual(M.calc('proton', 0, 0.5, 100), null);
  assert.strictEqual(M.calc('proton', 1, 0, 100), null);
  assert.strictEqual(M.calc('proton', 1, 0.5, 0), null);
  assert.strictEqual(M.calc('proton', -1, 0.5, 100), null);
  assert.strictEqual(M.calc('proton', 1, -0.5, 100), null);
  assert.strictEqual(M.calc('proton', 1, 0.5, -10), null);
  assert.strictEqual(M.calc('proton', NaN, 0.5, 100), null);
  assert.strictEqual(M.calc('proton', 1, 0.5), null);
  assert(M.calc('PROTON', 1, 0.5, 100));
  near(M.pointOnArc({ r: 1, cy: 0, start: 0, end: Math.PI }, -1).x, 1, 1e-9);
  near(M.pointOnArc({ r: 1, cy: 0, start: 0, end: Math.PI }, 2).x, -1, 1e-9);
  return '10 个非法参数拦截 + 粒子大小写归一 + 半圆参数夹紧';
});

test('物理页接线：页签/容器/控件/速查表/脚本顺序/切换钩子/课本书签', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="cyclo"') && html.includes('id="phy-cyclo"'));
  assert(html.indexOf('data-phy="cyclo"') > html.indexOf('data-phy="comm"') && html.indexOf('data-phy="cyclo"') < html.indexOf('data-phy="problem"'));
  assert(html.includes('id="cyCanvas"') && html.includes('id="cyRun"') && html.includes('id="cyReset"') && html.includes('id="cySave"'));
  assert(html.includes('id="cyB" min="0.4" max="2" step="0.1" value="1"'));
  assert(html.includes('id="cyR" min="0.2" max="1" step="0.05" value="0.5"'));
  assert(html.includes('id="cyU" min="20" max="200" step="10" value="100"'));
  assert(html.includes('data-cy-part="proton"') && html.includes('data-cy-part="deuteron"') && html.includes('data-cy-part="triton"') && html.includes('data-cy-part="alpha"'));
  assert(html.includes('id="cyMParticle"') && html.includes('id="cyMF"') && html.includes('id="cyMT"') && html.includes('id="cyMVmax"') && html.includes('id="cyMEk"'));
  assert(html.includes('id="cyMK"') && html.includes('id="cyMEkNow"') && html.includes('id="cyMR"') && html.includes('id="cyMV"') && html.includes('id="cyMSync"'));
  assert(html.includes('id="cyRecord"') && html.includes('id="cyCsv"') && html.includes('id="cyRows"') && html.includes('id="cyCount"'));
  assert(html.includes('data-cy-row="accel"') && html.includes('data-cy-row="magnet"') && html.includes('data-cy-row="sync"') && html.includes('data-cy-row="energy"'));
  assert(html.includes('id="cyFormula"') && html.includes('id="cyConclusion"') && html.includes('id="cyCaption"') && html.includes('id="cySaveMsg"') && html.includes('id="cyWarn"'));
  assert(html.includes('href="全真实验室.html#station-elec"'));
  assert(html.includes('href="phy-cyclo.css"'));
  assert(html.indexOf('src="phy-cyclo.js"') > html.indexOf('src="phy-comm.js"') && html.indexOf('src="phy-cyclo.js"') < html.indexOf('src="phy-basics.js"'));
  assert(basics.includes("$('#phy-cyclo').style.display=which==='cyclo'"));
  assert(basics.includes("which==='cyclo' && window.PhyCyclo") && basics.includes('window.PhyCyclo.onShow()'));
  assert(basics.includes("which!=='cyclo' && window.PhyCyclo && window.PhyCyclo.onHide"));
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  assert(v2.includes("cyclo:['x2'") && v2.includes('第一章 安培力与洛伦兹力 · 质谱仪与回旋加速器'));
  return 'tab + canvas + 4 粒子 + 3 滑杆 + 10 指标 + 4 行速查 + 深链 + 脚本顺序 + 课本书签';
});

test('联动登记：数据桥 / 单位配方 / 视图路由 / 契约 support+suite / 行数 ≤800', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const units = require(path.join(LAB, 'lab-units.js'));
  const view = fs.readFileSync(path.join(LAB, 'lab-units-view.js'), 'utf8');
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-cyclo');
  assert(sup && sup.api === 'PhyCyclo' && sup.source === 'phy-cyclo.js' && sup.style === 'phy-cyclo.css' && sup.kind === 'support');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-cyclo.cjs');
  assert(bridge.includes("'phy-cyclo': '回旋加速器'") && bridge.includes("'phy-cyclo': '#f472b6'") && bridge.includes('物理演示.html#cyclo'));
  assert(bridge.includes("var VERSION = '1.22.0'"));
  assert.strictEqual(units.version, '1.17.0');
  assert.strictEqual(units.unitsOf('phy').length,  50);
  assert.strictEqual(units.recipesOf('phy').length,  20);
  ['phy-dee', 'phy-hv-ac', 'phy-ion-source'].forEach((id) => assert(units.unitById(id), id));
  const recipe = units.recipeById('phy-cyclo');
  assert(recipe && recipe.linkTab === 'cyclo' && recipe.name.includes('回旋加速器'));
  assert.strictEqual(recipe.slots.length, 4);
  assert.strictEqual(recipe.slots.reduce((n, s) => n + s.count, 0), 5);
  assert(units.match('phy-cyclo', { 'phy-dee': 2, 'phy-hv-ac': 1, 'phy-magnet': 1, 'phy-ion-source': 1 }).ok);
  assert(view.includes("VERSION = '1.15.0'") && view.includes("recipe.linkTab==='cyclo'"));
  const lines = fs.readFileSync(path.join(LAB, 'phy-cyclo.js'), 'utf8').split(/\r?\n/).length;
  assert(lines <= 800, 'phy-cyclo.js 行数 ' + lines);
  return sup.id + ' / ' + sup.suite + ' / 物理 47 单位 19 配方 / ' + lines + ' 行';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
