





(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FullLab3DCore = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var PI = Math.PI, DEG = PI / 180;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  
  function rotMatrix(rx, ry, rz) {
    var cx = Math.cos(rx * DEG), sx = Math.sin(rx * DEG), cy = Math.cos(ry * DEG), sy = Math.sin(ry * DEG), cz = Math.cos(rz * DEG), sz = Math.sin(rz * DEG);
    return [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
      sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
      -sy, cy * sx, cy * cx];
  }
  function applyMat(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }

  
  function box(w, h, d) {
    var x = w / 2, y = h / 2, z = d / 2;
    return { verts: [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], faces: [[0, 3, 2, 1], [4, 5, 6, 7], [1, 2, 6, 5], [0, 4, 7, 3], [2, 3, 7, 6], [0, 1, 5, 4]] };
  }
  
  function cylinder(rb, rt, h, n, caps) {
    n = n || 10; var v = [], f = [], i, a;
    for (i = 0; i < n; i++) { a = i / n * 2 * PI; v.push([rb * Math.cos(a), -h / 2, rb * Math.sin(a)]); }
    for (i = 0; i < n; i++) { a = i / n * 2 * PI; v.push([rt * Math.cos(a), h / 2, rt * Math.sin(a)]); }
    for (i = 0; i < n; i++) {
      var j = (i + 1) % n, fq = [i, j, n + j, n + i];
      var mid = [(v[i][0] + v[j][0]) / 2, 0, (v[i][2] + v[j][2]) / 2], nn = faceNormal(v, [fq[0], fq[1], fq[2]]);
      f.push(dot(nn, mid) < 0 ? [n + i, n + j, j, i] : fq);
    }
    if (caps !== false) {
      var top = [], bot = [], k;
      for (k = 0; k < n; k++) { top.push(n + k); bot.push(k); }
      if (faceNormal(v, [top[0], top[1], top[2]])[1] < 0) top.reverse();
      if (faceNormal(v, [bot[0], bot[1], bot[2]])[1] > 0) bot.reverse();
      if (rt > 1e-6) f.push(top);
      f.push(bot);
    }
    return { verts: v, faces: f };
  }
  
  function sphere(r, n, m) {
    n = n || 10; m = m || 6; var v = [], f = [], i, k;
    for (k = 0; k <= m; k++) { var ph = k / m * PI; for (i = 0; i < n; i++) { var th = i / n * 2 * PI; v.push([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)]); } }
    for (k = 0; k < m; k++) for (i = 0; i < n; i++) { var j = (i + 1) % n, a = k * n + i, b = k * n + j, c = (k + 1) * n + j, d = (k + 1) * n + i; f.push(k === 0 ? [a, c, d] : (k === m - 1 ? [a, b, c] : [a, b, c, d])); }
    return { verts: v, faces: f };
  }
  function faceNormal(verts, face) { return norm(cross(sub(verts[face[1]], verts[face[0]]), sub(verts[face[2]], verts[face[0]]))); }
  function meshCenter(mesh) { var s = [0, 0, 0]; mesh.verts.forEach(function (p) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }); return [s[0] / mesh.verts.length, s[1] / mesh.verts.length, s[2] / mesh.verts.length]; }

  
  function makeCamera(o) {
    o = o || {};
    return { x: o.x || 0, y: o.y || 1.55, z: o.z || 0, yaw: o.yaw || 0, pitch: o.pitch || 0, fov: o.fov || 62, w: o.w || 960, h: o.h || 540, near: o.near || 0.06, far: o.far || 60, roll: 0 };
  }
  function cameraBasis(c) {
    var cp = Math.cos(c.pitch), fwd = [cp * Math.cos(c.yaw), Math.sin(c.pitch), cp * Math.sin(c.yaw)];
    var right = norm([-Math.sin(c.yaw), 0, Math.cos(c.yaw)]);
    var up = cross(right, fwd);
    return { eye: [c.x, c.y, c.z], fwd: fwd, right: right, up: up, focal: (c.h / 2) / Math.tan(c.fov * DEG / 2), tanH: Math.tan(c.fov * DEG / 2) * (c.w / c.h) };
  }
  function projectPoint(B, c, p) {
    var q = sub(p, B.eye), z = dot(q, B.fwd);
    if (z <= c.near) return null;
    return { x: c.w / 2 + B.focal * dot(q, B.right) / z, y: c.h / 2 - B.focal * dot(q, B.up) / z, z: z };
  }

  
  
  function lightFace(n, c, L) {
    var nx = n[0], ny = n[1], nz = n[2], k = L.ambient * (0.90 + 0.10 * (ny * 0.5 + 0.5)), i, d, v, p, dx, dy, dz, dist2, len, nd;
    for (i = 0; i < L.dir.length; i++) { d = L.dir[i]; v = nx * d.dir[0] + ny * d.dir[1] + nz * d.dir[2]; if (v > 0) k += v * d.i; }
    for (i = 0; i < L.point.length; i++) {
      p = L.point[i]; dx = p.pos[0] - c[0]; dy = p.pos[1] - c[1]; dz = p.pos[2] - c[2]; dist2 = dx * dx + dy * dy + dz * dz; len = Math.sqrt(dist2) || 1; nd = (nx * dx + ny * dy + nz * dz) / len;
      if (nd > 0) k += (nd * 0.88 + nd * nd * 0.12) * p.i / (1 + p.k * dist2);
    }
    return k * (0.92 + 0.08 * Math.min(1, Math.max(0, c[1]) / 2.4));
  }
  
  function shoulder(v) { return v <= 200 ? v : 200 + 55 * Math.tanh((v - 200) / 55); }
  function specular(n, c, eye, L) {
    var vx = eye[0] - c[0], vy = eye[1] - c[1], vz = eye[2] - c[2], vl = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1, nx = n[0], ny = n[1], nz = n[2], s = 0, i, ld, hx, hy, hz, hl, nh;
    vx /= vl; vy /= vl; vz /= vl;
    for (i = 0; i < L.dir.length; i++) {
      ld = L.dir[i].dir; if (nx * ld[0] + ny * ld[1] + nz * ld[2] <= 0) continue;
      hx = ld[0] + vx; hy = ld[1] + vy; hz = ld[2] + vz; hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1;
      nh = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl);
      s += Math.pow(nh, 22) * L.dir[i].i * 0.42;
    }
    for (i = 0; i < L.point.length; i++) {
      var p = L.point[i], dx = p.pos[0] - c[0], dy = p.pos[1] - c[1], dz = p.pos[2] - c[2], dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      dx /= dist; dy /= dist; dz /= dist;
      if (nx * dx + ny * dy + nz * dz <= 0) continue;
      hx = dx + vx; hy = dy + vy; hz = dz + vz; hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1; nh = Math.max(0, (nx * hx + ny * hy + nz * hz) / hl);
      s += Math.pow(nh, 20) * p.i / (1 + p.k * dist * dist);
    }
    return s;
  }
  function shade(col, k, fog, f, spec) {
    var r = col[0] * k, g = col[1] * k, b = col[2] * k;
    if (spec) { var s = spec * 255 * 0.55; r += s; g += s; b += s; }
    r = shoulder(r); g = shoulder(g); b = shoulder(b);
    r = r + (fog[0] - r) * f; g = g + (fog[1] - g) * f; b = b + (fog[2] - b) * f;
    return [r > 255 ? 255 : r | 0, g > 255 ? 255 : g | 0, b > 255 ? 255 : b | 0];
  }
  function css(col, k, fog, f, spec) {
    var r = col[0] * k, g = col[1] * k, b = col[2] * k;
    if (spec) { var s = spec * 255 * 0.55; r += s; g += s; b += s; }
    r = shoulder(r); g = shoulder(g); b = shoulder(b);
    r = r + (fog[0] - r) * f; g = g + (fog[1] - g) * f; b = b + (fog[2] - b) * f;
    return 'rgb(' + (r > 255 ? 255 : r | 0) + ',' + (g > 255 ? 255 : g | 0) + ',' + (b > 255 ? 255 : b | 0) + ')';
  }

  
  function prepare(it) {
    if (it._wv && !it.dyn && it._rev === it.rev) return it;
    var m = rotMatrix(it.rot ? it.rot[0] : 0, it.rot ? it.rot[1] : 0, it.rot ? it.rot[2] : 0), s = it.scale || 1, i;
    var wv = new Array(it.mesh.verts.length), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (i = 0; i < wv.length; i++) {
      var p = applyMat(m, [it.mesh.verts[i][0] * s, it.mesh.verts[i][1] * s, it.mesh.verts[i][2] * s]);
      wv[i] = [p[0] + it.pos[0], p[1] + it.pos[1], p[2] + it.pos[2]];
      if (wv[i][0] < mn[0]) mn[0] = wv[i][0]; if (wv[i][1] < mn[1]) mn[1] = wv[i][1]; if (wv[i][2] < mn[2]) mn[2] = wv[i][2];
      if (wv[i][0] > mx[0]) mx[0] = wv[i][0]; if (wv[i][1] > mx[1]) mx[1] = wv[i][1]; if (wv[i][2] > mx[2]) mx[2] = wv[i][2];
    }
    var fn = [], fc = [];
    for (i = 0; i < it.mesh.faces.length; i++) { fn.push(faceNormal(wv, it.mesh.faces[i])); fc.push(centroid(wv, it.mesh.faces[i])); }
    it._wv = wv; it._fn = fn; it._fc = fc; it._rev = it.rev;
    it._min = mn; it._max = mx; it._c = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2];
    it._r = Math.sqrt(dot(sub(mx, mn), sub(mx, mn))) / 2;
    return it;
  }
  function centroid(v, f) { var s = [0, 0, 0]; f.forEach(function (i) { s[0] += v[i][0]; s[1] += v[i][1]; s[2] += v[i][2]; }); return [s[0] / f.length, s[1] / f.length, s[2] / f.length]; }
  function itemBounds(it) { prepare(it); return { min: it._min, max: it._max, c: it._c, r: it._r }; }

  
  function clipNear(pts, near) {
    var out = [], i, n = pts.length;
    for (i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n], ain = a[2] >= near, bin = b[2] >= near;
      if (ain) out.push(a);
      if (ain !== bin) { var t = (near - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, near]); }
    }
    return out;
  }

  
  function render(ctx, cam, scene) {
    var t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    var B = cameraBasis(cam), W = cam.w, H = cam.h, L = scene.lights || { ambient: 0.42, dir: [], point: [] }, fog = scene.fog || { color: [8, 22, 30], near: 4, far: 26 };
    var far = cam.far + 10, poly = [], stats = { items: 0, faces: 0, drawn: 0, culled: 0 }, items = (scene.stream && scene.stream.enabled !== false && scene.stream.active) ? scene.stream.active : scene.items, i, j, kk;
    var lodMax = scene.lodMax == null ? 2 : scene.lodMax, ex = B.eye[0], ey = B.eye[1], ez = B.eye[2];
    var fx = B.fwd[0], fy = B.fwd[1], fz = B.fwd[2], rx = B.right[0], ry = B.right[1], rz = B.right[2], ux = B.up[0], uy = B.up[1], uz = B.up[2];
    var focal = B.focal, halfW = W / 2, halfH = H / 2, tanV = Math.tan(cam.fov * DEG / 2), near = cam.near, farEff = Math.min(far, fog.far * 1.4);
    var fogNear = fog.near, fogInv = 1 / Math.max(1e-6, fog.far - fog.near), limL1sq = 7.5 * 7.5, limL2sq = 4.2 * 4.2;
    ctx.fillStyle = scene.bg || '#08161e'; ctx.fillRect(0, 0, W, H);
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.visible === false || it.lod > lodMax) continue;
      prepare(it);
      var ic = it._c, qx = ic[0] - ex, qy = ic[1] - ey, qz = ic[2] - ez, xc = qx * rx + qy * ry + qz * rz, yc = qx * ux + qy * uy + qz * uz, zc = qx * fx + qy * fy + qz * fz, ir = it._r;
      if (zc + ir < near || zc - ir > farEff) { stats.culled++; continue; }
      if (Math.abs(xc) > zc * B.tanH + ir + 0.5 || Math.abs(yc) > zc * tanV + ir + 0.5) { stats.culled++; continue; }
      if (it.lod >= 2 && qx * qx + qy * qy + qz * qz > limL2sq) { stats.culled++; continue; }
      if (it.lod >= 1 && qx * qx + qy * qy + qz * qz > limL1sq) { stats.culled++; continue; }
      stats.items++;
      var faces = it.mesh.faces, base = it.color || [180, 180, 180], emissive = it.emissive, wxw = it._wv;
      var warm = emissive ? base : [base[0], base[1] * 0.98, base[2] * 0.945];
      for (j = 0; j < faces.length; j++) {
        var f = faces[j], fn = it._fn[j], fc = it._fc[j];
        var nx = fn[0], ny = fn[1], nz = fn[2], fcx = fc[0], fcy = fc[1], fcz = fc[2];
        if (!it.double && nx * (ex - fcx) + ny * (ey - fcy) + nz * (ez - fcz) <= 0) { stats.culled++; continue; }
        var depth = (fcx - ex) * fx + (fcy - ey) * fy + (fcz - ez) * fz;
        if (depth < near) { stats.culled++; continue; }
        var k = emissive ? Math.max(1, emissive) : lightFace(fn, fc, L);
        if (ny < -0.5 && !emissive) k *= 0.72;
        var spec = (it.spec && !emissive && depth < 8) ? specular(fn, fc, B.eye, L) * it.spec : 0;
        var fv = (depth - fogNear) * fogInv; if (fv < 0) fv = 0; else if (fv > 0.93) fv = 0.93;
        var dmax = depth, scr = [], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, allNear = true, nv = f.length, v, vx, vy, vz, z, sx, sy;
        for (kk = 0; kk < nv; kk++) {
          v = wxw[f[kk]]; vx = v[0] - ex; vy = v[1] - ey; vz = v[2] - ez; z = vx * fx + vy * fy + vz * fz;
          if (z > dmax) dmax = z;
          if (z < near) { allNear = false; break; }
          sx = halfW + focal * (vx * rx + vy * ry + vz * rz) / z; sy = halfH - focal * (vx * ux + vy * uy + vz * uz) / z;
          scr.push(sx, sy); if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
        }
        if (!allNear) {
          var pts = [];
          for (kk = 0; kk < nv; kk++) {
            v = wxw[f[kk]]; vx = v[0] - ex; vy = v[1] - ey; vz = v[2] - ez;
            var pz = vx * fx + vy * fy + vz * fz; if (pz > dmax) dmax = pz;
            pts.push([vx * rx + vy * ry + vz * rz, vx * ux + vy * uy + vz * uz, pz]);
          }
          var cl = clipNear(pts, near);
          if (cl.length < 3) { stats.culled++; continue; }
          scr = []; x0 = 1e9; y0 = 1e9; x1 = -1e9; y1 = -1e9;
          for (kk = 0; kk < cl.length; kk++) {
            z = cl[kk][2]; sx = halfW + focal * cl[kk][0] / z; sy = halfH - focal * cl[kk][1] / z;
            scr.push(sx, sy); if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
          }
        }
        if (x1 < 0 || y1 < 0 || x0 > W || y0 > H || x1 - x0 < 0.4 && y1 - y0 < 0.4) { stats.culled++; continue; }
        stats.faces++;
        var layer = it.floor ? 0 : (it.decal || 3), pa = it.alpha == null ? 1 : it.alpha;
        if (it.soft) poly.push({ d: dmax, layer: layer, s: scr, rgb: shade(base, 1, fog.color, fv, 0), soft: true, a: pa, hl: it.hl });
        else poly.push({ d: dmax, layer: layer, s: scr, col: css(warm, k, fog.color, fv, spec), a: pa, hl: it.hl });
      }
    }
    poly.sort(function (a, b) { return a.layer !== b.layer ? a.layer - b.layer : b.d - a.d; });
    var alphaOn = false, batchCol = null, batchOpen = false;
    for (i = 0; i < poly.length; i++) {
      var p = poly[i], sp = p.s;
      if (!p.soft && !p.hl && p.a >= 1) {
        if (alphaOn) { ctx.globalAlpha = 1; alphaOn = false; }
        if (batchCol !== p.col) { if (batchOpen) ctx.fill(); ctx.beginPath(); ctx.fillStyle = p.col; batchCol = p.col; batchOpen = true; }
        ctx.moveTo(sp[0], sp[1]); for (j = 2; j < sp.length; j += 2) ctx.lineTo(sp[j], sp[j + 1]); ctx.closePath();
        continue;
      }
      if (batchOpen) { ctx.fill(); batchOpen = false; batchCol = null; }
      if (p.a < 1) { ctx.globalAlpha = p.a; alphaOn = true; } else if (alphaOn) { ctx.globalAlpha = 1; alphaOn = false; }
      if (p.soft) {
        var gn = sp.length / 2, k2, gx = 0, gy = 0, gr = 0.01, gd, gdx, gdy;
        for (k2 = 0; k2 < gn; k2++) { gx += sp[k2 * 2]; gy += sp[k2 * 2 + 1]; } gx /= gn; gy /= gn;
        for (k2 = 0; k2 < gn; k2++) { gdx = sp[k2 * 2] - gx; gdy = sp[k2 * 2 + 1] - gy; gd = Math.sqrt(gdx * gdx + gdy * gdy); if (gd > gr) gr = gd; }
        var grd = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr), sc3 = p.rgb;
        grd.addColorStop(0, 'rgba(' + sc3[0] + ',' + sc3[1] + ',' + sc3[2] + ',1)'); grd.addColorStop(0.55, 'rgba(' + sc3[0] + ',' + sc3[1] + ',' + sc3[2] + ',0.5)'); grd.addColorStop(1, 'rgba(' + sc3[0] + ',' + sc3[1] + ',' + sc3[2] + ',0)');
        ctx.fillStyle = grd;
      } else { ctx.fillStyle = p.col; }
      ctx.beginPath(); ctx.moveTo(sp[0], sp[1]);
      for (j = 2; j < sp.length; j += 2) ctx.lineTo(sp[j], sp[j + 1]);
      ctx.closePath(); ctx.fill();
      if (p.hl) { ctx.strokeStyle = 'rgba(255,214,120,0.95)'; ctx.lineWidth = 2; ctx.stroke(); }
    }
    if (batchOpen) ctx.fill();
    ctx.globalAlpha = 1;
    stats.drawn = poly.length;
    stats.labelStats = drawLabels(ctx, cam, B, scene.labels || [], fog, scene);
    stats.ms = +((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(2);
    return stats;
  }
  
  function drawLabels(ctx, cam, B, labels, fog, scene) {
    var i, j, list = [], safe = scene && scene.safe, cull = !!(scene && scene.cull), shift = !!(scene && scene.shiftLabels);
    for (i = 0; i < labels.length; i++) {
      var lb = labels[i]; if (lb.hidden) continue;
      var p = projectPoint(B, cam, lb.p); if (!p || p.z > (lb.maxDist || 8)) continue;
      if (p.x < -80 || p.x > cam.w + 80 || p.y < -40 || p.y > cam.h + 40) continue;
      list.push({ p: p, lb: lb });
    }
    list.sort(function (a, b) { var pa = a.lb.prio || 0, pb = b.lb.prio || 0; return pa !== pb ? pb - pa : a.p.z - b.p.z; });
    var st = { total: list.length, drawn: 0, overlaps: 0, safeHits: 0, obstacleHits: 0, droppedOverlap: 0, droppedSafe: 0, shifted: 0 }, placed = [], obstacles = (scene && scene.obstacles) || [];
    for (i = 0; i < list.length; i++) {
      var q = list[i], t = q.lb, size = t.size || 12, alpha = 1 - clamp((q.p.z - fog.near) / (fog.far - fog.near), 0, 0.6);
      ctx.font = (t.bold === false ? '' : '600 ') + size + 'px "Microsoft YaHei",system-ui,sans-serif';
      if (t._tw == null || t._tt !== t.text) { t._tw = ctx.measureText(t.text).width + 10; t._tt = t.text; }
      var w = t._tw, h = size + 8, x = q.p.x, y = q.p.y;
      var cands = [{ x0: x - w / 2, y0: y - h, x1: x + w / 2, y1: y }];
      if (shift) cands.push({ x0: x - w / 2, y0: y + 4, x1: x + w / 2, y1: y + 4 + h }, { x0: x - w / 2, y0: y - h - 14, x1: x + w / 2, y1: y - 14 }, { x0: x - w - 8, y0: y - h / 2, x1: x - 8, y1: y + h / 2 }, { x0: x + 8, y0: y - h / 2, x1: x + w + 8, y1: y + h / 2 });
      var r = null, ov = false, out = false, obs = false, chosen = 0;
      for (var ci = 0; ci < cands.length; ci++) {
        var cr = cands[ci], cov = false, oobs = false, cout = !!safe && (cr.x0 < safe.minX || cr.x1 > safe.maxX || cr.y0 < safe.minY || cr.y1 > safe.maxY);
        for (j = 0; j < placed.length; j++) { var oo = placed[j]; if (cr.x0 < oo.x1 && cr.x1 > oo.x0 && cr.y0 < oo.y1 && cr.y1 > oo.y0) { cov = true; break; } }
        for (j = 0; j < obstacles.length; j++) { var ob = obstacles[j]; if (cr.x0 < ob.x1 && cr.x1 > ob.x0 && cr.y0 < ob.y1 && cr.y1 > ob.y0) { oobs = true; break; } }
        if (ci === 0) { r = cr; ov = cov; out = cout; obs = oobs; }
        if (!cov && !cout && !oobs) { r = cr; ov = false; out = false; obs = false; chosen = ci; break; }
      }
      if (chosen > 0) st.shifted++;
      if (ov) st.overlaps++; if (out) st.safeHits++; if (obs) st.obstacleHits++;
      if (cull && (ov || out || obs)) { if (ov) st.droppedOverlap++; if (out || obs) st.droppedSafe++; continue; }
      placed.push(r); st.drawn++;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = t.bg || 'rgba(6,18,26,0.78)';
      ctx.fillRect(r.x0, r.y0, w, h);
      ctx.fillStyle = t.color || '#e8f4f6';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t.text, (r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2);
      if (t.pin) { ctx.fillStyle = t.color || '#e8f4f6'; ctx.fillRect(x - 0.5, y - 0.5, 1, 1); }
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    return st;
  }

  
  function rayAABB(o, d, b) {
    var tmin = 0, tmax = 1e9, ax;
    for (ax = 0; ax < 3; ax++) {
      if (Math.abs(d[ax]) < 1e-9) { if (o[ax] < b.min[ax] || o[ax] > b.max[ax]) return -1; continue; }
      var t1 = (b.min[ax] - o[ax]) / d[ax], t2 = (b.max[ax] - o[ax]) / d[ax];
      if (t1 > t2) { var tt = t1; t1 = t2; t2 = tt; }
      if (t1 > tmin) tmin = t1; if (t2 < tmax) tmax = t2;
      if (tmin > tmax) return -1;
    }
    return tmin;
  }
  
  function pickRay(items, o, d, maxT) {
    var best = null, bt = maxT || 1e9, i;
    for (i = 0; i < items.length; i++) {
      var it = items[i]; if (!it.pick || it.visible === false) continue;
      var t = rayAABB(o, d, itemBounds(it));
      if (t >= 0 && t < bt) { bt = t; best = it; }
    }
    return best ? { pick: best.pick, t: bt, item: best, point: [o[0] + d[0] * bt, o[1] + d[1] * bt, o[2] + d[2] * bt] } : null;
  }
  
  function rayFromScreen(cam, sx, sy) {
    var B = cameraBasis(cam), xc = (sx - cam.w / 2) / B.focal, yc = -(sy - cam.h / 2) / B.focal;
    return norm([B.fwd[0] + B.right[0] * xc + B.up[0] * yc, B.fwd[1] + B.right[1] * xc + B.up[1] * yc, B.fwd[2] + B.right[2] * xc + B.up[2] * yc]);
  }

  return { version: '1.2.0', DEG: DEG, clamp: clamp, dot: dot, cross: cross, sub: sub, norm: norm, lerp: lerp, rotMatrix: rotMatrix, applyMat: applyMat, box: box, cylinder: cylinder, sphere: sphere, faceNormal: faceNormal, meshCenter: meshCenter, makeCamera: makeCamera, cameraBasis: cameraBasis, projectPoint: projectPoint, lightFace: lightFace, specular: specular, css: css, prepare: prepare, itemBounds: itemBounds, clipNear: clipNear, render: render, rayAABB: rayAABB, pickRay: pickRay, rayFromScreen: rayFromScreen };
});
