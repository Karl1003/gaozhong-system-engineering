
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var P1 = C.box(0.034, 0.0036, 0.022), P2 = C.box(0.028, 0.0032, 0.018), P3 = C.box(0.023, 0.003, 0.015);
  M.add('copperPieces', '铜片', '几小块紫红色铜片：放入 FeCl₃ 稀溶液后铜片逐渐溶解，溶液由黄色变为蓝绿色（Cu²⁺ 与 Fe²⁺）；也可用于原电池或置换反应。', [0.11, 0.04, 0.07], function (d, t) {
    d = d || {};
    var out = [], tm = M.sec(t), gl = 0.78 + 0.12 * Math.sin(tm * 1.4);
    out.push(it(P1, [-0.024, 0.012, 0.004], [188, 100, 58], { rot: [0.08, 0.4, 0.04], spec: gl }));
    out.push(it(P2, [0.009, 0.02, 0.009], [202, 114, 66], { rot: [-0.06, -0.55, 0.22], spec: gl + 0.08 }));
    out.push(it(P3, [0.032, 0.013, -0.006], [176, 92, 52], { rot: [0.05, 0.9, -0.08], spec: 0.72 }));
    return out;
  }, [0, 0.035, 0]);
})();
