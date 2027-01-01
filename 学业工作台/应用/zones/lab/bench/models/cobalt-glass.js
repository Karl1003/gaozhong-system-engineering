
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var PANE = C.box(0.135, 0.0036, 0.095), PANE_V = C.box(0.15, 0.125, 0.004);
  var FRAME_L = C.box(0.006, 0.006, 0.099), FRAME_S = C.box(0.139, 0.006, 0.006);
  var HANDLE = C.box(0.05, 0.007, 0.016), HANDLE_V = C.box(0.036, 0.09, 0.01);
  var FRAME_V_S = C.box(0.16, 0.006, 0.008), FRAME_V_L = C.box(0.006, 0.137, 0.008), SHINE_V = C.box(0.008, 0.102, 0.001);
  var BADGE = C.box(0.028, 0.006, 0.008), BADGE_V = C.box(0.05, 0.006, 0.008);
  M.add('cobaltGlass', '蓝色钴玻璃', '蓝色钴玻璃：能滤去钠焰发出的黄光，观察钾的焰色时必须透过蓝色钴玻璃，才能看到钾的紫色火焰（避免钠黄光掩盖钾紫光）。平时平放在台面上，观察钾时移到焰色灯前竖立。', [0.19, 0.19, 0.12], function (d, t) {
    d = d || {};
    var out = [];
    if (d.viewing) {
      out.push(it(PANE_V, [0, 0.158, 0], [32, 84, 206], { alpha: 0.36, double: true, spec: 0.88, decal: 3.45 }));
      out.push(it(FRAME_V_S, [0, 0.0955, 0], [106, 120, 138], { spec: 0.55, decal: 3.46 }));
      out.push(it(FRAME_V_S, [0, 0.2205, 0], [106, 120, 138], { spec: 0.55, decal: 3.46 }));
      out.push(it(FRAME_V_L, [-0.077, 0.158, 0], [96, 110, 128], { spec: 0.55, decal: 3.46 }));
      out.push(it(FRAME_V_L, [0.077, 0.158, 0], [96, 110, 128], { spec: 0.55, decal: 3.46 }));
      out.push(it(HANDLE_V, [0.096, 0.07, 0], [58, 76, 104], { spec: 0.45, decal: 3.46 }));
      out.push(it(SHINE_V, [-0.032, 0.16, 0.003], [162, 198, 255], { alpha: 0.17, rot: [0, 0, -0.32], decal: 3.462 }));
      out.push(it(BADGE_V, [-0.03, 0.226, 0], [146, 160, 178], { spec: 0.6, decal: 3.461 }));
    } else {
      out.push(it(PANE, [0, 0.006, 0], [40, 92, 208], { alpha: 0.56, double: true, spec: 0.82 }));
      out.push(it(FRAME_S, [0, 0.0038, -0.047], [100, 114, 132], { spec: 0.55 }));
      out.push(it(FRAME_S, [0, 0.0038, 0.047], [100, 114, 132], { spec: 0.55 }));
      out.push(it(FRAME_L, [-0.065, 0.0038, 0], [94, 108, 126], { spec: 0.55 }));
      out.push(it(FRAME_L, [0.065, 0.0038, 0], [94, 108, 126], { spec: 0.55 }));
      out.push(it(HANDLE, [0.094, 0.006, 0], [58, 76, 104], { spec: 0.45 }));
      out.push(it(C.box(0.085, 0.0008, 0.004), [-0.012, 0.0082, -0.024], [170, 204, 255], { alpha: 0.2 }));
      out.push(it(BADGE, [-0.03, 0.0055, 0.047], [132, 146, 164], { spec: 0.58 }));
    }
    return out;
  }, [0, 0.22, 0]);
})();
