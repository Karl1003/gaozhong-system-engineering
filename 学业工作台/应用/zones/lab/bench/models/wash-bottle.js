(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var BODY = G.lathe([[0.038, 0.000], [0.045, 0.005], [0.046, 0.050], [0.0455, 0.090], [0.042, 0.108], [0.036, 0.120], [0.028, 0.130], [0.024, 0.135], [0.024, 0.144], [0.000, 0.144]], 16, { capBottom: true });
  var INNER_BASE = C.cylinder(0.040, 0.040, 0.006, 14, true);
  var MENISCUS = G.torus(0.0385, 0.0019, 16, 6);
  var STRAW = C.cylinder(0.0032, 0.0032, 0.118, 8, true);
  var NECK_RING = C.cylinder(0.0265, 0.0265, 0.007, 14, true);
  var CAP = C.cylinder(0.0295, 0.029, 0.022, 14, true), CAP_BOT = C.cylinder(0.0305, 0.0305, 0.005, 14, true), CAP_TOP = C.cylinder(0.021, 0.019, 0.007, 14, true);
  var CAP_RIB = C.box(0.0038, 0.018, 0.004), NOZZLE = C.cylinder(0.011, 0.009, 0.014, 10, true);
  var LABEL = C.box(0.052, 0.050, 0.0025), BAND = C.box(0.052, 0.013, 0.003), LINE = C.box(0.032, 0.0028, 0.0032), LINE_SHORT = C.box(0.020, 0.0028, 0.0032);
  var MARK = C.box(0.013, 0.0019, 0.002), MARK_SHORT = C.box(0.009, 0.0019, 0.002);
  var GLOSS = C.box(0.006, 0.070, 0.002);
  var DROPLET = C.sphere(0.007, 8, 5);
  function tube(out, pts, col, r) {
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1];
      var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
      var n = Math.max(2, Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz) / 0.0065));
      for (var k = 0; k <= n; k++) {
        var f = k / n;
        out.push(it(DROPLET, [a[0] + dx * f, a[1] + dy * f, a[2] + dz * f], col, { alpha: 0.82, double: true, spec: 0.5 }));
      }
    }
  }
  M.add('washBottle', '洗瓶', '聚乙烯洗瓶：半透明瓶身可见液面与内置吸管，螺旋盖带防滑纹，弯形出水管用于冲洗电极和器壁；装 75% 酒精时换橙色盖与易燃标识。挤压瓶身出水。', [0.15, 0.24, 0.13], function (d, t) {
    d = d || {}; var out = [], tm = M.sec(t), alc = !!d.alcohol;
    var bodyC = alc ? [224, 236, 230] : [210, 230, 240];
    var capC = alc ? [208, 132, 42] : [46, 112, 188];
    var tag = alc ? [208, 86, 42] : [62, 118, 180];
    var lv = d.empty ? 0 : Math.max(0, Math.min(0.92, d.level == null ? 0.68 : d.level));
    out.push(it(BODY, [0, 0, 0], bodyC, { alpha: 0.5, double: true, spec: 0.62 }));
    out.push(it(INNER_BASE, [0, 0.007, 0], alc ? [224, 236, 238] : [190, 220, 236], { alpha: 0.35, double: true }));
    if (lv > 0.02) {
      var lh = 0.007 + lv * 0.092;
      var lc = alc ? [226, 236, 246] : [188, 224, 240];
      out.push(it(C.cylinder(0.0395, 0.0395, lh, 14, true), [0, 0.010 + lh / 2, 0], lc, { alpha: 0.48, double: true }));
      out.push(it(MENISCUS, [0, 0.010 + lh, 0], [226, 242, 248], { alpha: 0.6, double: true }));
    }
    out.push(it(STRAW, [-0.014, 0.072, -0.006], [214, 236, 242], { alpha: 0.32, double: true }));
    out.push(it(NECK_RING, [0, 0.146, 0], bodyC, { alpha: 0.55, double: true }));
    out.push(it(CAP_BOT, [0, 0.152, 0], capC, { spec: 0.3 }));
    out.push(it(CAP, [0, 0.164, 0], capC, { spec: 0.4 }));
    out.push(it(CAP_TOP, [0, 0.178, 0], [Math.min(255, capC[0] + 22), Math.min(255, capC[1] + 22), Math.min(255, capC[2] + 22)], { spec: 0.35 }));
    for (var r = 0; r < 14; r++) {
      var ang = r / 14 * 360, rad = ang * Math.PI / 180;
      out.push(it(CAP_RIB, [Math.sin(rad) * 0.0302, 0.164, Math.cos(rad) * 0.0302], [Math.max(0, capC[0] - 24), Math.max(0, capC[1] - 24), Math.max(0, capC[2] - 24)], { rot: [0, ang, 0] }));
    }
    out.push(it(NOZZLE, [0, 0.188, 0], capC, { spec: 0.35 }));
    var tubeC = [224, 240, 246];
    tube(out, [[0, 0.190, 0], [0, 0.204, 0], [-0.008, 0.213, 0.004], [-0.022, 0.218, 0.011], [-0.042, 0.216, 0.020], [-0.064, 0.207, 0.028], [-0.083, 0.192, 0.035], [-0.095, 0.174, 0.040], [-0.099, 0.160, 0.042]], tubeC, 0.0065);
    out.push(it(C.cylinder(0.0068, 0.0048, 0.014, 8, true), [-0.100, 0.156, 0.0425], tubeC, { alpha: 0.85, double: true }));
    var flowOn = false, flowP = 0;
    if (d.flowAt != null) { flowP = (tm - d.flowAt) / (d.flowDur || 1.3); flowOn = flowP >= 0 && flowP < 1; }
    else flowOn = !!d.flow;
    if (flowOn) {
      var fA = d.flowAt != null ? Math.sin(Math.PI * Math.min(1, flowP * 1.05 + 0.04)) : 1;
      out.push(it(C.sphere(0.0042, 6, 4), [-0.101, 0.148, 0.043], [214, 238, 250], { alpha: 0.85 * fA, emissive: 0.15 }));
      for (var fj = 0; fj < 5; fj++) {
        var ff = ((tm * 2.4 + fj * 0.21) % 1);
        out.push(it(DROPLET, [-0.103 - ff * 0.012, 0.142 - ff * 0.13, 0.043 + ff * 0.006], [206, 232, 246], { alpha: (0.82 - ff * 0.35) * fA, emissive: 0.1 }));
      }
      out.push(it(C.sphere(0.012, 7, 4), [-0.104, 0.01, 0.043], [214, 236, 248], { alpha: 0.25 * fA, soft: true }));
    }
    out.push(it(LABEL, [0, 0.062, 0.0468], [242, 238, 220], {}));
    out.push(it(BAND, [0, 0.0815, 0.0474], tag, {}));
    out.push(it(LINE, [-0.002, 0.066, 0.0482], [64, 72, 78], {}));
    out.push(it(LINE, [-0.002, 0.055, 0.0482], [92, 100, 106], {}));
    out.push(it(LINE_SHORT, [0.004, 0.045, 0.0482], [118, 124, 128], {}));
    out.push(it(C.box(0.016, 0.016, 0.0024), [-0.016, 0.064, 0.0486], tag, { rot: [0, 0, 45], alpha: 0.9 }));
    out.push(it(C.box(0.008, 0.008, 0.0026), [-0.016, 0.064, 0.0492], [244, 244, 232], { rot: [0, 0, 45] }));
    out.push(it(MARK, [0.036, 0.030, 0.029], [238, 244, 246], { rot: [0, 51, 0], alpha: 0.75 }));
    out.push(it(MARK_SHORT, [0.036, 0.042, 0.029], [238, 244, 246], { rot: [0, 51, 0], alpha: 0.75 }));
    out.push(it(MARK, [0.036, 0.054, 0.029], [238, 244, 246], { rot: [0, 51, 0], alpha: 0.75 }));
    out.push(it(GLOSS, [-0.032, 0.064, 0.034], [248, 253, 255], { alpha: 0.18, rot: [0, -43, 0] }));
    return out;
  }, [0, 0.235, 0]);
})();
