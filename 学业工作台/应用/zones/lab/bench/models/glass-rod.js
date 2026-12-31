
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var ROD = C.cylinder(0.0065, 0.0065, 0.21, 8, true), TIP = C.sphere(0.007, 8, 5);
  var RING = C.cylinder(0.011, 0.011, 0.012, 10, true);
  M.add('glassRod', '玻璃棒', 'φ6 mm 玻璃棒：搅拌时不要碰撞杯壁和杯底，应沿杯壁轻轻圆周搅动。把玻璃棒拖到烧杯上即可搅拌；用后冲洗放回。', [0.2, 0.15, 0.08], function (d, t) {
    d = d || {};
    var out = [], col = [206, 232, 238], deg = 57.2958;
    var p = M.prog(d, t, 'stir', d.stirDur || 1.6), on = d.stirAt != null && p < 1;
    var env = on ? Math.sin(Math.PI * p) : 0, ph = p * Math.PI * 8;
    var dx = env * Math.cos(ph) * 0.016, dz = env * Math.sin(ph) * 0.016, ang = env * Math.sin(ph) * 0.17;
    var ca = Math.cos(ang), sa = Math.sin(ang), aDeg = ang * deg;
    function put(mesh, pos, c, o) {
      var ox = pos[0] - 0.084, oy = pos[1] - 0.002;
      var rx = 0.084 + ox * ca - oy * sa + dx, ry = 0.002 + ox * sa + oy * ca;
      var opt = {};
      if (o) for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) opt[k] = o[k];
      var r0 = opt.rot || [0, 0, 0];
      opt.rot = [r0[0], r0[1], (r0[2] || 0) + aDeg];
      out.push(it(mesh, [rx, ry, pos[2] + dz], c, opt));
    }
    put(ROD, [0.02, 0.082, 0], col, { rot: [0, 0, 38], alpha: 0.62, double: true, spec: 0.9 });
    put(TIP, [0.084, 0.002, 0], col, { alpha: 0.65, double: true });
    put(RING, [-0.044, 0.156, 0], [228, 242, 245], { rot: [0, 0, 38], alpha: 0.55, double: true });
    put(C.cylinder(0.0025, 0.0025, 0.185, 6, true), [0.017, 0.084, 0.005], [248, 252, 252], { rot: [0, 0, 38], alpha: 0.45, emissive: 1.3 });
    if (Array.isArray(d.tipColor)) {
      put(C.sphere(0.0085, 8, 5), [0.088, 0.002, 0.002], d.tipColor, { alpha: 0.9, spec: 0.5 });
      put(C.sphere(0.004, 6, 4), [0.093, 0.011, 0.004], d.tipColor, { alpha: 0.82 });
    }
    return out;
  }, [0, 0.19, 0]);
})();
