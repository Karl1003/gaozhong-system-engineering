
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var RAIL = C.box(1.04, 0.045, 0.15), TOP = C.box(1.04, 0.012, 0.075), FOOT = C.box(0.08, 0.03, 0.17);
  var GLIDER = C.box(0.115, 0.036, 0.08), GLIDTOP = C.box(0.07, 0.012, 0.06), FLAG = C.box(0.004, 0.042, 0.024), RIDER = C.box(0.012, 0.03, 0.03);
  var GATEPOST = C.box(0.018, 0.125, 0.018), GATETOP = C.box(0.018, 0.018, 0.17), GATELED = C.sphere(0.008, 8, 5);
  var TIMER = C.box(0.12, 0.06, 0.03), SCR = C.box(0.09, 0.034, 0.003), GLO = C.box(0.078, 0.024, 0.002), STAND = C.box(0.03, 0.11, 0.03);
  var WEDGE = C.box(0.12, 0.022, 0.13), BUBBLE = C.cylinder(0.028, 0.028, 0.006, 14, true), BUB = C.sphere(0.009, 8, 4);
  M.add('airTrack', '气垫导轨', '气垫导轨：导轨表面气孔喷气使滑块悬浮，摩擦可忽略。先调平（水平泡居中），再垫高支脚设定倾角，滑块从静止释放，挡光条经过光电门时计时。', [1.1, 0.22, 0.3], function (d) {
    d = d || {}; var out = [], dist = d.dist == null ? 0.5 : d.dist, tilt = d.tilt == null ? 3 : d.tilt;
    var startX = -0.48, gateX = Math.max(-0.42, Math.min(0.46, startX + dist * 1.12));
    var gp = Math.max(0, Math.min(1, d.gliderPos || 0)), gx = startX + (gateX - startX) * gp;
    out.push(it(RAIL, [0, 0.036, 0], [176, 186, 192], { spec: 0.65 }));
    out.push(it(TOP, [0, 0.064, 0], [206, 214, 218], { spec: 0.85 }));
    out.push(it(FOOT, [-0.47, 0.008, 0], [58, 64, 70], {}));
    out.push(it(FOOT, [0.47, 0.008, 0], [58, 64, 70], {}));
    out.push(it(WEDGE, [0.3, 0.012, 0], [218, 186, 72], {}));
    out.push(it(GLIDER, [gx, 0.089, 0], [54, 94, 152], { spec: 0.55 }));
    out.push(it(GLIDTOP, [gx, 0.112, 0], [72, 118, 182], { spec: 0.5 }));
    out.push(it(FLAG, [gx, 0.128, 0], [232, 236, 238], {}));
    out.push(it(RIDER, [gx + 0.04, 0.102, 0.025], [206, 160, 60], {}));
    for (var i = 0; i < 2; i++) {
      var px = gateX + (i ? 0.035 : -0.035);
      out.push(it(GATEPOST, [px, 0.07, 0.09], [50, 56, 62], {}));
      out.push(it(GATEPOST, [px, 0.07, -0.09], [50, 56, 62], {}));
      out.push(it(GATETOP, [px, 0.135, 0], [70, 78, 86], {}));
    }
    out.push(it(GATELED, [gateX, 0.142, 0.09], d.running ? [255, 72, 52] : [76, 46, 42], { emissive: d.running ? 1.7 : 0.4 }));
    out.push(it(STAND, [0.42, 0.05, -0.17], [58, 64, 70], {}));
    out.push(it(TIMER, [0.42, 0.13, -0.17], [216, 220, 220], { spec: 0.35 }));
    out.push(it(SCR, [0.42, 0.136, -0.153], [16, 28, 32], {}));
    out.push(it(GLO, [0.42, 0.136, -0.15], d.running ? [224, 152, 48] : (d.dt ? [52, 160, 118] : [30, 52, 56]), { emissive: 1.1 }));
    out.push(it(BUBBLE, [-0.36, 0.08, 0.03], [192, 216, 208], { alpha: 0.7 }));
    out.push(it(BUB, [-0.36 + (d.leveled ? 0 : 0.012), 0.086, 0.03 + (d.leveled ? 0 : 0.006)], d.leveled ? [86, 196, 132] : [246, 240, 212], { emissive: 1.05 }));
    return out;
  }, [0, 0.24, 0]);
})();
