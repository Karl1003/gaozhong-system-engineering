
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.cylinder(0.058, 0.068, 0.022, 18, true), BASE_TOP = C.cylinder(0.044, 0.052, 0.012, 16, true);
  var BARREL = C.cylinder(0.018, 0.023, 0.078, 16, true), COLLAR = C.cylinder(0.025, 0.025, 0.012, 16, true);
  var NOZZLE = C.cylinder(0.01, 0.016, 0.02, 14, true), KNOB = C.cylinder(0.011, 0.011, 0.026, 10, true);
  var HOLE = C.sphere(0.0032, 6, 3), FLAME_OUT = C.cylinder(0.022, 0, 0.108, 12, true), FLAME_IN = C.cylinder(0.011, 0, 0.056, 10, true);
  var GLOW = C.sphere(0.078, 10, 6), SPARK = C.sphere(0.0032, 5, 3);
  function flameColor(d, t, base) {
    var to = Array.isArray(d.flameColor) ? d.flameColor : base;
    var from = Array.isArray(d.flameColorFrom) ? d.flameColorFrom : to;
    return M.mix(from, to, M.ease(M.prog(d, t, 'flameColor', 0.7)));
  }
  M.add('flameLamp', '铂丝焰色灯', '焰色反应灯：自带金属底座、黄铜灯身、空气调节环与喷嘴，通入燃气点燃后可调节火焰。焰色试验时把蘸有试样的铂丝环放在外焰上，观察火焰颜色：Na 黄、K 紫（须透过蓝色钴玻璃滤去黄光）、Ca 砖红、Sr 洋红、Ba 黄绿、Cu 绿。焰色试验是元素本身的性质，属于物理变化。', [0.15, 0.16, 0.15], function (d, t) {
    d = d || {};
    var out = [], tt = M.sec(t), fc = flameColor(d, t, [255, 180, 64]);
    var colored = !!(d.flameKey && d.flameKey !== 'base');
    out.push(it(BASE, [0, 0.011, 0], [58, 62, 66], { spec: 0.55 }));
    out.push(it(BASE_TOP, [0, 0.028, 0], [112, 86, 50], { spec: 0.7 }));
    out.push(it(BARREL, [0, 0.073, 0], [152, 118, 64], { spec: 0.74 }));
    out.push(it(COLLAR, [0, 0.084, 0], [188, 150, 84], { spec: 0.8 }));
    out.push(it(NOZZLE, [0, 0.122, 0], [108, 80, 46], { spec: 0.76 }));
    out.push(it(KNOB, [0.068, 0.014, 0], [188, 150, 84], { rot: [0, 0, Math.PI / 2], spec: 0.78 }));
    for (var i = 0; i < 4; i++) {
      var a = i * Math.PI / 2 + 0.4;
      out.push(it(HOLE, [Math.cos(a) * 0.024, 0.066, Math.sin(a) * 0.024], [36, 32, 28], { alpha: 0.88 }));
    }
    if (d.lit) {
      var wig = Math.sin(tt * 9.6) * 0.004 + Math.sin(tt * 21) * 0.0018;
      var fo = colored ? fc : [255, 178, 62], fi = colored ? M.mix(fc, [255, 246, 216], 0.6) : [108, 170, 255];
      out.push(it(FLAME_OUT, [wig * 0.6, 0.132 + 0.054 + wig, 0], fo, { emissive: colored ? 1.55 : 1.38, alpha: 0.92, double: true, decal: 3 }));
      out.push(it(FLAME_IN, [0, 0.132 + 0.028 + wig * 0.8, 0], fi, { emissive: colored ? 1.9 : 1.8, alpha: 0.94, double: true, decal: 3 }));
      out.push(it(C.sphere(0.016, 7, 4), [wig * 0.5, 0.144 + wig * 0.6, 0], M.mix(fo, [255, 246, 220], 0.45), { soft: true, alpha: 0.42, emissive: 0.5, decal: 3 }));
      out.push(it(GLOW, [0, 0.17, 0], fo, { soft: true, alpha: 0.3 + 0.05 * Math.sin(tt * 10.5), decal: 3 }));
      if (colored) {
        for (var k = 0; k < 7; k++) {
          var ph = tt * (1.6 + k * 0.17) + k * 1.3;
          var sy = 0.148 + ((k * 0.019 + tt * 0.006) % 0.075), sr = 0.008 + 0.006 * Math.sin(ph * 1.7 + k);
          out.push(it(SPARK, [Math.cos(ph) * sr + wig * 0.4, sy, Math.sin(ph) * sr * 0.6], M.mix(fc, [255, 250, 236], 0.25), { emissive: 1.5, alpha: 0.55 + 0.25 * Math.sin(ph * 2.3), decal: 3.05 }));
        }
      }
    }
    return out;
  }, [0, 0.2, 0]);
})();
