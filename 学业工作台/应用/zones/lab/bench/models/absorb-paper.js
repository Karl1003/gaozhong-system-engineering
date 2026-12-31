
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var SHEET = C.box(0.17, 0.006, 0.115), FOLD = C.box(0.17, 0.007, 0.012), FIBER = C.box(0.11, 0.002, 0.003), EDGE = C.box(0.006, 0.0075, 0.115);
  M.add('absorbPaper', '吸水纸', '吸水纸（滤纸条）：引流时在盖玻片另一侧吸引，让滴加的试剂流过标本并置换细胞外液；轻按盖玻片，不要压碎装片。', [0.2, 0.05, 0.14], function (d) {
    d = d || {};
    var out = [], tint = d.used ? [232, 236, 230] : [244, 244, 238];
    out.push(it(SHEET, [0, 0.01, 0], tint, { spec: 0.06 }));
    out.push(it(FOLD, [0, 0.014, -0.045], [236, 238, 230], { spec: 0.05 }));
    out.push(it(EDGE, [0.082, 0.011, 0], [224, 228, 220], {}));
    out.push(it(FIBER, [-0.02, 0.0135, 0.02], [214, 220, 214], {}));
    out.push(it(FIBER, [0.03, 0.0135, -0.012], [220, 224, 218], {}));
    if (d.used) out.push(it(C.box(0.09, 0.002, 0.06), [0.01, 0.0145, 0.005], [190, 170, 196], { alpha: 0.3 }));
    return out;
  }, [0, 0.06, 0]);
})();
