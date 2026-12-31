
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BODY = C.cylinder(0.026, 0.026, 0.062, 14, true), LIQ = C.cylinder(0.021, 0.021, 0.048, 12, true);
  var COLLAR = C.cylinder(0.017, 0.017, 0.018, 12, true), BULB = C.sphere(0.016, 10, 6), TIP = C.cylinder(0.005, 0.004, 0.03, 8, true);
  var LABEL = C.box(0.034, 0.024, 0.002);
  M.add('dropperBottle', '滴瓶', '胶头滴管滴瓶：滴管不能伸入容器内、不能平放或倒置，避免污染试剂。把滴瓶拖到载玻片或水浴锅上即可滴加。', [0.08, 0.14, 0.08], function (d) {
    d = d || {}; var c = Array.isArray(d.color) ? d.color : [214, 232, 236], out = [];
    out.push(it(BODY, [0, 0.034, 0], [190, 220, 230], { alpha: 0.34, double: true, spec: 0.8 }));
    out.push(it(LIQ, [0, 0.028, 0], c, { alpha: 0.84 }));
    out.push(it(COLLAR, [0, 0.07, 0], [214, 222, 226], { alpha: 0.55, double: true }));
    out.push(it(TIP, [0, 0.076, 0], [210, 232, 238], { alpha: 0.45, double: true }));
    out.push(it(BULB, [0, 0.108, 0], [194, 66, 54], { spec: 0.35 }));
    out.push(it(LABEL, [0, 0.042, 0.027], [238, 234, 216], {}));
    return out;
  }, [0, 0.15, 0]);
})();
