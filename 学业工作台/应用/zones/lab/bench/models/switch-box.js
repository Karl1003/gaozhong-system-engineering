
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.115, 0.036, 0.075), POST = C.cylinder(0.008, 0.008, 0.02, 8, true), HINGE = C.box(0.018, 0.022, 0.022);
  var BLADE = C.box(0.062, 0.012, 0.012), GRIP = C.cylinder(0.009, 0.009, 0.034, 8, true), CONTACT = C.box(0.012, 0.014, 0.02);
  M.add('switchBox', '开关', '单刀单掷开关：串联在电路中控制通断。连接电路时开关必须断开，检查无误后再闭合。', [0.15, 0.1, 0.1], function (d) {
    d = d || {}; var out = [], closed = !!d.closed;
    out.push(it(BASE, [0, 0.02, 0], [62, 72, 80], { spec: 0.35 }));
    out.push(it(POST, [-0.042, 0.048, 0], [196, 62, 52], {}));
    out.push(it(POST, [0.042, 0.048, 0], [34, 38, 42], {}));
    out.push(it(CONTACT, [0.042, 0.046, 0], [208, 170, 76], {}));
    out.push(it(HINGE, [-0.036, 0.046, 0], [52, 58, 64], {}));
    out.push(it(BLADE, [-0.006, closed ? 0.052 : 0.076, 0], [218, 176, 82], { rot: [0, 0, closed ? 0 : -24], spec: 0.65 }));
    out.push(it(GRIP, [0.02, closed ? 0.05 : 0.085, 0], [188, 54, 44], { rot: [0, 0, 90] }));
    return out;
  }, [0, 0.11, 0]);
})();
