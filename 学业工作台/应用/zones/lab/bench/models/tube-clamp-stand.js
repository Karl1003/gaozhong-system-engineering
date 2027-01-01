
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var BASE = C.box(0.160, 0.012, 0.118), PAD = C.box(0.146, 0.004, 0.104), ROD = C.cylinder(0.0065, 0.0065, 0.40, 10, true);
  var BOSS = C.box(0.022, 0.026, 0.024), BOSSPIN = C.cylinder(0.007, 0.007, 0.020, 8, true);
  var ARM = C.box(0.172, 0.009, 0.010), SCREW = C.cylinder(0.0075, 0.0075, 0.026, 8, true), SCREWCAP = C.cylinder(0.011, 0.011, 0.008, 10, true);
  var RING = G.torus(0.0295, 0.0042, 16, 6), PADL = C.box(0.010, 0.022, 0.006), PADR = C.box(0.010, 0.022, 0.006);
  var STEEL = [74, 82, 90], DARK = [48, 54, 60], RUBBER = [56, 52, 50], HILITE = [124, 134, 142];
  M.add('tubeClampStand', '铁架台（试管夹）', '铁架台与试管夹：固定酯化反应管，使试管悬在酒精灯火焰上方加热。夹持部位在试管中上部，管口朝上并略向安全方向，不要对着人。', [0.22, 0.42, 0.15], function (d) {
    var out = [];
    out.push(it(BASE, [0, 0.006, 0], DARK, { spec: 0.35 }));
    out.push(it(PAD, [0, 0.014, 0], [38, 42, 48], { spec: 0.15 }));
    out.push(it(ROD, [-0.075, 0.214, 0], STEEL, { spec: 0.8 }));
    out.push(it(BOSS, [-0.075, 0.205, 0], DARK, { spec: 0.6 }));
    out.push(it(BOSSPIN, [-0.075, 0.205, 0.018], HILITE, { spec: 0.9 }));
    out.push(it(ARM, [0.015, 0.205, 0], STEEL, { spec: 0.75 }));
    out.push(it(SCREW, [0.105, 0.205, 0.030], HILITE, { spec: 0.85, rot: [90, 0, 0] }));
    out.push(it(SCREWCAP, [0.105, 0.205, 0.045], [190, 194, 196], { spec: 0.9, rot: [90, 0, 0] }));
    out.push(it(RING, [0.105, 0.205, 0], STEEL, { spec: 0.8 }));
    out.push(it(PADL, [0.075, 0.205, 0.020], RUBBER, { spec: 0.2 }));
    out.push(it(PADR, [0.075, 0.205, -0.020], RUBBER, { spec: 0.2 }));
    return out;
  }, [0, 0.245, 0]);
})();
