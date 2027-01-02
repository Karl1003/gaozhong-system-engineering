const fs = require('fs');
const path = require('path');
const assert = require('assert');
const LAB = path.resolve(__dirname, '..', 'zones', 'lab');
const M = require(path.join(LAB, 'phy-comm.js'));
let pass = 0;
function test(name, fn) { try { const info = fn(); pass++; console.log('PASS  ' + name + '  · ' + info); } catch (e) { console.error('FAIL  ' + name + '  · ' + e.message); process.exitCode = 1; } }
const near = (a, b, eps) => assert(Math.abs(a - b) <= (eps || 1e-6), a + ' ≈ ' + b);

test('v1.0 版本、默认参数、范围与 API', () => {
  assert.strictEqual(M.VERSION, '1.0.0');
  assert.deepStrictEqual(M.DEFAULT, { mode: 'am', fc: 990, fm: 1000, depth: 60, ft: 990 });
  assert.deepStrictEqual(M.RANGE, { fcMin: 500, fcMax: 1600, fcStep: 10, fmMin: 200, fmMax: 4000, fmStep: 100, depthMin: 10, depthMax: 100, depthStep: 5, ftMin: 500, ftMax: 1600, ftStep: 5 });
  assert.strictEqual(M.C_LIGHT, 3e8);
  assert.strictEqual(M.VIS_CYCLES, 12);
  assert.strictEqual(M.FM_MAX_DEV_KHZ, 20);
  assert.strictEqual(M.TUNE_MIN, 500);
  assert.strictEqual(M.TUNE_MAX, 1600);
  assert.strictEqual(M.LOCK_EXACT, 2);
  assert.strictEqual(M.LOCK_NEAR, 15);
  assert(typeof M.calc === 'function' && typeof M.modValue === 'function' && typeof M.demodValue === 'function' && typeof M.csvOf === 'function' && typeof M.recordOf === 'function');
  return '1.0.0 · AM / fc=990 kHz / fm=1000 Hz / depth=60% / ft=990 kHz';
});

test('默认工况：λ=303.03 m、Tc=1.010 μs、m=0.60、B=2.0 kHz、谐振锁定', () => {
  const r = M.calc('am', 990, 1000, 60, 990, 0);
  assert(r);
  near(r.lambda, 303.030303, 1e-4);
  near(r.TcUs, 1.010101, 1e-6);
  near(r.TaMs, 1, 1e-9);
  assert.strictEqual(r.mode, 'am');
  assert.strictEqual(r.modeLabel, '调幅(AM)');
  near(r.m, 0.6, 1e-12);
  near(r.deltaFkHz, 0, 1e-12);
  near(r.bandwidthKHz, 2, 1e-9);
  assert.strictEqual(r.band, '中波广播');
  near(r.tuneErrKHz, 0, 1e-12);
  near(r.lockFactor, 1, 1e-12);
  assert.strictEqual(r.qualityPct, 100);
  assert.strictEqual(r.tuneCode, 'exact');
  assert.strictEqual(r.tuneLabel, '谐振锁定');
  near(r.audioNorm, 0, 1e-12);
  near(r.envNorm, 1, 1e-12);
  near(r.modNorm, 1, 1e-12);
  near(r.demodNorm, 0, 1e-12);
  return 'λ=303.03 m · Tc=1.010 μs · m=0.60 · B=2.0 kHz · 精确谐振';
});

test('AM 调幅：包络 1+m·sin 随音频变化，载波振幅受控，m=1 时包络过零', () => {
  const up = M.calc('am', 990, 1000, 60, 990, 0.25);
  const dn = M.calc('am', 990, 1000, 60, 990, 0.75);
  near(up.audioNorm, 1, 1e-12); near(dn.audioNorm, -1, 1e-12);
  near(up.envNorm, 1.6, 1e-12); near(dn.envNorm, 0.4, 1e-12);
  near(up.modNorm, 1.6, 1e-9);
  near(dn.modNorm, 0.4, 1e-9);
  const full = M.calc('am', 990, 1000, 100, 990, 0.75);
  near(full.envNorm, 0, 1e-12);
  near(full.modNorm, 0, 1e-12);
  assert.strictEqual(M.calc('am', 990, 1000, 30, 990, 0.25).envNorm, 1.3);
  return '相位 0.25 → 包络 1.6；0.75 → 0.4；m=100% → 0';
});

test('FM 调频：Δf=12 kHz、β=12、近似带宽 B=26 kHz，振幅恒定 ≤1', () => {
  const f = M.calc('fm', 990, 1000, 60, 990, 0.2);
  assert.strictEqual(f.mode, 'fm');
  assert.strictEqual(f.modeLabel, '调频(FM)');
  near(f.deltaFkHz, 12, 1e-12);
  near(f.deltaFHz, 12000, 1e-9);
  near(f.beta, 12, 1e-12);
  near(f.bandwidthKHz, 26, 1e-12);
  for (let i = 0; i < 24; i++) assert(Math.abs(M.modValue('fm', 0.6, i / 24, 12)) <= 1.0000001);
  const f100 = M.calc('fm', 990, 2000, 100, 990, 0);
  near(f100.deltaFkHz, 20, 1e-12);
  near(f100.beta, 10, 1e-12);
  near(f100.bandwidthKHz, 44, 1e-12);
  return 'Δf=12 kHz · β=12 · B=26 kHz；深度 100% 时 Δf=20 kHz';
});

test('载波频率与波长：λ=c/fc 成反比、周期成反比，频段边界连续', () => {
  const lo = M.calc('am', 500, 1000, 60, 500, 0);
  const hi = M.calc('am', 1600, 1000, 60, 1600, 0);
  near(lo.lambda, 600, 1e-9); near(hi.lambda, 187.5, 1e-9);
  near(lo.TcUs, 2, 1e-9); near(hi.TcUs, 0.625, 1e-9);
  assert.strictEqual(M.bandOf(500), '长波');
  assert.strictEqual(M.bandOf(526.5), '中波广播');
  assert.strictEqual(M.bandOf(990), '中波广播');
  assert.strictEqual(M.bandOf(1606.5), '中波广播');
  assert.strictEqual(M.bandOf(1700), '短波');
  return '500→600 m / 1600→187.5 m；长波/中波/短波分段';
});

test('调谐回路：误差 |ft−fc| 决定 lockFactor 与 exact/near/far 三态', () => {
  const exact2 = M.calc('am', 990, 1000, 60, 992, 0);
  assert.strictEqual(exact2.tuneCode, 'exact');
  assert.strictEqual(exact2.tuneLabel, '谐振锁定');
  near(exact2.qualityPct, 90, 1e-9);
  const near5 = M.calc('am', 990, 1000, 60, 995, 0);
  assert.strictEqual(near5.tuneCode, 'near');
  assert.strictEqual(near5.tuneLabel, '轻微失谐');
  near(near5.lockFactor, 1 / (1 + Math.pow(5 / 6, 2)), 1e-12);
  const near10 = M.calc('am', 990, 1000, 60, 980, 0);
  assert.strictEqual(near10.tuneCode, 'near');
  near(near10.tuneErrKHz, -10, 1e-12);
  assert(near10.lockFactor < 0.3);
  const far = M.calc('am', 990, 1000, 60, 1020, 0.25);
  assert.strictEqual(far.tuneCode, 'far');
  assert.strictEqual(far.tuneLabel, '失谐');
  near(far.lockFactor, 1 / 26, 1e-12);
  assert(Math.abs(far.demodNorm) < 0.2);
  const far0 = M.calc('am', 990, 1000, 60, 1020, 0);
  near(far0.demodNorm, 0, 1e-12);
  assert.strictEqual(M.tuneStateOf(2), 'exact');
  assert.strictEqual(M.tuneStateOf(2.01), 'near');
  assert.strictEqual(M.tuneStateOf(-15), 'near');
  assert.strictEqual(M.tuneStateOf(15.1), 'far');
  return '0→100%；2 kHz→90%；5 kHz 轻微失谐；10 kHz 26%；30 kHz 失谐 4%';
});

test('调谐标尺纯映射：比例 0/0.5/1 → 500/1050/1600 kHz，步进 5 kHz', () => {
  assert.strictEqual(M.tuneFreqFromRatio(0), 500);
  assert.strictEqual(M.tuneFreqFromRatio(0.5), 1050);
  assert.strictEqual(M.tuneFreqFromRatio(1), 1600);
  assert.strictEqual(M.tuneFreqFromRatio(-3), 500);
  assert.strictEqual(M.tuneFreqFromRatio(9), 1600);
  assert.strictEqual(M.tuneFreqFromRatio(0.3333), 865);
  return '标尺 500–1600 kHz / 步进 5 kHz';
});

test('文案联动：初始/三态解释、AM/FM 公式、图注与结论随工况变化', () => {
  const r = M.calc('am', 990, 1000, 60, 990, 0);
  assert(M.stateText(r, false).includes('尚未发射'));
  assert(M.stateText(r, true).includes('电谐振') && M.stateText(r, true).includes('包络'));
  assert(M.stateText(M.calc('fm', 990, 1000, 60, 990, 0), true).includes('瞬时频率'));
  assert(M.stateText(M.calc('am', 990, 1000, 60, 995, 0), true).includes('轻微失谐'));
  assert(M.stateText(M.calc('am', 990, 1000, 60, 1040, 0), true).includes('失谐'));
  assert(M.formulaText(r).includes('λ = c/f_c = 303.0 m'));
  assert(M.formulaText(r).includes('T_载 = 1/f_c = 1.010 μs'));
  assert(M.formulaText(r).includes('s(t) = A[1 + m·sin(2πf_m t)]·cos(2πf_c t)'));
  assert(M.formulaText(r).includes('m = 0.60') && M.formulaText(r).includes('B = 2f_m = 2.0 kHz'));
  const rf = M.calc('fm', 990, 1000, 60, 990, 0);
  assert(M.formulaText(rf).includes('f(t) = f_c + Δf·sin(2πf_m t)'));
  assert(M.formulaText(rf).includes('Δf = 12.0 kHz') && M.formulaText(rf).includes('β = Δf/f_m = 12.0'));
  assert(M.captionText(r).includes('调幅(AM)') && M.captionText(r).includes('λ=303 m') && M.captionText(r).includes('谐振锁定'));
  assert(M.conclusionText(r).includes('调幅 AM') && M.conclusionText(r).includes('电谐振'));
  assert(M.conclusionText(rf).includes('调频 FM') && M.conclusionText(rf).includes('303.0 m'));
  return '初始/三态/AM·FM 公式/图注/结论全部联动';
});

test('记录体：写入记录本 + 全真数据桥（phy-comm / phy / elec）', () => {
  const rec = M.recordOf(M.calc('am', 990, 1000, 60, 990, 0));
  assert.strictEqual(rec.lab, '物理');
  assert(rec.experiment.includes('无线电波的发射与接收') && rec.experiment.includes('调幅(AM)') && rec.experiment.includes('990 kHz'));
  assert(rec.summary.includes('fc=990 kHz') && rec.summary.includes('λ=303.0 m') && rec.summary.includes('fm=1000 Hz'));
  assert(rec.summary.includes('m=60%') && rec.summary.includes('B=2.0 kHz') && rec.summary.includes('谐振锁定'));
  assert.strictEqual(rec.bridge.source, 'phy-comm');
  assert.strictEqual(rec.bridge.subject, 'phy');
  assert.strictEqual(rec.bridge.stationId, 'elec');
  assert.strictEqual(rec.bridge.experiment, rec.experiment);
  assert.strictEqual(rec.bridge.summary, rec.summary);
  return 'source=phy-comm, subject=phy, station=elec';
});

test('测量表与 CSV：11 列、AM 默认行与 FM 失谐行', () => {
  const t1 = M.trialOf(M.calc('am', 990, 1000, 60, 990, 0), 1);
  const t2 = M.trialOf(M.calc('fm', 1600, 2000, 60, 1580, 0), 2);
  const lines = M.csvOf([t1, t2]);
  assert.strictEqual(lines[0], '次数,调制方式,载波频率fc/kHz,真空波长λ/m,音频频率fm/Hz,调制深度/%,频偏Δf/kHz,占用带宽/kHz,调谐频率ft/kHz,调谐偏差/kHz,接收状态');
  assert.strictEqual(lines[1], '1,调幅(AM),990,303,1000,60,0,2.0,990,0,谐振锁定');
  assert.strictEqual(lines[2], '2,调频(FM),1600,188,2000,60,12.0,28.0,1580,-20,失谐');
  return '2 行 CSV + 11 列表头通过';
});

test('非法参数拦截与相位归一化', () => {
  assert.strictEqual(M.calc('pm', 990, 1000, 60, 990, 0), null);
  assert.strictEqual(M.calc('am', 0, 1000, 60, 990, 0), null);
  assert.strictEqual(M.calc('am', 990, 0, 60, 990, 0), null);
  assert.strictEqual(M.calc('am', 990, 1000, 0, 990, 0), null);
  assert.strictEqual(M.calc('am', 990, 1000, 101, 990, 0), null);
  assert.strictEqual(M.calc('am', 990, 1000, 60, 0, 0), null);
  assert.strictEqual(M.calc('am', 990, 1000, 60), null);
  assert.strictEqual(M.calc('am', NaN, 1000, 60, 990, 0), null);
  near(M.calc('am', 990, 1000, 60, 990).phase, 0, 1e-12);
  near(M.calc('am', 990, 1000, 60, 990, -0.25).phase, 0.75, 1e-12);
  return '8 个非法参数拦截 + 相位缺省 0 / −0.25 归一化为 0.75';
});

test('物理页接线：页签/容器/控件/速查表/脚本顺序/切换钩子/课本书签', () => {
  const html = fs.readFileSync(path.join(LAB, '物理演示.html'), 'utf8');
  const basics = fs.readFileSync(path.join(LAB, 'phy-basics.js'), 'utf8');
  assert(html.includes('data-phy="comm"') && html.includes('id="phy-comm"'));
  assert(html.indexOf('data-phy="comm"') > html.indexOf('data-phy="osc"') && html.indexOf('data-phy="comm"') < html.indexOf('data-phy="problem"'));
  assert(html.includes('id="cmCanvas"') && html.includes('id="cmRun"') && html.includes('id="cmReset"') && html.includes('id="cmSave"') && html.includes('id="cmTuneAuto"'));
  assert(html.includes('id="cmFc" min="500" max="1600" step="10" value="990"'));
  assert(html.includes('id="cmFm" min="200" max="4000" step="100" value="1000"'));
  assert(html.includes('id="cmDepth" min="10" max="100" step="5" value="60"'));
  assert(html.includes('id="cmFt" min="500" max="1600" step="5" value="990"'));
  assert(html.includes('id="cmAm"') && html.includes('id="cmFmMode"'));
  assert(html.includes('id="cmMFc"') && html.includes('id="cmMLambda"') && html.includes('id="cmMFm"') && html.includes('id="cmMDepth"'));
  assert(html.includes('id="cmMTc"') && html.includes('id="cmMDeltaF"') && html.includes('id="cmMBw"') && html.includes('id="cmMTune"') && html.includes('id="cmMQuality"'));
  assert(html.includes('id="cmRecord"') && html.includes('id="cmCsv"') && html.includes('id="cmRows"') && html.includes('id="cmCount"'));
  assert(html.includes('data-cm-row="exact"') && html.includes('data-cm-row="near"') && html.includes('data-cm-row="far"'));
  assert(html.includes('id="cmFormula"') && html.includes('id="cmConclusion"') && html.includes('id="cmCaption"') && html.includes('id="cmSaveMsg"') && html.includes('id="cmWarn"'));
  assert(html.includes('href="全真实验室.html#station-elec"'));
  assert(html.includes('href="phy-comm.css"'));
  assert(html.indexOf('src="phy-comm.js"') > html.indexOf('src="phy-osc.js"') && html.indexOf('src="phy-comm.js"') < html.indexOf('src="phy-basics.js"'));
  assert(basics.includes("$('#phy-comm').style.display=which==='comm'"));
  assert(basics.includes("which==='comm' && window.PhyComm") && basics.includes('window.PhyComm.onShow()'));
  assert(basics.includes("which!=='comm' && window.PhyComm && window.PhyComm.onHide"));
  const v2 = fs.readFileSync(path.join(LAB, 'lab-v2.js'), 'utf8');
  assert(v2.includes("comm:['x2'") && v2.includes('第四章 电磁振荡与电磁波 · 无线电波的发射与接收'));
  return 'tab + canvas + 7 控件 + 9 指标 + 3 行速查 + 深链 + 脚本顺序 + 课本书签';
});

test('联动登记：数据桥 / 单位配方 / 视图路由 / 契约 support+suite / 行数 ≤800', () => {
  const bridge = fs.readFileSync(path.join(LAB, 'lab-data-bridge.js'), 'utf8');
  const units = require(path.join(LAB, 'lab-units.js'));
  const view = fs.readFileSync(path.join(LAB, 'lab-units-view.js'), 'utf8');
  const contract = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'contracts', 'lab-modules.json'), 'utf8').replace(/^\uFEFF/, ''));
  const sup = contract.support.find((x) => x.id === 'phy-comm');
  assert(sup && sup.api === 'PhyComm' && sup.source === 'phy-comm.js' && sup.style === 'phy-comm.css' && sup.kind === 'support');
  assert.strictEqual(contract.suites[sup.suite], 'scripts/check-phy-comm.cjs');
  assert(bridge.includes("'phy-comm': '无线电发射与接收'") && bridge.includes("'phy-comm': '#84cc16'") && bridge.includes('物理演示.html#comm'));
  assert(bridge.includes("var VERSION = '1.22.0'"));
  assert.strictEqual(units.version, '1.17.0');
  assert.strictEqual(units.unitsOf('phy').length,  50);
  assert.strictEqual(units.recipesOf('phy').length,  20);
  ['phy-microphone', 'phy-modulator', 'phy-antenna', 'phy-tuner', 'phy-speaker'].forEach((id) => assert(units.unitById(id), id));
  const recipe = units.recipeById('phy-comm');
  assert(recipe && recipe.linkTab === 'comm' && recipe.name.includes('无线电波'));
  assert.strictEqual(recipe.slots.length, 5);
  assert(units.match('phy-comm', { 'phy-microphone': 1, 'phy-modulator': 1, 'phy-antenna': 2, 'phy-tuner': 1, 'phy-speaker': 1 }).ok);
  assert(view.includes("VERSION = '1.15.0'") && view.includes("recipe.linkTab==='comm'"));
  const lines = fs.readFileSync(path.join(LAB, 'phy-comm.js'), 'utf8').split(/\r?\n/).length;
  assert(lines <= 800, 'phy-comm.js 行数 ' + lines);
  return sup.id + ' / ' + sup.suite + ' / 物理 47 单位 19 配方 / ' + lines + ' 行';
});

console.log('\n' + (process.exitCode ? 'FAIL' : 'ALL PASS') + ' · ' + pass + ' 项');
