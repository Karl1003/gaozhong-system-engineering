
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var ROD = C.cylinder(0.0085, 0.0085, 0.16, 12, true);
  var TIP = C.sphere(0.0085, 8, 4);
  var CLIP = C.box(0.016, 0.03, 0.012), JAW = C.box(0.022, 0.008, 0.014), WIRE = C.cylinder(0.0026, 0.0026, 0.05, 6, true);
  var COATS = [0.028, 0.05, 0.07, 0.088].map(function (h) { return { h: h, mesh: C.cylinder(0.0093, 0.0096, h, 12, true) }; });
  function nearest(list, h) { var pick = list[0]; for (var i = 0; i < list.length; i++) if (Math.abs(list[i].h - h) < Math.abs(pick.h - h)) pick = list[i]; return pick; }
  var BUB = C.sphere(0.0042, 7, 4), GRAIN = C.sphere(0.0042, 6, 4);
  M.add('carbonRod', '石墨电极（碳棒）', '石墨电极（碳棒）：惰性电极，导电但不参与电极反应。电解时接电源正极作阳极（产生气泡），接电源负极作阴极（析出金属）。把碳棒拖入烧杯即可浸入溶液；顶端红、黑导线夹区分正负极。', [0.07, 0.25, 0.07], function (d, t) {
    d = d || {}; var out = [], tm = M.sec(t);
    out.push(it(ROD, [0, 0.086, 0], [39, 43, 48], { spec: 0.32 }));
    out.push(it(TIP, [0, 0.008, 0], [44, 48, 53], { spec: 0.28 }));
    for (var r = 0; r < 3; r++) out.push(it(C.box(0.011, 0.0012, 0.0012), [0.004, 0.035 + r * 0.045, 0.0084], [96, 102, 108], { alpha: 0.34 }));
    if (d.coated) {
      var cp = M.ease(M.prog(d, t, 'coated', 2.6));
      if (cp > 0.02) {
        var pickC = nearest(COATS, Math.max(0.014, 0.085 * cp));
        out.push(it(pickC.mesh, [0, 0.009 + pickC.h / 2, 0], [186, 94, 52], { alpha: 0.36 + 0.62 * cp, spec: 0.66 }));
        for (var cg = 0; cg < 8; cg++) {
          if (cp < 0.16 + cg * 0.1) continue;
          var ca = cg * 1.31, cr = 0.0082;
          out.push(it(GRAIN, [Math.cos(ca) * cr, 0.016 + (cg % 5) * 0.012, Math.sin(ca) * cr], cg % 2 ? [208, 112, 62] : [164, 78, 44], { alpha: 0.9, spec: 0.72 }));
        }
      }
    }
    if (d.bubbles) {
      var gi = Math.max(0.7, Math.min(1.8, d.bubbleIntensity || 1)), bn = Math.round(6 * gi), rise = d.bubbleRise || 0.105;
      for (var i = 0; i < bn; i++) {
        var fr = ((tm * (0.5 + 0.14 * gi) + i * 0.19) % 1), ba = i * 1.9 + tm * 0.7;
        out.push(it(BUB, [Math.cos(ba) * 0.013, 0.022 + fr * rise, Math.sin(ba) * 0.013], [232, 246, 224], { alpha: 0.76 - fr * 0.32, emissive: 1.08 }));
      }
    }
    out.push(it(CLIP, [0, 0.178, 0], [102, 108, 112], { spec: 0.75 }));
    out.push(it(JAW, [0, 0.166, 0], [58, 62, 66], { spec: 0.6 }));
    out.push(it(WIRE, [0.02, 0.196, 0], Array.isArray(d.lead) ? d.lead : [34, 36, 40], { spec: 0.35 }));
    var ry = Number(d.raiseY) || 0;
    if (ry) for (var oi = 0; oi < out.length; oi++) out[oi].pos = [out[oi].pos[0], out[oi].pos[1] + ry, out[oi].pos[2]];
    return out;
  }, [0, 0.23, 0]);
})();
