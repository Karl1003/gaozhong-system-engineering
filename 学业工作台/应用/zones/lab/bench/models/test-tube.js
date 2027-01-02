
(function () {
  'use strict';
  var M = window.LabBenchModels, C = window.FullLab3DCore, it = M.it;
  var BODY = C.cylinder(0.025, 0.025, 0.16, 14, true), BOT = C.sphere(0.025, 14, 7), RIM = C.cylinder(0.029, 0.027, 0.008, 14, true);
  var LIQ_BOT = C.sphere(0.02, 12, 6);
  var SEGS = [0.03, 0.06, 0.09, 0.12].map(function (h) { return { h: h, mesh: C.cylinder(0.019, 0.019, h, 12, true) }; });
  var MARK = C.box(0.014, 0.002, 0.002), GLOSS = C.box(0.006, 0.12, 0.003), DOT = C.sphere(0.005, 6, 4), BUB = C.sphere(0.0035, 6, 4), SED = C.cylinder(0.0215, 0.0175, 0.016, 12, true);
  var OILS = C.cylinder(0.0175, 0.0175, 0.0022, 12, true), OILD = C.sphere(0.0028, 6, 4);
  var FOAM = C.cylinder(0.018, 0.019, 0.0065, 12, true), FOAMB = C.sphere(0.0058, 6, 4), PDOT = C.sphere(0.0028, 6, 4), PWDSED = C.cylinder(0.0205, 0.0185, 0.015, 12, true);
  var CHIP = C.box(0.011, 0.0032, 0.0065), CHIP2 = C.sphere(0.0042, 5, 3), CHIP3 = C.box(0.007, 0.0024, 0.005);
  var ESTER_LAYERS = [0.004, 0.008, 0.012].map(function (h) { return { h: h, mesh: C.cylinder(0.0182, 0.0182, h, 12, true) }; });
  var ESTER_TOP = C.cylinder(0.0178, 0.0178, 0.0016, 12, true), ESTER_DROP = C.sphere(0.0032, 6, 4), ESTER_BEAD = C.sphere(0.0052, 7, 4);
  var BOILB = C.sphere(0.0028, 6, 4), VAPOR = C.sphere(0.010, 7, 4);
  var MWIRE_A = C.cylinder(0.0024, 0.0024, 0.105, 6, true), MWIRE_B = C.cylinder(0.0024, 0.0024, 0.062, 6, true);
  var MPLATE_A = C.box(0.016, 0.054, 0.0036), MPLATE_B = C.box(0.013, 0.042, 0.0032);
  var MZINC = C.sphere(0.0062, 7, 4), MGRAIN = C.sphere(0.0034, 6, 4);
  var NA1 = C.sphere(0.0115, 8, 5), NA2 = C.sphere(0.0074, 6, 4), NACRUMB = C.sphere(0.0028, 5, 3);
  var SMIR = [0.02, 0.04, 0.06, 0.08, 0.10, 0.12].map(function (h) { return { h: h, mesh: C.cylinder(0.0238, 0.0238, h, 12, true) }; });
  var SMIRBOT = C.sphere(0.0235, 14, 7), SMIRBASE = C.cylinder(0.0225, 0.0225, 0.0035, 12, true);
  var SMIRHI = C.box(0.006, 0.07, 0.0024), SSPARK = C.sphere(0.0026, 5, 3);
  var BRICK = C.cylinder(0.0225, 0.019, 0.02, 12, true), BRICKDOT = C.sphere(0.003, 6, 4);
  var EX_BOT = C.sphere(0.0195, 12, 6), EX_MEN = C.cylinder(0.0192, 0.0192, 0.0014, 12, true), EX_DROP = C.sphere(0.0034, 6, 4);
  var EX_CYL = [0.006, 0.011, 0.016].map(function (h) { return { h: h, mesh: C.cylinder(0.019, 0.019, h, 12, true) }; });
  M.add('testTube', '试管', '玻璃试管：用于少量试剂的反应与比色（如浓度对化学平衡的影响）。可放在试管架上；加热时须用试管夹并先均匀预热，管口不能对着人。', [0.075, 0.23, 0.075], function (d, t) {
    d = d || {};
    var out = [], glass = [196, 226, 236], tm = M.sec(t), lvl = Math.max(0, Math.min(1, M.ramp(d, t, 'level', 0.8)));
    var liq = M.fade(d, t, 'liquid', [214, 128, 74], 1.1), pick = SEGS[0], lift = Number(d.lift) || 0;
    var turbidCol = Array.isArray(d.turbidColor) ? d.turbidColor : [246, 236, 184];
    if (d.turbidColorAt != null) { var tcf = Array.isArray(d.turbidFrom) ? d.turbidFrom : turbidCol; turbidCol = M.mix(tcf, turbidCol, M.ease(M.prog(d, t, 'turbidColor', d.turbidColorDur || 2.4))); }
    if (d.turbid) { var tpMix = d.turbidAt != null ? M.ease(M.prog(d, t, 'turbid', d.turbidDur || 1.7)) : 1; liq = M.mix(liq, turbidCol, tpMix * 0.6); }
    out.push(it(BOT, [0, 0.025, 0], glass, { alpha: 0.42, double: true, spec: 0.85 }));
    out.push(it(BODY, [0, 0.105, 0], glass, { alpha: 0.36, double: true, spec: 0.85 }));
    out.push(it(RIM, [0, 0.189, 0], glass, { alpha: 0.55, double: true, spec: 0.85 }));
    out.push(it(GLOSS, [-0.014, 0.11, 0.017], [242, 250, 252], { alpha: 0.35 }));
    out.push(it(MARK, [0.021, 0.14, 0.012], [244, 248, 250], {}));
    out.push(it(MARK, [0.021, 0.12, 0.012], [244, 248, 250], {}));
    if (lvl > 0.01) {
      var used = Math.pow(lvl, 0.72) * 0.12;
      for (var i = 0; i < SEGS.length; i++) if (Math.abs(SEGS[i].h - used) < Math.abs(pick.h - used)) pick = SEGS[i];
      out.push(it(LIQ_BOT, [0, 0.025, 0], liq, { alpha: 0.86 }));
      out.push(it(pick.mesh, [0, 0.026 + pick.h / 2, 0], liq, { alpha: 0.84 }));
      if (d.extract) {
        var ep = M.ease(M.prog(d, t, 'extract', 1.8));
        if (ep > 0.02) {
          var ecol = Array.isArray(d.extractColor) ? d.extractColor : [192, 70, 32];
          var ehi = [Math.min(255, ecol[0] + 44), Math.min(255, ecol[1] + 46), Math.min(255, ecol[2] + 40)];
          var eh = 0.004 + 0.013 * ep, em = EX_CYL[0];
          for (var xi = 0; xi < EX_CYL.length; xi++) if (Math.abs(EX_CYL[xi].h - eh) < Math.abs(em.h - eh)) em = EX_CYL[xi];
          out.push(it(EX_BOT, [0, 0.025, 0], ecol, { alpha: 0.94, spec: 0.55, decal: 3.06 }));
          out.push(it(em.mesh, [0, 0.026 + em.h / 2, 0], ecol, { alpha: 0.92, spec: 0.5, decal: 3.06 }));
          out.push(it(EX_MEN, [0, 0.026 + em.h, 0], ehi, { alpha: 0.7, spec: 0.85, decal: 3.07 }));
          for (var xd = 0; xd < 5; xd++) {
            var xa = xd * 1.31 + 0.35 + Math.sin(tm * 0.6 + xd) * 0.2, xr = 0.004 + (xd % 3) * 0.004;
            out.push(it(DOT, [Math.cos(xa) * xr, 0.028 + (xd % 3) * 0.0038, Math.sin(xa) * xr * 0.85], ehi, { alpha: 0.52 * ep, scale: 0.72, decal: 3.08 }));
          }
          if (ep < 0.99) {
            for (var ed = 0; ed < 5; ed++) {
              var ef = (tm * 0.62 + ed * 0.21) % 1, ey = 0.026 + pick.h * 0.9 - ef * (pick.h * 0.9 - 0.034);
              out.push(it(EX_DROP, [Math.cos(ed * 1.7 + tm) * 0.009, ey, Math.sin(ed * 1.7 + tm * 0.8) * 0.007], ecol, { alpha: 0.8 * (1 - ef * 0.35) * Math.sin(Math.PI * Math.min(1, ep + 0.15)), spec: 0.65, decal: 3.08 }));
            }
          }
        }
      }
      if (d.turbid) {
        var tt = tm;
        var tp = d.turbidAt != null ? Math.max(0, Math.min(1, (tt - d.turbidAt) / (d.turbidDur || 1.7))) : 1;
        var ease = 1 - (1 - tp) * (1 - tp);
        var tc = turbidCol;
        out.push(it(pick.mesh, [0, 0.027 + pick.h / 2, 0], tc, { alpha: 0.18 + 0.58 * ease }));
        out.push(it(C.cylinder(0.0175, 0.0175, Math.max(0.002, pick.h * 0.28 * ease), 12, true), [0, 0.027 + pick.h * 0.86, 0], [Math.min(255, tc[0] + 6), Math.min(255, tc[1] + 6), Math.min(255, tc[2] + 6)], { alpha: 0.1 + 0.34 * ease }));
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
      if (d.ester) {
        var ep = d.esterAt != null ? M.ease(M.prog(d, t, 'ester', d.esterDur || 3.2)) : 1;
        if (ep > 0.02) {
          var eh = 0.003 + 0.011 * ep, em = ESTER_LAYERS[0], eTop = 0.026 + pick.h * 0.955;
          for (var ei = 0; ei < ESTER_LAYERS.length; ei++) if (Math.abs(ESTER_LAYERS[ei].h - eh) < Math.abs(em.h - eh)) em = ESTER_LAYERS[ei];
          out.push(it(em.mesh, [0, eTop + eh * 0.45, 0], [238, 194, 88], { alpha: 0.72 + 0.16 * ep, spec: 0.78, decal: 3.16 }));
          out.push(it(ESTER_TOP, [0, eTop + eh + 0.0012, 0], [252, 226, 146], { alpha: 0.72 * ep, spec: 0.92, decal: 3.17 }));
          for (var eb = 0; eb < 5; eb++) {
            var ea = eb * 1.29 + 0.4, err = 0.004 + (eb % 3) * 0.004;
            out.push(it(ESTER_BEAD, [Math.cos(ea) * err, eTop + eh + 0.0028, Math.sin(ea) * err * 0.8 + 0.004], [248, 214, 124], { alpha: 0.84 * ep, spec: 0.85, decal: 3.17 }));
          }
          if (ep < 0.98) {
            for (var ed = 0; ed < 5; ed++) {
              var ef = (tm * 0.52 + ed * 0.21) % 1, ey = eTop - ef * Math.max(0.01, eTop - 0.034);
              out.push(it(ESTER_DROP, [Math.cos(ed * 1.8 + tm * 0.7) * 0.009, ey, Math.sin(ed * 1.8 + tm * 0.7) * 0.007], [244, 204, 108], { alpha: 0.72 * Math.sin(Math.PI * ep), spec: 0.78, decal: 3.18 }));
            }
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
    if (d.silver) {
      var sp = d.silverAt != null ? M.ease(M.prog(d, t, 'silver', d.silverDur || 2.4)) : 1;
      if (sp > 0.03) {
        var sh = Math.max(0.02, Math.min(0.12, 0.128 * sp)), sm = SMIR[0];
        for (var sni = 0; sni < SMIR.length; sni++) if (Math.abs(SMIR[sni].h - sh) < Math.abs(sm.h - sh)) sm = SMIR[sni];
        var sc = M.mix([196, 204, 212], [232, 238, 242], sp);
        out.push(it(SMIRBOT, [0, 0.025, 0], sc, { alpha: 0.5 * sp, spec: 0.95, double: true }));
        out.push(it(SMIRBASE, [0, 0.029, 0], sc, { alpha: 0.85 * sp, spec: 1.0 }));
        out.push(it(sm.mesh, [0, 0.031 + sm.h / 2, 0], sc, { alpha: 0.5 + 0.35 * sp, spec: 1.0, double: true }));
        out.push(it(SMIRHI, [-0.011, 0.034 + sm.h * 0.5, 0.0218], [248, 251, 253], { alpha: 0.5 * sp, spec: 0.9 }));
        for (var si = 0; si < 7; si++) {
          var sy = 0.036 + (si / 7) * Math.min(0.115, sm.h), sxp = (si % 2 ? 1 : -1) * (0.006 + (si % 3) * 0.002);
          out.push(it(SSPARK, [sxp, sy, 0.0216 - (si % 2) * 0.0015], [246, 250, 252], { alpha: 0.45 + 0.35 * sp, scale: 0.8 + (si % 3) * 0.25, spec: 0.9 }));
        }
      }
    }
    if (d.metal) {
      var mcoated = d.metalCoatedAt != null ? M.ease(M.prog(d, t, 'metalCoated', d.metalCoatedDur || 2.2)) : 0;
      var mdiss = d.metalDissolveAt != null ? M.ease(M.prog(d, t, 'metalDissolve', d.metalDissolveDur || 2.6)) : 0;
      if (d.metal === 'fe') {
        var icol = M.mix([104, 110, 116], [198, 108, 60], mcoated * 0.92);
        out.push(it(MWIRE_A, [-0.002, 0.084, 0.008], icol, { rot: [0, 0, 0.18], decal: 3.12, spec: 0.7 }));
        out.push(it(MWIRE_B, [0.004, 0.082, 0.010], icol, { rot: [0, 0, -0.3], decal: 3.12, spec: 0.7 }));
        if (mcoated > 0.04) {
          for (var mi = 0; mi < 6; mi++) out.push(it(MGRAIN, [-0.006 + (mi % 3) * 0.006, 0.052 + mi * 0.012, 0.012 + (mi % 2) * 0.002], [204, 110, 62], { alpha: 0.9 * mcoated, scale: 0.8 + mcoated * 0.4, decal: 3.14, spec: 0.55 }));
        }
      } else if (d.metal === 'cu') {
        var cs = Math.max(0.08, 1 - 0.86 * mdiss), ca = 0.95 * (1 - 0.72 * mdiss);
        out.push(it(MPLATE_A, [-0.004, 0.028 + 0.027 * cs, 0.008], [188, 100, 58], { rot: [0.1, 0.25, 0.12], scale: cs, alpha: ca, decal: 3.12, spec: 0.75 }));
        out.push(it(MPLATE_B, [0.007, 0.026 + 0.021 * cs, 0.011], [202, 114, 66], { rot: [-0.08, -0.35, -0.15], scale: cs, alpha: ca * 0.96, decal: 3.12, spec: 0.75 }));
      } else if (d.metal === 'zn') {
        var zs = Math.max(0.12, 1 - 0.68 * mdiss), za = 0.95 * (1 - 0.45 * mdiss);
        var zcol = M.mix([168, 176, 178], [88, 92, 96], mdiss * 0.85);
        var zpos = [[-0.008, 0.04, 0.009], [0.007, 0.045, 0.011], [-0.003, 0.058, 0.008], [0.01, 0.036, 0.006], [-0.011, 0.031, 0.007]];
        for (var zi = 0; zi < zpos.length; zi++) out.push(it(MZINC, zpos[zi], zi % 2 ? zcol : M.mix(zcol, [140, 146, 150], 0.25), { alpha: za, scale: zs * (0.85 + (zi % 3) * 0.12), decal: 3.12, spec: 0.6 }));
        if (mdiss > 0.3) {
          for (var zr = 0; zr < 4; zr++) out.push(it(MGRAIN, [Math.cos(zr * 1.6) * 0.010, 0.034 + (zr % 2) * 0.006, 0.013], [74, 78, 84], { alpha: 0.85 * Math.min(1, (mdiss - 0.3) / 0.4), scale: 0.9, decal: 3.14 }));
        }
      } else if (d.metal === 'na') {
        var nsz = Math.max(0.12, 1 - 0.9 * mdiss), nalpha = 0.96 * (1 - 0.86 * mdiss);
        var ncol = M.mix([204, 210, 214], [240, 242, 238], mdiss * 0.9);
        out.push(it(NA1, [-0.003, 0.030 + 0.006 * nsz, 0.008], ncol, { alpha: nalpha, scale: nsz, decal: 3.13, spec: 0.92 }));
        out.push(it(NA2, [0.009, 0.027 + 0.003 * nsz, 0.008], [222, 226, 228], { alpha: nalpha * 0.94, scale: nsz, decal: 3.13, spec: 0.85 }));
        if (mdiss > 0.2) {
          for (var nc = 0; nc < 3; nc++) out.push(it(NACRUMB, [Math.cos(nc * 2.1 + tm * 1.5) * 0.008, 0.031 + Math.sin(tm * 2.2 + nc) * 0.004, 0.012], [242, 244, 240], { alpha: 0.72 * nalpha, scale: 0.9, decal: 3.14 }));
        }
      }
    }
    if (d.iodine) {
      var io = d.iodineAt != null ? M.ease(M.prog(d, t, 'iodine', d.iodineDur || 1.4)) : 1;
      if (io > 0.02) {
        for (var ii = 0; ii < 8; ii++) {
          var ia = ii * 1.57 + tm * 0.55, ir = 0.005 + (ii % 3) * 0.0035;
          out.push(it(DOT, [Math.cos(ia) * ir, 0.042 + ((ii * 0.061 + 0.1) % 0.45) * 0.095, 0.016 + Math.abs(Math.sin(ia)) * 0.002], [28, 42, 128], { alpha: 0.52 * io, scale: 0.72, decal: 3.16 }));
        }
      }
    }
    if (d.precip) {
      var pp = M.ease(M.prog(d, t, 'precip', 1.4));
      if (d.dissolveAt != null) pp *= 1 - M.ease(M.prog(d, t, 'dissolve', 1.8));
      var pc = M.fade(d, t, 'precip', [156, 84, 52], 1.2);
      if (d.precipColorAt != null) {
        var pFrom = Array.isArray(d.precipFrom) ? d.precipFrom : pc;
        var pTo = Array.isArray(d.precip) ? d.precip : [156, 84, 52];
        pc = M.mix(pFrom, pTo, M.ease(M.prog(d, t, 'precipColor', d.precipColorDur || 2.4)));
      }
      var brick = d.precipKind === 'brick';
      if (pp > 0.02) {
        out.push(it(brick ? BRICK : SED, [0, brick ? 0.015 : 0.014, 0], pc, { alpha: brick ? 0.36 + 0.58 * pp : 0.3 + 0.6 * pp, spec: brick ? 0.28 : 0.12 }));
        if (pp < 0.98) {
          for (var pd = 0; pd < 6; pd++) { var pa = pd * 1.9 + tm * 0.4; out.push(it(DOT, [Math.cos(pa) * 0.009, 0.02 + (1 - pp) * (0.045 + (pd % 3) * 0.012), Math.sin(pa) * 0.009], pc, { alpha: 0.78 })); }
        } else if (brick) {
          for (var bd = 0; bd < 11; bd++) {
            var ba = bd * 1.37 + 0.2, br = 0.004 + (bd % 4) * 0.0046;
            var bc = bd % 3 === 0 ? [204, 88, 48] : (bd % 3 === 1 ? [182, 66, 36] : [214, 104, 58]);
            out.push(it(BRICKDOT, [Math.cos(ba) * br, 0.0265 + (bd % 3) * 0.0022, Math.sin(ba) * br * 0.8 + 0.006], bc, { alpha: 0.95, scale: 0.8 + (bd % 3) * 0.25, spec: 0.3 }));
          }
        } else {
          out.push(it(DOT, [0.006, 0.026, 0.004], pc, {}));
          out.push(it(DOT, [-0.008, 0.025, -0.003], pc, {}));
          out.push(it(DOT, [0.002, 0.028, -0.009], pc, {}));
        }
      }
    }
    if (d.powder) {
      var pt = d.powderAt != null ? M.clamp01((tm - d.powderAt) / (d.powderDur || 1.1)) : 1, pe = M.ease(pt), pc = M.fade(d, t, 'powder', [44, 46, 52], 0.8);
      if (pe > 0.22) out.push(it(PWDSED, [0, 0.027, 0], pc, { alpha: 0.36 + 0.58 * Math.min(1, (pe - 0.22) / 0.55), spec: 0.08, decal: 3.2 }));
      if (pt < 1) {
        for (var pi = 0; pi < 12; pi++) {
          var pp = M.clamp01((pt - (pi % 4) * 0.07) / 0.68);
          if (pp <= 0) continue;
          var fall = 1 - (1 - pp) * (1 - pp), py = 0.152 - fall * (0.152 - 0.038);
          var pa = pi * 1.57 + tm * 6.4 * (1 - pp * 0.45), pr = 0.0072 * (1 - 0.3 * pp) + (pi % 3) * 0.0012;
          out.push(it(PDOT, [Math.cos(pa) * pr, py, 0.0195 + (pi % 3) * 0.0011], pc, { alpha: 0.95 * (1 - 0.15 * pp), scale: 1.8 + (pi % 3) * 0.55, decal: 3.25 }));
        }
      } else {
        for (var pj = 0; pj < 6; pj++) { var qa = pj * 1.05 + 0.2; out.push(it(PDOT, [Math.cos(qa) * 0.011, 0.036 + (pj % 2) * 0.0035, 0.0195 + Math.sin(qa) * 0.0012], pc, { alpha: 0.95, scale: 1.6 + (pj % 3) * 0.35, decal: 3.25 })); }
      }
    }
    if (d.gas) {
      var gasDur = d.gasDur || 2.8, gp = d.gasAt != null ? (tm - d.gasAt) / gasDur : 0.3;
      if (gp < 1) {
        var ga = gp < 0 ? 0 : (gp < 0.12 ? gp / 0.12 : (gp > 0.7 ? Math.max(0, (1 - gp) / 0.3) : 1));
        var gi = Math.max(0.5, Math.min(2.4, d.gasIntensity == null ? 1 : d.gasIntensity)), gn = gi > 1.5 ? Math.round(5 * gi) : Math.round(4 * gi);
        var gtop = lvl > 0.01 ? 0.026 + pick.h * 0.96 : 0.16, gcol = d.gasKind === 'cl2' ? [210, 226, 136] : [249, 252, 255];
        for (var bi = 0; bi < gn; bi++) {
          var gph = (tm * (0.06 + 0.085 * gi + (bi % 3) * 0.018) + bi * 0.047) % 1;
          var by = 0.032 + gph * Math.max(0.03, gtop - 0.034);
          var bx = 0.0075 - (bi % 5) * 0.0038, bz = 0.0200 + ((bi % 3) - 1) * 0.0009;
          var bs = 1.0 + ((bi + Math.floor(gph * 3)) % 3) * 0.55 * (0.5 + gi * 0.45);
          out.push(it(BUB, [bx, by, bz], gcol, { alpha: 0.92 * ga, scale: bs, spec: 0.3, decal: 3.3 }));
        }
        if (lvl > 0.01) {
          var fmOn = !!d.foam || gi >= 1.9;
          if (fmOn) {
            var fp = d.foamAt != null ? M.ease(M.prog(d, t, 'foam', d.foamDur || 0.9)) : 1;
            if (fp > 0.02) {
              var fy = 0.026 + pick.h * 0.955;
              out.push(it(FOAM, [0, fy + 0.0015, 0], [250, 251, 249], { alpha: 0.9 * fp, spec: 0.18, decal: 3.3 }));
              for (var fi = 0; fi < 9; fi++) {
                var fa = fi * 1.26 + 0.3, fr = 0.004 + (fi % 3) * 0.0045, fph = (tm * 0.23 + fi * 0.19) % 1;
                out.push(it(FOAMB, [Math.cos(fa) * fr, fy + 0.004 + (fi % 3) * 0.0042 + (1 - fph) * 0.004 * fp, 0.014 + Math.abs(Math.sin(fa)) * 0.004], [252, 253, 250], { alpha: 0.92 * fp, scale: 0.75 + (fi % 3) * 0.24, decal: 3.3 }));
              }
            }
          }
        }
      }
    }
    if (d.chips) {
      var chipPos = [[-0.010, 0.030, 0.009, 0.2], [0.008, 0.029, 0.010, -0.4], [-0.002, 0.034, 0.006, 0.8], [0.012, 0.031, 0.005, -0.15], [-0.013, 0.027, 0.006, 0.55]];
      for (var ci = 0; ci < chipPos.length; ci++) {
        var cp = chipPos[ci];
        out.push(it(ci % 3 === 1 ? CHIP2 : (ci % 3 === 2 ? CHIP3 : CHIP), [cp[0], cp[1], cp[2]], ci % 2 ? [226, 220, 204] : [240, 236, 222], { rot: [0.2, cp[3], 0.1], spec: 0.22, decal: 3.14 }));
      }
    }
    if (d.boiling) {
      var bp = d.boilAt != null ? M.clamp01((tm - d.boilAt) / (d.boilDur || 1.2)) : 1;
      if (bp > 0.02) {
        var bh = lvl > 0.01 ? pick.h : 0.085, bn = Math.round(5 + 5 * bp);
        for (var bi = 0; bi < bn; bi++) {
          var bf = (tm * (0.55 + 0.12 * (bi % 3)) + bi * 0.17) % 1;
          out.push(it(BOILB, [Math.cos(bi * 2.0 + tm * 0.8) * 0.009, 0.034 + bf * Math.max(0.025, bh * 0.86), Math.sin(bi * 1.7 + tm * 0.6) * 0.007], [244, 250, 250], { alpha: 0.7 * (1 - bf * 0.4), emissive: 1.04, scale: 0.8 + (bi % 3) * 0.28, decal: 3.24 }));
        }
        for (var vi = 0; vi < 4; vi++) {
          var vf = (tm * 0.38 + vi * 0.25) % 1;
          out.push(it(VAPOR, [(vi - 1.5) * 0.010 + Math.sin(tm + vi) * 0.006, 0.198 + vf * 0.095, (vi % 2 ? 0.008 : -0.006)], [242, 248, 250], { alpha: 0.22 * (1 - vf) * bp, soft: true, decal: 3.22 }));
        }
      }
    }
    if (lift) out = out.map(function (o) { var p = o.pos.slice(); p[1] += lift; o.pos = p; return o; });
    return out;
  }, [0, 0.225, 0]);
})();
