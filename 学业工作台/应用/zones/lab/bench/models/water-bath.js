
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.34, 0.085, 0.23), DECK = C.box(0.34, 0.014, 0.23), TANK = C.box(0.25, 0.004, 0.125);
  var TUBE = C.cylinder(0.016, 0.016, 0.13, 12, false), RIM = C.cylinder(0.018, 0.018, 0.006, 12, false);
  var PANEL = C.box(0.105, 0.052, 0.004), GLOW = C.box(0.08, 0.028, 0.002), KNOB = C.cylinder(0.018, 0.021, 0.016, 12, true);
  var LED = C.sphere(0.0065, 8, 5), CURTAIN = C.box(0.255, 0.006, 0.13);
  M.add('waterBath', '恒温水浴锅', '电热恒温水浴锅：先加水到刻度，再设定温度通电。试管中的反应液要浸在水面以下，受热均匀、温度稳定。', [0.37, 0.23, 0.27], function (d, t) {
    d = d || {}; var out = [], tt = t || 0, tc = Array.isArray(d.tubeColor) ? d.tubeColor : [214, 232, 236];
    out.push(it(BASE, [0, 0.047, 0], [228, 230, 226], { spec: 0.3 }));
    out.push(it(DECK, [0, 0.094, 0], [190, 198, 202], { spec: 0.75 }));
    out.push(it(TANK, [-0.025, 0.1015, -0.025], [78, 148, 194], { alpha: 0.9, spec: 0.5 }));
    var nt = d.noTubes ? 0 : Math.max(0, Math.min(2, d.tubeCount == null ? 2 : d.tubeCount));
    for (var i = 0; i < nt; i++) {
      var tx = -0.075 + i * 0.1, tz = -0.025;
      out.push(it(TUBE, [tx, 0.163, tz], [196, 228, 238], { alpha: 0.34, double: true, spec: 0.8 }));
      out.push(it(C.cylinder(0.013, 0.013, 0.075, 10, true), [tx, 0.137, tz], tc, { alpha: 0.85 }));
      out.push(it(RIM, [tx, 0.231, tz], [220, 238, 242], { alpha: 0.55, double: true }));
      out.push(it(C.cylinder(0.017, 0.017, 0.002, 10, true), [tx, 0.175, tz], [Math.min(255, tc[0] + 20), Math.min(255, tc[1] + 20), Math.min(255, tc[2] + 20)], { alpha: 0.55, double: true }));
    }
    out.push(it(CURTAIN, [-0.025, 0.106, -0.025], [126, 190, 226], { alpha: 0.28, double: true }));
    out.push(it(PANEL, [0.115, 0.052, 0.114], [18, 28, 34], {}));
    out.push(it(GLOW, [0.115, 0.054, 0.117], d.running ? [46, 188, 122] : [28, 56, 58], { emissive: d.running ? 1.2 : 0.5 }));
    out.push(it(KNOB, [0.115, 0.042, 0.125], [44, 50, 56], { rot: [90, 0, 0], spec: 0.4 }));
    out.push(it(LED, [0.165, 0.098, 0.08], d.running ? [255, 112, 58] : [90, 48, 40], { emissive: d.running ? 1.5 : 0.4 }));
    if (d.running) {
      for (var s = 0; s < 5; s++) { var fr = ((tt * 0.24) + s * 0.21) % 1; out.push(it(C.sphere(0.018 + fr * 0.016, 8, 4), [-0.1 + s * 0.05, 0.2 + fr * 0.12, -0.02 + (s % 2) * 0.04], [242, 248, 250], { soft: true, alpha: (0.24 * (1 - fr)) })); }
      if (d.bubbles) {
        for (var bi = 0; bi < 2; bi++) for (var bj = 0; bj < 4; bj++) {
          var fb = ((tt * 0.62) + bj * 0.26 + bi * 0.17) % 1;
          out.push(it(C.sphere(0.0034 + (bj % 2) * 0.001, 6, 4), [-0.075 + bi * 0.1 + (bj - 1.5) * 0.004, 0.108 + fb * 0.07, -0.025], [242, 250, 252], { alpha: 0.78 - fb * 0.18, emissive: 1.05 }));
        }
      }
    }
    return out;
  }, [0, 0.25, 0.02]);
})();
