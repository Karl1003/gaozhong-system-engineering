
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.34, 0.085, 0.23), DECK = C.box(0.34, 0.014, 0.23), TANK = C.box(0.25, 0.004, 0.125);
  var TUBE = C.cylinder(0.016, 0.016, 0.13, 12, false), RIM = C.cylinder(0.018, 0.018, 0.006, 12, false);
  var PANEL = C.box(0.11, 0.054, 0.004), SCR = C.box(0.07, 0.038, 0.002), GLOW = C.box(0.062, 0.03, 0.0015), KNOB = C.cylinder(0.014, 0.016, 0.014, 12, true), BTN = C.box(0.012, 0.007, 0.004);
  var LED = C.sphere(0.0065, 8, 5), CURTAIN = C.box(0.255, 0.006, 0.13);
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
      if (d.oil) {
        var oop = M.ease(M.prog(d, t, 'oil', 1.5));
        if (d.oilFadeAt != null) oop *= 1 - M.ease(M.prog(d, t, 'oilFade', 2.2));
        if (oop > 0.02) {
          out.push(it(C.cylinder(0.0125, 0.0125, 0.0024, 10, true), [tx, 0.1765, tz], [236, 200, 108], { alpha: 0.62 * oop, spec: 0.6, double: true }));
          for (var oi = 0; oi < 4; oi++) {
            out.push(it(C.sphere(0.0022, 5, 3), [tx + Math.cos(oi * 1.9) * 0.0055, 0.178, tz + Math.sin(oi * 1.9) * 0.0055], [244, 214, 128], { alpha: 0.8 * oop }));
          }
        }
      }
    }
    out.push(it(CURTAIN, [-0.025, 0.106, -0.025], [126, 190, 226], { alpha: 0.28, double: true }));
    out.push(it(PANEL, [0.114, 0.052, 0.114], [20, 28, 33], { spec: 0.35 }));
    var hot = temp >= 90, warm = temp >= 55, cold = temp <= 8;
    var gc = !d.running ? [24, 48, 42] : (hot ? [78, 44, 28] : (warm ? [64, 46, 30] : (cold ? [28, 52, 70] : [28, 62, 50])));
    out.push(it(SCR, [0.129, 0.055, 0.1165], [10, 16, 20], { spec: 0.55 }));
    out.push(it(GLOW, [0.129, 0.055, 0.118], gc, { alpha: 0.92, emissive: d.running ? 1.05 : 0.35 }));
    out.push(it(BTN, [0.102, 0.031, 0.1168], [86, 94, 100], { spec: 0.4 }));
    out.push(it(BTN, [0.146, 0.031, 0.1168], d.running ? [58, 146, 108] : [98, 86, 78], { spec: 0.4 }));
    out.push(it(KNOB, [0.0775, 0.049, 0.121], [44, 50, 56], { rot: [90, 0, 0], spec: 0.45 }));
    out.push(it(C.box(0.0035, 0.014, 0.002), [0.0775, 0.061, 0.129], [226, 232, 234], { alpha: 0.85 }));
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
  M.screen('waterBath', function (d, t) {
    d = d || {};
    var run = !!d.running, temp = d.temp == null ? 37 : Number(d.temp);
    var actual = d.actualTemp != null ? Number(d.actualTemp) : (run ? temp : 25);
    var heat = run ? (actual < temp - 0.2 ? '加热中' : '恒温') : '待机';
    var hi = run ? (temp >= 80 ? [255, 204, 108] : [132, 255, 190]) : [98, 134, 120];
    var dim = run ? [136, 198, 170] : [86, 110, 100];
    return [
      { pos: [0.129, 0.0605, 0.1189], size: 0.0155, maxW: 0.058, text: actual.toFixed(1) + '℃', color: hi, align: 'center', glow: run },
      { pos: [0.129, 0.0448, 0.1189], size: 0.007, maxW: 0.058, text: '设定 ' + temp + '℃ ' + heat, color: dim, align: 'center', glow: run }
    ];
  });
})();
