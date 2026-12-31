
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var SHEET = C.box(0.115, 0.0022, 0.115), FOLD = C.box(0.118, 0.003, 0.012);
  var PILES = [[0.024, 0.005, 0.007], [0.032, 0.006, 0.011], [0.036, 0.006, 0.015]].map(function (p) { return { h: p[2], mesh: C.cylinder(p[0], p[1], p[2], 12, true) }; });
  var GRAIN = C.sphere(0.008, 7, 4);
  M.add('weighPaper', '称量纸', '方形称量纸：放在托盘上再去皮，药品不能直接接触托盘。左折右折可减少粉末洒落。', [0.13, 0.06, 0.13], function (d, t) {
    d = d || {}; var out = [], lift = M.ramp(d, t, 'lift', 0.6), tm = M.sec(t);
    out.push(it(SHEET, [0, lift + 0.002, 0], [244, 242, 234], { double: true }));
    out.push(it(FOLD, [0, lift + 0.004, 0.054], [226, 224, 216], {}));
    out.push(it(FOLD, [0, lift + 0.004, -0.054], [226, 224, 216], {}));
    if (d.powder) {
      var pp = M.ease(M.prog(d, t, 'powder', 1.3));
      var pc = M.fade(d, t, 'powderColor', [240, 242, 240], 1.0);
      if (pp > 0.03) {
        var pick = pp < 0.34 ? PILES[0] : (pp < 0.68 ? PILES[1] : PILES[2]);
        out.push(it(pick.mesh, [0.006, lift + 0.004 + pick.h / 2, 0.002], pc, { alpha: 0.4 + 0.58 * pp }));
        for (var i = 0; i < 6; i++) { if (pp < 0.2 + i * 0.13) continue; out.push(it(GRAIN, [Math.cos(i * 1.7) * 0.036 * (0.6 + 0.4 * pp), lift + 0.005, Math.sin(i * 1.7) * 0.03 * (0.6 + 0.4 * pp)], pc, { alpha: 0.6 + 0.35 * pp })); }
      }
      if (pp > 0.02 && pp < 0.96) {
        for (var f = 0; f < 5; f++) {
          var ff = ((tm * 2.2 + f * 0.21) % 1);
          out.push(it(C.sphere(0.0035, 5, 3), [0.006 + Math.sin(ff * 9 + f) * 0.008 * ff, lift + 0.012 + (1 - ff) * 0.062, 0.002 + Math.cos(ff * 7 + f) * 0.006 * ff], pc, { alpha: 0.85 * (1 - ff * 0.3) }));
        }
      }
    }
    return out;
  }, [0, 0.085, 0]);
})();
