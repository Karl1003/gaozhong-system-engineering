/* fulllab-3d-physics.js — 全真实验室 3D 内核 · 物理模型层（P-316 · 工作包 A）
 * 作用：每个工位一类「参数 → 计算 → 读数 + 形态」的纯函数模型；渲染层只消费 readouts/visual，不做装饰动画。
 * 常量：g 与 hc 从工程单一源 window.FullLabPhysics 读取（缺席时回退同值并在 singleSource 标记 fallback）。
 * 试剂 pH 与反应表从 FullLabFPData / FullLabData 读取；样例称量值沿用 FullLabFPStations 面板的同一组数。
 * UMD：window.FullLab3DPhysics / require()。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FullLab3DPhysics = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var PHY = (typeof window !== 'undefined' && window.FullLabPhysics) || null;
  function G() { return PHY ? PHY.getG() : 9.8; }
  function HC() { return PHY ? PHY.getHc() : 1240; }
  function singleSource() { return PHY ? { source: 'window.FullLabPhysics', g: G(), hc: HC() } : { source: 'fallback(同值)', g: 9.8, hc: 1240 }; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function f(v, n) { return Number(v).toFixed(n == null ? 2 : n); }
  var COLOR = { clear: [198, 224, 236], blue: [44, 112, 222], yellow: [222, 172, 40], purple: [122, 42, 142], brown: [134, 72, 30], orange: [240, 140, 30], paleGreen: [150, 202, 122], white: [236, 236, 236], black: [44, 44, 44] };
  var MASS = { paper: 0.00, nacl: 2.35, cuso4: 3.12, filter: 0.86 };
  function reagent(D, id) { var rs = (D && D.subjects && D.subjects.chem && D.subjects.chem.reagents) || []; for (var i = 0; i < rs.length; i++) if (rs[i].id === id) return rs[i]; return null; }
  function reaction(D, a, b) { var rs = (D && D.subjects && D.subjects.chem && D.subjects.chem.reactions) || []; for (var i = 0; i < rs.length; i++) { var nd = rs[i].need; if (nd.length === 2 && nd.indexOf(a) >= 0 && nd.indexOf(b) >= 0) return rs[i]; } return null; }
  function blend(a, b) { return [(a[0] + b[0]) / 2 | 0, (a[1] + b[1]) / 2 | 0, (a[2] + b[2]) / 2 | 0]; }

  /* ---------- 化学：混合 → pH（按摩尔量净酸碱计算）+ 反应表（颜色/沉淀/气体/温升） ---------- */
  function mixpH(FD, a, b, vol) {
    var pH = function (id) { return id === 'neutral' ? 7 : (FD.chemPh[id] == null ? 7 : FD.chemPh[id]); };
    var nH = 0, nOH = 0, V = vol / 1000;
    [a, b].forEach(function (id) { nH += Math.pow(10, -pH(id)) * V; nOH += Math.pow(10, pH(id) - 14) * V; });
    if (Math.abs(nH - nOH) < 1e-12) return { pH: 7, note: '恰好中和' };
    var c = Math.abs(nH - nOH) / (2 * V);
    return nH > nOH ? { pH: -Math.log10(c), note: '酸过量' } : { pH: 14 + Math.log10(c), note: '碱过量' };
  }
  var models = {};

  models.bench = models.hood = {
    defaults: { a: 'hcl', b: 'naoh', vol: 20, mixed: false, t: 0 },
    eval: function (p, t, ctx) {
      var FD = ctx.FD, D = ctx.D, ra = reagent(D, p.a), rb = reagent(D, p.b), rec = p.mixed && p.a !== p.b ? reaction(D, p.a, p.b) : null;
      var r = mixpH(FD, p.a, p.b, p.vol), liquid = [200, 226, 238], dT = 0, precip = 0, gas = 0, warn = '';
      if (!p.mixed) { liquid = [200, 226, 238]; r = { pH: null, note: '未混合' }; }
      else if (p.a === p.b) { liquid = COLOR[ra && ra.color] || liquid; warn = '同一试剂混合无反应'; r = { pH: FD.chemPh[p.a], note: '单一试剂' }; }
      else {
        var ca = COLOR[ra && ra.color] || liquid, cb = COLOR[rb && rb.color] || liquid;
        liquid = blend(ca, cb);
        if (rec) { if (rec.color && COLOR[rec.color]) liquid = COLOR[rec.color]; precip = rec.precip ? 1 : 0; gas = rec.gas ? 1 : 0; dT = rec.temp || 0; }
        else warn = '该组合在反应表中无记录（仅作混合）';
        if (rec && rec.hood && ctx.kind !== 'hood') warn = '该反应须在通风橱内进行';
      }
      return {
        readouts: [
          { label: '混合液 pH', value: r.pH == null ? '—' : f(r.pH, 2), unit: '' },
          { label: '温度变化 ΔT', value: p.mixed ? f(dT, 1) : '0.0', unit: '℃' },
          { label: '总体积', value: String(p.vol * 2), unit: 'mL' }
        ].concat(gas ? [{ label: '气体', value: rec.eq.split('→')[1].indexOf('↑') >= 0 ? '有气体逸出' : '', unit: '' }] : []),
        visual: { liquid: liquid, precip: precip, gas: gas, temp: 20 + dT },
        warn: warn, reaction: rec ? rec.eq : ''
      };
    }
  };

  /* ---------- 天平（二阶欠阻尼）与 pH 计（一阶响应 + 未校准斜率误差） ---------- */
  models.instrument = {
    defaults: { mode: 'ph', solution: 'hcl', calibrated: false, rinsed: false, massSample: 'nacl', leveled: false, tare: false, weighing: false, t: 0 },
    eval: function (p, t, ctx) {
      var FD = ctx.FD, out = { readouts: [], visual: {}, warn: '' };
      if (p.mode === 'mass') {
        var m = MASS[p.massSample] || 0, z = 0.55, wn = 11, wd = wn * Math.sqrt(1 - z * z), tt = p.weighing ? p.t : 0;
        var x = m * (1 - Math.exp(-z * wn * tt) * (Math.cos(wd * tt) + z / Math.sqrt(1 - z * z) * Math.sin(wd * tt)));
        var stable = p.weighing && Math.abs(x - m) < 0.004;
        out.visual.display = p.weighing ? f(x, 2) + ' g' : (p.tare ? '0.00 g' : '----');
        out.visual.stable = stable;
        out.readouts = [{ label: '天平读数', value: p.weighing ? f(x, 2) : '—', unit: 'g' }, { label: '状态', value: !p.leveled ? '未调平' : (!p.tare ? '未去皮' : (stable ? '稳定' : (p.weighing ? '摆动中' : '待放上'))), unit: '' }];
        if (!p.leveled) out.warn = '天平未调平，读数不可信'; else if (!p.tare) out.warn = '先放称量纸并去皮';
      } else {
        var truepH = p.solution === 'neutral' ? 7 : (FD.chemPh[p.solution] == null ? 7 : FD.chemPh[p.solution]);
        var shown = p.calibrated ? truepH : 7 + (truepH - 7) * 0.93 + 0.20;
        var resp = p.rinsed ? shown : (p.calibrated ? 7 + (shown - 7) * (1 - Math.exp(-(p.t || 0) / 0.6)) : shown);
        out.visual.display = p.rinsed ? f(resp, 2) : '----';
        out.readouts = [{ label: 'pH 示值', value: p.rinsed ? f(resp, 2) : '—', unit: '' }, { label: '校准', value: p.calibrated ? '已校准' : '未校准（斜率 0.93，偏移 +0.20）', unit: '' }, { label: '电极', value: p.rinsed ? '已冲洗吸干' : '未冲洗', unit: '' }];
        if (!p.calibrated) out.warn = '请先用 pH 4.00 缓冲液校准'; else if (!p.rinsed) out.warn = '测量前用蒸馏水冲洗并吸干电极';
      }
      return out;
    }
  };

  /* ---------- 通风橱：面风速 = 风量 / (橱宽 × 视窗开度) ---------- */
  models.hoodAir = {
    defaults: { sash: 0.30, fan: true },
    eval: function (p) {
      var Q = 0.42, W = 1.5, v = p.fan ? Q / (W * Math.max(0.05, p.sash)) : 0;
      var warn = !p.fan ? '排风未开，不得在橱内操作' : (v > 0.8 ? '面风速过高（湍流），请调低视窗开度' : (v < 0.4 ? '面风速不足，请调小视窗开度' : ''));
      return { readouts: [{ label: '面风速', value: f(v, 2), unit: 'm/s' }, { label: '排风量', value: p.fan ? '0.42' : '0', unit: 'm³/s' }, { label: '视窗开度', value: f(p.sash, 2), unit: 'm' }], visual: { sash: p.sash, airflow: p.fan }, warn: warn };
    }
  };

  /* ---------- 显微镜：高斯清晰度 + 阿贝分辨率 ---------- */
  models.micro = {
    defaults: { objective: 10, focus: 28, light: 70, sample: 'onion' },
    eval: function (p, t, ctx) {
      var FD = ctx.FD, f0 = 72, tol = p.objective === 40 ? 12 : 22, clarity = Math.exp(-Math.pow((p.focus - f0) / (tol / 1.2), 2));
      var NA = p.objective === 40 ? 0.65 : 0.25, d = 0.61 * 0.55 / NA, mag = p.objective * 10, field = 1.8 / (p.objective / 10);
      var sm = FD.bioSamples[p.sample] || FD.bioSamples.onion;
      var visible = clarity >= 0.84 && p.light >= 25;
      return {
        readouts: [{ label: '放大倍数', value: String(mag), unit: '×' }, { label: '清晰度', value: f(clarity * 100, 0), unit: '%' }, { label: '分辨率（阿贝）', value: f(d, 2), unit: 'µm' }, { label: '视野直径', value: f(field, 2), unit: 'mm' }],
        visual: { clarity: clarity, lightI: p.light / 100, focusRing: p.focus, visible: visible },
        warn: visible ? '' : (p.light < 25 ? '光线太弱，调大光圈或光源' : '尚未调焦清晰（高倍景深更浅，需用细准焦螺旋）'), observe: visible ? sm.hint : ''
      };
    }
  };

  /* ---------- 无菌培养：滞后 1 h 后指数生长 N = N₀·e^{kt}（20 min 翻倍） ---------- */
  models.culture = {
    defaults: { sample: 'air', medium: 'beef', hours: 0, done: false },
    eval: function (p, t, ctx) {
      var FD = ctx.FD, info = FD.cultureSamples[p.sample] || FD.cultureSamples.air, k = Math.log(2) / (20 / 60);
      var n = p.done ? info.colonies : Math.round(info.colonies * Math.exp(k * Math.max(0, p.hours - 1)) * 0.02);
      return { readouts: [{ label: '菌落数', value: String(Math.min(n, info.colonies)), unit: 'CFU' }, { label: '培养温度', value: '37.0', unit: '℃' }, { label: '培养基', value: (FD.bioMedia[p.medium] || FD.bioMedia.beef).name, unit: '' }], visual: { colonies: Math.min(n, info.colonies), colonyColor: info.color, done: p.done }, observe: p.done ? info.shape : '' };
    }
  };

  /* ---------- 高压灭菌：饱和蒸汽压（安托因方程） ---------- */
  function steamP(T) { var mmHg = Math.pow(10, 8.07131 - 1730.63 / (233.426 + T)); return mmHg * 133.322 / 1000; }
  models.wash = {
    defaults: { stage: 0, t: 0, on: false },
    eval: function (p) {
      var T = p.on ? Math.min(121, 20 + 0.9 * (p.t || 0)) : Math.max(20, 121 - 0.25 * (p.t || 0));
      var Pabs = steamP(T), Pg = Pabs - 101.325, holding = p.on && T >= 121;
      return { readouts: [{ label: '灭菌温度', value: f(T, 1), unit: '℃' }, { label: '表压', value: f(Pg, 0), unit: 'kPa' }, { label: '绝对压强', value: f(Pabs, 0), unit: 'kPa' }, { label: '阶段', value: !p.on ? '待机' : (T < 121 ? '升温' : '121 ℃ 保温 15 min'), unit: '' }], visual: { temp: T, pressure: Pg / 105, holding: holding }, warn: holding ? '' : '' };
    }
  };

  /* ---------- 力学：气垫导轨 a = g·sinθ，v = √(2as)，挡光 Δt = d/v ---------- */
  models.mech = {
    defaults: { tilt: 3, dist: 0.5, t: 0, ran: false, gateWidth: 0.01 },
    eval: function (p) {
      var g = G(), a = g * Math.sin(p.tilt * Math.PI / 180), v = Math.sqrt(2 * a * p.dist), dt = p.gateWidth / v;
      var period = v > 0 ? 2 * v / a : 0, tt = p.ran ? (p.t % Math.max(period, 1e-6)) : 0, s = Math.min(p.dist, 0.5 * a * tt * tt);
      return { readouts: [{ label: '加速度 a', value: f(a, 2), unit: 'm/s²' }, { label: '末速度 v', value: f(v, 2), unit: 'm/s' }, { label: '挡光时间 Δt', value: f(dt * 1000, 1), unit: 'ms' }], visual: { cartS: s / p.dist, moving: p.ran }, note: 'g=' + f(g, 2) + ' m/s²（' + singleSource().source + '）' };
    }
  };

  /* ---------- 电学：I = U/R，电表指针按量程偏转 ---------- */
  models.elec = {
    defaults: { u: 3, r: 10, closed: false, fsA: 0.6, fsV: 3 },
    eval: function (p) {
      var I = p.closed && p.u > 0 ? p.u / p.r : 0, P = p.u * I;
      return { readouts: [{ label: '电流 I', value: f(I, 3), unit: 'A' }, { label: '电压 U', value: p.closed ? f(p.u, 2) : '0.00', unit: 'V' }, { label: '电功率 P', value: f(P, 3), unit: 'W' }], visual: { needleA: clamp(I / p.fsA, 0, 1.05), needleV: p.closed ? clamp(p.u / p.fsV, 0, 1.05) : 0, led: clamp(P / 1.5, 0, 1), current: I }, warn: p.closed ? (I > p.fsA ? '超过电流表量程！' : '') : '开关断开，电路无电流' };
    }
  };

  /* ---------- 光学：Δy = λL/d；马吕斯 cos²θ；迈克尔逊 N = 2Δd/λ；透镜成像 ---------- */
  models.optics = {
    defaults: { mode: 'double', lambda: 632.8, d: 0.250, L: 0.80, dd: 9.5, angle: 60, u: 30, f: 15 },
    eval: function (p) {
      var out = { readouts: [], visual: {}, warn: '' };
      if (p.mode === 'double') {
        var dy = p.lambda * 1e-9 * p.L / (p.d * 1e-3) * 1000;
        out.readouts = [{ label: '条纹间距 Δy', value: f(dy, 3), unit: 'mm' }, { label: '光程差（第 3 级）', value: f(3 * p.lambda, 1), unit: 'nm' }];
        out.visual = { stripes: dy, mode: 'double' };
      } else if (p.mode === 'michelson') {
        var N = 2 * p.dd * 1000 / 632.8;
        out.readouts = [{ label: '条纹移动 N', value: f(N, 1), unit: '条' }, { label: '动镜位移 Δd', value: f(p.dd, 1), unit: 'µm' }];
        out.visual = { rings: N, mode: 'michelson' };
      } else if (p.mode === 'malus') {
        var rel = Math.pow(Math.cos(p.angle * Math.PI / 180), 2);
        out.readouts = [{ label: 'I/I₀', value: f(rel, 3), unit: '' }, { label: '透射角 θ', value: f(p.angle, 0), unit: '°' }];
        out.visual = { angle: p.angle, rel: rel, mode: 'malus' };
      } else {
        var v = 1 / (1 / p.f - 1 / p.u), k = v / p.u;
        out.readouts = [{ label: '像距 v', value: v > 0 ? f(v, 2) : '不成像', unit: v > 0 ? 'cm' : '' }, { label: '放大率', value: k > 0 ? f(k, 2) : '—', unit: '×' }];
        out.visual = { imageV: v, mode: 'lens' };
        if (p.u <= p.f) out.warn = '物距 ≤ 焦距，不成实像';
      }
      return out;
    }
  };

  /* ---------- 热学：量热器混合法（含内筒热容） ---------- */
  models.thermal = {
    defaults: { m1: 100, t1: 80, m2: 100, t2: 20, mc: 100, cc: 0.39, mixed: false, t: 0 },
    eval: function (p) {
      var cw = 4.18, num = p.m1 * cw * p.t1 + p.m2 * cw * p.t2 + p.mc * p.cc * p.t2, den = p.m1 * cw + p.m2 * cw + p.mc * p.cc;
      var T = num / den, Tr = p.mixed ? T : p.t2, env = p.t2, cool = p.mixed ? Tr + (env - Tr) * (1 - Math.exp(-(p.t || 0) / 900)) : p.t2;
      return { readouts: [{ label: '混合温度 T', value: p.mixed ? f(cool, 1) : '—', unit: '℃' }, { label: '理论（不含热损）', value: f(T, 1), unit: '℃' }, { label: '内筒吸热', value: f(p.mc * p.cc * (T - p.t2), 0), unit: 'J' }], visual: { temp: cool, showT: p.mixed }, warn: p.mixed ? '测量值随时间向室温缓慢回落（热损）' : '尚未倒入热水' };
    }
  };

  /* ---------- 近代物理：E = hc/λ（eV·nm），Uc = (E − W)/e ---------- */
  models.modern = {
    defaults: { lambda: 400, w: 2.20, intensity: 60, on: false },
    eval: function (p) {
      var E = HC() / p.lambda, Uc = Math.max(0, E - p.w), I = p.on && E > p.w ? (E - p.w) * p.intensity / 60 * 2.4 : 0;
      return { readouts: [{ label: '光子能量', value: f(E, 2), unit: 'eV' }, { label: '截止电压 Uc', value: E > p.w ? f(Uc, 2) : '0.00', unit: 'V' }, { label: '饱和光电流', value: f(I, 1), unit: 'µA' }], visual: { glow: p.on ? clamp(p.intensity / 100, 0.15, 1) : 0, glowColor: p.lambda < 450 ? [90, 120, 255] : (p.lambda < 580 ? [80, 220, 120] : [255, 90, 60]), needleU: clamp(Uc / 3, 0, 1), current: I }, warn: !p.on ? '光源未开' : (E <= p.w ? '光子能量低于逸出功，无光电效应' : '') };
    }
  };

  models.store = { defaults: { idx: 0, choice: -1 }, eval: function (p, t, ctx) { var c = ctx.FD.wasteCases[p.idx % ctx.FD.wasteCases.length]; return { readouts: [{ label: '当前废液', value: c.name, unit: '' }], visual: {} }; } };
  models.safety = { defaults: {}, eval: function () { return { readouts: [], visual: {} }; } };
  models.ppe = { defaults: {}, eval: function () { return { readouts: [], visual: {} }; } };
  models.prep = { defaults: { sample: 'onion', stain: '碘液', step: 0 }, eval: function (p, t, ctx) { var s = ctx.FD.bioSamples[p.sample] || ctx.FD.bioSamples.onion; return { readouts: [{ label: '样品', value: s.name, unit: '' }, { label: '染色', value: p.stain, unit: '' }], visual: { stainColor: p.stain === '碘液' ? [150, 100, 30] : (p.stain === '亚甲基蓝' ? [40, 70, 180] : [190, 220, 235]), step: p.step } }; } };

  function evalModel(kind, params, t, ctx) {
    var m = models[kind]; if (!m) return null;
    var p = Object.assign({}, m.defaults); Object.keys(params || {}).forEach(function (k) { if (params[k] !== undefined && params[k] !== null) p[k] = params[k]; });
    return m.eval(p, t || 0, ctx || {});
  }
  return { version: '1.0.0', models: models, eval: evalModel, mixpH: mixpH, steamP: steamP, singleSource: singleSource, MASS: MASS, COLOR: COLOR };
});
