
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var LEG = C.cylinder(0.0065, 0.0065, 0.168, 8, true), FOOT = C.cylinder(0.014, 0.014, 0.008, 10, true);
  var RINGSEG = C.box(0.044, 0.009, 0.007), GAUZE = C.box(0.155, 0.004, 0.155), WIRE = C.box(0.158, 0.0015, 0.004);
  var CERAMIC = C.cylinder(0.033, 0.033, 0.006, 16, true);
  function deg(a) { return a * 180 / Math.PI; }
  M.add('tripod', '三脚架与石棉网', '铁制三脚架上面铺石棉网，使容器受热均匀。加热时三脚架要放平稳，酒精灯放在正下方。', [0.2, 0.2, 0.19], function (d) {
    var out = [], i, a;
    for (i = 0; i < 3; i++) {
      a = Math.PI / 2 + i * Math.PI * 2 / 3;
      out.push(it(LEG, [Math.cos(a) * 0.072, 0.084, Math.sin(a) * 0.072], [78, 86, 92], { spec: 0.55 }));
      out.push(it(FOOT, [Math.cos(a) * 0.072, 0.004, Math.sin(a) * 0.072], [58, 64, 70], {}));
    }
    for (i = 0; i < 12; i++) {
      a = i * Math.PI / 6;
      out.push(it(RINGSEG, [Math.cos(a) * 0.072, 0.168, Math.sin(a) * 0.072], [96, 104, 110], { rot: [0, -(deg(a) + 90), 0], spec: 0.5 }));
    }
    out.push(it(GAUZE, [0, 0.173, 0], d && d.noGauze ? [120, 128, 132] : [152, 142, 124], { alpha: 0.95 }));
    for (i = -2; i <= 2; i++) out.push(it(WIRE, [0, 0.176, i * 0.027], [118, 108, 92], { alpha: 0.8 }));
    out.push(it(CERAMIC, [0, 0.178, 0], [226, 222, 212], {}));
    return out;
  }, [0, 0.22, 0]);
})();
