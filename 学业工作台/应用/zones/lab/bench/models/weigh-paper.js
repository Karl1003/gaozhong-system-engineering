
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var SHEET = C.box(0.115, 0.0022, 0.115), FOLD = C.box(0.118, 0.003, 0.012);
  var POWDER = C.cylinder(0.036, 0.006, 0.015, 12, true), GRAIN = C.sphere(0.008, 7, 4);
  M.add('weighPaper', '称量纸', '方形称量纸：放在托盘上再去皮，药品不能直接接触托盘。左折右折可减少粉末洒落。', [0.13, 0.06, 0.13], function (d) {
    d = d || {}; var out = [], lift = d.lift || 0.002;
    out.push(it(SHEET, [0, lift + 0.002, 0], [244, 242, 234], { double: true }));
    out.push(it(FOLD, [0, lift + 0.004, 0.054], [226, 224, 216], {}));
    out.push(it(FOLD, [0, lift + 0.004, -0.054], [226, 224, 216], {}));
    if (d.powder) {
      var pc = Array.isArray(d.powderColor) ? d.powderColor : [240, 242, 240];
      out.push(it(POWDER, [0.006, lift + 0.012, 0.002], pc, {}));
      for (var i = 0; i < 5; i++) out.push(it(GRAIN, [Math.cos(i * 1.7) * 0.036, lift + 0.006, Math.sin(i * 1.7) * 0.03], pc, {}));
    }
    return out;
  }, [0, 0.085, 0]);
})();
