
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var PLATE = C.cylinder(0.05, 0.054, 0.0045, 18, true), PLATE_RIM = C.cylinder(0.056, 0.056, 0.002, 18, true);
  var PAPER = C.cylinder(0.043, 0.043, 0.0012, 16, true);
  var NA1 = C.sphere(0.0115, 8, 5), NA2 = C.sphere(0.0078, 7, 4), NA3 = C.box(0.016, 0.008, 0.011), CRUMB = C.sphere(0.0028, 5, 3);
  M.add('sodiumPiece', '金属钠', '金属钠：银白色软金属，保存在煤油中，实验前用镊子取出一小块并用滤纸吸干煤油。能与乙醇反应生成乙醇钠和氢气（2CH₃CH₂OH + 2Na → 2CH₃CH₂ONa + H₂↑）；遇水剧烈反应，实验取用量要少，剩余钠放回煤油瓶。', [0.125, 0.04, 0.125], function (d, t) {
    d = d || {};
    var out = [], tm = M.sec(t), gl = 0.74 + 0.1 * Math.sin(tm * 1.3);
    out.push(it(PLATE_RIM, [0, 0.006, 0], [216, 236, 242], { alpha: 0.36, double: true, spec: 0.65 }));
    out.push(it(PLATE, [0, 0.0045, 0], [192, 224, 234], { alpha: 0.40, double: true, spec: 0.7 }));
    out.push(it(PAPER, [0, 0.0074, 0], [244, 244, 236], { alpha: 0.92, spec: 0.15 }));
    out.push(it(NA1, [-0.014, 0.018, 0.002], [212, 218, 222], { spec: gl + 0.12, scale: 1.05 }));
    out.push(it(NA2, [0.009, 0.0155, 0.009], [224, 228, 230], { spec: gl }));
    out.push(it(NA3, [0.012, 0.0125, -0.008], [198, 204, 208], { rot: [0.04, 0.5, 0.05], spec: gl - 0.08 }));
    out.push(it(CRUMB, [-0.002, 0.012, -0.011], [232, 236, 236], { spec: gl }));
    out.push(it(C.sphere(0.0038, 5, 3), [-0.021, 0.011, 0.011], [238, 238, 232], { alpha: 0.85, spec: 0.4 }));
    return out;
  }, [0, 0.04, 0]);
})();
