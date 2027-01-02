(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./fulllab-3d-core.js'));
  else root.FullLab3DVessels = factory(root.FullLab3DCore);
})(typeof window !== 'undefined' ? window : this, function (C) {
  'use strict';
  var VERSION = '1.0.0', PI = Math.PI;
  var STD = {
    narrow: { 60: { h: 0.100, d: 0.047, bodyH: 0.076, mouth: 0.027 }, 125: { h: 0.120, d: 0.054, bodyH: 0.100, mouth: 0.035 }, 250: { h: 0.142, d: 0.068, bodyH: 0.120, mouth: 0.045 }, 500: { h: 0.172, d: 0.083, bodyH: 0.160, mouth: 0.056 }, 1000: { h: 0.213, d: 0.104, bodyH: 0.200, mouth: 0.066 } },
    wide: { 60: { h: 0.078, d: 0.050, bodyH: 0.050, mouth: 0.036 }, 125: { h: 0.092, d: 0.058, bodyH: 0.058, mouth: 0.044 }, 250: { h: 0.110, d: 0.070, bodyH: 0.070, mouth: 0.052 }, 500: { h: 0.135, d: 0.084, bodyH: 0.084, mouth: 0.062 } },
    dropper: { 30: { h: 0.082, d: 0.034 }, 60: { h: 0.100, d: 0.040 } },
    media: { 250: { h: 0.145, d: 0.070, capD: 0.040 }, 500: { h: 0.180, d: 0.085, capD: 0.045 }, 1000: { h: 0.225, d: 0.101, capD: 0.050 } },
    plastic: { 250: { h: 0.145, d: 0.062, capD: 0.034 }, 500: { h: 0.180, d: 0.073, capD: 0.038 }, 1000: { h: 0.215, d: 0.085, capD: 0.042 } },
    wash: { 500: { h: 0.160, d: 0.078, capD: 0.034 } },
    volumetric: { 50: { h: 0.140, d: 0.050, neckD: 0.014, stopperD: 0.017 }, 100: { h: 0.180, d: 0.060, neckD: 0.016, stopperD: 0.020 }, 250: { h: 0.225, d: 0.078, neckD: 0.019, stopperD: 0.023 } },
    jar: { 125: { h: 0.096, d: 0.058, capD: 0.044 }, 250: { h: 0.120, d: 0.070, capD: 0.052 }, 500: { h: 0.150, d: 0.086, capD: 0.064 } }
  };
  var WHITE = [236, 232, 214], INK = [66, 72, 80];
  function lathe(pts, seg, capB, capT) {
    seg = seg || 8;
    var v = [], f = [], i, k, j, n = pts.length;
    for (k = 0; k < n; k++) { var r = pts[k][0], y = pts[k][1]; for (i = 0; i < seg; i++) { var a = i / seg * 2 * PI; v.push([r * Math.cos(a), y, r * Math.sin(a)]); } }
    function fn(a, b, c) { var ux = v[b][0] - v[a][0], uy = v[b][1] - v[a][1], uz = v[b][2] - v[a][2], vx = v[c][0] - v[a][0], vy = v[c][1] - v[a][1], vz = v[c][2] - v[a][2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; return [nx / l, ny / l, nz / l]; }
    for (k = 0; k < n - 1; k++) for (i = 0; i < seg; i++) {
      j = (i + 1) % seg; var a0 = k * seg + i, b0 = k * seg + j, c0 = (k + 1) * seg + j, d0 = (k + 1) * seg + i;
      var q = [a0, b0, c0, d0], nn = fn(a0, b0, c0), mx = (v[a0][0] + v[c0][0]) / 2, mz = (v[a0][2] + v[c0][2]) / 2;
      if (nn[0] * mx + nn[2] * mz < 0) q.reverse();
      f.push(q);
    }
    function cap(idx, dir) {
      var rr = pts[idx][0]; if (rr < 1e-6) return; var yy = pts[idx][1], ci = v.length; v.push([0, yy, 0]);
      for (i = 0; i < seg; i++) { j = (i + 1) % seg; var tri = [idx * seg + i, idx * seg + j, ci], tn = fn(tri[0], tri[1], tri[2]); if (tn[1] * dir < 0) tri = [tri[1], tri[0], tri[2]]; f.push(tri); }
    }
    if (capB !== false) cap(0, -1);
    if (capT !== false) cap(n - 1, 1);
    return { verts: v, faces: f };
  }
  function p(ctx, pts, color, o, capB, capT) {
    var ys = pts.map(function (q) { return q[1]; }), mn = Math.min.apply(null, ys), mx = Math.max.apply(null, ys), cy = (mn + mx) / 2;
    var sh = pts.map(function (q) { return [q[0], q[1] - cy]; });
    var part = { mesh: lathe(sh, ctx.seg, capB, capT), y: cy, color: color, dx: 0, dz: 0, rx: 0 };
    if (o) for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && k !== 'double') part[k] = o[k];
    ctx.parts.push(part); return part;
  }
  function tube(ctx, rb, rt, len, cy, cz, rx, color, o) {
    var part = { mesh: lathe([[rb, -len / 2], [rt, len / 2]], ctx.seg, true, true), y: cy, dz: cz, dx: 0, rx: rx || 0, color: color };
    if (o) for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && k !== 'double') part[k] = o[k];
    ctx.parts.push(part); return part;
  }
  function mat(amber) { return amber ? { c: [154, 96, 46], a: 0.74, s: 0.6 } : { c: [192, 222, 234], a: 0.30, s: 0.64 }; }
  function liquid(ctx, R, maxY, opts, amber) {
    if (ctx.lite) return;
    var lvl = opts.liquid == null ? 0.55 : opts.liquid; if (lvl <= 0.02) return;
    var lh = Math.max(0.012, (maxY - 0.016) * Math.min(1, lvl)), lc = opts.liquidColor || (amber ? [104, 66, 30] : [186, 220, 233]);
    if (ctx.mid) p(ctx, [[R * 0.82, 0.009], [R * 0.84, lh]], lc, { alpha: 0.56, spec: 0.2 }, false, true);
    else p(ctx, [[R * 0.8, 0.009], [R * 0.84, lh * 0.35], [R * 0.84, Math.max(lh * 0.36, lh - 0.002)], [R * 0.8, lh]], lc, { alpha: 0.56, spec: 0.2 }, false, true);
  }
  function label(ctx, R, bH, opts) {
    var y0 = bH * (opts.labelY0 || 0.26), y1 = bH * (opts.labelY1 || 0.64), lc = opts.labelColor || WHITE, off = 0.0013, lo = ctx.lite || ctx.mid;
    p(ctx, [[R + off, y0], [R + off, y1]], lc, { alpha: 0.94, spec: 0.06 }, false, false);
    var tc = opts.textColor || INK;
    if (lo) {
      if (opts.tag) p(ctx, [[R + off + 0.0008, y0 + 0.003], [R + off + 0.0008, y0 + 0.009]], opts.tag, { alpha: 0.95, spec: 0.04 }, false, false);
      return;
    }
    p(ctx, [[R + off + 0.0006, y1 - 0.017], [R + off + 0.0006, y1 - 0.009]], tc, { alpha: 0.72, spec: 0.04 }, false, false);
    p(ctx, [[R + off + 0.0006, y0 + 0.010], [R + off + 0.0006, y0 + 0.017]], tc, { alpha: 0.52, spec: 0.04 }, false, false);
    if (opts.tag) p(ctx, [[R + off + 0.0008, y0 + 0.003], [R + off + 0.0008, y0 + 0.0085]], opts.tag, { alpha: 0.95, spec: 0.04 }, false, false);
  }
  function capPart(ctx, capR, y0, y1, col) {
    var h = y1 - y0, mid = y0 + h * 0.52;
    if (ctx.lite) { p(ctx, [[capR * 0.93, y0], [capR, y0 + h * 0.16], [capR, y1 - h * 0.05], [capR * 0.92, y1]], col, { spec: 0.42 }, false, true); return; }
    if (ctx.mid) { p(ctx, [[capR * 0.93, y0], [capR, y0 + h * 0.1], [capR, mid + h * 0.2], [capR, y1 - h * 0.08], [capR * 0.92, y1]], col, { spec: 0.42 }, false, true); return; }
    p(ctx, [[capR * 0.93, y0], [capR, y0 + h * 0.08], [capR, mid], [capR * 1.035, mid], [capR * 1.035, mid + h * 0.28], [capR, mid + h * 0.30], [capR, y1 - h * 0.08], [capR * 0.92, y1]], col, { spec: 0.42 }, false, true);
  }
  function stopper(ctx, nR, gTop, g, H, col, amber) {
    var a = amber ? 0.78 : 0.6;
    if (ctx.lite) { p(ctx, [[nR * 0.86, gTop - g * 0.4], [nR * 1.16, gTop + g * 0.22], [nR * 0.94, H]], col, { alpha: a, double: true, spec: 0.5 }, false, true); return; }
    if (ctx.mid) { p(ctx, [[nR * 0.74, gTop - g * 0.45], [nR * 1.1, gTop + g * 0.12], [nR * 1.16, gTop + g * 0.56], [nR * 0.92, H]], col, { alpha: a, double: true, spec: 0.5 }, false, true); return; }
    p(ctx, [[nR * 0.7, gTop - g * 0.5], [nR * 0.7, gTop + g * 0.08], [nR * 1.3, gTop + g * 0.10], [nR * 1.3, gTop + g * 0.58], [nR * 1.06, gTop + g * 0.84], [nR * 0.92, H]], col, { alpha: a, double: true, spec: 0.5 });
  }
  function bNarrow(ctx) {
    var opts = ctx.opts, lo = ctx.lite || ctx.mid, sp = STD.narrow[opts.size] || STD.narrow[250], R = sp.d / 2, mR = sp.mouth / 2, nR = mR * 0.72, H = sp.h, bH = sp.bodyH, g = Math.max(0.018, mR * 0.55), gTop = H - g + 0.002, sh = gTop - bH, gm = mat(opts.glass === 'amber'), amber = opts.glass === 'amber';
    var prof = lo ? [[R * 0.9, 0], [R, 0.008], [R, bH], [R * 0.62, bH + sh * 0.62], [nR, gTop], [nR * 1.18, gTop]]
      : [[R * 0.88, 0], [R, 0.006], [R, bH - 0.006], [R * 0.985, bH + sh * 0.16], [R * 0.9, bH + sh * 0.40], [R * 0.68, bH + sh * 0.64], [nR * 1.18, bH + sh * 0.86], [nR, gTop - 0.009], [nR * 1.2, gTop - 0.007], [nR * 1.2, gTop], [nR * 0.94, gTop]];
    p(ctx, prof, gm.c, { alpha: gm.a, double: true, spec: gm.s }, !lo, !lo); liquid(ctx, R, bH, opts, amber); label(ctx, R, bH, opts);
    stopper(ctx, nR, gTop, g, H, opts.stopperColor || [182, 198, 204], amber);
    return { h: H, r: R };
  }
  function bWide(ctx) {
    var opts = ctx.opts, lo = ctx.lite || ctx.mid, sp = STD.wide[opts.size] || STD.wide[250], R = sp.d / 2, H = sp.h, mR = sp.mouth / 2, nR = mR * 0.86, g = Math.max(0.020, R * 0.55), gTop = H - g + 0.002, bH = sp.bodyH, sh = gTop - bH, gm = mat(opts.glass === 'amber'), amber = opts.glass === 'amber';
    var prof = lo ? [[R * 0.88, 0], [R, 0.008], [R, bH], [R * 0.78, bH + sh * 0.55], [nR, gTop], [nR * 1.16, gTop]]
      : [[R * 0.86, 0], [R, 0.007], [R, bH - 0.004], [R * 0.97, bH + sh * 0.30], [R * 0.84, bH + sh * 0.62], [nR * 1.18, gTop - 0.008], [nR * 1.18, gTop], [nR * 0.92, gTop]];
    p(ctx, prof, gm.c, { alpha: gm.a, double: true, spec: gm.s }, !lo, !lo);
    if (opts.fillColor) { var fl = opts.fill || 0.45, fh = Math.max(0.012, (bH - 0.014) * fl); p(ctx, [[R * 0.72, 0.009], [R * 0.8, ctx.mid ? fh : fh * 0.35], [R * 0.8, ctx.mid ? fh : fh - 0.002], [R * 0.76, fh]], opts.fillColor, { alpha: 0.88, spec: 0.08 }, false, true); }
    else liquid(ctx, R, bH, opts, amber);
    label(ctx, R, bH, opts);
    stopper(ctx, nR, gTop, g, H, opts.stopperColor || [182, 198, 204], amber);
    return { h: H, r: R };
  }
  function bMedia(ctx) {
    var opts = ctx.opts, lo = ctx.lite || ctx.mid, sp = STD.media[opts.size] || STD.media[500], R = sp.d / 2, H = sp.h, capR = sp.capD / 2, capH = Math.max(0.022, Math.min(0.030, capR * 0.95)), gTop = H - capH + 0.003, nR = capR * 0.78, bH = gTop * 0.80, sh = gTop - bH, gm = mat(false);
    var prof = lo ? [[R * 0.9, 0], [R, 0.007], [R, bH], [R * 0.72, bH + sh * 0.50], [nR, gTop]]
      : [[R * 0.9, 0], [R, 0.007], [R, bH - 0.005], [R * 0.99, bH + sh * 0.18], [R * 0.9, bH + sh * 0.45], [R * 0.72, bH + sh * 0.70], [nR * 1.25, bH + sh * 0.90], [nR, gTop - 0.006], [nR * 1.12, gTop], [nR * 0.95, gTop]];
    p(ctx, prof, gm.c, { alpha: gm.a, double: true, spec: gm.s }, !lo, !lo); liquid(ctx, R, bH * 0.94, opts, false); label(ctx, R, bH, opts);
    if (!lo) { [0.10, 0.16, 0.22].forEach(function (f) { p(ctx, [[R + 0.0007, bH * f], [R + 0.0007, bH * f + 0.0018]], [242, 246, 246], { alpha: 0.55, spec: 0.05 }, false, false); }); [0.36, 0.42, 0.48].forEach(function (f) { p(ctx, [[R + 0.0007, bH * f], [R + 0.0007, bH * f + 0.0018]], [242, 246, 246], { alpha: 0.45, spec: 0.05 }, false, false); }); }
    capPart(ctx, capR, gTop - 0.004, H, opts.capColor || [46, 104, 186]);
    return { h: H, r: R };
  }
  function bPlastic(ctx) {
    var opts = ctx.opts, lo = ctx.lite || ctx.mid, sp = STD.plastic[opts.size] || STD.plastic[500], R = sp.d / 2, H = sp.h, capR = sp.capD / 2, capH = Math.max(0.018, capR * 0.78), gTop = H - capH + 0.002, nR = capR * 0.78, bH = gTop * 0.86, sh = gTop - bH, bodyCol = opts.bodyColor || [226, 229, 224];
    var prof = lo ? [[R * 0.9, 0], [R, 0.008], [R, bH], [R * 0.68, bH + sh * 0.55], [nR, gTop]]
      : [[R * 0.9, 0], [R, 0.006], [R, bH - 0.004], [R * 0.98, bH + sh * 0.22], [R * 0.86, bH + sh * 0.50], [R * 0.62, bH + sh * 0.76], [nR * 1.1, gTop - 0.005], [nR * 1.1, gTop], [nR * 0.94, gTop]];
    p(ctx, prof, bodyCol, { spec: 0.28 }, !lo, !lo); label(ctx, R, bH, opts);
    if (!lo) p(ctx, [[R + 0.0006, bH * 0.72], [R + 0.0006, bH * 0.725]], [176, 184, 184], { alpha: 0.55, spec: 0.06 }, false, false);
    capPart(ctx, capR, gTop - 0.003, H, opts.capColor || [188, 56, 46]);
    return { h: H, r: R };
  }
  function bDropper(ctx) {
    var opts = ctx.opts, lo = ctx.lite || ctx.mid, sp = STD.dropper[opts.size] || STD.dropper[60], R = sp.d / 2, H = sp.h, teatH = Math.max(0.018, H * 0.16), gTop = H - teatH, bH = gTop * 0.78, nR = R * 0.40, sh = gTop - bH, amber = opts.glass !== 'clear', gm = mat(amber);
    var prof = lo ? [[R * 0.9, 0], [R, 0.007], [R, bH], [R * 0.6, bH + sh * 0.55], [nR, gTop]]
      : [[R * 0.88, 0], [R, 0.005], [R, bH * 0.74], [R * 0.96, bH * 0.88], [R * 0.8, bH], [R * 0.55, bH + sh * 0.45], [nR * 1.12, bH + sh * 0.78], [nR * 1.12, gTop - 0.006], [nR * 1.12, gTop], [nR * 0.82, gTop]];
    p(ctx, prof, gm.c, { alpha: gm.a, double: true, spec: gm.s }, !lo, !lo); liquid(ctx, R, bH, opts, amber); label(ctx, R, bH, opts);
    if (!lo) p(ctx, [[0.0035, 0.012], [0.0035, gTop + 0.004]], [190, 220, 232], { alpha: 0.45, double: true, spec: 0.5 });
    var tp = lo ? [[nR * 0.85, gTop - 0.001], [nR * 1.08, gTop + teatH * 0.30], [nR * 0.4, H]] : [[nR * 0.85, gTop - 0.001], [nR * 1.12, gTop + 0.002], [nR * 1.05, gTop + teatH * 0.30], [nR * 0.9, gTop + teatH * 0.52], [nR * 0.8, gTop + teatH * 0.76], [nR * 0.4, H]];
    p(ctx, tp, opts.teatColor || [188, 62, 54], { spec: 0.26 }, false, true);
    return { h: H, r: R };
  }
  function bWash(ctx) {
    var opts = ctx.opts, lo = ctx.lite || ctx.mid, sp = STD.wash[500], R = sp.d / 2, H = sp.h, capR = sp.capD / 2, nR = capR * 0.80, bH = H - 0.044, bodyCol = opts.bodyColor || [228, 236, 238];
    var prof = lo ? [[R * 0.94, 0], [R, 0.012], [R, bH], [R * 0.72, bH + 0.018], [nR, bH + 0.030]] : [[R * 0.93, 0], [R, 0.012], [R, bH * 0.84], [R * 0.97, bH * 0.93], [R * 0.76, bH + 0.010], [nR * 1.08, bH + 0.020], [nR, bH + 0.032]];
    p(ctx, prof, bodyCol, { alpha: 0.56, double: true, spec: 0.36 }, !lo, !lo); liquid(ctx, R, bH * 0.9, opts, false); label(ctx, R, bH, opts);
    capPart(ctx, capR, bH + 0.006, H - 0.004, opts.capColor || [56, 112, 188]);
    var spoutCol = opts.spoutColor || [228, 236, 238], tilt = 52, L = lo ? 0.062 : 0.076, rad = tilt * PI / 180, sy = H + 0.002, sz = 0.006, cy = sy + Math.cos(rad) * L / 2, cz = sz + Math.sin(rad) * L / 2;
    tube(ctx, 0.008, 0.008, 0.024, H + 0.006, 0.004, 0, spoutCol, { alpha: 0.62, double: true, spec: 0.4 });
    tube(ctx, 0.0065, 0.0042, L, cy, cz, tilt, spoutCol, { alpha: 0.62, double: true, spec: 0.42 });
    if (!lo) tube(ctx, 0.0038, 0.0038, 0.014, sy + Math.cos(rad) * L + 0.004, sz + Math.sin(rad) * L - 0.001, tilt, spoutCol, { alpha: 0.7, double: true, spec: 0.45 });
    return { h: H + 0.03, r: R };
  }
  function bVolumetric(ctx) {
    var opts = ctx.opts, lo = ctx.lite || ctx.mid, sp = STD.volumetric[opts.size] || STD.volumetric[100], R = sp.d / 2, H = sp.h, nR = sp.neckD / 2, stopH = Math.max(0.020, sp.neckD * 1.1), gTop = H - stopH + 0.003, bulbH = H * 0.44, gm = mat(false);
    var prof = lo ? [[R * 0.5, 0], [R * 0.9, 0.006], [R, 0.025], [R * 0.84, bulbH * 0.82], [R * 0.42, bulbH], [nR, bulbH + (gTop - bulbH) * 0.42], [nR, gTop]]
      : [[R * 0.48, 0], [R * 0.86, 0.003], [R, 0.016], [R * 0.995, bulbH * 0.55], [R * 0.9, bulbH * 0.78], [R * 0.72, bulbH * 0.91], [R * 0.44, bulbH], [nR * 1.35, bulbH + (gTop - bulbH) * 0.22], [nR, bulbH + (gTop - bulbH) * 0.45], [nR, gTop - 0.007], [nR * 1.22, gTop - 0.005], [nR * 1.22, gTop], [nR * 0.94, gTop]];
    p(ctx, prof, gm.c, { alpha: gm.a, double: true, spec: gm.s }, !lo, !lo);
    if (!lo || ctx.mid) {
      var lc = opts.liquidColor || [186, 220, 233];
      if (opts.liquid !== 0) p(ctx, [[R * 0.40, 0.008], [R * 0.8, ctx.mid ? bulbH * 0.4 : 0.03], [R * 0.84, bulbH * 0.55], [R * 0.72, bulbH * 0.76], [R * 0.56, bulbH * 0.86]], lc, { alpha: 0.5, spec: 0.2 }, false, true);
      var cal = bulbH + (gTop - bulbH) * 0.62;
      p(ctx, [[nR + 0.0009, cal], [nR + 0.0009, cal + 0.0022]], [188, 62, 54], { alpha: 0.85, spec: 0.05 }, false, false);
      if (!ctx.mid) p(ctx, [[R * 0.86 + 0.0008, bulbH * 0.18], [R * 0.86 + 0.0008, bulbH * 0.34]], [236, 242, 240], { alpha: 0.5, spec: 0.05 }, false, false);
    }
    capPart(ctx, sp.stopperD / 2, gTop - 0.002, H, opts.stopperColor || [58, 116, 190]);
    return { h: H, r: R };
  }
  function bJar(ctx) {
    var opts = ctx.opts, lo = ctx.lite || ctx.mid, sp = STD.jar[opts.size] || STD.jar[250], R = sp.d / 2, H = sp.h, capH = 0.020, gTop = H - capH + 0.002, bH = gTop - 0.014, nR = R * 0.72, gm = mat(opts.glass === 'amber'), amber = opts.glass === 'amber';
    var prof = lo ? [[R * 0.9, 0], [R, 0.008], [R, bH], [nR, bH + 0.010], [nR, gTop]] : [[R * 0.9, 0], [R, 0.006], [R, bH - 0.012], [R * 0.97, bH - 0.005], [R * 0.9, bH], [nR * 1.05, bH + 0.007], [nR * 1.05, gTop - 0.004], [nR * 1.05, gTop]];
    p(ctx, prof, gm.c, { alpha: amber ? 0.6 : 0.34, double: true, spec: gm.s }, !lo, !lo);
    if (opts.contentColor) { var fh = Math.max(0.012, (bH - 0.016) * (opts.fill || 0.55)); p(ctx, [[R * 0.74, 0.01], [R * 0.8, ctx.mid ? fh : fh * 0.4], [R * 0.8, fh]], opts.contentColor, { alpha: 0.82, spec: 0.15 }, false, true); }
    else liquid(ctx, R, bH, opts, amber);
    label(ctx, R, bH, opts);
    if (lo) p(ctx, [[sp.capD / 2 * 0.93, gTop - 0.004], [sp.capD / 2, gTop + 0.002], [sp.capD / 2, H]], opts.capColor || [44, 50, 58], { spec: 0.4 }, false, true);
    else p(ctx, [[sp.capD / 2 * 0.93, gTop - 0.004], [sp.capD / 2, gTop - 0.001], [sp.capD / 2, H - 0.004], [sp.capD / 2 * 0.92, H - 0.001], [sp.capD / 2 * 0.92, H]], opts.capColor || [44, 50, 58], { spec: 0.4 }, false, true);
    return { h: H, r: R };
  }
  function build(kind, opts) {
    opts = opts || {}; var lite = !!opts.lite, mid = !!opts.mid && !lite, ctx = { kind: kind, opts: opts, lite: lite, mid: mid, seg: opts.seg || (lite ? 6 : 9), parts: [] }, meta;
    if (kind === 'narrow') meta = bNarrow(ctx);
    else if (kind === 'wide') meta = bWide(ctx);
    else if (kind === 'media') meta = bMedia(ctx);
    else if (kind === 'plastic') meta = bPlastic(ctx);
    else if (kind === 'dropper') meta = bDropper(ctx);
    else if (kind === 'wash') meta = bWash(ctx);
    else if (kind === 'volumetric') meta = bVolumetric(ctx);
    else if (kind === 'jar') meta = bJar(ctx);
    else throw new Error('FullLab3DVessels.build: unknown kind ' + kind);
    return { kind: kind, h: meta.h, r: meta.r, parts: ctx.parts };
  }
  var LIBS = {
    chem: {
      back: [
        { kind: 'narrow', opts: { size: 500, glass: 'amber', liquid: 0.62, liquidColor: [112, 70, 30], tag: [206, 70, 52] } },
        { kind: 'media', opts: { size: 500, capColor: [46, 104, 186], liquid: 0.72, liquidColor: [188, 220, 233], tag: [54, 108, 186] } },
        { kind: 'narrow', opts: { size: 500, glass: 'clear', liquid: 0.5, liquidColor: [84, 140, 200], tag: [58, 122, 170] } },
        { kind: 'wide', opts: { size: 250, glass: 'clear', liquid: 0, fillColor: [236, 236, 228], fill: 0.48, tag: [206, 160, 52] } },
        { kind: 'wide', opts: { size: 250, glass: 'amber', liquid: 0, fillColor: [224, 210, 180], fill: 0.4, tag: [206, 70, 52] } },
        { kind: 'plastic', opts: { size: 500, capColor: [188, 56, 46], labelColor: [242, 240, 232], tag: [206, 70, 52] } },
        { kind: 'wash', opts: { capColor: [56, 112, 188], liquid: 0.55, liquidColor: [198, 226, 238] } }
      ],
      front: [
        { kind: 'dropper', opts: { size: 60, glass: 'amber', teatColor: [188, 62, 54], liquid: 0.55, tag: [206, 70, 52] } },
        { kind: 'narrow', opts: { size: 125, glass: 'amber', liquid: 0.50, liquidColor: [112, 70, 30], tag: [206, 70, 52] } },
        { kind: 'narrow', opts: { size: 125, glass: 'clear', liquid: 0.62, liquidColor: [84, 140, 200], tag: [58, 122, 170] } },
        { kind: 'wide', opts: { size: 125, glass: 'clear', liquid: 0, fillColor: [238, 238, 230], fill: 0.45, tag: [206, 160, 52] } },
        { kind: 'plastic', opts: { size: 250, capColor: [54, 118, 72], labelColor: [240, 240, 232], tag: [54, 130, 84] } },
        { kind: 'dropper', opts: { size: 30, glass: 'clear', teatColor: [208, 96, 62], liquid: 0.55, liquidColor: [190, 220, 232], tag: [58, 122, 170] } }
      ]
    },
    bio: {
      back: [
        { kind: 'media', opts: { size: 500, capColor: [46, 104, 186], liquid: 0.65, liquidColor: [190, 222, 232], tag: [54, 108, 186] } },
        { kind: 'jar', opts: { size: 500, glass: 'clear', contentColor: [186, 154, 104], fill: 0.42, tag: [92, 132, 84] } },
        { kind: 'narrow', opts: { size: 500, glass: 'amber', liquid: 0.6, liquidColor: [112, 72, 32], tag: [206, 70, 52] } },
        { kind: 'plastic', opts: { size: 500, capColor: [54, 124, 78], labelColor: [242, 240, 232], tag: [54, 130, 84] } },
        { kind: 'media', opts: { size: 250, capColor: [220, 116, 56], liquid: 0.55, liquidColor: [204, 224, 196], tag: [206, 118, 52] } },
        { kind: 'wash', opts: { capColor: [188, 62, 54], liquid: 0.5, liquidColor: [198, 226, 238] } }
      ],
      front: [
        { kind: 'dropper', opts: { size: 60, glass: 'amber', teatColor: [192, 64, 54], liquid: 0.55, tag: [206, 70, 52] } },
        { kind: 'jar', opts: { size: 250, glass: 'clear', contentColor: [208, 190, 150], fill: 0.4, tag: [92, 132, 84] } },
        { kind: 'media', opts: { size: 250, capColor: [54, 124, 78], liquid: 0.6, liquidColor: [198, 228, 208], tag: [54, 130, 84] } },
        { kind: 'dropper', opts: { size: 30, glass: 'clear', teatColor: [206, 92, 62], liquid: 0.55, liquidColor: [190, 220, 232], tag: [58, 122, 170] } },
        { kind: 'plastic', opts: { size: 250, capColor: [46, 104, 186], labelColor: [242, 240, 232], tag: [54, 108, 186] } }
      ]
    }
  };
  function addItem(w, mesh, pos, color, o) {
    o = o || {}; var it = { mesh: mesh, pos: pos, rot: o.rot || [0, 0, 0], color: color, alpha: o.alpha, emissive: o.emissive, double: o.double, dyn: !!o.dyn, lod: o.lod || 0, visible: o.visible !== false };
    if (o.pick) it.pick = o.pick; if (o.spec != null) it.spec = o.spec; if (o.wall) it.wall = true; if (o.ceil) it.ceil = true; if (o.floor) it.floor = true; if (o.decal) it.decal = o.decal; if (o.soft) it.soft = true;
    if (o.detail) it.detail = true;
    w.items.push(it); return it;
  }
  function place(list, itFn, x, baseY, z, kind, opts, extra) {
    opts = opts || {}; extra = extra || {}; var yaw = extra.yaw || 0, b = build(kind, opts), a = yaw * PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    b.parts.forEach(function (p) {
      var ox = p.dx * ca + p.dz * sa, oz = -p.dx * sa + p.dz * ca, o = { rot: [p.rx || 0, yaw, 0], lod: p.lod != null ? p.lod : (extra.lod || 0), pick: extra.pick === undefined ? null : extra.pick };
      if (p.alpha != null) o.alpha = p.alpha; if (p.double) o.double = true; if (p.spec != null) o.spec = p.spec; if (p.emissive != null) o.emissive = p.emissive;
      if (extra.wall) o.wall = true; if (extra.floor) o.floor = true;
      if (extra.detail !== false) o.detail = true;
      list.push(itFn(p.mesh, [x + ox, baseY + p.y, z + oz], p.color, o));
    });
    return b;
  }
  function put(w, x, y, z, kind, opts, extra) {
    return place([], function (m, pos, c, o) { return addItem(w, m, pos, c, o); }, x, y, z, kind, opts, extra);
  }
  function shelfPick(theme, i, front) { var lib = LIBS[theme] || LIBS.chem, arr = lib[front ? 'front' : 'back']; return arr[i % arr.length]; }
  function addWallShelf(w, o) {
    var cx = o.cx, z = o.z, len = o.len, y = o.y, dep = o.dep, fs = o.faceSign || 1, theme = o.theme || o.subject || 'chem';
    function b(box, x, yy, zz, color, opt) { return addItem(w, box, [x, yy, zz], color, Object.assign({ wall: true, pick: null, lod: 1 }, opt || {})); }
    var wallX = cx - fs * dep / 2;
    b(C.box(dep, 0.035, len), cx, y, z, [230, 235, 235], { spec: 0.24 });
    b(C.box(dep - 0.035, 0.006, len - 0.04), cx, y + 0.0205, z, theme === 'bio' ? [208, 224, 216] : [212, 222, 224], { lod: 1, spec: 0.05 });
    b(C.box(0.02, 0.075, len), wallX + fs * 0.01, y - 0.02, z, [148, 158, 166], { spec: 0.4 });
    [z - len / 2 + 0.13, z + len / 2 - 0.13].forEach(function (bz) {
      b(C.box(dep * 0.62, 0.026, 0.028), cx - fs * dep * 0.15, y - 0.031, bz, [142, 152, 162], { spec: 0.42 });
      b(C.box(0.022, 0.15, 0.03), wallX + fs * 0.026, y - 0.10, bz, [142, 152, 162], { lod: 1, spec: 0.3 });
    });
    var fx = cx + fs * (dep / 2 - 0.012);
    b(C.box(0.014, 0.016, len - 0.02), fx, y + 0.10, z, [178, 186, 194], { spec: 0.5 });
    [z - len / 2 + 0.032, z + len / 2 - 0.032].forEach(function (pz) { b(C.box(0.014, 0.105, 0.014), fx, y + 0.052, pz, [178, 186, 194], { spec: 0.4 }); });
    var lx = cx + fs * (dep / 2 + 0.003);
    b(C.box(0.006, 0.026, len * 0.40), lx, y - 0.002, z - len * 0.24, [244, 242, 230], { lod: 1, spec: 0.06 });
    b(C.box(0.006, 0.010, len * 0.16), lx + fs * 0.001, y - 0.002, z - len * 0.24, theme === 'bio' ? [64, 140, 92] : [58, 126, 142], { lod: 1 });
    var n = len >= 1.45 ? 9 : len >= 1.2 ? 7 : len >= 1.0 ? 6 : 5, baseY = y + 0.0235, z0 = z - len / 2 + 0.085, gap = (len - 0.17) / (n - 1);
    for (var i = 0; i < n; i++) {
      var front = i % 2 === 0, bx = cx + fs * (front ? 0.048 : -0.046), o2 = shelfPick(theme, i, front), opt = Object.assign({}, o2.opts, { seg: 6, mid: true });
      put(w, bx, baseY, z0 + i * gap, o2.kind, opt, { wall: true, pick: o.pick || null, yaw: fs > 0 ? 90 : -90, lod: 1 });
    }
  }
  function addCounterSet(w, x, baseY, z, subject, pick) {
    if (subject === 'chem') {
      var set = [{ k: 'narrow', x: -0.16, o: { size: 500, glass: 'amber', liquid: 0.6, liquidColor: [112, 70, 30], tag: [206, 70, 52] } }, { k: 'narrow', x: 0.0, o: { size: 250, glass: 'clear', liquid: 0.55, liquidColor: [84, 140, 200], tag: [58, 122, 170] } }, { k: 'dropper', x: 0.15, o: { size: 60, glass: 'amber', teatColor: [188, 62, 54], liquid: 0.55, tag: [206, 70, 52] } }, { k: 'wash', x: 0.27, o: { capColor: [56, 112, 188], liquid: 0.55 } }];
      set.forEach(function (s, i) { put(w, x + (i === 3 ? 0.02 : 0), baseY, z + s.x, s.k, Object.assign({ seg: 7, mid: true }, s.o), { pick: pick || null, yaw: 0 }); });
    } else if (subject === 'bio') {
      var setb = [{ k: 'media', x: -0.17, o: { size: 500, capColor: [46, 104, 186], liquid: 0.6, liquidColor: [190, 222, 232], tag: [54, 108, 186] } }, { k: 'dropper', x: -0.02, o: { size: 60, glass: 'amber', teatColor: [192, 64, 54], liquid: 0.55, tag: [206, 70, 52] } }, { k: 'jar', x: 0.12, o: { size: 250, glass: 'clear', contentColor: [196, 176, 130], fill: 0.4, tag: [92, 132, 84] } }, { k: 'wash', x: 0.26, o: { capColor: [188, 62, 54], liquid: 0.5 } }];
      setb.forEach(function (s) { put(w, x, baseY, z + s.x, s.k, Object.assign({ seg: 7, mid: true }, s.o), { pick: pick || null, yaw: 0 }); });
    }
  }
  function addStore(w, o) {
    var cx = o.cx, cz = o.cz, pick = o.pick, theme = o.theme || 'chem';
    [0.5, 1.0, 1.5].forEach(function (h, row) {
      for (var i = 0; i < 5; i++) {
        var front = (i + row) % 3 === 0, sp = shelfPick(theme, i + row * 2, front), opt = Object.assign({}, sp.opts, { seg: 6, mid: true });
        put(w, cx - 0.32 + i * 0.16, h + 0.017, cz + (front ? 0.09 : -0.10), sp.kind, opt, { pick: pick, yaw: 0, lod: 1 });
      }
    });
  }
  function buildWallCabinet(w, o) {
    var along = o.along, fs = o.fs, ix = o.ix, iz = o.iz, theme = o.theme || 'chem', W = 0.88, D = 0.27, base = 0.11, H = 1.96, front = D / 2 + 0.006;
    function wb(a, y, nr, wA, h, dN, color, opt) {
      var pos = along ? [ix + a, y, iz + fs * nr] : [ix + fs * nr, y, iz + a];
      var mesh = along ? C.box(wA, h, dN) : C.box(dN, h, wA);
      return addItem(w, mesh, pos, color, Object.assign({ wall: true, pick: null }, opt || {}));
    }
    wb(0, base + H / 2, -D / 2 + 0.01, W, H, 0.02, [214, 221, 225], { spec: 0.18 });
    [-1, 1].forEach(function (u) { wb(u * (W / 2 - 0.012), base + H / 2, 0, 0.024, H, D, [208, 216, 220], { spec: 0.2 }); });
    wb(0, base + 0.016, 0, W, 0.032, D, [188, 196, 202], { spec: 0.25 });
    wb(0, base + H + 0.012, 0, W + 0.02, 0.03, D + 0.02, [176, 186, 194], { spec: 0.3 });
    wb(0, base + H + 0.045, front - 0.02, W - 0.1, 0.035, 0.01, [238, 240, 234], { lod: 1, spec: 0.08 });
    [0.5, 1.0, 1.5].forEach(function (h) {
      wb(0, h, -0.005, W - 0.06, 0.026, D - 0.05, [176, 186, 194], { spec: 0.28 });
      wb(0, h + 0.015, -0.005, W - 0.12, 0.004, D - 0.10, theme === 'bio' ? [206, 222, 212] : [212, 222, 224], { lod: 1, spec: 0.04 });
    });
    wb(0, base + H / 2, front, W - 0.03, H - 0.05, 0.014, [198, 224, 236], { alpha: 0.14, double: true, spec: 0.5 });
    wb(0, base + H / 2, front + 0.012, 0.02, H - 0.04, 0.018, [150, 160, 170], { spec: 0.4 });
    [-1, 1].forEach(function (u) { wb(u * (W / 2 - 0.018), base + H / 2, front + 0.01, 0.034, H - 0.02, 0.024, [148, 158, 168], { spec: 0.4 }); });
    [base + 0.035, base + H - 0.02].forEach(function (y) { wb(0, y, front + 0.01, W - 0.02, 0.034, 0.024, [148, 158, 168], { spec: 0.4 }); });
    [-0.065, 0.065].forEach(function (a) { wb(a, base + H * 0.53, front + 0.03, 0.018, 0.17, 0.022, [196, 204, 212], { lod: 1, spec: 0.45 }); });
    var hs = [0.5, 1.0, 1.5];
    if (theme === 'phy') {
      hs.forEach(function (h, row) {
        [-0.25, 0, 0.25].forEach(function (a, i) {
          wb(a, h + 0.017 + 0.036, -0.01, 0.2, 0.07, 0.14, row === 1 ? [116, 132, 150] : [142, 154, 166], { lod: 1, spec: 0.2, detail: true });
          if (i === 1) wb(a, h + 0.017 + 0.08, -0.01, 0.14, 0.018, 0.09, [206, 214, 220], { lod: 1, spec: 0.3, detail: true });
        });
      });
      return;
    }
    hs.forEach(function (h, row) {
      [-0.245, 0, 0.245].forEach(function (a, i) {
        var sp = shelfPick(theme, i + row * 3, i === 1), yaw = along ? (fs > 0 ? 0 : 180) : (fs > 0 ? 90 : -90);
        var pos = along ? [ix + a, 0, iz - fs * 0.005] : [ix - fs * 0.005, 0, iz + a];
        put(w, pos[0], h + 0.017, pos[2], sp.kind, Object.assign({}, sp.opts, { seg: 6, lite: true, liquid: 0 }), { wall: true, pick: null, yaw: yaw, lod: 2 });
      });
    });
  }
  function fillCabinet(w, o) { return buildWallCabinet(w, o); }
  function addStationSet(w, x, baseY, z, k, pick) {
    if (k === 'instrument') {
      put(w, x + 0.50, baseY, z - 0.05, 'dropper', { size: 60, glass: 'clear', teatColor: [54, 136, 92], liquid: 0.7, liquidColor: [72, 150, 102], tag: [54, 130, 84], seg: 7, mid: true }, { pick: pick + '.buffer', yaw: 0 });
      put(w, x + 0.66, baseY, z - 0.05, 'dropper', { size: 60, glass: 'amber', teatColor: [198, 122, 56], liquid: 0.65, liquidColor: [206, 150, 72], tag: [206, 118, 52], seg: 7, mid: true }, { pick: pick + '.buffer', yaw: 0 });
      put(w, x + 0.55, baseY, z + 0.18, 'narrow', { size: 250, glass: 'clear', liquid: 0.72, liquidColor: [188, 222, 236], tag: [58, 122, 170], seg: 7, mid: true }, { pick: pick + '.bottle', yaw: 0 });
      put(w, x - 0.32, baseY, z - 0.31, 'volumetric', { size: 100, stopperColor: [38, 84, 150], liquid: 0.6, liquidColor: [70, 126, 190], seg: 7, mid: true }, { pick: null, yaw: 0 });
      put(w, x - 0.20, baseY, z - 0.31, 'volumetric', { size: 100, stopperColor: [172, 96, 42], liquid: 0.6, liquidColor: [206, 138, 62], seg: 7, mid: true }, { pick: null, yaw: 0 });
    } else if (k === 'bench') {
      put(w, x + 0.30, baseY, z + 0.26, 'wash', { capColor: [56, 112, 188], liquid: 0.55, liquidColor: [198, 226, 238], seg: 7, mid: true }, { pick: null, yaw: 0 });
      put(w, x - 0.12, baseY, z - 0.33, 'volumetric', { size: 100, stopperColor: [38, 84, 150], liquid: 0.6, liquidColor: [70, 126, 190], seg: 7, mid: true }, { pick: null, yaw: 0 });
      put(w, x - 0.01, baseY, z - 0.33, 'volumetric', { size: 100, stopperColor: [172, 96, 42], liquid: 0.6, liquidColor: [206, 138, 62], seg: 7, mid: true }, { pick: null, yaw: 0 });
    } else if (k === 'prep') {
      put(w, x - 0.15, baseY, z - 0.08, 'dropper', { size: 60, glass: 'amber', teatColor: [188, 62, 54], liquid: 0.55, liquidColor: [150, 106, 44], tag: [206, 70, 52], seg: 7, mid: true }, { pick: pick + '.dropper', yaw: 0 });
      put(w, x + 0.02, baseY, z - 0.08, 'dropper', { size: 60, glass: 'clear', teatColor: [54, 90, 182], liquid: 0.55, liquidColor: [54, 86, 184], tag: [54, 108, 186], seg: 7, mid: true }, { pick: pick + '.dropper', yaw: 0 });
    } else if (k === 'micro') {
      put(w, x + 0.43, baseY, z - 0.12, 'dropper', { size: 30, glass: 'amber', teatColor: [54, 50, 48], liquid: 0.6, liquidColor: [196, 158, 74], tag: [186, 142, 58], seg: 7, mid: true }, { pick: null, yaw: 0 });
    }
  }
  function addTableBottles(w, x, baseY, z, subject) {
    if (subject === 'chem') {
      put(w, x - 0.11, baseY, z, 'narrow', { size: 500, glass: 'amber', liquid: 0.6, liquidColor: [112, 70, 30], tag: [206, 70, 52], seg: 7, mid: true }, { pick: null, yaw: 0 });
      put(w, x, baseY, z, 'narrow', { size: 250, glass: 'clear', liquid: 0.55, liquidColor: [84, 140, 200], tag: [58, 122, 170], seg: 7, mid: true }, { pick: null, yaw: 0 });
      put(w, x + 0.11, baseY, z, 'wide', { size: 250, glass: 'amber', liquid: 0, fillColor: [224, 210, 180], fill: 0.45, tag: [206, 160, 52], seg: 7, mid: true }, { pick: null, yaw: 0 });
      put(w, x + 0.02, baseY, z + 0.085, 'narrow', { size: 125, glass: 'clear', liquid: 0.55, liquidColor: [190, 220, 232], tag: [58, 122, 170], seg: 7, mid: true }, { pick: null, yaw: 0 });
    }
  }
  function specs() { var out = {}; Object.keys(STD).forEach(function (k) { out[k] = Object.assign({}, STD[k]); }); return out; }
  return {
    version: VERSION, kinds: Object.keys(STD), specs: specs, standards: { reagent: 'JY/T 0452-2011', glassBottle: 'GB/T 11414-2007', volumetric: 'GB/T 12806-2011' },
    lathe: lathe, build: build, place: place, put: put,
    addWallShelf: addWallShelf, addCounterSet: addCounterSet, addStore: addStore, fillCabinet: fillCabinet, buildWallCabinet: buildWallCabinet, addStationSet: addStationSet, addTableBottles: addTableBottles
  };
});
