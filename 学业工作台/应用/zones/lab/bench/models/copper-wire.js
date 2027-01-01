
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var HANDLE = C.box(0.080, 0.007, 0.013), COLLAR = C.cylinder(0.008, 0.010, 0.014, 10, true);
  var STEM = C.cylinder(0.0024, 0.0024, 0.062, 8, true), COIL = G.torus(0.0105, 0.0021, 14, 6);
  var RING = C.sphere(0.0028, 6, 4), GLOW = C.sphere(0.026, 9, 5), WISP = C.sphere(0.010, 7, 4);
  var COPPER = [192, 106, 62], BLACK = [34, 35, 39];
  M.add('copperWire', '螺旋铜丝（带玻璃柄）', '螺旋铜丝：一端绕成螺旋状，装在玻璃柄上。在外焰灼烧时表面变黑（2Cu + O₂ = 2CuO），立即插入乙醇后由黑变红（CuO + CH₃CH₂OH → Cu + CH₃CHO + H₂O），可反复使用，铜丝作催化剂。', [0.24, 0.075, 0.09], function (d, t) {
    d = d || {};
    var out = [], tm = M.sec(t), lift = Number(d.raiseY) || 0, tm2 = tm;
    var ox = M.ramp(d, t, 'oxidized', 0.8);
    var met = M.mix(COPPER, BLACK, ox * 0.94);
    out.push(it(HANDLE, [-0.068, 0.029, 0], [206, 228, 236], { alpha: 0.55, double: true, spec: 0.85 }));
    out.push(it(COLLAR, [-0.024, 0.029, 0], [154, 160, 164], { spec: 0.85 }));
    out.push(it(STEM, [0.010, 0.029, 0], met, { spec: 0.8 }));
    for (var i = 0; i < 5; i++) {
      var cx = 0.040 + i * 0.0132;
      out.push(it(COIL, [cx, 0.029, 0], i % 2 ? met : M.mix(met, [216, 142, 92], 0.12), { spec: 0.82, double: true }));
    }
    out.push(it(RING, [0.112, 0.029, 0], met, { spec: 0.85 }));
    if (d.inFlame) {
      var pulse = 0.88 + 0.12 * Math.sin(tm2 * 9.0);
      out.push(it(GLOW, [0.070, 0.045, 0], [255, 156, 66], { alpha: 0.15 * pulse, soft: true, emissive: 1.1 }));
      out.push(it(GLOW, [0.070, 0.056, 0], [255, 200, 110], { alpha: 0.10 * pulse, soft: true, emissive: 1.2 }));
    }
    if (d.inTube && d.vapor) {
      for (var v = 0; v < 4; v++) {
        var vf = (tm2 * 0.45 + v * 0.24) % 1;
        out.push(it(WISP, [0.078 + Math.sin(v * 2.1 + tm2) * 0.008, 0.052 + vf * 0.055, (v % 2 ? 0.004 : -0.004)], [244, 248, 248], { alpha: 0.20 * (1 - vf), soft: true, decal: 3.22 }));
      }
      out.push(it(GLOW, [0.078, 0.045, 0], [255, 132, 88], { alpha: 0.08, soft: true, decal: 3.21 }));
    }
    if (lift) out = out.map(function (o) { var p = o.pos.slice(); p[1] += lift; o.pos = p; return o; });
    return out;
  }, [0, 0.09, 0]);
})();
