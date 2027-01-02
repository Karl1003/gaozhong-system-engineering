const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-newton-tube.js'));
const U = require(path.join(LAB, 'lab-units.js'));
const B = require(path.join(LAB, 'lab-data-bridge.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);
const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
const view = fs.readFileSync(path.join(LAB, 'phy-newton-tube-view.js'), 'utf8');
const modelSrc = fs.readFileSync(path.join(LAB, 'phy-newton-tube.js'), 'utf8');
const css = fs.readFileSync(path.join(LAB, 'phy-newton-tube.css'), 'utf8');
const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
const procSrc = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8');
const coachSrc = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');
const plugin = JSON.parse(fs.readFileSync(path.join(LAB, 'plugin.json'), 'utf8'));
const contract = JSON.parse(fs.readFileSync(path.join(LAB, '..', '..', 'contracts', 'lab-modules.json'), 'utf8'));

test('v1.0 版本、常量、默认参数、量程与 API', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { evac: 0, paperMode: 'sheet' });
  near(M.G, 9.8, 1e-12); near(M.H, 1.2, 1e-12); near(M.RHO0, 1.2, 1e-12); near(M.P0, 101.3, 1e-12);
  assert.strictEqual(M.RANGE.evacMin, 0); assert.strictEqual(M.RANGE.evacMax, 100); assert.strictEqual(M.RANGE.evacStep, 1);
  assert.deepStrictEqual(M.PAPER_MODES.map(p => p.id), ['sheet', 'ball']);
  assert.deepStrictEqual(M.OBJECTS.map(o => o.id), ['metal', 'feather']);
  ['calc', 'fallAt', 'normalize', 'objectsFor', 'paperById', 'stateText', 'formulaText', 'conclusionText', 'trialOf', 'csvOf', 'stageTrack', 'evacFromX', 'evacFromStageX', 'layoutFor'].forEach(k => assert.strictEqual(typeof M[k], 'function', k));
  return '1.0.0 · evac 0–100 / 步进 1 · paperMode sheet|ball · G=9.8 H=1.20 m';
});

test('默认空气 + 平展纸片：金属片 0.50 s、纸片 0.87 s、羽毛 0.96 s，金属片先落、羽毛最慢，不同时', () => {
  const r = M.calc(M.DEFAULT);
  near(r.rho, 1.2, 1e-9); near(r.pressureKPa, 101.3, 1e-9);
  near(r.metal.t, 0.4962, 0.0002); near(r.paper.t, 0.8691, 0.0003); near(r.feather.t, 0.9592, 0.0003);
  near(r.metal.v, 4.81, 0.01); near(r.feather.v, 1.39, 0.01); near(r.paper.v, 1.59, 0.01);
  assert.strictEqual(r.first.id, 'metal'); assert.strictEqual(r.slowest.id, 'feather');
  near(r.spread, r.feather.t - r.metal.t, 1e-12);
  assert.strictEqual(r.simultaneous, false); assert.strictEqual(r.vacuum, false); assert.strictEqual(r.nearVacuum, false);
  assert.strictEqual(r.stateLabel, '空气中'); assert.strictEqual(r.paperName, '平展纸片');
  return 'ρ=1.20 · 金属 0.496 s / 纸片 0.869 s / 羽毛 0.959 s · Δt=0.463 s';
});

test('把纸片揉成团：质量不变、迎风面积减小，空气中纸团明显比平展纸片下落快', () => {
  const s = M.calc({ evac: 0, paperMode: 'sheet' }), b = M.calc({ evac: 0, paperMode: 'ball' });
  assert.strictEqual(b.paper.m, s.paper.m); assert(b.paper.area < s.paper.area); assert(b.paper.cd < s.paper.cd);
  near(b.paper.t, 0.5056, 0.0003); near(s.paper.t, 0.8691, 0.0003);
  assert(b.paper.t < s.paper.t - 0.3, '纸团应明显更快');
  assert.strictEqual(b.paperName, '揉成纸团'); assert.strictEqual(b.paperShort, '纸团');
  assert.strictEqual(b.first.id, 'metal'); assert.strictEqual(b.slowest.id, 'feather');
  return '纸团 0.506 s ＜ 平展纸片 0.869 s，质量同为 4 g，仅面积/阻力系数改变';
});

test('抽气 50% 与 90%：压强、密度线性下降，三物体落地时间差单调缩小', () => {
  const h = M.calc({ evac: 50, paperMode: 'sheet' });
  near(h.pressureKPa, 50.65, 1e-9); near(h.rho, 0.6, 1e-9);
  near(h.metal.t, 0.4955, 0.0003); near(h.feather.t, 0.7479, 0.0004); near(h.paper.t, 0.6933, 0.0004);
  near(h.spread, 0.2523, 0.0005); assert.strictEqual(h.simultaneous, false); assert.strictEqual(h.stateLabel, '部分抽气');
  const n = M.calc({ evac: 90, paperMode: 'sheet' });
  near(n.pressureKPa, 10.13, 1e-9); near(n.rho, 0.12, 1e-9);
  near(n.metal.t, 0.4950, 0.0003); near(n.feather.t, 0.5459, 0.0004); near(n.paper.t, 0.5342, 0.0004);
  near(n.spread, 0.0509, 0.0005); assert.strictEqual(n.simultaneous, false);
  const a = M.calc(M.DEFAULT);
  assert(h.spread < a.spread && n.spread < h.spread && n.spread > 0);
  return '50%: ρ=0.60 Δt=0.252 s · 90%: ρ=0.12 Δt=0.051 s · 单调缩小';
});

test('抽气 100% 真空：p=0、ρ=0，三物体同落 0.495 s、速度 4.85 m/s、Δt=0、同时落地', () => {
  const v = M.calc({ evac: 100, paperMode: 'sheet' });
  assert.strictEqual(v.rho, 0); assert.strictEqual(v.pressureKPa, 0);
  const t0 = Math.sqrt(2 * M.H / M.G), v0 = Math.sqrt(2 * M.G * M.H);
  near(t0, 0.4949, 0.0002); near(v0, 4.8497, 0.001);
  [v.metal, v.feather, v.paper].forEach(o => { near(o.t, t0, 1e-6); near(o.v, v0, 1e-6); assert.strictEqual(o.vt, Infinity); });
  assert.strictEqual(v.spread, 0); assert.strictEqual(v.simultaneous, true); assert.strictEqual(v.vacuum, true);
  assert.strictEqual(v.nearVacuum, true); assert.strictEqual(v.stateLabel, '接近真空');
  return '100%: t=√(2H/g)=0.4949 s · v=√(2gH)=4.8497 m/s · 三物体同值';
});

test('阈值分档：抽气 98% 同时落地；95% 尚不同时；0% 为空气；95%+ 标“接近真空”', () => {
  const a = M.calc({ evac: 98, paperMode: 'sheet' });
  assert.strictEqual(a.simultaneous, true); assert.strictEqual(a.nearVacuum, true); assert(a.spread < 0.02 && a.spread > 0);
  const b = M.calc({ evac: 95, paperMode: 'sheet' });
  assert.strictEqual(b.simultaneous, false); assert.strictEqual(b.nearVacuum, true); assert(b.spread > 0.02);
  assert.strictEqual(M.calc({ evac: 94, paperMode: 'sheet' }).nearVacuum, false);
  assert.strictEqual(M.calc({ evac: 0, paperMode: 'sheet' }).nearVacuum, false);
  assert.strictEqual(M.calc({ evac: 1, paperMode: 'sheet' }).stateLabel, '部分抽气');
  return '98% Δt=0.010 s 同时 · 95% Δt=0.025 s 不同时 · 95%+ 接近真空';
});

test('归一化与非法输入：抽气钳制取整、纸片形态白名单、非法值回落默认', () => {
  assert.deepStrictEqual(M.normalize({ evac: -5, paperMode: 'ball' }), { evac: 0, paperMode: 'ball' });
  assert.deepStrictEqual(M.normalize({ evac: 150, paperMode: 'sheet' }), { evac: 100, paperMode: 'sheet' });
  assert.deepStrictEqual(M.normalize({ evac: 33.6, paperMode: 'nope' }), { evac: 34, paperMode: 'sheet' });
  assert.deepStrictEqual(M.normalize({ evac: 'abc', paperMode: undefined }), M.DEFAULT);
  assert.deepStrictEqual(M.normalize({ evac: NaN }), M.DEFAULT);
  assert.deepStrictEqual(M.normalize({ evac: '50', paperMode: 'ball' }), { evac: 50, paperMode: 'ball' });
  assert.strictEqual(M.paperById('ball').name, '揉成纸团'); assert.strictEqual(M.paperById('nope'), null);
  assert.strictEqual(M.objectsFor('ball').length, 3); assert.strictEqual(M.objectsFor('ball')[2].paperMode, 'ball');
  assert.deepStrictEqual(M.objectsFor('ball').map(o => o.short), ['金属片', '羽毛', '纸团']);
  assert.deepStrictEqual(M.objectsFor('sheet').map(o => o.short), ['金属片', '羽毛', '纸片']);
  return '0–100 取整 · paperMode sheet|ball · 非法回落默认';
});

test('落体运动学 fallAt：真空三物体同位移；空气中金属片落得更远；落地后锁在 H 且返回落地速度', () => {
  const vac = M.calc({ evac: 100, paperMode: 'sheet' });
  [0.1, 0.25, 0.4].forEach(t => {
    const a = M.fallAt(vac, t, 'metal'), b = M.fallAt(vac, t, 'feather'), c = M.fallAt(vac, t, 'paper');
    near(a.x, 0.5 * M.G * t * t, 1e-9); near(b.x, a.x, 1e-9); near(c.x, a.x, 1e-9);
  });
  const air = M.calc(M.DEFAULT);
  const m = M.fallAt(air, 0.25, 'metal'), f = M.fallAt(air, 0.25, 'feather');
  assert(m.x > f.x && m.x < M.H && f.x < M.H && !m.landed && !f.landed);
  assert(m.v > f.v && m.frac > f.frac && m.frac === m.x / M.H);
  const late = M.fallAt(air, 3, 'feather');
  assert.strictEqual(late.landed, true); assert.strictEqual(late.x, M.H); assert.strictEqual(late.frac, 1);
  near(late.v, air.feather.v, 1e-9);
  const zero = M.fallAt(air, 0, 'metal');
  assert.strictEqual(zero.x, 0); assert.strictEqual(zero.v, 0); assert.strictEqual(zero.landed, false);
  return '真空 x=½gt² · 空气 0.25 s 金属片更远 · 落地锁 H 与 v';
});

test('实时计算、结论与记录体 CSV：文案完整、无 undefined/NaN，9 列且引号正确转义', () => {
  const r = M.calc({ evac: 0, paperMode: 'sheet' });
  const f = M.formulaText(r), c = M.conclusionText(r), s = M.stateText(r);
  assert(f.includes('v_t = √(2mg/(ρC_dA))') && f.includes('空气中有阻力'));
  ['空气中有阻力时', '把纸片揉成团', '真空中一切物体自由下落', '与质量无关', '「重的落得快」是空气阻力造成的现象'].forEach(k => assert(c.includes(k), '结论缺：' + k));
  assert(c.includes('当前在空气中') && c.includes('金属片先落地'));
  assert(s.includes('空气中') && s.includes('0.50 s') && s.includes('0.96 s') && s.includes('0.87 s'));
  const v = M.calc({ evac: 100, paperMode: 'ball' });
  assert(M.formulaText(v).includes('t = √(2H/g)'));
  assert(M.conclusionText(v).includes('几乎同时落地'));
  assert(!/undefined|NaN/.test(f + c + s + M.formulaText(v) + M.conclusionText(v)));
  const t1 = M.trialOf({ evac: 0, paperMode: 'sheet' });
  const t2 = M.trialOf({ evac: 0, paperMode: 'ball' });
  const t3 = M.trialOf({ evac: 100, paperMode: 'sheet' });
  assert.strictEqual(t1.paperShort, '纸片'); assert.strictEqual(t2.paperShort, '纸团'); assert.strictEqual(t3.simultaneous, true);
  const csv = M.csvOf([t1, t2, t3]).split('\n');
  assert.strictEqual(csv.length, 4); assert.strictEqual(csv[0].split(',').length, 9);
  assert(csv[1].startsWith('1,0,101.3,1.20,0.50,0.96,0.87,金属片'));
  assert(csv[3].startsWith('3,100,0.0,0.00,0.49,0.49,0.49,几乎同时'));
  const quoted = M.csvOf([{ evac: 50, pressureKPa: 50.65, rho: 0.6, metalT: 0.5, featherT: 0.75, paperT: 0.69, first: '金属片', verdict: '含,逗号"引号' }]);
  assert(quoted.includes('"含,逗号""引号"'));
  return '文案含阻力/纸团/真空结论 · 9 列 CSV · 引号转义';
});

test('画布布局与拖动反算：760×390 左右分栏、358×520 上下堆叠、轨道反算 0/25/50/100%', () => {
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
  assert.strictEqual(M.evacFromStageX(tr.x0, L.stage), 0);
  assert.strictEqual(M.evacFromStageX(tr.x1, L.stage), 100);
  assert.strictEqual(M.evacFromStageX((tr.x0 + tr.x1) / 2, L.stage), 50);
  assert.strictEqual(M.evacFromStageX(tr.x0 + (tr.x1 - tr.x0) / 4, L.stage), 25);
  assert.strictEqual(M.evacFromStageX(tr.x0 - 100, L.stage), 0);
  assert.strictEqual(M.evacFromStageX(tr.x1 + 100, L.stage), 100);
  assert.strictEqual(M.evacFromX(0.5, 0, 0), 0);
  return '760×390 左右 57/43 · 358×520 上下堆叠 · 拖动反算 0/25/50/100%';
});

test('页面接线：子标签顺序、区块、脚本顺序、别名路由与 CSS/JS 约束', () => {
  assert(html.includes('data-phy="newton-tube"') && html.includes('id="phy-newton-tube"'));
  const i3 = html.indexOf('data-phy="newton3"'), int = html.indexOf('data-phy="newton-tube"'), iproj = html.indexOf('data-phy="projectile"');
  assert(i3 < int && int < iproj, '子标签应在作用力与反作用力与平抛之间');
  assert(html.includes('<link rel="stylesheet" href="phy-newton-tube.css">'));
  const im = html.indexOf('src="phy-newton-tube.js"'), iv = html.indexOf('src="phy-newton-tube-view.js"'), ib = html.indexOf('src="phy-basics.js"');
  assert(im > 0 && iv > im && ib > iv, '脚本顺序 model → view → basics');
  assert(html.includes('id="ntCanvas"') && html.includes('tabindex="0"'));
  assert(basics.includes("if($('#phy-newton-tube')) $('#phy-newton-tube').style.display=which==='newton-tube'?'':'none';"));
  assert(basics.includes("if(which!=='newton-tube' && window.PhyNewtonTube && window.PhyNewtonTube.onHide) window.PhyNewtonTube.onHide();"));
  assert(basics.includes("else if(which==='newton-tube' && window.PhyNewtonTube){ window.PhyNewtonTube.onShow(); }"));
  assert(basics.includes("/^wl26/.test(p)) k='newton-tube'") && basics.includes("/^wl28/.test(p)) k='friction'") && basics.includes("/^wl29/.test(p)) k='newton3'") && basics.includes("examMode='wl01'"));
  assert(!css.includes('!important'));
  assert(modelSrc.split('\n').length <= 800 && view.split('\n').length <= 800 && css.split('\n').length <= 120);
  assert(!/^\s*\/\//m.test(modelSrc) && !/\/\*/.test(modelSrc) && !/\/\*/.test(view) && !/\/\*/.test(css));
  new Function(view);
  return '标签序 newton3→newton-tube→projectile · 脚本序 model→view→basics · 别名 wl25/26/28/29 · 行数 ' + modelSrc.split('\n').length + '/' + view.split('\n').length + '/' + css.split('\n').length;
});

test('视图 DOM 契约、键盘/拖动/纸片切换/减少动态与数据去向', () => {
  const ids = [...view.matchAll(/\$\('([A-Za-z0-9_-]+)'\)/g)].map(m => m[1]);
  assert(ids.length > 20);
  const missing = [...new Set(ids)].filter(id => !html.includes('id="' + id + '"'));
  assert.deepStrictEqual(missing, [], 'HTML 缺 id: ' + missing.join(','));
  assert(view.includes('window.PhyNewtonTube') && view.includes('PhyNewtonTubeModel'));
  assert(view.includes('onShow: onShow') && view.includes('onHide: onHide'));
  ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', "' '", "'p'", "'1'", "'2'", "'3'"].forEach(k => assert(view.includes(k), '缺按键 ' + k));
  assert(view.includes('pointerdown') && view.includes('setPointerCapture') && view.includes('evacFromStageX'));
  assert(view.includes('prefers-reduced-motion: reduce') && view.includes('cancelAnimationFrame'));
  assert(view.includes("source: 'phy-newton-tube'") && view.includes("stationId: 'mech'"));
  assert(view.includes('record3D') && view.includes('LabNotebook.add'));
  assert(view.includes('downloadCsv') && view.includes('轻重不同物体下落快慢-牛顿管数据.csv'));
  assert(view.includes('data-nt-preset') && view.includes('data-nt-paper'));
  assert(html.includes('aria-pressed="true">空气 0%') && html.includes('data-nt-preset="50"') && html.includes('data-nt-preset="100"'));
  assert(html.includes('data-nt-paper="sheet"') && html.includes('data-nt-paper="ball"'));
  assert(html.includes('id="ntFlow"') && html.includes('class="flow-step on"'));
  return 'DOM id ' + new Set(ids).size + ' 项全命中 · 键盘/拖动/纸片切换/reduce/rAF/记录本+数据桥+CSV 均在';
});

test('共享登记链：数据桥 1.24、单位 1.19（52 单位/22 配方）、流程 5 步、教练题、路由与契约', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  assert.strictEqual(B.VERSION, '1.24.0');
  assert.strictEqual(B.sourceLabel('phy-newton-tube'), '牛顿管落体');
  assert.strictEqual(B.SOURCE_COLORS['phy-newton-tube'], '#60a5fa');
  assert((bridge.match(/'phy-newton-tube': '牛顿管落体'/g) || []).length >= 2);
  assert(bridge.includes("'phy-newton-tube': { href: '物理演示.html#newton-tube'"));
  assert.strictEqual(U.version, '1.19.0');
  assert.strictEqual(U.unitsOf('phy').length, 52); assert.strictEqual(U.recipesOf('phy').length, 22);
  assert(U.unitsOf('phy').some(x => x.id === 'phy-newton-tube') && U.unitsOf('phy').some(x => x.id === 'phy-vacuum-pump'));
  const r = U.recipesOf('phy').find(x => x.id === 'phy-newton-tube');
  assert(r && r.linkTab === 'newton-tube' && r.name.includes('轻重') && r.slots.length === 3);
  assert.strictEqual(U.match('phy-newton-tube', { 'phy-newton-tube': 1, 'phy-vacuum-pump': 1, 'phy-weight': 3 }).ok, true);
  assert.strictEqual(U.assemble('phy-newton-tube').length, 5);
  const ctx = { window: {} };
  vm.runInNewContext(procSrc, ctx);
  const proc = ctx.window.LabProcedures['phy:newton-tube'];
  assert(proc && proc.steps.length === 5 && proc.source.includes('轻重不同的物体下落快慢'));
  proc.steps.forEach(s => { assert(s.t && s.do && s.why && s.trap); });
  const c2 = { window: {} };
  vm.runInNewContext(coachSrc, c2);
  const cd = c2.window.LabCoachData;
  assert.strictEqual(cd.LABS['phy:newton-tube'].host, '#phy-newton-tube .canvas-wrap');
  assert(cd.LABS['phy:newton-tube'].name.includes('轻重不同的物体下落快慢'));
  const q = cd.PREDICT['phy:newton-tube'];
  assert(q && q.options.length === 4 && q.answer === 2 && q.explain.includes('空气中有阻力') && q.explain.includes('真空中'));
  const uview = fs.readFileSync(path.join(LAB, 'lab-units-view.js'), 'utf8');
  assert(uview.includes("recipe.linkTab==='newton-tube') return 'mech'"));
  ['#newton-tube', '#phy-exam@wl25', '#phy-exam@wl26', '#phy-exam@wl28', '#phy-exam@wl29'].forEach(h => assert(plugin.hashRoutes['物理演示.html'].includes(h), '缺路由 ' + h));
  assert(contract.suites['lab-phy-newton-tube'] === 'scripts/check-phy-newton-tube.cjs');
  ['phy-newton-tube', 'phy-newton-tube-view'].forEach(id => assert(contract.support.some(x => x.id === id), '契约缺 ' + id));
  const entry = contract.support.find(x => x.id === 'phy-newton-tube');
  assert.strictEqual(entry.api, 'PhyNewtonTubeModel'); assert.strictEqual(entry.style, 'phy-newton-tube.css');
  const ventry = contract.support.find(x => x.id === 'phy-newton-tube-view');
  assert.strictEqual(ventry.api, 'PhyNewtonTube'); assert.strictEqual(ventry.source, 'phy-newton-tube-view.js');
  return 'Bridge 1.24.0 / Units 1.19.0（52/22）/ 流程 5 步 / PREDICT 4 选 1 答案 2 / 工位 mech / 回跳 #newton-tube / 别名路由与契约已登记';
});

console.log('\ncheck-phy-newton-tube: ' + pass + ' pass' + (process.exitCode ? ', FAIL' : ', ALL PASS'));
