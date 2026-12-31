
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.15, 0.022, 0.12), HOUSE = C.box(0.14, 0.095, 0.105), APER = C.box(0.065, 0.06, 0.004), HOOD = C.box(0.1, 0.012, 0.07);
  var LENS = C.cylinder(0.03, 0.03, 0.012, 14, true), KNOB = C.cylinder(0.016, 0.019, 0.016, 12, true), LED = C.sphere(0.007, 8, 5);
  var BEAM = C.box(0.5, 0.02, 0.02), CORE = C.box(0.5, 0.008, 0.008);
  function wlColor(l) { l = l || 500; if (l < 435) return [152, 98, 255]; if (l < 480) return [82, 132, 255]; if (l < 500) return [80, 214, 226]; if (l < 565) return [84, 230, 118]; if (l < 590) return [248, 224, 74]; if (l < 625) return [255, 156, 60]; return [255, 72, 54]; }
  M.add('lightSource', '单色光源', '光电效应实验用单色光源：转动波长旋钮可在 380–650 nm 之间连续选择单色光，照射光电管阴极。能量 E=hc/λ，波长越短、光子能量越大。', [0.18, 0.15, 0.14], function (d) {
    d = d || {}; var out = [], col = wlColor(d.lambda), on = !!d.on;
    out.push(it(BASE, [0, 0.012, 0], [44, 50, 56], { spec: 0.4 }));
    out.push(it(HOUSE, [0, 0.07, 0], [64, 72, 80], { spec: 0.45 }));
    out.push(it(HOOD, [0, 0.123, 0.01], [50, 56, 64], {}));
    out.push(it(APER, [0, 0.07, 0.053], on ? col : [28, 34, 40], { emissive: on ? 1.7 : undefined }));
    out.push(it(LENS, [0, 0.07, 0.059], [206, 230, 240], { rot: [90, 0, 0], alpha: 0.4, double: true }));
    out.push(it(KNOB, [0.0, 0.14, -0.01], [184, 190, 196], { spec: 0.5 }));
    out.push(it(LED, [-0.055, 0.122, 0.04], on ? [96, 238, 132] : [70, 48, 44], { emissive: on ? 1.5 : 0.4 }));
    if (on) {
      out.push(it(BEAM, [0.33, 0.07, 0], col, { alpha: 0.26, emissive: 1.3, double: true }));
      out.push(it(CORE, [0.33, 0.07, 0], col, { alpha: 0.5, emissive: 1.6, double: true }));
    }
    return out;
  }, [0, 0.16, 0]);
})();
