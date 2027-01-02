const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-friction.js'));
const U = require(path.join(LAB, 'lab-units.js'));
const B = require(path.join(LAB, 'lab-data-bridge.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);
const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
const view = fs.readFileSync(path.join(LAB, 'phy-friction-view.js'), 'utf8');
const modelSrc = fs.readFileSync(path.join(LAB, 'phy-friction.js'), 'utf8');
const css = fs.readFileSync(path.join(LAB, 'phy-friction.css'), 'utf8');
const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
const procSrc = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8');
const coachSrc = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');

test('v1.0 版本、默认参数、量程、四种接触面与 API', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { m: 2.0, muS: 0.50, muK: 0.35, F: 6.0 });
  assert.strictEqual(M.RANGE.FMax, 25);
  assert.deepStrictEqual(M.SURFACES.map(s => s.id), ['wood', 'rubber', 'ice', 'steel']);
  ['calcState', 'frictionAt', 'normalize', 'surfaceOf', 'stateText', 'formulaText', 'conclusionText', 'trialOf', 'csvOf', 'theoryCurve', 'graphBox', 'FfromGraphX', 'layoutFor'].forEach(k => assert.strictEqual(typeof M[k], 'function', k));
  return '1.0.0 · m=2.0 kg/μs=0.50/μk=0.35/F=6.0 N · 0–25 N · 4 接触面';
});

test('默认状态：N=19.60、f_max=9.80、f_k=6.86，F=6 静止 f=F', () => {
  const r = M.calcState(M.DEFAULT);
  near(r.N, 19.6, 1e-9); near(r.fMax, 9.8, 1e-9); near(r.fK, 6.86, 1e-9);
  near(r.f, 6, 1e-9); near(r.ratio, 0.7, 1e-9); near(r.a, 0, 1e-12); near(r.net, 0, 1e-12);
  assert.strictEqual(r.state, 'static'); assert.strictEqual(r.stateLabel, '静止'); assert.strictEqual(r.sliding, false);
  assert.strictEqual(r.reachable, true); assert.strictEqual(r.yMax, 12); assert.strictEqual(r.surface.name, '木板');
  assert.strictEqual(M.stateText(r), '静止 · 静摩擦力与拉力平衡：f = F = 6.00 N');
  return 'N=19.60 N · f_max=9.80 N · f_k=6.86 N · f=6.00 N · 静止';
});

test('临界与滑动三段：9.7 静止、9.8 临界、9.9 滑动 a=1.52、15 滑动 a=4.07、25 滑动 a=9.07', () => {
  const a = M.calcState({ m: 2, muS: 0.5, muK: 0.35, F: 9.7 });
  assert.strictEqual(a.state, 'static'); near(a.f, 9.7, 1e-9); assert.strictEqual(a.atMax, false);
  const b = M.calcState({ m: 2, muS: 0.5, muK: 0.35, F: 9.8 });
  assert.strictEqual(b.state, 'critical'); assert.strictEqual(b.stateLabel, '临界'); near(b.f, 9.8, 1e-9); near(b.a, 0, 1e-12); assert.strictEqual(b.sliding, false); assert.strictEqual(b.atMax, true);
  const c = M.calcState({ m: 2, muS: 0.5, muK: 0.35, F: 9.9 });
  assert.strictEqual(c.state, 'kinetic'); assert.strictEqual(c.sliding, true); near(c.f, 6.86, 1e-9); near(c.net, 3.04, 1e-9); near(c.a, 1.52, 1e-9);
  const d = M.calcState({ m: 2, muS: 0.5, muK: 0.35, F: 15 });
  near(d.f, 6.86, 1e-9); near(d.a, 4.07, 1e-9);
  const e = M.calcState({ m: 2, muS: 0.5, muK: 0.35, F: 25 });
  near(e.f, 6.86, 1e-9); near(e.a, 9.07, 1e-9);
  assert(M.stateText(c).includes('a = (F − f_k) / m = 1.52 m·s⁻²'));
  assert(M.stateText(b).includes('即将滑动'));
  return '9.7 静止 f=9.70 · 9.8 临界 f=9.80 · 9.9 滑动 f=6.86/a=1.52 · 25 滑动 a=9.07';
});

test('归一化与约束：量程钳制、μ_k 必须小于 μ_s、非法输入回落默认', () => {
  const a = M.normalize({ m: 0.1, muS: 2, muK: 99, F: 30 });
  assert.deepStrictEqual(a, { m: 0.5, muS: 0.9, muK: 0.8, F: 25 });
  const b = M.normalize({ m: 99, muS: 0.4, muK: 0.6, F: -5 });
  assert.deepStrictEqual(b, { m: 5, muS: 0.4, muK: 0.38, F: 0 });
  const c = M.normalize({ m: 2, muS: 0.1, muK: 0.5, F: 1 });
  assert.strictEqual(c.muK, 0.08); assert(c.muK < c.muS);
  const d = M.normalize({ m: NaN, muS: undefined, muK: null, F: 'abc' });
  assert.deepStrictEqual(d, M.DEFAULT);
  assert.strictEqual(M.normalize({ m: 2, muS: 0.5, muK: 0.35, F: 9.78 }).F, 9.8);
  assert.strictEqual(M.normalize({ m: 2, muS: 0.5, muK: 0.35, F: 9.74 }).F, 9.7);
  return '0.5–5.0 kg / μs 0.10–0.90 / μk 0.05–0.80 / F 0–25 N · μk<μs 自动回落';
});

test('四种接触面与自定义识别', () => {
  const rub = M.calcState({ m: 2, muS: 0.80, muK: 0.65, F: 15 });
  assert.strictEqual(rub.surface.id, 'rubber'); near(rub.fMax, 15.68, 1e-9); near(rub.fK, 12.74, 1e-9); assert.strictEqual(rub.state, 'static'); near(rub.f, 15, 1e-9);
  const rub2 = M.calcState({ m: 2, muS: 0.80, muK: 0.65, F: 15.7 });
  assert.strictEqual(rub2.state, 'kinetic'); near(rub2.f, 12.74, 1e-9); near(rub2.a, 1.48, 1e-9);
  const ice = M.calcState({ m: 2, muS: 0.12, muK: 0.08, F: 2.4 });
  assert.strictEqual(ice.surface.id, 'ice'); near(ice.fMax, 2.352, 1e-9); near(ice.fK, 1.568, 1e-9); near(ice.f, 1.568, 1e-9); near(ice.a, 0.416, 1e-9);
  const steel = M.calcState({ m: 2, muS: 0.30, muK: 0.22, F: 5.9 });
  assert.strictEqual(steel.surface.id, 'steel'); near(steel.fMax, 5.88, 1e-9); near(steel.fK, 4.312, 1e-9); near(steel.a, 0.794, 1e-9);
  assert.strictEqual(M.calcState({ m: 2, muS: 0.5, muK: 0.36, F: 6 }).surface.id, 'custom');
  assert.strictEqual(M.surfaceById('wood').name, '木板'); assert.strictEqual(M.surfaceById('none'), null);
  return '木板/橡胶垫/冰面/钢板 + 自定义 · μ_s 预设与 f_max/f_k 对应';
});

test('超出拉力范围：f_max=44.10 N > 25 N 时保持静止、reachable=false、曲线只画静摩擦段', () => {
  const r = M.calcState({ m: 5, muS: 0.90, muK: 0.80, F: 25 });
  near(r.N, 49, 1e-9); near(r.fMax, 44.1, 1e-9); assert.strictEqual(r.reachable, false); assert.strictEqual(r.state, 'static'); near(r.f, 25, 1e-9); assert.strictEqual(r.yMax, 30);
  const cv = M.theoryCurve({ m: 5, muS: 0.90, muK: 0.80, F: 25 });
  assert.strictEqual(cv.reachable, false); assert.strictEqual(cv.segments.length, 1); assert.deepStrictEqual(cv.segments[0].points, [{ x: 0, y: 0 }, { x: 25, y: 25 }]);
  assert(M.formulaText(r).includes('超出 25 N'));
  assert(M.conclusionText(r).includes('超过 25 N'));
  return 'm=5/μs=0.90 → f_max=44.10 N > 25 N · reachable=false · 曲线仅 f=F';
});

test('f–F 理论曲线与摩擦读取：static 直线、critical 跌落、kinetic 水平段', () => {
  const cv = M.theoryCurve(M.DEFAULT);
  assert.strictEqual(cv.reachable, true);
  assert.deepStrictEqual(cv.segments.map(s => s.kind), ['static', 'drop', 'kinetic']);
  assert.deepStrictEqual(cv.segments[0].points, [{ x: 0, y: 0 }, { x: 9.8, y: 9.8 }]);
  assert.deepStrictEqual(cv.segments[1].points, [{ x: 9.8, y: 9.8 }, { x: 9.8, y: 6.86 }]);
  assert.deepStrictEqual(cv.segments[2].points, [{ x: 9.8, y: 6.86 }, { x: 25, y: 6.86 }]);
  near(M.frictionAt(3, M.DEFAULT), 3, 1e-9); near(M.frictionAt(9.8, M.DEFAULT), 9.8, 1e-9); near(M.frictionAt(9.9, M.DEFAULT), 6.86, 1e-9); near(M.frictionAt(25, M.DEFAULT), 6.86, 1e-9);
  return '三段曲线 [0,0]→[9.8,9.8]→[9.8,6.86]→[25,6.86]';
});

test('记录体、结论与 CSV：9 列、状态标签、含逗号字段正确转义', () => {
  const t1 = M.trialOf({ m: 2, muS: 0.5, muK: 0.35, F: 6 });
  const t2 = M.trialOf({ m: 2, muS: 0.5, muK: 0.35, F: 9.8 });
  const t3 = M.trialOf({ m: 2, muS: 0.5, muK: 0.35, F: 12 });
  assert.strictEqual(t1.stateLabel, '静止'); assert.strictEqual(t2.stateLabel, '临界'); assert.strictEqual(t3.stateLabel, '滑动');
  near(t3.a, 2.57, 1e-9); assert.strictEqual(t3.surface, '木板');
  const csv = M.csvOf([t1, t2, t3]).split('\n');
  assert.strictEqual(csv.length, 4);
  assert.strictEqual(csv[0].split(',').length, 9);
  assert(csv[2].includes('2,9.80,19.60,9.80,6.86,9.80,临界,0.00'));
  assert(csv[3].includes('12.00,19.60,9.80,6.86,6.86,滑动,2.57'));
  const quoted = M.csvOf([{ F: 1, N: 2, fMax: 3, fK: 4, f: 5, stateLabel: '静止', a: 0, verdict: '含,逗号"引号' }]);
  assert(quoted.includes('"含,逗号""引号"'));
  assert(M.conclusionText(M.calcState(M.DEFAULT)).includes('略小于最大静摩擦'));
  return '3 组 → 4 行 9 列 · 临界/滑动数值对齐 · CSV 引号字段可转义';
});

test('画布布局与图轴反算：桌面左右分栏、窄屏上下堆叠、拖动取整到 0.1 N', () => {
  const L = M.layoutFor(760, 390);
  assert.strictEqual(L.narrow, false);
  assert(L.stage.x + L.stage.w <= L.graph.x && L.graph.x + L.graph.w <= 760 && L.stage.y + L.stage.h <= 390 && L.graph.y + L.graph.h <= 390);
  const N = M.layoutFor(358, 520);
  assert.strictEqual(N.narrow, true);
  assert(N.stage.y + N.stage.h <= N.graph.y && N.graph.y + N.graph.h <= 520 && N.graph.x + N.graph.w <= 358);
  const bx = M.graphBox(L.graph, false);
  assert(bx.x0 > L.graph.x && bx.x1 < L.graph.x + L.graph.w && bx.y0 > L.graph.y && bx.y1 < L.graph.y + L.graph.h);
  assert.strictEqual(M.FfromGraphX({}, bx.x0, bx), 0);
  assert.strictEqual(M.FfromGraphX({}, bx.x1, bx), 25);
  assert.strictEqual(M.FfromGraphX({}, (bx.x0 + bx.x1) / 2, bx), 12.5);
  assert.strictEqual(M.FfromGraphX({}, bx.x0 - 100, bx), 0);
  assert.strictEqual(M.FfromGraphX({}, bx.x1 + 100, bx), 25);
  assert.strictEqual(M.FfromGraphX({}, bx.x0 + (bx.x1 - bx.x0) / 4, bx), 6.3);
  return '760×390 左右分栏 / 358×520 上下堆叠 · 轴反算 0/6.3/12.5/25 N';
});

test('页面接线：子标签顺序、静态区块、脚本顺序与 CSS/JS 约束', () => {
  assert(html.includes('data-phy="friction"') && html.includes('id="phy-friction"'));
  const ispring = html.indexOf('data-phy="spring"'), ifr = html.indexOf('data-phy="friction"'), iproj = html.indexOf('data-phy="projectile"');
  assert(ispring < ifr && ifr < iproj, '子标签应在弹簧与平抛之间');
  assert(html.includes('<link rel="stylesheet" href="phy-friction.css">'));
  const im = html.indexOf('src="phy-friction.js"'), iv = html.indexOf('src="phy-friction-view.js"'), ib = html.indexOf('src="phy-basics.js"');
  assert(im > 0 && iv > im && ib > iv, '脚本顺序 model → view → basics');
  assert(html.includes('id="frCanvas"') && html.includes('tabindex="0"'));
  assert(basics.includes("if($('#phy-friction')) $('#phy-friction').style.display=which==='friction'?'':'none';"));
  assert(basics.includes("if(which!=='friction' && window.PhyFriction && window.PhyFriction.onHide) window.PhyFriction.onHide();"));
  assert(basics.includes("else if(which==='friction' && window.PhyFriction){ window.PhyFriction.onShow(); }"));
  assert(!css.includes('!important'));
  assert(modelSrc.split('\n').length <= 800 && view.split('\n').length <= 800 && css.split('\n').length <= 120);
  assert(!/^\s*\/\//m.test(modelSrc) && !/\/\*/.test(modelSrc) && !/\/\*/.test(view));
  new Function(view);
  return '标签序 spring→friction→projectile · 脚本序 model→view→basics · JS/CSS 行数 ' + modelSrc.split('\n').length + '/' + view.split('\n').length + '/' + css.split('\n').length;
});

test('视图 DOM 契约、键盘/拖动/减少动态与数据去向', () => {
  const ids = [...view.matchAll(/\$\('([A-Za-z0-9_-]+)'\)/g)].map(m => m[1]);
  assert(ids.length > 20);
  const missing = [...new Set(ids)].filter(id => !html.includes('id="' + id + '"'));
  assert.deepStrictEqual(missing, [], 'HTML 缺 id: ' + missing.join(','));
  assert(view.includes("window.PhyFriction"));
  assert(view.includes('onShow: onShow') && view.includes('onHide: onHide'));
  assert(view.includes("k === 'ArrowRight'") && view.includes("k === 'Home'") && view.includes("k === 'End'"));
  assert(view.includes('pointerdown') && view.includes('setPointerCapture'));
  assert(view.includes('prefers-reduced-motion: reduce') && view.includes('cancelAnimationFrame'));
  assert(view.includes("source: 'phy-friction'") && view.includes("stationId: 'mech'"));
  assert(view.includes("record3D") && view.includes("LabNotebook.add"));
  assert(view.includes("downloadCsv") && view.includes("静摩擦力随拉力变化-f-F数据.csv"));
  assert(view.includes("applyChange({ F: F }, true)"));
  return 'DOM id ' + new Set(ids).size + ' 项全命中 · 键盘拖拽/reduce/rAF 门控/记录本+数据桥+CSV 均在';
});

test('共享登记链：数据桥 1.22、单位 1.17（50 单位/20 配方）、流程 5 步、教练题与 host', () => {
  assert.strictEqual(B.VERSION, '1.22.0');
  assert.strictEqual(B.sourceLabel('phy-friction'), '静摩擦力');
  assert.strictEqual(B.SOURCE_COLORS['phy-friction'], '#fb923c');
  assert.strictEqual(U.version, '1.17.0');
  assert.strictEqual(U.unitsOf('phy').length, 50); assert.strictEqual(U.recipesOf('phy').length, 20);
  const r = U.recipesOf('phy').find(x => x.id === 'phy-friction');
  assert(r && r.linkTab === 'friction' && r.name.includes('静摩擦力'));
  assert.strictEqual(U.match('phy-friction', { 'phy-block': 1, 'phy-spring-scale': 1, 'phy-board': 1, 'phy-weight': 2 }).ok, true);
  assert.strictEqual(U.assemble('phy-friction').length, 5);
  const ctx = { window: {} };
  vm.runInNewContext(procSrc, ctx);
  const proc = ctx.window.LabProcedures['phy:friction'];
  assert(proc && proc.steps.length === 5 && proc.source.includes('静摩擦力'));
  proc.steps.forEach(s => { assert(s.t && s.do && s.why && s.trap); });
  const c2 = { window: {} };
  vm.runInNewContext(coachSrc, c2);
  const cd = c2.window.LabCoachData;
  assert.strictEqual(cd.LABS['phy:friction'].host, '#phy-friction .canvas-wrap');
  assert(cd.LABS['phy:friction'].name.includes('静摩擦力'));
  const q = cd.PREDICT['phy:friction'];
  assert(q && q.options.length === 4 && q.answer === 0 && q.explain.includes('f_s=F'));
  assert.strictEqual(U.stationFor, undefined);
  const uview = fs.readFileSync(path.join(LAB, 'lab-units-view.js'), 'utf8');
  assert(uview.includes("recipe.linkTab==='friction') return 'mech'"));
  return 'Bridge 1.22.0 / Units 1.17.0（50/20）/ 流程 5 步 / PREDICT 4 选 1 / 工位 mech';
});

console.log('\ncheck-phy-friction: ' + pass + ' pass' + (process.exitCode ? ', FAIL' : ', ALL PASS'));
