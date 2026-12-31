
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BODY = C.box(0.29, 0.115, 0.215), FACE = C.box(0.25, 0.012, 0.09);
  var SCREEN = C.box(0.11, 0.006, 0.045), GLOW = C.box(0.098, 0.003, 0.036);
  var BLOCK = C.box(0.21, 0.012, 0.13), WELL = C.box(0.22, 0.004, 0.14), TUBE = C.cylinder(0.0065, 0.0065, 0.03, 8, true), CAP = C.cylinder(0.0075, 0.0075, 0.005, 8, true);
  var LID = C.box(0.255, 0.036, 0.175), HEAT = C.box(0.19, 0.004, 0.11), KEY = C.box(0.02, 0.006, 0.014);
  M.add('pcrMachine', 'PCR 仪', '基因扩增仪（PCR 仪）：把反应管放入样品槽，盖好热盖，设定循环数后运行。程序为 94 ℃ 变性、55 ℃ 复性、72 ℃ 延伸，循环 25–35 次。', [0.33, 0.25, 0.27], function (d) {
    d = d || {}; var out = [], run = !!d.running;
    out.push(it(BODY, [0, 0.066, 0], [224, 226, 220], { spec: 0.3 }));
    out.push(it(FACE, [0, 0.115, 0.052], [234, 236, 230], { rot: [-18, 0, 0] }));
    out.push(it(SCREEN, [0, 0.128, 0.061], [16, 28, 30], { rot: [-18, 0, 0] }));
    out.push(it(GLOW, [0, 0.132, 0.064], run ? [214, 170, 48] : [38, 72, 64], { rot: [-18, 0, 0], emissive: run ? 1.25 : 0.55 }));
    out.push(it(KEY, [0.085, 0.126, 0.07], [66, 136, 116], { rot: [-18, 0, 0] }));
    out.push(it(WELL, [0, 0.126, -0.032], [52, 58, 62], {}));
    out.push(it(BLOCK, [0, 0.132, -0.032], [142, 150, 156], { spec: 0.6 }));
    if (d.tubes) for (var i = 0; i < 8; i++) {
      var x = -0.084 + i * 0.024;
      out.push(it(TUBE, [x, 0.152, -0.032], [206, 226, 232], { alpha: 0.55, double: true }));
      out.push(it(C.cylinder(0.0052, 0.0052, 0.012, 6, true), [x, 0.141, -0.032], Array.isArray(d.sampleColor) ? d.sampleColor : [232, 212, 186], { alpha: 0.85 }));
      out.push(it(CAP, [x, 0.169, -0.032], [198, 74, 62], {}));
    }
    if (run) out.push(it(HEAT, [0, 0.141, -0.032], [255, 132, 54], { emissive: 1.1, alpha: 0.55 }));
    out.push(it(LID, [0, run ? 0.152 : 0.175, run ? -0.032 : -0.12], [70, 80, 88], { rot: [run ? 0 : -68, 0, 0], spec: 0.45 }));
    return out;
  }, [0, 0.25, 0.02]);
})();
