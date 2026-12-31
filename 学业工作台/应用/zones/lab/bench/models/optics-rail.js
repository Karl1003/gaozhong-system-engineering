
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var RAIL = C.box(1.0, 0.014, 0.13), GROOVE = C.box(0.98, 0.006, 0.02), TICK = C.box(0.004, 0.003, 0.018);
  M.add('opticsRail', '光学实验导轨', '光学实验导轨：上面带毫米刻度，激光器、狭缝、偏振片、反射镜和光屏都同轴架在导轨上，便于调节共轴等高。', [0.5, 0.04, 0.16], function (d) {
    var out = [];
    out.push(it(RAIL, [0, 0.007, 0], [56, 62, 68], { spec: 0.35 }));
    out.push(it(GROOVE, [0, 0.015, 0], [36, 40, 46], {}));
    for (var i = 0; i < 25; i++) out.push(it(TICK, [-0.48 + i * 0.04, 0.016, 0.055], i % 5 === 0 ? [236, 236, 226] : [150, 158, 164], {}));
    return out;
  }, [0, 0.03, 0]);
})();
