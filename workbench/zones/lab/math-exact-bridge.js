/* math-exact-bridge.js — 数学演示「精确值桥接」（M-02 第一批：func / trig / deriv）
 * 目的：不动 math-lab.js（原 3988 行棘轮，T-055 起放宽 +3 行），为三个显函数图像模块补精确值显示、精确值 CSV、精确值记录本。
 * 口径：人教 A 版必修一（函数、三角函数）、选择性必修二（导数）；精确值优先，给不出就明说，不拿小数冒充。
 * 只读滑块值、只写自己的面板；不接管 canvas、不改 math-lab 内部 state、不写学习状态。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(null); return; }
  if (root.WBExact) return;
  root.WBExact = factory(root);
})(typeof window !== 'undefined' ? window : this, function (root) {
  'use strict';
  var MINUS = '\u2212', SQ = '\u221a', PI = '\u03c0';

  /* ================= 有理数与根式 ================= */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function rat(n, d) { if (d < 0) { n = -n; d = -d; } var g = gcd(n, d) || 1; return { n: n / g, d: d / g }; }
  function toRat(x) {
    var v = Number(x); if (!isFinite(v)) return null;
    var s = v < 0 ? -1 : 1; v = Math.abs(v);
    for (var k = 0; k <= 6; k++) {
      var p = v * Math.pow(10, k), r = Math.round(p);
      if (Math.abs(p - r) < 1e-9) return rat(s * r, Math.pow(10, k));
    }
    return null;
  }
  function add(a, b) { return rat(a.n * b.d + b.n * a.d, a.d * b.d); }
  function sub(a, b) { return rat(a.n * b.d - b.n * a.d, a.d * b.d); }
  function mul(a, b) { return rat(a.n * b.n, a.d * b.d); }
  function div(a, b) { return b.n === 0 ? null : rat(a.n * b.d, a.d * b.n); }
  function isZero(a) { return !a || a.n === 0; }
  function fmtRat(a, ascii) {
    if (!a) return '\u2014';
    var sg = a.n < 0 ? (ascii ? '-' : MINUS) : '', n = Math.abs(a.n);
    return a.d === 1 ? sg + n : sg + n + '/' + a.d;
  }
  /* sqrt(t)，t 为有理数（t >= 0）→ {s: 有理系数, d: 无平方因子整数}，sqrt(t) = s*√d */
  function sqrtOfRat(t) {
    if (!t || t.n < 0) return null;
    var num = t.n * t.d, d = 1, s = 1, i = 2;
    for (; i * i <= num; i++) { while (num % (i * i) === 0) { num /= i * i; s *= i; } }
    d = num; return { s: rat(s, t.d), d: d };
  }
  /* 形如 r + s√d 的展示 */
  function fmtSurd(r, s, d, ascii) {
    if (!s || isZero(s) || d === 1) return fmtRat(s && d === 1 ? add(r, s) : r, ascii);
    var neg = s.n < 0, a = Math.abs(s.n), q = s.d;
    var body = (a === 1 && q === 1) ? SQ + d : (q === 1 ? a + SQ + d : (a === 1 ? '' : a) + SQ + d + '/' + q);
    if (isZero(r)) return (neg ? (ascii ? '-' : MINUS) : '') + body;
    return fmtRat(r, ascii) + (neg ? (ascii ? ' - ' : ' ' + MINUS + ' ') : ' + ') + body;
  }
  function surdVal(r, s, d) { return r.n / r.d + (s ? (s.n / s.d) * Math.sqrt(d) : 0); }
  function num(a) { return a ? a.n / a.d : NaN; }

  /* ================= 三角与 π ================= */
  var S3 = SQ + '3', S2 = SQ + '2';
  var SPECIAL = {
    0: ['0', '1', '0'], 30: ['1/2', S3 + '/2', S3 + '/3'], 45: [S2 + '/2', S2 + '/2', '1'],
    60: [S3 + '/2', '1/2', S3], 90: ['1', '0', '不存在'], 120: [S3 + '/2', MINUS + '1/2', MINUS + S3],
    135: [S2 + '/2', MINUS + S2 + '/2', MINUS + '1'], 150: ['1/2', MINUS + S3 + '/2', MINUS + S3 + '/3'],
    180: ['0', MINUS + '1', '0'], 210: [MINUS + '1/2', MINUS + S3 + '/2', S3 + '/3'],
    225: [MINUS + S2 + '/2', MINUS + S2 + '/2', '1'], 240: [MINUS + S3 + '/2', MINUS + '1/2', S3],
    270: [MINUS + '1', '0', '不存在'], 300: [MINUS + S3 + '/2', '1/2', MINUS + S3],
    315: [MINUS + S2 + '/2', S2 + '/2', MINUS + '1'], 330: [MINUS + '1/2', S3 + '/2', MINUS + S3 + '/3'],
    360: ['0', '1', '0']
  };
  /* 15° 型（双根号）：sin/cos = (√6 ∓ √2)/4，tan = 2 ∓ √3 */
  var D15 = {
    15: ['(√6 − √2)/4', '(√6 + √2)/4', '2 − √3'],
    75: ['(√6 + √2)/4', '(√6 − √2)/4', '2 + √3'],
    105: ['(√6 + √2)/4', '−(√6 − √2)/4', '−(2 + √3)'],
    165: ['(√6 − √2)/4', '−(√6 + √2)/4', '−(2 − √3)'],
    195: ['−(√6 − √2)/4', '−(√6 + √2)/4', '2 − √3'],
    255: ['−(√6 + √2)/4', '−(√6 − √2)/4', '2 + √3'],
    285: ['−(√6 + √2)/4', '(√6 − √2)/4', '−(2 + √3)'],
    345: ['−(√6 − √2)/4', '(√6 + √2)/4', '−(2 − √3)']
  };
  function piFrac(deg) {
    var f = rat(deg, 180); if (f.n === 0) return '0';
    var n = Math.abs(f.n), sg = f.n < 0 ? MINUS : '', head = (n === 1 ? PI : n + PI);
    return f.d === 1 ? sg + head : sg + head + '/' + f.d;
  }
  function quadrant(deg) {
    var t = ((Math.round(deg) % 360) + 360) % 360;
    if (t % 90 === 0) return '轴上角（终边落在坐标轴）';
    return (t < 90 ? '第一' : t < 180 ? '第二' : t < 270 ? '第三' : '第四') + '象限';
  }
  function trigExact(deg) {
    var t = ((Math.round(deg) % 360) + 360) % 360, s = SPECIAL[t];
    if (s) return { sin: s[0], cos: s[1], tan: s[2], kind: 'exact' };
    if (D15[t]) return { sin: D15[t][0], cos: D15[t][1], tan: D15[t][2], kind: 'exact15' };
    if (t % 15 === 0) return { sin: null, cos: null, tan: null, kind: 'double' };
    return { sin: null, cos: null, tan: null, kind: 'none' };
  }

  /* ================= 多项式展示 ================= */
  function fmtPoly(cs, ascii) {
    var out = '';
    cs.forEach(function (c) {
      var r = c.r; if (isZero(r)) return;
      var sg = r.n < 0 ? (out ? (ascii ? ' - ' : ' ' + MINUS + ' ') : (ascii ? '-' : MINUS)) : (out ? ' + ' : ''), a = Math.abs(r.n), q = r.d;
      var body = (q === 1 ? String(a) : a + '/' + q) + (c.v || '');
      if (a === 1 && q === 1 && c.v) body = c.v;
      out += sg + body;
    });
    return out || '0';
  }
  function fmtLin(k, m) {
    var s = '';
    if (!isZero(k)) s += (k.n === 1 && k.d === 1 ? '' : (k.n === -1 && k.d === 1 ? MINUS : (k.d === 1 ? fmtRat(k) : '(' + fmtRat(k) + ')'))) + 'x';
    if (!isZero(m)) s += (s ? (m.n < 0 ? ' ' + MINUS + ' ' : ' + ') : (m.n < 0 ? MINUS : '')) + fmtRat(rat(Math.abs(m.n), m.d));
    return s || '0';
  }

  /* ================= 三模块精确值 ================= */
  function funcRows(P) {
    var a = toRat(P.a), h = toRat(P.h), k = toRat(P.k), R = [], N = [];
    if (!a || !h || !k) return { rows: [], notes: ['参数不是有理数，未给精确值。'] };
    if (isZero(a)) {
      R.push(['解析式', 'a = 0，退化为 y = ' + fmtRat(k) + '（不是二次函数）', 'y = ' + (+num(k).toFixed(1))]);
      N.push('a = 0 时二次项消失：顶点、对称轴、判别式、值域端点这套结论全部不适用。');
      return { rows: R, notes: N };
    }
    R.push(['顶点 V', '(' + fmtRat(h) + ', ' + fmtRat(k) + ')', '(' + (+num(h).toFixed(1)) + ', ' + (+num(k).toFixed(1)) + ')']);
    R.push(['对称轴', 'x = ' + fmtRat(h), 'x = ' + (+num(h).toFixed(1))]);
    var coefA = (a.n === 1 && a.d === 1) ? '' : (a.n === -1 && a.d === 1 ? MINUS : (a.d === 1 ? fmtRat(a) : '(' + fmtRat(a) + ')'));
    var inner = isZero(h) ? 'x' : (h.n > 0 ? '(x ' + MINUS + ' ' + fmtRat(h) + ')' : '(x + ' + fmtRat(rat(-h.n, h.d)) + ')');
    var tail = isZero(k) ? '' : (k.n > 0 ? ' + ' + fmtRat(k) : ' ' + MINUS + ' ' + fmtRat(rat(-k.n, k.d)));
    R.push(['解析式（顶点式）', 'y = ' + coefA + inner + '\u00b2' + tail, '']);
    var disc = mul(rat(-4, 1), mul(a, k));
    R.push(['判别式 \u0394 = b\u00b2 \u2212 4ac = \u22124ak', fmtRat(disc), String(+num(disc).toFixed(1))]);
    if (isZero(disc)) R.push(['实数根', 'x\u2081 = x\u2082 = ' + fmtRat(h) + '（重根）', '']);
    else if (disc.n > 0) {
      var t = div(mul(rat(-1, 1), k), a), sq = sqrtOfRat(t);
      if (sq) R.push(['实数根', 'x\u2081 = ' + fmtSurd(h, mul(rat(-1, 1), sq.s), sq.d) +
        '\uff0cx\u2082 = ' + fmtSurd(h, sq.s, sq.d), '']);
    } else R.push(['实数根', '无实根（\u0394 < 0，图像与 x 轴无交点）', '']);
    R.push(['值域', a.n > 0 ? '[' + fmtRat(k) + ', +\u221e)' : '(' + MINUS + '\u221e, ' + fmtRat(k) + ']', '']);
    N.push('\u0394 = b\u00b2 \u2212 4ac = \u22124ak：a、k 异号才有两个不等实根；\u0394 = 0 时顶点恰在 x 轴上。');
    return { rows: R, notes: N };
  }
  function trigRows(P) {
    var deg = Math.round(P.theta), R = [], N = [], rad = deg * Math.PI / 180;
    R.push(['角 \u03b8', deg + '\u00b0 = ' + piFrac(deg) + ' rad', (+rad.toFixed(4)) + ' rad']);
    var e = trigExact(deg);
    var tanTxt = e.tan !== null ? e.tan : (Math.abs(Math.cos(rad)) < 1e-12 ? '不存在' : null);
    R.push(['sin \u03b8', e.sin !== null ? e.sin : '\u2014', Math.sin(rad).toFixed(4)]);
    R.push(['cos \u03b8', e.cos !== null ? e.cos : '\u2014', Math.cos(rad).toFixed(4)]);
    R.push(['tan \u03b8', tanTxt !== null ? tanTxt : '\u2014', Math.abs(Math.cos(rad)) < 1e-12 ? '不存在' : Math.tan(rad).toFixed(4)]);
    R.push(['终边位置', quadrant(deg), '']);
    R.push(['sin\u00b2\u03b8 + cos\u00b2\u03b8', '1（恒等式）', (Math.pow(Math.sin(rad), 2) + Math.pow(Math.cos(rad), 2)).toFixed(4)]);
    if (e.kind === 'exact') N.push('特殊角取 30\u00b0 与 45\u00b0 的整数倍：sin/cos 用 \u221a2/2、\u221a3/2 表示；tan 在 90\u00b0、270\u00b0 处无定义。');
    else if (e.kind === 'exact15') N.push('15° 型：sin/cos = (√6 ∓ √2)/4，tan = 2 ∓ √3，已给精确式（双根号）。');
    else if (e.kind === 'double') N.push(deg + '\u00b0 属 15\u00b0 型（sin/cos 为 (\u221a6 \u00b1 \u221a2)/4 的双根号形式），本表未展开，此处只给近似值。');
    else N.push(deg + '\u00b0 不是 15\u00b0 的整数倍，sin/cos/tan 无初等精确值，右列为 4 位近似值。');
    return { rows: R, notes: N };
  }
  function derivRows(P) {
    var a = toRat(P.a), b = toRat(P.b), c = toRat(P.c), x0 = toRat(P.x0), R = [], N = [];
    if (!a || !b || !c || !x0) return { rows: [], notes: ['参数不是有理数，未给精确值。'] };
    var x02 = mul(x0, x0), x03 = mul(x02, x0);
    var fx = add(add(mul(a, x03), mul(b, x02)), mul(c, x0));
    var k = add(add(mul(rat(3, 1), mul(a, x02)), mul(rat(2, 1), mul(b, x0))), c);
    R.push(['f(x)', 'f(x) = ' + fmtPoly([{ r: a, v: 'x\u00b3' }, { r: b, v: 'x\u00b2' }, { r: c, v: 'x' }]), '']);
    R.push(['f\u2032(x)', 'f\u2032(x) = ' + fmtPoly([{ r: mul(rat(3, 1), a), v: 'x\u00b2' }, { r: mul(rat(2, 1), b), v: 'x' }, { r: c, v: '' }]), '']);
    R.push(['f(x\u2080)', fmtRat(fx), String(+num(fx).toFixed(1))]);
    R.push(['f\u2032(x\u2080)（切线斜率）', fmtRat(k), String(+num(k).toFixed(1))]);
    R.push(['切线方程', 'y = ' + fmtLin(k, sub(fx, mul(k, x0))), '']);
    var E = sub(mul(b, b), mul(rat(3, 1), mul(a, c)));
    if (isZero(a)) {
      R.push(['驻点', isZero(b) ? 'f\u2032 为常数，无驻点' : 'x = ' + fmtRat(div(mul(rat(-1, 1), c), mul(rat(2, 1), b))), '']);
      N.push('a = 0 时 f 不是三次函数，f\u2032 退化为一次式，极值判据要重新看。');
      return { rows: R, notes: N };
    }
    var base = div(mul(rat(-1, 1), b), mul(rat(3, 1), a));
    if (E.n > 0) {
      var sq = sqrtOfRat(E);
      if (sq) {
        var s1 = rat(sq.s.n * a.d, sq.s.d * 3 * a.n);
        R.push(['驻点（f\u2032 = 0）', 'x\u2081 = ' + fmtSurd(base, mul(rat(-1, 1), s1), sq.d) +
          '\uff0cx\u2082 = ' + fmtSurd(base, s1, sq.d), '']);
      }
    } else if (isZero(E)) R.push(['驻点（f\u2032 = 0）', 'x = ' + fmtRat(base) + '（二重根，f\u2032 不变号）', '']);
    else R.push(['驻点（f\u2032 = 0）', '无实根：f\u2032 恒' + (a.n > 0 ? '正' : '负') + '\uff0cR 上单调', '']);
    N.push('f\u2032(x\u2080) 是 x\u2080 处切线斜率；f\u2032 > 0 递增、f\u2032 < 0 递减；f\u2032 = 0 且左右变号才是极值点。');
    return { rows: R, notes: N };
  }
  var SPEC = { func: funcRows, trig: trigRows, deriv: derivRows };
  var EXTRA = {};
  function specOf(key) { return SPEC[key] || EXTRA[key] || null; }

  /* ================= 页面挂载（无 DOM 时整段跳过） ================= */
  var SLIDERS = { func: ['funcA', 'funcH', 'funcK'], trig: ['trigTheta'], deriv: ['derivA', 'derivB', 'derivC', 'derivX'] };
  var READ = {
    func: function (v) { return { a: +v[0], h: +v[1], k: +v[2] }; },
    trig: function (v) { return { theta: +v[0] }; },
    deriv: function (v) { return { a: +v[0], b: +v[1], c: +v[2], x0: +v[3] }; }
  };
  var TITLE = { func: '函数图像与变换', trig: '单位圆与三角函数', deriv: '导数与单调性' };
  var store = [], uid = 0;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function readP(key) {
    if (!SLIDERS[key]) {
      var mod = document.getElementById('math-' + key);
      if (!mod) return [];
      return Array.prototype.map.call(mod.querySelectorAll('input[type=range]'), function (el) { return +el.value; });
    }
    var v = SLIDERS[key].map(function (id) { var el = document.getElementById(id); return el ? el.value : '0'; });
    return READ[key](v);
  }
  function panelOf(key) {
    var mod = document.getElementById('math-' + key); if (!mod) return null;
    var p = mod.querySelector('[data-mx="' + key + '"]');
    if (p) return p;
    p = document.createElement('div');
    p.className = 'card soft mx-card'; p.setAttribute('data-mx', key);
    p.innerHTML = '<div class="card-head"><h2>\u7cbe\u786e\u503c</h2><span class="pill">\u5206\u6570 \u00b7 \u6839\u53f7 \u00b7 \u03c0</span></div>' +
      '<table class="mx-table"><thead><tr><th>\u91cf</th><th>\u7cbe\u786e\u503c</th><th>\u8fd1\u4f3c</th></tr></thead><tbody></tbody></table>' +
      '<p class="note mx-note"></p>' +
      '<div class="row math-actions"><button type="button" class="btn small" data-mx-csv>\u5bfc\u51fa\u7cbe\u786e\u503c CSV</button>' +
      '<button type="button" class="btn small" data-mx-rec>\u8bb0\u5230\u7cbe\u786e\u503c\u8bb0\u5f55\u672c</button>' +
      '<button type="button" class="btn small" data-mx-clear>\u6e05\u7a7a\u8bb0\u5f55</button></div>' +
      '<ol class="mx-rec" data-mx-list></ol>';
    var host = mod.querySelector('details.lab-more') || null;
    if (host) mod.insertBefore(p, host); else mod.appendChild(p);
    p.querySelector('[data-mx-csv]').addEventListener('click', function () { csv(key); });
    p.querySelector('[data-mx-rec]').addEventListener('click', function () { record(key); });
    p.querySelector('[data-mx-clear]').addEventListener('click', function () { store = store.filter(function (r) { return r.key !== key; }); renderList(key); });
    return p;
  }
  function refresh(key) {
    var p = panelOf(key); if (!p) return null;
    var fn = specOf(key); if (!fn) return null;
    var res = fn(readP(key)), body = p.querySelector('tbody'), list = p.querySelector('[data-mx-list]');
    body.innerHTML = res.rows.map(function (r) {
      return '<tr><th>' + esc(r[0]) + '</th><td class="mx-exact">' + esc(r[1]) + '</td><td class="mx-dec">' + esc(String(r[2] == null ? '' : r[2]).replace(/-/g, MINUS)) + '</td></tr>';
    }).join('');
    p.querySelector('.mx-note').textContent = res.notes.join(' ');
    if (list) list.setAttribute('data-count', String(store.filter(function (r) { return r.key === key; }).length));
    return res;
  }
  function record(key) {
    var res = specOf(key)(readP(key)), now = new Date();
    store.push({ id: ++uid, key: key, time: now.toLocaleString('zh-CN'), params: readP(key), rows: res.rows });
    renderList(key);
  }
  function renderList(key) {
    var p = panelOf(key); if (!p) return;
    var mine = store.filter(function (r) { return r.key === key; });
    var list = p.querySelector('[data-mx-list]'); list.setAttribute('data-count', String(mine.length)); list.innerHTML = mine.map(function (r) {
      return '<li><b>' + esc(r.time) + '</b> \u00b7 ' + esc(JSON.stringify(r.params)) + ' \u00b7 ' +
        esc(r.rows.filter(function (x) { return x[1] && x[1].indexOf('\u2014') !== 0; }).slice(0, 3).map(function (x) { return x[0] + '=' + x[1]; }).join('\uff1b')) + '</li>';
    }).join('');
  }
  function csvText(key) {
    var out = ['\u6a21\u5757,\u91cf,\u7cbe\u786e\u503c,\u8fd1\u4f3c\u503c,\u53c2\u6570,\u65f6\u95f4'], t = new Date().toLocaleString('zh-CN');
    specOf(key)(readP(key)).rows.forEach(function (r) { out.push([(TITLE[key] || key), r[0], r[1], r[2] || '', JSON.stringify(readP(key)), t].map(cell).join(',')); });
    store.filter(function (r) { return r.key === key; }).forEach(function (s) {
      s.rows.forEach(function (r) { out.push([(TITLE[key] || key), r[0], r[1], r[2] || '', JSON.stringify(s.params), s.time].map(cell).join(',')); });
    });
    return out.join('\r\n');
  }
  function cell(v) { var s = String(v == null ? '' : v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function csv(key) {
    var blob = new Blob(['\ufeff' + csvText(key)], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = '\u6570\u5b66\u6f14\u793a-\u7cbe\u786e\u503c-' + (TITLE[key] || key) + '.csv';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }
  function mount() {
    if (typeof document === 'undefined') return false;
    var done = [];
    Object.keys(SPEC).concat(Object.keys(EXTRA)).forEach(function (key) {
      if (!document.getElementById('math-' + key)) return;
      refresh(key);
      (SLIDERS[key] || Array.prototype.map.call(document.querySelectorAll('#math-' + key + ' input[type=range]'), function (el) { return el.id; })).forEach(function (id) {
        var el = document.getElementById(id);
        if (el && !el.getAttribute('data-mx-bind')) {
          el.setAttribute('data-mx-bind', '1');
          el.addEventListener('input', function () { refresh(key); });
        }
      });
      done.push(key);
    });
    return done.length > 0;
  }

  return {
    rat: rat, toRat: toRat, add: add, sub: sub, mul: mul, div: div, isZero: isZero,
    fmtRat: fmtRat, sqrtOfRat: sqrtOfRat, fmtSurd: fmtSurd, surdVal: surdVal,
    piFrac: piFrac, quadrant: quadrant, trigExact: trigExact, fmtPoly: fmtPoly, fmtLin: fmtLin,
    rows: function (key, P) { return specOf(key) ? specOf(key)(P) : null; },
    register: function (key, fn) { EXTRA[key] = fn; if (typeof document !== 'undefined') { refresh(key); } return true; },
    registered: function () { return Object.keys(SPEC).concat(Object.keys(EXTRA)); },
    readParams: function (key) { return root && root.document ? readP(key) : null; },
    csvText: function (key) { return root && root.document ? csvText(key) : ''; },
    refresh: refresh, mount: mount, store: function () { return store.slice(); }
  };
});
