
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.13, 0.04, 0.09), STEM = C.cylinder(0.03, 0.035, 0.03, 14, true), BULB = C.cylinder(0.046, 0.046, 0.115, 18, true), DOME = C.sphere(0.046, 14, 8);
  var CATH = C.box(0.052, 0.064, 0.005), ANODE = C.cylinder(0.006, 0.006, 0.06, 8, true), WIRE = C.cylinder(0.002, 0.002, 0.045, 5, true);
  var POST_A = C.cylinder(0.008, 0.008, 0.02, 8, true), POST_K = C.cylinder(0.008, 0.008, 0.02, 8, true), BAND = C.box(0.12, 0.014, 0.004);
  M.add('phototube', '光电管', '光电管：抽成真空的玻璃泡内装阴极和阳极，阴极材料可选锌、铜、钠等（逸出功 W 不同）。光照射阴极时打出的光电子由反向电压阻止，电流恰好为零时的电压即截止电压 Uc。', [0.16, 0.2, 0.12], function (d) {
    d = d || {}; var out = [], m = d.metal || 'zn', mc = m === 'cu' ? [200, 122, 74] : (m === 'na' ? [222, 212, 160] : [188, 194, 198]);
    out.push(it(BASE, [0, 0.022, 0], [52, 58, 64], { spec: 0.4 }));
    out.push(it(BAND, [0, 0.022, 0.046], mc, {}));
    out.push(it(STEM, [0, 0.052, 0], [168, 196, 204], { alpha: 0.45, double: true }));
    out.push(it(BULB, [0, 0.11, 0], [190, 222, 232], { alpha: 0.26, double: true, spec: 0.85 }));
    out.push(it(DOME, [0, 0.167, 0], [198, 228, 236], { alpha: 0.3, double: true }));
    out.push(it(CATH, [-0.016, 0.108, 0], mc, { emitter: 1, spec: 0.7 }));
    out.push(it(ANODE, [0.022, 0.11, 0], [178, 184, 188], { spec: 0.75 }));
    out.push(it(WIRE, [-0.016, 0.07, 0], [190, 196, 200], {}));
    out.push(it(WIRE, [0.022, 0.07, 0], [190, 196, 200], {}));
    out.push(it(POST_K, [-0.045, 0.048, 0.02], [196, 62, 52], {}));
    out.push(it(POST_A, [0.045, 0.048, 0.02], [36, 40, 44], {}));
    if (d.lit) out.push(it(C.sphere(0.05, 10, 5), [-0.016, 0.108, 0], d.litColor || [120, 190, 255], { soft: true, alpha: 0.42 }));
    return out;
  }, [0, 0.21, 0]);
})();
