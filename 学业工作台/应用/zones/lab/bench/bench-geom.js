(function (root) {
  'use strict';
  var C = root.FullLab3DCore;
  if (!C) return;
  var PI = Math.PI, TAU = PI * 2;
  function lathe(profile, n, opt) {
    n = n || 16; opt = opt || {};
    var v = [], f = [], i, k, p, a;
    for (k = 0; k < profile.length; k++) {
      p = profile[k];
      for (i = 0; i < n; i++) {
        a = i / n * TAU;
        v.push([p[0] * Math.cos(a), p[1], p[0] * Math.sin(a)]);
      }
    }
    for (k = 0; k < profile.length - 1; k++) {
      var r0 = profile[k], r1 = profile[k + 1];
      if (r0[0] < 1e-5 && r1[0] < 1e-5) continue;
      for (i = 0; i < n; i++) {
        var j = (i + 1) % n, a0 = k * n + i, b0 = k * n + j, c0 = (k + 1) * n + j, d0 = (k + 1) * n + i;
        if (r0[0] < 1e-5) f.push([a0, c0, d0]);
        else if (r1[0] < 1e-5) f.push([a0, b0, d0]);
        else f.push([a0, b0, c0, d0]);
      }
    }
    var faces = [];
    for (k = 0; k < f.length; k++) {
      var fc = f[k], nrm = faceNormal(v, fc), cx = 0, cz = 0;
      for (i = 0; i < fc.length; i++) { cx += v[fc[i]][0]; cz += v[fc[i]][2]; }
      if (nrm[0] * cx + nrm[2] * cz < 0) fc = fc.slice().reverse();
      faces.push(fc);
    }
    if (opt.capBottom && profile[0][0] > 1e-5) {
      var bot = [];
      for (i = 0; i < n; i++) bot.push(i);
      if (faceNormal(v, [bot[0], bot[1], bot[2]])[1] > 0) bot.reverse();
      faces.push(bot);
    }
    if (opt.capTop && profile[profile.length - 1][0] > 1e-5) {
      var base = (profile.length - 1) * n, top = [];
      for (i = 0; i < n; i++) top.push(base + i);
      if (faceNormal(v, [top[0], top[1], top[2]])[1] < 0) top.reverse();
      faces.push(top);
    }
    return { verts: v, faces: faces };
  }
  function faceNormal(v, fc) {
    var a = v[fc[0]], b = v[fc[1]], c = v[fc[2]];
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    var vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    return [nx / l, ny / l, nz / l];
  }
  function ring(r, h, n, caps) { return C.cylinder(r, r, h, n || 16, caps !== false); }
  function torus(R, r, n, m) {
    n = n || 18; m = m || 8;
    var v = [], f = [], i, j, th, ph;
    for (j = 0; j < m; j++) {
      ph = j / m * TAU;
      for (i = 0; i < n; i++) {
        th = i / n * TAU;
        v.push([(R + r * Math.cos(ph)) * Math.cos(th), r * Math.sin(ph), (R + r * Math.cos(ph)) * Math.sin(th)]);
      }
    }
    for (j = 0; j < m; j++) {
      for (i = 0; i < n; i++) {
        var j2 = (j + 1) % m, i2 = (i + 1) % n;
        var a = j * n + i, b = j * n + i2, c = j2 * n + i2, d = j2 * n + i;
        var fc = [a, b, c, d], nrm = faceNormal(v, fc), mx = 0, my = 0, mz = 0;
        for (var q = 0; q < 4; q++) { mx += v[fc[q]][0]; my += v[fc[q]][1]; mz += v[fc[q]][2]; }
        var mmx = mx / 4, mmz = mz / 4, mm = Math.sqrt(mmx * mmx + mmz * mmz) || 1;
        if (nrm[0] * (mmx / mm) + nrm[2] * (mmz / mm) < 0) fc.reverse();
        f.push(fc);
      }
    }
    return { verts: v, faces: f };
  }
  root.LabBenchGeom = { lathe: lathe, ring: ring, torus: torus, faceNormal: faceNormal };
})(typeof window !== 'undefined' ? window : globalThis);
