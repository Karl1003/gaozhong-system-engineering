
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BOARD = C.box(0.18, 0.24, 0.012), FRONT = C.box(0.165, 0.225, 0.002), FRAME = C.box(0.19, 0.25, 0.008);
  var POST = C.box(0.024, 0.05, 0.018), BASE = C.box(0.11, 0.014, 0.1), STRIPE = C.box(0.006, 0.13, 0.001), SPOT = C.sphere(0.026, 12, 6);
  M.add('screen', '光屏', '光屏：接收双缝干涉、单缝衍射或迈克尔逊等倾干涉条纹；偏振实验中用于观察透过检偏器后的光斑亮度。', [0.22, 0.29, 0.12], function (d) {
    d = d || {}; var out = [], col = Array.isArray(d.color) ? d.color : [255, 70, 56], I = d.intensity == null ? 1 : d.intensity;
    out.push(it(BASE, [0, 0.007, 0], [48, 54, 60], { spec: 0.4 }));
    out.push(it(POST, [0, 0.035, 0], [72, 80, 86], {}));
    out.push(it(FRAME, [0, 0.14, -0.006], [48, 54, 60], { spec: 0.35 }));
    out.push(it(BOARD, [0, 0.14, 0], [238, 238, 232], { spec: 0.25 }));
    out.push(it(FRONT, [0, 0.14, 0.0065], [246, 246, 240], {}));
    if (d.fringes > 0) {
      var n = Math.min(11, d.fringes | 0), step = d.spacing || 0.016, a = Math.max(0.08, Math.min(0.95, 0.2 + I * 0.75));
      for (var i = 0; i < n; i++) {
        var x = (i - (n - 1) / 2) * step;
        if (Math.abs(x) > 0.07) continue;
        out.push(it(STRIPE, [x, 0.14, 0.009], col, { alpha: x === 0 || n % 2 === 1 && Math.abs(x) < 0.001 ? a : a * 0.72, emissive: 1.3, double: true }));
      }
    }
    if (d.spot) {
      var sa = Math.max(0, Math.min(0.95, d.spot * I));
      out.push(it(SPOT, [0, 0.14, 0.012], col, { alpha: sa, emissive: 1.5, soft: false }));
      out.push(it(C.sphere(0.045, 10, 5), [0, 0.14, 0.011], col, { soft: true, alpha: sa * 0.6, decal: 2 }));
    }
    return out;
  }, [0, 0.29, 0]);
})();
