(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./fulllab-3d-core.js'));
  else root.FullLab3DChem = factory(root.FullLab3DCore);
})(typeof window !== 'undefined' ? window : this, function (C) {
  'use strict';
  var VERSION = '1.0.0', PI = Math.PI, D2R = PI / 180;
  var GLASS = [196, 224, 238], RIM = [214, 236, 246], MARK = [226, 238, 244], METAL = [176, 184, 194], DARK = [56, 62, 70];

  function lathe(pts, seg, capB, capT) {
    seg = seg || 9;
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

  function addItem(w, mesh, pos, color, o) {
    o = o || {};
    var it = { mesh: mesh, pos: pos, rot: o.rot || [0, 0, 0], color: color, alpha: o.alpha, emissive: o.emissive, double: o.double, dyn: !!o.dyn, lod: o.lod || 0, visible: o.visible !== false };
    if (o.pick) it.pick = o.pick;
    if (o.spec != null) it.spec = o.spec;
    w.items.push(it);
    return it;
  }

  function P(ctx, pts, color, o, capB, capT) {
    var ys = pts.map(function (q) { return q[1]; }), mn = Math.min.apply(null, ys), mx = Math.max.apply(null, ys), cy = (mn + mx) / 2;
    var sh = pts.map(function (q) { return [q[0], q[1] - cy]; });
    var part = { mesh: lathe(sh, ctx.seg, capB, capT), y: cy, color: color, rx: 0, rz: 0 };
    if (o) for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) part[k] = o[k];
    ctx.parts.push(part);
    return part;
  }

  function ctxNew(seg) { return { seg: seg || 9, parts: [] }; }

  function ghost(pts, o) { var c = [GLASS[0], GLASS[1], GLASS[2]], body = { double: true, spec: 0.68, alpha: 0.28 }; if (o) for (var k in o) body[k] = o[k]; return body; }

  function makeBeaker(R, H, lvl, liquid, seg) {
    var ctx = ctxNew(seg);
    P(ctx, [[R * 0.86, 0], [R, 0.006], [R, H - 0.007], [R * 1.035, H - 0.004], [R * 0.97, H]], GLASS, ghost(), false, false);
    P(ctx, [[R * 0.985, H - 0.003], [R * 1.035, H + 0.001]], RIM, { alpha: 0.5, double: true, spec: 0.7 }, false, false);
    [0.24, 0.42, 0.60, 0.78].forEach(function (f) {
      var y = H * f, w = f > 0.5 ? R * 0.24 : R * 0.16;
      P(ctx, [[R + 0.0006, y], [R + 0.0006, y + 0.0016]], MARK, { alpha: 0.6, spec: 0.2 }, false, false);
      P(ctx, [[R + 0.0007, y + 0.0016], [R + 0.0007 + w * 0.05, y + 0.0016]], MARK, { alpha: 0.4, spec: 0.2 }, false, false);
    });
    if (lvl > 0.02) {
      var lh = (H - 0.016) * Math.min(1, lvl) + 0.006;
      P(ctx, [[R * 0.9, 0.007], [R * 0.93, lh * 0.4], [R * 0.93, lh]], liquid || [190, 222, 236], { alpha: 0.52, spec: 0.22 }, false, true);
    }
    return { parts: ctx.parts };
  }

  function makeConical(R, H, lvl, liquid, seg) {
    var ctx = ctxNew(seg), nR = R * 0.31, bH = H * 0.40, sH = H * 0.84;
    P(ctx, [[R * 0.88, 0], [R, 0.005], [R, bH], [R * 0.72, bH + (sH - bH) * 0.48], [R * 0.40, sH - 0.010], [nR, sH], [nR, H - 0.004], [nR * 1.18, H]], GLASS, ghost(), false, false);
    P(ctx, [[nR * 1.0, H - 0.004], [nR * 1.18, H + 0.001]], RIM, { alpha: 0.5, double: true, spec: 0.7 }, false, false);
    if (lvl > 0.02) {
      var lh = Math.max(0.012, bH * 0.84 * Math.min(1, lvl) + 0.006);
      P(ctx, [[R * 0.80, 0.007], [R * 0.9, lh * 0.5], [R * 0.9, lh]], liquid || [188, 220, 236], { alpha: 0.52, spec: 0.22 }, false, true);
    }
    return { parts: ctx.parts };
  }

  function makeRoundFlask(R, lvl, liquid, seg) {
    var ctx = ctxNew(seg), nR = R * 0.31, cy = R * 1.06, top = R * 2.76;
    P(ctx, [[R * 0.12, 0], [R * 0.55, 0.008], [R * 0.88, 0.030], [R, cy * 0.74], [R * 0.94, cy + R * 0.48], [R * 0.64, cy + R * 0.78], [nR, cy + R * 0.94], [nR, top - 0.004], [nR * 1.18, top]], GLASS, ghost(), false, false);
    P(ctx, [[nR, top - 0.004], [nR * 1.18, top + 0.001]], RIM, { alpha: 0.5, double: true, spec: 0.7 }, false, false);
    if (lvl > 0.02) {
      var lh = cy * (0.35 + 0.5 * Math.min(1, lvl));
      P(ctx, [[R * 0.12, 0.008], [R * 0.52, 0.016], [R * 0.84, 0.040], [R * 0.9, lh * 0.62], [R * 0.62, lh * 0.85], [R * 0.18, lh * 0.9]], liquid || [206, 228, 200], { alpha: 0.52, spec: 0.22 }, false, true);
    }
    return { parts: ctx.parts };
  }

  function makeCylinder(R, H, lvl, liquid, seg) {
    var ctx = ctxNew(seg);
    P(ctx, [[R * 2.2, 0], [R * 2.25, 0.008], [R * 2.05, 0.014], [R * 1.05, 0.022]], [210, 226, 234], { alpha: 0.42, double: true, spec: 0.55 }, false, false);
    P(ctx, [[R, 0.020], [R, H - 0.004], [R * 1.14, H - 0.006], [R * 1.04, H]], GLASS, ghost({ seg: seg }), false, false);
    for (var i = 0; i < 6; i++) {
      var y = 0.048 + i * (H - 0.10) / 5, w = i % 2 ? 0.5 : 0.28;
      P(ctx, [[R + 0.0005, y], [R + 0.0005, y + 0.0015]], MARK, { alpha: 0.62, spec: 0.2 }, false, false);
      if (i % 2) P(ctx, [[R + 0.0005, y + 0.0015], [R + 0.0005 + R * w, y + 0.0015]], MARK, { alpha: 0.42, spec: 0.2 }, false, false);
    }
    if (lvl > 0.02) {
      var lh = 0.03 + (H - 0.04) * Math.min(1, lvl);
      P(ctx, [[R * 0.86, 0.028], [R * 0.9, lh]], liquid || [190, 222, 236], { alpha: 0.55, spec: 0.22 }, false, true);
    }
    return { parts: ctx.parts };
  }

  function makeTestTube(R, H, lvl, liquid, seg) {
    var ctx = ctxNew(seg || 7);
    P(ctx, [[R * 0.34, 0], [R * 0.82, 0.004], [R, 0.018], [R, H - 0.006], [R * 1.22, H - 0.004], [R * 1.06, H]], GLASS, { double: true, spec: 0.72, alpha: 0.42 }, false, false);
    P(ctx, [[R * 1.02, H - 0.003], [R * 1.24, H + 0.001]], RIM, { alpha: 0.58, double: true, spec: 0.7 }, false, false);
    if (lvl > 0.02) {
      var lh = 0.012 + (H - 0.03) * Math.min(1, lvl);
      P(ctx, [[R * 0.32, 0.003], [R * 0.8, 0.010], [R * 0.88, lh]], liquid || [190, 222, 236], { alpha: 0.58, spec: 0.22 }, false, true);
    }
    return { parts: ctx.parts };
  }

  function makeFunnel(R, H, seg) {
    var ctx = ctxNew(seg), sR = R * 0.14;
    P(ctx, [[sR, 0], [sR, H * 0.34], [R * 0.34, H * 0.62], [R * 0.82, H * 0.84], [R, H]], GLASS, ghost(), false, false);
    P(ctx, [[R * 0.94, H - 0.006], [R * 1.02, H + 0.001]], RIM, { alpha: 0.5, double: true, spec: 0.7 }, false, false);
    P(ctx, [[R * 0.16, H * 0.62], [R * 0.36, H * 0.64], [R * 0.78, H * 0.84], [R * 0.92, H - 0.003]], [238, 238, 230], { alpha: 0.95, double: true, spec: 0.08 }, false, true);
    return { parts: ctx.parts };
  }

  function makeEvapDish(R, H, seg) {
    var ctx = ctxNew(seg);
    P(ctx, [[R * 0.32, 0], [R * 0.64, 0.004], [R * 0.9, 0.014], [R, H * 0.58], [R * 1.02, H], [R * 0.95, H - 0.001]], [236, 238, 234], { alpha: 0.96, double: true, spec: 0.58 });
    P(ctx, [[R * 0.86, H * 0.46], [R * 0.96, H * 0.60]], [204, 212, 212], { alpha: 0.55, spec: 0.3 }, false, false);
    return { parts: ctx.parts };
  }

  function placeParts(w, g, res, x, z, pick) {
    res.parts.forEach(function (p) {
      var pos = [g.cx + x, g.T + g.dy + (p.dx || 0), g.cz + z];
      var o = { rot: [p.rx || 0, 0, p.rz || 0], lod: p.lod != null ? p.lod : 0, pick: p.pick === undefined ? (pick === undefined ? null : pick) : p.pick };
      if (p.alpha != null) o.alpha = p.alpha;
      if (p.double) o.double = true;
      if (p.spec != null) o.spec = p.spec;
      if (p.emissive != null) o.emissive = p.emissive;
      addItem(w, p.mesh, pos, p.color, o);
    });
  }

  function putBox(w, g, x, y, z, wd, h, dp, color, o) {
    var it = { mesh: C.box(wd, h, dp), pos: [g.cx + x, g.T + y, g.cz + z], rot: (o && o.rot) || [0, 0, 0], color: color, lod: (o && o.lod) || 0, visible: true };
    if (o && o.pick) it.pick = o.pick;
    if (o && o.spec != null) it.spec = o.spec;
    if (o && o.alpha != null) it.alpha = o.alpha;
    if (o && o.double) it.double = true;
    w.items.push(it);
    return it;
  }

  function putStick(w, g, x1, y1, x2, y2, r, color, pick) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy), th = Math.atan2(-dx, dy) / D2R;
    var it = { mesh: C.cylinder(r, r, len, 5), pos: [g.cx + (x1 + x2) / 2, g.T + (y1 + y2) / 2, g.cz], rot: [0, 0, th], color: color, spec: 0.35, lod: 1, visible: true };
    if (pick) it.pick = pick;
    w.items.push(it);
    return it;
  }

  function addAtom(w, g, x, y, r, color, pick) {
    var it = { mesh: C.sphere(r, 6, 4), pos: [g.cx + x, g.T + y, g.cz], rot: [0, 0, 0], color: color, spec: 0.42, lod: 1, visible: true };
    if (pick) it.pick = pick;
    w.items.push(it);
    return it;
  }

  function addRack4(w, g, x, z, liquids, pick, seg) {
    putBox(w, g, x, 0.006, z, 0.39, 0.012, 0.11, [210, 220, 226], { spec: 0.25, pick: null });
    putBox(w, g, x, 0.062, z, 0.39, 0.010, 0.11, [210, 220, 226], { spec: 0.25, pick: pick });
    [-0.185, 0.185].forEach(function (px) { [-0.042, 0.042].forEach(function (pz) { putBox(w, g, x + px, 0.035, z + pz, 0.012, 0.06, 0.012, [210, 220, 226], { pick: pick }); }); });
    putBox(w, g, x, 0.040, z - 0.047, 0.39, 0.008, 0.01, [86, 128, 164], { pick: pick });
    putBox(w, g, x, 0.030, z + 0.056, 0.17, 0.014, 0.002, [238, 240, 236], { lod: 1, pick: pick });
    var holes = [-0.135, -0.045, 0.045, 0.135];
    holes.forEach(function (hx, i) {
      var rc = ctxNew(7);
      P(rc, [[0.030, 0.068], [0.036, 0.068], [0.036, 0.072], [0.030, 0.072]], [86, 128, 164], { spec: 0.22, pick: pick }, false, true);
      P(rc, [[0.029, 0.0725], [0.029, 0.0732]], [52, 62, 70], { alpha: 0.95, pick: pick }, false, true);
      placeParts(w, g, rc, x + hx, z, pick);
      var tube = makeTestTube(0.009, 0.15, liquids && liquids[i] ? liquids[i][1] : 0.45, liquids && liquids[i] ? liquids[i][0] : [190, 222, 236], 7);
      tube.parts.forEach(function (p) { p.dx = 0.014; });
      placeParts(w, g, tube, x + hx, z, pick);
    });
  }

  function addBuretteStand(w, g, x, z, pick, seg) {
    putBox(w, g, x, 0.008, z, 0.26, 0.016, 0.16, DARK, { spec: 0.35 });
    putStick(w, g, x + 0.095, 0.016, x + 0.095, 0.64, 0.008, METAL, pick);
    putBox(w, g, x + 0.04, 0.40, z, 0.15, 0.012, 0.014, [62, 68, 78], { lod: 1, pick: pick });
    putBox(w, g, x + 0.04, 0.55, z, 0.15, 0.012, 0.014, [62, 68, 78], { lod: 1, pick: pick });
    [-0.03, 0.03].forEach(function (bx) {
      var tc = ctxNew(seg);
      P(tc, [[0.011, 0.16], [0.011, 0.17], [0.0085, 0.19], [0.0085, 0.60], [0.011, 0.60]], GLASS, ghost(), false, true);
      for (var i = 0; i < 8; i++) { var y = 0.20 + i * 0.045; P(tc, [[0.009, y], [0.009, y + 0.0018]], MARK, { alpha: 0.62, spec: 0.2 }, false, false); }
      P(tc, [[0.006, 0.145], [0.010, 0.162], [0.006, 0.165]], GLASS, { alpha: 0.4, double: true, spec: 0.6 }, false, false);
      placeParts(w, g, tc, x + bx, z, pick);
      putBox(w, g, x + bx, 0.172, z, 0.05, 0.026, 0.026, bx < 0 ? [70, 122, 196] : [176, 96, 36], { lod: 1, pick: pick });
      putBox(w, g, x + bx, 0.150, z, 0.018, 0.042, 0.012, [220, 228, 234], { lod: 1, pick: pick });
    });
    var flask = makeConical(0.041, 0.132, 0.32, [206, 228, 232], seg);
    placeParts(w, g, flask, x, z + 0.015, pick);
  }

  function addBallModel(w, g, x, z, pick) {
    var dy = 0.010;
    var atoms = [
      ['C', -0.030, 0.062, 0.015, [42, 46, 54]],
      ['C', 0.010, 0.082, 0.015, [42, 46, 54]],
      ['O', 0.046, 0.060, 0.013, [206, 56, 48]],
      ['H', -0.054, 0.035, 0.0085, [238, 240, 236]],
      ['H', -0.052, 0.086, 0.0085, [238, 240, 236]],
      ['H', -0.036, 0.022, 0.0085, [238, 240, 236]],
      ['H', -0.002, 0.112, 0.0085, [238, 240, 236]],
      ['H', 0.014, 0.097, 0.0085, [238, 240, 236]],
      ['H', 0.066, 0.088, 0.0085, [238, 240, 236]]
    ];
    var pos = atoms.map(function (a) { return [a[1], a[2] + dy]; });
    function bond(i, j) { putStick(w, g, pos[i][0], pos[i][1], pos[j][0], pos[j][1], 0.0032, [188, 196, 204], pick); }
    bond(0, 1); bond(1, 2); bond(0, 3); bond(0, 4); bond(0, 5); bond(1, 6); bond(1, 7); bond(2, 8);
    atoms.forEach(function (a, i) { addAtom(w, g, pos[i][0], pos[i][1], a[3], a[4], pick); });
  }

  function addFunnelSetup(w, g, x, z, pick, seg) {
    putBox(w, g, x - 0.075, 0.007, z, 0.10, 0.014, 0.085, DARK, { spec: 0.32 });
    putStick(w, g, x - 0.075, 0.014, x - 0.075, 0.30, 0.006, METAL, pick);
    putBox(w, g, x - 0.075, 0.215, z, 0.085, 0.008, 0.014, [62, 68, 78], { lod: 1, pick: pick });
    var ring = ctxNew(seg);
    P(ring, [[0.033, 0.213], [0.037, 0.213], [0.037, 0.217], [0.033, 0.217]], [150, 158, 168], { spec: 0.42, pick: pick }, false, true);
    placeParts(w, g, ring, x + 0.005, z, pick);
    var funnel = makeFunnel(0.036, 0.105, seg);
    placeParts(w, g, funnel, x + 0.005, z, pick);
    var bk = makeBeaker(0.028, 0.068, 0.38, [194, 222, 234], seg);
    placeParts(w, g, bk, x + 0.005, z, pick);
  }

  function beakerShell(w, x, T, z, pick) {
    var g = { cx: x, T: T, cz: z, dy: 0 };
    var res = makeBeaker(0.05, 0.112, 0, null, 10);
    placeParts(w, g, res, 0, 0, pick);
  }

  function addBenchSet(w, o) {
    var g = { cx: o.cx, T: o.T, cz: o.cz, dy: 0 }, pick = o.pick, seg = o.seg || 9;
    addBuretteStand(w, g, 0.60, -0.24, pick, seg);
    addRack4(w, g, -0.36, 0.27, [[[68, 132, 214], 0.6], [[150, 204, 168], 0.5], [[230, 196, 88], 0.55], [[186, 220, 236], 0.45]], pick, 7);
    var conical = makeConical(0.041, 0.136, 0.45, [188, 220, 236], seg);
    placeParts(w, g, conical, 0.24, -0.14, pick);
    var cyl = makeCylinder(0.015, 0.255, 0.42, [190, 222, 236], seg);
    placeParts(w, g, cyl, 0.33, 0.10, pick);
    addBallModel(w, g, -0.02, 0.27, pick);
  }

  function addHoodSet(w, o) {
    var g = { cx: o.cx, T: o.T, cz: o.cz, dy: 0 }, pick = o.pick, seg = o.seg || 9;
    addFunnelSetup(w, g, -0.08, 0.06, pick, seg);
    var dish = makeEvapDish(0.046, 0.030, seg);
    placeParts(w, g, dish, -0.28, 0.12, pick);
    var rbf = makeRoundFlask(0.039, 0.35, [226, 206, 152], seg);
    placeParts(w, g, rbf, 0.04, -0.18, pick);
  }

  return {
    version: VERSION,
    standards: { glassware: 'GB/T 28211-2011 实验室玻璃仪器 烧杯', conical: 'GB/T 24464-2009 实验室玻璃仪器 锥形瓶', testTube: 'GB/T 21298-2007 实验室玻璃仪器 试管', funnel: 'QB/T 1457-2006 实验室玻璃仪器 漏斗' },
    kinds: ['beaker', 'conical', 'roundFlask', 'cylinder', 'testTube', 'funnel', 'evapDish'],
    lathe: lathe,
    makeBeaker: makeBeaker, makeConical: makeConical, makeRoundFlask: makeRoundFlask, makeCylinder: makeCylinder, makeTestTube: makeTestTube, makeFunnel: makeFunnel, makeEvapDish: makeEvapDish,
    beakerShell: beakerShell, addRack4: addRack4, addBuretteStand: addBuretteStand, addBallModel: addBallModel, addFunnelSetup: addFunnelSetup, addBenchSet: addBenchSet, addHoodSet: addHoodSet
  };
});
