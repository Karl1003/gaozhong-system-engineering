/* lab-model-drop.js — 切片①「一滴溶液」（必修一：物质的量、溶液配制、误差分析）
 * 责任：一滴水的粒子数估算；配一定浓度溶液的用量与步骤；配制误差的定性方向与定量示例。
 * 依赖：lab-model.js（内核）；本文件不碰 DOM。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./lab-model.js')); return; }
  root.LabModelDrop = factory(root.LabModel);
})(typeof window !== 'undefined' ? window : this, function (LM) {
  'use strict';

  var DROP_ML = 0.05;   /* 1 滴 ≈ 0.05 mL，教材估算口径 */

  /* 一滴水：质量、物质的量、分子数 */
  function drop(V_mL) {
    var d = LM.dropWater(V_mL == null ? DROP_ML : V_mL);
    return {
      V_mL: d.V_mL, mass_g: d.mass_g, n_mol: d.n_mol, N: d.N,
      n_text: LM.sig(d.n_mol, 3) + ' mol', N_text: LM.sig(d.N, 3),
      say: '一滴水约 ' + d.V_mL + ' mL ≈ ' + LM.sig(d.mass_g, 2) + ' g，物质的量 ' +
        LM.sig(d.n_mol, 3) + ' mol，含水分子约 ' + LM.sig(d.N, 2) + ' 个。'
    };
  }

  /* 配制 c (mol/L) × V_mL 的溶液：所需质量与器材步骤（教材六步） */
  function prep(opt) {
    var o = opt || {};
    var c = LM.pos(o.c, 'c'), V_mL = LM.pos(o.V_mL, 'V_mL'), MM = LM.pos(o.M, 'M');
    var m = LM.mass(LM.nOf(c, V_mL / 1000), MM);
    return {
      c: c, V_mL: V_mL, M: MM, mass_g: m, mass_text: LM.sig(m, 4) + ' g',
      apparatus: ['电子天平（或托盘天平 0.1 g）', '烧杯', '玻璃棒', '容量瓶 ' + V_mL + ' mL', '胶头滴管', '洗瓶'],
      steps: [
        '计算：m = c · V · M = ' + LM.sig(c, 3) + ' × ' + LM.sig(V_mL / 1000, 3) + ' × ' + MM + ' = ' + LM.sig(m, 4) + ' g',
        '称量：用天平称取 ' + LM.sig(m, 4) + ' g 溶质',
        '溶解：在烧杯中加少量蒸馏水溶解，玻璃棒搅拌',
        '冷却：恢复到室温（热溶液直接定容会使体积偏大）',
        '转移：沿玻璃棒注入 ' + V_mL + ' mL 容量瓶，烧杯与玻璃棒各洗涤 2—3 次，洗液一并转入',
        '定容：加水至刻度线下方 1—2 cm 处，改用胶头滴管滴加至凹液面与刻度线相切',
        '摇匀：盖塞倒转摇匀，装瓶贴标签'
      ]
    };
  }

  /* 配制误差：教材口径的定性方向（+1 表示结果偏大） */
  var ERRORS = [
    { id: 'no-wash', op: '未洗涤烧杯与玻璃棒', n: -1, V: 0, why: '溶质损失，n 偏小 → c 偏小' },
    { id: 'look-down', op: '定容时俯视刻度线', n: 0, V: -1, why: '实际液面低于刻度，V 偏小 → c 偏大' },
    { id: 'look-up', op: '定容时仰视刻度线', n: 0, V: +1, why: '实际液面高于刻度，V 偏大 → c 偏小' },
    { id: 'hot', op: '未冷却就定容', n: 0, V: +1, why: '冷却后体积收缩，定容时 V 偏大 → c 偏小' },
    { id: 'spill', op: '转移时液体溅出', n: -1, V: 0, why: '溶质损失，n 偏小 → c 偏小' },
    { id: 'over', op: '定容超过刻度又吸出多余液体', n: -1, V: 0, why: '吸出的是溶液，n 与 V 同减，但 n 减得更多 → c 偏小' }
  ];
  function configErrors() {
    return ERRORS.map(function (e) {
      return { id: e.id, op: e.op, n: e.n, V: e.V, result: e.n - e.V > 0 ? '偏大' : e.n - e.V < 0 ? '偏小' : '不变', why: e.why };
    });
  }
  /* 定量示例：给定「偏离比例」假设，返回浓度相对变化（不是教材结论，是演示用假设值） */
  function quantify(id, factor) {
    var e = ERRORS.filter(function (x) { return x.id === id; })[0];
    if (!e) throw new Error('未知误差项：' + id + '（可选 ' + ERRORS.map(function (x) { return x.id; }).join(' / ') + '）');
    var f = LM.pos(factor, 'factor');
    var dn = e.n === 0 ? 1 : (e.n > 0 ? f : 1 / f);
    var dV = e.V === 0 ? 1 : (e.V > 0 ? f : 1 / f);
    var ratio = dn / dV;
    return {
      id: id, assumed: '偏差 ' + ((f - 1) * 100).toFixed(1) + '%',
      ratio: ratio, direction: ratio > 1 ? '偏大' : ratio < 1 ? '偏小' : '不变',
      text: '在「' + e.op + '」偏差 ' + ((f - 1) * 100).toFixed(1) + '% 的假设下，c 变为原来的 ' + LM.sig(ratio, 3) + ' 倍（' + (ratio > 1 ? '偏大' : '偏小') + '）。'
    };
  }

  return { DROP_ML: DROP_ML, drop: drop, prep: prep, configErrors: configErrors, quantify: quantify, ERRORS: ERRORS };
});
