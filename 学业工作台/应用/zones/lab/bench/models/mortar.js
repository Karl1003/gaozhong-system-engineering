
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BOWL = C.cylinder(0.058, 0.096, 0.086, 22, true), RIM = C.cylinder(0.1, 0.1, 0.012, 22, false);
  var CAVITY = C.cylinder(0.082, 0.082, 0.004, 20, true), FOOT = C.cylinder(0.062, 0.062, 0.01, 20, true);
  var HEAD = C.cylinder(0.012, 0.021, 0.115, 12, true), HANDLE = C.cylinder(0.013, 0.015, 0.09, 12, true), CAP = C.sphere(0.016, 10, 6);
  var LEAF = C.box(0.04, 0.004, 0.022), LEAF2 = C.box(0.03, 0.004, 0.018), DROP = C.sphere(0.004, 6, 4);
  M.add('mortar', '研钵', '陶瓷研钵与研杵：用于研磨固体并提取其中的可溶成分。研磨时一手稳住研钵、一手握住研杵缓慢用力；加入无水乙醇溶解色素，加碳酸钙防止叶绿素被破坏，加二氧化硅使研磨更充分。', [0.22, 0.2, 0.22], function (d) {
    d = d || {}; var out = [], cer = [232, 228, 218], inner = [214, 208, 194], pl = [196, 176, 146];
    out.push(it(FOOT, [0, 0.005, 0], [206, 200, 188], { spec: 0.15 }));
    out.push(it(BOWL, [0, 0.048, 0], cer, { spec: 0.35 }));
    out.push(it(CAVITY, [0, 0.091, 0], inner, { spec: 0.18 }));
    out.push(it(RIM, [0, 0.096, 0], [242, 238, 228], { spec: 0.4 }));
    if (d.grind) {
      out.push(it(C.cylinder(0.076, 0.076, 0.006, 18, true), [0, 0.083, 0], [66, 118, 62], { alpha: 0.92, spec: 0.3 }));
      out.push(it(LEAF2, [-0.018, 0.088, 0.012], [48, 96, 48], { alpha: 0.9 }));
      out.push(it(LEAF2, [0.022, 0.088, -0.014], [58, 108, 52], { alpha: 0.9 }));
    } else if (d.leaf) {
      out.push(it(LEAF, [-0.014, 0.086, 0.008], [58, 112, 54], { rot: [0, 0.4, 0.15] }));
      out.push(it(LEAF2, [0.02, 0.087, -0.012], [72, 126, 58], { rot: [0, -0.5, -0.2] }));
      out.push(it(LEAF2, [0.004, 0.089, 0.022], [64, 118, 52], { rot: [0, 0.2, 0.6] }));
    }
    out.push(it(HEAD, [-0.032, 0.108, 0.01], [226, 220, 208], { rot: [0, 0, -30], spec: 0.42 }));
    out.push(it(HANDLE, [-0.086, 0.168, 0.01], pl, { rot: [0, 0, -30], spec: 0.25 }));
    out.push(it(CAP, [-0.132, 0.205, 0.01], [176, 154, 120], { rot: [0, 0, -30], spec: 0.25 }));
    return out;
  }, [0, 0.21, 0]);
})();
