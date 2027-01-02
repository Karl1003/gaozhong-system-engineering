const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-newton3.js'));
const U = require(path.join(LAB, 'lab-units.js'));
const B = require(path.join(LAB, 'lab-data-bridge.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);
const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
const view = fs.readFileSync(path.join(LAB, 'phy-newton3-view.js'), 'utf8');
const modelSrc = fs.readFileSync(path.join(LAB, 'phy-newton3.js'), 'utf8');
const css = fs.readFileSync(path.join(LAB, 'phy-newton3.css'), 'utf8');
const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
const procSrc = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8');
const coachSrc = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');

test('v1.0 版本、默认参数、量程、三状态、六要素与 API', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { F: 6.0, mode: 'static' });
  assert.strictEqual(M.RANGE.FMax, 10);
  assert.deepStrictEqual(M.STATES.map(s => s.id), ['static', 'uniform', 'accelerating']);
  assert.deepStrictEqual(M.PAIR_ITEMS.map(s => s.label), ['等大', '反向', '共线', '异体', '同时', '同性质']);
  ['calcState', 'calc', 'normalize', 'stateById', 'stateText', 'formulaText', 'conclusionText', 'trialOf', 'csvOf', 'stageTrack', 'forceFromX', 'FfromStageX', 'layoutFor'].forEach(k => assert.strictEqual(typeof M[k], 'function', k));
  assert.strictEqual(M.stateById('uniform').name, '匀速');
  assert.strictEqual(M.stateById('accelerating').a, 2.0);
  assert.strictEqual(M.stateById('none'), null);
  return '1.0.0 · F=6.0 N/static · 0–10 N · 3 状态 × 6 要素';
});

test('默认静止状态：两示数 6.00 N、差值 0.00 N、a=0、A 拉 B 向左 / B 拉 A 向右', () => {
  const r = M.calcState(M.DEFAULT);
  near(r.F, 6, 1e-9); near(r.readingA, 6, 1e-9); near(r.readingB, 6, 1e-9); near(r.diff, 0, 1e-12);
  near(r.a, 0, 1e-12); near(r.v, 0, 1e-12); assert.strictEqual(r.zero, false);
  assert.strictEqual(r.mode, 'static'); assert.strictEqual(r.stateLabel, '静止');
  assert.strictEqual(r.pairAtoB, '向左'); assert.strictEqual(r.pairBtoA, '向右');
  assert.strictEqual(r.collinear, true); assert.strictEqual(r.opposite, true); assert.strictEqual(r.differentBodies, true); assert.strictEqual(r.simultaneous, true); assert.strictEqual(r.sameNature, '弹力');
  assert.strictEqual(M.stateText(r), '静止 · 两测力计示数相等：F_A = F_B = 6.00 N；A 拉 B 向左、B 拉 A 向右，沿同一直线');
  return 'F_A=F_B=6.00 N · 差值 0.00 N · 静止 a=0';
});

test('静止、匀速、加速三状态读数恒等：F=8.5 匀速 a=0；F=3.5 与 F=10 加速 a=2.00 仍等值', () => {
  const u = M.calcState({ F: 8.5, mode: 'uniform' });
  near(u.a, 0, 1e-12); near(u.v, 0.6, 1e-12); near(u.readingA, 8.5, 1e-9); near(u.readingB, 8.5, 1e-9); near(u.diff, 0, 1e-12);
  assert.strictEqual(u.stateLabel, '匀速'); assert(M.stateText(u).includes('匀速 · 两测力计示数相等'));
  const a = M.calcState({ F: 3.5, mode: 'accelerating' });
  near(a.a, 2.0, 1e-12); near(a.readingA, 3.5, 1e-9); near(a.readingB, 3.5, 1e-9); near(a.diff, 0, 1e-12);
  assert.strictEqual(a.stateLabel, '加速'); assert(M.stateText(a).includes('F_A = F_B = 3.50 N'));
  const b = M.calcState({ F: 10, mode: 'accelerating' });
  near(b.readingA, 10, 1e-9); near(b.readingB, 10, 1e-9); near(b.diff, 0, 1e-12);
  return '匀速 8.5 N/a=0 · 加速 3.5 N/a=2.00 · 加速 10 N 仍 F_A=F_B';
});

test('F=0 边界：两示数同时为 0、同时消失，公式与结论同步提示', () => {
  const z = M.calcState({ F: 0, mode: 'accelerating' });
  assert.strictEqual(z.zero, true); near(z.readingA, 0, 1e-12); near(z.readingB, 0, 1e-12); near(z.diff, 0, 1e-12);
  assert.strictEqual(M.stateText(z), '无拉力 · 两测力计示数同时为 0 N；作用力与反作用力同时消失');
  assert(M.formulaText(z).includes('同时归零'));
  assert(M.conclusionText(z).includes('两示数同时为 0 N'));
  assert(M.csvOf([M.trialOf({ F: 0, mode: 'static' })]).split('\n')[1].includes('1,静止,0.00,0.00,0.00,0.00'));
  return 'F=0 → 0.00/0.00 N · 差值 0.00 N · 同时消失';
});

test('归一化与非法输入：量程钳制、0.1 N 取整、非法状态回落 static、非法拉力回落 6.0', () => {
  assert.deepStrictEqual(M.normalize({ F: -3, mode: 'uniform' }), { F: 0, mode: 'uniform' });
  assert.deepStrictEqual(M.normalize({ F: 99, mode: 'accelerating' }), { F: 10, mode: 'accelerating' });
  assert.deepStrictEqual(M.normalize({ F: 6.04, mode: 'static' }), { F: 6, mode: 'static' });
  assert.deepStrictEqual(M.normalize({ F: 6.06, mode: 'static' }), { F: 6.1, mode: 'static' });
  assert.deepStrictEqual(M.normalize({ F: 'abc', mode: 'nope' }), M.DEFAULT);
  assert.deepStrictEqual(M.normalize({ F: NaN, mode: undefined }), M.DEFAULT);
  assert.deepStrictEqual(M.normalize({ F: 5.56, mode: 'uniform' }), { F: 5.6, mode: 'uniform' });
  return '0–10 N / 步进 0.1 / mode 白名单 / 非法值回落默认';
});

test('公式、结论与轻质模型说明：含六要素、平衡力辨析、实际测力计微小差异与当前状态', () => {
  const r = M.calcState({ F: 4.2, mode: 'accelerating' });
  const f = M.formulaText(r), c = M.conclusionText(r);
  assert(f.includes('F_A = F_B = 4.20 N') && f.includes('差值 |F_A − F_B| = 0.00 N') && f.includes('a = 2.00 m·s⁻²'));
  ['同时产生、同时消失', '大小相等、方向相反、作用在同一直线上', '分别作用在两个测力计上', '都是弹力', '不是同一物体上的平衡力', '实际测力计有质量', '当前加速（a = 2.00 m·s⁻²）', '读数仍相等'].forEach(s => assert(c.includes(s), '结论缺：' + s));
  assert(!c.includes('undefined') && !f.includes('NaN'));
  return '公式含 F_A=F_B/diff/a · 结论含六要素辨析与轻质模型边界';
});

test('记录体与 CSV：7 列、三状态行、0.00 差值、含逗号/引号字段正确转义', () => {
  const t1 = M.trialOf({ F: 6, mode: 'static' });
  const t2 = M.trialOf({ F: 8.5, mode: 'uniform' });
  const t3 = M.trialOf({ F: 3.5, mode: 'accelerating' });
  assert.strictEqual(t1.stateLabel, '静止'); assert.strictEqual(t2.stateLabel, '匀速'); assert.strictEqual(t3.stateLabel, '加速');
  near(t3.a, 2.0, 1e-12); near(t3.diff, 0, 1e-12);
  const csv = M.csvOf([t1, t2, t3]).split('\n');
  assert.strictEqual(csv.length, 4);
  assert.strictEqual(csv[0].split(',').length, 7);
  assert(csv[1].includes('1,静止,0.00,6.00,6.00,0.00'));
  assert(csv[2].includes('2,匀速,0.00,8.50,8.50,0.00'));
  assert(csv[3].includes('3,加速,2.00,3.50,3.50,0.00'));
  const quoted = M.csvOf([{ stateLabel: '加速', a: 2, readingA: 3.5, readingB: 3.5, diff: 0, verdict: '含,逗号"引号' }]);
  assert(quoted.includes('"含,逗号""引号"'));
  return '3 组 → 4 行 7 列 · 三状态数值对齐 · CSV 引号转义';
});

test('画布布局与拖动反算：760×390 左右分栏、358×520 上下堆叠、轨道反算 0/2.5/5/10 N', () => {
  const L = M.layoutFor(760, 390);
  assert.strictEqual(L.narrow, false);
  assert(L.stage.x + L.stage.w <= L.panel.x && L.panel.x + L.panel.w <= 760);
  assert(L.stage.y + L.stage.h <= 390 && L.panel.y + L.panel.h <= 390);
  assert(L.panel.w >= 280);
  const N = M.layoutFor(358, 520);
  assert.strictEqual(N.narrow, true);
  assert(N.stage.y + N.stage.h <= N.panel.y && N.panel.y + N.panel.h <= 520 && N.panel.x + N.panel.w <= 358);
  assert(N.panel.h >= 150);
  const tr = M.stageTrack(L.stage);
  assert(tr.x0 > L.stage.x && tr.x1 < L.stage.x + L.stage.w);
  assert.strictEqual(M.FfromStageX(tr.x0, L.stage), 0);
  assert.strictEqual(M.FfromStageX(tr.x1, L.stage), 10);
  assert.strictEqual(M.FfromStageX((tr.x0 + tr.x1) / 2, L.stage), 5);
  assert.strictEqual(M.FfromStageX(tr.x0 + (tr.x1 - tr.x0) / 4, L.stage), 2.5);
  assert.strictEqual(M.FfromStageX(tr.x0 - 100, L.stage), 0);
  assert.strictEqual(M.FfromStageX(tr.x1 + 100, L.stage), 10);
  return '760×390 左右 59/41 · 358×520 上下堆叠 · 拖动反算 0/2.5/5/10 N';
});

test('页面接线：子标签顺序、静态区块、脚本顺序与 CSS/JS 约束', () => {
  assert(html.includes('data-phy="newton3"') && html.includes('id="phy-newton3"'));
  const ifr = html.indexOf('data-phy="friction"'), in3 = html.indexOf('data-phy="newton3"'), iproj = html.indexOf('data-phy="projectile"');
  assert(ifr < in3 && in3 < iproj, '子标签应在静摩擦与平抛之间');
  assert(html.includes('<link rel="stylesheet" href="phy-newton3.css">'));
  const im = html.indexOf('src="phy-newton3.js"'), iv = html.indexOf('src="phy-newton3-view.js"'), ib = html.indexOf('src="phy-basics.js"');
  assert(im > 0 && iv > im && ib > iv, '脚本顺序 model → view → basics');
  assert(html.includes('id="n3Canvas"') && html.includes('tabindex="0"'));
  assert(basics.includes("if($('#phy-newton3')) $('#phy-newton3').style.display=which==='newton3'?'':'none';"));
  assert(basics.includes("if(which!=='newton3' && window.PhyNewton3 && window.PhyNewton3.onHide) window.PhyNewton3.onHide();"));
  assert(basics.includes("else if(which==='newton3' && window.PhyNewton3){ window.PhyNewton3.onShow(); }"));
  assert(!css.includes('!important'));
  assert(modelSrc.split('\n').length <= 800 && view.split('\n').length <= 800 && css.split('\n').length <= 120);
  assert(!/^\s*\/\//m.test(modelSrc) && !/\/\*/.test(modelSrc) && !/\/\*/.test(view));
  new Function(view);
  return '标签序 friction→newton3→projectile · 脚本序 model→view→basics · JS/CSS 行数 ' + modelSrc.split('\n').length + '/' + view.split('\n').length + '/' + css.split('\n').length;
});

test('视图 DOM 契约、键盘/拖动/三状态/减少动态与数据去向', () => {
  const ids = [...view.matchAll(/\$\('([A-Za-z0-9_-]+)'\)/g)].map(m => m[1]);
  assert(ids.length > 20);
  const missing = [...new Set(ids)].filter(id => !html.includes('id="' + id + '"'));
  assert.deepStrictEqual(missing, [], 'HTML 缺 id: ' + missing.join(','));
  assert(view.includes('window.PhyNewton3'));
  assert(view.includes('onShow: onShow') && view.includes('onHide: onHide'));
  assert(view.includes("k === 'ArrowRight'") && view.includes("k === 'Home'") && view.includes("k === 'End'"));
  assert(view.includes("k === '1'") && view.includes("k === '2'") && view.includes("k === '3'"));
  assert(view.includes('pointerdown') && view.includes('setPointerCapture'));
  assert(view.includes('prefers-reduced-motion: reduce') && view.includes('cancelAnimationFrame'));
  assert(view.includes("source: 'phy-newton3'") && view.includes("stationId: 'mech'"));
  assert(view.includes('record3D') && view.includes('LabNotebook.add'));
  assert(view.includes('downloadCsv') && view.includes('作用力与反作用力-测力计对拉数据.csv'));
  assert(view.includes('applyChange({ F: M.FfromStageX(p.x, L.stage) }, true)'));
  assert(view.includes('Math.SQRT1_2'));
  return 'DOM id ' + new Set(ids).size + ' 项全命中 · 键盘 1/2/3 · 拖拽/reduce/rAF 门控/记录本+数据桥+CSV 均在';
});

test('共享登记链：数据桥 1.23、单位 1.18（50 单位/21 配方）、流程 5 步、教练题与 host', () => {
  assert.strictEqual(B.VERSION, '1.23.0');
  assert.strictEqual(B.sourceLabel('phy-newton3'), '作用力与反作用力');
  assert.strictEqual(B.SOURCE_COLORS['phy-newton3'], '#c084fc');
  assert.strictEqual(U.version, '1.18.0');
  assert.strictEqual(U.unitsOf('phy').length, 50); assert.strictEqual(U.recipesOf('phy').length, 21);
  const r = U.recipesOf('phy').find(x => x.id === 'phy-newton3');
  assert(r && r.linkTab === 'newton3' && r.name.includes('作用力') && r.name.includes('反作用力'));
  assert.strictEqual(U.match('phy-newton3', { 'phy-spring-scale': 2 }).ok, true);
  assert.strictEqual(U.assemble('phy-newton3').length, 2);
  const ctx = { window: {} };
  vm.runInNewContext(procSrc, ctx);
  const proc = ctx.window.LabProcedures['phy:newton3'];
  assert(proc && proc.steps.length === 5 && proc.source.includes('作用力与反作用力'));
  proc.steps.forEach(s => { assert(s.t && s.do && s.why && s.trap); });
  const c2 = { window: {} };
  vm.runInNewContext(coachSrc, c2);
  const cd = c2.window.LabCoachData;
  assert.strictEqual(cd.LABS['phy:newton3'].host, '#phy-newton3 .canvas-wrap');
  assert(cd.LABS['phy:newton3'].name.includes('作用力') && cd.LABS['phy:newton3'].name.includes('反作用力'));
  const q = cd.PREDICT['phy:newton3'];
  assert(q && q.options.length === 4 && q.answer === 0 && q.explain.includes('同时产生、同时消失') && q.explain.includes('轻质'));
  assert.strictEqual(U.stationFor, undefined);
  const uview = fs.readFileSync(path.join(LAB, 'lab-units-view.js'), 'utf8');
  assert(uview.includes("recipe.linkTab==='newton3') return 'mech'"));
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  assert(bridge.includes("'phy-newton3': { href: '物理演示.html#newton3', label: '物理演示 #newton3' }"));
  return 'Bridge 1.23.0 / Units 1.18.0（50/21）/ 流程 5 步 / PREDICT 4 选 1 / 工位 mech / 回跳 #newton3';
});

console.log('\ncheck-phy-newton3: ' + pass + ' pass' + (process.exitCode ? ', FAIL' : ', ALL PASS'));
