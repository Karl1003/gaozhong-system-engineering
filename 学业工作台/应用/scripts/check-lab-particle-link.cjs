const fs = require('fs');
const path = require('path');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const L = require(path.join(LAB, 'lab-particle-link.js'));
const C = require(path.join(LAB, 'phy-cyclo.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= eps, a + ' ≈ ' + b + ' ± ' + eps);

test('v1.0.0 常量、来源标签、离子表与 API', () => {
  assert.strictEqual(L.VERSION, '1.0.0');
  assert.strictEqual(L.SOURCE_LABELS.selector, '速度选择器');
  assert.strictEqual(L.SOURCE_LABELS.mass, '质谱仪');
  assert.strictEqual(L.SOURCE_LABELS.cyclo, '回旋加速器');
  ['h', 'd', 't', 'alpha'].forEach((id) => assert(L.IONS[id] && L.IONS[id].cyclo, id));
  assert.strictEqual(L.IONS.t.cyclo, 'triton');
  assert.strictEqual(L.normIon('proton'), 'h');
  assert.strictEqual(L.normIon('deuteron'), 'd');
  assert.strictEqual(L.normIon('triton'), 't');
  assert.strictEqual(L.normIon('氚核'), 't');
  assert.strictEqual(L.normIon('α粒子'), 'alpha');
  assert.strictEqual(L.normIon('未知'), '');
  ['normIon', 'fmtV', 'sci', 'quantize', 'planMass', 'planCyclo', 'planFor', 'pulse'].forEach((k) => assert.strictEqual(typeof L[k], 'function', k));
  return 'speed/mass/cyclo 标签 + 四粒子含 triton + API 齐';
});

test('速度格式与步进量化：最近格点、上下限钳制、非法输入', () => {
  assert.strictEqual(L.fmtV(2e5), '2.00×10⁵ m/s');
  assert.strictEqual(L.fmtV(500000), '5.00×10⁵ m/s');
  assert.strictEqual(L.fmtV(0), '—');
  assert.strictEqual(L.quantize(1304.6875, 500, 2500, 100).value, 1300);
  assert.strictEqual(L.quantize(1304.6875, 500, 2500, 100).clamped, false);
  assert.strictEqual(L.quantize(208.75, 500, 2500, 100).value, 500);
  assert.strictEqual(L.quantize(208.75, 500, 2500, 100).clamped, true);
  assert.strictEqual(L.quantize(0.25, 0.4, 2.0, 0.1).value, 0.4);
  assert.strictEqual(L.quantize(0.25, 0.4, 2.0, 0.1).clamped, true);
  assert.strictEqual(L.quantize(0.65, 0.4, 2.0, 0.1).value, 0.7);
  near(L.quantize(0.55, 0.4, 2.0, 0.1).value, 0.6, 1e-9);
  return '1305→1300 V · 209→500 V 钳制 · 0.25→0.40 T 钳制 · 0.65→0.70 T';
});

test('选择器→质谱仪：默认 2.00×10⁵ m/s 对应 U≈209 V 被下限钳制到 500 V', () => {
  const p = L.planMass({ ion: 'h', v: 2e5, B: 0.5 });
  assert.strictEqual(p.from, 'selector'); assert.strictEqual(p.target, 'mass');
  assert.strictEqual(p.ion, 'h');
  near(p.Ureq, 208.75, 1e-6);
  assert.strictEqual(p.U, 500); assert.strictEqual(p.clampedU, true);
  near(p.vApplied, 309529.293, 0.01);
  assert(p.diffPct > 54 && p.diffPct < 55);
  near(p.rCm, 0.6461424, 1e-6);
  near(p.tHalfNs, 65.58075, 1e-4);
  assert(p.note.includes('钳制到 U=500 V') && p.note.includes('偏差 54.8%'));
  assert(p.preview.includes('量程钳制'));
  return 'U≈209→500 V · v实际 3.10×10⁵ m/s · r=0.65 cm · t半圆=65.6 ns';
});

test('选择器→质谱仪：v=5.00×10⁵ m/s 对应 U≈1305 V → 取 1300 V 格点（不钳制）', () => {
  const p = L.planMass({ ion: 'h', v: 5e5, B: 0.5 });
  near(p.Ureq, 1304.6875, 1e-6);
  assert.strictEqual(p.U, 1300); assert.strictEqual(p.clampedU, false);
  near(p.vApplied, 499100.988, 0.02);
  assert(p.diffPct > 0.17 && p.diffPct < 0.19);
  near(p.rCm, 1.041873, 1e-5);
  assert(p.note.includes('最近格点 U=1300 V') && p.note.includes('偏差 0.18%'));
  assert(!p.note.includes('钳制'));
  const d = L.planMass({ ion: 'd', v: 5e5, B: 0.25 });
  assert.strictEqual(d.U, 2500); assert.strictEqual(d.clampedU, true);
  assert(d.B >= 0.2 && d.B <= 1.0);
  assert.strictEqual(L.planMass({ ion: 'x', v: 2e5 }), null);
  assert.strictEqual(L.planMass({ ion: 'h', v: 0 }), null);
  return 'U≈1305→1300 V（偏差 0.18%）· r=1.04 cm · 氘核超上限钳制 2500 V';
});

test('质谱仪→回旋加速器：同粒子同磁场，B<0.40 T 钳制并支持氚核', () => {
  const c = L.planCyclo({ ion: 't', B: 0.25, R: 0.5, U: 100 });
  assert.strictEqual(c.from, 'mass'); assert.strictEqual(c.target, 'cyclo');
  assert.strictEqual(c.ion, 't'); assert.strictEqual(c.cycloId, 'triton');
  assert.strictEqual(c.B, 0.4); assert.strictEqual(c.requestedB, 0.25); assert.strictEqual(c.clampedB, true);
  assert(c.note.includes('已钳制') && c.note.includes('氚核 ³H⁺'));
  near(c.fMHz, 2.033117, 1e-5);
  near(c.vmax, 6387225.55, 0.2);
  near(c.ekMaxMeV, 0.6378548, 1e-6);
  near(c.nCrossRaw, 6.3872, 1e-4);
  const h = L.planCyclo({ ion: 'h', B: 0.5, R: 0.5, U: 100 });
  assert.strictEqual(h.B, 0.5); assert.strictEqual(h.clampedB, false);
  assert(!h.note.includes('已钳制'));
  near(h.fMHz, 7.6241889, 1e-6);
  near(h.ekMaxMeV, 2.9899445, 1e-6);
  return '氚核 0.25→0.40 T 钳制 · f=2.03 MHz / Ekmax=0.64 MeV；质子 0.50 T · f=7.62 MHz / Ekmax=2.99 MeV';
});

test('回旋预测与 PhyCyclo v1.1.0 四粒子逐项一致', () => {
  assert.strictEqual(C.VERSION, '1.1.0');
  const map = { h: 'proton', d: 'deuteron', t: 'triton', alpha: 'alpha' };
  Object.keys(map).forEach((ion) => {
    const p = L.planCyclo({ ion, B: 1.0, R: 0.5, U: 100 });
    const ref = C.calc(map[ion], 1.0, 0.5, 100);
    assert(ref, map[ion]);
    assert.strictEqual(p.cycloId, map[ion]);
    near(p.fMHz, ref.fMHz, 1e-9);
    near(p.vmax, ref.vmax, 1e-6);
    near(p.ekMaxMeV, ref.ekMaxMeV, 1e-9);
    near(p.nCrossRaw, ref.nCrossRaw, 1e-9);
  });
  return '质子/氘核/氚核/α 的 f、vmax、Ekmax、加速次数与回旋模型一致';
});

test('链路方向限制与非法参数拦截', () => {
  assert(L.planFor('selector', 'mass', { ion: 'h', v: 2e5, B: 0.5 }));
  assert(L.planFor('mass', 'cyclo', { ion: 'h', B: 0.5, R: 0.5, U: 100 }));
  assert.strictEqual(L.planFor('selector', 'cyclo', { ion: 'h', v: 2e5, B: 0.5 }), null);
  assert.strictEqual(L.planFor('mass', 'selector', { ion: 'h', v: 2e5 }), null);
  assert.strictEqual(L.planFor('cyclo', 'mass', { ion: 'h', B: 0.5 }), null);
  assert.strictEqual(L.planCyclo({ ion: 'h', B: 0, R: 0.5, U: 100 }), null);
  assert.strictEqual(L.planCyclo({ ion: 'x', B: 0.5, R: 0.5, U: 100 }), null);
  return '只允许 selector→mass 与 mass→cyclo；反向/跨级/非法参数返回 null';
});

test('物理页接线：粒子链路脚本样式顺序、三面板注入点、回旋氚核按钮与流程文案', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const js = fs.readFileSync(path.join(LAB, 'lab-particle-link.js'), 'utf8');
  const proc = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8');
  assert(html.includes('href="lab-particle-link.css"') && html.includes('src="lab-particle-link.js"'));
  assert(html.indexOf('src="lab-particle-link.js"') > html.indexOf('src="phy-cyclo.js"'));
  assert(html.indexOf('src="lab-particle-link.js"') < html.indexOf('src="phy-basics.js"'));
  assert(html.includes('data-cy-part="triton"'));
  ['ssSendMass', 'msSendCyclo', 'msBackSelector', 'cyBackMass', 'cyBackSelector'].forEach((id) => assert(js.includes('id="' + id + '"'), id));
  ['data-pl-send="mass"', 'data-pl-send="cyclo"', 'data-pl-goto="selector"', 'data-pl-goto="mass"'].forEach((a) => assert(js.includes(a), a));
  assert(js.includes("openTab('mass')") && js.includes("setIon(plan.ion)") && js.includes("u.value=String(plan.U)"));
  assert(js.includes("openTab('cyclo')") && js.includes("setParticle(plan.cycloId)") && js.includes("b.value=String(plan.B)"));
  assert(js.includes('smBtn.disabled=!r.pass') && js.includes("incoming.mass?"));
  assert(proc.includes('送入质谱仪 →') && proc.includes('送入回旋加速器 →') && proc.includes('氚核'));
  return 'CSS/JS 先于物理页启动 · 5 按钮 ID · 三面板条形注入 · 通过判定禁用 · 流程含联调文案';
});

test('样式与代码纪律：动效降级、非固定条、零注释、无 !important、行数上限', () => {
  const css = fs.readFileSync(path.join(LAB, 'lab-particle-link.css'), 'utf8');
  const js = fs.readFileSync(path.join(LAB, 'lab-particle-link.js'), 'utf8');
  assert(css.includes('.pl-bar') && css.includes('.pl-incoming') && css.includes('plIncoming'));
  assert(css.includes('.pl-flash') && css.includes('plPulse'));
  assert(css.includes('prefers-reduced-motion') && css.includes('animation: none'));
  assert(!css.includes('position:fixed') && !css.includes('position: fixed'));
  assert(!css.includes('!important') && !css.includes('/*') && !css.includes('//'));
  assert(!js.includes('!important') && !js.includes('//') && !js.includes('/*') && !js.includes('*/'));
  assert(js.split(/\r?\n/).length <= 800);
  assert(css.split(/\r?\n/).length <= 120);
  return 'pl-bar 非固定 · incoming/flash 动效 + reduced-motion 降级 · JS ' + js.split(/\r?\n/).length + ' 行 · CSS ' + css.split(/\r?\n/).length + ' 行 · 零注释';
});

test('契约与套件登记：lab-particle-link support/suite 与物理页绑定', () => {
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const s = contract.support.find((x) => x.id === 'lab-particle-link');
  assert(s && s.api === 'LabParticleLink' && s.source === 'lab-particle-link.js' && s.style === 'lab-particle-link.css' && s.kind === 'support' && s.suite === 'lab-phy-particle-link');
  assert.strictEqual(contract.suites[s.suite], 'scripts/check-lab-particle-link.cjs');
  assert(s.pages.includes('物理演示.html'));
  return 'support lab-particle-link + suite lab-phy-particle-link';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
