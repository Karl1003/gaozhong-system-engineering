
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.cylinder(0.056, 0.056, 0.014, 20, true), RIM = C.cylinder(0.058, 0.058, 0.006, 20, false);
  var AGAR = C.cylinder(0.051, 0.051, 0.008, 18, true), LID = C.cylinder(0.058, 0.058, 0.012, 20, true), LIDTOP = C.cylinder(0.052, 0.052, 0.004, 18, true);
  var COL = C.sphere(0.0065, 7, 4);
  M.add('petriDish', '培养皿', '90 mm 培养皿：倒入灭菌琼脂培养基，冷凝后倒置保存；接种后倒置放入 37 ℃ 培养箱 24 h 观察菌落。皿盖只开一条缝，避免杂菌落入。', [0.14, 0.1, 0.14], function (d) {
    d = d || {}; var out = [], ac = Array.isArray(d.mediumColor) ? d.mediumColor : [216, 196, 134], cc = Array.isArray(d.colonyColor) ? d.colonyColor : [240, 226, 180];
    out.push(it(BASE, [0, 0.009, 0], [194, 226, 236], { alpha: 0.42, double: true, spec: 0.75 }));
    out.push(it(RIM, [0, 0.017, 0], [210, 234, 240], { alpha: 0.5, double: true }));
    out.push(it(AGAR, [0, 0.019, 0], ac, { alpha: 0.94 }));
    if (d.colonies) {
      var n = Math.min(12, d.colonies);
      for (var i = 0; i < n; i++) { var a = i * 2.399, r = 0.012 + (i % 4) * 0.0085; out.push(it(COL, [Math.cos(a) * r, 0.0245, Math.sin(a) * r], cc, { emissive: 0.95 })); }
    }
    if (d.lid !== false) {
      out.push(it(LID, [0, 0.038, 0], [200, 230, 240], { alpha: 0.24, double: true, spec: 0.85 }));
      out.push(it(LIDTOP, [0, 0.045, 0], [214, 236, 243], { alpha: 0.2, double: true }));
    }
    return out;
  }, [0, 0.1, 0]);
})();
