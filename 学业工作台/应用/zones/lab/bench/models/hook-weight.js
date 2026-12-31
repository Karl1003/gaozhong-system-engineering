
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var WGT = C.cylinder(0.022, 0.022, 0.013, 14, true), GROOVE = C.cylinder(0.023, 0.023, 0.003, 14, true), HOOK = C.box(0.006, 0.02, 0.006), EYE = C.cylinder(0.008, 0.008, 0.004, 10, true);
  M.add('hookWeight', '钩码（50 g）', '50 g 带钩码：挂在弹簧下端，每个钩码对弹簧的拉力 F = mg ≈ 0.49 N。挂码时轻挂轻放、逐个增加，不能超过弹簧的弹性限度。', [0.08, 0.1, 0.08], function (d) {
    d = d || {};
    var n = d.count == null ? 3 : d.count, out = [];
    for (var i = 0; i < n; i++) {
      var y = 0.008 + i * 0.016;
      out.push(it(WGT, [0, y, 0], [94, 102, 110], { spec: 0.65 }));
      out.push(it(GROOVE, [0, y, 0], [122, 130, 138], { spec: 0.5 }));
    }
    out.push(it(EYE, [0, 0.008 + (n - 1) * 0.016 + 0.006, 0], [170, 178, 184], { spec: 0.6 }));
    out.push(it(HOOK, [0, 0.008 + (n - 1) * 0.016 + 0.018, 0], [156, 164, 170], {}));
    return out;
  }, [0, 0.09, 0]);
})();
