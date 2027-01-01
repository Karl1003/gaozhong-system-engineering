const fs = require('fs');
const path = require('path');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-lens.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }

test('v1.1 版本与默认参数', () => {
  assert.strictEqual(M.VERSION, '1.1.0');
  assert.deepStrictEqual(M.DEFAULT, { u: 30, f: 10, h: 6, screen: 15 });
  assert.strictEqual(M.RANGE.half, 60);
  assert.strictEqual(M.RANGE.screenMin, 5);
  assert.strictEqual(M.RANGE.screenMax, 60);
  assert.strictEqual(typeof M.screenStatus, 'function');
  return '1.1.0 · u30/f10/h6/screen15';
});

test('u>2f：照相机，倒立缩小实像', () => {
  const r = M.calc(30, 10, 6);
  assert.strictEqual(r.row, 'u>2f');
  assert.strictEqual(r.v, 15);
  assert(Math.abs(r.mag - 0.5) < 1e-9);
  assert.strictEqual(r.hi, 3);
  assert.strictEqual(r.real, true);
  assert.strictEqual(r.nature, '倒立缩小实像');
  assert(M.conclusionText(r).includes('照相机'));
  assert(M.conclusionText(r).includes('v = 15.0 cm'));
  return 'v=15, hi=3, 倒立缩小实像';
});

test('u=2f：等大倒立实像，可测焦距', () => {
  const r = M.calc(20, 10, 6);
  assert.strictEqual(r.row, 'u=2f');
  assert.strictEqual(r.v, 20);
  assert(Math.abs(r.mag - 1) < 1e-9);
  assert.strictEqual(r.hi, 6);
  assert.strictEqual(r.nature, '倒立等大实像');
  assert(M.conclusionText(r).includes('测焦距'));
  return 'v=20, mag=1';
});

test('f<u<2f：投影仪，倒立放大实像', () => {
  const r = M.calc(15, 10, 6);
  assert.strictEqual(r.row, 'f<u<2f');
  assert.strictEqual(r.v, 30);
  assert(Math.abs(r.mag - 2) < 1e-9);
  assert.strictEqual(r.hi, 12);
  assert.strictEqual(r.nature, '倒立放大实像');
  assert(M.conclusionText(r).includes('投影仪'));
  return 'v=30, mag=2, hi=12';
});

test('u=f：不成像（v→∞）', () => {
  const r = M.calc(10, 10, 6);
  assert.strictEqual(r.row, 'u=f');
  assert.strictEqual(r.noImage, true);
  assert.strictEqual(r.v, Infinity);
  assert.strictEqual(r.nature, '不成像');
  assert(M.formulaText(r).includes('不成像'));
  assert(M.conclusionText(r).includes('不成像'));
  return '∞ / 不成像';
});

test('u<f：放大镜，正立放大虚像且与物同侧', () => {
  const r = M.calc(6, 10, 6);
  assert.strictEqual(r.row, 'u<f');
  assert.strictEqual(r.v, -15);
  assert.strictEqual(r.absV, 15);
  assert(Math.abs(r.mag - 2.5) < 1e-9);
  assert.strictEqual(r.hi, 15);
  assert.strictEqual(r.real, false);
  assert.strictEqual(r.nature, '正立放大虚像');
  assert(M.conclusionText(r).includes('同侧'));
  assert(M.conclusionText(r).includes('放大镜'));
  assert(M.captionText(r).includes('反向延长线'));
  return 'v=-15, mag=2.5, hi=15';
});

test('分类边界与邻近点', () => {
  assert.strictEqual(M.classify(10, 10), 'u=f');
  assert.strictEqual(M.classify(20, 10), 'u=2f');
  assert.strictEqual(M.classify(19.5, 10), 'f<u<2f');
  assert.strictEqual(M.classify(29.5, 10), 'u>2f');
  assert.strictEqual(M.classify(9.5, 10), 'u<f');
  const r1 = M.calc(10.5, 10, 6);
  assert.strictEqual(r1.row, 'f<u<2f');
  assert.strictEqual(r1.v, 210);
  assert(r1.absV > M.RANGE.half);
  const r2 = M.calc(9.5, 10, 6);
  assert.strictEqual(r2.row, 'u<f');
  assert.strictEqual(r2.v, -190);
  assert.strictEqual(M.calc(0, 10, 6), null);
  return 'u=f/u=2f/f<u<2f/u>2f/u<f 全边界通过';
});

test('不同焦距 f 下规律一致（f=5/15）', () => {
  const a = M.calc(12, 5, 4);
  assert.strictEqual(a.row, 'u>2f');
  assert(Math.abs(a.v - 12 * 5 / 7) < 1e-9);
  const b = M.calc(7.5, 5, 4);
  assert.strictEqual(b.row, 'f<u<2f');
  const c = M.calc(3, 5, 4);
  assert.strictEqual(c.row, 'u<f');
  const d = M.calc(10, 15, 4);
  assert.strictEqual(d.row, 'u<f');
  return 'f=5→u12相机/u7.5投影/u3放大；f=15→u10放大';
});

test('光屏对焦判定：清晰 / 模糊偏移 / 虚像与不成像接不到 / 超视野', () => {
  const r = M.calc(30, 10, 6);
  const clear = M.screenStatus(r, 15);
  assert.strictEqual(clear.status, 'clear');
  assert.strictEqual(clear.ok, true);
  assert(clear.label.includes('像清晰'));
  assert.strictEqual(M.screenStatus(r, 15.5).ok, true);
  assert.strictEqual(M.screenStatus(r, 16.5).status, 'blur');
  const blur = M.screenStatus(r, 25);
  assert.strictEqual(blur.status, 'blur');
  assert.strictEqual(blur.ok, false);
  assert(blur.label.includes('向左移动光屏 10.0 cm'));
  const blurL = M.screenStatus(r, 10);
  assert(blurL.label.includes('向右移动光屏 5.0 cm'));
  const virt = M.screenStatus(M.calc(6, 10, 6), 15);
  assert.strictEqual(virt.status, 'none');
  assert(virt.label.includes('光屏接不到虚像'));
  const noImg = M.screenStatus(M.calc(10, 10, 6), 15);
  assert.strictEqual(noImg.status, 'none');
  assert(noImg.label.includes('光屏接不到像'));
  const far = M.screenStatus(M.calc(10.5, 10, 6), 60);
  assert.strictEqual(far.status, 'blur');
  assert(far.label.includes('超出 60 cm 光具座'));
  assert.strictEqual(M.screenStatus(null, 15).status, 'none');
  return 'clear/blur/none/超视野 全通过';
});

test('记录体：写入记录本 + 全真数据桥（phy-lens / phy / optics）', () => {
  const rec = M.recordOf(M.calc(30, 10, 6));
  assert.strictEqual(rec.lab, '物理');
  assert(rec.experiment.includes('凸透镜成像 · u=30.0 cm / f=10.0 cm'));
  assert(rec.summary.includes('v=15.0 cm') && rec.summary.includes('倒立缩小实像') && rec.summary.includes('照相机'));
  assert.strictEqual(rec.bridge.source, 'phy-lens');
  assert.strictEqual(rec.bridge.subject, 'phy');
  assert.strictEqual(rec.bridge.stationId, 'optics');
  assert.strictEqual(rec.bridge.experiment, rec.experiment);
  return 'source=phy-lens, station=optics';
});

test('物理页接线：页签/容器/控件/深链/脚本顺序', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="lens"') && html.includes('id="phy-lens"'));
  assert(html.includes('id="lensCanvas"') && html.includes('id="lensDemo"') && html.includes('id="lensSave"'));
  assert(html.includes('id="lensU"') && html.includes('id="lensF"') && html.includes('id="lensH"'));
  assert(html.includes('id="lensScreen"') && html.includes('id="lensScreenVal"') && html.includes('id="lensScreenStatus"'));
  assert(html.includes('id="lensFocusScreen"') && html.includes('id="lensRecord"') && html.includes('id="lensCsv"'));
  assert(html.includes('id="lensRows"') && html.includes('id="lensCount"') && html.includes('id="lensTrials"') === false);
  assert(html.includes('class="card soft lens-trials"'));
  assert(html.includes('min="5" max="60" step="0.5" value="15"'));
  assert(html.includes('href="全真实验室.html#station-optics"'));
  assert(html.includes('href="phy-lens.css"'));
  assert(html.indexOf('src="phy-lens.js"') > 0 && html.indexOf('src="phy-lens.js"') < html.indexOf('src="phy-basics.js"'));
  for (const row of ['u>2f', 'u=2f', 'f<u<2f', 'u=f', 'u<f']) assert(html.includes('data-lens-row="' + row + '"'));
  assert(basics.includes("$('#phy-lens').style.display=which==='lens'"));
  assert(basics.includes("which==='lens' && window.PhyLens") && basics.includes('window.PhyLens.onShow()'));
  assert(basics.includes("which!=='lens' && window.PhyLens && window.PhyLens.onHide"));
  return 'tab + canvas + 3 sliders + 5 rows + deep link + script order';
});

test('契约：support 与测试套件登记、文件行数 ≤800', () => {
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-lens');
  assert(sup && sup.api === 'PhyLens' && sup.source === 'phy-lens.js' && sup.style === 'phy-lens.css');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-lens.cjs');
  const lines = fs.readFileSync(path.join(LAB, 'phy-lens.js'), 'utf8').split(/\r?\n/).length;
  assert(lines <= 800, 'phy-lens.js 行数 ' + lines);
  return sup.id + ' / ' + sup.suite + ' / ' + lines + ' 行';
});

test('联动登记：数据桥标签/配色/回跳、units 配方、课本分组、LABS 教练', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  const coach = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');
  const units = require(path.join(LAB, 'lab-units.js'));
  assert(bridge.includes("'phy-lens': '凸透镜成像'"), 'SOURCE_LABELS 缺 phy-lens');
  assert(bridge.includes("'phy-lens': '#e879f9'"), 'SOURCE_COLORS 缺 phy-lens');
  assert(bridge.includes('物理演示.html#lens'), '终端回跳缺 #lens');
  const recipe = units.recipeById('phy-lens');
  assert(recipe && recipe.linkTab === 'lens', 'units 配方缺 phy-lens 或 linkTab≠lens');
  assert(/\blens:\['x1','光学','第四章 光 · 光学基础'\]/.test(v2), '课本分组缺 lens');
  assert(coach.includes("'phy:lens':{name:'凸透镜成像 · 探究成像规律',host:'#phy-lens .canvas-wrap'}"), 'LABS 缺 phy:lens');
  return 'bridge + units linkTab=lens + BOOK x1 + LABS host';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
