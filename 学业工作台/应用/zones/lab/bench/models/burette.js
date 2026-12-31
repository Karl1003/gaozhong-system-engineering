
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var TUBE = C.cylinder(0.0115, 0.0115, 0.36, 14, true), FLARE = C.cylinder(0.014, 0.017, 0.016, 14, true);
  var RUBBER = C.cylinder(0.0095, 0.0085, 0.06, 10, true), BEAD = C.sphere(0.007, 8, 5);
  var TIP = C.cylinder(0.0035, 0.007, 0.06, 10, true), TAG = C.box(0.018, 0.03, 0.002);
  var TICK = C.box(0.007, 0.0014, 0.003), TICKL = C.box(0.012, 0.0018, 0.003);
  var DROP = C.sphere(0.0046, 10, 6), TAIL = C.cylinder(0.0011, 0.0016, 0.007, 6, true);
  function dropCol() { return [202, 230, 238]; }
  M.add('burette', '碱式滴定管', '50 mL 碱式滴定管：下端用橡胶管和玻璃珠控制流速，专门盛放碱性溶液（NaOH 会腐蚀酸式滴定管的玻璃活塞）。使用前要检查漏液、润洗、排气泡并调零；读数读到 0.01 mL，视线与凹液面最低处相平。', [0.055, 0.64, 0.055], function (d, t) {
    d = d || {}; var out = [], glass = [192, 224, 236], tt = t || 0;
    var rd = Math.max(0, Math.min(50, Number(d.reading) || 0));
    var menY = 0.60 - rd / 50 * 0.30, liqH = Math.max(0.012, menY - 0.27);
    out.push(it(TUBE, [0, 0.44, 0], glass, { alpha: 0.38, double: true, spec: 0.85 }));
    out.push(it(FLARE, [0, 0.628, 0], glass, { alpha: 0.5, double: true, spec: 0.85 }));
    out.push(it(C.cylinder(0.0085, 0.0085, liqH, 12, true), [0, 0.27 + liqH / 2, 0], Array.isArray(d.liquidColor) ? d.liquidColor : [172, 210, 216], { alpha: 0.62, double: true }));
    out.push(it(C.cylinder(0.0088, 0.0088, 0.0022, 12, true), [0, menY, 0], [214, 238, 242], { alpha: 0.76 }));
    for (var i = 0; i <= 10; i++) {
      var y = 0.30 + i * 0.03;
      out.push(it(i % 5 === 0 ? TICKL : TICK, [0.012, y, 0.007], [238, 246, 248], { alpha: 0.86 }));
    }
    out.push(it(TAG, [0.004, 0.535, 0.0105], [240, 238, 224], { alpha: 0.92 }));
    out.push(it(RUBBER, [0, 0.235, 0], [52, 56, 60], { spec: 0.25 }));
    out.push(it(BEAD, [0.008, 0.235, 0.009], [224, 236, 240], { alpha: 0.82, double: true, spec: 0.8 }));
    out.push(it(TIP, [0, 0.175, 0], glass, { alpha: 0.5, double: true, spec: 0.85 }));
    if (d.bubble) out.push(it(C.sphere(0.006, 8, 5), [0.003, 0.198, 0.003], [244, 250, 252], { alpha: 0.85 }));
    if (d.dripAt != null) {
      var dt = tt - d.dripAt, mode = d.dripMode || 'fast', col = dropCol();
      if (dt >= 0) {
        if (mode === 'half') {
          if (dt < 0.78) {
            var hp = dt / 0.78, hr = 0.0016 + 0.0036 * M.out(hp), wob = Math.sin(dt * 23) * 0.0009 * (1 - hp * 0.4);
            out.push(it(C.sphere(hr, 9, 6), [wob, 0.1425 - 0.0045 * hp, 0], col, { alpha: 0.72 + 0.18 * hp, spec: 0.95 }));
            out.push(it(TAIL, [wob, 0.1452, 0], col, { alpha: 0.55 }));
          } else if (dt < 1.3) {
            var wp = (dt - 0.78) / 0.52, ex = wp * wp;
            out.push(it(C.sphere(0.0052 * (1 - wp * 0.38), 9, 6), [0.011 * ex, 0.138 - 0.007 * wp, 0], col, { alpha: 0.86 * (1 - wp), spec: 0.9 }));
            out.push(it(C.cylinder(0.0012, 0.0016, 0.008 * (1 - wp), 6, true), [0.006 * ex, 0.143 - 0.003 * wp, 0], col, { alpha: 0.42 * (1 - wp) }));
          }
        } else {
          var count = Math.max(1, Math.min(8, Number(d.dripCount) || 1)), gap = 0.105, grow = 0.15, fall = 0.32;
          for (var di = 0; di < count; di++) {
            var s = dt - di * gap; if (s < 0) continue;
            if (s < grow) {
              var k = s / grow, r = 0.0017 + 0.0029 * M.out(k);
              out.push(it(C.sphere(r, 9, 6), [0, 0.1435 - 0.0035 * k, 0], col, { alpha: 0.72 + 0.2 * k, spec: 0.92 }));
            } else if (s < grow + fall) {
              var f = (s - grow) / fall, yy = 0.139 - (0.008 + 0.088 * f * f);
              out.push(it(DROP, [0, yy, 0], col, { alpha: 0.9, spec: 0.92 }));
              out.push(it(TAIL, [0, yy + 0.0085, 0], col, { alpha: 0.46 * (1 - f) }));
            } else if (s < grow + fall + 0.14) {
              var rp = (s - grow - fall) / 0.14;
              out.push(it(C.sphere(0.0042 * (1 - rp * 0.4), 8, 5), [0, 0.131, 0], col, { alpha: 0.3 * (1 - rp) }));
            }
          }
        }
      }
    }
    return out;
  }, [0, 0.66, 0]);
  M.screen('burette', function () {
    var out = [];
    for (var i = 0; i <= 10; i += 2) out.push({ pos: [0.0245, 0.30 + i * 0.03, 0.0105], size: 0.0115, minPx: 7.4, maxW: 0.034, text: String(50 - i * 5), color: [26, 54, 82], alpha: 0.95, align: 'left', glow: false, halo: 'rgba(247,251,252,0.92)' });
    return out;
  });
})();
