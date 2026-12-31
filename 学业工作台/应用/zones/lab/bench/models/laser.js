
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BODY = C.cylinder(0.022, 0.022, 0.125, 14, true), HEAD = C.cylinder(0.012, 0.022, 0.02, 14, true), CAP = C.cylinder(0.024, 0.024, 0.012, 14, true);
  var POST = C.cylinder(0.009, 0.009, 0.06, 8, true), BASE = C.cylinder(0.042, 0.046, 0.014, 16, true), RING = C.cylinder(0.0235, 0.0235, 0.014, 14, true);
  var BEAM = C.box(1.04, 0.006, 0.006), CORE = C.box(1.04, 0.002, 0.002), GLOW = C.sphere(0.03, 8, 5);
  function beamCol(l) { if (l && l < 500) return [78, 130, 255]; if (l && l < 580) return [64, 238, 112]; return [255, 62, 50]; }
  M.add('laser', '半导体激光器', '半导体激光器：发射单色相干光，波长可选红光 632.8 nm 或绿光 532 nm。激光不可直射眼睛，光路中不要放置反光物。', [0.17, 0.13, 0.11], function (d) {
    d = d || {}; var out = [], bc = beamCol(d.lambda), r = d.lambda && d.lambda < 500 ? [78, 130, 255] : (d.lambda && d.lambda < 580 ? [64, 238, 112] : [255, 62, 50]);
    out.push(it(BASE, [0, 0.007, 0], [44, 50, 56], { spec: 0.45 }));
    out.push(it(POST, [0, 0.045, 0], [150, 158, 164], { spec: 0.7 }));
    out.push(it(BODY, [0, 0.082, 0], [42, 48, 54], { rot: [0, 0, 90], spec: 0.55 }));
    out.push(it(RING, [-0.03, 0.082, 0], r, { rot: [0, 0, 90] }));
    out.push(it(RING, [-0.058, 0.082, 0], [236, 236, 230], { rot: [0, 0, 90] }));
    out.push(it(CAP, [0.062, 0.082, 0], [30, 34, 40], { rot: [0, 0, 90] }));
    out.push(it(HEAD, [0.078, 0.082, 0], [70, 76, 82], { rot: [0, 0, -90], spec: 0.6 }));
    out.push(it(C.box(0.012, 0.006, 0.008), [-0.02, 0.106, 0], d.on ? [255, 96, 72] : [90, 50, 44], { emissive: d.on ? 1.6 : 0.4 }));
    if (d.on) {
      out.push(it(GLOW, [0.09, 0.082, 0], bc, { soft: true, alpha: 0.5 }));
      out.push(it(BEAM, [0.57, 0.082, 0], bc, { alpha: 0.3, emissive: 1.5, double: true }));
      out.push(it(CORE, [0.57, 0.082, 0], [255, 255, 255], { alpha: 0.55, emissive: 1.9 }));
    }
    return out;
  }, [0, 0.14, 0]);
})();
