/* phy-graph-model.js — P-02 阶段 B 纯数学/物理模型层（无 DOM、无 eval，Node 与浏览器共用）
 * 职责：分段定义域、斜率（切线/平均）、面积（代数和/绝对值和，解析积分+零点切分）、
 *       交点（相遇/速度相等语义由配置给）、有效数字格式化、WBExact 有理数桥、单位换算与等效有效值。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.PhyGraphModel = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var EPS = 1e-9, MINUS = '−';

  /* 把描述子 {kind, from, to, ...系数} 编译为内部段 */
  function segOf(d) {
    var k = d.kind, from = Number(d.from), to = Number(d.to), fn, prim, deriv;
    if (!(to > from)) throw new Error('段终点必须大于起点: ' + from + '..' + to);
    if (k === 'const') {
      fn = function () { return d.v; };
      prim = function (x) { return d.v * x; };
      deriv = function () { return 0; };
    } else if (k === 'linear') {
      fn = function (x) { return d.k * x + d.b; };
      prim = function (x) { return d.k * x * x / 2 + d.b * x; };
      deriv = function () { return d.k; };
    } else if (k === 'quad') {
      fn = function (x) { return d.a * x * x + d.b * x + d.c; };
      prim = function (x) { return d.a * x * x * x / 3 + d.b * x * x / 2 + d.c * x; };
      deriv = function (x) { return 2 * d.a * x + d.b; };
    } else if (k === 'lamp') {
      fn = function (x) {
        if (d.negPassthrough) return x < 0 ? -d.A * Math.pow(-x, d.p) : d.A * Math.pow(x, d.p);
        return x > 0 ? d.A * Math.pow(x, d.p) : 0;
      };
      prim = null; /* 非线性用 Simpson 数值积分 */
      deriv = function (x) {
        if (Math.abs(x) < 1e-9) return d.p >= 1 ? 0 : NaN;
        return Math.abs(x) > 1e-9 ? d.A * d.p * Math.pow(Math.abs(x), d.p - 1) : 0;
      };
    } else if (k === 'pow') {
      fn = function (x) { return x >= 0 ? d.k * Math.pow(x, d.p) : 0; };
      prim = function (x) { return x >= 0 ? d.k * Math.pow(x, d.p + 1) / (d.p + 1) : 0; };
      deriv = function (x) { return x > 1e-9 ? d.k * d.p * Math.pow(x, d.p - 1) : (d.p >= 1 ? 0 : NaN); };
    } else if (k === 'sin') {
      fn = function (x) { return d.A * Math.sin(d.w * x + d.phi); };
      prim = function (x) { return -d.A / d.w * Math.cos(d.w * x + d.phi); };
      deriv = function (x) { return d.A * d.w * Math.cos(d.w * x + d.phi); };
    } else {
      throw new Error('未知段类型: ' + k);
    }
    return { from: from, to: to, kind: k, raw: d, fn: fn, prim: prim, deriv: deriv };
  }

  function mkSegments(list) { return list.map(segOf).sort(function (a, b) { return a.from - b.from; }); }

  /* Simpson 数值积分（用于小灯泡等非线性段） */
  function simpson(fn, a, b, n) {
    if (b <= a) return 0;
    n = n || 400; if (n % 2) n++;
    var h = (b - a) / n, s = fn(a) + fn(b);
    for (var i = 1; i < n; i++) s += fn(a + i * h) * (i % 2 ? 4 : 2);
    return s * h / 3;
  }

  function segAt(segs, x) {
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      if (x >= s.from - EPS && x <= s.to + EPS) return s;
    }
    return null;
  }

  function evalAt(segs, x) {
    var s = segAt(segs, x);
    return s ? s.fn(x) : null;
  }

  function domainOf(segs, timeAxis) {
    var lo = segs[0].from, hi = segs[segs.length - 1].to;
    if (timeAxis && lo < 0) lo = 0; /* 坑5：时间轴不允许负 t */
    return { min: lo, max: hi };
  }

  /* 切线斜率（解析导数），并检查是否落在分段交接折点 */
  function slopeAt(segs, x) {
    var s = segAt(segs, x);
    if (!s) return null;
    var v = s.deriv(x);
    if (!isFinite(v)) return null;
    var dl = null, dr = null;
    if (x > s.from + EPS) dl = s.deriv(x - EPS); else dl = v;
    if (x < s.to - EPS) dr = s.deriv(x + EPS); else dr = v;
    var prev = null, next = null;
    for (var i = 0; i < segs.length; i++) {
      if (Math.abs(segs[i].to - x) < 1e-7 && i + 1 < segs.length) { prev = segs[i]; next = segs[i + 1]; }
    }
    var jump = prev && next ? (Math.abs(prev.deriv(x) - next.deriv(x)) > 1e-6 || Math.abs(prev.fn(x) - next.fn(x)) > 1e-4) : (dl !== null && dr !== null && Math.abs(dl - dr) > 1e-4);
    return { value: v, atCorner: !!jump, kind: s.kind, label: prev && next ? '分段交接点（左右斜率可能不同，此处取左段外推或按段说明）' : '' };
  }

  function avgSlope(segs, a, b) {
    if (!(b - a > EPS)) return null;
    var ya = evalAt(segs, a), yb = evalAt(segs, b);
    if (ya === null || yb === null) return null;
    return { value: (yb - ya) / (b - a), a: a, b: b };
  }

  /* 段内解析积分 */
  function segIntegral(s, a, b) {
    if (b - a < EPS) return 0;
    if (s.prim) return s.prim(b) - s.prim(a);
    return simpson(s.fn, a, b, 600);
  }

  function integrate(segs, a, b) {
    var d = domainOf(segs, false);
    a = Math.max(a, d.min); b = Math.min(b, d.max);
    if (!(b > a + EPS)) return 0;
    var pts = [a], sum = 0;
    segs.forEach(function (s) { if (s.from > a + EPS && s.from < b - EPS) pts.push(s.from); });
    pts.push(b); pts.sort(function (x, y) { return x - y; });
    for (var i = 0; i < pts.length - 1; i++) {
      var u = pts[i], v = pts[i + 1], s = segAt(segs, (u + v) / 2) || segAt(segs, u) || segAt(segs, v);
      if (s) sum += segIntegral(s, u, v);
    }
    return sum;
  }

  /* 零点：线性/常数段解析求根 + 数值段二分，保证分段线性面积精确 */
  function rootsInInterval(segs, a, b) {
    var roots = [];
    function push(r) {
      if (r <= a + 1e-7 || r >= b - 1e-7) return;
      for (var j = 0; j < roots.length; j++) if (Math.abs(roots[j] - r) < 1e-6) return;
      roots.push(r);
    }
    segs.forEach(function (s) {
      var u = Math.max(a, s.from), v = Math.min(b, s.to);
      if (v - u < EPS) return;
      if (s.kind === 'const' || s.kind === 'linear' || s.kind === 'pow') {
        if (s.kind === 'pow') { var rp = s.raw.k === 0 ? u : 0; if (s.raw.k !== 0) push(rp); }
        else {
          var k = s.kind === 'const' ? 0 : s.raw.k, bb = s.kind === 'const' ? s.raw.v : s.raw.b;
          if (Math.abs(k) > EPS) { var r = -bb / k; if (r >= u - 1e-7 && r <= v + 1e-7) push(r); }
        }
      } else {
        var N = 200, du = (v - u) / N, px = u, pf = s.fn(u);
        for (var i = 1; i <= N; i++) {
          var xx = u + i * du, fx = s.fn(xx);
          if (pf === 0) push(px);
          else if ((pf < 0 && fx > 0) || (pf > 0 && fx < 0)) {
            var l = px, r = xx, fl = pf;
            for (var it = 0; it < 50; it++) { var m = (l + r) / 2, fm = s.fn(m); if ((fl < 0 && fm < 0) || (fl > 0 && fm > 0)) { l = m; fl = fm; } else r = m; }
            push((l + r) / 2);
          }
          px = xx; pf = fx;
        }
      }
    });
    roots.sort(function (x, y) { return x - y; });
    return roots;
  }

  /* 面积统计：signedArea 代数和（v–t 即位移）、posArea/negArea、absArea 绝对值和（v–t 即路程） */
  function areaStats(segs, a, b) {
    var d = domainOf(segs, true), lo0 = Math.min(a, b), hi0 = Math.max(a, b);
    a = Math.max(lo0, d.min); b = Math.min(hi0, d.max);
    if (!(b > a + EPS)) return { a: a, b: a, signedArea: 0, posArea: 0, negArea: 0, absArea: 0 };
    var bounds = [a, b];
    segs.forEach(function (s) { if (s.from > a + EPS && s.from < b - EPS) bounds.push(s.from); if (s.to > a + EPS && s.to < b - EPS) bounds.push(s.to); });
    bounds.sort(function (x, y) { return x - y; });
    var roots = [a].concat(rootsInInterval(segs, a, b)).concat(bounds, [b]);
    roots = roots.filter(function (x, i, arr) { return i === 0 || Math.abs(x - arr[i - 1]) > 1e-7; }).sort(function (x, y) { return x - y; });
    var pos = 0, neg = 0;
    for (var i = 0; i < roots.length - 1; i++) {
      var u = roots[i], v = roots[i + 1], mid = (u + v) / 2, val = integrate(segs, u, v), fv = evalAt(segs, mid);
      var isPos = fv !== null ? fv >= 0 : val >= 0;
      if (isPos) pos += Math.abs(val); else neg -= Math.abs(val);
    }
    return { a: a, b: b, posArea: pos, negArea: neg, signedArea: pos + neg, absArea: pos - neg };
  }

  /* 两曲线交点：线性-线性精确解 + 数值段二分 */
  function intersections(segsA, segsB, xMin, xMax) {
    var da = domainOf(segsA, false), db = domainOf(segsB, false);
    var lo = Math.max(xMin == null ? da.min : xMin, da.min, db.min), hi = Math.min(xMax == null ? da.max : xMax, da.max, db.max);
    var pts = [];
    function push(x, y) {
      if (x < lo - 1e-7 || x > hi + 1e-7) return;
      for (var j = 0; j < pts.length; j++) if (Math.abs(pts[j].x - x) < 1e-5) return;
      pts.push({ x: Number(x.toFixed(8)), y: Number(y.toFixed(8)) });
    }
    for (var i = 0; i < segsA.length; i++) {
      for (var j = 0; j < segsB.length; j++) {
        var sa = segsA[i], sb = segsB[j], u = Math.max(sa.from, sb.from, lo), v = Math.min(sa.to, sb.to, hi);
        if (v - u < EPS) continue;
        var la = sa.kind === 'linear' || sa.kind === 'const', lb = sb.kind === 'linear' || sb.kind === 'const';
        if (la && lb) {
          var k1 = sa.kind === 'const' ? 0 : sa.raw.k, b1 = sa.kind === 'const' ? sa.raw.v : sa.raw.b;
          var k2 = sb.kind === 'const' ? 0 : sb.raw.k, b2 = sb.kind === 'const' ? sb.raw.v : sb.raw.b;
          if (Math.abs(k1 - k2) > EPS) { var xx = (b2 - b1) / (k1 - k2); if (xx >= u - 1e-7 && xx <= v + 1e-7) push(xx, k1 * xx + b1); }
          else if (Math.abs(b1 - b2) < 1e-7) { push(u, b1); push(v, b1); } /* 整段重合 */
        } else {
          var N = 200, du = (v - u) / N, px = u, pf = sa.fn(u) - sb.fn(u);
          for (var t = 1; t <= N; t++) {
            var q = u + t * du, fq = sa.fn(q) - sb.fn(q);
            if (pf === 0) push(px, sa.fn(px));
            else if ((pf < 0 && fq > 0) || (pf > 0 && fq < 0)) {
              var L = px, R = q, fL = pf;
              for (var k = 0; k < 48; k++) { var m = (L + R) / 2, fm = sa.fn(m) - sb.fn(m); if ((fL < 0 && fm < 0) || (fL > 0 && fm > 0)) { L = m; fL = fm; } else R = m; }
              push((L + R) / 2, sa.fn((L + R) / 2));
            }
            px = q; pf = fq;
          }
        }
      }
    }
    return pts;
  }

  /* 截距：x=0 处的值（初位置 x0 或初速度 v0） */
  function interceptY(segs) {
    return evalAt(segs, 0);
  }

  /* 坑6：有效数字格式化（物理读图默认 2 位，可切 3 位） */
  function formatSig(v, digits) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    if (Math.abs(v) < 1e-12) return '0';
    digits = digits || 2;
    var exp = Math.floor(Math.log10(Math.abs(v))), s;
    if (exp >= 6 || exp <= -4) s = v.toExponential(digits - 1).replace('-', MINUS);
    else s = v.toFixed(Math.max(0, digits - 1 - exp)).replace('-', MINUS);
    return s;
  }

  /* 需求8：复用 WBExact 有理数精确值（分母不太大时给精确分数，不给无限近似冒充精确） */
  function exactWithLib(v, digits, lib) {
    var dec = formatSig(v, digits);
    if (lib && typeof lib.toRat === 'function' && typeof lib.fmtRat === 'function') {
      var r = lib.toRat(v);
      if (r && r.d > 0 && r.d <= 12 && Math.abs(r.n) <= 99 && Math.abs(r.n / r.d - v) < 1e-7) return { exact: lib.fmtRat(r), decimal: dec, hasExact: true };
    }
    return { exact: null, decimal: dec, hasExact: false };
  }

  /* 坑2：单位与量纲换算（面积单位 = 纵轴单位 × 横轴单位） */
  function mulUnit(uy, ux) {
    var key = uy + '*' + ux;
    var table = { 'm/s*s': 'm', 'A*s': 'C', 'V*s': 'Wb', 'N*s': 'N·m' };
    return table[key] || (uy + '·' + ux);
  }

  /* 坑7：等效发热有效值 I_eff = sqrt( (1/(b-a)) ∫ i² dt )，与面积 q 完全分开 */
  function sqPrimOf(s) {
    var d = s.raw;
    if (s.kind === 'const') return function (x) { return d.v * d.v * x; };
    if (s.kind === 'linear') return function (x) { return d.k * d.k * x * x * x / 3 + d.k * d.b * x * x + d.b * d.b * x; };
    return null;
  }
  function rmsCurrent(segs, a, b) {
    if (!(b - a > EPS)) return null;
    var pts = [a];
    segs.forEach(function (s) { if (s.from > a + EPS && s.from < b - EPS) pts.push(s.from); });
    pts.push(b); pts.sort(function (x, y) { return x - y; });
    var sum = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var u = pts[i], v = pts[i + 1], s = segAt(segs, (u + v) / 2), sp = s && sqPrimOf(s);
      sum += sp ? sp(v) - sp(u) : (s ? simpson(function (x) { var f = s.fn(x); return f * f; }, u, v, 800) : 0);
    }
    return Math.sqrt(Math.max(0, sum / (b - a)));
  }

  /* 电阻读数：严格用 U/I（物理定义），绝不用非线性曲线的切线导数 */
  function resistance(uVal, iVal) {
    if (iVal === null || iVal === undefined || Math.abs(iVal) < EPS) return null;
    return uVal / iVal;
  }

  function ticks(lo, hi, st) {
    var arr = [], k0 = Math.ceil(lo / st - 1e-9), k1 = Math.floor(hi / st + 1e-9);
    for (var k = k0; k <= k1; k++) arr.push(Number((k * st).toFixed(8)));
    return arr;
  }

  return {
    ticks: ticks,
    mkSegments: mkSegments, evalAt: evalAt, domainOf: domainOf, segAt: segAt,
    slopeAt: slopeAt, avgSlope: avgSlope, integrate: integrate, areaStats: areaStats,
    rootsInInterval: rootsInInterval, intersections: intersections, interceptY: interceptY,
    formatSig: formatSig, exactWithLib: exactWithLib, mulUnit: mulUnit, rmsCurrent: rmsCurrent,
    resistance: resistance, simpson: simpson
  };
});
