/* lab-model.js — 实验室建模内核（纯函数，无 DOM、无全局状态）
 * 责任：量（物质的量 / 质量 / 浓度 / 体积）、溶液、计量、限量试剂、误差、pH、滴定、危废与安全判定。
 * 归属：应用/zones/lab（T-052 自收件箱 20261225-LAB-系统建模-第1批 合入；纯函数，无 DOM、无全局状态）。
 * 单位约定（ICD 第 1 条）：质量 g；物质的量 mol；浓度 mol/L；体积入参一律 mL、内部折 L，函数名带 _mL 的才收 mL。
 * 数值约定：所有函数先校验有限数，非法入参抛错，不返回 NaN 冒充结果。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); return; }
  root.LabModel = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  /* ---------- 1. 常量：摩尔质量（g/mol，教材口径四位） ---------- */
  var M = {
    H2O: 18.02, NaOH: 40.00, HCl: 36.46, NaCl: 58.44, H2SO4: 98.08,
    Na2CO3: 106.0, CuSO4: 159.6, CuSO4_5H2O: 249.7, KMnO4: 158.0,
    CaCO3: 100.1, C6H12O6: 180.2, O2: 32.00, H2: 2.016
  };

  function need(x, name) {
    if (typeof x !== 'number' || !isFinite(x)) throw new Error('参数 ' + (name || 'x') + ' 必须是有限数，收到 ' + String(x));
    return x;
  }
  function pos(x, name) { need(x, name); if (x <= 0) throw new Error('参数 ' + (name || 'x') + ' 必须为正，收到 ' + x); return x; }
  var mL = function (v) { return pos(v, 'V_mL') / 1000; };   /* mL → L */
  var toML = function (V) { return need(V, 'V') * 1000; };    /* L → mL */

  /* ---------- 2. 物质的量三兄弟 ---------- */
  function mol(mass, molarMass) { return pos(mass, 'mass') / pos(molarMass, 'M'); }
  function mass(n, molarMass) { return pos(n, 'n') * pos(molarMass, 'M'); }
  function conc(n, V_L) { return pos(n, 'n') / pos(V_L, 'V_L'); }
  function nOf(c, V_L) { return pos(c, 'c') * pos(V_L, 'V_L'); }
  /* 质量 → 浓度（配制场景）：c = m / (M · V) */
  function concOfMass(m, molarMass, V_L) { return conc(mol(m, molarMass), V_L); }

  /* ---------- 3. 溶液：稀释与混合 ---------- */
  function dilute(c1, V1_L, V2_L) {
    need(c1, 'c1'); pos(V1_L, 'V1'); pos(V2_L, 'V2');
    if (V2_L < V1_L) throw new Error('稀释后体积不能小于原体积');
    return c1 * V1_L / V2_L;
  }
  /* list: [{c, V}] → {n, V, c}；浓度缺省按纯溶剂（c=0）计入体积 */
  function mix(list) {
    if (!Array.isArray(list) || !list.length) throw new Error('mix 需要非空数组');
    var n = 0, V = 0;
    list.forEach(function (it) {
      var c = it.c == null ? 0 : need(it.c, 'c'), v = pos(it.V, 'V');
      n += c * v; V += v;
    });
    return { n: n, V: V, c: n / V };
  }

  /* ---------- 4. 化学计量与限量试剂 ---------- */
  /* reagents: [{name, n, coef}] → 反应进度 ξ 由最小 n/coef 决定 */
  function limiting(reagents) {
    if (!Array.isArray(reagents) || !reagents.length) throw new Error('limiting 需要非空数组');
    var xi = Infinity, who = null;
    reagents.forEach(function (r) {
      var q = pos(r.n, 'n') / pos(r.coef, 'coef');
      if (q < xi) { xi = q; who = r.name; }
    });
    return {
      extent: xi, limiting: who,
      left: reagents.map(function (r) { return { name: r.name, n: r.n - r.coef * xi }; })
    };
  }

  /* ---------- 5. 有效数字与误差 ---------- */
  /* sig(0.1, 3) = '0.100'；sig(12345, 3) = '1.23e4'（教材：不确定度只留一位） */
  function sig(x, d) {
    need(x, 'x'); d = d || 3;
    if (x === 0) return (0).toFixed(d - 1);
    var e = Math.floor(Math.log10(Math.abs(x)));
    if (e < d && e >= -4) return x.toFixed(Math.max(0, d - 1 - e));
    var m = x / Math.pow(10, e);
    return m.toFixed(d - 1) + 'e' + e;
  }
  function relErr(trueV, measured) { return Math.abs(measured - trueV) / Math.abs(trueV); }
  /* 乘除运算：相对误差合成。mode='worst' 线性相加（教材误差分析口径），'rms' 方均根 */
  function combineRelErr(parts, mode) {
    if (!Array.isArray(parts) || !parts.length) throw new Error('combineRelErr 需要非空数组');
    var s = parts.reduce(function (a, b) { return a + Math.abs(need(b, 'relErr')); }, 0);
    if (mode === 'rms') {
      var q = parts.reduce(function (a, b) { return a + b * b; }, 0);
      return Math.sqrt(q);
    }
    return s;
  }

  /* ---------- 6. 强酸强碱 pH 与滴定 ---------- */
  function pHofStrongAcid(c) { return -Math.log10(pos(c, 'c')); }
  function pHofStrongBase(c) { return 14 + Math.log10(pos(c, 'c')); }
  /* 强酸滴强碱：给定已加入滴定剂体积 Vt_mL，返回体系 pH（忽略活度系数，教材口径） */
  function pHAt(cAnalyte, VAnalyte_mL, cTitrant, Vt_mL) {
    need(cAnalyte, 'cAnalyte'); need(cTitrant, 'cTitrant');
    var Va = pos(VAnalyte_mL, 'VAnalyte_mL'), Vt = need(Vt_mL, 'Vt_mL');
    if (Vt < 0) throw new Error('已加体积不能为负');
    var nA = cAnalyte * Va / 1000, nT = cTitrant * Vt / 1000, V = (Va + Vt) / 1000;
    var d = nT - nA;
    if (Math.abs(d) < 1e-12) return 7;
    return d < 0 ? pHofStrongAcid(-d / V) : pHofStrongBase(d / V);
  }
  /* 等当点体积（mL） */
  function eqVolume(cAnalyte, VAnalyte_mL, cTitrant) {
    return pos(cAnalyte, 'cAnalyte') * pos(VAnalyte_mL, 'VAnalyte_mL') / pos(cTitrant, 'cTitrant');
  }
  /* 反演：由实测终点体积求待测浓度（滴定计算的核心） */
  function backCalc(cTitrant, Vt_mL, VAnalyte_mL) {
    return pos(cTitrant, 'cTitrant') * pos(Vt_mL, 'Vt_mL') / pos(VAnalyte_mL, 'VAnalyte_mL');
  }
  /* 曲线：返回 [{V, pH}]，含等当点前后各若干点，Vmax_mL 默认 2 倍等当点 */
  function titrationCurve(opt) {
    var o = opt || {};
    var cA = pos(o.cAnalyte, 'cAnalyte'), Va = pos(o.VAnalyte_mL, 'VAnalyte_mL'), cT = pos(o.cTitrant, 'cTitrant');
    var eq = eqVolume(cA, Va, cT), Vmax = o.Vmax_mL || eq * 2, step = o.step_mL || Vmax / 100, pts = [];
    for (var v = 0; v <= Vmax + 1e-9; v += step) pts.push({ V: +v.toFixed(4), pH: pHAt(cA, Va, cT, v) });
    if (!pts.some(function (p) { return Math.abs(p.V - eq) < 1e-6; })) {
      pts.push({ V: +eq.toFixed(4), pH: 7 }); pts.sort(function (a, b) { return a.V - b.V; });
    }
    return { eqV: eq, curve: pts };
  }
  /* 指示剂（教材两种） */
  var INDICATOR = {
    phenolphthalein: { name: '酚酞', range: [8.2, 10.0], acid: '无色', base: '红色' },
    methylOrange: { name: '甲基橙', range: [3.1, 4.4], acid: '红', base: '黄' }
  };
  function indicatorFor(kind) {
    var k = INDICATOR[kind];
    if (!k) throw new Error('未知指示剂：' + kind + '（可选 phenolphthalein / methylOrange）');
    return { name: k.name, range: k.range.slice(), color: function (pH) { return pH < k.range[0] ? k.acid : pH > k.range[1] ? k.base : '过渡色'; } };
  }

  /* ---------- 7. 一滴水 ---------- */
  /* 默认 1 滴 = 0.05 mL（教材估算口径）；返回质量、物质的量、分子数 */
  function dropWater(V_mL) {
    var v = V_mL == null ? 0.05 : pos(V_mL, 'V_mL');
    var m = v * 1.0, n = m / M.H2O;
    return { V_mL: v, mass_g: m, n_mol: n, N: n * 6.02e23 };
  }

  /* ---------- 8. 危废分类与安全判定（词表对齐 full-lab-data.js） ---------- */
  var WASTE = {
    acid: '酸性废液', base: '碱性废液', heavy: '含重金属废液', organic: '有机废液',
    oxidizer: '氧化性废液', toxic: '含毒废液', general: '一般无机废液', solid: '固体废物',
    bio: '生物废弃物', sharps: '锐器/玻璃废物', chemical: '生物实验化学废液'
  };
  function wasteKeys() { return Object.keys(WASTE); }
  function wasteOf(key) {
    if (!WASTE[key]) throw new Error('未知危废类别：' + key + '（可选 ' + wasteKeys().join(' / ') + '）');
    return { key: key, label: WASTE[key], bin: '废液桶-' + key };
  }
  /* 操作安全规则：只写教材/实验室守则可判定的硬规则，不编造 */
  var RULES = [
    { id: 'dilute-h2so4', when: function (op) { return op.kind === 'dilute' && /H2SO4|浓硫酸/.test(String(op.reagent)); },
      ok: function (op) { return op.order === 'acid-into-water'; }, why: '稀释浓硫酸必须把酸沿器壁缓缓注入水中并搅拌，不能把水倒入酸中' },
    { id: 'gas-hood', when: function (op) { return op.kind === 'gas'; },
      ok: function (op) { return op.zone === 'hood'; }, why: '有气体（尤其有毒/刺激性）的操作必须在通风橱内进行' },
    { id: 'heat-mouth', when: function (op) { return op.kind === 'heat'; },
      ok: function (op) { return op.mouthAway !== false; }, why: '加热试管时管口不能对着人' },
    { id: 'solid-to-acid', when: function (op) { return op.kind === 'dissolve'; },
      ok: function (op) { return op.order !== 'water-into-acid'; }, why: '溶解固体应把固体加入溶剂，不得反向' }
  ];
  function checkOp(op) {
    if (!op || !op.kind) throw new Error('checkOp 需要带 kind 的操作');
    var hits = RULES.filter(function (r) { return r.when(op); });
    return hits.map(function (r) { return { rule: r.id, pass: !!r.ok(op), why: r.why }; });
  }

  return {
    M: M, mL: mL, toML: toML, need: need, pos: pos,
    mol: mol, mass: mass, conc: conc, nOf: nOf, concOfMass: concOfMass,
    dilute: dilute, mix: mix, limiting: limiting,
    sig: sig, relErr: relErr, combineRelErr: combineRelErr,
    pHofStrongAcid: pHofStrongAcid, pHofStrongBase: pHofStrongBase,
    pHAt: pHAt, eqVolume: eqVolume, backCalc: backCalc, titrationCurve: titrationCurve,
    indicatorFor: indicatorFor, INDICATOR: INDICATOR,
    dropWater: dropWater, wasteKeys: wasteKeys, wasteOf: wasteOf, checkOp: checkOp, RULES: RULES
  };
});
