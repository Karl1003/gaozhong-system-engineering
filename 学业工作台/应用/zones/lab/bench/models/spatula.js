
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var HANDLE = C.box(0.115, 0.005, 0.013), GRIP = C.cylinder(0.0078, 0.0078, 0.035, 10, true), NECK = C.box(0.03, 0.004, 0.009);
  var SHINE = C.box(0.10, 0.0012, 0.003), DISH = C.cylinder(0.016, 0.0125, 0.0045, 12, true), RIM = G.torus(0.017, 0.0022, 14, 5);
  var MOUND = C.sphere(0.0085, 8, 5), SPECK = C.sphere(0.003, 6, 4);
  M.add('spatula', '药匙', '不锈钢药匙：用于取用少量固体粉末（如 MnO₂）。取粉时把广口瓶拖到药匙上，再把药匙送入试管；用后擦净，不能混取不同药品。', [0.095, 0.03, 0.065], function (d, t) {
    d = d || {};
    var out = [], steel = [198, 206, 212], dark = [128, 140, 148], tm = M.sec(t), pc = M.fade(d, t, 'powder', [42, 44, 50], 0.6);
    out.push(it(HANDLE, [-0.01, 0.012, 0], steel, { spec: 0.55 }));
    out.push(it(GRIP, [-0.062, 0.012, 0], [104, 124, 140], { spec: 0.25 }));
    out.push(it(SHINE, [-0.01, 0.0147, -0.0022], [244, 248, 250], { alpha: 0.55, spec: 0.3 }));
    out.push(it(NECK, [0.052, 0.012, 0], steel, { spec: 0.5 }));
    out.push(it(DISH, [0.072, 0.0105, 0], dark, { spec: 0.35 }));
    out.push(it(RIM, [0.072, 0.0128, 0], steel, { spec: 0.55 }));
    if (d.powder) {
      var pa = d.powderAt != null ? M.ease(M.prog(d, t, 'powder', d.powderDur || 0.7)) : 1;
      out.push(it(MOUND, [0.072, 0.0148 + 0.0026 * pa, 0], pc, { scale: 0.72 + 0.36 * pa, spec: 0.08 }));
      for (var i = 0; i < 4; i++) {
        var a = i * 1.57 + 0.4;
        out.push(it(SPECK, [0.072 + Math.cos(a) * 0.0052, 0.015 + (i % 2) * 0.0012, Math.sin(a) * 0.0042], pc, { alpha: 0.85 * pa, scale: 0.85 + (i % 2) * 0.2 }));
      }
      if (pa < 1) {
        for (var j = 0; j < 3; j++) {
          var fall = M.clamp01((pa - j * 0.1) * 1.2);
          out.push(it(SPECK, [0.076 + j * 0.002, 0.04 - fall * 0.02 + tm * 0.0008, -0.002 + j * 0.002], pc, { alpha: 0.55 * (1 - fall) }));
        }
      }
    }
    return out;
  }, [0, 0.028, 0]);
})();
