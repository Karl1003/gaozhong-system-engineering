
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BODY = C.cylinder(0.048, 0.044, 0.125, 16, true), WATER = C.cylinder(0.039, 0.039, 0.085, 14, true);
  var CAP = C.cylinder(0.03, 0.026, 0.022, 12, true), DROP = C.sphere(0.0085, 8, 5);
  function seg(out, a, b, col, opt) {
    var n = Math.max(2, Math.round(Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2])) / 0.011));
    for (var i = 0; i <= n; i++) { var k = i / n; out.push(it(DROP, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], col, opt)); }
  }
  M.add('washBottle', '洗瓶', '聚乙烯洗瓶：装蒸馏水时用于冲洗电极、器壁；装 75% 酒精时用于台面消毒。瓶口细弯管，挤压瓶身出水。', [0.13, 0.2, 0.12], function (d) {
    d = d || {}; var out = [], capC = d.alcohol ? [206, 140, 48] : [56, 122, 190], col = [206, 230, 238];
    out.push(it(BODY, [0, 0.068, 0], d.alcohol ? [220, 232, 224] : [206, 228, 236], { alpha: 0.56, double: true, spec: 0.6 }));
    out.push(it(WATER, [0, 0.058, 0], d.alcohol ? [226, 234, 244] : [196, 226, 238], { alpha: 0.55, double: true }));
    out.push(it(CAP, [0, 0.14, 0], capC, { spec: 0.4 }));
    var opt = { alpha: 0.82, double: true };
    seg(out, [0, 0.15, 0], [0, 0.192, 0], col, opt);
    seg(out, [0, 0.192, 0], [-0.055, 0.198, 0.025], col, opt);
    seg(out, [-0.055, 0.198, 0.025], [-0.105, 0.158, 0.04], col, opt);
    return out;
  }, [0, 0.22, 0]);
})();
