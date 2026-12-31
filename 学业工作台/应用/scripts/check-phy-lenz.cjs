const fs = require('fs');
const path = require('path');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-lenz.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);

test('v1.0 版本、默认参数、范围与 API', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { pole: 'N', mode: 'approach', turns: 200, speed: 12, x: -30, closed: true });
  assert.strictEqual(M.RANGE.xMin, -42);
  assert.strictEqual(M.RANGE.xMax, -7);
  assert.strictEqual(M.RANGE.turnsMax, 300);
  assert.strictEqual(M.RANGE.speedMax, 18);
  assert.strictEqual(M.PHI0, 0.02);
  assert(typeof M.calc === 'function' && typeof M.csvOf === 'function' && typeof M.fluxMagnitude === 'function');
  return '1.0.0 · N 极靠近 / N=200 匝 / v=12 cm/s / x=-30 cm / 闭合';
});

test('磁通模型：Φ(x)=Φ₀·e^(−x²/W²)，近线圈磁通大、远处趋近 0', () => {
  near(M.fluxMagnitude(0), 0.02, 1e-12);
  near(M.fluxMagnitude(-30), 0.02 * Math.exp(-2.25), 1e-12);
  assert(M.fluxMagnitude(-7) > M.fluxMagnitude(-20) && M.fluxMagnitude(-20) > M.fluxMagnitude(-40));
  near(M.dMagnitudeDx(-30), M.fluxMagnitude(-30) * (60 / 400), 1e-9);
  assert(M.dMagnitudeDx(-30) > 0 && M.dMagnitudeDx(-7) > 0);
  return 'Φ(−30)=0.002108 Wb · Φ(−7)=0.0177 Wb';
});

test('默认工况（N 极靠近）：磁通增大、E≈0.76 V、感应电流逆时针、指针左偏', () => {
  const r = M.calc('N', -30, 200, 12, true);
  assert(r);
  near(r.phi, 0.002107984491, 1e-9);
  near(r.dPhiDt, 0.003794337, 1e-6);
  near(r.emfAbs, 0.7588744, 1e-4);
  assert.strictEqual(r.trend, 'up');
  assert.strictEqual(r.trendLabel, '磁通量增大');
  assert.strictEqual(r.indCode, 'ccw');
  assert.strictEqual(r.indLabel, '逆时针');
  assert(r.pointer < 0, '指针左偏');
  assert.strictEqual(r.ruleCode, 'N-in');
  near(r.emfSigned, -0.7588744, 1e-4);
  return 'E=0.76 V · N-in · 逆时针 · 左偏';
});

test('楞次定律四向规则：N 靠近逆 / N 远离顺 / S 靠近顺 / S 远离逆', () => {
  const ni = M.calc('N', -30, 200, 12, true);
  const no = M.calc('N', -30, 200, -12, true);
  const si = M.calc('S', -30, 200, 12, true);
  const so = M.calc('S', -30, 200, -12, true);
  assert.strictEqual(ni.indCode, 'ccw'); assert.strictEqual(ni.ruleCode, 'N-in'); assert(ni.pointer < 0);
  assert.strictEqual(no.indCode, 'cw'); assert.strictEqual(no.ruleCode, 'N-out'); assert(no.pointer > 0);
  assert.strictEqual(si.indCode, 'cw'); assert.strictEqual(si.ruleCode, 'S-in'); assert(si.pointer > 0);
  assert.strictEqual(so.indCode, 'ccw'); assert.strictEqual(so.ruleCode, 'S-out'); assert(so.pointer < 0);
  assert.strictEqual(ni.trend, 'up'); assert.strictEqual(no.trend, 'down'); assert.strictEqual(si.trend, 'up'); assert.strictEqual(so.trend, 'down');
  assert(si.phi < 0 && so.phi < 0, 'S 极磁通方向为负');
  near(ni.emfAbs, si.emfAbs, 1e-9);
  near(no.emfAbs, so.emfAbs, 1e-9);
  return 'N-in 逆时针 / N-out 顺时针 / S-in 顺时针 / S-out 逆时针';
});

test('静止与断开：静止无电动势；断开有电动势但无电流、指针不偏转', () => {
  const rest = M.calc('N', -30, 200, 0, true);
  assert.strictEqual(rest.trend, 'flat');
  near(rest.emfAbs, 0, 1e-12);
  assert.strictEqual(rest.indCode, 'none');
  assert.strictEqual(rest.pointer, 0);
  assert.strictEqual(rest.ruleCode, 'rest');
  const open = M.calc('N', -30, 200, 12, false);
  near(open.emfAbs, 0.7588744, 1e-4);
  assert.strictEqual(open.trend, 'up');
  assert.strictEqual(open.indCode, 'none');
  assert.strictEqual(open.pointer, 0);
  assert.strictEqual(open.ruleCode, 'open');
  assert(M.directionText(open).includes('回路断开'));
  assert(M.directionText(open).includes('感应电动势'));
  assert(M.directionText(open).includes('没有感应电流'));
  assert(M.directionText(rest).includes('磁通量不变'));
  assert(M.directionText(M.calc('N', -30, 200, 12, true)).includes('来拒'));
  assert(M.directionText(M.calc('N', -30, 200, -12, true)).includes('去留'));
  return '静止 E=0；断开 E=0.76 V 但 I=0、不偏转';
});

test('匝数与速度成正比：N 加倍 E 加倍、v 加倍 E 加倍；磁极翻转只改方向', () => {
  const base = M.calc('N', -30, 200, 12, true);
  const n2 = M.calc('N', -30, 400, 12, true);
  const v2 = M.calc('N', -30, 200, 24, true);
  const rev = M.calc('S', -30, 200, 12, true);
  near(n2.emfAbs, base.emfAbs * 2, 1e-9);
  near(v2.emfAbs, base.emfAbs * 2, 1e-9);
  near(rev.emfAbs, base.emfAbs, 1e-9);
  assert.strictEqual(rev.indCode, 'cw');
  assert(rev.emfSigned > 0 && base.emfSigned < 0);
  const peak = M.calc('N', -14.1421, 200, 12, true);
  assert(peak.emfAbs > base.emfAbs, '靠近线圈中部 E 更大');
  return 'N/v 加倍 E 加倍；S 极翻转反向';
});

test('文案：方向解释 / 公式 / 图注 / 结论随工况变化', () => {
  const r = M.calc('N', -30, 200, 12, true);
  assert(M.directionText(r).includes('N 极靠近线圈'));
  assert(M.directionText(r).includes('增反'));
  assert(M.directionText(r).includes('逆时针'));
  assert(M.formulaText(r).includes('E = N·|ΔΦ/Δt| = 200 × 0.00379 = 0.76 V'));
  assert(M.formulaText(r).includes('增反减同'));
  assert(M.captionText(r).includes('N 极'));
  assert(M.captionText(r).includes('x=-30 cm'));
  assert(M.captionText(r).includes('N=200'));
  assert(M.captionText(r).includes('闭合回路'));
  assert(M.conclusionText(r).includes('0.76 V'));
  assert(M.conclusionText(r).includes('逆时针'));
  assert(M.conclusionText(M.calc('N', -30, 200, 12, false)).includes('没有感应电流'));
  return '方向解释/公式/图注/结论联动完整';
});

test('记录体：写入记录本 + 全真数据桥（phy-lenz / phy / elec）', () => {
  const rec = M.recordOf(M.calc('N', -30, 200, 18, true));
  assert.strictEqual(rec.lab, '物理');
  assert(rec.experiment.includes('楞次定律 · 动态磁通'));
  assert(rec.experiment.includes('N 极'));
  assert(rec.summary.includes('磁通增大'));
  assert(rec.summary.includes('N=200 匝'));
  assert(rec.summary.includes('ΔΦ/Δt='));
  assert(rec.summary.includes('|E|='));
  assert(rec.summary.includes('感应电流方向：逆时针'));
  assert.strictEqual(rec.bridge.source, 'phy-lenz');
  assert.strictEqual(rec.bridge.subject, 'phy');
  assert.strictEqual(rec.bridge.stationId, 'elec');
  assert.strictEqual(rec.bridge.experiment, rec.experiment);
  return 'source=phy-lenz, subject=phy, station=elec';
});

test('测量表与 CSV：11 列、N-in 与断开两行', () => {
  const t1 = M.trialOf(M.calc('N', -30, 200, 12, true), 1);
  const t2 = M.trialOf(M.calc('N', -30, 200, 12, false), 2);
  const lines = M.csvOf([t1, t2]);
  assert.strictEqual(lines[0], '次数,磁极,磁通变化,匝数N,位置x/cm,速度v/(cm/s),磁通Φ/Wb,ΔΦ/Δt/(Wb/s),感应电动势|E|/V,电流方向,回路');
  assert.strictEqual(lines[1], '1,N,磁通量增大,200,-30,12,0.0021,0.00379,0.76,逆时针,闭合');
  assert.strictEqual(lines[2], '2,N,磁通量增大,200,-30,12,0.0021,0.00379,0.76,无电流（断开）,断开');
  return '2 行 CSV + 11 列表头通过';
});

test('非法参数返回 null', () => {
  assert.strictEqual(M.calc('N', -30, 0, 12, true), null);
  assert.strictEqual(M.calc('N', NaN, 200, 12, true), null);
  assert.strictEqual(M.calc('N', -30, -1, 12, true), null);
  assert.strictEqual(M.calc('N', -30, 200, NaN, true).emfAbs, 0);
  return '3 个非法参数拦截 + 速度缺省按 0';
});

test('物理页接线：页签/容器/控件/方向表/深链/脚本顺序/切换钩子', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="lenz"') && html.includes('id="phy-lenz"'));
  assert(html.indexOf('data-phy="lenz"') > html.indexOf('data-phy="em"') && html.indexOf('data-phy="lenz"') < html.indexOf('data-phy="ac"'));
  assert(html.includes('id="lzCanvas"') && html.includes('id="lzRun"') && html.includes('id="lzReset"') && html.includes('id="lzSave"'));
  assert(html.includes('id="lzPole"') && html.includes('id="lzMode"') && html.includes('id="lzTurns"') && html.includes('id="lzSpeed"') && html.includes('id="lzClosed"'));
  assert(html.includes('id="lzTurnsVal"') && html.includes('id="lzSpeedVal"') && html.includes('id="lzState"'));
  assert(html.includes('id="lzMEmf"') && html.includes('id="lzMPhi"') && html.includes('id="lzMDPhi"') && html.includes('id="lzMDir"'));
  assert(html.includes('id="lzMTrend"') && html.includes('id="lzMCircuit"') && html.includes('id="lzMPointer"'));
  assert(html.includes('id="lzRecord"') && html.includes('id="lzCsv"') && html.includes('id="lzRows"') && html.includes('id="lzCount"'));
  assert(html.includes('data-lenz-row="N-in"') && html.includes('data-lenz-row="N-out"') && html.includes('data-lenz-row="S-in"') && html.includes('data-lenz-row="S-out"') && html.includes('data-lenz-row="rest"') && html.includes('data-lenz-row="open"'));
  assert(html.includes('id="lzFormula"') && html.includes('id="lzConclusion"') && html.includes('id="lzCaption"') && html.includes('id="lzSaveMsg"') && html.includes('id="lzWarn"'));
  assert(html.includes('id="lzTurns" min="50" max="300" step="25" value="200"'));
  assert(html.includes('id="lzSpeed" min="6" max="18" step="2" value="12"'));
  assert(html.includes('href="全真实验室.html#station-elec"'));
  assert(html.includes('href="phy-lenz.css"'));
  assert(html.indexOf('src="phy-lenz.js"') > 0 && html.indexOf('src="phy-lenz.js"') < html.indexOf('src="phy-basics.js"'));
  assert(basics.includes("$('#phy-lenz').style.display=which==='lenz'"));
  assert(basics.includes("which==='lenz' && window.PhyLenz") && basics.includes('window.PhyLenz.onShow()'));
  assert(basics.includes("which!=='lenz' && window.PhyLenz && window.PhyLenz.onHide"));
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  assert(v2.includes("lenz:['x2'") && v2.includes('楞次定律'));
  return 'tab + canvas + 5 控件 + 7 指标 + 6 行方向表 + 深链 + 脚本顺序 + 课本书签';
});

test('联动登记：数据桥 / 单位配方 / 契约 support+suite / 行数 ≤800', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const units = require(path.join(LAB, 'lab-units.js'));
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-lenz');
  assert(sup && sup.api === 'PhyLenz' && sup.source === 'phy-lenz.js' && sup.style === 'phy-lenz.css' && sup.kind === 'support');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-lenz.cjs');
  assert(bridge.includes("'phy-lenz': '楞次定律'") && bridge.includes('物理演示.html#lenz'));
  const recipe = units.recipeById('phy-lenz');
  assert(recipe && recipe.linkTab === 'lenz' && recipe.name.includes('楞次定律'));
  assert.strictEqual(recipe.slots.length, 5);
  assert(units.match('phy-lenz', { 'phy-magnet': 1, 'phy-coil': 1, 'phy-galvanometer': 1, 'phy-switch': 1, 'phy-wire': 3 }).ok);
  const lines = fs.readFileSync(path.join(LAB, 'phy-lenz.js'), 'utf8').split(/\r?\n/).length;
  assert(lines <= 800, 'phy-lenz.js 行数 ' + lines);
  return sup.id + ' / ' + sup.suite + ' / ' + lines + ' 行';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
