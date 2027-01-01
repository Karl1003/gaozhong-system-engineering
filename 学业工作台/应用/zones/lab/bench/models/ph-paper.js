
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var PLATE = C.box(0.101, 0.008, 0.12), TOP = C.box(0.093, 0.0016, 0.103);
  var STRIP = C.box(0.086, 0.0026, 0.028), RIDGE = C.box(0.076, 0.0012, 0.005), WET = C.box(0.027, 0.0014, 0.018), DROP = C.sphere(0.0045, 6, 4);
  var DRY = [236, 230, 186], WETBASE = [226, 224, 196], ALK = [48, 108, 178], ACID = [214, 82, 48];
  function stripColor(d, t, key, fallback) {
    if (!d[key]) return DRY.slice();
    var wet = M.mix(DRY, WETBASE, M.ease(M.prog(d, t, key, 0.8)));
    var col = Array.isArray(d[key + 'Color']) ? d[key + 'Color'] : fallback;
    return M.mix(wet, col, M.ease(M.prog(d, t, key, 1.3)));
  }
  function addSide(out, d, t, cx, rot, key, fallback) {
    var c = stripColor(d, t, key, fallback);
    out.push(it(PLATE, [cx, 0.004, 0], [236, 238, 236], { spec: 0.3 }));
    out.push(it(TOP, [cx, 0.0088, 0], [246, 247, 244], { spec: 0.35 }));
    out.push(it(STRIP, [cx, 0.0136, 0], c, { rot: [0, rot, 0], alpha: 0.97, spec: 0.12 }));
    out.push(it(RIDGE, [cx, 0.0151, -0.006], [Math.min(255, c[0] + 10), Math.min(255, c[1] + 10), Math.min(255, c[2] + 8)], { rot: [0, rot, 0], alpha: 0.45 }));
    if (d[key]) {
      var p = M.ease(M.prog(d, t, key, 1.3));
      out.push(it(WET, [cx, 0.0163, 0], c, { rot: [0, rot, 0], alpha: 0.34 * p }));
      out.push(it(DROP, [cx - 0.024, 0.0178, 0.003], [236, 244, 248], { alpha: 0.42 * p, spec: 0.9 }));
    }
  }
  M.add('phPaper', 'pH 试纸（广范）', '白色瓷点滴板上并排放着两条广范 pH 试纸：左侧滴加饱和 Na₂CO₃ 溶液（碱性，变蓝，pH≈11），右侧滴加 FeCl₃ 溶液（酸性，变红/橙，pH≈2）。', [0.23, 0.055, 0.14], function (d, t) {
    d = d || {};
    var out = [];
    addSide(out, d, t, -0.056, 0.03, 'a', ALK);
    addSide(out, d, t, 0.056, -0.03, 'b', ACID);
    return out;
  }, [0, 0.045, 0]);
})();
