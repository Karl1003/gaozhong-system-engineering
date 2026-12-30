/* lab-model-titration.js — 切片②「滴定」（选必一拓展，复用内核的 pH 与反演）
 * 责任：由待测浓度与滴定剂浓度给出等当点、终点（指示剂变色）、反演浓度与相对误差。
 * 依赖：lab-model.js / lab-model-equilibrium.js；不碰 DOM，不写死「真实浓度」——未知浓度由调用方给。
 * 扩展：可选 VEnd_mL 按实测终点体积反演（页面判定终点时用），并返回带符号相对误差 signedRelErr。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./lab-model.js'), require('./lab-model-equilibrium.js')); return; }
  root.LabModelTitration = factory(root.LabModel, root.LabModelEq);
})(typeof window !== 'undefined' ? window : this, function (LM, EQ) {
  'use strict';

  /* 在曲线上找 pH = target 的最小体积（线性插值） */
  function crossV(curve, target) {
    for (var i = 1; i < curve.length; i++) {
      var a = curve[i - 1], b = curve[i];
      if ((a.pH - target) * (b.pH - target) <= 0 && a.pH !== b.pH) {
        var t = (target - a.pH) / (b.pH - a.pH);
        return a.V + t * (b.V - a.V);
      }
    }
    return null;
  }

  /* 终点体积：单一源在平衡层 EQ.endVAt（含弱酸 α = Ka/(Ka+[H⁺])）；这里只做参数搬运。
   * 不传 Ka 即强酸，α=1，与第 1 批的强酸电荷平衡式同解。 */
  function endVAt(cAnalyte, VAnalyte_mL, cTitrant, pH, Ka) {
    return EQ.endVAt(pH, { cAnalyte: cAnalyte, VAnalyte_mL: VAnalyte_mL, cTitrant: cTitrant, Ka: Ka });
  }

  function run(opt) {
    var o = opt || {};
    var cA = LM.pos(o.cAnalyte, 'cAnalyte'), Va = LM.pos(o.VAnalyte_mL, 'VAnalyte_mL'), cT = LM.pos(o.cTitrant, 'cTitrant');
    var ind = LM.indicatorFor(o.indicator || 'phenolphthalein');
    var t = LM.titrationCurve({ cAnalyte: cA, VAnalyte_mL: Va, cTitrant: cT, Vmax_mL: o.Vmax_mL, step_mL: o.step_mL });
    /* 强酸滴强碱：终点取指示剂变色区起点（教材：酚酞 8.2 起变红，甲基橙 4.4 转黄） */
    var target = ind.range[0];
    var endV = o.VEnd_mL == null ? endVAt(cA, Va, cT, target, o.Ka) : LM.pos(o.VEnd_mL, 'VEnd_mL');
    var cBack = endV == null ? null : LM.backCalc(cT, endV, Va);
    var rel = cBack == null ? null : LM.relErr(cA, cBack);
    var signed = cBack == null ? null : (cBack - cA) / cA;
    return {
      cAnalyte: cA, VAnalyte_mL: Va, cTitrant: cT,
      eqV: t.eqV, pHAtEq: 7,
      indicator: { name: ind.name, range: ind.range, target: target, endColor: ind.color(target + 0.01) },
      endPointV: endV == null ? null : +endV.toFixed(3),
      cBack: cBack == null ? null : +cBack.toFixed(5),
      relErr: rel == null ? null : +rel.toFixed(5),
      signedRelErr: signed == null ? null : +signed.toFixed(5),
      curve: t.curve,
      notes: [
        '等当点是 n(酸)=n(碱) 的计量点，终点是指示剂变色的观测点，两者一般不重合。',
        '强酸强碱滴定在等当点附近 pH 突跃很大（约 4→10），所以酚酞、甲基橙都能用，终点误差很小。',
        '反演浓度只用「滴定剂浓度 × 终点体积 ÷ 待测体积」，不需要知道真实浓度。'
      ]
    };
  }

  /* 判定：相对误差 < 0.5% 记为合格（教材对定量实验的常用口径，可按需改） */
  function verdict(relErr, tol) {
    var t = tol == null ? 0.005 : tol;
    LM.need(relErr, 'relErr');
    return { relErr: relErr, tol: t, pass: relErr <= t, text: '相对误差 ' + (relErr * 100).toFixed(2) + '%（判据 ≤ ' + (t * 100).toFixed(1) + '%）' };
  }

  return { run: run, crossV: crossV, endVAt: endVAt, verdict: verdict };
});
