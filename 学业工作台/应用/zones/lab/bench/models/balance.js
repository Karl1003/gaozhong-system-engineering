
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.25, 0.042, 0.22), TOPPLATE = C.box(0.235, 0.012, 0.205);
  var SCREEN = C.box(0.125, 0.036, 0.004), GLOW = C.box(0.108, 0.022, 0.002);
  var POST = C.cylinder(0.018, 0.016, 0.06, 12, true), PAN = C.cylinder(0.085, 0.088, 0.012, 20, true), RIM = C.cylinder(0.09, 0.09, 0.004, 20, false);
  var FOOT = C.cylinder(0.012, 0.012, 0.012, 10, true), BUBBLE = C.cylinder(0.012, 0.012, 0.005, 12, true), BUB = C.sphere(0.005, 8, 5);
  M.add('balance', '电子天平', '0.01 g 电子天平：称量前先调平（水平泡居中），放上称量纸后按“去皮 / 调零”，再加样品读数。药品不能直接放在托盘上。', [0.27, 0.16, 0.25], function (d) {
    d = d || {}; var out = [];
    for (var i = 0; i < 4; i++) { var fx = (i % 2 ? 1 : -1) * 0.1, fz = (i < 2 ? 1 : -1) * 0.085; out.push(it(FOOT, [fx, 0.006, fz], [48, 54, 60], {})); }
    out.push(it(BASE, [0, 0.044, 0], [218, 222, 222], { spec: 0.35 }));
    out.push(it(TOPPLATE, [0, 0.072, 0], [206, 212, 214], { spec: 0.4 }));
    out.push(it(SCREEN, [0.02, 0.052, 0.111], [18, 28, 34], {}));
    out.push(it(GLOW, [0.02, 0.052, 0.114], [34, 82, 62], { emissive: d.display ? 1.0 : 0.45 }));
    out.push(it(C.cylinder(0.014, 0.014, 0.006, 12, true), [-0.095, 0.083, 0.075], [188, 214, 204], {}));
    var off = d.leveled ? [0, 0, 0] : [0.004, 0.002, 0.002];
    out.push(it(BUB, [-0.095 + off[0], 0.088, 0.075 + off[2]], d.leveled ? [120, 214, 160] : [246, 246, 238], { emissive: 1.05 }));
    out.push(it(POST, [0, 0.104, 0], [150, 160, 168], { spec: 0.7 }));
    out.push(it(PAN, [0, 0.136, 0], [188, 198, 204], { spec: 0.95 }));
    out.push(it(RIM, [0, 0.143, 0], [212, 220, 224], { alpha: 0.65, double: true }));
    return out;
  }, [0, 0.19, 0]);
  M.screen('balance', function (d, t) {
    d = d || {};
    var raw = d.display == null || d.display === '' ? '0.00' : String(d.display);
    var num = parseFloat(raw), from = parseFloat(d.displayFrom), txt = raw;
    if (isFinite(num) && isFinite(from) && raw !== String(d.displayFrom)) {
      var p = M.ease(M.prog(d, t, 'display', 0.9));
      var v = from + (num - from) * p;
      txt = (Math.abs(num - v) < 0.005 ? num : v).toFixed(2);
    }
    return [
      { pos: [0.02, 0.0525, 0.1148], size: 0.019, maxW: 0.098, text: txt + ' g', color: [128, 255, 188], align: 'center', glow: true },
      { pos: [-0.012, 0.0525, 0.1148], size: 0.0075, maxW: 0.03, text: d.leveled ? 'OK' : '!!', color: d.leveled ? [128, 255, 188] : [255, 196, 112], align: 'right', glow: true }
    ];
  });
})();
