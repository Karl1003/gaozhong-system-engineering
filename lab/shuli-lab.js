/* shuli-lab.js · 数理深潜（ShuliLab）
   纯数据 / 求值模型，无 DOM、无全局状态：7 族函数参数化 + 运动与函数联动（x-t / v-t）。
   Node 可 require，浏览器挂 window.ShuliLab；界面与动效见 shuli-lab-view.js。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ShuliLab = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VERSION = '1.1.0';
  var PI = Math.PI;
  var EPS = 1e-9;

  function clamp(v, lo, hi) {
    v = Number(v);
    if (!isFinite(v)) v = lo;
    return Math.max(lo, Math.min(hi, v));
  }
  function isnum(v) { return typeof v === 'number' && isFinite(v); }
  function num(v, digits) {
    if (!isnum(v)) return '—';
    var d = digits == null ? 2 : digits;
    var s = Number(v).toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    if (s === '-0' || s === '') s = '0';
    return s;
  }
  function signed(v, digits) {
    var s = num(Math.abs(v), digits);
    return (v < 0 ? ' - ' : ' + ') + s;
  }
  function copy(o) {
    var r = {}, k;
    for (k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k];
    return r;
  }

  /* ---------- 七族函数 ---------- */

  var FAMILY_ORDER = ['linear', 'quadratic', 'inverse', 'power', 'exponential', 'logarithmic', 'trigonometric'];

  var FAMILIES = {
    linear: {
      id: 'linear', order: 1, name: '一次函数', en: 'linear function', stage: '初中 · 八年级下册',
      form: 'y = kx + b（k ≠ 0）', accent: 'gold',
      defs: [
        { key: 'k', label: '斜率 k', min: -4, max: 4, step: 0.1, def: 1 },
        { key: 'b', label: '纵截距 b', min: -4, max: 4, step: 0.1, def: 0 }
      ],
      eval: function (x, p) { return p.k * x + p.b; },
      formula: function (p) {
        if (Math.abs(p.k) < EPS) return 'y = ' + num(p.b) + '（常值函数）';
        var s = 'y = ' + (Math.abs(p.k - 1) < EPS ? '' : Math.abs(p.k + 1) < EPS ? '-' : num(p.k)) + 'x';
        if (Math.abs(p.b) > EPS) s += signed(p.b);
        return s;
      },
      warning: function (p) {
        return Math.abs(p.k) < EPS ? 'k = 0 时退化为常值函数 y = ' + num(p.b) + '，不属于一次函数（一次函数要求 k ≠ 0）。' : '';
      },
      props: function (p) {
        var zero = Math.abs(p.k) < EPS ? '无零点（与 x 轴平行或重合）' : 'x = ' + num(-p.b / p.k);
        return [
          ['定义域', 'R（全体实数）'],
          ['值域', Math.abs(p.k) < EPS ? '{' + num(p.b) + '}' : 'R'],
          ['单调性', Math.abs(p.k) < EPS ? '常值函数，无单调性' : (p.k > 0 ? '在 R 上单调递增' : '在 R 上单调递减')],
          ['奇偶性', Math.abs(p.b) < EPS ? '奇函数（过原点）' : '非奇非偶'],
          ['零点', zero],
          ['关键点', '与 y 轴交于 (0, ' + num(p.b) + ')；k 决定倾斜程度，b 决定上下平移']
        ];
      }
    },

    quadratic: {
      id: 'quadratic', order: 2, name: '二次函数', en: 'quadratic function', stage: '初中 · 九年级（高中必修一深化）',
      form: 'y = a(x − h)² + k（a ≠ 0）', accent: 'blue',
      defs: [
        { key: 'a', label: '二次项系数 a', min: -2, max: 2, step: 0.1, def: 1 },
        { key: 'h', label: '顶点横坐标 h', min: -3, max: 3, step: 0.1, def: 0 },
        { key: 'k', label: '顶点纵坐标 k', min: -3, max: 3, step: 0.1, def: 0 }
      ],
      eval: function (x, p) { return p.a * (x - p.h) * (x - p.h) + p.k; },
      formula: function (p) {
        if (Math.abs(p.a) < EPS) return 'y = ' + num(p.k) + '（a = 0，退化为常值函数）';
        var s = 'y = ' + (Math.abs(p.a - 1) < EPS ? '' : Math.abs(p.a + 1) < EPS ? '-' : num(p.a));
        if (Math.abs(p.h) < EPS) s += 'x²';
        else s += '(x ' + (p.h > 0 ? '- ' : '+ ') + num(Math.abs(p.h)) + ')²';
        if (Math.abs(p.k) > EPS) s += signed(p.k);
        return s;
      },
      standard: function (p) { return quadraticStandard(p); },
      warning: function (p) {
        return Math.abs(p.a) < EPS ? 'a = 0 时不是二次函数（图象退化为常值直线）；二次函数必须 a ≠ 0。' : '';
      },
      props: function (p) {
        var a = p.a, b = -2 * a * p.h, c = a * p.h * p.h + p.k;
        var disc = b * b - 4 * a * c;
        var roots = Math.abs(a) < EPS ? '退化为常值函数，无抛物线零点讨论'
          : (disc > EPS ? 'Δ > 0：两个不等实根' : (Math.abs(disc) <= EPS ? 'Δ = 0：两个相等实根 x = ' + num(p.h) : 'Δ < 0：无实数根'));
        return [
          ['顶点 / 对称轴', '(' + num(p.h) + ', ' + num(p.k) + ') · x = ' + num(p.h)],
          ['开口方向', Math.abs(a) < EPS ? 'a = 0（退化）' : (a > 0 ? '向上（a > 0），有最小值' : '向下（a < 0），有最大值')],
          ['值域', Math.abs(a) < EPS ? '{' + num(p.k) + '}' : (a > 0 ? '[' + num(p.k) + ', +∞)' : '(-∞, ' + num(p.k) + ']')],
          ['单调性', Math.abs(a) < EPS ? '无单调性' : (a > 0 ? '(-∞, ' + num(p.h) + '] 减；[' + num(p.h) + ', +∞) 增' : '(-∞, ' + num(p.h) + '] 增；[' + num(p.h) + ', +∞) 减')],
          ['判别式 Δ', num(disc) + '（' + roots + '）'],
          ['一般式', quadraticStandard(p)]
        ];
      }
    },

    inverse: {
      id: 'inverse', order: 3, name: '反比例函数', en: 'inverse proportional function', stage: '初中 · 九年级下册',
      form: 'y = k / x（k ≠ 0）', accent: 'green',
      defs: [
        { key: 'k', label: '比例系数 k', min: -4, max: 4, step: 0.1, def: 2 }
      ],
      eval: function (x, p) { return Math.abs(x) < EPS ? NaN : p.k / x; },
      formula: function (p) {
        if (Math.abs(p.k) < EPS) return 'y = 0（x ≠ 0，k = 0 退化）';
        return 'y = ' + num(p.k) + ' / x' + (Math.abs(p.k - 1) < EPS ? '（即 y = 1/x）' : Math.abs(p.k + 1) < EPS ? '（即 y = -1/x）' : '');
      },
      warning: function (p) {
        return Math.abs(p.k) < EPS ? 'k = 0 时 y = 0（x ≠ 0），不构成反比例函数（反比例函数要求 k ≠ 0）。' : '';
      },
      props: function (p) {
        return [
          ['定义域', '{x | x ≠ 0}'],
          ['值域', Math.abs(p.k) < EPS ? '{0}' : '{y | y ≠ 0}'],
          ['单调性', Math.abs(p.k) < EPS ? '常值（每支上）' : (p.k > 0 ? '每个象限内单调递减（不能跨象限说）' : '每个象限内单调递增（不能跨象限说）')],
          ['奇偶性', '奇函数（关于原点中心对称）'],
          ['渐近线', 'x = 0（y 轴）与 y = 0（x 轴）'],
          ['所在象限', Math.abs(p.k) < EPS ? 'x 轴上除原点' : (p.k > 0 ? '一、三象限' : '二、四象限')]
        ];
      }
    },

    power: {
      id: 'power', order: 4, name: '幂函数', en: 'power function', stage: '高中 · 必修第一册',
      form: 'y = x^α（α 为常数）', accent: 'violet',
      defs: [
        { key: 'alpha', label: '指数 α', min: -2, max: 3, step: 0.5, def: 2 }
      ],
      eval: function (x, p) {
        var a = p.alpha;
        if (Math.abs(a) < EPS) return Math.abs(x) < EPS ? NaN : 1;
        if (Math.abs(x) < EPS && a < 0) return NaN;
        var isInt = Math.abs(a - Math.round(a)) < EPS;
        if (x < 0 && !isInt) return NaN;
        return Math.pow(x, a);
      },
      formula: function (p) {
        var a = p.alpha;
        if (Math.abs(a - 1) < EPS) return 'y = x（正比例，α = 1）';
        if (Math.abs(a - 2) < EPS) return 'y = x²（α = 2）';
        if (Math.abs(a - 3) < EPS) return 'y = x³（α = 3）';
        if (Math.abs(a - 0.5) < EPS) return 'y = √x（α = 1/2）';
        if (Math.abs(a + 1) < EPS) return 'y = 1/x（α = -1）';
        if (Math.abs(a) < EPS) return 'y = 1（x ≠ 0，α = 0 常值）';
        return 'y = x^' + num(a);
      },
      warning: function (p) {
        return Math.abs(p.alpha) < EPS ? 'α = 0 时 y = 1（x ≠ 0），是常值函数，不体现幂函数变化。' : '';
      },
      props: function (p) {
        var a = p.alpha;
        var isInt = Math.abs(a - Math.round(a)) < EPS;
        var dom = Math.abs(a) < EPS ? '{x | x ≠ 0}' : (isInt ? (a > 0 ? 'R' : '{x | x ≠ 0}') : (a === 0.5 ? '[0, +∞)' : '[0, +∞)'));
        var odd = isInt && Math.abs(Math.round(a) % 2) === 1;
        var even = isInt && Math.abs(Math.round(a) % 2) === 0;
        return [
          ['定义域', dom],
          ['值域', Math.abs(a) < EPS ? '{1}' : (a > 0 ? (a === 0.5 ? '[0, +∞)' : (odd ? 'R' : '[0, +∞)')) : (odd ? '{y | y ≠ 0}' : '(0, +∞)'))],
          ['定点', Math.abs(a) < EPS ? '(1, 1)（x ≠ 0）' : (a > 0 ? '(0, 0) 与 (1, 1)' : '(1, 1)')],
          ['单调性', Math.abs(a) < EPS ? '常值' : (a > 0 ? '在 (0, +∞) 上单调递增' : '在 (0, +∞) 上单调递减')],
          ['奇偶性', odd ? '奇函数' : (even ? '偶函数' : '非奇非偶（α 为非整数）')],
          ['增长形态', a > 1 ? 'α > 1：增长越来越快' : (a > 0 ? '0 < α < 1：增长越来越慢' : 'α < 0：双曲线型，有坐标轴渐近线')]
        ];
      }
    },

    exponential: {
      id: 'exponential', order: 5, name: '指数函数', en: 'exponential function', stage: '高中 · 必修第一册',
      form: 'y = a^x（a > 0，a ≠ 1）', accent: 'gold',
      defs: [
        { key: 'a', label: '底数 a', min: 0.2, max: 3, step: 0.05, def: 2 }
      ],
      eval: function (x, p) {
        if (p.a <= 0) return NaN;
        return Math.pow(p.a, x);
      },
      formula: function (p) { return 'y = ' + num(p.a) + '^x'; },
      warning: function (p) {
        return Math.abs(p.a - 1) < 1e-6 ? 'a = 1 时 y = 1 是常值函数，不是指数函数（指数函数要求 a > 0 且 a ≠ 1）。' : '';
      },
      props: function (p) {
        var inc = p.a > 1;
        return [
          ['定义域', 'R（全体实数）'],
          ['值域', '(0, +∞)'],
          ['定点', '(0, 1)（无论 a 取何值都过此点）'],
          ['单调性', Math.abs(p.a - 1) < 1e-6 ? '常值（a = 1，退化）' : (inc ? '在 R 上单调递增（a > 1）' : '在 R 上单调递减（0 < a < 1）')],
          ['渐近线', 'y = 0（x 轴）'],
          ['反函数', 'y = log_a x（与对数函数关于 y = x 对称）']
        ];
      },
      pairWith: 'logarithmic'
    },

    logarithmic: {
      id: 'logarithmic', order: 6, name: '对数函数', en: 'logarithmic function', stage: '高中 · 必修第一册',
      form: 'y = log_a x（a > 0，a ≠ 1）', accent: 'cyan',
      defs: [
        { key: 'a', label: '底数 a', min: 0.2, max: 3, step: 0.05, def: 2 }
      ],
      eval: function (x, p) {
        if (x <= 0 || p.a <= 0 || Math.abs(p.a - 1) < 1e-6) return NaN;
        return Math.log(x) / Math.log(p.a);
      },
      formula: function (p) {
        if (Math.abs(p.a - 2) < 1e-6) return 'y = log₂ x';
        if (Math.abs(p.a - 10) < 1e-6) return 'y = log₁₀ x';
        return 'y = log_' + num(p.a) + ' x';
      },
      warning: function (p) {
        return Math.abs(p.a - 1) < 1e-6 ? 'a = 1 时对数无意义，对数函数要求 a > 0 且 a ≠ 1。' : '';
      },
      props: function (p) {
        var inc = p.a > 1;
        return [
          ['定义域', '(0, +∞)（真数必须大于 0）'],
          ['值域', 'R（全体实数）'],
          ['定点', '(1, 0)（无论 a 取何值都过此点）'],
          ['单调性', Math.abs(p.a - 1) < 1e-6 ? '无意义（a = 1）' : (inc ? '在 (0, +∞) 上单调递增（a > 1）' : '在 (0, +∞) 上单调递减（0 < a < 1）')],
          ['渐近线', 'x = 0（y 轴）'],
          ['反函数', 'y = a^x（与指数函数关于 y = x 对称）']
        ];
      },
      pairWith: 'exponential'
    },

    trigonometric: {
      id: 'trigonometric', order: 7, name: '三角函数', en: 'trigonometric function', stage: '高中 · 必修第一册',
      form: 'y = A sin(ωx + φ)（ω > 0）', accent: 'red',
      defs: [
        { key: 'A', label: '振幅 A', min: 0.5, max: 2, step: 0.1, def: 1 },
        { key: 'omega', label: '角频率 ω', min: 0.5, max: 3, step: 0.1, def: 1 },
        { key: 'phi', label: '初相 φ（×π）', min: -1, max: 1, step: 0.05, def: 0 }
      ],
      eval: function (x, p) { return p.A * Math.sin(p.omega * x + p.phi); },
      formula: function (p) {
        var s = 'y = ' + (Math.abs(p.A - 1) < EPS ? '' : num(p.A)) + 'sin(';
        s += Math.abs(p.omega - 1) < EPS ? 'x' : num(p.omega) + 'x';
        if (Math.abs(p.phi) > EPS) s += (p.phi > 0 ? ' + ' : ' - ') + num(Math.abs(p.phi) / PI) + 'π';
        return s + ')';
      },
      warning: function () { return ''; },
      props: function (p) {
        var T = 2 * PI / p.omega;
        var shift = -p.phi / p.omega;
        return [
          ['振幅 / 值域', '振幅 ' + num(Math.abs(p.A)) + '，值域 [' + num(-Math.abs(p.A)) + ', ' + num(Math.abs(p.A)) + ']'],
          ['周期', 'T = 2π/ω = ' + num(T) + '（ω > 0）'],
          ['初相 / 相位平移', '初相 φ = ' + num(p.phi / PI) + 'π；相位平移 ' + num(shift) + '（左加右减）'],
          ['最值', '最大值 ' + num(Math.abs(p.A)) + '，最小值 ' + num(-Math.abs(p.A))],
          ['对称轴', 'x = (π/2 - φ + kπ)/ω，k ∈ Z'],
          ['奇偶性', Math.abs(p.phi) < EPS ? '奇函数（φ = 0 时）' : (Math.abs(Math.abs(p.phi) - PI / 2) < EPS ? '偶函数（|φ| = π/2 时）' : '非奇非偶')]
        ];
      }
    }
  };

  function quadraticStandard(p) {
    var b = -2 * p.a * p.h, c = p.a * p.h * p.h + p.k;
    if (Math.abs(p.a) < EPS) return 'y = ' + num(p.k) + '（退化）';
    var ac = Math.abs(p.a - 1) < EPS ? '' : Math.abs(p.a + 1) < EPS ? '-' : num(p.a);
    var s = 'y = ' + ac + 'x²';
    if (Math.abs(b) > EPS) s += (b < 0 ? ' - ' : ' + ') + num(Math.abs(b)) + 'x';
    if (Math.abs(c) > EPS) s += signed(c);
    return s;
  }

  function normalizeParams(id, params) {
    var f = FAMILIES[id];
    if (!f) return null;
    var src = params || {};
    var out = {};
    f.defs.forEach(function (d) {
      var v = src[d.key];
      v = (typeof v === 'number' && isFinite(v)) ? v : d.def;
      out[d.key] = clamp(v, d.min, d.max);
    });
    return out;
  }
  function defaultParams(id) {
    var f = FAMILIES[id];
    if (!f) return null;
    var out = {};
    f.defs.forEach(function (d) { out[d.key] = d.def; });
    return out;
  }
  function evalFamily(id, x, params) {
    var f = FAMILIES[id];
    if (!f) return NaN;
    return f.eval(Number(x), normalizeParams(id, params));
  }
  function familyInfo(id, params) {
    var f = FAMILIES[id];
    if (!f) return null;
    var p = normalizeParams(id, params);
    return {
      id: f.id, name: f.name, en: f.en, stage: f.stage, form: f.form, accent: f.accent,
      formula: f.formula(p), standard: f.standard ? f.standard(p) : '',
      warning: f.warning ? f.warning(p) : '', properties: f.props(p),
      defs: f.defs, params: p, pairWith: f.pairWith || ''
    };
  }
  function curvePoints(id, params, count, xmin, xmax) {
    var f = FAMILIES[id];
    if (!f) return [];
    var n = Math.max(20, count || 240);
    var lo = xmin == null ? -6 : xmin, hi = xmax == null ? 6 : xmax;
    var p = normalizeParams(id, params);
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var x = lo + (hi - lo) * i / n;
      pts.push({ x: x, y: f.eval(x, p) });
    }
    return pts;
  }

  /* ---------- 运动与函数 ---------- */

  var MOTION_DEFAULTS = { v0: 0, a: 2, tMax: 4 };
  var MOTION_DEFS = [
    { key: 'v0', label: '初速度 v₀（m/s）', min: 0, max: 10, step: 0.5, def: 0 },
    { key: 'a', label: '加速度 a（m/s²）', min: -4, max: 4, step: 0.5, def: 2 },
    { key: 'tMax', label: '总时长 t（s）', min: 1, max: 6, step: 0.5, def: 4 }
  ];
  var MOTION_PRESETS = [
    { id: 'uniform', label: '匀速 v₀=4, a=0', params: { v0: 4, a: 0, tMax: 4 } },
    { id: 'accel', label: '匀加速 v₀=0, a=2', params: { v0: 0, a: 2, tMax: 4 } },
    { id: 'decel', label: '先减速 v₀=6, a=-2', params: { v0: 6, a: -2, tMax: 4 } }
  ];

  function normalizeMotion(p) {
    var src = p || {}, out = {};
    MOTION_DEFS.forEach(function (d) {
      var v = src[d.key];
      v = (typeof v === 'number' && isFinite(v)) ? v : d.def;
      out[d.key] = clamp(v, d.min, d.max);
    });
    return out;
  }
  function motion(params, t) {
    var p = normalizeMotion(params);
    var tt = Math.max(0, Math.min(p.tMax, Number(t) || 0));
    var x = p.v0 * tt + 0.5 * p.a * tt * tt;
    var v = p.v0 + p.a * tt;
    return { t: tt, x: x, v: v, kind: Math.abs(p.a) < EPS ? 'uniform' : 'accelerated' };
  }
  function areaUnderV(params, t) {
    var p = normalizeMotion(params);
    var tt = Math.max(0, Math.min(p.tMax, Number(t) || 0));
    return p.v0 * tt + 0.5 * p.a * tt * tt;
  }
  function slopeOfX(params, t) {
    var p = normalizeMotion(params);
    return p.v0 + p.a * Math.max(0, Math.min(p.tMax, Number(t) || 0));
  }
  function xRange(params) {
    var p = normalizeMotion(params);
    var xs = [0, p.v0 * p.tMax + 0.5 * p.a * p.tMax * p.tMax];
    if (Math.abs(p.a) > EPS) {
      var tv = -p.v0 / p.a;
      if (tv > 0 && tv < p.tMax) xs.push(p.v0 * tv + 0.5 * p.a * tv * tv);
    }
    var lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
    if (Math.abs(hi - lo) < EPS) { lo -= 1; hi += 1; }
    return { min: lo, max: hi };
  }
  function vRange(params) {
    var p = normalizeMotion(params);
    var vs = [p.v0, p.v0 + p.a * p.tMax, 0];
    var lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs);
    if (Math.abs(hi - lo) < EPS) { lo -= 1; hi += 1; }
    return { min: lo, max: hi };
  }
  function motionSeries(params, n) {
    var p = normalizeMotion(params);
    var count = Math.max(8, n || 80), out = [];
    for (var i = 0; i <= count; i++) {
      var t = p.tMax * i / count;
      out.push(motion(p, t));
    }
    return out;
  }
  function motionFormula(params) {
    var p = normalizeMotion(params);
    var uniform = Math.abs(p.a) < EPS;
    var xe, ve;
    if (uniform) {
      xe = Math.abs(p.v0) < EPS ? 'x(t) = 0（静止）' : 'x(t) = ' + num(p.v0) + 't';
      ve = 'v(t) = ' + num(p.v0) + '（常值）';
    } else {
      var half = 0.5 * p.a;
      var coeff = Math.abs(Math.abs(half) - 1) < EPS ? '' : num(Math.abs(half));
      var t2 = coeff + 't²';
      if (Math.abs(p.v0) < EPS) {
        xe = 'x(t) = ' + (half < 0 ? '-' : '') + t2;
      } else {
        xe = 'x(t) = ' + num(p.v0) + 't ' + (half < 0 ? '- ' : '+ ') + t2;
      }
      if (Math.abs(p.v0) < EPS) {
        ve = 'v(t) = ' + (p.a < 0 ? '-' : '') + num(Math.abs(p.a)) + 't';
      } else {
        ve = 'v(t) = ' + num(p.v0) + (p.a < 0 ? ' - ' : ' + ') + num(Math.abs(p.a)) + 't';
      }
    }
    return { x: xe, v: ve, uniform: uniform };
  }
  function motionSummary(params) {
    var p = normalizeMotion(params);
    var uniform = Math.abs(p.a) < EPS;
    var f = motionFormula(p);
    var turn = (!uniform && p.v0 > EPS && p.a < -EPS) ? -p.v0 / p.a : null;
    return {
      params: p, kind: uniform ? 'uniform' : 'accelerated',
      label: Math.abs(p.a) < EPS ? '匀速直线运动' : '匀变速直线运动',
      xtType: Math.abs(p.a) < EPS ? (Math.abs(p.v0) < EPS ? '常值函数（静止）' : '一次函数（正比例）') : '二次函数',
      vtType: Math.abs(p.a) < EPS ? '常值函数' : '一次函数',
      xFormula: f.x, vFormula: f.v,
      turnTime: turn, turnX: turn == null ? null : (p.v0 * turn + 0.5 * p.a * turn * turn),
      areaIdentity: 'v–t 图线与 t 轴的有向面积 = 位移 Δx = ' + num(areaUnderV(p, p.tMax)) + ' m',
      slopeIdentity: 'x–t 切线斜率 = 瞬时速度 v；v–t 斜率 = 加速度 a = ' + num(p.a) + ' m/s²',
      xRange: xRange(p), vRange: vRange(p)
    };
  }

  /* ---------- 数理互译卡 ---------- */

  var BRIDGE_CARDS = [
    {
      id: 'linear-uniform', kicker: '一次函数 ↔ 匀速', title: 'y = kx + b  ↔  x = vt + x₀',
      math: '斜率 k 决定直线的倾斜程度；b 是与 y 轴的交点，决定上下平移。',
      physics: 'v–t 图是水平线 v = 常数；x–t 图是一条直线，斜率就是速度 v，截距是初位置 x₀。',
      insight: '匀速运动把“一次函数”变成了会动的图像：k = v，b = x₀。'
    },
    {
      id: 'quadratic-accelerated', kicker: '二次函数 ↔ 匀变速', title: 'y = Ax² + Bx + C  ↔  x = ½at² + v₀t + x₀',
      math: 'A = ½a、B = v₀、C = x₀；a 与 A 同号时开口方向一致，顶点横坐标 −B/(2A) = −v₀/a。',
      physics: 'x–t 图是抛物线，v–t 图是一次函数；t ≥ 0 时只取抛物线右半支（时间不能倒流）。',
      insight: '顶点对应 v = 0 的折返时刻；在 t ≥ 0 内出现与否，取决于 v₀ 与 a 的方向。'
    },
    {
      id: 'slope-area', kicker: '斜率与面积 ↔ 导数与积分', title: '切线斜率 = 瞬时变化率；有向面积 = 累积量',
      math: '一次函数斜率为常数；二次函数切线斜率随 x 线性变化，正好是一次函数。',
      physics: 'x–t 切线斜率 = v；v–t 斜率 = a；匀变速位移 v₀t + ½at² 正是 v–t 图下的梯形面积。',
      insight: '导数和积分在运动图像里有了几何对应：斜率看变化，面积看累积。'
    }
  ];

  /* ---------- 函数变换工坊（v1.1 扩展：y = A·f(B(x−h)) + k） ---------- */

  var TRANSFORM_DEFS = [
    { key: 'A', label: '纵向伸缩 A（负值翻折）', min: -2, max: 2, step: 0.1, def: 1 },
    { key: 'B', label: '横向伸缩 B（负值翻折）', min: -2, max: 2, step: 0.1, def: 1 },
    { key: 'h', label: '水平平移 h', min: -3, max: 3, step: 0.1, def: 0 },
    { key: 'k', label: '竖直平移 k', min: -3, max: 3, step: 0.1, def: 0 }
  ];
  var TRANSFORM_DEFAULTS = { A: 1, B: 1, h: 0, k: 0 };
  var TRANSFORM_BASES = {
    linear: { params: { k: 1, b: 0 }, formula: 'f(x) = x' },
    quadratic: { params: { a: 1, h: 0, k: 0 }, formula: 'f(x) = x²' },
    inverse: { params: { k: 1 }, formula: 'f(x) = 1/x（x ≠ 0）' },
    power: { params: { alpha: 2 }, formula: 'f(x) = x²' },
    exponential: { params: { a: 2 }, formula: 'f(x) = 2^x' },
    logarithmic: { params: { a: 2 }, formula: 'f(x) = log₂ x（x > 0）' },
    trigonometric: { params: { A: 1, omega: 1, phi: 0 }, formula: 'f(x) = sin x' }
  };

  function normalizeTransform(t) {
    var src = t || {}, out = {};
    TRANSFORM_DEFS.forEach(function (d) {
      var v = src[d.key];
      v = (typeof v === 'number' && isFinite(v)) ? v : d.def;
      v = clamp(v, d.min, d.max);
      if (d.key === 'B' && Math.abs(v) < 0.5) v = v < 0 ? -0.5 : 0.5;
      out[d.key] = v;
    });
    return out;
  }
  function transformBase(id) {
    var b = TRANSFORM_BASES[id];
    var f = FAMILIES[id];
    if (!b || !f) return null;
    var p = normalizeParams(id, b.params);
    return { id: id, name: f.name, params: p, formula: b.formula, eval: function (x) { return f.eval(Number(x), p); } };
  }
  function transformEval(id, transform, x) {
    var base = transformBase(id);
    if (!base) return NaN;
    var t = normalizeTransform(transform);
    var y = base.eval(t.B * (Number(x) - t.h));
    return isFinite(y) ? t.A * y + t.k : NaN;
  }
  function transformFormula(id, transform) {
    var f = FAMILIES[id];
    if (!f) return '';
    var t = normalizeTransform(transform);
    if (Math.abs(t.A) < EPS) return 'y = ' + num(t.k) + '（A = 0，退化为常函数）';
    var inner = 'x';
    if (Math.abs(t.h) > EPS) inner += (t.h > 0 ? ' - ' + num(t.h) : ' + ' + num(Math.abs(t.h)));
    var arg;
    if (Math.abs(t.B - 1) < EPS) arg = inner;
    else if (Math.abs(t.B + 1) < EPS) arg = '-(' + inner + ')';
    else arg = num(t.B) + '(' + inner + ')';
    var lead;
    if (Math.abs(t.A - 1) < EPS) lead = '';
    else if (Math.abs(t.A + 1) < EPS) lead = '-';
    else lead = num(t.A);
    var s = 'y = ' + lead + 'f(' + arg + ')';
    if (Math.abs(t.k) > EPS) s += signed(t.k);
    return s;
  }
  function transformInfo(id, transform) {
    var f = FAMILIES[id];
    var base = transformBase(id);
    if (!f || !base) return null;
    var t = normalizeTransform(transform);
    var identity = Math.abs(t.A - 1) < EPS && Math.abs(t.B - 1) < EPS && Math.abs(t.h) < EPS && Math.abs(t.k) < EPS;
    var aText;
    if (Math.abs(t.A) < EPS) aText = 'A = 0：退化为常函数 y = ' + num(t.k);
    else if (Math.abs(t.A - 1) < EPS) aText = 'A = 1：纵向不变';
    else {
      aText = 'A = ' + num(t.A) + '：' + (t.A < 0 ? '关于 x 轴翻折，' : '') + (Math.abs(t.A) > 1 ? '纵向拉伸为原来的 ' + num(Math.abs(t.A)) + ' 倍' : '纵向压缩为原来的 ' + num(Math.abs(t.A)) + ' 倍');
    }
    var bText;
    if (Math.abs(t.B - 1) < EPS) bText = 'B = 1：横向不变';
    else {
      var kAbs = Math.abs(t.B);
      bText = 'B = ' + num(t.B) + '：' + (t.B < 0 ? '关于 y 轴翻折，' : '') + (Math.abs(kAbs - 1) < EPS ? '只翻折' : (kAbs > 1 ? '横向压缩为原来的 ' + num(1 / kAbs) + ' 倍' : '横向拉伸为原来的 ' + num(1 / kAbs) + ' 倍'));
    }
    var hText = Math.abs(t.h) < EPS ? 'h = 0：不水平平移' : 'h = ' + num(t.h) + '：' + (t.h > 0 ? '向右平移 ' + num(t.h) + ' 个单位（左加右减）' : '向左平移 ' + num(Math.abs(t.h)) + ' 个单位（左加右减）');
    var kText = Math.abs(t.k) < EPS ? 'k = 0：不竖直平移' : 'k = ' + num(t.k) + '：' + (t.k > 0 ? '向上平移 ' + num(t.k) + ' 个单位（上加下减）' : '向下平移 ' + num(Math.abs(t.k)) + ' 个单位（上加下减）');
    return {
      id: id, name: f.name, baseFormula: base.formula, params: t,
      formula: transformFormula(id, t), identity: identity,
      warning: Math.abs(t.A) < EPS ? 'A = 0 时 y = ' + num(t.k) + '，变换后的图像退化为一条水平线。' : '',
      properties: [
        ['母函数', base.formula + '（' + f.name + '）'],
        ['变换式', transformFormula(id, t)],
        ['对应点', '(x, y) → (x / B + h, A·y + k) = (' + num(1 / t.B) + 'x + ' + num(t.h) + ', ' + num(t.A) + 'y + ' + num(t.k) + ')'],
        ['横向变换', hText + '；' + bText],
        ['纵向变换', aText + '；' + kText],
        ['变换顺序', '先横向 f(B(x − h))：平移与伸缩/翻折都作用在自变量 x 上；再纵向 A·f + k：伸缩/翻折与平移作用在函数值上'],
        ['是否恒等', identity ? '是：当前就是母函数 f(x)' : '否：已偏离母函数；点“复原”回到 f(x)']
      ]
    };
  }
  function transformCurve(id, transform, count, xmin, xmax) {
    var base = transformBase(id);
    if (!base) return [];
    var n = Math.max(20, count || 240);
    var lo = xmin == null ? -6 : xmin, hi = xmax == null ? 6 : xmax;
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var x = lo + (hi - lo) * i / n;
      pts.push({ x: x, base: base.eval(x), y: transformEval(id, transform, x) });
    }
    return pts;
  }

  /* ---------- 追及相遇（v1.1 扩展：Δx(t) 二次函数零点 = 相遇时刻） ---------- */

  var PURSUIT_DEFAULTS = { vA0: 0, aA: 2, xB0: 4, vB0: 4, aB: 0, tMax: 6 };
  var PURSUIT_DEFS = [
    { key: 'vA0', label: 'A 初速度 vA₀（m/s）', min: 0, max: 10, step: 0.5, def: 0 },
    { key: 'aA', label: 'A 加速度 aA（m/s²）', min: -2, max: 4, step: 0.5, def: 2 },
    { key: 'xB0', label: 'B 初始位置 xB₀（m）', min: 0, max: 12, step: 0.5, def: 4 },
    { key: 'vB0', label: 'B 初速度 vB₀（m/s）', min: 0, max: 10, step: 0.5, def: 4 },
    { key: 'aB', label: 'B 加速度 aB（m/s²）', min: -2, max: 4, step: 0.5, def: 0 },
    { key: 'tMax', label: '总时长 t（s）', min: 1, max: 6, step: 0.5, def: 6 }
  ];
  var PURSUIT_PRESETS = [
    { id: 'catchup', label: '追及：A 匀加速追 B 匀速', params: { vA0: 0, aA: 2, xB0: 4, vB0: 4, aB: 0, tMax: 6 } },
    { id: 'two-meet', label: '两次相遇：A 先快后慢', params: { vA0: 6, aA: -1, xB0: 3, vB0: 0, aB: 1, tMax: 6 } },
    { id: 'no-meet', label: '追不上：间距先增后减', params: { vA0: 0, aA: 4, xB0: 10, vB0: 6, aB: 0, tMax: 4 } }
  ];

  function normalizePursuit(p) {
    var src = p || {}, out = {};
    PURSUIT_DEFS.forEach(function (d) {
      var v = src[d.key];
      v = (typeof v === 'number' && isFinite(v)) ? v : d.def;
      out[d.key] = clamp(v, d.min, d.max);
    });
    return out;
  }
  function pursuitState(params, t) {
    var p = normalizePursuit(params);
    var tt = clamp(Number(t) || 0, 0, p.tMax);
    var xa = p.vA0 * tt + 0.5 * p.aA * tt * tt;
    var xb = p.xB0 + p.vB0 * tt + 0.5 * p.aB * tt * tt;
    return {
      t: tt,
      a: { x: xa, v: p.vA0 + p.aA * tt },
      b: { x: xb, v: p.vB0 + p.aB * tt },
      gap: xb - xa, relV: (p.vA0 + p.aA * tt) - (p.vB0 + p.aB * tt)
    };
  }
  function pursuitSeries(params, n) {
    var p = normalizePursuit(params);
    var count = Math.max(8, n || 80), out = [];
    for (var i = 0; i <= count; i++) out.push(pursuitState(p, p.tMax * i / count));
    return out;
  }
  function termsExpr(c0, c1, c2) {
    var terms = [];
    if (Math.abs(c0) > EPS) terms.push([c0, '']);
    if (Math.abs(c1) > EPS) terms.push([c1, 't']);
    if (Math.abs(c2) > EPS) terms.push([c2, 't²']);
    if (!terms.length) return '0';
    return terms.map(function (term, i) {
      var c = term[0], unit = term[1], mag = Math.abs(c);
      var body = unit ? (Math.abs(mag - 1) < EPS ? '' : num(mag)) + unit : num(mag);
      return (i === 0 ? (c < 0 ? '-' : '') : (c < 0 ? ' - ' : ' + ')) + body;
    }).join('');
  }
  function solveMeet(p) {
    var A = 0.5 * (p.aA - p.aB), B = p.vA0 - p.vB0, C = -p.xB0;
    var times = [], tangent = false, disc = null;
    function push(t) {
      if (t >= -1e-7 && t <= p.tMax + 1e-7) {
        var tc = clamp(t, 0, p.tMax);
        if (!times.some(function (x) { return Math.abs(x - tc) < 1e-5; })) times.push(tc);
      }
    }
    if (Math.abs(A) < EPS) {
      if (Math.abs(B) > EPS) push(-C / B);
    } else {
      disc = B * B - 4 * A * C;
      if (disc >= -EPS) {
        if (Math.abs(disc) < 1e-7) { tangent = true; push(-B / (2 * A)); }
        else {
          var sq = Math.sqrt(Math.max(0, disc));
          var r1 = (-B - sq) / (2 * A), r2 = (-B + sq) / (2 * A);
          push(Math.min(r1, r2)); push(Math.max(r1, r2));
        }
      }
    }
    times.sort(function (a, b) { return a - b; });
    return { times: times, tangent: tangent, disc: disc };
  }
  function pursuitMeetTimes(params) {
    return solveMeet(normalizePursuit(params)).times;
  }
  function pursuitSummary(params) {
    var p = normalizePursuit(params);
    var sol = solveMeet(p);
    var meets = sol.times;
    var same = Math.abs(p.aA - p.aB) < EPS && Math.abs(p.vA0 - p.vB0) < EPS;
    var code, label;
    if (meets.length >= 2) { code = 'meet-twice'; label = '相遇两次（先追上，后被反超）'; }
    else if (meets.length === 1) {
      if (sol.tangent) { code = 'meet-tangent'; label = '恰好追上（临界，一次相遇）'; }
      else { code = 'meet-once'; label = '相遇一次'; }
    } else if (same) { code = 'constant-gap'; label = '间距恒定（相对静止）'; }
    else { code = 'no-meet'; label = '规定时间内未相遇'; }
    var cand = [0, p.tMax];
    if (Math.abs(p.aB - p.aA) > EPS) {
      var tv = (p.vA0 - p.vB0) / (p.aB - p.aA);
      if (tv > 0 && tv < p.tMax) cand.push(tv);
    }
    meets.forEach(function (t) { cand.push(t); });
    var minAbs = Infinity, minT = 0, maxAbs = -Infinity, maxT = 0, maxSigned = 0;
    cand.forEach(function (t) {
      var g = pursuitState(p, t).gap;
      if (Math.abs(g) < minAbs) { minAbs = Math.abs(g); minT = t; }
      if (Math.abs(g) > maxAbs) { maxAbs = Math.abs(g); maxT = t; maxSigned = g; }
    });
    var end = pursuitState(p, p.tMax);
    var gapExpr = termsExpr(p.xB0, p.vB0 - p.vA0, 0.5 * (p.aB - p.aA));
    var xr = comboRange(rangeQuad(p.vA0, p.aA, 0, p.tMax), rangeQuad(p.vB0, p.aB, p.xB0, p.tMax));
    var vr = comboRange(rangeQuad(p.vA0, p.aA, 0, p.tMax, true), rangeQuad(p.vB0, p.aB, 0, p.tMax, true), true);
    var meetTxt = meets.length ? 't = ' + meets.map(function (t) { return num(t); }).join(' s、') + ' s' : '在 0 ≤ t ≤ ' + num(p.tMax) + ' s 内无解';
    return {
      params: p, code: code, label: label, meetTimes: meets, meetCount: meets.length, tangent: sol.tangent,
      gap0: p.xB0, finalGap: end.gap, minGap: minAbs, minGapTime: minT,
      maxGap: maxAbs, maxGapSigned: maxSigned, maxGapTime: maxT,
      gapFormula: 'Δx(t) = ' + gapExpr,
      xAFormula: 'xA(t) = ' + termsExpr(0, p.vA0, 0.5 * p.aA),
      xBFormula: 'xB(t) = ' + termsExpr(p.xB0, p.vB0, 0.5 * p.aB),
      vAFormula: 'vA(t) = ' + termsExpr(p.vA0, p.aA, 0),
      vBFormula: 'vB(t) = ' + termsExpr(p.vB0, p.aB, 0),
      xRange: xr, vRange: vr,
      properties: [
        ['相遇结论', label],
        ['相遇时刻', meetTxt],
        ['间距函数 Δx = xB − xA', 'Δx(t) = ' + gapExpr + '（Δx = 0 ↔ 相遇；Δx > 0 ↔ B 在前）'],
        ['初始 / 最小 / 最大 / 末态间距', '初始 ' + num(p.xB0) + ' m · 最小 |Δx| ' + num(minAbs) + ' m（t = ' + num(minT) + ' s）· 最大 |Δx| ' + num(maxAbs) + ' m（t = ' + num(maxT) + ' s，Δx = ' + num(maxSigned) + ' m）· 末态 ' + num(end.gap) + ' m'],
        ['相对速度 vA − vB', 't = 0 时 ' + num(p.vA0 - p.vB0) + ' m/s；Δx–t 的斜率 = vB − vA'],
        ['谁追谁', 'A 从 xA(0) = 0 出发，B 从 xB(0) = ' + num(p.xB0) + ' 出发；' + (p.aA > p.aB ? 'A 加速度更大' : p.aA < p.aB ? 'B 加速度更大' : '两物体加速度相同')]
      ]
    };
  }
  function rangeQuad(v0, a, x0, tMax, isV) {
    var vals = [isV ? (v0) : (x0), isV ? (v0 + a * tMax) : (x0 + v0 * tMax + 0.5 * a * tMax * tMax)];
    if (Math.abs(a) > EPS) {
      var tv = -v0 / a;
      if (tv > 0 && tv < tMax) vals.push(isV ? 0 : (x0 + v0 * tv + 0.5 * a * tv * tv));
    }
    if (isV) vals.push(0);
    return { min: Math.min.apply(null, vals), max: Math.max.apply(null, vals) };
  }
  function comboRange(r1, r2, isV) {
    var lo = Math.min(r1.min, r2.min), hi = Math.max(r1.max, r2.max);
    if (Math.abs(hi - lo) < EPS) { lo -= 1; hi += 1; }
    return { min: lo, max: hi };
  }

  function familyNames() {
    return FAMILY_ORDER.map(function (id) { return FAMILIES[id].name; });
  }

  return {
    VERSION: VERSION,
    FAMILY_ORDER: FAMILY_ORDER,
    FAMILIES: FAMILIES,
    MOTION_DEFAULTS: MOTION_DEFAULTS,
    MOTION_DEFS: MOTION_DEFS,
    MOTION_PRESETS: MOTION_PRESETS,
    BRIDGE_CARDS: BRIDGE_CARDS,
    normalizeParams: normalizeParams,
    defaultParams: defaultParams,
    evalFamily: evalFamily,
    familyInfo: familyInfo,
    curvePoints: curvePoints,
    normalizeMotion: normalizeMotion,
    motion: motion,
    motionSeries: motionSeries,
    motionFormula: motionFormula,
    motionSummary: motionSummary,
    areaUnderV: areaUnderV,
    slopeOfX: slopeOfX,
    xRange: xRange,
    vRange: vRange,
    TRANSFORM_DEFS: TRANSFORM_DEFS,
    TRANSFORM_DEFAULTS: TRANSFORM_DEFAULTS,
    TRANSFORM_BASES: TRANSFORM_BASES,
    normalizeTransform: normalizeTransform,
    transformBase: transformBase,
    transformEval: transformEval,
    transformFormula: transformFormula,
    transformInfo: transformInfo,
    transformCurve: transformCurve,
    PURSUIT_DEFAULTS: PURSUIT_DEFAULTS,
    PURSUIT_DEFS: PURSUIT_DEFS,
    PURSUIT_PRESETS: PURSUIT_PRESETS,
    normalizePursuit: normalizePursuit,
    pursuitState: pursuitState,
    pursuitSeries: pursuitSeries,
    pursuitMeetTimes: pursuitMeetTimes,
    pursuitSummary: pursuitSummary,
    familyNames: familyNames,
    formatNumber: num
  };
});
