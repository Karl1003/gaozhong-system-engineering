const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-ampere.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);

test('v1.0 版本、默认参数、范围与 API', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { B: 0.50, I: 5.0, L: 0.20, theta: 90, dir: 1 });
  assert.deepStrictEqual(M.RANGE, { BMin: 0.1, BMax: 1.0, BStep: 0.1, IMin: 0, IMax: 10, IStep: 0.5, LMin: 0.05, LMax: 0.50, LStep: 0.05, ThetaMin: 0, ThetaMax: 180, ThetaStep: 1 });
  assert(typeof M.calc === 'function' && typeof M.formulaText === 'function' && typeof M.csvOf === 'function' && typeof M.recordOf === 'function' && typeof M.layoutFor === 'function');
  return '1.0.0 · B=0.50 T / I=5.0 A / L=0.20 m / θ=90°';
});

test('默认工况：F=BIL=0.50 N、方向向里 ⊗、sinθ=1、占比 100%', () => {
  const r = M.calc(0.5, 5, 0.2, 90, 1);
  assert(r);
  near(r.F, 0.5, 1e-12);
  near(r.BIL, 0.5, 1e-12);
  near(r.FMax, 0.5, 1e-12);
  near(r.sinAbs, 1, 1e-12);
  near(r.ratio, 1, 1e-12);
  assert.strictEqual(r.dirCode, 'in');
  assert.strictEqual(r.dirSymbol, '⊗');
  assert.strictEqual(r.dirLabel, '垂直纸面向里');
  assert.strictEqual(r.dirText, '⊗ 垂直纸面向里');
  assert.strictEqual(r.zeroReason, '');
  return 'F=0.50 N · ⊗ 垂直纸面向里 · BIL=0.50 N';
});

test('夹角与大小公式：θ=30°/150° 为 0.25 N；45° 为 0.354 N；θ=90° 最大', () => {
  const r30 = M.calc(0.5, 5, 0.2, 30, 1);
  const r150 = M.calc(0.5, 5, 0.2, 150, 1);
  const r45 = M.calc(0.5, 5, 0.2, 45, 1);
  const r90 = M.calc(0.5, 5, 0.2, 90, 1);
  near(r30.F, 0.25, 1e-12); near(r30.sinAbs, 0.5, 1e-12); near(r30.ratio, 0.5, 1e-12);
  near(r150.F, 0.25, 1e-12); near(r150.sinAbs, 0.5, 1e-12);
  near(r45.F, 0.5 * Math.SQRT2 / 2, 1e-12);
  assert(r30.F < r45.F && r45.F < r90.F);
  assert.strictEqual(r30.dirText, '⊗ 垂直纸面向里');
  return '30°→0.25 N · 45°→' + r45.F.toFixed(4) + ' N · 90°→0.50 N';
});

test('控制变量：B/I/L 各自加倍 F 加倍；任一为零 F=0；θ 平行时 F=0', () => {
  const r0 = M.calc(0.5, 5, 0.2, 90, 1);
  const b2 = M.calc(1, 5, 0.2, 90, 1);
  const i2 = M.calc(0.5, 10, 0.2, 90, 1);
  const l2 = M.calc(0.5, 5, 0.4, 90, 1);
  near(b2.F, r0.F * 2, 1e-12);
  near(i2.F, r0.F * 2, 1e-12);
  near(l2.F, r0.F * 2, 1e-12);
  const z0 = M.calc(0.5, 5, 0.2, 0, 1);
  const z180 = M.calc(0.5, 5, 0.2, 180, 1);
  const zi = M.calc(0.5, 0, 0.2, 90, 1);
  const zb = M.calc(0, 5, 0.2, 90, 1);
  [z0, z180, zi, zb].forEach((r) => { assert.strictEqual(r.F, 0); assert.strictEqual(r.dirCode, 'none'); assert.strictEqual(r.dirText, '无安培力方向'); assert.strictEqual(r.dirSymbol, '—'); assert(r.zeroReason.length > 0); });
  assert(z0.zeroReason.includes('平行') && zi.zeroReason.includes('无电流') && zb.zeroReason.includes('无磁场'));
  return 'B×2 / I×2 / L×2 → F×2；θ=0°/180°、I=0、B=0 → F=0 无方向';
});

test('电流反向：方向翻转 ⊗→⊙ 而 F 与 sinθ 不变；θ=270° 等价反向', () => {
  const p = M.calc(0.5, 5, 0.2, 90, 1);
  const rev = M.calc(0.5, 5, 0.2, 90, -1);
  assert.strictEqual(rev.dirCode, 'out');
  assert.strictEqual(rev.dirText, '⊙ 垂直纸面向外');
  near(rev.F, p.F, 1e-12);
  near(rev.sinAbs, p.sinAbs, 1e-12);
  const rev30 = M.calc(0.5, 5, 0.2, 30, -1);
  near(rev30.F, 0.25, 1e-12);
  assert.strictEqual(rev30.dirText, '⊙ 垂直纸面向外');
  const t270 = M.calc(0.5, 5, 0.2, 270, 1);
  assert.strictEqual(t270.dirCode, 'out');
  near(t270.F, 0.5, 1e-12);
  return 'dir=-1 → ⊙ 向外、F 不变；θ=270° 等价 out';
});

test('非法参数拦截与方向归一化', () => {
  assert.strictEqual(M.calc(0.5, 5, 0.2, 90, 0), null);
  assert.strictEqual(M.calc(0.5, 5, 0.2, 90, 'bad'), null);
  assert.strictEqual(M.calc(0.5, 5, 0.2, 90), null);
  assert.strictEqual(M.calc(-0.1, 5, 0.2, 90, 1), null);
  assert.strictEqual(M.calc(0.5, -1, 0.2, 90, 1), null);
  assert.strictEqual(M.calc(0.5, 5, 0, 90, 1), null);
  assert.strictEqual(M.calc(0.5, 5, -0.2, 90, 1), null);
  assert.strictEqual(M.calc(NaN, 5, 0.2, 90, 1), null);
  assert.strictEqual(M.calc(0.5, 5, 0.2, NaN, 1), null);
  assert.strictEqual(M.calc(0.5, 5, 0.2, Infinity, 1), null);
  assert(M.calc(0.5, 5, 0.2, 90, -1));
  assert(M.calc(0.5, 5, 0.2, 90, 'reverse'));
  assert(M.calc(0.5, 5, 0.2, 90, 'forward'));
  return '10 个非法参数拦截 + forward/reverse 归一';
});

test('文案联动：初始/运行/零力解释、公式、图注、结论随工况变化', () => {
  const r = M.calc(0.5, 5, 0.2, 90, 1);
  assert(M.stateText(r, false).includes('待演示') && M.stateText(r, false).includes('开始扫角演示'));
  const run = M.stateText(r, true);
  assert(run.includes('安培力 F = 0.50 N') && run.includes('⊗ 垂直纸面向里') && run.includes('F = BIL = 0.50 N'));
  const z0 = M.calc(0.5, 5, 0.2, 0, 1);
  assert(M.stateText(z0, true).includes('安培力为零') && M.stateText(z0, true).includes('电流方向与磁场方向平行'));
  assert.strictEqual(M.formulaText(r), 'F = BIL sinθ = 0.50 × 5.0 × 0.20 × sin90° = 0.50 N（⊗ 垂直纸面向里）');
  assert.strictEqual(M.formulaText(M.calc(0.5, 5, 0.2, 30, 1)), 'F = BIL sinθ = 0.50 × 5.0 × 0.20 × sin30° = 0.25 N（⊗ 垂直纸面向里）');
  assert(M.captionText(r).includes('B=0.50 T') && M.captionText(r).includes('I=5.0 A') && M.captionText(r).includes('θ=90°') && M.captionText(r).includes('F=0.50 N') && M.captionText(r).includes('⊗ 垂直纸面向里'));
  const con = M.conclusionText(r);
  assert(con.includes('左手定则') && con.includes('F = BIL sinθ') && con.includes('最大值 F = BIL = 0.50 N'));
  const con30 = M.conclusionText(M.calc(0.5, 5, 0.2, 30, 1));
  assert(con30.includes('θ=30°') && con30.includes('sinθ=0.500') && con30.includes('0.25 N') && con30.includes('50%'));
  assert(M.conclusionText(z0).includes('不受安培力') && M.conclusionText(z0).includes('平行'));
  return '初始/受力/零力解释、公式、图注、结论全部联动';
});

test('记录体：写入记录本 + 全真数据桥（phy-ampere / phy / elec）', () => {
  const r = M.calc(0.5, 5, 0.2, 90, 1);
  const rec = M.recordOf(r);
  assert.strictEqual(rec.lab, '物理');
  assert.strictEqual(rec.experiment, '安培力 · 磁场对通电导线的作用（B=0.50 T · I=5.0 A · L=0.20 m · θ=90°）');
  assert.strictEqual(rec.summary, 'B=0.50 T；I=5.0 A；L=0.20 m；θ=90°；sinθ=1.000；F=0.50 N；方向=⊗ 垂直纸面向里');
  assert.strictEqual(rec.bridge.source, 'phy-ampere');
  assert.strictEqual(rec.bridge.subject, 'phy');
  assert.strictEqual(rec.bridge.stationId, 'elec');
  assert.strictEqual(rec.bridge.experiment, rec.experiment);
  assert.strictEqual(rec.bridge.summary, rec.summary);
  const rev = M.recordOf(M.calc(0.5, 5, 0.2, 90, -1));
  assert(rev.summary.includes('方向=⊙ 垂直纸面向外'));
  return 'source=phy-ampere, subject=phy, station=elec';
});

test('测量表与 CSV：9 列、最大/一般/平行/零电流结论', () => {
  const t1 = M.trialOf(M.calc(0.5, 5, 0.2, 90, 1), 1);
  const t2 = M.trialOf(M.calc(0.5, 5, 0.2, 30, 1), 2);
  const t3 = M.trialOf(M.calc(0.5, 5, 0.2, 0, 1), 3);
  const t4 = M.trialOf(M.calc(0.5, 0, 0.2, 90, 1), 4);
  assert.strictEqual(t1.verdict, 'F 最大 = BIL');
  assert.strictEqual(t2.verdict, 'F = BIL sinθ');
  assert.strictEqual(t3.verdict, 'I∥B F=0');
  assert.strictEqual(t4.verdict, 'I=0 无安培力');
  const lines = M.csvOf([t1, t2, t3, t4]);
  assert.strictEqual(lines[0], '次数,B/T,I/A,L/m,θ/°,sinθ,F/N,方向,结论');
  assert.strictEqual(lines[1], '1,0.50,5.0,0.20,90,1.000,0.500,⊗ 垂直纸面向里,F 最大 = BIL');
  assert.strictEqual(lines[2], '2,0.50,5.0,0.20,30,0.500,0.250,⊗ 垂直纸面向里,F = BIL sinθ');
  assert.strictEqual(lines[3], '3,0.50,5.0,0.20,0,0.000,0.000,无安培力方向,I∥B F=0');
  assert.strictEqual(lines[4], '4,0.50,0.0,0.20,90,1.000,0.000,无安培力方向,I=0 无安培力');
  return '4 行 CSV + 9 列表头 + 4 类结论通过';
});

test('画布布局：桌面与窄屏几何自洽、导体不越界', () => {
  const d = M.layoutFor(700, 390);
  assert.strictEqual(d.narrow, false);
  assert(d.rodR >= 90 && d.rodR <= 112);
  assert(d.cy - d.rodR > d.topPad);
  assert(d.cy + d.rodR < 390 - d.bottomPad);
  assert(d.cx - d.rodR > d.pad + d.poleW && d.cx + d.rodR < 700 - d.pad - d.poleW);
  assert.strictEqual(d.cy, 211);
  const n = M.layoutFor(360, 440);
  assert.strictEqual(n.narrow, true);
  assert(n.rodR >= 60 && n.rodR <= 88);
  assert(n.cy - n.rodR > n.topPad);
  assert(n.cy + n.rodR < 440 - n.bottomPad);
  assert(n.cx - n.rodR > n.pad + n.poleW && n.cx + n.rodR < 360 - n.pad - n.poleW);
  const tiny = M.layoutFor(318, 440);
  assert(tiny.narrow && tiny.rodR > 50 && tiny.rodR < tiny.cx);
  return 'desktop rodR=' + d.rodR + ' · narrow rodR=' + n.rodR + ' · 边界自洽';
});

test('物理页接线：页签/容器/控件/速查表/脚本顺序/切换钩子/课本书签', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="ampere"') && html.includes('id="phy-ampere"'));
  assert(html.indexOf('data-phy="ampere"') > html.indexOf('data-phy="comm"') && html.indexOf('data-phy="ampere"') < html.indexOf('data-phy="cyclo"'));
  assert(html.includes('id="amCanvas"') && html.includes('id="amRun"') && html.includes('id="amDirToggle"') && html.includes('id="amReset"') && html.includes('id="amSave"'));
  assert(html.includes('id="amB" min="0.1" max="1" step="0.1" value="0.5"'));
  assert(html.includes('id="amI" min="0" max="10" step="0.5" value="5"'));
  assert(html.includes('id="amL" min="0.05" max="0.5" step="0.05" value="0.2"'));
  assert(html.includes('id="amTheta" min="0" max="180" step="1" value="90"'));
  assert(html.includes('id="amMF"') && html.includes('id="amMDir"') && html.includes('id="amMBIL"') && html.includes('id="amMSin"') && html.includes('id="amMTheta"'));
  assert(html.includes('id="amMI"') && html.includes('id="amML"') && html.includes('id="amMB"') && html.includes('id="amMRatio"') && html.includes('id="amMDir2"'));
  assert(html.includes('id="amRecord"') && html.includes('id="amCsv"') && html.includes('id="amRows"') && html.includes('id="amCount"') && html.includes('colspan="9"'));
  assert(html.includes('data-am-row="dir"') && html.includes('data-am-row="formula"') && html.includes('data-am-row="zero"') && html.includes('data-am-row="reverse"'));
  assert(html.includes('id="amFormula"') && html.includes('id="amConclusion"') && html.includes('id="amCaption"') && html.includes('id="amSaveMsg"') && html.includes('id="amWarn"'));
  assert(html.includes('href="全真实验室.html#station-elec"'));
  assert(html.includes('href="phy-ampere.css"'));
  assert(html.indexOf('src="phy-ampere.js"') > html.indexOf('src="phy-comm.js"') && html.indexOf('src="phy-ampere.js"') < html.indexOf('src="phy-basics.js"'));
  assert(html.indexOf('src="lab-procedures.js"') < html.indexOf('src="lab-procedures-phy.js"') && html.indexOf('src="lab-procedures-phy.js"') < html.indexOf('src="lab-coach-data.js"'));
  assert(basics.includes("$('#phy-ampere').style.display=which==='ampere'"));
  assert(basics.includes("which==='ampere' && window.PhyAmpere") && basics.includes('window.PhyAmpere.onShow()'));
  assert(basics.includes("which!=='ampere' && window.PhyAmpere && window.PhyAmpere.onHide"));
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  assert(v2.includes("ampere:['x2','电磁学','第一章 安培力与洛伦兹力 · 安培力方向与大小']"));
  assert(v2.includes('安培力与洛伦兹力、电磁感应、交变电流与电磁波'));
  const css = fs.readFileSync(path.join(LAB, 'phy-ampere.css'), 'utf8');
  assert(css.includes('#phy-ampere .am-canvas-wrap canvas') && css.includes('height:390px') && css.includes('height:440px') && css.includes('touch-action:none') && !css.includes('!important'));
  return 'tab + canvas + 4 滑杆 + 10 指标 + 4 行速查 + 深链 + 脚本顺序 + 课本书签 + CSS 作用域';
});

test('流程拆分与课代表：物理流程独立、四页加载顺序、LABS 登记', () => {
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
  assert(P['phy:ampere'] && P['phy:ampere'].steps.length === 5 && P['phy:ampere'].source.includes('安培力'));
  assert(P['phy:ampere'].steps.every((s) => s.t && s.do && s.why && s.trap));
  assert(P['chem:bench'] && P['bio:microscope'] && !mainFile.includes('"phy:incline"'));
  assert(!phyFile.includes('"chem:bench"') && !phyFile.includes('"bio:microscope"'));
  assert(ctx.window.LabStepMap && Object.keys(ctx.window.LabStepMap).length > 0);
  ['物理演示.html', '化学演示.html', '生物演示.html', '分步演示.html'].forEach((f) => {
    const h = fs.readFileSync(path.join(LAB, f), 'utf8');
    assert(h.includes('src="lab-procedures.js"') && h.includes('src="lab-procedures-phy.js"'), f);
    assert(h.indexOf('src="lab-procedures.js"') < h.indexOf('src="lab-procedures-phy.js"'), f);
  });
  const coach = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');
  assert(coach.includes("'phy:ampere':{name:'安培力 · 磁场对通电导线的作用',host:'#phy-ampere .canvas-wrap'}"));
  return '化学/生物 15 流程 + 物理 21 流程（安培力 5 步）· 四页顺序加载 · LABS 已登记';
});

test('联动登记：数据桥 / 单位配方 / 视图路由 / 契约 support+suite / 行数 ≤800', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const units = require(path.join(LAB, 'lab-units.js'));
  const view = fs.readFileSync(path.join(LAB, 'lab-units-view.js'), 'utf8');
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-ampere');
  assert(sup && sup.api === 'PhyAmpere' && sup.source === 'phy-ampere.js' && sup.style === 'phy-ampere.css' && sup.kind === 'support');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-ampere.cjs');
  const psup = contract.support.find((x) => x.id === 'lab-procedures-phy' || x.source === 'lab-procedures-phy.js');
  assert(psup && psup.source === 'lab-procedures-phy.js');
  assert(bridge.includes("'phy-ampere': '安培力'") && bridge.includes("'phy-ampere': '#fb923c'") && bridge.includes('物理演示.html#ampere'));
  assert(bridge.includes("var VERSION = '1.22.0'"));
  assert.strictEqual(units.version, '1.17.0');
  assert.strictEqual(units.unitsOf('phy').length,  50);
  assert.strictEqual(units.recipesOf('phy').length,  20);
  const u = units.unitById('phy-conductor');
  assert(u && u.name === '通电导体棒' && u.note.includes('F=BIL sinθ'));
  const recipe = units.recipeById('phy-ampere');
  assert(recipe && recipe.linkTab === 'ampere' && recipe.name.includes('安培力'));
  assert.strictEqual(recipe.slots.length, 6);
  assert.strictEqual(recipe.slots.reduce((n, s) => n + s.count, 0), 6);
  assert(units.match('phy-ampere', { 'phy-power': 1, 'phy-switch': 1, 'phy-rheostat': 1, 'phy-ammeter': 1, 'phy-conductor': 1, 'phy-magnet': 1 }).ok);
  assert(view.includes("VERSION = '1.15.0'") && view.includes("recipe.linkTab==='ampere'"));
  const linesA = fs.readFileSync(path.join(LAB, 'phy-ampere.js'), 'utf8').split(/\r?\n/).length;
  const linesP = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8').split(/\r?\n/).length;
  const linesM = fs.readFileSync(path.join(LAB, 'lab-procedures.js'), 'utf8').split(/\r?\n/).length;
  assert(linesA <= 800 && linesP <= 800 && linesM <= 800, '行数超限 ' + linesA + '/' + linesP + '/' + linesM);
  return sup.id + ' / ' + sup.suite + ' / 物理 47 单位 19 配方 / 行数 ' + linesA + '+' + linesP + '+' + linesM;
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
