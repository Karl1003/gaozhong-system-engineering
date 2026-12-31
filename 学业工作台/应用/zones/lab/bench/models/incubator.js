
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BODY = C.box(0.31, 0.29, 0.25), WINDOW = C.box(0.185, 0.185, 0.006), GLASS = C.box(0.17, 0.17, 0.002);
  var SHELF = C.box(0.18, 0.006, 0.17), PLATE = C.cylinder(0.043, 0.043, 0.012, 16, true), PLATEAGAR = C.cylinder(0.037, 0.037, 0.004, 14, true);
  var PANEL = C.box(0.075, 0.22, 0.006), SCR = C.box(0.058, 0.036, 0.003), GLO = C.box(0.05, 0.028, 0.002);
  var KNOB = C.cylinder(0.014, 0.017, 0.012, 12, true), HANDLE = C.box(0.013, 0.12, 0.02), FOOT = C.cylinder(0.014, 0.014, 0.01, 10, true);
  M.add('incubator', '恒温培养箱', '电热恒温培养箱：使用前先设定 37 ℃ 预热；培养皿要倒置放入，防止冷凝水滴落污染菌落。培养 24 h 后观察菌落形态与数目。', [0.35, 0.33, 0.3], function (d) {
    d = d || {}; var out = [], run = !!d.running;
    for (var i = 0; i < 4; i++) out.push(it(FOOT, [(i % 2 ? 1 : -1) * 0.12, 0.005, (i < 2 ? 1 : -1) * 0.095], [50, 56, 62], {}));
    out.push(it(BODY, [0, 0.155, 0], [226, 230, 228], { spec: 0.35 }));
    out.push(it(C.box(0.31, 0.292, 0.012), [0, 0.155, 0.121], [208, 214, 214], {}));
    out.push(it(WINDOW, [-0.04, 0.16, 0.128], [30, 38, 44], {}));
    out.push(it(GLASS, [-0.04, 0.16, 0.132], run ? [255, 214, 150] : [42, 62, 72], { alpha: 0.62, emissive: run ? 0.9 : undefined, double: true, spec: 0.7 }));
    out.push(it(SHELF, [-0.04, 0.115, 0.13], [188, 194, 196], {}));
    if (d.plate) {
      for (var p = 0; p < 2; p++) {
        out.push(it(PLATE, [-0.08 + p * 0.085, 0.129, 0.14], [214, 226, 228], { alpha: 0.5, double: true }));
        out.push(it(PLATEAGAR, [-0.08 + p * 0.085, 0.136, 0.14], [218, 198, 142], {}));
      }
    }
    out.push(it(PANEL, [0.11, 0.16, 0.129], [200, 208, 210], {}));
    out.push(it(SCR, [0.11, 0.225, 0.133], [16, 28, 32], {}));
    out.push(it(GLO, [0.11, 0.225, 0.135], run ? [224, 174, 58] : [34, 60, 60], { emissive: run ? 1.25 : 0.5 }));
    out.push(it(KNOB, [0.11, 0.16, 0.14], [44, 50, 56], { rot: [90, 0, 0], spec: 0.4 }));
    out.push(it(HANDLE, [0.065, 0.16, 0.145], [170, 178, 182], { spec: 0.6 }));
    return out;
  }, [0, 0.36, 0]);
})();
