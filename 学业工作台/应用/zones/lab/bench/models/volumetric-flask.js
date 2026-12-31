
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BULB = C.sphere(0.074, 18, 10), NECK = C.cylinder(0.021, 0.021, 0.22, 14, true), FLARE = C.cylinder(0.03, 0.023, 0.02, 12, true);
  var STOP = C.cylinder(0.024, 0.019, 0.034, 10, true), STOPT = C.cylinder(0.016, 0.016, 0.009, 10, true);
  var LIQ = C.sphere(0.064, 14, 8), SEGS = [0.03, 0.06, 0.09, 0.12, 0.145].map(function (h) { return { h: h, mesh: C.cylinder(0.015, 0.015, h, 10, true) }; });
  var MARK = C.box(0.064, 0.007, 0.006), MARK2 = C.box(0.026, 0.004, 0.007), LABEL = C.box(0.06, 0.042, 0.003), LINE = C.box(0.036, 0.003, 0.0038);
  M.add('volumetricFlask', '容量瓶（100 mL）', '细颈平底容量瓶：瓶身标有 100 mL 与温度，颈部只有一条刻度线。用于把一定量的溶质配成准确体积的溶液；不能久存溶液，不能加热。', [0.18, 0.44, 0.18], function (d, t) {
    d = d || {};
    var out = [], tm = M.sec(t), glass = [190, 224, 238], liq = M.fade(d, t, 'liquid', [164, 208, 228], 1.2);
    var lvl = Math.max(0, Math.min(1, M.ramp(d, t, 'level', 1.1)));
    out.push(it(BULB, [0, 0.086, 0], glass, { alpha: 0.5, double: true, spec: 0.9 }));
    out.push(it(NECK, [0, 0.25, 0], glass, { alpha: 0.52, double: true, spec: 0.85 }));
    out.push(it(FLARE, [0, 0.37, 0], glass, { alpha: 0.58, double: true, spec: 0.85 }));
    if (d.stopper !== false) { out.push(it(STOP, [0, 0.396, 0], [236, 240, 242], { alpha: 0.86, double: true, spec: 0.7 })); out.push(it(STOPT, [0, 0.419, 0], [214, 224, 230], { alpha: 0.9 })); }
    out.push(it(MARK, [0, 0.315, 0.0218], [238, 244, 248], {}));
    out.push(it(MARK2, [-0.016, 0.315, 0.023], [104, 142, 162], {}));
    out.push(it(LABEL, [0, 0.08, 0.0738], [240, 240, 232], {}));
    out.push(it(LINE, [0, 0.087, 0.076], [88, 100, 108], {}));
    out.push(it(LINE, [0, 0.076, 0.076], [116, 124, 130], {}));
    if (lvl > 0.01 && lvl <= 0.55) {
      var br = 0.03 + 0.034 * Math.min(1, lvl / 0.55);
      out.push(it(C.sphere(br, 14, 8), [0, 0.014 + br, 0], liq, { alpha: 0.86, double: true }));
    }
    if (lvl > 0.01) {
      var nh = lvl <= 0.55 ? 0.03 * lvl : Math.min(0.145, (lvl - 0.55) / 0.45 * 0.125);
      if (nh > 0.004) {
        var pick = SEGS[0];
        for (var s = 0; s < SEGS.length; s++) if (Math.abs(SEGS[s].h - nh) < Math.abs(pick.h - nh)) pick = SEGS[s];
        out.push(it(pick.mesh, [0, 0.18 + pick.h / 2, 0], liq, { alpha: 0.9 }));
        out.push(it(C.cylinder(0.0155, 0.0155, 0.002, 12, true), [0, 0.18 + pick.h + 0.001, 0], [Math.min(255, liq[0] + 24), Math.min(255, liq[1] + 24), Math.min(255, liq[2] + 24)], { alpha: 0.6 }));
      }
    }
    if (d.mixed) {
      var mp = M.prog(d, t, 'mixed', 1.4);
      out.push(it(C.cylinder(0.078, 0.078, 0.004, 16, true), [0, 0.012, 0], [206, 230, 240], { alpha: 0.24 * (0.4 + 0.6 * mp) }));
      if (mp > 0 && mp < 1) {
        for (var q = 0; q < 3; q++) { var qa = mp * 12 + q * 2.09; out.push(it(C.sphere(0.02, 7, 4), [Math.cos(qa) * 0.03, 0.05 + q * 0.03, Math.sin(qa) * 0.03], [236, 248, 252], { alpha: 0.2 * Math.sin(Math.PI * mp), soft: true })); }
      }
    }
    if (d.swirlAt != null) {
      var sp = (tm - d.swirlAt) / (d.swirlDur || 1.5);
      if (sp >= 0 && sp < 1) for (var w = 0; w < 3; w++) { var wa = sp * 14 + w * 2.09; out.push(it(C.sphere(0.022, 7, 4), [Math.cos(wa) * 0.028, 0.13 + w * 0.02, Math.sin(wa) * 0.028], [240, 250, 252], { alpha: 0.16 * Math.sin(Math.PI * sp), soft: true })); }
    }
    return out;
  }, [0, 0.44, 0]);
})();
