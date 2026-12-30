'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.resolve(__dirname, '..');
const lab = path.join(root, 'zones', 'lab');
const m = require(path.join(lab, 'chem-electrochem.js'));
let total = 0, fail = 0;
function t(name, fn) { total++; try { fn(); console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' :: ' + e.message); } }

t('模块版本为 1.1.0', () => assert.strictEqual(m.version, '1.1.0'));
t('提供 4 个装置：2 原电池 + 2 电解池', () => {
  const list = m.cellList();
  assert.strictEqual(list.length, 4);
  assert.strictEqual(m.cellByType('galvanic').length, 2);
  assert.strictEqual(m.cellByType('electrolytic').length, 2);
});
t('全部装置通过数据校验且字段齐全', () => {
  m.cells.forEach(c => {
    const v = m.validateCell(c);
    assert.ok(v.ok, c.key + ': ' + v.errors.join('; '));
    ['short', 'name', 'anodeEq', 'cathodeEq', 'overall', 'electron', 'ion', 'phenomenon'].forEach(k => assert.ok(c[k] && String(c[k]).trim(), c.key + ' 缺少 ' + k));
    assert.ok(c.tips && c.tips.length >= 2, c.key + ' 缺少易错点');
  });
});
t('原电池：左负右正、电压为正、电子由负极流向正极', () => {
  m.cellByType('galvanic').forEach(key => {
    const c = m.getCell(key);
    assert.strictEqual(c.left.role.includes('负极'), true, key);
    assert.strictEqual(c.right.role.includes('正极'), true, key);
    assert.strictEqual(c.left.sign, '−', key);
    assert.strictEqual(c.right.sign, '+', key);
    assert.ok(c.voltage > 0, key);
    assert.strictEqual(m.isElectrolytic(c), false);
  });
});
t('电解池：左阳右阴、正极接阳极、无原电池电压', () => {
  m.cellByType('electrolytic').forEach(key => {
    const c = m.getCell(key);
    assert.strictEqual(c.left.role.includes('阳极'), true, key);
    assert.strictEqual(c.right.role.includes('阴极'), true, key);
    assert.strictEqual(c.left.sign, '+', key);
    assert.strictEqual(c.right.sign, '−', key);
    assert.strictEqual(c.voltage, 0, key);
    assert.strictEqual(m.isElectrolytic(c), true);
  });
});
t('锌铜稀硫酸：负极 Zn 失电子，正极 H⁺ 得电子放 H₂', () => {
  const c = m.getCell('zn-h2so4');
  assert.strictEqual(c.anodeEq, 'Zn − 2e⁻ → Zn²⁺');
  assert.strictEqual(c.cathodeEq, '2H⁺ + 2e⁻ → H₂↑');
  assert.strictEqual(c.overall, 'Zn + 2H⁺ → Zn²⁺ + H₂↑');
});
t('丹尼尔电池：盐桥、Cu²⁺ 得电子析铜、1.10 V 示意', () => {
  const c = m.getCell('zn-cuso4');
  assert.strictEqual(c.twoChamber, true);
  assert.strictEqual(c.cathodeEq, 'Cu²⁺ + 2e⁻ → Cu');
  assert.strictEqual(c.voltage, 1.10);
  assert.ok(c.ion.includes('盐桥'));
});
t('电解 CuCl₂：阳 Cl⁻ 失电子、阴 Cu²⁺ 得电子', () => {
  const c = m.getCell('cucl2-electrolysis');
  assert.strictEqual(c.anodeEq, '2Cl⁻ − 2e⁻ → Cl₂↑');
  assert.strictEqual(c.cathodeEq, 'Cu²⁺ + 2e⁻ → Cu');
});
t('电解饱和食盐水：阴极水得电子生成 H₂ 和 OH⁻', () => {
  const c = m.getCell('nacl-electrolysis');
  assert.strictEqual(c.anodeEq, '2Cl⁻ − 2e⁻ → Cl₂↑');
  assert.strictEqual(c.cathodeEq, '2H₂O + 2e⁻ → H₂↑ + 2OH⁻');
  assert.ok(c.overall.includes('2NaOH'));
});
t('cellSummary 含装置、总反应、两极反应、电子流向与现象', () => {
  const s = m.cellSummary(m.getCell('zn-cuso4'));
  ['锌铜双液原电池', 'Zn + Cu²⁺', 'Zn − 2e⁻', 'Cu²⁺ + 2e⁻', '电子流向', '现象'].forEach(k => assert.ok(s.includes(k), '摘要缺少 ' + k));
});
t('非法 cell 校验能报错', () => {
  const v = m.validateCell({ key: 'x', type: 'galvanic' });
  assert.strictEqual(v.ok, false);
  assert.ok(v.errors.length >= 4);
});
t('化学演示 HTML 已接入页签、面板、样式和脚本', () => {
  const html = fs.readFileSync(path.join(lab, '化学演示.html'), 'utf8');
  assert.ok(html.includes('<link rel="stylesheet" href="chem-electrochem.css">'));
  assert.ok(html.includes('<script src="chem-electrochem.js"></script>'));
  assert.ok(html.includes('data-chem="electrochem"'));
  assert.ok(html.includes('id="chem-electrochem"'));
  ['ecFlow', 'ecArt', 'ecCanvas', 'ecType', 'ecElectron', 'ecVoltage', 'ecState', 'ecTag', 'ecPhen', 'ecOverall', 'ecIon', 'ecName', 'ecChips', 'ecAnodeEq', 'ecCathodeEq', 'ecTotalEq', 'ecToggle', 'ecReset', 'ecSave', 'ecCsv', 'ecHint', 'ecRows', 'ecCount', 'ecTips', 'ecFullLink'].forEach(id => assert.ok(html.includes('id="' + id + '"'), '缺少 #' + id));
  assert.ok(html.includes('href="全真实验室.html#station-bench"'), '缺少全真实验室化学台深链');
  assert.ok(html.indexOf('chem-electrochem.js') < html.indexOf('chem-exam.js'), '脚本应在 chem-exam.js 之前');
});
t('保存记录同步写入全真数据桥（source=chem-electrochem / station=bench / subject=chem）', () => {
  const js = fs.readFileSync(path.join(lab, 'chem-electrochem.js'), 'utf8');
  assert.ok(js.includes('root.LabDataBridge.record3D'));
  assert.ok(js.includes("source: 'chem-electrochem'") && js.includes("subject: 'chem'") && js.includes("stationId: 'bench'"));
  assert.ok(js.includes('LabNotebook.add'), '原有记录本保存保留');
  assert.ok(js.indexOf('LabNotebook.add') < js.indexOf('LabDataBridge.record3D'), '先写记录本，再写全真数据桥');
});
t('chem-basics.js 已接入 electrochem 页签显隐与 onShow', () => {
  const js = fs.readFileSync(path.join(lab, 'chem-basics.js'), 'utf8');
  assert.ok(js.includes("which==='electrochem'"));
  assert.ok(js.includes('window.ChemElectrochem') && js.includes('ChemElectrochem.onShow()'));
});
t('chem-electrochem.css 含画布、响应式与 390 宽适配规则', () => {
  const css = fs.readFileSync(path.join(lab, 'chem-electrochem.css'), 'utf8');
  assert.ok(css.includes('#ecArt'));
  assert.ok(css.includes('#ecCanvas'));
  assert.ok(css.includes('max-width:720px'));
  assert.ok(css.includes('max-width:420px'));
  assert.ok(css.includes('flex-wrap:wrap'));
});
t('模块中的容器 ID 要求都能在 HTML 找到', () => {
  const js = fs.readFileSync(path.join(lab, 'chem-electrochem.js'), 'utf8');
  const html = fs.readFileSync(path.join(lab, '化学演示.html'), 'utf8');
  const ids = new Set();
  let re = /getElementById\('([^']+)'\)/g, mm;
  while ((mm = re.exec(js))) ids.add(mm[1]);
  re = /\$\('([^']+)'\)/g;
  while ((mm = re.exec(js))) ids.add(mm[1]);
  ids.forEach(id => assert.ok(html.includes('id="' + id + '"'), 'HTML 缺少 #' + id));
  assert.ok(ids.size >= 20, '应检查到至少 20 个 ID，实际 ' + ids.size);
});

console.log('\nchem-electrochem: ' + (total - fail) + '/' + total + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
