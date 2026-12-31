
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var FUNNEL = G.lathe([[0.006, 0], [0.006, 0.082], [0.013, 0.09], [0.046, 0.158], [0.057, 0.166], [0.052, 0.168]], 18, { capBottom: true });
  var PAPER = G.lathe([[0.004, 0.02], [0.009, 0.035], [0.026, 0.10], [0.043, 0.152]], 16);
  var RING = G.torus(0.039, 0.0055, 20, 7);
  var BASE = C.box(0.12, 0.012, 0.125), ROD = C.cylinder(0.007, 0.007, 0.30, 8, true), ARM = C.box(0.088, 0.009, 0.013), BOSS = C.box(0.024, 0.026, 0.024);
  var GRAIN = C.sphere(0.0085, 7, 4), GRAIN2 = C.sphere(0.006, 6, 4);
  var BEAD = C.sphere(0.0038, 6, 4);
  M.add('funnel', '过滤装置', '过滤装置：铁架台铁圈托住漏斗，漏斗内滤纸紧贴内壁（一贴、二低、三靠）。用于分离不溶性固体和液体，滤渣留在滤纸上，滤液经漏斗颈流入下方烧杯。', [0.22, 0.42, 0.17], function (d, t) {
    d = d || {};
    var out = [], tm = M.sec(t), i, a;
    out.push(it(BASE, [-0.085, 0.006, 0], [58, 66, 72], { spec: 0.5 }));
    out.push(it(ROD, [-0.135, 0.155, 0], [104, 112, 118], { spec: 0.62 }));
    out.push(it(ARM, [-0.088, 0.235, 0], [96, 104, 110], { spec: 0.55 }));
    out.push(it(BOSS, [-0.135, 0.235, 0], [74, 82, 88], { spec: 0.55 }));
    out.push(it(RING, [0, 0.235, 0], [82, 90, 96], { spec: 0.55 }));
    out.push(it(FUNNEL, [0, 0.105, 0], [196, 224, 236], { alpha: 0.34, double: true, spec: 0.86 }));
    var wp = d.wet ? M.ease(M.prog(d, t, 'wet', 1.4)) : 0;
    var paperCol = M.mix([240, 240, 232], [216, 219, 208], wp);
    out.push(it(PAPER, [0, 0.105, 0], paperCol, { alpha: 0.94, double: true, spec: 0.25 }));
    if (wp > 0.05 && wp < 0.95) {
      for (i = 0; i < 3; i++) { a = i * 2.1 + tm * 0.8; out.push(it(C.sphere(0.006, 6, 4), [Math.cos(a) * 0.012, 0.228 - wp * 0.006 + i * 0.004, Math.sin(a) * 0.012], [200, 224, 236], { alpha: 0.35 * Math.sin(Math.PI * wp), soft: true })); }
    }
    if (d.residue) {
      var rp = M.ease(M.prog(d, t, 'residue', 1.6));
      var col = M.fade(d, t, 'resColor', Array.isArray(d.residueColor) ? d.residueColor : [156, 132, 100], 1.2);
      if (rp > 0.04) {
        out.push(it(GRAIN, [0, 0.212 + (1 - rp) * 0.012, 0], col, { alpha: 0.3 + 0.66 * rp, spec: 0.18 }));
        for (i = 0; i < 7; i++) {
          if (rp < (i + 1) / 8.2) continue;
          a = i * 1.257 + 0.4;
          out.push(it(GRAIN2, [Math.cos(a) * (0.008 + (i % 2) * 0.003), 0.211 + (i % 2) * 0.004, Math.sin(a) * (0.008 + (i % 2) * 0.003)], i % 2 ? [142, 120, 92] : [172, 152, 120], { alpha: 0.55 + 0.42 * rp }));
        }
      }
    }
    var dripOn = d.dripping && (d.dripAt == null || tm - d.dripAt < (d.dripDur || 3.6));
    if (dripOn) {
      for (i = 0; i < 3; i++) {
        var f = ((tm * 1.55 + i * 0.36) % 1);
        out.push(it(BEAD, [0, 0.101 - f * 0.082, 0], [188, 224, 238], { alpha: f > 0.86 ? Math.max(0, (1 - f) / 0.14) * 0.8 : 0.78, emissive: 0.15 }));
      }
    }
    return out;
  }, [0, 0.34, 0]);
})();
