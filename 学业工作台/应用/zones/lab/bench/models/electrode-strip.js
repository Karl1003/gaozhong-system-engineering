
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var PLATE = C.box(0.052, 0.17, 0.006), CLIP = C.box(0.02, 0.034, 0.014), WIRE = C.box(0.004, 0.06, 0.004);
  var NAIL = C.cylinder(0.0065, 0.008, 0.135, 8, true), HEAD = C.cylinder(0.015, 0.015, 0.005, 12, true);
  var COAT = C.box(0.054, 0.108, 0.0075), BUB = C.sphere(0.0042, 7, 4), DEPOSIT = C.box(0.055, 0.03, 0.008);
  var METAL = { zn: [170, 178, 180], cu: [190, 102, 58], fe: [106, 112, 118], ag: [206, 212, 214] };
  M.add('electrodeStrip', '金属电极片', '金属电极：锌片、铜片、铁片或铁钉。原电池里较活泼金属作负极；电镀时待镀件作阴极、镀层金属作阳极。把电极片拖到烧杯里即可插入溶液。', [0.09, 0.23, 0.08], function (d, t) {
    d = d || {}; var out = [], col = METAL[d.metal] || METAL.zn, tt = t || 0, y0 = 0;
    if (d.kind === 'nail') {
      out.push(it(NAIL, [0, 0.078, 0], col, { spec: 0.7 }));
      out.push(it(HEAD, [0, 0.148, 0], col, { spec: 0.75 }));
      if (d.coated) out.push(it(C.cylinder(0.009, 0.0095, 0.075, 8, true), [0, 0.045, 0], [192, 104, 60], { spec: 0.7 }));
    } else {
      out.push(it(PLATE, [0, 0.095, 0], col, { spec: 0.65 }));
      if (d.coated) out.push(it(COAT, [0, 0.066, 0.001], [192, 104, 60], { spec: 0.6 }));
      if (d.deposit) out.push(it(DEPOSIT, [0, 0.03, 0.002], [48, 54, 58], {}));
    }
    out.push(it(CLIP, [0, 0.19, 0], [46, 52, 58], {}));
    out.push(it(WIRE, [0, 0.225, 0], Array.isArray(d.lead) ? d.lead : [32, 34, 38], {}));
    if (d.bubbles) {
      for (var i = 0; i < 5; i++) {
        var fr = ((tt * 0.55 + i * 0.23) % 1);
        out.push(it(BUB, [(i - 2) * 0.01, 0.03 + fr * 0.11, 0.012], [244, 250, 250], { alpha: 0.7 - fr * 0.3, emissive: 1.05 }));
      }
    }
    return out;
  }, [0, 0.25, 0]);
})();
