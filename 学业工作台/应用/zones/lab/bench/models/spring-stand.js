
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.28, 0.018, 0.16), ROD = C.cylinder(0.008, 0.008, 0.44, 10, true), CLAMP = C.box(0.15, 0.018, 0.032);
  var BOSS = C.box(0.03, 0.03, 0.03), ARM = C.box(0.11, 0.012, 0.02), HOOK = C.box(0.01, 0.022, 0.006);
  var SEG = C.box(0.026, 0.0045, 0.0045), POINTER = C.box(0.085, 0.004, 0.004), NEEDLE = C.box(0.012, 0.016, 0.005);
  var RULER = C.box(0.05, 0.32, 0.01), TICK = C.box(0.012, 0.003, 0.004), TICKL = C.box(0.022, 0.004, 0.004), WGT = C.cylinder(0.021, 0.021, 0.012, 12, true);
  var TOP_Y = 0.43, SPAN = 12;
  M.add('springStand', '弹簧悬挂架', '带刻度尺的弹簧悬挂架：未挂钩码时指针指在原长位置；逐个挂上 50 g 钩码，指针随弹簧伸长下移，从刻度尺读出伸长量 Δx。实验时不要超过弹簧的弹性限度。', [0.28, 0.5, 0.18], function (d) {
    d = d || {};
    var load = Math.max(0, Math.min(5, d.load == null ? 0 : d.load)), stretch = load * 0.02, L = 0.09 + stretch, bottomY = TOP_Y - L;
    var out = [], metal = [128, 138, 146], dark = [58, 64, 70];
    out.push(it(BASE, [0, 0.009, 0], dark, { spec: 0.3 }));
    out.push(it(ROD, [-0.105, 0.238, -0.03], metal, { spec: 0.75 }));
    out.push(it(BOSS, [-0.105, 0.43, -0.03], [76, 84, 92], {}));
    out.push(it(CLAMP, [-0.05, 0.452, -0.02], [88, 96, 104], { spec: 0.4 }));
    out.push(it(ARM, [-0.05, 0.438, -0.012], [96, 104, 112], {}));
    out.push(it(HOOK, [-0.07, 0.424, 0], metal, {}));
    for (var i = 0; i < SPAN; i++) {
      var cy = TOP_Y - (i + 0.5) * L / SPAN;
      out.push(it(SEG, [-0.07 + (i % 2 ? 0.006 : -0.006), cy, 0], i % 2 ? [168, 176, 184] : [150, 158, 166], { rot: [0, 0, i % 2 ? 38 : -38], spec: 0.5 }));
    }
    out.push(it(POINTER, [-0.035, bottomY, 0.012], [204, 66, 54], {}));
    out.push(it(NEEDLE, [-0.004, bottomY, 0.014], [204, 66, 54], { rot: [0, 0, 45] }));
    out.push(it(HOOK, [-0.07, bottomY - 0.012, 0], metal, {}));
    for (var k = 0; k < load; k++) out.push(it(WGT, [-0.07, bottomY - 0.032 - k * 0.015, 0], [92, 100, 108], { spec: 0.55 }));
    out.push(it(RULER, [0.005, 0.28, 0], [240, 242, 236], { spec: 0.15 }));
    for (var t = 0; t <= 18; t++) {
      var ty = 0.34 - t * 0.01;
      var long = t % 5 === 0;
      out.push(it(long ? TICKL : TICK, [-0.004, ty, 0.007], [62, 70, 78], {}));
    }
    return out;
  }, [0, 0.5, 0]);
})();
