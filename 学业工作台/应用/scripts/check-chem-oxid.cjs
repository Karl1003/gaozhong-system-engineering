'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.resolve(__dirname, '..');
const lab = path.join(root, 'zones', 'lab');
const m = require(path.join(lab, 'chem-oxid.js'));
let total = 0, fail = 0;
function t(name, fn) { total++; try { fn(); console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' :: ' + e.message); } }
function heatToHot(s) { m.setLamp(s, true); let tt = 0; while (m.phaseOf(s) !== 'hot' && tt < 30) { m.step(s, 0.05); tt += 0.05; } return tt; }
function dipUntilCycle(s, n) { let tt = 0; while (s.cycles < n && tt < 30) { m.step(s, 0.05); tt += 0.05; } return tt; }

t('模块版本 1.0.0 且三条方程式齐全', () => {
  assert.strictEqual(m.version, '1.0.0');
  assert.ok(m.EQ.oxidize.includes('2Cu + O₂'));
  assert.ok(m.EQ.reduce.includes('CH₃CH₂OH + CuO'));
  assert.ok(m.EQ.overall.includes('2CH₃CHO'));
  assert.strictEqual(m.TIPS.length, 4);
});
t('默认状态：空气中、未点燃、25 °C、CuO 覆盖 0、0 次循环', () => {
  const s = m.create();
  assert.strictEqual(s.pos, 'air');
  assert.strictEqual(s.lampOn, false);
  assert.strictEqual(s.tempC, 25);
  assert.strictEqual(s.oxide, 0);
  assert.strictEqual(s.cycles, 0);
  assert.strictEqual(s.wireG, 0.64);
  assert.strictEqual(m.wireMmol(s), 10);
  assert.strictEqual(m.phaseOf(s), 'ready');
});
t('点燃酒精灯灼烧：升温并氧化变黑，最终进入 hot', () => {
  const s = m.create();
  const tt = heatToHot(s);
  assert.ok(tt > 1 && tt < 6, '耗时异常 ' + tt);
  assert.ok(s.tempC >= 440, '温度 ' + s.tempC);
  assert.ok(s.oxide >= 0.94, '氧化覆盖 ' + s.oxide);
  assert.ok(s.o2Mmol > 4 && s.o2Mmol <= 5, 'O₂ ' + s.o2Mmol);
  assert.strictEqual(m.phaseOf(s), 'hot');
});
t('熄灯后回落：hot 状态退出为 cooling', () => {
  const s = m.create();
  heatToHot(s);
  m.setLamp(s, false);
  assert.strictEqual(m.phaseOf(s), 'cooling');
  for (let i = 0; i < 100; i++) m.step(s, 0.1);
  assert.ok(s.tempC < 100, '冷却后温度 ' + s.tempC);
  assert.ok(s.oxide >= 0.94, 'CuO 仍为黑色');
});
t('tube 中禁止点燃酒精灯（安全约束）', () => {
  const s = m.create();
  heatToHot(s);
  m.setPos(s, 'tube');
  const r = m.setLamp(s, true);
  assert.strictEqual(r.ok, false);
  assert.ok(r.reason.includes('乙醇'));
  assert.strictEqual(s.lampOn, false);
});
t('带灯插入乙醇：自动熄灯并提示先撤走酒精灯', () => {
  const s = m.create();
  heatToHot(s);
  const r = m.setPos(s, 'tube');
  assert.strictEqual(r.ok, true);
  assert.strictEqual(s.lampOn, false);
  assert.ok(r.note.includes('自动撤走酒精灯'));
  assert.ok(s.dipFrom >= 0.94);
});
t('完整一轮：黑→红、cycles+1、乙醛≈覆盖量×n(Cu)、O₂≈乙醛/2', () => {
  const s = m.create();
  heatToHot(s);
  m.setPos(s, 'tube');
  assert.strictEqual(m.phaseOf(s), 'reducing');
  const tt = dipUntilCycle(s, 1);
  assert.ok(tt > 0 && tt < 6, '还原耗时 ' + tt);
  assert.strictEqual(s.oxide, 0);
  assert.strictEqual(s.cycles, 1);
  assert.strictEqual(m.phaseOf(s), 'reduced');
  const expectYield = s.runs[0].from * 10;
  assert.ok(Math.abs(s.acetaldehydeMmol - expectYield) < 0.05, '乙醛 ' + s.acetaldehydeMmol + ' vs ' + expectYield);
  assert.ok(Math.abs(s.o2Mmol * 2 - s.acetaldehydeMmol) < 0.05, 'O₂ 与乙醛不守恒');
  assert.ok(Math.abs(s.waterMmol - s.acetaldehydeMmol) < 0.001);
  assert.ok(Math.abs(s.ethanolUsedMmol - s.acetaldehydeMmol) < 0.001);
  assert.strictEqual(s.runs.length, 1);
});
t('连续两轮：产量与耗氧按轮累积', () => {
  const s = m.create();
  heatToHot(s);
  m.setPos(s, 'tube');
  dipUntilCycle(s, 1);
  m.setPos(s, 'air');
  heatToHot(s);
  m.setPos(s, 'tube');
  dipUntilCycle(s, 2);
  assert.strictEqual(s.cycles, 2);
  assert.ok(s.acetaldehydeMmol > 18.5 && s.acetaldehydeMmol <= 20, '累计乙醛 ' + s.acetaldehydeMmol);
  assert.ok(s.o2Mmol > 9.2 && s.o2Mmol <= 10, '累计 O₂ ' + s.o2Mmol);
});
t('未灼烧直接插入乙醇：dipped 且不产生乙醛', () => {
  const s = m.create();
  const r = m.setPos(s, 'tube');
  assert.ok(r.note.includes('CuO 很少'));
  assert.strictEqual(m.phaseOf(s), 'dipped');
  for (let i = 0; i < 60; i++) m.step(s, 0.1);
  assert.strictEqual(s.cycles, 0);
  assert.strictEqual(s.acetaldehydeMmol, 0);
});
t('冷铜丝（<130 °C）插入乙醇：几乎不反应', () => {
  const s = m.create();
  heatToHot(s);
  m.setPos(s, 'air');
  m.setLamp(s, false);
  while (s.tempC > 100) m.step(s, 0.1);
  const r = m.setPos(s, 'tube');
  assert.ok(r.note.includes('温度已偏低'));
  for (let i = 0; i < 60; i++) m.step(s, 0.1);
  assert.strictEqual(s.cycles, 0);
  assert.ok(s.acetaldehydeMmol < 0.2);
});
t('铜丝质量：0.32/0.64/1.28 g 对应 5/10/20 mmol，越界自动钳制', () => {
  const s = m.create();
  m.setWire(s, 0.32); assert.strictEqual(s.wireG, 0.32); assert.strictEqual(m.wireMmol(s), 5);
  m.setWire(s, 1.28); assert.strictEqual(m.wireMmol(s), 20);
  m.setWire(s, 9); assert.strictEqual(s.wireG, 1.28);
  m.setWire(s, 0.01); assert.strictEqual(s.wireG, 0.32);
  assert.ok(s.lastEvent.includes('已更换铜丝'));
});
t('summary 含实验名、阶段、乙醛、耗氧与总反应', () => {
  const s = m.create();
  heatToHot(s);
  m.setPos(s, 'tube');
  dipUntilCycle(s, 1);
  const sum = m.summary(s);
  ['乙醇的催化氧化', '已变红', '乙醛', 'O₂', '总反应', 'mmol'].forEach(k => assert.ok(sum.includes(k), '摘要缺 ' + k));
});
t('化学演示 HTML 已接入页签、面板、样式和脚本', () => {
  const html = fs.readFileSync(path.join(lab, '化学演示.html'), 'utf8');
  assert.ok(html.includes('<link rel="stylesheet" href="chem-oxid.css">'));
  assert.ok(html.includes('<script src="chem-oxid.js"></script>'));
  assert.ok(html.includes('data-chem="oxid"'));
  assert.ok(html.includes('id="chem-oxid"'));
  ['oxFlow', 'oxArt', 'oxCanvas', 'oxPhase', 'oxTemp', 'oxCover', 'oxYield', 'oxCycles', 'oxTheory', 'oxTag', 'oxPhen', 'oxHint', 'oxName', 'oxMass', 'oxMassLbl', 'oxLamp', 'oxDip', 'oxAuto', 'oxReset', 'oxSave', 'oxFullLink', 'oxCsv', 'oxRows', 'oxCount', 'oxTips', 'oxEqTotal'].forEach(id => assert.ok(html.includes('id="' + id + '"'), '缺少 #' + id));
  assert.ok(html.includes('href="全真实验室.html#station-bench"'));
  assert.ok(html.indexOf('chem-oxid.js') < html.indexOf('chem-exam.js'));
  assert.ok(html.indexOf('chem-electrochem.js') < html.indexOf('chem-oxid.js'));
});
t('保存记录同步写入全真数据桥（source=chem-oxid / station=bench / subject=chem）', () => {
  const js = fs.readFileSync(path.join(lab, 'chem-oxid.js'), 'utf8');
  assert.ok(js.includes('root.LabDataBridge.record3D'));
  assert.ok(js.includes("source: 'chem-oxid'") && js.includes("subject: 'chem'") && js.includes("stationId: 'bench'"));
  assert.ok(js.includes('LabNotebook.add'));
  assert.ok(js.indexOf('LabNotebook.add') < js.indexOf('LabDataBridge.record3D'));
  assert.ok(js.includes('downloadCsv') && js.includes('乙醇的催化氧化-实验记录.csv'));
});
t('chem-basics.js 已接入 oxid 页签显隐、onShow 与 onHide', () => {
  const js = fs.readFileSync(path.join(lab, 'chem-basics.js'), 'utf8');
  assert.ok(js.includes("which==='oxid'"));
  assert.ok(js.includes('window.ChemOxid') && js.includes('window.ChemOxid.onShow()'));
  assert.ok(js.includes('window.ChemOxid.onHide'));
});
t('rAF 门控与 reduced-motion：rAF 只在 ensureLoop 与 tick 续帧，降级用定时器', () => {
  const js = fs.readFileSync(path.join(lab, 'chem-oxid.js'), 'utf8');
  const hits = js.match(/requestAnimationFrame\(tick\)/g) || [];
  assert.ok(hits.length <= 2, 'rAF 调用点 ' + hits.length);
  assert.ok(js.includes('prefers-reduced-motion'));
  assert.ok(js.includes('setInterval(timerTick, 250)'));
  assert.ok(js.includes('if (st.reduced) {'));
  assert.ok(js.includes('onHide'));
  assert.ok(js.includes('st.visible'));
  const fb = js.match(/function ensureLoop\(\) \{([\s\S]*?)\n    \}/);
  assert.ok(fb, '未找到 ensureLoop');
  assert.ok(fb[1].indexOf('if (st.reduced)') >= 0 && fb[1].indexOf('if (st.reduced)') < fb[1].indexOf('requestAnimationFrame(tick)'), 'reduced 分支须先于 rAF');
});
t('模块中的 ox* 容器 ID 都能在 HTML 找到', () => {
  const js = fs.readFileSync(path.join(lab, 'chem-oxid.js'), 'utf8');
  const html = fs.readFileSync(path.join(lab, '化学演示.html'), 'utf8');
  const ids = new Set();
  const re = /'(ox[A-Za-z0-9]+)'/g;
  let mm;
  while ((mm = re.exec(js))) ids.add(mm[1]);
  ids.forEach(id => assert.ok(html.includes('id="' + id + '"'), 'HTML 缺少 #' + id));
  assert.ok(ids.size >= 18, '应检查到至少 18 个 ox 容器 ID，实际 ' + ids.size);
});
t('chem-oxid.css 含画布、响应式与 reduced-motion 规则且无 !important', () => {
  const css = fs.readFileSync(path.join(lab, 'chem-oxid.css'), 'utf8');
  assert.ok(css.includes('#oxArt'));
  assert.ok(css.includes('#oxCanvas'));
  assert.ok(css.includes('max-width:720px'));
  assert.ok(css.includes('max-width:420px'));
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
  assert.ok(!css.includes('!important'));
  const js = fs.readFileSync(path.join(lab, 'chem-oxid.js'), 'utf8');
  assert.ok(!/\/\*|\/\//.test(js.replace(/https?:\/\//g, '')), 'JS 不应有注释');
});
t('契约、plugin hashRoutes 与课本分组已登记 chem-oxid', () => {
  const c = require(path.join(root, 'contracts', 'lab-modules.json'));
  const mod = c.modules.find(x => x.id === 'chem-oxid');
  assert.ok(mod, '契约缺 chem-oxid 模块');
  assert.strictEqual(mod.api, 'ChemOxid');
  assert.strictEqual(mod.hash, '#oxid');
  assert.strictEqual(mod.source, 'chem-oxid.js');
  assert.strictEqual(mod.style, 'chem-oxid.css');
  assert.strictEqual(c.suites['lab-chem-oxid'], 'scripts/check-chem-oxid.cjs');
  const plugin = JSON.parse(fs.readFileSync(path.join(lab, 'plugin.json'), 'utf8'));
  assert.ok(plugin.hashRoutes['化学演示.html'].includes('#oxid'), 'hashRoutes 缺 #oxid');
  const v2 = fs.readFileSync(path.join(lab, 'lab-v2.js'), 'utf8');
  assert.ok(v2.includes("['h2','必修二'"));
  assert.ok(v2.includes("oxid:['h2','有机'"));
});
t('流程位与教练数据：chem:oxid / chem:electrochem 各 5 步并对齐', () => {
  const procSrc = fs.readFileSync(path.join(lab, 'lab-procedures.js'), 'utf8');
  const w1 = {};
  new Function('window', procSrc)(w1);
  const procs = w1.LabProcedures;
  ['chem:oxid', 'chem:electrochem'].forEach(k => {
    assert.ok(procs[k], '缺流程 ' + k);
    assert.strictEqual(procs[k].steps.length, 5, k + ' 步骤数 ' + procs[k].steps.length);
    procs[k].steps.forEach((st, i) => {
      ['t', 'do', 'why', 'trap'].forEach(f => assert.ok(st[f] && String(st[f]).trim().length > 4, k + ' 第 ' + (i + 1) + ' 步缺 ' + f));
    });
  });
  const coachSrc = fs.readFileSync(path.join(lab, 'lab-coach-data.js'), 'utf8');
  const w2 = {};
  new Function('window', coachSrc)(w2);
  const cd = w2.LabCoachData;
  ['chem:oxid', 'chem:electrochem'].forEach(k => {
    assert.ok(cd.LABS[k] && cd.LABS[k].name && cd.LABS[k].host, 'LABS 缺 ' + k);
    assert.ok(cd.PREDICT[k] && cd.PREDICT[k].options.length === 4, 'PREDICT 缺 ' + k);
    assert.ok(cd.PREDICT[k].answer >= 0 && cd.PREDICT[k].answer < 4);
    assert.ok(cd.PREDICT[k].explain && cd.PREDICT[k].explain.length > 10);
  });
  assert.strictEqual(cd.LABS['chem:oxid'].host, '#oxArt');
  assert.strictEqual(cd.LABS['chem:electrochem'].host, '#ecArt');
});
t('数据桥已登记 chem-oxid 标签/配色/终端标签/回跳链接', () => {
  const bridge = fs.readFileSync(path.join(lab, 'lab-data-bridge.js'), 'utf8');
  assert.ok(bridge.includes("'chem-oxid': '乙醇催化氧化'"));
  assert.ok(bridge.includes("'chem-oxid': '#f97316'"));
  assert.ok(bridge.includes("'chem-oxid': { href: '化学演示.html#oxid'"));
});

console.log('\nchem-oxid: ' + (total - fail) + '/' + total + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
