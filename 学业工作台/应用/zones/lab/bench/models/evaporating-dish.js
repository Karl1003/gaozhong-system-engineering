(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var BOWL = G.lathe([[0.026, 0], [0.05, 0.006], [0.067, 0.026], [0.076, 0.052], [0.072, 0.055]], 20, { capBottom: true });
  var LIQ = G.lathe([[0.02, 0], [0.043, 0.011], [0.061, 0.035]], 18);
  var SALT = C.cylinder(0.034, 0.024, 0.009, 16, true), CRYSTAL = C.sphere(0.006, 6, 4), CRYSTAL2 = C.sphere(0.0038, 5, 3);
  M.add('evaporatingDish', '蒸发皿', '瓷蒸发皿：用于蒸发浓缩溶液、结晶析出固体。加热时放在三脚架石棉网上用酒精灯外焰加热，用玻璃棒不断搅拌；出现较多固体时停止加热，利用余热蒸干。', [0.16, 0.09, 0.16], function (d) {
    d = d || {};
    var out = [], L = d.lift || 0, i, a;
    out.push(it(BOWL, [0, L, 0], [236, 238, 234], { alpha: 0.98, double: true, spec: 0.58 }));
    if (d.solution) {
      var lc = Array.isArray(d.liquidColor) ? d.liquidColor : [206, 230, 238];
      out.push(it(LIQ, [0, L + 0.005, 0], lc, { alpha: 0.64, double: true, spec: 0.7 }));
      if (d.heating) for (i = 0; i < 3; i++) {
        a = i * 2.1;
        out.push(it(C.sphere(0.005, 6, 4), [Math.cos(a) * 0.024, L + 0.022, Math.sin(a) * 0.024], [246, 250, 250], { alpha: 0.72, emissive: 1.0 }));
      }
    }
    if (d.solid) {
      out.push(it(SALT, [0, L + 0.011, 0], [244, 246, 242], { spec: 0.3 }));
      for (i = 0; i < 10; i++) {
        a = i * 1.7; var rr = 0.012 + (i % 3) * 0.008;
        out.push(it(i % 2 ? CRYSTAL : CRYSTAL2, [Math.cos(a) * rr, L + 0.018 + (i % 3) * 0.002, Math.sin(a) * rr], [250, 251, 248], { spec: 0.35 }));
      }
    }
    if (d.steam) for (i = 0; i < 4; i++) {
      var f = ((t || 0) * 0.5 + i * 0.25) % 1;
      out.push(it(C.sphere(0.016 + f * 0.014, 8, 4), [(i - 1.5) * 0.018, L + 0.075 + f * 0.15, Math.sin(i * 1.8) * 0.02], [240, 246, 248], { alpha: 0.22 * (1 - f), soft: true }));
    }
    return out;
  }, [0, 0.085, 0]);
})();
