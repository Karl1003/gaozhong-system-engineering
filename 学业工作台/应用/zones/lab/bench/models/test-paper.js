
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var DISH = C.cylinder(0.064, 0.068, 0.009, 22, true), RIM = C.cylinder(0.069, 0.069, 0.0022, 24, false);
  var P1 = C.box(0.108, 0.0022, 0.023), P2 = C.box(0.1, 0.0022, 0.021);
  var SPECK = C.sphere(0.0028, 6, 4);
  var DRY = [238, 233, 190], WET = [218, 222, 202], BLUE = [36, 70, 178];
  M.add('testPaper', '淀粉碘化钾试纸（湿润）', '放在表面皿中的淀粉碘化钾试纸，已用蒸馏水润湿。检验氯气等氧化性气体时，把试纸放在阳极上方（不接触溶液）：Cl₂ 把 I⁻ 氧化为 I₂，I₂ 遇淀粉变蓝。', [0.18, 0.07, 0.16], function (d, t) {
    d = d || {}; var out = [];
    out.push(it(DISH, [0, 0.0045, 0], [202, 226, 234], { alpha: 0.24, double: true, spec: 0.82 }));
    out.push(it(RIM, [0, 0.0095, 0], [220, 236, 240], { alpha: 0.42, double: true }));
    var wp = d.wet ? M.ease(M.prog(d, t, 'wet', 0.9)) : 0;
    var base = M.mix(DRY, WET, wp);
    if (d.blue) {
      var bp = M.ease(M.prog(d, t, 'blue', 1.6));
      base = M.mix(base, BLUE, bp);
      if (bp > 0.1) {
        for (var i = 0; i < 6; i++) {
          var a = i * 1.17 + 0.4, r = 0.012 + (i % 3) * 0.013;
          out.push(it(SPECK, [Math.cos(a) * r, 0.0148, Math.sin(a) * r * 0.28 + (i % 2 ? 0.012 : -0.01)], [46, 74, 172], { alpha: 0.55 * bp }));
        }
      }
    }
    out.push(it(P1, [-0.004, 0.0135, -0.013], base, { rot: [0, 0.14, 0], alpha: 0.96, spec: 0.15 }));
    out.push(it(P2, [0.006, 0.0165, 0.012], [Math.min(255, base[0] + 5), Math.min(255, base[1] + 5), Math.min(255, base[2] + 4)], { rot: [0, -0.1, 0], alpha: 0.94, spec: 0.15 }));
    return out;
  }, [0, 0.06, 0]);
})();
