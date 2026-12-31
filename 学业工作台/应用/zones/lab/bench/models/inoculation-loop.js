
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var HANDLE = C.cylinder(0.006, 0.005, 0.085, 8, true), STEM = C.cylinder(0.0028, 0.0028, 0.06, 6, true);
  var LOOP = C.cylinder(0.011, 0.011, 0.003, 12, true), LOOPRING = C.cylinder(0.012, 0.012, 0.004, 12, false), DROP = C.sphere(0.005, 8, 4);
  M.add('inoculationLoop', '接种环', '接种环：接种前后都要在酒精灯外焰上灼烧至红热，冷却后再蘸取菌液；在火焰旁接种，动作轻缓。', [0.18, 0.16, 0.07], function (d) {
    d = d || {}; var out = [], tip = d.glowing ? [255, 112, 44] : [182, 188, 192];
    out.push(it(HANDLE, [-0.036, 0.054, 0], [58, 86, 126], { rot: [0, 0, 52], spec: 0.35 }));
    out.push(it(STEM, [0.028, 0.112, 0], [180, 188, 192], { rot: [0, 0, 52], spec: 0.8 }));
    out.push(it(LOOP, [0.058, 0.14, 0], tip, { rot: [42, 0, 20], emissive: d.glowing ? 1.9 : undefined, spec: 0.85 }));
    out.push(it(LOOPRING, [0.058, 0.14, 0], tip, { rot: [42, 0, 20], emissive: d.glowing ? 1.7 : undefined, alpha: 0.6, double: true }));
    if (d.hasSample) out.push(it(DROP, [0.058, 0.142, 0.004], [232, 222, 160], { alpha: 0.85 }));
    if (d.glowing) out.push(it(C.sphere(0.04, 8, 5), [0.058, 0.14, 0], [255, 120, 48], { soft: true, alpha: 0.3 }));
    return out;
  }, [0, 0.17, 0]);
})();
