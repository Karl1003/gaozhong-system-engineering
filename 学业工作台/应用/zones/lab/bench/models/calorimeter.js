
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var OUTER = C.cylinder(0.082, 0.082, 0.14, 22, true), OUTERRIM = C.cylinder(0.086, 0.086, 0.012, 22, false), OUTLINE = C.box(0.18, 0.12, 0.012);
  var INNER = C.cylinder(0.064, 0.064, 0.1, 20, true), INNERRIM = C.cylinder(0.067, 0.067, 0.008, 20, false), LIQ = C.cylinder(0.058, 0.058, 0.06, 18, true);
  var LID = C.cylinder(0.084, 0.084, 0.012, 22, true), HOLE = C.cylinder(0.015, 0.015, 0.014, 10, true);
  var TH = C.cylinder(0.0045, 0.0045, 0.195, 8, true), THBULB = C.sphere(0.0085, 10, 5), THCOL = C.cylinder(0.0022, 0.0022, 0.09, 6, true);
  var STIR = C.cylinder(0.003, 0.003, 0.15, 6, true), STIRLOOP = C.cylinder(0.02, 0.02, 0.004, 12, false), HANDLE = C.sphere(0.01, 8, 4);
  M.add('calorimeter', '量热器', '量热器：内筒装冷水，把加热后的热水（或金属块）迅速倒入内筒并盖好盖子，用搅拌器上下搅动，温度计测混合后的末温，用 Q放=Q吸 求比热容。', [0.22, 0.28, 0.22], function (d) {
    d = d || {}; var out = [], lv = Math.max(0, Math.min(0.095, d.level || 0.05)), lc = Array.isArray(d.liquidColor) ? d.liquidColor : [132, 190, 226];
    out.push(it(OUTER, [0, 0.07, 0], [232, 232, 226], { spec: 0.45 }));
    out.push(it(OUTERRIM, [0, 0.142, 0], [206, 210, 212], { spec: 0.6 }));
    out.push(it(INNER, [0, 0.083, 0], [192, 200, 206], { spec: 0.7 }));
    out.push(it(INNERRIM, [0, 0.135, 0], [182, 192, 200], { spec: 0.7 }));
    if (lv > 0.002) out.push(it(C.cylinder(0.058, 0.058, lv, 18, true), [0, 0.034 + lv / 2, 0], lc, { alpha: 0.86, spec: 0.5 }));
    if (d.lid !== false) {
      out.push(it(LID, [0, 0.149, 0], [214, 218, 220], { spec: 0.55 }));
      out.push(it(HOLE, [0.03, 0.155, 0], [86, 94, 100], {}));
      out.push(it(HOLE, [-0.03, 0.155, 0], [86, 94, 100], {}));
    }
    out.push(it(TH, [0.03, 0.18, 0], [206, 232, 240], { alpha: 0.5, double: true }));
    out.push(it(THBULB, [0.03, 0.078, 0], [204, 52, 44], {}));
    out.push(it(THCOL, [0.03, 0.11 + (d.temp || 25) / 400, 0], [212, 54, 44], { alpha: 0.9 }));
    out.push(it(STIR, [-0.03, 0.185, 0], [168, 176, 182], { rot: [0, 0, 8], spec: 0.7 }));
    out.push(it(STIRLOOP, [-0.037, 0.08, 0], [168, 176, 182], { rot: [0, 0, 8] }));
    out.push(it(HANDLE, [-0.044, 0.283, 0], [58, 64, 70], {}));
    return out;
  }, [0, 0.29, 0]);
})();
