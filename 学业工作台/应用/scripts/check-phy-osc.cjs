const fs = require('fs');
const path = require('path');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-osc.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);

test('v1.0 版本、默认参数、范围与 API', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { L: 200, C: 200, U0: 6, damp: false });
  assert.strictEqual(M.RANGE.LMin, 10); assert.strictEqual(M.RANGE.LMax, 500); assert.strictEqual(M.RANGE.LStep, 10);
  assert.strictEqual(M.RANGE.CMin, 20); assert.strictEqual(M.RANGE.CMax, 1000); assert.strictEqual(M.RANGE.CStep, 20);
  assert.strictEqual(M.RANGE.U0Min, 1); assert.strictEqual(M.RANGE.U0Max, 10); assert.strictEqual(M.RANGE.U0Step, 1);
  assert.strictEqual(M.C_LIGHT, 3e8);
  assert(typeof M.calc === 'function' && typeof M.csvOf === 'function' && typeof M.bandOf === 'function' && typeof M.recordOf === 'function');
  return '1.0.0 · L=200 μH / C=200 pF / U₀=6 V / 无阻尼';
});

test('默认工况：T=1.2566 μs、f=795.8 kHz、λ=377 m、Q₀=1.2 nC、Imax=6 mA、E₀=3.6 nJ', () => {
  const r = M.calc(200, 200, 6, false, 0);
  assert(r);
  near(r.Tus, 1.256637061, 1e-6);
  near(r.fKHz, 795.774715, 1e-3);
  near(r.lambda, 376.991118, 1e-3);
  near(r.Q0nC, 1.2, 1e-9);
  near(r.ImaxmA, 6, 1e-9);
  near(r.E0nJ, 3.6, 1e-9);
  near(r.Zc, 1000, 1e-6);
  assert.strictEqual(r.band, '无线电波 · 中波');
  assert.strictEqual(r.phaseCode, 'qmax');
  assert.strictEqual(r.phaseLabel, 'q 最大 · i=0');
  near(r.qNc, 1.2, 1e-9);
  near(r.iMa, 0, 1e-12);
  near(r.ECnJ, 3.6, 1e-9);
  near(r.ELnJ, 0, 1e-12);
  near(r.EtnJ, 3.6, 1e-9);
  return 'T=1.257 μs · f=795.8 kHz · λ=377 m · E₀=3.6 nJ';
});

test('相位关系：q 与 i 相差 T/4；T/4 电流最大、T/2 反向电荷最大、T/8 能量均分', () => {
  const qmax = M.calc(200, 200, 6, false, 0);
  const imax = M.calc(200, 200, 6, false, 0.25);
  assert.strictEqual(imax.phaseCode, 'imax');
  near(imax.qNc, 0, 1e-9);
  near(imax.iMa, -6, 1e-9);
  near(imax.ECnJ, 0, 1e-9);
  near(imax.ELnJ, 3.6, 1e-9);
  const qmax2 = M.calc(200, 200, 6, false, 0.5);
  assert.strictEqual(qmax2.phaseCode, 'qmax');
  near(qmax2.qNc, -1.2, 1e-9);
  near(qmax2.iMa, 0, 1e-9);
  near(qmax2.ECnJ, 3.6, 1e-9);
  const mid = M.calc(200, 200, 6, false, 0.125);
  assert.strictEqual(mid.phaseCode, 'exchange');
  near(mid.ECnJ, 1.8, 1e-9);
  near(mid.ELnJ, 1.8, 1e-9);
  near(mid.EtnJ, 3.6, 1e-9);
  near(M.calc(200, 200, 6, false, 1).qNc, 1.2, 1e-9);
  return 'qmax → exchange(1.8/1.8 nJ) → imax(-6 mA) → qmax(-1.2 nC)';
});

test('L、C 缩放：T∝√(LC)、f∝1/√(LC)、λ∝√(LC)；U₀ 只改幅值', () => {
  const base = M.calc(200, 200, 6, false, 0);
  const L4 = M.calc(800, 200, 6, false, 0);
  const C4 = M.calc(200, 800, 6, false, 0);
  near(L4.Tus, base.Tus * 2, 1e-9);
  near(C4.Tus, base.Tus * 2, 1e-9);
  near(L4.fKHz, base.fKHz / 2, 1e-9);
  near(C4.lambda, base.lambda * 2, 1e-6);
  const U2 = M.calc(200, 200, 12, false, 0);
  near(U2.Q0nC, base.Q0nC * 2, 1e-9);
  near(U2.ImaxmA, base.ImaxmA * 2, 1e-9);
  near(U2.E0nJ, base.E0nJ * 4, 1e-9);
  near(U2.Tus, base.Tus, 1e-12);
  const lo = M.calc(500, 1000, 6, false, 0), hi = M.calc(10, 20, 6, false, 0);
  near(lo.fKHz, 225.079079, 1e-4);
  assert.strictEqual(lo.band, '无线电波 · 长波');
  near(hi.fKHz, 11253.95395, 1e-3);
  assert.strictEqual(hi.band, '无线电波 · 短波');
  return 'L 或 C ×4 → T×2；U₀×2 → E₀×4；频率覆盖 225 kHz–11.25 MHz';
});

test('有阻尼：振幅按 exp(−0.16N) 衰减、总能量减小；无阻尼总能量守恒', () => {
  const ideal = M.calc(200, 200, 6, false, 1);
  near(ideal.EtnJ, 3.6, 1e-9);
  const d0 = M.calc(200, 200, 6, true, 0);
  near(d0.qNc, 1.2, 1e-9);
  near(d0.EtnJ, 3.6, 1e-9);
  const d1 = M.calc(200, 200, 6, true, 1);
  assert.strictEqual(d1.damp, true);
  near(d1.env, Math.exp(-0.16), 1e-9);
  near(d1.qNc, 1.2 * Math.exp(-0.16), 1e-9);
  assert(d1.EtnJ < 2.7 && d1.EtnJ > 2.5, 'N=1 周期总能量约 2.62 nJ');
  near(d1.EtnJ, 3.6 * Math.exp(-0.32), 1e-9);
  const dq = M.calc(200, 200, 6, true, 0.25);
  near(Math.abs(dq.iMa), 6 * Math.exp(-0.04), 1e-6);
  return 'α=0.16/周期 · N=1 时 E总=2.62 nJ（初始 3.60 nJ）';
});

test('文案联动：初始/相位解释、公式、图注与结论随工况变化', () => {
  const r = M.calc(200, 200, 6, false, 0);
  assert(M.stateText(r, false).includes('开关断开'));
  assert(M.stateText(r, true).includes('电荷量最大'));
  assert(M.stateText(M.calc(200, 200, 6, false, 0.25), true).includes('电流最大'));
  assert(M.stateText(M.calc(200, 200, 6, false, 0.125), true).includes('相互转化'));
  assert(M.formulaText(r).includes('T = 2π√(LC) = 1.257 μs'));
  assert(M.formulaText(r).includes('f = 1/T = 795.8 kHz'));
  assert(M.formulaText(r).includes('λ = c/f = 377.0 m'));
  assert(M.formulaText(r).includes('Q₀ = C·U₀ = 1.20 nC'));
  assert(M.formulaText(r).includes('Imax = Q₀ω = 6.0 mA'));
  assert(M.captionText(r).includes('L=200 μH') && M.captionText(r).includes('C=200 pF') && M.captionText(r).includes('无阻尼'));
  assert(M.captionText(r).includes('中波'));
  assert(M.conclusionText(r).includes('电场能转化为磁场能') && M.conclusionText(r).includes('T=2π√(LC)'));
  assert(M.conclusionText(r).includes('377.0 m') && M.conclusionText(r).includes('减小 L 或 C'));
  assert(M.conclusionText(M.calc(200, 200, 6, true, 1)).includes('总能量减小'));
  return '初始/三相相位/公式/图注/结论全部联动';
});

test('记录体：写入记录本 + 全真数据桥（phy-osc / phy / elec）', () => {
  const rec = M.recordOf(M.calc(200, 200, 6, false, 0));
  assert.strictEqual(rec.lab, '物理');
  assert(rec.experiment.includes('电磁振荡 · 电磁波'));
  assert(rec.experiment.includes('795.8 kHz'));
  assert(rec.summary.includes('L=200 μH') && rec.summary.includes('C=200 pF') && rec.summary.includes('U₀=6 V'));
  assert(rec.summary.includes('T=1.257 μs') && rec.summary.includes('λ=377.0 m') && rec.summary.includes('Imax=6.0 mA'));
  assert.strictEqual(rec.bridge.source, 'phy-osc');
  assert.strictEqual(rec.bridge.subject, 'phy');
  assert.strictEqual(rec.bridge.stationId, 'elec');
  assert.strictEqual(rec.bridge.experiment, rec.experiment);
  assert.strictEqual(rec.summary, rec.bridge.summary);
  return 'source=phy-osc, subject=phy, station=elec';
});

test('测量表与 CSV：11 列、默认行与有阻尼行', () => {
  const t1 = M.trialOf(M.calc(200, 200, 6, false, 0), 1);
  const t2 = M.trialOf(M.calc(200, 200, 6, true, 1), 2);
  const lines = M.csvOf([t1, t2]);
  assert.strictEqual(lines[0], '次数,电感L/μH,电容C/pF,初始电压U₀/V,阻尼,周期T/μs,频率f/kHz,真空波长λ/m,最大电流Imax/mA,初始能量E₀/nJ,相位状态');
  assert.strictEqual(lines[1], '1,200,200,6,无阻尼,1.257,795.8,377,6.0,3.60,电荷最大');
  assert.strictEqual(lines[2], '2,200,200,6,有阻尼,1.257,795.8,377,6.0,3.60,电荷最大');
  return '2 行 CSV + 11 列表头通过';
});

test('非法参数与相位缺省', () => {
  assert.strictEqual(M.calc(0, 200, 6, false, 0), null);
  assert.strictEqual(M.calc(200, 0, 6, false, 0), null);
  assert.strictEqual(M.calc(200, 200, 0, false, 0), null);
  assert.strictEqual(M.calc(NaN, 200, 6, false, 0), null);
  const miss = M.calc(200, 200, 6, false);
  near(miss.qNc, 1.2, 1e-9);
  near(M.calc(200, 200, 6, false, -0.5).Tus, 1.256637061, 1e-6);
  return '4 个非法参数拦截 + 相位缺省 0 / 负相位归 0';
});

test('物理页接线：页签/容器/控件/速查表/脚本顺序/切换钩子', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="osc"') && html.includes('id="phy-osc"'));
  assert(html.indexOf('data-phy="osc"') > html.indexOf('data-phy="transformer"') && html.indexOf('data-phy="osc"') < html.indexOf('data-phy="problem"'));
  assert(html.includes('id="ocCanvas"') && html.includes('id="ocRun"') && html.includes('id="ocReset"') && html.includes('id="ocSave"'));
  assert(html.includes('id="ocL" min="10" max="500" step="10" value="200"'));
  assert(html.includes('id="ocC" min="20" max="1000" step="20" value="200"'));
  assert(html.includes('id="ocU0" min="1" max="10" step="1" value="6"'));
  assert(html.includes('id="ocDamp"'));
  assert(html.includes('id="ocMT"') && html.includes('id="ocMF"') && html.includes('id="ocMLambda"') && html.includes('id="ocMImax"'));
  assert(html.includes('id="ocMQ"') && html.includes('id="ocMI"') && html.includes('id="ocMEC"') && html.includes('id="ocMEL"') && html.includes('id="ocMET"'));
  assert(html.includes('id="ocRecord"') && html.includes('id="ocCsv"') && html.includes('id="ocRows"') && html.includes('id="ocCount"'));
  assert(html.includes('data-osc-row="qmax"') && html.includes('data-osc-row="imax"') && html.includes('data-osc-row="exchange"'));
  assert(html.includes('id="ocFormula"') && html.includes('id="ocConclusion"') && html.includes('id="ocCaption"') && html.includes('id="ocSaveMsg"') && html.includes('id="ocWarn"'));
  assert(html.includes('href="全真实验室.html#station-elec"'));
  assert(html.includes('href="phy-osc.css"'));
  assert(html.indexOf('src="phy-osc.js"') > html.indexOf('src="phy-lenz.js"') && html.indexOf('src="phy-osc.js"') < html.indexOf('src="phy-basics.js"'));
  assert(basics.includes("$('#phy-osc').style.display=which==='osc'"));
  assert(basics.includes("which==='osc' && window.PhyOsc") && basics.includes('window.PhyOsc.onShow()'));
  assert(basics.includes("which!=='osc' && window.PhyOsc && window.PhyOsc.onHide"));
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  assert(v2.includes("osc:['x2'") && v2.includes('第四章 电磁振荡与电磁波'));
  return 'tab + canvas + 4 控件 + 9 指标 + 3 行速查 + 深链 + 脚本顺序 + 课本书签';
});

test('联动登记：数据桥 / 单位配方 / 视图路由 / 契约 support+suite / 行数 ≤800', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const units = require(path.join(LAB, 'lab-units.js'));
  const view = fs.readFileSync(path.join(LAB, 'lab-units-view.js'), 'utf8');
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-osc');
  assert(sup && sup.api === 'PhyOsc' && sup.source === 'phy-osc.js' && sup.style === 'phy-osc.css' && sup.kind === 'support');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-osc.cjs');
  assert(bridge.includes("'phy-osc': '电磁振荡'") && bridge.includes("'phy-osc': '#a78bfa'") && bridge.includes('物理演示.html#osc'));
  assert(bridge.includes("var VERSION = '1.22.0'"));
  assert.strictEqual(units.version, '1.17.0');
  assert.strictEqual(units.unitsOf('phy').length,  50);
  assert.strictEqual(units.recipesOf('phy').length,  20);
  assert(units.unitById('phy-capacitor') && units.unitById('phy-inductor'));
  const recipe = units.recipeById('phy-osc');
  assert(recipe && recipe.linkTab === 'osc' && recipe.name.includes('电磁振荡'));
  assert.strictEqual(recipe.slots.length, 4);
  assert(units.match('phy-osc', { 'phy-capacitor': 1, 'phy-inductor': 1, 'phy-switch': 1, 'phy-wire': 2 }).ok);
  assert(view.includes("VERSION = '1.15.0'") && view.includes("recipe.linkTab==='osc'"));
  const lines = fs.readFileSync(path.join(LAB, 'phy-osc.js'), 'utf8').split(/\r?\n/).length;
  assert(lines <= 800, 'phy-osc.js 行数 ' + lines);
  return sup.id + ' / ' + sup.suite + ' / 物理 47 单位 19 配方 / ' + lines + ' 行';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
