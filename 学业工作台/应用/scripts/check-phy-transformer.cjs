const fs = require('fs');
const path = require('path');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-transformer.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);

test('v1.0 版本、默认参数与范围', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { n1: 100, n2: 1000, u1: 220, p: 50, r: 10 });
  assert.strictEqual(M.RANGE.n1Min, 100);
  assert.strictEqual(M.RANGE.n2Max, 2000);
  assert.strictEqual(M.RANGE.pMax, 100);
  assert.strictEqual(M.RANGE.rMax, 20);
  assert(typeof M.calc === 'function' && typeof M.contrastOf === 'function');
  return '1.0.0 · 100/1000/220V/50kW/10Ω';
});

test('匝数比化简与升压/降压/等压判定', () => {
  assert.strictEqual(M.ratioText(100, 1000), '1:10');
  assert.strictEqual(M.ratioText(100, 250), '2:5');
  assert.strictEqual(M.ratioText(400, 1000), '2:5');
  assert.strictEqual(M.ratioText(100, 100), '1:1');
  assert.strictEqual(M.levelCode(100, 1000), 'stepUp');
  assert.strictEqual(M.levelCode(1000, 100), 'stepDown');
  assert.strictEqual(M.levelCode(100, 100), 'isolate');
  const up = M.transformerCalc(100, 1000, 220);
  assert.strictEqual(up.level, '升压'); assert.strictEqual(up.ratioText, '1:10'); near(up.u2, 2200, 1e-9);
  const down = M.transformerCalc(1000, 100, 220);
  assert.strictEqual(down.level, '降压'); near(down.u2, 22, 1e-9);
  const iso = M.transformerCalc(100, 100, 220);
  assert.strictEqual(iso.level, '等压'); near(iso.u2, 220, 1e-9);
  return '1:10 / 2:5 / 1:1 · 升压降压等压';
});

test('默认工况：U₂=2200 V、I≈22.73 A、P损≈5.17 kW、η≈89.7%', () => {
  const r = M.calc(100, 1000, 220, 50, 10);
  assert(r && r.feasible);
  near(r.u2, 2200, 1e-9);
  near(r.i, 22.7272727, 1e-5);
  near(r.deltaU, 227.272727, 1e-3);
  near(r.pLossKw, 5.165289, 1e-4);
  near(r.uUse, 1972.727273, 1e-3);
  near(r.pUseKw, 44.834711, 1e-4);
  near(r.efficiencyPct, 89.669421, 1e-3);
  near(r.lossPct, 10.330579, 1e-3);
  assert.strictEqual(r.level, '升压'); assert.strictEqual(r.ratioText, '1:10');
  return 'u2=2200 · i=22.73 · loss=5.17kW · eff=89.7%';
});

test('高压输电对比：不升压时线损超过输送功率（不可行），升压后可行', () => {
  const high = M.calc(100, 1000, 220, 50, 10);
  const low = M.calc(100, 100, 220, 50, 10);
  assert.strictEqual(low.feasible, false);
  near(low.u2, 220, 1e-9);
  near(low.i, 227.272727, 1e-4);
  assert(low.pLossKw > 500 && low.pLossKw > low.pKw);
  assert(low.uUse < 0 && low.pUseKw < 0);
  const c = M.contrastOf(high);
  assert.strictEqual(c.low.feasible, false);
  assert.strictEqual(c.current.feasible, true);
  assert(high.pLossKw < low.pLossKw / 50, '升压到 10 倍后线损应显著降低');
  return 'low loss=' + low.pLossKw.toFixed(1) + 'kW（不可行） · high loss=' + high.pLossKw.toFixed(2) + 'kW';
});

test('降压/等压与线性关系：P 加倍电流加倍线损四倍；R 加倍线损加倍；n₂ 加倍电流减半', () => {
  const base = M.calc(100, 1000, 220, 20, 5);
  const p2 = M.calc(100, 1000, 220, 40, 5);
  const r2 = M.calc(100, 1000, 220, 20, 10);
  const n2 = M.calc(100, 2000, 220, 20, 5);
  near(p2.i, base.i * 2, 1e-6);
  near(p2.pLossKw, base.pLossKw * 4, 1e-6);
  near(r2.pLossKw, base.pLossKw * 2, 1e-6);
  near(n2.i, base.i / 2, 1e-6);
  near(n2.pLossKw, base.pLossKw / 4, 1e-6);
  const down = M.calc(1000, 100, 220, 1, 1);
  assert.strictEqual(down.level, '降压'); near(down.u2, 22, 1e-9);
  const iso = M.calc(100, 100, 220, 10, 1);
  assert.strictEqual(iso.level, '等压'); assert.strictEqual(iso.feasible, true);
  return 'P²/R/n₂ 关系 + 降压/等压通过';
});

test('非法参数返回 null', () => {
  assert.strictEqual(M.calc(0, 1000, 220, 50, 10), null);
  assert.strictEqual(M.calc(100, -1, 220, 50, 10), null);
  assert.strictEqual(M.calc(100, 1000, 0, 50, 10), null);
  assert.strictEqual(M.calc(100, 1000, 220, 0, 10), null);
  assert.strictEqual(M.calc(100, 1000, 220, 50, -5), null);
  assert.strictEqual(M.calc(100, 1000, 220, 50, NaN), null);
  assert.strictEqual(M.transformerCalc(0, 100, 220), null);
  return '7 个非法输入拦截';
});

test('文案：结论/公式/图注/告警/对比均随工况变化', () => {
  const r = M.calc(100, 1000, 220, 50, 10);
  const c = M.conclusionText(r);
  assert(c.includes('U₁/U₂ = n₁/n₂ = 1:10'));
  assert(c.includes('U₂ = 2200.0 V'));
  assert(c.includes('输电效率 η = P用/P = 89.7%'));
  assert(c.includes('提高输电电压可减小输送电流'));
  const f = M.formulaText(r);
  assert(f.includes('U₂ = U₁·n₂/n₁ = 2200.0 V'));
  assert(f.includes('P损 = I²R线 = 5.17 kW'));
  assert(f.includes('η = 1 − P损/P = 89.7%'));
  assert(M.captionText(r).includes('n₁=100 匝 / n₂=1000 匝（升压 1:10）'));
  assert(M.warningText(r).includes('高压输电'));
  const low = M.contrastOf(r).low;
  assert(M.conclusionText(low).includes('无法正常输电'));
  assert(M.formulaText(low).includes('供电不足'));
  assert(M.warningText(low).includes('线损过大'));
  assert(M.compareLowText(low).includes('不可行'));
  assert(M.compareHighText(r).includes('当前 升压 1:10'));
  return '文本与工况联动完整';
});

test('记录体：写入记录本 + 全真数据桥（phy-transformer / phy / elec）', () => {
  const rec = M.recordOf(M.calc(100, 1000, 220, 50, 10));
  assert.strictEqual(rec.lab, '物理');
  assert.strictEqual(rec.experiment, '变压器与输电 · 升压 1:10');
  assert(rec.summary.includes('n₁:n₂=1:10'));
  assert(rec.summary.includes('U₂=2200.0 V'));
  assert(rec.summary.includes('I=22.73 A'));
  assert(rec.summary.includes('P损=5.17 kW'));
  assert(rec.summary.includes('η=89.7%'));
  assert.strictEqual(rec.bridge.source, 'phy-transformer');
  assert.strictEqual(rec.bridge.subject, 'phy');
  assert.strictEqual(rec.bridge.stationId, 'elec');
  assert.strictEqual(rec.bridge.experiment, rec.experiment);
  return 'source=phy-transformer, station=elec';
});

test('测量表与 CSV：表头、两行数据、不可行工况标记', () => {
  const t1 = M.trialOf(M.calc(100, 1000, 220, 50, 10), 1);
  const t2 = M.trialOf(M.calc(100, 100, 220, 50, 10), 2);
  const lines = M.csvOf([t1, t2]);
  assert.strictEqual(lines[0], '次数,原线圈n1,副线圈n2,匝数比,类型,输入U1/V,输出U2/V,输送功率kW,输送电流A,线损kW,用户电压V,效率%');
  assert(lines[1] === '1,100,1000,1:10,升压,220,2200.0,50,22.73,5.17,1972.7,89.7');
  assert(lines[2].startsWith('2,100,100,1:1,等压,220,220.0,50,227.27,516.53'));
  assert.strictEqual(t2.feasible, false);
  return '2 行 CSV + 表头 + 不可行标记通过';
});

test('物理页接线：页签/容器/控件/深链/脚本顺序/切换钩子', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="transformer"') && html.includes('id="phy-transformer"'));
  assert(html.includes('id="tfCanvas"') && html.includes('id="tfRun"') && html.includes('id="tfReset"') && html.includes('id="tfSave"'));
  assert(html.includes('id="tfN1"') && html.includes('id="tfN2"') && html.includes('id="tfU1"') && html.includes('id="tfP"') && html.includes('id="tfR"'));
  assert(html.includes('id="tfN1Val"') && html.includes('id="tfN2Val"') && html.includes('id="tfU1Val"') && html.includes('id="tfPVal"') && html.includes('id="tfRVal"') && html.includes('id="tfCase"'));
  assert(html.includes('id="tfRecord"') && html.includes('id="tfCsv"') && html.includes('id="tfRows"') && html.includes('id="tfCount"'));
  assert(html.includes('id="tfMU2"') && html.includes('id="tfMI"') && html.includes('id="tfMLoss"') && html.includes('id="tfMEff"'));
  assert(html.includes('id="tfMUse"') && html.includes('id="tfMPUse"') && html.includes('id="tfMDeltaU"'));
  assert(html.includes('id="tfCompareLow"') && html.includes('id="tfCompareHigh"'));
  assert(html.includes('id="tfFormula"') && html.includes('id="tfConclusion"') && html.includes('id="tfCaption"') && html.includes('id="tfSaveMsg"') && html.includes('id="tfWarn"'));
  assert(html.includes('min="100" max="1000" step="50" value="100"'));
  assert(html.includes('min="100" max="2000" step="50" value="1000"'));
  assert(html.includes('min="10" max="100" step="5" value="50"'));
  assert(html.includes('min="1" max="20" step="1" value="10"'));
  assert(html.includes('href="全真实验室.html#station-elec"'));
  assert(html.includes('href="phy-transformer.css"'));
  assert(html.indexOf('src="phy-transformer.js"') > 0 && html.indexOf('src="phy-transformer.js"') < html.indexOf('src="phy-basics.js"'));
  assert(basics.includes("$('#phy-transformer').style.display=which==='transformer'"));
  assert(basics.includes("which==='transformer' && window.PhyTransformer") && basics.includes('window.PhyTransformer.onShow()'));
  assert(basics.includes("which!=='transformer' && window.PhyTransformer && window.PhyTransformer.onHide"));
  return 'tab + canvas + 5 sliders + 7 metrics + compare + deep link + script order';
});

test('契约：support 与测试套件登记、文件行数 ≤800', () => {
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-transformer');
  assert(sup && sup.api === 'PhyTransformer' && sup.source === 'phy-transformer.js' && sup.style === 'phy-transformer.css');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-transformer.cjs');
  const lines = fs.readFileSync(path.join(LAB, 'phy-transformer.js'), 'utf8').split(/\r?\n/).length;
  assert(lines <= 800, 'phy-transformer.js 行数 ' + lines);
  return sup.id + ' / ' + sup.suite + ' / ' + lines + ' 行';
});

test('联动登记：数据桥标签/配色/回跳、课本分组、LABS 教练（units 无 transformer 配方为既有口径）', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  const coach = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');
  assert(bridge.includes("'phy-transformer': '变压器与输电'"), 'SOURCE_LABELS 缺 phy-transformer');
  assert(bridge.includes("'phy-transformer': '#f59e0b'"), 'SOURCE_COLORS 缺 phy-transformer');
  assert(bridge.includes('物理演示.html#transformer'), '终端回跳缺 #transformer');
  assert(/\btransformer:\['x2','交变电流','第三章 交变电流 · 变压器与远距离输电'\]/.test(v2), '课本分组缺 transformer');
  assert(coach.includes("'phy:transformer':{name:'变压器与远距离输电',host:'#phy-transformer .canvas-wrap'}"), 'LABS 缺 phy:transformer');
  return 'bridge + BOOK x2 + LABS host';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
