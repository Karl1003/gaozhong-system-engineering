
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.34, 0.085, 0.23), DECK = C.box(0.34, 0.014, 0.23), TANK = C.box(0.25, 0.004, 0.125);
  var TUBE = C.cylinder(0.016, 0.016, 0.13, 12, false), RIM = C.cylinder(0.018, 0.018, 0.006, 12, false);
  var PANEL = C.box(0.105, 0.052, 0.004), GLOW = C.box(0.08, 0.028, 0.002), KNOB = C.cylinder(0.018, 0.021, 0.016, 12, true);
  var LED = C.sphere(0.0065, 8, 5), CURTAIN = C.box(0.255, 0.006, 0.13), BAR = C.box(0.006, 0.016, 0.0025);
  M.add('waterBath', '恒温水浴锅', '电热恒温水浴锅：先加水到刻度，再设定温度通电。试管中的反应液要浸在水面以下，受热均匀、温度稳定。', [0.37, 0.23, 0.27], function (d, t) {
    d = d || {}; var out = [], tm = M.sec(t), tc = M.fade(d, t, 'tubeColor', [214, 232, 236], 2.0);
    var temp = d.temp == null ? 37 : Number(d.temp);
    out.push(it(BASE, [0, 0.047, 0], [228, 230, 226], { spec: 0.3 }));
    out.push(it(DECK, [0, 0.094, 0], [190, 198, 202], { spec: 0.75 }));
    out.push(it(TANK, [-0.025, 0.1015, -0.025], temp <= 8 ? [104, 168, 206] : [78, 148, 194], { alpha: 0.9, spec: 0.5 }));
    var nt = d.noTubes ? 0 : Math.max(0, Math.min(2, d.tubeCount == null ? 2 : d.tubeCount));
    var tp = d.turbid ? M.ease(M.prog(d, t, 'turbid', 1.8)) : 0;
    for (var i = 0; i < nt; i++) {
      var tx = -0.075 + i * 0.1, tz = -0.025;
      out.push(it(TUBE, [tx, 0.163, tz], [196, 228, 238], { alpha: 0.34, double: true, spec: 0.8 }));
      var shown = tp > 0 ? M.mix(tc, Array.isArray(d.turbidColor) ? d.turbidColor : [242, 232, 176], tp * 0.85) : tc;
      out.push(it(C.cylinder(0.013, 0.013, 0.075, 10, true), [tx, 0.137, tz], shown, { alpha: 0.85 }));
      out.push(it(RIM, [tx, 0.231, tz], [220, 238, 242], { alpha: 0.55, double: true }));
      out.push(it(C.cylinder(0.017, 0.017, 0.002, 10, true), [tx, 0.175, tz], [Math.min(255, shown[0] + 20), Math.min(255, shown[1] + 20), Math.min(255, shown[2] + 20)], { alpha: 0.55, double: true }));
    }
    out.push(it(CURTAIN, [-0.025, 0.106, -0.025], [126, 190, 226], { alpha: 0.28, double: true }));
    out.push(it(PANEL, [0.115, 0.052, 0.114], [18, 28, 34], {}));
    var hot = temp >= 90, warm = temp >= 55, cold = temp <= 8;
    var gc = !d.running ? [28, 56, 58] : (hot ? [232, 92, 48] : (warm ? [236, 176, 46] : (cold ? [86, 160, 214] : [46, 188, 122])));
    out.push(it(GLOW, [0.115, 0.054, 0.117], gc, { emissive: d.running ? 1.2 : 0.5 }));
    for (var b = 0; b < 5; b++) {
      var on = d.running && b < Math.max(1, Math.min(5, Math.round((temp - 10) / 18)));
      out.push(it(BAR, [0.086 + b * 0.0145, 0.054, 0.1195], on ? [236, 248, 250] : [34, 52, 58], { alpha: on ? 0.95 : 0.6, emissive: on ? 1.15 : undefined }));
    }
    out.push(it(KNOB, [0.115, 0.042, 0.125], [44, 50, 56], { rot: [90, 0, 0], spec: 0.4 }));
    out.push(it(LED, [0.165, 0.098, 0.08], d.running ? [255, 112, 58] : [90, 48, 40], { emissive: d.running ? 1.5 : 0.4 }));
    if (d.running) {
      var th = temp >= 95 ? 1.25 : (temp >= 80 ? 1.0 : (temp >= 55 ? 0.62 : (temp >= 30 ? 0.3 : 0.06)));
      var sn = Math.max(1, Math.round(2 + th * 5));
      for (var s = 0; s < sn; s++) {
        var fr = ((tm * (0.18 + 0.12 * th)) + s * 0.19) % 1;
        out.push(it(C.sphere(0.015 + fr * 0.017, 8, 4), [-0.12 + (s % 5) * 0.052, 0.2 + fr * (0.07 + 0.1 * th), -0.02 + (s % 2) * 0.04], temp <= 8 ? [206, 228, 242] : [242, 248, 250], { soft: true, alpha: (0.05 + 0.2 * th) * (1 - fr) }));
      }
      var bub = d.bubbles || temp >= 88;
      if (bub) {
        var bp = 0.45 + 0.45 * th;
        for (var bi = 0; bi < 2; bi++) for (var bj = 0; bj < 5; bj++) {
          var fb = ((tm * bp) + bj * 0.22 + bi * 0.17) % 1;
          out.push(it(C.sphere(0.003 + (bj % 2) * 0.0012, 6, 4), [-0.075 + bi * 0.1 + (bj - 2) * 0.004, 0.108 + fb * 0.07, -0.025], [242, 250, 252], { alpha: 0.78 - fb * 0.18, emissive: 1.05 }));
        }
      }
      if (temp >= 80 && nt > 0) {
        for (var q = 0; q < nt; q++) {
          var qx = -0.075 + q * 0.1;
          for (var k = 0; k < 4; k++) {
            var kf = ((tm * (0.42 + 0.1 * q) + k * 0.26) % 1);
            out.push(it(C.sphere(0.0028 + (k % 2) * 0.001, 5, 3), [qx + Math.cos(k * 1.9) * 0.006, 0.108 + kf * 0.067, -0.025 + Math.sin(k * 1.9) * 0.006], tp > 0 ? [246, 232, 140] : [244, 250, 252], { alpha: (0.72 - kf * 0.2) * (tp > 0 ? 0.85 : 0.5), emissive: 1.02 }));
          }
        }
      }
    }
    return out;
  }, [0, 0.25, 0.02]);
})();
