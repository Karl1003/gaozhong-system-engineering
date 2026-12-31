
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BODY = C.sphere(0.063, 16, 10), NECK = C.cylinder(0.021, 0.021, 0.075, 12, false), RIM = C.cylinder(0.024, 0.024, 0.008, 12, false);
  var LIQ_SEGS = [0.02, 0.028, 0.036, 0.044, 0.05].map(function (h) { return { h: h, mesh: C.cylinder(0.049, 0.049, h, 14, true) }; }), PEBBLE = C.sphere(0.009, 7, 4);
  M.add('roundFlask', '圆底烧瓶', '圆底烧瓶：用于加热液体或作为乙酸乙酯制备的反应容器。加热前加入碎瓷片防暴沸；液体不超过容积的 1/3。', [0.16, 0.36, 0.16], function (d, t) {
    d = d || {}; var out = [], lift = d.lift == null ? 0.19 : M.ramp(d, t, 'lift', 0.8), cy = lift + 0.064, tm = M.sec(t);
    var glass = [192, 222, 232];
    out.push(it(BODY, [0, cy, 0], glass, { alpha: 0.28, double: true, spec: 0.85 }));
    out.push(it(NECK, [0, cy + 0.063 + 0.034, 0], glass, { alpha: 0.34, double: true, spec: 0.7 }));
    out.push(it(RIM, [0, cy + 0.063 + 0.075, 0], [214, 234, 240], { alpha: 0.55, double: true }));
    var lv = d.level == null ? 0 : Math.max(0, Math.min(1, M.ramp(d, t, 'level', 0.9)));
    if (lv > 0.02) {
      var lc = M.fade(d, t, 'liquid', [212, 232, 236], 1.4);
      var lh = 0.016 + lv * 0.034, ly = lift + 0.008 + lh / 2, pick = LIQ_SEGS[0];
      for (var li = 0; li < LIQ_SEGS.length; li++) if (Math.abs(LIQ_SEGS[li].h - lh) < Math.abs(pick.h - lh)) pick = LIQ_SEGS[li];
      out.push(it(pick.mesh, [0, lift + 0.008 + pick.h / 2, 0], lc, { alpha: 0.76, double: true }));
      out.push(it(C.cylinder(0.049, 0.049, 0.002, 14, true), [0, lift + 0.009 + pick.h, 0], [Math.min(255, lc[0] + 22), Math.min(255, lc[1] + 22), Math.min(255, lc[2] + 22)], { alpha: 0.55, double: true }));
      if (d.turbid) {
        var tp = M.ease(M.prog(d, t, 'turbid', 1.8));
        out.push(it(C.cylinder(0.047, 0.047, pick.h * 0.9, 14, true), [0, ly, 0], M.mix(lc, Array.isArray(d.turbidColor) ? d.turbidColor : [236, 228, 204], tp * 0.6), { alpha: 0.35 + 0.4 * tp }));
      }
    }
    if (d.chips) { for (var i = 0; i < 5; i++) { var a = i * 1.31; out.push(it(PEBBLE, [Math.cos(a) * 0.026, lift + 0.018, Math.sin(a) * 0.026], [238, 234, 222], {})); } }
    if (d.boiling) {
      var bp = d.boilAt != null ? M.clamp01((tm - d.boilAt) / (d.boilDur || 1.1)) : 1;
      var bn = Math.round(4 + 4 * bp), spd = 0.32 + 0.3 * bp;
      for (var b = 0; b < bn; b++) {
        var f = ((tm * spd) + b * 0.29) % 1;
        out.push(it(C.sphere(0.005 + (b % 2) * 0.0015, 7, 4), [Math.cos(b * 2.2) * 0.034, lift + 0.02 + f * 0.05, Math.sin(b * 2.2) * 0.034], [246, 250, 250], { alpha: (0.75 - f * 0.2) * bp, emissive: 1.05 }));
      }
      for (var j = 0; j < 3; j++) { var jf = ((tm * 0.9 + j * 0.33) % 1); out.push(it(C.sphere(0.003, 5, 3), [Math.cos(j * 2.4 + tm) * 0.03, lift + 0.046 + jf * 0.02, Math.sin(j * 2.4 + tm) * 0.03], [240, 248, 250], { alpha: 0.6 * (1 - jf) * bp })); }
    }
    var sStr = 0;
    if (d.steam) sStr = 1;
    else if (d.steamFadeAt != null) { var sfp = (tm - d.steamFadeAt) / (d.steamFadeDur || 2.2); if (sfp >= 0 && sfp < 1) sStr = (1 - sfp) * (1 - sfp); }
    if (sStr > 0.02) for (var s = 0; s < 4; s++) { var fs = ((tm * 0.25) + s * 0.27) % 1; out.push(it(C.sphere(0.013 + fs * 0.014, 8, 4), [(s - 1.5) * 0.024, cy + 0.13 + fs * 0.09, 0], [240, 246, 248], { soft: true, alpha: 0.22 * (1 - fs) * sStr })); }
    return out;
  }, [0, 0.38, 0]);
})();
