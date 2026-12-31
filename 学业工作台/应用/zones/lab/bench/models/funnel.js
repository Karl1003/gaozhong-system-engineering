(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var FUNNEL = G.lathe([[0.006, 0], [0.006, 0.082], [0.013, 0.09], [0.046, 0.158], [0.057, 0.166], [0.052, 0.168]], 18, { capBottom: true });
  var PAPER = G.lathe([[0.004, 0.02], [0.009, 0.035], [0.026, 0.10], [0.043, 0.152]], 16);
  var RING = G.torus(0.039, 0.0055, 20, 7);
  var BASE = C.box(0.12, 0.012, 0.125), ROD = C.cylinder(0.007, 0.007, 0.30, 8, true), ARM = C.box(0.088, 0.009, 0.013), BOSS = C.box(0.024, 0.026, 0.024);
  var GRAIN = C.sphere(0.0085, 7, 4), GRAIN2 = C.sphere(0.006, 6, 4);
  var BEAD = C.sphere(0.0038, 6, 4);
  M.add('funnel', '过滤装置', '过滤装置：铁架台铁圈托住漏斗，漏斗内滤纸紧贴内壁（一贴、二低、三靠）。用于分离不溶性固体和液体，滤渣留在滤纸上，滤液经漏斗颈流入下方烧杯。', [0.22, 0.42, 0.17], function (d) {
    d = d || {};
    var out = [], i, a;
    out.push(it(BASE, [-0.085, 0.006, 0], [58, 66, 72], { spec: 0.5 }));
    out.push(it(ROD, [-0.135, 0.155, 0], [104, 112, 118], { spec: 0.62 }));
    out.push(it(ARM, [-0.088, 0.235, 0], [96, 104, 110], { spec: 0.55 }));
    out.push(it(BOSS, [-0.135, 0.235, 0], [74, 82, 88], { spec: 0.55 }));
    out.push(it(RING, [0, 0.235, 0], [82, 90, 96], { spec: 0.55 }));
    out.push(it(FUNNEL, [0, 0.105, 0], [196, 224, 236], { alpha: 0.34, double: true, spec: 0.86 }));
    out.push(it(PAPER, [0, 0.105, 0], d.wet ? [222, 222, 212] : [240, 240, 232], { alpha: 0.94, double: true, spec: 0.25 }));
    if (d.residue) {
      var col = Array.isArray(d.residueColor) ? d.residueColor : [156, 132, 100];
      out.push(it(GRAIN, [0, 0.212, 0], col, { spec: 0.18 }));
      for (i = 0; i < 5; i++) { a = i * 1.257 + 0.4; out.push(it(GRAIN2, [Math.cos(a) * 0.009, 0.211 + (i % 2) * 0.004, Math.sin(a) * 0.009], i % 2 ? [142, 120, 92] : [172, 152, 120], {})); }
    }
    if (d.dripping) for (i = 0; i < 2; i++) out.push(it(BEAD, [0, 0.086 - i * 0.012, 0], [188, 224, 238], { alpha: 0.72, emissive: 0.15 }));
    return out;
  }, [0, 0.34, 0]);
})();
