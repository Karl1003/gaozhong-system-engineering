
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.cylinder(0.036, 0.04, 0.014, 14, true), POST = C.cylinder(0.009, 0.009, 0.115, 8, true);
  var FRAME = C.box(0.096, 0.104, 0.01), GLASS = C.box(0.085, 0.092, 0.006), SHINE = C.box(0.07, 0.006, 0.001);
  var TRACK = C.box(0.16, 0.018, 0.055), CARRIAGE = C.box(0.055, 0.024, 0.065), KNOB = C.cylinder(0.024, 0.024, 0.022, 16, true), MARK = C.box(0.005, 0.02, 0.002);
  var KPOST = C.cylinder(0.008, 0.008, 0.05, 8, true);
  M.add('mirror', '反射镜（定镜 / 动镜）', '干涉仪反射镜：固定镜固定在底座上；可移动镜装在精密移动台上，转动手轮可平移几微米，每移动 λ/2 干涉条纹移动一条。', [0.14, 0.23, 0.11], function (d) {
    d = d || {}; var out = [], mov = d.kind === 'movable', pos = d.pos == null ? 0 : d.pos;
    out.push(it(BASE, [0, 0.007, 0], [48, 54, 60], { spec: 0.4 }));
    out.push(it(POST, [0, 0.066, 0], [150, 158, 164], { spec: 0.7 }));
    out.push(it(FRAME, [0, 0.165, 0], [56, 64, 70], { spec: 0.4 }));
    out.push(it(GLASS, [0, 0.165, 0.007], [198, 226, 236], { alpha: 0.82, spec: 0.95 }));
    out.push(it(SHINE, [-0.02, 0.185, 0.0105], [250, 252, 252], { alpha: 0.6 }));
    if (mov) {
      var cx = (pos - 0.5) * 0.075;
      out.push(it(TRACK, [0, 0.012, 0.048], [70, 78, 86], { spec: 0.4 }));
      out.push(it(CARRIAGE, [cx, 0.032, 0.048], [152, 160, 166], { spec: 0.55 }));
      out.push(it(KPOST, [0.078, 0.04, 0.048], [140, 148, 154], { spec: 0.6 }));
      out.push(it(KNOB, [0.086, 0.07, 0.048], [196, 202, 206], { rot: [0, 0, 90], spec: 0.7 }));
      out.push(it(MARK, [0.098 + Math.cos(pos * 6.283) * 0.012, 0.07 + Math.sin(pos * 6.283) * 0.012, 0.048], [204, 62, 52], { rot: [0, 0, pos * 360] }));
    }
    return out;
  }, [0, 0.23, 0]);
})();
