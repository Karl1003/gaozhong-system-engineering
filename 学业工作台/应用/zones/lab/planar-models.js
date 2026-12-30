/* planar-models.js — 化学/生物平面曲线模型（P-02 阶段 A 点名「后续批次：化学/生物曲线」）
 * 纯函数无 DOM：每个模型的曲线、读数表、CSV 都从同一份 compute() 数据生成，保证同源。
 * 教学模型边界如实标注：曲线形态为示意/近似教学模型，速率定义/最适活性与失活判据严格按教材。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.PlanarModels = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  function formatSig(v, digits) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    if (Math.abs(v) < 1e-12) return '0';
    digits = digits || 2;
    var exp = Math.floor(Math.log10(Math.abs(v)));
    if (exp >= 5 || exp <= -4) return v.toExponential(digits - 1).replace('-', '−');
    return v.toFixed(Math.max(0, digits - 1 - exp)).replace('-', '−');
  }
  /* 化学速率等常用小数读数：保留 d 位小数（与教材 0.1 mol/(L·s) 习惯一致），不丢有效零 */
  function fixed(v, d) { if (v === null || !isFinite(v)) return '—'; var s = v.toFixed(d).replace('-', '−'); return s === ('−0.' + new Array(d + 1).join('0')) ? (d ? '0.' + new Array(d + 1).join('0') : '0') : s; }

  var MODELS = {
    cr: {
      key: 'cr', title: '可逆反应正逆速率–时间（v–t）平面模型', subject: '化学',
      basisText: 'A 级概念：v正=v逆 达化学平衡（必修二 10:112、图6-18 :119）；曲线为按示意形态构造的平滑教学模型',
      axes: { x: { label: 't', unit: 's', min: 0, max: 12, step: 1 }, y: { label: 'v', unit: 'mol/(L·s)', min: 0, max: 1.5, step: 0.2 } },
      params: [
        { key: 'v0', label: '初始正反应速率 v₀正', min: 0.4, max: 1.4, step: 0.05, def: 1.2, unit: 'mol/(L·s)' },
        { key: 'veq', label: '平衡时速率 v平', min: 0.1, max: 0.8, step: 0.05, def: 0.4, unit: 'mol/(L·s)' },
        { key: 'teq', label: '示意达平衡时刻 t平', min: 2, max: 10, step: 0.5, def: 6, unit: 's' }
      ],
      ranges: { read: { label: '读数时刻 t₀', min: 0, max: 12, step: 0.5, def: 4, unit: 's' } },
      trap: '化学平衡是「动态平衡」：达平衡后 v正=v逆≠0，反应并未停止！本曲线为示意图 6-18 的教学分段模型（非具体反应动力学方程解）。'
    },
    cc: {
      key: 'cc', title: '浓度–时间（c–t）与平均反应速率平面模型', subject: '化学',
      basisText: 'A 级速率定义：反应物浓度减小/生成物浓度增大取正值，单位 mol/(L·s)（必修二 10:18）；指数衰减为教学近似',
      axes: { x: { label: 't', unit: 's', min: 0, max: 10, step: 1 }, y: { label: 'c', unit: 'mol/L', min: 0, max: 1.2, step: 0.2 } },
      params: [
        { key: 'c0', label: '初始反应物浓度 c₀', min: 0.4, max: 1.2, step: 0.05, def: 1.0, unit: 'mol/L' },
        { key: 'tau', label: '衰减特征时间 τ', min: 1, max: 6, step: 0.5, def: 3, unit: 's' }
      ],
      ranges: { read: { label: '瞬时读数时刻 t₀', min: 0, max: 10, step: 0.5, def: 3, unit: 's' }, tA: { label: '平均速率区间起点 t₁', min: 0, max: 10, step: 0.5, def: 0, unit: 's' }, tB: { label: '平均速率区间终点 t₂', min: 0, max: 10, step: 0.5, def: 4, unit: 's' } },
      trap: '求平均反应速率看「浓度变化量 ÷ 时间」，不是看某一时刻的浓度值；反应物浓度在减小，但按定义速率取正值（10:18）。本曲线用一级指数衰减作教学近似，不代表所有反应的精确浓度–时间公式。'
    },
    enz: {
      key: 'enz', title: '酶活性曲线（温度 / pH 双模式）平面模型', subject: '生物',
      basisText: 'A 级定性规律：最适温度/pH 活性最高，偏高偏低活性降低（必修1 18:365）；低温抑制可逆 vs 高温过酸过碱永久失活（18:384–385）',
      axes: { x: { label: 'pH', unit: 'pH', min: 1, max: 13, step: 1 }, y: { label: '相对酶活性', unit: '%', min: 0, max: 110, step: 20 } },
      params: [
        { key: 'opt', label: '最适温度（温度模式）', min: 30, max: 60, step: 1, def: 37, unit: '℃' },
        { key: 'optPh', label: '最适 pH（pH 模式）', min: 1.5, max: 11, step: 0.5, def: 7, unit: '' },
        { key: 'spread', label: '曲线宽窄因子', min: 0.6, max: 2, step: 0.1, def: 1, unit: '' }
      ],
      selects: [{ key: 'factor', label: '影响因素', options: [{ v: 'pH', text: 'pH 对酶活性（对应图 5-3）' }, { v: 'temp', text: '温度对酶活性（对应图 5-2）' }] }],
      ranges: { read: { label: '横轴读数点 x₀', min: 1, max: 13, step: 0.5, def: 4, unit: 'pH' } },
      trap: '过酸、过碱或温度过高会破坏空间结构、使酶永久失活；低温只抑制活性、结构稳定，回升温度可恢复（18:384–385）。曲线为定性钟形教学示意，不是某一种酶的实测活性数据。'
    }
  };

  function defaultState(key) {
    var p = MODELS[key], s = { params: {}, ranges: {}, sigDigits: 2 };
    p.params.forEach(function (x) { s.params[x.key] = x.def; });
    Object.keys(p.ranges).forEach(function (k) { s.ranges[k] = p.ranges[k].def; });
    if (p.selects) p.selects.forEach(function (x) { s[x.key] = x.options[0].v; });
    return s;
  }

  function effectiveRanges(key, state) {
    var p = MODELS[key], out = {};
    Object.keys(p.ranges).forEach(function (k) { out[k] = JSON.parse(JSON.stringify(p.ranges[k])); });
    if (key === 'enz') {
      var isPh = state.factor !== 'temp';
      out.read = isPh ? { label: '横轴 pH 读数点', min: 1, max: 13, step: 0.5, unit: 'pH' } : { label: '横轴温度读数点', min: 0, max: 80, step: 1, unit: '℃' };
      var cur = state.ranges.read;
      if (cur < out.read.min || cur > out.read.max) state.ranges.read = isPh ? 4 : 37;
    }
    return out;
  }

  /* 返回：{axes, curves, polylines, rows:[{label, text, num, unit}], notes, domain, evalAt(x)->[{label,value,unit}]} */
  function compute(key, state) {
    var m = MODELS[key], P = state.params, R = state.ranges, d = state.sigDigits || 2;
    var axes = JSON.parse(JSON.stringify(m.axes)), curves = [], rows = [], notes = [], domain, evalAt, markX = R.read;

    if (key === 'cr') {
      var v0 = P.v0, veq = Math.min(P.veq, v0 - 0.05), teq = P.teq;
      function vF(x) { if (x >= teq) return veq; var u = 1 - x / teq; return veq + (v0 - veq) * u * u; }
      function vR(x) { if (x >= teq) return veq; var s = x / teq; return veq * (2 * s - s * s); }
      function sample(fn) { var pts = []; for (var i = 0; i <= 240; i++) { var x = i * 12 / 240; pts.push([x, fn(x)]); } return [pts]; }
      curves = [{ label: '正反应速率 v正', color: '#2563eb', fn: vF }, { label: '逆反应速率 v逆', color: '#dc2626', fn: vR }];
      domain = [0, 12];
      evalAt = function (x) { return [{ label: 'v正', value: vF(x), unit: 'mol/(L·s)' }, { label: 'v逆', value: vR(x), unit: 'mol/(L·s)' }]; };
      var a1 = vF(markX), a2 = vR(markX), eqOn = markX >= teq - 1e-9;
      rows = [
        { label: 't₀ 时刻正反应速率 v正', text: fixed(a1, 2) + ' mol/(L·s)', num: a1, unit: 'mol/(L·s)' },
        { label: 't₀ 时刻逆反应速率 v逆', text: fixed(a2, 2) + ' mol/(L·s)', num: a2, unit: 'mol/(L·s)' },
        { label: '速率差 |v正 − v逆|', text: fixed(Math.abs(a1 - a2), 2) + ' mol/(L·s)', num: Math.abs(a1 - a2), unit: 'mol/(L·s)' },
        { label: '平衡判据（图 6-18 示意模型）', text: eqOn ? '已达平衡示意段：v正 = v逆 = ' + fixed(veq, 2) + ' mol/(L·s)，浓度不再改变' : '未达平衡：正反应速率大于逆反应速率（v正 > v逆）', num: null, unit: '' },
        { label: '平衡时正/逆速率平台值 v平', text: fixed(veq, 2) + ' mol/(L·s)（>0，动态平衡）', num: veq, unit: 'mol/(L·s)' }
      ];
      markPointsExtra = [{ x: teq, y: veq, label: '达平衡起点 t平' }];
      if (!eqOn) notes.push('平衡前 v正 > v逆（10:112）：反应物净减少、生成物净增多；到 t平 后两线重合且数值不为 0。');

    } else if (key === 'cc') {
      var c0 = P.c0, tau = Math.max(0.5, P.tau);
      function ca(x) { return x < 0 ? c0 : c0 * Math.exp(-x / tau); }
      function cp(x) { return c0 - ca(x); }
      function sm(fn) { var pts = []; for (var i = 0; i <= 240; i++) { var x = i * 10 / 240; pts.push([x, fn(x)]); } return [pts]; }
      curves = [{ label: '反应物浓度 c(A)', color: '#2563eb', fn: ca }, { label: '生成物浓度 c(P)（1:1 计量假设）', color: '#16a34a', fn: cp }];
      domain = [0, 10];
      evalAt = function (x) { return [{ label: 'c(A)', value: ca(x), unit: 'mol/L' }, { label: 'c(P)', value: cp(x), unit: 'mol/L' }]; };
      var t1 = Math.min(R.tA, R.tB), t2 = Math.max(R.tA, R.tB), dt = t2 - t1;
      var vA = dt > 1e-9 ? -(ca(t2) - ca(t1)) / dt : null, vP = dt > 1e-9 ? (cp(t2) - cp(t1)) / dt : null;
      rows = [
        { label: 't₀ 时刻反应物浓度 c(A)', text: fixed(ca(markX), 3) + ' mol/L', num: ca(markX), unit: 'mol/L' },
        { label: 't₀ 时刻生成物浓度 c(P)', text: fixed(cp(markX), 3) + ' mol/L', num: cp(markX), unit: 'mol/L' },
        { label: '区间 Δt（' + fixed(t1, 1) + '–' + fixed(t2, 1) + ' s）', text: fixed(dt, 2) + ' s', num: dt, unit: 's' },
        { label: '反应物平均速率 v(A) = −Δc/Δt（取正值）', text: vA === null ? '区间长度为 0，无法求平均速率' : fixed(vA, 3) + ' mol/(L·s)', num: vA, unit: 'mol/(L·s)' },
        { label: '生成物平均速率 v(P) = Δc/Δt（1:1 计量）', text: vP === null ? '—' : fixed(vP, 3) + ' mol/(L·s)', num: vP, unit: 'mol/(L·s)' }
      ];
      notes.push('教材 L18 口径：反应物浓度减小取正值（−Δc/Δt），所以上两式都是正数；浓度单位 mol/L、时间单位 s 对应速率单位 mol/(L·s)。');
      markPointsExtra = [];
    } else { /* enz */
      var isPh = state.factor !== 'temp', opt = isPh ? P.optPh : P.opt, sp = P.spread || 1, wBase = isPh ? 2.0 : 11;
      function eFn(x) { var z = (x - opt) / (wBase * sp); return Math.max(0, 100 * Math.exp(-z * z)); }
      var loX = isPh ? 1 : 0, hiX = isPh ? 13 : 80, loR = isPh ? 1 : 0, hiR = isPh ? 13 : 80;
      axes = { x: { label: isPh ? 'pH' : '温度 t', unit: isPh ? 'pH' : '℃', min: loX, max: hiX, step: isPh ? 1 : 10 }, y: { label: '相对酶活性', unit: '%', min: 0, max: 110, step: 20 } };
      var pts = []; for (var i = 0; i <= 240; i++) { var x = loX + (hiX - loX) * i / 240; pts.push([x, eFn(x)]); }
      curves = [{ label: '相对酶活性示意曲线（峰值在最适值处 = 100%）', color: '#16a34a', fn: eFn }];
      domain = [loX, hiX]; markX = R.read;
      evalAt = function (x) { return [{ label: '相对酶活性', value: eFn(x), unit: '%' }]; };
      var act = eFn(markX), condText;
      if (!isPh && markX < 15) condText = '低温区：活性低，但空间结构稳定、不是永久失活，回升至适宜温度活性可恢复（18:384–385）';
      else if (!isPh && markX > opt + 18) condText = '高温区：温度过高会破坏酶空间结构，使酶永久失活（18:384–385）';
      else if (isPh && (markX < opt - 3.5 || markX > opt + 3.5)) condText = '过酸/过碱偏离区：强酸强碱会破坏酶空间结构，使酶永久失活（18:384–385）';
      else condText = '较适宜区：活性较高或接近正常波动范围';
      rows = [
        { label: '最适' + (isPh ? 'pH' : '温度') + '（模型设定峰值）', text: (isPh ? fixed(opt, 1) + ' pH' : fixed(opt, 0) + ' ℃'), num: opt, unit: isPh ? 'pH' : '℃' },
        { label: '读数位置 x₀ = ' + (isPh ? 'pH ' : '') + fixed(markX, isPh ? 1 : 0), text: fixed(markX, isPh ? 1 : 0) + (isPh ? ' pH' : ' ℃'), num: markX, unit: isPh ? 'pH' : '℃' },
        { label: '相对酶活性', text: fixed(act, 1) + ' %（示意相对值）', num: act, unit: '%' },
        { label: '环境对空间结构影响判据', text: condText, num: null, unit: '' }
      ];
      notes.push(isPh ? '教材参考：动物体内酶最适 pH 多在 6.5～8.0，但胃蛋白酶最适 pH 为 1.5（18:369–371）——故峰值滑块特意支持调到 1.5 做胃蛋白酶反例。' : '教材参考：动物体内酶最适温度在 35～40 ℃（18:366–367），低温与高温对酶的影响后果不同。');
      markPointsExtra = [{ x: opt, y: 100, label: '最适点(峰值)' }];
    }

    var polylines = curves.map(function (c) {
      var pts = [];
      for (var i = 0; i <= 240; i++) { var x = domain[0] + (domain[1] - domain[0]) * i / 240; pts.push([x, c.fn(x)]); }
      return { label: c.label, color: c.color, parts: [pts] };
    });
    var points = markPointsExtra || [];
    return { model: m, axes: axes, curves: curves, polylines: polylines, rows: rows, notes: notes, domain: domain, evalAt: evalAt, points: points, markX: markX, sigDigits: d };
  }

  var markPointsExtra = [];
  return { MODELS: MODELS, defaultState: defaultState, effectiveRanges: effectiveRanges, compute: compute, formatSig: formatSig, fixed: fixed };
});
