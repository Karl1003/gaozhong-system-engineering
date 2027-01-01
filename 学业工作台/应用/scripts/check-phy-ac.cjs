const fs = require('fs');
const path = require('path');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-ac.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);

test('v1.1 版本、默认参数与范围', () => {
  assert.strictEqual(M.VERSION, '1.1.0');
  assert.deepStrictEqual(M.DEFAULT, { N: 100, B: 0.5, S: 200, f: 50, angle: 0, R: 20 });
  assert.strictEqual(M.RANGE.NMin, 50);
  assert.strictEqual(M.RANGE.NMax, 200);
  assert.strictEqual(M.RANGE.BMax, 1);
  assert.strictEqual(M.RANGE.SMax, 400);
  assert.strictEqual(M.RANGE.fMax, 60);
  assert.strictEqual(M.RANGE.angleMax, 360);
  assert.strictEqual(M.RANGE.RMin, 10);
  assert.strictEqual(M.RANGE.RMax, 100);
  assert(typeof M.calc === 'function' && typeof M.series === 'function');
  return '1.1.0 · 100匝/0.5T/200cm²/50Hz/θ=0°/R=20Ω';
});

test('默认工况：Em≈314.2 V、E≈222.1 V、I≈11.1 A、P≈2467.4 W、T=0.020 s、Φm=0.0100 Wb', () => {
  const r = M.calc(100, 0.5, 200, 50, 0);
  assert(r);
  near(r.omega, 314.159265, 1e-4);
  near(r.Em, 314.159265, 1e-3);
  near(r.Erms, 222.144015, 1.5e-3);
  near(r.period, 0.02, 1e-12);
  near(r.PhiMax, 0.01, 1e-12);
  near(r.Irms, 11.107207, 1e-4);
  near(r.P, 2467.4011, 1e-2);
  assert.strictEqual(r.R, 20);
  assert.strictEqual(r.posCode, 'neutral');
  assert.strictEqual(r.posLabel, '中性面');
  near(r.e, 0, 1e-9);
  near(r.phi, 0.01, 1e-12);
  near(r.pInst, 0, 1e-9);
  return 'Em=314.2 · E=222.1 · I=11.1 · P=2467.4 · T=0.020 · Φm=0.0100';
});

test('中性面 / 峰值位置 / 一般位置与 e=Em·sinθ、Φ=Φm·cosθ', () => {
  const n = M.calc(100, 0.5, 200, 50, 0);
  const p = M.calc(100, 0.5, 200, 50, 90);
  const p2 = M.calc(100, 0.5, 200, 50, 270);
  const g = M.calc(100, 0.5, 200, 50, 30);
  assert.strictEqual(p.posCode, 'peak'); near(p.e, p.Em, 1e-9); near(p.phi, 0, 1e-12);
  assert.strictEqual(p2.posCode, 'peak'); near(p2.e, -p2.Em, 1e-9); near(p2.phi, 0, 1e-12);
  assert.strictEqual(g.posCode, 'general'); near(g.e, g.Em * 0.5, 1e-9); near(g.phi, g.PhiMax * Math.cos(Math.PI / 6), 1e-12);
  assert.strictEqual(M.calc(100, 0.5, 200, 50, 180).posCode, 'neutral');
  assert.strictEqual(M.calc(100, 0.5, 200, 50, 360).angleDeg, 0);
  assert.strictEqual(M.calc(100, 0.5, 200, 50, -30).angleDeg, 330);
  return 'θ=0/90/180/270/30/360/-30 全部通过';
});

test('峰值与 N、B、S、f 成正比；有效值 E=Em/√2；周期 T=1/f', () => {
  const base = M.calc(100, 0.5, 200, 50, 0);
  const n2 = M.calc(200, 0.5, 200, 50, 0);
  const b2 = M.calc(100, 1.0, 200, 50, 0);
  const s2 = M.calc(100, 0.5, 400, 50, 0);
  const f2 = M.calc(100, 0.5, 200, 100, 0);
  near(n2.Em, base.Em * 2, 1e-9);
  near(b2.Em, base.Em * 2, 1e-9);
  near(s2.Em, base.Em * 2, 1e-9);
  near(f2.Em, base.Em * 2, 1e-9);
  near(base.Erms, base.Em / Math.SQRT2, 1e-9);
  near(f2.period, base.period / 2, 1e-12);
  const s = M.series(100, 0.5,200, 50, 5);
  assert.strictEqual(s.length, 5);
  near(s[0].e, 0, 1e-9); near(s[2].e, 0, 1e-9); near(s[4].e, 0, 1e-9);
  near(s[1].e, base.Em, 1e-6);
  return 'N/B/S/f 加倍 Em 加倍 · E=Em/√2 · T=1/f';
});

test('负载电阻与功率：I=E/R、P=E²/R、瞬时功率 p=e²/R 随 R 与 θ 变化', () => {
  const base = M.calc(100, 0.5, 200, 50, 0, 20);
  const r10 = M.calc(100, 0.5, 200, 50, 0, 10);
  const r50 = M.calc(100, 0.5, 200, 50, 0, 50);
  near(r10.Irms, base.Irms * 2, 1e-9);
  near(r10.P, base.P * 2, 1e-9);
  near(r50.Irms, base.Irms / 2.5, 1e-9);
  near(r50.P, base.P / 2.5, 1e-9);
  const peak = M.calc(100, 0.5, 200, 50, 90, 20);
  near(peak.pInst, peak.e * peak.e / 20, 1e-9);
  near(peak.iInst, peak.e / 20, 1e-9);
  assert(Math.abs(peak.pInst - 2 * peak.P) < 1e-3, '峰值处 p=2P');
  assert.strictEqual(M.calc(100, 0.5, 200, 50, 0, 0), null);
  assert.strictEqual(M.calc(100, 0.5, 200, 50, 0, -5), null);
  return 'R 减半 I 加倍 P 变为 2 倍；θ=90° 时 p=2P';
});

test('非法参数返回 null', () => {
  assert.strictEqual(M.calc(0, 0.5, 200, 50, 0), null);
  assert.strictEqual(M.calc(100, -0.5, 200, 50, 0), null);
  assert.strictEqual(M.calc(100, 0.5, 0, 50, 0), null);
  assert.strictEqual(M.calc(100, 0.5, 200, 0, 0), null);
  assert.strictEqual(M.calc(100, 0.5, 200, 50, NaN).angleDeg, 0);
  assert.strictEqual(M.calc(NaN, 0.5, 200, 50, 0), null);
  assert.strictEqual(M.instantAt(null, 0), null);
  return '5 个非法参数拦截 + instantAt(null)';
});

test('文案：结论/公式/图注/位置/峰值有效值对比随工况变化', () => {
  const r = M.calc(100, 0.5, 200, 50, 30);
  const c = M.conclusionText(r);
  assert(c.includes('Em = NBSω = 314.2 V'));
  assert(c.includes('E = Em/√2 = 222.1 V'));
  assert(c.includes('θ = 30°'));
  assert(c.includes('e = Em·sin θ = 157.1 V'));
  assert(c.includes('I = E/R = 11.1 A'));
  assert(c.includes('P = E²/R = 2467.4 W'));
  assert(M.formulaText(r).includes('Em = NBSω = 314.2 V'));
  assert(M.formulaText(r).includes('P = E²/R = 2467.4 W'));
  assert(M.captionText(r).includes('N=100 匝 / B=0.5 T / S=200 cm² / f=50 Hz'.replace(/ \/ /g, ' · ')));
  assert(M.captionText(r).includes('R=20 Ω'));
  assert(M.captionText(r).includes('θ=30°（一般位置）'));
  const z = M.calc(100, 0.5, 200, 50, 0);
  assert(M.positionText(z).includes('中性面'));
  assert(M.positionText(z).includes('e = 0'));
  const p = M.calc(100, 0.5, 200, 50, 90);
  assert(M.positionText(p).includes('峰值位置'));
  assert(M.comparePeakText(r).includes('与 N、B、S、f 成正比'));
  assert(M.compareRmsText(r).includes('0.707'));
  assert(M.comparePowerText(p).includes('P = E²/R = 2467.4 W'));
  assert(M.comparePowerText(p).includes('p = e²/R = 4934.8 W'));
  assert(M.comparePowerText(p).includes('2 倍频率脉动'));
  return '文本与角度/参数/电阻功率联动完整';
});

test('记录体：写入记录本 + 全真数据桥（phy-ac / phy / elec）', () => {
  const rec = M.recordOf(M.calc(100, 0.5, 200, 50, 0));
  assert.strictEqual(rec.lab, '物理');
  assert.strictEqual(rec.experiment, '交变电流 · 交流发电机（f=50 Hz）');
  assert(rec.summary.includes('Em=314.2 V'));
  assert(rec.summary.includes('E=222.1 V'));
  assert(rec.summary.includes('R=20 Ω'));
  assert(rec.summary.includes('I=11.1 A'));
  assert(rec.summary.includes('P=2467.4 W'));
  assert(rec.summary.includes('θ=0° 时 e=0.0 V、Φ=0.0100 Wb'));
  assert.strictEqual(rec.bridge.source, 'phy-ac');
  assert.strictEqual(rec.bridge.subject, 'phy');
  assert.strictEqual(rec.bridge.stationId, 'elec');
  assert.strictEqual(rec.bridge.experiment, rec.experiment);
  return 'source=phy-ac, station=elec';
});

test('测量表与 CSV：表头与两行数据（θ=0° 与 θ=90°，含 R/I/P）', () => {
  const t1 = M.trialOf(M.calc(100, 0.5, 200, 50, 0), 1);
  const t2 = M.trialOf(M.calc(100, 0.5, 200, 50, 90), 2);
  const lines = M.csvOf([t1, t2]);
  assert.strictEqual(lines[0], '次数,匝数N,磁感应强度B/T,面积S/cm²,频率f/Hz,转角θ/°,峰值Em/V,有效值E/V,瞬时电动势e/V,磁通Φ/Wb,负载电阻R/Ω,有效电流I/A,平均功率P/W');
  assert.strictEqual(lines[1], '1,100,0.5,200,50,0,314.2,222.1,0.0,0.0100,20,11.1,2467.4');
  assert.strictEqual(lines[2], '2,100,0.5,200,50,90,314.2,222.1,314.2,0.0000,20,11.1,2467.4');
  return '2 行 CSV + 13 列表头通过';
});

test('物理页接线：页签/容器/控件/深链/脚本顺序/切换钩子', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="ac"') && html.includes('id="phy-ac"'));
  assert(html.indexOf('data-phy="ac"') > html.indexOf('data-phy="em"') && html.indexOf('data-phy="ac"') < html.indexOf('data-phy="transformer"'));
  assert(html.includes('id="acCanvas"') && html.includes('id="acRun"') && html.includes('id="acReset"') && html.includes('id="acSave"'));
  assert(html.includes('id="acN"') && html.includes('id="acB"') && html.includes('id="acS"') && html.includes('id="acF"') && html.includes('id="acR"') && html.includes('id="acAngle"'));
  assert(html.includes('id="acNVal"') && html.includes('id="acBVal"') && html.includes('id="acSVal"') && html.includes('id="acFVal"') && html.includes('id="acRVal"') && html.includes('id="acAngleVal"') && html.includes('id="acPos"'));
  assert(html.includes('id="acRecord"') && html.includes('id="acCsv"') && html.includes('id="acRows"') && html.includes('id="acCount"'));
  assert(html.includes('id="acMEm"') && html.includes('id="acMErms"') && html.includes('id="acME"') && html.includes('id="acMPhi"'));
  assert(html.includes('id="acMT"') && html.includes('id="acMF"') && html.includes('id="acMPhiMax"') && html.includes('id="acMI"') && html.includes('id="acMP"'));
  assert(html.includes('id="acCmpPeak"') && html.includes('id="acCmpRms"') && html.includes('id="acCmpPower"'));
  assert(html.includes('id="acFormula"') && html.includes('id="acConclusion"') && html.includes('id="acCaption"') && html.includes('id="acSaveMsg"') && html.includes('id="acWarn"'));
  assert(html.includes('min="50" max="200" step="10" value="100"'));
  assert(html.includes('min="0.1" max="1" step="0.1" value="0.5"'));
  assert(html.includes('min="50" max="400" step="50" value="200"'));
  assert(html.includes('min="10" max="60" step="5" value="50"'));
  assert(html.includes('min="10" max="100" step="5" value="20"'));
  assert(html.includes('min="0" max="360" step="5" value="0"'));
  assert(html.includes('href="全真实验室.html#station-elec"'));
  assert(html.includes('href="phy-ac.css"'));
  assert(html.indexOf('src="phy-ac.js"') > 0 && html.indexOf('src="phy-ac.js"') < html.indexOf('src="phy-basics.js"'));
  assert(basics.includes("$('#phy-ac').style.display=which==='ac'"));
  assert(basics.includes("which==='ac' && window.PhyAC") && basics.includes('window.PhyAC.onShow()'));
  assert(basics.includes("which!=='ac' && window.PhyAC && window.PhyAC.onHide"));
  assert(html.includes('拖动线圈') && html.includes('负载电阻 R'));
  return 'tab + canvas + 6 sliders + 9 metrics + 3 compare rows + deep link + script order';
});

test('契约：support 与测试套件登记、文件行数 ≤800', () => {
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-ac');
  assert(sup && sup.api === 'PhyAC' && sup.source === 'phy-ac.js' && sup.style === 'phy-ac.css');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-ac.cjs');
  const lines = fs.readFileSync(path.join(LAB, 'phy-ac.js'), 'utf8').split(/\r?\n/).length;
  assert(lines <= 800, 'phy-ac.js 行数 ' + lines);
  return sup.id + ' / ' + sup.suite + ' / ' + lines + ' 行';
});

test('联动登记：数据桥标签/配色/回跳、units 配方、课本分组、LABS 教练', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  const coach = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');
  const units = require(path.join(LAB, 'lab-units.js'));
  assert(bridge.includes("'phy-ac': '交变电流'"), 'SOURCE_LABELS 缺 phy-ac');
  assert(bridge.includes("'phy-ac': '#22d3ee'"), 'SOURCE_COLORS 缺 phy-ac');
  assert(bridge.includes('物理演示.html#ac'), '终端回跳缺 #ac');
  const recipe = units.recipeById('phy-ac');
  assert(recipe && recipe.linkTab === 'ac', 'units 配方缺 phy-ac 或 linkTab≠ac');
  assert(/\bac:\['x2','交变电流','第三章 交变电流 · 交流发电机'\]/.test(v2), '课本分组缺 ac');
  assert(coach.includes("'phy:ac':{name:'交变电流 · 交流发电机',host:'#phy-ac .canvas-wrap'}"), 'LABS 缺 phy:ac');
  return 'bridge + units linkTab=ac + BOOK x2 + LABS host';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
