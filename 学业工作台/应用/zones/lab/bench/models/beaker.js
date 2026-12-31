
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var R = 0.075, H = 0.165, N = 18;
  var WALL = C.cylinder(R, R, H, N, false), BOT = C.cylinder(R, R, 0.006, N, true), RIM = C.cylinder(R, R, 0.006, N, false);
  var MARKS = C.box(0.018, 0.0022, 0.002);
  var SPOUT = C.box(0.02, 0.006, 0.016);
  var PRECIP_COL = { blue: [46, 112, 190], brown: [148, 72, 34], white: [238, 240, 238], green: [112, 156, 124], red: [176, 48, 42] };
  function col(v, fallback) { return Array.isArray(v) ? v : fallback; }
  M.add('beaker', '烧杯', '250 mL 硼硅玻璃烧杯：配制、混合、观察反应都在这里进行。可以直接拖到台面任意位置，也能接收试剂瓶倾倒、玻璃棒搅拌或电极插入。', [0.19, 0.19, 0.19], function (d, t) {
    d = d || {};
    var out = [], lv = Math.max(0, Math.min(0.85, d.level || 0)), lr = 0.066, lh = 0.128 * lv;
    out.push(it(BOT, [0, 0.003, 0], [186, 218, 228], { alpha: 0.5, double: true, spec: 0.5 }));
    out.push(it(WALL, [0, H / 2 + 0.004, 0], [188, 220, 232], { alpha: 0.22, double: true, spec: 0.8 }));
    out.push(it(RIM, [0, H + 0.002, 0], [214, 234, 240], { alpha: 0.55, double: true }));
    out.push(it(SPOUT, [-R * 0.94, H - 0.002, 0], [206, 230, 238], { alpha: 0.55, double: true }));
    for (var m = 0; m < 3; m++) out.push(it(MARKS, [R * 0.62, 0.045 + m * 0.035, R * 0.76], [236, 244, 244], { alpha: 0.78, double: true }));
    if (lv > 0.02) {
      var lc = col(d.liquidColor, [208, 231, 236]);
      var lhNow = Math.max(0.008, lh);
      out.push(it(C.cylinder(lr, lr, lhNow, 16, true), [0, 0.006 + lhNow / 2, 0], lc, { alpha: 0.78, double: true, emissive: d.glow ? 1.05 : undefined }));
      out.push(it(C.cylinder(lr, lr, 0.002, 16, true), [0, 0.006 + lhNow + 0.001, 0], [Math.min(255, lc[0] + 26), Math.min(255, lc[1] + 26), Math.min(255, lc[2] + 26)], { alpha: 0.55, double: true }));
      if (d.oil) {
        out.push(it(C.cylinder(lr * 0.97, lr * 0.97, 0.014, 16, true), [0, 0.006 + lhNow + 0.009, 0], [244, 222, 150], { alpha: 0.86, spec: 0.6 }));
        out.push(it(C.cylinder(lr * 0.5, lr * 0.5, 0.004, 12, true), [0.026, 0.006 + lhNow + 0.017, 0.018], [250, 234, 176], { alpha: 0.8 }));
      }
    }
    if (d.precip) {
      var pc = PRECIP_COL[d.precip] || (Array.isArray(d.precip) ? d.precip : [236, 238, 238]);
      out.push(it(C.cylinder(0.058, 0.022, 0.012, 14, true), [0, 0.012, 0], pc, { alpha: 0.96 }));
      for (var k = 0; k < 6; k++) { var a = k * 1.7 + 0.6; out.push(it(C.sphere(0.007, 8, 4), [Math.cos(a) * 0.035, 0.014, Math.sin(a) * 0.035], pc, { alpha: 0.9 })); }
    }
    if (d.gas) {
      for (var b = 0; b < 8; b++) {
        var fr = ((t || 0) * (0.42 + (b % 3) * 0.12) + b * 0.31) % 1;
        var ang = b * 2.3, rr = 0.018 + (b % 4) * 0.011;
        out.push(it(C.sphere(0.005 + (b % 3) * 0.0015, 7, 4), [Math.cos(ang) * rr, 0.022 + fr * Math.max(0.05, lh - 0.02), Math.sin(ang) * rr], [244, 250, 250], { alpha: 0.8 - fr * 0.25, emissive: 1.05 }));
      }
    }
    if (d.bubbles && !d.gas) {
      for (var q = 0; q < 4; q++) { var fq = ((t || 0) * 0.35 + q * 0.27) % 1; out.push(it(C.sphere(0.0045, 6, 4), [Math.cos(q * 2.1) * 0.025, 0.02 + fq * Math.max(0.03, lh * 0.7), Math.sin(q * 2.1) * 0.025], [246, 250, 250], { alpha: 0.65, emissive: 1.0 })); }
    }
    if (d.steam) {
      for (var s = 0; s < 3; s++) { var fs = ((t || 0) * 0.22 + s * 0.33) % 1; out.push(it(C.sphere(0.014 + fs * 0.01, 8, 4), [(s - 1) * 0.03, H + 0.02 + fs * 0.11, 0], [240, 246, 248], { alpha: 0.18 * (1 - fs), soft: true })); }
    }
    return out;
  }, [0, 0.21, 0]);
})();
