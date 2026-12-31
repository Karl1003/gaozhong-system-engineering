
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BODY = C.cylinder(0.052, 0.04, 0.06, 16, true), SHOULDER = C.cylinder(0.04, 0.026, 0.018, 16, true);
  var LIQ = C.cylinder(0.041, 0.036, 0.034, 14, true), COLLAR = C.cylinder(0.028, 0.03, 0.018, 12, true);
  var WICK = C.cylinder(0.006, 0.0045, 0.028, 8, true), CAP = C.cylinder(0.043, 0.036, 0.036, 14, true);
  var FLAME_OUT = C.cylinder(0.02, 0, 0.085, 12, true), FLAME_IN = C.cylinder(0.01, 0, 0.046, 10, true);
  var GLOW = C.sphere(0.06, 10, 6);
  M.add('alcoholLamp', '酒精灯', '酒精灯：用火柴点燃，用灯帽盖灭，绝对不能用嘴吹。火焰分外焰、内焰、焰心，外焰温度最高；灯内酒精不超过容积的 2/3。', [0.18, 0.17, 0.16], function (d, t) {
    d = d || {}; var out = [], tt = M.sec(t);
    out.push(it(BODY, [0, 0.034, 0], [176, 214, 226], { alpha: 0.5, double: true, spec: 0.75 }));
    out.push(it(LIQ, [0, 0.024, 0], [196, 226, 232], { alpha: 0.6, double: true }));
    out.push(it(SHOULDER, [0, 0.073, 0], [190, 222, 234], { alpha: 0.62, double: true }));
    out.push(it(COLLAR, [0, 0.09, 0], [146, 158, 164], { spec: 0.7 }));
    out.push(it(WICK, [0, 0.106, 0], [226, 218, 198], {}));
    out.push(it(CAP, [0.092, 0.02, 0.035], [52, 96, 160], { rot: [0, 0, 84], spec: 0.4 }));
    if (d.lit) {
      var wig = Math.sin(tt * 10.5) * 0.004 + Math.sin(tt * 23) * 0.002;
      out.push(it(FLAME_OUT, [wig * 0.5, 0.16 + wig, 0], [255, 184, 64], { emissive: 1.35, alpha: 0.9, double: true }));
      out.push(it(FLAME_IN, [0, 0.137 + wig, 0], [128, 186, 255], { emissive: 1.8, alpha: 0.92, double: true }));
      out.push(it(GLOW, [0, 0.16, 0], [255, 190, 92], { soft: true, alpha: 0.3 + 0.055 * Math.sin(tt * 11), decal: 3 }));
      out.push(it(C.sphere(0.014, 7, 4), [wig * 0.4, 0.129 + wig * 0.5, 0], [255, 232, 168], { soft: true, alpha: 0.4, emissive: 0.4, decal: 3 }));
    }
    return out;
  }, [0, 0.2, 0]);
})();
