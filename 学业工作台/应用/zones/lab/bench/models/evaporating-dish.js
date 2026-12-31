
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, G = window.LabBenchGeom, it = M.it;
  var BOWL = G.lathe([[0.026, 0], [0.05, 0.006], [0.067, 0.026], [0.076, 0.052], [0.072, 0.055]], 20, { capBottom: true });
  var LIQ = G.lathe([[0.02, 0], [0.043, 0.011], [0.061, 0.035]], 18);
  var SALT = C.cylinder(0.034, 0.024, 0.009, 16, true), CRYSTAL = C.sphere(0.006, 6, 4), CRYSTAL2 = C.sphere(0.0038, 5, 3);
  M.add('evaporatingDish', '蒸发皿', '瓷蒸发皿：用于蒸发浓缩溶液、结晶析出固体。加热时放在三脚架石棉网上用酒精灯外焰加热，用玻璃棒不断搅拌；出现较多固体时停止加热，利用余热蒸干。', [0.16, 0.09, 0.16], function (d, t) {
    d = d || {};
    var out = [], tm = M.sec(t), L = M.ramp(d, t, 'lift', 0.8), i, a;
    out.push(it(BOWL, [0, L, 0], [236, 238, 234], { alpha: 0.98, double: true, spec: 0.58 }));
    var solP = d.solution ? M.ease(M.prog(d, t, 'solution', 0.9)) : 1;
    var solOut = d.solid ? M.ease(M.prog(d, t, 'solid', 1.8)) : 0;
    var showSol = d.solution || (d.solid && d.solidAt != null);
    if (showSol && solP > 0.02) {
      var lc = M.fade(d, t, 'liquid', [206, 230, 238], 1.2);
      if (solP > 0.02 && solOut < 0.985) out.push(it(LIQ, [0, L + 0.005, 0], lc, { alpha: 0.64 * solP * (1 - 0.96 * solOut), double: true, spec: 0.7 }));
      var hp = d.heating ? M.ease(M.prog(d, t, 'heat', 1.2)) : 0;
      if (d.heating) {
        var bn = Math.round(2 + 5 * hp);
        for (i = 0; i < bn; i++) {
          a = i * 1.9;
          var bf = ((tm * (0.45 + 0.35 * hp) + i * 0.23) % 1);
          out.push(it(C.sphere(0.004 + (i % 2) * 0.0014, 6, 4), [Math.cos(a) * (0.014 + (i % 3) * 0.006), L + 0.014 + bf * 0.014, Math.sin(a) * (0.014 + (i % 3) * 0.006)], [246, 250, 250], { alpha: (0.72 - bf * 0.2) * hp, emissive: 1.0 }));
        }
        for (var q = 0; q < 3; q++) { a = q * 2.1 + tm * 0.5; out.push(it(C.sphere(0.011, 7, 4), [Math.cos(a) * 0.026, L + 0.031, Math.sin(a) * 0.026], [244, 250, 252], { alpha: 0.2 * hp, soft: true })); }
      }
    }
    if (d.solid) {
      var sp = M.ease(M.prog(d, t, 'solid', 1.8));
      if (sp > 0.02) {
        out.push(it(SALT, [0, L + 0.011, 0], [244, 246, 242], { alpha: 0.25 + 0.73 * sp, spec: 0.3 }));
        for (i = 0; i < 12; i++) {
          if (sp < (i + 1) / 12.5) continue;
          a = i * 1.7; var rr = 0.01 + (i % 3) * 0.009, liftC = (1 - M.clamp01(sp * 1.2 - i * 0.02)) * 0.008;
          out.push(it(i % 2 ? CRYSTAL : CRYSTAL2, [Math.cos(a) * rr, L + 0.018 + (i % 3) * 0.002 + liftC, Math.sin(a) * rr], [250, 251, 248], { spec: 0.5, alpha: 0.4 + 0.58 * Math.min(1, sp * 1.4) }));
        }
        if (sp > 0.9) for (i = 0; i < 4; i++) { a = i * 1.57 + 0.5; out.push(it(C.sphere(0.004, 5, 3), [Math.cos(a) * 0.016, L + 0.021, Math.sin(a) * 0.016], [255, 255, 252], { spec: 0.8, emissive: 0.15 })); }
      }
    }
    var sStr = 0;
    if (d.steam) sStr = 1;
    else if (d.steamFadeAt != null) { var sfp = (tm - d.steamFadeAt) / (d.steamFadeDur || 2.4); if (sfp >= 0 && sfp < 1) sStr = (1 - sfp) * (1 - sfp); }
    if (sStr > 0.02) {
      var n = d.steam ? 5 : 4;
      for (i = 0; i < n; i++) {
        var f = ((tm * (d.steam ? 0.42 : 0.3) + i * 0.21) % 1);
        out.push(it(C.sphere(0.015 + f * 0.016, 8, 4), [(i - 1.5) * 0.018, L + 0.072 + f * 0.16, Math.sin(i * 1.8) * 0.02], [240, 246, 248], { alpha: 0.24 * (1 - f) * sStr, soft: true }));
      }
    }
    return out;
  }, [0, 0.085, 0]);
})();
