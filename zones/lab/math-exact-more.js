/* math-exact-more.js — M-02 第二批：其余 21 个模块的精确值规格（注册式）
 * 加载顺序：math-lab.js → math-exact-bridge.js → 本文件 → 页面末尾 WBExact.mount()。
 * 只调用 WBExact.register(key, fn)：不改 math-lab.js（原 3988 行棘轮，T-055 起放宽 +3 行）、不接管 canvas、不写学习状态。
 * 参数 P = 该模块面板里 input[type=range] 的 DOM 顺序取值（清单见附件/_dom.json）。
 * 口径：人教 A 版；精确值优先（分数 / 根号 / π），给不出就写「—」并在备注说明，不拿小数冒充。
 */
(function (W) {
  'use strict';
  if (!W || typeof W.register !== 'function') return;

  var MINUS = '−', PI = 'π';
  var Z = W.rat(0, 1), ONE = W.rat(1, 1), TWO = W.rat(2, 1);

  function f(r) { return W.fmtRat(r); }
  function n(r) { return r ? r.n / r.d : NaN; }
  function dec(v, p) { return isFinite(v) ? String(+v.toFixed(p == null ? 4 : p)) : '—'; }
  function root(x) { var q = W.sqrtOfRat(x); return q ? W.fmtSurd(Z, q.s, q.d) : '—'; }
  function surd(s, d) { return W.fmtSurd(Z, s, d); }
  function ready(P, k) { return !!P && P.length >= k; }
  function T(rows, notes) { return { rows: rows, notes: notes }; }
  function put(rows, k, v, a) { rows.push([k, v == null ? '—' : v, a == null ? '' : a]); }
  function powR(b, e) { var r = ONE; for (var i = 0; i < e; i++) r = W.mul(r, b); return r; }
  function comb(k, j) { if (j < 0 || j > k) return 0; var v = 1; for (var i = 1; i <= j; i++) v = v * (k - j + i) / i; return Math.round(v); }
  function fact(k) { var v = 1; for (var i = 2; i <= k; i++) v *= i; return v; }
  function cplx(re, im) {
    if (W.isZero(im)) return f(re);
    var mag = W.rat(Math.abs(im.n), im.d);
    var coef = mag.d === 1 ? (mag.n === 1 ? '' : String(mag.n)) : '(' + f(mag) + ')';
    return f(re) + (im.n < 0 ? ' ' + MINUS + ' ' : ' + ') + coef + 'i';
  }
  function iroot(v, q) {
    if (v < 0 || q < 1) return null;
    var r = Math.round(Math.pow(v, 1 / q));
    for (var t = Math.max(0, r - 2); t <= r + 2; t++) { if (Math.pow(t, q) === v) return t; }
    return null;
  }

  /* ================= 1 向量 ================= */
  W.register('vector', function (P) {
    if (!ready(P, 4)) return T([], ['参数未就绪。']);
    var ax = W.toRat(P[0]), ay = W.toRat(P[1]), bx = W.toRat(P[2]), by = W.toRat(P[3]), out = [], N = [];
    if (!ax || !ay || !bx || !by) return T([], ['滑块值不是有理数，未给精确值。']);
    var dot = W.add(W.mul(ax, bx), W.mul(ay, by));
    var cr = W.sub(W.mul(ax, by), W.mul(ay, bx));
    var A = W.add(W.mul(ax, ax), W.mul(ay, ay)), B = W.add(W.mul(bx, bx), W.mul(by, by));
    var qa = W.sqrtOfRat(A), qb = W.sqrtOfRat(B), qab = W.sqrtOfRat(W.mul(A, B));
    put(out, 'a', '(' + f(ax) + ', ' + f(ay) + ')');
    put(out, 'b', '(' + f(bx) + ', ' + f(by) + ')');
    put(out, 'a · b', f(dot));
    put(out, 'a × b（有向面积）', f(cr));
    put(out, '|a|', surd(qa.s, qa.d), dec(Math.sqrt(n(A)), 4));
    put(out, '|b|', surd(qb.s, qb.d), dec(Math.sqrt(n(B)), 4));
    var cos = qab && qab.d === 1 ? W.div(dot, qab.s) : null;
    put(out, 'cos⟨a, b⟩', cos ? f(cos) : '—', dec(n(dot) / Math.sqrt(n(A) * n(B)), 4));
    var rel = W.isZero(dot) ? 'a ⊥ b' : W.isZero(cr) ? 'a ∥ b（共线）' : '一般夹角';
    put(out, '位置关系', rel);
    if (qb && qb.d === 1) put(out, 'b 上的投影 a·b/|b|', f(W.div(dot, qb.s)), dec(n(dot) / Math.sqrt(n(B)), 4));
    N.push('|a|、|b| 用勾股定理给根式；cos⟨a, b⟩ 只有在 √(|a|²·|b|²) 为有理数时才是有理数，否则只给近似。');
    N.push('二维叉积 a × b = aₓb_y − a_ybₓ 的绝对值等于两向量张成的平行四边形面积；a × b = 0 即共线。');
    return T(out, N);
  });

  /* ================= 2 椭圆 ================= */
  W.register('ellipse', function (P) {
    if (!ready(P, 3)) return T([], ['参数未就绪。']);
    var a = W.toRat(P[0]), c = W.toRat(P[1]), phi = Math.round(P[2]), out = [], N = [];
    var b2 = W.sub(W.mul(a, a), W.mul(c, c));
    if (b2.n <= 0) return T([], ['c ≥ a：不构成椭圆（b² = a² − c² ≤ 0）。把 c 调小。']);
    var qb = W.sqrtOfRat(b2), e = W.div(c, a);
    put(out, 'a（长半轴）', f(a));
    put(out, 'c（半焦距）', f(c));
    put(out, 'b（短半轴）', surd(qb.s, qb.d), dec(Math.sqrt(n(b2)), 4));
    put(out, '离心率 e = c/a', f(e), dec(n(e), 4));
    put(out, '焦点', '(' + MINUS + f(c) + ', 0) 与 (' + f(c) + ', 0)');
    put(out, '面积 πab', PI + ' · ' + f(a) + ' · ' + surd(qb.s, qb.d), dec(Math.PI * n(a) * Math.sqrt(n(b2)), 4));
    put(out, '|PF₁| + |PF₂|', '2a = ' + f(W.mul(TWO, a)));
    var rad = phi * Math.PI / 180;
    put(out, 'P(φ = ' + phi + '°)', '—', '(' + dec(n(a) * Math.cos(rad), 3) + ', ' + dec(Math.sqrt(n(b2)) * Math.sin(rad), 3) + ')');
    N.push('椭圆 x²/a² + y²/b² = 1 中 b² = a² − c²，b 用根式给；e = c/a 是有理数。');
    N.push('P 用 (a·cos φ, b·sin φ) 参数化：只有 φ 为 30° / 45° 整数倍且 b 为有理数时坐标才是根式，本表按近似给。');
    N.push('|PF₁| + |PF₂| = 2a 是椭圆定义，对任意 φ 成立。');
    return T(out, N);
  });

  /* ================= 3 数列 ================= */
  W.register('seq', function (P) {
    if (!ready(P, 4)) return T([], ['参数未就绪。']);
    var a1 = W.toRat(P[0]), d = W.toRat(P[1]), q = W.toRat(P[2]), nn = Math.round(P[3]), out = [], N = [];
    if (!a1 || !d || !q) return T([], ['滑块值不是有理数。']);
    var m = W.rat(nn - 1, 1);
    put(out, '等差 aₙ = a₁ + (n−1)d', f(W.add(a1, W.mul(m, d))));
    put(out, '等差 Sₙ', f(W.div(W.mul(W.rat(nn, 1), W.add(W.mul(TWO, a1), W.mul(m, d))), TWO)));
    put(out, '等比 aₙ = a₁qⁿ⁻¹', f(W.mul(a1, powR(q, nn - 1))));
    put(out, '等比 Sₙ', n(q) === 1 ? f(W.mul(W.rat(nn, 1), a1))
      : f(W.div(W.mul(a1, W.sub(ONE, powR(q, nn))), W.sub(ONE, q))));
    put(out, '公差 d / 公比 q', f(d) + ' / ' + f(q));
    put(out, '项数 n', String(nn));
    N.push('模块里「等差 / 等比」切换决定画哪一条；本表两式都给，便于对照。');
    N.push('qⁿ⁻¹、qⁿ 用有理数连乘精确计算；q = 1 时等比求和按 Sₙ = na₁。');
    N.push('d = 0 是常数列，|q| < 1 时等比项趋于 0，图上会看到点列贴向 x 轴。');
    return T(out, N);
  });

  /* ================= 4 二项分布 ================= */
  W.register('prob', function (P) {
    if (!ready(P, 3)) return T([], ['参数未就绪。']);
    var nn = Math.round(P[0]), p = W.toRat(P[1]), k = Math.round(P[2]), out = [], N = [];
    if (!p) return T([], ['p 不是有理数。']);
    if (k < 0 || k > nn) return T([], ['k 超出 0…n，本表不给值。']);
    var one = W.sub(ONE, p), c = comb(nn, k);
    var pk = W.mul(W.rat(c, 1), W.mul(powR(p, k), powR(one, nn - k)));
    var mean = W.mul(W.rat(nn, 1), p), va = W.mul(mean, one);
    put(out, 'n / p / k', nn + ' / ' + f(p) + ' / ' + k);
    put(out, 'C(n, k)', String(c));
    put(out, 'P(X = k)', f(pk), dec(n(pk), 6));
    put(out, 'E(X) = np', f(mean), dec(n(mean), 4));
    put(out, 'D(X) = np(1−p)', f(va), dec(n(va), 4));
    put(out, 'σ = √D(X)', root(va), dec(Math.sqrt(n(va)), 4));
    var t = (nn + 1) * n(p);
    put(out, '众数 k₀', Math.abs(t - Math.round(t)) < 1e-9 ? 'k₀ = ' + (Math.round(t) - 1) + ' 与 ' + Math.round(t) : String(Math.floor(t)));
    N.push('P(X = k) = C(n,k)·p^k·(1−p)^(n−k)：p 取分数（0.05 的整数倍），整条计算在有理数里完成，不打近似。');
    N.push('σ 只在 D(X) 是完全平方数时才是有理数，否则给根式；众数在 (n+1)p 为整数时有两项并列。');
    return T(out, N);
  });

  /* ================= 5 立体几何 ================= */
  W.register('solid', function (P) {
    if (!ready(P, 3)) return T([], ['参数未就绪。']);
    var a = W.toRat(P[0]), out = [], N = [];
    if (!a) return T([], ['棱长不是有理数。']);
    var q2 = W.sqrtOfRat(TWO), q3 = W.sqrtOfRat(W.rat(3, 1));
    put(out, '棱长 a', f(a));
    put(out, '体积 V = a³', f(powR(a, 3)));
    put(out, '表面积 S = 6a²', f(W.mul(W.rat(6, 1), powR(a, 2))));
    put(out, '面对角线 AC = √2·a', surd(W.mul(a, q2.s), q2.d), dec(n(a) * Math.SQRT2, 4));
    put(out, '体对角线 AC₁ = √3·a', surd(W.mul(a, q3.s), q3.d), dec(n(a) * Math.sqrt(3), 4));
    put(out, '体对角线与底面所成角', '—', dec(Math.atan2(1, Math.SQRT2) * 180 / Math.PI, 2) + '°');
    put(out, '视角 θ / φ', Math.round(P[1]) + '° / ' + Math.round(P[2]) + '°');
    N.push('体对角线与底面所成角 = arctan(a / (√2·a)) = arctan(1/√2) ≈ 35.26°，不是特殊角，没有初等精确值，只给近似。');
    N.push('θ、φ 只决定投影视角，不改变棱长、对角线、体积与表面积——这些量只跟 a 有关。');
    return T(out, N);
  });

  /* ================= 6 统计（40 个分数） ================= */
  /* 与 math-lab.js 的 STATS_SCORES 逐项一致（40 个分数）；_verify.py 会从产品文件抽出该数组比对。 */
  var SCORES = [56, 60, 63, 65, 66, 68, 69, 70, 71, 72, 73, 74, 75, 75, 76, 76, 77, 77, 78, 78,
    79, 79, 80, 80, 81, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 94, 96, 99];
  W.register('stats', function (P) {
    if (!ready(P, 1)) return T([], ['参数未就绪。']);
    var q = Math.max(25, Math.min(95, Math.round(P[0]))), out = [], N = [];
    var n0 = SCORES.length, sum = 0, i;
    for (i = 0; i < n0; i++) sum += SCORES[i];
    var sorted = SCORES.slice().sort(function (x, y) { return x - y; });
    var mean = W.rat(sum, n0), med = W.rat(sorted[n0 / 2 - 1] + sorted[n0 / 2], 2);
    var acc = 0;
    for (i = 0; i < n0; i++) { var t = SCORES[i] * n0 - sum; acc += t * t; }
    var va = W.rat(acc, n0 * n0 * n0);
    var pos = n0 * q / 100, isInt = Math.abs(pos - Math.round(pos)) < 1e-9, pval, ptxt;
    if (isInt) { var k1 = Math.round(pos); pval = W.rat(sorted[k1 - 1] + sorted[k1], 2); ptxt = '（' + sorted[k1 - 1] + ' + ' + sorted[k1] + '）/2'; }
    else { var k2 = Math.ceil(pos); pval = W.rat(sorted[k2 - 1], 1); ptxt = '第 ' + k2 + ' 项'; }
    put(out, '样本量 n', String(n0));
    put(out, '平均分 x̄', f(mean), dec(n(mean), 2));
    put(out, '中位数', f(med), dec(n(med), 2));
    put(out, 'P' + q, f(pval) + ptxt, dec(n(pval), 2));
    put(out, '方差 s²', f(va), dec(n(va), 3));
    put(out, '标准差 s', root(va), dec(Math.sqrt(n(va)), 3));
    put(out, '极差', String(sorted[n0 - 1] - sorted[0]));
    put(out, 'n × ' + q + '%', String(pos));
    N.push('数据是模块内置的 40 个分数，本表不改数据，只把统计量算成精确分数。');
    N.push('分位数按教材口径：n × q% 为整数时取 x₍k₎ 与 x₍k+1₎ 的平均，否则取第 ⌈n·q%⌉ 项；上表写出用的是哪一种。');
    N.push('方差 s² = Σ(xᵢ − x̄)²/n，用整数 (n·xᵢ − Σx)²/n³ 精确算，不经浮点；s 只在 s² 为平方数时是有理数。');
    return T(out, N);
  });

  /* ================= 7 双曲线 ================= */
  W.register('hyper', function (P) {
    if (!ready(P, 3)) return T([], ['参数未就绪。']);
    var a = W.toRat(P[0]), b = W.toRat(P[1]), t = W.toRat(P[2]), out = [], N = [];
    var c2 = W.add(W.mul(a, a), W.mul(b, b)), qc = W.sqrtOfRat(c2), e = W.div(qc.s, a);
    put(out, 'a / b', f(a) + ' / ' + f(b));
    put(out, 'c = √(a² + b²)', surd(qc.s, qc.d), dec(Math.sqrt(n(c2)), 4));
    put(out, '离心率 e = c/a', surd(e, qc.d), dec(Math.sqrt(n(c2)) / n(a), 4));
    put(out, '焦点', '(' + MINUS + surd(qc.s, qc.d) + ', 0) 与 (' + surd(qc.s, qc.d) + ', 0)');
    put(out, '渐近线', 'y = ±' + f(W.div(b, a)) + 'x');
    put(out, '|PF₁| − |PF₂|', '2a = ' + f(W.mul(TWO, a)));
    put(out, 'P(t = ' + dec(n(t), 2) + ')', '—', '(' + dec(n(a) * Math.cosh(n(t)), 3) + ', ' + dec(n(b) * Math.sinh(n(t)), 3) + ')');
    N.push('双曲线 x²/a² − y²/b² = 1：c² = a² + b²，c 与 e 都能写成根式（e = √(a²+b²)/a）。');
    N.push('P 用 (a·cosh t, b·sinh t) 参数化；cosh、sinh 不是有理函数，P 坐标只给近似。');
    N.push('|PF₁| − |PF₂| = 2a 是双曲线定义，对任意 t 成立。');
    return T(out, N);
  });

  /* ================= 8 抛物线 ================= */
  W.register('parabola', function (P) {
    if (!ready(P, 2)) return T([], ['参数未就绪。']);
    var p = W.toRat(P[0]), t = W.toRat(P[1]), out = [], N = [];
    var px = W.div(W.mul(p, W.mul(t, t)), TWO), py = W.mul(p, t);
    var r = W.div(W.mul(p, W.add(W.mul(t, t), ONE)), TWO);
    put(out, 'p（焦点到准线距离）', f(p));
    put(out, '焦点', '(' + f(W.div(p, TWO)) + ', 0)');
    put(out, '准线', 'x = ' + f(W.mul(W.rat(-1, 1), W.div(p, TWO))));
    put(out, 'P 坐标', '(' + f(px) + ', ' + f(py) + ')', '(' + dec(n(px), 3) + ', ' + dec(n(py), 3) + ')');
    put(out, '|PF|（焦半径）', f(r), dec(n(r), 4));
    put(out, '通径 2p', f(W.mul(TWO, p)));
    N.push('y² = 2px：取 P = (pt²/2, pt)，则 |PF| = x + p/2 = p(t² + 1)/2 —— p、t 都是有理数，坐标与焦半径全部精确。');
    N.push('通径是与轴垂直的焦点弦，长 2p；t = 0 时 P 落在顶点。');
    return T(out, N);
  });

  /* ================= 9 正态分布 ================= */
  function erf(x) {
    var s = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return s * y;
  }
  function cdf(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }
  W.register('normal', function (P) {
    if (!ready(P, 3)) return T([], ['参数未就绪。']);
    var mu = W.toRat(P[0]), sg = W.toRat(P[1]), k = W.toRat(P[2]), out = [], N = [];
    var lo = W.sub(mu, W.mul(k, sg)), hi = W.add(mu, W.mul(k, sg));
    put(out, 'μ / σ', f(mu) + ' / ' + f(sg));
    put(out, '区间 μ ± kσ', '[' + f(lo) + ', ' + f(hi) + ']');
    put(out, '峰值 1/(σ√(2π))', '—', dec(1 / (n(sg) * Math.sqrt(2 * Math.PI)), 4));
    put(out, 'P(|X − μ| < kσ)', '—', dec(2 * cdf(n(k)) - 1, 4));
    put(out, 'P(X < μ)', '1/2（对称性）', '0.5');
    put(out, '三个常用值', '0.6827 / 0.9545 / 0.9973（教材附表）', '');
    N.push('正态曲线下面积是积分 ∫e^(−t²/2)dt，没有初等精确值；教材只用附表给近似值，本表照抄 0.6827 / 0.9545 / 0.9973，不自己另算一套。');
    N.push('P(X < μ) = 1/2 由对称性直接得到，这是本表里唯一精确的概率。');
    N.push('σ 只影响曲线胖瘦（峰值与散布），μ 只影响左右平移；两者都不改变上述三个比例。');
    return T(out, N);
  });

  /* ================= 10 回归 ================= */
  var RX = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
  var RP = [0.8, -0.6, 0.4, -0.9, 0.5, -0.3, 0.7, -0.8, 0.6, -0.4];
  W.register('regression', function (P) {
    if (!ready(P, 4)) return T([], ['参数未就绪。']);
    var k = W.toRat(P[0]), b0 = W.toRat(P[1]), nz = W.toRat(P[2]), pull = W.toRat(P[3]), out = [], N = [], i;
    var ys = [], sy = Z, sxx = Z, sxy = Z, syy = Z;
    for (i = 0; i < RX.length; i++) {
      var y = W.add(W.add(b0, W.mul(k, W.rat(RX[i], 1))), W.mul(nz, W.toRat(RP[i])));
      if (i === RX.length - 1) y = W.add(y, pull);
      ys.push(y); sy = W.add(sy, y);
    }
    var nn = RX.length, xb = W.rat(5, nn), yb = W.div(sy, W.rat(nn, 1));
    for (i = 0; i < nn; i++) {
      var dx = W.sub(W.rat(RX[i], 1), xb), dy = W.sub(ys[i], yb);
      sxx = W.add(sxx, W.mul(dx, dx)); sxy = W.add(sxy, W.mul(dx, dy)); syy = W.add(syy, W.mul(dy, dy));
    }
    var bh = W.div(sxy, sxx), ah = W.sub(yb, W.mul(bh, xb)), q = Z;
    for (i = 0; i < nn; i++) { var e = W.sub(ys[i], W.add(ah, W.mul(bh, W.rat(RX[i], 1)))); q = W.add(q, W.mul(e, e)); }
    put(out, 'x̄ / ȳ', f(xb) + ' / ' + f(yb), dec(n(yb), 4));
    put(out, 'Sxx = Σ(x − x̄)²', f(sxx));
    put(out, 'Sxy = Σ(x − x̄)(y − ȳ)', f(sxy));
    put(out, '拟合斜率 b̂ = Sxy/Sxx', f(bh), dec(n(bh), 4));
    put(out, '截距 â = ȳ − b̂x̄', f(ah), dec(n(ah), 4));
    put(out, '残差平方和 Q', f(q), dec(n(q), 4));
    put(out, '相关系数 r', '—', dec(n(sxy) / Math.sqrt(n(sxx) * n(syy)), 4));
    N.push('10 个点是按参数线 y = kx + b 加噪声生成的（最后一点再受 pull 影响）；拟合线 ŷ = b̂x + â 由这 10 点最小二乘得到，两条线不是同一条。');
    N.push('x 取 −4…5 的整数、噪声按 0.1 步进，所有和都是有理数，b̂、â、Q 给精确分数；r 含根号，只给近似。');
    N.push('Q = Σ(yᵢ − ŷᵢ)²，最小二乘就是让 Q 最小；pull 拖第 10 点，b̂ 与 â 会同时变。');
    return T(out, N);
  });

  /* ================= 11 独立性检验 ================= */
  W.register('indep', function (P) {
    if (!ready(P, 4)) return T([], ['参数未就绪。']);
    var a = Math.round(P[0]), b = Math.round(P[1]), c = Math.round(P[2]), d = Math.round(P[3]), out = [], N = [];
    var n0 = a + b + c + d, r1 = a + b, r2 = c + d, c1 = a + c, c2 = b + d;
    var ad = a * d - b * c, chi = W.rat(n0 * ad * ad, r1 * r2 * c1 * c2);
    var lv = n(chi) > 10.828 ? 'α = 0.001 水平认为有关联' : n(chi) > 6.635 ? 'α = 0.01 水平认为有关联（0.001 不足）'
      : n(chi) > 3.841 ? 'α = 0.05 水平认为有关联（0.01 不足）' : '没有充分证据认为有关联（χ² ≤ 3.841）';
    put(out, '2×2 表（a / b / c / d）', a + ' / ' + b + ' / ' + c + ' / ' + d);
    put(out, '合计 n', String(n0));
    put(out, 'ad − bc', String(ad));
    put(out, 'χ² = n(ad − bc)² / (r₁r₂c₁c₂)', f(chi), dec(n(chi), 4));
    put(out, '期望频数 e₁₁ = r₁c₁/n', f(W.div(W.rat(r1 * c1, 1), W.rat(n0, 1))), dec(r1 * c1 / n0, 4));
    put(out, '判定（对照 3.841 / 6.635 / 10.828）', lv);
    N.push('χ² = n(ad − bc)² / (r₁r₂c₁c₂) 全部是整数运算，结果是精确分数。');
    N.push('临界值 3.841 / 6.635 / 10.828 是教材附表的近似值（α = 0.05 / 0.01 / 0.001，自由度 1），本表只拿它做比较，不给 p 值。');
    N.push('ad − bc = 0 时 χ² = 0，两变量在样本里完全独立。');
    return T(out, N);
  });

  /* ================= 12 三角形 ================= */
  /* [r, s, d] 表示 r + s√d；只列 30° 的整数倍里 sin、cos 有根式表达的角度 */
  var SP = { 30: [W.rat(1, 2), Z, 1], 45: [Z, W.rat(1, 2), 2], 60: [Z, W.rat(1, 2), 3], 90: [ONE, Z, 1], 120: [Z, W.rat(1, 2), 3], 135: [Z, W.rat(1, 2), 2], 150: [W.rat(1, 2), Z, 1] };
  var CP = { 30: [Z, W.rat(1, 2), 3], 45: [Z, W.rat(1, 2), 2], 60: [W.rat(1, 2), Z, 1], 90: [Z, Z, 1], 120: [W.rat(-1, 2), Z, 1], 135: [Z, W.rat(-1, 2), 2], 150: [W.rat(-1, 2), Z, 1] };
  W.register('triangle', function (P) {
    if (!ready(P, 3)) return T([], ['参数未就绪。']);
    var a = W.toRat(P[0]), b = W.toRat(P[1]), C = Math.round(P[2]), out = [], N = [];
    var sp = SP[C], cp = CP[C], rad = C * Math.PI / 180, ab = W.mul(a, b);
    var csqV = n(a) * n(a) + n(b) * n(b) - 2 * n(ab) * Math.cos(rad);
    put(out, 'a / b / ∠C', f(a) + ' / ' + f(b) + ' / ' + C + '°');
    if (cp && W.isZero(cp[1])) {
      var csq = W.sub(W.sub(W.add(W.mul(a, a), W.mul(b, b)), W.mul(TWO, W.mul(ab, cp[0]))), Z);
      var qc = W.sqrtOfRat(csq);
      put(out, 'c²（余弦定理）', f(csq));
      put(out, 'c', surd(qc.s, qc.d), dec(Math.sqrt(n(csq)), 4));
    } else {
      put(out, 'c²（余弦定理）', cp ? 'a² + b² − 2ab·(√' + cp[2] + '/2)' : '—', dec(csqV, 4));
      put(out, 'c', '—', dec(Math.sqrt(Math.max(0, csqV)), 4));
    }
    if (sp) put(out, '面积 S = ½ab·sin C', W.fmtSurd(W.mul(W.rat(1, 2), W.mul(ab, sp[0])), W.mul(W.rat(1, 2), W.mul(ab, sp[1])), sp[2]), dec(0.5 * n(ab) * Math.sin(rad), 4));
    else put(out, '面积 S = ½ab·sin C', '—', dec(0.5 * n(ab) * Math.sin(rad), 4));
    put(out, '形状', C > 90 ? '∠C 为钝角' : C === 90 ? '∠C 为直角' : '∠C 为锐角');
    N.push('余弦定理 c² = a² + b² − 2ab·cos C：∠C 取 30° / 45° / 60° / 90° / 120° / 135° / 150° 时 cos C 有根式表达，本表按 r + s√d 精确给。');
    N.push('cos C 含根号时 c² 就带根号，c 不再是简单根式（要开二次根号），此时只给近似；cos C 为 0 或 ±1/2 时 c² 是有理数，c 给根式。');
    N.push('面积 S = ½ab·sin C：sin C 为 1/2 或 1 时 S 是有理数，sin C = √3/2 或 √2/2 时 S 是根式。');
    return T(out, N);
  });

  /* ================= 13 二项式定理 ================= */
  W.register('binomial', function (P) {
    if (!ready(P, 2)) return T([], ['参数未就绪。']);
    var nn = Math.round(P[0]), k = Math.round(P[1]), out = [], N = [], row = [], j;
    if (k < 0 || k > nn) return T([], ['k 超出 0…n，本表不给值。']);
    for (j = 0; j <= nn; j++) row.push(comb(nn, j));
    var mx = Math.max.apply(null, row), mk = [];
    for (j = 0; j <= nn; j++) { if (row[j] === mx) mk.push(j); }
    put(out, 'n / k', nn + ' / ' + k);
    put(out, 'C(n, k)', String(row[k]));
    put(out, '2ⁿ', String(Math.pow(2, nn)));
    put(out, '对称性 C(n, k) = C(n, n−k)', String(row[nn - k]));
    put(out, '最大系数', mk.length === 2 ? 'C(n, ' + mk[0] + ') = C(n, ' + mk[1] + ') = ' + mx : 'C(n, ' + mk[0] + ') = ' + mx);
    put(out, '系数占比 C(n, k)/2ⁿ', W.fmtRat(W.rat(row[k], Math.pow(2, nn))), dec(row[k] / Math.pow(2, nn), 4));
    N.push('(a + b)ⁿ 展开共 n + 1 项，系数就是杨辉三角第 n + 1 行，全是整数，本表不打近似。');
    N.push('n 为偶数时中间一项最大，n 为奇数时中间两项并列；系数关于 k = n/2 对称。');
    return T(out, N);
  });

  /* ================= 14 排列组合 ================= */
  W.register('perm', function (P) {
    if (!ready(P, 2)) return T([], ['参数未就绪。']);
    var nn = Math.round(P[0]), m = Math.round(P[1]), out = [], N = [], A = 1, i;
    if (m < 1 || m > nn) return T([], ['m 超出 1…n，本表不给值。']);
    for (i = 0; i < m; i++) A *= nn - i;
    var C = comb(nn, m);
    put(out, 'n / m', nn + ' / ' + m);
    put(out, 'A(n, m)', String(A));
    put(out, 'C(n, m)', String(C));
    put(out, 'm!', String(fact(m)));
    put(out, '关系 A = C · m!', C + ' × ' + fact(m) + ' = ' + A);
    put(out, 'n!', String(fact(nn)));
    N.push('模块里「排列 / 组合」切换决定画哪一组；A(n,m) = n(n−1)…(n−m+1)，C(n,m) = A(n,m)/m!，本表两个都给。');
    N.push('排列计顺序、组合不计顺序，差的正是 m! 倍；n = m 时 A(n,n) = n!。');
    return T(out, N);
  });

  /* ================= 15 超几何分布 ================= */
  W.register('hypergeo', function (P) {
    if (!ready(P, 4)) return T([], ['参数未就绪。']);
    var N0 = Math.round(P[0]), M = Math.round(P[1]), s = Math.round(P[2]), k = Math.round(P[3]), out = [], N = [];
    var lo = Math.max(0, s - (N0 - M)), hi = Math.min(s, M);
    put(out, 'N / M / s / k', [N0, M, s, k].join(' / '));
    put(out, '可行域 k', lo + ' … ' + hi);
    if (k < lo || k > hi) { N.push('k 落在可行域外，P(X = k) = 0：不可能从 M 个次品里取到超过 s 个，也取不到负数个。'); return T(out, N); }
    var den = comb(N0, s), ways = comb(M, k) * comb(N0 - M, s - k), pk = W.rat(ways, den);
    var pp = W.rat(M, N0), mean = W.mul(W.rat(s, 1), pp);
    var va = W.mul(mean, W.mul(W.sub(ONE, pp), W.rat(N0 - s, N0 - 1)));
    put(out, 'C(N, s)', String(den));
    put(out, 'C(M, k) · C(N−M, s−k)', String(ways));
    put(out, 'P(X = k)', f(pk), dec(n(pk), 6));
    put(out, 'E(X) = sM/N', f(mean), dec(n(mean), 4));
    put(out, 'D(X)', f(va), dec(n(va), 4));
    N.push('超几何分布 P(X = k) = C(M,k)·C(N−M,s−k)/C(N,s)，全用整数组合数算，是精确分数。');
    N.push('可行域 k ∈ [max(0, s − (N − M)), min(s, M)]：越界时概率为 0，不是算不出来。');
    N.push('D(X) = s·(M/N)·(1 − M/N)·(N − s)/(N − 1)，与二项分布只差最后一个有限总体校正因子。');
    return T(out, N);
  });

  /* ================= 16 条件概率 ================= */
  W.register('condprob', function (P) {
    if (!ready(P, 3)) return T([], ['参数未就绪。']);
    var pA = W.toRat(P[0]), pB = W.toRat(P[1]), pAB = W.toRat(P[2]), out = [], N = [];
    if (n(pAB) > n(pA) + 1e-12 || n(pAB) > n(pB) + 1e-12) return T([], ['P(AB) 大于 P(A) 或 P(B)：违反 P(AB) ≤ min(P(A), P(B))，请把滑块调回可行域。']);
    var prod = W.mul(pA, pB), diff = W.sub(pAB, prod), union = W.add(pA, W.sub(pB, pAB));
    put(out, 'P(A) / P(B) / P(AB)', f(pA) + ' / ' + f(pB) + ' / ' + f(pAB));
    put(out, 'P(B|A) = P(AB)/P(A)', f(W.div(pAB, pA)));
    put(out, 'P(A|B) = P(AB)/P(B)', f(W.div(pAB, pB)));
    put(out, 'P(A ∪ B)', f(union));
    put(out, 'P(Ā ∩ B̄)', f(W.sub(ONE, union)));
    put(out, 'P(A)·P(B)', f(prod));
    put(out, '独立性判定', W.isZero(diff) ? 'P(AB) = P(A)P(B)，独立' : 'P(AB) ' + (diff.n > 0 ? '>' : '<') + ' P(A)P(B)，不独立');
    N.push('条件概率 P(B|A) = P(AB)/P(A)：三个滑块都是 0.05 的整数倍，所有量都能写成精确分数。');
    N.push('独立 ⇔ P(AB) = P(A)P(B)；乘法公式 P(AB) = P(A)P(B|A) 与它是同一件事的两种写法。');
    N.push('P(A ∪ B) = P(A) + P(B) − P(AB)，P(Ā ∩ B̄) = 1 − P(A ∪ B)（德摩根律）。');
    return T(out, N);
  });

  /* ================= 17 贝叶斯 ================= */
  W.register('bayes', function (P) {
    if (!ready(P, 3)) return T([], ['参数未就绪。']);
    var pr = W.toRat(P[0]), se = W.toRat(P[1]), fp = W.toRat(P[2]), out = [], N = [];
    var pD = W.add(W.mul(pr, se), W.mul(W.sub(ONE, pr), fp));
    var post = W.div(W.mul(pr, se), pD), neg = W.div(W.mul(W.sub(ONE, pr), fp), pD);
    put(out, '先验 P(D)', f(pr), dec(n(pr), 2));
    put(out, '灵敏度 P(+|D) / 假阳 P(+|¬D)', f(se) + ' / ' + f(fp), dec(n(se), 2) + ' / ' + dec(n(fp), 2));
    put(out, 'P(+)（全概率）', f(pD), dec(n(pD), 4));
    put(out, '后验 P(D|+)', f(post), dec(n(post), 4));
    put(out, 'P(¬D|+)', f(neg), dec(n(neg), 4));
    put(out, '似然比 P(+|D)/P(+|¬D)', f(W.div(se, fp)), dec(n(se) / n(fp), 3));
    N.push('P(D|+) = P(D)P(+|D) / [P(D)P(+|D) + P(¬D)P(+|¬D)]，分母是全概率公式；三个滑块都是 0.01 的整数倍，后验可精确算成分数。');
    N.push('先验很小时，即使灵敏度高，假阳也会把后验压低：把先验调到 0.01、假阳调到 0.5，看后验掉到多少。');
    N.push('P(¬D|+) = 1 − P(D|+)，两个后验相加恒为 1。');
    return T(out, N);
  });

  /* ================= 18 指数与对数 ================= */
  W.register('explog', function (P) {
    if (!ready(P, 2)) return T([], ['参数未就绪。']);
    var a = W.toRat(P[0]), x = W.toRat(P[1]), out = [], N = [];
    var av = n(a), xv = n(x), y = Math.pow(av, xv), ex = null, lg = null;
    if (a.n > 0 && a.d > 0) {
      var p = x, neg = false;
      if (p.n < 0) { neg = true; p = W.rat(-p.n, p.d); }
      if (p.d <= 6) {
        var rn = iroot(Math.pow(a.n, p.n), p.d), rd = iroot(Math.pow(a.d, p.n), p.d);
        if (rn !== null && rd !== null) ex = neg ? W.rat(rd, rn) : W.rat(rn, rd);
      }
    }
    if (av > 0 && Math.abs(av - 1) > 1e-9 && xv > 0) {
      var kr = W.toRat(Math.round(Math.log(xv) / Math.log(av) * 1e6) / 1e6);
      if (kr && Math.abs(Math.pow(av, n(kr)) - xv) < 1e-9) lg = kr;
    }
    put(out, 'a / x', f(a) + ' / ' + f(x));
    put(out, 'aˣ', ex ? f(ex) : '—', dec(y, 4));
    put(out, 'log_a x', lg ? f(lg) : '—', xv > 0 ? dec(Math.log(xv) / Math.log(av), 4) : '—');
    put(out, '单调性', Math.abs(av - 1) < 1e-9 ? 'a = 1：退化为常函数 y = 1' : av > 1 ? 'a > 1：增函数' : '0 < a < 1：减函数');
    N.push('aˣ 只在 x 的分母不超过 6、且 aᵖ 恰为完全 q 次方时才是分数；否则只给近似（如 2^1.2 = 2·⁵√2，不是有理数）。');
    N.push('log_a x 只在 x 恰为 a 的整数次幂时给精确值；x ≤ 0 时对数不存在，本表不给值。');
    N.push('a > 1 时 aˣ 与 log_a x 都递增，0 < a < 1 时都递减；a = 1 时 aˣ 恒为 1，对数无意义。');
    return T(out, N);
  });

  /* ================= 19 复数 ================= */
  W.register('complex', function (P) {
    if (!ready(P, 4)) return T([], ['参数未就绪。']);
    var a = W.toRat(P[0]), b = W.toRat(P[1]), c = W.toRat(P[2]), d = W.toRat(P[3]), out = [], N = [];
    var m2 = W.add(W.mul(c, c), W.mul(d, d)), z2 = W.add(W.mul(a, a), W.mul(b, b));
    put(out, 'z₁', cplx(a, b));
    put(out, 'z₂', cplx(c, d));
    put(out, 'z₁ + z₂', cplx(W.add(a, c), W.add(b, d)));
    put(out, 'z₁ − z₂', cplx(W.sub(a, c), W.sub(b, d)));
    put(out, 'z₁ · z₂', cplx(W.sub(W.mul(a, c), W.mul(b, d)), W.add(W.mul(a, d), W.mul(b, c))));
    put(out, 'z₁ ÷ z₂', W.isZero(m2) ? '—' : cplx(W.div(W.add(W.mul(a, c), W.mul(b, d)), m2), W.div(W.sub(W.mul(b, c), W.mul(a, d)), m2)));
    var qz = W.sqrtOfRat(z2);
    put(out, '|z₁|', surd(qz.s, qz.d), dec(Math.sqrt(n(z2)), 4));
    put(out, 'z₁ · z̄₁', f(z2));
    N.push('复数四则运算全部在有理数里完成：加减逐分量，乘法 (ac − bd) + (ad + bc)i，除法先乘分母的共轭、分母变成 c² + d²。');
    N.push('|z₁| = √(a² + b²) 给根式；z₁·z̄₁ = a² + b² = |z₁|² 是实数，可精确给。');
    N.push('z₂ = 0 时除法没有定义，本表写「—」；z₁ = 0 时辐角无意义。');
    return T(out, N);
  });

  /* ================= 20 二分法 ================= */
  W.register('zero', function (P) {
    if (!ready(P, 4)) return T([], ['参数未就绪。']);
    var c = W.toRat(P[0]), lo = W.toRat(P[1]), hi = W.toRat(P[2]), kk = Math.round(P[3]), out = [], N = [];
    if (n(hi) <= n(lo)) return T([], ['右端点不大于左端点，未给值。']);
    function F(x) { return W.sub(W.sub(W.mul(W.mul(x, x), x), x), c); }
    var fa = F(lo), fb = F(hi), valid = W.isZero(fa) || W.isZero(fb) || fa.n * fb.n < 0;
    put(out, 'f(x)', 'f(x) = x³ − x − c');
    put(out, 'f(a) / f(b)', f(fa) + ' / ' + f(fb));
    if (!valid) {
      put(out, '区间', '[' + f(lo) + ', ' + f(hi) + ']');
      N.push('f(a)·f(b) > 0：区间端点不变号，二分法不能保证根在区间内（x³ − x − c 可能有 1 个或 3 个零点）。请把区间调到变号处。');
      return T(out, N);
    }
    var L = lo, R = hi, fL = fa;
    for (var i = 0; i < kk; i++) {
      var m = W.div(W.add(L, R), TWO), fm = F(m);
      if (fL.n * fm.n <= 0) { R = m; } else { L = m; fL = fm; }
    }
    var mid = W.div(W.add(L, R), TWO), err = W.div(W.sub(R, L), TWO);
    put(out, '区间', '[' + f(lo) + ', ' + f(hi) + ']');
    put(out, '二分 ' + kk + ' 次后区间', '[' + f(L) + ', ' + f(R) + ']');
    put(out, '中点', f(mid), dec(n(mid), 6));
    put(out, 'f(中点)', f(F(mid)), dec(n(F(mid)), 6));
    put(out, '误差界 (R − L)/2', f(err), dec(n(err), 6));
    N.push('f(x) = x³ − x − c，二分法每步把区间折半；本表全程用分数算，第 k 步的端点与中点都是精确分数（分母 2ᵏ）。');
    N.push('根一般是无理数（c = 1 时约为 1.324718），本表只给区间、中点与误差界，不把近似值说成精确值。');
    return T(out, N);
  });

  /* ================= 21 基本不等式 ================= */
  W.register('ineq', function (P) {
    if (!ready(P, 2)) return T([], ['参数未就绪。']);
    var a = W.toRat(P[0]), b = W.toRat(P[1]), out = [], N = [];
    if (!(n(a) > 0) || !(n(b) > 0)) return T([], ['a、b 必须为正数，本组滑块已是 0.4 以上。']);
    var H = W.div(W.mul(TWO, W.mul(a, b)), W.add(a, b)), A = W.div(W.add(a, b), TWO);
    var qg = W.sqrtOfRat(W.mul(a, b)), qq = W.sqrtOfRat(W.div(W.add(W.mul(a, a), W.mul(b, b)), TWO));
    put(out, 'a / b', f(a) + ' / ' + f(b));
    put(out, '调和平均 H = 2ab/(a+b)', f(H), dec(n(H), 4));
    put(out, '几何平均 √(ab)', surd(qg.s, qg.d), dec(Math.sqrt(n(W.mul(a, b))), 4));
    put(out, '算术平均 (a+b)/2', f(A), dec(n(A), 4));
    put(out, '平方平均 √((a²+b²)/2)', surd(qq.s, qq.d), dec(Math.sqrt(n(W.div(W.add(W.mul(a, a), W.mul(b, b)), TWO))), 4));
    put(out, '比较链', 'H ≤ G ≤ A ≤ Q');
    put(out, '等号条件', W.isZero(W.sub(a, b)) ? 'a = b，四者相等' : 'a = b 时取等；本组 a ≠ b，全是严格小于');
    put(out, 'a + b / ab / a/b + b/a', f(W.add(a, b)) + ' / ' + f(W.mul(a, b)) + ' / ' + f(W.add(W.div(a, b), W.div(b, a))));
    N.push('a、b > 0 时恒有 H ≤ G ≤ A ≤ Q，四个平均数都能由 a、b 精确算出：H = 2ab/(a+b)，G = √(ab)，A = (a+b)/2，Q = √((a²+b²)/2)。');
    N.push('G ≤ A 就是基本不等式 √(ab) ≤ (a+b)/2，等号只在 a = b 时成立；H ≤ G 与 A ≤ Q 同理。');
    return T(out, N);
  });
})(typeof window !== 'undefined' ? window.WBExact : (typeof WBExact !== 'undefined' ? WBExact : null));
