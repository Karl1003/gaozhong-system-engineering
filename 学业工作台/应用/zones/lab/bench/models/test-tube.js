
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BODY = C.cylinder(0.025, 0.025, 0.16, 14, true), BOT = C.sphere(0.025, 14, 7), RIM = C.cylinder(0.029, 0.027, 0.008, 14, true);
  var LIQ_BOT = C.sphere(0.02, 12, 6);
  var SEGS = [0.03, 0.06, 0.09, 0.12].map(function (h) { return { h: h, mesh: C.cylinder(0.019, 0.019, h, 12, true) }; });
  var MARK = C.box(0.014, 0.002, 0.002), GLOSS = C.box(0.006, 0.12, 0.003), DOT = C.sphere(0.005, 6, 4), BUB = C.sphere(0.0035, 6, 4);
  M.add('testTube', '试管', '玻璃试管：用于少量试剂的反应与比色（如浓度对化学平衡的影响）。可放在试管架上；加热时须用试管夹并先均匀预热，管口不能对着人。', [0.075, 0.23, 0.075], function (d, t) {
    d = d || {};
    var out = [], glass = [196, 226, 236], lvl = Math.max(0, Math.min(1, d.level == null ? 0.4 : d.level));
    var liq = Array.isArray(d.liquidColor) ? d.liquidColor : [214, 128, 74];
    out.push(it(BOT, [0, 0.025, 0], glass, { alpha: 0.42, double: true, spec: 0.85 }));
    out.push(it(BODY, [0, 0.105, 0], glass, { alpha: 0.36, double: true, spec: 0.85 }));
    out.push(it(RIM, [0, 0.189, 0], glass, { alpha: 0.55, double: true, spec: 0.85 }));
    out.push(it(GLOSS, [-0.014, 0.11, 0.017], [242, 250, 252], { alpha: 0.35 }));
    out.push(it(MARK, [0.021, 0.14, 0.012], [244, 248, 250], {}));
    out.push(it(MARK, [0.021, 0.12, 0.012], [244, 248, 250], {}));
    if (lvl > 0.01) {
      var used = Math.pow(lvl, 0.72) * 0.12, pick = SEGS[0];
      for (var i = 0; i < SEGS.length; i++) if (Math.abs(SEGS[i].h - used) < Math.abs(pick.h - used)) pick = SEGS[i];
      out.push(it(LIQ_BOT, [0, 0.025, 0], liq, { alpha: 0.86 }));
      out.push(it(pick.mesh, [0, 0.026 + pick.h / 2, 0], liq, { alpha: 0.84 }));
      if (d.turbid) {
        out.push(it(pick.mesh, [0, 0.027 + pick.h / 2, 0], Array.isArray(d.turbidColor) ? d.turbidColor : [246, 236, 184], { alpha: 0.76 }));
        for (var ti = 0; ti < 5; ti++) out.push(it(DOT, [Math.sin(ti * 2.1) * 0.008, 0.032 + ti * 0.011, Math.cos(ti * 1.7) * 0.007], [232, 208, 86], { alpha: 0.9 }));
      }
    }
    if (d.precip) {
      var pc = Array.isArray(d.precip) ? d.precip : [156, 84, 52];
      out.push(it(DOT, [0.006, 0.018, 0.004], pc, {}));
      out.push(it(DOT, [-0.008, 0.017, -0.003], pc, {}));
      out.push(it(DOT, [0.002, 0.02, -0.009], pc, {}));
    }
    if (d.gas) {
      var tt = t || 0;
      for (var bi = 0; bi < 3; bi++) {
        var by = 0.055 + ((tt * 0.085 + bi * 0.04) % 0.115);
        out.push(it(BUB, [0.006 - bi * 0.006, by, bi === 1 ? 0.004 : -0.003], [236, 244, 246], { alpha: 0.72 }));
      }
    }
    return out;
  }, [0, 0.225, 0]);
})();
