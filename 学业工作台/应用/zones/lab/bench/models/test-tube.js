
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BODY = C.cylinder(0.025, 0.025, 0.16, 14, true), BOT = C.sphere(0.025, 14, 7), RIM = C.cylinder(0.029, 0.027, 0.008, 14, true);
  var LIQ_BOT = C.sphere(0.02, 12, 6);
  var SEGS = [0.03, 0.06, 0.09, 0.12].map(function (h) { return { h: h, mesh: C.cylinder(0.019, 0.019, h, 12, true) }; });
  var MARK = C.box(0.014, 0.002, 0.002), GLOSS = C.box(0.006, 0.12, 0.003), DOT = C.sphere(0.005, 6, 4), BUB = C.sphere(0.0035, 6, 4), SED = C.cylinder(0.0215, 0.0175, 0.016, 12, true);
  var OILS = C.cylinder(0.0175, 0.0175, 0.0022, 12, true), OILD = C.sphere(0.0028, 6, 4);
  M.add('testTube', '试管', '玻璃试管：用于少量试剂的反应与比色（如浓度对化学平衡的影响）。可放在试管架上；加热时须用试管夹并先均匀预热，管口不能对着人。', [0.075, 0.23, 0.075], function (d, t) {
    d = d || {};
    var out = [], glass = [196, 226, 236], tm = M.sec(t), lvl = Math.max(0, Math.min(1, M.ramp(d, t, 'level', 0.8)));
    var liq = M.fade(d, t, 'liquid', [214, 128, 74], 1.1);
    if (d.turbid) { var tpMix = d.turbidAt != null ? M.ease(M.prog(d, t, 'turbid', d.turbidDur || 1.7)) : 1; liq = M.mix(liq, Array.isArray(d.turbidColor) ? d.turbidColor : [246, 236, 184], tpMix * 0.6); }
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
        var tt = tm;
        var tp = d.turbidAt != null ? Math.max(0, Math.min(1, (tt - d.turbidAt) / (d.turbidDur || 1.7))) : 1;
        var ease = 1 - (1 - tp) * (1 - tp);
        var tc = Array.isArray(d.turbidColor) ? d.turbidColor : [246, 236, 184];
        out.push(it(pick.mesh, [0, 0.027 + pick.h / 2, 0], tc, { alpha: 0.18 + 0.58 * ease }));
        out.push(it(C.cylinder(0.0175, 0.0175, Math.max(0.002, pick.h * 0.28 * ease), 12, true), [0, 0.027 + pick.h * 0.86, 0], [250, 244, 208], { alpha: 0.1 + 0.34 * ease }));
        var swirl = (1 - ease) * 0.03;
        for (var ti = 0; ti < 9; ti++) {
          var sa = ti * 1.7 + tt * (0.5 + ti * 0.05) * (1 - ease * 0.6);
          var sr = 0.006 + (ti % 3) * 0.004;
          var sy = 0.032 + ((ti / 9) * 0.82 + ease * 0.1 * (ti % 3)) * pick.h + (1 - ease) * Math.sin(tt * 2.4 + ti) * 0.006;
          var sc = ti % 3 === 0 ? [232, 204, 78] : [240, 222, 128];
          out.push(it(DOT, [Math.cos(sa) * (sr + swirl), Math.min(0.027 + pick.h * 0.94, sy), Math.sin(sa) * (sr + swirl)], sc, { alpha: 0.35 + 0.55 * ease }));
        }
        if (ease > 0.72) {
          for (var sd = 0; sd < 4; sd++) out.push(it(DOT, [Math.cos(sd * 1.9) * 0.008, 0.016 + (sd % 2) * 0.002, Math.sin(sd * 1.9) * 0.007], [226, 196, 72], { alpha: 0.8 }));
        }
      }
      if (d.oil) {
        var op = M.ease(M.prog(d, t, 'oil', 1.6));
        if (d.oilFadeAt != null) op *= 1 - M.ease(M.prog(d, t, 'oilFade', 2.2));
        if (op > 0.02) {
          var oy = 0.026 + pick.h * 0.95;
          out.push(it(OILS, [0, oy, 0], [236, 200, 108], { alpha: 0.6 * op, spec: 0.6, double: true }));
          for (var oi = 0; oi < 5; oi++) {
            var oa = oi * 1.26 + 0.3, orr = 0.004 + (oi % 2) * 0.004;
            out.push(it(OILD, [Math.cos(oa) * orr, oy + 0.0012 + (oi % 2) * 0.0008, Math.sin(oa) * orr], [244, 214, 128], { alpha: 0.78 * op, spec: 0.65 }));
          }
        }
      }
      if (d.swirlAt != null) {
        var sd2 = d.swirlDur || 1.5, sp2 = (tm - d.swirlAt) / sd2;
        if (sp2 >= 0 && sp2 < 1) {
          var sfade = 1 - sp2;
          for (var si = 0; si < 4; si++) {
            var ang = si * 1.57 + sp2 * 9.5;
            out.push(it(DOT, [Math.cos(ang) * 0.011, 0.03 + pick.h * 0.8 + Math.sin(sp2 * 6.28 + si) * 0.009, Math.sin(ang) * 0.011], [242, 248, 250], { alpha: 0.5 * sfade }));
          }
        }
      }
    }
    if (d.precip) {
      var pp = M.ease(M.prog(d, t, 'precip', 1.4));
      if (d.dissolveAt != null) pp *= 1 - M.ease(M.prog(d, t, 'dissolve', 1.8));
      var pc = M.fade(d, t, 'precip', [156, 84, 52], 1.2);
      if (pp > 0.02) {
        out.push(it(SED, [0, 0.014, 0], pc, { alpha: 0.3 + 0.6 * pp, spec: 0.12 }));
        if (pp < 0.98) {
          for (var pd = 0; pd < 6; pd++) { var pa = pd * 1.9 + tm * 0.4; out.push(it(DOT, [Math.cos(pa) * 0.009, 0.02 + (1 - pp) * (0.045 + (pd % 3) * 0.012), Math.sin(pa) * 0.009], pc, { alpha: 0.78 })); }
        } else {
          out.push(it(DOT, [0.006, 0.026, 0.004], pc, {}));
          out.push(it(DOT, [-0.008, 0.025, -0.003], pc, {}));
          out.push(it(DOT, [0.002, 0.028, -0.009], pc, {}));
        }
      }
    }
    if (d.gas) {
      var gasDur = d.gasDur || 2.8, gp = d.gasAt != null ? (tm - d.gasAt) / gasDur : 0.3;
      if (gp < 1) {
        var ga = gp < 0 ? 0 : (gp < 0.12 ? gp / 0.12 : (gp > 0.7 ? Math.max(0, (1 - gp) / 0.3) : 1));
        var gi = Math.max(0.6, Math.min(1.8, d.gasIntensity || 1)), gn = Math.round(4 * gi);
        for (var bi = 0; bi < gn; bi++) {
          var by = 0.04 + ((tm * (0.11 + (bi % 2) * 0.03) + bi * 0.04) % 0.125);
          out.push(it(BUB, [0.007 - (bi % 4) * 0.0045, by, bi % 2 ? 0.004 : -0.003], d.gasKind === 'cl2' ? [210, 226, 136] : [236, 244, 246], { alpha: 0.72 * ga }));
        }
      }
    }
    return out;
  }, [0, 0.225, 0]);
})();
