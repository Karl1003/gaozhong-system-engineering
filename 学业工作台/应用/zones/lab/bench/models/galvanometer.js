
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.19, 0.03, 0.14), CASE = C.box(0.175, 0.115, 0.055), FACE = C.box(0.13, 0.09, 0.003);
  var NEEDLE = C.box(0.004, 0.072, 0.002), PIVOT = C.sphere(0.009, 8, 5), TICK = C.box(0.003, 0.012, 0.002);
  var POST = C.cylinder(0.009, 0.009, 0.022, 8, true), LEAD = C.sphere(0.005, 6, 4);
  function deg(r) { return r * 180 / Math.PI; }
  function wire(out, a, b, col) {
    var n = 8; for (var i = 0; i <= n; i++) { var k = i / n; out.push(it(LEAD, [a[0] + (b[0] - a[0]) * k, a[1] + Math.sin(k * Math.PI) * 0.016, a[2] + (b[2] - a[2]) * k], col, {})); }
  }
  M.add('galvanometer', '灵敏电流计', '灵敏电流计：接线柱红正黑负，指针向电流流入方向偏转。指针不偏转说明没有闭合回路、两极材料相同或溶液不导电。', [0.21, 0.19, 0.18], function (d, t) {
    d = d || {}; var out = [], pv = [0, 0.058, 0.036];
    var target = Number(d.needle) || 0, from = d.needleFrom != null ? Number(d.needleFrom) : target;
    var np = M.prog(d, t, 'needle', d.needleDur || 1.15);
    var val = np <= 0 ? from : (np >= 1 ? target : from + (target - from) * (1 - Math.pow(1 - np, 2) * Math.cos(np * Math.PI * 3.2)));
    var ang = -val * Math.PI / 180;
    out.push(it(BASE, [0, 0.016, 0], [48, 56, 62], {}));
    out.push(it(CASE, [0, 0.088, 0], [62, 72, 78], { spec: 0.45 }));
    out.push(it(FACE, [0, 0.09, 0.029], [238, 238, 226], {}));
    for (var i = -4; i <= 4; i++) out.push(it(TICK, [i * 0.012, 0.118 - Math.abs(i) * 0.002, 0.0315], i === 0 ? [40, 46, 50] : [110, 114, 112], { rot: [0, 0, i * 4] }));
    out.push(it(NEEDLE, [pv[0] - Math.sin(ang) * 0.034, pv[1] + Math.cos(ang) * 0.034, 0.033], [190, 44, 36], { rot: [0, 0, deg(ang)] }));
    out.push(it(PIVOT, [pv[0], pv[1], 0.035], [34, 38, 42], {}));
    out.push(it(POST, [-0.06, 0.036, 0.055], [196, 52, 44], {}));
    out.push(it(POST, [0.06, 0.036, 0.055], [32, 34, 38], {}));
    wire(out, [-0.06, 0.05, 0.062], [-0.14, 0.02, 0.13], [190, 56, 48]);
    wire(out, [0.06, 0.05, 0.062], [0.14, 0.02, 0.13], [36, 38, 44]);
    return out;
  }, [0, 0.2, 0]);
  var RD = window.LabBenchReadout;
  if (RD) RD.def('galvanometer', {
    pos: [0, 0.037, 0.0290], gap: 0.013, size: 0.0115, maxW: 0.12, align: 'center', halo: 'rgba(8,24,21,0.72)',
    lines: [
      { fn: function (d, t) { return RD.read('galvanometer', d, t).text; }, color: function (d, t) { var v = RD.read('galvanometer', d, t).needle; return v > 0.5 ? RD.COLORS.hi : (v < -0.5 ? RD.COLORS.warn : RD.COLORS.dim); } },
      { fn: function () { return '灵敏电流计 · 零位居中'; }, size: 0.0065, maxW: 0.12, color: RD.COLORS.dim }
    ]
  });
})();
