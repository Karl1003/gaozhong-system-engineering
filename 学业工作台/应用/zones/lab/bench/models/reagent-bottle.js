(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var GLASS = G.lathe([[0.040, 0.000], [0.046, 0.006], [0.046, 0.096], [0.0455, 0.106], [0.042, 0.119], [0.036, 0.130], [0.029, 0.139], [0.025, 0.147], [0.024, 0.157], [0.028, 0.161], [0.028, 0.166], [0.024, 0.169]], 16, { capBottom: true });
  var WIDE_GLASS = G.lathe([[0.042, 0.000], [0.049, 0.006], [0.049, 0.078], [0.0485, 0.090], [0.046, 0.102], [0.041, 0.112], [0.038, 0.119], [0.038, 0.133], [0.043, 0.137], [0.043, 0.143], [0.038, 0.146]], 16, { capBottom: true });
  var INNER_BASE = C.cylinder(0.039, 0.039, 0.010, 14, true), WIDE_BASE = C.cylinder(0.042, 0.042, 0.010, 14, true);
  var MENISCUS = G.torus(0.036, 0.0019, 16, 6), WIDE_MENISCUS = G.torus(0.039, 0.002, 16, 6);
  var LABEL = C.box(0.058, 0.056, 0.0025), SIDE_LABEL = C.box(0.036, 0.056, 0.0025), LABEL_BAND = C.box(0.058, 0.012, 0.003), SIDE_BAND = C.box(0.036, 0.012, 0.003);
  var LINE = C.box(0.034, 0.0026, 0.0032), LINE_SHORT = C.box(0.022, 0.0026, 0.0032);
  var DIAMOND = C.box(0.014, 0.014, 0.002), DIAMOND_IN = C.box(0.0075, 0.0075, 0.0022);
  var CAP_MAIN = C.cylinder(0.031, 0.0305, 0.026, 14, true), CAP_BOT = C.cylinder(0.032, 0.032, 0.005, 14, true), CAP_TOP = G.lathe([[0.0305, 0.000], [0.028, 0.004], [0.018, 0.006], [0.000, 0.0065]], 14, { capTop: true });
  var WIDE_CAP_MAIN = C.cylinder(0.045, 0.0445, 0.026, 16, true), WIDE_CAP_BOT = C.cylinder(0.046, 0.046, 0.006, 16, true), WIDE_CAP_TOP = G.lathe([[0.0445, 0.000], [0.041, 0.005], [0.026, 0.008], [0.000, 0.0085]], 16, { capTop: true });
  var CAP_RIB = C.box(0.0038, 0.021, 0.004);
  var STOP_COLLAR = C.cylinder(0.026, 0.025, 0.016, 14, true), STOP_HEAD = G.lathe([[0.011, 0.000], [0.024, 0.002], [0.027, 0.009], [0.024, 0.018], [0.012, 0.022], [0.000, 0.023]], 14, { capTop: true });
  var WIDE_STOP_COLLAR = C.cylinder(0.040, 0.039, 0.018, 16, true), WIDE_STOP_HEAD = G.lathe([[0.014, 0.000], [0.034, 0.002], [0.040, 0.010], [0.036, 0.021], [0.018, 0.026], [0.000, 0.027]], 16, { capTop: true });
  var POWDER_MOUND = G.lathe([[0.039, 0.000], [0.034, 0.006], [0.022, 0.012], [0.010, 0.015], [0.000, 0.016]], 14, { capTop: true });
  var GRAIN = C.sphere(0.0032, 6, 4);
  var GLOSS = C.box(0.0055, 0.072, 0.002), GLOSS_SHORT = C.box(0.0045, 0.016, 0.002);
  function tint(c, amber) { return amber ? [Math.round(c[0] * 0.66 + 34), Math.round(c[1] * 0.53 + 22), Math.round(c[2] * 0.36 + 10)] : c; }
  M.add('reagentBottle', '试剂瓶', '细口/广口试剂瓶：带试剂标签、危险标识与液面或固体粉末；棕色细口瓶用于见光易分解试剂，广口瓶配磨口玻璃塞和药匙取用固体粉末。把试剂瓶拖到烧杯或试管上即可倾倒，未用完的试剂不能倒回原瓶，瓶盖应随手盖回。', [0.13, 0.22, 0.13], function (d) {
    d = d || {};
    var out = [], wide = d.wide === true, amber = !wide && (d.glass === 'amber' || d.amber === true);
    var R = wide ? 0.049 : 0.046, topY = wide ? 0.146 : 0.169;
    var glass = amber ? [154, 104, 54] : [194, 222, 232];
    var glassA = amber ? 0.66 : (wide ? 0.36 : 0.32);
    var cap = Array.isArray(d.cap) ? d.cap : [56, 92, 160];
    var liquid = Array.isArray(d.liquidColor) ? d.liquidColor : (Array.isArray(d.color) ? d.color : [212, 232, 240]);
    var powder = Array.isArray(d.powderColor) ? d.powderColor : [236, 234, 224];
    var tag = Array.isArray(d.tagColor) ? d.tagColor : [188, 70, 54];
    var paper = amber ? [236, 226, 198] : [242, 238, 220];
    var lv = d.empty && !d.powder ? 0 : Math.max(0, Math.min(0.95, d.level == null ? 0.72 : d.level));
    var isGlassStop = d.stopper === 'glass' || d.cap === 'glass' || (wide && !Array.isArray(d.cap));
    out.push(it(wide ? WIDE_GLASS : GLASS, [0, 0, 0], glass, { alpha: glassA, double: true, spec: 0.9 }));
    out.push(it(wide ? WIDE_BASE : INNER_BASE, [0, 0.009, 0], amber ? [178, 126, 72] : [204, 228, 236], { alpha: 0.42, double: true }));
    out.push(it(G.torus(wide ? 0.041 : 0.030, 0.0022, 16, 5), [0, 0.012, 0], amber ? [122, 82, 42] : [176, 208, 220], { alpha: 0.45 }));
    if (d.powder) {
      var ph = 0.020 + lv * 0.035, pr = wide ? 0.0425 : 0.0375;
      out.push(it(C.cylinder(pr, pr * 0.98, ph, 14, true), [0, 0.013 + ph / 2, 0], powder, { alpha: 0.96 }));
      out.push(it(POWDER_MOUND, [0, 0.012 + ph, 0], [Math.min(255, powder[0] + 8), Math.min(255, powder[1] + 8), Math.min(255, powder[2] + 8)], { alpha: 0.96 }));
      for (var g = 0; g < 5; g++) {
        var ga = g * 1.37 + 0.4;
        out.push(it(GRAIN, [Math.cos(ga) * pr * 0.62, 0.014 + ph + 0.012 + (g % 2) * 0.003, Math.sin(ga) * pr * 0.55], powder, { alpha: 0.9 }));
      }
    } else if (lv > 0.02) {
      var lh = wide ? 0.010 + lv * 0.058 : 0.008 + lv * 0.082;
      var lc = tint(liquid, amber);
      var hi = [Math.min(255, lc[0] + 24), Math.min(255, lc[1] + 24), Math.min(255, lc[2] + 24)];
      var lr = wide ? 0.0405 : 0.0375;
      out.push(it(C.cylinder(lr, lr, lh, 14, true), [0, 0.012 + lh / 2, 0], lc, { alpha: 0.86, double: true }));
      out.push(it(wide ? WIDE_MENISCUS : MENISCUS, [0, 0.012 + lh, 0], hi, { alpha: 0.68, double: true }));
      out.push(it(C.cylinder(lr - 0.001, lr - 0.001, 0.0025, 14, true), [0, 0.014 + lh, 0], hi, { alpha: 0.5, double: true }));
    }
    out.push(it(C.cylinder(R + 0.0015, R + 0.0015, 0.004, 14, true), [0, 0.001, 0], amber ? [104, 66, 34] : [176, 208, 220], { alpha: 0.6 }));
    if (isGlassStop) {
      var sc = wide ? WIDE_STOP_COLLAR : STOP_COLLAR, sh = wide ? WIDE_STOP_HEAD : STOP_HEAD;
      var scY = topY + (wide ? 0.004 : 0.004), shY = topY + (wide ? 0.013 : 0.012);
      out.push(it(sc, [0, scY, 0], [214, 224, 228], { alpha: 0.62, double: true, spec: 0.4 }));
      out.push(it(sh, [0, shY, 0], amber ? [168, 116, 64] : [206, 230, 238], { alpha: amber ? 0.72 : 0.5, double: true, spec: 0.85 }));
      out.push(it(C.cylinder(wide ? 0.041 : 0.0275, wide ? 0.041 : 0.0275, 0.0025, 16, true), [0, shY + (wide ? 0.004 : 0.003), 0], [230, 236, 236], { alpha: 0.5, double: true }));
    } else {
      var cm = wide ? WIDE_CAP_MAIN : CAP_MAIN, cb = wide ? WIDE_CAP_BOT : CAP_BOT, ct = wide ? WIDE_CAP_TOP : CAP_TOP;
      var cr = wide ? 0.0455 : 0.0315, capBase = topY + 0.003;
      out.push(it(cb, [0, capBase, 0], cap, { spec: 0.35 }));
      out.push(it(cm, [0, capBase + 0.015, 0], cap, { spec: 0.45 }));
      out.push(it(ct, [0, capBase + 0.0285, 0], [Math.min(255, cap[0] + 24), Math.min(255, cap[1] + 24), Math.min(255, cap[2] + 24)], { spec: 0.4 }));
      var nr = wide ? 14 : 12;
      for (var r = 0; r < nr; r++) {
        var ang = r / nr * 360, rad = ang * Math.PI / 180;
        out.push(it(CAP_RIB, [Math.sin(rad) * cr, capBase + 0.014, Math.cos(rad) * cr], [Math.max(0, cap[0] - 22), Math.max(0, cap[1] - 22), Math.max(0, cap[2] - 22)], { rot: [0, ang, 0] }));
      }
    }
    var lz = R + 0.0008, sx = Math.sin(34 * Math.PI / 180) * (R + 0.0003), sz = Math.cos(34 * Math.PI / 180) * (R + 0.0003);
    var bandZ = R + 0.0016, lineZ = R + 0.0024, diaZ = R + 0.0032, diaInZ = R + 0.0038;
    var labelY = wide ? 0.060 : 0.064, bandY = wide ? 0.081 : 0.086;
    out.push(it(LABEL, [0, labelY, lz], paper, {}));
    out.push(it(SIDE_LABEL, [-sx, labelY, sz], paper, { rot: [0, -34, 0] }));
    out.push(it(SIDE_LABEL, [sx, labelY, sz], paper, { rot: [0, 34, 0] }));
    out.push(it(LABEL_BAND, [0, bandY, bandZ], tag, {}));
    out.push(it(SIDE_BAND, [-sx - 0.0007, bandY, sz + 0.0007], tag, { rot: [0, -34, 0] }));
    out.push(it(SIDE_BAND, [sx + 0.0007, bandY, sz + 0.0007], tag, { rot: [0, 34, 0] }));
    out.push(it(LINE, [-0.002, labelY + 0.006, lineZ], [68, 74, 78], {}));
    out.push(it(LINE, [-0.002, labelY - 0.005, lineZ], [94, 100, 104], {}));
    out.push(it(LINE_SHORT, [0.004, labelY - 0.015, lineZ], [116, 120, 122], {}));
    out.push(it(LINE_SHORT, [0.004, labelY - 0.023, lineZ], [130, 132, 132], {}));
    out.push(it(DIAMOND, [-0.018, labelY - 0.010, diaZ], tag, { rot: [0, 0, 45] }));
    out.push(it(DIAMOND_IN, [-0.018, labelY - 0.010, diaInZ], [250, 244, 224], { rot: [0, 0, 45] }));
    out.push(it(GLOSS, [-R * 0.65, 0.060, R * 0.76], [246, 252, 255], { alpha: 0.22 }));
    out.push(it(GLOSS_SHORT, [-R * 0.63, wide ? 0.108 : 0.122, R * 0.70], [248, 252, 255], { alpha: 0.2, rot: [0, -26, 20] }));
    return out;
  }, [0, 0.235, 0]);
})();
