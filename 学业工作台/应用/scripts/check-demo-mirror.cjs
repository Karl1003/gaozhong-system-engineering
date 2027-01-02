const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);
function load(files, extra) {
  const ctx = Object.assign({ console }, extra || {});
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(LAB, f), 'utf8'), ctx, { filename: f });
  return ctx;
}
function sceneStub() { return { sceneOf: () => ({ name: 'mirror' }) }; }
function loadInteract() {
  const stage = sceneStub();
  const ctx = load(['lab-exact.js', 'demo-interact.js'], { DemoStage: stage });
  return ctx;
}
function loadScenes() {
  const ctx = load(['lab-exact.js', 'demo-extra-labs.js', 'demo-scenes-interactive.js'], { DemoStage: { override: function () {} }, DemoInteract: { mirrorVals: function () { return { F: 0 }; }, mirrorForce: function () { return 0; }, defaults: function () { return {}; }, MIRROR_FMAX: 20 } });
  return ctx;
}

test('WL-27 拓展卡：不改底账、字段齐全、三步对齐、提示词指向下方', () => {
  const ctx = load(['experiments-data.js', 'demo-extra-labs.js']);
  const base = ctx.LAB_CATALOG.labs;
  assert.strictEqual(base.length, 103);
  assert.strictEqual(base.some((x) => x.id === 'WL-27'), false);
  const extra = ctx.DemoExtraLabs;
  assert.strictEqual(extra.version, '1.0.0');
  assert.strictEqual(extra.pendingCatalog, true);
  assert.strictEqual(JSON.stringify(extra.ids), JSON.stringify(['WL-27']));
  assert.strictEqual(extra.labs, ctx.DEMO_EXTRA_LABS);
  const c = extra.labs[0];
  assert.strictEqual(c.id, 'WL-27');
  assert.strictEqual(c.s, 'WL');
  assert.strictEqual(c.title, '通过平面镜观察桌面的微小形变');
  assert.strictEqual(c.steps.length, 3);
  assert.strictEqual(c.points.length, 3);
  assert.strictEqual(c.traps.length, 3);
  assert(c.see.includes('向下移动') && c.see.includes('回到原位'));
  assert(c.why.includes('放大') && c.why.includes('两次'));
  assert(c.points[2].includes('弹性形变'));
  assert(c.traps.every((t) => !/^[①②③]\s*[①②③]/.test(t)));
  assert.strictEqual(c.equip.length, 4);
  return '103 底账不变 + 1 拓展卡 · 3 步/3 要点/3 易错 · 光斑下移+松手复位';
});

test('接线静态检查：demo-stage 映射 mirror、demo-player 合并拓展卡、页面先加载拓展卡', () => {
  const stage = fs.readFileSync(path.join(LAB, 'demo-stage.js'), 'utf8');
  const player = fs.readFileSync(path.join(LAB, 'demo-player.js'), 'utf8');
  const html = fs.readFileSync(path.join(LAB, '分步演示.html'), 'utf8');
  assert(stage.includes("map('WL-27','mirror')"));
  assert(stage.includes('mirror:{focus:'));
  assert(stage.includes('光斑向下移动'));
  assert(player.includes('concat(window.DEMO_EXTRA_LABS||[])'));
  assert(player.includes('hit(state.lab,state.knobs,pos.x,pos.y,envOf())'));
  const iData = html.indexOf('src="experiments-data.js"');
  const iExtra = html.indexOf('src="demo-extra-labs.js"');
  const iStage = html.indexOf('src="demo-stage.js"');
  const iPlayer = html.indexOf('src="demo-player.js"');
  assert(iData >= 0 && iExtra > iData && iStage > iExtra && iPlayer > iStage);
  const contract = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8'));
  assert(contract.support.some((x) => x.id === 'demo-extra-labs' && x.source === 'demo-extra-labs.js'));
  assert(contract.support.some((x) => x.id === 'demo-interact'));
  return '页面顺序 data→extra→stage→player · 契约 support 已登记';
});

test('按压力度模型：自动第 2 步按压、第 3 步松手、手动优先、边界钳制', () => {
  const ctx = loadInteract(), I = ctx.DemoInteract;
  assert.strictEqual(I.version, '1.2.0');
  assert.strictEqual(I.supports({ id: 'WL-27' }), true);
  const d0 = I.defaults({ id: 'WL-27' });
  assert.strictEqual(d0.force, 0); assert.strictEqual(d0.user, false);
  near(I.mirrorForce({ force: 0, user: false }, { step: 1, p: 1 }), 0);
  near(I.mirrorForce({ force: 0, user: false }, { step: 2, p: 0 }), 0);
  near(I.mirrorForce({ force: 0, user: false }, { step: 2, p: 1 }), 20);
  near(I.mirrorForce({ force: 0, user: false }, { step: 3, p: 0 }), 20);
  near(I.mirrorForce({ force: 0, user: false }, { step: 3, p: 0.5 }), 10);
  near(I.mirrorForce({ force: 0, user: false }, { step: 3, p: 1 }), 0);
  near(I.mirrorForce({ force: 12.5, user: true }, { step: 1, p: 0.5 }), 12.5);
  near(I.mirrorForce({ force: 99, user: true }, { step: 1, p: 0 }), 20);
  near(I.mirrorForce({ force: -5, user: true }, { step: 2, p: 1 }), 0);
  return '自动 0→20→0 · 手动恒 12.5 N · 钳制 0–20 N';
});

test('精确读数：Δ = 0.048 F mm、δ = 0.6 F μm、α 随 F 线性（F=0/10/20）', () => {
  const ctx = loadInteract(), I = ctx.DemoInteract;
  const z = I.mirrorVals({ force: 0, user: true }, { step: 2, p: 0 });
  assert.strictEqual(z.deltaStr, '0.0'); assert.strictEqual(z.dispStr, '0.00'); assert.strictEqual(z.alphaDegStr, '0.0000');
  const h = I.mirrorVals({ force: 10, user: true }, { step: 1, p: 0 });
  assert.strictEqual(h.deltaStr, '6.0'); assert.strictEqual(h.dispStr, '0.48'); assert.strictEqual(h.alphaDegStr, '0.0023');
  const f = I.mirrorVals({ force: 20, user: true }, { step: 1, p: 0 });
  assert.strictEqual(f.deltaStr, '12.0'); assert.strictEqual(f.dispStr, '0.96'); assert.strictEqual(f.alphaDegStr, '0.0046');
  near(f.dispNum, 0.96, 1e-12); near(f.alphaMilliDeg, 4.58366, 1e-3);
  const c = I.mirrorVals({ force: 0, user: false }, { step: 2, p: 0.34 });
  assert(parseFloat(c.FStr) > 5 && parseFloat(c.FStr) < 6, 'frac F ' + c.FStr);
  assert(parseFloat(c.deltaStr) > 3 && parseFloat(c.dispStr) > 0.2 && parseFloat(c.alphaDegStr) > 0.001, JSON.stringify(c));
  assert.notStrictEqual(c.dispStr, '0.00'); assert.notStrictEqual(c.deltaStr, '0.0');
  return 'F=20 N → δ=12 μm · α=0.0046° · Δy=0.96 mm（线性）· 自动中段分数读数一致';
});

test('手柄与拖动：自动位置随力度、hit 命中、apply 置手动并 0.5 N 吸附', () => {
  const ctx = loadInteract(), I = ctx.DemoInteract, lab = { id: 'WL-27' };
  const h0 = I.handles(lab, { force: 0, user: true }, { step: 1, p: 0 })[0];
  const h10 = I.handles(lab, { force: 10, user: true }, { step: 1, p: 0 })[0];
  const hAuto = I.handles(lab, { force: 0, user: false }, { step: 2, p: 1 })[0];
  near(h0.x, 170, 1e-9); near(h10.x, 295, 1e-9); near(hAuto.x, 420, 1e-9);
  assert.strictEqual(h10.y, 486); assert.strictEqual(h10.key, 'force'); assert.strictEqual(h10.value, '10.0 N');
  assert.strictEqual(hAuto.value, '20.0 N');
  assert.strictEqual(I.hit(lab, { force: 10, user: true }, 295, 486, { step: 1, p: 0 }), 'force');
  assert.strictEqual(I.hit(lab, { force: 10, user: true }, 600, 300, { step: 1, p: 0 }), null);
  const k = { force: 0, user: false };
  I.apply(lab, k, 'force', 295, 486); assert.strictEqual(k.force, 10); assert.strictEqual(k.user, true);
  I.apply(lab, k, 'force', 170, 486); assert.strictEqual(k.force, 0); assert.strictEqual(k.user, true);
  I.apply(lab, k, 'force', 999, 486); assert.strictEqual(k.force, 20);
  return 'x 170→420 对应 0→20 N · 命中 force · 拖动后 user=true';
});

test('光斑轨迹：按压后墙上光斑严格向下移动、松手回基线、命中点落在 N 镜面内', () => {
  const ctx = loadScenes(), S = ctx.DemoScenesInteractive, g0 = S.mirrorPath(0), g1 = S.mirrorPath(1), gh = S.mirrorPath(0.5);
  assert.strictEqual(S.scenes[S.scenes.length - 1], 'mirror');
  assert.strictEqual(g0.spot[0], 846); assert.strictEqual(g1.spot[0], 846);
  assert(g1.spot[1] > g0.spot[1] + 80, 'full press spot should move down: ' + g0.spot[1] + ' → ' + g1.spot[1]);
  assert(gh.spot[1] > g0.spot[1] + 20 && gh.spot[1] < g1.spot[1]);
  near(gh.spot[1], (g0.spot[1] + g1.spot[1]) / 2, 2);
  function fracOnN(g) { return Math.hypot(g.PN[0] - g.bN[0], g.PN[1] - g.bN[1]) / 110; }
  assert(fracOnN(g0) > 0.2 && fracOnN(g0) < 0.9, 'baseline PN on N: ' + fracOnN(g0));
  assert(fracOnN(g1) > 0.2 && fracOnN(g1) < 0.9, 'pressed PN on N: ' + fracOnN(g1));
  assert(g1.bN[1] > g0.bN[1] && g1.bM[1] > g0.bM[1], 'desk sag lowers mirror bases');
  assert(g1.tN[0] > g0.tN[0] && g1.tM[0] < g0.tM[0], 'mirrors tilt toward middle');
  return '光斑 y ' + g0.spot[1].toFixed(1) + ' → ' + g1.spot[1].toFixed(1) + '（向下 ' + (g1.spot[1] - g0.spot[1]).toFixed(1) + ' px）· 两镜向中间倾斜';
});

test('实时便签：按压态告警+向下移动、松手态复位、手动/自动控制方式区分', () => {
  const ctx = loadInteract(), I = ctx.DemoInteract, lab = { id: 'WL-27' };
  const r0 = I.live(lab, { force: 0, user: false }, { step: 1, p: 0 });
  assert(r0.rows.some((x) => x.v === '在基准位（松手回原位）' && x.tone === 'ok'));
  assert(r0.rows.some((x) => x.v.includes('自动演示')));
  const r1 = I.live(lab, { force: 0, user: false }, { step: 2, p: 1 });
  assert(r1.rows.some((x) => x.k === '墙上光斑位移 Δy' && x.v === '0.96 mm' && x.tone === 'warn'));
  assert(r1.rows.some((x) => x.k === '光斑状态' && x.v === '向下移动' && x.tone === 'warn'));
  const r2 = I.live(lab, { force: 10, user: true }, { step: 3, p: 1 });
  assert(r2.rows.some((x) => x.k === '按压力度 F' && x.v === '10.0 N'));
  assert(r2.rows.some((x) => x.k === '控制方式' && x.v.includes('手动')));
  near(r2.curve.fn(0), 0, 1e-12); near(r2.curve.fn(1), 0.96, 1e-12); near(r2.curve.fn(0.5), 0.48, 1e-12);
  return '0 N 基准位 · 20 N 下移 0.96 mm + warn · 手动 10 N 同显 · 曲线线性';
});

console.log('\ncheck-demo-mirror：' + (process.exitCode ? 'FAIL' : 'PASS') + '（' + pass + ' 组）');
