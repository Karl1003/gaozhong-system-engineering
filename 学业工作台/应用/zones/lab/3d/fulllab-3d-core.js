/* fulllab-3d-core.js — 全真实验室 真 3D 内核（P-316 · 工作包 A）
 * 无第三方库、无 WebGL、无构建：纯 JS 数学库 + 相机 + 软件光栅化（Canvas 2D 画家算法）+ 射线拾取。
 * 坐标约定：世界 X 向右、Y 向上、Z 对应 FullLabFPData 的平面 y；单位≈米。
 * 场景 item：{mesh, pos:[x,y,z], rot:[rx,ry,rz](度), color:[r,g,b], alpha, emissive, double, lod, pick, dyn, visible, hl}
 * UMD：浏览器 window.FullLab3DCore / Node require() 得到同一对象，便于离线测试。
 */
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
  /* 欧拉角旋转矩阵（度；R = Rz·Ry·Rx，行主序 9 元） */
  function rotMatrix(rx, ry, rz) {
    var cx = Math.cos(rx * DEG), sx = Math.sin(rx * DEG), cy = Math.cos(ry * DEG), sy = Math.sin(ry * DEG), cz = Math.cos(rz * DEG), sz = Math.sin(rz * DEG);
    return [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx,
      sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx,
      -sy, cy * sx, cy * cx];
  }
  function applyMat(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }

  /* ---------- 网格基元（全部以原点为中心） ---------- */
  function box(w, h, d) {
    var x = w / 2, y = h / 2, z = d / 2;
    return { verts: [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], faces: [[0, 3, 2, 1], [4, 5, 6, 7], [1, 2, 6, 5], [0, 4, 7, 3], [2, 3, 7, 6], [0, 1, 5, 4]] };
  }
  /* 圆柱 / 圆台 / 圆锥：rb 底半径、rt 顶半径（0=锥）、h 高、n 边数；faces 朝外 */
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
  /* 球：n 经、m 纬 */
  function sphere(r, n, m) {
    n = n || 10; m = m || 6; var v = [], f = [], i, k;
    for (k = 0; k <= m; k++) { var ph = k / m * PI; for (i = 0; i < n; i++) { var th = i / n * 2 * PI; v.push([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)]); } }
    for (k = 0; k < m; k++) for (i = 0; i < n; i++) { var j = (i + 1) % n, a = k * n + i, b = k * n + j, c = (k + 1) * n + j, d = (k + 1) * n + i; f.push(k === 0 ? [a, c, d] : (k === m - 1 ? [a, b, c] : [a, b, c, d])); }
    return { verts: v, faces: f };
  }
  function faceNormal(verts, face) { return norm(cross(sub(verts[face[1]], verts[face[0]]), sub(verts[face[2]], verts[face[0]]))); }
  function meshCenter(mesh) { var s = [0, 0, 0]; mesh.verts.forEach(function (p) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }); return [s[0] / mesh.verts.length, s[1] / mesh.verts.length, s[2] / mesh.verts.length]; }

  /* ---------- 相机 ---------- */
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

  /* ---------- 光照 ---------- */
  /* 半球环境光（顶面略亮、立面略暗）+ 高度遮蔽（贴近地面的面略暗、近顶面略亮）+ 点光柔化衰减 */
  function lightFace(n, c, L) {
    var k = L.ambient * (0.90 + 0.10 * (n[1] * 0.5 + 0.5)), i, d, dist2, nd;
    for (i = 0; i < L.dir.length; i++) k += Math.max(0, dot(n, L.dir[i].dir)) * L.dir[i].i;
    for (i = 0; i < L.point.length; i++) {
      d = sub(L.point[i].pos, c); dist2 = dot(d, d); nd = Math.max(0, dot(n, norm(d)));
      k += (nd * 0.88 + nd * nd * 0.12) * L.point[i].i / (1 + L.point[i].k * dist2);
    }
    return k * (0.92 + 0.08 * Math.min(1, Math.max(0, c[1]) / 2.4));
  }
  /* 高光肩部曲线：≤200 保持原值，之上用 tanh 压缩到 255 以内，避免台面/灯面过曝成纯白 */
  function shoulder(v) { return v <= 200 ? v : 200 + 55 * Math.tanh((v - 200) / 55); }
  function specular(n, c, eye, L) {
    var v = norm(sub(eye, c)), s = 0, i, ld, nh;
    for (i = 0; i < L.dir.length; i++) {
      ld = L.dir[i].dir; if (dot(n, ld) <= 0) continue;
      var hx0 = ld[0] + v[0], hy0 = ld[1] + v[1], hz0 = ld[2] + v[2], hl0 = Math.sqrt(hx0 * hx0 + hy0 * hy0 + hz0 * hz0) || 1;
      nh = Math.max(0, (n[0] * hx0 + n[1] * hy0 + n[2] * hz0) / hl0);
      s += Math.pow(nh, 22) * L.dir[i].i * 0.42;
    }
    for (i = 0; i < L.point.length; i++) {
      var d = sub(L.point[i].pos, c), dist = Math.sqrt(dot(d, d)) || 1; ld = [d[0] / dist, d[1] / dist, d[2] / dist];
      if (dot(n, ld) <= 0) continue;
      var hx = ld[0] + v[0], hy = ld[1] + v[1], hz = ld[2] + v[2], hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1; nh = Math.max(0, (n[0] * hx + n[1] * hy + n[2] * hz) / hl);
      s += Math.pow(nh, 20) * L.point[i].i / (1 + L.point[i].k * dist * dist);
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
  function css(col, k, fog, f, spec) { var q = shade(col, k, fog, f, spec); return 'rgb(' + q[0] + ',' + q[1] + ',' + q[2] + ')'; }

  /* ---------- 几何缓存 ---------- */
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

  /* 近平面裁剪（相机空间 z ≥ near） */
  function clipNear(pts, near) {
    var out = [], i, n = pts.length;
    for (i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n], ain = a[2] >= near, bin = b[2] >= near;
      if (ain) out.push(a);
      if (ain !== bin) { var t = (near - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, near]); }
    }
    return out;
  }

  /* ---------- 渲染：返回 {items, faces, drawn, culled, ms} ---------- */
  function render(ctx, cam, scene) {
    var t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    var B = cameraBasis(cam), W = cam.w, H = cam.h, L = scene.lights || { ambient: 0.42, dir: [], point: [] }, fog = scene.fog || { color: [8, 22, 30], near: 4, far: 26 };
    var far = cam.far + 10, poly = [], stats = { items: 0, faces: 0, drawn: 0, culled: 0 }, items = scene.items, i, j;
    ctx.fillStyle = scene.bg || '#08161e'; ctx.fillRect(0, 0, W, H);
    for (i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.visible === false || (it.lod && it.lod > scene.lodMax)) continue;
      prepare(it);
      var qc = sub(it._c, B.eye), zc = dot(qc, B.fwd);
      if (zc + it._r < cam.near || zc - it._r > Math.min(far, fog.far * 1.4)) { stats.culled++; continue; }
      if (Math.abs(dot(qc, B.right)) > zc * B.tanH + it._r + 0.5 || Math.abs(dot(qc, B.up)) > zc * Math.tan(cam.fov * DEG / 2) + it._r + 0.5) { stats.culled++; continue; }
      stats.items++;
      var faces = it.mesh.faces, base = it.color || [180, 180, 180];
      for (j = 0; j < faces.length; j++) {
        var f = faces[j], n = it._fn[j], c = it._fc[j];
        if (!it.double && dot(n, sub(B.eye, c)) <= 0) { stats.culled++; continue; }
        var depth = dot(sub(c, B.eye), B.fwd);
        if (depth < cam.near) { stats.culled++; continue; }
        var k = it.emissive ? Math.max(1, it.emissive) : lightFace(n, c, L);
        if (n[1] < -0.5 && !it.emissive) k *= 0.72;
        var spec = (it.spec && !it.emissive) ? specular(n, c, B.eye, L) * it.spec : 0;
        var warm = it.emissive ? base : [base[0], base[1] * 0.98, base[2] * 0.945];
        var fv = clamp((depth - fog.near) / (fog.far - fog.near), 0, 0.93), pts = [], kk, ok = true;
        for (kk = 0; kk < f.length; kk++) {
          var q = sub(it._wv[f[kk]], B.eye), z = dot(q, B.fwd);
          pts.push([dot(q, B.right), dot(q, B.up), z]);
        }
        var cl = clipNear(pts, cam.near);
        if (cl.length < 3) { stats.culled++; continue; }
        var scr = [], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (kk = 0; kk < cl.length; kk++) {
          var sx = W / 2 + B.focal * cl[kk][0] / cl[kk][2], sy = H / 2 - B.focal * cl[kk][1] / cl[kk][2];
          scr.push(sx, sy); if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
        }
        if (x1 < 0 || y1 < 0 || x0 > W || y0 > H || x1 - x0 < 0.4 && y1 - y0 < 0.4) { stats.culled++; continue; }
        stats.faces++;
        var layer = it.floor ? 0 : (it.decal || 3);
        if (it.soft) { poly.push({ d: depth, layer: layer, s: scr, rgb: shade(base, 1, fog.color, fv, 0), soft: true, a: it.alpha == null ? 1 : it.alpha, hl: it.hl }); }
        else poly.push({ d: depth, layer: layer, s: scr, col: css(warm, k, fog.color, fv, spec), a: it.alpha == null ? 1 : it.alpha, hl: it.hl, e: !!it.emissive });
      }
    }
    poly.sort(function (a, b) { return a.layer !== b.layer ? a.layer - b.layer : b.d - a.d; });
    var alphaOn = false;
    for (i = 0; i < poly.length; i++) {
      var p = poly[i], sp = p.s, gn = sp.length / 2, k2, gx = 0, gy = 0, gr = 0.01, gd, gdx, gdy;
      if (p.a < 1) { if (!alphaOn) { alphaOn = true; } ctx.globalAlpha = p.a; } else if (alphaOn) { ctx.globalAlpha = 1; alphaOn = false; }
      if (p.soft) {
        for (k2 = 0; k2 < gn; k2++) { gx += sp[k2 * 2]; gy += sp[k2 * 2 + 1]; } gx /= gn; gy /= gn;
        for (k2 = 0; k2 < gn; k2++) { gdx = sp[k2 * 2] - gx; gdy = sp[k2 * 2 + 1] - gy; gd = Math.sqrt(gdx * gdx + gdy * gdy); if (gd > gr) gr = gd; }
        var grd = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr), sc3 = p.rgb;
        grd.addColorStop(0, 'rgba(' + sc3[0] + ',' + sc3[1] + ',' + sc3[2] + ',1)'); grd.addColorStop(0.55, 'rgba(' + sc3[0] + ',' + sc3[1] + ',' + sc3[2] + ',0.5)'); grd.addColorStop(1, 'rgba(' + sc3[0] + ',' + sc3[1] + ',' + sc3[2] + ',0)');
        ctx.fillStyle = grd; ctx.strokeStyle = grd;
      } else { ctx.fillStyle = p.col; ctx.strokeStyle = p.col; ctx.lineWidth = 1; ctx.lineJoin = 'round'; }
      ctx.beginPath(); ctx.moveTo(sp[0], sp[1]);
      for (j = 2; j < sp.length; j += 2) ctx.lineTo(sp[j], sp[j + 1]);
      ctx.closePath(); ctx.fill(); if (!p.soft) ctx.stroke();
      if (p.hl) { ctx.strokeStyle = 'rgba(255,214,120,0.95)'; ctx.lineWidth = 2; ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    stats.drawn = poly.length;
    stats.labelStats = drawLabels(ctx, cam, B, scene.labels || [], fog, scene);
    stats.ms = +((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0).toFixed(2);
    return stats;
  }
  /* 标签绘制：高优先级先占位；scene.cull=true 时剔除压叠与超出安全区的标签；scene.shiftLabels=true 时先尝试上下左右候选位避开叠字 */
  function drawLabels(ctx, cam, B, labels, fog, scene) {
    var i, j, list = [], safe = scene && scene.safe, cull = !!(scene && scene.cull), shift = !!(scene && scene.shiftLabels);
    for (i = 0; i < labels.length; i++) {
      var lb = labels[i]; if (lb.hidden) continue;
      var p = projectPoint(B, cam, lb.p); if (!p || p.z > (lb.maxDist || 8)) continue;
      if (p.x < -80 || p.x > cam.w + 80 || p.y < -40 || p.y > cam.h + 40) continue;
      list.push({ p: p, lb: lb });
    }
    list.sort(function (a, b) { var pa = a.lb.prio || 0, pb = b.lb.prio || 0; return pa !== pb ? pb - pa : a.p.z - b.p.z; });
    var st = { total: list.length, drawn: 0, overlaps: 0, safeHits: 0, droppedOverlap: 0, droppedSafe: 0, shifted: 0 }, placed = [];
    for (i = 0; i < list.length; i++) {
      var q = list[i], t = q.lb, size = t.size || 12, alpha = 1 - clamp((q.p.z - fog.near) / (fog.far - fog.near), 0, 0.6);
      ctx.font = (t.bold === false ? '' : '600 ') + size + 'px "Microsoft YaHei",system-ui,sans-serif';
      var w = ctx.measureText(t.text).width + 10, h = size + 8, x = q.p.x, y = q.p.y;
      var cands = [{ x0: x - w / 2, y0: y - h, x1: x + w / 2, y1: y }];
      if (shift) cands.push({ x0: x - w / 2, y0: y + 4, x1: x + w / 2, y1: y + 4 + h }, { x0: x - w / 2, y0: y - h - 14, x1: x + w / 2, y1: y - 14 }, { x0: x - w - 8, y0: y - h / 2, x1: x - 8, y1: y + h / 2 }, { x0: x + 8, y0: y - h / 2, x1: x + w + 8, y1: y + h / 2 });
      var r = null, ov = false, out = false, chosen = 0;
      for (var ci = 0; ci < cands.length; ci++) {
        var cr = cands[ci], cov = false, cout = !!safe && (cr.x0 < safe.minX || cr.x1 > safe.maxX || cr.y0 < safe.minY || cr.y1 > safe.maxY);
        for (j = 0; j < placed.length; j++) { var oo = placed[j]; if (cr.x0 < oo.x1 && cr.x1 > oo.x0 && cr.y0 < oo.y1 && cr.y1 > oo.y0) { cov = true; break; } }
        if (ci === 0) { r = cr; ov = cov; out = cout; }
        if (!cov && !cout) { r = cr; ov = false; out = false; chosen = ci; break; }
      }
      if (chosen > 0) st.shifted++;
      if (ov) st.overlaps++; if (out) st.safeHits++;
      if (cull && (ov || out)) { if (ov) st.droppedOverlap++; if (out) st.droppedSafe++; continue; }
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

  /* ---------- 射线 ---------- */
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
  /* 沿视线拾取：items 需带 pick 标识；返回 {pick, t, item} 或 null */
  function pickRay(items, o, d, maxT) {
    var best = null, bt = maxT || 1e9, i;
    for (i = 0; i < items.length; i++) {
      var it = items[i]; if (!it.pick || it.visible === false) continue;
      var t = rayAABB(o, d, itemBounds(it));
      if (t >= 0 && t < bt) { bt = t; best = it; }
    }
    return best ? { pick: best.pick, t: bt, item: best, point: [o[0] + d[0] * bt, o[1] + d[1] * bt, o[2] + d[2] * bt] } : null;
  }
  /* 屏幕坐标 → 世界射线 */
  function rayFromScreen(cam, sx, sy) {
    var B = cameraBasis(cam), xc = (sx - cam.w / 2) / B.focal, yc = -(sy - cam.h / 2) / B.focal;
    return norm([B.fwd[0] + B.right[0] * xc + B.up[0] * yc, B.fwd[1] + B.right[1] * xc + B.up[1] * yc, B.fwd[2] + B.right[2] * xc + B.up[2] * yc]);
  }

  return { version: '1.0.0', DEG: DEG, clamp: clamp, dot: dot, cross: cross, sub: sub, norm: norm, lerp: lerp, rotMatrix: rotMatrix, applyMat: applyMat, box: box, cylinder: cylinder, sphere: sphere, faceNormal: faceNormal, meshCenter: meshCenter, makeCamera: makeCamera, cameraBasis: cameraBasis, projectPoint: projectPoint, lightFace: lightFace, specular: specular, css: css, prepare: prepare, itemBounds: itemBounds, clipNear: clipNear, render: render, rayAABB: rayAABB, pickRay: pickRay, rayFromScreen: rayFromScreen };
});
