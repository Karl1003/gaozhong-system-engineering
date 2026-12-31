
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var R = 0.044, HB = 0.106, N = 14;
  var BODY = C.cylinder(R, R, HB, N, true), SH = C.cylinder(R, 0.024, 0.026, N, true), NECK = C.cylinder(0.024, 0.024, 0.018, 12, true);
  var CAP = C.cylinder(0.027, 0.027, 0.024, 12, true), CAPTOP = C.cylinder(0.021, 0.021, 0.004, 12, true);
  var LIQ = C.cylinder(0.036, 0.036, 0.078, 12, true);
  var LABEL = C.box(0.056, 0.05, 0.003), BAND = C.box(0.056, 0.011, 0.0035), LINE = C.box(0.032, 0.003, 0.0038);
  M.add('reagentBottle', '试剂瓶', '细口试剂瓶：瓶身标签朝外、瓶盖随手盖回。把试剂瓶拖到烧杯上即可倾倒（模拟取少量），未用完的试剂不能倒回原瓶。', [0.12, 0.18, 0.12], function (d) {
    d = d || {};
    var out = [], glass = d.glass === 'amber' ? [146, 102, 58] : [194, 222, 230], cap = Array.isArray(d.cap) ? d.cap : [48, 86, 156];
    var liquid = Array.isArray(d.color) ? d.color : [210, 232, 238];
    out.push(it(BODY, [0, 0.008 + HB / 2, 0], glass, { alpha: d.glass === 'amber' ? 0.62 : 0.34, double: true, spec: 0.8 }));
    out.push(it(LIQ, [0, 0.012 + 0.039, 0], liquid, { alpha: 0.82 }));
    out.push(it(SH, [0, 0.008 + HB + 0.011, 0], glass, { alpha: d.glass === 'amber' ? 0.68 : 0.42, double: true, spec: 0.8 }));
    out.push(it(NECK, [0, 0.008 + HB + 0.031, 0], glass, { alpha: 0.5, double: true }));
    out.push(it(CAP, [0, 0.008 + HB + 0.05, 0], cap, { spec: 0.5 }));
    out.push(it(CAPTOP, [0, 0.008 + HB + 0.064, 0], [Math.min(255, cap[0] + 26), Math.min(255, cap[1] + 26), Math.min(255, cap[2] + 26)], {}));
    out.push(it(LABEL, [0, 0.066, R + 0.002], d.glass === 'amber' ? [236, 226, 200] : [240, 236, 220], {}));
    out.push(it(BAND, [0, 0.084, R + 0.0035], d.tagColor || [192, 70, 54], {}));
    out.push(it(LINE, [-0.004, 0.062, R + 0.004], [80, 88, 92], {}));
    out.push(it(LINE, [-0.004, 0.052, R + 0.004], [110, 116, 120], {}));
    return out;
  }, [0, 0.205, 0]);
})();
