
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var FOOT = C.cylinder(0.034, 0.038, 0.004, 16, true);
  var BOWL = G.lathe([[0.020, 0.004], [0.050, 0.008], [0.068, 0.021], [0.072, 0.028]], 18);
  var INNER = G.lathe([[0.016, 0.008], [0.043, 0.012], [0.059, 0.022]], 16);
  var RIM = G.torus(0.068, 0.0034, 18, 6);
  var LIQ = C.cylinder(0.048, 0.044, 0.0055, 16, true), SHEEN = C.cylinder(0.039, 0.039, 0.0012, 14, true);
  var SPEC = C.sphere(0.0032, 6, 4), FLAME_OUT = G.lathe([[0.016, 0], [0.035, 0.026], [0.028, 0.062], [0.008, 0.094], [0, 0.103]], 12);
  var FLAME_IN = G.lathe([[0.008, 0.003], [0.019, 0.028], [0.011, 0.060], [0, 0.072]], 10);
  var GLOW = C.sphere(0.046, 10, 6), SPARK = C.sphere(0.0022, 5, 3);
  var PORCELAIN = [234, 230, 216], INCOL = [202, 194, 174];
  M.add('combustionDish', '燃烧皿（瓷）', '小瓷皿：盛放少量乙醇进行燃烧产物检验。点燃后产生淡蓝色火焰；在火焰上方罩干冷烧杯，内壁出现水雾证明生成水；把澄清石灰水滴入烧杯，变浑浊证明生成 CO₂。', [0.16, 0.13, 0.15], function (d, t) {
    d = d || {};
    var out = [], tm = M.sec(t), lit = !!d.lit, burned = !!d.burned;
    out.push(it(FOOT, [0, 0.002, 0], [216, 210, 194], { spec: 0.25 }));
    out.push(it(BOWL, [0, 0, 0], PORCELAIN, { spec: 0.45, double: true }));
    out.push(it(INNER, [0, 0.002, 0], INCOL, { spec: 0.22, double: true }));
    out.push(it(RIM, [0, 0.028, 0], [242, 238, 226], { spec: 0.5 }));
    if (!burned) {
      out.push(it(LIQ, [0, 0.017, 0], [210, 230, 236], { alpha: 0.62, double: true, spec: 0.9 }));
      out.push(it(SHEEN, [0.004, 0.0202, 0.008], [244, 250, 251], { alpha: 0.5, spec: 0.9 }));
    } else {
      out.push(it(SHEEN, [0.002, 0.016, 0.002], [196, 190, 174], { alpha: 0.3, spec: 0.1 }));
      for (var a = 0; a < 3; a++) out.push(it(SPEC, [Math.cos(a * 2.1 + 0.4) * 0.022, 0.0175, Math.sin(a * 2.1 + 0.4) * 0.018], [132, 124, 108], { alpha: 0.55, scale: 0.72 + a * 0.12, spec: 0.15 }));
    }
    out.push(it(SPEC, [-0.036, 0.022, 0.032], [250, 248, 242], { alpha: 0.6 }));
    out.push(it(SPEC, [0.040, 0.019, 0.030], [250, 248, 242], { alpha: 0.46 }));
    if (lit) {
      var fl = 0.92 + 0.08 * Math.sin(tm * 11.5);
      out.push(it(GLOW, [0, 0.055, 0], [112, 164, 255], { alpha: 0.12 * fl, soft: true, emissive: 1.15 }));
      out.push(it(FLAME_OUT, [0, 0.025, 0], [82, 146, 255], { alpha: 0.62, emissive: 1.7, double: true, spec: 0.2 }));
      out.push(it(FLAME_IN, [0, 0.028, 0], [188, 220, 255], { alpha: 0.72, emissive: 1.55, double: true, spec: 0.2 }));
      for (var s = 0; s < 2; s++) {
        var sf = (tm * 0.55 + s * 0.46) % 1;
        out.push(it(SPARK, [Math.sin(tm * 3 + s * 2.1) * 0.018, 0.13 + sf * 0.055, Math.cos(tm * 2 + s) * 0.012], [255, 210, 132], { alpha: 0.65 * (1 - sf), emissive: 1.2, soft: true }));
      }
    }
    return out;
  }, [0, 0.13, 0]);
})();
