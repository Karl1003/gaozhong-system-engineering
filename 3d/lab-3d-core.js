/* zones/lab/3d/lab-3d-core.js — 全真实验室「3D 器材视窗」轻量渲染内核（P-316）
 * 无第三方库、无 WebGL：纯 Canvas 2D + 透视投影 + 画家算法（远→近）。
 * UMD：浏览器 window.Lab3DCore / Node require() 得到同一对象。
 * 约定：世界坐标 y 向上、单位≈米；相机绕 target 轨道旋转（yaw 水平 / pitch 俯仰 ≥0 俯视）、焦距由 fov 与画布短边决定。
 * 场景 item 四类：{type:'box',x,y,z,w,h,d,rz,color,alpha} / {type:'poly',pts:[[x,y,z]…],color} / {type:'sphere',x,y,z,r,color} / {type:'line',a:[x,y,z],b:[x,y,z],color,width}
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Lab3DCore = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  function rad(d) { return d * Math.PI / 180; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  var LIGHT = norm([0.45, 0.82, 0.55]);

  function makeCamera(o) {
    o = o || {};
    var t = o.target && o.target.length === 3 ? o.target.slice() : [0, 0.8, 0];
    return {
      yaw: o.yaw || 0, pitch: clamp(o.pitch == null ? 22 : o.pitch, -85, 85),
      dist: clamp(o.dist == null ? 6 : o.dist, 0.8, 60), target: t,
      fov: o.fov == null ? 42 : o.fov, w: o.w || 800, h: o.h || 500
    };
  }
  /* 相机基向量：eye=target+dist*(sin yaw cos pitch, sin pitch, cos yaw cos pitch) */
  function cameraBasis(cam) {
    var cy = Math.cos(rad(cam.yaw)), sy = Math.sin(rad(cam.yaw));
    var cp = Math.cos(rad(cam.pitch)), sp = Math.sin(rad(cam.pitch));
    var dir = [sy * cp, sp, cy * cp];
    var eye = [cam.target[0] + dir[0] * cam.dist, cam.target[1] + dir[1] * cam.dist, cam.target[2] + dir[2] * cam.dist];
    var forward = [-dir[0], -dir[1], -dir[2]];
    var right = cross(forward, [0, 1, 0]);
    if (dot(right, right) < 1e-8) right = [1, 0, 0]; else right = norm(right);
    var up = cross(right, forward);
    var focal = (Math.min(cam.w, cam.h) / 2) / Math.tan(rad(cam.fov) / 2);
    return { eye: eye, right: right, up: up, forward: forward, focal: focal };
  }
  function projectWith(basis, cam, p) {
    var q = sub(p, basis.eye);
    var xc = dot(q, basis.right), yc = dot(q, basis.up), zc = dot(q, basis.forward);
    if (zc <= 0.05) return { visible: false, x: 0, y: 0, depth: zc };
    return { visible: true, x: cam.w / 2 + basis.focal * xc / zc, y: cam.h / 2 - basis.focal * yc / zc, depth: zc };
  }
  function project(cam, p) { return projectWith(cameraBasis(cam), cam, p); }

  /* 8 顶点盒子（中心 x,y,z；半尺寸 hw,hh,hd；可绕 Z 轴旋转 rz 度 → 斜面小车倾斜） */
  function boxGeometry(it) {
    var hw = it.w / 2, hh = it.h / 2, hd = it.d / 2;
    var a = rad(it.rz || 0), cr = Math.cos(a), sr = Math.sin(a);
    var v = [];
    var signs = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
    signs.forEach(function (s) {
      var lx = s[0] * hw, ly = s[1] * hh, lz = s[2] * hd;
      var rx = lx * cr - ly * sr + it.x, ry = lx * sr + ly * cr + it.y;
      v.push([rx, ry, lz + it.z]);
    });
    return {
      verts: v,
      faces: [[4, 5, 6, 7], [1, 0, 3, 2], [3, 2, 6, 7], [0, 1, 5, 4], [5, 1, 2, 6], [0, 4, 7, 3]]
    };
  }
  function faceNormal(pts) { return norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); }
  function centroid(pts) {
    var s = [0, 0, 0];
    pts.forEach(function (p) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; });
    return [s[0] / pts.length, s[1] / pts.length, s[2] / pts.length];
  }
  function shade(color, k) {
    var hex = String(color || '#b8c7d9').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var r = parseInt(hex.substr(0, 2), 16), g = parseInt(hex.substr(2, 2), 16), b = parseInt(hex.substr(4, 2), 16);
    return 'rgb(' + Math.round(clamp(r * k, 0, 255)) + ',' + Math.round(clamp(g * k, 0, 255)) + ',' + Math.round(clamp(b * k, 0, 255)) + ')';
  }

  /* 渲染整场景：返回 {drawn, order}（order=已绘制图元的深度序列，升序=远→近，供测试/冒烟核对） */
  function drawScene(ctx, cam, scene) {
    var basis = cameraBasis(cam);
    var prims = [];
    (scene.items || []).forEach(function (it) {
      if (!it || !it.type) return;
      if (it.type === 'box') {
        var g = boxGeometry(it);
        g.faces.forEach(function (f) {
          var pts = f.map(function (i) { return g.verts[i]; });
          var c = centroid(pts);
          var pr = pts.map(function (p) { return projectWith(basis, cam, p); });
          if (pr.some(function (q) { return !q.visible; })) return;
          prims.push({ kind: 'face', depth: dot(sub(c, basis.eye), basis.forward), screen: pr, normal: faceNormal(pts), world: c, color: it.color, alpha: it.alpha });
        });
      } else if (it.type === 'poly') {
        var pr2 = it.pts.map(function (p) { return projectWith(basis, cam, p); });
        if (pr2.some(function (q) { return !q.visible; })) return;
        var c2 = centroid(it.pts);
        prims.push({ kind: 'face', depth: dot(sub(c2, basis.eye), basis.forward), screen: pr2, normal: faceNormal(it.pts), world: c2, color: it.color, alpha: it.alpha });
      } else if (it.type === 'sphere') {
        var pj = projectWith(basis, cam, [it.x, it.y, it.z]);
        if (!pj.visible) return;
        prims.push({ kind: 'sphere', depth: pj.depth, x: pj.x, y: pj.y, r: basis.focal * it.r / pj.depth, color: it.color, alpha: it.alpha });
      } else if (it.type === 'line') {
        var a = projectWith(basis, cam, it.a), b = projectWith(basis, cam, it.b);
        if (!a.visible || !b.visible) return;
        prims.push({ kind: 'line', depth: (a.depth + b.depth) / 2, a: a, b: b, color: it.color, width: it.width || 1.5, alpha: it.alpha });
      }
    });
    prims.sort(function (x, y) { return y.depth - x.depth; });
    var order = [];
    prims.forEach(function (q) {
      order.push(+q.depth.toFixed(4));
      if (q.kind === 'face') {
        var n = q.normal;
        if (dot(n, sub(basis.eye, q.world)) < 0) n = [-n[0], -n[1], -n[2]];
        var k = 0.42 + 0.58 * Math.max(0, dot(n, LIGHT));
        ctx.globalAlpha = q.alpha == null ? 1 : q.alpha;
        ctx.fillStyle = shade(q.color, k);
        ctx.beginPath();
        ctx.moveTo(q.screen[0].x, q.screen[0].y);
        for (var i = 1; i < q.screen.length; i++) ctx.lineTo(q.screen[i].x, q.screen[i].y);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (q.kind === 'sphere') {
        var g2 = ctx.createRadialGradient(q.x - q.r * 0.35, q.y - q.r * 0.35, q.r * 0.1, q.x, q.y, q.r);
        g2.addColorStop(0, shade(q.color, 1.18)); g2.addColorStop(1, shade(q.color, 0.55));
        ctx.fillStyle = g2; ctx.globalAlpha = q.alpha == null ? 1 : q.alpha;
        ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(0.5, q.r), 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      } else if (q.kind === 'line') {
        ctx.globalAlpha = q.alpha == null ? 1 : q.alpha;
        ctx.strokeStyle = q.color || '#9fb2c6'; ctx.lineWidth = q.width;
        ctx.beginPath(); ctx.moveTo(q.a.x, q.a.y); ctx.lineTo(q.b.x, q.b.y); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });
    return { drawn: prims.length, order: order };
  }

  return {
    makeCamera: makeCamera, cameraBasis: cameraBasis, project: project, projectWith: projectWith,
    boxGeometry: boxGeometry, faceNormal: faceNormal, shade: shade, drawScene: drawScene, rad: rad
  };
});