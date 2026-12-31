
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BODY = C.sphere(0.063, 16, 10), NECK = C.cylinder(0.021, 0.021, 0.075, 12, false), RIM = C.cylinder(0.024, 0.024, 0.008, 12, false);
  var LIQ = C.cylinder(0.049, 0.049, 0.034, 14, true), PEBBLE = C.sphere(0.009, 7, 4);
  M.add('roundFlask', '圆底烧瓶', '圆底烧瓶：用于加热液体或作为乙酸乙酯制备的反应容器。加热前加入碎瓷片防暴沸；液体不超过容积的 1/3。', [0.16, 0.36, 0.16], function (d, t) {
    d = d || {}; var out = [], lift = d.lift == null ? 0.19 : d.lift, cy = lift + 0.064, tt = t || 0;
    var glass = [192, 222, 232];
    out.push(it(BODY, [0, cy, 0], glass, { alpha: 0.28, double: true, spec: 0.85 }));
    out.push(it(NECK, [0, cy + 0.063 + 0.034, 0], glass, { alpha: 0.34, double: true, spec: 0.7 }));
    out.push(it(RIM, [0, cy + 0.063 + 0.075, 0], [214, 234, 240], { alpha: 0.55, double: true }));
    if (d.level) {
      var lc = Array.isArray(d.liquidColor) ? d.liquidColor : [212, 232, 236];
      out.push(it(LIQ, [0, lift + 0.026, 0], lc, { alpha: 0.76, double: true }));
      out.push(it(C.cylinder(0.049, 0.049, 0.002, 14, true), [0, lift + 0.044, 0], [Math.min(255, lc[0] + 22), Math.min(255, lc[1] + 22), Math.min(255, lc[2] + 22)], { alpha: 0.55, double: true }));
    }
    if (d.chips) { for (var i = 0; i < 5; i++) { var a = i * 1.31; out.push(it(PEBBLE, [Math.cos(a) * 0.026, lift + 0.018, Math.sin(a) * 0.026], [238, 234, 222], {})); } }
    if (d.boiling) {
      for (var b = 0; b < 7; b++) {
        var f = ((tt * 0.5) + b * 0.31) % 1;
        out.push(it(C.sphere(0.006, 7, 4), [Math.cos(b * 2.2) * 0.034, lift + 0.02 + f * 0.055, Math.sin(b * 2.2) * 0.034], [246, 250, 250], { alpha: 0.75 - f * 0.2, emissive: 1.05 }));
      }
    }
    if (d.steam) { for (var s = 0; s < 3; s++) { var fs = ((tt * 0.25) + s * 0.33) % 1; out.push(it(C.sphere(0.014 + fs * 0.012, 8, 4), [(s - 1) * 0.028, cy + 0.13 + fs * 0.08, 0], [240, 246, 248], { soft: true, alpha: 0.2 * (1 - fs) })); } }
    return out;
  }, [0, 0.38, 0]);
})();
