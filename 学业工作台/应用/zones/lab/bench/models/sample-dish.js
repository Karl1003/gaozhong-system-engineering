
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var GLASS = C.cylinder(0.05, 0.052, 0.006, 16, true), SPECK = C.sphere(0.008, 7, 4), IODOT = C.sphere(0.0042, 6, 3);
  var MOUNDS = [[0.022, 0.01, 0.007], [0.03, 0.009, 0.012], [0.036, 0.008, 0.016]].map(function (p) { return { h: p[2], mesh: C.cylinder(p[0], p[1], p[2], 12, true) }; });
  M.add('sampleDish', '表面皿', '表面皿：盛放少量固体、叶片或菌液。取样后立即盖回或放回原处，不能用手直接接触药品。', [0.12, 0.08, 0.12], function (d, t) {
    d = d || {}; var out = [], c = Array.isArray(d.color) ? d.color : [236, 240, 238];
    out.push(it(GLASS, [0, 0.005, 0], [196, 224, 232], { alpha: 0.42, double: true, spec: 0.6 }));
    out.push(it(C.cylinder(0.051, 0.053, 0.003, 16, true), [0, 0.0085, 0], [214, 234, 240], { alpha: 0.42, double: true }));
    if (d.liquid) {
      var lvp = M.ease(M.prog(d, t, 'liquid', 1.0));
      out.push(it(C.cylinder(0.042, 0.042, 0.006, 14, true), [0, 0.012, 0], M.fade(d, t, 'liquidColor', c, 1.0), { alpha: 0.72 * (0.2 + 0.8 * lvp) }));
      if (d.iodine) {
        var ip = d.iodineAt != null ? M.ease(M.prog(d, t, 'iodine', d.iodineDur || 1.5)) : 1;
        if (ip > 0.02) {
          for (var ii = 0; ii < 7; ii++) {
            var ia = ii * 0.9 + 0.3, ir = 0.012 + (ii % 3) * 0.008;
            out.push(it(IODOT, [Math.cos(ia) * ir, 0.0152, Math.sin(ia) * ir], ii % 2 ? [18, 34, 106] : [26, 46, 126], { alpha: 0.55 * ip, scale: 0.8 + (ii % 3) * 0.25 }));
          }
        }
      }
    } else {
      var tk = d.taken ? M.ease(M.prog(d, t, 'taken', 0.9)) : 0;
      var amount = 1 - 0.62 * tk, pick = amount < 0.5 ? MOUNDS[0] : (amount < 0.8 ? MOUNDS[1] : MOUNDS[2]);
      out.push(it(pick.mesh, [0, 0.009 + pick.h / 2, 0], c, { alpha: 0.9 }));
      for (var i = 0; i < 4; i++) {
        if (tk > 0.2 + i * 0.18) continue;
        out.push(it(SPECK, [Math.cos(i * 1.57) * 0.032 * amount, 0.014, Math.sin(i * 1.57) * 0.028 * amount], c, {}));
      }
    }
    return out;
  }, [0, 0.1, 0]);
})();
