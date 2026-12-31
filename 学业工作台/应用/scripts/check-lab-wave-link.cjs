const fs = require('fs');
const path = require('path');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const W = require(path.join(LAB, 'lab-wave-link.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= eps, a + ' ≈ ' + b + ' ± ' + eps);

test('v1.0.0 常量、量程、来源标签与 API', () => {
  assert.strictEqual(W.VERSION, '1.0.0');
  assert.strictEqual(W.COMM_MIN, 500); assert.strictEqual(W.COMM_MAX, 1600);
  assert.strictEqual(W.OSC_L_MIN, 10); assert.strictEqual(W.OSC_L_MAX, 500); assert.strictEqual(W.OSC_C_MIN, 20); assert.strictEqual(W.OSC_C_MAX, 1000);
  assert.strictEqual(W.SOURCE_LABELS.spectrum, '电磁波谱'); assert.strictEqual(W.SOURCE_LABELS.comm, '无线电发射与接收'); assert.strictEqual(W.SOURCE_LABELS.osc, 'LC 电磁振荡');
  ['fmtFreq', 'logfOf', 'freqOfLogf', 'oscFreq', 'oscRange', 'planSpectrum', 'planComm', 'planOsc', 'make', 'store', 'peek', 'take', 'clear', 'pulse'].forEach((k) => assert.strictEqual(typeof W[k], 'function', k));
  const rg = W.oscRange();
  near(rg.min, 225079, 50); near(rg.max, 11253950, 2000);
  near(W.oscFreq(200, 200), 795774.7, 1);
  return '中波 500–1600 kHz · LC 225 kHz–11.25 MHz · 来源标签齐';
});

test('频率格式化：Hz / kHz / MHz / GHz / THz 与无效值', () => {
  assert.strictEqual(W.fmtFreq(990e3), '990 kHz');
  assert.strictEqual(W.fmtFreq(1e6), '1 MHz');
  assert.strictEqual(W.fmtFreq(100e6), '100 MHz');
  assert.strictEqual(W.fmtFreq(2.4e9), '2.4 GHz');
  assert.strictEqual(W.fmtFreq(5.45e14), '545 THz');
  assert.strictEqual(W.fmtFreq(0), '—'); assert.strictEqual(W.fmtFreq(NaN), '—'); assert.strictEqual(W.fmtFreq(-1), '—');
  assert.strictEqual(W.logfOf(990e3), Math.log10(990e3));
  near(W.freqOfLogf(W.logfOf(990e3)), 990e3, 1e-6);
  return '990 kHz / 100 MHz / 2.4 GHz / 545 THz · 0/NaN/负值拦截';
});

test('波谱计划：定位 log f、可见光往返与 4–22 范围钳制', () => {
  const a = W.planSpectrum(990e3);
  assert(!a.clamped); near(a.logf, 5.995635, 1e-5); near(a.f, 990e3, 1e-3);
  const v = W.planSpectrum(299792458 / 550e-9);
  near(v.logf, 14.7365, 1e-4); assert(!v.clamped);
  const lo = W.planSpectrum(100); assert(lo.clamped); assert.strictEqual(lo.logf, 4); near(lo.f, 1e4, 1e-6);
  const hi = W.planSpectrum(1e25); assert(hi.clamped); assert.strictEqual(hi.logf, 22);
  assert.strictEqual(W.planSpectrum(0), null); assert.strictEqual(W.planSpectrum(NaN), null);
  return '990 kHz → lg f 5.9956 · 550 nm → 14.7365 · 边界 10 kHz/10 ZHz 钳制';
});

test('发射接收计划：中波整定到 10 kHz、ft 锁定与范围钳制', () => {
  const a = W.planComm(990e3);
  assert.strictEqual(a.fc, 990); assert.strictEqual(a.f, 990e3); assert(!a.clamped); assert.strictEqual(a.diffPct, 0); assert(a.note.includes('ft 同步锁定'));
  const b = W.planComm(996e3);
  assert.strictEqual(b.fc, 1000); assert(b.diffPct > 0.3 && b.diffPct < 0.5);
  const fm = W.planComm(100e6);
  assert(fm.clamped); assert.strictEqual(fm.fc, 1600); assert.strictEqual(fm.f, 1600e3); assert(fm.note.includes('钳制到 fc=1600 kHz'));
  const lo = W.planComm(300e3); assert(lo.clamped); assert.strictEqual(lo.fc, 500); assert.strictEqual(lo.f, 500e3);
  assert.strictEqual(W.planComm(0), null); assert.strictEqual(W.planComm(Infinity), null);
  return '990/996 kHz → 990/1000 kHz · 100 MHz→1600 kHz 钳制 · 300 kHz→500 kHz';
});

test('LC 振荡计划：网格内最近解、频率回代、范围钳制与步进合法', () => {
  [990e3, 1e6, 5e6, 700e3].forEach((f) => {
    const p = W.planOsc(f);
    assert(!p.clamped, String(f));
    assert(p.L >= 10 && p.L <= 500 && p.L % 10 === 0, 'L 步进');
    assert(p.C >= 20 && p.C <= 1000 && p.C % 20 === 0, 'C 步进');
    near(p.f, W.oscFreq(p.L, p.C), 1e-6);
    assert(p.diffPct < 1, f + ' 误差 ' + p.diffPct);
  });
  const p900 = W.planOsc(990e3);
  assert(p900.note.includes('L=' + p900.L + ' μH') && p900.note.includes('C=' + p900.C + ' pF'));
  const hi = W.planOsc(100e6); assert(hi.clamped); near(hi.f, W.oscRange().max, 3000); assert(hi.note.includes('钳制到'));
  const lo = W.planOsc(1e3); assert(lo.clamped); near(lo.f, W.oscRange().min, 70); assert.strictEqual(lo.L, 500); assert.strictEqual(lo.C, 1000);
  assert.strictEqual(W.planOsc(-5), null); assert.strictEqual(W.planOsc('abc'), null);
  return '990 kHz → L=' + p900.L + ' μH / C=' + p900.C + ' pF / f≈' + p900.f.toFixed(0) + ' Hz（' + p900.diffPct.toFixed(2) + '%）';
});

test('联动消息：来源/目标校验与单次 take 语义', () => {
  assert.strictEqual(W.make('spectrum', 'spectrum', 990e3), null);
  assert.strictEqual(W.make('spectrum', 'comm', 0), null);
  assert.strictEqual(W.make('unknown', 'comm', 990e3), null);
  const p = W.make('spectrum', 'comm', 990e3);
  assert(p && p.v === 1 && p.from === 'spectrum' && p.to === 'comm' && p.f === 990e3 && p.ts > 0);
  W.clear();
  assert.strictEqual(W.peek('comm'), null);
  assert(W.store(p));
  const pk = W.peek('comm'); assert(pk && pk.f === 990e3); assert.strictEqual(W.peek('osc'), null);
  const tk = W.take('comm'); assert(tk && tk.from === 'spectrum'); assert.strictEqual(W.take('comm'), null);
  const po = W.make('comm', 'osc', 1e6); W.store(po);
  assert.strictEqual(W.take('comm'), null);
  const pk2 = W.peek('osc'); assert(pk2 && pk2.from === 'comm');
  assert(W.take('osc'));
  W.clear();
  return 'make 校验 + store/peek/take 单次消费 + 错目标不误取 + clear';
});

test('物理页联调接线：按钮 id、脚本样式顺序、三视图挂钩与动效降级', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const sp = fs.readFileSync(path.join(LAB, 'phy-spectrum-view.js'), 'utf8');
  const cm = fs.readFileSync(path.join(LAB, 'phy-comm.js'), 'utf8');
  const oc = fs.readFileSync(path.join(LAB, 'phy-osc.js'), 'utf8');
  ['spOpenComm', 'spOpenOsc', 'cmToSpectrum', 'ocToSpectrum'].forEach((id) => assert(html.includes('id="' + id + '"'), id));
  assert(html.includes('href="lab-wave-link.css"') && html.includes('src="lab-wave-link.js"'));
  assert(html.indexOf('src="lab-wave-link.js"') < html.indexOf('src="phy-osc.js"'));
  assert(html.indexOf('href="lab-wave-link.css"') < html.indexOf('href="phy-spectrum.css"') + 200);
  assert(sp.includes("WL.make('spectrum',target,r.f)") && sp.includes('consumeIncoming()') && sp.includes("['spOpenComm','comm'],['spOpenOsc','osc']"));
  assert(sp.includes("WL.take('spectrum')") && sp.includes('WL.planSpectrum(p.f)'));
  assert(cm.includes("WL.take('comm')") && cm.includes('WL.planComm(p.f)') && cm.includes('sendToSpectrum') && cm.includes("WL.make('comm','spectrum',f)"));
  assert(oc.includes("WL.take('osc')") && oc.includes('WL.planOsc(p.f)') && oc.includes('sendToSpectrum') && oc.includes("WL.make('osc','spectrum',f)"));
  const css = fs.readFileSync(path.join(LAB, 'lab-wave-link.css'), 'utf8');
  assert(css.includes('.wave-link-btn') && css.includes('wlPulse') && css.includes('prefers-reduced-motion') && css.includes('animation: none'));
  assert(!css.includes('!important') && !css.includes('/*') && !css.includes('//'));
  return '4 按钮 + CSS/JS 先于三实验 + 三视图 take/plan/store 闭环 + reduced-motion';
});

test('契约与文件纪律：support/suite 登记、零注释、行数上限', () => {
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const s = contract.support.find((x) => x.id === 'lab-wave-link');
  assert(s && s.api === 'LabWaveLink' && s.source === 'lab-wave-link.js' && s.style === 'lab-wave-link.css' && s.kind === 'support' && s.suite === 'lab-phy-wave-link');
  assert.strictEqual(contract.suites[s.suite], 'scripts/check-lab-wave-link.cjs');
  const js = fs.readFileSync(path.join(LAB, 'lab-wave-link.js'), 'utf8');
  assert(js.split(/\r?\n/).length <= 800 && !js.includes('//') && !js.includes('/*') && !js.includes('*/') && !js.includes('!important'));
  const css = fs.readFileSync(path.join(LAB, 'lab-wave-link.css'), 'utf8');
  assert(css.split(/\r?\n/).length <= 120);
  return 'lab-wave-link support + suite · JS ' + js.split(/\r?\n/).length + ' 行 · CSS ' + css.split(/\r?\n/).length + ' 行 · 零注释';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
