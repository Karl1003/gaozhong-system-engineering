const fs = require('fs');
const path = require('path');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-em.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }

test('v1.0 版本与默认参数', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { mode: 'in', pole: 'N', turns: 200, speed: 0.6 });
  assert.strictEqual(M.RANGE.turnsMin, 50);
  assert.strictEqual(M.RANGE.turnsMax, 400);
  assert.strictEqual(M.RANGE.speedMin, 0.2);
  assert.strictEqual(M.RANGE.speedMax, 1.5);
  assert(typeof M.fluxAt === 'function' && typeof M.instantAt === 'function');
  return '1.0.0 · in/N/200/0.60';
});

test('磁通量随位置单调增大，峰值斜率与默认电动势约 1.18 V', () => {
  assert(M.MAX_SLOPE > 0.009 && M.MAX_SLOPE < 0.011);
  let prev = -1;
  for (let i = 0; i <= 20; i++) {
    const x = M.X_START + (M.X_END - M.X_START) * i / 20;
    const f = M.fluxAt(x);
    assert(f > prev, 'flux monotonically increasing');
    prev = f;
  }
  assert(Math.abs(M.peakEmf(200, 0.6) - 1.17636) < 0.001);
  const r = M.calc('in', 'N', 200, 0.6);
  assert.strictEqual(r.peakEmf, 1.18);
  assert(Math.abs(r.deltaFlux - (M.fluxAt(M.X_END) - M.fluxAt(M.X_START))) < 1e-12);
  return 'slope=' + M.MAX_SLOPE.toFixed(4) + ' · Epeak=1.18 V';
});

test('楞次定律方向：N/S 插入拔出四象限 + 往复/静止', () => {
  assert.strictEqual(M.calc('in', 'N', 200, 0.6).direction, '逆时针（从磁铁侧看）');
  assert.strictEqual(M.calc('in', 'S', 200, 0.6).direction, '顺时针（从磁铁侧看）');
  assert.strictEqual(M.calc('out', 'N', 200, 0.6).direction, '顺时针（从磁铁侧看）');
  assert.strictEqual(M.calc('out', 'S', 200, 0.6).direction, '逆时针（从磁铁侧看）');
  assert.strictEqual(M.calc('osc', 'N', 200, 0.6).direction, '周期性反向（交流）');
  assert.strictEqual(M.calc('rest', 'N', 200, 0.6).direction, '无感应电流');
  return 'N/S × in/out 四象限 + osc/rest 通过';
});

test('电动势与匝数、速度成正比；非法参数返回 null', () => {
  const a = M.calc('in', 'N', 100, 0.6).peakEmf;
  const b = M.calc('in', 'N', 200, 0.6).peakEmf;
  const c = M.calc('in', 'N', 200, 1.2).peakEmf;
  assert(Math.abs(b - a * 2) < 0.011);
  assert(Math.abs(c - b * 2) < 0.011);
  assert.strictEqual(M.calc('in', 'N', 0, 0.6), null);
  assert.strictEqual(M.calc('in', 'X', 200, 0.6), null);
  assert.strictEqual(M.calc('bad', 'N', 200, 0.6), null);
  assert.strictEqual(M.calc('in', 'N', 200, -1), null);
  return 'N/v 线性 + 4 个非法输入拦截';
});

test('瞬时状态：插入中段正向最大、反向磁极取负、往复周期性反向、静止为零', () => {
  const mid = M.instantAt('in', 'N', 200, 0.6, 0.55);
  assert(mid.emf > 0.8 && mid.dirSign === 1);
  assert(mid.dir.includes('逆时针'));
  const midS = M.instantAt('in', 'S', 200, 0.6, 0.55);
  assert(midS.emf < -0.8 && midS.dirSign === -1);
  assert(midS.dir.includes('顺时针'));
  const q1 = M.instantAt('osc', 'N', 200, 0.6, 0.15);
  const q3 = M.instantAt('osc', 'N', 200, 0.6, 0.65);
  assert(q1.emf > 0 && q3.emf < 0);
  const rest = M.instantAt('rest', 'N', 200, 0.6, 0.5);
  assert.strictEqual(rest.emf, 0);
  assert.strictEqual(rest.dirSign, 0);
  assert.strictEqual(rest.dir, '无感应电流');
  return 'mid +0.7V / S 取负 / osc 正负交替 / rest=0';
});

test('文案与公式：结论文案体现楞次定律、公式含 N·|ΔΦ/Δt|', () => {
  const r = M.calc('in', 'N', 200, 0.6);
  assert(M.conclusionText(r).includes('楞次定律'));
  assert(M.conclusionText(r).includes('逆时针'));
  assert(M.conclusionText(r).includes('1.18 V'));
  assert(M.formulaText(r).includes('N·|ΔΦ/Δt|'));
  assert(M.formulaText(r).includes('1.18 V'));
  assert(M.captionText(r).includes('N 极朝向线圈'));
  const rest = M.calc('rest', 'N', 200, 0.6);
  assert(M.conclusionText(rest).includes('Φ 不变'));
  assert(M.formulaText(rest).includes('= 0'));
  const osc = M.calc('osc', 'S', 300, 1.0);
  assert(M.conclusionText(osc).includes('交流电'));
  return 'conclusion/formula/caption 全通过';
});

test('记录体：写入记录本 + 全真数据桥（phy-em / phy / elec）', () => {
  const rec = M.recordOf(M.calc('in', 'N', 200, 0.6));
  assert.strictEqual(rec.lab, '物理');
  assert.strictEqual(rec.experiment, '电磁感应 · 插入');
  assert(rec.summary.includes('N=200 匝') && rec.summary.includes('v=0.60 m/s'));
  assert(rec.summary.includes('E峰=1.18 V') && rec.summary.includes('逆时针'));
  assert.strictEqual(rec.bridge.source, 'phy-em');
  assert.strictEqual(rec.bridge.subject, 'phy');
  assert.strictEqual(rec.bridge.stationId, 'elec');
  assert.strictEqual(rec.bridge.experiment, rec.experiment);
  const restRec = M.recordOf(M.calc('rest', 'S', 100, 0.5));
  assert(restRec.summary.includes('E=0') && restRec.summary.includes('无感应电流'));
  return 'source=phy-em, station=elec';
});

test('测量表与 CSV：列头完整、模式缩写正确、导出 BOM 由 LabTools 处理', () => {
  const t1 = M.trialOf(M.calc('in', 'N', 200, 0.6), 1);
  const t2 = M.trialOf(M.calc('osc', 'S', 400, 1.5), 2);
  const lines = M.csvOf([t1, t2]);
  assert.strictEqual(lines[0], '次数,磁极,运动,匝数N,速度m/s,峰值电动势V,感应电流方向');
  assert(lines[1].includes('N极,插入,200,0.60,1.18,逆时针'));
  assert(lines[2].includes('S极,往复,400,1.50,5.88,周期性反向'));
  return '2 行 CSV + 表头通过';
});

test('物理页接线：页签/容器/控件/深链/脚本顺序/标签切换', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="em"') && html.includes('id="phy-em"'));
  assert(html.includes('id="emCanvas"') && html.includes('id="emRun"') && html.includes('id="emReset"') && html.includes('id="emSave"'));
  assert(html.includes('id="emPole"') && html.includes('id="emMode"') && html.includes('id="emTurns"') && html.includes('id="emSpeed"'));
  assert(html.includes('id="emTurnsVal"') && html.includes('id="emSpeedVal"') && html.includes('id="emCase"'));
  assert(html.includes('id="emRecord"') && html.includes('id="emCsv"') && html.includes('id="emRows"') && html.includes('id="emCount"'));
  assert(html.includes('id="emMEmf"') && html.includes('id="emMFlux"') && html.includes('id="emMSpeed"') && html.includes('id="emMDir"'));
  assert(html.includes('id="emFormula"') && html.includes('id="emConclusion"') && html.includes('id="emCaption"') && html.includes('id="emSaveMsg"'));
  assert(html.includes('min="50" max="400" step="50" value="200"'));
  assert(html.includes('min="0.2" max="1.5" step="0.1" value="0.6"'));
  assert(html.includes('href="全真实验室.html#station-elec"'));
  assert(html.includes('href="phy-em.css"'));
  assert(html.indexOf('src="phy-em.js"') > 0 && html.indexOf('src="phy-em.js"') < html.indexOf('src="phy-basics.js"'));
  for (const row of ['N-in', 'N-out', 'S-in', 'S-out', 'osc', 'rest']) assert(html.includes('data-em-row="' + row + '"'));
  assert(basics.includes("$('#phy-em').style.display=which==='em'"));
  assert(basics.includes("which==='em' && window.PhyEM") && basics.includes('window.PhyEM.onShow()'));
  assert(basics.includes("which!=='em' && window.PhyEM && window.PhyEM.onHide"));
  return 'tab + canvas + 2 selects + 2 sliders + 6 rule rows + deep link + script order';
});

test('契约：support 与测试套件登记、文件行数 ≤800', () => {
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-em');
  assert(sup && sup.api === 'PhyEM' && sup.source === 'phy-em.js' && sup.style === 'phy-em.css');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-em.cjs');
  const lines = fs.readFileSync(path.join(LAB, 'phy-em.js'), 'utf8').split(/\r?\n/).length;
  assert(lines <= 800, 'phy-em.js 行数 ' + lines);
  return sup.id + ' / ' + sup.suite + ' / ' + lines + ' 行';
});

test('联动登记：数据桥标签/配色/回跳、课本分组、LABS 教练（units 无 em 配方为既有口径）', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  const coach = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');
  assert(bridge.includes("'phy-em': '电磁感应'"), 'SOURCE_LABELS 缺 phy-em');
  assert(bridge.includes("'phy-em': '#38bdf8'"), 'SOURCE_COLORS 缺 phy-em');
  assert(bridge.includes('物理演示.html#em'), '终端回跳缺 #em');
  assert(/\bem:\['x2','电磁学','第二章 电磁感应'\]/.test(v2), '课本分组缺 em');
  assert(coach.includes("'phy:em':{name:'电磁感应 · 探究感应电流产生条件',host:'#phy-em .canvas-wrap'}"), 'LABS 缺 phy:em');
  return 'bridge label/color/backlink + BOOK x2 + LABS host';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
