
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var CONE = C.cylinder(0.078, 0.026, 0.10, 20, true), NECK = C.cylinder(0.022, 0.022, 0.055, 16, true), RIM = C.cylinder(0.028, 0.025, 0.008, 16, true);
  var LABEL = C.box(0.052, 0.03, 0.002), LINE = C.box(0.032, 0.0024, 0.0026);
  M.add('erlenmeyerFlask', '锥形瓶', '150 mL 锥形瓶：上窄下宽，振荡时液体不易溅出，是酸碱中和滴定的反应容器。瓶内盛 20.00 mL 待测盐酸，滴加 2 滴酚酞后逐滴加入 NaOH，观察溶液由无色变为浅粉红色。', [0.17, 0.17, 0.17], function (d) {
    d = d || {}; var out = [], glass = [192, 224, 236];
    var lv = Math.max(0, Math.min(1, d.level == null ? 0.35 : d.level));
    var liq = Array.isArray(d.liquidColor) ? d.liquidColor : [206, 230, 238];
    out.push(it(CONE, [0, 0.052, 0], glass, { alpha: 0.24, double: true, spec: 0.85 }));
    out.push(it(C.cylinder(0.074, 0.074, 0.008, 20, true), [0, 0.004, 0], glass, { alpha: 0.42, double: true, spec: 0.6 }));
    out.push(it(NECK, [0, 0.125, 0], glass, { alpha: 0.4, double: true, spec: 0.85 }));
    out.push(it(RIM, [0, 0.157, 0], glass, { alpha: 0.56, double: true, spec: 0.85 }));
    out.push(it(LABEL, [0, 0.044, 0.061], [240, 238, 224], { alpha: 0.95 }));
    out.push(it(LINE, [0, 0.05, 0.0625], [92, 102, 110], {}));
    out.push(it(LINE, [0, 0.041, 0.0625], [126, 134, 140], {}));
    var hl = 0.018 + lv * 0.042;
    if (hl > 0.012) {
      var rTop = 0.078 - 0.052 * (hl / 0.10) - 0.006;
      out.push(it(C.cylinder(0.071, Math.max(0.022, rTop), hl, 18, true), [0, 0.006 + hl / 2, 0], liq, { alpha: 0.8, double: true }));
      out.push(it(C.cylinder(Math.max(0.02, rTop), Math.max(0.02, rTop), 0.002, 18, true), [0, 0.006 + hl + 0.001, 0], [Math.min(255, liq[0] + 20), Math.min(255, liq[1] + 20), Math.min(255, liq[2] + 20)], { alpha: 0.62, double: true }));
    }
    if (d.drops) {
      for (var i = 0; i < 2; i++) out.push(it(C.sphere(0.0035, 6, 4), [-0.012 + i * 0.024, 0.022, 0.018], [242, 190, 204], { alpha: 0.8 }));
    }
    return out;
  }, [0, 0.185, 0]);
})();
