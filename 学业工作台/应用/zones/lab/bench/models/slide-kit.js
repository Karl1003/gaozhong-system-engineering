
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var SLIDE = C.box(0.15, 0.003, 0.055), FROST = C.box(0.028, 0.0034, 0.055), DROP = C.sphere(0.012, 10, 6);
  var FILM = C.box(0.046, 0.0025, 0.028), COVER = C.box(0.068, 0.0022, 0.046), SHINE = C.box(0.06, 0.0008, 0.004);
  var HOLDER = C.box(0.17, 0.012, 0.075);
  M.add('slideKit', '载玻片', '载玻片：中央滴一滴液体，放入少量材料并展平，再用镊子让盖玻片一侧先接触液滴、缓缓放下，避免气泡。', [0.18, 0.08, 0.09], function (d) {
    d = d || {}; var out = [], sc = Array.isArray(d.stainColor) ? d.stainColor : [214, 234, 238];
    out.push(it(HOLDER, [0, 0.006, 0], [80, 92, 100], { spec: 0.3 }));
    out.push(it(SLIDE, [0, 0.015, 0], [200, 230, 240], { alpha: 0.5, double: true, spec: 0.85 }));
    out.push(it(FROST, [-0.058, 0.0155, 0], [228, 238, 242], { alpha: 0.72, double: true }));
    if (d.liquid) out.push(it(DROP, [0.005, 0.021, 0], sc, { alpha: 0.72, double: true, spec: 0.6 }));
    if (d.sample) {
      var pc = Array.isArray(d.sampleColor) ? d.sampleColor : [186, 150, 184];
      if (d.flattened) out.push(it(FILM, [0.005, 0.0185, 0], pc, { alpha: 0.82, double: true }));
      else out.push(it(C.sphere(0.009, 8, 5), [0.005, 0.022, 0.002], pc, { alpha: 0.88 }));
    }
    if (d.covered) {
      out.push(it(COVER, [0.006, 0.0245, 0], [208, 236, 244], { alpha: 0.34, double: true, spec: 0.9 }));
      out.push(it(SHINE, [0.006, 0.0262, -0.008], [248, 252, 252], { alpha: 0.5, double: true }));
    }
    return out;
  }, [0, 0.085, 0]);
})();
