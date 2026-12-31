
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var PAPER = C.box(0.085, 0.228, 0.003), CLIP = C.box(0.1, 0.016, 0.05), JAW = C.box(0.105, 0.014, 0.012);
  var LINE = C.box(0.085, 0.0022, 0.0036), ORIGIN = C.box(0.072, 0.005, 0.0038), TIP = C.box(0.03, 0.02, 0.0032);
  var BAND_A = C.box(0.076, 0.008, 0.0038), BAND_B = C.box(0.078, 0.01, 0.0038), BAND_C = C.box(0.082, 0.02, 0.0038), BAND_D = C.box(0.081, 0.014, 0.0038);
  var SPOT = C.sphere(0.006, 6, 4);
  M.add('chromatographyStrip', '层析滤纸条', '纸层析滤纸条：下端剪去两角、距底端约 1 cm 处用铅笔画细线；用玻璃棒蘸取滤液沿细线均匀画 2–3 次。层析时滤液细线不能浸入层析液，否则色素会溶解到层析液中；色素随层析液上升的速率不同而分离。', [0.12, 0.27, 0.08], function (d) {
    d = d || {}; var out = [], paper = [244, 240, 224], glass = [210, 222, 228];
    out.push(it(CLIP, [0, 0.008, 0], [56, 62, 68], { spec: 0.35 }));
    out.push(it(JAW, [0, 0.02, 0.012], [96, 104, 110], { spec: 0.5 }));
    out.push(it(PAPER, [0, 0.128, 0], paper, { spec: 0.12 }));
    out.push(it(C.box(0.085, 0.004, 0.0034), [0, 0.015, 0], [230, 226, 210], { alpha: 0.6 }));
    out.push(it(TIP, [0, 0.028, 0], paper, { spec: 0.12 }));
    out.push(it(LINE, [0, 0.046, 0.0012], [120, 112, 98], {}));
    if (d.origin) {
      out.push(it(ORIGIN, [0, 0.047, 0.0016], [52, 104, 50], { alpha: 0.95 }));
      out.push(it(SPOT, [-0.024, 0.048, 0.002], [58, 112, 52], {}));
      out.push(it(SPOT, [0.01, 0.048, 0.002], [52, 104, 48], {}));
      out.push(it(SPOT, [0.028, 0.048, 0.002], [44, 96, 46], {}));
    }
    if (d.developed) {
      out.push(it(BAND_A, [0, 0.21, 0.0016], [238, 158, 48], { spec: 0.1 }));
      out.push(it(BAND_B, [0, 0.181, 0.0016], [244, 206, 76], { spec: 0.1 }));
      out.push(it(BAND_C, [0, 0.128, 0.0016], [38, 124, 96], { spec: 0.12 }));
      out.push(it(BAND_D, [0, 0.09, 0.0016], [118, 158, 64], { spec: 0.1 }));
      out.push(it(ORIGIN, [0, 0.047, 0.0016], [126, 150, 108], { alpha: 0.5 }));
    }
    return out;
  }, [0, 0.27, 0]);
})();
