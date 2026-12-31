
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BASE = C.box(0.19, 0.05, 0.15), PANEL = C.box(0.165, 0.014, 0.105);
  var SCREEN = C.box(0.095, 0.006, 0.042), GLOW = C.box(0.084, 0.003, 0.031);
  var KEY1 = C.box(0.022, 0.006, 0.016), KEY2 = C.box(0.022, 0.006, 0.016), KEY3 = C.box(0.022, 0.006, 0.016);
  var ROD = C.cylinder(0.006, 0.006, 0.19, 8, true), FOOT = C.cylinder(0.018, 0.018, 0.012, 12, true), CLIP = C.box(0.022, 0.01, 0.03);
  M.add('phMeter', '台式 pH 计', 'pH 计主机：测量前先用 pH 4.00 标准缓冲液校准；每测一个样品都要用蒸馏水冲洗电极并用滤纸吸干（不能擦拭）。', [0.27, 0.2, 0.19], function (d) {
    d = d || {}; var out = [], glow = d.calibrated ? [36, 104, 82] : [30, 56, 62];
    out.push(it(BASE, [0, 0.027, 0], [222, 224, 218], { spec: 0.35 }));
    out.push(it(PANEL, [0, 0.052, 0.015], [236, 238, 232], { rot: [-16, 0, 0], spec: 0.3 }));
    out.push(it(SCREEN, [0, 0.062, 0.031], [18, 30, 34], { rot: [-16, 0, 0] }));
    out.push(it(GLOW, [0, 0.066, 0.034], glow, { rot: [-16, 0, 0], emissive: d.display ? 1.05 : 0.55 }));
    out.push(it(KEY1, [0.058, 0.064, 0.048], [64, 156, 124], { rot: [-16, 0, 0] }));
    out.push(it(KEY2, [0.058, 0.069, 0.022], [214, 170, 64], { rot: [-16, 0, 0] }));
    out.push(it(KEY3, [0.058, 0.074, -0.004], [92, 112, 124], { rot: [-16, 0, 0] }));
    out.push(it(FOOT, [0.118, 0.006, -0.052], [56, 64, 72], {}));
    out.push(it(ROD, [0.118, 0.098, -0.052], [126, 138, 146], { spec: 0.6 }));
    out.push(it(CLIP, [0.094, 0.16, -0.036], [54, 62, 68], { rot: [0, 0, -24] }));
    return out;
  }, [0, 0.22, 0]);
  M.screen('phMeter', function (d, t) {
    d = d || {};
    var raw = d.display == null || d.display === '' ? '--' : String(d.display);
    var txt = 'pH ' + raw, num = parseFloat(raw), from = parseFloat(d.displayFrom);
    if (isFinite(num) && isFinite(from) && raw !== String(d.displayFrom)) {
      var p = M.ease(M.prog(d, t, 'display', 0.65));
      txt = 'pH ' + (from + (num - from) * p).toFixed(2);
    }
    var col = d.calibrated ? [126, 255, 192] : [142, 182, 176];
    return { pos: [0, 0.0662, 0.0348], tiltX: -16, size: 0.021, maxW: 0.078, text: txt, color: col, align: 'center', glow: true };
  });
})();
