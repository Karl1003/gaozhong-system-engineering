/* lab-model-equilibrium.js — 平衡层（L2 扩展）：弱酸弱碱、缓冲、弱酸滴定、沉淀溶解平衡
 * 责任：把「强酸强碱」的 pH 扩到有 Ka/Ksp 的真实体系；给半等当点 pH=pKa、同离子效应、Q 与 Ksp 判据。
 * 依赖：lab-model.js（浓度与体积约定）；不碰 DOM。
 * 口径：高中近似——弱酸只算一级电离、忽略水的电离（等当点处才用 Kw/Ka 水解式）；活度系数取 1。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./lab-model.js')); return; }
  root.LabModelEq = factory(root.LabModel);
})(typeof window !== 'undefined' ? window : this, function (LM) {
  'use strict';

  var KW = 1e-14;
  /* 教材常见弱电解质（25 ℃，近似值） */
  var KA = {
    CH3COOH: 1.8e-5, H2CO3: 4.3e-7, HF: 6.8e-4, HCN: 6.2e-10, H2S: 9.1e-8,
    NH3: 1.8e-5   /* 记作 Kb，用 pHweakBase 时传 Kb */
  };
  var KSP = { AgCl: 1.8e-10, BaSO4: 1.1e-10, CaCO3: 2.8e-9, MgOH2: 5.6e-12, AgI: 8.5e-17 };

  function need(x, n) { return LM.need(x, n); }
  function pos(x, n) { return LM.pos(x, n); }

  /* 一元弱酸：由 Ka 与总浓度求 [H+]（解 x² + Ka·x − Ka·c = 0 的正根） */
  function hOfWeakAcid(Ka, c) {
    pos(Ka, 'Ka'); pos(c, 'c');
    var d = Ka * Ka + 4 * Ka * c;
    return (-Ka + Math.sqrt(d)) / 2;
  }
  function pHweakAcid(Ka, c) { return -Math.log10(hOfWeakAcid(Ka, c)); }
  /* 一元弱碱：先求 [OH-]，再折 pH */
  function pHweakBase(Kb, c) { return 14 + Math.log10(hOfWeakAcid(Kb, c)); }
  /* 电离度 α = [H+]/c */
  function alpha(Ka, c) { return hOfWeakAcid(Ka, c) / c; }

  /* 缓冲：pH = pKa + lg(c盐/c酸)；ratio 直接给也可以 */
  function buffer(Ka, ratio) {
    pos(Ka, 'Ka'); pos(ratio, 'ratio');
    return -Math.log10(Ka) + Math.log10(ratio);
  }
  function bufferOf(Ka, cSalt, cAcid) { return buffer(Ka, pos(cSalt, 'c盐') / pos(cAcid, 'c酸')); }

  /* 弱酸（HA）滴强碱（NaOH）的逐点 pH */
  function pHWeakAt(opt) {
    var Ka = pos(opt.Ka, 'Ka'), cA = pos(opt.cAnalyte, 'cAnalyte'),
        Va = pos(opt.VAnalyte_mL, 'VAnalyte_mL'), cT = pos(opt.cTitrant, 'cTitrant'), V = need(opt.V_mL, 'V_mL');
    if (V < 0) throw new Error('已加体积不能为负');
    var n0 = cA * Va / 1000, nOH = cT * V / 1000, Vt = (Va + V) / 1000;
    if (nOH < n0 - 1e-15) {
      var nHA = n0 - nOH, nA = nOH;
      if (nA < 1e-15) return pHweakAcid(Ka, cA);          /* 还没加碱：纯弱酸 */
      return -Math.log10(Ka) + Math.log10(nA / nHA);       /* 缓冲区 */
    }
    if (Math.abs(nOH - n0) <= 1e-15) {                     /* 等当点：A⁻ 水解 */
      var cA_ = n0 / Vt;
      return 14 - (-Math.log10(Math.sqrt(KW / Ka * cA_)));
    }
    return 14 + Math.log10((nOH - n0) / Vt);                /* 过量碱 */
  }
  /* 半等当点：n(碱)=n(酸)/2，此时 pH = pKa（教学关键点） */
  function halfEqVolume(cAnalyte, VAnalyte_mL, cTitrant) {
    return pos(cAnalyte, 'cAnalyte') * pos(VAnalyte_mL, 'VAnalyte_mL') / (2 * pos(cTitrant, 'cTitrant'));
  }
  function curveWeak(opt) {
    var o = opt || {};
    var eq = LM.eqVolume(pos(o.cAnalyte, 'cAnalyte'), pos(o.VAnalyte_mL, 'VAnalyte_mL'), pos(o.cTitrant, 'cTitrant'));
    var half = halfEqVolume(o.cAnalyte, o.VAnalyte_mL, o.cTitrant);
    var Vmax = o.Vmax_mL || eq * 2, step = o.step_mL || Vmax / 60, pts = [];
    for (var v = 0; v <= Vmax + 1e-9; v += step) {
      pts.push({ V: +v.toFixed(4), pH: pHWeakAt({ Ka: o.Ka, cAnalyte: o.cAnalyte, VAnalyte_mL: o.VAnalyte_mL, cTitrant: o.cTitrant, V_mL: v }) });
    }
    pts.push({ V: +half.toFixed(4), pH: -Math.log10(pos(o.Ka, 'Ka')) });   /* 半等当点解析点 */
    pts.sort(function (a, b) { return a.V - b.V; });
    return { eqV: eq, halfV: half, pHatHalf: -Math.log10(o.Ka), curve: pts };
  }

  /* 沉淀溶解平衡：AB 型 s=√Ksp；AB₂ 型 Ksp=4s³；同离子效应 s=Ksp/c */
  /* 终点体积的解析解（电荷平衡，含弱酸）：V = Va·([OH⁻]−[H⁺]+cA·α)/(cT−[OH⁻]+[H⁺])，α = Ka/(Ka+[H⁺])
   * Ka 不传或传 Infinity 即强酸（α=1），与 lab-model-titration 的强酸分支同解——一个式子覆盖两种酸。 */
  function endVAt(pH, opt) {
    var o = opt || {};
    var cA = pos(o.cAnalyte, 'cAnalyte'), Va = pos(o.VAnalyte_mL, 'VAnalyte_mL'), cT = pos(o.cTitrant, 'cTitrant');
    need(pH, 'pH');
    var Ka = (o.Ka == null) ? Infinity : pos(o.Ka, 'Ka');
    var h = Math.pow(10, -pH), oh = KW / h;
    var alpha = (Ka === Infinity) ? 1 : Ka / (Ka + h);
    var num = oh - h + cA * alpha, den = cT - oh + h;
    if (!(den > 0)) throw new Error('滴定剂浓度不足：pH ' + pH + ' 在该浓度下不可达');
    return Va * num / den;
  }

  function solubility(Ksp, type) {
    pos(Ksp, 'Ksp');
    var t = type || 'AB';
    if (t === 'AB') return Math.sqrt(Ksp);
    if (t === 'AB2') return Math.pow(Ksp / 4, 1 / 3);
    throw new Error('只支持 AB / AB2 两种类型，收到 ' + t);
  }
  function solubilityWithCommonIon(Ksp, cCommon) { return pos(Ksp, 'Ksp') / pos(cCommon, 'c同离子'); }
  /* 溶度积判据：Q 与 Ksp 比较 */
  function kspTrial(Ksp, Q) {
    pos(Ksp, 'Ksp'); LM.need(Q, 'Q');
    if (Q < Ksp) return { Q: Q, Ksp: Ksp, verdict: '不饱和，无沉淀' };
    if (Math.abs(Q - Ksp) < 1e-30) return { Q: Q, Ksp: Ksp, verdict: '饱和，平衡' };
    return { Q: Q, Ksp: Ksp, verdict: 'Q > Ksp，析出沉淀' };
  }
  /* 溶解度换算：mol/L → g/L */
  function gPerL(s_molL, molarMass) { return pos(s_molL, 's') * pos(molarMass, 'M'); }

  return {
    KW: KW, KA: KA, KSP: KSP,
    hOfWeakAcid: hOfWeakAcid, pHweakAcid: pHweakAcid, pHweakBase: pHweakBase, alpha: alpha,
    buffer: buffer, bufferOf: bufferOf,
    pHWeakAt: pHWeakAt, halfEqVolume: halfEqVolume, curveWeak: curveWeak, endVAt: endVAt,
    solubility: solubility, solubilityWithCommonIon: solubilityWithCommonIon,
    kspTrial: kspTrial, gPerL: gPerL
  };
});
