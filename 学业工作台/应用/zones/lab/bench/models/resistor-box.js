
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.125, 0.04, 0.085), BODY = C.cylinder(0.013, 0.013, 0.008, 12, true), RES = C.cylinder(0.017, 0.017, 0.07, 12, true);
  var BAND1 = C.cylinder(0.018, 0.018, 0.009, 12, true), BAND2 = C.cylinder(0.018, 0.018, 0.008, 12, true);
  var POST = C.cylinder(0.009, 0.009, 0.018, 8, true), TAG = C.box(0.035, 0.018, 0.002);
  M.add('resistorBox', '定值电阻', '定值电阻（5 / 10 / 15 / 20 Ω）：电流表串联、电压表并联在它两端。把电阻接入电路后闭合开关，读出 U 与 I，用 R=U/I 计算。', [0.16, 0.1, 0.11], function (d) {
    d = d || {}; var out = [];
    out.push(it(BASE, [0, 0.022, 0], [66, 76, 84], { spec: 0.35 }));
    out.push(it(BODY, [-0.045, 0.046, 0], [48, 54, 60], {}));
    out.push(it(BODY, [0.045, 0.046, 0], [48, 54, 60], {}));
    out.push(it(RES, [0, 0.064, 0], [212, 190, 144], { rot: [0, 0, 90], spec: 0.3 }));
    out.push(it(BAND1, [-0.022, 0.064, 0], [96, 62, 38], { rot: [0, 0, 90] }));
    out.push(it(BAND2, [0.016, 0.064, 0], [194, 52, 42], { rot: [0, 0, 90] }));
    out.push(it(POST, [-0.048, 0.06, 0], [196, 62, 52], {}));
    out.push(it(POST, [0.048, 0.06, 0], [34, 38, 42], {}));
    out.push(it(TAG, [0, 0.03, 0.044], [234, 232, 220], {}));
    return out;
  }, [0, 0.11, 0]);
})();
