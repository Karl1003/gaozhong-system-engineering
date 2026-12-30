/* slices/wl-gas-law.js — 物理·探究气体等温变化的规律（WL-24，人教版选择性必修第三册 第二章第2节）接入统一内核
 * 组成：definition（v2）+ runner（选温度档 T、体积 V、读数偏差档 δ → 算压强 p测、乘积 p测·V → 等温线验证闭环）+ view。
 * 模型：一定质量气体密封在带刻度注射器中，玻意耳定律 pV = C（温度不变时 C 为常数）；
 *       本模型 pV = C₂₀·(273 + T)/293，C₂₀ = 600 kPa·mL（20 °C 时 p = 100 kPa、V = 6.0 mL）；
 *       p(V) = C(T)/V；压强读数偏差 δ 时 p测 = p·(1 + δ)，p测·V = C(T)·(1 + δ)，相对误差 δ。
 *       p–V 图为双曲线（等温线），p–1/V 图为过原点直线（斜率 = C）；温度升高 C(T) 增大、等温线上移。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.LabSlices = root.LabSlices || {};
    root.LabSlices.wlGasLaw = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var TEMPS = [20, 40, 60];
  var VOLS = [3, 4, 5, 6, 8, 10];
  var ERRS = [0, 0.03, 0.12];
  var C20 = 600, T0 = 293;
  var ERR_LABEL = { 0: '0%（理想读数）', '0.03': '3%（正常读数误差）', '0.12': '12%（读数偏差过大）' };
  function fail(m) { throw new TypeError(m); }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function constOf(T) { return C20 * (273 + T) / T0; }
  function pTrue(T, V) { return constOf(T) / V; }
  function pMeasured(T, V, err) { return pTrue(T, V) * (1 + err); }
  function pvMeasured(T, V, err) { return pMeasured(T, V, err) * V; }
  function relError(err) { return err * 100; }
  function valid(st) {
    return TEMPS.indexOf(st.T) >= 0 && VOLS.indexOf(st.V) >= 0 && ERRS.indexOf(st.err) >= 0;
  }

  var definition = {
    schema: 'lab/experiment-definition/v2', id: 'wl-gas-law',
    title: '探究气体等温变化的规律（注射器 + 压强传感器·玻意耳定律 pV = C）', subject: 'WL',
    unitRef: 'WL-24 · 选择性必修第三册 第二章 第2节',
    contentStatus: 'demo-not-curriculum',
    sourceBasis: {
      formula: '玻意耳定律：一定质量的气体在温度不变时 pV = C（常数）；本模型 pV = C₂₀·(273 + T)/293，C₂₀ = 600 kPa·mL（20 °C 时 p = 100 kPa 对应 V = 6.0 mL），p = C(T)/V；压强读数偏差 δ 时 p测 = p·(1 + δ)，相对误差 δ；p–V 图为双曲线（等温线），p–1/V 图为过原点的直线，斜率等于 C(T)',
      reference: '人教版物理选择性必修第三册 第二章第2节《气体的等温变化》实验“探究气体等温变化的规律”；册节口径待学科负责人核定'
    },
    evidence: { grade: 'B', kind: 'simulation', masteryEligible: false },
    engine: { type: 'gas-law', version: 'gas-law-1.0.0' },
    persistence: { key: 'wb-lab-slice-wl-gas-law-v1' },
    steps: [
      { id: 'orient', phase: 'orient', title: '明确任务', instruction: '带刻度的注射器与压强传感器相连，密封一定质量的气体。保持温度不变，缓慢改变体积 V 并读出压强 p，作 p–V 图并计算 pV 乘积，看它是否为常数（玻意耳定律 pV = C）。' },
      { id: 'predict', phase: 'predict', title: '先预测', instruction: '预测压强 p测（kPa）或等温乘积 p测·V（kPa·mL），写出依据（p 与 V 成反比，pV = C(T)）。' },
      { id: 'operate', phase: 'operate', title: '选温度档、体积与读数偏差档', instruction: '选温度档 T（20 / 40 / 60 °C）、体积 V（3 / 4 / 5 / 6 / 8 / 10 mL）与读数偏差档（0% / 3% / 12%）。' },
      { id: 'observe', phase: 'observe', title: '记录观测', instruction: '运行并记录压强 p测 与乘积 p测·V；保持温度不变，改变体积多测几组（如 V = 6 → 3 mL），比较 pV 是否相同。' },
      { id: 'explain', phase: 'explain', title: '解释与判断', instruction: '说明：温度不变时 V 减小为 1/2 则 p 增大为 2 倍、pV 乘积不变（双曲线等温线，p–1/V 图为过原点直线）；温度升高 pV 乘积增大、等温线上移，所以 C 只在等温条件下是常数；读数偏差超过 5% 不能作为验证依据。' }
    ],
    state: { T: 20, V: 6, err: 0, set: false },
    readings: [
      { metricId: 'gas.p', label: '压强 p测（传感器读数）', unit: 'kPa', digits: 2, predictable: true, tolerance: { relative: 0.01 } },
      { metricId: 'gas.pv', label: '等温乘积 p测·V', unit: 'kPa·mL', digits: 1, predictable: true, tolerance: { absolute: 2 } },
      { metricId: 'gas.relError', label: '压强读数相对误差', unit: '%', digits: 1, predictable: false }
    ],
    controls: [
      { action: 'gas/set-temp', label: '温度档 T（20 / 40 / 60 °C）', unit: '°C' },
      { action: 'gas/set-volume', label: '体积 V（3 / 4 / 5 / 6 / 8 / 10 mL）', unit: 'mL' },
      { action: 'gas/set-error', label: '读数偏差档 err（0 / 0.03 / 0.12）' }
    ],
    completion: { minValidObservations: 2, requireExplanation: true, requirePrediction: true },
    limitations: [
      '只研究一定质量气体在温度不变时的等温变化（玻意耳定律）；气体视为理想气体，pV = C(T) 按摄氏度 T + 273 换算热力学温度',
      '温度档、体积档与读数偏差档均取离散档位；体积读数已含连接管体积修正，读数偏差用压强 p测 统一偏大 δ 表示（0 / 3% / 12%）',
      '不模拟漏气、快速推拉引起温度变化的过程；p–V 图只投影观测点，不绘制拟合曲线',
      '仿真结论只作 B 类模拟证据（masteryEligible = false），须由真实实验或教材证据另行核验'
    ]
  };

  var runner = {
    VERSION: definition.engine.version,
    run: function (state) {
      var base = { engineVersion: this.VERSION, diagnostics: [], residual: 0 };
      if (!state.set) return Object.assign(base, { status: 'not-set', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'not_set', severity: 'info', message: '还没设参数：先选温度档、体积或读数偏差档。' }] });
      if (!valid(state)) return Object.assign(base, { status: 'bad-state', observationEligible: false, metrics: [],
        diagnostics: [{ code: 'bad_state', severity: 'error', message: '温度档、体积或读数偏差档不在允许范围内。' }] });
      return Object.assign(base, { status: 'ok', observationEligible: true, metrics: [
        { id: 'gas.p', value: pMeasured(state.T, state.V, state.err), unit: 'kPa' },
        { id: 'gas.pv', value: pvMeasured(state.T, state.V, state.err), unit: 'kPa·mL' },
        { id: 'gas.relError', value: relError(state.err), unit: '%' }
      ] });
    },
    apply: function (state, action) {
      var p = action.payload || {};
      switch (action.type) {
        case 'gas/set-temp':
          if (!isNum(p.T) || !Number.isInteger(p.T)) fail('温度 T 必须是整数（°C）');
          if (TEMPS.indexOf(p.T) < 0) fail('温度 T 只允许 20 / 40 / 60 °C');
          state.T = p.T; state.set = true; return state;
        case 'gas/set-volume':
          if (!isNum(p.V) || VOLS.indexOf(p.V) < 0) fail('体积 V 只允许 3 / 4 / 5 / 6 / 8 / 10 mL');
          state.V = p.V; state.set = true; return state;
        case 'gas/set-error':
          if (!isNum(p.err) || ERRS.indexOf(p.err) < 0) fail('读数偏差档 err 只允许 0 / 0.03 / 0.12');
          state.err = p.err; state.set = true; return state;
        default: fail('不支持的动作：' + action.type);
      }
    },
    closure: function (state, session) {
      if (!state.set) return { code: 'not-set', pass: false, summary: '尚未设参数，无法判定。', details: {} };
      if (!valid(state)) return { code: 'bad-state', pass: false, summary: '参数不合法，无法判定。', details: {} };
      var obs = (session && session.observations) || [];
      var c = constOf(state.T), p = pMeasured(state.T, state.V, state.err), pv = pvMeasured(state.T, state.V, state.err), re = relError(state.err);
      var vols = {}, temps = {};
      obs.forEach(function (o) { vols[o.snapshot.state.V] = true; temps[o.snapshot.state.T] = true; });
      var nV = Object.keys(vols).length, nT = Object.keys(temps).length;
      var details = { T: state.T, V: state.V, err: state.err, p: +p.toFixed(2), pv: +pv.toFixed(1), cTheo: +c.toFixed(1),
        relErrorPct: +re.toFixed(1), observations: obs.length, volumes: nV, temperatures: nT };
      if (obs.length < 2 || nV < 2) return { code: 'single-volume', pass: false,
        summary: '观测体积始终只有 ' + (nV ? ('V = ' + state.V + ' mL 一个档') : '一个') + '（共 ' + obs.length + ' 组）：只测一个体积不能判断 p 与 V 是否成反比，应在同一温度下改变体积（如 V = 6 → 3 mL）多测几组，比较 pV 乘积是否不变。', details: details };
      if (re > 5) return { code: 'pv-deviation', pass: false,
        summary: '读数偏差档 ' + re.toFixed(1) + '%，压强 p测 相对真实值偏大 ' + re.toFixed(1) + '%，p测·V = ' + pv.toFixed(1) + ' kPa·mL 与理论值 C(T) = ' + c.toFixed(1) + ' kPa·mL 相对误差 ' + re.toFixed(1) + '% > 5%：不能作为等温变化的验证依据，应检查传感器读数后再重测。', details: details };
      if (nT > 1) return { code: 'isotherms-shifted', pass: true,
        summary: '观测跨越了 ' + nT + ' 个温度档：温度越高 pV 乘积越大（pV = C₂₀·T/293，pV ∝ T），p–V 图中等温线随温度升高向右上移；说明玻意耳定律 pV = C 中的 C 只在温度不变时才是常数，探究等温变化必须保持温度不变。当前 T = ' + state.T + ' °C：p测·V = ' + pv.toFixed(1) + ' kPa·mL，C(T) = ' + c.toFixed(1) + ' kPa·mL。', details: details };
      return { code: 'isotherm-verified', pass: true,
        summary: '温度 T = ' + state.T + ' °C 不变、改变了 ' + nV + ' 个体积档：p测·V = ' + pv.toFixed(1) + ' kPa·mL 与理论值 C(T) = ' + c.toFixed(1) + ' kPa·mL 一致（偏差 ' + re.toFixed(1) + '% ≤ 5%），p 与 V 成反比——p–V 图是双曲线（等温线），p–1/V 图是过原点的直线，验证玻意耳定律 pV = C。', details: details };
    }
  };

  var view = {
    stateColumns: [
      { key: 'T', label: '温度 T', unit: '°C', digits: 0, value: function (st) { return st.T; } },
      { key: 'V', label: '体积 V', unit: 'mL', digits: 1, value: function (st) { return st.V; } },
      { key: 'invV', label: '1/V', unit: 'mL⁻¹', digits: 3, value: function (st) { return +(1 / st.V).toFixed(4); } },
      { key: 'err', label: '读数偏差档', value: function (st) { return ERR_LABEL[String(st.err)] || st.err; } }
    ],
    graph: { x: { stateKey: 'V' }, y: { metricId: 'gas.p' } },
    tool: { id: 'graph', view: 'physics' }
  };

  return { definition: definition, runner: runner, view: view, constOf: constOf, pTrue: pTrue, pMeasured: pMeasured, pvMeasured: pvMeasured, relError: relError, valid: valid,
    TEMPS: TEMPS, VOLS: VOLS, ERRS: ERRS, C20: C20, T0: T0, ERR_LABEL: ERR_LABEL };
});
