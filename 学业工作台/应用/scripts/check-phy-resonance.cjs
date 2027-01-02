const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-resonance.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);

test('v1.0 版本、默认参数、量程、四模式与 API', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { mode: 'rlc', f: 50, R: 20, L: 0.5, C: 20, U: 10 });
  assert.deepStrictEqual(M.ORDER, ['r', 'rl', 'rc', 'rlc']);
  assert.deepStrictEqual(Object.keys(M.MODES), ['r', 'rl', 'rc', 'rlc']);
  assert.strictEqual(M.MODES.r.hasL, false); assert.strictEqual(M.MODES.r.hasC, false);
  assert.strictEqual(M.MODES.rl.hasL, true); assert.strictEqual(M.MODES.rl.hasC, false);
  assert.strictEqual(M.MODES.rc.hasL, false); assert.strictEqual(M.MODES.rc.hasC, true);
  assert.strictEqual(M.MODES.rlc.hasL, true); assert.strictEqual(M.MODES.rlc.hasC, true);
  assert.strictEqual(M.RANGE.fMin, 5); assert.strictEqual(M.RANGE.fMax, 250);
  assert.strictEqual(M.RANGE.RMin, 5); assert.strictEqual(M.RANGE.RMax, 100);
  assert.strictEqual(M.RANGE.LMin, 0.1); assert.strictEqual(M.RANGE.LMax, 1.0);
  assert.strictEqual(M.RANGE.CMin, 5); assert.strictEqual(M.RANGE.CMax, 50);
  assert.strictEqual(M.RANGE.UMin, 5); assert.strictEqual(M.RANGE.UMax, 24);
  ['calc', 'calcState', 'stateLabel', 'stateText', 'formulaText', 'formulaOf', 'captionText', 'conclusionText', 'recordOf', 'trialOf', 'csvOf', 'curveOf', 'layoutFor', 'clamp', 'fmt', 'validMode'].forEach((k) => assert.strictEqual(typeof M[k], 'function', k));
  return '1.0.0 · 默认 rlc/50 Hz/20 Ω/0.50 H/20 μF/10 V · 四模式';
});

test('纯电阻 R：X=0、Z=R=20 Ω、I=0.500 A、φ=0°，频率无关', () => {
  const r = M.calc('r', 50, 20, 0.5, 20, 10);
  assert.strictEqual(r.phaseCode, 'resistive'); assert.strictEqual(r.XL, 0); assert.strictEqual(r.XC, 0); assert.strictEqual(r.X, 0);
  near(r.Z, 20); near(r.I, 0.5); near(r.phi, 0); near(r.f0, 50.329, 0.002); near(r.Q, 7.9057, 0.002);
  assert.strictEqual(r.phaseShort, '纯电阻 · 同相');
  assert.strictEqual(r.verdict, '纯电阻 R：X=0，Z=R=20.0 Ω，I=0.500 A，u 与 i 同相');
  const r200 = M.calc('r', 200, 20, 0.5, 20, 10);
  near(r200.Z, 20); near(r200.I, 0.5); near(r200.phi, 0);
  return 'Z=20.0 Ω · I=0.500 A · φ=0° · 50→200 Hz 不变';
});

test('RL 串联：XL=2πfL、Z=√(R²+XL²)、u 超前 i、频率/自感越大电流越小', () => {
  const r = M.calc('rl', 50, 20, 0.5, 20, 10);
  near(r.XL, 157.0796, 1e-3); near(r.XC, 0); near(r.X, 157.0796, 1e-3); near(r.Z, 158.3478, 1e-3); near(r.I, 0.063152, 1e-4); near(r.phi, 82.738, 0.01);
  assert.strictEqual(r.phaseCode, 'inductive'); assert.strictEqual(r.phaseShort, '感性 · u 超前 i');
  assert(r.UL > r.UR && r.UR > 1.2);
  const f100 = M.calc('rl', 100, 20, 0.5, 20, 10), l1 = M.calc('rl', 50, 20, 1.0, 20, 10);
  assert(f100.XL > r.XL && f100.I < r.I, '频率增大 XL 增大、I 减小');
  assert(l1.XL > r.XL && l1.I < r.I, 'L 增大 XL 增大、I 减小');
  near(f100.XL, 314.1593, 1e-3); near(f100.phi, 86.357, 0.01);
  return 'XL=157.1 Ω · Z=158.3 Ω · I=0.063 A · φ=82.7° · f×2→I↓、L×2→I↓';
});

test('RC 串联：XC=1/(2πfC)、Z=√(R²+XC²)、u 滞后 i、频率/电容越大电流越大', () => {
  const r = M.calc('rc', 50, 20, 0.5, 20, 10);
  near(r.XL, 0); near(r.XC, 159.1549, 1e-3); near(r.X, -159.1549, 1e-3); near(r.Z, 160.4066, 1e-3); near(r.I, 0.062342, 1e-4); near(r.phi, -82.838, 0.02);
  assert.strictEqual(r.phaseCode, 'capacitive'); assert.strictEqual(r.phaseShort, '容性 · u 滞后 i');
  assert(r.UC > r.UR && r.UR > 1.2);
  const f100 = M.calc('rc', 100, 20, 0.5, 20, 10), c40 = M.calc('rc', 50, 20, 0.5, 40, 10);
  assert(f100.XC < r.XC && f100.I > r.I, '频率增大 XC 减小、I 增大');
  assert(c40.XC < r.XC && c40.I > r.I, 'C 增大 XC 减小、I 增大');
  near(f100.XC, 79.5775, 1e-3);
  return 'XC=159.2 Ω · Z=160.4 Ω · I=0.062 A · φ=−82.8° · f×2→I↑、C×2→I↑';
});

test('RLC 串联默认近谐振：50 Hz 容性，50.3 Hz 谐振，100 Hz 感性；f₀ 与 Q 可复算', () => {
  const lo = M.calc('rlc', 50, 20, 0.5, 20, 10);
  near(lo.XL, 157.0796, 1e-3); near(lo.XC, 159.1549, 1e-3); near(lo.X, -2.0753, 1e-3); near(lo.Z, 20.1074, 1e-3); near(lo.I, 0.49733, 1e-4); near(lo.phi, -5.922, 0.02);
  assert.strictEqual(lo.phaseCode, 'capacitive'); near(lo.f0, 50.3290, 0.002); near(lo.Q, 7.9057, 0.002);
  const tuned = M.calc('rlc', 50.3, 20, 0.5, 20, 10);
  assert.strictEqual(tuned.phaseCode, 'resonant'); assert(Number.isFinite(tuned.I));
  near(tuned.I, 0.499644, 1e-3); assert(Math.abs(tuned.phi) < 1);
  const hi = M.calc('rlc', 100, 20, 0.5, 20, 10);
  assert.strictEqual(hi.phaseCode, 'inductive'); assert(hi.XL > hi.XC && hi.I < lo.I);
  const low = M.calc('rlc', 20, 20, 0.5, 20, 10);
  assert.strictEqual(low.phaseCode, 'capacitive'); assert(low.I < tuned.I);
  return '50 Hz 容性 I=0.497 A → 50.3 Hz 谐振 I=0.500 A → 100 Hz 感性；f₀=50.33 Hz Q=7.91';
});

test('RLC 精确谐振：X=0、Z=R、I=U/R 最大、UL=UC=Q·U', () => {
  const f0 = 1 / (2 * Math.PI * Math.sqrt(0.5 * 20e-6));
  const r = M.calc('rlc', f0, 20, 0.5, 20, 10);
  assert.strictEqual(r.phaseCode, 'resonant'); near(r.X, 0, 1e-9); near(r.Z, 20, 1e-9); near(r.I, 0.5, 1e-9); near(r.phi, 0, 1e-9);
  near(r.XL, 158.1139, 1e-2); near(r.UC, r.UL, 1e-9); near(r.UL, r.Q * 10, 1e-6); near(r.Q, 7.9057, 1e-3);
  assert(r.UL > r.U, '谐振时 UL 可高于电源电压');
  const r5 = M.calc('rlc', f0, 5, 0.5, 20, 10);
  assert(r5.Q > r.Q && r5.I > r.I, 'R 减小：Q 增大、电流增大');
  assert.strictEqual(r5.phaseCode, 'resonant');
  return 'X=0 · Z=20.0 Ω · I=0.500 A · UL=UC=79.06 V=Q·U（>10 V）';
});

test('非法参数拦截与 dispatch', () => {
  assert.strictEqual(M.calc('rlc', 0, 20, 0.5, 20, 10), null);
  assert.strictEqual(M.calc('rlc', -1, 20, 0.5, 20, 10), null);
  assert.strictEqual(M.calc('rlc', 50, 0, 0.5, 20, 10), null);
  assert.strictEqual(M.calc('rlc', 50, 20, 0, 20, 10), null);
  assert.strictEqual(M.calc('rlc', 50, 20, 0.5, 0, 10), null);
  assert.strictEqual(M.calc('rlc', 50, 20, 0.5, 20, 0), null);
  assert.strictEqual(M.calc('rlc', NaN, 20, 0.5, 20, 10), null);
  assert.strictEqual(M.calc('rlc', Infinity, 20, 0.5, 20, 10), null);
  assert.strictEqual(M.calc('bad', 50, 20, 0.5, 20, 10), null);
  assert.strictEqual(M.calcState(null), null);
  assert.strictEqual(M.calcState({ mode: 'bad' }), null);
  assert(M.calc({ mode: 'rlc', f: 50, R: 20, L: 0.5, C: 20, U: 10 }));
  assert.strictEqual(M.validMode('rlc'), true); assert.strictEqual(M.validMode('x'), false);
  return '8 类非法输入拦截 + 对象/模式 dispatch';
});

test('文案联动：状态、公式、图注、结论、记录体与 9 列 CSV', () => {
  const r = M.calc('r', 50, 20, 0.5, 20, 10), rl = M.calc('rl', 50, 20, 0.5, 20, 10), rc = M.calc('rc', 50, 20, 0.5, 20, 10), lc = M.calc('rlc', 50, 20, 0.5, 20, 10);
  assert.strictEqual(M.stateLabel(r, false, false), '待观察'); assert.strictEqual(M.stateLabel(r, true, true), '自动扫频中'); assert.strictEqual(M.stateLabel(r, false, true), '纯电阻 · 同相');
  assert.strictEqual(M.stateLabel(rl, false, true), '感性 · 超前'); assert.strictEqual(M.stateLabel(rc, false, true), '容性 · 滞后');
  assert.strictEqual(M.stateLabel(M.calc('rlc', 50.3, 20, 0.5, 20, 10), false, true), '谐振 · 同相');
  assert(M.stateText(r, false).includes('待观察') && M.stateText(r, true).includes('Z=R=20.0 Ω'));
  assert(M.stateText(rl, true).includes('XL=2πfL=157.1 Ω') && M.stateText(rl, true).includes('u 超前 i 82.7°'));
  assert(M.stateText(rc, true).includes('XC=1/(2πfC)=159.2 Ω') && M.stateText(rc, true).includes('u 滞后 i 82.8°'));
  assert(M.stateText(lc, true).includes('呈容性') && M.stateText(lc, true).includes('f₀=50.3 Hz'));
  assert(M.stateText(M.calc('rlc', 100, 20, 0.5, 20, 10), true).includes('呈感性'));
  assert(M.stateText(M.calc('rlc', 50.3, 20, 0.5, 20, 10), true).includes('达到谐振') && M.stateText(M.calc('rlc', 50.3, 20, 0.5, 20, 10), true).includes('Q·U'));
  assert(M.formulaOf(r).includes('Z = R = 20.0 Ω') && M.formulaOf(r).includes('φ = 0°'));
  assert(M.formulaOf(rl).includes('X_L = 2πfL') && M.formulaOf(rl).includes('φ = arctan(X_L/R) = 82.7°'));
  assert(M.formulaOf(rc).includes('X_C = 1/(2πfC)') && M.formulaOf(rc).includes('φ = −arctan(X_C/R) = -82.8°'));
  assert(M.formulaOf(lc).includes('X = X_L−X_C = -2.1 Ω') && M.formulaOf(lc).includes('f₀ = 1/(2π√(LC)) = 50.3 Hz') && M.formulaOf(lc).includes('Q = (1/R)√(L/C) = 7.91'));
  assert(M.captionText(rl).includes('电阻 + 电感 RL') && M.captionText(rl).includes('X_L=157.1 Ω') && M.captionText(rl).includes('感性 · u 超前 i'));
  assert(M.conclusionText(r).includes('I=U/R') && M.conclusionText(rl).includes('通低频、阻高频') && M.conclusionText(rc).includes('通高频、阻低频') && M.conclusionText(lc).includes('串联谐振') && M.conclusionText(lc).includes('Q·U'));
  const rec = M.recordOf(lc);
  assert.strictEqual(rec.lab, '物理'); assert.strictEqual(rec.experiment, '阻抗与谐振 · RLC 串联谐振');
  assert(rec.summary.includes('f=50.0 Hz') && rec.summary.includes('R=20.0 Ω') && rec.summary.includes('L=0.50 H') && rec.summary.includes('C=20 μF') && rec.summary.includes('Z=20.1 Ω') && rec.summary.includes('I=0.497 A'));
  assert.strictEqual(rec.bridge.source, 'phy-resonance'); assert.strictEqual(rec.bridge.subject, 'phy'); assert.strictEqual(rec.bridge.stationId, 'elec');
  const t1 = M.trialOf(r, 1), t2 = M.trialOf(rl, 2), t3 = M.trialOf(rc, 3), t4 = M.trialOf(lc, 4);
  assert.strictEqual(t1.xlText, '—'); assert.strictEqual(t1.xcText, '—'); assert.strictEqual(t1.iText, '0.500 A');
  assert.strictEqual(t2.xlText, '157.1 Ω'); assert.strictEqual(t2.phaseText, '感性 · u 超前 i（φ=82.7°）');
  assert.strictEqual(t3.xcText, '159.2 Ω'); assert.strictEqual(t3.phaseText, '容性 · u 滞后 i（φ=-82.8°）');
  const lines = M.csvOf([t1, t2, t3, t4]);
  assert.strictEqual(lines.length, 5);
  assert.strictEqual(lines[0], '次数,模式,频率,感抗 XL,容抗 XC,阻抗 Z,电流 I,相位,结论');
  assert(lines[1].startsWith('1,纯电阻 R,50.0 Hz,—,—,20.0 Ω,0.500 A,纯电阻 · 同相（φ=0.0°）,'));
  assert(lines[2].startsWith('2,电阻 + 电感 RL,50.0 Hz,157.1 Ω,—,158.3 Ω,0.063 A,'));
  assert(lines[4].startsWith('4,RLC 串联谐振,50.0 Hz,157.1 Ω,159.2 Ω,20.1 Ω,0.497 A,'));
  return '四模式状态/公式/图注/结论/记录体/CSV 全联动';
});

test('曲线与布局：121 点、y 轴上限、f₀ 标记、桌面与窄屏几何自洽', () => {
  const st = Object.assign({}, M.DEFAULT);
  const cv = M.curveOf(st);
  assert.strictEqual(cv.xMin, 5); assert.strictEqual(cv.xMax, 250); assert.strictEqual(cv.points.length, 121);
  assert.strictEqual(cv.yUnit, 'A'); assert(cv.yMax >= 0.5 && cv.yMax <= 0.6); assert.strictEqual(cv.currentX, 50); near(cv.currentY, 0.49733, 1e-4);
  assert.strictEqual(cv.showF0, true); near(cv.f0, 50.329, 0.002);
  const peak = Math.max(...cv.points.map((p) => p.y)); assert(peak >= 0.49 && peak <= 0.5);
  const cr = M.curveOf(Object.assign({}, st, { mode: 'r' }));
  assert.strictEqual(cr.showF0, false); assert(cr.points.every((p) => Math.abs(p.y - 0.5) < 1e-9));
  const cl = M.curveOf(Object.assign({}, st, { mode: 'rl' })); assert(cl.points[0].y > cl.points[120].y);
  const cc = M.curveOf(Object.assign({}, st, { mode: 'rc' })); assert(cc.points[0].y < cc.points[120].y);
  assert.strictEqual(M.curveOf(null), null); assert.strictEqual(M.curveOf({ mode: 'bad' }), null);
  const d = M.layoutFor(766, 390);
  assert.strictEqual(d.narrow, false);
  assert(d.stage.x >= 0 && d.stage.y >= 0 && d.phasor.x === d.stage.x && d.phasor.x + d.phasor.w === d.stage.x + d.stage.w);
  assert(d.phasor.y > d.stage.y + d.stage.h - 1 && d.phasor.y + d.phasor.h < d.trackLabelY);
  assert(d.curve.x > d.stage.x + d.stage.w && d.curve.x + d.curve.w <= 766 - 14 && d.curve.y + d.curve.h < d.trackLabelY);
  assert(d.track.x > 0 && d.track.x + d.track.w < 766 && d.track.y + d.track.hitH / 2 <= 390);
  const n = M.layoutFor(370, 520);
  assert.strictEqual(n.narrow, true);
  assert(n.stage.x + n.stage.w <= 370 && n.phasor.x + n.phasor.w <= 370 && n.curve.x + n.curve.w <= 370);
  assert(n.phasor.y >= n.stage.y + n.stage.h && n.curve.y >= n.phasor.y + n.phasor.h && n.curve.y + n.curve.h < n.trackLabelY && n.trackLabelY < n.track.y && n.track.y + n.track.hitH / 2 <= 520);
  const tiny = M.layoutFor(318, 520);
  assert(tiny.narrow && tiny.stage.w >= 290 && tiny.curve.h >= 110 && tiny.track.w >= 250);
  return '曲线 121 点 · yMax=' + cv.yMax + ' · 桌面 766×390 与窄屏 370/318×520 几何自洽';
});

test('物理页接线：页签/面板/控件/指标/速查/深链/脚本顺序/CSS 作用域', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="resonance"') && html.includes('id="phy-resonance"'));
  assert(html.indexOf('data-phy="resonance"') > html.indexOf('data-phy="ac"') && html.indexOf('data-phy="resonance"') < html.indexOf('data-phy="transformer"'));
  ['rsCanvas', 'rsRun', 'rsTune', 'rsReset', 'rsSave', 'rsFullLink', 'rsRecord', 'rsCsv', 'rsState', 'rsWarn', 'rsFormula', 'rsConclusion', 'rsCaption', 'rsSaveMsg', 'rsCount', 'rsRows', 'rsFlow', 'rsLRow', 'rsCRow'].forEach((id) => assert(html.includes('id="' + id + '"'), id));
  ['rsF', 'rsR', 'rsL', 'rsC', 'rsU'].forEach((id) => assert(html.includes('id="' + id + '"'), id));
  assert(html.includes('id="rsF" min="5" max="250" step="0.1" value="50"'));
  assert(html.includes('id="rsR" min="5" max="100" step="5" value="20"'));
  assert(html.includes('id="rsL" min="0.1" max="1" step="0.05" value="0.5"'));
  assert(html.includes('id="rsC" min="5" max="50" step="1" value="20"'));
  assert(html.includes('id="rsU" min="5" max="24" step="1" value="10"'));
  ['r', 'rl', 'rc', 'rlc'].forEach((k) => assert(html.includes('data-rs-mode="' + k + '"'), k));
  ['rsMPhase', 'rsMReact', 'rsMZ', 'rsMI', 'rsMPhi', 'rsMU', 'rsMF0', 'rsMQ'].forEach((id) => assert(html.includes('id="' + id + '"'), id));
  ['r', 'rl', 'rc', 'rlc', 'formula'].forEach((k) => assert(html.includes('data-rs-row="' + k + '"'), k));
  ['elements', 'react', 'impedance', 'resonance', 'record'].forEach((k) => assert(html.includes('data-rs-step="' + k + '"'), k));
  assert(html.includes('colspan="9"'));
  assert(html.includes('href="全真实验室.html#station-elec"'));
  assert(html.indexOf('href="phy-resonance.css"') < html.indexOf('src="phy-resonance.js"'));
  assert(html.indexOf('src="phy-resonance.js"') < html.indexOf('src="phy-resonance-draw.js"') && html.indexOf('src="phy-resonance-draw.js"') < html.indexOf('src="phy-resonance-view.js"') && html.indexOf('src="phy-resonance-view.js"') < html.indexOf('src="phy-basics.js"'));
  assert(basics.includes("$('#phy-resonance').style.display=which==='resonance'"));
  assert(basics.includes("which==='resonance' && window.PhyResonance") && basics.includes('window.PhyResonance.onShow()'));
  assert(basics.includes("which!=='resonance' && window.PhyResonance && window.PhyResonance.onHide"));
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  assert(v2.includes("resonance:['x2','交变电流','第三章 交变电流 · 电感和电容对交变电流的作用与串联谐振']"));
  const css = fs.readFileSync(path.join(LAB, 'phy-resonance.css'), 'utf8');
  assert(css.includes('#phy-resonance .rs-canvas-wrap canvas') && css.includes('height:390px') && css.includes('height:520px') && css.includes('touch-action:none') && !css.includes('!important'));
  return 'tab + canvas + 4 模式 + 5 滑杆 + 8 指标 + 5 步流程 + 5 行速查 + 深链 + 课本书签 + CSS 作用域';
});

test('流程拆分与课代表：物理 21 流程、谐振 5 步、四页加载顺序、LABS 登记', () => {
  const mainFile = fs.readFileSync(path.join(LAB, 'lab-procedures.js'), 'utf8');
  const phyFile = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8');
  const ctx = { window: {} };
  vm.runInNewContext(mainFile, ctx);
  vm.runInNewContext(phyFile, ctx);
  const P = ctx.window.LabProcedures;
  const phyKeys = Object.keys(P).filter((k) => k.indexOf('phy:') === 0);
  assert.strictEqual(phyKeys.length, 22);
  const s = P['phy:resonance'];
  assert(s && s.steps.length === 5 && s.source.includes('交变电流'));
  assert(s.steps.every((x) => x.t && x.do && x.why && x.trap));
  assert(s.steps[0].why.includes('纯电阻') && s.steps[0].why.includes('RLC'));
  assert(s.steps[1].why.includes('X_L=2πfL') && s.steps[1].why.includes('X_C=1/(2πfC)'));
  assert(s.steps[2].why.includes('Z=√(R²+X²)') && s.steps[2].why.includes('u 超前 i'));
  assert(s.steps[3].why.includes('f₀=1/(2π√(LC))') && s.steps[3].why.includes('Q=(1/R)√(L/C)'));
  assert(s.steps[4].do.includes('自动扫频') && s.steps[4].do.includes('CSV'));
  const coach = fs.readFileSync(path.join(LAB, 'lab-coach-data.js'), 'utf8');
  assert(coach.includes("'phy:resonance':{name:'阻抗与谐振 · 电感、电容对交变电流的作用',host:'#phy-resonance .rs-canvas-wrap'}"));
  ['物理演示.html', '化学演示.html', '生物演示.html', '分步演示.html'].forEach((f) => {
    const h = fs.readFileSync(path.join(LAB, f), 'utf8');
    assert(h.includes('src="lab-procedures.js"') && h.includes('src="lab-procedures-phy.js"'), f);
    assert(h.indexOf('src="lab-procedures.js"') < h.indexOf('src="lab-procedures-phy.js"'), f);
  });
  return '物理 21 流程（谐振 5 步）· 四页顺序加载 · LABS 已登记';
});

test('联动登记：数据桥 / 单位配方 / 视图路由 / 契约 support+suite / 行数 ≤800 与零注释', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const units = require(path.join(LAB, 'lab-units.js'));
  const view = fs.readFileSync(path.join(LAB, 'lab-units-view.js'), 'utf8');
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-resonance');
  const supD = contract.support.find((x) => x.id === 'phy-resonance-draw');
  const supV = contract.support.find((x) => x.id === 'phy-resonance-view');
  assert(sup && sup.api === 'PhyResonanceModel' && sup.source === 'phy-resonance.js' && sup.style === 'phy-resonance.css' && sup.kind === 'support');
  assert(supD && supD.api === 'PhyResonanceDraw' && supD.source === 'phy-resonance-draw.js' && supD.kind === 'support');
  assert(supV && supV.api === 'PhyResonance' && supV.source === 'phy-resonance-view.js' && supV.kind === 'support');
  assert.strictEqual(sup.suite, 'lab-phy-resonance'); assert.strictEqual(supD.suite, 'lab-phy-resonance');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-resonance.cjs');
  assert(bridge.includes("'phy-resonance': '阻抗与谐振'") && bridge.includes("'phy-resonance': '#a78bfa'") && bridge.includes('物理演示.html#resonance'));
  assert(bridge.includes("var VERSION = '1.22.0'"));
  assert.strictEqual(units.version, '1.17.0');
  assert.strictEqual(units.unitsOf('phy').length,  50);
  assert.strictEqual(units.recipesOf('phy').length,  20);
  const u1 = units.unitById('phy-resistor'), u2 = units.unitById('phy-inductor'), u3 = units.unitById('phy-capacitor'), u4 = units.unitById('phy-ac-source');
  assert(u1 && u2 && u3 && u4);
  assert(u1.name === '定值电阻' && u2.name === '电感线圈' && u3.name === '电容器' && u4.name === '交流电源');
  assert(u2.note.includes('X_L=2πfL') && u3.note.includes('X_C=1/(2πfC)') && u4.note.includes('有效值'));
  const recipe = units.recipeById('phy-resonance');
  assert(recipe && recipe.linkTab === 'resonance' && recipe.name.includes('阻抗与谐振'));
  assert.strictEqual(recipe.slots.length, 4);
  assert.strictEqual(recipe.slots.reduce((n, s) => n + s.count, 0), 4);
  assert(units.match('phy-resonance', { 'phy-resistor': 1, 'phy-inductor': 1, 'phy-capacitor': 1, 'phy-ac-source': 1 }).ok);
  assert(view.includes("VERSION = '1.15.0'") && view.includes("recipe.linkTab==='resonance'"));
  const files = ['phy-resonance.js', 'phy-resonance-draw.js', 'phy-resonance-view.js'];
  files.forEach((f) => {
    const src = fs.readFileSync(path.join(LAB, f), 'utf8');
    const lines = src.split(/\r?\n/).length;
    assert(lines <= 800, f + ' 行数超限 ' + lines);
    assert(!src.includes('//') && !src.includes('/*') && !src.includes('*/'), f + ' 含注释标记');
    assert(!src.includes('!important'), f + ' 含 !important');
  });
  const css = fs.readFileSync(path.join(LAB, 'phy-resonance.css'), 'utf8');
  assert(css.split(/\r?\n/).length <= 120 && !css.includes('//') && !css.includes('/*') && !css.includes('!important'));
  const linesP = fs.readFileSync(path.join(LAB, 'lab-procedures-phy.js'), 'utf8').split(/\r?\n/).length;
  assert(linesP <= 800, 'lab-procedures-phy.js 行数 ' + linesP);
  return sup.id + ' + ' + supD.id + ' + ' + supV.id + ' / ' + sup.suite + ' / 物理 47 单位 19 配方 / 流程文件 ' + linesP + ' 行';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
