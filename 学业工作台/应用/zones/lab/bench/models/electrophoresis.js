
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var TANK = C.box(0.29, 0.075, 0.18), RIM = C.box(0.3, 0.012, 0.19), GEL = C.box(0.255, 0.012, 0.135);
  var WELL = C.box(0.012, 0.006, 0.022), BAND = C.box(0.014, 0.004, 0.022), BUF = C.box(0.28, 0.006, 0.17);
  var PSU = C.box(0.1, 0.075, 0.15), SCR = C.box(0.065, 0.028, 0.003), GLO = C.box(0.055, 0.02, 0.002), KNOB = C.cylinder(0.012, 0.014, 0.014, 10, true);
  var WIRE_R = C.box(0.004, 0.11, 0.004), WIRE_B = C.box(0.004, 0.11, 0.004), LED = C.sphere(0.007, 8, 5);
  M.add('electrophoresis', '水平凝胶电泳槽', '水平琼脂糖凝胶电泳槽：加样孔在负极一端，DNA 带负电向正极迁移；接通直流电源后，Marker 与 PCR 产物按片段大小分离。', [0.46, 0.17, 0.24], function (d) {
    d = d || {}; var out = [], ran = !!d.ran;
    out.push(it(TANK, [-0.055, 0.04, 0], [186, 222, 234], { alpha: 0.22, double: true, spec: 0.85 }));
    out.push(it(RIM, [-0.055, 0.08, 0], [198, 228, 238], { alpha: 0.36, double: true }));
    out.push(it(GEL, [-0.055, 0.026, 0], [54, 76, 104], { alpha: 0.9 }));
    out.push(it(BUF, [-0.055, 0.036, 0], [112, 176, 212], { alpha: 0.3, double: true }));
    for (var i = 0; i < 4; i++) out.push(it(WELL, [-0.158, 0.0325, -0.045 + i * 0.03], [18, 28, 40], { alpha: 0.9 }));
    if (ran) {
      var mk = [-0.09, -0.035, 0.028, 0.086], bp = [100, 250, 500, 1000];
      for (var m = 0; m < 4; m++) out.push(it(BAND, [mk[m], 0.0335, -0.045], [150, 238, 224], { emissive: 1.05, alpha: 0.92 }));
      out.push(it(BAND, [mk[2], 0.0335, 0.015], [255, 214, 112], { emissive: 1.15, alpha: 0.95 }));
      out.push(it(BAND, [0.036, 0.0335, 0.045], [150, 238, 224], { emissive: 0.95, alpha: 0.8 }));
    }
    out.push(it(PSU, [0.2, 0.05, -0.035], [208, 212, 214], { spec: 0.35 }));
    out.push(it(SCR, [0.2, 0.06, 0.041], [18, 28, 32], {}));
    out.push(it(GLO, [0.2, 0.06, 0.044], d.on ? [42, 152, 108] : [28, 50, 50], { emissive: d.on ? 1.2 : 0.5 }));
    out.push(it(KNOB, [0.2, 0.06, 0.048], [44, 50, 56], { rot: [90, 0, 0], spec: 0.4 }));
    out.push(it(LED, [0.2, 0.092, -0.035], d.on ? [255, 96, 64] : [86, 46, 42], { emissive: d.on ? 1.5 : 0.4 }));
    out.push(it(WIRE_R, [0.055, 0.07, -0.075], [186, 48, 42], { rot: [0, 0, 64] }));
    out.push(it(WIRE_B, [-0.15, 0.07, -0.075], [30, 34, 38], { rot: [0, 0, -70] }));
    return out;
  }, [0, 0.19, 0]);
})();
