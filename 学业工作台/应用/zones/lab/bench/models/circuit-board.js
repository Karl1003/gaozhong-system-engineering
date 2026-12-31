
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BOARD = C.box(0.9, 0.012, 0.44), RIM = C.box(0.92, 0.006, 0.46), PLATE = C.box(0.86, 0.002, 0.4);
  var DOT = C.sphere(0.0036, 6, 3), FLOW = C.sphere(0.0075, 6, 4);
  M.add('circuitBoard', '电学底板与导线', '电学实验底板：所有元件按电路图位置摆好，导线沿底板走线。连线检查无误、开关断开时才开始接线，闭合开关后观察电表读数。', [0.5, 0.04, 0.24], function (d, t) {
    d = d || {}; var out = [], wires = d.wires || [], tt = t || 0;
    out.push(it(RIM, [0, 0.003, 0], [108, 116, 118], {}));
    out.push(it(BOARD, [0, 0.011, 0], [186, 192, 188], { spec: 0.25 }));
    out.push(it(PLATE, [0, 0.0185, 0], [160, 172, 168], {}));
    for (var w = 0; w < wires.length; w++) {
      var pts = wires[w].pts || [], col = wires[w].color || [214, 58, 48];
      var segs = [], total = 0;
      for (var i = 0; i < pts.length - 1; i++) { var dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1], len = Math.sqrt(dx * dx + dz * dz); segs.push({ x: pts[i][0], z: pts[i][1], dx: dx, dz: dz, len: len }); total += len; }
      for (var s = 0; s < segs.length; s++) {
        var sg = segs[s], n = Math.max(1, Math.ceil(sg.len / 0.007));
        for (var j = 0; j < n; j++) { var f = j / n; out.push(it(DOT, [sg.x + sg.dx * f, 0.024, sg.z + sg.dz * f], col, { spec: 0.4 })); }
      }
      if (d.flow && total > 0) {
        for (var k = 0; k < 4; k++) {
          var dist = ((tt * 0.16) + k * total / 4) % total, acc = 0;
          for (var q = 0; q < segs.length; q++) {
            if (dist <= acc + segs[q].len) { var ff = segs[q].len > 0 ? (dist - acc) / segs[q].len : 0; out.push(it(FLOW, [segs[q].x + segs[q].dx * ff, 0.027, segs[q].z + segs[q].dz * ff], [255, 224, 108], { emissive: 1.7 })); break; }
            acc += segs[q].len;
          }
        }
      }
    }
    return out;
  }, [0, 0.02, 0]);
})();
