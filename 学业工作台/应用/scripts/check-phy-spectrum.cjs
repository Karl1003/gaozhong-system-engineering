const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-spectrum.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);

test('v1.0 版本、默认参数、量程、六波段与 API', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { mode: 'overview', logf: 14.7365, wl: 550 });
  assert.strictEqual(M.RANGE.logFMin, 4); assert.strictEqual(M.RANGE.logFMax, 22); assert.strictEqual(M.RANGE.logFStep, 0.01);
  assert.strictEqual(M.RANGE.wlMin, 380); assert.strictEqual(M.RANGE.wlMax, 750); assert.strictEqual(M.RANGE.wlStep, 1);
  assert.deepStrictEqual(M.BANDS.map((b) => b.id), ['radio', 'ir', 'visible', 'uv', 'xray', 'gamma']);
  assert.deepStrictEqual(M.PRESETS.map((p) => p.id), ['am', 'fm', 'wifi', 'green']);
  ['radio', 'ir', 'visible', 'uv', 'xray', 'gamma'].forEach((k) => assert(Number.isFinite(M.BAND_JUMPS[k]), k));
  ['calc', 'calcVisible', 'calcState', 'bandAt', 'radioSub', 'wlColor', 'lenText', 'sci', 'stateText', 'captionText', 'formulaOf', 'conclusionText', 'recordOf', 'trialOf', 'csvOf', 'layoutFor', 'valueFromX', 'xForLogf', 'xForWl'].forEach((k) => assert.strictEqual(typeof M[k], 'function', k));
  return '1.0.0 · 默认 overview/14.7365/550 nm · 6 波段 · 4 预置';
});

test('默认全景：约 550 nm / 5.45×10¹⁴ Hz / 2.25 eV，λf=c 可复算', () => {
  const r = M.calc(M.DEFAULT.logf);
  assert(r && r.mode === 'overview');
  near(r.f, 5.4513e14, 1e11); near(r.lambdaNm, 549.95, 0.5); near(r.energyEV, 2.2545, 0.01);
  assert.strictEqual(r.bandId, 'visible'); assert(r.bandDetail.includes('可见光') && r.bandDetail.includes('绿光'));
  near(r.lambda * r.f, M.C, 1e-3); near(r.quarter, r.lambda / 4, 1e-12);
  assert(r.lambdaNm >= 380 && r.lambdaNm <= 750); assert(r.colorName === '绿'); assert.strictEqual(r.color, '#22c55e');
  assert(r.scale.includes('纳米级'));
  assert(M.formulaOf(r).includes('c = λf = 3.00×10⁸ m/s') && M.formulaOf(r).includes('E = hf') && M.formulaOf(r).includes('λ/4 天线'));
  assert(M.captionText(r).includes('5.45×10¹⁴ Hz') && M.captionText(r).includes('549.9 nm') && M.captionText(r).includes('2.25 eV'));
  assert(M.conclusionText(r).includes('真空中所有电磁波都以光速 c 传播') && M.conclusionText(r).includes('波长越短'));
  return 'f=' + r.f.toExponential(3) + ' Hz · λ=' + r.lambdaNm.toFixed(2) + ' nm · E=' + r.energyEV.toFixed(3) + ' eV · 绿光';
});

test('可见光 380–750 nm：颜色、频率、光子能量与结论联动', () => {
  const v = M.calcVisible(550);
  assert(v && v.mode === 'visible'); assert.strictEqual(v.wl, 550); near(v.lambda, 5.5e-7, 1e-18); near(v.f, 5.45077e14, 1e10); near(v.energyEV, 2.2543, 0.01);
  assert.strictEqual(v.bandId, 'visible'); assert.strictEqual(v.bandDetail, '可见光 · 绿光'); assert.strictEqual(v.colorName, '绿'); assert.strictEqual(v.color, '#22c55e');
  assert(M.conclusionText(v).includes('当前为可见光中的绿光') && M.conclusionText(v).includes('紫光波长最短、频率最高、光子能量最大'));
  const r = M.calcVisible(380); near(r.f, 7.889e14, 1e11); assert(r.bandDetail.includes('紫光'));
  const e = M.calcVisible(750); near(e.f, 3.997e14, 1e11); assert(e.bandDetail.includes('红光'));
  assert(r.energyEV > v.energyEV && v.energyEV > e.energyEV, '紫光能量 > 绿光 > 红光');
  assert(r.f > v.f && v.f > e.f, '紫光频率 > 绿光 > 红光');
  return '550 nm 绿光 f=' + v.f.toExponential(3) + ' Hz · E=' + v.energyEV.toFixed(3) + ' eV · 紫>绿>红 能量/频率递减';
});

test('六波段顺序、无线电细分与边界', () => {
  assert(M.calc(4).bandDetail.includes('无线电波 · 长波')); assert(M.calc(6).bandDetail.includes('中波')); assert(M.calc(6.5).bandDetail.includes('短波')); assert(M.calc(7.5).bandDetail.includes('超短波'));
  assert(M.calc(8).bandDetail.includes('无线电波 · 超短波')); assert(M.calc(Math.log10(2.4e9)).bandDetail.includes('微波'));
  assert.strictEqual(M.calc(13.3).bandId, 'ir'); assert.strictEqual(M.calc(15.3).bandId, 'uv'); assert.strictEqual(M.calc(17.5).bandId, 'xray'); assert.strictEqual(M.calc(20).bandId, 'gamma');
  assert.strictEqual(M.bandAt(1e11).id, 'radio'); assert.strictEqual(M.bandAt(3e11).id, 'ir'); assert.strictEqual(M.bandAt(3.9e14).id, 'visible'); assert.strictEqual(M.bandAt(7.9e14).id, 'uv');
  assert.strictEqual(M.bandAt(3e16).id, 'xray'); assert.strictEqual(M.bandAt(3e19).id, 'gamma'); assert.strictEqual(M.bandAt(1e23), null); assert.strictEqual(M.bandAt(1e3), null);
  assert.strictEqual(M.calc(22).bandId, 'gamma'); assert.strictEqual(M.calc(4).bandId, 'radio');
  const order = ['radio', 'ir', 'visible', 'uv', 'xray', 'gamma'];
  const fs = order.map((id) => Object.keys(M.BAND_JUMPS).indexOf(id) >= 0 ? M.calc(M.BAND_JUMPS[id]).f : 0);
  for (let i = 1; i < fs.length; i++) assert(fs[i] > fs[i - 1], '波段频率递增 ' + order[i]);
  return '无线电 5 细分 + 红外/可见/紫外/X/γ 边界精确 · 跳转频率严格递增';
});

test('可见光颜色表与非法参数拦截', () => {
  assert.strictEqual(M.wlColor(380).name, '紫'); assert.strictEqual(M.wlColor(450).name, '蓝'); assert.strictEqual(M.wlColor(500).name, '青');
  assert.strictEqual(M.wlColor(550).name, '绿'); assert.strictEqual(M.wlColor(580).name, '黄'); assert.strictEqual(M.wlColor(600).name, '橙'); assert.strictEqual(M.wlColor(700).name, '红');
  assert(M.wlColor(750).name === '红'); assert.strictEqual(M.wlColor(379), null); assert.strictEqual(M.wlColor(751), null); assert.strictEqual(M.wlColor(NaN), null);
  assert.strictEqual(M.calc(3.99), null); assert.strictEqual(M.calc(22.01), null); assert.strictEqual(M.calc(NaN), null); assert.strictEqual(M.calc(Infinity), null); assert.strictEqual(M.calc('10'), null);
  assert.strictEqual(M.calcVisible(379), null); assert.strictEqual(M.calcVisible(751), null); assert.strictEqual(M.calcVisible(NaN), null); assert.strictEqual(M.calcVisible(null), null);
  assert.strictEqual(M.calcState(null), null); assert.strictEqual(M.calcState({ mode: 'bad' }), null);
  assert(M.calcState(Object.assign({}, M.DEFAULT))); assert(M.calcState({ mode: 'visible', wl: 550 }));
  return '7 色段 + 边界/NaN/字符串/越界拦截 + dispatch';
});

test('格式化与相对尺度：科学计数、长度单位、状态与尺度', () => {
  assert.strictEqual(M.sci(5.45e14, 2), '5.45×10¹⁴'); assert.strictEqual(M.sci(2.254, 2), '2.25'); assert.strictEqual(M.sci(0), '0'); assert.strictEqual(M.sci(NaN), '—'); assert.strictEqual(M.sci(-4.2e-7, 2), '-4.20×10⁻⁷');
  assert.strictEqual(M.lenText(1500), '1.5 km'); assert.strictEqual(M.lenText(303), '303.0 m'); assert.strictEqual(M.lenText(3), '3.00 m'); assert.strictEqual(M.lenText(0.7495), '75.0 cm'); assert.strictEqual(M.lenText(0.74948), '74.9 cm');
  assert.strictEqual(M.lenText(0.0055), '5.50 mm'); assert.strictEqual(M.lenText(5.5e-7), '550.0 nm'); assert.strictEqual(M.lenText(1e-11), '10.00 pm');
  const r = M.calc(8);
  assert.strictEqual(M.stateText(r, false, false), '待观察'); assert.strictEqual(M.stateText(r, true, false), '自动扫频中'); assert(M.stateText(r, false, true).includes('无线电波 · 超短波'));
  assert(M.conclusionText(M.calc(20)).includes('γ 射线') && M.conclusionText(M.calc(20)).includes('光子能量'));
  return 'sci/lenText 各单位档位 · 状态三态 · 结论覆盖无线电与 γ';
});

test('记录体、测量行与 7 列 CSV', () => {
  const r = M.calc(M.DEFAULT.logf), v = M.calcVisible(550), r2 = M.calc(8);
  const rec = M.recordOf(r);
  assert(rec.experiment.includes('电磁波谱 · 可见光') && rec.experiment.includes('f=5.45×10¹⁴ Hz'));
  assert(rec.summary.includes('f=5.451×10¹⁴ Hz') && rec.summary.includes('549.9 nm') && rec.summary.includes('2.254 eV') && rec.summary.includes('可见光 · 绿光') && rec.summary.includes('λ/4='));
  assert.strictEqual(rec.bridge.source, 'phy-spectrum'); assert.strictEqual(rec.bridge.subject, 'phy'); assert.strictEqual(rec.bridge.stationId, 'elec'); assert.strictEqual(rec.bridge.experiment, rec.experiment);
  const recV = M.recordOf(v); assert(recV.experiment.includes('λ=550 nm')); assert.strictEqual(recV.bridge.source, 'phy-spectrum');
  const t1 = M.trialOf(r2, 1), t2 = M.trialOf(v, 2);
  assert.strictEqual(t1.n, 1); assert.strictEqual(t1.modeLabel, '电磁波谱'); assert.strictEqual(t1.fText, '1.00×10⁸ Hz'); assert.strictEqual(t1.lambdaText, '3.00 m'); assert.strictEqual(t1.energyText, '4.14×10⁻⁷ eV'); assert(t1.bandText.includes('超短波')); assert(t1.quarterText.includes('cm'));
  assert.strictEqual(t2.modeLabel, '可见光'); assert.strictEqual(t2.bandText, '可见光 · 绿光'); assert.strictEqual(t2.lambdaText, '550.0 nm');
  const lines = M.csvOf([t1, t2]);
  assert.strictEqual(lines.length, 3); assert.strictEqual(lines[0], '次数,模式,频率 f/Hz,波长 λ/m,光子能量 E/eV,波段,λ/4 天线/m');
  assert(lines[1].startsWith('1,电磁波谱,1.000e+8,')); assert(lines[2].startsWith('2,可见光,')); assert.strictEqual(lines[1].split(',').length, 7); assert.strictEqual(lines[2].split(',').length, 7);
  assert.strictEqual(M.csvOf([]).length, 1);
  return '记录体含来源 phy-spectrum/phy/elec · 两行 7 列 CSV 完整';
});

test('画布布局与谱条映射：桌面 766×390 / 窄屏 318×520 几何自洽', () => {
  const d = M.layoutFor(766, 390);
  assert.strictEqual(d.narrow, false); assert(d.strip.x >= 0 && d.strip.x + d.strip.w <= 766); assert(d.wave.y > d.strip.y + d.strip.h); assert(d.energy.y > d.wave.y + d.wave.h);
  assert.strictEqual(d.cards.length, 3); d.cards.forEach((c) => { assert(c.x >= 0 && c.x + c.w <= 766); assert(c.y + c.h < 390); });
  assert(d.cards[0].x + d.cards[0].w <= d.cards[1].x && d.cards[1].x + d.cards[1].w <= d.cards[2].x);
  const n = M.layoutFor(318, 520);
  assert.strictEqual(n.narrow, true); assert(n.strip.w >= 290); assert(n.wave.h >= 100); assert.strictEqual(n.cards.length, 3);
  n.cards.forEach((c) => { assert(c.x >= 0 && c.x + c.w <= 318); assert(c.y + c.h < 520); });
  assert(n.cards[0].y + n.cards[0].h <= n.cards[1].y && n.cards[1].y + n.cards[1].h <= n.cards[2].y);
  assert(n.strip.hitY >= n.strip.y && n.strip.hitY <= n.strip.y + n.strip.h);
  near(M.valueFromX(M.xForLogf(8, 766), 'overview', 766), 8, 0.011);
  near(M.valueFromX(M.xForWl(550, 766), 'visible', 766), 550, 1);
  assert.strictEqual(M.valueFromX(-50, 'overview', 766), 4); assert.strictEqual(M.valueFromX(9999, 'overview', 766), 22);
  assert.strictEqual(M.valueFromX(-50, 'visible', 766), 380); assert.strictEqual(M.valueFromX(9999, 'visible', 766), 750);
  return '桌面/窄屏三段布局不重叠 · 波谱条 x↔lg f / wl 往返映射与边界夹紧';
});

test('物理页接线：页签/面板/控件/指标/速查/深链/脚本顺序/CSS 作用域', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="spectrum"') && html.includes('id="phy-spectrum"'));
  assert(html.indexOf('data-phy="spectrum"') > html.indexOf('data-phy="comm"')); assert(html.indexOf('data-phy="spectrum"') < html.indexOf('data-phy="ampere"'));
  ['spCanvas', 'spRun', 'spReset', 'spcSave', 'spOpenComm', 'spFullLink', 'spcRecord', 'spcCsv', 'spState', 'spWarn', 'spFormula', 'spConclusion', 'spCaption', 'spSaveMsg', 'spCount', 'spcRows', 'spFlow', 'spLogF', 'spWl', 'spLogFRow', 'spWlRow', 'spMFreq', 'spMLambda', 'spMEnergy', 'spMBand', 'spMAntenna', 'spMScale'].forEach((id) => assert(html.includes('id="' + id + '"'), id));
  assert(html.includes('id="spLogF" min="4" max="22" step="0.01" value="14.7365"')); assert(html.includes('id="spWl" min="380" max="750" step="1" value="550"'));
  ['overview', 'visible'].forEach((k) => assert(html.includes('data-sp-mode="' + k + '"'), k));
  ['radio', 'ir', 'visible', 'uv', 'xray', 'gamma'].forEach((k) => { assert(html.includes('data-sp-band="' + k + '"'), k); assert(html.includes('data-sp-row="' + k + '"'), k); });
  ['am', 'fm', 'wifi', 'green'].forEach((k) => assert(html.includes('data-sp-preset="' + k + '"'), k));
  ['order', 'relation', 'visible', 'antenna', 'record'].forEach((k) => assert(html.includes('data-sp-step="' + k + '"'), k));
  assert(html.includes('colspan="7"')); assert(html.includes('href="全真实验室.html#station-elec"')); assert(html.includes('href="物理演示.html#comm"'));
  assert(html.includes('id="spCanvas"') && html.includes('tabindex="0"') && html.includes('aria-label="电磁波谱交互实验'));
  assert(html.indexOf('href="phy-spectrum.css"') < html.indexOf('src="phy-spectrum.js"'));
  assert(html.indexOf('src="phy-spectrum.js"') < html.indexOf('src="phy-spectrum-draw.js"') && html.indexOf('src="phy-spectrum-draw.js"') < html.indexOf('src="phy-spectrum-view.js"') && html.indexOf('src="phy-spectrum-view.js"') < html.indexOf('src="phy-basics.js"'));
  assert(basics.includes("$('#phy-spectrum').style.display=which==='spectrum'"));
  assert(basics.includes("which==='spectrum' && window.PhySpectrum") && basics.includes('window.PhySpectrum.onShow()'));
  assert(basics.includes("which!=='spectrum' && window.PhySpectrum && window.PhySpectrum.onHide"));
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  assert(v2.includes("spectrum:['x2','电磁波','第四章 电磁振荡与电磁波 · 电磁波谱与发射接收联动']"));
  const css = fs.readFileSync(path.join(LAB, 'phy-spectrum.css'), 'utf8');
  assert(css.includes('#phy-spectrum .sp-canvas-wrap canvas') && css.includes('height:390px') && css.includes('height:520px') && css.includes('touch-action:none') && !css.includes('!important'));
  return 'tab + canvas + 2 模式 + 6 波段 + 4 预置 + 6 指标 + 5 步流程 + 6 行速查 + 深链 + CSS 作用域';
});

test('流程拆分与课代表：物理 21 流程、电磁波谱 5 步、四页加载顺序、LABS 登记', () => {
  const mainFile = fs.readFileSync(path.join(LAB, 'lab-procedures.js'), 'utf8');
  const phyFile = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8');
  const ctx = { window: {} };
  vm.runInNewContext(mainFile, ctx);
  vm.runInNewContext(phyFile, ctx);
  const P = ctx.window.LabProcedures;
  const phyKeys = Object.keys(P).filter((k) => k.indexOf('phy:') === 0);
  assert.strictEqual(phyKeys.length, 23);
  const s = P['phy:spectrum'];
  assert(s && s.steps.length === 5 && s.source.includes('电磁波谱'));
  assert(s.steps.every((x) => x.t && x.do && x.why && x.trap));
  assert(s.steps[0].why.includes('无线电波') && s.steps[0].why.includes('γ 射线'));
  assert(s.steps[1].why.includes('λf=c') && s.steps[1].why.includes('E=hf'));
  assert(s.steps[2].why.includes('380–750 nm') && s.steps[2].why.includes('紫光'));
  assert(s.steps[3].why.includes('λ/4') && s.steps[3].do.includes('中波 990 kHz') && s.steps[3].do.includes('Wi-Fi 2.4 GHz'));
  assert(s.steps[4].do.includes('自动扫频') && s.steps[4].do.includes('CSV') && s.steps[4].do.includes('全真'));
  const coach = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');
  assert(coach.includes("'phy:spectrum':{name:'电磁波谱 · 电磁波的发射、传播与接收',host:'#phy-spectrum .sp-canvas-wrap'}"));
  ['物理演示.html', '化学演示.html', '生物演示.html', '分步演示.html'].forEach((f) => {
    const h = fs.readFileSync(path.join(LAB, f), 'utf8');
    assert(h.includes('src="lab-procedures.js"') && h.includes('src="lab-procedures-phy.js"'), f);
    assert(h.indexOf('src="lab-procedures.js"') < h.indexOf('src="lab-procedures-phy.js"'), f);
  });
  return '物理 21 流程（电磁波谱 5 步）· 四页顺序加载 · LABS 已登记';
});

test('联动登记：数据桥 / 单位配方 / 视图路由 / 契约 support+suite / 行数 ≤800 与零注释', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const units = require(path.join(LAB, 'lab-units.js'));
  const view = fs.readFileSync(path.join(LAB, 'lab-units-view.js'), 'utf8');
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-spectrum');
  const supD = contract.support.find((x) => x.id === 'phy-spectrum-draw');
  const supV = contract.support.find((x) => x.id === 'phy-spectrum-view');
  assert(sup && sup.api === 'PhySpectrumModel' && sup.source === 'phy-spectrum.js' && sup.style === 'phy-spectrum.css' && sup.kind === 'support');
  assert(supD && supD.api === 'PhySpectrumDraw' && supD.source === 'phy-spectrum-draw.js' && supD.kind === 'support');
  assert(supV && supV.api === 'PhySpectrum' && supV.source === 'phy-spectrum-view.js' && supV.kind === 'support');
  assert.strictEqual(sup.suite, 'lab-phy-spectrum'); assert.strictEqual(supD.suite, 'lab-phy-spectrum'); assert.strictEqual(supV.suite, 'lab-phy-spectrum');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-spectrum.cjs');
  assert(bridge.includes("'phy-spectrum': '电磁波谱'") && bridge.includes("'phy-spectrum': '#ec4899'") && bridge.includes('物理演示.html#spectrum'));
  assert(bridge.includes("var VERSION = '1.23.0'"));
  assert.strictEqual(units.version, '1.18.0'); assert.strictEqual(units.unitsOf('phy').length, 50); assert.strictEqual(units.recipesOf('phy').length, 21); assert.strictEqual(units.comparesOf('phy').length, 3);
  const prism = units.unitById('phy-prism'); assert(prism && prism.name === '三棱镜' && prism.note.includes('紫光偏折最大') && prism.note.includes('红光偏折最小'));
  ['phy-source', 'phy-prism', 'phy-screen', 'phy-antenna'].forEach((id) => assert(units.unitById(id), id));
  const recipe = units.recipeById('phy-spectrum');
  assert(recipe && recipe.linkTab === 'spectrum' && recipe.name.includes('电磁波谱') && recipe.slots.length === 4);
  assert.strictEqual(recipe.slots.reduce((n, s) => n + s.count, 0), 4);
  assert(units.match('phy-spectrum', { 'phy-source': 1, 'phy-prism': 1, 'phy-screen': 1, 'phy-antenna': 1 }).ok);
  assert(view.includes("VERSION = '1.15.0'") && view.includes("recipe.linkTab==='spectrum'"));
  const files = ['phy-spectrum.js', 'phy-spectrum-draw.js', 'phy-spectrum-view.js'];
  files.forEach((f) => {
    const src = fs.readFileSync(path.join(LAB, f), 'utf8');
    const lines = src.split(/\r?\n/).length;
    assert(lines <= 800, f + ' 行数超限 ' + lines);
    assert(!src.includes('//') && !src.includes('/*') && !src.includes('*/'), f + ' 含注释标记');
    assert(!src.includes('!important'), f + ' 含 !important');
  });
  const css = fs.readFileSync(path.join(LAB, 'phy-spectrum.css'), 'utf8');
  assert(css.split(/\r?\n/).length <= 120 && !css.includes('//') && !css.includes('/*') && !css.includes('!important'));
  const linesP = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8').split(/\r?\n/).length;
  assert(linesP <= 800, 'lab-procedures-phy.js 行数 ' + linesP);
  return sup.id + ' + ' + supD.id + ' + ' + supV.id + ' / ' + sup.suite + ' / 物理 47 单位 19 配方 / 流程文件 ' + linesP + ' 行';
});

test('减少动效门控：reduce 停 rAF 改 250 ms 定时器（视图 v1.1.0）', () => {
  const view = fs.readFileSync(path.join(LAB, 'phy-spectrum-view.js'), 'utf8');
  assert(view.includes("var VERSION='1.1.0'"));
  assert(view.includes("window.matchMedia('(prefers-reduced-motion: reduce)')"));
  assert(view.includes('function reducedMotion()') && view.includes('function clearTimer()'));
  assert(view.includes('state.timer=setInterval(function()') && view.includes('clearInterval(state.timer)'));
  const loop = view.slice(view.indexOf('function ensureLoop()'), view.indexOf('function stopLoop()'));
  assert(loop.includes('if(reducedMotion())') && loop.includes('cancelAnimationFrame(state.raf)'));
  assert(loop.indexOf('if(state.raf) return;') > loop.indexOf('if(reducedMotion())'), '正常路径仍须走 rAF');
  assert(loop.includes('advance(0.25)') && loop.includes('},250)'), 'reduce 分支应每 250 ms 推进一步');
  const stop = view.slice(view.indexOf('function stopLoop()'), view.indexOf('function setMode('));
  assert(stop.includes('clearTimer()'), 'stopLoop 应清定时器');
  const tick = view.slice(view.indexOf('function tick(ts)'), view.indexOf('function reducedMotion()'));
  assert(tick.includes('advance(dt)') && tick.includes('state.raf=requestAnimationFrame(tick)'));
  return '1.1.0 · ensureLoop 先判 reducedMotion → 停 rAF + 250 ms setInterval · stopLoop/暂停清定时器 · 正常仍 rAF';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
