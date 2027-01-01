
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var STOPPER = C.cylinder(0.025, 0.028, 0.026, 12, true);
  var BEAD = C.sphere(0.0032, 6, 4), WISP = C.sphere(0.011, 7, 4);
  var JOINT = C.sphere(0.0082, 8, 5), CACHE = {};
  function tube(len) {
    var k = len.toFixed(4);
    if (!CACHE[k]) CACHE[k] = C.cylinder(0.0082, 0.0082, len + 0.006, 10, true);
    return CACHE[k];
  }
  function seg(out, a, b, col, opt, noJoint) {
    var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (len < 1e-6) return;
    var ux = dx / len, uy = dy / len, uz = dz / len;
    var rx = Math.asin(Math.max(-1, Math.min(1, uz))) * 180 / Math.PI, rz = Math.atan2(-ux, uy) * 180 / Math.PI;
    var o = Object.assign({}, opt || {}); o.rot = [rx, 0, rz];
    out.push(it(tube(len), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], col, o));
    if (!noJoint) out.push(it(JOINT, b, col, opt));
  }
  M.add('esterDeliveryTube', '玻璃导管（带橡胶塞）', '带单孔橡胶塞的弯曲玻璃导管：塞在酯化反应管口，另一端伸到接收管饱和 Na₂CO₃ 溶液液面上方。导管口不能插入液面以下，以防加热时发生倒吸；管内有乙酸乙酯蒸气冷凝的小液滴。', [0.18, 0.08, 0.08], function (d, t) {
    d = d || {};
    var out = [], tm = M.sec(t), col = [204, 232, 240], opt = { alpha: 0.62, double: true, spec: 0.8 };
    if (!d.rig) {
      out.push(it(STOPPER, [0, 0.018, 0], [146, 62, 52], { spec: 0.35, rot: [90, 0, 0] }));
      var q = [[0, 0.018, 0.020], [0.020, 0.050, 0.020], [0.060, 0.064, 0.020], [0.128, 0.060, 0.020], [0.170, 0.044, 0.020], [0.186, 0.020, 0.020]];
      for (var i = 0; i < q.length - 1; i++) seg(out, q[i], q[i + 1], col, opt, i !== 1 && i !== 3);
      out.push(it(C.sphere(0.0062, 6, 4), [0.190, 0.014, 0.020], [184, 222, 234], { alpha: 0.55, double: true }));
      return out;
    }
    out.push(it(STOPPER, [0, 0.282, 0], [146, 62, 52], { spec: 0.4 }));
    var p0 = [0, 0.296, 0], p1 = [0, 0.350, 0], p2 = [0.060, 0.378, 0], p3 = [0.386, 0.378, 0], p4 = [0.450, 0.348, 0], p5 = [0.450, d.dip ? 0.060 : 0.228, 0];
    out.push(it(JOINT, p1, col, opt));
    seg(out, p0, p1, col, opt, true); seg(out, p1, p2, col, opt); seg(out, p2, p3, col, opt); seg(out, p3, p4, col, opt); seg(out, p4, p5, col, opt, true);
    if (d.flow) {
      for (var k = 0; k < 7; k++) {
        var u = (tm * 0.28 + k * 0.143) % 1;
        var x = 0.085 + u * 0.290;
        out.push(it(BEAD, [x, 0.376, 0], [226, 240, 242], { alpha: 0.78 * Math.sin(Math.PI * u), emissive: 1.02, spec: 0.9, decal: 3.2 }));
      }
      for (var w = 0; w < 3; w++) {
        var wf = (tm * 0.42 + w * 0.31) % 1;
        out.push(it(WISP, [Math.sin(tm + w) * 0.006, 0.300 + wf * 0.032, 0], [232, 246, 250], { alpha: 0.14 * (1 - wf), soft: true, decal: 3.2 }));
      }
    }
    if (d.dip) {
      out.push(it(BEAD, [0.450, 0.060, 0], [214, 232, 238], { alpha: 0.72, emissive: 1.02, spec: 0.9 }));
      out.push(it(BEAD, [0.450, 0.082, 0], [214, 232, 238], { alpha: 0.52, spec: 0.9 }));
    }
    return out;
  }, [0, 0.30, 0]);
})();
