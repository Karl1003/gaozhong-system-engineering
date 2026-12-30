/* lab-model-atom.js — 尺度桥接层：电子 / 原子 / 离子 / 电子转移（L0）
 * 责任：把「一个电子」这一端与「一滴水」「一摩尔物质」接起来：粒子数、电子数、电量、氧化还原电子数。
 * 依赖：lab-model.js（物质的量与一滴水）；不碰 DOM。
 * 口径：相对原子质量取教材常用值（Cl 35.5 等），阿伏加德罗常数 6.02e23，法拉第常数 96485 C/mol。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./lab-model.js')); return; }
  root.LabModelAtom = factory(root.LabModel);
})(typeof window !== 'undefined' ? window : this, function (LM) {
  'use strict';

  var NA = 6.02e23;
  var E_CHARGE = 1.602176634e-19;   /* C，1 个电子的电荷量 */
  var E_MASS = 9.1093837015e-31;    /* kg */
  var F = 96485;                    /* C/mol，1 mol 电子的电量 */

  /* 元素表：Z 原子序数、A 相对原子质量（教材常用值） */
  var ATOM = {
    H: { Z: 1, A: 1.008, name: '氢' }, He: { Z: 2, A: 4.003, name: '氦' },
    C: { Z: 6, A: 12.01, name: '碳' }, N: { Z: 7, A: 14.01, name: '氮' }, O: { Z: 8, A: 16.00, name: '氧' },
    Na: { Z: 11, A: 22.99, name: '钠' }, Mg: { Z: 12, A: 24.31, name: '镁' }, Al: { Z: 13, A: 26.98, name: '铝' },
    Si: { Z: 14, A: 28.09, name: '硅' }, P: { Z: 15, A: 30.97, name: '磷' }, S: { Z: 16, A: 32.06, name: '硫' },
    Cl: { Z: 17, A: 35.45, name: '氯' }, K: { Z: 19, A: 39.10, name: '钾' }, Ca: { Z: 20, A: 40.08, name: '钙' },
    Mn: { Z: 25, A: 54.94, name: '锰' }, Fe: { Z: 26, A: 55.85, name: '铁' },
    Cu: { Z: 29, A: 63.55, name: '铜' }, Zn: { Z: 30, A: 65.38, name: '锌' },
    Ag: { Z: 47, A: 107.9, name: '银' }, Ba: { Z: 56, A: 137.3, name: '钡' }
  };
  function atom(sym) {
    var a = ATOM[sym];
    if (!a) throw new Error('元素表里没有：' + sym + '（可扩 ATOM 表）');
    return { sym: sym, Z: a.Z, A: a.A, name: a.name };
  }

  /* 离子：质子数 Z，电子数 Z − 电荷；charge 带符号（Na+ 传 1，Cl- 传 -1） */
  function ion(sym, charge) {
    var a = atom(sym);
    if (typeof charge !== 'number' || !isFinite(charge)) throw new Error('电荷必须是数');
    return {
      sym: sym, charge: charge, protons: a.Z, electrons: a.Z - charge,
      text: a.name + (charge === 0 ? '原子' : '离子') + '：质子 ' + a.Z + '，电子 ' + (a.Z - charge)
    };
  }

  /* 电子层排布（简版 2/8/18 规则，够中学用；只做展示，不做能级计算） */
  function shells(Z) {
    if (Z <= 0) throw new Error('原子序数必须为正');
    var cap = [2, 8, 18, 32], out = [], left = Z;
    for (var i = 0; i < cap.length && left > 0; i++) { var n = Math.min(cap[i], left); out.push(n); left -= n; }
    return out;
  }

  /* 物质的量 → 粒子数（个）；kind='atom'|'molecule' 只是语义标签 */
  function particles(n_mol) { return LM.pos(n_mol, 'n_mol') * NA; }

  /* 1 mol 某原子含多少 mol 电子；n_mol 份则乘 n */
  function electronMoles(sym, n_mol) { return atom(sym).Z * (n_mol == null ? 1 : LM.pos(n_mol, 'n_mol')); }
  function electronCount(sym, n_mol) { return electronMoles(sym, n_mol) * NA; }

  /* 电量：Q = n(e-) · F */
  function faraday(n_mol_e) { return LM.pos(n_mol_e, 'n_mol_e') * F; }
  /* 一个电子的质量与电量（把「电子」当单位用） */
  function oneElectron() { return { charge_C: E_CHARGE, mass_kg: E_MASS, text: '1 个电子：电荷 ' + E_CHARGE.toExponential(3) + ' C，质量 ' + E_MASS.toExponential(3) + ' kg' }; }

  /* 常见氧化还原半反应的电子数（只收教材高频几组，不硬凑） */
  var REDOX = {
    'MnO4-/Mn2+': { e: 5, note: '酸性条件：MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O' },
    'Fe3+/Fe2+': { e: 1, note: 'Fe³⁺ + e⁻ → Fe²⁺' },
    'Cl2/Cl-': { e: 2, note: 'Cl₂ + 2e⁻ → 2Cl⁻' },
    'Cu2+/Cu': { e: 2, note: 'Cu²⁺ + 2e⁻ → Cu' },
    'O2/H2O': { e: 4, note: 'O₂ + 4H⁺ + 4e⁻ → 2H₂O（酸性）' },
    'Ag+/Ag': { e: 1, note: 'Ag⁺ + e⁻ → Ag' }
  };
  function redox(pair) {
    var r = REDOX[pair];
    if (!r) throw new Error('未收录的半反应：' + pair + '（可扩 REDOX 表）');
    return { pair: pair, electrons: r.e, note: r.note };
  }

  /* ★ 尺度桥：一滴水 → 分子数 → 原子数 → 电子数（一端是液滴，一端是电子） */
  function dropBridge(V_mL) {
    var d = LM.dropWater(V_mL == null ? 0.05 : V_mL);
    var mols = d.N;                  /* 水分子数 */
    var atoms = mols * 3;            /* H₂O：3 个原子 */
    var electrons = mols * 10;       /* H(1×2) + O(8) = 10 个电子 */
    return {
      V_mL: d.V_mL, n_mol: d.n_mol, molecules: mols, atoms: atoms, electrons: electrons,
      charge_C: electrons * E_CHARGE,
      text: '一滴水（' + d.V_mL + ' mL）≈ ' + LM.sig(mols, 2) + ' 个水分子 → ' + LM.sig(atoms, 2) +
        ' 个原子 → ' + LM.sig(electrons, 2) + ' 个电子（电荷约 ' + LM.sig(electrons * E_CHARGE, 2) + ' C）。'
    };
  }

  return {
    NA: NA, E_CHARGE: E_CHARGE, E_MASS: E_MASS, F: F, ATOM: ATOM, REDOX: REDOX,
    atom: atom, ion: ion, shells: shells, particles: particles,
    electronMoles: electronMoles, electronCount: electronCount,
    faraday: faraday, oneElectron: oneElectron, redox: redox, dropBridge: dropBridge
  };
});
