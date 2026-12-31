
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var TUBE = C.cylinder(0.0115, 0.0115, 0.36, 14, true), FLARE = C.cylinder(0.014, 0.017, 0.016, 14, true);
  var RUBBER = C.cylinder(0.0095, 0.0085, 0.06, 10, true), BEAD = C.sphere(0.007, 8, 5);
  var TIP = C.cylinder(0.0035, 0.007, 0.06, 10, true), TAG = C.box(0.018, 0.03, 0.002);
  var TICK = C.box(0.007, 0.0014, 0.003), TICKL = C.box(0.012, 0.0018, 0.003);
  var DROP = C.sphere(0.0045, 8, 5);
  M.add('burette', '碱式滴定管', '50 mL 碱式滴定管：下端用橡胶管和玻璃珠控制流速，专门盛放碱性溶液（NaOH 会腐蚀酸式滴定管的玻璃活塞）。使用前要检查漏液、润洗、排气泡并调零；读数读到 0.01 mL。', [0.055, 0.64, 0.055], function (d, t) {
    d = d || {}; var out = [], glass = [192, 224, 236], tt = t || 0;
    var rd = Math.max(0, Math.min(50, Number(d.reading) || 0));
    var menY = 0.60 - rd / 50 * 0.30, liqH = Math.max(0.012, menY - 0.27);
    out.push(it(TUBE, [0, 0.44, 0], glass, { alpha: 0.38, double: true, spec: 0.85 }));
    out.push(it(FLARE, [0, 0.628, 0], glass, { alpha: 0.5, double: true, spec: 0.85 }));
    out.push(it(C.cylinder(0.0085, 0.0085, liqH, 12, true), [0, 0.27 + liqH / 2, 0], Array.isArray(d.liquidColor) ? d.liquidColor : [172, 210, 216], { alpha: 0.62, double: true }));
    out.push(it(C.cylinder(0.0085, 0.0085, 0.002, 12, true), [0, menY, 0], [212, 236, 240], { alpha: 0.72 }));
    for (var i = 0; i <= 10; i++) {
      var y = 0.30 + i * 0.03;
      out.push(it(i % 5 === 0 ? TICKL : TICK, [0.012, y, 0.007], [238, 246, 248], { alpha: 0.86 }));
    }
    out.push(it(TAG, [0.004, 0.535, 0.0105], [240, 238, 224], { alpha: 0.92 }));
    out.push(it(RUBBER, [0, 0.235, 0], [52, 56, 60], { spec: 0.25 }));
    out.push(it(BEAD, [0.008, 0.235, 0.009], [224, 236, 240], { alpha: 0.82, double: true, spec: 0.8 }));
    out.push(it(TIP, [0, 0.175, 0], glass, { alpha: 0.5, double: true, spec: 0.85 }));
    if (d.bubble) out.push(it(C.sphere(0.006, 8, 5), [0.003, 0.198, 0.003], [244, 250, 252], { alpha: 0.85 }));
    if (d.dripAt != null) {
      var dt = tt - d.dripAt;
      if (dt >= 0 && dt < 0.55) {
        var fr = dt / 0.55;
        out.push(it(DROP, [0, 0.142 - fr * 0.09, 0], [198, 228, 236], { alpha: 0.88 * (1 - fr * 0.35), spec: 0.9 }));
      }
    }
    return out;
  }, [0, 0.66, 0]);
})();
