
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var DOT = C.sphere(0.0085, 8, 5), STOPPER = C.cylinder(0.026, 0.03, 0.022, 12, true);
  function seg(out, a, b, col, opt) {
    var n = Math.max(3, Math.round(Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2])) / 0.012));
    for (var i = 0; i <= n; i++) { var k = i / n; out.push(it(DOT, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], col, opt)); }
  }
  M.add('deliveryTube', '玻璃导管', '将蒸馏烧瓶产生的蒸气导入接收烧杯。导管口必须位于饱和 Na₂CO₃ 溶液液面上方，不能插入液面以下，以防倒吸。', [0.02, 0.02, 0.02], function (d) {
    d = d || {}; var out = [], col = [204, 232, 240];
    var p0 = [-0.42, 0.395, -0.06], p1 = [-0.42, 0.46, -0.06], p2 = [-0.16, 0.46, -0.02], p3 = [0.18, 0.43, 0.06], p4 = [0.42, 0.38, 0.12], p5 = [0.42, d.dip ? 0.155 : 0.23, 0.12];
    out.push(it(STOPPER, [-0.42, 0.392, -0.06], [198, 68, 56], { spec: 0.4 }));
    var opt = { alpha: 0.62, double: true, spec: 0.8 };
    seg(out, p0, p1, col, opt); seg(out, p1, p2, col, opt); seg(out, p2, p3, col, opt); seg(out, p3, p4, col, opt); seg(out, p4, p5, col, opt);
    return out;
  }, [0, 0, 0]);
})();
