
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.26, 0.014, 0.20), TILE = C.box(0.235, 0.004, 0.175), ROD = C.cylinder(0.008, 0.008, 0.66, 12, true);
  var ARM = C.box(0.13, 0.012, 0.016), ARM2 = C.box(0.012, 0.012, 0.085), JAW = C.box(0.048, 0.03, 0.034), BOSS = C.box(0.032, 0.038, 0.038);
  var FOOT = C.cylinder(0.02, 0.02, 0.012, 12, true), BOLT = C.cylinder(0.011, 0.011, 0.02, 10, true);
  M.add('titrationStand', '滴定台', '滴定台：铁质底座上铺白瓷板，便于观察锥形瓶里溶液颜色的细微变化；铁杆上的滴定夹把滴定管垂直固定。把锥形瓶拖到底座中央、滴定管尖嘴下方。', [0.27, 0.7, 0.21], function () {
    var out = [];
    out.push(it(BASE, [0, 0.007, 0], [62, 70, 78], { spec: 0.35 }));
    out.push(it(TILE, [0.015, 0.0165, 0.01], [238, 240, 236], { spec: 0.6 }));
    out.push(it(FOOT, [-0.105, 0.018, -0.06], [74, 82, 90], { spec: 0.3 }));
    out.push(it(ROD, [-0.105, 0.35, -0.06], [148, 158, 166], { spec: 0.55 }));
    out.push(it(BOSS, [-0.105, 0.505, -0.06], [54, 62, 70], { spec: 0.3 }));
    out.push(it(ARM, [-0.052, 0.505, -0.06], [64, 72, 80], { spec: 0.35 }));
    out.push(it(ARM2, [0.002, 0.505, -0.032], [64, 72, 80], { spec: 0.35 }));
    out.push(it(JAW, [0, 0.505, -0.004], [44, 50, 58], { spec: 0.35 }));
    out.push(it(BOLT, [-0.105, 0.538, -0.06], [176, 150, 92], { spec: 0.6 }));
    return out;
  }, [0, 0.7, -0.02]);
})();
