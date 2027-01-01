
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.185, 0.012, 0.082), LABEL = C.box(0.082, 0.012, 0.002), STRIPE = C.box(0.05, 0.003, 0.0014);
  var BEND = C.cylinder(0.022, 0.022, 0.116, 16, false), ARM = C.cylinder(0.022, 0.022, 0.16, 16, false);
  var RIM = C.cylinder(0.024, 0.024, 0.005, 16, false), TICK = C.box(0.012, 0.0018, 0.0016);
  var LIQB = C.cylinder(0.0165, 0.0165, 0.114, 16, true), CAP = C.cylinder(0.0165, 0.0165, 0.002, 16, true);
  var PLUME = C.sphere(0.012, 8, 5), BUB_H = C.sphere(0.0044, 7, 4), BUB_O = C.sphere(0.0034, 6, 4);
  var BASE_LIQ = [204, 228, 237], PINK = [224, 58, 118], ARM_X = 0.058, Y_BEND = 0.033, Y_TOP = 0.198;
  M.add('uTube', 'U 形管（电解水 / 氢氧燃料电池）', 'U 形管：玻璃管底部相通，两侧管口插入石墨电极。注入 Na₂SO₄ 溶液并滴加酚酞后电解水，阴极附近溶液变红；断开电源把两极接电流计可构成氢氧燃料电池。', [0.21, 0.215, 0.09], function (d, t) {
    d = d || {}; var out = [], tm = M.sec(t), s, sx, m, k;
    var lv = M.clamp01(M.ramp(d, t, 'level', 0.95));
    var pl = M.clamp01(M.ramp(d, t, 'pinkLeft', 1.5));
    var pr = M.clamp01(M.ramp(d, t, 'pinkRight', 1.5));
    out.push(it(BASE, [0, 0.006, 0], [222, 225, 226], { spec: 0.35 }));
    out.push(it(LABEL, [0.018, 0.007, 0.0415], [236, 239, 240], { spec: 0.2 }));
    out.push(it(STRIPE, [-0.008, 0.007, 0.0426], [58, 98, 148], {}));
    out.push(it(BEND, [0, Y_BEND, 0], [188, 220, 232], { alpha: 0.22, double: true, spec: 0.8, rot: [0, 0, 90] }));
    for (s = -1; s <= 1; s += 2) {
      sx = s * ARM_X;
      out.push(it(ARM, [sx, 0.114, 0], [188, 220, 232], { alpha: 0.22, double: true, spec: 0.8 }));
      out.push(it(RIM, [sx, Y_TOP, 0], [212, 232, 240], { alpha: 0.52, double: true }));
      for (m = 0; m < 3; m++) out.push(it(TICK, [sx, 0.064 + m * 0.038, 0.0226], [232, 242, 244], { alpha: 0.72, double: true }));
    }
    if (lv > 0.03) {
      var lh = 0.128 * lv, top = Y_BEND + lh;
      out.push(it(LIQB, [0, Y_BEND, 0], M.mix(BASE_LIQ, PINK, Math.min(1, (pl + pr) * 0.18)), { alpha: 0.82, double: true, rot: [0, 0, 90] }));
      for (s = -1; s <= 1; s += 2) {
        sx = s * ARM_X;
        var p = s < 0 ? pl : pr, lc = M.mix(BASE_LIQ, PINK, p * 0.88);
        out.push(it(C.cylinder(0.0165, 0.0165, Math.max(0.01, lh), 16, true), [sx, Y_BEND + lh / 2, 0], lc, { alpha: 0.84, double: true }));
        out.push(it(CAP, [sx, top + 0.001, 0], [Math.min(255, lc[0] + 24), Math.min(255, lc[1] + 22), Math.min(255, lc[2] + 16)], { alpha: 0.62, double: true }));
        if (p > 0.06) {
          for (k = 0; k < 3; k++) {
            var bob = Math.sin(tm * 0.8 + k * 1.7) * 0.004;
            out.push(it(PLUME, [sx + Math.sin(tm * 0.5 + k) * 0.004, 0.045 + k * 0.02 + bob, k % 2 ? 0.004 : -0.004], PINK, { alpha: 0.24 * p, soft: true, decal: 3.2 }));
          }
        }
      }
      var giL = Math.max(0.4, Math.min(1.8, d.bubblesLeftIntensity || 1));
      if (d.bubblesLeft) {
        var nL = Math.round(8 * giL), spanL = Math.max(0.025, lh - 0.024);
        for (k = 0; k < nL; k++) {
          var frL = ((tm * (0.55 + 0.12 * giL) + k * 0.17) % 1), anL = k * 2.1 + tm * 0.8;
          out.push(it(BUB_H, [-ARM_X + Math.cos(anL) * 0.007, 0.045 + frL * spanL, Math.sin(anL) * 0.007], [234, 248, 246], { alpha: 0.82 - frL * 0.3, emissive: 1.12, decal: 3.26 }));
        }
      }
      var giR = Math.max(0.4, Math.min(1.8, d.bubblesRightIntensity || 0.7));
      if (d.bubblesRight) {
        var nR = Math.round(4.5 * giR), spanR = Math.max(0.025, lh - 0.024);
        for (k = 0; k < nR; k++) {
          var frR = ((tm * (0.5 + 0.1 * giR) + k * 0.23) % 1), anR = k * 2.4 + tm * 0.6;
          out.push(it(BUB_O, [ARM_X + Math.cos(anR) * 0.007, 0.045 + frR * spanR, Math.sin(anR) * 0.007], [236, 248, 248], { alpha: 0.8 - frR * 0.28, emissive: 1.08, decal: 3.26 }));
        }
      }
    }
    return out;
  }, [0, 0.235, 0]);
})();
