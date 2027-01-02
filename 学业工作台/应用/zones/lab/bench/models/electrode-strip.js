
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var WIDTHS = [0.052, 0.046, 0.04, 0.034], PLATES = WIDTHS.map(function (w) { return C.box(w, 0.17, 0.006); });
  var CLIP = C.box(0.02, 0.034, 0.014), WIRE = C.box(0.004, 0.06, 0.004);
  var NAIL = C.cylinder(0.0065, 0.008, 0.135, 8, true), HEAD = C.cylinder(0.015, 0.015, 0.005, 12, true);
  var NAIL_COATS = [0.022, 0.045, 0.062, 0.075].map(function (h) { return { h: h, mesh: C.cylinder(0.009, 0.0095, h, 8, true) }; });
  var PLATE_COATS = [0.03, 0.055, 0.082, 0.108].map(function (h) { return { h: h, mesh: C.box(0.054, h, 0.0075) }; });
  var DEPOS = [0.016, 0.03, 0.045].map(function (h) { return { h: h, mesh: C.box(0.054, h, 0.008) }; });
  function nearest(list, h) { var pick = list[0]; for (var i = 0; i < list.length; i++) if (Math.abs(list[i].h - h) < Math.abs(pick.h - h)) pick = list[i]; return pick; }
  var BUB = C.sphere(0.0042, 7, 4), PIT = C.sphere(0.0022, 5, 3), GRAIN = C.sphere(0.004, 6, 4);
  var GRAPHITE = C.cylinder(0.012, 0.014, 0.16, 10, true), GRAPHITE_CAP = C.cylinder(0.0145, 0.0145, 0.008, 10, true);
  var METAL = { zn: [170, 178, 180], cu: [190, 102, 58], fe: [106, 112, 118], ag: [206, 212, 214], c: [50, 52, 56] };
  M.add('electrodeStrip', '金属电极片', '金属电极：锌片、铜片、铁片或铁钉；石墨棒为深灰圆柱电极。原电池里较活泼金属作负极；电镀时待镀件作阴极、镀层金属作阳极。把电极拖到烧杯里即可插入溶液。', [0.09, 0.23, 0.08], function (d, t) {
    d = d || {}; var out = [], col = METAL[d.metal] || METAL.zn, tm = M.sec(t);
    if (d.kind === 'graphite') {
      out.push(it(GRAPHITE, [0, 0.086, 0], col, { spec: 0.28 }));
      out.push(it(GRAPHITE_CAP, [0, 0.168, 0], [66, 68, 72], { spec: 0.32 }));
    } else if (d.kind === 'nail') {
      out.push(it(NAIL, [0, 0.078, 0], col, { spec: 0.7 }));
      out.push(it(HEAD, [0, 0.148, 0], col, { spec: 0.75 }));
      if (d.coated) {
        var ncp = M.ease(M.prog(d, t, 'coated', 2.2));
        if (ncp > 0.02) {
          var pickN = nearest(NAIL_COATS, Math.max(0.012, 0.075 * ncp));
          out.push(it(pickN.mesh, [0, 0.008 + pickN.h / 2, 0], [192, 104, 60], { alpha: 0.35 + 0.63 * ncp, spec: 0.7 }));
          for (var ng = 0; ng < 4; ng++) { if (ncp < 0.35 + ng * 0.14) continue; out.push(it(GRAIN, [Math.cos(ng * 1.8 + 0.5) * 0.0095, 0.02 + ng * 0.016, Math.sin(ng * 1.8 + 0.5) * 0.008], [206, 118, 68], { alpha: 0.9, spec: 0.75 })); }
        }
      }
    } else {
      var dp = d.anodeDissolve ? M.ease(M.prog(d, t, 'dissolve', 2.4)) : 0;
      var pw = 0.052 - 0.018 * dp, pickIdx = 0;
      for (var wi = 0; wi < WIDTHS.length; wi++) if (Math.abs(WIDTHS[wi] - pw) < Math.abs(WIDTHS[pickIdx] - pw)) pickIdx = wi;
      out.push(it(PLATES[pickIdx], [0, 0.095, 0], col, { spec: 0.65 }));
      if (dp > 0.05) {
        for (var pt = 0; pt < 8; pt++) { if (dp < 0.18 + pt * 0.09) continue; var pa = pt * 1.57; out.push(it(PIT, [Math.cos(pa) * 0.014, 0.03 + (pt % 5) * 0.03, 0.0032], [84, 90, 96], { alpha: 0.8 })); }
      }
      if (d.coated) {
        var cp = M.ease(M.prog(d, t, 'coated', 2.2));
        if (cp > 0.02) {
          var pickC = nearest(PLATE_COATS, Math.max(0.014, 0.108 * cp));
          out.push(it(pickC.mesh, [0, 0.012 + pickC.h / 2, 0.001], [192, 104, 60], { alpha: 0.35 + 0.63 * cp, spec: 0.62 }));
          for (var cg = 0; cg < 6; cg++) { if (cp < 0.25 + cg * 0.11) continue; out.push(it(GRAIN, [((cg % 3) - 1) * 0.016, 0.02 + cg * 0.014, 0.004], [208, 120, 68], { alpha: 0.88, spec: 0.78 })); }
        }
      }
      if (d.deposit) {
        var epp = M.ease(M.prog(d, t, 'deposit', 2.6));
        if (epp > 0.02) {
          var pickD = nearest(DEPOS, Math.max(0.01, 0.045 * epp));
          out.push(it(pickD.mesh, [0, 0.012 + pickD.h / 2, 0.002], [184, 96, 56], { alpha: 0.35 + 0.62 * epp, spec: 0.35 }));
          for (var dg = 0; dg < 8; dg++) { if (epp < 0.1 + dg * 0.1) continue; out.push(it(GRAIN, [((dg % 4) - 1.5) * 0.011, 0.014 + (dg % 3) * 0.011, 0.0055], dg % 2 ? [198, 108, 62] : [170, 84, 48], { alpha: 0.9, spec: 0.3 })); }
        }
      }
    }
    out.push(it(CLIP, [0, 0.19, 0], [46, 52, 58], {}));
    out.push(it(WIRE, [0, 0.225, 0], Array.isArray(d.lead) ? d.lead : [32, 34, 38], {}));
    if (d.bubbles) {
      var gi = Math.max(0.7, Math.min(1.8, d.bubbleIntensity || 1)), bn = Math.round(5 * gi);
      for (var i = 0; i < bn; i++) {
        var fr = ((tm * (0.45 + 0.12 * gi) + i * 0.21) % 1);
        out.push(it(BUB, [((i % 5) - 2) * 0.01 + Math.cos(i + tm) * 0.003, 0.03 + fr * 0.11, 0.012 + (i % 2) * 0.004], [244, 250, 250], { alpha: 0.72 - fr * 0.3, emissive: 1.05 }));
      }
    }
    return out;
  }, [0, 0.25, 0]);
})();
