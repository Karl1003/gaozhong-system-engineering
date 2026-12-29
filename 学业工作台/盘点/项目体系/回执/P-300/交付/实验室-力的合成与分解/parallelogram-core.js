/* 力的合成与分解 · 核心（纯函数，无 DOM，可在 Node 中验收）
 * 项目：P-300 巧传成范 · 实验室攻坚 · 模块 lab.forces.parallelogram
 * 约定：角度单位「度」；力单位 N（无量纲记，不默认加单位）。
 * 口径：平行四边形定则（共点力）；F1 沿 x 轴正向，F2 与 F1 夹角 theta。
 */
(function (root) {
  'use strict';
  var DEG = Math.PI / 180;

  function round(x, n) {
    var p = Math.pow(10, n == null ? 3 : n);
    return Math.round(x * p) / p;
  }

  // 合成：已知 F1、F2、夹角 theta → 合力 R（大小、与 F1 的夹角）、沿 F1 / 垂直 F1 的分量
  function resolve(F1, F2, thetaDeg) {
    var th = thetaDeg * DEG;
    var rx = F1 + F2 * Math.cos(th);
    var ry = F2 * Math.sin(th);
    var R = Math.sqrt(rx * rx + ry * ry);
    var angle = R < 1e-9 ? 0 : Math.atan2(ry, rx) / DEG;
    return {
      F1: F1, F2: F2, theta: thetaDeg,
      R: R, angle: angle,
      par: rx, perp: ry,
      rx: rx, ry: ry,
      identity: F1 * F1 + F2 * F2 + 2 * F1 * F2 * Math.cos(th)
    };
  }

  // 合成（按两分力各自的方向角）：dir1、dir2 为相对 x 轴的度数；theta = dir2 - dir1
  function resolveByDirs(F1, F2, dir1, dir2) {
    var th = dir2 - dir1;
    var thR = th * DEG;
    var rx = F1 * Math.cos(dir1 * DEG) + F2 * Math.cos(dir2 * DEG);
    var ry = F1 * Math.sin(dir1 * DEG) + F2 * Math.sin(dir2 * DEG);
    var R = Math.sqrt(rx * rx + ry * ry);
    var dirR = R < 1e-9 ? 0 : Math.atan2(ry, rx) / DEG;
    return { F1: F1, F2: F2, dir1: dir1, dir2: dir2, theta: th, R: R, dirR: dirR, angle: dirR - dir1, rx: rx, ry: ry };
  }

  // 分解：已知合力 R 与两分力方向，alpha = R 与 F1 的夹角，beta = R 与 F2 的夹角
  // F1 = R·sinβ / sin(α+β)，F2 = R·sinα / sin(α+β)
  function decompose(R, alphaDeg, betaDeg) {
    var a = alphaDeg * DEG, b = betaDeg * DEG;
    var s = Math.sin(a + b);
    if (Math.abs(s) < 1e-9) return null;
    var F1 = R * Math.sin(b) / s;
    var F2 = R * Math.sin(a) / s;
    // 重建：F1 方向为 -alpha（R 下方），F2 方向为 +beta（R 上方），合力方向应为 0（沿 R）
    var rebuilt = resolveByDirs(F1, F2, -alphaDeg, betaDeg);
    return {
      R: R, alpha: alphaDeg, beta: betaDeg, F1: F1, F2: F2, theta: alphaDeg + betaDeg,
      rebuiltR: rebuilt.R, rebuiltDir: rebuilt.dirR
    };
  }

  // 正交分解：F 沿 dirDeg 方向 → x / y 分量
  function components(F, dirDeg) {
    var d = dirDeg * DEG;
    return { x: F * Math.cos(d), y: F * Math.sin(d) };
  }

  // 力的三角形定则：首尾相接 F1 + F2 = R（返回三点，供绘图）
  function triangle(F1, F2, thetaDeg) {
    var th = thetaDeg * DEG;
    var A = [F1, 0];
    var B = [F1 + F2 * Math.cos(th), F2 * Math.sin(th)];
    return { O: [0, 0], A: A, B: B };
  }

  var api = { round: round, resolve: resolve, resolveByDirs: resolveByDirs, decompose: decompose, components: components, triangle: triangle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ParallelogramCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
