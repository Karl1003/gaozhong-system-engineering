(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var GLASS = G.lathe([[0.025, 0.000], [0.030, 0.005], [0.030, 0.062], [0.0295, 0.070], [0.0275, 0.078], [0.024, 0.086], [0.020, 0.092], [0.017, 0.097], [0.017, 0.108], [0.0205, 0.110], [0.0205, 0.118], [0.016, 0.120]], 16, { capBottom: true });
  var INNER_BASE = C.cylinder(0.026, 0.026, 0.007, 14, true);
  var MENISCUS = G.torus(0.026, 0.0018, 16, 6);
  var COLLAR = C.cylinder(0.0195, 0.0185, 0.014, 14, true), FROST = C.cylinder(0.0188, 0.0188, 0.005, 14, true);
  var STEM = C.cylinder(0.0036, 0.0036, 0.112, 8, true);
  var DROP_JOINT = G.lathe([[0.0038, 0.000], [0.0075, 0.006], [0.010, 0.014], [0.010, 0.020], [0.000, 0.021]], 12, { capTop: true });
  var GOLD_RING = C.cylinder(0.011, 0.0105, 0.010, 12, true), GOLD_LIP = G.torus(0.0105, 0.0018, 14, 5);
  var BULB = G.lathe([[0.004, 0.000], [0.0085, 0.003], [0.0115, 0.012], [0.012, 0.023], [0.0105, 0.033], [0.006, 0.039], [0.000, 0.040]], 14, { capTop: true });
  var BULB_HI = C.sphere(0.0028, 6, 4);
  var LABEL = C.box(0.034, 0.030, 0.0022), BAND = C.box(0.034, 0.0065, 0.0028), LINE = C.box(0.022, 0.0022, 0.0028), LINE_SHORT = C.box(0.014, 0.0022, 0.0028);
  var MARK = C.box(0.012, 0.0018, 0.002), MARK_SHORT = C.box(0.008, 0.0018, 0.002);
  var GLOSS = C.box(0.0042, 0.048, 0.002);
  function tint(c, amber) { return amber ? [Math.round(c[0] * 0.68 + 30), Math.round(c[1] * 0.55 + 20), Math.round(c[2] * 0.38 + 10)] : c; }
  M.add('dropperBottle', '滴瓶', '英式滴瓶：磨口滴管与瓶身配套，红胶头、长玻璃管、瓶身刻度与标签齐全，瓶内液面清晰可见。滴管不能伸入容器内、不能平放或倒置；把滴瓶拖到试管、锥形瓶、研钵或载玻片上即可滴加。', [0.085, 0.20, 0.085], function (d, t) {
    d = d || {};
    var out = [], tm = M.sec(t), amber = d.glass === 'amber' || d.amber === true;
    var glass = amber ? [150, 102, 54] : [192, 222, 232];
    var glassA = amber ? 0.66 : 0.30;
    var liquid = Array.isArray(d.liquidColor) ? d.liquidColor : (Array.isArray(d.color) ? d.color : [216, 234, 240]);
    var bulb = Array.isArray(d.bulbColor) ? d.bulbColor : [196, 52, 44];
    var tag = Array.isArray(d.tagColor) ? d.tagColor : [200, 152, 42];
    var paper = amber ? [236, 228, 204] : [242, 240, 226];
    var lv = d.empty ? 0 : Math.max(0, Math.min(0.95, M.ramp(d, t, 'level', 0.8)));
    var markC = amber ? [236, 240, 238] : [86, 104, 112];
    out.push(it(GLASS, [0, 0, 0], glass, { alpha: glassA, double: true, spec: 0.92 }));
    out.push(it(INNER_BASE, [0, 0.006, 0], amber ? [174, 122, 68] : [204, 228, 236], { alpha: 0.42, double: true }));
    out.push(it(G.torus(0.023, 0.0019, 14, 5), [0, 0.009, 0], amber ? [112, 74, 38] : [172, 204, 216], { alpha: 0.48 }));
    if (lv > 0.02) {
      var lh = 0.006 + lv * 0.046;
      var lc = tint(liquid, amber);
      var hi = [Math.min(255, lc[0] + 24), Math.min(255, lc[1] + 22), Math.min(255, lc[2] + 20)];
      out.push(it(C.cylinder(0.0265, 0.0265, lh, 14, true), [0, 0.009 + lh / 2, 0], lc, { alpha: 0.86, double: true }));
      out.push(it(MENISCUS, [0, 0.009 + lh, 0], hi, { alpha: 0.68, double: true }));
      out.push(it(C.cylinder(0.026, 0.026, 0.0022, 14, true), [0, 0.011 + lh, 0], hi, { alpha: 0.5, double: true }));
    }
    out.push(it(C.cylinder(0.031, 0.031, 0.0035, 14, true), [0, 0.001, 0], amber ? [98, 62, 32] : [170, 204, 218], { alpha: 0.62 }));
    out.push(it(STEM, [0, 0.075, 0], amber ? [206, 176, 132] : [212, 234, 242], { alpha: 0.5, double: true, spec: 0.7 }));
    out.push(it(COLLAR, [0, 0.123, 0], amber ? [186, 146, 98] : [210, 226, 232], { alpha: 0.62, double: true, spec: 0.4 }));
    out.push(it(FROST, [0, 0.1255, 0], amber ? [214, 184, 140] : [230, 238, 240], { alpha: 0.42, double: true }));
    out.push(it(DROP_JOINT, [0, 0.128, 0], amber ? [208, 174, 122] : [210, 232, 240], { alpha: 0.55, double: true, spec: 0.8 }));
    out.push(it(GOLD_RING, [0, 0.150, 0], amber ? [172, 116, 46] : [190, 142, 66], { alpha: 0.78, double: true, spec: 0.4 }));
    out.push(it(GOLD_LIP, [0, 0.1553, 0], amber ? [206, 152, 76] : [214, 170, 90], { alpha: 0.72, double: true }));
    out.push(it(BULB, [0, 0.155, 0], bulb, { spec: 0.42 }));
    out.push(it(G.torus(0.0085, 0.0022, 12, 5), [0, 0.159, 0], [Math.min(255, bulb[0] + 20), Math.min(255, bulb[1] + 10), Math.min(255, bulb[2] + 10)], { alpha: 0.65 }));
    out.push(it(BULB_HI, [-0.0045, 0.177, 0.0085], [252, 232, 228], { alpha: 0.32 }));
    out.push(it(LABEL, [0, 0.036, 0.0306], paper, {}));
    out.push(it(BAND, [0, 0.0475, 0.0312], tag, {}));
    out.push(it(LINE, [-0.001, 0.036, 0.0318], [68, 74, 78], {}));
    out.push(it(LINE_SHORT, [0.003, 0.028, 0.0318], [102, 108, 112], {}));
    out.push(it(MARK, [0.0247, 0.022, 0.0192], markC, { rot: [0, 52, 0], alpha: 0.85 }));
    out.push(it(MARK_SHORT, [0.0247, 0.032, 0.0192], markC, { rot: [0, 52, 0], alpha: 0.85 }));
    out.push(it(MARK, [0.0247, 0.042, 0.0192], markC, { rot: [0, 52, 0], alpha: 0.85 }));
    out.push(it(MARK_SHORT, [0.0247, 0.052, 0.0192], markC, { rot: [0, 52, 0], alpha: 0.85 }));
    out.push(it(GLOSS, [-0.0185, 0.038, 0.0212], [246, 252, 255], { alpha: 0.22, rot: [0, -40, 0] }));
    if (d.dripAt != null) {
      var ddur = d.dripDur || 0.9, dp = (tm - d.dripAt) / ddur;
      var dlv = Array.isArray(d.color) ? d.color : (Array.isArray(d.liquidColor) ? d.liquidColor : [196, 228, 240]);
      if (d.dripCount && dp >= 0 && dp < 1) {
        var streak = d.dripCount > 2 && dp < 0.9;
        if (streak) out.push(it(C.cylinder(0.0014, 0.0014, 0.05, 6, true), [0, 0.118, 0.001], dlv, { alpha: 0.5, spec: 0.85, emissive: 0.15 }));
        for (var di = 0; di < 2; di++) {
          var fq = (dp * Math.min(d.dripCount, 24) * 0.5 + di * 0.5) % 1;
          var dyy = 0.142 - fq * 0.108;
          out.push(it(C.sphere(0.003, 6, 4), [0, Math.max(0.03, dyy), 0.0015], dlv, { alpha: 0.88 * (1 - fq * 0.3), spec: 0.9, emissive: 0.2 }));
        }
      } else if (!d.dripCount && dp >= 0 && dp < 1) {
        var dy = 0.142 - dp * 0.09;
        out.push(it(C.sphere(0.0036, 6, 4), [0, Math.max(0.028, dy), 0.0015], dlv, { alpha: 0.9 * (1 - dp * 0.25), spec: 0.9, emissive: 0.2 }));
        if (dp > 0.82) out.push(it(C.sphere(0.003, 6, 4), [0, 0.024 - (dp - 0.82) * 0.05, 0], dlv, { alpha: 0.8 * (1 - dp) / 0.18, spec: 0.9 }));
      }
    }
    return out;
  }, [0, 0.205, 0]);
})();
