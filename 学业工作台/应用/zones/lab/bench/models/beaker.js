
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var R = 0.075, H = 0.165, N = 18;
  var WALL = C.cylinder(R, R, H, N, false), BOT = C.cylinder(R, R, 0.006, N, true), RIM = C.cylinder(R, R, 0.006, N, false);
  var MARKS = C.box(0.018, 0.0022, 0.002);
  var SPOUT = C.box(0.02, 0.006, 0.016);
  var PRECIP_COL = { blue: [46, 112, 190], brown: [148, 72, 34], white: [238, 240, 238], green: [112, 156, 124], red: [176, 48, 42] };
  function col(v, fallback) { return Array.isArray(v) ? v : fallback; }
  M.add('beaker', '烧杯', '250 mL 硼硅玻璃烧杯：配制、混合、观察反应都在这里进行。可以直接拖到台面任意位置，也能接收试剂瓶倾倒、玻璃棒搅拌或电极插入。', [0.19, 0.19, 0.19], function (d, t) {
    d = d || {};
    var out = [], tm = M.sec(t), lift = Number(d.lift) || 0, lv = Math.max(0, Math.min(0.85, M.ramp(d, t, 'level', 0.9))), lr = 0.066, lh = 0.128 * lv;
    out.push(it(BOT, [0, 0.003, 0], [186, 218, 228], { alpha: 0.5, double: true, spec: 0.5 }));
    out.push(it(WALL, [0, H / 2 + 0.004, 0], [188, 220, 232], { alpha: 0.22, double: true, spec: 0.8 }));
    out.push(it(RIM, [0, H + 0.002, 0], [214, 234, 240], { alpha: 0.55, double: true }));
    out.push(it(SPOUT, [-R * 0.94, H - 0.002, 0], [206, 230, 238], { alpha: 0.55, double: true }));
    for (var m = 0; m < 3; m++) out.push(it(MARKS, [R * 0.62, 0.045 + m * 0.035, R * 0.76], [236, 244, 244], { alpha: 0.78, double: true }));
    if (lv > 0.02) {
      var lc = M.fade(d, t, 'liquid', [208, 231, 236], 1.2);
      var tp = 0;
      if (d.turbid) { tp = M.ease(M.prog(d, t, 'turbid', 1.8)); lc = M.mix(lc, col(d.turbidColor, [226, 228, 216]), tp * 0.78); }
      var lhNow = Math.max(0.008, lh);
      out.push(it(C.cylinder(lr, lr, lhNow, 16, true), [0, 0.006 + lhNow / 2, 0], lc, { alpha: d.colloid ? 0.72 : (d.turbid ? 0.9 : 0.78), double: true, emissive: d.glow ? 1.05 : undefined }));
      out.push(it(C.cylinder(lr, lr, 0.002, 16, true), [0, 0.006 + lhNow + 0.001, 0], [Math.min(255, lc[0] + 26), Math.min(255, lc[1] + 26), Math.min(255, lc[2] + 26)], { alpha: 0.55, double: true }));
      if (tp > 0.02 && tp < 1) {
        for (var tb = 0; tb < 4; tb++) { var ta = tb * 1.6 + tm * 0.3; out.push(it(C.sphere(0.016 + tb * 0.003, 7, 4), [Math.cos(ta) * 0.025, 0.02 + (tb % 2) * 0.035 + lhNow * 0.45, Math.sin(ta) * 0.025], col(d.turbidColor, [226, 228, 216]), { alpha: 0.16 * (1 - Math.abs(tp - 0.5)), soft: true })); }
      }
      if (d.swirlAt != null && tm - d.swirlAt >= 0 && tm - d.swirlAt < (d.swirlDur || 1.5)) {
        var sw = (tm - d.swirlAt) / (d.swirlDur || 1.5);
        for (var s2 = 0; s2 < 4; s2++) { var sa = sw * 9.5 + s2 * 1.57; out.push(it(C.sphere(0.02, 7, 4), [Math.cos(sa) * 0.034, 0.008 + lhNow, Math.sin(sa) * 0.034], [246, 252, 252], { alpha: 0.16 * Math.sin(Math.PI * sw), soft: true })); }
      }
      if (d.oil) {
        var op = M.ease(M.prog(d, t, 'oil', 2.6));
        if (d.oilFadeAt != null) op *= 1 - M.ease(M.prog(d, t, 'oilFade', 2.2));
        if (op > 0.02) {
          var oh = 0.002 + 0.013 * op;
          out.push(it(C.cylinder(lr * 0.97, lr * 0.97, oh, 16, true), [0, 0.006 + lhNow + oh / 2 + 0.001, 0], [244, 222, 150], { alpha: 0.72 + 0.18 * op, spec: 0.6 }));
          if (op > 0.12) out.push(it(C.cylinder(lr * 0.5, lr * 0.5, 0.004, 12, true), [0.026, 0.006 + lhNow + oh + 0.004, 0.018], [250, 234, 176], { alpha: 0.8 * op }));
          if (op < 0.98) {
            for (var od = 0; od < 4; od++) { var dy = ((tm * 0.45 + od * 0.25) % 1) * Math.max(0.02, lhNow - 0.01); out.push(it(C.sphere(0.005 + (od % 2) * 0.0015, 7, 4), [Math.cos(od * 1.8 + tm * 0.6) * 0.024, 0.012 + dy, Math.sin(od * 1.8 + tm * 0.6) * 0.024], [238, 206, 112], { alpha: 0.72 * Math.sin(Math.PI * op), spec: 0.7 })); }
          }
        }
      }
      if (d.colloid) {
        var cop = M.ease(M.prog(d, t, 'colloid', 2.0));
        if (cop > 0.02) {
          out.push(it(C.sphere(0.052, 10, 6), [0, 0.008 + lhNow * 0.56, 0], [164, 78, 38], { alpha: 0.16 * cop, soft: true }));
          for (var ci = 0; ci < 9; ci++) {
            var ca = ci * 1.7 + tm * 0.16, cr = 0.011 + (ci % 4) * 0.012;
            var cy = 0.016 + ((ci * 0.137 + tm * 0.006) % 1) * Math.max(0.018, lhNow - 0.018);
            out.push(it(C.sphere(0.002 + (ci % 3) * 0.0006, 5, 3), [Math.cos(ca) * cr, cy, Math.sin(ca) * cr], [214, 122, 66], { alpha: 0.38 * cop, soft: true }));
          }
        }
      }
    }
    if (d.warm && d.warmAt != null) {
      var wp = (tm - d.warmAt) / (d.warmDur || 2.4);
      if (wp >= 0 && wp < 1) {
        for (var w2 = 0; w2 < 3; w2++) { var wa = wp * 2.6 + w2 * 2.1; out.push(it(C.sphere(0.022 + wp * 0.01, 7, 4), [Math.cos(wa) * (R + 0.012), 0.03 + wp * 0.07 + w2 * 0.018, Math.sin(wa) * (R + 0.012)], [255, 208, 148], { alpha: 0.13 * (1 - wp), soft: true })); }
      }
    }
    if (d.precip) {
      var pp = M.ease(M.prog(d, t, 'precip', 1.9));
      var pc = M.fade(d, t, 'precip', PRECIP_COL[d.precip] || (Array.isArray(d.precip) ? d.precip : [236, 238, 238]), 1.4);
      if (pp > 0.02) {
        var ph = 0.004 + 0.009 * pp, pr = 0.022 + 0.036 * pp, pbr = 0.014 + 0.03 * pp;
        out.push(it(C.cylinder(pr, pbr, ph, 14, true), [0, 0.006 + ph / 2, 0], pc, { alpha: 0.9 + 0.08 * pp }));
        for (var k = 0; k < 8; k++) {
          var ka = k * 1.7 + 0.6, kr = 0.014 + (k % 3) * 0.014;
          var ky = pp < 0.99 ? 0.014 + (1 - pp) * (0.04 + (k % 4) * 0.016) : 0.012 + (k % 2) * 0.004;
          out.push(it(C.sphere(0.005 + (k % 2) * 0.0015, 7, 4), [Math.cos(ka) * kr, ky, Math.sin(ka) * kr], pc, { alpha: 0.55 + 0.38 * pp }));
        }
        if (pp < 0.85) out.push(it(C.sphere(0.02 + 0.01 * pp, 8, 4), [0.012 * Math.cos(tm), 0.028 + 0.02 * pp, 0.01 * Math.sin(tm)], pc, { alpha: 0.26 * (1 - pp), soft: true }));
      }
    }
    if (d.powder) {
      var pwp = M.ease(M.prog(d, t, 'powder', 1.2));
      if (pwp > 0.02) {
        var pcol = M.fade(d, t, 'powderColor', [238, 242, 242], 1.0);
        var pwh = 0.003 + 0.007 * pwp, pwr = 0.018 + 0.022 * pwp;
        out.push(it(C.cylinder(pwr, pwr - 0.005, pwh, 12, true), [0, 0.007 + pwh / 2, 0], pcol, { alpha: 0.92 }));
        for (var pk = 0; pk < 6; pk++) {
          if (pwp < 0.2 + pk * 0.13) continue;
          out.push(it(C.sphere(0.004, 6, 4), [Math.cos(pk * 1.9 + 0.4) * 0.021, 0.012 + (pk % 2) * 0.004, Math.sin(pk * 1.9 + 0.4) * 0.021], pcol, { alpha: 0.95 }));
        }
      }
    }
    if (d.gas) {
      var gdur = d.gasDur || 2.6;
      var gp = d.gasAt != null ? (tm - d.gasAt) / gdur : 0.3;
      if (gp < 1) {
        var ga = gp < 0 ? 0 : (gp < 0.12 ? gp / 0.12 : (gp > 0.72 ? Math.max(0, (1 - gp) / 0.28) : 1));
        var gi = Math.max(0.6, Math.min(1.8, d.gasIntensity || 1));
        var bn = Math.round(7 * gi);
        var bc = d.gasKind === 'cl2' ? [214, 228, 140] : [244, 250, 250];
        for (var b = 0; b < bn; b++) {
          var fr = ((tm * (0.42 + (b % 3) * 0.12) + b * 0.31) % 1);
          var ang = b * 2.3, rr = 0.018 + (b % 4) * 0.011;
          out.push(it(C.sphere((0.0045 + (b % 3) * 0.0015) * (0.7 + 0.3 * gi), 7, 4), [Math.cos(ang) * rr, 0.022 + fr * Math.max(0.05, lh - 0.02), Math.sin(ang) * rr], bc, { alpha: (0.8 - fr * 0.25) * ga, emissive: 1.05 }));
        }
      }
    }
    if (d.fume && d.fumeAt != null) {
      var fp = (tm - d.fumeAt) / (d.fumeDur || 4.4);
      if (fp >= 0 && fp < 1) {
        var fa = Math.sin(Math.PI * Math.min(1, fp + 0.12));
        for (var f2 = 0; f2 < 5; f2++) { var ff = (fp * 1.4 + f2 * 0.2) % 1; out.push(it(C.sphere(0.026 + ff * 0.022, 8, 4), [(f2 - 2) * 0.022 + Math.sin(tm * 0.7 + f2) * 0.012, 0.03 + lh + 0.025 + ff * 0.09, (f2 % 2) * 0.015], [190, 212, 96], { alpha: 0.24 * fa * (1 - ff * 0.6), soft: true })); }
      }
    }
    if (d.bubbles && !d.gas) {
      for (var q = 0; q < 4; q++) { var fq = ((tm * 0.35 + q * 0.27) % 1); out.push(it(C.sphere(0.0045, 6, 4), [Math.cos(q * 2.1) * 0.025, 0.02 + fq * Math.max(0.03, lh * 0.7), Math.sin(q * 2.1) * 0.025], [246, 250, 250], { alpha: 0.65, emissive: 1.0 })); }
    }
    if (d.steam) {
      for (var s = 0; s < 3; s++) { var fs = ((tm * 0.22 + s * 0.33) % 1); out.push(it(C.sphere(0.014 + fs * 0.01, 8, 4), [(s - 1) * 0.03, H + 0.02 + fs * 0.11, 0], [240, 246, 248], { alpha: 0.18 * (1 - fs), soft: true })); }
    }
    if (d.mist) {
      var mp = d.mistAt != null ? M.ease(M.prog(d, t, 'mist', d.mistDur || 1.2)) : 1;
      if (mp > 0.02) {
        for (var md = 0; md < 9; md++) {
          var ma = md * 1.37 + 0.35, mr = R * (0.60 + (md % 3) * 0.10), my = 0.070 + (md % 4) * 0.022;
          out.push(it(C.sphere(0.0042 + (md % 3) * 0.0016, 6, 4), [Math.cos(ma) * mr, my, Math.sin(ma) * mr], [228, 242, 248], { alpha: 0.56 * mp, spec: 0.92, decal: 3.08 }));
        }
        for (var mh = 0; mh < 3; mh++) {
          var mf = (tm * 0.16 + mh * 0.3) % 1;
          out.push(it(C.sphere(0.024 + mf * 0.010, 8, 4), [(mh - 1) * 0.022, H - 0.028 + mf * 0.02, (mh % 2) * 0.012], [238, 247, 250], { alpha: 0.10 * mp * (1 - mf * 0.5), soft: true, decal: 3.07 }));
        }
      }
    }
    if (lift) {
      out = out.map(function (o) { var p = o.pos.slice(); p[1] += lift; o.pos = p; return o; });
    }
    return out;
  }, [0, 0.21, 0]);
})();
