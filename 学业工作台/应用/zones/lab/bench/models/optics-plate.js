
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.cylinder(0.036, 0.04, 0.014, 14, true), POST = C.cylinder(0.008, 0.008, 0.1, 8, true);
  var FRAME = C.box(0.085, 0.1, 0.014), PLATE = C.box(0.062, 0.07, 0.004), SLIT = C.box(0.0035, 0.052, 0.0012);
  var RING = C.cylinder(0.044, 0.044, 0.018, 20, true), DISC = C.cylinder(0.035, 0.035, 0.006, 18, true), AXIS = C.box(0.062, 0.004, 0.002), NOTCH = C.box(0.012, 0.008, 0.002);
  var SPLIT = C.box(0.095, 0.095, 0.005), SPOST = C.cylinder(0.008, 0.008, 0.07, 8, true), SPLAT = C.box(0.03, 0.012, 0.03);
  M.add('opticsPlate', '光学元件架', '光学元件架：可装双缝（缝间距 d 可选）、偏振片（透振方向可旋转）或半透半反分光镜。必须与激光器、光屏共轴等高。', [0.12, 0.2, 0.1], function (d) {
    d = d || {}; var out = [], type = d.type || 'double-slit', ang = (d.angle || 0) * Math.PI / 180;
    out.push(it(BASE, [0, 0.007, 0], [50, 56, 62], { spec: 0.4 }));
    out.push(it(POST, [0, 0.06, 0], [150, 158, 164], { spec: 0.7 }));
    if (type === 'double-slit') {
      out.push(it(FRAME, [0, 0.132, 0], [50, 56, 62], { spec: 0.4 }));
      out.push(it(PLATE, [0, 0.132, 0.008], [30, 34, 38], {}));
      out.push(it(SLIT, [-0.007, 0.132, 0.011], [224, 246, 255], { emissive: 1.5 }));
      out.push(it(SLIT, [0.007, 0.132, 0.011], [224, 246, 255], { emissive: 1.5 }));
      out.push(it(NOTCH, [0, 0.185, 0.006], [228, 190, 74], {}));
    } else if (type === 'polarizer') {
      out.push(it(RING, [0, 0.132, 0], [166, 174, 180], { rot: [90, 0, 0], spec: 0.65 }));
      out.push(it(DISC, [0, 0.132, 0], [118, 198, 222], { rot: [90, 0, 0], alpha: 0.34, double: true, spec: 0.8 }));
      out.push(it(AXIS, [-Math.sin(ang) * 0, 0.132 + Math.cos(ang) * 0, 0.004], [252, 220, 108], { rot: [90, 0, 0] }));
      out.push(it(C.box(0.004, 0.062, 0.002), [0, 0.132, 0.005], [252, 220, 108], { rot: [0, 0, -ang], emissive: 1.2 }));
    } else {
      out.push(it(C.box(0.13, 0.016, 0.035), [0, 0.03, 0], [50, 56, 62], { spec: 0.4 }));
      out.push(it(SPLIT, [0, 0.11, 0], [166, 220, 230], { rot: [0, 45, 0], alpha: 0.36, double: true, spec: 0.85 }));
      out.push(it(C.box(0.004, 0.095, 0.002), [0, 0.11, 0.068], [224, 238, 244], { rot: [0, 45, 0], alpha: 0.6, double: true }));
    }
    return out;
  }, [0, 0.21, 0]);
})();
