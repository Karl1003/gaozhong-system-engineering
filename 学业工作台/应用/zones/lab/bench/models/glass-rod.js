
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var ROD = C.cylinder(0.0065, 0.0065, 0.21, 8, true), TIP = C.sphere(0.007, 8, 5);
  var RING = C.cylinder(0.011, 0.011, 0.012, 10, true);
  M.add('glassRod', '玻璃棒', 'φ6 mm 玻璃棒：搅拌时不要碰撞杯壁和杯底。把玻璃棒拖到烧杯上即可搅拌；用后冲洗放回。', [0.2, 0.15, 0.08], function (d) {
    var out = [];
    var col = [206, 232, 238];
    out.push(it(ROD, [0.02, 0.082, 0], col, { rot: [0, 0, 38], alpha: 0.62, double: true, spec: 0.9 }));
    out.push(it(TIP, [0.084, 0.002, 0], col, { alpha: 0.65, double: true }));
    out.push(it(RING, [-0.044, 0.156, 0], [228, 242, 245], { rot: [0, 0, 38], alpha: 0.55, double: true }));
    out.push(it(C.cylinder(0.0025, 0.0025, 0.185, 6, true), [0.017, 0.084, 0.005], [248, 252, 252], { rot: [0, 0, 38], alpha: 0.45, emissive: 1.3 }));
    if (d && Array.isArray(d.tipColor)) {
      out.push(it(C.sphere(0.0085, 8, 5), [0.088, 0.002, 0.002], d.tipColor, { alpha: 0.9, spec: 0.5 }));
      out.push(it(C.sphere(0.004, 6, 4), [0.093, 0.011, 0.004], d.tipColor, { alpha: 0.82 }));
    }
    return out;
  }, [0, 0.19, 0]);
})();
