#!/usr/bin/env node
/* check-model-kit.cjs · 粒子积木工坊（ModelKit）离线验收 */
const path = require('node:path');
const kit = require(path.resolve(__dirname, '..', 'zones', 'lab', 'model-kit.js'));
let pass = 0, fail = 0;
function ok(cond, msg) {
  if (cond) { pass++; console.log('PASS ' + msg); }
  else { fail++; console.error('FAIL ' + msg); }
}
function near(a, b, eps = 1e-6) { return Math.abs(a - b) <= eps; }

ok(kit.version === '1.4.0', '版本 1.4.0');
ok(Object.keys(kit.ELEMENTS).length >= 28, '模块库至少 28 个元素/粒子');
ok(['H', 'C', 'N', 'O', 'F', 'Cl', 'S', 'Na', 'Si', 'He', 'Ne', 'Ar', 'Zn', 'Ag', 'Ba', 'Cs', 'electron', 'proton', 'neutron'].every(k => !!kit.ELEMENTS[k]), '关键模块齐全');
ok(kit.ELEMENTS.He.valence === 0 && kit.ELEMENTS.Si.valence === 4 && kit.ELEMENTS.Zn.kind === 'ion', '稀有气体零价键、硅四价键、金属离子类型正确');
ok(kit.ELEMENTS.N.maxValence === 4 && kit.ELEMENTS.S.maxValence === 6 && kit.ELEMENTS.P.maxValence === 5, '最高价键数支持 N 4 / S 6 / P 5');
ok(kit.ELEMENTS.electron.kind === 'lepton' && kit.ELEMENTS.electron.radius < kit.ELEMENTS.C.radius, '电子是小圆球（半径小于碳球）');
ok(kit.ELEMENTS.C.radius > kit.ELEMENTS.H.radius && kit.ELEMENTS.Na.radius > kit.ELEMENTS.Cl.radius, '球体半径按元素比例变化');
ok(kit.ELEMENTS.C.valence === 4 && kit.ELEMENTS.O.valence === 2 && kit.ELEMENTS.H.valence === 1, '常见价键数正确');
ok(kit.colorOf('O') === kit.ELEMENTS.O.color, '默认元素颜色来自模块库');
ok(kit.setColor('O', '#123456') && kit.colorOf('O') === '#123456', '换元素可覆盖颜色');
ok(!kit.setColor('O', 'red'), '非法颜色被拒绝');
ok(kit.setColor('H', '#abcdef') && kit.colorOf('H') === '#abcdef', '第二种元素颜色可单独改');
kit.resetColors();
ok(kit.colorOf('O') === kit.ELEMENTS.O.color && kit.colorOf('H') === kit.ELEMENTS.H.color, 'resetColors 恢复默认色');

const names = kit.templateList().map(t => t.key);
ok(['h2o', 'co2', 'ch4', 'nh3', 'hcl', 'h2o2', 'c2h6o', 'c2h4o2', 'c2h4', 'c2h2', 'c6h6', 'o2', 'n2', 'nacl', 'cscl', 'cacl2', 'nh4', 'oh', 'co3', 'so2', 'so4', 'na-ion', 'cl-ion', 'nacl-cell', 'cscl-cell', 'he', 'ne', 'ar', 'electron', 'h-atom'].every(k => names.includes(k)), '模板库覆盖常见分子、离子、晶胞、稀有气体与电子模型');
const tplList = kit.templateList();
ok(tplList.length === 31, '模板总数 31');
ok(tplList.filter(t => t.group === 'molecule').length === 15 && tplList.filter(t => t.group === 'ion').length === 9 && tplList.filter(t => t.group === 'atom').length === 5 && tplList.filter(t => t.group === 'lattice').length === 2, '模板分类：分子 15 / 离子与离子化合物 9 / 单原子与粒子 5 / 晶胞 2');
const naclCell = kit.loadTemplate('nacl-cell');
ok(naclCell.atoms.length === 27 && naclCell.bonds.length === 54 && kit.formulaOf(naclCell) === 'NaCl' && kit.valenceReport(naclCell).ok && naclCell.lattice === true, 'NaCl 晶胞 27 离子 54 键、化学式 NaCl、走晶胞校验');
ok(naclCell.atoms.filter(a => a.el === 'Cl').length === 14 && naclCell.atoms.filter(a => a.el === 'Na').length === 13, 'NaCl 晶胞顶点/面心 Cl 14 与棱心/体心 Na 13');
const csclCell = kit.loadTemplate('cscl-cell');
ok(csclCell.atoms.length === 9 && csclCell.bonds.length === 8 && kit.formulaOf(csclCell) === 'CsCl' && kit.valenceReport(csclCell).ok && csclCell.lattice === true, 'CsCl 晶胞 9 离子 8 键（体心配位 8）、化学式 CsCl');
ok(csclCell.atoms.filter(a => a.el === 'Cs').length === 8 && csclCell.atoms.filter(a => a.el === 'Cl').length === 1, 'CsCl 晶胞 8 顶点 Cs 与 1 体心 Cl');
const naclSuper = kit.expandSupercell(naclCell);
ok(naclSuper && naclSuper.atoms.length === 125 && naclSuper.bonds.length === 300 && naclSuper.supercell === true && naclSuper.lattice === true, 'NaCl 2×2×2 超胞 125 离子 300 键');
ok(naclSuper.atoms.filter(a => a.el === 'Cl').length === 63 && naclSuper.atoms.filter(a => a.el === 'Na').length === 62, 'NaCl 超胞 5×5×5 格点 Cl 63 / Na 62');
ok(kit.formulaOf(naclSuper) === 'NaCl' && kit.valenceReport(naclSuper).ok, 'NaCl 超胞化学式 NaCl 且走晶胞校验放行');
const csclSuper = kit.expandSupercell(csclCell);
ok(csclSuper && csclSuper.atoms.length === 35 && csclSuper.bonds.length === 64 && csclSuper.atoms.filter(a => a.el === 'Cs').length === 27 && csclSuper.atoms.filter(a => a.el === 'Cl').length === 8, 'CsCl 2×2×2 超胞 27 Cs + 8 Cl、64 键');
ok(kit.formulaOf(csclSuper) === 'CsCl' && kit.valenceReport(csclSuper).ok && kit.expandSupercell(kit.loadTemplate('h2o')) === null, 'CsCl 超胞放行、非晶胞返回 null');
let superLinksOk = true;
for (const sm of [naclSuper, csclSuper]) {
  const ids = new Set(sm.atoms.map(a => a.id));
  const pairs = new Set();
  for (const b of sm.bonds) {
    if (!ids.has(b.a) || !ids.has(b.b) || b.a === b.b) { superLinksOk = false; break; }
    const key = b.a < b.b ? b.a + '|' + b.b : b.b + '|' + b.a;
    if (pairs.has(key)) superLinksOk = false;
    pairs.add(key);
  }
}
ok(superLinksOk, '超胞所有球棍端点有效、无自连无重复');
ok(naclCell.atoms.length === 27 && naclCell.bonds.length === 54, 'expandSupercell 不修改原始晶胞模板');

let allTplOk = true;
names.forEach(k => {
  const m = kit.loadTemplate(k);
  const rep = kit.valenceReport(m);
  if (!m.atoms.length || !rep.ok) { allTplOk = false; console.error('  template bad:', k, rep.issues); }
});
ok(allTplOk, '全部模板价键自检通过');
const h2o = kit.loadTemplate('h2o');
ok(h2o.atoms.length === 3 && h2o.bonds.length === 2, '水模板 3 球 2 棍');
const ch4 = kit.loadTemplate('ch4');
ok(ch4.atoms.length === 5 && ch4.bonds.length === 4, '甲烷模板 4 条 C—H 单键');
const c6h6 = kit.loadTemplate('c6h6');
ok(c6h6.atoms.length === 12 && c6h6.bonds.length === 12, '苯模板 6C+6H、12 条连接');
const hAtom = kit.loadTemplate('h-atom');
ok(hAtom.atoms.some(a => a.el === 'electron') && hAtom.guides.length === 1, '氢原子模板含电子小球与示意轨道');
const h2o2 = kit.loadTemplate('h2o2');
ok(h2o2.atoms.length === 4 && h2o2.bonds.length === 3 && kit.valenceReport(h2o2).ok, '过氧化氢模板 H—O—O—H 4 球 3 棍');
const etoh = kit.loadTemplate('c2h6o');
ok(etoh.atoms.length === 9 && etoh.bonds.length === 8 && kit.formulaOf(etoh) === 'C₂H₆O' && kit.valenceReport(etoh).ok, '乙醇模板 9 球 8 棍、化学式 C₂H₆O');
const acoh = kit.loadTemplate('c2h4o2');
ok(acoh.atoms.length === 8 && acoh.bonds.length === 7 && kit.formulaOf(acoh) === 'C₂H₄O₂' && kit.valenceReport(acoh).ok, '乙酸模板 8 球 7 棍、含 C=O 双键');
const he = kit.loadTemplate('he');
ok(he.atoms.length === 1 && he.atoms[0].el === 'He' && kit.valenceReport(he).ok, '氦原子单球模板可独立使用');
const nh4 = kit.loadTemplate('nh4');
ok(nh4.atoms.length === 5 && nh4.bonds.length === 4 && kit.valenceReport(nh4).ok && kit.formulaOf(nh4) === 'NH₄', '铵根模板 5 球 4 棍，N 用满 4 条键');
const so4 = kit.loadTemplate('so4');
ok(so4.atoms.length === 5 && so4.bonds.length === 4 && kit.valenceReport(so4).ok && kit.formulaOf(so4) === 'SO₄', '硫酸根模板 5 球 4 棍，S 最高价键数放行');
const cscl = kit.loadTemplate('cscl');
ok(cscl.atoms.length === 2 && kit.formulaOf(cscl) === 'CsCl' && kit.valenceReport(cscl).ok, '氯化铯离子对模板通过');
const cacl2 = kit.loadTemplate('cacl2');
ok(cacl2.atoms.length === 3 && cacl2.bonds.length === 2 && kit.formulaOf(cacl2) === 'CaCl₂', '氯化钙 1:2 离子对模板通过');
const electronTpl = kit.loadTemplate('electron');
ok(electronTpl.atoms.length === 1 && electronTpl.atoms[0].el === 'electron' && kit.valenceReport(electronTpl).ok, '电子模板独立可用且通过自检');

const over = kit.loadTemplate('h2');
over.bonds[0].order = 2;
const overRep = kit.valenceReport(over);
ok(!overRep.ok && overRep.issues.some(s => s.includes('超过')), '价键超限被自检发现');
const elBond = { atoms: [{ id: 'a1', el: 'electron' }, { id: 'a2', el: 'H' }], bonds: [{ id: 'b1', a: 'a1', b: 'a2', order: 1 }] };
ok(!kit.valenceReport(elBond).ok, '电子不参与共价成键，连棍被提示');

const custom = { atoms: [{ id: 'a1', el: 'C' }, { id: 'a2', el: 'O' }, { id: 'a3', el: 'O' }], bonds: [] };
ok(kit.formulaOf(custom) === 'CO₂', 'CO₂ 化学式生成');
ok(kit.formulaOf({ atoms: [{ id: 'a1', el: 'Na' }, { id: 'a2', el: 'Cl' }], bonds: [] }) === 'NaCl', 'NaCl 化学式生成');
ok(kit.formulaOf({ atoms: [{ id: 'a1', el: 'N' }, { id: 'a2', el: 'H' }, { id: 'a3', el: 'H' }, { id: 'a4', el: 'H' }], bonds: [] }) === 'NH₃', 'NH₃ 化学式生成');
ok(kit.formulaOf({ atoms: [{ id: 'a1', el: 'S' }, { id: 'a2', el: 'O' }, { id: 'a3', el: 'O' }], bonds: [] }) === 'SO₂', 'SO₂ 化学式生成');
ok(kit.formulaOf({ atoms: [{ id: 'a1', el: 'electron' }], bonds: [] }) === '—', '纯电子模型不算化学式');

const m = { atoms: [], bonds: [] };
const a1 = kit.addAtom(m, 'C', 0, 0, 0);
const a2 = kit.addAtom(m, 'O', 1, 0, 0);
const a3 = kit.addAtom(m, 'O', -1, 0, 0);
ok(m.atoms.length === 3 && a1.id !== a2.id && a2.id !== a3.id, 'addAtom 生成唯一 id');
ok(kit.connect(m, a1.id, a2.id, 2).ok && kit.connect(m, a1.id, a3.id, 2).ok, 'connect 添加两条 C=O 双键');
ok(kit.connect(m, a1.id, a2.id, 1).updated && kit.findBond(m, a2.id, a1.id).order === 1, '重复连接改写键级而不是重复加键');
ok(!kit.connect(m, a1.id, a1.id, 1).ok, '拒绝自连');
ok(kit.bondOrderSum(m, a1.id) === 3, 'bondOrderSum 汇总键级');
kit.removeAtom(m, a2.id);
ok(m.atoms.length === 2 && m.bonds.length === 1 && m.bonds[0].b === a3.id, 'removeAtom 同步清理相连球棍');

const p = { x: 0.4, y: -0.7, z: 1.1 };
const q = kit.rotatePoint(p, 0.6, -0.25);
const back = kit.inverseRotate(q, 0.6, -0.25);
ok(near(back.x, p.x) && near(back.y, p.y) && near(back.z, p.z), '旋转 / 逆旋转互逆');
const proj = kit.project({ x: 1, y: 0, z: 0 }, 0, 0);
ok(near(proj.x, 560 / 7.2) && near(proj.y, 0), '透视投影在零旋转下可预测');
ok(kit.dist3({ x: 0, y: 0, z: 0 }, { x: 3, y: 4, z: 12 }) === 13, '三维距离计算');

console.log('check-model-kit：pass ' + pass + ' / fail ' + fail);
process.exit(fail ? 1 : 0);
