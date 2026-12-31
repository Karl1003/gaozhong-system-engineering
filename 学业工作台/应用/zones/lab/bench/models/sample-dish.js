
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var GLASS = C.cylinder(0.05, 0.052, 0.006, 16, true), MOUND = C.cylinder(0.036, 0.008, 0.016, 12, true), SPECK = C.sphere(0.008, 7, 4);
  M.add('sampleDish', '表面皿', '表面皿：盛放少量固体、叶片或菌液。取样后立即盖回或放回原处，不能用手直接接触药品。', [0.12, 0.08, 0.12], function (d) {
    d = d || {}; var out = [], c = Array.isArray(d.color) ? d.color : [236, 240, 238];
    out.push(it(GLASS, [0, 0.005, 0], [196, 224, 232], { alpha: 0.42, double: true, spec: 0.6 }));
    out.push(it(C.cylinder(0.051, 0.053, 0.003, 16, true), [0, 0.0085, 0], [214, 234, 240], { alpha: 0.42, double: true }));
    if (d.liquid) out.push(it(C.cylinder(0.042, 0.042, 0.006, 14, true), [0, 0.012, 0], c, { alpha: 0.72 }));
    else {
      out.push(it(MOUND, [0, 0.015, 0], c, {}));
      for (var i = 0; i < 4; i++) out.push(it(SPECK, [Math.cos(i * 1.57) * 0.032, 0.014, Math.sin(i * 1.57) * 0.028], c, {}));
    }
    return out;
  }, [0, 0.1, 0]);
})();
