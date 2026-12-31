
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.21, 0.035, 0.27), FOOT = C.box(0.16, 0.02, 0.18), PILLAR = C.box(0.07, 0.25, 0.075), ARM = C.box(0.075, 0.065, 0.17);
  var EYE = C.cylinder(0.023, 0.021, 0.095, 14, false), EYERIM = C.cylinder(0.027, 0.027, 0.012, 14, false), NOSE = C.cylinder(0.038, 0.032, 0.035, 14, true);
  var OBJ = C.cylinder(0.014, 0.012, 0.062, 12, true), OBJRING = C.cylinder(0.016, 0.016, 0.008, 12, true);
  var STAGE = C.box(0.17, 0.014, 0.15), CLIP = C.box(0.03, 0.006, 0.008), SLIDE = C.box(0.125, 0.003, 0.052), COVER = C.box(0.06, 0.0015, 0.03);
  var KNOBC = C.cylinder(0.036, 0.036, 0.02, 16, true), KNOBF = C.cylinder(0.023, 0.023, 0.022, 14, true), KMARK = C.box(0.006, 0.028, 0.004);
  var LAMP = C.cylinder(0.03, 0.036, 0.018, 14, true), COND = C.cylinder(0.026, 0.02, 0.03, 12, true), GLOW = C.sphere(0.045, 10, 5);
  M.add('microscope', '光学显微镜', '光学显微镜：先低倍镜、后高倍镜。调焦时眼睛从侧面看物镜，避免压碎装片；换高倍镜后只用细准焦螺旋。把装片拖到载物台上即可观察。', [0.28, 0.38, 0.31], function (d, t) {
    d = d || {}; var out = [], obj = d.objective || 10, lit = (d.light || 0) > 0;
    out.push(it(BASE, [0, 0.018, 0.02], [226, 226, 220], { spec: 0.35 }));
    out.push(it(FOOT, [0, 0.03, 0.08], [210, 212, 208], { spec: 0.3 }));
    out.push(it(PILLAR, [0, 0.155, -0.09], [224, 226, 222], { spec: 0.35 }));
    out.push(it(ARM, [0, 0.292, -0.035], [224, 226, 222], { spec: 0.35 }));
    out.push(it(EYE, [0, 0.305, 0.03], [38, 44, 52], { rot: [22, 0, 0], spec: 0.5 }));
    out.push(it(EYERIM, [0, 0.345, 0.014], [28, 32, 38], { rot: [22, 0, 0] }));
    out.push(it(NOSE, [0, 0.238, 0.005], [56, 62, 68], { spec: 0.55 }));
    out.push(it(OBJ, [0, 0.195, 0.022], [130, 140, 148], { spec: 0.7 }));
    out.push(it(OBJRING, [0, 0.171, 0.022], obj === 40 ? [64, 128, 214] : [222, 186, 64], {}));
    out.push(it(COND, [0, 0.105, 0.038], [118, 128, 134], { spec: 0.6 }));
    out.push(it(STAGE, [0, 0.138, 0.036], [48, 54, 60], { spec: 0.4 }));
    out.push(it(CLIP, [-0.05, 0.148, 0.04], [168, 176, 180], { spec: 0.7 }));
    out.push(it(CLIP, [0.05, 0.148, 0.04], [168, 176, 180], { spec: 0.7 }));
    if (d.slide) {
      out.push(it(SLIDE, [0, 0.147, 0.036], [198, 228, 238], { alpha: 0.5, double: true }));
      out.push(it(COVER, [0.008, 0.1495, 0.036], [170, 132, 172], { alpha: 0.62, double: true }));
    }
    out.push(it(LAMP, [0, 0.055, 0.04], lit ? [255, 238, 204] : [120, 128, 132], { emissive: lit ? 1.05 : undefined }));
    if (lit) out.push(it(GLOW, [0, 0.062, 0.04], [255, 230, 176], { soft: true, alpha: Math.min(0.4, 0.14 + (d.light || 0) / 260), decal: 2 }));
    out.push(it(KNOBC, [-0.068, 0.105, -0.055], [44, 50, 56], { rot: [0, 0, 90], spec: 0.45 }));
    out.push(it(KNOBF, [-0.068, 0.155, -0.055], [58, 64, 70], { rot: [0, 0, 90], spec: 0.45 }));
    out.push(it(KNOBC, [0.068, 0.105, -0.055], [44, 50, 56], { rot: [0, 0, 90], spec: 0.45 }));
    out.push(it(KNOBF, [0.068, 0.155, -0.055], [58, 64, 70], { rot: [0, 0, 90], spec: 0.45 }));
    out.push(it(KMARK, [-0.08, 0.105, -0.055], [236, 236, 230], {}));
    return out;
  }, [0, 0.4, 0]);
})();
