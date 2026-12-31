
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var GLASS = C.cylinder(0.011, 0.011, 0.125, 10, true), INNER = C.cylinder(0.0065, 0.0065, 0.1, 8, true);
  var CAP = C.cylinder(0.014, 0.015, 0.024, 10, true), BULB = C.sphere(0.011, 10, 6), COLLAR = C.cylinder(0.014, 0.014, 0.008, 10, true);
  var WIRE = C.box(0.003, 0.003, 0.012);
  M.add('phElectrode', 'pH 电极', 'pH 复合电极：下端玻璃球泡很薄，不能碰碎；测量时浸入液面以下、不碰杯壁；用后冲洗吸干并套回保护帽。把它拖到烧杯里即可浸入溶液。', [0.075, 0.19, 0.075], function (d) {
    d = d || {}; var out = [], wet = d.in ? 1 : 0;
    out.push(it(CAP, [0, 0.174, 0], [44, 52, 60], { spec: 0.4 }));
    out.push(it(COLLAR, [0, 0.158, 0], [112, 124, 132], { spec: 0.5 }));
    out.push(it(GLASS, [0, 0.094, 0], [196, 228, 238], { alpha: 0.58, double: true, spec: 0.9 }));
    out.push(it(INNER, [0, 0.088, 0], [176, 204, 214], { alpha: 0.6, double: true }));
    out.push(it(BULB, [0, 0.018, 0], wet ? [212, 234, 240] : [228, 242, 246], { alpha: 0.85, double: true, spec: 0.8 }));
    out.push(it(C.cylinder(0.0125, 0.0125, 0.006, 10, false), [0, 0.03, 0], [140, 164, 176], { alpha: 0.7, double: true }));
    out.push(it(WIRE, [0, 0.17, 0.014], [40, 46, 52], {}));
    return out;
  }, [0, 0.22, 0]);
})();
